/* Primer theme bridge.
 * Keeps Primer's data-color-mode and theme attributes in sync with the
 * existing data-theme switch in velith.js, and gives static pages without
 * velith.js a working light/dark switch. No dependencies, no build step.
 */
(function () {
  "use strict";
  var el = document.documentElement;
  var btn = document.getElementById("themeBtn");
  var txt = document.getElementById("themeTxt");

  function current() {
    return el.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function sync() {
    var t = current();
    el.setAttribute("data-color-mode", t);
    el.setAttribute("data-dark-theme", "dark");
    el.setAttribute("data-light-theme", "light");
    el.style.colorScheme = t;
    if (txt) txt.textContent = t === "dark" ? "Dark" : "Light";
    if (btn) btn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
  }

  new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ["data-theme"] });

  if (!window.Velith && btn) {
    btn.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      el.setAttribute("data-theme", next);
      el.setAttribute("data-color-mode", next);
      el.setAttribute("data-dark-theme", "dark");
      el.setAttribute("data-light-theme", "light");
      el.style.colorScheme = next;
      try { localStorage.setItem("velith-theme", next); } catch (e) {}
      sync();
    });
  }
  sync();
})();
