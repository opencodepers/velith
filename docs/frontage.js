/* Velith frontage: motion with meaning for the public site.
 * - text reveals on scroll ([data-reveal]); no-JS and reduced-motion stay visible
 * - reading progress on pages that set data-progress on <body>
 * - short page-in/out transition on same-origin links
 * - gateRaf(root): pauses a Velith rAF loop while root is off screen and
 *   removes the hidden duration from the clock, so phone batteries rest.
 */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function armReveals() {
    if (reduce || !("IntersectionObserver" in window)) return;
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length) return;
    root.classList.add("rv-armed");
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("rv-in");
          io.unobserve(entries[i].target);
        }
      }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
  }

  function addProgress() {
    if (!document.body || !document.body.hasAttribute("data-progress")) return;
    var wrap = document.createElement("div");
    wrap.className = "read-progress";
    wrap.setAttribute("aria-hidden", "true");
    var bar = document.createElement("i");
    wrap.appendChild(bar);
    document.body.appendChild(wrap);
    var queued = false;
    function paint() {
      queued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    window.addEventListener("scroll", function () {
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
    window.addEventListener("resize", paint, { passive: true });
    paint();
  }

  function addPageTransition() {
    if (reduce) return;
    document.addEventListener("click", function (ev) {
      if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!a) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || a.target === "_blank" || a.hasAttribute("download")) return;
      if (a.origin !== window.location.origin) return;
      if (/\.[a-z0-9]+(?:$|[?#])/i.test(a.pathname) && !/\.html$/i.test(a.pathname) && !/\/$/.test(a.pathname) && a.pathname.indexOf(".") > 0) return;
      ev.preventDefault();
      var url = a.href;
      root.classList.add("leaving");
      setTimeout(function () { window.location.href = url; }, 140);
    });
    window.addEventListener("pageshow", function () { root.classList.remove("leaving"); });
  }

  /* Gate a Velith requestAnimationFrame loop on the visibility of root.
   * While hidden no frame is requested and the pending callback waits.
   * On return, timestamps are shifted by the hidden time so fixed-step
   * clocks resume from where they stopped instead of jumping ahead. */
  function gateRaf(observerRoot) {
    var visible = true;
    var pending = null;
    var rafId = 0;
    var offset = 0;
    var hiddenAt = 0;
    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
    function schedule() {
      if (rafId || !visible || !pending) return;
      rafId = requestAnimationFrame(tick);
    }
    function tick(ts) {
      rafId = 0;
      if (!visible) return;
      var fn = pending;
      pending = null;
      if (fn) fn(ts - offset);
      schedule();
    }
    function setVisible(next) {
      if (next === visible) return;
      if (!next) {
        visible = false;
        hiddenAt = now();
        return;
      }
      offset += now() - hiddenAt;
      visible = true;
      schedule();
    }
    if ("IntersectionObserver" in window && observerRoot) {
      new IntersectionObserver(function (entries) {
        setVisible(entries[0].isIntersecting);
      }, { threshold: 0.01 }).observe(observerRoot);
    }
    return function raf(fn) {
      pending = fn;
      schedule();
      return rafId;
    };
  }

  window.Frontage = {
    reduce: reduce,
    gateRaf: gateRaf,
    pauseIfReduced: function (playButtonId) {
      if (!reduce) return;
      var b = document.getElementById(playButtonId || "st-play");
      if (b) b.click();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { armReveals(); addProgress(); addPageTransition(); });
  } else {
    armReveals(); addProgress(); addPageTransition();
  }
})();
