// Browser entry: simulate every lane once, then render any frame as a pure
// function of time with ONE fixed camera, 3-sample motion blur and the HUD.
import * as THREE from 'three';
import { simulateAll, pose, PLANETS, ROUNDS, laneX, TUBE_H, PLATE_Y, BALL_R, DROP } from './sim.js';
import { buildWorld } from './world.js';
import { buildEdit, CAMERA } from './edit.js';
import { drawHud } from './hud.js';
import { clamp, smooth, mulberry32 } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
const SUBS = [-1 / 3, 0, 1 / 3], SHUTTER = 0.5 / FPS;
let runs, world, edit, renderer, camera, out, outG, acc, accG, prev, prevG, results, lanesScreen, sparks;
const meshPool = new Map(); // `${round}:${lane}:${track}` -> mesh

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  runs = await simulateAll();
  edit = buildEdit();
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  world = buildWorld(renderer);
  camera = new THREE.PerspectiveCamera(CAMERA.fov, W / H, 0.05, 200);
  camera.position.set(...CAMERA.pos); camera.lookAt(...CAMERA.target);
  camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  const proj = (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; };
  lanesScreen = PLANETS.map((_, i) => ({ x: proj(laneX(i), 0).x, labelY: proj(laneX(i), TUBE_H + 0.92).y - 20, resultY: proj(laneX(i), -0.22).y + 40 }));
  // results per round: landing time, finishing place, survived
  results = runs.map((lanes) => {
    const order = lanes.map((L, i) => [L.landed, i]).sort((a, b) => a[0] - b[0]);
    return lanes.map((L, i) => ({ landed: L.landed, rank: order.findIndex((o) => o[1] === i), survived: L.survived, speed: L.impactSpeed }));
  });
  sparks = makeSparks(world.scene);
  for (const n of ['out', 'acc', 'prev']) { const c = document.createElement('canvas'); c.width = W; c.height = H; if (n === 'out') { out = c; outG = c.getContext('2d'); } else if (n === 'acc') { acc = c; accG = c.getContext('2d'); } else { prev = c; prevG = c.getContext('2d'); } }
}

// glints / sparks on breaks (vacuum: no dust, just fragments and hot sparks)
function makeSparks(scene) {
  const evs = [];
  runs.forEach((lanes, r) => lanes.forEach((L, i) => L.events.filter((e) => e.type === 'shatter' || e.type === 'plateBreak').forEach((e) => evs.push({ r, i, t: e.t, kind: e.type, speed: e.speed }))));
  const parts = [];
  evs.forEach((e, k) => { const rng = mulberry32(50 + k); const n = e.kind === 'shatter' ? 140 : 90; for (let j = 0; j < n; j++) { const a = rng() * Math.PI * 2, el = (rng() - 0.3) * 1.4; const sp = (0.25 + rng()) * Math.min(14, e.speed * 0.35); parts.push({ e, vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp, life: 0.15 + rng() * 0.35, size: 0.012 + rng() * 0.02 }); } });
  const n = parts.length, pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n), col = new Float32Array(n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  parts.forEach((p, j) => col.set(p.e.kind === 'shatter' ? [0.8, 1, 0.97] : [1, 0.7, 0.3], j * 3));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 1000 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying float vA; varying vec3 vC; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale/-mv.z; vA=aAlpha; vC=aColor; }',
    fragmentShader: 'varying float vA; varying vec3 vC; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vC, pow(1.0-r,1.4)*vA); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  return { parts, pos, size, alpha, geo, mat };
}
function updateSparks(round, s) {
  sparks.parts.forEach((p, j) => {
    const e = p.e, a = s - e.t;
    if (e.r !== round || a <= 0 || a > p.life) { sparks.alpha[j] = 0; sparks.size[j] = 0; return; }
    const g = PLANETS[e.i].g;
    const y0 = e.kind === 'shatter' ? PLATE_Y + BALL_R : PLATE_Y;
    sparks.pos.set([laneX(e.i) + Math.max(-0.33, Math.min(0.33, p.vx * a)), Math.max(0.02, y0 + p.vy * a - 0.5 * Math.min(g, 60) * a * a), Math.max(-0.33, Math.min(0.33, p.vz * a))], j * 3);
    sparks.size[j] = p.size; sparks.alpha[j] = 1 - a / p.life;
  });
  for (const n of ['position', 'aSize', 'aAlpha']) sparks.geo.attributes[n].needsUpdate = true;
}

function getMesh(r, i, k, kind, shardDef) {
  const key = `${r}:${i}:${k}`;
  let m = meshPool.get(key);
  if (!m) {
    if (kind === 'ball') m = new THREE.Mesh(world.ballGeo, world.ballMats[ROUNDS[r].mat]);
    else m = new THREE.Mesh(world.shardGeo(shardDef.pts), world.shardMats[kind]);
    m.castShadow = true; m.receiveShadow = true;
    world.lanes[i].group.add(m); meshPool.set(key, m);
  }
  return m;
}

function setScene(t, sh) {
  const r = sh.round, s = edit.simAt(t, sh);
  for (const m of meshPool.values()) m.visible = false;
  runs[r].forEach((L, i) => {
    const lane = world.lanes[i];
    L.tracks.forEach((tr, k) => {
      if (tr.kind === 'plate') { lane.plate.visible = tr.died === null || s < tr.died; return; }
      const P = pose(L, k, s);
      if (!P) return;
      if (tr.died !== null && s >= tr.died) return;
      if (s < tr.born) return;
      const m = getMesh(r, i, k, tr.kind, tr.kind === 'ball' ? null : L.shardDefs[tr.shard]);
      m.visible = true; m.position.set(P.p[0], P.p[1], P.p[2]); m.quaternion.set(P.q[0], P.q[1], P.q[2], P.q[3]);
    });
    // magnet holds the ball until release, then retracts upward
    const heldY = PLATE_Y + DROP + 2 * BALL_R + 0.05;
    const up = sh.held || s <= 0 ? 0 : Math.min(0.8, s * 6);
    lane.magnet.position.y = heldY + up;
    lane.magnetRing.material.color.set(sh.held || s <= 0 ? 0xff3b30 : 0x30343b);
    lane.globe.rotation.y = t * 0.4;
  });
  updateSparks(r, s);
  sparks.mat.uniforms.uScale.value = (H / 2) / Math.tan((camera.fov * Math.PI) / 360);
  return s;
}

function renderShot(t, sh, g) {
  for (let i = 0; i < SUBS.length; i++) {
    const ts = clamp(t + SUBS[i] * SHUTTER, sh.v0, sh.v1 - 1e-4);
    setScene(ts, sh);
    renderer.render(world.scene, camera);
    g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  return setScene(t, sh);
}

function frame(f) {
  const t = f / FPS, sh = edit.shotAt(t);
  const s = renderShot(t, sh, accG);
  outG.drawImage(acc, 0, 0);
  const age = t - sh.v0;
  if (sh.fadeIn && age < 0.3) { const i = edit.shots.indexOf(sh), pv = edit.shots[i - 1]; renderShot(pv.v1 - 1e-3, pv, prevG); outG.globalAlpha = 1 - smooth(age / 0.3); outG.drawImage(prev, 0, 0); outG.globalAlpha = 1; setScene(t, sh); }
  let flash = 0;
  if (sh.flashIn) flash = Math.max(0, 0.75 * (1 - age / 0.2));
  // short flash when something breaks
  runs[sh.round].forEach((L) => L.events.filter((e) => e.type === 'shatter' || e.type === 'plateBreak').forEach((e) => { const a = s - e.t; if (a >= 0 && a < 0.04 && !sh.held) flash = Math.max(flash, 0.12 * (1 - a / 0.04)); }));
  drawHud(outG, { t, sh, s, lanesScreen, planets: PLANETS, results: results[sh.round], flash });
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  runs.forEach((lanes, r) => lanes.forEach((L, i) => {
    for (const e of L.events) for (const vt of edit.videoTimesOf(r, e.t)) { const sh = edit.shotAt(vt); ev.push({ ...e, t: vt, simT: e.t, lane: i, round: r, mat: ROUNDS[r].mat, rate: +((sh.s1 - sh.s0) / sh.dur).toFixed(3), hook: !!sh.hook }); }
  }));
  for (const sh of edit.shots) {
    if (!sh.held && sh.s0 === 0) ev.push({ type: 'release', t: sh.v0, round: sh.round, hook: !!sh.hook });
    if (sh !== edit.shots[0]) ev.push({ type: 'cut', t: sh.v0, id: sh.id });
  }
  ev.push({ type: 'end', t: edit.total });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, v0: s.v0, v1: s.v1, s0: s.s0, s1: s.s1, round: s.round })), impacts: results, masses: null });
