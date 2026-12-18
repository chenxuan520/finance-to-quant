/*
 * book.js — 《从金融零基础到量化研究者》Web 书的导航与阅读体验
 * 职责: 注入顶部 header、阅读进度条、侧边目录抽屉、桌面三栏导航、上一章/下一章导航、
 *       全书搜索(/ 与 Cmd/Ctrl+K)、术语表自动识别与弹窗释义、代码高亮与一键复制、
 *       键盘翻页(Vim: j/k 滚动, h/l 与方向键切章)、记忆“最后阅读章节”、滚动淡入。
 * 纯静态零依赖。章节页用 <body data-chapter="N"> 标识自己是第 N 章;
 * 封面页用 <body data-cover>。
 */
(function () {
  "use strict";

  // 全书章节清单 (顺序即阅读顺序, 索引 == data-chapter 的值)
  var CHAPTERS = [
    { num: "0", title: "导论：这本书到底在讲什么", file: "chapter-00.html", part: "第一部分 · 金融底层：钱、信用与银行" },
    { num: "1", title: "货币、通胀与时间价值", file: "chapter-01.html", part: "第一部分 · 金融底层：钱、信用与银行" },
    { num: "2", title: "信用、利率与收益率曲线", file: "chapter-02.html", part: "第一部分 · 金融底层：钱、信用与银行" },
    { num: "3", title: "银行、央行与货币创造", file: "chapter-03.html", part: "第一部分 · 金融底层：钱、信用与银行" },
    { num: "4", title: "股票与公司估值", file: "chapter-04.html", part: "第二部分 · 核心资产：现金流、权利与定价", core: true },
    { num: "5", title: "债券：确定性现金流与利率敏感度", file: "chapter-05.html", part: "第二部分 · 核心资产：现金流、权利与定价", core: true },
    { num: "6", title: "基金、指数与 ETF 套利机制", file: "chapter-06.html", part: "第二部分 · 核心资产：现金流、权利与定价" },
    { num: "7", title: "期货、远期与杠杆保证金", file: "chapter-07.html", part: "第二部分 · 核心资产：现金流、权利与定价" },
    { num: "8", title: "期权：非线性收益与波动率定价", file: "chapter-08.html", part: "第二部分 · 核心资产：现金流、权利与定价", core: true },
    { num: "9", title: "跨资产与宏观传导：汇率、黄金与周期", file: "chapter-09.html", part: "第二部分 · 核心资产：现金流、权利与定价" },
    { num: "10", title: "市场微结构：订单簿、撮合与滑点", file: "chapter-10.html", part: "第三部分 · 市场机器：交易制度与数据", core: true },
    { num: "11", title: "A 股交易制度与账户账本", file: "chapter-11.html", part: "第三部分 · 市场机器：交易制度与数据" },
    { num: "12", title: "行情数据、复权与财务报表", file: "chapter-12.html", part: "第三部分 · 市场机器：交易制度与数据" },
    { num: "13", title: "收益、风险、组合分散与凯利公式", file: "chapter-13.html", part: "第三部分 · 市场机器：交易制度与数据", core: true },
    { num: "14", title: "有效市场、行为金融与超额收益来源", file: "chapter-14.html", part: "第四部分 · 量化核心：因子、数据与回测" },
    { num: "15", title: "因子研究：构建、标准化与 IC 检验", file: "chapter-15.html", part: "第四部分 · 量化核心：因子、数据与回测", core: true },
    { num: "16", title: "量化数据工程：点时数据与样本切分", file: "chapter-16.html", part: "第四部分 · 量化核心：因子、数据与回测" },
    { num: "17", title: "回测引擎：撮合假设、成本与过拟合", file: "chapter-17.html", part: "第四部分 · 量化核心：因子、数据与回测", core: true },
    { num: "18", title: "量化里的机器学习：线性、树与深度模型", file: "chapter-18.html", part: "第四部分 · 量化核心：因子、数据与回测" },
    { num: "19", title: "组合优化、风险模型与交易执行", file: "chapter-19.html", part: "第四部分 · 量化核心：因子、数据与回测", core: true },
    { num: "20", title: "指数增强策略：跟踪误差与风格约束", file: "chapter-20.html", part: "第五部分 · 量化策略谱系" },
    { num: "21", title: "市场中性策略：Beta 对冲与基差账本", file: "chapter-21.html", part: "第五部分 · 量化策略谱系" },
    { num: "22", title: "CTA 趋势跟踪与套利策略", file: "chapter-22.html", part: "第五部分 · 量化策略谱系" },
    { num: "23", title: "高频交易、量化产品与合规边界", file: "chapter-23.html", part: "第五部分 · 量化策略谱系" },
    { num: "24", title: "实战一：从零写完指数增强回测引擎", file: "chapter-24.html", part: "第六部分 · 从零代码实战" },
    { num: "25", title: "实战二：市场中性模拟盘与对冲账本", file: "chapter-25.html", part: "第六部分 · 从零代码实战" },
    { num: "26", title: "实战三：从模拟盘到小实盘的上线检查", file: "chapter-26.html", part: "第六部分 · 从零代码实战" },
    { num: "27", title: "国家为什么有穷有富：增长、陷阱与人口周期", file: "chapter-27.html", part: "第七部分 · 番外" },
    { num: "28", title: "危机四百年：从郁金香狂热到硅谷银行", file: "chapter-28.html", part: "第七部分 · 番外" },
    { num: "29", title: "个人金融底盘：保险、社保与家庭分桶", file: "chapter-29.html", part: "第七部分 · 番外" }
  ];

  var BOOK_TITLE = "从金融零基础到量化研究者";
  var STORAGE_LAST = "finbook:last";
  var STORAGE_SEARCH = "finbook:search";
  var REPO_URL = "https://github.com/chenxuan520/finance-to-quant";
  var sectionNavigate = null;

  var store = {
    get: function (k) {
      try { return window.localStorage.getItem(k); } catch (e) { return null; }
    },
    set: function (k, v) {
      try { window.localStorage.setItem(k, v); } catch (e) { /* file:// 下可能受限, 忽略 */ }
    }
  };

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function chapterIndex() {
    var v = document.body.getAttribute("data-chapter");
    if (v == null || v === "") return -1;
    var n = Number(v);
    return isNaN(n) ? -1 : n;
  }

  function pageBaseName() {
    var p = location.pathname || "";
    var i = p.lastIndexOf("/");
    return i >= 0 ? p.slice(i + 1) : p;
  }

  function slugify(text, index) {
    // 保留所有 Unicode 字母/数字(含 ①-⑦、α、β、σ、Δ 等), 冒号先转空格再 trim
    var base = String(text || "")
      .toLowerCase()
      .replace(/[：:]/g, " ")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^\p{L}\p{N}-]/gu, "");
    return base || "section-" + index;
  }

  function buildChapterRail(currentIdx) {
    var aside = el("aside", "book-rail book-rail--chapters");
    aside.setAttribute("aria-label", "章节导航");
    aside.appendChild(el("div", "book-rail__title", "章节"));

    var list = el("ol", "book-rail__list");
    var coverLi = el("li");
    var coverA = el("a", "book-rail__link");
    coverA.href = "index.html";
    coverA.appendChild(el("span", "book-rail__num", "⌂"));
    coverA.appendChild(el("span", "book-rail__name", "封面与目录"));
    coverLi.appendChild(coverA);
    list.appendChild(coverLi);

    var lastPart = null;
    CHAPTERS.forEach(function (ch, i) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        var part = el("li", "book-rail__part", ch.part);
        list.appendChild(part);
      }
      var li = el("li");
      var a = el("a", "book-rail__link" + (i === currentIdx ? " is-current" : ""));
      a.href = ch.file;
      a.appendChild(el("span", "book-rail__num", ch.num));
      a.appendChild(el("span", "book-rail__name", ch.title));
      if (ch.core) {
        var star = el("span", "book-rail__core", "★");
        star.title = "核心章节";
        a.appendChild(star);
      }
      if (i === currentIdx) aside._currentLink = a;
      li.appendChild(a);
      list.appendChild(li);
    });
    var isGlossary = /glossary\.html$/.test(location.pathname);
    list.appendChild(el("li", "book-rail__part", "附录"));
    var gli = el("li");
    var ga = el("a", "book-rail__link" + (isGlossary ? " is-current" : ""));
    ga.href = "glossary.html";
    ga.appendChild(el("span", "book-rail__num", "★"));
    ga.appendChild(el("span", "book-rail__name", "术语表"));
    if (isGlossary) aside._currentLink = ga;
    gli.appendChild(ga);
    list.appendChild(gli);
    var isAbout = /about\.html$/.test(location.pathname);
    var ali = el("li");
    var aa = el("a", "book-rail__link" + (isAbout ? " is-current" : ""));
    aa.href = "about.html";
    aa.appendChild(el("span", "book-rail__num", "i"));
    aa.appendChild(el("span", "book-rail__name", "关于本书"));
    if (isAbout) aside._currentLink = aa;
    ali.appendChild(aa);
    list.appendChild(ali);
    var ghli = el("li");
    var gha = el("a", "book-rail__link");
    gha.href = REPO_URL;
    gha.target = "_blank";
    gha.rel = "noopener noreferrer";
    gha.appendChild(el("span", "book-rail__num", "↗"));
    gha.appendChild(el("span", "book-rail__name", "GitHub 源码"));
    ghli.appendChild(gha);
    list.appendChild(ghli);
    aside.appendChild(list);
    return aside;
  }

  // 把侧栏里的“当前章”滚动到可视区中间, 省得每次切章都要手动找。
  function scrollRailToCurrent(scroller, link) {
    if (!scroller || !link) return;
    var target = link.offsetTop - scroller.clientHeight / 2 + link.offsetHeight / 2;
    scroller.scrollTop = Math.max(0, target);
  }

  // 给 inner 里的 h2/h3 赋 id 并返回条目列表。
  // 搜索索引与本章大纲都用它, 保证同一个标题算出的锚点 id 完全一致。
  function assignHeadingIds(inner) {
    var headings = [].slice.call(inner.querySelectorAll("h2, h3"));
    var usedIds = {};
    var entries = [];
    headings.forEach(function (heading, index) {
      if (heading.closest(".quiz")) return;
      var text = heading.textContent.replace(/\s+/g, " ").trim();
      if (!text) return;
      var id = slugify(text, index);
      while (usedIds[id]) id = id + "-" + index;
      usedIds[id] = true;
      heading.id = id;
      entries.push({ heading: heading, id: id, text: text });
    });
    return entries;
  }

  function buildOutlineRail(inner) {
    var aside = el("aside", "book-rail book-rail--outline");
    aside.setAttribute("aria-label", "本章目录");
    aside.appendChild(el("div", "book-rail__title", "本章"));

    var list = el("ol", "book-rail__list book-rail__list--outline");
    var links = [];

    assignHeadingIds(inner).forEach(function (entry) {
      var heading = entry.heading;
      var isOptional = heading.getAttribute("data-level") === "optional";
      var li = el("li", heading.tagName === "H3" ? "book-rail__outline-item book-rail__outline-item--sub" : "book-rail__outline-item");
      var a = el("a", "book-rail__outline-link" + (isOptional ? " is-optional" : ""));
      a.href = "#" + entry.id;
      a.textContent = entry.text;
      if (isOptional) a.title = "进阶选读, 首遍可跳过";
      li.appendChild(a);
      list.appendChild(li);
      links.push({ link: a, heading: heading });
    });

    if (!links.length) {
      aside.appendChild(el("p", "book-rail__empty", "本章暂无小节标题"));
      return { aside: aside, links: [] };
    }

    aside.appendChild(list);
    return { aside: aside, links: links };
  }

  // 小标题跳转后停靠位置: 视口高度的 28% 处 (标题上方留少量空白)
  var HEADING_ANCHOR_RATIO = 0.28;

  function scrollHeadingIntoView(target, smooth) {
    if (!target) return;
    var rect = target.getBoundingClientRect();
    var y = rect.top + window.pageYOffset - (window.innerHeight * HEADING_ANCHOR_RATIO);
    y = Math.max(0, y);
    if (smooth) window.scrollTo({ top: y, behavior: "smooth" });
    else window.scrollTo(0, y);
  }

  // 找到正文节点所属的小节标题 (h2/h3), 供搜索高亮与侧栏目录对齐。
  function findSectionHeading(node) {
    var inner = document.querySelector(".chapter__inner");
    if (!inner || !node || !inner.contains(node)) return null;
    var headings = [].slice.call(inner.querySelectorAll("h2, h3")).filter(function (h) {
      return !h.closest(".quiz");
    });
    if (!headings.length) return null;
    for (var i = headings.length - 1; i >= 0; i--) {
      if (headings[i].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) {
        return headings[i];
      }
    }
    return headings[0];
  }

  function isSectionHeading(node) {
    if (!node || !node.tagName) return false;
    var tag = node.tagName.toUpperCase();
    return tag === "H2" || tag === "H3";
  }

  // 搜索 / 初始 hash / 正文锚点与右侧本章目录共用: 优先滚到小节标题并同步侧栏高亮。
  function scrollToSectionTarget(target, smooth) {
    if (!target) return;
    if (target.matches && target.matches(".glossary li[id], .glossary-list li[id]")) {
      scrollHeadingIntoView(target, smooth);
      return;
    }
    var heading = isSectionHeading(target) ? target : findSectionHeading(target);
    if (heading && sectionNavigate) {
      sectionNavigate(heading, smooth);
      return;
    }
    scrollHeadingIntoView(target, smooth);
  }

  function setupOutlineSpy(links) {
    if (!links.length) return;
    var current = null;
    var lockUntil = 0;
    function setCurrent(link) {
      if (current === link) return;
      if (current) current.classList.remove("is-current");
      current = link;
      if (current) {
        current.classList.add("is-current");
        scrollRailToCurrent(current.closest(".book-rail"), current);
      }
    }
    function navigateToSection(heading, smooth) {
      if (!heading) return;
      var item = null;
      for (var i = 0; i < links.length; i++) {
        if (links[i].heading === heading) { item = links[i]; break; }
      }
      if (smooth) lockUntil = Date.now() + 900;
      if (item) setCurrent(item.link);
      scrollHeadingIntoView(heading, smooth);
    }
    sectionNavigate = navigateToSection;
    links.forEach(function (item) {
      item.link.addEventListener("click", function (e) {
        e.preventDefault();
        navigateToSection(item.heading, true);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", "#" + item.heading.id);
        }
      });
    });
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        if (Date.now() < lockUntil) return;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (item) {
            if (item.heading === entry.target) setCurrent(item.link);
          });
        });
      }, { rootMargin: "-28% 0px -72% 0px", threshold: 0 });
      links.forEach(function (item) { obs.observe(item.heading); });
    }
    setCurrent(links[0].link);
  }

  function buildDesktopLayout(currentIdx) {
    var chapter = document.querySelector(".chapter");
    var inner = chapter && chapter.querySelector(".chapter__inner");
    if (!chapter || !inner) return null;

    var layout = el("div", "book-layout");
    var main = el("div", "book-layout__main");
    var chapterRail = buildChapterRail(currentIdx);
    var outline = buildOutlineRail(inner);

    layout.appendChild(chapterRail);
    layout.appendChild(main);
    layout.appendChild(outline.aside);
    chapter.insertBefore(layout, inner);
    main.appendChild(inner);
    setupOutlineSpy(outline.links);
    requestAnimationFrame(function () {
      scrollRailToCurrent(chapterRail, chapterRail._currentLink);
    });
    return main;
  }

  // ---------- 目录抽屉 ----------
  function buildToc(currentIdx) {
    var backdrop = el("div", "book-toc-backdrop");
    var aside = el("aside", "book-toc");
    aside.setAttribute("aria-label", "目录");

    var title = el("div", "book-toc__title", "目录 · Contents");
    aside.appendChild(title);

    var list = el("ol", "book-toc__list");
    var tocCoverLi = el("li");
    var tocCoverA = el("a", "book-toc__link");
    tocCoverA.href = "index.html";
    tocCoverA.appendChild(el("span", "book-toc__num", "⌂"));
    tocCoverA.appendChild(el("span", "book-toc__name", "封面与目录"));
    tocCoverLi.appendChild(tocCoverA);
    list.appendChild(tocCoverLi);

    var lastPart = null;
    CHAPTERS.forEach(function (ch, i) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        var partLi = el("li");
        partLi.appendChild(el("div", "book-toc__title", ch.part));
        partLi.firstChild.style.marginTop = i === 0 ? "0.75rem" : "1rem";
        list.appendChild(partLi);
      }
      var li = el("li");
      var a = el("a", "book-toc__link" + (i === currentIdx ? " is-current" : ""));
      a.href = ch.file;
      a.appendChild(el("span", "book-toc__num", ch.num));
      a.appendChild(el("span", "book-toc__name", ch.title));
      if (ch.core) {
        var tstar = el("span", "book-toc__core", "★");
        tstar.title = "核心章节";
        a.appendChild(tstar);
      }
      if (i === currentIdx) aside._currentLink = a;
      li.appendChild(a);
      list.appendChild(li);
    });
    var appendixLi = el("li");
    appendixLi.appendChild(el("div", "book-toc__title", "附录"));
    appendixLi.firstChild.style.marginTop = "1rem";
    list.appendChild(appendixLi);
    [
      { num: "★", title: "术语表", file: "glossary.html" },
      { num: "i", title: "关于本书", file: "about.html" }
    ].forEach(function (item) {
      var li = el("li");
      var a = el("a", "book-toc__link" + (pageBaseName() === item.file ? " is-current" : ""));
      a.href = item.file;
      a.appendChild(el("span", "book-toc__num", item.num));
      a.appendChild(el("span", "book-toc__name", item.title));
      li.appendChild(a);
      list.appendChild(li);
      if (pageBaseName() === item.file) aside._currentLink = a;
    });
    var tocGhLi = el("li");
    var tocGhA = el("a", "book-toc__link");
    tocGhA.href = REPO_URL;
    tocGhA.target = "_blank";
    tocGhA.rel = "noopener noreferrer";
    tocGhA.appendChild(el("span", "book-toc__num", "↗"));
    tocGhA.appendChild(el("span", "book-toc__name", "GitHub 源码"));
    tocGhLi.appendChild(tocGhA);
    list.appendChild(tocGhLi);
    aside.appendChild(list);

    function close() {
      aside.classList.remove("is-open");
      backdrop.classList.remove("is-open");
    }
    function open() {
      aside.classList.add("is-open");
      backdrop.classList.add("is-open");
      scrollRailToCurrent(aside, aside._currentLink);
    }
    backdrop.addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });

    document.body.appendChild(backdrop);
    document.body.appendChild(aside);
    return { open: open, close: close };
  }

  // ---------- 顶部 header + 进度条 ----------
  function buildHeader(currentIdx, toc, search) {
    var ch = CHAPTERS[currentIdx];
    var currentLabel = ch
      ? "第 " + ch.num + " 章 · " + ch.title
      : ((document.querySelector(".chapter__inner h1") || {}).textContent || BOOK_TITLE);

    var progress = el("div", "book-progress");
    progress.id = "bookProgress";

    var header = el("header", "book-header");

    var menuBtn = el("button", "book-header__menu", "&#9776;");
    menuBtn.type = "button";
    menuBtn.setAttribute("aria-label", "打开目录");
    menuBtn.addEventListener("click", toc.open);

    var home = el("a", "book-header__home");
    home.href = "index.html";
    home.setAttribute("aria-label", "返回封面与目录");
    home.title = "返回封面与目录";
    home.innerHTML =
      '<span class="book-header__home-icon">' + HOME_ICON + "</span>" +
      '<span class="book-header__home-text">' + escapeHtml(BOOK_TITLE) + "</span>";

    var current = el("span", "book-header__current");
    current.textContent = currentLabel;

    header.appendChild(menuBtn);
    header.appendChild(home);
    header.appendChild(current);
    if (search) header.appendChild(makeSearchTrigger(search, "book-header__search", "搜索全书", SEARCH_ICON));

    document.body.appendChild(progress);
    document.body.appendChild(header);
    return { progress: progress };
  }

  // ---------- 底部上一章 / 下一章 ----------
  function buildPrevNext(currentIdx) {
    var nav = el("nav", "chapter-nav");
    nav.setAttribute("aria-label", "章节导航");
    var prev = CHAPTERS[currentIdx - 1];
    var next = CHAPTERS[currentIdx + 1];

    if (prev) {
      var a1 = el("a", "chapter-nav__link chapter-nav__link--prev");
      a1.href = prev.file;
      a1.appendChild(el("span", "chapter-nav__dir", "← 上一章"));
      a1.appendChild(el("span", "chapter-nav__title", "第 " + prev.num + " 章 · " + prev.title));
      nav.appendChild(a1);
    } else {
      var p1 = el("a", "chapter-nav__link chapter-nav__link--prev");
      p1.href = "index.html";
      p1.appendChild(el("span", "chapter-nav__dir", "← 返回"));
      p1.appendChild(el("span", "chapter-nav__title", "全书目录"));
      nav.appendChild(p1);
    }

    if (next) {
      var a2 = el("a", "chapter-nav__link chapter-nav__link--next");
      a2.href = next.file;
      a2.appendChild(el("span", "chapter-nav__dir", "下一章 →"));
      a2.appendChild(el("span", "chapter-nav__title", "第 " + next.num + " 章 · " + next.title));
      nav.appendChild(a2);
    } else {
      var p2 = el("a", "chapter-nav__link chapter-nav__link--next");
      p2.href = "index.html";
      p2.appendChild(el("span", "chapter-nav__dir", "读完啦 →"));
      p2.appendChild(el("span", "chapter-nav__title", "回到目录 / 重读"));
      nav.appendChild(p2);
    }

    var host = document.querySelector(".book-layout__main") || document.querySelector(".chapter") || document.body;
    host.appendChild(nav);
  }

  // ---------- 阅读进度 ----------
  function setupProgress(refs) {
    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      if (ratio < 0) ratio = 0;
      if (ratio > 1) ratio = 1;
      refs.progress.style.width = (ratio * 100).toFixed(1) + "%";
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  // ---------- 键盘: Vim j/k 滚动, h/l 与方向键切章 ----------
  var VIM_SCROLL_RATIO = 0.72;

  function goPrevChapter(chapterIdx) {
    if (chapterIdx > 0) {
      window.location.href = CHAPTERS[chapterIdx - 1].file;
    } else if (chapterIdx === 0) {
      window.location.href = "index.html";
    } else if (/glossary\.html$/i.test(pageBaseName())) {
      window.location.href = CHAPTERS[CHAPTERS.length - 1].file;
    }
  }

  function goNextChapter(chapterIdx) {
    if (chapterIdx >= 0 && chapterIdx < CHAPTERS.length - 1) {
      window.location.href = CHAPTERS[chapterIdx + 1].file;
    } else if (document.body.hasAttribute("data-cover")) {
      window.location.href = CHAPTERS[0].file;
    } else if (/glossary\.html$/i.test(pageBaseName())) {
      window.location.href = "index.html";
    }
  }

  function vimScroll(delta) {
    window.scrollBy({ top: delta, behavior: "smooth" });
  }

  function isVimBlockedTarget(target) {
    if (!target) return false;
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(target.tagName)) return true;
    if (target.isContentEditable) return true;
    return false;
  }

  function setupVimNavigation(chapterIdx) {
    document.addEventListener("keydown", function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isVimBlockedTarget(e.target)) return;
      if (document.querySelector(".book-search.is-open")) return;

      var step = Math.round(window.innerHeight * VIM_SCROLL_RATIO);
      var key = e.key;

      if (key === "h" || key === "ArrowLeft") {
        if (key === "h") e.preventDefault();
        goPrevChapter(chapterIdx);
      } else if (key === "l" || key === "ArrowRight") {
        if (key === "l") e.preventDefault();
        goNextChapter(chapterIdx);
      } else if (key === "j") {
        e.preventDefault();
        vimScroll(step);
      } else if (key === "k") {
        e.preventDefault();
        vimScroll(-step);
      }
    });
  }

  // ---------- 滚动淡入 ----------
  function setupReveal() {
    var nodes = [].slice.call(document.querySelectorAll(".reveal"));
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach(function (n) { n.classList.add("is-visible"); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    nodes.forEach(function (n) { obs.observe(n); });
  }

  // ---------- 代码语法高亮与一键复制 ----------
  var CODE_TOKEN_RE_PY = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(def|class|return|import|from|as|if|elif|else|for|while|in|not|and|or|is|with|try|except|finally|raise|pass|break|continue|lambda|yield|True|False|None|async|await|const|let|var|function|new|this|SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|ON|GROUP|BY|ORDER|ASC|DESC|LIMIT)\b|\b([A-Za-z_]\w*)(?=\s*\()|\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g;
  var CODE_TOKEN_RE_CLIKE = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#[^\n]*|\/\/[^\n]*)|\b(def|class|return|import|from|as|if|elif|else|for|while|in|not|and|or|is|with|try|except|finally|raise|pass|break|continue|lambda|yield|True|False|None|async|await|const|let|var|function|new|this|SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|ON|GROUP|BY|ORDER|ASC|DESC|LIMIT)\b|\b([A-Za-z_]\w*)(?=\s*\()|\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g;

  function usesSlashComment(codeEl, fileLabel) {
    var lang = (codeEl.getAttribute("data-lang") || "").toLowerCase();
    var cls = codeEl.className || "";
    var label = String(fileLabel || "").trim();
    if (/^(py|python|sh|bash|shell|yaml|yml)$/i.test(lang) || /\blanguage-(py|python|sh|bash|shell|yaml|yml)\b/i.test(cls)) {
      return false;
    }
    if (/\.py\b/i.test(label) || /\bpython\b/i.test(label)) {
      return false;
    }
    if (/^(js|javascript|ts|typescript|c|cc|cpp|cxx|h|hpp|java|go|rust|rs)$/i.test(lang) ||
        /\blanguage-(js|javascript|ts|typescript|c|cc|cpp|cxx|h|hpp|java|go|rust|rs)\b/i.test(cls)) {
      return true;
    }
    if (/\.(js|ts|c|cc|cpp|h|hpp|java|go|rs)\b/i.test(label)) {
      return true;
    }
    return false;
  }

  function highlightCodeElement(codeEl, fileLabel) {
    if (!codeEl || codeEl.hasAttribute("data-no-highlight")) return;
    if (codeEl.querySelector(".cw-key, .cw-str, .cw-cmt, .cw-fn, .cw-num")) return;
    var tokenRe = usesSlashComment(codeEl, fileLabel) ? CODE_TOKEN_RE_CLIKE : CODE_TOKEN_RE_PY;
    var walker = document.createTreeWalker(codeEl, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    while (walker.nextNode()) {
      var parent = walker.currentNode.parentElement;
      if (parent && parent.closest(".cw-tag")) continue;
      textNodes.push(walker.currentNode);
    }
    textNodes.forEach(function (node) {
      var text = node.nodeValue;
      if (!text) return;
      tokenRe.lastIndex = 0;
      var m, last = 0, matched = false;
      var frag = document.createDocumentFragment();
      while ((m = tokenRe.exec(text)) !== null) {
        matched = true;
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var cls = m[1] ? "cw-str"
          : m[2] ? "cw-cmt"
          : m[3] ? "cw-key"
          : m[4] ? "cw-fn"
          : "cw-num";
        var span = document.createElement("span");
        span.className = cls;
        span.textContent = m[0];
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (matched) {
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    });
  }

  function looksLikeCode(codeEl, fileLabel) {
    if (fileLabel && /\.(py|js|ts|sql|c|cc|cpp|h|hpp|sh|bash|json|yaml|yml)$/i.test(fileLabel.trim())) {
      return true;
    }
    if (codeEl.className && /\blanguage-/.test(codeEl.className)) return true;
    if (codeEl.hasAttribute("data-lang")) return true;
    var text = codeEl.textContent || "";
    if (text.indexOf("\n") < 0) return false;
    return /\b(def|class|import|from|return|function|const|let|var|SELECT)\b/.test(text);
  }

  function extractCleanCodeText(pre) {
    var clone = pre.cloneNode(true);
    [].slice.call(clone.querySelectorAll(".cw-tag")).forEach(function (tag) {
      tag.remove();
    });
    return (clone.textContent || "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/^\n+|\n+$/g, "");
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return fallbackCopyText(text);
  }

  function fallbackCopyText(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        var ok = document.execCommand("copy");
        if (ok) resolve();
        else reject(new Error("execCommand copy returned false"));
      } catch (e) {
        reject(e);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  function bindCopyButton(btn, pre) {
    var timer = null;
    btn.addEventListener("click", function () {
      var text = extractCleanCodeText(pre);
      copyTextToClipboard(text).then(function () {
        btn.textContent = "已复制";
        btn.classList.add("is-copied");
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = "复制";
          btn.classList.remove("is-copied");
        }, 1600);
      }).catch(function () {
        btn.textContent = "复制失败";
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { btn.textContent = "复制"; }, 1600);
      });
    });
  }

  function setupCodeBlocks(root) {
    if (!root) return;
    // 1. .code-walk 组件: 标题栏加复制按钮 + 未手写高亮时自动语法着色
    [].slice.call(root.querySelectorAll(".code-walk")).forEach(function (walk) {
      var pre = walk.querySelector(".code-walk__code");
      if (!pre) return;
      var codeEl = pre.querySelector("code") || pre;
      var fileBar = walk.querySelector(".code-walk__file");
      var fileLabel = fileBar ? fileBar.textContent : "";
      if (looksLikeCode(codeEl, fileLabel)) highlightCodeElement(codeEl, fileLabel);
      if (fileBar && !fileBar.querySelector(".code-walk__copy")) {
        var btn = el("button", "code-walk__copy", "复制");
        btn.type = "button";
        btn.setAttribute("aria-label", "复制代码");
        bindCopyButton(btn, pre);
        fileBar.appendChild(btn);
      }
    });

    // 2. 普通独立 <pre><code> 代码块
    [].slice.call(root.querySelectorAll("pre")).forEach(function (pre) {
      if (pre.closest(".code-walk") || pre.closest(".code-block") || pre.closest(".diagram")) return;
      var codeEl = pre.querySelector("code");
      if (!codeEl) return;
      if (looksLikeCode(codeEl, "")) highlightCodeElement(codeEl, "");
      var wrap = el("div", "code-block");
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var btn = el("button", "code-block__copy", "复制");
      btn.type = "button";
      btn.setAttribute("aria-label", "复制代码");
      bindCopyButton(btn, pre);
      wrap.appendChild(btn);
    });
  }

  // ---------- 全书搜索 ----------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // ---------- ?highlight= 命中高亮 ----------
  function getHighlightParam(search) {
    try { var sp = new URLSearchParams(search || ""); return sp.get("highlight") || ""; }
    catch (e) { return ""; }
  }
  function parseHighlightTerms(raw) {
    var seen = {}, terms = [];
    String(raw || "").trim().split(/\s+/).filter(Boolean).forEach(function (chunk) {
      if (!/[\w\u4e00-\u9fff]/.test(chunk)) return;
      if (chunk.length < 2 && !/[\u4e00-\u9fff]/.test(chunk)) return;
      var key = chunk.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      terms.push(chunk);
    });
    terms.sort(function (a, b) { return b.length - a.length; });
    return terms;
  }
  function highlightSkipParent(node) {
    var p = node;
    while (p && p.tagName) {
      var tag = p.tagName.toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" ||
          tag === "MARK" || tag === "NOSCRIPT" || tag === "SVG" || tag === "BUTTON") return true;
      if (p.classList && (p.classList.contains("hl-query") ||
          p.classList.contains("glossary-popover") || p.classList.contains("book-search") ||
          p.classList.contains("book-header") || p.classList.contains("book-rail") ||
          p.classList.contains("chapter-nav") || p.classList.contains("book-toc") ||
          p.classList.contains("code-walk__copy") || p.classList.contains("code-block__copy") ||
          p.classList.contains("diagram"))) return true;
      if (p.classList && p.classList.contains("chapter__inner")) return false;
      p = p.parentElement;
    }
    return true;
  }
  function highlightQueryTerms(root, terms) {
    if (!root || !terms.length) return 0;
    var re = new RegExp("(" + terms.map(escapeRegExp).join("|") + ")", "gi");
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var val = node.nodeValue;
        if (!val) return NodeFilter.FILTER_REJECT;
        var p = node.parentElement;
        if (!p || highlightSkipParent(p)) return NodeFilter.FILTER_REJECT;
        var low = val.toLowerCase();
        for (var i = 0; i < terms.length; i++) {
          if (low.indexOf(terms[i].toLowerCase()) !== -1) return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], count = 0;
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue, last = 0, m, wrapped = 0;
      var frag = document.createDocumentFragment();
      re.lastIndex = 0;
      while ((m = re.exec(text)) !== null) {
        var idx = m.index, mt = m[0];
        if (idx > last) frag.appendChild(document.createTextNode(text.slice(last, idx)));
        var mark = document.createElement("mark");
        mark.className = "hl-query";
        mark.textContent = mt;
        frag.appendChild(mark);
        wrapped++; last = idx + mt.length;
        if (mt.length === 0) re.lastIndex++;
      }
      if (wrapped > 0) {
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
        count += wrapped;
      }
    });
    return count;
  }
  function clearHighlight(root) {
    if (!root) return;
    [].slice.call(root.querySelectorAll("mark.hl-query")).forEach(function (m) {
      var parent = m.parentNode;
      if (!parent) return;
      while (m.firstChild) parent.insertBefore(m.firstChild, m);
      parent.removeChild(m);
      if (parent.normalize) parent.normalize();
    });
  }
  function applyHighlightToInner(raw) {
    var inner = document.querySelector(".chapter__inner");
    if (!inner) return 0;
    clearHighlight(inner);
    var terms = parseHighlightTerms(raw);
    if (!terms.length) return 0;
    return highlightQueryTerms(inner, terms);
  }
  function stripHighlightParam() {
    if (!window.history || !window.history.replaceState) return;
    try {
      var sp = new URLSearchParams(location.search);
      sp.delete("highlight");
      var q = sp.toString();
      window.history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
    } catch (e) { /* ignore */ }
  }
  function setupHighlightDismiss(root) {
    if (!root) return;
    root.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      if (!e.target.closest("mark.hl-query")) return;
      clearHighlight(root);
      stripHighlightParam();
    });
  }

  function isMacPlatform() {
    return /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
  }

  function searchShortcutHint() {
    return isMacPlatform() ? "⌘K 或 /" : "Ctrl+K 或 /";
  }

  function persistSearchQuery(query) {
    var q = (query || "").trim();
    if (q) store.set(STORAGE_SEARCH, q);
    else {
      try { window.localStorage.removeItem(STORAGE_SEARCH); } catch (e) { /* ignore */ }
    }
  }

  function loadSearchQuery() {
    return store.get(STORAGE_SEARCH) || "";
  }

  var SEARCH_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line></svg>';

  var HOME_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M1 2.828c.885-.37 2.154-.769 3.388-.893 1.33-.134 2.458.063 3.112.752v9.746c-.935-.53-2.12-.603-3.213-.493-1.18.12-2.37.461-3.287.811V2.828zm7.5-.141c.654-.689 1.782-.886 3.112-.752 1.234.124 2.503.523 3.388.893v9.923c-.918-.35-2.107-.692-3.287-.81-1.094-.111-2.278-.039-3.213.492V2.687zM8 1.783C7.015.936 5.587.81 4.287.94c-1.514.153-3.042.672-3.994 1.105A.5.5 0 0 0 0 2.5v11a.5.5 0 0 0 .707.455c.882-.4 2.303-.881 3.68-1.02 1.409-.142 2.59.087 3.223.877a.5.5 0 0 0 .78 0c.633-.79 1.814-1.019 3.222-.877 1.378.139 2.8.62 3.681 1.02A.5.5 0 0 0 16 13.5v-11a.5.5 0 0 0-.293-.455c-.952-.433-2.48-.952-3.994-1.105C10.413.809 8.985.936 8 1.783z"/></svg>';

  var GITHUB_ICON =
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>';

  // 把一章的 .chapter__inner 拆成若干“以小标题分段”的可搜索片段
  function extractSections(inner, ch, chIdx) {
    assignHeadingIds(inner).forEach(function (entry) {
      entry.heading.setAttribute("data-search-hid", entry.id);
    });
    var sections = [];
    var current = { chIdx: chIdx, num: ch.num, chTitle: ch.title, file: ch.file, heading: ch.title, headingId: "", text: "" };
    function pushCurrent() {
      var t = current.text.replace(/\s+/g, " ").trim();
      if (t) { current.text = t; sections.push(current); }
    }
    function walk(node) {
      var kids = node.childNodes;
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (c.nodeType === 1) {
          var tag = (c.tagName || "").toUpperCase();
          if (tag === "H2" || tag === "H3") {
            pushCurrent();
            var text = (c.textContent || "").replace(/\s+/g, " ").trim();
            current = { chIdx: chIdx, num: ch.num, chTitle: ch.title, file: ch.file,
              heading: text, headingId: c.getAttribute("data-search-hid") || "", text: text + " " };
          } else if (tag === "SCRIPT" || tag === "STYLE" || tag === "SVG") {
            /* 跳过脚本与 SVG 图内文字 */
          } else {
            walk(c);
          }
        } else if (c.nodeType === 3) {
          current.text += c.nodeValue;
        }
      }
    }
    walk(inner);
    pushCurrent();
    return sections;
  }

  function createSearch() {
    var overlay = el("div", "book-search");
    overlay.innerHTML =
      '<div class="book-search__backdrop" data-search-close></div>' +
      '<div class="book-search__panel" role="dialog" aria-modal="true" aria-label="全书搜索">' +
      '  <div class="book-search__bar">' +
      '    <span class="book-search__icon">' + SEARCH_ICON + '</span>' +
      '    <input type="search" name="book-search" class="book-search__input" placeholder="搜索全书：标题、正文、代码…" autocomplete="off" spellcheck="false" aria-label="搜索全书" />' +
      '    <span class="book-search__kbd" data-search-kbd aria-hidden="true"></span>' +
      '    <button type="button" class="book-search__close" data-search-close aria-label="关闭搜索">Esc</button>' +
      '  </div>' +
      '  <div class="book-search__status" data-search-status></div>' +
      '  <div class="book-search__results" data-search-results></div>' +
      '</div>';
    document.body.appendChild(overlay);

    var input = overlay.querySelector(".book-search__input");
    var kbdEl = overlay.querySelector("[data-search-kbd]");
    var statusEl = overlay.querySelector("[data-search-status]");
    var resultsEl = overlay.querySelector("[data-search-results]");
    var INDEX = [];
    var indexReady = false, indexLoading = false, pending = null, debounce = null, activeIndex = -1;
    var shortcutLabel = searchShortcutHint();
    var READY_HINT = "已索引全书 · " + shortcutLabel + " 搜索 · j/k 滚动 · h/l 切章 · ↑↓ 选结果 · Enter 跳转 · Esc 关闭";

    if (kbdEl) kbdEl.textContent = shortcutLabel;
    input.setAttribute("placeholder", "搜索全书… (" + shortcutLabel + ")");

    function setStatus(t) { statusEl.textContent = t; }

    function ensureIndex() {
      if (indexReady || indexLoading) return;
      indexLoading = true;
      setStatus("正在准备全书索引…");
      Promise.all(CHAPTERS.map(function (ch, i) {
        return fetch(ch.file)
          .then(function (r) { return r.ok ? r.text() : ""; })
          .then(function (html) {
            if (!html) return [];
            var doc = new DOMParser().parseFromString(html, "text/html");
            var inner = doc.querySelector(".chapter__inner");
            return inner ? extractSections(inner, ch, i) : [];
          })
          .catch(function () { return []; });
      })).then(function (all) {
        INDEX = [];
        all.forEach(function (list) { INDEX = INDEX.concat(list); });
        indexReady = true; indexLoading = false;
        if (!INDEX.length) setStatus("无法建立索引(可能是以 file:// 方式打开)。请改用本地静态服务器访问。");
        else setStatus(READY_HINT);
        if (pending != null) { var q = pending; pending = null; runSearch(q); }
      });
    }

    function uniqueSortedPositions(list) {
      var seen = {}, out = [];
      list.forEach(function (p) {
        if (p == null || p < 0 || seen[p]) return;
        seen[p] = true;
        out.push(p);
      });
      out.sort(function (a, b) { return a - b; });
      return out;
    }

    function highlightFuzzy(text, positions) {
      var set = {};
      uniqueSortedPositions(positions || []).forEach(function (p) { set[p] = true; });
      var html = "", open = false;
      for (var i = 0; i < text.length; i++) {
        if (set[i] && !open) { html += "<mark>"; open = true; }
        if (!set[i] && open) { html += "</mark>"; open = false; }
        html += escapeHtml(text.charAt(i));
      }
      if (open) html += "</mark>";
      return html;
    }

    function fuzzyMatchText(text, query) {
      var rawQuery = String(query || "").trim();
      if (!rawQuery) return null;
      var hay = String(text || "").toLowerCase();
      var q = rawQuery.toLowerCase();
      var exactAt = hay.indexOf(q);
      var positions = [];

      if (exactAt >= 0) {
        for (var e = 0; e < q.length; e++) positions.push(exactAt + e);
        return {
          positions: positions,
          score: 1200 + q.length * 45 - exactAt * 0.04
        };
      }

      var cursor = 0;
      for (var i = 0; i < q.length; i++) {
        var ch = q.charAt(i);
        var at = hay.indexOf(ch, cursor);
        if (at < 0) return null;
        positions.push(at);
        cursor = at + 1;
      }

      var first = positions[0];
      var last = positions[positions.length - 1];
      var span = last - first + 1;
      var gaps = span - positions.length;
      var maxSpan = Math.max(64, q.length * 18);
      if (span > maxSpan) return null;

      var score = 520 + q.length * 32 - gaps * 7 - first * 0.035;
      for (var j = 1; j < positions.length; j++) {
        if (positions[j] === positions[j - 1] + 1) score += 28;
      }
      if (first === 0 || /[\s\-_/.:：·,，;；()（）[\]【】]/.test(text.charAt(first - 1))) score += 35;
      return { positions: positions, score: score };
    }

    function tokenizeSearchQuery(query) {
      var chunks = String(query || "").trim().split(/\s+/).filter(Boolean);
      var terms = [];
      chunks.forEach(function (chunk) {
        var current = "", mode = "";
        for (var i = 0; i < chunk.length; i++) {
          var ch = chunk.charAt(i);
          var nextMode = /[a-z0-9_+#.-]/i.test(ch) ? "latin" : (/[\u4e00-\u9fff]/.test(ch) ? "han" : "other");
          if (nextMode === "other") {
            if (current) terms.push(current);
            current = ""; mode = "";
            continue;
          }
          if (current && mode !== nextMode) {
            terms.push(current);
            current = ch;
          } else {
            current += ch;
          }
          mode = nextMode;
        }
        if (current) terms.push(current);
      });
      return terms;
    }

    function searchSection(sec, terms) {
      var headingPositions = [], bodyPositions = [], score = 0;
      for (var i = 0; i < terms.length; i++) {
        var term = terms[i];
        var head = fuzzyMatchText(sec.heading, term);
        var body = fuzzyMatchText(sec.text, term);
        if (!head && !body) return null;
        if (head && (!body || head.score + 420 >= body.score)) {
          score += head.score + 420;
          headingPositions = headingPositions.concat(head.positions);
        } else {
          score += body.score;
          bodyPositions = bodyPositions.concat(body.positions);
        }
      }
      return {
        sec: sec,
        score: score,
        headingPositions: uniqueSortedPositions(headingPositions),
        bodyPositions: uniqueSortedPositions(bodyPositions)
      };
    }

    function makeSnippet(text, positions) {
      var hits = uniqueSortedPositions(positions || []).filter(function (p) { return p >= 0 && p < text.length; });
      var pos = hits.length ? hits[0] : 0;
      var start = Math.max(0, pos - 32);
      var end = Math.min(text.length, pos + 100);
      var localHits = hits.filter(function (p) { return p >= start && p < end; }).map(function (p) { return p - start; });
      return (start > 0 ? "…" : "") + highlightFuzzy(text.slice(start, end), localHits) + (end < text.length ? "…" : "");
    }

    function runSearch(query) {
      var q = (query || "").trim().toLowerCase();
      activeIndex = -1;
      persistSearchQuery(query);
      if (!q) { resultsEl.innerHTML = ""; if (indexReady) setStatus(READY_HINT); return; }
      if (!indexReady) { pending = query; ensureIndex(); return; }
      var terms = tokenizeSearchQuery(query);
      if (!terms.length) { resultsEl.innerHTML = ""; if (indexReady) setStatus(READY_HINT); return; }
      var results = [];
      INDEX.forEach(function (sec) {
        var match = searchSection(sec, terms);
        if (match) results.push(match);
      });
      results.sort(function (a, b) { return b.score - a.score || a.sec.chIdx - b.sec.chIdx; });
      results = results.slice(0, 40);
      if (!results.length) {
        resultsEl.innerHTML = '<div class="book-search__empty">没有找到 “' + escapeHtml(query) + '” 相关内容</div>';
        setStatus("无匹配结果"); return;
      }
      setStatus("找到 " + results.length + " 条结果" + (results.length === 40 ? "(仅显示前 40 条)" : ""));
      resultsEl.innerHTML = results.map(function (r, i) {
        var sec = r.sec;
        var hl = encodeURIComponent(query);
        var href = sec.file + "?highlight=" + hl + (sec.headingId ? "#" + sec.headingId : "");
        return '<a class="book-search__result" href="' + href + '" data-ri="' + i + '">' +
          '<span class="book-search__result-chapter">第 ' + sec.num + ' 章 · ' + escapeHtml(sec.chTitle) + '</span>' +
          '<span class="book-search__result-heading">' + highlightFuzzy(sec.heading, r.headingPositions) + '</span>' +
          '<span class="book-search__result-snippet">' + makeSnippet(sec.text, r.bodyPositions) + '</span>' +
          '</a>';
      }).join("");
    }

    function setActive(i) {
      var items = resultsEl.querySelectorAll(".book-search__result");
      if (!items.length) return;
      if (i < 0) i = items.length - 1;
      if (i >= items.length) i = 0;
      activeIndex = i;
      items.forEach(function (n, idx) { n.classList.toggle("is-active", idx === i); });
      items[i].scrollIntoView({ block: "nearest" });
    }

    function open() {
      if (overlay.classList.contains("is-open")) {
        input.focus();
        return;
      }
      overlay.classList.add("is-open");
      document.body.style.overflow = "hidden";
      ensureIndex();
      var saved = loadSearchQuery();
      if (saved) {
        input.value = saved;
        pending = saved;
        if (indexReady) runSearch(saved);
      }
      setTimeout(function () {
        input.focus();
        if (saved) {
          var len = saved.length;
          input.setSelectionRange(len, len);
        } else {
          input.select();
        }
      }, 30);
    }
    function close() {
      overlay.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    function followSearchResult(href) {
      if (!href) return;
      var hashIdx = href.indexOf("#");
      var hash = hashIdx >= 0 ? href.slice(hashIdx + 1) : "";
      var beforeHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
      var qIdx = beforeHash.indexOf("?");
      var file = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
      var search = qIdx >= 0 ? beforeHash.slice(qIdx + 1) : "";
      var here = pageBaseName();

      if (file && file !== here) {
        window.location.href = href;
        return;
      }

      close();
      var hl = getHighlightParam(search);
      if (hl) applyHighlightToInner(hl);

      if (!hash) {
        if (hl) {
          var first = document.querySelector(".chapter__inner mark.hl-query");
          if (first) scrollToSectionTarget(first, true);
          else window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        if (window.history && window.history.replaceState) {
          var url = here + (hl ? "?highlight=" + encodeURIComponent(hl) : "");
          window.history.replaceState(null, "", url);
        }
        return;
      }

      var id = hash;
      try { id = decodeURIComponent(hash); } catch (e) { /* keep raw */ }
      var target = document.getElementById(id);
      if (target) {
        scrollToSectionTarget(target, true);
        if (window.history && window.history.replaceState) {
          var url2 = (hl ? "?highlight=" + encodeURIComponent(hl) : "") + "#" + hash;
          window.history.replaceState(null, "", url2);
        }
      } else {
        window.location.hash = hash;
      }
    }

    overlay.querySelectorAll("[data-search-close]").forEach(function (n) { n.addEventListener("click", close); });
    resultsEl.addEventListener("click", function (e) {
      var link = e.target.closest(".book-search__result");
      if (!link) return;
      e.preventDefault();
      followSearchResult(link.getAttribute("href"));
    });
    input.addEventListener("focus", ensureIndex);
    input.addEventListener("input", function () {
      if (debounce) clearTimeout(debounce);
      var v = input.value;
      debounce = setTimeout(function () { runSearch(v); }, 140);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(activeIndex + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIndex - 1); }
      else if (e.key === "Enter") {
        var items = resultsEl.querySelectorAll(".book-search__result");
        var target = items[activeIndex >= 0 ? activeIndex : 0];
        if (target) { e.preventDefault(); followSearchResult(target.getAttribute("href")); }
      }
    });
    overlay.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); close(); } });

    return { open: open, close: close, preload: ensureIndex };
  }

  function makeSearchTrigger(search, cls, label, html) {
    var btn = el("button", cls, html);
    btn.type = "button";
    var hint = searchShortcutHint();
    btn.setAttribute("aria-label", label + " (" + hint + ")");
    btn.title = label + " · " + hint;
    btn.addEventListener("click", search.open);
    return btn;
  }

  function setupSearchShortcut(search) {
    document.addEventListener("keydown", function (e) {
      var t = e.target;
      var typing = t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName);
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) { e.preventDefault(); search.open(); return; }
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); search.open(); }
    });
  }

  // ---------- 术语表: 点击弹出释义 ----------
  var GLOSSARY = { byId: {}, matchers: [], ready: false, loading: null };

  // 正文自动匹配只用 data-aliases; 以下太泛的词即便写了别名也不自动链
  var GLOSSARY_ALIAS_BLOCK = {
    price: true, market: true, stock: true, bond: true, fund: true, risk: true,
    return: true, returns: true, data: true, model: true, train: true, training: true,
    trade: true, trading: true, cash: true, bank: true, rate: true, money: true,
    市场: true, 价格: true, 风险: true, 收益: true, 数据: true, 模型: true,
    交易: true, 资金: true, 投资: true, 资产: true, 公司: true, 银行: true,
    经济: true, 现金: true, 利率: true, 股票: true, 债券: true, 基金: true
  };

  function isShortAcronym(alias) {
    return /^[A-Z][A-Z0-9+/\-]{1,5}$/.test(alias) || /^[A-Z][a-z][A-Z]$/.test(alias);
  }

  function glossaryAliasOk(alias) {
    if (!alias) return false;
    var a = alias.trim();
    if (!a) return false;
    if (GLOSSARY_ALIAS_BLOCK[a.toLowerCase()]) return false;
    if (isShortAcronym(a)) return true;
    if (/^[a-zA-Z_]+$/.test(a) && a.length < 4) return false;
    if (/^[\u4e00-\u9fff]+$/.test(a) && a.length < 3) return false;
    return true;
  }

  function glossaryBasePath() {
    var path = location.pathname || "";
    if (/\/docs\/finance-book\//.test(path) || /\/finance-book\//.test(path)) return "glossary.html";
    if (/chapter-\d+\.html$/.test(path) || /glossary\.html$/.test(path) || /index\.html$/.test(path)) {
      return "glossary.html";
    }
    return "glossary.html";
  }

  function parseGlossaryItem(li) {
    if (!li.id) return null;
    var strong = li.querySelector("strong");
    var title = strong ? strong.textContent.replace(/\s+/g, " ").trim() : li.id;
    var link = li.querySelector("a[href]");
    var href = link ? link.getAttribute("href") : ("glossary.html#" + li.id);
    // 兼容两种术语表结构:
    // 1) <strong>术语</strong> — 释义。<a href="chapter-xx.html">→ 第 X 章</a>
    // 2) <strong>术语</strong><p>释义。</p>
    var clone = li.cloneNode(true);
    [].slice.call(clone.querySelectorAll("a")).forEach(function (a) { a.remove(); });
    var def = "";
    var raw = (clone.textContent || "").replace(/\s+/g, " ").trim();
    var dash = raw.indexOf("—");
    if (dash !== -1) {
      def = raw.slice(dash + 1).trim();
    } else {
      var p = clone.querySelector("p");
      if (p) {
        def = (p.textContent || "").replace(/\s+/g, " ").trim();
      } else {
        var st = clone.querySelector("strong");
        if (st) st.remove();
        def = (clone.textContent || "").replace(/\s+/g, " ").replace(/^[:：\-\s]+/, "").trim();
      }
    }
    var aliases = (li.getAttribute("data-aliases") || "").split(",").map(function (s) {
      return s.trim();
    }).filter(glossaryAliasOk);
    var seen = {};
    aliases = aliases.filter(function (a) {
      var k = a.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
    return { id: li.id, title: title, def: def, href: href, aliases: aliases };
  }

  function isAsciiAlias(alias) {
    return /^[\x20-\x7e]+$/.test(alias);
  }

  function aliasRegex(alias) {
    var escaped = escapeRegExp(alias);
    var flags = isShortAcronym(alias) ? "g" : "gi";
    if (/^[A-Za-z_][\w.+\-/]*$/.test(alias)) {
      return new RegExp("\\b" + escaped + "_?\\b", flags);
    }
    if (isAsciiAlias(alias) && /^[A-Za-z0-9]/.test(alias) && /[A-Za-z0-9]$/.test(alias)) {
      return new RegExp("\\b" + escaped + "\\b", flags);
    }
    return new RegExp(escaped, flags);
  }

  function loadGlossary() {
    if (GLOSSARY.ready) return Promise.resolve(GLOSSARY);
    if (GLOSSARY.loading) return GLOSSARY.loading;
    GLOSSARY.loading = fetch(glossaryBasePath())
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (html) {
        if (!html) {
          GLOSSARY.ready = true;
          return GLOSSARY;
        }
        var doc = new DOMParser().parseFromString(html, "text/html");
        var items = [].slice.call(doc.querySelectorAll(".glossary li[id], .glossary-list li[id]"));
        GLOSSARY.byId = {};
        GLOSSARY.matchers = [];
        items.forEach(function (li) {
          var entry = parseGlossaryItem(li);
          if (!entry) return;
          GLOSSARY.byId[entry.id] = entry;
          entry.aliases.forEach(function (alias) {
            if (!glossaryAliasOk(alias)) return;
            GLOSSARY.matchers.push({ id: entry.id, alias: alias, regex: aliasRegex(alias) });
          });
        });
        GLOSSARY.matchers.sort(function (a, b) { return b.alias.length - a.alias.length; });
        GLOSSARY.ready = true;
        return GLOSSARY;
      })
      .catch(function () {
        GLOSSARY.ready = true;
        return GLOSSARY;
      });
    return GLOSSARY.loading;
  }

  function glossaryShouldSkip(node) {
    var p = node;
    while (p) {
      if (!p.tagName) { p = p.parentElement; continue; }
      var tag = p.tagName.toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "SVG" || tag === "TEXTAREA" ||
          tag === "INPUT" || tag === "CODE" || tag === "KBD" || tag === "SAMP" ||
          tag === "PRE" || tag === "MARK" || tag === "A" || tag === "SUMMARY" ||
          tag === "BUTTON") return true;
      if (/^H[1-6]$/.test(tag)) return true;
      if (p.hasAttribute && p.hasAttribute("data-lab")) return true;
      if (p.classList) {
        if (p.classList.contains("chapter__eyebrow") || p.classList.contains("glossary-popover") ||
            p.classList.contains("glossary") || p.classList.contains("glossary-list") ||
            p.classList.contains("code-walk__code") || p.classList.contains("code-walk") ||
            p.classList.contains("code-block") || p.classList.contains("diagram") ||
            p.classList.contains("mathblock") || p.classList.contains("flab") ||
            p.classList.contains("lab--no-glossary") || p.classList.contains("term--glossary")) return true;
      }
      if (p.classList && p.classList.contains("chapter__inner")) return false;
      p = p.parentElement;
    }
    return true;
  }

  function isCJK(ch) {
    return !!ch && ch >= "\u4e00" && ch <= "\u9fff";
  }

  function findGlossaryMatches(text) {
    var all = [];
    GLOSSARY.matchers.forEach(function (matcher) {
      var re = matcher.regex;
      re.lastIndex = 0;
      var m;
      while ((m = re.exec(text)) !== null) {
        var start = m.index, end = m.index + m[0].length;
        // 中文没有词边界: 若匹配串的汉字端紧邻另一个汉字, 说明它嵌在更长的词里, 跳过
        if (!(isCJK(m[0].charAt(0)) && isCJK(text.charAt(start - 1))) &&
            !(isCJK(m[0].charAt(m[0].length - 1)) && isCJK(text.charAt(end)))) {
          all.push({ start: start, end: end, id: matcher.id, text: m[0] });
        }
        if (m[0].length === 0) re.lastIndex++;
      }
    });
    all.sort(function (a, b) {
      if (a.start !== b.start) return a.start - b.start;
      return (b.end - b.start) - (a.end - a.start);
    });
    var picked = [];
    var lastEnd = 0;
    all.forEach(function (m) {
      if (m.start < lastEnd) return;
      picked.push(m);
      lastEnd = m.end;
    });
    return picked;
  }

  function wrapGlossaryTextNode(node) {
    var text = node.nodeValue;
    if (!text || !text.trim()) return;
    var matches = findGlossaryMatches(text);
    if (!matches.length) return;
    var frag = document.createDocumentFragment();
    var last = 0;
    matches.forEach(function (m) {
      if (m.start > last) frag.appendChild(document.createTextNode(text.slice(last, m.start)));
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "term--glossary";
      btn.textContent = text.slice(m.start, m.end);
      btn.setAttribute("data-glossary-id", m.id);
      btn.setAttribute("aria-label", "查看术语释义: " + text.slice(m.start, m.end));
      frag.appendChild(btn);
      last = m.end;
    });
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  function linkGlossaryInText(root) {
    if (!GLOSSARY.ready || !GLOSSARY.matchers.length) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) {
      if (!glossaryShouldSkip(walker.currentNode.parentElement)) nodes.push(walker.currentNode);
    }
    nodes.forEach(wrapGlossaryTextNode);
  }

  function findGlossaryForTermLabel(label) {
    var clean = String(label || "").replace(/\s+/g, " ").trim();
    var lower = clean.toLowerCase();
    if (!lower) return null;
    if (GLOSSARY_ALIAS_BLOCK[lower]) return null;
    var baseClean = clean.replace(/[（(].*?[)）]/g, "").trim();
    var baseLower = baseClean.toLowerCase();
    if (baseLower && GLOSSARY_ALIAS_BLOCK[baseLower] && clean === baseClean) return null;
    var best = null;
    var bestScore = 0;
    Object.keys(GLOSSARY.byId).forEach(function (id) {
      var e = GLOSSARY.byId[id];
      var score = 0;
      var titleLower = e.title.toLowerCase();
      var baseTitle = titleLower.replace(/[（(].*?[)）]/g, "").trim();
      var idName = id.replace(/^g-/, "").toLowerCase();
      if (lower === titleLower || lower === baseTitle || lower === idName) {
        score = 100 + lower.length;
      }
      e.aliases.forEach(function (a) {
        var al = a.toLowerCase();
        if (lower === al || (baseLower && baseLower === al)) {
          score = Math.max(score, 100 + al.length);
        } else if (isAsciiAlias(a)) {
          var re = aliasRegex(a);
          re.lastIndex = 0;
          if (re.test(clean)) score = Math.max(score, al.length);
        } else if (lower.indexOf(al) !== -1) {
          score = Math.max(score, al.length);
        }
      });
      if (baseTitle.length >= 3 && !isAsciiAlias(baseTitle) && lower.indexOf(baseTitle) !== -1) {
        score = Math.max(score, baseTitle.length);
      }
      if (score > bestScore) { bestScore = score; best = e; }
    });
    var minScore = (/[\u4e00-\u9fff]/.test(clean) || isShortAcronym(clean)) ? 2 : 3;
    return bestScore >= minScore ? best : null;
  }

  function enhanceManualTerms(root) {
    [].slice.call(root.querySelectorAll("span.term")).forEach(function (span) {
      if (span.classList.contains("term--glossary")) return;
      if (glossaryShouldSkip(span)) return;
      var entry = findGlossaryForTermLabel(span.textContent);
      if (!entry) return;
      span.classList.add("term--glossary");
      span.setAttribute("data-glossary-id", entry.id);
      span.setAttribute("tabindex", "0");
      span.setAttribute("role", "button");
      span.setAttribute("aria-label", "查看术语释义: " + span.textContent.replace(/\s+/g, " ").trim());
    });
    // 兼容显式指向 glossary.html#id 的 .term-link 链接
    [].slice.call(root.querySelectorAll('a.term-link[href*="glossary.html#"]')).forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var hashIdx = href.indexOf("#");
      if (hashIdx < 0) return;
      var rawId = href.slice(hashIdx + 1);
      var id = rawId;
      try { id = decodeURIComponent(rawId); } catch (e) { /* keep raw */ }
      if (!GLOSSARY.byId[id]) return;
      a.classList.add("term--glossary");
      a.setAttribute("data-glossary-id", id);
    });
  }

  function createGlossaryPopover() {
    var backdrop = el("div", "glossary-backdrop");
    backdrop.hidden = true;
    var pop = el("div", "glossary-popover is-below");
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "false");
    pop.innerHTML =
      '<div class="glossary-popover__arrow"></div>' +
      '<div class="glossary-popover__inner">' +
      '  <p class="glossary-popover__title" data-glossary-title></p>' +
      '  <p class="glossary-popover__body" data-glossary-body></p>' +
      '  <div class="glossary-popover__foot">' +
      '    <a class="glossary-popover__link" data-glossary-link href="glossary.html">术语表</a>' +
      '    <span class="glossary-popover__hint">Esc 关闭</span>' +
      "  </div>" +
      "</div>";
    document.body.appendChild(backdrop);
    document.body.appendChild(pop);

    var activeTrigger = null;
    var dismissGuard = 0;

    function armDismissGuard() {
      dismissGuard = Date.now() + 450;
    }

    function shouldIgnoreDismiss() {
      return Date.now() < dismissGuard;
    }

    function close() {
      backdrop.hidden = true;
      pop.hidden = true;
      if (activeTrigger) activeTrigger.classList.remove("is-active");
      activeTrigger = null;
    }

    function positionNear(trigger) {
      var rect = trigger.getBoundingClientRect();
      var margin = 10;
      var popRect = pop.getBoundingClientRect();
      var top = rect.bottom + margin;
      var placeBelow = true;
      if (top + popRect.height > window.innerHeight - margin) {
        top = rect.top - popRect.height - margin;
        placeBelow = false;
      }
      if (top < margin) top = margin;
      var left = rect.left + rect.width / 2 - popRect.width / 2;
      left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));
      pop.style.top = top + "px";
      pop.style.left = left + "px";
      pop.classList.toggle("is-below", placeBelow);
      pop.classList.toggle("is-above", !placeBelow);
      var arrowX = rect.left + rect.width / 2 - left - 5;
      arrowX = Math.max(12, Math.min(arrowX, popRect.width - 20));
      pop.style.setProperty("--arrow-x", arrowX + "px");
    }

    function open(trigger, entry) {
      if (activeTrigger === trigger) { close(); return; }
      if (activeTrigger) activeTrigger.classList.remove("is-active");
      activeTrigger = trigger;
      activeTrigger.classList.add("is-active");
      pop.querySelector("[data-glossary-title]").textContent = entry.title;
      pop.querySelector("[data-glossary-body]").textContent = entry.def || "详见术语表。";
      var link = pop.querySelector("[data-glossary-link]");
      link.href = entry.href || ("glossary.html#" + entry.id);
      link.textContent = entry.href && entry.href.indexOf("glossary") === 0 ? "术语表 →" : "详解章节 →";
      armDismissGuard();
      backdrop.hidden = false;
      pop.hidden = false;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { positionNear(trigger); });
      });
    }

    function onBackdropDismiss(e) {
      if (shouldIgnoreDismiss()) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      close();
    }

    backdrop.addEventListener("click", onBackdropDismiss);
    backdrop.addEventListener("touchend", onBackdropDismiss);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !pop.hidden) { e.preventDefault(); close(); }
    });
    window.addEventListener("resize", function () {
      if (!pop.hidden && activeTrigger) positionNear(activeTrigger);
    });
    window.addEventListener("scroll", function () {
      if (!pop.hidden && activeTrigger) positionNear(activeTrigger);
    }, true);

    return {
      open: open,
      close: close,
      handleClick: function (e) {
        if (Date.now() - glossaryTouchAt < 600) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        var t = e.target.closest(".term--glossary,[data-glossary-id]");
        if (!t || !t.getAttribute("data-glossary-id")) return;
        e.preventDefault();
        e.stopPropagation();
        var entry = GLOSSARY.byId[t.getAttribute("data-glossary-id")];
        if (entry) open(t, entry);
      },
      handlePointerUp: function (e) {
        if (e.pointerType === "mouse") return;
        var t = e.target.closest(".term--glossary,[data-glossary-id]");
        if (!t || !t.getAttribute("data-glossary-id")) return;
        e.preventDefault();
        e.stopPropagation();
        glossaryTouchAt = Date.now();
        var entry = GLOSSARY.byId[t.getAttribute("data-glossary-id")];
        if (entry) open(t, entry);
      },
      handleKeydown: function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        var t = e.target.closest(".term--glossary,[data-glossary-id]");
        if (!t) return;
        e.preventDefault();
        t.click();
      }
    };
  }

  var glossaryPopover = null;
  var glossaryTouchAt = 0;

  function setupGlossary(root) {
    if (!root || /glossary\.html$/.test(location.pathname)) return;
    enhanceManualTerms(root);
    linkGlossaryInText(root);
    if (!glossaryPopover) glossaryPopover = createGlossaryPopover();
    root.addEventListener("click", glossaryPopover.handleClick);
    root.addEventListener("pointerup", glossaryPopover.handlePointerUp);
    root.addEventListener("keydown", glossaryPopover.handleKeydown);
  }

  // 跨页跳转到 #锚点: id 是 JS 运行期才赋的, 浏览器原生跳转可能失效, 这里补一次带偏移的滚动
  function handleInitialHash() {
    if (!window.location.hash) return;
    var id;
    try { id = decodeURIComponent(window.location.hash.slice(1)); } catch (e) { id = window.location.hash.slice(1); }
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { scrollToSectionTarget(target, false); });
    });
  }

  // 章内 #锚点 / 同页 xref: 与右侧本章目录、搜索跳转共用停靠位置
  function setupInPageHashLinks(root) {
    if (!root) return;
    root.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href*='#']");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      if (a.classList.contains("term--glossary") && a.getAttribute("data-glossary-id")) return;
      var href = a.getAttribute("href") || "";
      if (!href || href.indexOf("#") < 0) return;
      var hashIdx = href.indexOf("#");
      var file = hashIdx > 0 ? href.slice(0, hashIdx) : "";
      var hash = href.slice(hashIdx + 1);
      if (!hash) return;
      if (file && file !== pageBaseName()) return;
      var id = hash;
      try { id = decodeURIComponent(hash); } catch (err) { /* keep raw */ }
      var target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      scrollToSectionTarget(target, true);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", location.pathname + location.search + "#" + hash);
      }
    });
  }

  // ---------- 封面: 继续阅读 ----------
  function setupCover() {
    setupReveal();
    var last = store.get(STORAGE_LAST);
    var btn = document.querySelector("[data-continue]");
    if (!btn) return;
    var found = null;
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (CHAPTERS[i].file === last) { found = CHAPTERS[i]; break; }
    }
    if (found) {
      btn.href = found.file;
      btn.textContent = "继续阅读 · 第 " + found.num + " 章";
      btn.removeAttribute("hidden");
    } else {
      btn.href = CHAPTERS[0].file;
      btn.textContent = "从头开始读 →";
      btn.removeAttribute("hidden");
    }
  }

  function init() {
    var search = createSearch();
    setupSearchShortcut(search);
    var idx = chapterIndex();
    setupVimNavigation(idx);

    if (document.body.hasAttribute("data-cover")) {
      setupCover();
      return;
    }
    var hasChapterBody = !!document.querySelector(".chapter .chapter__inner");
    if ((idx < 0 || idx >= CHAPTERS.length) && !hasChapterBody) {
      setupReveal();
      return;
    }
    var isChapter = idx >= 0 && idx < CHAPTERS.length;
    var toc = buildToc(idx);
    var refs = buildHeader(idx, toc, search);
    buildDesktopLayout(idx);
    if (isChapter) {
      buildPrevNext(idx);
    }
    setupProgress(refs);
    setupReveal();
    var chapterInner = document.querySelector(".chapter__inner");
    if (chapterInner) {
      setupCodeBlocks(chapterInner);
    }
    var hlTerm = getHighlightParam(location.search);
    if (hlTerm) applyHighlightToInner(hlTerm);
    handleInitialHash();
    if (hlTerm && !window.location.hash) {
      var firstHl = document.querySelector(".chapter__inner mark.hl-query");
      if (firstHl) scrollToSectionTarget(firstHl, false);
    }
    if (chapterInner) {
      setupHighlightDismiss(chapterInner);
      setupInPageHashLinks(chapterInner);
    }
    loadGlossary().then(function () {
      var inner = document.querySelector(".chapter__inner");
      if (inner) setupGlossary(inner);
    });
    if (isChapter) store.set(STORAGE_LAST, CHAPTERS[idx].file);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
