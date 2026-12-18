#!/usr/bin/env python3
"""
build_book.py — 电子书 (docs/finance-book) 构建验证与站点索引生成入口

对外兼容接口:
  ~/self/edgeone-books/scripts/build.sh 与 .github/workflows/deploy.yml 均调用:
      python3 docs/finance-book/tools/build_book.py
  100% 兼容系统 Python 3.7+ 与 CI Python 3.12。

职责:
  1. 校验 30 个手写章节 (chapter-00.html ~ chapter-29.html)、index.html、
     glossary.html、about.html (共 33 个 HTML 页面) 与核心静态资源完整存在;
  2. 校验 assets/book.js 中的 CHAPTERS 清单与磁盘 30 章及 <body data-chapter> 严格一致;
  3. 自动生成/更新 docs/finance-book/sitemap.xml 与 docs/finance-book/robots.txt;
  4. 依次调用同目录校验脚本 (check_structure / check_anchors / check_links / check_quality),
     任一失败返回非零退出码。

用法:
  python3 docs/finance-book/tools/build_book.py
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Tuple

TOOLS_DIR = Path(__file__).resolve().parent
BASE_DIR = TOOLS_DIR.parent

SITE_BASE_URL = "https://finance-to-quant.pages.dev"
CHAPTER_COUNT = 30
EXTRA_PAGES = ("index.html", "glossary.html", "about.html")
REQUIRED_ASSETS = (
    "assets/book.js",
    "assets/book.css",
    "assets/diagrams.css",
    "assets/labs.js",
    "assets/favicon.svg",
)
VALIDATORS = (
    "check_structure.py",
    "check_anchors.py",
    "check_links.py",
    "check_quality.py",
)

RE_CHAPTERS_BLOCK = re.compile(r"var\s+CHAPTERS\s*=\s*\[([\s\S]*?)\];")
RE_CHAPTER_OBJ = re.compile(r"\{([^{}]+)\}")
RE_FIELD = re.compile(r'(\w+)\s*:\s*"([^"]*)"')
RE_DATA_CHAPTER = re.compile(r'<body\b[^>]*\bdata-chapter="([^"]+)"', re.IGNORECASE)


def parse_book_js_chapters(book_js_path: Path) -> List[Dict[str, str]]:
    src = book_js_path.read_text(encoding="utf-8")
    m = RE_CHAPTERS_BLOCK.search(src)
    if not m:
        raise ValueError("在 {} 中未找到 var CHAPTERS = [...]".format(book_js_path.name))
    entries: List[Dict[str, str]] = []
    for obj_m in RE_CHAPTER_OBJ.finditer(m.group(1)):
        fields = {k: v for k, v in RE_FIELD.findall(obj_m.group(1))}
        if "num" in fields and "file" in fields:
            entries.append(fields)
    return entries


def validate_manifest_and_files() -> Tuple[List[Dict[str, str]], List[str]]:
    errors: List[str] = []
    expected_chapters = ["chapter-{:02d}.html".format(i) for i in range(CHAPTER_COUNT)]
    expected_set = set(expected_chapters)

    for rel in list(expected_chapters) + list(EXTRA_PAGES) + list(REQUIRED_ASSETS):
        if not (BASE_DIR / rel).exists():
            errors.append("缺少必需文件: {}".format(rel))

    stray = sorted(
        p.name for p in BASE_DIR.glob("chapter-*.html") if p.name not in expected_set
    )
    if stray:
        errors.append(
            "发现超出 00..{:02d} 范围的游离章节: {}".format(
                CHAPTER_COUNT - 1, ", ".join(stray)
            )
        )

    book_js = BASE_DIR / "assets/book.js"
    chapters: List[Dict[str, str]] = []
    if book_js.exists():
        try:
            chapters = parse_book_js_chapters(book_js)
        except ValueError as exc:
            errors.append(str(exc))
            return chapters, errors

        if len(chapters) != CHAPTER_COUNT:
            errors.append(
                "assets/book.js CHAPTERS 数量错误: 期望 {}, 实际 {}".format(
                    CHAPTER_COUNT, len(chapters)
                )
            )

        for idx, ch in enumerate(chapters):
            exp_num = str(idx)
            exp_file = "chapter-{:02d}.html".format(idx)
            if ch.get("num") != exp_num or ch.get("file") != exp_file:
                errors.append(
                    "CHAPTERS[{}] 清单不匹配: 期望 ({}, {}), 实际 ({}, {})".format(
                        idx, exp_num, exp_file, ch.get("num"), ch.get("file")
                    )
                )
                continue
            ch_path = BASE_DIR / exp_file
            if ch_path.exists():
                raw = ch_path.read_text(encoding="utf-8")
                dc_m = RE_DATA_CHAPTER.search(raw)
                actual_dc = dc_m.group(1).strip() if dc_m else None
                if actual_dc != exp_num:
                    errors.append(
                        '{} <body data-chapter> 与 book.js 不一致: 期望 "{}", 实际 {!r}'.format(
                            exp_file, exp_num, actual_dc
                        )
                    )

    return chapters, errors


def write_sitemap_and_robots() -> Tuple[Path, Path, int]:
    urls: List[str] = [SITE_BASE_URL + "/"]
    for i in range(CHAPTER_COUNT):
        urls.append("{}/chapter-{:02d}.html".format(SITE_BASE_URL, i))
    urls.append("{}/glossary.html".format(SITE_BASE_URL))
    urls.append("{}/about.html".format(SITE_BASE_URL))

    sitemap_lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc in urls:
        sitemap_lines.append("  <url><loc>{}</loc></url>".format(loc))
    sitemap_lines.append("</urlset>")
    sitemap_path = BASE_DIR / "sitemap.xml"
    sitemap_path.write_text("\n".join(sitemap_lines) + "\n", encoding="utf-8")

    robots_text = (
        "User-agent: *\n"
        "Allow: /\n"
        "\n"
        "Sitemap: {}/sitemap.xml\n"
    ).format(SITE_BASE_URL)
    robots_path = BASE_DIR / "robots.txt"
    robots_path.write_text(robots_text, encoding="utf-8")

    return sitemap_path, robots_path, len(urls)


def print_part_summary(chapters: List[Dict[str, str]]) -> None:
    if not chapters:
        return
    parts: List[Tuple[str, int]] = []
    for ch in chapters:
        part = ch.get("part", "未分组")
        if parts and parts[-1][0] == part:
            parts[-1] = (part, parts[-1][1] + 1)
        else:
            parts.append((part, 1))
    print("全书分部结构 (共 {} 章):".format(len(chapters)))
    for part_name, count in parts:
        print("  - {} ({} 章)".format(part_name, count))


def main() -> int:
    parser = argparse.ArgumentParser(description="构建与校验 docs/finance-book 静态电子书")
    parser.add_argument(
        "--skip-checks",
        action="store_true",
        help="仅生成 sitemap.xml 与 robots.txt 并核对清单, 跳过同目录四项校验脚本",
    )
    args = parser.parse_args()

    print("=== [build_book] 1/3 核对页面清单与 assets/book.js ===")
    chapters, manifest_errors = validate_manifest_and_files()
    print_part_summary(chapters)
    if manifest_errors:
        print("清单校验问题 ({} 处):".format(len(manifest_errors)))
        for err in manifest_errors:
            print("  - {}".format(err))
    else:
        print(
            "清单校验通过: {} 章 + {} 辅助页 (共 {} 个 HTML 页面) + {} 静态资源 + book.js CHAPTERS 全部一致".format(
                CHAPTER_COUNT,
                len(EXTRA_PAGES),
                CHAPTER_COUNT + len(EXTRA_PAGES),
                len(REQUIRED_ASSETS),
            )
        )

    print("\n=== [build_book] 2/3 生成 sitemap.xml 与 robots.txt ===")
    sitemap_path, robots_path, url_count = write_sitemap_and_robots()
    print("已更新 {} ({} 条 URL)".format(sitemap_path.relative_to(BASE_DIR.parent.parent), url_count))
    print("已更新 {}".format(robots_path.relative_to(BASE_DIR.parent.parent)))

    failed_steps: List[str] = []
    if manifest_errors:
        failed_steps.append("manifest")

    if not args.skip_checks:
        print("\n=== [build_book] 3/3 执行同目录全套校验脚本 ===", flush=True)
        for script_name in VALIDATORS:
            script_path = TOOLS_DIR / script_name
            print("\n>>> 运行 {}".format(script_name), flush=True)
            proc = subprocess.run([sys.executable, str(script_path)])
            if proc.returncode != 0:
                failed_steps.append(script_name)

    print("\n=== [build_book] 汇总 ===", flush=True)
    if failed_steps:
        print("构建校验未通过, 失败环节: {}".format(", ".join(failed_steps)))
        return 1
    print("构建校验全部通过 (Python {})".format(sys.version.split()[0]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
