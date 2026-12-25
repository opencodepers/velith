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
  /* Coloured haze lives inside the WebGL scene: a vertex-coloured backdrop
     mesh behind every object carries a cyan glow, a hot-pink glow and an ice
     core, while a coloured exponential fog wraps the slabs and chrome. A
     textured full-screen backdrop dropped the software renderer below the
     frame budget, so the backdrop uses interpolated vertex colour only. */
  function makeHazeBackdrop() {
    const geo = new THREE.PlaneGeometry(8, 4, 8, 4);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 4);
    const cyan = new THREE.Color(0x2a7898);
    const pink = new THREE.Color(0xf2558e);
    const ice = new THREE.Color(0x86a9c7);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const w1 = Math.max(0, 1 - Math.hypot((x + 1.9) / 2.4, (y - 0.45) / 1.5)) * 0.9;
      const w2 = Math.max(0, 1 - Math.hypot((x - 1.7) / 2.3, (y - 0.05) / 1.45)) * 0.85;
      const w3 = Math.max(0, 1 - Math.hypot((x - 0.05) / 1.2, (y - 0.3) / 0.9)) * 0.22;
      const total = w1 + w2 + w3;
      if (total > 0) {
        c.setRGB(
          (cyan.r * w1 + pink.r * w2 + ice.r * w3) / total,
          (cyan.g * w1 + pink.g * w2 + ice.g * w3) / total,
          (cyan.b * w1 + pink.b * w2 + ice.b * w3) / total
        );
      } else {
        c.setRGB(0, 0, 0);
      }
      const low = Math.max(0, Math.min(1, (y + 1.6) / 2.0));
      colors[i * 4] = c.r;
      colors[i * 4 + 1] = c.g;
      colors[i * 4 + 2] = c.b;
      colors[i * 4 + 3] = Math.min(1, total * 1.25) * (0.5 + 0.5 * low);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0.5, 2.3, -11.5);
    mesh.renderOrder = 10;
    return mesh;
  }
  const hazeBackdrop = makeHazeBackdrop();
  hazeBackdrop.layers.enable(1);
  scene.add(hazeBackdrop);
  scene.background = new THREE.Color(0x0a0d14);
  scene.fog = new THREE.FogExp2(0x27364d, 0.06);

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
  /* Product-lit glass: one physical glass material (ior 1.5, Fresnel) shared
     by a faceted glass body and five shards. The scene renders into a small
     screen-space transmission target every third frame and the glass refracts
     that texture. Three's built-in full-resolution transmission pass with 4x
     MSAA fell to 16 fps on this software renderer, and big additive sprites
     cost the same; this path keeps the black stage fast. */
  const refractRT = new THREE.WebGLRenderTarget(2, 2, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: false
  });
  const glassUniforms = { tRefract: { value: refractRT.texture }, uMainRes: { value: new THREE.Vector2(2, 2) } };
  const matGlass = new THREE.MeshPhysicalMaterial({
    color: 0x05070a,
    metalness: 0,
    roughness: 0.05,
    ior: 1.5,
    specularIntensity: 1,
    transparent: true,
    depthWrite: false
  });
  matGlass.onBeforeCompile = function (shader) {
    shader.uniforms.tRefract = glassUniforms.tRefract;
    shader.uniforms.uMainRes = glassUniforms.uMainRes;
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tRefract;\nuniform vec2 uMainRes;");
    /* The glass supplies its own refraction plus two studio highlights, so the
       physical material's light loop is dead code here; drop it for speed. */
    for (const chunk of ["lights_physical_fragment", "lights_fragment_begin", "lights_fragment_maps", "lights_fragment_end", "aomap_fragment", "transmission_fragment"]) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <" + chunk + ">", "");
    }
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", [
      "vec3 gV = normalize(vViewPosition);",
      "vec3 gN = normalize(normal);",
      "float gFres = pow(1.0 - clamp(dot(gN, gV), 0.0, 1.0), 3.0);",
      "vec2 gUv = gl_FragCoord.xy / uMainRes;",
      "vec2 gDisp = gN.xy * (0.035 + 0.05 * gFres);",
      "vec3 gA = texture2D(tRefract, clamp(gUv + gDisp, 0.002, 0.998)).rgb;",
      "vec3 gB = texture2D(tRefract, clamp(gUv - gDisp * 0.7, 0.002, 0.998)).rgb;",
      "vec3 gGlass = mix(gA, gB, 0.42) * vec3(0.95, 1.02, 1.12);",
      "vec3 gL1 = normalize(vec3(0.35, 0.62, 0.7));",
      "vec3 gL2 = normalize(vec3(-0.55, 0.25, 0.65));",
      "float gH1 = pow(max(dot(reflect(-gL1, gN), gV), 0.0), 70.0);",
      "float gH2 = pow(max(dot(reflect(-gL2, gN), gV), 0.0), 24.0);",
      "vec3 gOut = gGlass + vec3(0.95, 0.98, 1.0) * gH1 * 1.6 + vec3(1.0, 0.72, 0.85) * gH2 * 0.25 + vec3(0.80, 0.90, 1.0) * gFres * 0.55;",
      "float gAlpha = clamp(0.92 + gFres * 0.06, 0.0, 0.98);",
      "gl_FragColor = vec4(gOut, gAlpha);"
    ].join("\n"));
  };

  /* Floor and brutalist background slabs. */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.92;
  scene.add(floor);

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const instDummy = new THREE.Object3D();
  const slabMesh = new THREE.InstancedMesh(unitBox, matGraphite, 4);
  slabMesh.frustumCulled = false;
  slabMesh.layers.enable(1);
  let slabIdx = 0;
  function slab(w, h, d, x, y, z, ry) {
    instDummy.position.set(x, y, z);
    instDummy.rotation.set(0, ry, 0);
    instDummy.scale.set(w, h, d);
    instDummy.updateMatrix();
    slabMesh.setMatrixAt(slabIdx++, instDummy.matrix);
  }
  slab(1.5, 9, 1.7, -5.0, -0.8, -5.0, 0.34);
  slab(2.1, 11, 2.1, 5.9, -0.5, -6.6, -0.26);
  slab(0.9, 7.5, 1.3, -7.9, -1, -8.8, 0.52);
  slab(2.8, 10, 1.3, 1.0, -0.6, -11, 0.06);
  slabMesh.instanceMatrix.needsUpdate = true;
  scene.add(slabMesh);
  const rodMesh = new THREE.InstancedMesh(unitBox, matLight, 4);
  rodMesh.frustumCulled = false;
  rodMesh.layers.enable(1);
  let rodIdx = 0;
  function lightRod(w, h, x, y, z) {
    instDummy.position.set(x, y, z);
    instDummy.rotation.set(0, 0, 0);
    instDummy.scale.set(w, h, w);
    instDummy.updateMatrix();
    rodMesh.setMatrixAt(rodIdx++, instDummy.matrix);
  }
  lightRod(0.045, 5.8, -4.22, 0.9, -4.05);
  lightRod(0.05, 6.8, 4.78, 1.2, -5.4);
  lightRod(0.04, 5.2, -6.75, 0.8, -7.8);
  lightRod(0.045, 6.2, 1.85, 1.5, -10.2);
  rodMesh.instanceMatrix.needsUpdate = true;
  scene.add(rodMesh);

  /* The sculpture: a tilted chrome halo around a graphite monolith. */
  const art = new THREE.Group();
  art.position.set(0.55, 0.25, 0);
  scene.add(art);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.3, 14, 52), matChrome);
  ring.rotation.set(1.04, -0.32, 0.26);
  ring.position.set(0.6, 0.15, 0);
  ring.layers.enable(1);
  art.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.085, 6, 34), matDarkChrome);
  ring2.rotation.set(0.36, 0.92, 0.42);
  ring2.position.set(0.05, 0.25, 0.5);
  ring2.layers.enable(1);
  art.add(ring2);

  const pier = new THREE.Group();
  pier.position.set(-0.72, -0.1, 0.32);
  pier.rotation.y = 0.18;
  const mono = new THREE.Mesh(new THREE.BoxGeometry(0.74, 4.05, 1.05), matGraphite);
  mono.layers.enable(1);
  pier.add(mono);
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.1, 0.72), matChrome);
  inlay.position.set(0.42, 0, 0.02);
  inlay.layers.enable(1);
  pier.add(inlay);
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.028, 2.75), matLight);
  slit.position.set(-0.08, 0.05, 0.53);
  pier.add(slit);
  art.add(pier);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.3, 0.34, 18), matPlinth);
  plinth.position.set(0.25, -2.55, 0);
  art.add(plinth);
  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.68, 0.18, 13), matGraphite);
  plinth2.position.set(0.25, -2.82, 0);
  art.add(plinth2);
  const plinthLine = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.011, 4, 64), matLight);
  plinthLine.rotation.x = Math.PI / 2;
  plinthLine.position.set(0.25, -2.37, 0);
  art.add(plinthLine);

  /* Real-time caustic light pattern on the ground plate: two beating sine
     webs form thin bright filaments, masked to the plinth top. */
  const causticMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: [
      "varying vec2 vUv; uniform float uTime;",
      "float web(vec2 p, float t){",
      "  float v = sin(p.x * 3.2 + t * 0.8 + sin(p.y * 2.4 - t * 0.55));",
      "  v += sin(p.y * 3.7 - t * 0.62 + sin(p.x * 2.1 + t * 0.48));",
      "  v += sin((p.x + p.y) * 2.3 + t * 0.44);",
      "  v += sin((p.x - p.y) * 2.9 - t * 0.71);",
      "  return v * 0.25;",
      "}",
      "void main(){",
      "  vec2 p = (vUv - 0.5) * 2.0;",
      "  float r = length(p);",
      "  float mask = smoothstep(1.0, 0.58, r) * smoothstep(0.06, 0.3, r);",
      "  float a = web(p * 2.35, uTime);",
      "  float b = web(p * 1.55 + 0.37, uTime * 0.82);",
      "  float caustic = pow(max(0.0, 1.0 - abs(a)), 5.0) * 0.7 + pow(max(0.0, 1.0 - abs(b)), 8.0) * 0.45;",
      "  float light = (0.06 + caustic) * mask;",
      "  vec3 col = mix(vec3(0.80, 0.90, 1.0), vec3(1.0, 0.36, 0.60), 0.14);",
      "  gl_FragColor = vec4(col * light * 1.5, light);",
      "}"
    ].join("\n")
  });
  const caustic = new THREE.Mesh(new THREE.CircleGeometry(2.86, 40), causticMat);
  caustic.rotation.x = -Math.PI / 2;
  caustic.position.set(0.25, -2.365, 0);
  art.add(caustic);

  /* Glass body and shard cluster floating in front of the chrome halo. */
  const glassGroup = new THREE.Group();
  glassGroup.position.set(-0.05, 0.75, 1.7);
  art.add(glassGroup);
  const glassBody = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), matGlass);
  glassBody.rotation.set(0.35, 0.5, 0.18);
  glassGroup.add(glassBody);
  const shardGeo = new THREE.OctahedronGeometry(0.25, 0);
  const shardDefs = [
    [-0.35, 0.55, 0.25, 0.75], [0.55, 0.15, 0.1, 0.9], [0.15, -0.55, 0.45, 0.62],
    [-0.6, -0.1, -0.25, 0.55], [0.4, 0.65, -0.35, 0.7]
  ];
  const shards = new THREE.InstancedMesh(shardGeo, matGlass, shardDefs.length);
  shards.frustumCulled = false;
  const shardDummy = new THREE.Object3D();
  for (let i = 0; i < shardDefs.length; i++) {
    const d = shardDefs[i];
    shardDummy.position.set(d[0], d[1], d[2]);
    shardDummy.scale.setScalar(d[3]);
    shardDummy.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    shardDummy.updateMatrix();
    shards.setMatrixAt(i, shardDummy.matrix);
  }
  shards.instanceMatrix.needsUpdate = true;
  glassGroup.add(shards);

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
  const MIN_DPR = 0.5625;
  function applySize() {
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    const db = renderer.getDrawingBufferSize(new THREE.Vector2());
    refractRT.setSize(Math.max(64, Math.round(db.x * 0.22)), Math.max(64, Math.round(db.y * 0.22)));
    glassUniforms.uMainRes.value.set(db.x, db.y);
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
  let refractTick = 0;
  let perfAcc = 0, perfN = 0, slowRun = 0;
  window.__heroPerf = { fps: 0, dpr: dpr, paused: false, glass: true, haze: true };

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
          if (slowRun >= 2) {
            slowRun = 0;
            dpr = Math.max(MIN_DPR, dpr * 0.75);
            applySize();
            window.__heroPerf.dpr = dpr;
          }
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
    glassBody.rotation.y += dt * 0.11;
    glassBody.rotation.x = 0.35 + Math.sin(clock * 0.25) * 0.08;
    glassBody.position.y = Math.sin(clock * 0.36) * 0.06;
    for (let i = 0; i < shardDefs.length; i++) {
      const d = shardDefs[i];
      shardDummy.position.set(d[0], d[1] + Math.sin(clock * 0.45 + i * 1.3) * 0.07, d[2]);
      shardDummy.rotation.set(i * 0.7 + clock * 0.06, i * 1.1 + clock * (0.1 + i * 0.015), i * 0.4);
      shardDummy.scale.setScalar(d[3]);
      shardDummy.updateMatrix();
      shards.setMatrixAt(i, shardDummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
    causticMat.uniforms.uTime.value = clock;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const pull = zBase + Math.min(1.4, scrollY / Math.max(1, window.innerHeight)) * 1.0;
    camera.position.x += (0.12 + mx * 0.6 - camera.position.x) * 0.045;
    camera.position.y += (0.58 - my * 0.3 - camera.position.y) * 0.045;
    camera.position.z += (pull - camera.position.z) * 0.06;
    camera.lookAt(0.08 + mx * 0.14, 0.04 - my * 0.07, 0);

    if (refractTick % 10 === 0) {
      glassGroup.visible = false;
      camera.layers.set(1);
      renderer.setRenderTarget(refractRT);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.set(0);
      glassGroup.visible = true;
    }
    refractTick++;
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
