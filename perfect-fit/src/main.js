// Browser entry: plays the precomputed Rapier fits from ONE fixed camera,
// 3-sample motion blur, plate swaps, gripper, HUD.
import * as THREE from 'three';
import SIM from '../build/sim.json';
import { PIECE_H, DROP, PLATE } from './sim.js';
import { buildScene } from './scene.js';
import { buildEdit, CAMERA, TRANS } from './edit.js';
import { drawHud } from './hud.js';
import { clamp, smooth, easeOutCubic } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
const SUBS = [-1 / 3, 0, 1 / 3], SHUTTER = 0.5 / FPS;
let S, edit, renderer, camera, out, outG, acc, accG;

function sample(run, s) {
  const x = clamp(s * SIM.HZ, 0, run.frames.length - 1.001), i = Math.floor(x), f = x - i;
  const a = run.frames[i], b = run.frames[i + 1];
  const p = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * f);
  const qa = new THREE.Quaternion(a[3], a[4], a[5], a[6]), qb = new THREE.Quaternion(b[3], b[4], b[5], b[6]);
  return { p, q: qa.slerp(qb, f) };
}

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  edit = buildEdit(SIM);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  S = buildScene(renderer, SIM.stations);
  camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.02, 30);
  camera.position.set(...CAMERA.pos); camera.lookAt(...CAMERA.target);
  acc = document.createElement('canvas'); acc.width = W; acc.height = H; accG = acc.getContext('2d');
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

function setScene(t) {
  const sh = edit.shotAt(t), i = sh.st, run = SIM.stations[i];
  S.plates.forEach((m) => (m.visible = false)); S.pieces.forEach((m) => (m.visible = false));
  const holdY = DROP + PIECE_H / 2;
  // plates
  if (sh.trans) {
    const p = easeOutCubic((t - sh.v0) / TRANS);
    S.plates[i].visible = true; S.plates[i].position.x = (1 - p) * 1.25;
    if (i > 0) { S.plates[i - 1].visible = true; S.plates[i - 1].position.x = -p * 1.25; }
  } else { S.plates[i].visible = true; S.plates[i].position.x = 0; }
  // piece + gripper
  const piece = S.pieces[i];
  let gripY, fingerOpen = 0, gripVisible = true;
  if (sh.trans) {
    const p = easeOutCubic((t - sh.v0) / TRANS);
    const s0 = sample(run, 0);
    piece.visible = true; piece.position.set(s0.p[0], s0.p[1] + (1 - p) * 0.9, s0.p[2]); piece.quaternion.copy(s0.q);
    gripY = s0.p[1] + PIECE_H / 2 + 0.018 + (1 - p) * 0.9;
    S.gripper.position.x = s0.p[0]; S.gripper.position.z = s0.p[2];
  } else {
    const s = edit.simAt(t, sh);
    const P = sample(run, s);
    piece.visible = true; piece.position.set(...P.p); piece.quaternion.copy(P.q);
    const s0 = sample(run, 0);
    fingerOpen = clamp(s / 0.03, 0, 1);
    gripY = s0.p[1] + PIECE_H / 2 + 0.018 + Math.max(0, s - 0.03) * 5;
    S.gripper.position.x = s0.p[0]; S.gripper.position.z = s0.p[2];
    if (sh.hook || sh.end || s > 0.5) gripVisible = false;
  }
  S.gripper.visible = gripVisible; S.gripper.position.y = gripY;
  S.fingers.forEach((f, k) => { f.position.x = (k ? 1 : -1) * (0.02 + fingerOpen * 0.02); f.rotation.z = (k ? -1 : 1) * fingerOpen * 0.4; });
  // backdrop picks up a hint of the shape's colour
  S.backColor.set(0xcfc3b7).lerp(new THREE.Color(run.color), 0.12);
  return { sh, i };
}

function frame(fi) {
  const t = fi / FPS, sh = edit.shotAt(t);
  for (let k = 0; k < SUBS.length; k++) {
    setScene(clamp(t + SUBS[k] * SHUTTER, sh.v0, sh.v1 - 1e-4));
    renderer.render(S.scene, camera);
    accG.globalAlpha = 1 / (k + 1); accG.drawImage(renderer.domElement, 0, 0);
  }
  accG.globalAlpha = 1;
  setScene(t);
  outG.drawImage(acc, 0, 0);
  // progress: fraction of each pass animation (0 before, ramps to 1 after it drops through)
  const passed = SIM.stations.map((st, k) => {
    if (sh.hook) return 0;
    if (k < sh.st) return 1;
    if (k > sh.st || sh.trans) return 0;
    const s = edit.simAt(t, sh); return clamp((s - st.through) / 0.12, 0, 1);
  });
  let flash = 0;
  if (sh.id === 'in0') flash = Math.max(0, 0.6 * (1 - (t - sh.v0) / 0.18));
  drawHud(outG, { t, sh, colors: SIM.stations.map((s) => s.color), passed, rate: edit.rateAt(t, sh), flash });
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  SIM.stations.forEach((st, k) => {
    for (const e of st.events) for (const vt of edit.videoTimesOf(k, e.t)) ev.push({ ...e, t: vt, simT: e.t, station: k, shape: st.id, rate: +edit.rateAt(vt).toFixed(3), hook: edit.shotAt(vt).hook || false });
  });
  for (const sh of edit.shots) {
    if (sh.trans) ev.push({ type: 'slide', t: sh.v0, station: sh.st });
    if (sh.id.startsWith('fit')) ev.push({ type: 'release', t: sh.v0, station: sh.st });
    if (sh.id === 'in0') ev.push({ type: 'cut', t: sh.v0 });
  }
  ev.push({ type: 'end', t: edit.total });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, v0: s.v0, v1: s.v1 })), impacts: SIM.stations.map((s) => ({ id: s.id, entered: s.entered, through: s.through })), masses: null });
