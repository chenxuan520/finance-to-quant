# Project Rules

## 1. 新版书籍架构（Source of Truth）

- **每章是独立手写语义 HTML**：`docs/finance-book/chapter-00.html` ~ `chapter-29.html`（共 30 章，含第七部分三篇番外：第 27 章《国家为什么有穷有富》、第 28 章《危机四百年》、第 29 章《个人金融底盘》），搭配独立页面 `index.html`、`glossary.html`、`about.html`（全站共 33 个 HTML 页面）与静态资源 `assets/book.css`、`assets/diagrams.css`、`assets/book.js`、`assets/labs.js`、`assets/favicon.svg`。
- **不再存在旧版 Python 生成器**：严禁引入集中式文本/HTML 批量拼接脚本或构建期正则自动包 `class="hl"` / `class="num"`。所有章节正文、SVG 图解、公式块（`.mathblock`）、表格与交互实验台挂载点（`data-lab="..."`）均直接在对应 `.html` 中维护；`docs/finance-book/assets/book.js` 的 `CHAPTERS` 清单必须与 30 章及 `<body data-chapter="N">` 保持严格一致。
- **Python 兼容性**：`docs/finance-book/tools/` 下全部脚本与 `examples/` 教学代码仅依赖 Python 标准库，且 **100% 兼容系统 Python 3.7+（`/usr/bin/python3`）与 CI / uv Python 3.12**（禁止使用 3.8+ 海象运算符 `:=`、3.9+ `str.removeprefix`、无 `from __future__ import annotations` 保护的 PEP 585 运行时泛型注解等高版本语法）。
- **外部构建兼容入口**：`~/self/edgeone-books/scripts/build.sh` 与 `.github/workflows/deploy.yml` 统一调用 `python3 docs/finance-book/tools/build_book.py`，该脚本负责核对清单、生成 `docs/finance-book/sitemap.xml` 与 `docs/finance-book/robots.txt`，并串联执行全部静态门禁。

## 2. 每次改动的必跑验证门禁

任何改动——哪怕只改一行代码或一个汉字——在宣称完成前都必须完成对应验证：

### 2.1 构建与全套静态门禁（改任何页面、资源或脚本后必跑）

```bash
python3 docs/finance-book/tools/build_book.py
python3 docs/finance-book/tools/check_structure.py
python3 docs/finance-book/tools/check_anchors.py
python3 docs/finance-book/tools/check_links.py
python3 docs/finance-book/tools/check_quality.py
```

- 如改动了 `docs/finance-book/tools/` 脚本，必须分别在系统 **Python 3.7**（`/usr/bin/python3`）和 **Python 3.12**（如 `$HOME/.local/share/uv/python/cpython-3.12-linux-x86_64-gnu/bin/python3.12`）下双版本实跑通过。
- 如改动了 `assets/book.js` 或 `assets/labs.js`，同时执行 `node --check docs/finance-book/assets/book.js && node --check docs/finance-book/assets/labs.js`。

### 2.2 配套量化源码与单元测试（改 `examples/` 或涉及数值口径后必跑）

```bash
python3 -m unittest discover -s examples -p 'test_*.py' -v
python3 examples/run_all.py
```

### 2.3 浏览器 MCP 渲染实测（改排版、CSS、JS、导航、滚动、SVG、实验台或阅读体验后必跑）

- 不能只凭代码审查、静态检查通过或历史结论假定页面正常；必须启动本地静态服务并用浏览器 MCP 实测当前渲染结果：
  - 桌面端（如 `1440×900`）：检查三栏布局不重叠、左右栏滚动常驻、右侧本章目录高亮与跳转对齐、代码复制与全书搜索正常、术语弹窗正常、交互实验台滑杆响应正常、SVG 无文字重叠与出界；
  - 移动端（如 `390×844`）：检查 `scrollWidth === clientWidth`（0 页面级横向溢出）、抽屉目录可开合、SVG 与表格容器自适应。

### 2.4 Reviewer 审计规则

- 任何涉及正文事实、通俗可读性、章节结构、字数规模、图解语义或关键版式的修改，均须重跑静态检查并走对应 reviewer 审查路径，更新 `docs/finance-book/reviews/reviewer-audit.md` 证据记录。
- Reviewer 的“通过”结论只绑定当时被审查的版本；此后任何改动都会让旧结论失效，不得用历史通过记录替代当前版本的实测与复审。
