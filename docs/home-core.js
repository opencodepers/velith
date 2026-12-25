/* Velith front page controller: syntax highlighting, real code window,
   architecture switcher, navigation, reveals, cursor, smooth scroll and
   the preserved Lab annex. No dependencies; Lenis is optional. */
(function () {
  "use strict";
  var doc = document;
  var root = doc.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var fine = false;
  try { fine = window.matchMedia("(pointer: fine)").matches; } catch (e) {}
  var DATA = (window.VELITH_HOME_CODE && window.VELITH_HOME_CODE.files) || {};

  var KW = "fn|let|var|if|else|while|for|in|return|match|struct|enum|import|as|proof|theorem|step|by|given|assume|intro|reduce|using|true|false|pub|const|mut|break|continue|loop|where|forall|exists|export|type|trait|impl|test|about";
  var BI = "print|len|str|from_int|to_string|parse_int|parse_int_or|push|pop|map|filter|fold|join|assert|unwrap|expect|panic|hash|eq|sort|sort_by|contains|insert|keys|values";
  var TYPES = "Nat|Int|Float|Bool|String|Unit|List|Map|Set|Result|Option|tuple";
  var reKw = new RegExp("^(?:" + KW + ")$");
  var reBi = new RegExp("^(?:" + BI + ")$");
  var reTy = new RegExp("^(?:" + TYPES + ")$");

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function hlLine(line) {
    var out = "";
    var re = /("(?:\\.|[^"\\])*")|(\/\/.*$)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([^\sA-Za-z0-9_"]+)/g;
    var m;
    while ((m = re.exec(line))) {
      var tok = m[0];
      if (m[1]) { out += '<span class="tok-str">' + esc(tok) + "</span>"; continue; }
      if (m[2]) { out += '<span class="tok-cm">' + esc(tok) + "</span>"; continue; }
      if (m[3]) { out += '<span class="tok-num">' + esc(tok) + "</span>"; continue; }
      if (m[4]) {
        var rest = line.slice(re.lastIndex);
        var cls = "";
        if (reKw.test(tok)) cls = "tok-kw";
        else if (reBi.test(tok)) cls = "tok-bi";
        else if (reTy.test(tok) || /^[A-Z]/.test(tok)) cls = "tok-type";
        else if (/^\s*\(/.test(rest)) cls = "tok-fn";
        out += cls ? '<span class="' + cls + '">' + esc(tok) + "</span>" : esc(tok);
        continue;
      }
      out += esc(tok);
    }
    return out;
  }

  function hl(src) {
    return String(src).replace(/\r\n?/g, "\n").split("\n").map(hlLine).join("\n");
  }

  function copyText(text, btn, doneText, restoreText) {
    function done(ok) {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = ok ? (doneText || "Copied") : "Press Ctrl+C";
      btn.setAttribute("aria-live", "polite");
      setTimeout(function () { btn.textContent = restoreText || old; }, 1500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      try {
        var ta = doc.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        doc.body.appendChild(ta); ta.select(); var ok = doc.execCommand("copy"); doc.body.removeChild(ta); done(ok);
      } catch (e) { done(false); }
    }
  }

  var smooth = null;
  if (!reduce && typeof window.Lenis === "function") {
    try {
      smooth = new window.Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
      window.__velLenis = smooth;
      var raf = function (t) { smooth.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { smooth = null; }
  }

  function scrollToEl(el) {
    if (!el) return;
    if (smooth) smooth.scrollTo(el, { offset: el.id === "top" ? 0 : -56, duration: 1.25 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  /* ---------- Code window (real repository files) ---------- */
  function lineList(el, source) {
    if (!el) return;
    var lines = String(source).replace(/\r\n?/g, "\n").split("\n");
    var html = "";
    for (var i = 0; i < lines.length; i++) {
      if (i === lines.length - 1 && lines[i] === "") break;
      html += '<li class="code-ln" style="--i:' + i + '"><span class="no" aria-hidden="true">' + (i + 1) + '</span><span class="tx">' + hlLine(lines[i]) + "</span></li>";
    }
    el.innerHTML = html;
  }

  var codeWin = doc.getElementById("codeWin");
  var codeLines = doc.getElementById("codeLines");
  var codeFile = doc.getElementById("codeFile");
  var codeSource = doc.getElementById("codeSource");
  var codeCopy = doc.getElementById("codeCopy");
  var codeRun = doc.getElementById("codeRun");
  var codeTabs = Array.prototype.slice.call(doc.querySelectorAll("[data-code-tab]"));
  var codeScroll = doc.getElementById("codeScroll");
  var codeAnnounce = doc.getElementById("codeAnnounce");
  var currentCode = "catalog";

  function showCode(key, focusTab) {
    if (!DATA[key]) return;
    currentCode = key;
    codeTabs.forEach(function (t) {
      var on = t.getAttribute("data-code-tab") === key;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    lineList(codeLines, DATA[key].source);
    codeFile.textContent = DATA[key].path;
    codeSource.href = "https://github.com/opencodepers/velith/blob/main/" + DATA[key].path;
    codeWin.setAttribute("aria-labelledby", "tab-" + key);
    codeWin.classList.add("revealed");
    if (codeScroll) codeScroll.scrollTop = 0;
    if (codeAnnounce) codeAnnounce.textContent = "Showing " + DATA[key].path + ", " + DATA[key].lines + " lines.";
  }

  if (codeWin && codeLines) {
    showCode("catalog", false);
    codeTabs.forEach(function (t, idx) {
      t.addEventListener("click", function () { showCode(t.getAttribute("data-code-tab"), false); });
      t.addEventListener("keydown", function (ev) {
        var n = -1;
        if (ev.key === "ArrowRight") n = (idx + 1) % codeTabs.length;
        else if (ev.key === "ArrowLeft") n = (idx - 1 + codeTabs.length) % codeTabs.length;
        else if (ev.key === "Home") n = 0;
        else if (ev.key === "End") n = codeTabs.length - 1;
        if (n >= 0) { ev.preventDefault(); showCode(codeTabs[n].getAttribute("data-code-tab"), true); }
      });
    });
    if (codeCopy) codeCopy.addEventListener("click", function () { copyText(DATA[currentCode].source, codeCopy, "Copied", "Copy"); });
    if (codeRun) codeRun.addEventListener("click", function () {
      if (window.VelithHomePG) window.VelithHomePG.loadExample(currentCode, true);
      scrollToEl(doc.getElementById("playground"));
    });
  }

  /* ---------- First program card ---------- */
  var startCode = doc.getElementById("startCode");
  if (startCode && DATA.hello) lineList(startCode, DATA.hello.source);
  var startCopy = doc.getElementById("startCopy");
  if (startCopy && DATA.hello) startCopy.addEventListener("click", function () { copyText(DATA.hello.source, startCopy, "Copied", "Copy"); });
  var startRun = doc.getElementById("startRun");
  if (startRun) startRun.addEventListener("click", function () {
    if (window.VelithHomePG) window.VelithHomePG.loadExample("hello", true);
    scrollToEl(doc.getElementById("playground"));
  });

  /* ---------- Architecture switcher ---------- */
  var ARCH = {
    compiler: { nodes: ["source", "parser", "types", "ir", "c", "wasm"], flows: ["a-source", "a-parse", "a-types", "a-ir-c", "a-ir-wasm"] },
    types: { nodes: ["types", "ir"], flows: ["a-types", "a-ir-c", "a-ir-wasm"] },
    c: { nodes: ["c", "runtime"], flows: ["a-ir-c", "a-c-runtime"] },
    wasm: { nodes: ["wasm", "runtime"], flows: ["a-ir-wasm", "a-wasm-runtime"] },
    memory: { nodes: ["runtime"], flows: ["a-c-runtime", "a-wasm-runtime"] },
    proof: { nodes: ["proof", "types"], flows: ["a-proof"] }
  };
  var archTabs = Array.prototype.slice.call(doc.querySelectorAll("[data-arch]"));
  var archPanels = Array.prototype.slice.call(doc.querySelectorAll("[data-panel]"));
  var archNodes = Array.prototype.slice.call(doc.querySelectorAll(".arch-svg [data-node]"));
  var archFlows = Array.prototype.slice.call(doc.querySelectorAll(".arch-svg [data-flow]"));
  function setArch(key) {
    var conf = ARCH[key];
    if (!conf) return;
    archTabs.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-arch") === key ? "true" : "false"); });
    archPanels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== key; });
    archNodes.forEach(function (n) { n.classList.toggle("on", conf.nodes.indexOf(n.getAttribute("data-node")) >= 0); });
    archFlows.forEach(function (f) { f.classList.toggle("on", conf.flows.indexOf(f.getAttribute("data-flow")) >= 0); });
  }
  if (archTabs.length) {
    archTabs.forEach(function (b) { b.addEventListener("click", function () { setArch(b.getAttribute("data-arch")); }); });
    setArch("compiler");
  }

  /* ---------- Copy buttons for commands ---------- */
  Array.prototype.forEach.call(doc.querySelectorAll(".cmd .copy"), function (btn) {
    btn.addEventListener("click", function () {
      var code = btn.parentNode.querySelector("code");
      if (code) copyText(code.textContent, btn, "Copied", "Copy");
    });
  });

  /* ---------- Header, mobile menu, anchors ---------- */
  var head = doc.getElementById("siteHead");
  var bar = doc.getElementById("scrollBar");
  var menuBtn = doc.getElementById("menuBtn");
  var menu = doc.getElementById("mobileMenu");
  var menuClose = doc.getElementById("menuClose");
  function paintScroll() {
    var max = root.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (bar) bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    if (head) head.classList.toggle("is-stuck", window.scrollY > 24);
  }
  var queued = false;
  window.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; paintScroll(); });
  }, { passive: true });
  window.addEventListener("resize", paintScroll, { passive: true });
  paintScroll();

  var menuMain = doc.getElementById("main");
  var menuFooter = doc.querySelector("footer");
  function setMenuInert(on) {
    [menuMain, menuFooter, head].forEach(function (el) {
      if (!el) return;
      if (on) el.setAttribute("inert", "");
      else el.removeAttribute("inert");
    });
  }
  function menuItems() {
    return Array.prototype.filter.call(menu.querySelectorAll('a[href],button:not([disabled])'), function (el) {
      return getComputedStyle(el).visibility !== "hidden" && el.getClientRects().length > 0;
    });
  }
  function openMenu(open) {
    if (!menu || !menuBtn) return;
    menu.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    doc.body.classList.toggle("no-scroll", open);
    if (smooth) { if (open) smooth.stop(); else smooth.start(); }
    if (open) {
      setMenuInert(true);
      requestAnimationFrame(function () { if (menu.classList.contains("open") && menuClose) menuClose.focus(); });
    } else {
      setMenuInert(false);
      menuBtn.focus();
    }
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () { openMenu(!menu.classList.contains("open")); });
    if (menuClose) menuClose.addEventListener("click", function () { openMenu(false); });
    Array.prototype.forEach.call(menu.querySelectorAll("a"), function (a) { a.addEventListener("click", function () { openMenu(false); }); });
    doc.addEventListener("keydown", function (ev) {
      if (!menu.classList.contains("open")) return;
      if (ev.key === "Escape") { openMenu(false); return; }
      if (ev.key !== "Tab") return;
      var items = menuItems();
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      var inside = menu.contains(document.activeElement);
      if (ev.shiftKey && (document.activeElement === first || !inside)) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && (document.activeElement === last || !inside)) { ev.preventDefault(); first.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 820 && menu.classList.contains("open")) openMenu(false); }, { passive: true });
  }

  Array.prototype.forEach.call(doc.querySelectorAll('a[href^="#"]'), function (a) {
    a.addEventListener("click", function (ev) {
      var id = a.getAttribute("href").slice(1);
      var target = id ? doc.getElementById(id) : null;
      if (!target) return;
      ev.preventDefault();
      if (menu && menu.classList.contains("open")) {
        if (menuBtn) menuBtn.focus();
        openMenu(false);
      }
      if (id === "playground") { /* the playground is a section id, keep normal scroll */ }
      try { history.pushState(null, "", "#" + id); } catch (e) {}
      scrollToEl(target);
    });
  });

  /* ---------- Reveals and active nav ---------- */
  var rvs = Array.prototype.slice.call(doc.querySelectorAll(".rv"));
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -7% 0px", threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add("in"); });
  }
  if (codeWin && "IntersectionObserver" in window) {
    var ioCode = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { codeWin.classList.add("revealed"); ioCode.unobserve(codeWin); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
    ioCode.observe(codeWin);
  }

  var navLinks = Array.prototype.slice.call(doc.querySelectorAll(".nav-desktop a[data-nav]"));
  if ("IntersectionObserver" in window && navLinks.length) {
    var secMap = { philosophy: "philosophy", language: "language", ecosystem: "ecosystem" };
    var ioNav = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var mapped = secMap[en.target.id] || "";
        navLinks.forEach(function (a) {
          if (mapped && a.getAttribute("data-nav") === mapped) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-38% 0px -55% 0px", threshold: 0 });
    Array.prototype.forEach.call(doc.querySelectorAll("main > section[id]"), function (s) { ioNav.observe(s); });
  }

  /* ---------- Custom cursor with contextual states ---------- */
  if (fine && !reduce) {
    var dot = doc.getElementById("cursorDot");
    var ring = doc.getElementById("cursorRing");
    var label = doc.getElementById("cursorLabel");
    if (dot && ring) {
      var tx = -100, ty = -100, rx = -100, ry = -100, seen = false;
      root.classList.add("has-cursor");
      doc.addEventListener("mousemove", function (ev) {
        tx = ev.clientX; ty = ev.clientY;
        if (!seen) { seen = true; rx = tx; ry = ty; dot.style.opacity = "1"; ring.style.opacity = "1"; }
        dot.style.transform = "translate3d(" + tx + "px," + ty + "px,0)";
        var el = ev.target && ev.target.closest ? ev.target.closest("[data-cursor], a, button, summary, select") : null;
        if (el) {
          var word = el.getAttribute("data-cursor") || (el.tagName === "A" ? "Open" : (el.tagName === "BUTTON" || el.tagName === "SUMMARY" ? "Click" : ""));
          if (label) label.textContent = word || "";
          ring.classList.toggle("active", !!word);
          ring.classList.toggle("small", !word);
        } else {
          ring.classList.remove("active");
          ring.classList.toggle("small", !!(ev.target && ev.target.closest && ev.target.closest("input, textarea")));
          if (label) label.textContent = "";
        }
      }, { passive: true });
      doc.addEventListener("mouseleave", function () { dot.style.opacity = "0"; ring.style.opacity = "0"; ring.classList.remove("active"); });
      doc.addEventListener("mouseenter", function () { if (seen) { dot.style.opacity = "1"; ring.style.opacity = "1"; } });
      (function loop() {
        rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
        ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
        requestAnimationFrame(loop);
      })();
    }
  }

  /* ---------- Lab annex: open for hash links, then boot the Wasm demos ---------- */
  var LAB_NAMES = ["calculator", "interest", "rps", "guess", "text", "collatz", "stats", "shapes", "alloc", "ledger", "train"];
  var lab = doc.getElementById("lab");
  var hash = (location.hash || "").slice(1);
  if (lab && LAB_NAMES.indexOf(hash) >= 0) {
    lab.open = true;
    setTimeout(function () { lab.scrollIntoView({ block: "start" }); }, 60);
  }
  if (window.Velith && typeof window.Velith.boot === "function") {
    try { window.Velith.boot(); } catch (e) { /* the rest of the page still works without the Lab */ }
  }

  /* ---------- Staged studio clips: load and play only while on screen ---------- */
  var clips = Array.prototype.slice.call(doc.querySelectorAll(".stage-video[data-src]"));
  if (clips.length && !reduce) {
    var playClip = function (v) {
      if (!v.getAttribute("src")) v.setAttribute("src", v.getAttribute("data-src"));
      v.muted = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    };
    if ("IntersectionObserver" in window) {
      var ioClip = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) playClip(en.target); else en.target.pause(); });
      }, { rootMargin: "160px 0px" });
      clips.forEach(function (v) { ioClip.observe(v); });
    } else {
      clips.forEach(playClip);
    }
  }

  window.VelithHome = { hl: hl, hlLine: hlLine, lineList: lineList, copyText: copyText, scrollToEl: scrollToEl, reduce: reduce };
})();
