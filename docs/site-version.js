/* One source for every current-release version label printed on the site.
   Keep VERSION equal to compiler/package.json and docs/built-data.js.
   Pages mark labels with data-velith-version:
     (none) or "full" -> v0.82.0
     "slash"           -> / v0.82.0
     "short"           -> v0.82
     "bare"            -> 0.82.0
     "site"            -> v0.78.2 (the v0.78.2 frontage release)
   The static HTML holds the same text as a no-JS fallback; this script
   rewrites every marked label from VERSION and SITE_RELEASE at load. */
(function () {
  "use strict";
  var VERSION = "0.82.0";
  var SITE_RELEASE = "0.78.2";
  window.VELITH_SITE_VERSION = { version: VERSION, site: SITE_RELEASE };
  function valueFor(el) {
    var mode = el.getAttribute("data-velith-version") || "full";
    if (mode === "site") return "v" + SITE_RELEASE;
    if (mode === "short") return "v" + VERSION.replace(/\.(\d+)$/, "");
    if (mode === "bare") return VERSION;
    if (mode === "slash") return "/ v" + VERSION;
    return "v" + VERSION;
  }
  function fill() {
    var nodes = document.querySelectorAll("[data-velith-version]");
    for (var i = 0; i < nodes.length; i++) nodes[i].textContent = valueFor(nodes[i]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill);
  else fill();
})();
