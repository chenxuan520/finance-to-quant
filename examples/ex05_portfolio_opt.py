"""示例 5:组合优化与风险平价(对应第 19 章“组合优化与风险平价”)

用 4 类代表性资产(权益大盘、权益小盘、长期国债、商品趋势)演示三种经典权重求解器:
  1. 等权组合(1/N):资金均分,但股票把绝大部分波动吃光;
  2. 逆波动率加权(Inverse-Vol):只看协方差矩阵对角线(各自波动),忽略相关性;
  3. 真实风险平价(Risk Parity / ERC):用完整协方差矩阵 Σ,令各资产风险贡献
     RC_i = w_i * (Σw)_i / σ_p 完全相等(各占 25%)。

本文件只依赖 Python 标准库与 common.py。
"""

import math
import random

from common import TRADING_DAYS, annual_vol, report

ASSET_NAMES = ["权益大盘", "权益小盘", "长期国债", "商品趋势"]


# ---------------------------------------------------------------- 合成多资产数据

def generate_asset_returns(n_days=1008, seed=42):
    """生成 4 类资产的日收益序列(默认 4 年 = 1008 个交易日)。

    结构设计(公开、可手算验证):
    - 权益大盘 / 权益小盘:高波动(18% / 24%),共享同一个股市因子,相关性约 +0.80;
    - 长期国债:低波动(4.5%),与股市呈轻微负相关(约 -0.22,避险跷跷板);
    - 商品趋势:中等波动(11%),与股债均近似低相关(接近 0)。
    """
    rng = random.Random(seed)
    sqrt_dt = math.sqrt(TRADING_DAYS)

    # (年化漂移, 年化波动)
    specs = [
        (0.085, 0.180),     # 权益大盘
        (0.100, 0.240),     # 权益小盘
        (0.050, 0.045),     # 长期国债
        (0.080, 0.110),     # 商品趋势
    ]
    returns_by_asset = [[] for _ in specs]

    c_lc = math.sqrt(1.0 - 0.90 ** 2)
    c_sc = math.sqrt(1.0 - 0.88 ** 2)
    c_bd = math.sqrt(1.0 - 0.25 ** 2)
    c_cm = math.sqrt(1.0 - 0.05 ** 2 - 0.05 ** 2)

    for _ in range(n_days):
        z_eq = rng.gauss(0.0, 1.0)      # 共同股市因子
        z_rate = rng.gauss(0.0, 1.0)    # 利率/避险因子
        z_cmd = rng.gauss(0.0, 1.0)     # 商品独立因子
        shocks = [
            0.90 * z_eq + c_lc * rng.gauss(0.0, 1.0),
            0.88 * z_eq + c_sc * rng.gauss(0.0, 1.0),
            -0.25 * z_eq + c_bd * z_rate,
            0.05 * z_eq - 0.05 * z_rate + c_cm * z_cmd,
        ]
        for i, (ann_mu, ann_sigma) in enumerate(specs):
            r = ann_mu / TRADING_DAYS + (ann_sigma / sqrt_dt) * shocks[i]
            returns_by_asset[i].append(r)

    return list(ASSET_NAMES), returns_by_asset


# ---------------------------------------------------------------- 协方差与风险分解

def covariance_matrix(returns_by_asset):
    """计算年化协方差矩阵 Σ(n x n),采用样本协方差口径(除以 T - 1)。"""
    n = len(returns_by_asset)
    t_len = len(returns_by_asset[0])
    means = [sum(rs) / t_len for rs in returns_by_asset]
    cov = [[0.0] * n for _ in range(n)]
    for i in range(n):
        ri, mi = returns_by_asset[i], means[i]
        for j in range(i, n):
            rj, mj = returns_by_asset[j], means[j]
            s = sum((a - mi) * (b - mj) for a, b in zip(ri, rj))
            val = (s / (t_len - 1)) * TRADING_DAYS
            cov[i][j] = val
            cov[j][i] = val
    return cov


def correlation_matrix(cov):
    """由协方差矩阵 Σ 导出相关系数矩阵。"""
    n = len(cov)
    vols = [math.sqrt(max(cov[i][i], 0.0)) for i in range(n)]
    corr = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            denom = vols[i] * vols[j]
            corr[i][j] = cov[i][j] / denom if denom > 0 else 0.0
    return corr


def mat_vec(matrix, vec):
    """矩阵乘向量:返回 Σw。"""
    return [sum(row[j] * vec[j] for j in range(len(vec))) for row in matrix]


def portfolio_vol(weights, cov):
    """组合年化波动率 σ_p = sqrt(w^T Σ w)。"""
    sigma_w = mat_vec(cov, weights)
    var = sum(w * sw for w, sw in zip(weights, sigma_w))
    return math.sqrt(max(var, 0.0))


def risk_contributions(weights, cov):
    """各资产边际风险贡献乘以权重: RC_i = w_i * (Σw)_i / σ_p。

    由欧拉齐次定理,所有资产的 RC_i 之和严格等于组合总波动率 σ_p。
    """
    sigma_w = mat_vec(cov, weights)
    vol = math.sqrt(max(sum(w * sw for w, sw in zip(weights, sigma_w)), 0.0))
    if vol == 0.0:
        return [0.0] * len(weights)
    return [w * sw / vol for w, sw in zip(weights, sigma_w)]


def risk_contribution_shares(weights, cov):
    """各资产风险贡献占比: RC_i / σ_p,总和为 1。"""
    rc = risk_contributions(weights, cov)
    total = sum(rc)
    if total == 0.0:
        return [0.0] * len(weights)
    return [x / total for x in rc]


# ---------------------------------------------------------------- 三种权重求解器

def solve_equal_weight(n_assets):
    """方案 1:等权组合(1/N)。"""
    return [1.0 / n_assets] * n_assets


def solve_inverse_vol(cov):
    """方案 2:逆波动率加权(w_i ∝ 1 / σ_i),只用对角线波动,忽略相关性。"""
    inv_vols = [1.0 / math.sqrt(cov[i][i]) for i in range(len(cov))]
    total = sum(inv_vols)
    return [x / total for x in inv_vols]


def solve_risk_parity(cov, tol=1e-8, max_iter=2000):
    """方案 3:真实风险平价(Equal Risk Contribution,循环坐标下降法)。

    目标:寻找 w > 0 使所有资产的风险贡献 RC_i = w_i * (Σw)_i / σ_p 相等。
    等价凸优化问题(Spinu 2013 / Roncalli):
        min_{y > 0}  0.5 * y^T Σ y - (1 / n) * sum(ln(y_i))
    一阶最优条件对每个分量 i 给出二次方程:
        Σ_{ii} * y_i^2 + (sum_{j != i} Σ_{ij} * y_j) * y_i - 1 / n = 0
    其唯一正根有闭式解,即使存在负相关资产也单调全局收敛;最后归一 w = y / sum(y)。
    """
    n = len(cov)
    budget = 1.0 / n
    y = [1.0 / math.sqrt(cov[i][i]) for i in range(n)]

    for _ in range(max_iter):
        for i in range(n):
            a = cov[i][i]
            b = sum(cov[i][j] * y[j] for j in range(n) if j != i)
            disc = b * b + 4.0 * a * budget
            y[i] = (-b + math.sqrt(disc)) / (2.0 * a)

        total = sum(y)
        w = [val / total for val in y]
        shares = risk_contribution_shares(w, cov)
        if max(shares) - min(shares) < tol:
            return w

    total = sum(y)
    return [val / total for val in y]


# ---------------------------------------------------------------- 组合净值

def portfolio_nav(returns_by_asset, weights):
    """按固定权重每日再平衡计算组合净值序列(起始净值 1.0)。"""
    t_len = len(returns_by_asset[0])
    nav = [1.0]
    for t in range(t_len):
        day_ret = sum(w * returns_by_asset[i][t] for i, w in enumerate(weights))
        nav.append(nav[-1] * (1.0 + day_ret))
    return nav


def _fmt_vec(names, values):
    return "  ".join(f"{name} {val:5.1%}" for name, val in zip(names, values))


def main():
    names, returns_by_asset = generate_asset_returns()
    cov = covariance_matrix(returns_by_asset)
    corr = correlation_matrix(cov)

    print(f"4 类资产合成日收益({len(returns_by_asset[0])} 个交易日),年化波动与相关性结构:\n")
    header = "           " + "  ".join(f"{name:>6s}" for name in names)
    print(header)
    for i, name in enumerate(names):
        row_str = "  ".join(f"{corr[i][j]:+6.2f}" for j in range(len(names)))
        vol_i = math.sqrt(cov[i][i])
        print(f"  {name:<6s}  {row_str}   (年化波动 {vol_i:5.1%})")

    schemes = [
        ("等权组合(1/N)", solve_equal_weight(len(names))),
        ("逆波动率(InvVol)", solve_inverse_vol(cov)),
        ("风险平价(ERC)", solve_risk_parity(cov)),
    ]

    print("\n三种方案的资产权重与风险贡献占比(RC_i / σ_p):\n")
    results = {}
    for label, weights in schemes:
        shares = risk_contribution_shares(weights, cov)
        nav = portfolio_nav(returns_by_asset, weights)
        results[label] = (weights, shares, nav)
        print(f"  [{label}]")
        print(f"    权重分配: {_fmt_vec(names, weights)}")
        print(f"    风险贡献: {_fmt_vec(names, shares)}")

    print("\n组合绩效对比(年化按 252 日,无风险利率 3%):\n")
    for label, (_, _, nav) in results.items():
        report(label, nav)

    eq_weights, eq_shares, _ = results["等权组合(1/N)"]
    inv_weights, inv_shares, _ = results["逆波动率(InvVol)"]
    rp_weights, rp_shares, _ = results["风险平价(ERC)"]
    eq_equity_risk = eq_shares[0] + eq_shares[1]

    print(f"""
对照第 19 章“组合优化与风险平价”读这份输出:
  - 等权组合看似四类资产各放 25% 资金,实际权益大盘+小盘吃掉了 {eq_equity_risk:.1%} 的组合风险,
    长期国债几乎成了“气氛组”;资金等权完全不等于风险等权;
  - 逆波动率加权按 1/σ 给低波国债加了仓,但忽略了“大盘与小盘高度正相关({corr[0][1]:+.2f})、国债与股市
    负相关({corr[0][2]:+.2f})”的非对角信息,两只权益合起来仍占 {inv_shares[0] + inv_shares[1]:.1%} 风险;
  - 真实风险平价把完整协方差矩阵 Σ 放进求解器,进一步压缩高相关权益权重(合降至 {rp_weights[0] + rp_weights[1]:.1%})、
    把负相关国债权重抬升至 {rp_weights[2]:.1%},最终 4 类资产的风险贡献占比全部落在 25.0% 左右;
  - 本例用静态样本协方差演示权重与风险分解;实战里必须改用滚动历史窗口估计 Σ 并定期再平衡。"""
    )

    # 严格自检断言
    for label, (w, shares, nav) in results.items():
        assert abs(sum(w) - 1.0) < 1e-9, f"{label} 权重和必须为 1"
        assert all(x > 0 for x in w), f"{label} 权重必须全为正"
        assert abs(sum(shares) - 1.0) < 1e-9, f"{label} 风险贡献占比之和必须为 1"
        assert all(math.isfinite(v) and v > 0 for v in nav), f"{label} 净值必须有限且为正"
        assert abs(annual_vol(nav) - portfolio_vol(w, cov)) < 1e-9, "组合波动与 w^T Σ w 必须一致"

    assert eq_equity_risk > 0.75, "等权组合中两类股票资产应吃掉 >75% 风险"
    assert max(rp_shares) - min(rp_shares) < 0.01, "风险平价下最大与最小风险贡献占比差应 < 0.01"


if __name__ == "__main__":
    main()
