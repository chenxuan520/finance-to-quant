#!/usr/bin/env python3
"""
check_links.py — 电子书 (docs/finance-book) 本地链接与交互实验台校验

校验项 (任一不通过即返回非零退出码):
  1. 全部本地相对链接 (href / src, 排除 http://、https://、mailto:、# 等) 指向文件均真实存在。
  2. 每章使用的 data-lab="xxx" 均在 assets/labs.js 中已注册。
  3. 凡挂载了 data-lab 的页面, 均已正确引入 <script src="assets/labs.js" defer></script>。

用法:
  python3 docs/finance-book/tools/check_links.py
"""

from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from urllib.parse import unquote

BASE_DIR = Path(__file__).resolve().parent.parent
CHAPTER_COUNT = 28
EXTRA_PAGES = ("index.html", "glossary.html", "about.html")
LABS_JS_REL = "assets/labs.js"

SKIP_PREFIXES = ("http://", "https://", "mailto:", "tel:", "javascript:", "data:", "#", "//")

# 匹配字符串字面量或 JS 注释, 仅移除注释而保留字符串内的 //
_JS_TOKEN_RE = re.compile(
    r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|`(?:\\.|[^`\\])*`|//[^\n]*|/\*[\s\S]*?\*/'
)
_REGISTRY_DECL_RE = re.compile(
    r"\b(?:var|let|const)\s+"
    r"(?:builders|INITS|LABS|labs|REGISTRY|registry|LAB_BUILDERS|LAB_INITS|HANDLERS|handlers|MOUNTS|mounts|FACTORIES|factories)"
    r"\s*=\s*\{"
)
_KEY_ENTRY_RE = re.compile(
    r"""(?:^|[{,])\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$-]*))\s*:"""
)
_REGISTER_CALL_RE = re.compile(
    r"""\bregister(?:Lab)?\s*\(\s*["']([^"']+)["']"""
)
_SWITCH_CASE_RE = re.compile(
    r"""\bcase\s+["']([^"']+)["']\s*:"""
)


def _strip_js_comments(src: str) -> str:
    def _repl(match: re.Match) -> str:
        text = match.group(0)
        if text.startswith("//") or text.startswith("/*"):
            return " "
        return text
    return _JS_TOKEN_RE.sub(_repl, src)


def _extract_top_level_object_keys(src: str, open_brace_pos: int) -> Set[str]:
    """从 '{' 开始按大括号深度提取顶层对象键名, 安全忽略内联函数体内部的大括号。"""
    keys: Set[str] = set()
    n = len(src)
    i = open_brace_pos + 1
    depth = 1
    top_chunks: List[str] = ["{"]

    while i < n and depth > 0:
        ch = src[i]
        if ch in ('"', "'", "`"):
            quote = ch
            start = i
            i += 1
            while i < n:
                if src[i] == "\\":
                    i += 2
                    continue
                if src[i] == quote:
                    i += 1
                    break
                i += 1
            if depth == 1:
                top_chunks.append(src[start:i])
            continue
        if ch == "{":
            depth += 1
            if depth == 2:
                top_chunks.append(" ")
        elif ch == "}":
            depth -= 1
            if depth == 0:
                break
        elif depth == 1:
            top_chunks.append(ch)
        i += 1

    top_str = "".join(top_chunks)
    for m in _KEY_ENTRY_RE.finditer(top_str):
        key = m.group(1) or m.group(2) or m.group(3)
        if key:
            keys.add(key)
    return keys


def extract_registered_labs(labs_js_path: Path) -> Set[str]:
    src = _strip_js_comments(labs_js_path.read_text(encoding="utf-8"))
    registered: Set[str] = set()

    for m in _REGISTRY_DECL_RE.finditer(src):
        brace_pos = m.end() - 1
        registered.update(_extract_top_level_object_keys(src, brace_pos))

    for m in _REGISTER_CALL_RE.finditer(src):
        registered.add(m.group(1))

    if not registered:
        for m in _SWITCH_CASE_RE.finditer(src):
            registered.add(m.group(1))

    return registered


class LinkAndLabParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: List[Tuple[int, str, str]] = []  # (line, attr_name, raw_value)
        self.labs: List[Tuple[int, str]] = []        # (line, lab_name)
        self.has_labs_script = False
        self.has_labs_script_defer = False

    def _inspect(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        line, _ = self.getpos()
        attr_map: Dict[str, Optional[str]] = {}
        for k, v in attrs:
            lk = k.lower()
            attr_map[lk] = v
            if lk in ("href", "src") and v is not None:
                val = v.strip()
                if val and not val.lower().startswith(SKIP_PREFIXES):
                    self.links.append((line, lk, val))
            elif lk == "data-lab":
                self.labs.append((line, (v or "").strip()))

        if t == "script":
            src = (attr_map.get("src") or "").strip().split("?", 1)[0]
            if src == LABS_JS_REL:
                self.has_labs_script = True
                if "defer" in attr_map:
                    self.has_labs_script_defer = True

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        self._inspect(tag, attrs)

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        self._inspect(tag, attrs)


def main() -> int:
    pages = ["chapter-{:02d}.html".format(i) for i in range(CHAPTER_COUNT)] + list(EXTRA_PAGES)

    bad: List[str] = []
    labs_js_path = BASE_DIR / LABS_JS_REL
    registered_labs: Set[str] = set()
    if not labs_js_path.exists():
        bad.append("缺少核心交互脚本: {}".format(LABS_JS_REL))
    else:
        registered_labs = extract_registered_labs(labs_js_path)

    total_links = 0
    total_labs = 0
    pages_checked = 0

    for name in pages:
        path = BASE_DIR / name
        if not path.exists():
            bad.append("{}: 缺少必需页面".format(name))
            continue
        pages_checked += 1

        parser = LinkAndLabParser()
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()

        for line, attr_name, raw_val in parser.links:
            target_rel = raw_val.split("#", 1)[0].split("?", 1)[0].strip()
            if not target_rel:
                continue
            total_links += 1
            resolved = BASE_DIR / unquote(target_rel)
            if not resolved.exists():
                bad.append("{}:{} {}={!r} -> 文件不存在".format(name, line, attr_name, raw_val))

        if parser.labs:
            for line, lab_name in parser.labs:
                total_labs += 1
                if not lab_name:
                    bad.append("{}:{} data-lab 为空".format(name, line))
                elif lab_name not in registered_labs:
                    bad.append(
                        '{}:{} data-lab="{}" 未在 {} 中注册'.format(
                            name, line, lab_name, LABS_JS_REL
                        )
                    )
            if not parser.has_labs_script:
                bad.append(
                    '{}: 使用了 data-lab 但缺少 <script src="{}" defer></script>'.format(
                        name, LABS_JS_REL
                    )
                )
            elif not parser.has_labs_script_defer:
                bad.append(
                    '{}: 引入 {} 时缺少 defer 属性'.format(name, LABS_JS_REL)
                )

    print(
        "链接与实验台校验: 页面 {} 个, 本地链接 {} 条, data-lab 实例 {} 个 "
        "(labs.js 已注册 {} 个: {}), 问题 {} 处".format(
            pages_checked,
            total_links,
            total_labs,
            len(registered_labs),
            ", ".join(sorted(registered_labs)) if registered_labs else "无",
            len(bad),
        )
    )
    for item in bad:
        print("  - {}".format(item))

    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
