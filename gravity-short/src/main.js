// Browser entry: builds the lab, runs the deterministic frame loop and
// composites each frame. Driven frame-by-frame by render/render.mjs.
import * as THREE from 'three';
import { W, H, FPS, PT } from './constants.js';
import { buildLab } from './scene.js';
import { initPhysics, Sim } from './physics.js';
import { Effects } from './effects.js';
import { CameraDirector } from './camera.js';
import { Overlay, levelColor } from './overlay.js';
import { SEGMENTS, segmentAt, timescaleAt, shotAt } from './timeline.js';
import { clamp, smooth } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import inter8Url from '@fontsource/inter/files/inter-latin-800-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2';
import mono8Url from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

let R, renderer, lab, camera, director, overlay, out, g2d;
let seg = null, segFrame0 = 0, cur = -1, sim = null, fx = null, objs = [];
let flash = 0, caption = null, brokeMats = new Set(), lastTs = 1;
const events = [];
const qc = { penetrations: 0, maxBodies: 0, gravityLog: [] };

function emit(e) { events.push(e); }

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['InterX', inter8Url, 800], ['JBMono', monoUrl, 700], ['JBMono', mono8Url, 800]]) {
    const ff = new FontFace(fam, `url(${url})`, { weight: String(w) });
    await ff.load(); document.fonts.add(ff);
  }
  R = await initPhysics();
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  lab = buildLab(renderer);
  camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 80);
  camera.setViewOffset(W, H, 0, -0.09 * H, W, H); // push the subject below the HUD
  director = new CameraDirector(camera);
  overlay = new Overlay();
  out = document.createElement('canvas'); out.width = W; out.height = H;
  g2d = out.getContext('2d');
  document.body.appendChild(out);
}

function startSegment(s) {
  if (sim) sim.dispose();
  if (fx) { for (const p of [fx.dust, fx.spark, fx.glint]) { lab.scene.remove(p.points); p.points.geometry.dispose(); } }
  seg = s; segFrame0 = Math.round(s.start * FPS);
  // drop events from a previous (re)simulation of this segment
  for (let i = events.length - 1; i >= 0; i--) if (events[i].frame >= segFrame0 && events[i].frame < Math.round(s.end * FPS)) events.splice(i, 1);
  sim = new Sim(R, lab.scene, s.seed);
  sim.setGravity(s.g);
  fx = new Effects(lab.scene, s.seed);
  objs = s.objects().map((spec) => ({ spec, o: sim.add(spec), released: false }));
  const holds = objs.filter((x) => !x.spec.bob).map((x) => ({ x: x.spec.pos[0], z: x.spec.pos[2], y: x.spec.pos[1] + (x.spec.shape === 'ball' ? x.spec.r : x.spec.shape === 'cyl' ? x.spec.h / 2 : x.spec.size[1] / 2) }));
  lab.buildRig(holds);
  if (holds.length) sim.addRigPosts(Math.max(...holds.map((h) => h.y)) + 0.55);
  director.trauma = 0; director.shotId = null;
  flash = s.start > 0 ? 0.55 : 0; caption = null; brokeMats = new Set(); lastTs = 1;
  overlay.lastInt = null;

  sim.onImpact = (info) => {
    fx.impact(info, sim.gMul);
    const E = info.energy;
    director.addTrauma(clamp((Math.log10(E + 1) - 3.4) * 0.16, 0, 0.45));
    const p = new THREE.Vector3(info.point.x, info.point.y, info.point.z).project(camera);
    emit({ type: 'impact', frame: cur, t: info.videoTime, mat: info.matA === 'static' ? info.matB : info.matA, other: info.matA === 'static' ? 'static' : info.matB,
      speed: +info.speed.toFixed(2), energy: Math.round(E), ts: +lastTs.toFixed(3), pan: +clamp(p.x, -1, 1).toFixed(2), frag: !!((info.a && info.a.frag) || (info.b && info.b.frag)) });
  };
  sim.onBreak = (br) => {
    fx.shatter(br, sim.gMul);
    director.addTrauma(0.3);
    const p = new THREE.Vector3(br.point.x, br.point.y, br.point.z).project(camera);
    emit({ type: 'break', frame: cur, t: br.info.videoTime, mat: br.obj.mat, speed: +br.info.speed.toFixed(2), ts: +lastTs.toFixed(3), pan: +clamp(p.x, -1, 1).toFixed(2) });
    if (seg.breakCaptions && !brokeMats.has(br.obj.mat)) {
      brokeMats.add(br.obj.mat);
      const txt = { glass: 'GLASS SHATTERS', wood: 'WOOD SPLITS', concrete: 'CONCRETE CRACKS' }[br.obj.mat];
      if (txt && (!caption || caption.age > 1.2)) caption = { text: txt, age: 0, t0: br.info.videoTime };
    }
  };
  if (s.start > 0) emit({ type: 'gravity', frame: segFrame0, t: s.start + 0.02, g: s.g, seg: s.id });
}

function ctx() {
  return {
    pos: (id) => { const x = objs.find((o) => o.spec.id === id); return x ? sim.position(x.o) : new THREE.Vector3(0, PT + 1, 0); },
  };
}

// Advance the world to frame f (state after f is ready to draw).
function advance(f) {
  const t = f / FPS;
  const s = segmentAt(t);
  if (s !== seg || f !== cur + 1) {
    startSegment(s);
    cur = segFrame0 - 1;
    while (cur < f - 1) step(cur + 1, false);
  }
  step(f, true);
}

function step(f, forDraw) {
  cur = f;
  const t = f / FPS, u = t - seg.start, dtv = 1 / FPS;
  const ts = timescaleAt(seg, u + 0.5 / FPS);
  if (ts < 0.9 && lastTs >= 0.9) emit({ type: 'slow', frame: f, t, ts });
  if (ts >= 0.9 && lastTs < 0.9 && ts > 0) emit({ type: 'fast', frame: f, t });
  if (seg.freezeAt !== undefined && ts === 0 && lastTs > 0) { emit({ type: 'freeze', frame: f, t }); flash = 0.85; }
  lastTs = ts;

  // releases
  let releasedNow = 0;
  objs.forEach((x, i) => {
    if (!x.released && u >= x.spec.release) {
      x.released = true; releasedNow++;
      sim.release(x.o, null);
      if (!x.spec.bob) lab.setMagnet(objs.filter((y) => !y.spec.bob).indexOf(x), false);
    }
    if (!x.released && x.spec.bob) {
      x.o.wrap.position.y = x.spec.pos[1] + Math.sin(u * 5.0) * 0.035;
      x.o.mesh.rotation.y = u * 0.8;
    }
  });
  if (releasedNow) emit({ type: 'release', frame: f, t, n: releasedNow, hook: seg.id === 'hook' });

  // finale field ticks
  if (seg.finale) {
    const a = Math.round(seg.display(u)), b = Math.round(seg.display(u - dtv));
    if (u > 0.6 && a !== b && u < 2.2) emit({ type: 'tick', frame: f, t, g: a });
  }
  // physics
  const simDt = ts * dtv;
  if (simDt > 0) {
    const n = Math.max(1, Math.ceil(simDt / (1 / 1200) - 1e-9));
    const h = simDt / n;
    for (let i = 0; i < n; i++) sim.step(h, t + (i / n) * dtv);
    fx.update(simDt, 9.81 * sim.gMul);
  }
  sim.sync();
  const pen = sim.penetrationCheck();
  qc.penetrations += pen;
  qc.maxBodies = Math.max(qc.maxBodies, sim.objs.filter((o) => o.alive && o.body).length);

  // camera
  const sh = shotAt(seg, u);
  const shot = sh.fn(u, ctx());
  director.update(seg.id + ':' + sh.id, shot, dtv, t, ts > 0);
  fx.setScale((H / 2) / Math.tan((camera.fov * Math.PI) / 360));

  // display + timers
  const gd = seg.display(u);
  lab.updateDisplay(`${gd < 1.5 ? (Math.round(gd * 10) / 10).toFixed(1) : Math.round(gd)}×`, levelColor(gd));
  flash *= 0.78;
  if (caption) caption.age += dtv;
  qc.gravityLog[f] = +gd.toFixed(3);
}

function draw(f) {
  const t = f / FPS, u = t - seg.start;
  const ts = timescaleAt(seg, u + 0.5 / FPS);
  renderer.render(lab.scene, camera);
  const frozen = seg.finale && u >= seg.freezeAt;
  if (frozen) {
    const k = smooth((u - seg.freezeAt) / 0.4);
    g2d.filter = `saturate(${1 - 0.35 * k}) contrast(${1 + 0.12 * k})`;
  } else g2d.filter = 'none';
  g2d.drawImage(renderer.domElement, 0, 0);
  g2d.filter = 'none';
  const fade = Math.max(seg.finale ? smooth((u - 10.25) / 0.7) : 0, 0);
  overlay.draw(g2d, { t, u, seg, gDisp: seg.display(u), ts, caption, flash: Math.min(1, flash), fade });
}

window.__init = init;
window.__frame = (f, quality = 0.93) => {
  advance(f);
  draw(f);
  return out.toDataURL('image/jpeg', quality);
};
window.__events = (a, b) => events.filter((e) => e.frame >= a && e.frame < b);
window.__qc = () => qc;
window.__segments = () => SEGMENTS.map((s) => ({ id: s.id, start: s.start, end: s.end, g: s.g }));
