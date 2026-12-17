"""示例 6:CTA 趋势跟踪与波动率定仓(对应第 22 章“CTA 趋势跟踪与波动率定仓”)

演示一套完整的商品/金融期货 CTA 趋势跟踪教学骨架:
  1. 3 个低相关合成期货品种(工业金属、农产品、国债期货),各自在趋势段与震荡段间切换;
  2. 经典双均线趋势信号(MA20 vs MA60,多空双向:+1 做多 / -1 做空);
  3. 波动率目标定仓(按过去 20 日实现波动率反比定仓,让不同波动率的品种贡献同等风险);
  4. 严格防未来函数的时间线:T 日收盘生成信号与目标仓位,T+1 日开盘成交,
     并扣除调仓滑点手续费与定期主力换月展期成本。

本文件只依赖 Python 标准库与 common.py。
"""

import math
import random

from common import TRADING_DAYS, annual_vol, report, sharpe

SHORT_WIN = 20          # 短均线窗口
LONG_WIN = 60           # 长均线窗口
VOL_WIN = 20            # 实现波动率估计窗口
TARGET_VOL = 0.10       # 多品种组合目标年化波动率(10%)
MAX_LEVERAGE = 3.0      # 单品种波动率定仓杠杆上限,防极低波时爆杠杆
COST_BPS = 5            # 调仓滑点 + 手续费(单边万 5)
ROLL_EVERY = 60         # 每 60 个交易日主力合约换月一次
ROLL_BPS = 4            # 换月展期滑点成本(万 4)
REBAL_BAND = 0.15       # 同方向波动率微调死区(15%):防波动率毛刺引起无谓日频碎单


# ---------------------------------------------------------------- 合成期货行情

class FuturesAsset:
    """单个期货品种的连续合约开盘/收盘价序列。"""

    def __init__(self, name, base_vol, opens, closes):
        self.name = name
        self.base_vol = base_vol
        self.opens = opens
        self.closes = closes


def _build_regime_series(n_days, base_vol, regimes, rng, price0=100.0):
    """生成带趋势段 + 震荡段切换的日度开盘/收盘价序列。

    regimes: list[(持续天数, 年化趋势漂移)],漂移为 0 表示震荡段。
    每日总方差按 30% 隔夜 + 70% 日内拆分,保证 T+1 开盘成交有真实隔夜跳空。
    """
    daily_vol = base_vol / math.sqrt(TRADING_DAYS)
    overnight_vol = daily_vol * math.sqrt(0.30)
    intraday_vol = daily_vol * math.sqrt(0.70)

    opens = [price0]
    closes = [price0]
    day = 0
    idx = 0
    while day < n_days:
        length, ann_drift = regimes[idx % len(regimes)]
        idx += 1
        daily_drift = ann_drift / TRADING_DAYS
        for _ in range(min(length, n_days - day)):
            prev_close = closes[-1]
            o = prev_close * math.exp(0.30 * daily_drift + rng.gauss(0.0, overnight_vol))
            c = o * math.exp(0.70 * daily_drift + rng.gauss(0.0, intraday_vol))
            opens.append(o)
            closes.append(c)
            day += 1
    return opens, closes


def load_futures_universe(n_days=1008, seed=42):
    """生成 3 个低相关、不同波动率层级、且趋势/震荡错峰出现的期货品种。"""
    rng = random.Random(seed)
    specs = [
        ("工业金属", 0.220, [
            (150, +0.42), (90, 0.0), (140, -0.38), (80, 0.0),
            (160, +0.44), (100, 0.0), (150, -0.36), (138, +0.34),
        ]),
        ("农产品", 0.160, [
            (90, 0.0), (160, -0.32), (80, 0.0), (170, +0.34),
            (100, 0.0), (150, -0.30), (88, 0.0), (170, +0.32),
        ]),
        ("国债期货", 0.045, [
            (180, +0.095), (90, 0.0), (170, -0.085), (80, 0.0),
            (190, +0.095), (98, 0.0), (200, +0.085),
        ]),
    ]
    assets = []
    for name, base_vol, regimes in specs:
        opens, closes = _build_regime_series(n_days, base_vol, regimes, rng)
        assets.append(FuturesAsset(name, base_vol, opens, closes))
    return assets


# ---------------------------------------------------------------- 信号与波动率定仓(严格点时)

def moving_average(prices, t, window):
    """截至 t 日收盘的简单移动平均,只读取 [t - window + 1, t]。"""
    if t < window - 1:
        return None
    segment = prices[t - window + 1:t + 1]
    return sum(segment) / window


def realized_vol(prices, t, window=VOL_WIN):
    """截至 t 日收盘的过去 window 日实现年化波动率,绝不访问 t 之后的数据。"""
    if t < window:
        return None
    rets = [prices[k] / prices[k - 1] - 1.0 for k in range(t - window + 1, t + 1)]
    if len(rets) < 2:
        return None
    mu = sum(rets) / len(rets)
    var = sum((r - mu) ** 2 for r in rets) / (len(rets) - 1)
    return math.sqrt(var) * math.sqrt(TRADING_DAYS)


def trend_signal(prices, t, short_win=SHORT_WIN, long_win=LONG_WIN):
    """双均线趋势信号(严格只使用 [0, t] 数据):MA20 > MA60 做多(+1),反之做空(-1)。"""
    if t < long_win - 1:
        return 0.0
    ma_short = moving_average(prices, t, short_win)
    ma_long = moving_average(prices, t, long_win)
    if ma_short > ma_long:
        return 1.0
    if ma_short < ma_long:
        return -1.0
    return 0.0


def target_position(prices, t, vol_target=None, short_win=SHORT_WIN,
                    long_win=LONG_WIN, vol_win=VOL_WIN, max_leverage=MAX_LEVERAGE):
    """在 t 日收盘后计算目标名义仓位(占账户权益的倍数),用于 t+1 日开盘执行。

    - vol_target is None: 固定等仓位(±1.0);
    - vol_target 给定: 波动率目标定仓 pos = signal * min(max_leverage, vol_target / vol_20d)。
    """
    sig = trend_signal(prices, t, short_win=short_win, long_win=long_win)
    if sig == 0.0:
        return 0.0
    if vol_target is None:
        return sig
    vol = realized_vol(prices, t, window=vol_win)
    if vol is None or vol <= 1e-8:
        return 0.0
    size = min(max_leverage, vol_target / vol)
    return sig * size


# ---------------------------------------------------------------- T+1 开盘执行回测

def backtest_single(asset, vol_target=None, cost_bps=COST_BPS,
                    roll_every=ROLL_EVERY, roll_bps=ROLL_BPS,
                    rebal_band=REBAL_BAND):
    """单品种 CTA 回测:T 日收盘出信号,T+1 日开盘成交并扣除滑点与换月成本。

    同方向仓位仅在目标偏离超过 rebal_band 时微调,信号翻向则立即执行。
    返回 (nav, daily_rets, annual_turnover)。
    """
    n_days = len(asset.closes) - 1
    pos = 0.0
    pending = 0.0
    nav = [1.0]
    daily_rets = []
    total_turnover = 0.0

    for t in range(1, n_days + 1):
        # 1) T-1 收盘到 T 开盘:旧仓位承担隔夜跳空收益
        overnight_ret = asset.opens[t] / asset.closes[t - 1] - 1.0
        pnl_overnight = pos * overnight_ret

        # 2) T 日开盘:执行 T-1 收盘后生成的目标仓位,并扣滑点与到期换月展期费
        same_dir = pos != 0.0 and pending * pos > 0.0
        if same_dir and abs(pending - pos) < rebal_band * abs(pos):
            target = pos
        else:
            target = pending

        traded = abs(target - pos)
        cost = traded * (cost_bps / 10000.0)
        total_turnover += traded
        pos = target

        if roll_every > 0 and t % roll_every == 0 and pos != 0.0:
            cost += abs(pos) * (roll_bps / 10000.0)
            total_turnover += abs(pos)

        # 3) T 日开盘到收盘:新仓位只赚成交后的日内涨跌
        intraday_ret = asset.closes[t] / asset.opens[t] - 1.0
        pnl_intraday = pos * intraday_ret

        day_ret = pnl_overnight + pnl_intraday - cost
        daily_rets.append(day_ret)
        nav.append(nav[-1] * (1.0 + day_ret))

        # 4) T 日收盘后:只用 [0, t] 数据生成 T+1 日开盘目标仓位
        pending = target_position(asset.closes, t, vol_target=vol_target)

    years = n_days / TRADING_DAYS
    return nav, daily_rets, (total_turnover / years if years > 0 else 0.0)


def backtest_portfolio(assets, target_vol=TARGET_VOL, cost_bps=COST_BPS,
                       roll_every=ROLL_EVERY, roll_bps=ROLL_BPS):
    """多品种波动率目标 CTA 组合回测。

    每个品种分到相等的风险预算 sleeve_vol = target_vol / sqrt(N):
    在低相关假设下,N 条等波趋势子策略叠加后的组合波动约落在 target_vol 附近。
    返回 (port_nav, sleeve_rets_by_name, total_annual_turnover)。
    """
    n_assets = len(assets)
    sleeve_vol = target_vol / math.sqrt(n_assets)
    sleeve_rets = {}
    total_turnover = 0.0

    for asset in assets:
        _, rets, to = backtest_single(
            asset,
            vol_target=sleeve_vol,
            cost_bps=cost_bps,
            roll_every=roll_every,
            roll_bps=roll_bps,
        )
        sleeve_rets[asset.name] = rets
        total_turnover += to

    n_days = len(assets[0].closes) - 1
    port_nav = [1.0]
    for t in range(n_days):
        day_ret = sum(sleeve_rets[a.name][t] for a in assets)
        port_nav.append(port_nav[-1] * (1.0 + day_ret))

    return port_nav, sleeve_rets, total_turnover


def correlation(xs, ys):
    """计算两个等长序列的 Pearson 相关系数。"""
    n = len(xs)
    if n < 2 or n != len(ys):
        return 0.0
    mx, my = sum(xs) / n, sum(ys) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(xs, ys))
    vx = sum((a - mx) ** 2 for a in xs)
    vy = sum((b - my) ** 2 for b in ys)
    denom = math.sqrt(vx * vy)
    return cov / denom if denom > 0 else 0.0


def _ann_vol_from_rets(rets):
    if len(rets) < 2:
        return 0.0
    mu = sum(rets) / len(rets)
    var = sum((r - mu) ** 2 for r in rets) / (len(rets) - 1)
    return math.sqrt(var) * math.sqrt(TRADING_DAYS)


def main():
    assets = load_futures_universe()
    n_days = len(assets[0].closes) - 1

    print(f"CTA 双均线趋势跟踪(MA{SHORT_WIN}/MA{LONG_WIN}) + 波动率定仓,共 {n_days} 个交易日")
    print(f"(T 日收盘出信号,T+1 开盘执行;单边滑点万 {COST_BPS},每 {ROLL_EVERY} 日换月万 {ROLL_BPS})\n")

    # 1) 单品种固定等仓位(±1.0)
    single_navs = {}
    single_sharpes = []
    single_vols = []
    for asset in assets:
        nav, _, to = backtest_single(asset, vol_target=None)
        single_navs[asset.name] = nav
        single_sharpes.append(sharpe(nav))
        single_vols.append(annual_vol(nav))
        report(f"{asset.name}(等仓位)", nav, turnover=to)

    # 2) 多品种等名义组合(各固定 ±1/N 仓位,作为过渡对照)
    eq_sleeve_rets = []
    eq_to = 0.0
    for asset in assets:
        _, rets, to = backtest_single(asset, vol_target=None)
        eq_sleeve_rets.append([r / len(assets) for r in rets])
        eq_to += to / len(assets)
    eq_port_nav = [1.0]
    for t in range(n_days):
        eq_port_nav.append(eq_port_nav[-1] * (1.0 + sum(sr[t] for sr in eq_sleeve_rets)))
    report("多品种等名义", eq_port_nav, turnover=eq_to)

    # 3) 多品种波动率目标组合
    port_nav, sleeve_rets, port_to = backtest_portfolio(assets, target_vol=TARGET_VOL)
    report("多品种波动率目标", port_nav, turnover=port_to)

    # 打印各品种子策略在波动率定仓后的实现波动(检查风险预算是否均衡)
    print("\n波动率定仓后各子策略实现年化波动(目标各约 {:.1%}):".format(TARGET_VOL / math.sqrt(len(assets))))
    for asset in assets:
        sv = _ann_vol_from_rets(sleeve_rets[asset.name])
        print(f"  {asset.name:<6s} 标的波动 {asset.base_vol:5.1%}  ->  子策略贡献波动 {sv:5.1%}")

    # 打印品种间基础收益相关性 & CTA 子策略收益相关性
    asset_rets = {
        a.name: [a.closes[t] / a.closes[t - 1] - 1.0 for t in range(1, n_days + 1)]
        for a in assets
    }
    names = [a.name for a in assets]
    print("\n品种间 CTA 子策略日收益相关性(低相关是跨品种分散的底气):")
    print("           " + "  ".join(f"{name:>6s}" for name in names))
    for n1 in names:
        vals = "  ".join(f"{correlation(sleeve_rets[n1], sleeve_rets[n2]):+6.2f}" for n2 in names)
        print(f"  {n1:<6s}  {vals}")

    mean_single_sharpe = sum(single_sharpes) / len(single_sharpes)
    port_sharpe = sharpe(port_nav)
    port_vol = annual_vol(port_nav)

    print(f"""
对照第 22 章“CTA 趋势跟踪与波动率定仓”读这份输出:
  - 同样是 MA{SHORT_WIN}/MA{LONG_WIN} 双均线,等名义仓位下 22% 波动的工业金属主导了盈亏,
    4.5% 波动的国债期货几乎听不见声音;
  - 加上 20 日实现波动率反比定仓后,三个差异悬殊的品种被拉到同一风险刻度,每个品种在自己的
    趋势段里都能贡献同等规模的收益;
  - 单品种等仓位平均夏普 {mean_single_sharpe:.2f},多品种波动率目标组合夏普升至 {port_sharpe:.2f},
    年化波动稳定在 {port_vol:.1%}(目标 {TARGET_VOL:.0%})——跨品种低相关 + 波动率定仓才是 CTA 的核心引擎。"""
    )

    # 严格自检断言
    for label, nav in list(single_navs.items()) + [("多品种等名义", eq_port_nav), ("多品种波动率目标", port_nav)]:
        assert all(math.isfinite(v) and v > 0 for v in nav), f"{label} 净值必须有限且为正"

    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            c = correlation(asset_rets[names[i]], asset_rets[names[j]])
            assert abs(c) < 0.30, f"{names[i]} 与 {names[j]} 标的应保持低相关,当前 {c:.2f}"

    assert port_sharpe > mean_single_sharpe, "多品种波动率目标组合夏普应高于单品种均值"
    assert port_vol < max(single_vols), "多品种波动率目标组合波动应低于最高波动单品种"


if __name__ == "__main__":
    main()
