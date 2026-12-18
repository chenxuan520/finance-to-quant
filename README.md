# 从金融零基础到量化研究者

面向计算机与理工科背景读者的金融与量化交互式中文电子书（v2.0 架构）。全书从「真实财富与货币」的第一性原理出发，一路拆解股票、债券、基金、期货、期权、宏观传导、市场微结构、A 股交易制度、财报与风险收益、因子研究、点时数据工程、回测引擎、机器学习、组合优化、四大主流策略与工程实战，并附国家兴衰、金融危机史与个人金融底盘三篇硬核番外；全书共 **7 部分 30 章**，配套原创原理图解、**12 个可拖动浏览器交互实验台** 与 **6 套零第三方依赖可运行 Python 量化代码**。

## 在线阅读

- 🚀 **国内高速站（推荐，EdgeOne 加速）**：[https://books.androidftp.top/finance/](https://books.androidftp.top/finance/)
- 📖 **GitHub Pages**：[https://chenxuan520.github.io/finance-to-quant/](https://chenxuan520.github.io/finance-to-quant/)
- ⚡ **Cloudflare Pages**：[https://finance-to-quant.pages.dev/](https://finance-to-quant.pages.dev/)
- 📄 **PDF 版**：见本仓库 [Releases](https://github.com/chenxuan520/finance-to-quant/releases)

## 7 部分 30 章内容结构

全书第 0–26 章沿一条工程化主线层层推进：`金融底层 → 核心资产 → 市场机器 → 量化核心 → 策略谱系 → 代码实战`，第 27–29 章补上三篇硬核番外（标 `★` 为 8 个核心枢纽章节）：

| 部分 | 章节范围 | 核心脉络与重点章节 |
|---|---|---|
| 第一部分 · 金融底层：钱、信用与银行 | 第 0–3 章 | 真实财富与货币、通胀与现金流折现、利率与收益率曲线、商业银行账本与央行货币创造 |
| 第二部分 · 核心资产：现金流、权利与定价 | 第 4–9 章 | `★`第 4 章股票与 DCF 估值、`★`第 5 章债券久期凸性、基金与 ETF 套利、期货保证金、`★`第 8 章期权与波动率定价、汇率黄金与宏观周期 |
| 第三部分 · 市场机器：交易制度与数据 | 第 10–13 章 | `★`第 10 章限价订单簿与滑点、A 股制度与 T+1 账本、行情复权与三张财报、`★`第 13 章收益风险指标、有效前沿与凯利公式 |
| 第四部分 · 量化核心：因子、数据与回测 | 第 14–19 章 | 有效市场与行为金融、`★`第 15 章因子标准化与 IC 检验、点时数据（PIT）与时序切分、`★`第 17 章回测引擎与防过拟合、量化机器学习、`★`第 19 章组合优化、风险模型与拆单执行 |
| 第五部分 · 量化策略谱系 | 第 20–23 章 | 指数增强与风格约束、市场中性与负基差贴水账本、CTA 趋势跟踪与套利、高频交易与合规风控边界 |
| 第六部分 · 从零代码实战 | 第 24–26 章 | 从零写完指数增强回测引擎、市场中性模拟盘与联合保证金总账、从模拟盘到小实盘的十项上线检查 |
| 第七部分 · 番外与附录 | 第 27–29 章 + 附录 | 国家为什么有穷有富（增长、陷阱与人口周期）、危机四百年（从郁金香狂热到硅谷银行）、个人金融底盘（保险、社保与家庭分桶）、百余条专业术语速查表（支持正文点击弹窗）与关于本书 |

### 12 个浏览器交互实验台

正文嵌入 12 个零依赖实时交互实验台（由 `docs/finance-book/assets/labs.js` 驱动），支持拖动参数即时观察曲线与账本变化：

| 章节 | 实验台标识 | 动手体验内容 |
|---|---|---|
| 第 1 章 | `compound` | 复利终值与通胀购买力剪刀差 |
| 第 3 章 | `bank-balance` | 部分准备金货币乘数与资本充足率挤兑临界点 |
| 第 4 章 | `dcf-valuation` | DCF 现金流折现估值与折现率 WACC 敏感性 |
| 第 5 章 | `bond-pricing` | 债券价格—收益率曲线、修正久期切线与凸性直观 |
| 第 8 章 | `option-payoff` | 四种期权基础头寸、备兑开仓与跨式组合盈亏折线 |
| 第 10 章 | `orderbook` | 限价订单簿大额市价单逐档扫盘与真实滑点冲击 |
| 第 13 章 | `efficient-frontier` | 相关系数变化驱动的双资产马科维茨有效前沿弓起 |
| 第 13 章 | `kelly` | 全凯利、半凯利与过量下注的多路径复利增长与回撤分化 |
| 第 15 章 | `factor-ic` | 因子截面散点、五组分层柱状图与异常值对 Pearson IC / RankIC 的影响 |
| 第 17 章 | `backtest-cost` | 毛收益、年换手倍数与单边综合费率对多年净收益的侵蚀 |
| 第 17 章 | `lookahead` | 纯随机策略多重检验下样本内冠军与样本外塌缩对照 |
| 第 21 章 | `beta-hedge` | 市场中性 Beta 对冲归因瀑布与暴涨行情追保缺口 |

## 配套零依赖 Python 量化源码（`examples/`）

[`examples/`](examples/) 目录内置 6 套纯 Python 3 标准库实现的量化教学脚本（零第三方依赖、无需联网、可逐行对照正文 `code-walk` 精读），以及覆盖会计口径、成本扣除与防未来函数的单元测试：

| 脚本 | 对应章节 | 核心演示内容 |
|---|---|---|
| `examples/ex01_factors.py` | 第 15 章 | 价值、动量、低波、质量四因子横截面 Z-Score 合成、五组分层回测与 Spearman RankIC 检验 |
| `examples/ex02_index_enhance.py` | 第 20 / 24 章 | 股数与现金双轨账本：T 日收盘出信号、T+1 开盘先卖后买成交、双边万 13 费率与超额/跟踪误差/IR 核算 |
| `examples/ex03_lookahead.py` | 第 17 章 | 同一策略「偷看未来」与「诚实 T+1 成交」两条净值曲线对照，直击未来函数造假幻觉 |
| `examples/ex04_neutral.py` | 第 21 / 25 章 | 市场中性对冲账本：Beta 对冲手数、净暴露、保证金占用及对冲前后波动对比 |
| `examples/ex05_portfolio_opt.py` | 第 19 章 | 四类资产下等权（1/N）、逆波动率与真实风险平价（ERC）的权重、欧拉风险贡献占比与绩效对比 |
| `examples/ex06_cta_trend.py` | 第 22 章 | 三品种期货 MA20/MA60 双均线多空趋势、20 日实现波动率反比定仓、T+1 开盘成交与滑点/换月展期成本 |

一键运行全部示例与全量单元测试：

```bash
python3 examples/run_all.py
python3 -m unittest discover -s examples -p 'test_*.py' -v
```

## 本地预览与构建校验

本地启动静态服务预览全书（建议使用静态服务器而非 `file://` 打开，以完整启用全书搜索与术语自动弹窗）：

```bash
cd docs/finance-book
python3 -m http.server 8776 --bind 127.0.0.1
# 浏览器访问 http://127.0.0.1:8776/index.html
```

构建与静态质量校验命令（支持 Python 3.7+ / 3.12）：

```bash
python3 docs/finance-book/tools/build_book.py       # 核对 30 章清单、更新站点地图并串联全套静态校验
python3 docs/finance-book/tools/check_structure.py  # 33 个 HTML 页面标签结构与章节骨架校验
python3 docs/finance-book/tools/check_anchors.py    # 页内与跨页锚点完整性校验
python3 docs/finance-book/tools/check_links.py      # 本地链接与交互实验台引用校验
python3 docs/finance-book/tools/check_quality.py    # 全书 30 章体量、SVG 图解、标点与质量硬指标校验
```

## 学习声明与许可

- **免责声明**：本书全部文字、图解、交互实验与合成数据代码仅用于金融常识普及与量化工程学习研究，不构成任何投资建议或收益承诺。交易制度、税费与监管政策会随时间变化，任何实盘决策前请以交易所、监管机构及券商的最新官方文件为准。
- **双重许可**：
  - 电子书文字、图解与章节内容采用 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans) 授权（署名、非商业、相同方式共享，详见 `docs/finance-book/about.html`）。
  - 仓库全部代码（`examples/`、`docs/finance-book/tools/` 与前端脚本样式）采用 [MIT License](LICENSE) 开源。
