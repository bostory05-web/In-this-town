// Browser entry: simulate once, then render any frame as a pure function of time,
// with 3-sample motion blur, camera shake, platform vibration and the HUD.
import * as THREE from 'three';
import { simulate, sample, PT } from './sim.js';
import { buildWorld } from './world.js';
import { FX, LEVEL_COLORS } from './fx.js';
import { buildEdit } from './edit.js';
import { drawHud } from './hud.js';
import { noise1, clamp } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
const SUBS = [-1 / 3, 0, 1 / 3];      // motion-blur sub-frames
const SHUTTER = 0.5 / FPS;            // 180° shutter
let sim, world, fx, edit, renderer, camera, ballWrap, ballMesh, ballMats, acc, accG, out, outG;
let shakeEvents = [], popTimes = [], flashes = [];

function ballTexture(color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 6; i += 2) { g.fillRect((i * 1024) / 6, 0, 1024 / 12, 512); }
  g.fillRect(0, 232, 1024, 48);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) {
    const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
  }
  sim = await simulate();
  edit = buildEdit(sim);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  world = buildWorld(renderer, sim.layout);
  fx = new FX(world.scene, sim.impacts);
  camera = new THREE.PerspectiveCamera(45, W / H, 0.02, 2000);

  ballMats = LEVEL_COLORS.map((c) => new THREE.MeshPhysicalMaterial({ map: ballTexture(c), roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, emissive: new THREE.Color(c), emissiveIntensity: 0 }));
  ballWrap = new THREE.Group();
  ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), ballMats[0]);
  ballMesh.castShadow = true; ballMesh.receiveShadow = true;
  ballWrap.add(ballMesh); world.scene.add(ballWrap);

  acc = document.createElement('canvas'); acc.width = W; acc.height = H; accG = acc.getContext('2d');
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');

  // timing of shakes / counter pops / flashes in video time
  const hookEnd = edit.shots[0].v1;
  for (const im of sim.impacts) {
    for (const vt of edit.videoTimesOf(im.s)) {
      const amp = im.final ? 1.0 : 0.12 + 0.11 * im.level;
      shakeEvents.push({ t: vt, amp });
      if (!im.final && vt > hookEnd) popTimes.push(vt);
      if (im.final) flashes.push({ t: vt, a: 0.45 });
      else if (im.level >= 5) flashes.push({ t: vt, a: 0.18 });
    }
  }
  flashes.push({ t: hookEnd, a: 0.7 });
  const fr = edit.shots.find((s) => s.freeze);
  flashes.push({ t: fr.v0, a: 0.6 });
}

function levelAtSim(s) { let lv = 0, last = null; for (const im of sim.impacts) if (s >= im.s) { lv = im.level; last = im; } return { lv, last }; }

function shakeAt(t) {
  let s = 0;
  for (const e of shakeEvents) { const a = t - e.t; if (a >= 0 && a < 1.2) s += e.amp * Math.exp(-a * 4.2); }
  return Math.min(1, s);
}

function setScene(t, shot) {
  const s = shot.freeze ? shot.s0 : edit.simAt(t, shot);
  const st = sample(sim, s);
  const b = st.bodies, r = st.r;
  const ball = new THREE.Vector3(b[0], b[1], b[2]);
  const { lv, last } = levelAtSim(s);
  // ball visuals: colour per level, emissive flash + squash just after each impact
  ballMesh.material = ballMats[lv % 7];
  let squash = 0;
  if (last) {
    const a = s - last.s;
    ballMesh.material.emissiveIntensity = last.final ? 0 : 0.9 * Math.exp(-a * 9);
    squash = (last.final ? 0.14 : 0.2) * Math.exp(-a * 11) * Math.cos(a * 38);
  } else ballMesh.material.emissiveIntensity = 0;
  ballWrap.scale.set(r * (1 + squash * 0.5), r * (1 - squash), r * (1 + squash * 0.5));
  ballWrap.position.set(ball.x, ball.y - r * squash, ball.z);
  ballMesh.quaternion.set(b[3], b[4], b[5], b[6]);

  // platform vibration (visual), driven by the latest impact
  let vib = 0;
  if (last) { const a = s - last.s; vib = 0.012 * last.rNew * Math.exp(-a * 6) * Math.sin(a * 48); }
  world.platGroup.position.y = vib;
  world.propMeshes.forEach((m, i) => {
    const o = (i + 1) * 7;
    m.position.set(b[o], b[o + 1] + vib, b[o + 2]);
    m.quaternion.set(b[o + 3], b[o + 4], b[o + 5], b[o + 6]);
  });
  fx.update(s, ball);
  world.fitShadow(new THREE.Vector3(ball.x, PT, ball.z), r * 3.2 + 3);

  // camera
  const p = shot.dur > 0 ? clamp((t - shot.v0) / shot.dur, 0, 1) : 0;
  const cam = shot.cam(p, { ball, r, s });
  const tr = shakeAt(t), sh = tr * tr;
  const dist = cam.pos.distanceTo(cam.target);
  const n = t * 26;
  const off = new THREE.Vector3(noise1(n, 1), noise1(n, 2), noise1(n, 3)).multiplyScalar(dist * 0.022 * sh);
  camera.position.copy(cam.pos).add(off);
  if (camera.position.y < 0.08) camera.position.y = 0.08;
  camera.lookAt(cam.target.clone().add(off.multiplyScalar(0.4)));
  camera.rotateZ(noise1(n, 4) * 0.05 * sh);
  camera.fov = cam.fov; camera.near = Math.max(0.02, dist * 0.004); camera.far = 2500;
  camera.updateProjectionMatrix();
  fx.setScale((H / 2) / Math.tan((camera.fov * Math.PI) / 360));
  return { s, lv, r, ball };
}

function frame(f) {
  const t = f / FPS;
  const shot = edit.shotAt(t);
  let info;
  // 3 sub-frames inside the shutter, clamped to this shot so cuts never blend
  for (let i = 0; i < SUBS.length; i++) {
    const ts = clamp(t + SUBS[i] * SHUTTER, shot.v0, shot.v1 - 1e-4);
    info = setScene(ts, shot);
    renderer.render(world.scene, camera);
    accG.globalAlpha = 1 / (i + 1);
    accG.drawImage(renderer.domElement, 0, 0);
  }
  info = setScene(t, shot);
  accG.globalAlpha = 1;
  outG.drawImage(acc, 0, 0);
  const pop = popTimes.filter((x) => x <= t + 1e-6);
  const popAge = pop.length ? t - pop[pop.length - 1] : 9;
  let flash = 0;
  for (const fl of flashes) { const a = t - fl.t; if (a >= 0 && a < 0.4) flash = Math.max(flash, fl.a * Math.exp(-a * 11)); }
  drawHud(outG, { t, shot, level: edit.levelAt(t), popAge, flash });
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  const hookEnd = edit.shots[0].v1;
  for (const im of sim.impacts) {
    for (const vt of edit.videoTimesOf(im.s)) {
      const sh = edit.shotAt(vt);
      ev.push({ type: 'impact', t: vt, level: im.level, r: im.rNew, final: im.final, hook: vt < hookEnd, rate: +((sh.s1 - sh.s0) / sh.dur).toFixed(3) });
    }
  }
  for (const h of sim.propHits) for (const vt of edit.videoTimesOf(h.s)) ev.push({ type: 'prop', t: vt, speed: +h.speed.toFixed(2) });
  edit.shots.forEach((s, i) => { if (i > 0) ev.push({ type: 'cut', t: s.v0, id: s.id, big: i === 1 }); });
  const fr = edit.shots.find((s) => s.freeze);
  ev.push({ type: 'freeze', t: fr.v0 });
  ev.push({ type: 'end', t: edit.total });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, v0: +s.v0.toFixed(3), v1: +s.v1.toFixed(3), s0: +s.s0.toFixed(3), s1: +s.s1.toFixed(3) })), impacts: sim.impacts, masses: sim.massLog });
window.__events = events;
