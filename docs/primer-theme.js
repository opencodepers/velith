/* Primer theme bridge. Legacy note: themeBtn pages and localStorage key "velith-theme" are now handled by theme.js.
 * theme.js owns the three-theme state and localStorage. This file only makes
 * sure Primer's data-color-mode and theme attributes track data-theme for
 * pages that still load Primer. No build step.
 */
(function () {
  "use strict";
  var el = document.documentElement;
  function sync() {
    var t = el.getAttribute("data-theme");
    if (t !== "dark" && t !== "light" && t !== "high-contrast") t = "dark";
    el.setAttribute("data-color-mode", t === "light" ? "light" : "dark");
    el.setAttribute("data-dark-theme", "dark");
    el.setAttribute("data-light-theme", "light");
    el.style.colorScheme = t === "light" ? "light" : "dark";
  }
  new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ["data-theme"] });
  sync();
})();
