// Build the real data for docs/built.html from files in this repository.
// Compiled sizes are measured from built Wasm files or compiled native binaries,
// and source sizes/lines are read from the source files at build time.

import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildNative, buildWasm } from "../compiler/src/driver.ts";

const defaultRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

function countLines(text) {
  if (text.length === 0) return 0;
  const trimmed = text.endsWith("\n") ? text.slice(0, -1) : text;
  return trimmed.split(/\r?\n/).length;
}

export function buildBuiltData(root = defaultRoot) {
  const abs = (rel) => join(root, rel);
  const read = (rel) => readFileSync(abs(rel), "utf8");
  const source = (rel) => {
    const text = read(rel);
    return { path: rel, bytes: statSync(abs(rel)).size, lines: countLines(text) };
  };
  const wasmArtifact = (name, label = `demos/${name}.vel`) => ({
    label,
    kind: "Wasm",
    bytes: statSync(abs(`docs/demos/${name}.wasm`)).size,
    artifact: `docs/demos/${name}.wasm`,
  });
  const compiledWasm = (rel, label = rel) => {
    const bytes = buildWasm(rel, read(rel)).length;
    return { label, kind: "Wasm", bytes, artifact: "compiled at build time" };
  };
  const nativeBytes = (rel, outName, extraModules) => {
    const dir = mkdtempSync(join(tmpdir(), "velith-built-"));
    try {
      const exe = join(dir, process.platform === "win32" ? `${outName}.exe` : outName);
      buildNative(rel, read(rel), exe, extraModules);
      return statSync(exe).size;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  const stdlib = new Map(
    readdirSync(abs("stdlib"))
      .filter((f) => f.endsWith(".vel"))
      .map((f) => [f.slice(0, -4), read(`stdlib/${f}`)]),
  );
  const learnFiles = [
    "examples/learn/01_hello.vel",
    "examples/learn/02_values.vel",
    "examples/learn/03_functions.vel",
    "examples/learn/04_control_flow.vel",
    "examples/learn/05_lists_maps.vel",
    "examples/learn/06_structs.vel",
    "examples/learn/07_enums.vel",
    "examples/learn/08_results.vel",
    "examples/learn/09_tuples.vel",
    "examples/learn/10_closures.vel",
    "examples/learn/11_web_events.vel",
    "examples/learn/12_storage.vel",
    "examples/learn/13_full_program.vel",
  ];
  const learnCompilations = learnFiles.map((rel) => compiledWasm(rel));

  const presetFiles = [
    "examples/train_xor.vel",
    "examples/playground/dom.vel",
    "examples/playground/state.vel",
    "examples/playground/types.vel",
    "examples/playground/modules/main.vel",
    "examples/playground/tensor_shapes.vel",
    "examples/playground/json.vel",
    "examples/playground/live.vel",
    "examples/playground/errors.vel",
    "examples/playground/collections.vel",
    "examples/playground/numbers.vel",
  ];
  const presetCompilations = presetFiles.map((rel) => compiledWasm(rel));
  {
    const files = new Map([
      ["main.vel", read("examples/playground/sheets.vel")],
      ["sheets_engine.vel", read("demos/sheets_engine.vel")],
    ]);
    const bytes = buildWasm("main.vel", files.get("main.vel"), { files, stdlib }).length;
    presetCompilations.push({
      label: "examples/playground/sheets.vel",
      kind: "Wasm",
      bytes,
      artifact: "compiled at build time with demos/sheets_engine.vel",
    });
  }
  const playgroundSources = [
    ...new Set([...presetFiles, "demos/sheets_engine.vel"]),
  ];

  const packageModules = {
    packages: new Map([
      [
        "velith-text",
        {
          name: "velith-text",
          entry: resolve(abs("packages/velith-text/src/main.vel")),
          dir: resolve(abs("packages/velith-text")),
        },
      ],
      [
        "velith-stats",
        {
          name: "velith-stats",
          entry: resolve(abs("packages/velith-stats/src/main.vel")),
          dir: resolve(abs("packages/velith-stats")),
        },
      ],
    ]),
  };

  const entries = [
    {
      id: "made",
      name: "Made with Velith page",
      kind: "Whole page in Velith",
      tagline: "The whole page came out of Velith.",
      description:
        "A complete page whose header, rail, content, proof checklist, list rows and footer are created at run time by Wasm code through the web DOM module.",
      sources: ["demos/made.vel"],
      compilations: [wasmArtifact("made")],
      features: [
        "web DOM creation",
        "structs & methods",
        "closures",
        "shared list cell",
        "exported event handlers",
        "responsive CSS tokens",
      ],
      live: { href: "made.html", label: "Open made.html" },
      liveNote: "docs/made.html has only a mount point and the script that starts demos/made.wasm.",
      proves:
        "Velith can create a whole responsive interface, not only fill a hand-written page: the HTML has no header, nav, list or footer.",
    },
    {
      id: "sheets",
      name: "Velith Sheets",
      kind: "Web app",
      description:
        "A spreadsheet with a formula parser, ranges, formatting, resizable rows and columns, undo and CSV export, stored in browser storage.",
      sources: ["demos/sheets.vel", "demos/sheets_engine.vel"],
      compilations: [wasmArtifact("sheets")],
      features: ["web DOM", "browser storage", "Map", "Set", "structs & methods", "closures", "keyboard events", "CSV download"],
      live: { href: "sheets.html", label: "Open Velith Sheets" },
      proves:
        "A large stateful app on Wasm: formulas, collections, type-checked structs and methods, persistence and keyboard input in one codebase.",
    },
    {
      id: "tasks",
      name: "Tasks app",
      kind: "Web app",
      description:
        "A small task list with sample rows, add, toggle and clear controls, built around a Task struct and Status enum.",
      sources: ["demos/tasks.vel"],
      compilations: [wasmArtifact("tasks")],
      features: ["web DOM", "structs", "enums & match", "methods returning Node", "function values & fold", "event handlers"],
      live: { href: "app.html", label: "Open the tasks app" },
      proves:
        "DOM rows come from Velith structs and methods; route events call exported Velith functions and read the input value.",
    },
    {
      id: "budget",
      name: "Budget app",
      kind: "Web app",
      description:
        "An expense tracker with categories, filters, totals and saved state that loads and stores JSON in browser storage.",
      sources: ["demos/budget.vel"],
      compilations: [wasmArtifact("budget")],
      features: [
        "web DOM",
        "browser storage",
        "std::json",
        "Result & ?",
        "Option/Result methods",
        "generic function values",
        "shared mutable closures",
      ],
      live: { href: "budget.html", label: "Open the budget app" },
      proves:
        "v0.28 features in a real app: for_each_indexed::<Expense> is stored as a value and a visit closure updates captured totals; save/load uses Result.",
    },
    {
      id: "money",
      name: "Money app",
      kind: "Web app",
      description:
        "A loan and savings calculator: monthly payment, total interest and a growth table by month with decimal-safe money text, a clock line and saved inputs.",
      sources: ["demos/money.vel"],
      compilations: [wasmArtifact("money")],
      features: ["std/math", "std/format", "std/time", "web DOM", "browser storage", "keyboard entry", "Result methods"],
      live: { href: "money.html", label: "Open the money app" },
      proves:
        "An everyday app on the v0.32 stdlib: pow and rounding for the loan formula, decimal-safe money text, date helpers and a table built month by month.",
    },
    {
      id: "crypto",
      name: "Crypto and signer",
      kind: "Web app + stdlib",
      description:
        "A password hashing and API request signing page built on std/crypto: PBKDF2-HMAC-SHA256 password records, constant-time verify and HMAC-SHA256 over method, path and body, with X25519, AES-GCM and HKDF also proved by published vectors, plus the pure-Velith std/tls TLS 1.3 handshake layer proved against RFC 8448 and std/x509 certificate parsing, hostname/validity checks and trust-store chain verification, the native std/tls_client TLS 1.3 client state machine with live Node interop, and the native std/http HTTPS client with a shipped replaceable CA bundle, pinning and live public tests.",
      sources: ["demos/crypto.vel", "stdlib/crypto.vel", "stdlib/tls.vel", "stdlib/sig.vel", "stdlib/x509.vel", "stdlib/tls_client.vel", "stdlib/http.vel", "stdlib/ca-bundle.pem", "scripts/update_ca_bundle.mjs", "scripts/test_tls.mjs", "scripts/test_tls_client.mjs", "scripts/test_https.mjs", "examples/tls-client/transcript.txt", "examples/https-get/main.vel", "examples/https-get/transcript.txt", "scripts/test_sig.mjs", "scripts/test_x509.mjs", "scripts/sig_vectors.mjs", "examples/crypto/main.vel"],
      compilations: [wasmArtifact("crypto")],
      features: ["std/crypto", "SHA-256", "SHA-384", "SHA-512", "HMAC-SHA256", "HMAC-SHA512", "PBKDF2-HMAC-SHA256", "X25519", "AES-128/256-GCM", "HKDF-SHA256", "std/tls RFC 8448", "CertificateVerify input", "std/sig Ed25519/ECDSA/RSA-PSS/PKCS1", "std/x509 DER & X.509", "RSA SHA-384/512 cert sigs", "RFC 6125 hostname & IP SAN", "chain & trust store", "P-256 ECDH", "TLS SignatureScheme dispatch", "record layer & key schedule", "std/tls_client real TLS 1.3", "live Node TLS 1.3 interop", "X25519 key_share", "P-256 HelloRetryRequest", "KeyUpdate & rekey limits", "std/http HTTPS client", "stdlib/ca-bundle.pem", "SPKI pinning", "live public HTTPS tests", "certificate chain + hostname check", "base64 & hex", "constant-time compare", "native random_bytes", "web DOM"],
      live: { href: "crypto.html", label: "Open the crypto demo and test vectors" },
      proves:
        "Velith can hash (SHA-256/384/512, HMAC), derive keys, agree X25519 and P-256 keys, encrypt with AES-GCM, verify Ed25519/ECDSA P-256/RSA-PSS/RSA PKCS#1 signatures, parse X.509 certificates and verify a trust-store chain with hostname and validity checks in pure stdlib code on C and Wasm, check published FIPS/RFC/NIST vectors, use OS randomness in native builds only, reproduce RFC 8448 TLS 1.3 handshake records with std/tls, verify the RFC's CertificateVerify signature, complete real TLS 1.3 client handshakes against local Node TLS 1.3 servers over std/net with std/tls_client, and make real HTTPS requests to public websites with std/http using a shipped replaceable CA bundle and certificate/SPKI pinning.",
    },
    {
      id: "server",
      name: "HTTP todo server",
      kind: "Native server",
      description:
        "An in-memory todo JSON HTTP API built on std/http and std/net: GET /health, GET /todos and POST /todos, with JSON 404 and 400 answers and one request per connection.",
      sources: ["examples/server/main.vel", "stdlib/http.vel", "stdlib/net.vel"],
      compilations: [
        {
          label: "examples/server/main.vel (with std/http and std/net)",
          kind: "Native",
          bytes: nativeBytes("examples/server/main.vel", "server"),
          artifact: "compiled at build time",
        },
      ],
      features: ["std/net TCP sockets", "std/http server & client", "std/json", "closures", "Result & ?"],
      liveNote:
        "Cannot be hosted live on GitHub Pages: GitHub Pages serves static files only and cannot run a TCP server. The server is a native binary; server.html shows its source and the recorded transcript from the real test.",
      more: { href: "server.html", label: "Read the HTTP server walkthrough and transcript" },
      proves:
        "Velith can listen on TCP, parse HTTP, route JSON endpoints and be tested end to end with real clients using stdlib code written in Velith.",
    },
    {
      id: "chat",
      name: "Chat app + server",
      kind: "Native server + Web app",
      description:
        "An account-backed chat: examples/chat-server/main.vel serves the chat UI, signup/login pages, /healthz and /ws with std/http, std/ws and std/auth; accounts, Argon2id password records, hashed sessions and memberships live in users.json, rooms and the last 200 messages per room are replayed from the append-only chat-log.jsonl, and a file-backed chat-bus/ directory fans live messages out across processes on one host; the active log rotates by size at --log-max-bytes, the server enforces --log-max-total-bytes and --log-retain-days with bounded pruning and chat_log_* health fields, and velith chat-gc removes rotations not needed to rebuild the last 200 live messages (shared rule in examples/chat-server/chatlog.vel), and since v0.59 signs Ed25519 audit checkpoints in append-only audit-anchors.jsonl with velith audit-anchor / audit-verify and --audit-anchor-every. demos/chat.vel runs as chat.wasm in the page as a read-only guest using the browser WebSocket APIs.",
      sources: ["examples/chat-server/main.vel", "demos/chat.vel", "stdlib/ws.vel", "stdlib/http.vel", "stdlib/auth.vel"],
      compilations: [
        {
          label: "examples/chat-server/main.vel (with std/http and std/ws)",
          kind: "Native",
          bytes: nativeBytes("examples/chat-server/main.vel", "chat-server"),
          artifact: "compiled at build time",
        },
        wasmArtifact("chat"),
      ],
      features: ["std/ws RFC 6455", "std/auth PBKDF2 + sessions", "session cookie", "web::ws_open", "JSON rooms & history", "wss/TLS"],
      liveNote:
        "The page chat.html runs, but GitHub Pages cannot run the WebSocket server, so it shows a visible cannot-connect state with the two local commands. Run velith run examples/chat-server/main.vel and open http://127.0.0.1:8787/ for signup, login and posting; the docs page is a read-only guest client. Accounts, sessions and history survive a restart in users.json and chat-state.json behind --data.",
      more: { href: "chat.html", label: "Open the chat page (needs the local server)" },
      proves:
        "Velith can host an account-backed WebSocket app: signup, login, HttpOnly session cookies, PBKDF2 passwords, per-room membership, persisted history and live messages.",
    },
    {
      id: "weather",
      name: "Live weather",
      kind: "Web app",
      description:
        "A weather page that fetches current readings for several cities from Open-Meteo and keeps loading and error states clear.",
      sources: ["demos/weather.vel"],
      compilations: [wasmArtifact("weather")],
      features: ["web::fetch & timeout", "std::json", "Result & match", "closures", "web DOM", "request token guard"],
      live: { href: "weather.html", label: "Open live weather" },
      liveNote: "The live page calls the Open-Meteo API, so it needs network access to show readings.",
      proves:
        "Network fetch, JSON parsing and stale-request handling with closures, plus honest loading and error states on Wasm.",
    },
    {
      id: "flow",
      name: "Flow field",
      kind: "Graphics demo",
      description:
        "A live particle flow field drawn every frame on a 2D canvas by Velith Wasm: 156 particles, three field modes, pointer attraction, pause and reset. v0.66 updates the preallocated particle lists in place with list element assignment.",
      sources: ["demos/flow.vel"],
      compilations: [wasmArtifact("flow")],
      features: ["web::canvas 2D", "requestAnimationFrame loop", "web::on pointer & click closures", "std::math", "list element assignment", "DPR-aware resize", "measured frame time"],
      live: { href: "flow.html", label: "Open the flow field" },
      proves:
        "Velith can draw and animate in the browser without writing JavaScript: canvas context calls, a requestAnimationFrame frame loop with delta time, pointer interaction and a measured frame-time readout all run from compiled Wasm.",
    },
    {
      id: "orbit",
      name: "Orbit wireframe",
      kind: "Graphics demo",
      description:
        "A 3D wireframe cube and 96-point surface cloud that turns with the pointer, drawn every frame on a 2D canvas by Velith Wasm with preallocated projection lists and list element assignment.",
      sources: ["demos/orbit.vel"],
      compilations: [wasmArtifact("orbit")],
      features: ["web::canvas 2D", "requestAnimationFrame loop", "3D projection in Velith", "list element assignment", "web::on pointer & click closures", "std::math"],
      live: { href: "orbit.html", label: "Open the orbit wireframe" },
      proves:
        "Velith can hold 3D geometry and projected coordinates in flat lists, update them in place with bounds-checked element assignment and draw an interactive pointer-driven scene without WebGL or JavaScript geometry code.",
    },
    {
      id: "gl",
      name: "WebGL lit cube",
      kind: "Graphics demo",
      description:
        "A lit, shaded rotating cube with a wireframe overlay drawn by Velith through WebGL 1: Velith builds the geometry, compiles and links shaders with Result errors, computes matrices with std::mat4 and issues the indexed triangle and line draw calls, with pointer drag rotation and an fps/vertex readout.",
      sources: ["demos/gl.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("gl")],
      features: ["web::gl_* WebGL 1", "GLSL shaders", "std::mat4", "indexed triangles", "wireframe overlay", "depth test", "pointer drag", "measured frame time"],
      live: { href: "gl.html", label: "Open the WebGL lit cube" },
      proves:
        "Velith can draw real 3D through WebGL without JavaScript geometry or matrix code: shaders are compiled with error text returned as Result, buffers are uploaded as float and index data, and depth-tested shaded triangles plus a wireframe overlay are drawn every frame.",
    },
    {
      id: "glfield",
      name: "WebGL instanced field",
      kind: "Graphics demo",
      description:
        "A lit 3D field of 5,000 instanced cubes drifting over a textured ground: Velith builds the instance offsets, image-file and fallback RGBA ground textures, shaders and matrices, uses the WebGL 2 path with a WebGL 1 fallback, 32-bit indices, vertex array objects with a measured VAO bench, shader deletion and object count, an extra render target attachment, framebuffer pixel readback, a 320x240 post effect, and rebuilds after WebGL context loss.",
      sources: ["demos/glfield.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("glfield")],
      features: ["web::gl_* WebGL 2/1", "32-bit indices", "vertex array objects", "measured VAO bench", "shader/program delete", "object count", "extra render target", "pixel readback", "image-file texture", "render to texture", "post effect", "context-loss rebuild", "5,000 instances", "real-browser harness"],
      live: { href: "glfield.html", label: "Open the WebGL instanced field" },
      proves:
        "Velith can drive a small WebGL 2/WebGL 1 scene engine: image-file and packed textures, WebGL 2 native instancing or ANGLE with a fallback loop and honest path readout, VAOs with a measured before/after bench, shader deletion and live object count, an extra render target attachment, framebuffer pixel readback, post effect and context-loss rebuild, without JavaScript scene code; tools/webgl-check.mjs proves real pixels and real context events in headless Chromium on SwiftShader.",
    },
    {
      id: "anim",
      name: "Timeline animation",
      kind: "Graphics demo",
      description:
        "A timeline-driven field of 2,400 or 10,000 lit instanced cubes driven by clip files loaded at runtime with fetch and parsed by std::clip: grid.velanim and bloom.velanim hold scalar, vec3, list, handle, cubic Bezier camera and Catmull-Rom beacon tracks plus named events; a blend slider crossfades the two scenes, each frame packs 10 floats per instance into one buffer upload, and the page has a fixed-step switch, play, pause, scrub, blend, speed and loop controls, a 320x240 post effect, VAO/WebGL 2 instancing and a measured ms/fps readout.",
      sources: ["demos/anim.vel", "stdlib/clip.vel", "stdlib/timeline.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("anim")],
      features: [
        "std::clip text clip parser and writer",
        "runtime fetch of grid.velanim and bloom.velanim",
        "std::timeline keyframes and splines",
        "batched sample_track_batch values",
        "all six easing curves + per-key bezier handles",
        "cubic Bezier and Catmull-Rom paths",
        "scene crossfade blend slider",
        "named events with shader flash",
        "fixed-step clock",
        "one preallocated 8-float vertex pack and one upload per frame",
        "play/pause/scrub/blend/speed/loop controls",
        "WebGL 2 instancing + VAO",
        "render to texture + post effect",
        "2,400 or 10,000 animated cubes",
        "real-browser animation, blend and fixed-step checks",
      ],
      live: { href: "anim.html", label: "Open the timeline animation demo" },
      proves:
        "Velith can load animation data from its own text clip format at runtime, crossfade two scenes by weight, and draw 2,400 or 10,000 instanced cubes from one packed upload; tools/webgl-check.mjs proves in headless Chromium on SwiftShader that clips load, the blend slider changes pixels while paused, playing pixels change, a paused clock repeats the same pixels, scrubbing changes the frame, and fixed-step frames at the same elapsed time give identical pixels under different frame deltas.",
    },
    {
      id: "motion",
      name: "Spiral motion",
      kind: "Graphics demo",
      description:
        "A cinematic spiral field of a 10,000-shard layout driven by two clip files (motion_a.velanim nova and motion_b.velanim ember) loaded with fetch and parsed by std::clip: a Bezier camera path, a Catmull-Rom glow beacon, scene crossfade blend slider, stateful event latch ignite that fires once at 2.0 s and keeps the core lit, play, pause, scrub, speed and loop controls, additive point-sprite shards drawn at full CSS resolution (no backing-store downscale) with 6-float preallocated vertices (stride 24), 11 static precomputed bases, six global trig calls per frame, a 0.60 point-size scale with a 24 px cap, a single diamond-fade fragment shader, one packed upload and one gl.POINTS call per frame, a real pack plus upload CPU readout, and an adaptive draw budget that starts at all 10,000 shards, ignores 120 warmup frames, needs 24 sustained slow frames above 18.5 ms before a 20% cut, and only cuts down to a floor of 6,000 (60% of capacity), a fixed-point sampler from the proved integer core, and an upload bench comparing per-object uniform calls with one packed upload.",
      sources: ["demos/motion.vel", "stdlib/clip.vel", "stdlib/timeline.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("motion")],
      features: [
        "std::clip text clip parser",
        "runtime fetch of motion_a.velanim and motion_b.velanim",
        "Bezier camera spline path",
        "Catmull-Rom glow beacon path",
        "scene crossfade blend slider",
        "stateful EventLatch driving visible glow and post grade",
        "one packed transform upload per frame",
        "10,000-shard layout with full-resolution additive point sprites, 0.60 point scale, 24 px cap and adaptive draw budget (floor 6,000, 60%)",
        "fixed-point camera lift from proved fixed_scalar_num / fixed_weight",
        "play/pause/scrub/speed/loop controls",
        "upload bench: per-object uniforms vs one packed upload",
        "WebGL point sprites with additive blending (one vertex per shard)",
        "backing store always CSS pixels times device pixel ratio",
        "real-browser motion, latch, blend, bench, sharpness floor and 50 fps rAF guard checks",
      ],
      live: { href: "motion.html", label: "Open the spiral motion demo" },
      proves:
        "Velith can build a cinematic scene from file-based clips, crossfade two clips, keep a stateful event latch on after one event, upload 10,000 packed vertex records in one call and hold at least 50 fps at 390 and 1440 px with full-resolution point sprites and an adaptive floor of 60% of capacity; tools/webgl-check.mjs proves real pixels, paused frame identity, scrub changes, same-time latch and blend changes, the upload bench, the sharpness floor, the 60% draw floor, the 50 fps rAF guard and 1440/390 px layout in headless Chromium on SwiftShader.",
    },
    {
      id: "tide",
      name: "Ember tide",
      kind: "Graphics demo",
      description:
        "Ember tide: a field of up to 1,801 glowing point-sprite lanterns (a beacon moon plus 1,800 lanterns) rising in a spring cascade over a dark sea, with a curved camera orbit whose radius comes from the running proved fixed-point sampler (fixed_scalar_sample / fixed_blend_weight over fixed_scalar_num / fixed_weight), a latch that ignites the beacon once at 2.4 s, a dusk-to-dawn timeline crossfade, additive point sprites at full CSS resolution (no backing-store downscale) and an adaptive draw budget with a floor of 1,081 of 1,801 (60% of capacity). Built entirely in Velith, with a generated proof block and its own real velith prove terminal capture.",
      sources: ["demos/tide.vel", "stdlib/timeline.vel", "stdlib/animproof.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("tide")],
      features: [
        "built entirely in Velith",
        "up to 1,801 additive point-sprite lanterns",
        "spring rise cascade",
        "curved camera orbit",
        "stateful EventLatch ignite at 2.4 s",
        "dusk/dawn scene crossfade",
        "running fixed-point sampler used for camera radius and lift",
        "adaptive draw budget with 60% floor and full-resolution backing store",
        "generated proof block and own velith prove capture",
        "real-browser sharpness floor, 60% draw floor, rAF 50 fps guard and 1440/390 px layouts",
      ],
      live: { href: "tide.html", label: "Open the ember tide demo" },
      proves:
        "Velith can run a shareable phone-friendly animated scene built entirely in Velith while its visible camera radius and lift are computed by the fixed_scalar_num and fixed_weight functions whose integer bounds carry machine-checked theorems; tools/webgl-check.mjs checks real pixels, the proof block, the prove capture, the sharpness floor, the 60% draw floor, the 50 fps rAF guard and layout at 1440 and 390 px in headless Chromium on SwiftShader.",
    },
    {
      id: "studio",
      name: "Animation studio",
      kind: "Live workbench",
      description:
        "An animation studio built entirely in Velith with four real scenes, each compiled to Wasm from its own source: sunset crystal (demos/studio.vel), cold night rain (demos/studio_rain.vel), warm ember ring (demos/studio_ember.vel) and slow orbit (demos/studio_orbit.vel), switchable without reloading the page. A read-only source panel fetches the committed .vel file for the selected scene and shows line numbers, syntax highlighting, a Copy button and an Edit in the playground link with run=1. A fixed-step 1/60 s clock advances a spring cascade of up to 2,400 additive point-sprite shards; play, pause, speed, scrub, two camera path keys, colour and glow knobs and a shard count all flow into the Wasm program and change the scene every frame. The colour knob drives the proved fixed-point blend weight used for the palette and camera lift, the Bezier fly-through bends with the camera keys, and a one-shot latch ignites the core at 1.8 s. The Record 8 s loop button captures 240 fixed-step frames at 30 fps through canvas.captureStream(0), requestFrame and MediaRecorder into a real WebM download at full canvas resolution with no watermark, progress, real file size and a clear error when the browser cannot record. It packs 6-float vertices (stride 24) from 11 static bases, calls six global trig functions per frame, uses one packed upload and one gl.POINTS draw, keeps full CSS resolution with an adaptive draw budget down to a 60% floor of 1,440, shows a live proof-state line, a generated proof block with its own velith prove capture, exports real GIFs with per-frame median-cut adaptive palettes and a global fallback (downloading the smaller file per scene and reporting both byte sizes), and publishes a checked share pack gallery.",
      sources: ["demos/studio.vel", "demos/studio_rain.vel", "demos/studio_ember.vel", "demos/studio_orbit.vel", "stdlib/timeline.vel", "stdlib/animproof.vel", "stdlib/mat4.vel"],
      compilations: [wasmArtifact("studio"), wasmArtifact("studio_rain"), wasmArtifact("studio_ember"), wasmArtifact("studio_orbit")],
      features: [
        "built entirely in Velith",
        "up to 2,400 additive point-sprite shards",
        "fixed-step 1/60 s clock with play, pause, speed and scrub",
        "Bezier camera path with two live keys",
        "spring rise cascade",
        "stateful EventLatch spark at 1.8 s",
        "colour blend weight from the proved fixed-point sampler",
        "glow knob and live shard count",
        "four real Velith scenes switchable without a page reload",
        "8 s 30 fps WebM recording with progress, real file size and unsupported-browser error",
        "in-page GIF89a LZW encoder with per-frame median-cut adaptive palettes, 256-entry global fallback and smaller-file selection at 320 px 12.5 fps",
        "committed WebM and GIF clips per scene with byte sizes, seam checks and gallery entries",
        "read-only highlighted scene source panel with line numbers, Copy and Edit in the playground",
        "new slow camera orbit scene showing depth and parallax a still frame cannot show",
        "generated studio gallery with stills, sources, wasm sizes and clip facts read from files",
        "copy Velith source and open in playground",
        "adaptive draw budget with 60% floor and full-resolution backing store",
        "generated proof block, live proof state and own velith prove capture",
        "real-browser control, sharpness floor, 60% draw floor, rAF 50 fps guard and 1440/390 px layouts",
      ],
      live: { href: "studio.html", label: "Open the animation studio" },
      proves:
        "Velith can run a usable, shareable animation workbench in the browser whose visible palette, camera lift, clock, springs, camera Bezier path and latch are computed by the same std::timeline primitives whose integer models carry machine-checked theorems. The page records real WebM loops for all four scenes, reads each real .vel source into a read-only highlighted panel, exports real animated GIFs with per-frame adaptive palettes or the smaller global fallback, and publishes a generated share pack gallery whose clip sizes, frame counts, durations and 2% seam limit are checked against the committed files. tools/webgl-check.mjs checks real pixels, every control, both downloads, the proof block, the live proof state, the sharpness floor, the 60% draw floor, the 50 fps rAF guard and layout at 1440 and 390 px in headless Chromium on SwiftShader.",
    },
    {
      id: "wordfreq",
      name: "Word frequency",
      kind: "Browser tool",
      description:
        "A text tool that cleans words, counts them in a Map and Set, ranks them and prints the most common results.",
      sources: ["demos/wordfreq.vel"],
      compilations: [wasmArtifact("wordfreq")],
      features: ["Map & Set", "std::text::Builder", "string helpers", "closures & function values", "web DOM"],
      live: { href: "wordfreq.html", label: "Open word frequency" },
      proves:
        "Hash collections, custom sorting and byte-level text processing on real input, with output rendered back into the page.",
    },
    {
      id: "json",
      name: "JSON in the browser",
      kind: "Browser tool",
      description:
        "Edit JSON text in the page; the real compiler bundle compiles docs/json source to Wasm and runs std::json parse and edit in the tab.",
      sources: ["examples/playground/json.vel"],
      compilations: [compiledWasm("examples/playground/json.vel")],
      features: ["std::json", "Result & unwrap", "Wasm", "browser compiler"],
      live: { href: "json.html", label: "Open JSON in the browser" },
      liveNote: "The page compiles this source in your browser tab with docs/playground-compiler.js.",
      proves:
        "std::json parses and edits documents on Wasm, and the same compiler that builds native and Wasm runs in the browser.",
    },
    {
      id: "todo",
      name: "Todo CLI",
      kind: "Native CLI",
      description:
        "A command-line todo list with add, list, done, remove, clear and help commands, stored as JSON in a file.",
      sources: ["examples/todo/src/main.vel"],
      compilations: [
        {
          label: "examples/todo/src/main.vel",
          kind: "Native",
          bytes: nativeBytes("examples/todo/src/main.vel", "todo"),
          artifact: "compiled at build time",
        },
      ],
      features: ["native CLI", "std/io", "std::json", "Result & ?", "Map", "argument parsing"],
      live: null,
      liveNote:
        "Cannot be shown live in a browser: this is a native CLI that reads and writes todo.json with std/io and reads command-line arguments.",
      more: { href: "todo.html", label: "Open the walkthrough and recorded terminal transcript" },
      proves:
        "A real CLI project with a manifest: file read/write with Result and ?, JSON errors with byte offsets, and Map lookup for ids.",
    },
    {
      id: "report",
      name: "Packages report CLI",
      kind: "Native CLI example",
      description:
        "A small CLI project that depends on the published velith-text and velith-stats packages and prints word statistics.",
      sources: [
        "examples/packages/report/src/main.vel",
        "packages/velith-text/src/main.vel",
        "packages/velith-stats/src/main.vel",
      ],
      compilations: [
        {
          label: "examples/packages/report/src/main.vel + 2 packages",
          kind: "Native",
          bytes: nativeBytes("examples/packages/report/src/main.vel", "report", packageModules),
          artifact: "compiled at build time",
        },
      ],
      features: ["package manifest & lockfile", "registry packages", "native CLI", "std/io", "lists & sorting"],
      live: null,
      liveNote:
        "Cannot be shown live in a browser: this native CLI resolves packages and reads text from command-line arguments with std/io.",
      more: { href: "packages.html", label: "Open the packages page and recorded transcript" },
      proves:
        "The package manager end to end: add, lock, install, build and run a project against published packages.",
    },
    {
      id: "learn",
      name: "Learn Velith examples",
      kind: "13 guided steps",
      description:
        "Thirteen small lessons from Hello, Velith to a full program, compiled to Wasm and run in the browser as you step through them.",
      sources: learnFiles,
      compilations: learnCompilations,
      features: ["guided steps", "values & types", "control flow", "lists & maps", "structs & enums", "Result & ?", "tuples", "closures", "web events", "browser storage"],
      live: { href: "learn.html", label: "Run all 13 steps in Learn" },
      liveNote: "Each step is compiled to Wasm in the browser when you open it.",
      proves:
        "The guided language tour, with every example real Velith source, compiled to Wasm and runnable in the tab.",
    },
    {
      id: "playground",
      name: "Playground presets",
      kind: "11 ready projects",
      description:
        "The browser playground's ready projects: XOR training, DOM panel, stateful handler, structs, two-file modules, tensors, JSON, storage/fetch, Result, collections and the Sheets formula engine.",
      sources: playgroundSources,
      compilations: presetCompilations,
      features: ["browser compiler", "multi-file project", "editor", "clickable errors", "storage/fetch/timers", "tensors"],
      live: { href: "playground.html", label: "Open the playground" },
      liveNote: "Every preset is compiled in the browser tab by docs/playground-compiler.js.",
      proves:
        "The compiler bundle is the real Velith compiler: it compiles eleven projects, including multi-file ones, to Wasm in the page.",
    },
    {
      id: "calculator",
      name: "Calculator",
      kind: "Demo",
      description: "A two-number calculator that runs a Wasm function for add, subtract, multiply and divide.",
      sources: ["demos/calculator.vel"],
      compilations: [wasmArtifact("calculator")],
      features: ["Float maths", "conditionals", "string conversion"],
      live: { href: "index.html#calculator", label: "Open in the live demos" },
      proves: "Form values cross into Wasm, return a formatted result and show a clear divide-by-zero message.",
    },
    {
      id: "interest",
      name: "Interest",
      kind: "Demo",
      description: "A compound interest calculator with rounded money output and input checks.",
      sources: ["demos/interest.vel"],
      compilations: [wasmArtifact("interest")],
      features: ["while loop", "Float maths", "rounding"],
      live: { href: "index.html#interest", label: "Open in the live demos" },
      proves: "A loop and floating point maths run in Wasm and return formatted text to the page.",
    },
    {
      id: "rps",
      name: "Rock paper scissors",
      kind: "Demo",
      description: "A deterministic rock paper scissors round against a seeded computer move.",
      sources: ["demos/rps.vel"],
      compilations: [wasmArtifact("rps")],
      features: ["modulo", "boolean logic", "seeded value"],
      live: { href: "index.html#rps", label: "Open in the live demos" },
      proves: "Branching logic and helper functions return a complete result string from Wasm.",
    },
    {
      id: "guess",
      name: "Guess the number",
      kind: "Demo",
      description: "A number guessing demo with range checks and high/low/correct messages.",
      sources: ["demos/guess.vel"],
      compilations: [wasmArtifact("guess")],
      features: ["if chains", "range checks"],
      live: { href: "index.html#guess", label: "Open in the live demos" },
      proves: "Small typed functions take an integer from the page and return clear branch messages.",
    },
    {
      id: "text",
      name: "Text tool",
      kind: "Demo",
      description: "A small text demo that reports byte length and builds a shouted version of the input.",
      sources: ["demos/text.vel"],
      compilations: [wasmArtifact("text")],
      features: ["strings", "len", "concatenation"],
      live: { href: "index.html#text", label: "Open in the live demos" },
      proves: "UTF-8 strings pass into Wasm, concatenate and return to the page.",
    },
    {
      id: "collatz",
      name: "Collatz steps",
      kind: "Demo",
      description: "A Collatz step counter for a chosen whole number.",
      sources: ["demos/collatz.vel"],
      compilations: [wasmArtifact("collatz")],
      features: ["while loop", "integer arithmetic"],
      live: { href: "index.html#collatz", label: "Open in the live demos" },
      proves: "A loop with integer division and branching runs in Wasm and returns the step count.",
    },
    {
      id: "stats",
      name: "Square list",
      kind: "Demo",
      description: "A demo that builds a list of squares, pushes to it, sums it and formats the list.",
      sources: ["demos/stats.vel"],
      compilations: [wasmArtifact("stats")],
      features: ["lists", "push", "for loop", "arithmetic"],
      live: { href: "index.html#stats", label: "Open in the live demos" },
      proves: "Lists are built in Wasm memory, returned from functions and read with for.",
    },
    {
      id: "shapes",
      name: "Shape match",
      kind: "Demo",
      description: "An enum shape calculator that matches circles, rectangles and squares and prints their areas.",
      sources: ["demos/shapes.vel"],
      compilations: [wasmArtifact("shapes")],
      features: ["structs", "enums", "match", "Float area"],
      live: { href: "index.html#shapes", label: "Open in the live demos" },
      proves: "Enums with payloads and exhaustive match work in Wasm and produce formatted descriptions.",
    },
    {
      id: "alloc",
      name: "Alloc loop",
      kind: "Demo",
      description: "A stress demo that allocates strings and lists in a long loop and reports that memory is freed and reused.",
      sources: ["demos/alloc.vel"],
      compilations: [wasmArtifact("alloc")],
      features: ["loop allocation", "strings", "lists", "memory reuse"],
      live: { href: "index.html#alloc", label: "Open in the live demos" },
      proves: "A long allocation loop stays bounded: Wasm reference counting and the allocator free and reuse memory.",
    },
    {
      id: "ledger",
      name: "Ledger report",
      kind: "Demo",
      description: "A formatted ledger report built from three Velith files with modules and a nested helper.",
      sources: ["demos/ledger.vel", "demos/format.vel", "demos/mathx.vel"],
      compilations: [wasmArtifact("ledger", "demos/ledger.vel + format.vel + mathx.vel")],
      features: ["modules & import", "nested functions", "string interpolation", "if expressions"],
      live: { href: "index.html#ledger", label: "Open in the live demos" },
      proves: "A three-file project with modules, nested functions and aliases compiles to one Wasm module and runs.",
    },
    {
      id: "train",
      name: "Train XOR",
      kind: "Demo",
      description: "A tiny neural network trained live in the browser with tensor autodiff and SGD, printing loss checkpoints.",
      sources: ["demos/train.vel"],
      compilations: [wasmArtifact("train")],
      features: ["tensor", "nn", "reverse-mode autodiff", "training loop", "Wasm"],
      live: { href: "index.html#train", label: "Open in the live demos" },
      liveNote: "Training runs in the browser tab and can take a few seconds to finish.",
      proves: "Real CPU training inside Wasm: tensors, matrix maths, autodiff and SGD produce the checkpoints shown on the page.",
    },
  ];

  return {
    version: JSON.parse(read("compiler/package.json")).version,
    generatedBy: "scripts/build_built.mjs",
    entryCount: entries.length,
    entries: entries.map((entry) => ({
      ...entry,
      sources: entry.sources.map((rel) => source(rel)),
    })),
  };
}

export function builtDataJs(data) {
  return `// Generated by scripts/build_built.mjs. Do not edit by hand.\nwindow.VELITH_BUILT = ${JSON.stringify(data, null, 2)};\n`;
}
