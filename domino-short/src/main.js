// Browser entry: simulate the chain once, then render any frame as a pure function
// of time: fixed viewing angle, one continuous pull-back, 3-sample motion blur.
import * as THREE from 'three';
import { simulate, sample } from './sim.js';
import { buildWorld } from './world.js';
import { buildEdit, FOV } from './edit.js';
import { drawHud } from './hud.js';
import { clamp, mulberry32 } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
const SUBS = [-1 / 3, 0, 1 / 3], SHUTTER = 0.5 / FPS;
let sim, world, edit, renderer, camera, out, outG, acc, accG, dust;

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  sim = await simulate({ maxT: 25 });
  edit = buildEdit(sim);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  world = buildWorld(renderer, sim.doms);
  camera = new THREE.PerspectiveCamera(FOV, W / H, 0.001, 400);
  dust = makeDust(world.scene);
  acc = document.createElement('canvas'); acc.width = W; acc.height = H; accG = acc.getContext('2d');
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

// dust kicked up along the line where the giant domino's face hits the floor
function makeDust(scene) {
  const last = sim.doms[sim.doms.length - 1], slam = edit.slam, rng = mulberry32(3), n = 700;
  const parts = Array.from({ length: n }, () => {
    const u = rng();
    return { x: last.x + last.t / 2 + u * last.h, z: (rng() - 0.5) * last.w, dir: rng() < 0.5 ? -1 : 1, v: 1 + rng() * 6 * (0.4 + u), vy: 0.5 + rng() * 3.5 * (0.3 + u), life: 1.5 + rng() * 2.5, size: 0.25 + rng() * 0.7, delay: (1 - u) * 0.05 };
  });
  const pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 1000 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=min(aSize*uScale/-mv.z, 700.0); vA=aAlpha; }',
    fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vec3(0.97,0.95,0.92), pow(1.0-r,2.0)*vA); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  return { parts, pos, size, alpha, geo, mat, slam };
}
function updateDust(s) {
  dust.parts.forEach((p, i) => {
    const a = s - dust.slam - p.delay;
    if (a <= 0 || a > p.life) { dust.alpha[i] = 0; dust.size[i] = 0; return; }
    const f = (1 - Math.exp(-2.2 * a)) / 2.2;
    dust.pos.set([p.x, 0.1 + p.vy * f, p.z + p.dir * p.v * f], i * 3);
    const tt = a / p.life; dust.size[i] = p.size * (1 + 3.5 * tt); dust.alpha[i] = 0.3 * Math.min(1, a / 0.08) * (1 - tt);
  });
  for (const k of ['position', 'aSize', 'aAlpha']) dust.geo.attributes[k].needsUpdate = true;
}

function setScene(t) {
  const s = edit.simAt(t);
  const f = sample(sim, s);
  // body 0 = pusher, then dominoes
  world.pusher.position.set(f[0], f[1], f[2]); world.pusher.quaternion.set(f[3], f[4], f[5], f[6]);
  world.pusherArm.position.set(f[0] - 0.15, f[1], f[2]); world.pusherArm.rotation.set(0, 0, Math.PI / 2);
  world.dominoMeshes.forEach((m, i) => { const o = (i + 1) * 7; m.position.set(f[o], f[o + 1], f[o + 2]); m.quaternion.set(f[o + 3], f[o + 4], f[o + 5], f[o + 6]); });
  const c = edit.camAt(t);
  camera.position.copy(c.pos); camera.lookAt(c.target);
  camera.near = Math.max(0.0008, c.F * 0.004); camera.far = Math.max(60, c.F * 25); camera.updateProjectionMatrix();
  world.fitShadow(new THREE.Vector3(c.target.x, 0, 0), Math.max(0.12, c.F * 0.75));
  updateDust(s);
  dust.mat.uniforms.uScale.value = (H / 2) / Math.tan((FOV * Math.PI) / 360);
  return s;
}

function frame(fi) {
  const t = fi / FPS, sh = edit.shotAt(t);
  for (let i = 0; i < SUBS.length; i++) {
    const ts = clamp(t + SUBS[i] * SHUTTER, sh.v0, sh.v1 - 1e-4);
    setScene(ts);
    renderer.render(world.scene, camera);
    accG.globalAlpha = 1 / (i + 1); accG.drawImage(renderer.domElement, 0, 0);
  }
  accG.globalAlpha = 1;
  const s = setScene(t);
  outG.drawImage(acc, 0, 0);
  const age = t - sh.v0;
  let flash = sh.id === 'main' ? Math.max(0, 0.7 * (1 - age / 0.2)) : 0;
  const slamA = s - edit.slam; if (!sh.end && slamA >= 0 && slamA < 0.08) flash = Math.max(flash, 0.25 * (1 - slamA / 0.08));
  drawHud(outG, { t, sh, doms: sim.doms, active: edit.aAt(s), rate: edit.rateVideo(t), flash });
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  // map a simulation time to every video time that shows it
  const vts = (s) => {
    const res = [];
    for (const sh of edit.shots) {
      if (sh.table) { for (let i = 0; i < sh.table.length - 1; i++) { const [t0, s0] = sh.table[i], [t1, s1] = sh.table[i + 1]; if (s >= s0 && s < s1) { res.push(t0 + ((s - s0) / (s1 - s0)) * (t1 - t0)); break; } } }
      else if (s >= sh.s0 && s < sh.s1) res.push(sh.v0 + ((s - sh.s0) / (sh.s1 - sh.s0)) * (sh.v1 - sh.v0));
    }
    return res;
  };
  const ev = [];
  for (const e of sim.events) {
    if (e.type !== 'strike' && e.type !== 'slam') continue;
    for (const vt of vts(e.t)) ev.push({ ...e, t: vt, simT: e.t, rate: +edit.rateVideo(vt).toFixed(3), h: e.type === 'strike' ? sim.doms[e.to].h : e.h, hook: vt < edit.shots[0].v1 });
  }
  for (const vt of vts(0.02)) ev.push({ type: 'tap', t: vt });
  ev.push({ type: 'cut', t: edit.shots[1].v0, big: true });
  ev.push({ type: 'endtext', t: edit.shots[2].v0 });
  ev.push({ type: 'end', t: edit.total });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, v0: s.v0, v1: s.v1 })), impacts: sim.events.filter((e) => e.type !== 'tip'), masses: sim.doms.map((d) => d.mass) });
