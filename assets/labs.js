/*
 * labs.js — 《从金融零基础到量化研究者》全书 12 个零依赖金融与量化互动实验台
 * 注册键名（12/12）：
 *   1. compound           (第 1 章)  复利、折现与通胀购买力曲线
 *   2. bank-balance       (第 3 章)  银行 T 型资产负债表、存款乘数与挤兑警报
 *   3. dcf-valuation      (第 4 章)  DCF 自由现金流折现估值器
 *   4. bond-pricing       (第 5 章)  债券价格-收益率曲线、麦考利久期与凸性
 *   5. option-payoff      (第 8 章)  期权到期盈亏折线图（6 种策略）
 *   6. orderbook          (第 10 章) 限价订单簿（LOB）逐档撮合与市价扫单滑点
 *   7. efficient-frontier (第 13 章) 马科维茨双资产有效前沿
 *   8. kelly              (第 13 章) 凯利公式与复利增长率双图模拟器
 *   9. factor-ic          (第 15 章) 因子截面 IC / RankIC 与五组分层实验台
 *  10. backtest-cost      (第 17 章) 换手率 × 交易成本侵蚀实验台
 *  11. lookahead          (第 17 章) 多重检验与过拟合假圣杯模拟器
 *  12. beta-hedge         (第 21 章) 市场中性 Beta 对冲、基差贴水与保证金账本
 */
(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";

  var C = {
    bg: "#08111f",
    canvas: "#070f1d",
    panel: "#0f1a2e",
    grid: "rgba(149, 176, 227, 0.14)",
    axis: "rgba(149, 176, 227, 0.42)",
    text: "#eef4ff",
    soft: "#b6c5e1",
    dim: "#8499bd",
    blue: "#6ac3ff",
    green: "#8ef0d1",
    gold: "#ffcf72",
    red: "#ff8fa3",
    blueSoft: "rgba(106, 195, 255, 0.22)",
    greenSoft: "rgba(142, 240, 209, 0.22)",
    goldSoft: "rgba(255, 207, 114, 0.22)",
    redSoft: "rgba(255, 143, 163, 0.22)"
  };

  /* ==================== 样式自动注入 ==================== */
  function injectStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("fin-labs-style")) return;
    var style = document.createElement("style");
    style.id = "fin-labs-style";
    style.textContent = [
      ".flab{",
      "  --flab-bg:#08111f;--flab-panel:#0f1a2e;--flab-card:rgba(12,23,42,0.88);",
      "  --flab-line:rgba(149,176,227,0.2);--flab-line-strong:rgba(149,176,227,0.36);",
      "  --flab-text:#eef4ff;--flab-soft:#b6c5e1;--flab-dim:#8499bd;",
      "  --flab-blue:#6ac3ff;--flab-green:#8ef0d1;--flab-gold:#ffcf72;--flab-red:#ff8fa3;",
      "  --flab-mono:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Liberation Mono',monospace;",
      "  display:block;width:100%;max-width:58rem;margin:0 auto;box-sizing:border-box;",
      "  border-radius:18px;border:1px solid rgba(106,195,255,0.24);overflow:hidden;",
      "  background:radial-gradient(circle at top right,rgba(106,195,255,0.08),transparent 42%),",
      "    radial-gradient(circle at bottom left,rgba(255,207,114,0.05),transparent 45%),",
      "    linear-gradient(180deg,rgba(15,26,46,0.96) 0%,rgba(9,18,34,0.98) 100%);",
      "  box-shadow:0 20px 56px rgba(0,0,0,0.38),inset 0 1px 0 rgba(255,255,255,0.05);",
      "  color:var(--flab-text);text-align:left;line-height:1.5;",
      "}",
      ".flab *,.flab *::before,.flab *::after{box-sizing:border-box;}",
      ".flab__head{",
      "  display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;",
      "  padding:0.85rem 1.15rem;border-bottom:1px solid var(--flab-line);",
      "  background:rgba(255,255,255,0.025);",
      "}",
      ".flab__head-left{display:flex;flex-direction:column;gap:0.2rem;min-width:0;flex:1 1 220px;}",
      ".flab__meta{display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;}",
      ".flab__badge{",
      "  display:inline-flex;align-items:center;gap:0.3rem;padding:0.12rem 0.52rem;",
      "  border-radius:999px;font-family:var(--flab-mono);font-size:0.72rem;font-weight:700;",
      "  letter-spacing:0.04em;color:var(--flab-gold);",
      "  background:rgba(255,207,114,0.12);border:1px solid rgba(255,207,114,0.3);",
      "}",
      ".flab__ch{font-family:var(--flab-mono);font-size:0.74rem;color:var(--flab-dim);}",
      ".flab h4.flab__title,.chapter .flab .flab__title{margin:0;font-size:1.05rem;font-weight:800;color:var(--flab-text);letter-spacing:0.01em;line-height:1.35;}",
      ".flab p.flab__sub,.chapter .flab p.flab__sub{margin:0;font-size:0.82rem;color:var(--flab-dim);line-height:1.5;}",
      ".flab__actions{display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;}",
      ".flab__btn{",
      "  appearance:none;display:inline-flex;align-items:center;gap:0.35rem;",
      "  padding:0.38rem 0.78rem;border-radius:10px;border:1px solid var(--flab-line-strong);",
      "  background:rgba(106,195,255,0.08);color:var(--flab-text);",
      "  font-size:0.8rem;font-weight:600;cursor:pointer;white-space:nowrap;",
      "  transition:background 140ms ease,border-color 140ms ease,transform 120ms ease;",
      "}",
      ".flab__btn:hover{background:rgba(106,195,255,0.18);border-color:var(--flab-blue);}",
      ".flab__btn:active{transform:translateY(1px);}",
      ".flab__btn--primary{",
      "  background:rgba(255,207,114,0.16);border-color:rgba(255,207,114,0.48);color:var(--flab-gold);",
      "}",
      ".flab__btn--primary:hover{background:rgba(255,207,114,0.26);border-color:var(--flab-gold);}",
      ".flab__body{padding:0.95rem 1.15rem 1.1rem;display:flex;flex-direction:column;gap:0.9rem;}",
      ".flab__toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem;}",
      ".flab__seg{display:flex;flex-wrap:wrap;gap:0.42rem;width:100%;}",
      ".flab__seg-btn{",
      "  appearance:none;flex:1 1 auto;min-width:96px;padding:0.46rem 0.7rem;",
      "  border-radius:10px;border:1px solid var(--flab-line);background:rgba(8,17,31,0.58);",
      "  color:var(--flab-soft);font-size:0.82rem;font-weight:600;cursor:pointer;",
      "  text-align:center;transition:all 140ms ease;",
      "}",
      ".flab__seg-btn:hover{border-color:rgba(106,195,255,0.45);color:var(--flab-text);}",
      ".flab__seg-btn.is-active{",
      "  background:linear-gradient(135deg,rgba(106,195,255,0.2),rgba(142,240,209,0.12));",
      "  border-color:var(--flab-blue);color:var(--flab-text);",
      "  box-shadow:0 0 0 1px rgba(106,195,255,0.25) inset;",
      "}",
      ".flab__controls{",
      "  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0.65rem 0.9rem;",
      "}",
      ".flab__controls--3{grid-template-columns:repeat(3,minmax(0,1fr));}",
      ".flab__controls--1{grid-template-columns:1fr;}",
      ".flab__ctl{",
      "  display:flex;flex-direction:column;gap:0.36rem;padding:0.58rem 0.75rem;",
      "  border-radius:12px;background:rgba(8,17,31,0.55);border:1px solid rgba(149,176,227,0.14);",
      "  min-width:0;",
      "}",
      ".flab__ctl-top{display:flex;align-items:baseline;justify-content:space-between;gap:0.5rem;}",
      ".flab__label{font-size:0.82rem;color:var(--flab-soft);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".flab__val{",
      "  font-family:var(--flab-mono);font-size:0.84rem;font-weight:700;color:var(--flab-gold);",
      "  font-variant-numeric:tabular-nums;white-space:nowrap;flex:0 0 auto;",
      "}",
      ".flab__range{",
      "  -webkit-appearance:none;appearance:none;width:100%;height:6px;margin:4px 0 2px;",
      "  border-radius:999px;outline:none;cursor:pointer;",
      "  background:linear-gradient(90deg,var(--flab-blue) var(--pct,50%),rgba(149,176,227,0.2) var(--pct,50%));",
      "}",
      ".flab__range::-webkit-slider-thumb{",
      "  -webkit-appearance:none;appearance:none;width:17px;height:17px;border-radius:50%;",
      "  background:var(--flab-gold);border:2.5px solid #08111f;",
      "  box-shadow:0 0 0 1px rgba(255,207,114,0.4),0 2px 8px rgba(0,0,0,0.45);cursor:pointer;",
      "  transition:transform 120ms ease;",
      "}",
      ".flab__range::-webkit-slider-thumb:hover{transform:scale(1.12);}",
      ".flab__range::-moz-range-thumb{",
      "  width:15px;height:15px;border-radius:50%;background:var(--flab-gold);",
      "  border:2.5px solid #08111f;box-shadow:0 2px 8px rgba(0,0,0,0.45);cursor:pointer;",
      "}",
      ".flab__range:focus-visible{box-shadow:0 0 0 3px rgba(106,195,255,0.28);}",
      ".flab__check{",
      "  display:inline-flex;align-items:center;gap:0.55rem;padding:0.58rem 0.8rem;",
      "  border-radius:12px;background:rgba(8,17,31,0.55);border:1px solid rgba(149,176,227,0.18);",
      "  color:var(--flab-soft);font-size:0.84rem;font-weight:600;cursor:pointer;user-select:none;",
      "  transition:border-color 140ms ease,background 140ms ease;",
      "}",
      ".flab__check:hover{border-color:rgba(255,143,163,0.5);}",
      ".flab__check input{accent-color:#ff8fa3;width:16px;height:16px;margin:0;cursor:pointer;}",
      ".flab__check.is-checked{background:rgba(255,143,163,0.12);border-color:rgba(255,143,163,0.52);color:var(--flab-red);}",
      ".flab__kpis{",
      "  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0.6rem;",
      "}",
      ".flab__kpi{",
      "  display:flex;flex-direction:column;gap:0.18rem;padding:0.65rem 0.78rem;",
      "  border-radius:12px;background:var(--flab-card);border:1px solid var(--flab-line);",
      "  border-top:2.5px solid var(--flab-blue);min-width:0;",
      "}",
      ".flab__kpi.is-gold{border-top-color:var(--flab-gold);}",
      ".flab__kpi.is-green{border-top-color:var(--flab-green);}",
      ".flab__kpi.is-blue{border-top-color:var(--flab-blue);}",
      ".flab__kpi.is-red{border-top-color:var(--flab-red);}",
      ".flab__kpi-lab{font-size:0.74rem;color:var(--flab-dim);line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
      ".flab strong.flab__kpi-val,.chapter .flab strong.flab__kpi-val{",
      "  font-family:var(--flab-mono);font-size:clamp(0.92rem,2.1vw,1.12rem);font-weight:800;",
      "  color:var(--flab-text);font-variant-numeric:tabular-nums;line-height:1.25;",
      "  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;",
      "}",
      ".flab .flab__kpi.is-gold strong.flab__kpi-val,.chapter .flab .flab__kpi.is-gold strong.flab__kpi-val{color:var(--flab-gold);}",
      ".flab .flab__kpi.is-green strong.flab__kpi-val,.chapter .flab .flab__kpi.is-green strong.flab__kpi-val{color:var(--flab-green);}",
      ".flab .flab__kpi.is-blue strong.flab__kpi-val,.chapter .flab .flab__kpi.is-blue strong.flab__kpi-val{color:var(--flab-blue);}",
      ".flab .flab__kpi.is-red strong.flab__kpi-val,.chapter .flab .flab__kpi.is-red strong.flab__kpi-val{color:var(--flab-red);}",
      ".flab .flab__kpi-sub,.chapter .flab .flab__kpi-sub{",
      "  font-size:0.72rem;color:var(--flab-dim);font-variant-numeric:tabular-nums;",
      "  line-height:1.35;white-space:normal;overflow-wrap:break-word;",
      "}",
      ".flab__stage{",
      "  border-radius:14px;background:rgba(7,15,29,0.88);border:1px solid var(--flab-line);",
      "  padding:0.45rem;overflow:hidden;",
      "}",
      ".flab__svg{display:block;width:100%;height:auto;font-variant-numeric:tabular-nums;}",
      ".flab p.flab__note,.chapter .flab p.flab__note{",
      "  margin:0;padding:0.6rem 0.85rem;border-radius:0 10px 10px 0;",
      "  border-left:3px solid rgba(255,207,114,0.62);background:rgba(255,207,114,0.06);",
      "  font-size:0.83rem;color:var(--flab-soft);line-height:1.6;",
      "}",
      ".flab p.flab__note.is-danger,.chapter .flab p.flab__note.is-danger{border-left-color:var(--flab-red);background:rgba(255,143,163,0.09);color:#ffd5dd;}",
      ".flab p.flab__note.is-good,.chapter .flab p.flab__note.is-good{border-left-color:var(--flab-green);background:rgba(142,240,209,0.07);}",
      "@media(max-width:740px){",
      "  .flab__controls--3{grid-template-columns:repeat(2,minmax(0,1fr));}",
      "  .flab__kpis{grid-template-columns:repeat(2,minmax(0,1fr));}",
      "}",
      "@media(max-width:540px){",
      "  .flab__head{padding:0.72rem 0.85rem;}",
      "  .flab__body{padding:0.75rem 0.8rem 0.88rem;gap:0.72rem;}",
      "  .flab__controls,.flab__controls--3{grid-template-columns:1fr;gap:0.5rem;}",
      "  .flab__kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:0.48rem;}",
      "  .flab__kpi{padding:0.52rem 0.6rem;}",
      "  .flab .flab__kpi-sub,.chapter .flab .flab__kpi-sub{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;}",
      "  .flab__seg-btn{min-width:calc(50% - 0.25rem);font-size:0.78rem;padding:0.42rem 0.5rem;}",
      "  .flab__stage{padding:0.25rem;}",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  /* ==================== 数值安全与通用工具 ==================== */
  function safe(v, fallback) {
    return typeof v === "number" && isFinite(v) ? v : (fallback === undefined ? 0 : fallback);
  }
  function clamp(v, lo, hi) {
    v = safe(v, lo);
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function fmt(v, digits) {
    v = safe(v, 0);
    var d = digits === undefined ? 2 : digits;
    if (Math.abs(v) < 1e-11) v = 0;
    return v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtSigned(v, digits, suffix) {
    v = safe(v, 0);
    if (Math.abs(v) < 1e-11) v = 0;
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    return sign + fmt(Math.abs(v), digits) + (suffix || "");
  }
  function fmtPct(ratio, digits) {
    return fmt(safe(ratio, 0) * 100, digits === undefined ? 2 : digits) + "%";
  }
  function fmtSignedPct(ratio, digits) {
    return fmtSigned(safe(ratio, 0) * 100, digits === undefined ? 2 : digits, "%");
  }

  /* 确定性 PRNG (Mulberry32) 与 Box-Muller 正态采样 */
  function createRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function createNormalRng(seed) {
    var u = createRng(seed);
    var spare = null;
    return function () {
      if (spare !== null) {
        var out = spare;
        spare = null;
        return out;
      }
      var u1 = Math.max(1e-12, u());
      var u2 = u();
      var mag = Math.sqrt(-2 * Math.log(u1));
      spare = mag * Math.sin(2 * Math.PI * u2);
      return mag * Math.cos(2 * Math.PI * u2);
    };
  }

  /* 逆标准正态分布 Φ⁻¹(p) (Acklam 近似) */
  function normInv(p) {
    p = clamp(p, 1e-9, 1 - 1e-9);
    var a = [-39.69683028665376, 220.9460984245205, -275.9285104469687,
      138.3577518672690, -30.66479806614716, 2.506628277459239];
    var b = [-54.47609879822406, 161.5858368580409, -155.6989798598866,
      66.80131188771972, -13.28068155288572];
    var c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838,
      -2.549732539343734, 4.374664141464968, 2.938163982698783];
    var d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    var pLow = 0.02425, pHigh = 1 - pLow, q, r;
    if (p < pLow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p <= pHigh) {
      q = p - 0.5; r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  /* ==================== DOM 与 SVG 构造助手 ==================== */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], val = attrs[k];
        if (val !== undefined && val !== null) node.setAttribute(k, String(val));
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function svgLine(x1, y1, x2, y2, stroke, width, dash) {
    var a = { x1: safe(x1).toFixed(1), y1: safe(y1).toFixed(1), x2: safe(x2).toFixed(1), y2: safe(y2).toFixed(1), stroke: stroke || C.axis, "stroke-width": width || 1 };
    if (dash) a["stroke-dasharray"] = dash;
    return svgEl("line", a);
  }

  function svgRect(x, y, w, h, fill, rx, stroke, sw) {
    var a = {
      x: safe(x).toFixed(1), y: safe(y).toFixed(1),
      width: Math.max(0, safe(w)).toFixed(1), height: Math.max(0, safe(h)).toFixed(1),
      fill: fill || "none"
    };
    if (rx) a.rx = rx;
    if (stroke) { a.stroke = stroke; a["stroke-width"] = sw || 1.2; }
    return svgEl("rect", a);
  }

  function svgText(x, y, text, color, anchor, size, weight, mono) {
    var a = {
      x: safe(x).toFixed(1), y: safe(y).toFixed(1),
      fill: color || C.soft,
      "text-anchor": anchor || "middle",
      "font-size": size || 11
    };
    if (weight) a["font-weight"] = weight;
    if (mono) a["font-family"] = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
    return svgEl("text", a, text);
  }

  function svgPath(d, stroke, width, fill, dash) {
    var a = { d: d, stroke: stroke || "none", "stroke-width": width || 2, fill: fill || "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
    if (dash) a["stroke-dasharray"] = dash;
    return svgEl("path", a);
  }

  function svgCircle(cx, cy, r, fill, stroke, sw) {
    var a = { cx: safe(cx).toFixed(1), cy: safe(cy).toFixed(1), r: safe(r, 3).toFixed(1), fill: fill || C.gold };
    if (stroke) { a.stroke = stroke; a["stroke-width"] = sw || 1.8; }
    return svgEl("circle", a);
  }

  function polylineD(pts) {
    if (!pts.length) return "";
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      out.push((i === 0 ? "M" : "L") + safe(pts[i][0]).toFixed(1) + "," + safe(pts[i][1]).toFixed(1));
    }
    return out.join(" ");
  }

  /* 线段矩形裁切 (Liang-Barsky) 防止切线逸出坐标框 */
  function clipSegment(x0, y0, x1, y1, xmin, ymin, xmax, ymax) {
    var dx = x1 - x0, dy = y1 - y0;
    var p = [-dx, dx, -dy, dy];
    var q = [x0 - xmin, xmax - x0, y0 - ymin, ymax - y0];
    var u1 = 0, u2 = 1;
    for (var i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-12) {
        if (q[i] < 0) return null;
      } else {
        var t = q[i] / p[i];
        if (p[i] < 0) { if (t > u1) u1 = t; }
        else { if (t < u2) u2 = t; }
      }
    }
    if (u1 > u2) return null;
    return [x0 + u1 * dx, y0 + u1 * dy, x0 + u2 * dx, y0 + u2 * dy];
  }

  /* SVG 标签边界框估算与防撞定位 */
  function estimateTextBox(x, y, text, anchor, size) {
    var fs = size || 11;
    var s = String(text || "");
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      w += s.charCodeAt(i) > 127 ? fs * 0.96 : fs * 0.58;
    }
    var x0 = anchor === "end" ? x - w : (anchor === "middle" ? x - w / 2 : x);
    return { x0: x0, y0: y - fs * 0.9, x1: x0 + w, y1: y + fs * 0.25 };
  }
  function boxesOverlap(a, b, pad) {
    var p = pad === undefined ? 2 : pad;
    return !(a.x1 + p <= b.x0 || b.x1 + p <= a.x0 || a.y1 + p <= b.y0 || b.y1 + p <= a.y0);
  }
  function pickFreeLabel(candidates, text, size, obstacles, bounds) {
    for (var i = 0; i < candidates.length; i++) {
      var c = candidates[i];
      var box = estimateTextBox(c[0], c[1], text, c[2], size);
      if (bounds && (box.x0 < bounds.x0 || box.x1 > bounds.x1 || box.y0 < bounds.y0 || box.y1 > bounds.y1)) {
        continue;
      }
      var hit = false;
      for (var j = 0; j < obstacles.length; j++) {
        if (boxesOverlap(box, obstacles[j], 3)) { hit = true; break; }
      }
      if (!hit) return { x: c[0], y: c[1], anchor: c[2], box: box };
    }
    var fb = candidates[0];
    var fy = bounds ? clamp(fb[1], bounds.y0 + size, bounds.y1 - 2) : fb[1];
    return { x: fb[0], y: fy, anchor: fb[2], box: estimateTextBox(fb[0], fy, text, fb[2], size) };
  }

  var sliderUid = 0;

  /* 统一实验台骨架构造 */
  function createShell(root, meta) {
    root.classList.add("flab");
    clearNode(root);

    var head = el("div", "flab__head");
    var left = el("div", "flab__head-left");
    var row = el("div", "flab__meta");
    row.appendChild(el("span", "flab__badge", "◈ 互动实验台"));
    row.appendChild(el("span", "flab__ch", meta.chapter + " · " + meta.key));
    left.appendChild(row);
    left.appendChild(el("h4", "flab__title", meta.title));
    if (meta.sub) left.appendChild(el("p", "flab__sub", meta.sub));

    var actions = el("div", "flab__actions");
    var resetBtn = el("button", "flab__btn", "重置参数");
    resetBtn.type = "button";
    actions.appendChild(resetBtn);

    head.appendChild(left);
    head.appendChild(actions);

    var body = el("div", "flab__body");
    var kpis = el("div", "flab__kpis");
    var stage = el("div", "flab__stage");
    var svg = svgEl("svg", {
      viewBox: "0 0 " + meta.w + " " + meta.h,
      class: "flab__svg",
      role: "img",
      "aria-label": meta.title
    });
    stage.appendChild(svg);
    var note = el("p", "flab__note", "");

    root.appendChild(head);
    root.appendChild(body);

    return {
      head: head,
      actions: actions,
      resetBtn: resetBtn,
      body: body,
      kpis: kpis,
      stage: stage,
      svg: svg,
      note: note,
      setKpis: function (items) {
        clearNode(kpis);
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var card = el("div", "flab__kpi" + (it.tone ? " is-" + it.tone : ""));
          card.appendChild(el("span", "flab__kpi-lab", it.label));
          card.appendChild(el("strong", "flab__kpi-val", it.value));
          if (it.sub) card.appendChild(el("span", "flab__kpi-sub", it.sub));
          kpis.appendChild(card);
        }
      },
      setNote: function (text, tone) {
        note.className = "flab__note" + (tone ? " is-" + tone : "");
        note.textContent = text;
      }
    };
  }

  function makeSlider(cfg, onChange) {
    var wrap = el("div", "flab__ctl");
    var top = el("div", "flab__ctl-top");
    var sliderId = "flab-range-" + (++sliderUid);
    var lab = el("label", "flab__label", cfg.label);
    lab.setAttribute("for", sliderId);
    var valSpan = el("span", "flab__val", "");
    top.appendChild(lab);
    top.appendChild(valSpan);

    var input = document.createElement("input");
    input.type = "range";
    input.id = sliderId;
    input.setAttribute("id", sliderId);
    input.className = "flab__range";
    input.min = String(cfg.min);
    input.max = String(cfg.max);
    input.step = String(cfg.step);
    input.value = String(cfg.value);

    function syncVisual() {
      var v = parseFloat(input.value);
      var pct = cfg.max > cfg.min ? ((v - cfg.min) / (cfg.max - cfg.min)) * 100 : 0;
      if (input.style && typeof input.style.setProperty === "function") {
        input.style.setProperty("--pct", clamp(pct, 0, 100).toFixed(1) + "%");
      }
      valSpan.textContent = cfg.format ? cfg.format(v) : (fmt(v, cfg.digits || 0) + (cfg.unit || ""));
    }

    input.addEventListener("input", function () {
      syncVisual();
      onChange();
    });
    syncVisual();

    wrap.appendChild(top);
    wrap.appendChild(input);

    return {
      el: wrap,
      input: input,
      get: function () { return safe(parseFloat(input.value), cfg.value); },
      reset: function () {
        input.value = String(cfg.value);
        syncVisual();
      }
    };
  }

  /* ==================== 1. compound（第 1 章） ==================== */
  function mountCompound(root) {
    var sh = createShell(root, {
      key: "compound",
      chapter: "第 1 章",
      title: "复利、折现与通胀购买力实验台",
      sub: "名义复利曲线 vs 扣通胀真实购买力曲线，直观丈量长期“通胀剪刀差”",
      w: 680, h: 285
    });

    var grid = el("div", "flab__controls");
    var sP = makeSlider({ label: "初始本金 P", min: 1, max: 100, step: 1, value: 10, format: function (v) { return fmt(v, 0) + " 万"; } }, render);
    var sR = makeSlider({ label: "名义年化 r", min: 0, max: 15, step: 0.5, value: 8, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sN = makeSlider({ label: "投资年数 n", min: 1, max: 40, step: 1, value: 25, format: function (v) { return fmt(v, 0) + " 年"; } }, render);
    var sI = makeSlider({ label: "年通胀率 i", min: 0, max: 8, step: 0.5, value: 3, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    [sP, sR, sN, sI].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sP, sR, sN, sI].forEach(function (s) { s.reset(); }); render(); });

    function fmtWan(v, digits) {
      v = safe(v, 0);
      if (Math.abs(v) >= 10000) return fmt(v / 10000, 2) + " 亿";
      return fmt(v, digits === undefined ? 1 : digits) + " 万";
    }
    function fmtWanCompact(v) {
      v = safe(v, 0);
      if (Math.abs(v) >= 10000) return fmt(v / 10000, 2) + "亿";
      return fmt(v, v >= 100 ? 0 : 1) + "万";
    }

    function render() {
      var P = sP.get(), r = sR.get() / 100, n = Math.round(sN.get()), inf = sI.get() / 100;
      var realRate = (1 + r) / (1 + inf) - 1;
      var fv = P * Math.pow(1 + r, n);
      var realFv = P * Math.pow(1 + realRate, n);
      var rule72 = r > 1e-6 ? 72 / (r * 100) : null;
      var exactDouble = r > 1e-6 ? Math.log(2) / Math.log(1 + r) : null;

      sh.setKpis([
        { label: "名义终值 FV", value: fmtWan(fv, 1), sub: "按 r 折现回今天 = " + fmt(P, 0) + " 万", tone: "gold" },
        { label: "真实购买力", value: fmtWan(realFv, 1), sub: "相当于名义值的 " + fmtPct(fv > 0 ? realFv / fv : 1, 1), tone: realFv >= P ? "green" : "red" },
        { label: "精确实际年化", value: fmtSignedPct(realRate, 2), sub: "(1+r)/(1+i)−1 · 近似 " + fmtSignedPct(r - inf, 1), tone: realRate >= 0 ? "blue" : "red" },
        { label: "72 法则翻倍", value: rule72 ? (fmt(rule72, 1) + " 年") : "不翻倍", sub: exactDouble ? ("精确 ln2/ln(1+r) = " + fmt(exactDouble, 2) + " 年") : "名义利率 r = 0%", tone: "gold" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 285, padL = 62, padR = 114, padT = 34, padB = 36;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      var nomPts = [], realPts = [], maxV = P;
      for (var t = 0; t <= n; t++) {
        var nv = P * Math.pow(1 + r, t);
        var rv = P * Math.pow(1 + realRate, t);
        if (nv > maxV) maxV = nv;
        if (rv > maxV) maxV = rv;
        nomPts.push([t, nv]);
        realPts.push([t, rv]);
      }
      var yMax = Math.max(maxV * 1.12, P * 1.25);
      function sx(t) { return padL + (n > 0 ? (t / n) * plotW : 0); }
      function sy(v) { return padT + plotH - (clamp(v, 0, yMax) / yMax) * plotH; }

      // 网格与 Y 轴
      for (var g = 0; g <= 4; g++) {
        var gv = (yMax * g) / 4;
        var gy = sy(gv);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, g === 0 ? C.axis : C.grid, 1, g === 0 ? null : "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmtWanCompact(gv), C.dim, "end", 10.5, null, true));
      }
      svg.appendChild(svgLine(padL, padT, padL, padT + plotH, C.axis, 1.2));

      // X 轴刻度
      var ticks = n <= 5 ? n : 4;
      for (var k = 0; k <= ticks; k++) {
        var yr = Math.round((n * k) / ticks);
        var tx = sx(yr);
        svg.appendChild(svgLine(tx, padT + plotH, tx, padT + plotH + 4, C.axis, 1));
        svg.appendChild(svgText(tx, H - 14, "第" + yr + "年", C.dim, "middle", 10.5));
      }

      // 初始本金虚线
      var yP = sy(P);
      svg.appendChild(svgLine(padL, yP, padL + plotW, yP, C.dim, 1.3, "6 4"));
      svg.appendChild(svgText(padL + 6, yP - 6, "初始本金 " + fmt(P, 0) + " 万", C.dim, "start", 10));

      // 名义与真实购买力剪刀差填充
      var nomScreen = nomPts.map(function (p) { return [sx(p[0]), sy(p[1])]; });
      var realScreen = realPts.map(function (p) { return [sx(p[0]), sy(p[1])]; });
      var areaPts = nomScreen.concat(realScreen.slice().reverse());
      if (inf > 0 && fv > realFv) {
        svg.appendChild(svgPath(polylineD(areaPts) + " Z", "none", 0, "rgba(255,207,114,0.12)"));
      }

      // 两条曲线
      svg.appendChild(svgPath(polylineD(nomScreen), C.gold, 2.8));
      svg.appendChild(svgPath(polylineD(realScreen), C.green, 2.8));

      // 端点高亮与避让标签
      var nEnd = nomScreen[nomScreen.length - 1];
      var rEnd = realScreen[realScreen.length - 1];
      svg.appendChild(svgCircle(nEnd[0], nEnd[1], 5, C.gold, C.bg, 2));
      svg.appendChild(svgCircle(rEnd[0], rEnd[1], 5, C.green, C.bg, 2));

      var ny = nEnd[1], ry = rEnd[1];
      if (Math.abs(ny - ry) < 18) {
        ny = Math.min(ny, ry) - 9;
        ry = ny + 18;
      }
      svg.appendChild(svgText(nEnd[0] + 8, ny + 4, "名义 " + fmtWanCompact(fv), C.gold, "start", 11, "700", true));
      svg.appendChild(svgText(rEnd[0] + 8, ry + 4, "真实 " + fmtWanCompact(realFv), C.green, "start", 11, "700", true));

      // 顶部图例
      svg.appendChild(svgLine(padL, 16, padL + 18, 16, C.gold, 2.8));
      svg.appendChild(svgText(padL + 24, 20, "名义终值 P(1+r)ⁿ", C.soft, "start", 11));
      svg.appendChild(svgLine(padL + 150, 16, padL + 168, 16, C.green, 2.8));
      svg.appendChild(svgText(padL + 174, 20, "扣通胀购买力", C.soft, "start", 11));
      svg.appendChild(svgLine(padL + 276, 16, padL + 294, 16, C.dim, 1.4, "5 3"));
      svg.appendChild(svgText(padL + 300, 20, "初始本金线", C.dim, "start", 11));

      if (realRate < 0) {
        sh.setNote("警报：名义收益（" + fmtPct(r, 1) + "）跑输通胀（" + fmtPct(inf, 1) + "），" + n + " 年后账面虽涨到 " + fmtWan(fv, 1) + "，真实购买力却萎缩至 " + fmtWan(realFv, 1) + "！", "danger");
      } else if (Math.abs(realRate) < 0.002) {
        sh.setNote("刚好跑平通胀：名义金额膨胀了 " + fmt(fv / P, 2) + " 倍，但真实购买力原地踏步。", "");
      } else {
        sh.setNote(n + " 年后名义终值达 " + fmtWan(fv, 1) + "，其中通胀悄悄吃掉 " + fmtWan(fv - realFv, 1) + " 名义涨幅；真实复利增速为 " + fmtPct(realRate, 2) + "/年。", "good");
      }
    }
    render();
  }

  /* ==================== 2. bank-balance（第 3 章） ==================== */
  function mountBankBalance(root) {
    var sh = createShell(root, {
      key: "bank-balance",
      chapter: "第 3 章",
      title: "银行 T 型资产负债表、存款乘数与挤兑警报",
      sub: "左侧观察 10% 权益缓冲如何被资产减值击穿；右侧看 1~6 轮存款派生滚雪球",
      w: 680, h: 300
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sD = makeSlider({ label: "初始存款 D₀", min: 100, max: 1000, step: 50, value: 500, format: function (v) { return fmt(v, 0) + " 万"; } }, render);
    var sRRR = makeSlider({ label: "法定准备金率 RRR", min: 5, max: 25, step: 1, value: 10, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sShock = makeSlider({ label: "资产减值冲击", min: 0, max: 20, step: 0.5, value: 4, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    [sD, sRRR, sShock].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sD, sRRR, sShock].forEach(function (s) { s.reset(); }); render(); });

    function render() {
      var D0 = sD.get(), rrr = sRRR.get() / 100, shock = sShock.get() / 100;
      var E0 = D0 * 0.10;
      var A0 = D0 + E0;
      var res = D0 * rrr;
      var loan0 = A0 - res;
      var loss = loan0 * shock;
      var loan1 = loan0 - loss;
      var A1 = res + loan1;
      var E1 = A1 - D0; // = E0 - loss
      var car = A1 > 1e-6 ? E1 / A1 : 0;

      var mult = 1 / rrr;
      var totalDerived = D0 * mult;
      var rounds = [], sum6 = 0;
      for (var k = 0; k < 6; k++) {
        var dk = D0 * Math.pow(1 - rrr, k);
        rounds.push(dk);
        sum6 += dk;
      }

      var insolvent = E1 <= 0;
      var warn = !insolvent && (E1 / E0 < 0.4);
      var eqTone = insolvent ? "red" : (warn ? "gold" : "green");

      sh.setKpis([
        { label: "剩余股东权益", value: fmt(E1, 1) + " 万", sub: "初始 " + fmt(E0, 0) + " 万 · 减值 −" + fmt(loss, 1) + " 万", tone: eqTone },
        { label: "资本充足率（权益/资产）", value: fmtPct(car, 2), sub: insolvent ? "资不抵债 · 挤兑警报" : (warn ? "资本告急 · 逼近红线" : "安全缓冲充足"), tone: eqTone },
        { label: "理论存款乘数 1/RRR", value: fmt(mult, 2) + "×", sub: "每轮留存 " + fmtPct(rrr, 0) + " 准备金", tone: "blue" },
        { label: "理论派生存款总额", value: fmt(totalDerived, 0) + " 万", sub: "前 6 轮已派生 " + fmt(sum6, 0) + " 万（" + fmtPct(sum6 / totalDerived, 0) + "）", tone: "gold" }
      ]);

      var svg = sh.svg;
      clearNode(svg);

      // ====== 左面板：T 型资产负债表 ======
      svg.appendChild(svgRect(12, 12, 336, 276, "rgba(15,26,46,0.65)", 10, insolvent ? C.red : "rgba(149,176,227,0.18)", insolvent ? 1.8 : 1));
      svg.appendChild(svgText(26, 34, "商业银行 T 型资产负债表", C.text, "start", 12.5, "700"));

      var pillColor = insolvent ? C.red : (warn ? C.gold : C.green);
      var pillBg = insolvent ? "rgba(255,143,163,0.2)" : (warn ? "rgba(255,207,114,0.18)" : "rgba(142,240,209,0.16)");
      var pillTxt = insolvent ? "⚠ 挤兑警报" : (warn ? "⚠ 资本告急" : "● 资本稳健");
      svg.appendChild(svgRect(246, 19, 90, 22, pillBg, 11, pillColor, 1));
      svg.appendChild(svgText(291, 34, pillTxt, pillColor, "middle", 10.5, "700"));

      // T 字线
      svg.appendChild(svgLine(24, 52, 336, 52, C.axis, 1.4));
      svg.appendChild(svgLine(180, 52, 180, 262, C.axis, 1.4));
      svg.appendChild(svgText(102, 68, "资产端（总计 " + fmt(A1, 0) + "万）", C.blue, "middle", 11, "700"));
      svg.appendChild(svgText(258, 68, "负债与权益端", C.soft, "middle", 11, "700"));

      var barTop = 78, barMaxH = 178, colW = 126;
      var scale = barMaxH / A0;
      var hRes = res * scale;
      var hLoan1 = Math.max(0, loan1 * scale);
      var hLoss = loss * scale;
      var hDep = D0 * scale;
      var hEq0 = E0 * scale;
      var hEq1 = Math.max(0, E1 * scale);

      // 左列：准备金 + 剩余贷款/长债 + 减值虚影
      var lx = 39;
      svg.appendChild(svgRect(lx, barTop, colW, hRes, "rgba(106,195,255,0.32)", 4, C.blue, 1.2));
      if (hRes >= 16) svg.appendChild(svgText(lx + colW / 2, barTop + hRes / 2 + 4, "准备金 " + fmt(res, 0) + "万", C.text, "middle", 10, "700", true));

      svg.appendChild(svgRect(lx, barTop + hRes + 2, colW, Math.max(0, hLoan1 - 2), "rgba(142,240,209,0.22)", 4, C.green, 1.2));
      if (hLoan1 >= 22) {
        svg.appendChild(svgText(lx + colW / 2, barTop + hRes + hLoan1 / 2 - 2, "贷款与长债", C.green, "middle", 10, "700"));
        svg.appendChild(svgText(lx + colW / 2, barTop + hRes + hLoan1 / 2 + 12, fmt(loan1, 0) + " 万", C.text, "middle", 10, "700", true));
      }
      if (hLoss > 1.5) {
        var lossRect = svgRect(lx, barTop + hRes + hLoan1 + 2, colW, Math.max(4, hLoss - 2), "rgba(255,143,163,0.16)", 4, C.red, 1.2);
        lossRect.setAttribute("stroke-dasharray", "4 3");
        svg.appendChild(lossRect);
        if (hLoss >= 14) svg.appendChild(svgText(lx + colW / 2, barTop + hRes + hLoan1 + hLoss / 2 + 4, "减值 −" + fmt(loss, 0) + "万", C.red, "middle", 10, "700", true));
      }

      // 右列：存款 + 股东权益
      var rx = 195;
      svg.appendChild(svgRect(rx, barTop, colW, hDep, "rgba(106,195,255,0.2)", 4, "rgba(106,195,255,0.65)", 1.2));
      svg.appendChild(svgText(rx + colW / 2, barTop + hDep / 2 - 2, "储户刚性存款", C.soft, "middle", 10.5, "700"));
      svg.appendChild(svgText(rx + colW / 2, barTop + hDep / 2 + 13, fmt(D0, 0) + " 万", C.text, "middle", 10.5, "700", true));

      // 权益块
      if (!insolvent) {
        svg.appendChild(svgRect(rx, barTop + hDep + 2, colW, Math.max(4, hEq1 - 2), warn ? "rgba(255,207,114,0.28)" : "rgba(142,240,209,0.28)", 4, warn ? C.gold : C.green, 1.3));
        svg.appendChild(svgText(rx + colW / 2, barTop + hDep + Math.max(12, hEq1 / 2) + 3, "权益 " + fmt(E1, 1) + "万", warn ? C.gold : C.green, "middle", 10, "700", true));
      } else {
        svg.appendChild(svgRect(rx, barTop + hDep + 2, colW, Math.max(20, hEq0), "rgba(255,143,163,0.3)", 4, C.red, 1.6));
        svg.appendChild(svgText(rx + colW / 2, barTop + hDep + 15, "权益吃穿 " + fmt(E1, 1) + "万!", C.red, "middle", 10, "800", true));
        // 红线标示资产已跌破存款线
        var assetBottom = barTop + hRes + hLoan1;
        svg.appendChild(svgLine(lx - 6, assetBottom, rx + colW + 4, assetBottom, C.red, 1.4, "4 3"));
      }
      svg.appendChild(svgText(180, 278, insolvent ? "资产已低于储户存款：先提款者拿全额，后者血本无归！" : "初始股东权益 = 10% 存款（约 10 倍高杠杆）", insolvent ? C.red : C.dim, "middle", 10, insolvent ? "700" : null));

      // ====== 右面板：1~6 轮派生存款柱状图 ======
      svg.appendChild(svgRect(360, 12, 308, 276, "rgba(15,26,46,0.65)", 10, "rgba(149,176,227,0.18)", 1));
      svg.appendChild(svgText(374, 34, "1~6 轮派生存款滚雪球", C.text, "start", 12.5, "700"));
      svg.appendChild(svgText(654, 34, "理论乘数 " + fmt(mult, 1) + "×", C.gold, "end", 11, "700", true));

      var rL = 398, rR = 652, rT = 60, rB = 228;
      var rW = rR - rL, rH = rB - rT;
      svg.appendChild(svgLine(rL, rB, rR, rB, C.axis, 1.2));
      svg.appendChild(svgLine(rL, rT, rL, rB, C.axis, 1));
      for (var gyi = 1; gyi <= 3; gyi++) {
        var yy = rB - (rH * gyi) / 3;
        svg.appendChild(svgLine(rL, yy, rR, yy, C.grid, 1, "3 4"));
        svg.appendChild(svgText(rL - 5, yy + 3, fmt((D0 * gyi) / 3, 0), C.dim, "end", 9.5, null, true));
      }

      var bw = 26, gap = (rW - 6 * bw) / 7;
      for (var i = 0; i < 6; i++) {
        var val = rounds[i];
        var bh = (val / D0) * rH;
        var bx = rL + gap + i * (bw + gap);
        var by = rB - bh;
        var col = i === 0 ? C.gold : C.blue;
        svg.appendChild(svgRect(bx, by, bw, bh, i === 0 ? "rgba(255,207,114,0.75)" : "rgba(106,195,255,0.68)", 4, col, 1));
        svg.appendChild(svgText(bx + bw / 2, by - 5, fmt(val, 0), col, "middle", 9.8, "700", true));
        svg.appendChild(svgText(bx + bw / 2, rB + 15, "第" + (i + 1) + "轮", C.dim, "middle", 10));
      }
      svg.appendChild(svgRect(374, 250, 280, 26, "rgba(106,195,255,0.09)", 6, "rgba(106,195,255,0.25)", 1));
      svg.appendChild(svgText(514, 267, "6轮累计 " + fmt(sum6, 0) + "万 → 极限总存款 " + fmt(totalDerived, 0) + "万", C.soft, "middle", 10.5, "600", true));

      if (insolvent) {
        sh.setNote("挤兑红灯！资产仅跌 " + fmtPct(shock, 1) + "（损失 " + fmt(loss, 1) + " 万），就把 " + fmt(E0, 0) + " 万初始权益彻底击穿（净资产 " + fmt(E1, 1) + " 万），银行实质资不抵债——这正是硅谷银行 48 小时倒闭的底层机制。", "danger");
      } else if (warn) {
        sh.setNote("高杠杆脆弱区：股东权益已被吃掉 " + fmtPct(loss / E0, 0) + "，仅剩 " + fmt(E1, 1) + " 万缓冲垫；若利率继续上行或坏账再增，储户恐慌将瞬间引爆挤兑。", "");
      } else {
        sh.setNote("当前法定准备金率 " + fmtPct(rrr, 0) + " 对应理论存款乘数 " + fmt(mult, 2) + " 倍；但商业银行 10 倍高杠杆意味着只要风险资产下跌超过 " + fmtPct(E0 / loan0, 1) + "，资本金即彻底归零。", "good");
      }
    }
    render();
  }

  /* ==================== 3. dcf-valuation（第 4 章） ==================== */
  function mountDCF(root) {
    var sh = createShell(root, {
      key: "dcf-valuation",
      chapter: "第 4 章",
      title: "DCF 自由现金流折现估值器",
      sub: "拆解前 5 年显性现值与永续终值占比，亲测加息（WACC +1%）的杀伤力",
      w: 680, h: 290
    });

    var grid = el("div", "flab__controls");
    var sFcf = makeSlider({ label: "今年自由现金流 FCF₀", min: 1, max: 50, step: 1, value: 10, format: function (v) { return fmt(v, 0) + " 亿"; } }, render);
    var sG = makeSlider({ label: "前 5 年年增速 g", min: 0, max: 30, step: 1, value: 15, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sW = makeSlider({ label: "折现率 WACC", min: 6, max: 16, step: 0.5, value: 10, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sGinf = makeSlider({ label: "永续增速 g∞", min: 1, max: 4, step: 0.5, value: 3, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    [sFcf, sG, sW, sGinf].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sFcf, sG, sW, sGinf].forEach(function (s) { s.reset(); }); render(); });

    function calcDCF(fcf0, g, wacc, gInfRaw) {
      var gTerm = Math.min(gInfRaw, wacc - 0.015);
      var rows = [], sumPv = 0, fcf = fcf0;
      for (var t = 1; t <= 5; t++) {
        fcf = fcf0 * Math.pow(1 + g, t);
        var pv = fcf / Math.pow(1 + wacc, t);
        sumPv += pv;
        rows.push({ t: t, fcf: fcf, pv: pv });
      }
      var tv = (fcf * (1 + gTerm)) / (wacc - gTerm);
      var pvTv = tv / Math.pow(1 + wacc, 5);
      var ev = sumPv + pvTv;
      return { rows: rows, sumPv: sumPv, tv: tv, pvTv: pvTv, ev: ev, gTerm: gTerm, shareTv: ev > 0 ? pvTv / ev : 0 };
    }

    function render() {
      var fcf0 = sFcf.get(), g = sG.get() / 100, wacc = sW.get() / 100, gInfRaw = sGinf.get() / 100;
      var res = calcDCF(fcf0, g, wacc, gInfRaw);
      var resUp = calcDCF(fcf0, g, wacc + 0.01, gInfRaw);
      var sensPct = res.ev > 0 ? (resUp.ev - res.ev) / res.ev : 0;

      sh.setKpis([
        { label: "企业总估值 EV", value: fmt(res.ev, 1) + " 亿", sub: "隐含 EV / FCF₀ = " + fmt(res.ev / fcf0, 1) + "×", tone: "gold" },
        { label: "前 5 年显性现值", value: fmt(res.sumPv, 1) + " 亿", sub: "占总估值 " + fmtPct(1 - res.shareTv, 1), tone: "blue" },
        { label: "永续终值现值占比", value: fmtPct(res.shareTv, 1), sub: "PV(TV) = " + fmt(res.pvTv, 1) + " 亿 (g∞=" + fmtPct(res.gTerm, 1) + ")", tone: res.shareTv > 0.78 ? "red" : "gold" },
        { label: "WACC +1% 估值冲击", value: fmtSignedPct(sensPct, 1), sub: "升至 " + fmtPct(wacc + 0.01, 1) + " → " + fmt(resUp.ev, 1) + " 亿", tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, padL = 56, padR = 24, topY = 34, baseY = 205;
      var plotH = baseY - topY;

      // 左侧 5 年柱 + 右侧终值现值对比区（双子刻度清晰避免终值压扁前 5 年）
      var maxYearFcf = 0;
      for (var i = 0; i < 5; i++) {
        if (res.rows[i].fcf > maxYearFcf) maxYearFcf = res.rows[i].fcf;
      }
      var yScaleMax = Math.max(maxYearFcf * 1.18, 1);

      // 左区：Y1~Y5 显性现金流与折现现值
      svg.appendChild(svgText(padL, 20, "前 5 年自由现金流（灰框）与折现现值 PV（蓝柱）", C.soft, "start", 11.5, "700"));
      var leftEnd = 450;
      for (var gi = 0; gi <= 3; gi++) {
        var gy = baseY - (plotH * gi) / 3;
        svg.appendChild(svgLine(padL, gy, leftEnd, gy, gi === 0 ? C.axis : C.grid, 1, gi === 0 ? null : "3 4"));
        svg.appendChild(svgText(padL - 7, gy + 4, fmt((yScaleMax * gi) / 3, 0) + "亿", C.dim, "end", 10, null, true));
      }

      var bw = 46, gap = (leftEnd - padL - 5 * bw) / 6;
      for (var j = 0; j < 5; j++) {
        var row = res.rows[j];
        var bx = padL + gap + j * (bw + gap);
        var hFcf = (row.fcf / yScaleMax) * plotH;
        var hPv = (row.pv / yScaleMax) * plotH;
        var ghost = svgRect(bx, baseY - hFcf, bw, hFcf, "rgba(149,176,227,0.08)", 5, "rgba(149,176,227,0.38)", 1);
        ghost.setAttribute("stroke-dasharray", "3 3");
        svg.appendChild(ghost);
        svg.appendChild(svgRect(bx + 4, baseY - hPv, bw - 8, hPv, "rgba(106,195,255,0.75)", 4, C.blue, 1.2));
        svg.appendChild(svgText(bx + bw / 2, baseY - hPv - 5, fmt(row.pv, 1), C.blue, "middle", 10.5, "700", true));
        svg.appendChild(svgText(bx + bw / 2, baseY + 15, "第" + row.t + "年", C.soft, "middle", 10.5));
      }

      // 右区：总估值结构柱（5年合计 vs 终值现值）
      svg.appendChild(svgLine(468, topY, 468, baseY + 10, C.grid, 1));
      svg.appendChild(svgText(565, 20, "企业总估值拆解（EV）", C.gold, "middle", 11.5, "700"));
      var evBarX = 518, evBarW = 94;
      var hSum = (1 - res.shareTv) * (plotH - 12);
      var hTv = res.shareTv * (plotH - 12);
      svg.appendChild(svgRect(evBarX, baseY - hSum - hTv, evBarW, hTv, "rgba(255,207,114,0.72)", 5, C.gold, 1.3));
      svg.appendChild(svgRect(evBarX, baseY - hSum, evBarW, hSum, "rgba(106,195,255,0.72)", 4, C.blue, 1.2));
      svg.appendChild(svgText(evBarX + evBarW / 2, baseY - hSum - hTv - 7, "EV " + fmt(res.ev, 1) + "亿", C.gold, "middle", 11.5, "800", true));
      if (hTv >= 24) svg.appendChild(svgText(evBarX + evBarW / 2, baseY - hSum - hTv / 2 + 4, "终值 " + fmtPct(res.shareTv, 0), "#08111f", "middle", 10.5, "800", true));
      if (hSum >= 20) svg.appendChild(svgText(evBarX + evBarW / 2, baseY - hSum / 2 + 4, "5年 " + fmtPct(1 - res.shareTv, 0), "#08111f", "middle", 10, "800", true));
      svg.appendChild(svgText(evBarX + evBarW / 2, baseY + 15, "总现值构成", C.soft, "middle", 10.5));

      // 底部 100% 占比条
      var stripX = padL, stripY = 238, stripW = W - padL - padR, stripH = 26;
      var wExp = stripW * (1 - res.shareTv);
      var wTv = stripW - wExp;
      svg.appendChild(svgRect(stripX, stripY, wExp, stripH, "rgba(106,195,255,0.72)", 6));
      svg.appendChild(svgRect(stripX + wExp, stripY, wTv, stripH, "rgba(255,207,114,0.78)", 6));
      svg.appendChild(svgRect(stripX, stripY, stripW, stripH, "none", 6, C.axis, 1));
      if (wExp > 95) svg.appendChild(svgText(stripX + wExp / 2, stripY + 17, "前5年现值 " + fmtPct(1 - res.shareTv, 1), "#08111f", "middle", 10.5, "800", true));
      if (wTv > 110) svg.appendChild(svgText(stripX + wExp + wTv / 2, stripY + 17, "永续终值现值占比 " + fmtPct(res.shareTv, 1), "#08111f", "middle", 10.5, "800", true));
      svg.appendChild(svgText(stripX + stripW / 2, 281, "Gordon 公式：TV₅ = FCF₅(1+g∞) / (WACC − g∞) = " + fmt(res.tv, 1) + " 亿，折回今天 = " + fmt(res.pvTv, 1) + " 亿", C.dim, "middle", 10, null, true));

      sh.setNote("当前估值中高达 " + fmtPct(res.shareTv, 1) + " 来自第 5 年之后的永续终值；折现率 WACC 仅上调 1 个百分点，企业估值立刻缩水 " + fmtPct(Math.abs(sensPct), 1) + "——这就是高久期成长股最怕加息的数学根源。", res.shareTv > 0.78 ? "" : "good");
    }
    render();
  }

  /* ==================== 4. bond-pricing（第 5 章） ==================== */
  function mountBondPricing(root) {
    var sh = createShell(root, {
      key: "bond-pricing",
      chapter: "第 5 章",
      title: "债券价格—收益率曲线、麦考利久期与凸性",
      sub: "蓝色凸形真实定价曲线 vs 琥珀色修正久期切线：两者之差即是正凸性保护",
      w: 680, h: 296
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sC = makeSlider({ label: "票面利率 c", min: 1, max: 8, step: 0.5, value: 4, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sT = makeSlider({ label: "剩余期限 T", min: 1, max: 30, step: 1, value: 12, format: function (v) { return fmt(v, 0) + " 年"; } }, render);
    var sY = makeSlider({ label: "市场收益率 YTM", min: 0.5, max: 10, step: 0.25, value: 4, format: function (v) { return fmt(v, 2) + "%"; } }, render);
    [sC, sT, sY].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sC, sT, sY].forEach(function (s) { s.reset(); }); render(); });

    function bondMetrics(c, T, y) {
      var coupon = 100 * c;
      var price = 0, wSum = 0, cSum = 0;
      for (var t = 1; t <= T; t++) {
        var cf = coupon + (t === T ? 100 : 0);
        var pv = cf / Math.pow(1 + y, t);
        price += pv;
        wSum += t * pv;
        cSum += t * (t + 1) * pv;
      }
      var macD = price > 0 ? wSum / price : 0;
      var modD = macD / (1 + y);
      var conv = price > 0 ? cSum / (price * (1 + y) * (1 + y)) : 0;
      return { price: price, macD: macD, modD: modD, conv: conv };
    }

    function render() {
      var c = sC.get() / 100, T = Math.round(sT.get()), y0 = sY.get() / 100;
      var m0 = bondMetrics(c, T, y0);
      var mUp = bondMetrics(c, T, y0 + 0.01);
      var exactChg = (mUp.price - m0.price) / m0.price;
      var approxChg = -m0.modD * 0.01;
      var convGain = exactChg - approxChg;
      var status = Math.abs(m0.price - 100) < 0.05 ? "平价交易" : (m0.price > 100 ? "溢价发行（c > YTM）" : "折价交易（c < YTM）");

      sh.setKpis([
        { label: "理论全价（面值 100）", value: fmt(m0.price, 2) + " 元", sub: status, tone: "blue" },
        { label: "麦考利久期", value: fmt(m0.macD, 2) + " 年", sub: "现金流现值加权回收期", tone: "green" },
        { label: "修正久期", value: fmt(m0.modD, 2), sub: "凸性 Convexity = " + fmt(m0.conv, 1), tone: "gold" },
        { label: "YTM +100bp 精确 / 近似", value: fmtSignedPct(exactChg, 2) + " / " + fmtSignedPct(approxChg, 2), sub: "正凸性少亏 +" + fmtPct(Math.max(0, convGain), 2), tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 296, padL = 56, padR = 26, padT = 34, padB = 48;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var yMinR = 0.005, yMaxR = 0.10;

      var curve = [], pMin = Infinity, pMax = -Infinity;
      for (var i = 0; i <= 76; i++) {
        var yy = yMinR + ((yMaxR - yMinR) * i) / 76;
        var pp = bondMetrics(c, T, yy).price;
        if (pp < pMin) pMin = pp;
        if (pp > pMax) pMax = pp;
        curve.push([yy, pp]);
      }
      var domLo = Math.max(0, Math.floor((Math.min(pMin, 90) - 8) / 10) * 10);
      var domHi = Math.ceil((Math.max(pMax, 110) + 10) / 10) * 10;

      function sx(y) { return padL + ((y - yMinR) / (yMaxR - yMinR)) * plotW; }
      function sy(p) { return padT + plotH - ((p - domLo) / (domHi - domLo)) * plotH; }

      // 网格
      for (var g = 0; g <= 4; g++) {
        var pv = domLo + ((domHi - domLo) * g) / 4;
        var gy = sy(pv);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, g === 0 ? C.axis : C.grid, 1, g === 0 ? null : "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmt(pv, 0), C.dim, "end", 10.5, null, true));
      }
      svg.appendChild(svgLine(padL, padT, padL, padT + plotH, C.axis, 1.2));

      // X 轴刻度（独立行显示轴标题避免与右端 10% 刻度重叠）
      var xTicks = [0.005, 0.02, 0.04, 0.06, 0.08, 0.10];
      for (var k = 0; k < xTicks.length; k++) {
        var tx = sx(xTicks[k]);
        svg.appendChild(svgLine(tx, padT + plotH, tx, padT + plotH + 4, C.axis, 1));
        svg.appendChild(svgText(tx, padT + plotH + 17, fmtPct(xTicks[k], xTicks[k] === 0.005 ? 1 : 0), C.dim, "middle", 10.5, null, true));
      }
      svg.appendChild(svgText(padL + plotW / 2, H - 7, "市场收益率 YTM →", C.dim, "middle", 10.5));

      var cx = sx(y0), cy = sy(m0.price);
      var bondObstacles = [{ x0: cx - 8, y0: cy - 8, x1: cx + 8, y1: cy + 8 }];
      var bondBounds = { x0: padL + 4, y0: padT + 2, x1: padL + plotW - 4, y1: padT + plotH - 2 };

      // 面值 100 虚线（高价/右端自动避让当前点）
      if (100 >= domLo && 100 <= domHi) {
        var y100 = sy(100);
        svg.appendChild(svgLine(padL, y100, padL + plotW, y100, "rgba(142,240,209,0.35)", 1.1, "5 4"));
        var parPos = pickFreeLabel([
          [padL + plotW - 4, y100 - 6, "end"],
          [padL + plotW - 4, y100 + 13, "end"],
          [padL + 6, y100 - 6, "start"],
          [padL + 6, y100 + 13, "start"]
        ], "面值 100", 9.8, bondObstacles, bondBounds);
        svg.appendChild(svgText(parPos.x, parPos.y, "面值 100", C.green, parPos.anchor, 9.8));
        bondObstacles.push(parPos.box);
      }

      // 真实曲线与柔和底影
      var cPts = curve.map(function (pt) { return [sx(pt[0]), sy(pt[1])]; });
      var areaD = polylineD(cPts) + " L" + sx(yMaxR).toFixed(1) + "," + (padT + plotH).toFixed(1) + " L" + sx(yMinR).toFixed(1) + "," + (padT + plotH).toFixed(1) + " Z";
      svg.appendChild(svgPath(areaD, "none", 0, "rgba(106,195,255,0.1)"));
      svg.appendChild(svgPath(polylineD(cPts), C.blue, 2.8));

      // 当前 YTM 修正久期切线（数学裁切进画布）
      var slopeP = -m0.price * m0.modD;
      var tP1 = m0.price + slopeP * (yMinR - y0);
      var tP2 = m0.price + slopeP * (yMaxR - y0);
      var clipped = clipSegment(sx(yMinR), sy(tP1), sx(yMaxR), sy(tP2), padL, padT, padL + plotW, padT + plotH);
      if (clipped) {
        svg.appendChild(svgLine(clipped[0], clipped[1], clipped[2], clipped[3], C.gold, 2.1, "6 4"));
      }

      // 当前点与垂线
      svg.appendChild(svgLine(cx, cy, cx, padT + plotH, "rgba(255,207,114,0.4)", 1.2, "3 3"));
      svg.appendChild(svgCircle(cx, cy, 6, C.gold, C.bg, 2.2));
      var ptTxt = "YTM " + fmtPct(y0, 2) + " · 价格 " + fmt(m0.price, 2);
      var preferLeft = cx > padL + plotW * 0.58;
      var ptCands = preferLeft ? [
        [cx - 10, cy - 11, "end"],
        [cx - 10, cy + 18, "end"],
        [cx + 10, cy - 11, "start"],
        [cx + 10, cy + 18, "start"],
        [cx - 10, cy - 26, "end"],
        [cx - 10, cy + 30, "end"]
      ] : [
        [cx + 10, cy - 11, "start"],
        [cx + 10, cy + 18, "start"],
        [cx - 10, cy - 11, "end"],
        [cx - 10, cy + 18, "end"],
        [cx + 10, cy - 26, "start"],
        [cx + 10, cy + 30, "start"]
      ];
      var ptPos = pickFreeLabel(ptCands, ptTxt, 11, bondObstacles, bondBounds);
      svg.appendChild(svgText(ptPos.x, ptPos.y, ptTxt, C.gold, ptPos.anchor, 11, "700", true));

      // 顶部图例
      svg.appendChild(svgLine(padL, 16, padL + 18, 16, C.blue, 2.8));
      svg.appendChild(svgText(padL + 24, 20, "真实 Price-YTM 凸形曲线", C.soft, "start", 11));
      svg.appendChild(svgLine(padL + 178, 16, padL + 196, 16, C.gold, 2.1, "6 4"));
      svg.appendChild(svgText(padL + 202, 20, "当前修正久期切线（线性近似）", C.soft, "start", 11));

      sh.setNote("无论利率大涨还是大跌，蓝色真实曲线始终悬在琥珀色切线之上：YTM 上行 +100bp 时，久期线性预测跌 " + fmtPct(Math.abs(approxChg), 2) + "，实际仅跌 " + fmtPct(Math.abs(exactChg), 2) + "（凸性白赚 +" + fmtPct(Math.max(0, convGain), 2) + "）。", "good");
    }
    render();
  }

  /* ==================== 5. option-payoff（第 8 章） ==================== */
  function mountOptionPayoff(root) {
    var sh = createShell(root, {
      key: "option-payoff",
      chapter: "第 8 章",
      title: "期权到期盈亏折线图（六大经典头寸）",
      sub: "绿区盈利、红区亏损，直观看透期权的非线性凸性、权利金成本与盈亏平衡点",
      w: 680, h: 296
    });

    var strategies = [
      { id: "long-call", label: "买入看涨 Long Call" },
      { id: "short-call", label: "卖出看涨 Short Call" },
      { id: "long-put", label: "买入看跌 Long Put" },
      { id: "short-put", label: "卖出看跌 Short Put" },
      { id: "covered-call", label: "备兑开仓 Covered Call" },
      { id: "long-straddle", label: "跨式组合 Long Straddle" }
    ];
    var currentStrat = "long-call";

    var seg = el("div", "flab__seg");
    var btns = {};
    strategies.forEach(function (st) {
      var b = el("button", "flab__seg-btn" + (st.id === currentStrat ? " is-active" : ""), st.label);
      b.type = "button";
      b.addEventListener("click", function () {
        currentStrat = st.id;
        Object.keys(btns).forEach(function (k) {
          btns[k].className = "flab__seg-btn" + (k === currentStrat ? " is-active" : "");
        });
        render();
      });
      btns[st.id] = b;
      seg.appendChild(b);
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sK = makeSlider({ label: "行权价 K", min: 60, max: 140, step: 2, value: 100, format: function (v) { return fmt(v, 0); } }, render);
    var sPrem = makeSlider({ label: "单腿权利金", min: 2, max: 25, step: 1, value: 10, format: function (v) { return fmt(v, 0); } }, render);
    var sS = makeSlider({ label: "到期标的价格 S", min: 60, max: 140, step: 1, value: 114, format: function (v) { return fmt(v, 0); } }, render);
    [sK, sPrem, sS].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(seg);
    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () {
      currentStrat = "long-call";
      Object.keys(btns).forEach(function (k) { btns[k].className = "flab__seg-btn" + (k === currentStrat ? " is-active" : ""); });
      [sK, sPrem, sS].forEach(function (s) { s.reset(); });
      render();
    });

    function evalStrategy(id, S, K, prem) {
      if (id === "long-call") return Math.max(S - K, 0) - prem;
      if (id === "short-call") return prem - Math.max(S - K, 0);
      if (id === "long-put") return Math.max(K - S, 0) - prem;
      if (id === "short-put") return prem - Math.max(K - S, 0);
      if (id === "covered-call") return (S - K) + prem - Math.max(S - K, 0); // 现货建仓价 = K
      return Math.max(S - K, 0) + Math.max(K - S, 0) - 2 * prem; // long-straddle (双腿各付 prem)
    }

    function strategyMeta(id, K, prem) {
      if (id === "long-call") return { bes: [K + prem], maxP: "理论无限", maxL: "-" + fmt(prem, 1), desc: "亏损锁死在权利金 -" + fmt(prem, 0) + "，上方暴涨盈利无上限。" };
      if (id === "short-call") return { bes: [K + prem], maxP: "+" + fmt(prem, 1), maxL: "理论无限", desc: "稳收权利金 +" + fmt(prem, 0) + "，但标的暴涨时亏损无底洞（裸卖看涨极危险）。" };
      if (id === "long-put") return { bes: [K - prem], maxP: "+" + fmt(Math.max(0, K - prem), 1), maxL: "-" + fmt(prem, 1), desc: "下跌保险：标的跌破 " + fmt(K - prem, 0) + " 开始净赚，最大亏损仅权利金。" };
      if (id === "short-put") return { bes: [K - prem], maxP: "+" + fmt(prem, 1), maxL: "-" + fmt(Math.max(0, K - prem), 1), desc: "相当于收保费兜底接盘：标的跌破 " + fmt(K - prem, 0) + " 后线性承担下跌亏损。" };
      if (id === "covered-call") return { bes: [K - prem], maxP: "+" + fmt(prem, 1), maxL: "-" + fmt(Math.max(0, K - prem), 1), desc: "持有建仓价 S₀=K 现货并卖出看涨：放弃 K 以上暴涨空间，换取 +" + fmt(prem, 0) + " 震荡增厚。" };
      return { bes: [K - 2 * prem, K + 2 * prem], maxP: "理论无限", maxL: "-" + fmt(2 * prem, 1), desc: "同时买入 Call + Put（总成本 2×" + fmt(prem, 0) + "=" + fmt(2 * prem, 0) + "）：不赌方向，只赌大幅突破波动！" };
    }

    function render() {
      var K = sK.get(), prem = sPrem.get(), S = sS.get();
      var pnlNow = evalStrategy(currentStrat, S, K, prem);
      var meta = strategyMeta(currentStrat, K, prem);
      var beText = meta.bes.map(function (b) { return fmt(b, 0); }).join(" / ");

      sh.setKpis([
        { label: "当前到期净盈亏", value: fmtSigned(pnlNow, 1), sub: "S = " + fmt(S, 0) + " · K = " + fmt(K, 0), tone: pnlNow >= 0 ? "green" : "red" },
        { label: "盈亏平衡点 BE", value: beText, sub: currentStrat === "long-straddle" ? "双向突破任一边界即盈利" : "穿过平衡点盈亏翻转", tone: "gold" },
        { label: "最大理论盈利", value: meta.maxP, sub: currentStrat === "covered-call" ? "现货成本基准 S₀ = K" : "到期静态口径", tone: "green" },
        { label: "最大理论亏损", value: meta.maxL, sub: currentStrat === "long-straddle" ? "双腿权利金合计 2×" + fmt(prem, 0) : "不含保证金强平", tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 296, padL = 56, padR = 26, padT = 32, padB = 48;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      var xMin = Math.min(50, K - 45), xMax = Math.max(150, K + 45);
      // 采样密集点（包含 K、S 与所有盈亏平衡点保证拐点与零轴精确贴合）
      var xs = [];
      for (var i = 0; i <= 100; i++) xs.push(xMin + ((xMax - xMin) * i) / 100);
      xs.push(K, S);
      meta.bes.forEach(function (b) { if (b >= xMin && b <= xMax) xs.push(b); });
      xs.sort(function (a, b) { return a - b; });

      var pts = [], yLo = -10, yHi = 10;
      for (var j = 0; j < xs.length; j++) {
        var yv = evalStrategy(currentStrat, xs[j], K, prem);
        if (yv < yLo) yLo = yv;
        if (yv > yHi) yHi = yv;
        pts.push([xs[j], yv]);
      }
      var maxAbs = Math.max(Math.abs(yLo), Math.abs(yHi), 20) * 1.15;
      var yMin = -maxAbs, yMax = maxAbs;

      function sx(x) { return padL + ((x - xMin) / (xMax - xMin)) * plotW; }
      function sy(y) { return padT + plotH - ((y - yMin) / (yMax - yMin)) * plotH; }
      var yZero = sy(0);

      // 网格与 Y 轴
      for (var g = 0; g <= 4; g++) {
        var gv = yMin + ((yMax - yMin) * g) / 4;
        var gy = sy(gv);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, Math.abs(gv) < 1e-6 ? C.axis : C.grid, Math.abs(gv) < 1e-6 ? 1.5 : 1, Math.abs(gv) < 1e-6 ? null : "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmtSigned(gv, 0), C.dim, "end", 10.5, null, true));
      }
      svg.appendChild(svgLine(padL, padT, padL, padT + plotH, C.axis, 1.2));

      // 绿区盈利填充 / 红区亏损填充
      var posPoly = [[sx(pts[0][0]), yZero]], negPoly = [[sx(pts[0][0]), yZero]];
      for (var p = 0; p < pts.length; p++) {
        posPoly.push([sx(pts[p][0]), sy(Math.max(0, pts[p][1]))]);
        negPoly.push([sx(pts[p][0]), sy(Math.min(0, pts[p][1]))]);
      }
      posPoly.push([sx(pts[pts.length - 1][0]), yZero]);
      negPoly.push([sx(pts[pts.length - 1][0]), yZero]);
      svg.appendChild(svgPath(polylineD(posPoly) + " Z", "none", 0, C.greenSoft));
      svg.appendChild(svgPath(polylineD(negPoly) + " Z", "none", 0, C.redSoft));

      // 零轴与行权价参考线
      svg.appendChild(svgLine(padL, yZero, padL + plotW, yZero, C.soft, 1.4));
      var xK = sx(K);
      svg.appendChild(svgLine(xK, padT, xK, padT + plotH, "rgba(106,195,255,0.45)", 1.2, "4 4"));
      svg.appendChild(svgText(xK, padT - 6, "行权价 K=" + fmt(K, 0), C.blue, "middle", 10.5, "700", true));

      // 盈亏折线主线
      var linePts = pts.map(function (pt) { return [sx(pt[0]), sy(pt[1])]; });
      svg.appendChild(svgPath(polylineD(linePts), C.text, 2.8));

      // 盈亏平衡点标注（Long Straddle 双 BE 自动左右/上下错位避让）
      var optBounds = { x0: padL + 4, y0: padT + 2, x1: padL + plotW - 4, y1: padT + plotH - 2 };
      var optObstacles = [];
      var visibleBes = meta.bes.filter(function (be) { return be >= xMin && be <= xMax; });
      var tightBes = visibleBes.length === 2 && Math.abs(sx(visibleBes[1]) - sx(visibleBes[0])) < 64;
      visibleBes.forEach(function (be, idx) {
        var bx = sx(be);
        var beLabel = visibleBes.length === 2 ? ("BE" + (idx + 1) + "=" + fmt(be, 0)) : ("BE=" + fmt(be, 0));
        svg.appendChild(svgCircle(bx, yZero, 5, C.bg, C.gold, 2.2));
        var beAnchor = tightBes ? (idx === 0 ? "end" : "start") : "middle";
        var beX = tightBes ? (idx === 0 ? bx - 7 : bx + 7) : clamp(bx, padL + 28, padL + plotW - 28);
        var bePos = pickFreeLabel([
          [beX, yZero + 17, beAnchor],
          [beX, yZero + 29, beAnchor],
          [beX, yZero - 10, beAnchor]
        ], beLabel, 10, optObstacles, optBounds);
        svg.appendChild(svgText(bePos.x, bePos.y, beLabel, C.gold, bePos.anchor, 10, "700", true));
        optObstacles.push(bePos.box);
      });

      // 当前标的价格 S 竖线与圆点（避让 BE 标签与边界）
      var xS = sx(S), yS = sy(pnlNow);
      svg.appendChild(svgLine(xS, padT, xS, padT + plotH, C.gold, 1.6, "5 3"));
      svg.appendChild(svgCircle(xS, yS, 6, pnlNow >= 0 ? C.green : C.red, C.bg, 2.2));
      optObstacles.push({ x0: xS - 8, y0: yS - 8, x1: xS + 8, y1: yS + 8 });
      var sLabelTxt = "S=" + fmt(S, 0) + " → " + fmtSigned(pnlNow, 1);
      var sPreferLeft = xS > padL + plotW * 0.68;
      var sYAbove = Math.abs(yS - yZero) < 16 ? (yZero - 14) : (yS - 11);
      var sCands = sPreferLeft ? [
        [xS - 10, sYAbove, "end"],
        [xS + 10, sYAbove, "start"],
        [xS - 10, yS + 19, "end"],
        [xS + 10, yS + 19, "start"],
        [xS - 10, yZero - 24, "end"],
        [xS + 10, yZero - 24, "start"]
      ] : [
        [xS + 10, sYAbove, "start"],
        [xS - 10, sYAbove, "end"],
        [xS + 10, yS + 19, "start"],
        [xS - 10, yS + 19, "end"],
        [xS + 10, yZero - 24, "start"],
        [xS - 10, yZero - 24, "end"]
      ];
      var sPos = pickFreeLabel(sCands, sLabelTxt, 11, optObstacles, optBounds);
      svg.appendChild(svgText(sPos.x, sPos.y, sLabelTxt, pnlNow >= 0 ? C.green : C.red, sPos.anchor, 11, "800", true));

      // X 轴刻度（轴标题独立成行，不与右端刻度重叠）
      for (var t = 0; t <= 5; t++) {
        var xv = xMin + ((xMax - xMin) * t) / 5;
        var xTick = sx(xv);
        svg.appendChild(svgLine(xTick, padT + plotH, xTick, padT + plotH + 4, C.axis, 1));
        svg.appendChild(svgText(xTick, padT + plotH + 17, fmt(xv, 0), C.dim, "middle", 10.5, null, true));
      }
      svg.appendChild(svgText(padL + plotW / 2, H - 7, "标的价格 S →", C.dim, "middle", 10.5));

      sh.setNote(meta.desc, pnlNow >= 0 ? "good" : "danger");
    }
    render();
  }

  /* ==================== 6. orderbook（第 10 章） ==================== */
  function mountOrderbook(root) {
    var sh = createShell(root, {
      key: "orderbook",
      chapter: "第 10 章",
      title: "限价订单簿（LOB）逐档撮合与市价扫单滑点模拟器",
      sub: "5 档卖盘（10.01~10.05）与 5 档买盘（10.00~9.96），实时高亮被市价单吃穿的深度",
      w: 680, h: 325
    });

    var ASKS = [
      { level: "卖一", price: 10.01, qty: 2800 },
      { level: "卖二", price: 10.02, qty: 4600 },
      { level: "卖三", price: 10.03, qty: 6200 },
      { level: "卖四", price: 10.04, qty: 7400 },
      { level: "卖五", price: 10.05, qty: 9000 }
    ];
    var BIDS = [
      { level: "买一", price: 10.00, qty: 3200 },
      { level: "买二", price: 9.99, qty: 4800 },
      { level: "买三", price: 9.98, qty: 5800 },
      { level: "买四", price: 9.97, qty: 7200 },
      { level: "买五", price: 9.96, qty: 9000 }
    ];
    var side = "buy";

    var seg = el("div", "flab__seg");
    var btnBuy = el("button", "flab__seg-btn is-active", "市价买入（扫卖盘 Ask）");
    var btnSell = el("button", "flab__seg-btn", "市价卖出（砸买盘 Bid）");
    btnBuy.type = "button"; btnSell.type = "button";
    btnBuy.addEventListener("click", function () { side = "buy"; btnBuy.className = "flab__seg-btn is-active"; btnSell.className = "flab__seg-btn"; render(); });
    btnSell.addEventListener("click", function () { side = "sell"; btnSell.className = "flab__seg-btn is-active"; btnBuy.className = "flab__seg-btn"; render(); });
    seg.appendChild(btnBuy); seg.appendChild(btnSell);

    var grid = el("div", "flab__controls flab__controls--1");
    var sQ = makeSlider({ label: "市价下单股数", min: 100, max: 30000, step: 100, value: 8500, format: function (v) { return fmt(v, 0) + " 股"; } }, render);
    grid.appendChild(sQ.el);

    sh.body.appendChild(seg);
    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () {
      side = "buy"; btnBuy.className = "flab__seg-btn is-active"; btnSell.className = "flab__seg-btn";
      sQ.reset(); render();
    });

    function render() {
      var Q = Math.round(sQ.get());
      var mid = (ASKS[0].price + BIDS[0].price) / 2;
      var spreadBps = ((ASKS[0].price - BIDS[0].price) / mid) * 10000;
      var book = side === "buy" ? ASKS : BIDS;

      var rem = Q, filled = 0, notional = 0, touched = 0;
      var fills = {};
      for (var i = 0; i < book.length; i++) {
        var f = Math.min(rem, book[i].qty);
        fills[book[i].level] = f;
        if (f > 0) {
          touched++;
          filled += f;
          notional += f * book[i].price;
          rem -= f;
        }
      }
      var vwap = filled > 0 ? notional / filled : mid;
      var slipPerShare = side === "buy" ? (vwap - mid) : (mid - vwap);
      var slipYuan = slipPerShare * filled;
      var slipBps = (slipPerShare / mid) * 10000;

      sh.setKpis([
        { label: "中间价 Mid / 盘口价差", value: fmt(mid, 3) + " 元", sub: "一档价差 " + fmt(spreadBps, 1) + " bps", tone: "blue" },
        { label: "加权平均成交价 VWAP", value: fmt(vwap, 4) + " 元", sub: "共扫穿 " + touched + " 档挂单深度", tone: "gold" },
        { label: "相对中间价滑点", value: fmt(slipBps, 1) + " bps", sub: "单股冲击 " + fmtSigned(side === "buy" ? slipPerShare : -slipPerShare, 4) + " 元", tone: slipBps > 20 ? "red" : "gold" },
        { label: "实际滑点损失", value: fmt(slipYuan, 2) + " 元", sub: "总成交额 " + fmt(notional, 0) + " 元", tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, maxQty = 9500;
      var barX = 166, barMaxW = 336, rowH = 25;

      // 表头
      svg.appendChild(svgText(48, 19, "档位", C.dim, "middle", 10.5, "700"));
      svg.appendChild(svgText(120, 19, "挂单价格", C.dim, "middle", 10.5, "700"));
      svg.appendChild(svgText(barX, 19, "盘口深度（高亮金色 = 本次市价单吃掉的股数）", C.dim, "start", 10.5, "700"));
      svg.appendChild(svgText(W - 18, 19, "成交 / 挂单", C.dim, "end", 10.5, "700"));

      // 上半部分：卖五 → 卖一
      for (var a = 4; a >= 0; a--) {
        var rowIdx = 4 - a;
        var y = 28 + rowIdx * rowH;
        var lv = ASKS[a];
        var eaten = side === "buy" ? (fills[lv.level] || 0) : 0;
        var wTotal = (lv.qty / maxQty) * barMaxW;
        var wEat = (eaten / maxQty) * barMaxW;

        svg.appendChild(svgRect(16, y, W - 32, rowH - 3, eaten > 0 ? "rgba(255,207,114,0.07)" : "rgba(255,143,163,0.03)", 4));
        svg.appendChild(svgText(48, y + 15, lv.level, C.red, "middle", 11, "700"));
        svg.appendChild(svgText(120, y + 15, fmt(lv.price, 2), C.red, "middle", 11.5, "700", true));
        svg.appendChild(svgRect(barX, y + 4, wTotal, 14, "rgba(255,143,163,0.24)", 3, "rgba(255,143,163,0.45)", 0.8));
        if (wEat > 0) svg.appendChild(svgRect(barX, y + 4, wEat, 14, "rgba(255,207,114,0.88)", 3));
        var txtInfo = eaten > 0 ? ("吃 " + fmt(eaten, 0) + " / " + fmt(lv.qty, 0)) : (fmt(lv.qty, 0) + " 股");
        svg.appendChild(svgText(W - 18, y + 15, txtInfo, eaten > 0 ? C.gold : C.dim, "end", 10.5, eaten > 0 ? "700" : null, true));
      }

      // 中间价与价差横幅
      var midY = 28 + 5 * rowH + 4;
      svg.appendChild(svgRect(16, midY, W - 32, 28, "rgba(106,195,255,0.12)", 6, "rgba(106,195,255,0.38)", 1));
      svg.appendChild(svgText(W / 2, midY + 18, "中间价 Mid = " + fmt(mid, 3) + " 元   ·   盘口价差 = 0.01 元 (" + fmt(spreadBps, 1) + " bps)   ·   本单均价 VWAP = " + fmt(vwap, 4) + " 元", C.blue, "middle", 11, "700", true));

      // 下半部分：买一 → 买五
      var bidStartY = midY + 34;
      for (var b = 0; b < 5; b++) {
        var yb = bidStartY + b * rowH;
        var blv = BIDS[b];
        var beaten = side === "sell" ? (fills[blv.level] || 0) : 0;
        var bwTotal = (blv.qty / maxQty) * barMaxW;
        var bwEat = (beaten / maxQty) * barMaxW;

        svg.appendChild(svgRect(16, yb, W - 32, rowH - 3, beaten > 0 ? "rgba(255,207,114,0.07)" : "rgba(142,240,209,0.03)", 4));
        svg.appendChild(svgText(48, yb + 15, blv.level, C.green, "middle", 11, "700"));
        svg.appendChild(svgText(120, yb + 15, fmt(blv.price, 2), C.green, "middle", 11.5, "700", true));
        svg.appendChild(svgRect(barX, yb + 4, bwTotal, 14, "rgba(142,240,209,0.22)", 3, "rgba(142,240,209,0.45)", 0.8));
        if (bwEat > 0) svg.appendChild(svgRect(barX, yb + 4, bwEat, 14, "rgba(255,207,114,0.88)", 3));
        var bInfo = beaten > 0 ? ("吃 " + fmt(beaten, 0) + " / " + fmt(blv.qty, 0)) : (fmt(blv.qty, 0) + " 股");
        svg.appendChild(svgText(W - 18, yb + 15, bInfo, beaten > 0 ? C.gold : C.dim, "end", 10.5, beaten > 0 ? "700" : null, true));
      }

      sh.setNote("这笔 " + fmt(Q, 0) + " 股" + (side === "buy" ? "市价买单" : "市价卖单") + "直接扫穿 " + touched + " 档深度，相对中间价产生 " + fmt(slipBps, 1) + " bps（" + fmt(slipYuan, 2) + " 元）冲击滑点——大资金必须用 TWAP/VWAP 拆单执行。", touched >= 4 ? "danger" : (touched === 1 ? "good" : ""));
    }
    render();
  }

  /* ==================== 7. efficient-frontier（第 13 章） ==================== */
  function mountEfficientFrontier(root) {
    var sh = createShell(root, {
      key: "efficient-frontier",
      chapter: "第 13 章",
      title: "马科维茨双资产有效前沿实验台",
      sub: "把相关系数 ρ 往左拉，观察组合曲线如何向左弓起：收益不减，波动凭空蒸发",
      w: 680, h: 306
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sRA = makeSlider({ label: "资产 A 预期收益", min: 4, max: 18, step: 0.5, value: 12, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sSA = makeSlider({ label: "资产 A 年化波动", min: 10, max: 35, step: 1, value: 22, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sRB = makeSlider({ label: "资产 B 预期收益", min: 1, max: 8, step: 0.5, value: 5, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sSB = makeSlider({ label: "资产 B 年化波动", min: 3, max: 15, step: 1, value: 8, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sRho = makeSlider({ label: "相关系数 ρ", min: -0.9, max: 1.0, step: 0.05, value: 0.0, format: function (v) { return fmtSigned(v, 2); } }, render);
    var sW = makeSlider({ label: "资产 A 权重 w", min: 0, max: 100, step: 2, value: 45, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    [sRA, sSA, sRB, sSB, sRho, sW].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sRA, sSA, sRB, sSB, sRho, sW].forEach(function (s) { s.reset(); }); render(); });

    function render() {
      var rA = sRA.get() / 100, sA = sSA.get() / 100;
      var rB = sRB.get() / 100, sB = sSB.get() / 100;
      var rho = sRho.get(), w = sW.get() / 100, rf = 0.03;

      function port(ww) {
        var mu = ww * rA + (1 - ww) * rB;
        var varP = Math.max(0, ww * ww * sA * sA + (1 - ww) * (1 - ww) * sB * sB + 2 * ww * (1 - ww) * rho * sA * sB);
        return { w: ww, mu: mu, sig: Math.sqrt(varP) };
      }

      var denom = sA * sA + sB * sB - 2 * rho * sA * sB;
      var wMVP = denom > 1e-12 ? clamp((sB * sB - rho * sA * sB) / denom, 0, 1) : 0.5;
      var mvp = port(wMVP);
      var cur = port(w);
      var sharpe = cur.sig > 1e-6 ? (cur.mu - rf) / cur.sig : 0;
      var linSig = w * sA + (1 - w) * sB;
      var volSaveAbs = Math.max(0, linSig - cur.sig);
      var volSaveRel = linSig > 1e-6 ? volSaveAbs / linSig : 0;

      sh.setKpis([
        { label: "组合预期收益 μ", value: fmtPct(cur.mu, 2), sub: "A " + fmt(w * 100, 0) + "% + B " + fmt((1 - w) * 100, 0) + "%", tone: "blue" },
        { label: "组合年化波动 σ", value: fmtPct(cur.sig, 2), sub: "加权均值基准 " + fmtPct(linSig, 2), tone: "gold" },
        { label: "夏普比率 (rf=3%)", value: fmt(sharpe, 2), sub: "每单位风险超额收益", tone: sharpe >= 0.5 ? "green" : "gold" },
        { label: "分散化降波幅度", value: "−" + fmtPct(volSaveAbs, 2), sub: "相对降幅 " + fmtPct(volSaveRel, 1) + " · MVP 权重 A=" + fmt(wMVP * 100, 0) + "%", tone: "green" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 306, padL = 56, padR = 32, padT = 32, padB = 50;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      var sigMax = Math.max(sA, sB, 0.25) * 1.15;
      var muMax = Math.max(rA, rB, 0.14) * 1.18;
      function sx(sig) { return padL + (clamp(sig, 0, sigMax) / sigMax) * plotW; }
      function sy(mu) { return padT + plotH - (clamp(mu, 0, muMax) / muMax) * plotH; }

      // 网格
      for (var g = 0; g <= 4; g++) {
        var gy = padT + (plotH * g) / 4;
        var mv = muMax * (1 - g / 4);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, g === 4 ? C.axis : C.grid, 1, g === 4 ? null : "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmtPct(mv, 0), C.dim, "end", 10.5, null, true));
        var gx = padL + (plotW * g) / 4;
        var sv = (sigMax * g) / 4;
        svg.appendChild(svgLine(gx, padT, gx, padT + plotH, g === 0 ? C.axis : C.grid, 1, g === 0 ? null : "3 4"));
        svg.appendChild(svgText(gx, padT + plotH + 17, fmtPct(sv, 0), C.dim, "middle", 10.5, null, true));
      }
      svg.appendChild(svgText(padL + plotW / 2, H - 7, "年化波动 σ →", C.dim, "middle", 10.5));
      svg.appendChild(svgText(padL + 6, padT - 10, "↑ 预期收益 μ", C.dim, "start", 10.5));

      // ρ = +1 无分散基准直线
      svg.appendChild(svgLine(sx(sB), sy(rB), sx(sA), sy(rA), "rgba(149,176,227,0.34)", 1.3, "5 4"));

      // 100 权重采样有效前沿 vs 下方无效弧
      var effPts = [], ineffPts = [];
      for (var i = 0; i <= 100; i++) {
        var pt = port(i / 100);
        var sc = [sx(pt.sig), sy(pt.mu)];
        if (pt.mu >= mvp.mu - 1e-6) effPts.push(sc);
        if (pt.mu <= mvp.mu + 1e-6) ineffPts.push(sc);
      }
      if (ineffPts.length > 1) svg.appendChild(svgPath(polylineD(ineffPts), C.dim, 1.8, "none", "4 4"));
      if (effPts.length > 1) svg.appendChild(svgPath(polylineD(effPts), C.blue, 3));

      // 分散化降波水平箭头（从无分散线性波动点指向当前组合点）
      if (volSaveAbs > 0.002) {
        svg.appendChild(svgLine(sx(linSig), sy(cur.mu), sx(cur.sig), sy(cur.mu), C.green, 1.5, "3 3"));
      }

      // 资产 A / 资产 B / MVP / 当前权重金点（全面防碰撞避让）
      var efBounds = { x0: padL + 4, y0: padT + 2, x1: padL + plotW - 4, y1: padT + plotH - 2 };
      var ax = sx(sA), ay = sy(rA), bx = sx(sB), by = sy(rB);
      var mx = sx(mvp.sig), my = sy(mvp.mu);
      var cx = sx(cur.sig), cy = sy(cur.mu);
      var efObstacles = [
        { x0: ax - 7, y0: ay - 7, x1: ax + 7, y1: ay + 7 },
        { x0: bx - 7, y0: by - 7, x1: bx + 7, y1: by + 7 },
        { x0: mx - 7, y0: my - 7, x1: mx + 7, y1: my + 7 },
        { x0: cx - 8, y0: cy - 8, x1: cx + 8, y1: cy + 8 }
      ];

      var txtA = "资产 A (" + fmtPct(sA, 0) + ", " + fmtPct(rA, 1) + ")";
      svg.appendChild(svgCircle(ax, ay, 5.5, C.red, C.bg, 2));
      var posA = pickFreeLabel([
        [ax - 8, ay - 10, "end"],
        [ax - 8, ay + 16, "end"],
        [ax + 8, ay - 10, "start"],
        [ax + 8, ay + 16, "start"]
      ], txtA, 10.5, efObstacles, efBounds);
      svg.appendChild(svgText(posA.x, posA.y, txtA, C.red, posA.anchor, 10.5, "700", true));
      efObstacles.push(posA.box);

      var txtB = "资产 B (" + fmtPct(sB, 0) + ", " + fmtPct(rB, 1) + ")";
      svg.appendChild(svgCircle(bx, by, 5.5, C.blue, C.bg, 2));
      var posB = pickFreeLabel([
        [bx + 8, by + 15, "start"],
        [bx + 8, by - 10, "start"],
        [bx - 8, by + 15, "end"],
        [bx - 8, by - 10, "end"]
      ], txtB, 10.5, efObstacles, efBounds);
      svg.appendChild(svgText(posB.x, posB.y, txtB, C.blue, posB.anchor, 10.5, "700", true));
      efObstacles.push(posB.box);

      // MVP 菱形
      svg.appendChild(svgPath("M" + mx + "," + (my - 6) + " L" + (mx + 6) + "," + my + " L" + mx + "," + (my + 6) + " L" + (mx - 6) + "," + my + " Z", C.bg, 1.5, C.green));
      var posM = pickFreeLabel([
        [mx - 9, my + 4, "end"],
        [mx - 9, my - 10, "end"],
        [mx + 9, my + 4, "start"],
        [mx + 9, my - 10, "start"],
        [mx, my - 12, "middle"]
      ], "MVP", 10.5, efObstacles, efBounds);
      svg.appendChild(svgText(posM.x, posM.y, "MVP", C.green, posM.anchor, 10.5, "800", true));
      efObstacles.push(posM.box);

      // 当前权重高亮金点（靠近 A/B 时自动翻转到空侧避免重合）
      svg.appendChild(svgCircle(cx, cy, 7, C.gold, C.bg, 2.2));
      var txtC = "当前 w=" + fmt(w * 100, 0) + "% · SR=" + fmt(sharpe, 2);
      var cPrefLeft = cx > padL + plotW * 0.62;
      var cCands = cPrefLeft ? [
        [cx - 11, cy - 10, "end"],
        [cx - 11, cy + 19, "end"],
        [cx + 11, cy - 10, "start"],
        [cx + 11, cy + 19, "start"],
        [cx - 11, cy - 26, "end"],
        [cx - 11, cy + 32, "end"],
        [cx + 11, cy - 26, "start"],
        [cx + 11, cy + 32, "start"]
      ] : [
        [cx + 11, cy - 10, "start"],
        [cx + 11, cy + 19, "start"],
        [cx - 11, cy - 10, "end"],
        [cx - 11, cy + 19, "end"],
        [cx + 11, cy - 26, "start"],
        [cx + 11, cy + 32, "start"],
        [cx - 11, cy - 26, "end"],
        [cx - 11, cy + 32, "end"]
      ];
      var posC = pickFreeLabel(cCands, txtC, 11, efObstacles, efBounds);
      svg.appendChild(svgText(posC.x, posC.y, txtC, C.gold, posC.anchor, 11, "800", true));

      // 顶部图例
      svg.appendChild(svgLine(padL + 110, 16, padL + 128, 16, C.blue, 3));
      svg.appendChild(svgText(padL + 134, 20, "有效前沿", C.soft, "start", 10.5));
      svg.appendChild(svgLine(padL + 206, 16, padL + 224, 16, "rgba(149,176,227,0.45)", 1.3, "5 4"));
      svg.appendChild(svgText(padL + 230, 20, "ρ=+1 无分散基准线", C.dim, "start", 10.5));

      sh.setNote("相关性 ρ = " + fmtSigned(rho, 2) + " 时，当前组合比“单买加权平均波动”免费省下 " + fmtPct(volSaveAbs, 2) + "（降幅 " + fmtPct(volSaveRel, 1) + "）的年化波动——分散化是金融世界唯一的免费午餐。", volSaveRel > 0.12 ? "good" : "");
    }
    render();
  }

  /* ==================== 8. kelly（第 13 章） ==================== */
  function mountKelly(root) {
    var sh = createShell(root, {
      key: "kelly",
      chapter: "第 13 章",
      title: "凯利公式与复利增长率模拟器",
      sub: "左图看期望对数增速 G(f) 抛物线；右图看 60 轮固定随机路径下半凯利 vs 全凯利 vs 1.5×超额下注分化",
      w: 680, h: 300
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sP = makeSlider({ label: "胜率 p", min: 35, max: 75, step: 1, value: 55, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sB = makeSlider({ label: "盈亏比 b", min: 0.5, max: 3.5, step: 0.1, value: 1.5, format: function (v) { return fmt(v, 1) + " : 1"; } }, render);
    var sF = makeSlider({ label: "实际下注仓位 f", min: 2, max: 95, step: 1, value: 20, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    [sP, sB, sF].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sP, sB, sF].forEach(function (s) { s.reset(); }); render(); });

    // 固定种子生成 60 轮均匀随机数，拖动胜率 p 时路径平滑变化
    var rng = createRng(20261308);
    var UNIFS = [];
    for (var ui = 0; ui < 60; ui++) UNIFS.push(rng());

    function logGrowth(p, b, f) {
      f = clamp(f, 0, 0.99);
      return p * Math.log(1 + b * f) + (1 - p) * Math.log(1 - f);
    }

    function simPath(p, b, f) {
      var v = 1, peak = 1, maxDD = 0, arr = [1];
      for (var i = 0; i < UNIFS.length; i++) {
        var win = UNIFS[i] < p;
        v = Math.max(1e-4, v * (win ? (1 + b * f) : (1 - f)));
        if (v > peak) peak = v;
        var dd = (peak - v) / peak;
        if (dd > maxDD) maxDD = dd;
        arr.push(v);
      }
      return { path: arr, end: v, maxDD: maxDD };
    }

    function render() {
      var p = sP.get() / 100, b = sB.get(), f = sF.get() / 100;
      var q = 1 - p;
      var edge = p * b - q;
      var fStarRaw = edge / b;
      var fStar = clamp(fStarRaw, 0, 0.95);
      var fHalf = 0.5 * fStar;
      var negExp = fStar <= 0.005;
      var fOver = negExp ? Math.max(f, 0.15) : Math.min(0.95, 1.5 * fStar);
      var gCur = logGrowth(p, b, f);
      var gStar = logGrowth(p, b, fStar);

      var simHalf = simPath(p, b, negExp ? 0 : fHalf);
      var simFull = simPath(p, b, negExp ? 0 : fStar);
      var simOver = simPath(p, b, fOver);

      sh.setKpis([
        { label: "全凯利最优仓位 f*", value: !negExp ? fmtPct(fStar, 1) : "0.0%（不下注）", sub: "每轮期望优势 pb−q = " + fmtSigned(edge, 3), tone: !negExp ? "blue" : "red" },
        { label: "半凯利建议仓位 0.5f*", value: !negExp ? fmtPct(fHalf, 1) : "0.0%（空仓）", sub: !negExp ? "保留 75% 增速 · 方差降 75%" : "负期望不参与博弈，保住本金", tone: "green" },
        { label: "当前 f 期望对数增速", value: fmtSignedPct(gCur, 2) + "/轮", sub: "峰值 G(f*) = " + fmtSignedPct(gStar, 2) + "/轮", tone: gCur > 0 ? "gold" : "red" },
        negExp
          ? { label: "60 轮终值：空仓 / 盲目下注", value: "1.00× / " + fmt(simOver.end, 2) + "×", sub: "盲目下注 " + fmtPct(fOver, 0) + " 最大回撤 −" + fmtPct(simOver.maxDD, 0), tone: "red" }
          : { label: "60 轮终值：半 / 超额", value: fmt(simHalf.end, 2) + "× / " + fmt(simOver.end, 2) + "×", sub: "1.5× 超额最大回撤 −" + fmtPct(simOver.maxDD, 0), tone: simOver.end < simHalf.end ? "red" : "green" }
      ]);

      var svg = sh.svg;
      clearNode(svg);

      // ====== 左图：G(f) 期望对数增长率曲线 ======
      var lX0 = 52, lX1 = 326, lY0 = 36, lY1 = 258;
      var lW = lX1 - lX0, lH = lY1 - lY0;
      svg.appendChild(svgText((lX0 + lX1) / 2, 20, "① 期望对数增长率 G(f) 抛物线", C.text, "middle", 12, "700"));

      var gPts = [], gMax = 0.02, gMin = -0.04;
      for (var i = 0; i <= 95; i++) {
        var ff = i / 100;
        var gg = logGrowth(p, b, ff);
        if (gg > gMax) gMax = gg;
        if (gg < gMin) gMin = gg;
        gPts.push([ff, gg]);
      }
      gMin = Math.max(gMin, -Math.max(gMax * 2.5, 0.25)); // 截断极深负值保持上半部分清晰
      gMax = Math.max(gMax * 1.45, 0.035);

      function lx(ff) { return lX0 + (ff / 0.95) * lW; }
      function ly(gg) { return lY0 + lH - ((clamp(gg, gMin, gMax) - gMin) / (gMax - gMin)) * lH; }
      var lyZero = ly(0);

      for (var gi = 0; gi <= 4; gi++) {
        var gv = gMin + ((gMax - gMin) * gi) / 4;
        var yy = ly(gv);
        svg.appendChild(svgLine(lX0, yy, lX1, yy, C.grid, 1, "3 4"));
        svg.appendChild(svgText(lX0 - 6, yy + 3.5, fmtSignedPct(gv, 0), C.dim, "end", 9.5, null, true));
      }
      svg.appendChild(svgLine(lX0, lY0, lX0, lY1, C.axis, 1.1));
      svg.appendChild(svgLine(lX0, lyZero, lX1, lyZero, C.soft, 1.3));

      // G > 0 绿色填充
      var posD = [[lx(0), lyZero]];
      for (var pi = 0; pi < gPts.length; pi++) posD.push([lx(gPts[pi][0]), ly(Math.max(0, gPts[pi][1]))]);
      posD.push([lx(0.95), lyZero]);
      svg.appendChild(svgPath(polylineD(posD) + " Z", "none", 0, C.greenSoft));
      svg.appendChild(svgPath(polylineD(gPts.map(function (pt) { return [lx(pt[0]), ly(pt[1])]; })), C.blue, 2.5));

      var kBounds = { x0: lX0 + 2, y0: lY0 + 1, x1: lX1 - 2, y1: lY1 - 2 };
      var fx = lx(f), fy = ly(gCur);
      var kObstacles = [{ x0: fx - 7, y0: fy - 7, x1: fx + 7, y1: fy + 7 }];

      if (!negExp) {
        var xHalf = lx(fHalf), xStar = lx(fStar);
        svg.appendChild(svgLine(xHalf, lY0, xHalf, lY1, C.green, 1.3, "4 3"));
        var halfPos = pickFreeLabel([
          [xHalf - 4, lY1 - 6, "end"],
          [xHalf + 4, lY1 - 6, "start"],
          [xHalf, lY1 - 6, "middle"]
        ], "0.5f*", 9.5, kObstacles, kBounds);
        svg.appendChild(svgText(halfPos.x, halfPos.y, "0.5f*", C.green, halfPos.anchor, 9.5, "700", true));
        kObstacles.push(halfPos.box);

        svg.appendChild(svgLine(xStar, lY0, xStar, lY1, C.blue, 1.3, "4 3"));
        var starPos = pickFreeLabel([
          [xStar + 4, lY0 + 11, "start"],
          [xStar - 4, lY0 + 11, "end"],
          [xStar, lY0 + 11, "middle"]
        ], "f*", 9.5, kObstacles, kBounds);
        svg.appendChild(svgText(starPos.x, starPos.y, "f*", C.blue, starPos.anchor, 9.5, "700", true));
        kObstacles.push(starPos.box);
      }
      // 当前仓位 f（动态防碰撞定位，避免与 0.5f* / f* 叠字）
      svg.appendChild(svgCircle(fx, fy, 5.5, C.gold, C.bg, 2));
      var fLabel = "f=" + fmt(f * 100, 0) + "%";
      var fPos = pickFreeLabel(
        f > 0.68 ? [
          [fx - 9, fy - 8, "end"],
          [fx - 9, fy + 16, "end"],
          [fx + 9, fy - 8, "start"],
          [fx + 9, fy + 16, "start"],
          [fx - 9, fy - 22, "end"],
          [fx - 9, fy + 26, "end"]
        ] : [
          [fx - 9, fy - 8, "end"],
          [fx + 9, fy - 8, "start"],
          [fx + 9, fy + 16, "start"],
          [fx - 9, fy + 16, "end"],
          [fx, fy - 12, "middle"],
          [fx, fy + 18, "middle"],
          [fx + 9, fy + 28, "start"]
        ],
        fLabel, 10, kObstacles, kBounds
      );
      svg.appendChild(svgText(fPos.x, fPos.y, fLabel, C.gold, fPos.anchor, 10, "800", true));

      [0, 0.25, 0.5, 0.75, 0.95].forEach(function (tv) {
        svg.appendChild(svgText(lx(tv), lY1 + 15, fmt(tv * 100, 0) + "%", C.dim, "middle", 9.5, null, true));
      });
      svg.appendChild(svgText((lX0 + lX1) / 2, 290, "仓位比例 f", C.dim, "middle", 10));

      // ====== 右图：60 轮随机路径净值（对数轴） ======
      var rX0 = 384, rX1 = 662, rY0 = 36, rY1 = 258;
      var rW = rX1 - rX0, rH = rY1 - rY0;
      svg.appendChild(svgText((rX0 + rX1) / 2, 20, "② 60 轮固定随机路径净值（对数轴）", C.text, "middle", 12, "700"));

      var allV = simHalf.path.concat(simFull.path, simOver.path);
      var logMin = Math.log10(0.2), logMax = Math.log10(4);
      for (var ai = 0; ai < allV.length; ai++) {
        var lg = Math.log10(Math.max(1e-3, allV[ai]));
        if (lg < logMin) logMin = lg;
        if (lg > logMax) logMax = lg;
      }
      logMin = Math.max(-2.5, logMin - 0.15);
      logMax = logMax + 0.18;

      function rx(step) { return rX0 + (step / 60) * rW; }
      function ry(val) {
        var lg = clamp(Math.log10(Math.max(1e-3, val)), logMin, logMax);
        return rY0 + rH - ((lg - logMin) / (logMax - logMin)) * rH;
      }

      for (var rg = 0; rg <= 4; rg++) {
        var rlg = logMin + ((logMax - logMin) * rg) / 4;
        var rv = Math.pow(10, rlg);
        var ryy = ry(rv);
        svg.appendChild(svgLine(rX0, ryy, rX1, ryy, C.grid, 1, "3 4"));
        svg.appendChild(svgText(rX0 - 6, ryy + 3.5, rv >= 10 ? fmt(rv, 0) + "×" : fmt(rv, 1) + "×", C.dim, "end", 9.5, null, true));
      }
      svg.appendChild(svgLine(rX0, rY0, rX0, rY1, C.axis, 1.1));
      if (0 >= logMin && 0 <= logMax) {
        svg.appendChild(svgLine(rX0, ry(1), rX1, ry(1), C.soft, 1.1, "5 3"));
      }

      function drawSim(sim, color, width) {
        var pts = sim.path.map(function (v, idx) { return [rx(idx), ry(v)]; });
        svg.appendChild(svgPath(polylineD(pts), color, width));
      }
      drawSim(simOver, C.red, 2.0);
      if (!negExp) {
        drawSim(simFull, C.blue, 2.2);
        drawSim(simHalf, C.green, 2.5);
      } else {
        drawSim(simHalf, C.green, 2.5);
        svg.appendChild(svgText((rX0 + rX1) / 2, clamp(ry(1) - 10, rY0 + 14, rY1 - 12), "负期望：最优仓位 0%（不下注）", C.green, "middle", 10.5, "700"));
      }

      [0, 20, 40, 60].forEach(function (st) {
        svg.appendChild(svgText(rx(st), rY1 + 15, "第" + st + "轮", C.dim, "middle", 9.5));
      });
      // 右图底部图例
      if (!negExp) {
        svg.appendChild(svgLine(rX0, 286, rX0 + 14, 286, C.green, 2.5));
        svg.appendChild(svgText(rX0 + 18, 290, "半凯利", C.green, "start", 10, "700"));
        svg.appendChild(svgLine(rX0 + 72, 286, rX0 + 86, 286, C.blue, 2.2));
        svg.appendChild(svgText(rX0 + 90, 290, "全凯利", C.blue, "start", 10, "700"));
        svg.appendChild(svgLine(rX0 + 146, 286, rX0 + 160, 286, C.red, 2.0));
        svg.appendChild(svgText(rX0 + 164, 290, "1.5×超额下注", C.red, "start", 10, "700"));
      } else {
        svg.appendChild(svgLine(rX0, 286, rX0 + 14, 286, C.green, 2.5));
        svg.appendChild(svgText(rX0 + 18, 290, "半/全凯利 0% (保本)", C.green, "start", 10, "700"));
        svg.appendChild(svgLine(rX0 + 146, 286, rX0 + 160, 286, C.red, 2.0));
        svg.appendChild(svgText(rX0 + 164, 290, "盲目下注 " + fmtPct(fOver, 0), C.red, "start", 10, "700"));
      }

      if (negExp) {
        sh.setNote("负期望警示：当前胜率与盈亏比下 pb − q = " + fmt(edge, 3) + " ≤ 0，凯利建议仓位为 0%（空仓保本 1.0×）——任何下注比例长期都会把资金磨光。", "danger");
      } else if (gCur < 0) {
        sh.setNote("危险过量区！当前仓位 f = " + fmtPct(f, 0) + " 已越过复利零增长红线（G(f) = " + fmtSignedPct(gCur, 2) + "/轮 < 0），哪怕游戏本身是正期望，长期复利也必然归零破产！", "danger");
      } else if (f > fStar) {
        sh.setNote("当前仓位高于全凯利 f*（" + fmtPct(fStar, 1) + "）：回撤急剧放大而复利增速反而下降！实战中建议采用半凯利 " + fmtPct(fHalf, 1) + "。", "");
      } else {
        sh.setNote("理性仓位区：半凯利 " + fmtPct(fHalf, 1) + " 在 60 轮路径中走势稳健（终值 " + fmt(simHalf.end, 2) + "×，最大回撤 −" + fmtPct(simHalf.maxDD, 0) + "），有效规避参数估计误差。", "good");
      }
    }
    render();
  }

  /* ==================== 9. factor-ic（第 15 章） ==================== */
  function mountFactorIC(root) {
    var sh = createShell(root, {
      key: "factor-ic",
      chapter: "第 15 章",
      title: "因子截面 IC / RankIC 与五组分层实验台",
      sub: "60 只股票截面散点 + Q1~Q5 五组收益柱；勾选注入极端离群点，直击 Pearson IC 被瞬间拉歪",
      w: 680, h: 295
    });

    var grid = el("div", "flab__controls");
    var sRho = makeSlider({ label: "真实信号强度 ρ", min: -0.2, max: 0.6, step: 0.05, value: 0.30, format: function (v) { return fmtSigned(v, 2); } }, render);

    var checkWrap = el("label", "flab__check");
    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = false;
    checkWrap.appendChild(cb);
    checkWrap.appendChild(el("span", "", "注入 2 个极端离群点（财报暴雷/妖股）"));
    cb.addEventListener("change", function () {
      checkWrap.className = "flab__check" + (cb.checked ? " is-checked" : "");
      render();
    });

    grid.appendChild(sRho.el);
    grid.appendChild(checkWrap);

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () {
      sRho.reset();
      cb.checked = false;
      checkWrap.className = "flab__check";
      render();
    });

    // 固定 60 对标准正态底样
    var nrng = createNormalRng(15060);
    var BASE = [];
    for (var bi = 0; bi < 60; bi++) {
      BASE.push([clamp(nrng(), -2.4, 2.4), clamp(nrng(), -2.4, 2.4)]);
    }

    function pearson(xs, ys) {
      var n = xs.length, mx = 0, my = 0;
      for (var i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
      mx /= n; my /= n;
      var num = 0, dx2 = 0, dy2 = 0;
      for (var j = 0; j < n; j++) {
        var dx = xs[j] - mx, dy = ys[j] - my;
        num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
      }
      var den = Math.sqrt(dx2 * dy2);
      return { r: den > 1e-12 ? num / den : 0, slope: dx2 > 1e-12 ? num / dx2 : 0, intercept: my - (dx2 > 1e-12 ? (num / dx2) * mx : 0) };
    }

    function ranks(arr) {
      var idx = arr.map(function (v, i) { return { v: v, i: i }; });
      idx.sort(function (a, b) { return a.v - b.v; });
      var out = new Array(arr.length);
      for (var i = 0; i < idx.length; ) {
        var j = i;
        while (j + 1 < idx.length && idx[j + 1].v === idx[i].v) j++;
        var avgRank = (i + j) / 2 + 1;
        for (var k = i; k <= j; k++) out[idx[k].i] = avgRank;
        i = j + 1;
      }
      return out;
    }

    function render() {
      var rho = sRho.get();
      var outliers = !!cb.checked;
      var scaleZ = Math.sqrt(Math.max(0, 1 - rho * rho));
      var stocks = [];
      for (var i = 0; i < 60; i++) {
        var x = BASE[i][0];
        var y = 1.0 + 4.5 * (rho * x + scaleZ * BASE[i][1]); // 月收益 (%)
        stocks.push({ f: x, ret: y, out: false });
      }
      if (outliers) {
        var opp = rho >= 0 ? -1 : 1;
        stocks[58] = { f: 4.5, ret: opp * 26.0, out: true };
        stocks[59] = { f: -4.3, ret: -opp * 24.0, out: true };
      }

      var fs = stocks.map(function (s) { return s.f; });
      var rs = stocks.map(function (s) { return s.ret; });
      var pStat = pearson(fs, rs);
      var rStat = pearson(ranks(fs), ranks(rs));

      // 五组分层 Q1..Q5（每组 12 只）
      var sorted = stocks.slice().sort(function (a, b) { return a.f - b.f; });
      var qMeans = [];
      for (var q = 0; q < 5; q++) {
        var sum = 0;
        for (var k = q * 12; k < (q + 1) * 12; k++) sum += sorted[k].ret;
        qMeans.push(sum / 12);
      }
      var lsSpread = qMeans[4] - qMeans[0];
      var diff = Math.abs(pStat.r - rStat.r);

      sh.setKpis([
        { label: "Pearson IC", value: fmtSigned(pStat.r, 3), sub: outliers ? "已被 2 个离群点猛烈拉歪！" : "线性相关系数", tone: outliers && diff > 0.12 ? "red" : "gold" },
        { label: "Spearman RankIC", value: fmtSigned(rStat.r, 3), sub: "按横截面排名，天然抗异常值", tone: "green" },
        { label: "IC 与 RankIC 偏差", value: fmt(diff, 3), sub: outliers ? "离群点扭曲显著" : "分布干净时高度一致", tone: diff > 0.12 ? "red" : "blue" },
        { label: "Q5 − Q1 多空收益差", value: fmtSigned(lsSpread, 2, "%"), sub: "Q5=" + fmtSigned(qMeans[4], 1, "%") + " · Q1=" + fmtSigned(qMeans[0], 1, "%"), tone: lsSpread >= 0 ? "green" : "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);

      // ====== 左图：60 只股票截面散点 + 趋势线 ======
      var lX0 = 48, lX1 = 368, lY0 = 34, lY1 = 258;
      var lW = lX1 - lX0, lH = lY1 - lY0;
      svg.appendChild(svgText((lX0 + lX1) / 2, 19, "① 60 只股票截面散点与 OLS 回归趋势线", C.text, "middle", 11.8, "700"));

      var fLim = outliers ? 5.0 : 3.0;
      var rLim = outliers ? 30 : 16;
      function sx(fv) { return lX0 + ((clamp(fv, -fLim, fLim) + fLim) / (2 * fLim)) * lW; }
      function sy(rv) { return lY0 + lH - ((clamp(rv, -rLim, rLim) + rLim) / (2 * rLim)) * lH; }

      svg.appendChild(svgLine(lX0, sy(0), lX1, sy(0), C.axis, 1.1));
      svg.appendChild(svgLine(sx(0), lY0, sx(0), lY1, C.axis, 1.1));
      [-1, 1].forEach(function (sgn) {
        svg.appendChild(svgLine(lX0, sy(sgn * rLim * 0.5), lX1, sy(sgn * rLim * 0.5), C.grid, 1, "3 4"));
        svg.appendChild(svgText(lX0 - 6, sy(sgn * rLim * 0.5) + 3.5, fmtSigned(sgn * rLim * 0.5, 0, "%"), C.dim, "end", 9.5, null, true));
      });
      svg.appendChild(svgText(lX0 - 6, sy(0) + 3.5, "0%", C.dim, "end", 9.5, null, true));

      // OLS 趋势线
      var yL = pStat.intercept + pStat.slope * (-fLim);
      var yR = pStat.intercept + pStat.slope * fLim;
      var segClip = clipSegment(sx(-fLim), sy(yL), sx(fLim), sy(yR), lX0, lY0, lX1, lY1);
      if (segClip) svg.appendChild(svgLine(segClip[0], segClip[1], segClip[2], segClip[3], outliers ? C.red : C.gold, 2.2, "6 4"));

      // 散点
      for (var si = 0; si < stocks.length; si++) {
        var st = stocks[si];
        var px = sx(st.f), py = sy(st.ret);
        if (st.out) {
          svg.appendChild(svgCircle(px, py, 10, "rgba(255,143,163,0.18)", C.red, 1.5));
          svg.appendChild(svgCircle(px, py, 5, C.red, C.bg, 1.6));
          svg.appendChild(svgText(px + (st.f > 0 ? -12 : 12), py + 4, "离群点", C.red, st.f > 0 ? "end" : "start", 10, "700"));
        } else {
          svg.appendChild(svgCircle(px, py, 3.6, st.ret >= 0 ? "rgba(106,195,255,0.78)" : "rgba(149,176,227,0.52)"));
        }
      }
      svg.appendChild(svgText(lX1, lY1 + 16, "因子标准分 →", C.dim, "end", 10));
      svg.appendChild(svgText(lX0 + 4, lY0 + 11, "下月收益 %", C.dim, "start", 10));

      // ====== 右图：Q1–Q5 五组分层平均收益柱状图 ======
      var rX0 = 414, rX1 = 664, rY0 = 34, rY1 = 258;
      var rW = rX1 - rX0, rH = rY1 - rY0;
      svg.appendChild(svgText((rX0 + rX1) / 2, 19, "② Q1–Q5 五组分层平均月收益", C.text, "middle", 11.8, "700"));

      var maxQ = 3;
      for (var qi = 0; qi < 5; qi++) maxQ = Math.max(maxQ, Math.abs(qMeans[qi]) * 1.35);
      function qy(v) { return rY0 + rH / 2 - (clamp(v, -maxQ, maxQ) / maxQ) * (rH / 2); }
      var qZero = qy(0);

      svg.appendChild(svgLine(rX0, qZero, rX1, qZero, C.axis, 1.3));
      svg.appendChild(svgLine(rX0, rY0, rX0, rY1, C.axis, 1));
      svg.appendChild(svgText(rX0 - 6, qZero + 3.5, "0%", C.dim, "end", 9.5, null, true));
      svg.appendChild(svgText(rX0 - 6, rY0 + 8, "+" + fmt(maxQ, 1) + "%", C.dim, "end", 9.5, null, true));
      svg.appendChild(svgText(rX0 - 6, rY1, "-" + fmt(maxQ, 1) + "%", C.dim, "end", 9.5, null, true));

      var qColors = [C.red, "#b695e8", C.blue, "#78dce8", C.green];
      var qbw = 32, qgap = (rW - 5 * qbw) / 6;
      for (var qj = 0; qj < 5; qj++) {
        var mv = qMeans[qj];
        var bx = rX0 + qgap + qj * (qbw + qgap);
        var by = mv >= 0 ? qy(mv) : qZero;
        var bh = Math.max(2, Math.abs(qy(mv) - qZero));
        svg.appendChild(svgRect(bx, by, qbw, bh, qColors[qj], 4));
        svg.appendChild(svgText(bx + qbw / 2, mv >= 0 ? by - 6 : by + bh + 12, fmtSigned(mv, 1, "%"), qColors[qj], "middle", 9.8, "700", true));
        svg.appendChild(svgText(bx + qbw / 2, rY1 + 16, "Q" + (qj + 1), C.soft, "middle", 10.5, "700"));
      }
      svg.appendChild(svgText((rX0 + rX1) / 2, 290, "Q5 − Q1 多空价差 = " + fmtSigned(lsSpread, 2, "%"), lsSpread >= 0 ? C.green : C.red, "middle", 10.5, "700", true));

      if (outliers) {
        sh.setNote("眼见为实！仅仅 2 只极端异常股，就把 Pearson IC 狠狠拉成 " + fmtSigned(pStat.r, 3) + "（回归线都歪了），而 Spearman RankIC 仍稳守 " + fmtSigned(rStat.r, 3) + "——量化研究必做 MAD 去极值并用 RankIC 验收！", "danger");
      } else {
        sh.setNote("无异常值干扰时，Pearson IC（" + fmtSigned(pStat.r, 3) + "）与 RankIC（" + fmtSigned(rStat.r, 3) + "）高度吻合；五组分层 Q5 − Q1 月度多空价差为 " + fmtSigned(lsSpread, 2, "%") + "。", "good");
      }
    }
    render();
  }

  /* ==================== 10. backtest-cost（第 17 章） ==================== */
  function mountBacktestCost(root) {
    var sh = createShell(root, {
      key: "backtest-cost",
      chapter: "第 17 章",
      title: "换手率 × 交易成本侵蚀实验台",
      sub: "注：1 次完整换仓 = 卖旧买新 = 双边成交 2 倍净值；看 5 年复利如何被高频摩擦吃穿",
      w: 680, h: 285
    });

    var grid = el("div", "flab__controls");
    var sGross = makeSlider({ label: "年化毛收益", min: 5, max: 35, step: 1, value: 18, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sVol = makeSlider({ label: "年化波动率", min: 8, max: 30, step: 1, value: 15, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    var sTurns = makeSlider({ label: "年完整换仓次数", min: 1, max: 40, step: 1, value: 14, format: function (v) { return fmt(v, 0) + " 次 (双边" + fmt(v * 2, 0) + "×)"; } }, render);
    var sFee = makeSlider({ label: "单边综合费率（含滑点）", min: 3, max: 40, step: 1, value: 15, format: function (v) { return "万" + fmt(v, 0) + " (" + fmt(v / 100, 2) + "%)"; } }, render);
    [sGross, sVol, sTurns, sFee].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sGross, sVol, sTurns, sFee].forEach(function (s) { s.reset(); }); render(); });

    function render() {
      var gross = sGross.get() / 100;
      var vol = sVol.get() / 100;
      var turns = sTurns.get();
      var fee = sFee.get() / 10000;
      var rf = 0.03;

      var drag = 2 * turns * fee;
      var net = gross - drag;
      var grossSharpe = (gross - rf) / vol;
      var netSharpe = (net - rf) / vol;
      var maxTurns = gross / (2 * fee);

      // 按等效年化复利构建 5 年（60 个月）毛净值与扣费净值
      var gPts = [], nPts = [], yMax = 1.2, yMin = 0.8;
      for (var m = 0; m <= 60; m++) {
        var gv = Math.pow(Math.max(0.01, 1 + gross), m / 12);
        var nv = Math.pow(Math.max(0.01, 1 + net), m / 12);
        if (gv > yMax) yMax = gv;
        if (nv > yMax) yMax = nv;
        if (nv < yMin) yMin = nv;
        gPts.push([m / 12, gv]);
        nPts.push([m / 12, nv]);
      }
      var gEnd = gPts[60][1], nEnd = nPts[60][1];

      sh.setKpis([
        { label: "年化成本拖累", value: "−" + fmtPct(drag, 2), sub: "双边 " + fmt(turns * 2, 0) + "× × 万" + fmt(sFee.get(), 0), tone: "red" },
        { label: "扣费净年化收益", value: fmtSignedPct(net, 2), sub: "5 年净值 " + fmt(nEnd, 2) + " vs 毛 " + fmt(gEnd, 2), tone: net > 0.03 ? "green" : (net > 0 ? "gold" : "red") },
        { label: "毛夏普 → 净夏普", value: fmt(grossSharpe, 2) + " → " + fmt(netSharpe, 2), sub: "rf=3% · 波动 " + fmtPct(vol, 0), tone: netSharpe >= 0.5 ? "gold" : "red" },
        { label: "盈亏平衡换仓上限", value: fmt(maxTurns, 1) + " 次/年", sub: turns > maxTurns ? "已超限！纯替券商打工" : "尚余 " + fmt(maxTurns - turns, 1) + " 次安全空间", tone: turns > maxTurns ? "red" : "blue" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 285, padL = 56, padR = 98, padT = 34, padB = 38;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var domLo = Math.max(0, Math.floor(yMin * 5) / 5);
      var domHi = Math.ceil(yMax * 1.12 * 5) / 5;

      function sx(yr) { return padL + (yr / 5) * plotW; }
      function sy(v) { return padT + plotH - ((clamp(v, domLo, domHi) - domLo) / (domHi - domLo)) * plotH; }

      for (var g = 0; g <= 4; g++) {
        var val = domLo + ((domHi - domLo) * g) / 4;
        var gy = sy(val);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, g === 0 ? C.axis : C.grid, 1, g === 0 ? null : "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmt(val, 2), C.dim, "end", 10.5, null, true));
      }
      svg.appendChild(svgLine(padL, padT, padL, padT + plotH, C.axis, 1.2));

      for (var yr = 0; yr <= 5; yr++) {
        var tx = sx(yr);
        svg.appendChild(svgLine(tx, padT + plotH, tx, padT + plotH + 4, C.axis, 1));
        svg.appendChild(svgText(tx, H - 14, "第" + yr + "年", C.dim, "middle", 10.5));
      }

      // 1.00 保本基准线
      if (1 >= domLo && 1 <= domHi) {
        svg.appendChild(svgLine(padL, sy(1), padL + plotW, sy(1), C.dim, 1.2, "5 4"));
        svg.appendChild(svgText(padL + 6, sy(1) - 5, "1.00 保本线", C.dim, "start", 9.8));
      }

      var gScr = gPts.map(function (p) { return [sx(p[0]), sy(p[1])]; });
      var nScr = nPts.map(function (p) { return [sx(p[0]), sy(p[1])]; });
      var diffPoly = gScr.concat(nScr.slice().reverse());
      svg.appendChild(svgPath(polylineD(diffPoly) + " Z", "none", 0, "rgba(255,143,163,0.18)"));

      var netCol = net >= 0 ? C.green : C.red;
      svg.appendChild(svgPath(polylineD(gScr), C.gold, 2.8));
      svg.appendChild(svgPath(polylineD(nScr), netCol, 2.8));

      var ge = gScr[60], ne = nScr[60];
      svg.appendChild(svgCircle(ge[0], ge[1], 5, C.gold, C.bg, 2));
      svg.appendChild(svgCircle(ne[0], ne[1], 5, netCol, C.bg, 2));

      var gyLbl = ge[1], nyLbl = ne[1];
      if (Math.abs(gyLbl - nyLbl) < 18) { gyLbl -= 9; nyLbl = gyLbl + 18; }
      svg.appendChild(svgText(ge[0] + 8, gyLbl + 4, "毛净值 " + fmt(gEnd, 2), C.gold, "start", 11, "700", true));
      svg.appendChild(svgText(ne[0] + 8, nyLbl + 4, "扣费 " + fmt(nEnd, 2), netCol, "start", 11, "700", true));

      // 图例
      svg.appendChild(svgLine(padL, 16, padL + 18, 16, C.gold, 2.8));
      svg.appendChild(svgText(padL + 24, 20, "毛收益净值（零费用幻觉）", C.soft, "start", 10.8));
      svg.appendChild(svgLine(padL + 186, 16, padL + 204, 16, netCol, 2.8));
      svg.appendChild(svgText(padL + 210, 20, "扣费真实净值", C.soft, "start", 10.8));
      svg.appendChild(svgRect(padL + 305, 10, 14, 10, "rgba(255,143,163,0.3)", 2, C.red, 0.8));
      svg.appendChild(svgText(padL + 324, 20, "5年累计成本吞噬 " + fmt(gEnd - nEnd, 2), C.red, "start", 10.5, "600", true));

      if (net <= 0) {
        sh.setNote("全军覆没！年化成本拖累 " + fmtPct(drag, 2) + " 已彻底吃穿 " + fmtPct(gross, 0) + " 的毛收益，5 年后本金反而亏到 " + fmt(nEnd, 2) + "——必须把换仓压到 " + fmt(maxTurns, 1) + " 次/年以下！", "danger");
      } else if (drag / gross > 0.45) {
        sh.setNote("接近一半以上毛利交给了券商与市场冲击（成本吞掉 " + fmtPct(drag / gross, 0) + " 毛收益），实盘遇流动性收紧极易转亏。", "");
      } else {
        sh.setNote("策略对交易摩擦耐受良好：扣费后净夏普仍达 " + fmt(netSharpe, 2) + "，5 年复利滚至 " + fmt(nEnd, 2) + " 倍。", "good");
      }
    }
    render();
  }

  /* ==================== 11. lookahead（第 17 章） ==================== */
  function mountLookahead(root) {
    var sh = createShell(root, {
      key: "lookahead",
      chapter: "第 17 章",
      title: "多重检验与过拟合“假圣杯”模拟器",
      sub: "全部策略真实 Alpha = 0！只管狂试 N 次挑出样本内冠军，看上线样本外如何原形毕露",
      w: 680, h: 295
    });

    var seedCount = 0;
    var resampleBtn = el("button", "flab__btn flab__btn--primary", "↻ 重新抽样");
    resampleBtn.type = "button";
    sh.actions.insertBefore(resampleBtn, sh.resetBtn);

    var grid = el("div", "flab__controls");
    var sN = makeSlider({ label: "尝试的纯随机策略数 N", min: 1, max: 150, step: 1, value: 60, format: function (v) { return fmt(v, 0) + " 条"; } }, render);
    var sT = makeSlider({ label: "样本内回测年数 T", min: 1, max: 8, step: 1, value: 3, format: function (v) { return fmt(v, 0) + " 年"; } }, render);
    [sN, sT].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);

    resampleBtn.addEventListener("click", function () { seedCount++; render(); });
    sh.resetBtn.addEventListener("click", function () { seedCount = 0; sN.reset(); sT.reset(); render(); });

    function calcSharpe(rets) {
      var n = rets.length, m = 0;
      for (var i = 0; i < n; i++) m += rets[i];
      m /= n;
      var v = 0;
      for (var j = 0; j < n; j++) { var d = rets[j] - m; v += d * d; }
      var sd = Math.sqrt(v / Math.max(1, n - 1));
      return sd > 1e-9 ? (m / sd) * Math.sqrt(12) : 0;
    }

    function expectedMaxFalseSharpe(N, T) {
      if (N <= 1) return 0;
      var euler = 0.5772156649;
      var z1 = normInv(1 - 1 / N);
      var z2 = normInv(1 - 1 / (N * Math.E));
      var eMaxZ = (1 - euler) * z1 + euler * z2;
      return eMaxZ / Math.sqrt(T);
    }

    function render() {
      var N = Math.round(sN.get());
      var T = Math.round(sT.get());
      var isMonths = T * 12;
      var oosMonths = 24; // 固定 2 年样本外实盘期
      var sigmaM = 0.15 / Math.sqrt(12);

      // 按 (seedCount, T) 确定性生成 150 条池子，取前 N 条，使拖动 N 时冠军单调递增
      var nrng = createNormalRng(17071 + seedCount * 7919 + T * 313);
      var strategies = [];
      for (var k = 0; k < 150; k++) {
        var isR = [], oosR = [];
        for (var m = 0; m < isMonths; m++) isR.push(nrng() * sigmaM);
        for (var om = 0; om < oosMonths; om++) oosR.push(nrng() * sigmaM);
        if (k < N) {
          strategies.push({
            isR: isR,
            oosR: oosR,
            isSharpe: calcSharpe(isR),
            oosSharpe: calcSharpe(oosR)
          });
        }
      }

      var champ = strategies[0];
      for (var c = 1; c < strategies.length; c++) {
        if (strategies[c].isSharpe > champ.isSharpe) champ = strategies[c];
      }
      var theoMax = expectedMaxFalseSharpe(N, T);

      sh.setKpis([
        { label: "冠军样本内夏普 (IS)", value: fmtSigned(champ.isSharpe, 2), sub: "从 " + N + " 条零 Alpha 噪音中筛出", tone: "gold" },
        { label: "冠军样本外夏普 (OOS)", value: fmtSigned(champ.oosSharpe, 2), sub: "上线 2 年真实表现（期望 0.00）", tone: champ.oosSharpe < 0.3 ? "red" : "blue" },
        { label: "理论期望最大假夏普", value: "+" + fmt(theoMax, 2), sub: "极值分布 E[max Z] / √" + T, tone: "blue" },
        { label: "样本内外夏普衰减", value: fmtSigned(champ.oosSharpe - champ.isSharpe, 2), sub: "回测越短、试错越多、泡沫越厚", tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);

      // ====== 左图：N 个样本内夏普直方图 ======
      var lX0 = 42, lX1 = 326, lY0 = 36, lY1 = 254;
      var lW = lX1 - lX0, lH = lY1 - lY0;
      svg.appendChild(svgText((lX0 + lX1) / 2, 20, "① " + N + " 条随机策略的样本内夏普分布", C.text, "middle", 11.8, "700"));

      var binMin = -2.5, binMax = Math.max(3.0, Math.ceil(champ.isSharpe * 2) / 2 + 0.5);
      var binCount = 14;
      var binStep = (binMax - binMin) / binCount;
      var bins = new Array(binCount);
      for (var bi = 0; bi < binCount; bi++) bins[bi] = 0;
      var champBin = clamp(Math.floor((champ.isSharpe - binMin) / binStep), 0, binCount - 1);
      for (var si = 0; si < N; si++) {
        var idx = clamp(Math.floor((strategies[si].isSharpe - binMin) / binStep), 0, binCount - 1);
        bins[idx]++;
      }
      var maxCnt = 1;
      for (var b2 = 0; b2 < binCount; b2++) if (bins[b2] > maxCnt) maxCnt = bins[b2];

      function bxOf(v) { return lX0 + ((clamp(v, binMin, binMax) - binMin) / (binMax - binMin)) * lW; }
      svg.appendChild(svgLine(lX0, lY1, lX1, lY1, C.axis, 1.2));
      svg.appendChild(svgLine(bxOf(0), lY0, bxOf(0), lY1, C.dim, 1.1, "4 3"));
      svg.appendChild(svgText(bxOf(0), lY0 - 4, "真实均值 0", C.dim, "middle", 9.5));

      var bw = lW / binCount - 3;
      for (var k2 = 0; k2 < binCount; k2++) {
        var cnt = bins[k2];
        var bh = (cnt / maxCnt) * (lH - 18);
        var xx = lX0 + (k2 * lW) / binCount + 1.5;
        var isChampBin = k2 === champBin;
        if (cnt > 0) {
          svg.appendChild(svgRect(xx, lY1 - bh, bw, bh, isChampBin ? "rgba(255,207,114,0.88)" : "rgba(106,195,255,0.48)", 3, isChampBin ? C.gold : C.blue, isChampBin ? 1.4 : 0.8));
        }
      }
      // 标出冠军柱位置
      var champX = bxOf(champ.isSharpe);
      svg.appendChild(svgLine(champX, lY0 + 14, champX, lY1, C.gold, 1.4, "3 3"));
      svg.appendChild(svgText(Math.min(lX1 - 4, champX), lY0 + 11, "冠军 " + fmtSigned(champ.isSharpe, 2), C.gold, champX > lX1 - 45 ? "end" : "middle", 10, "800", true));

      [-2, -1, 0, 1, 2, 3].forEach(function (tv) {
        if (tv >= binMin && tv <= binMax) {
          svg.appendChild(svgText(bxOf(tv), lY1 + 15, fmt(tv, 0), C.dim, "middle", 9.5, null, true));
        }
      });
      svg.appendChild(svgText((lX0 + lX1) / 2, 288, "样本内年化夏普比率", C.dim, "middle", 10));

      // ====== 右图：冠军策略 样本内（金）vs 样本外（红）净值 ======
      var rX0 = 382, rX1 = 664, rY0 = 36, rY1 = 254;
      var rW = rX1 - rX0, rH = rY1 - rY0;
      svg.appendChild(svgText((rX0 + rX1) / 2, 20, "② 冠军“假圣杯”：样本内（金）vs 样本外（红）", C.text, "middle", 11.8, "700"));

      var isNav = [1], oosNav = [], v = 1;
      for (var mi = 0; mi < isMonths; mi++) {
        v = Math.max(0.1, v * (1 + champ.isR[mi]));
        isNav.push(v);
      }
      oosNav.push(v);
      for (var omi = 0; omi < oosMonths; omi++) {
        v = Math.max(0.1, v * (1 + champ.oosR[omi]));
        oosNav.push(v);
      }
      var allNav = isNav.concat(oosNav);
      var nMin = 0.85, nMax = 1.25;
      for (var ni = 0; ni < allNav.length; ni++) {
        if (allNav[ni] < nMin) nMin = allNav[ni];
        if (allNav[ni] > nMax) nMax = allNav[ni];
      }
      nMin = Math.max(0.2, nMin * 0.92);
      nMax = nMax * 1.08;
      var totalM = isMonths + oosMonths;

      function rx(m) { return rX0 + (m / totalM) * rW; }
      function ry(val) { return rY0 + rH - ((val - nMin) / (nMax - nMin)) * rH; }

      for (var rg = 0; rg <= 4; rg++) {
        var rval = nMin + ((nMax - nMin) * rg) / 4;
        var ryy = ry(rval);
        svg.appendChild(svgLine(rX0, ryy, rX1, ryy, C.grid, 1, "3 4"));
        svg.appendChild(svgText(rX0 - 6, ryy + 3.5, fmt(rval, 2), C.dim, "end", 9.5, null, true));
      }
      svg.appendChild(svgLine(rX0, rY0, rX0, rY1, C.axis, 1.1));
      if (1 >= nMin && 1 <= nMax) svg.appendChild(svgLine(rX0, ry(1), rX1, ry(1), C.dim, 1, "4 4"));

      // 样本内外分界竖线与淡色底区
      var splitX = rx(isMonths);
      svg.appendChild(svgRect(splitX, rY0, rX1 - splitX, rH, "rgba(255,143,163,0.06)"));
      svg.appendChild(svgLine(splitX, rY0, splitX, rY1, C.red, 1.4, "5 3"));
      svg.appendChild(svgText(splitX, rY0 + 12, "实盘上线", C.red, "middle", 9.8, "700"));

      var isPts = isNav.map(function (val, idx) { return [rx(idx), ry(val)]; });
      var oosPts = oosNav.map(function (val, idx) { return [rx(isMonths + idx), ry(val)]; });
      svg.appendChild(svgPath(polylineD(isPts), C.gold, 2.5));
      svg.appendChild(svgPath(polylineD(oosPts), C.red, 2.5));
      svg.appendChild(svgCircle(oosPts[oosPts.length - 1][0], oosPts[oosPts.length - 1][1], 4.5, C.red, C.bg, 1.8));

      var isLabelX = Math.max((rX0 + splitX) / 2, rX0 + 44);
      var oosLabelX = Math.min((splitX + rX1) / 2, 680 - 56);
      svg.appendChild(svgText(isLabelX, rY1 + 15, "样本内 " + T + " 年（金）", C.gold, "middle", 10, "700"));
      svg.appendChild(svgText(oosLabelX, rY1 + 15, "样本外 2 年（红）", C.red, "middle", 10, "700"));
      svg.appendChild(svgText((rX0 + rX1) / 2, 288, "点右上角「↻ 重新抽样」多试几轮，看假冠军反复翻车", C.dim, "middle", 9.8));

      sh.setNote("尽管全部 " + N + " 条策略都是期望为 0 的纯随机抛硬币，但只挑样本内最好的那条就能轻松刷出 +" + fmt(champ.isSharpe, 2) + " 的“神级夏普”（理论期望 +" + fmt(theoMax, 2) + "），上线样本外立刻原形毕露（" + fmtSigned(champ.oosSharpe, 2) + "）！", champ.isSharpe > 1.2 ? "danger" : "");
    }
    render();
  }

  /* ==================== 12. beta-hedge（第 21 章） ==================== */
  function mountBetaHedge(root) {
    var sh = createShell(root, {
      key: "beta-hedge",
      chapter: "第 21 章",
      title: "市场中性 Beta 对冲、基差贴水与保证金账本",
      sub: "收益归因瀑布柱（大盘 Beta + 选股 Alpha + 期货对冲 − 贴水 = 净损益）与急涨 20% 追保压测",
      w: 680, h: 295
    });

    var grid = el("div", "flab__controls flab__controls--3");
    var sL = makeSlider({ label: "多头股票市值", min: 100, max: 1000, step: 50, value: 500, format: function (v) { return fmt(v, 0) + " 万"; } }, render);
    var sBeta = makeSlider({ label: "组合 Beta", min: 0.7, max: 1.4, step: 0.05, value: 1.1, format: function (v) { return fmt(v, 2); } }, render);
    var sAlpha = makeSlider({ label: "多头超额 Alpha", min: -5, max: 20, step: 1, value: 10, format: function (v) { return fmtSigned(v, 0, "%"); } }, render);
    var sMkt = makeSlider({ label: "大盘年度涨跌幅", min: -30, max: 30, step: 2, value: -12, format: function (v) { return fmtSigned(v, 0, "%"); } }, render);
    var sBasis = makeSlider({ label: "期货年化贴水", min: 0, max: 12, step: 0.5, value: 4.5, format: function (v) { return fmt(v, 1) + "%"; } }, render);
    var sH = makeSlider({ label: "对冲比例", min: 0, max: 120, step: 5, value: 100, format: function (v) { return fmt(v, 0) + "%"; } }, render);
    [sL, sBeta, sAlpha, sMkt, sBasis, sH].forEach(function (s) { grid.appendChild(s.el); });

    sh.body.appendChild(grid);
    sh.body.appendChild(sh.kpis);
    sh.body.appendChild(sh.stage);
    sh.body.appendChild(sh.note);
    sh.resetBtn.addEventListener("click", function () { [sL, sBeta, sAlpha, sMkt, sBasis, sH].forEach(function (s) { s.reset(); }); render(); });

    function render() {
      var L = sL.get();
      var beta = sBeta.get();
      var alpha = sAlpha.get() / 100;
      var mkt = sMkt.get() / 100;
      var basis = sBasis.get() / 100;
      var h = sH.get() / 100;

      // 名义空头、保证金与追保压力（与第 21 章正文 15% 保证金口径一致）
      var shortNotional = L * beta * h;
      var marginRate = 0.15;
      var margin15 = shortNotional * marginRate;
      // 大盘急涨 20% 追保压力 = 空头浮亏 20% + 合约升值后追加 15% 保证金
      var callStress20 = shortNotional * 0.20 * (1 + marginRate);
      // 现金利用率：基础口径 L/(L+margin15) 与含 20% 安全垫审慎口径 L/(L+margin15+callStress20)
      var capBase = L + margin15;
      var capSafe = L + margin15 + callStress20;
      var utilBase = capBase > 0 ? L / capBase : 1;
      var utilSafe = capSafe > 0 ? L / capSafe : 1;

      // 收益归因瀑布（万元）
      var pnlBeta = L * beta * mkt;
      var pnlAlpha = L * alpha;
      var pnlHedge = -shortNotional * mkt;
      var pnlBasis = -shortNotional * basis;
      var pnlNet = pnlBeta + pnlAlpha + pnlHedge + pnlBasis;
      var netRetSafe = capSafe > 0 ? pnlNet / capSafe : 0;

      sh.setKpis([
        { label: "空头名义金额", value: fmt(shortNotional, 1) + " 万", sub: "净残余 Beta = " + fmtSigned(beta * (1 - h), 2), tone: "blue" },
        { label: "15% 保证金占用", value: fmt(margin15, 1) + " 万", sub: "基础资金占用 " + fmt(capBase, 0) + " 万", tone: "gold" },
        { label: "现金利用率（基础/安全）", value: fmtPct(utilBase, 1) + " / " + fmtPct(utilSafe, 1), sub: "留足急涨垫需总资金 " + fmt(capSafe, 0) + " 万", tone: "green" },
        { label: "大盘急涨 20% 追保压力", value: fmt(callStress20, 1) + " 万", sub: "浮亏 " + fmt(shortNotional * 0.20, 1) + " + 增保 " + fmt(shortNotional * 0.20 * marginRate, 1), tone: "red" }
      ]);

      var svg = sh.svg;
      clearNode(svg);
      var W = 680, H = 295, padL = 62, padR = 24, padT = 36, padB = 56;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      // 构建瀑布累计坐标
      var steps = [
        { name: "大盘 Beta", val: pnlBeta, color: pnlBeta >= 0 ? C.blue : C.red, total: false },
        { name: "选股 Alpha", val: pnlAlpha, color: pnlAlpha >= 0 ? C.green : C.red, total: false },
        { name: "期货对冲", val: pnlHedge, color: pnlHedge >= 0 ? C.blue : C.red, total: false },
        { name: "基差贴水", val: pnlBasis, color: C.gold, total: false },
        { name: "合并净损益", val: pnlNet, color: pnlNet >= 0 ? C.green : C.red, total: true }
      ];

      var run = 0, minY = 0, maxY = 0;
      for (var i = 0; i < steps.length; i++) {
        if (!steps[i].total) {
          steps[i].start = run;
          run += steps[i].val;
          steps[i].end = run;
        } else {
          steps[i].start = 0;
          steps[i].end = steps[i].val;
        }
        minY = Math.min(minY, steps[i].start, steps[i].end);
        maxY = Math.max(maxY, steps[i].start, steps[i].end);
      }
      var span = Math.max(maxY - minY, 20);
      var domLo = minY - span * 0.18;
      var domHi = maxY + span * 0.22;

      function sy(v) { return padT + plotH - ((v - domLo) / (domHi - domLo)) * plotH; }
      var yZero = sy(0);

      svg.appendChild(svgText(padL, 20, "年度收益归因瀑布图（万元） · 合并净损益 " + fmtSigned(pnlNet, 1, " 万") + "（审慎总资金回报 " + fmtSignedPct(netRetSafe, 2) + "）", C.text, "start", 11.8, "700"));

      for (var g = 0; g <= 4; g++) {
        var gv = domLo + ((domHi - domLo) * g) / 4;
        var gy = sy(gv);
        svg.appendChild(svgLine(padL, gy, padL + plotW, gy, C.grid, 1, "3 4"));
        svg.appendChild(svgText(padL - 8, gy + 4, fmtSigned(gv, 0) + "万", C.dim, "end", 10, null, true));
      }
      svg.appendChild(svgLine(padL, padT, padL, padT + plotH, C.axis, 1.2));
      svg.appendChild(svgLine(padL, yZero, padL + plotW, yZero, C.soft, 1.5));

      var bw = 82, gap = (plotW - 5 * bw) / 6;
      for (var j = 0; j < steps.length; j++) {
        var st = steps[j];
        var bx = padL + gap + j * (bw + gap);
        var yTop = sy(Math.max(st.start, st.end));
        var yBot = sy(Math.min(st.start, st.end));
        var bh = Math.max(3, yBot - yTop);

        if (j > 0 && !st.total) {
          var prevX = padL + gap + (j - 1) * (bw + gap) + bw;
          svg.appendChild(svgLine(prevX, sy(st.start), bx, sy(st.start), C.dim, 1, "3 3"));
        } else if (st.total) {
          var pEndX = padL + gap + (j - 1) * (bw + gap) + bw;
          svg.appendChild(svgLine(pEndX, sy(steps[j - 1].end), bx, sy(st.end), C.dim, 1, "3 3"));
        }

        svg.appendChild(svgRect(bx, yTop, bw, bh, st.total ? st.color : st.color, 5, st.total ? C.text : st.color, st.total ? 1.5 : 1));
        if (!st.total) {
          // 轻微半透明质感，总计柱更醒目
          svg.lastChild.setAttribute("fill-opacity", "0.76");
        }
        var labelY = st.val >= 0 ? (yTop - 7) : (yBot + 14);
        svg.appendChild(svgText(bx + bw / 2, clamp(labelY, padT + 11, padT + plotH + 14), fmtSigned(st.val, 1, "万"), st.color, "middle", 11, "800", true));
        svg.appendChild(svgText(bx + bw / 2, padT + plotH + 30, st.name, st.total ? C.text : C.soft, "middle", 11, st.total ? "800" : "600"));
      }
      svg.appendChild(svgText(W / 2, H - 8, "公式：净损益 = L·β·Rm + L·α − N空·Rm − N空·贴水   (N空 = " + fmt(shortNotional, 0) + " 万)", C.dim, "middle", 10, null, true));

      if (pnlNet <= 0 && h >= 0.8 && alpha > 0) {
        sh.setNote("贴水黑洞警示：即便选股跑出 +" + fmtPct(alpha, 0) + " 超额 Alpha，仍被 " + fmt(Math.abs(pnlBasis), 1) + " 万期货贴水" + (Math.abs(pnlBeta + pnlHedge) > 1 ? "与残余 Beta 敞口" : "") + "吞噬致亏！", "danger");
      } else if (mkt >= 0.16 && h > 0.5) {
        sh.setNote("牛市逼空提醒：大盘暴涨 " + fmtSignedPct(mkt, 0) + " 时，空头期货单端浮亏 " + fmt(Math.abs(pnlHedge), 1) + " 万，账面必须预留至少 " + fmt(callStress20, 1) + " 万追保现金以防强平。", "");
      } else {
        sh.setNote("中性账本清晰：大盘 " + fmtSignedPct(mkt, 0) + " 的 Beta 波动（" + fmtSigned(pnlBeta, 1, " 万") + "）被期货空头（" + fmtSigned(pnlHedge, 1, " 万") + "）对冲后，最终实现净损益 " + fmtSigned(pnlNet, 1, " 万") + "。", pnlNet > 0 ? "good" : "danger");
      }
    }
    render();
  }

  /* ==================== 12 个实验台精准注册表 ==================== */
  var LABS = {
    "compound": mountCompound,
    "bank-balance": mountBankBalance,
    "dcf-valuation": mountDCF,
    "bond-pricing": mountBondPricing,
    "option-payoff": mountOptionPayoff,
    "orderbook": mountOrderbook,
    "efficient-frontier": mountEfficientFrontier,
    "kelly": mountKelly,
    "factor-ic": mountFactorIC,
    "backtest-cost": mountBacktestCost,
    "lookahead": mountLookahead,
    "beta-hedge": mountBetaHedge
  };

  function mountAll() {
    if (typeof document === "undefined") return;
    injectStyles();
    var nodes = document.querySelectorAll("[data-lab]");
    for (var i = 0; i < nodes.length; i++) {
      var root = nodes[i];
      if (!root) continue;
      if (root.dataset && root.dataset.labMounted === "1") continue;
      var key = root.getAttribute("data-lab");
      var factory = LABS[key];
      if (!factory) continue;
      if (root.dataset) root.dataset.labMounted = "1";
      factory(root);
    }
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", mountAll);
    } else {
      mountAll();
    }
  }
})();
