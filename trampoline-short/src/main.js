// Browser entry: loads the precomputed simulation, renders any frame as a pure
// function of time (3-sample motion blur, crossfades between experiments) and
// draws the minimal captions.
import * as THREE from 'three';
import { buildLab, ballMaterial } from './lab.js';
import { buildEdit } from './edit.js';
import { drawHud } from './hud.js';
import { clamp, smooth, mulberry32 } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30, HZ = 240;
const SUBS = [-1 / 3, 0, 1 / 3], SHUTTER = 0.5 / FPS;
let meta, bins = [], edit, renderer, lab, camera, balls = [], ballMesh, anchors, dust;
let acc, accG, prev, prevG, out, outG;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) {
    const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff);
  }
  meta = await (await fetch('sim/meta.json')).json();
  for (let k = 0; k < meta.experiments.length; k++) bins.push(new Float32Array(await (await fetch(`sim/exp${k}.bin`)).arrayBuffer()));
  edit = buildEdit(meta);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  lab = buildLab(renderer, meta);
  camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 200);
  const P = meta.P;
  balls = meta.experiments.map((ex) => ballMaterial(ex));
  ballMesh = new THREE.Mesh(new THREE.SphereGeometry(P.ballR, 96, 64), balls[0]);
  ballMesh.castShadow = true; ballMesh.receiveShadow = true; lab.scene.add(ballMesh);
  anchors = meta.mesh.attach.map((n) => { const p = meta.mesh.pts[n]; const a = Math.atan2(p[1], p[0]); return new THREE.Vector3(Math.cos(a) * (P.frameR - 0.035), P.frameY, Math.sin(a) * (P.frameR - 0.035)); });
  dust = makeDust(lab.scene);
  for (const c of ['acc', 'prev', 'out']) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; if (c === 'acc') { acc = cv; accG = cv.getContext('2d'); } else if (c === 'prev') { prev = cv; prevG = cv.getContext('2d'); } else { out = cv; outG = cv.getContext('2d'); } }
}

// subtle analytic dust puff where the 1000 kg ball meets the floor
function makeDust(scene) {
  const n = 260, rng = mulberry32(5);
  const parts = Array.from({ length: n }, () => ({ a: rng() * Math.PI * 2, v: 0.6 + rng() * 2.2, vy: 0.1 + rng() * 0.6, s: 0.08 + rng() * 0.14, life: 1.2 + rng() * 1.6 }));
  const pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 1000 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale/-mv.z; vA=aAlpha; }',
    fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vec3(0.72,0.72,0.74), pow(1.0-r,1.6)*vA); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  return { parts, pos, size, alpha, geo, mat, pts };
}
function updateDust(k, s) {
  const fl = k === 3 ? meta.experiments[3].events.find((e) => e.type === 'floor') : null;
  dust.parts.forEach((q, i) => {
    const a = fl ? s - fl.t : -1;
    if (a <= 0 || a > q.life) { dust.alpha[i] = 0; dust.size[i] = 0; return; }
    const f = (1 - Math.exp(-2.4 * a)) / 2.4;
    const r = 0.45 + q.v * f;
    dust.pos.set([Math.cos(q.a) * r, 0.04 + q.vy * f, Math.sin(q.a) * r], i * 3);
    const t = a / q.life; dust.size[i] = q.s * (1 + 3 * t); dust.alpha[i] = 0.32 * Math.min(1, a / 0.05) * (1 - t);
  });
  for (const n of ['position', 'aSize', 'aAlpha']) dust.geo.attributes[n].needsUpdate = true;
}

function sampleIdx(k, s) {
  const ex = meta.experiments[k];
  const x = clamp(s * HZ, 0, ex.SN - 1.0001);
  return { i0: Math.floor(x), f: x - Math.floor(x) };
}

function setScene(t, sh) {
  const k = sh.exp, ex = meta.experiments[k], buf = bins[k], st = ex.stride, N = ex.N, S = ex.S, P = meta.P;
  const s = sh.lift ? 0 : edit.simAt(t, sh);
  const { i0, f } = sampleIdx(k, s);
  const a = i0 * st, b = (i0 + 1) * st;
  const L = (o) => buf[a + o] + (buf[b + o] - buf[a + o]) * f;
  // fabric
  const pos = lab.matMesh.geometry.attributes.position.array;
  for (let i = 0; i < N * 3; i++) pos[i] = L(i);
  lab.matMesh.geometry.attributes.position.needsUpdate = true;
  lab.matMesh.geometry.computeVertexNormals();
  // ball
  const bo = N * 3;
  let bx = L(bo), by = L(bo + 1), bz = L(bo + 2);
  const q = new THREE.Quaternion(buf[a + bo + 3], buf[a + bo + 4], buf[a + bo + 5], buf[a + bo + 6]).slerp(new THREE.Quaternion(buf[b + bo + 3], buf[b + bo + 4], buf[b + bo + 5], buf[b + bo + 6]), f);
  const heldY = P.frameY + P.dropH + P.ballR;
  if (sh.lift) {
    const p = clamp((t - sh.v0) / sh.dur, 0, 1);
    const y0 = pos[1] + P.ballR + 0.03;
    by = y0 + (heldY - y0) * smooth(p / 0.85);
    q.setFromAxisAngle(Y, p * 0.6);
  }
  ballMesh.material = balls[k];
  ballMesh.position.set(bx, by, bz); ballMesh.quaternion.copy(q);
  // magnet + cable: holds the ball until release, then retracts
  const magY = (sh.lift || s <= 0 ? by : heldY) + P.ballR + 0.06 + (s > 0 ? 14 * s : 0);
  lab.magnet.position.set(0, magY, 0);
  lab.magnetRing.material.color.set(sh.lift || s <= 0 ? 0xff3b30 : 0x3a3f45);
  const top = 16;
  lab.cable.scale.set(1, top - magY, 1); lab.cable.position.set(0, (top + magY) / 2 + 0.06, 0);
  // springs: attached (stretched between frame and fabric) or flying debris
  const so = N * 3 + 7 + S * 7;
  for (let i = 0; i < S; i++) {
    const len0 = buf[a + so + i], len1 = buf[b + so + i];
    if (len0 > 0) {
      const n = meta.mesh.attach[i] * 3;
      const B = new THREE.Vector3(pos[n], pos[n + 1], pos[n + 2]);
      const A = anchors[i];
      const d = B.clone().sub(A); const len = d.length();
      tmpQ.setFromUnitVectors(Y, d.divideScalar(len));
      tmpM.compose(A, tmpQ, tmpS.set(1, len, 1));
    } else {
      const d0 = N * 3 + 7 + i * 7;
      const useB = len1 === 0 && buf[b + d0 + 6] !== 0 ? b : a;
      const px = L(d0), py = L(d0 + 1), pz = L(d0 + 2);
      tmpQ.set(buf[useB + d0 + 3], buf[useB + d0 + 4], buf[useB + d0 + 5], buf[useB + d0 + 6]).normalize();
      const off = new THREE.Vector3(0, -0.13, 0).applyQuaternion(tmpQ);
      tmpM.compose(new THREE.Vector3(px, py, pz).add(off), tmpQ, tmpS.set(1, 0.26, 1));
    }
    lab.springs.setMatrixAt(i, tmpM);
  }
  lab.springs.instanceMatrix.needsUpdate = true;
  updateDust(k, s);
  // camera
  const p = clamp((t - sh.v0) / sh.dur, 0, 1);
  const c = sh.cam(p);
  camera.position.copy(c.pos); camera.lookAt(c.target); camera.fov = c.fov; camera.updateProjectionMatrix();
  dust.mat.uniforms.uScale.value = (H / 2) / Math.tan((camera.fov * Math.PI) / 360);
  return { s, k };
}

function renderShot(t, sh, g) {
  for (let i = 0; i < SUBS.length; i++) {
    const ts = clamp(t + SUBS[i] * SHUTTER, sh.v0, sh.v1 - 1e-4);
    setScene(ts, sh);
    renderer.render(lab.scene, camera);
    g.globalAlpha = 1 / (i + 1); g.drawImage(renderer.domElement, 0, 0);
  }
  g.globalAlpha = 1;
  return setScene(t, sh);
}

function frame(f) {
  const t = f / FPS;
  const sh = edit.shotAt(t);
  const info = renderShot(t, sh, accG);
  outG.drawImage(acc, 0, 0);
  // soft crossfade into a new experiment
  const XF = 0.25;
  if (sh.xfade && t - sh.v0 < XF) {
    const i = edit.shots.indexOf(sh);
    const pv = edit.shots[i - 1];
    renderShot(pv.v1 - 1e-3, pv, prevG);
    outG.globalAlpha = 1 - smooth((t - sh.v0) / XF);
    outG.drawImage(prev, 0, 0); outG.globalAlpha = 1;
    setScene(t, sh);
  }
  drawHud(outG, { t, sh, s: info.s, meta, edit, camera });
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const evs = [];
  for (const sh of edit.shots) {
    if (sh !== edit.shots[0]) evs.push({ type: 'cut', t: sh.v0, xfade: !!sh.xfade, id: sh.id });
    if (sh.lift) evs.push({ type: 'lift', t: sh.v0, dur: sh.dur, mass: meta.experiments[sh.exp].mass });
    if (sh.id.startsWith('drop')) evs.push({ type: 'release', t: sh.v0, mass: meta.experiments[sh.exp].mass });
  }
  meta.experiments.forEach((ex, k) => {
    for (const e of ex.events) {
      if (!['contact', 'snap', 'floor', 'leave'].includes(e.type)) continue;
      for (const vt of edit.videoTimesOf(k, e.t)) {
        const sh = edit.shotAt(vt);
        evs.push({ ...e, t: vt, simT: e.t, mass: ex.mass, rate: +((sh.s1 - sh.s0) / sh.dur).toFixed(4), exp: k });
      }
    }
    // deepest point of each impact (fabric + spring stretch peak)
    for (const vt of edit.videoTimesOf(k, ex.summary.minBallT)) { const sh = edit.shotAt(vt); evs.push({ type: 'bottom', t: vt, mass: ex.mass, sag: ex.summary.maxSag, rate: +((sh.s1 - sh.s0) / sh.dur).toFixed(4), contactT: null, exp: k }); }
  });
  evs.push({ type: 'end', t: edit.total });
  return evs.sort((x, y) => x.t - y.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, exp: s.exp, v0: +s.v0.toFixed(3), v1: +s.v1.toFixed(3), s0: +s.s0.toFixed(4), s1: +s.s1.toFixed(4) })), summaries: meta.experiments.map((e) => e.summary) });
