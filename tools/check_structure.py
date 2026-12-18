#!/usr/bin/env python3
"""
check_structure.py — 电子书 (docs/finance-book) 结构自查

校验项 (任一不通过即返回非零退出码):
  1. 必需页面完整: chapter-00.html ~ chapter-29.html + index.html + glossary.html + about.html (共 33 个 HTML 页面),
     且磁盘上不存在超出 00..29 范围的游离 chapter-*.html。
  2. HTML 标签栈平衡: 0 错位、0 多余闭合、0 未闭合残留 (正确处理 HTML void 标签与 SVG 自足标签)。
  3. 章节编号一致: 每章 <body data-chapter="N"> 与文件名编号严格匹配。
  4. 主小节编号连续: 每章正文 <h2>1. ...</h2> 编号必须连续 1..k (k >= 1)。
  5. 教学骨架完整: 每章均具备 .objectives、.summary、.quiz, 且 .summary 内的 <li>
     与 .objectives 内的 <li> 绝不逐字重复。

用法:
  python3 docs/finance-book/tools/check_structure.py
"""

from __future__ import annotations

import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

BASE_DIR = Path(__file__).resolve().parent.parent
CHAPTER_COUNT = 30
EXTRA_PAGES = ("index.html", "glossary.html", "about.html")

# HTML5 空元素 + SVG 自足/图元标签, 不参与标签栈配平
VOID_TAGS: Set[str] = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
    "path", "line", "circle", "ellipse", "rect", "polyline", "polygon",
    "marker", "text", "tspan", "stop", "use", "defs", "g",
    "lineargradient", "radialgradient", "clippath", "filter",
    "feoffset", "fegaussianblur", "feblend", "fedropshadow",
    "pattern", "mask", "image", "symbol",
}

SKIP_TEXT_TAGS: Set[str] = {"script", "style", "svg", "pre"}
RE_WS = re.compile(r"\s+")
RE_H2_NUM = re.compile(r"^(\d+)\.")
RE_TRAILING_PUNCT = re.compile(r"[。；;.,，：:\s]+$")


def normalize_li(text: str) -> str:
    cleaned = RE_WS.sub(" ", text).strip()
    return RE_TRAILING_PUNCT.sub("", cleaned)


class StructureParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        # 元素栈: (tag, class_set, line)
        self.stack: List[Tuple[str, Set[str], int]] = []
        self.errors: List[str] = []
        self.data_chapter: Optional[str] = None
        self.has_objectives = False
        self.has_summary = False
        self.has_quiz = False
        self.h2_headings: List[str] = []
        self.objectives_lis: List[str] = []
        self.summary_lis: List[str] = []
        self._h2_buf: Optional[List[str]] = None
        self._li_stack: List[Tuple[str, List[str]]] = []

    def _has_ancestor_tag(self, tags: Set[str]) -> bool:
        return any(t in tags for t, _, _ in self.stack)

    def _has_ancestor_class(self, cls: str) -> bool:
        return any(cls in c for _, c, _ in self.stack)

    def _record_attrs(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> Set[str]:
        attr_map: Dict[str, str] = {k.lower(): (v or "") for k, v in attrs}
        classes = set(attr_map.get("class", "").split())
        if tag == "body" and "data-chapter" in attr_map:
            self.data_chapter = attr_map["data-chapter"].strip()
        if "objectives" in classes:
            self.has_objectives = True
        if "summary" in classes:
            self.has_summary = True
        if "quiz" in classes:
            self.has_quiz = True
        return classes

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        self._record_attrs(tag.lower(), attrs)

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        classes = self._record_attrs(t, attrs)
        if t in VOID_TAGS:
            return
        line, _ = self.getpos()
        in_skip = self._has_ancestor_tag(SKIP_TEXT_TAGS)
        if (
            t == "h2"
            and not in_skip
            and not self._has_ancestor_class("quiz")
            and not self._has_ancestor_class("objectives")
            and not self._has_ancestor_class("summary")
        ):
            self._h2_buf = []
        elif t == "li" and not in_skip:
            if self._has_ancestor_class("objectives"):
                self._li_stack.append(("objectives", []))
            elif self._has_ancestor_class("summary"):
                self._li_stack.append(("summary", []))
        self.stack.append((t, classes, line))

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in VOID_TAGS:
            return
        if t == "h2" and self._h2_buf is not None:
            text = RE_WS.sub(" ", "".join(self._h2_buf)).strip()
            if text:
                self.h2_headings.append(text)
            self._h2_buf = None
        elif t == "li" and self._li_stack:
            kind, buf = self._li_stack.pop()
            text = RE_WS.sub(" ", "".join(buf)).strip()
            if text:
                if kind == "objectives":
                    self.objectives_lis.append(text)
                elif kind == "summary":
                    self.summary_lis.append(text)

        if self.stack and self.stack[-1][0] == t:
            self.stack.pop()
            return
        line, _ = self.getpos()
        if any(item[0] == t for item in self.stack):
            top_tag, _, top_line = self.stack[-1]
            self.errors.append(
                "第 {} 行错位 </{}> (栈顶为第 {} 行 <{}>)".format(line, t, top_line, top_tag)
            )
            while self.stack and self.stack[-1][0] != t:
                self.stack.pop()
            if self.stack:
                self.stack.pop()
        else:
            self.errors.append("第 {} 行多余 </{}>".format(line, t))

    def handle_data(self, data: str) -> None:
        if self._h2_buf is not None:
            self._h2_buf.append(data)
        if self._li_stack:
            self._li_stack[-1][1].append(data)


def check_file(path: Path, chapter_num: Optional[int]) -> List[str]:
    raw = path.read_text(encoding="utf-8")
    parser = StructureParser()
    parser.feed(raw)
    parser.close()

    problems: List[str] = []
    if parser.errors:
        problems.append("HTML 标签错位: " + "; ".join(parser.errors[:6]))
    if parser.stack:
        leftover = ", ".join("<{}>@L{}".format(t, ln) for t, _, ln in parser.stack[:6])
        problems.append("未闭合标签残留: " + leftover)

    if chapter_num is not None:
        expected_dc = str(chapter_num)
        if parser.data_chapter != expected_dc:
            problems.append(
                '<body data-chapter> 不匹配: 期望 "{}"，实际 {!r}'.format(
                    expected_dc, parser.data_chapter
                )
            )

        nums: List[int] = []
        for heading in parser.h2_headings:
            m = RE_H2_NUM.match(heading)
            if m:
                nums.append(int(m.group(1)))
        if not nums:
            problems.append("缺少编号主小节 <h2>1. ...</h2>")
        elif nums != list(range(1, len(nums) + 1)):
            problems.append("h2 主小节编号不连续: {}".format(nums))

        if not parser.has_objectives:
            problems.append("缺少 .objectives 区块")
        elif not parser.objectives_lis:
            problems.append(".objectives 区块内缺少 <li> 条目")

        if not parser.has_summary:
            problems.append("缺少 .summary 区块")
        elif not parser.summary_lis:
            problems.append(".summary 区块内缺少 <li> 条目")

        if not parser.has_quiz:
            problems.append("缺少 .quiz 区块")

        if parser.objectives_lis and parser.summary_lis:
            obj_norm = {normalize_li(item) for item in parser.objectives_lis}
            for item in parser.summary_lis:
                if normalize_li(item) in obj_norm:
                    preview = item[:48] + ("…" if len(item) > 48 else "")
                    problems.append(".summary 与 .objectives 存在逐字重复 <li>: {}".format(preview))

    return problems


def main() -> int:
    expected_chapters = [
        ("chapter-{:02d}.html".format(i), i) for i in range(CHAPTER_COUNT)
    ]
    expected_chapter_names = {name for name, _ in expected_chapters}

    bad = 0
    checked = 0

    stray = sorted(
        p.name for p in BASE_DIR.glob("chapter-*.html")
        if p.name not in expected_chapter_names
    )
    if stray:
        bad += 1
        print("游离章节文件:")
        for name in stray:
            print("  - 超出 00..{:02d} 范围: {}".format(CHAPTER_COUNT - 1, name))

    targets: List[Tuple[str, Optional[int]]] = list(expected_chapters) + [
        (name, None) for name in EXTRA_PAGES
    ]
    for name, ch_num in targets:
        path = BASE_DIR / name
        if not path.exists():
            bad += 1
            print("{}:".format(name))
            print("  - 缺少必需文件")
            continue
        checked += 1
        problems = check_file(path, ch_num)
        if problems:
            bad += 1
            print("{}:".format(name))
            for item in problems:
                print("  - {}".format(item))

    if bad:
        print("--- 结构校验失败: {} 项存在问题 (已检查 {} 个文件) ---".format(bad, checked))
        return 1
    print(
        "结构校验通过: {} 个文件全部标签平衡、章号一致、h2 编号连续、教学骨架完整无重复".format(
            checked
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
