"""覆盖 ex01 / ex03 / ex04 / ex05 / ex06 的核心数学与防未来函数单元测试。

运行方式:
    python3 -m unittest discover -s examples -p 'test_*.py' -v
"""

import copy
import math
import unittest
from types import SimpleNamespace

from common import annual_return, annual_vol, load_universe, sharpe
import ex01_factors as ex01
import ex03_lookahead as ex03
import ex04_neutral as ex04
import ex05_portfolio_opt as ex05
import ex06_cta_trend as ex06


class Ex01FactorsTest(unittest.TestCase):
    def test_spearman_rank_ic_boundaries(self):
        self.assertAlmostEqual(
            ex01.spearman_rank_ic([1, 2, 3, 4, 5], [10, 20, 30, 40, 50]), 1.0
        )
        self.assertAlmostEqual(
            ex01.spearman_rank_ic([1, 2, 3, 4, 5], [50, 40, 30, 20, 10]), -1.0
        )
        # 常数向量或过短样本不应抛除零异常,返回 0
        self.assertEqual(ex01.spearman_rank_ic([3, 3, 3, 3], [1, 2, 3, 4]), 0.0)
        self.assertEqual(ex01.spearman_rank_ic([1], [2]), 0.0)
        self.assertEqual(ex01.spearman_rank_ic([1, 2], [1, 2, 3]), 0.0)
        # 带并列值的结果应严格落在 [-1, 1]
        ic = ex01.spearman_rank_ic([1, 1, 2, 3, 3], [10, 20, 20, 30, 40])
        self.assertGreaterEqual(ic, -1.0)
        self.assertLessEqual(ic, 1.0)
        self.assertGreater(ic, 0.8)

    def test_quintile_returns_monotonicity(self):
        stocks, _ = load_universe()
        groups = ex01.quintile_returns(stocks, [300, 340, 380, 420, 460])
        self.assertEqual(len(groups), 5)
        self.assertGreater(groups[-1], groups[0])
        # 在默认合成股票池上五组平均未来收益应单调递增
        for i in range(4):
            self.assertLess(groups[i], groups[i + 1])

    def test_factors_at_does_not_peek_future(self):
        stocks, _ = load_universe(n_stocks=20, n_days=120, seed=7)
        t = 80
        base_scores = ex01.factors_at(stocks, t)
        mutated = copy.deepcopy(stocks)
        for s in mutated:
            for k in range(t + 1, len(s.prices)):
                s.prices[k] *= 5.0
        self.assertEqual(base_scores, ex01.factors_at(mutated, t))


class Ex03LookaheadTest(unittest.TestCase):
    def test_cheat_beats_honest(self):
        stocks, _ = load_universe()
        honest = ex03._nav(True, stocks)
        cheat = ex03._nav(False, stocks)
        self.assertTrue(all(math.isfinite(v) and v > 0 for v in honest))
        self.assertTrue(all(math.isfinite(v) and v > 0 for v in cheat))
        self.assertGreater(cheat[-1], honest[-1])
        self.assertGreater(annual_return(cheat), annual_return(honest))

    def test_honest_nav_does_not_peek_future(self):
        stocks, _ = load_universe(n_stocks=30, n_days=120, seed=9)
        t_cut = 80
        base = ex03._nav(True, stocks)
        mutated = copy.deepcopy(stocks)
        for s in mutated:
            for k in range(t_cut + 1, len(s.prices)):
                s.prices[k] *= 3.0
        after = ex03._nav(True, mutated)
        self.assertEqual(base[:t_cut + 1], after[:t_cut + 1])


class Ex04NeutralTest(unittest.TestCase):
    def test_hedge_reduces_volatility_significantly(self):
        stocks, bench = load_universe()
        long_nav, neutral_nav = ex04.simulate_neutral(stocks, bench)
        self.assertTrue(all(math.isfinite(v) and v > 0 for v in long_nav))
        self.assertTrue(all(math.isfinite(v) and v > 0 for v in neutral_nav))
        self.assertLess(annual_vol(neutral_nav), annual_vol(long_nav) * 0.6)

    def test_perfect_beta_one_market_move_cancels_out(self):
        # 构造所有股票与基准完全同涨同跌的纯市场波动场景,验证 Beta=1 对冲完全抵消方向风险
        n_days = 120
        bench = [100.0]
        for t in range(1, n_days + 1):
            r = 0.03 if t % 2 == 1 else -0.025
            bench.append(bench[-1] * (1.0 + r))
        stocks = [
            SimpleNamespace(
                code=f"M{i:02d}",
                quality=float(i) / 25.0,
                drift=0.0,
                base_vol=0.01,
                prices=list(bench),
                opens=list(bench),
            )
            for i in range(25)
        ]
        long_nav, neutral_nav = ex04.simulate_neutral(stocks, bench, beta=1.0)
        # 首次建仓在 t=80,建仓后的纯多头随大盘剧烈震荡,而对冲后净值纹丝不动
        post_long = long_nav[81:]
        post_neutral = neutral_nav[81:]
        self.assertGreater(annual_vol(post_long), 0.20)
        self.assertAlmostEqual(annual_vol(post_neutral), 0.0, places=10)


class Ex05PortfolioOptTest(unittest.TestCase):
    def test_weights_normalized_and_euler_decomposition(self):
        _, returns_by_asset = ex05.generate_asset_returns()
        cov = ex05.covariance_matrix(returns_by_asset)
        solvers = [
            ex05.solve_equal_weight(len(returns_by_asset)),
            ex05.solve_inverse_vol(cov),
            ex05.solve_risk_parity(cov),
        ]
        for w in solvers:
            self.assertAlmostEqual(sum(w), 1.0, places=9)
            self.assertTrue(all(x > 0 for x in w))
            rc = ex05.risk_contributions(w, cov)
            self.assertAlmostEqual(sum(rc), ex05.portfolio_vol(w, cov), places=10)
            shares = ex05.risk_contribution_shares(w, cov)
            self.assertAlmostEqual(sum(shares), 1.0, places=9)

    def test_equal_weight_vs_risk_parity_balance(self):
        _, returns_by_asset = ex05.generate_asset_returns()
        cov = ex05.covariance_matrix(returns_by_asset)

        eq_shares = ex05.risk_contribution_shares(ex05.solve_equal_weight(4), cov)
        self.assertGreater(eq_shares[0] + eq_shares[1], 0.75)

        rp_w = ex05.solve_risk_parity(cov)
        rp_shares = ex05.risk_contribution_shares(rp_w, cov)
        self.assertLess(max(rp_shares) - min(rp_shares), 0.01)
        for share in rp_shares:
            self.assertAlmostEqual(share, 0.25, places=4)

    def test_risk_parity_matches_inverse_vol_when_uncorrelated(self):
        # 资产两两不相关(对角协方差矩阵)时,风险平价的解析解恰好等于逆波动率加权
        diag_cov = [
            [0.04, 0.0, 0.0],
            [0.0, 0.09, 0.0],
            [0.0, 0.0, 0.01],
        ]
        inv_w = ex05.solve_inverse_vol(diag_cov)
        rp_w = ex05.solve_risk_parity(diag_cov)
        for a, b in zip(inv_w, rp_w):
            self.assertAlmostEqual(a, b, places=6)

    def test_risk_parity_converges_with_strong_negative_correlation(self):
        # 含强正相关(+0.85)与负相关(-0.40)的人造协方差矩阵
        vols = [0.20, 0.25, 0.06]
        corr = [
            [1.00, 0.85, -0.40],
            [0.85, 1.00, -0.35],
            [-0.40, -0.35, 1.00],
        ]
        cov = [[vols[i] * vols[j] * corr[i][j] for j in range(3)] for i in range(3)]
        rp_w = ex05.solve_risk_parity(cov)
        shares = ex05.risk_contribution_shares(rp_w, cov)
        self.assertAlmostEqual(sum(rp_w), 1.0, places=9)
        self.assertTrue(all(x > 0 for x in rp_w))
        self.assertLess(max(shares) - min(shares), 1e-6)


class Ex06CtaTrendTest(unittest.TestCase):
    def test_signal_and_target_position_strictly_no_lookahead(self):
        assets = ex06.load_futures_universe(n_days=240, seed=42)
        closes = assets[0].closes
        for t in (10, 59, 60, 100, 150, 200):
            base_sig = ex06.trend_signal(closes, t)
            base_pos = ex06.target_position(closes, t, vol_target=0.10)

            # 剧烈篡改 t 日之后的未来价格(暴涨 10 倍 / 暴跌 95% / 倒序)
            future_spike = closes[:t + 1] + [p * 10.0 for p in closes[t + 1:]]
            future_crash = closes[:t + 1] + [p * 0.05 for p in closes[t + 1:]]
            future_rev = closes[:t + 1] + list(reversed(closes[t + 1:]))

            for mutated in (future_spike, future_crash, future_rev):
                self.assertEqual(ex06.trend_signal(mutated, t), base_sig)
                self.assertEqual(
                    ex06.target_position(mutated, t, vol_target=0.10), base_pos
                )

    def test_backtest_causality_future_mutation_does_not_alter_past_nav(self):
        asset = ex06.load_futures_universe(n_days=240, seed=42)[0]
        t_cut = 140
        base_nav, _, _ = ex06.backtest_single(asset, vol_target=0.10)

        mutated = ex06.FuturesAsset(
            asset.name,
            asset.base_vol,
            asset.opens[:t_cut + 1] + [p * 4.0 for p in asset.opens[t_cut + 1:]],
            asset.closes[:t_cut + 1] + [p * 4.0 for p in asset.closes[t_cut + 1:]],
        )
        mutated_nav, _, _ = ex06.backtest_single(mutated, vol_target=0.10)
        self.assertEqual(base_nav[:t_cut + 1], mutated_nav[:t_cut + 1])

    def test_trend_signal_direction_and_warmup(self):
        uptrend = [100.0 + 0.5 * k for k in range(100)]
        downtrend = [200.0 - 0.5 * k for k in range(100)]
        # 预热期(不足 LONG_WIN=60 根价格)信号必须为 0
        self.assertEqual(ex06.trend_signal(uptrend, 0), 0.0)
        self.assertEqual(ex06.trend_signal(uptrend, ex06.LONG_WIN - 2), 0.0)
        # 趋势建立后:上涨做多 +1,下跌做空 -1
        self.assertEqual(ex06.trend_signal(uptrend, 80), 1.0)
        self.assertEqual(ex06.trend_signal(downtrend, 80), -1.0)

    def test_vol_target_scales_inversely_with_volatility(self):
        # 构造两条同为上涨趋势、但日波动幅度相差 2 倍的序列,验证定仓仓位按波动反比缩放
        low_vol = [100.0]
        high_vol = [100.0]
        for k in range(1, 100):
            r_low = 0.002 + (0.004 if k % 2 == 0 else -0.004)
            r_high = 0.002 + (0.008 if k % 2 == 0 else -0.008)
            low_vol.append(low_vol[-1] * (1.0 + r_low))
            high_vol.append(high_vol[-1] * (1.0 + r_high))

        pos_low = ex06.target_position(low_vol, 90, vol_target=0.10, max_leverage=10.0)
        pos_high = ex06.target_position(high_vol, 90, vol_target=0.10, max_leverage=10.0)
        self.assertGreater(pos_low, 0.0)
        self.assertGreater(pos_high, 0.0)
        self.assertAlmostEqual(pos_low / pos_high, 2.0, places=1)

    def test_multi_asset_vol_target_portfolio_metrics(self):
        assets = ex06.load_futures_universe()
        single_sharpes = []
        single_vols = []
        for asset in assets:
            nav, _, _ = ex06.backtest_single(asset, vol_target=None)
            self.assertTrue(all(math.isfinite(v) and v > 0 for v in nav))
            single_sharpes.append(sharpe(nav))
            single_vols.append(annual_vol(nav))

        port_nav, sleeve_rets, _ = ex06.backtest_portfolio(assets, target_vol=ex06.TARGET_VOL)
        self.assertTrue(all(math.isfinite(v) and v > 0 for v in port_nav))
        self.assertEqual(len(sleeve_rets), len(assets))
        self.assertGreater(sharpe(port_nav), sum(single_sharpes) / len(single_sharpes))
        self.assertLess(annual_vol(port_nav), max(single_vols))


if __name__ == "__main__":
    unittest.main()
