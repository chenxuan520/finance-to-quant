#!/usr/bin/env python3
"""
check_anchors.py — 电子书 (docs/finance-book) 锚点失效自查

完整复刻 assets/book.js 的 slugify(text, index) 与 assignHeadingIds(inner) 规则,
收集全站所有 .chapter__inner 内 h2/h3 自动生成的锚点及全部显式 id="...",
验证所有本地 href="...#..." 指向 0 失效。

用法:
  python3 docs/finance-book/tools/check_anchors.py
"""

from __future__ import annotations

import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple
from urllib.parse import unquote

BASE_DIR = Path(__file__).resolve().parent.parent
CHAPTER_COUNT = 28
EXTRA_PAGES = ("index.html", "glossary.html", "about.html")

VOID_TAGS: Set[str] = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
    "path", "line", "circle", "ellipse", "rect", "polyline", "polygon",
    "marker", "text", "tspan", "stop", "use", "defs", "g",
    "lineargradient", "radialgradient", "clippath", "filter",
    "feoffset", "fegaussianblur", "feblend", "fedropshadow",
    "pattern", "mask", "image", "symbol",
}

EXTERNAL_PREFIXES = ("http://", "https://", "mailto:", "tel:", "javascript:", "data:", "//")
RE_COLON = re.compile(r"[：:]")
RE_WS = re.compile(r"\s+")


def slugify(text: str, index: int = 0) -> str:
    """严格复刻 assets/book.js 的 slugify(text, index)。"""
    s = str(text or "").lower()
    s = RE_COLON.sub(" ", s).strip()
    s = RE_WS.sub("-", s)
    out: List[str] = []
    for ch in s:
        if ch == "-":
            out.append(ch)
        else:
            cat = unicodedata.category(ch)
            if cat and cat[0] in ("L", "N"):
                out.append(ch)
    base = "".join(out)
    return base if base else "section-{}".format(index)


class AnchorParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: List[Tuple[str, Set[str]]] = []
        self.ids: Set[str] = set()
        self.used_heading_ids: Set[str] = set()
        self.heading_index = 0
        self._heading_buf: Optional[Tuple[int, List[str]]] = None
        self.hash_links: List[Tuple[int, str]] = []

    def _in_class(self, cls: str) -> bool:
        return any(cls in classes for _, classes in self.stack)

    def _inspect_attrs(self, attrs: List[Tuple[str, Optional[str]]]) -> Set[str]:
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        elem_id = attr_map.get("id", "").strip()
        if elem_id:
            self.ids.add(elem_id)
        href = attr_map.get("href", "").strip()
        if href and "#" in href:
            low = href.lower()
            if not low.startswith(EXTERNAL_PREFIXES):
                line, _ = self.getpos()
                self.hash_links.append((line, href))
        return set(attr_map.get("class", "").split())

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        self._inspect_attrs(attrs)

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        classes = self._inspect_attrs(attrs)
        if t in VOID_TAGS:
            return
        if t in ("h2", "h3") and self._in_class("chapter__inner"):
            idx = self.heading_index
            self.heading_index += 1
            if not self._in_class("quiz"):
                self._heading_buf = (idx, [])
        self.stack.append((t, classes))

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in VOID_TAGS:
            return
        if t in ("h2", "h3") and self._heading_buf is not None:
            idx, chunks = self._heading_buf
            self._heading_buf = None
            text = RE_WS.sub(" ", "".join(chunks)).strip()
            if text:
                hid = slugify(text, idx)
                while hid in self.used_heading_ids:
                    hid = "{}-{}".format(hid, idx)
                self.used_heading_ids.add(hid)
                self.ids.add(hid)
        if self.stack and self.stack[-1][0] == t:
            self.stack.pop()
        elif any(item[0] == t for item in self.stack):
            while self.stack and self.stack[-1][0] != t:
                self.stack.pop()
            if self.stack:
                self.stack.pop()

    def handle_data(self, data: str) -> None:
        if self._heading_buf is not None:
            self._heading_buf[1].append(data)


def main() -> int:
    pages = ["chapter-{:02d}.html".format(i) for i in range(CHAPTER_COUNT)] + list(EXTRA_PAGES)

    anchors_by_file: Dict[str, Set[str]] = {}
    links_by_file: Dict[str, List[Tuple[int, str]]] = {}
    missing_pages: List[str] = []

    for name in pages:
        path = BASE_DIR / name
        if not path.exists():
            missing_pages.append(name)
            continue
        parser = AnchorParser()
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()
        anchors_by_file[name] = parser.ids
        links_by_file[name] = parser.hash_links

    total_links = 0
    bad: List[Tuple[str, int, str, str]] = []

    for src_name, links in links_by_file.items():
        for line, href in links:
            before_hash, raw_anchor = href.split("#", 1)
            if not raw_anchor:
                continue
            target_part = before_hash.split("?", 1)[0].strip()
            if target_part.startswith("./"):
                target_part = target_part[2:]
            target_file = target_part if target_part else src_name
            if not target_file.endswith(".html"):
                continue
            total_links += 1

            anchor_decoded = unquote(raw_anchor)
            if target_file not in anchors_by_file:
                target_path = BASE_DIR / target_file
                if not target_path.exists():
                    bad.append((src_name, line, href, "file-missing"))
                    continue
                extra_parser = AnchorParser()
                extra_parser.feed(target_path.read_text(encoding="utf-8"))
                extra_parser.close()
                anchors_by_file[target_file] = extra_parser.ids

            valid_ids = anchors_by_file[target_file]
            if raw_anchor not in valid_ids and anchor_decoded not in valid_ids:
                bad.append((src_name, line, href, "anchor-missing"))

    total_anchors = sum(len(ids) for ids in anchors_by_file.values())
    print("锚点校验汇总: 扫描 {} 个页面 (索引锚点 {} 个), 本地锚点引用 {} 条, 失效 {} 条".format(
        len(anchors_by_file), total_anchors, total_links, len(bad)
    ))
    if missing_pages:
        print("缺少页面: {}".format(", ".join(missing_pages)))
    for src, line, href, reason in bad:
        print("  {}:{} -> {} [{}]".format(src, line, href, reason))

    if bad or missing_pages:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
