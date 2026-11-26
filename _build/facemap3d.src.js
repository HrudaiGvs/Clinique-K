/* Clinique K — 3D face map (homepage "By concern").
 * Source for assets/js/facemap3d.js. Bundle with (from _build/):
 *   npx esbuild facemap3d.src.js --bundle --format=iife --global-name=CKFacemap3D --minify --target=es2019 --outfile=../assets/js/facemap3d.js
 * Loaded lazily by site.js ("face map") as a plain script when the section nears the viewport,
 * which then calls window.CKFacemap3D.mount(face).
 * It never owns state: site.js keeps selecting zones and sexes; this module watches
 * data-zone / data-sex and moves the numbered .spot buttons to follow the sculpture.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, MeshStandardMaterial,
  HemisphereLight, DirectionalLight, Vector3, Color, SRGBColorSpace, ACESFilmicToneMapping,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// zone anchors on each head, in model space (Y up, +Z out of the face), from Blender raycasts (_build/README)
const ANCHORS = {
  her: { hair: [[-0.2, 0.9234, 0.0705], [-0.513, 0.842, 0.168]], forehead: [[0, 0.6, 0.477], [0.009, 0.17, 0.985]],
         skin: [[-0.26, 0.17, 0.3584], [-0.575, 0.116, 0.81]], smile: [[0.11, 0, 0.4471], [0.657, -0.215, 0.723]],
         jaw: [[-0.27, -0.1, -0.0112], [-0.87, -0.409, 0.276]], neck: [[0.04, -0.44, 0.0562], [0.214, -0.198, 0.957]] },
  him: { hair: [[-0.2, 0.9489, 0.0766], [-0.491, 0.828, 0.271]], forehead: [[0, 0.66, 0.4966], [-0.012, 0.348, 0.937]],
         skin: [[-0.29, 0.17, 0.3274], [-0.801, -0.329, 0.5]], smile: [[0.13, -0.04, 0.4682], [0.676, 0.351, 0.648]],
         jaw: [[-0.27, -0.12, -0.0532], [-0.831, -0.086, 0.55]], neck: [[0, -0.34, 0.193], [-0.008, -0.482, 0.876]] },
};
const FRAME = { top: 1.2, bottom: -0.95 };     // vertical slice of the bust the camera frames
const FADE = [-0.45, -0.88];                  // the bust dissolves between these heights
const PLASTER = new Color("#efe9df");
// how the head turns to show each zone: [yaw, pitch] in radians (+yaw shows the model's right side, +pitch tips the head forward)
const POSES = { hair: [0.32, 0.16], forehead: [0.12, 0.05], skin: [0.45, 0], smile: [-0.32, 0], jaw: [0.5, -0.12], neck: [0.18, -0.16] };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (cur, to, k) => cur + (to - cur) * k;

export function mount(face, opts = {}) {
  const base = face.getAttribute("data-bust-models") || "assets/models/";
  const fm = face.closest("[data-facemap]");
  const spots = [...fm.querySelectorAll("[data-zone-spot]")];
  const still = !!opts.still;
  const reduce = still || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.createElement("canvas");
  canvas.className = "bust-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  face.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 0.8, 0.1, 50);
  scene.add(new HemisphereLight(0xfffaf2, 0x9fb894, 0.6));             // warm sky, sage bounce from below
  // key light sits near the camera, so the face stays lit as it turns
  const key = new DirectionalLight(0xfff1e0, 3.0); key.position.set(-1.9, 2.3, 3.1); scene.add(key);
  const fill = new DirectionalLight(0xdfe9da, 0.6); fill.position.set(2.4, 0.3, 2.6); scene.add(fill);
  const rim = new DirectionalLight(0xffffff, 2.2); rim.position.set(1.8, 1.8, -3); scene.add(rim);

  const pivot = new Group(); scene.add(pivot);
  const heads = {};      // sex -> { mesh, mats, fade }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  // painted heads carry a colour texture (skin + hair share it); plain sculpts fall back to plaster
  function material(src, hasAO) {
    const map = src && src.map, hair = src && src.name === "hair";
    const mat = new MeshStandardMaterial({ color: map ? 0xffffff : PLASTER, map: map || null, roughness: hair ? 0.62 : map ? 0.62 : 0.82,
                                           metalness: 0, vertexColors: hasAO, transparent: true });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vWY;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvWY = (modelMatrix * vec4(transformed, 1.0)).y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vWY;")
        // baked AO from Blender (vertex colours)
        .replace("#include <color_fragment>", hasAO ? "diffuseColor.rgb *= mix(vec3(1.0), vColor.rgb, 0.9);" : "")
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(${FADE[1].toFixed(2)}, ${FADE[0].toFixed(2)}, vWY);`);
    };
    return mat;
  }

  function load(sex) {
    if (heads[sex]) return heads[sex].ready;
    const h = (heads[sex] = { fade: 0 });
    h.ready = loader.loadAsync(base + sex + ".glb?v=" + (face.getAttribute("data-bust-v") || "1")).then((g) => {
      // keep the loaded node tree: gltfpack stores quantised positions plus a de-quantising node transform
      h.mats = [];
      g.scene.traverse((o) => { if (o.isMesh) { o.material = material(o.material, !!o.geometry.attributes.color); o.material.opacity = 0; h.mats.push(o.material); } });
      h.mesh = new Group(); h.mesh.add(g.scene);
      h.mesh.visible = false;
      pivot.add(h.mesh);
      return h;
    });
    return h.ready;
  }

  // --- view state: yaw/pitch ease toward a target set by the selected zone, drag, and a gentle idle sway
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, dragYaw = 0, dragPitch = 0;
  let dragging = false, lastX = 0, lastY = 0, vel = 0, releasedAt = -1e9, running = false, visible = true;
  const sexNow = () => face.getAttribute("data-sex") || "her";
  const zoneNow = () => fm.getAttribute("data-zone") || "hair";

  function aimAt(zone) {
    const p = POSES[zone]; if (!p) return;
    tYaw = p[0]; tPitch = p[1];
    dragYaw = dragPitch = 0;
  }

  function size() {
    const w = face.clientWidth, h = face.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, still ? 2 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const span = FRAME.top - FRAME.bottom, cy = (FRAME.top + FRAME.bottom) / 2;
    const dist = (span / 2) / Math.tan((camera.fov * Math.PI) / 360) * 1.1;
    camera.position.set(0, cy, dist);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
  }

  const v = new Vector3(), nrm = new Vector3(), toCam = new Vector3();
  function placeSpots() {
    const set = ANCHORS[sexNow()];
    spots.forEach((s) => {
      const a = set[s.getAttribute("data-zone-spot")]; if (!a) return;
      v.fromArray(a[0]).applyMatrix4(pivot.matrixWorld);
      nrm.fromArray(a[1]).transformDirection(pivot.matrixWorld);
      toCam.copy(camera.position).sub(v).normalize();
      const facing = nrm.dot(toCam);
      v.project(camera);
      s.style.left = ((v.x + 1) * 50).toFixed(2) + "%";
      s.style.top = ((1 - v.y) * 50).toFixed(2) + "%";
      s.classList.toggle("is-back", facing < 0.08);
    });
  }

  let t0 = performance.now(), last = t0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    const idle = !dragging && now - releasedAt > 2600;
    if (!dragging) { dragYaw += vel; vel *= 0.92; }
    if (idle) { dragYaw = ease(dragYaw, 0, 0.04); dragPitch = ease(dragPitch, 0, 0.04); }
    const sway = reduce ? 0 : Math.sin(t * 0.42) * 0.16;
    yaw = ease(yaw, tYaw + dragYaw + (idle ? sway : 0), 1 - Math.pow(0.002, dt));
    pitch = ease(pitch, clamp(tPitch + dragPitch, -0.25, 0.4), 1 - Math.pow(0.002, dt));
    pivot.rotation.set(pitch, yaw, 0);
    // cross-fade between the two heads
    const want = sexNow();
    for (const k in heads) {
      const h = heads[k]; if (!h.mats) continue;
      h.fade = ease(h.fade, k === want ? 1 : 0, 1 - Math.pow(0.0005, dt));
      h.mats.forEach((m) => (m.opacity = h.fade));
      h.mesh.visible = h.fade > 0.01;
      h.mesh.scale.setScalar(0.97 + 0.03 * h.fade);
    }
    pivot.updateMatrixWorld();
    placeSpots();
    renderer.render(scene, camera);
    if (!still) requestAnimationFrame(frame);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }

  // --- drag to turn (horizontal drags only; vertical swipes keep scrolling the page)
  canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; vel = 0; canvas.setPointerCapture(e.pointerId); face.classList.add("is-grabbing"); });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = (e.clientX - lastX) / face.clientWidth, dy = (e.clientY - lastY) / face.clientHeight;
    lastX = e.clientX; lastY = e.clientY;
    dragYaw = clamp(dragYaw + dx * 3.2, -1.3 - tYaw, 1.3 - tYaw); vel = dx * 3.2 * 0.5;
    dragPitch = clamp(dragPitch + dy * 1.6, -0.35, 0.35);
  });
  const up = () => { if (!dragging) return; dragging = false; releasedAt = performance.now(); face.classList.remove("is-grabbing"); };
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);

  // --- follow site.js state
  new MutationObserver(() => {
    const sx = sexNow();
    load(sx).then(() => aimAt(zoneNow()));
    aimAt(zoneNow());
  }).observe(face, { attributes: true, attributeFilter: ["data-sex"] });
  new MutationObserver(() => aimAt(zoneNow())).observe(fm, { attributes: true, attributeFilter: ["data-zone"] });

  if ("ResizeObserver" in window) new ResizeObserver(() => { size(); if (still) frame(performance.now()); }).observe(face);
  if (!still && "IntersectionObserver" in window) {
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(face);
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  size();
  const first = sexNow();
  aimAt(zoneNow());
  if (opts.pose) { tYaw = opts.pose[0]; tPitch = opts.pose[1]; }  // previews only (poster renders)
  yaw = tYaw; pitch = tPitch;
  return load(first).then((h) => {
    h.fade = still ? 1 : 0;
    face.classList.add("is-3d");
    if (still) { h.mats.forEach((m) => (m.opacity = 1)); h.mesh.visible = true; running = true; frame(performance.now()); running = false; }
    else { start(); load(first === "her" ? "him" : "her"); }  // fetch the other head in the background
    return { renderer, canvas, placeSpots };
  });
}
