// Galton board renderer: ONE fixed front camera. Hook = the finished curve, then a
// fast rewind; main = the pour (1x then 1.6x); end = theoretical bell curve overlay.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clamp, easeOutBack, smooth } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
let META, POS, B, renderer, scene, camera, beads, out, outG, edit;

function buildEdit() {
  const last = (META.frames - 1) / META.REC_HZ;
  const shots = [
    { id: 'hook', v0: 0, v1: 1.2, map: () => last },
    { id: 'rewind', v0: 1.2, v1: 2.1, map: (u) => last * (1 - smooth(u / 0.9)) },
    { id: 'pour1', v0: 2.1, v1: 6.1, map: (u) => u },                // real time
    { id: 'pour2', v0: 6.1, v1: 15.6, map: (u) => 4 + u * 1.7 },   // 1.7x
  ];
  const endS = Math.min(last, 4 + 9.5 * 1.7);
  shots.push({ id: 'end', v0: 15.6, v1: 18.8, map: () => endS });
  return { shots, total: 18.8, at: (t) => { const sh = shots.find((s) => t < s.v1) || shots[shots.length - 1]; return { sh, s: sh.map(t - sh.v0) }; } };
}

async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  META = await (await fetch('meta.json')).json();
  POS = new Float32Array(await (await fetch('sim.bin')).arrayBuffer());
  B = META.B; edit = buildEdit();
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x15171c);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-0.5, 1.5, 1.2); scene.add(key);
  const half = B.width / 2, T = B.gapZ / 2;
  // back panel (dark walnut), brass pegs, dividers, frame
  const wood = new THREE.MeshStandardMaterial({ color: 0x2b1d15, roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(B.width + 0.06, 0.86), wood); back.position.set(0, 0.42, -T - 0.0001); scene.add(back);
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4ad62, metalness: 1, roughness: 0.25 });
  for (const [x, y] of META.pegs) { const p = new THREE.Mesh(new THREE.CylinderGeometry(B.pegR, B.pegR, B.gapZ, 20), brass); p.rotation.x = Math.PI / 2; p.position.set(x, y, 0); scene.add(p); }
  const divMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.6, roughness: 0.15, transparent: true, opacity: 0.5 });
  for (let k = 1; k < B.bins; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.0024, B.binTop, B.gapZ), divMat); d.position.set(-half + k * B.dx, B.binTop / 2, 0); scene.add(d); }
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.45 });
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.86, B.gapZ + 0.03), frameMat); s.position.set(sx * (half + 0.01), 0.42, 0); scene.add(s); }
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(B.width + 0.04, 0.02, B.gapZ + 0.03), frameMat); bottom.position.set(0, -0.01, 0); scene.add(bottom);
  // hopper
  const hop = new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.8, roughness: 0.3 });
  for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.006, B.gapZ), hop); h.position.set(sx * 0.072, B.nozzleY + 0.01, 0); h.rotation.z = sx * 0.55; scene.add(h); }
  // glass front with a soft sheen
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(B.width, 0.86), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.08, envMapIntensity: 1.2 }));
  glass.position.set(0, 0.42, T + 0.002); scene.add(glass);
  // beads (rainbow by release order)
  beads = new THREE.InstancedMesh(new THREE.SphereGeometry(B.r, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1 }), B.n);
  const c = new THREE.Color();
  for (let i = 0; i < B.n; i++) beads.setColorAt(i, c.setHSL((i / B.n) * 0.85, 0.9, 0.55));
  scene.add(beads);
  camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 10);
  camera.position.set(0, 0.405, 1.62); camera.lookAt(0, 0.395, 0);
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
function setBeads(s) {
  const x = clamp(s * META.REC_HZ, 0, META.frames - 1.001), k = Math.floor(x), f = x - k;
  const o0 = k * B.n * 3, o1 = (k + 1) * B.n * 3;
  for (let i = 0; i < B.n; i++) {
    const a = POS[o0 + i * 3], b = POS[o1 + i * 3];
    if (Number.isNaN(a)) { m4.makeScale(0, 0, 0); beads.setMatrixAt(i, m4); continue; }
    const bx = Number.isNaN(b) ? a : b;
    v.set(a + (bx - a) * f, POS[o0 + i * 3 + 1] + ((Number.isNaN(b) ? POS[o0 + i * 3 + 1] : POS[o1 + i * 3 + 1]) - POS[o0 + i * 3 + 1]) * f, POS[o0 + i * 3 + 2]);
    m4.compose(v, q, one); beads.setMatrixAt(i, m4);
  }
  beads.instanceMatrix.needsUpdate = true;
}

function frame(fi) {
  const t = fi / FPS, { sh, s } = edit.at(t);
  setBeads(s); renderer.render(scene, camera); outG.drawImage(renderer.domElement, 0, 0);
  const g = outG, age = t - sh.v0;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.4)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const txt = (text, y, size, fill, bg, sc, a = 1) => { if (a <= 0 || sc <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, y); g.scale(sc, sc); g.font = `900 ${size}px "InterX", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width; if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2 - 26, -size * 0.6, w + 52, size * 1.18, 20); g.fill(); } else { g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); } g.fillStyle = fill; g.fillText(text, 0, 2); g.restore(); };
  if (sh.id === 'hook' || sh.id === 'rewind') { const a0 = t; txt('1,000 RANDOM BOUNCES.', 150, 80, '#ffffff', null, easeOutBack(a0 / 0.3)); txt('SAME SHAPE EVERY TIME', 255, 74, '#11131a', '#ffd43b', easeOutBack((a0 - 0.15) / 0.3), a0 > 0.15 ? 1 : 0); }
  if (sh.id === 'rewind') { g.save(); g.globalAlpha = 0.85; g.font = `800 44px "JBMono", monospace`; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText('◀◀ REWIND', W / 2, 1700); g.restore(); g.fillStyle = 'rgba(120,150,255,0.06)'; g.fillRect(0, 0, W, H); }
  if (sh.id === 'pour2') { g.save(); g.globalAlpha = 0.7; g.font = `800 28px "JBMono", monospace`; g.fillStyle = '#ffffff'; g.fillText('1.7× SPEED', W - 230, 1730); g.restore(); }
  if (sh.id === 'end') {
    // theoretical binomial curve drawn over the bins
    const n = B.rows, total = META.hist.reduce((a, b) => a + b, 0);
    const proj = (x, y) => { const p = new THREE.Vector3(x, y, B.gapZ / 2).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
    const rowH = (B.dx * B.gapZ) / (3.3 * B.r * B.r * Math.PI * 0.7 * 4 / 3 / (2 * B.r)); // approx bead count per metre of bin height
    const perHeight = (B.dx / (2 * B.r)) * (B.gapZ / (2 * B.r)) / (2 * B.r * 0.87);
    const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };
    const prog = smooth(age / 1.2);
    const mu0 = n / 2, sd0 = Math.sqrt(n) / 2, peakPx = 1 / (sd0 * Math.sqrt(2 * Math.PI));
    // measured pile height in the centre bin (from the final simulated positions)
    const lastK = (META.frames - 1) * B.n * 3; let pileTop = 0; const cx = 0;
    for (let i = 0; i < B.n; i++) { const x = POS[lastK + i * 3], y = POS[lastK + i * 3 + 1]; if (Math.abs(x - cx) < B.dx / 2 && y < B.binTop && y > pileTop) pileTop = y; }
    pileTop += B.r;
    g.save(); g.lineWidth = 8; g.strokeStyle = '#ffd43b'; g.shadowColor = '#ffd43b'; g.shadowBlur = 18; g.beginPath();
    const steps = 120;
    for (let j = 0; j <= steps * prog; j++) {
      const kf = (j / steps) * n; const k0 = Math.floor(kf), fr = kf - k0;
      const pk = (k) => choose(n, Math.max(0, Math.min(n, k))) / Math.pow(2, n);
      // smooth interpolation of the binomial (normal approx) for a nice curve
      const mu = n / 2, sd = Math.sqrt(n) / 2, px = Math.exp(-((kf - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
      const hgt = (px / peakPx) * pileTop;
      const x = -B.width / 2 + (kf + 0.5) * B.dx;
      const [sx, sy] = proj(x, Math.min(hgt, B.binTop + 0.05));
      if (j === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
    }
    g.stroke(); g.restore();
    txt('IT\'S ALWAYS A', 160, 96, '#ffffff', null, easeOutBack((age - 0.6) / 0.3), age > 0.6 ? 1 : 0);
    txt('BELL CURVE.', 280, 104, '#11131a', '#ffd43b', easeOutBack((age - 0.75) / 0.3), age > 0.75 ? 1 : 0);
  }
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  for (const sh of edit.shots) {
    if (sh.id === 'rewind') { ev.push({ type: 'rewind', t: sh.v0, d: sh.v1 - sh.v0 }); continue; }
    if (sh.id === 'hook' || sh.id === 'end') continue;
    // per-frame contact density -> granular clicks
    for (let f = Math.ceil(sh.v0 * FPS); f < sh.v1 * FPS; f++) {
      const { s } = edit.at(f / FPS); const k = Math.round(s * META.REC_HZ); const c = META.counts[Math.min(META.counts.length - 1, k)] || [0, 0];
      const rate = sh.id === 'pour2' ? 1.7 : 1;
      ev.push({ type: 'grain', t: f / FPS, peg: Math.round(c[0] * rate), land: Math.round(c[1] * rate) });
    }
  }
  ev.push({ type: 'endchime', t: 15.6 + 0.6 });
  ev.push({ type: 'end', t: edit.total });
  return ev;
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: edit.total, frames: Math.round(edit.total * FPS), shots: edit.shots.map((s) => ({ id: s.id, v0: s.v0, v1: s.v1 })), impacts: META.hist, masses: null });
