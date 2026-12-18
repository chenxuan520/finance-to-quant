#!/usr/bin/env python3
"""
check_quality.py — 电子书 (docs/finance-book) 全书质量硬指标门禁

校验项 (任一不通过即返回非零退出码):
  1. 章节规模: 30 章 (chapter-00.html ~ chapter-29.html) 完整存在,
     单章正文净汉字 >= 5,000, 全书总正文净汉字 >= 150,000。
  2. SVG 图解质量: 每章 SVG 数 >= 2, 每张 SVG 必须通过 XML 解析,
     且 0 张纯文字框假图 (至少含 <path>/<circle>/<polygon>/<polyline>/<ellipse>
     几何图元之一, 或 >= 3 个 <rect>/<line> 组合图形)。
  3. 统计并打印全书 <pre> 代码块、<table> 表格、.mathblock 公式块、data-lab 实验台数量。
  4. 禁止旧版烂点回潮:
     - 全书 0 处 class="hl" 或 class="num";
     - 全书 0 处已知乱语词;
     - 中文正文 0 处英文半角标点紧贴汉字 ([\\u4e00-\\u9fff][,:;?][\\u4e00-\\u9fff]),
       自动排除 <head>/<code>/<pre>/<svg>/<script>/<style> 与标签属性。

用法:
  python3 docs/finance-book/tools/check_quality.py
"""

from __future__ import annotations

import html as html_mod
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple

BASE_DIR = Path(__file__).resolve().parent.parent
CHAPTER_COUNT = 30
EXTRA_PAGES = ("index.html", "glossary.html", "about.html")

MIN_CHAPTER_HAN = 5000
MIN_TOTAL_HAN = 150000
MIN_CHAPTER_SVG = 2

GEOM_TAGS: Set[str] = {"path", "circle", "polygon", "polyline", "ellipse"}
BANNED_CLASSES: Set[str] = {"hl", "num"}

# 历史审计记录中曾出现并已彻底清零的乱语 / 病词 / 口语脏词
BANNED_PHRASES: Tuple[str, ...] = (
    "稳如老狗",
    "牛逼",
    "贴贴",
    "水长船高",
    "手下了车",
    "强奸报告",
    "多短款",
    "大胎盘",
    "长叹戚",
    "屯促管",
    "斑纹皮肤",
    "qqSimple",
    "gets ホ",
    "带下监控",
    "互煲汤",
    "掷轴线",
    "浆漏",
    "暂时过程绝对数量",
    "研究框架平衡工程",
    "癫疯故事",
    "利迈后退",
    "招倒包句",
    "气录",
    "兲",
)

RE_MAIN = re.compile(r"<main\b[\s\S]*?</main>", re.IGNORECASE)
RE_SCRIPT = re.compile(r"<script\b[\s\S]*?</script>", re.IGNORECASE)
RE_STYLE = re.compile(r"<style\b[\s\S]*?</style>", re.IGNORECASE)
RE_SVG = re.compile(r"<svg\b[\s\S]*?</svg>", re.IGNORECASE)
RE_COMMENT = re.compile(r"<!--[\s\S]*?-->")
RE_TAG = re.compile(r"<[^>]+>")
RE_HAN = re.compile(r"[\u4e00-\u9fff]")
RE_H1 = re.compile(r"<h1[^>]*>([\s\S]*?)</h1>", re.IGNORECASE)
RE_HALFWIDTH_IN_ZH = re.compile(r"[\u4e00-\u9fff][,:;?][\u4e00-\u9fff]")

PROSE_SKIP_TAGS: Set[str] = {"head", "script", "style", "svg", "code", "pre"}
BLOCK_BREAK_TAGS: Set[str] = {
    "head", "script", "style", "svg", "code", "pre",
    "p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6",
    "td", "th", "tr", "section", "article", "header", "footer",
    "main", "aside", "nav", "blockquote", "summary", "details", "br", "hr",
}


class QualityHTMLScanner(HTMLParser):
    """单遍扫描页面中的禁止 class、组件计数以及用于标点检查的中文正文片段。"""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.skip_depth: Dict[str, int] = {}
        self.buf: List[str] = []
        self.buf_line = 1
        self.prose_blocks: List[Tuple[int, str]] = []
        self.banned_class_hits: List[Tuple[int, str, str]] = []  # (line, tag, cls)
        self.pre_count = 0
        self.table_count = 0
        self.mathblock_count = 0
        self.lab_count = 0

    def _flush(self) -> None:
        if self.buf:
            text = "".join(self.buf)
            if text.strip():
                self.prose_blocks.append((self.buf_line, text))
            self.buf = []

    def _inspect_tag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        line, _ = self.getpos()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        classes = attr_map.get("class", "").split()
        for cls in classes:
            if cls in BANNED_CLASSES:
                self.banned_class_hits.append((line, t, cls))
        if t == "pre":
            self.pre_count += 1
        elif t == "table":
            self.table_count += 1
        if "mathblock" in classes:
            self.mathblock_count += 1
        if "data-lab" in attr_map:
            self.lab_count += 1

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        self._inspect_tag(t, attrs)
        if t in BLOCK_BREAK_TAGS:
            self._flush()

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        self._inspect_tag(t, attrs)
        if t in PROSE_SKIP_TAGS:
            self._flush()
            self.skip_depth[t] = self.skip_depth.get(t, 0) + 1
        elif t in BLOCK_BREAK_TAGS:
            self._flush()

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if self.skip_depth.get(t, 0) > 0:
            self.skip_depth[t] -= 1
            self._flush()
        elif t in BLOCK_BREAK_TAGS:
            self._flush()

    def handle_data(self, data: str) -> None:
        if any(v > 0 for v in self.skip_depth.values()):
            return
        if not self.buf:
            self.buf_line = self.getpos()[0]
        self.buf.append(data)

    def close(self) -> None:
        super().close()
        self._flush()


def count_net_han(raw: str) -> int:
    m = RE_MAIN.search(raw)
    body = m.group(0) if m else raw
    body = RE_SCRIPT.sub(" ", body)
    body = RE_STYLE.sub(" ", body)
    body = RE_SVG.sub(" ", body)
    body = RE_COMMENT.sub(" ", body)
    body = RE_TAG.sub(" ", body)
    body = html_mod.unescape(body)
    return len(RE_HAN.findall(body))


def extract_h1(raw: str, fallback: str) -> str:
    m = RE_H1.search(raw)
    if not m:
        return fallback
    text = RE_TAG.sub("", m.group(1))
    return re.sub(r"\s+", " ", html_mod.unescape(text)).strip() or fallback


def check_svg_block(svg_raw: str) -> Optional[str]:
    try:
        root = ET.fromstring(svg_raw)
    except ET.ParseError as exc:
        return "SVG XML 解析失败: {}".format(exc)

    geom_count = 0
    rect_line_count = 0

    def walk(elem: ET.Element, in_defs: bool) -> None:
        nonlocal geom_count, rect_line_count
        local = elem.tag.split("}")[-1].lower()
        if local == "defs":
            in_defs = True
        if not in_defs:
            if local in GEOM_TAGS:
                geom_count += 1
            elif local in ("rect", "line"):
                rect_line_count += 1
        for child in elem:
            walk(child, in_defs)

    walk(root, False)
    if geom_count == 0 and rect_line_count < 3:
        return "疑似纯文字框假图 (几何图元=0, rect+line={})".format(rect_line_count)
    return None


def find_phrase_hits(raw: str) -> List[Tuple[int, str, str]]:
    """在去除 script/style/注释/标签后的文本中查找禁用乱语词, 返回 (行号, 词, 片段)。"""
    hits: List[Tuple[int, str, str]] = []
    cleaned_lines = raw.splitlines()
    for lineno, line in enumerate(cleaned_lines, 1):
        plain = html_mod.unescape(RE_TAG.sub(" ", line))
        for phrase in BANNED_PHRASES:
            idx = plain.find(phrase)
            if idx != -1:
                s = max(0, idx - 12)
                e = min(len(plain), idx + len(phrase) + 12)
                hits.append((lineno, phrase, plain[s:e].strip()))
    return hits


def disp_width(text: str) -> int:
    return sum(2 if unicodedata.east_asian_width(c) in "WF" else 1 for c in text)


def ljust_disp(text: str, width: int) -> str:
    return text + " " * max(0, width - disp_width(text))


def rjust_disp(text: str, width: int) -> str:
    return " " * max(0, width - disp_width(text)) + text


def main() -> int:
    chapter_names = ["chapter-{:02d}.html".format(i) for i in range(CHAPTER_COUNT)]
    failures: List[str] = []

    total_han = 0
    total_svg = 0
    total_pre = 0
    total_table = 0
    total_math = 0
    total_lab = 0

    header = "{} {} {} {} {} {} {}  {}".format(
        ljust_disp("章节文件", 16),
        rjust_disp("净汉字", 7),
        rjust_disp("SVG", 4),
        rjust_disp("PRE", 4),
        rjust_disp("TABLE", 5),
        rjust_disp("MATH", 5),
        rjust_disp("LAB", 4),
        "标题",
    )
    print(header)
    print("-" * 82)

    for name in chapter_names:
        path = BASE_DIR / name
        if not path.exists():
            failures.append("{}: 缺少必需章节文件".format(name))
            print("{:<16} {:>7}".format(name, "MISSING"))
            continue

        raw = path.read_text(encoding="utf-8")
        han = count_net_han(raw)
        title = extract_h1(raw, name)

        svgs = RE_SVG.findall(raw)
        if len(svgs) < MIN_CHAPTER_SVG:
            failures.append("{}: SVG 数量不足 ({} < {})".format(name, len(svgs), MIN_CHAPTER_SVG))
        for idx, svg_raw in enumerate(svgs, 1):
            err = check_svg_block(svg_raw)
            if err:
                failures.append("{} SVG #{}: {}".format(name, idx, err))

        scanner = QualityHTMLScanner()
        scanner.feed(raw)
        scanner.close()

        total_han += han
        total_svg += len(svgs)
        total_pre += scanner.pre_count
        total_table += scanner.table_count
        total_math += scanner.mathblock_count
        total_lab += scanner.lab_count

        if han < MIN_CHAPTER_HAN:
            failures.append("{}: 净汉字不足 ({:,} < {:,})".format(name, han, MIN_CHAPTER_HAN))

        for line, tag, cls in scanner.banned_class_hits:
            failures.append('{}:{} 禁止旧版高亮 class="{}" (<{}>)'.format(name, line, cls, tag))

        for line, phrase, snippet in find_phrase_hits(raw):
            failures.append('{}:{} 命中禁用词 "{}": {}'.format(name, line, phrase, snippet))

        for line, block in scanner.prose_blocks:
            for m in RE_HALFWIDTH_IN_ZH.finditer(block):
                s = max(0, m.start() - 12)
                e = min(len(block), m.end() + 12)
                snippet = block[s:e].replace("\n", " ").strip()
                failures.append("{}:{} 中文正文半角标点: ...{}...".format(name, line, snippet))

        print("{:<16} {:>7,d} {:>4d} {:>4d} {:>5d} {:>5d} {:>4d}  {}".format(
            name,
            han,
            len(svgs),
            scanner.pre_count,
            scanner.table_count,
            scanner.mathblock_count,
            scanner.lab_count,
            title,
        ))

    # 对辅助页面 (index/glossary/about) 同样执行旧版烂点与标点防回潮检查
    for name in EXTRA_PAGES:
        path = BASE_DIR / name
        if not path.exists():
            continue
        raw = path.read_text(encoding="utf-8")
        scanner = QualityHTMLScanner()
        scanner.feed(raw)
        scanner.close()
        for line, tag, cls in scanner.banned_class_hits:
            failures.append('{}:{} 禁止旧版高亮 class="{}" (<{}>)'.format(name, line, cls, tag))
        for line, phrase, snippet in find_phrase_hits(raw):
            failures.append('{}:{} 命中禁用词 "{}": {}'.format(name, line, phrase, snippet))
        for line, block in scanner.prose_blocks:
            for m in RE_HALFWIDTH_IN_ZH.finditer(block):
                s = max(0, m.start() - 12)
                e = min(len(block), m.end() + 12)
                snippet = block[s:e].replace("\n", " ").strip()
                failures.append("{}:{} 中文正文半角标点: ...{}...".format(name, line, snippet))

    print("-" * 82)
    print(
        "全书总计 ({} 章): 净汉字 {:,} (门槛 >= {:,}) | SVG {} | <pre> {} | <table> {} | "
        ".mathblock {} | data-lab {}".format(
            CHAPTER_COUNT,
            total_han,
            MIN_TOTAL_HAN,
            total_svg,
            total_pre,
            total_table,
            total_math,
            total_lab,
        )
    )

    if total_han < MIN_TOTAL_HAN:
        failures.append("全书总正文净汉字不足: {:,} < {:,}".format(total_han, MIN_TOTAL_HAN))

    if failures:
        print("\n质量门禁告警 ({} 处):".format(len(failures)))
        for item in failures[:60]:
            print("  - {}".format(item))
        if len(failures) > 60:
            print("  ... 其余 {} 处告警已折叠".format(len(failures) - 60))
        return 1

    print("质量门禁通过: 全部硬指标达标, 0 处旧版烂点回潮, 0 处中文半角标点")
    return 0


if __name__ == "__main__":
    sys.exit(main())
