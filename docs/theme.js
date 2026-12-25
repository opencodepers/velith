/* VELITH theme loader and switcher.
 * Synchronous, loaded in <head> before CSS so a page never flashes the wrong theme.
 * Three token themes share the same token names:
 *   dark (the original look), light, high-contrast.
 * Choice is saved in localStorage["velith-theme"]. On a first visit the page
 * honours prefers-contrast: more (high-contrast) and prefers-color-scheme: light.
 * A theme change only swaps <html data-theme="...">; CSS does the rest.
 */
(function () {
  "use strict";
  var KEY = "velith-theme";
  var THEMES = ["dark", "light", "high-contrast"];
  var META = { dark: "#08090B", light: "#ECEEF2", "high-contrast": "#000000" };
  var LABEL = { dark: "Dark", light: "Light", "high-contrast": "High contrast" };
  var root = document.documentElement;

  function valid(t) { return THEMES.indexOf(t) !== -1; }
  function stored() {
    try { var t = localStorage.getItem(KEY); return valid(t) ? t : null; } catch (e) { return null; }
  }
  function preferred() {
    try { if (window.matchMedia && window.matchMedia("(prefers-contrast: more)").matches) return "high-contrast"; } catch (e) {}
    try { if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) return "light"; } catch (e) {}
    return "dark";
  }
  function get() {
    var t = root.getAttribute("data-theme");
    return valid(t) ? t : (stored() || preferred());
  }
  function syncControls(t) {
    var sels = document.querySelectorAll("[data-theme-select]");
    for (var i = 0; i < sels.length; i++) sels[i].value = t;
    var btns = document.querySelectorAll("[data-theme-set]");
    for (var j = 0; j < btns.length; j++) {
      btns[j].setAttribute("aria-pressed", btns[j].getAttribute("data-theme-set") === t ? "true" : "false");
    }
    var txt = document.getElementById("themeTxt");
    if (txt) txt.textContent = LABEL[t];
    var btn = document.getElementById("themeBtn");
    if (btn && btn.hasAttribute("data-theme-cycle")) btn.setAttribute("aria-label", "Theme: " + LABEL[t] + ". Switch theme");
  }
  function apply(t, persist) {
    t = valid(t) ? t : "dark";
    root.setAttribute("data-theme", t);
    root.setAttribute("data-dark-theme", "dark");
    root.setAttribute("data-light-theme", "light");
    root.setAttribute("data-color-mode", t === "light" ? "light" : "dark");
    root.style.colorScheme = t === "light" ? "light" : "dark";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", META[t]);
    if (persist) { try { localStorage.setItem(KEY, t); } catch (e) {} }
    syncControls(t);
    try { window.dispatchEvent(new CustomEvent("velith-theme-change", { detail: { theme: t } })); } catch (e) {}
  }
  function set(t) { apply(valid(t) ? t : "dark", true); }

  /* Apply before first paint. */
  apply(stored() || preferred(), false);

  document.addEventListener("change", function (e) {
    var el = e.target;
    if (el && el.matches && el.matches("[data-theme-select]")) set(el.value);
  });
  document.addEventListener("click", function (e) {
    var el = e.target && e.target.closest ? e.target.closest("[data-theme-set]") : null;
    if (el) { set(el.getAttribute("data-theme-set")); return; }
    var legacy = e.target && e.target.closest ? e.target.closest("#themeBtn") : null;
    if (legacy && !legacy.hasAttribute("data-theme-cycle")) {
      var cur = get();
      set(THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length]);
    }
  });
  /* Follow system preference changes only while the visitor has no saved choice. */
  function onPref() { if (!stored()) apply(preferred(), false); }
  try {
    if (window.matchMedia) {
      var mqC = window.matchMedia("(prefers-contrast: more)");
      var mqS = window.matchMedia("(prefers-color-scheme: light)");
      if (mqC.addEventListener) mqC.addEventListener("change", onPref);
      if (mqS.addEventListener) mqS.addEventListener("change", onPref);
    }
  } catch (e) {}
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) apply(valid(e.newValue) ? e.newValue : preferred(), false);
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { syncControls(get()); });
  } else { syncControls(get()); }

  window.VelithTheme = {
    KEY: KEY, THEMES: THEMES, LABEL: LABEL,
    get: get, set: set, apply: apply, preferred: preferred, stored: stored,
    cycle: function () { var c = get(); set(THEMES[(THEMES.indexOf(c) + 1) % THEMES.length]); }
  };
})();
