// Share-link checks for v0.82 (called by scripts/check_site.mjs).
// Covers one-file links, several-file links, invalid payloads that must fail
// gracefully, payloads over the size cap, studio scene links, and the wiring of
// the Share buttons, clipboard fallback fields and full-height keyboard-map box.
import { createRequire } from "node:module";

export function runShareChecks(ok, fs, path, docs) {
  const require = createRequire(import.meta.url);
  const share = require(path.resolve(docs, "share-link.js"));
  ok(share.MAX_PAYLOAD === 8000, "docs/share-link.js", "share payload size cap is not 8000 characters");

  const oneSource = 'fn main() {\n  print("share one file")\n}\n';
  const one = share.buildProjectLink("https://example.test/velith/playground.html?preset=hello#old", {
    entry: "main.vel",
    active: "main.vel",
    files: [{ name: "main.vel", source: oneSource }],
  });
  ok(one.ok && one.url === "https://example.test/velith/playground.html#p=" + one.payload, "docs/share-link.js", "one-file link is not a clean #p= link on the page base");
  ok(one.ok && !one.url.includes("?") && !one.url.includes("#old"), "docs/share-link.js", "one-file link keeps an old query or hash");
  const oneBack = one.ok ? share.parseProjectHash("#p=" + one.payload) : null;
  ok(!!oneBack && oneBack.ok && oneBack.project.entry === "main.vel" && oneBack.project.active === "main.vel" && oneBack.project.files.length === 1 && oneBack.project.files[0].name === "main.vel" && oneBack.project.files[0].source === oneSource, "docs/share-link.js", "one-file link does not round-trip the file, entry and active tab");
  ok(one.ok && one.payload.length > 0 && one.payload.length <= 160, "docs/share-link.js", "one-file link is unexpectedly long");

  const srcMain = "// main\n".repeat(30);
  const srcUtil = "fn helper() -> Int {\n  return 7\n}\n";
  const srcData = "let table = [1, 2, 3, 4, 5]\n";
  const multi = share.buildProjectLink("https://example.test/velith/playground.html", {
    entry: "main.vel",
    active: "util.vel",
    files: [
      { name: "main.vel", source: srcMain },
      { name: "util.vel", source: srcUtil },
      { name: "data.vel", source: srcData },
    ],
  });
  ok(multi.ok && multi.url.startsWith("https://example.test/velith/playground.html#p="), "docs/share-link.js", "several-file link is missing");
  const multiBack = multi.ok ? share.parseProjectHash("#p=" + multi.payload) : null;
  ok(
    !!multiBack && multiBack.ok && multiBack.project.files.length === 3 &&
      multiBack.project.entry === "main.vel" && multiBack.project.active === "util.vel" &&
      multiBack.project.files[0].source === srcMain && multiBack.project.files[1].source === srcUtil &&
      multiBack.project.files[2].source === srcData,
    "docs/share-link.js",
    "several-file link does not round-trip all files, entry and active tab"
  );
  ok(multi.ok && multi.payload.length < srcMain.length + srcUtil.length + srcData.length, "docs/share-link.js", "several-file link does not get shorter than the source text");

  const badHashes = ["#p=", "#p=1", "#p=not-base64!", "#p=1AAAA", "#p=1" + "A".repeat(40), "#p=2" + one.payload.slice(1), "#p=" + encodeURIComponent("{bad json}")];
  let badThrew = 0, badGood = 0;
  for (const h of badHashes) {
    let r;
    try { r = share.parseProjectHash(h); } catch (e) { badThrew++; continue; }
    if (r && r.ok === false && typeof r.error === "string" && r.error.length > 0) badGood++;
  }
  ok(badThrew === 0 && badGood === badHashes.length, "docs/share-link.js", "invalid project payloads must fail gracefully with a message and no throw (" + badGood + "/" + badHashes.length + ", threw " + badThrew + ")");
  ok(share.parseProjectHash("#other") === null && share.parseProjectHash("") === null, "docs/share-link.js", "an unknown or empty hash must not be treated as a project payload");

  let seed = 123456789;
  let noise = "";
  for (let i = 0; i < 16000; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    noise += String.fromCharCode(33 + (seed % 90));
  }
  const big = share.buildProjectLink("https://example.test/velith/playground.html", {
    entry: "main.vel",
    active: "main.vel",
    files: [{ name: "main.vel", source: noise }],
  });
  ok(big.ok === false && big.tooBig === true && big.limit === share.MAX_PAYLOAD && /too large/.test(big.error) && big.error.includes(String(share.MAX_PAYLOAD)) && big.length > share.MAX_PAYLOAD, "docs/share-link.js", "over-cap project must be rejected with a clear size message");
  const overHash = share.parseProjectHash("#p=1" + "A".repeat(share.MAX_PAYLOAD));
  ok(overHash && overHash.ok === false && overHash.tooBig === true && /too large/.test(overHash.error), "docs/share-link.js", "over-cap shared link must fail gracefully with a size message");

  const scene = share.buildSceneLink("https://example.test/velith/studio.html#rain", { scene: "rain", colour: 80, glow: 20, count: 1600, camA: 10, camB: 90, scrub: 420 });
  ok(scene.ok && scene.url.startsWith("https://example.test/velith/studio.html#s="), "docs/share-link.js", "studio scene link is not a clean #s= link");
  const sceneBack = scene.ok ? share.parseSceneHash("#s=" + scene.payload) : null;
  ok(
    !!sceneBack && sceneBack.ok && sceneBack.scene.scene === "rain" && sceneBack.scene.colour === 80 &&
      sceneBack.scene.glow === 20 && sceneBack.scene.count === 1600 && sceneBack.scene.camA === 10 &&
      sceneBack.scene.camB === 90 && sceneBack.scene.scrub === 420,
    "docs/share-link.js",
    "studio scene link does not round-trip the scene and controls"
  );
  const badSceneHashes = ["#s=", "#s=1AAAA", "#s=1" + "A".repeat(40), "#s=" + "A".repeat(share.MAX_PAYLOAD + 1)];
  let sceneGood = 0, sceneThrew = 0;
  for (const h of badSceneHashes) {
    let r;
    try { r = share.parseSceneHash(h); } catch (e) { sceneThrew++; continue; }
    if (r && r.ok === false && typeof r.error === "string" && r.error.length > 0) sceneGood++;
  }
  ok(sceneThrew === 0 && sceneGood === badSceneHashes.length, "docs/share-link.js", "invalid or over-cap studio scene payloads must fail gracefully (" + sceneGood + "/" + badSceneHashes.length + ")");
  ok(share.parseSceneHash("#rain") === null && share.parseSceneHash("#sunset") === null, "docs/share-link.js", "the existing plain #scene deep links must not be parsed as share payloads");
  let badSceneBuild = null;
  try { share.buildSceneLink("https://example.test/x", { scene: "unknown" }); } catch (e) { badSceneBuild = e; }
  ok(badSceneBuild === null, "docs/share-link.js", "building a scene link with an unknown scene should return an error, not throw");

  const playHtml = fs.readFileSync(path.join(docs, "playground.html"), "utf8");
  const playJs = fs.readFileSync(path.join(docs, "playground.js"), "utf8");
  ok(playHtml.includes('src="share-link.js"') && /id="pg-share"/.test(playHtml) && /id="pg-share-row"[^>]*hidden/.test(playHtml) && /id="pg-share-field"[^>]*readonly/.test(playHtml) && /id="pg-share-field"[^>]*aria-label="Share link"/.test(playHtml), "docs/playground.html", "playground share button, script or fallback field is missing");
  ok(playJs.includes("Link copied") && playJs.includes("writeText") && playJs.includes("parseProjectHash") && playJs.includes("Clipboard was blocked") && playJs.includes("text field"), "docs/playground.js", "playground share copy, polite announcement, clipboard fallback or hash load is incomplete");
  ok(playJs.includes("qSource") && playJs.includes("qPreset") && playJs.includes("qRun"), "docs/playground.js", "existing playground deep links (?source, ?preset, ?run) were removed");

  const studioHtml = fs.readFileSync(path.join(docs, "studio.html"), "utf8");
  ok(studioHtml.includes('src="share-link.js"') && /id="st-share-btn"/.test(studioHtml) && /id="st-share-row"[^>]*hidden/.test(studioHtml) && /id="st-share-field"[^>]*readonly/.test(studioHtml) && /id="st-share-field"[^>]*aria-label="Share link"/.test(studioHtml), "docs/studio.html", "studio share button, script or fallback field is missing");
  ok(studioHtml.includes("parseSceneHash") && studioHtml.includes("buildSceneLink") && studioHtml.includes("Link copied") && studioHtml.includes("Clipboard was blocked") && studioHtml.includes("SCENES[h]"), "docs/studio.html", "studio scene share, polite announcement, clipboard fallback or plain #scene deep link is incomplete");
  ok(studioHtml.includes("visibilitychange") && studioHtml.includes("new Worker") && studioHtml.includes("requestAnimationFrame: studioRaf.request") && studioHtml.includes("cancelAnimationFrame: studioRaf.cancel"), "docs/studio.html", "studio background recording scheduler is missing");
  ok(/\.dispose\(\)/.test(studioHtml) && studioHtml.includes("pendingShare"), "docs/studio.html", "studio scene switching or shared scene restore is incomplete");

  const ds = fs.readFileSync(path.join(docs, "design-system.html"), "utf8");
  const css = fs.readFileSync(path.join(docs, "style.css"), "utf8");
  ok(/<section[^>]*id="keyboard-map"[\s\S]*?<div class="table-wrap table-wrap-full">/.test(ds), "docs/design-system.html", "keyboard map table box does not use the full-height class");
  ok(/\.table-wrap\.table-wrap-full\{max-height:none\}/.test(css), "docs/style.css", "keyboard map full-height table rule is missing");
  ok(css.includes(".pg-share-row[hidden],.st-rec-row[hidden]{display:none}"), "docs/style.css", "hidden share rows can still show because of flex rules");
}
