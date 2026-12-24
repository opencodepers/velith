/* Hero 3D sculpture: a black-chrome brutalist scene rendered with a
   self-hosted copy of Three.js (MIT). Phones, coarse pointers and
   reduced-motion visitors get the real render as a still image instead.
   The loop stops when the hero is off screen or the tab is hidden. */
import * as THREE from "./vendor/three.module.min.js";

const canvas = document.getElementById("hero-canvas");
const poster = document.getElementById("heroPoster");
const stage = document.querySelector(".hero");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = window.matchMedia("(pointer: coarse)").matches;
const narrow = window.matchMedia("(max-width: 820px)").matches;

function useStill() {
  if (poster) poster.classList.add("is-on");
  if (canvas) canvas.style.display = "none";
}
function makeRenderer() {
  return new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" });
}

if (canvas && poster && stage) {
  if (reduce || coarse || narrow) {
    useStill();
  } else {
    let renderer = null;
    try { renderer = makeRenderer(); } catch (e) { renderer = null; }
    if (!renderer) {
      useStill();
    } else {
      try { start(renderer); } catch (e) { useStill(); }
    }
  }
}

function start(renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  poster.classList.add("is-on");
  canvas.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); useStill(); }, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090b);
  scene.fog = new THREE.FogExp2(0x08090b, 0.04);

  /* Studio cube map: strip lights in a dark room, painted into six small
     canvases and sampled by Phong reflections. This keeps the chrome cheap
     to shade (no PMREM or PBR pass) so the hero stays fast on weak GPUs. */
  function envFace(kind) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 0, 128);
    bg.addColorStop(0, "#232831");
    bg.addColorStop(0.44, "#0b0d11");
    bg.addColorStop(1, "#050608");
    g.fillStyle = bg;
    g.fillRect(0, 0, 128, 128);
    function band(x, y, w, h, a) {
      g.fillStyle = "rgba(241,243,247," + a + ")";
      g.fillRect(x, y, w, h);
    }
    if (kind === "top") { band(0, 8, 128, 28, 0.98); band(0, 44, 128, 8, 0.5); }
    else if (kind === "bottom") { band(0, 104, 128, 10, 0.32); }
    else if (kind === "front") { band(0, 16, 128, 10, 0.96); band(0, 34, 128, 4, 0.5); band(96, 0, 10, 128, 0.92); band(20, 0, 5, 128, 0.45); }
    else if (kind === "back") { band(0, 22, 128, 8, 0.85); band(64, 0, 8, 128, 0.65); }
    else if (kind === "right") { band(0, 14, 128, 12, 0.95); band(0, 34, 128, 4, 0.5); band(108, 0, 9, 128, 0.8); }
    else { band(0, 20, 128, 9, 0.8); band(18, 0, 7, 128, 0.75); band(84, 0, 4, 128, 0.4); }
    return c;
  }
  const envMap = new THREE.CubeTexture([
    envFace("right"), envFace("left"), envFace("top"),
    envFace("bottom"), envFace("front"), envFace("back")
  ]);
  envMap.colorSpace = THREE.SRGBColorSpace;
  envMap.needsUpdate = true;

  /* One light only: the cube map carries the chrome, the key light shapes
     the graphite and plinth. Two extra lights cost fill rate for little gain. */
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(4.5, 6, 6.5);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 90);
  camera.position.set(0.2, 0.6, 9.2);

  const matChrome = new THREE.MeshPhongMaterial({ color: 0xeef1f6, specular: 0xffffff, shininess: 190, envMap: envMap, reflectivity: 0.96, combine: THREE.MixOperation });
  const matDarkChrome = new THREE.MeshPhongMaterial({ color: 0x3d444f, specular: 0xdfe6f0, shininess: 110, envMap: envMap, reflectivity: 0.78, combine: THREE.MixOperation });
  const matGraphite = new THREE.MeshPhongMaterial({ color: 0x14161b, specular: 0x333a44, shininess: 36 });
  const matFloor = new THREE.MeshBasicMaterial({ color: 0x0a0b0e });
  const matPlinth = new THREE.MeshPhongMaterial({ color: 0x15181d, specular: 0x9aa4b3, shininess: 80 });
  const matLight = new THREE.MeshBasicMaterial({ color: 0xf1f3f7 });

  /* Floor and brutalist background slabs. */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.92;
  scene.add(floor);

  function slab(w, h, d, x, y, z, ry) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), matGraphite);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  }
  slab(1.5, 9, 1.7, -5.0, -0.8, -5.0, 0.34);
  slab(2.1, 11, 2.1, 5.9, -0.5, -6.6, -0.26);
  slab(0.9, 7.5, 1.3, -7.9, -1, -8.8, 0.52);
  slab(2.8, 10, 1.3, 1.0, -0.6, -11, 0.06);
  function lightRod(w, h, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), matLight);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  }
  lightRod(0.045, 5.8, -4.22, 0.9, -4.05);
  lightRod(0.05, 6.8, 4.78, 1.2, -5.4);
  lightRod(0.04, 5.2, -6.75, 0.8, -7.8);
  lightRod(0.045, 6.2, 1.85, 1.5, -10.2);

  /* The sculpture: a tilted chrome halo around a graphite monolith. */
  const art = new THREE.Group();
  art.position.set(0.55, 0.25, 0);
  scene.add(art);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.3, 22, 84), matChrome);
  ring.rotation.set(1.04, -0.32, 0.26);
  ring.position.set(0.6, 0.15, 0);
  art.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.085, 10, 56), matDarkChrome);
  ring2.rotation.set(0.36, 0.92, 0.42);
  ring2.position.set(0.05, 0.25, 0.5);
  art.add(ring2);

  const pier = new THREE.Group();
  pier.position.set(-0.72, -0.1, 0.32);
  pier.rotation.y = 0.18;
  const mono = new THREE.Mesh(new THREE.BoxGeometry(0.74, 4.05, 1.05), matGraphite);
  pier.add(mono);
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.72), matChrome);
  inlay.position.set(0.42, 0, 0.02);
  pier.add(inlay);
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 2.75), matLight);
  slit.position.set(-0.08, 0.05, 0.53);
  pier.add(slit);
  art.add(pier);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.3, 0.34, 28), matPlinth);
  plinth.position.set(0.25, -2.55, 0);
  art.add(plinth);
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.68, 0.18, 20), matGraphite);
  plinth2.position.set(0.25, -2.82, 0);
  art.add(plinth2);
  const plinthLine = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.011, 4, 64), matLight);
  plinthLine.rotation.x = Math.PI / 2;
  plinthLine.position.set(0.25, -2.37, 0);
  art.add(plinthLine);

  /* A few slow dust points for scale. */
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 1] = -2.2 + Math.random() * 7.5;
    dustPos[i * 3 + 2] = -8 + Math.random() * 11;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xb9bec8, size: 0.017, transparent: true, opacity: 0.55, depthWrite: false }));
  scene.add(dust);

  let zBase = 9.2;
  const maxDpr = Math.min(window.devicePixelRatio || 1, 1);
  let dpr = maxDpr;
  const MIN_DPR = 0.42;
  function applySize() {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    zBase = 9.2 + Math.max(0, 1.38 - camera.aspect) * 2.6;
    camera.updateProjectionMatrix();
  }
  function resize() {
    applySize();
    camera.position.z = zBase;
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  let tx = 0, ty = 0, mx = 0, my = 0;
  window.addEventListener("pointermove", function (ev) {
    tx = (ev.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ty = (ev.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  let heroVisible = true;
  let rafId = 0;
  let last = performance.now();
  let clock = 0;
  let first = true;
  const sceneApi = { ready: false };
  let perfAcc = 0, perfN = 0, slowRun = 0;
  window.__heroPerf = { fps: 0, dpr: dpr, paused: false };

  function frame(now) {
    rafId = 0;
    if (!heroVisible || document.hidden) { window.__heroPerf.paused = true; return; }
    window.__heroPerf.paused = false;
    const raw = Math.max(0.001, (now - last) / 1000);
    const dt = Math.min(0.05, raw);
    last = now;
    clock += dt;
    if (!first) {
      perfAcc += raw; perfN++;
      if (perfN >= 12) {
        const avg = perfAcc / perfN;
        perfAcc = 0; perfN = 0;
        window.__heroPerf.fps = Math.round(1 / avg);
        if (avg > 0.0235 && dpr > MIN_DPR + 0.001) {
          slowRun++;
          dpr = Math.max(MIN_DPR, dpr * 0.75);
          applySize();
          window.__heroPerf.dpr = dpr;
        } else if (avg > 0.0235) {
          slowRun++;
        } else {
          slowRun = 0;
        }
      }
    }
    mx += (tx - mx) * 0.05;
    my += (ty - my) * 0.05;

    art.rotation.y = -0.16 + Math.sin(clock * 0.15) * 0.2 + mx * 0.17;
    art.position.y = 0.25 + Math.sin(clock * 0.4) * 0.055;
    ring.rotation.z += dt * 0.05;
    ring2.rotation.x += dt * 0.055;
    dust.rotation.y = clock * 0.006;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const pull = zBase + Math.min(1.4, scrollY / Math.max(1, window.innerHeight)) * 1.0;
    camera.position.x += (0.12 + mx * 0.6 - camera.position.x) * 0.045;
    camera.position.y += (0.58 - my * 0.3 - camera.position.y) * 0.045;
    camera.position.z += (pull - camera.position.z) * 0.06;
    camera.lookAt(0.08 + mx * 0.14, 0.04 - my * 0.07, 0);

    renderer.render(scene, camera);
    if (first) {
      first = false;
      sceneApi.ready = true;
      canvas.classList.add("is-on");
      setTimeout(function () { poster.classList.remove("is-on"); }, 700);
    }
    rafId = window.requestAnimationFrame(frame);
  }
  function ensureLoop() {
    if (!rafId) {
      last = performance.now();
      rafId = window.requestAnimationFrame(frame);
    }
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      if (heroVisible) ensureLoop();
    }, { threshold: 0.02 });
    io.observe(stage);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ensureLoop(); });
  ensureLoop();
}
