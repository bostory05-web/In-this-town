// QA sheets for the people rig: extreme close-ups of eyes in every lid/look state, faces,
// hand contacts (IK) with measured gaps, and a flicker test (tiny motions, pixels that flip
// back and forth are flagged magenta). Rendered with the film's depth setup (log depth).
import * as THREE from 'three';
import { buildPerson } from './people.js';
import { CREW } from './crew.js';

const W = 1920, H = 1080;
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true, logarithmicDepthBuffer: true });
r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true);
const out = document.getElementById('out'), ctx = out.getContext('2d');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const scene = new THREE.Scene(); scene.background = new THREE.Color(0x6a8aa8);
scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x5a4a3a, 1.2));
const sun = new THREE.DirectionalLight(0xfff0d8, 3.2); sun.position.set(-3, 6, 5); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -1, near: 0.5, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0xc8b48a, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

let current = [];
const reset = () => { current.forEach((o) => scene.remove(o)); current = []; };
const add = (o) => { scene.add(o); current.push(o); return o; };
const person = (id, extra = {}) => { const p = buildPerson({ ...CREW[id].opts, ...extra }); add(p.group); return p; };
function view(x, y, w, h, eye, target, fov) {
  r.setViewport(x, H - y - h, w, h); r.setScissor(x, H - y - h, w, h);
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.02, 300); cam.position.copy(eye); cam.lookAt(target);
  r.render(scene, cam); return cam;
}
const clearAll = () => { r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setClearColor(0x101418); r.clear(); };
function label(t, x, y, col = '#fff') { ctx.font = '20px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 4, y - 20, ctx.measureText(t).width + 8, 26); ctx.fillStyle = col; ctx.fillText(t, x, y); }
const headPos = (p) => { const h = new THREE.Vector3(); p.head.updateWorldMatrix(true, false); p.head.localToWorld(h.set(0, 0.12 * 1.16, 0.05)); return h; };

const STATES = [
  { n: 'open, look R', f: { expr: 'neutral', look: [0.8, 0.1] } },
  { n: 'scared, look up', f: { expr: 'scared', look: [-0.3, 0.8] } },
  { n: 'half blink', f: { expr: 'neutral', blink: 0.55, look: [0.5, -0.4] } },
  { n: 'closed', f: { expr: 'sad', blink: 1, look: [0.8, 0.6] } },
];
const SHEETS = {
  eyes() {
    reset(); clearAll(); const labels = [];
    const ids = ['captain', 'lookout', 'boy', 'bosun'];
    ids.forEach((id, row) => STATES.forEach((st, col) => {
      const p = person(id); p.group.position.set(col * 3, 0, row * 3); p.pose({ ...st.f });
      const h = headPos(p);
      view(col * 480, row * 270, 480, 270, V(h.x + 0.12, h.y + 0.04, h.z + 0.45), V(h.x + 0.02, h.y + 0.01, h.z), 22);
      labels.push([`${id} · ${st.n}`, col * 480 + 10, row * 270 + 26]);
    }));
    ctx.drawImage(gl, 0, 0); labels.forEach((l) => label(...l));
  },
  faces() {
    reset(); clearAll(); const labels = [];
    const ids = Object.keys(CREW);
    const ex = ['neutral', 'happy', 'scared', 'angry', 'shout', 'awe', 'worried', 'sad'];
    ids.forEach((id, i) => {
      const p = person(id); p.group.position.set(i * 3, 0, 0);
      p.pose({ expr: ex[i], look: [0.3, 0.1], yaw: 0.25, armL: [0, 0.1], armR: [0, 0.1] });
      const h = headPos(p); const col = i % 4, row = Math.floor(i / 4);
      view(col * 480, row * 540, 480, 540, V(h.x + 0.35, h.y + 0.05, h.z + 0.95), V(h.x, h.y - 0.02, h.z - 0.05), 24);
      labels.push([`${id} · ${ex[i]}`, col * 480 + 10, row * 540 + 26]);
    });
    ctx.drawImage(gl, 0, 0); labels.forEach((l) => label(...l));
  },
  bodies() {
    reset(); clearAll(); const labels = [];
    Object.keys(CREW).forEach((id, i) => {
      const p = person(id); p.group.position.set(i * 3, 0, 0); p.pose({ yaw: 0.2, armL: [-0.3, 0.2], armR: [0.2, 0.15], expr: 'happy', breath: 1 });
      p.group.rotation.y = i % 2 ? 0.5 : -0.5;
      const col = i % 4, row = Math.floor(i / 4);
      view(col * 480, row * 540, 480, 540, V(i * 3 + 0.2, 1.0, 3.0), V(i * 3, 0.85, 0), 30);
      labels.push([id, col * 480 + 10, row * 540 + 26]);
    });
    ctx.drawImage(gl, 0, 0); labels.forEach((l) => label(...l));
  },
  hands() {
    reset(); clearAll(); const labels = [];
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.8 });
    // 1: palms flat on a chest lid
    { const p = person('sailor'); p.pose({ lean: 0.35, expr: 'determined', curl: 0.05 });
      const box = add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.5), wood)); box.position.set(0, 0.25, 0.55); box.castShadow = box.receiveShadow = true;
      const g = [p.reach(0, V(-0.16, 0.5, 0.5), { point: 'palm' }), p.reach(1, V(0.16, 0.5, 0.5), { point: 'palm' })];
      view(0, 0, 960, 540, V(0.9, 1.1, 1.6), V(0, 0.6, 0.3), 32); labels.push([`palms on lid · gaps ${g.map((x) => (x * 1000).toFixed(1)).join(' / ')} mm`, 10, 26]); }
    // 2: two hands on a shovel handle (the shovel rides in the right fist, the left fist IKs onto the shaft)
    { const p = person('bosun'); p.group.position.set(4, 0, 0); p.pose({ lean: 0.25, expr: 'determined', curl: 0.95, armR: [-0.6, 0.1], elbowR: 0.9 });
      const sh = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 10), wood); shaft.position.y = -0.45; sh.add(shaft);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.02), new THREE.MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 })); blade.position.y = -1.08; sh.add(blade);
      sh.rotation.set(0.0, 0, Math.PI / 2 + 0.6); p.arms[1].userData.hold.add(sh); sh.traverse((m) => { m.castShadow = true; });
      p.group.updateMatrixWorld(true); const tgt = shaft.localToWorld(V(0, 0.15, 0));
      const g = p.reach(0, tgt);
      view(960, 0, 960, 540, V(5.2, 1.2, 1.8), V(4, 0.8, 0.2), 32); labels.push([`shovel, both fists · left gap ${(g * 1000).toFixed(1)} mm`, 970, 26]); }
    // 3: book held open in both hands
    { const p = person('boy'); p.group.position.set(8, 0, 0); p.pose({ pitch: 0.35, expr: 'awe', curl: 0.4 });
      const book = add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.24), new THREE.MeshStandardMaterial({ color: 0xe8dcc0 }))); book.position.set(8, 0.82, 0.32); book.rotation.x = 0.5; book.castShadow = true;
      book.updateMatrixWorld(true);
      const g = [p.reach(0, book.localToWorld(V(-0.17, -0.03, 0))), p.reach(1, book.localToWorld(V(0.17, -0.03, 0)))];
      view(0, 540, 960, 540, V(8.7, 1.1, 1.5), V(8, 0.75, 0.2), 32); labels.push([`book edges in fists · gaps ${g.map((x) => (x * 1000).toFixed(1)).join(' / ')} mm`, 10, 566]); }
    // 4: hand on a rail + coin pinched up close
    { const p = person('captain'); p.group.position.set(12, 0, 0); p.pose({ expr: 'neutral', curl: 0.1 });
      const rail = add(new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.12), wood)); rail.position.set(12, 0.95, 0.42); rail.castShadow = rail.receiveShadow = true;
      const g = p.reach(1, V(12.25, 0.99, 0.42), { point: 'palm' });
      view(960, 540, 960, 540, V(12.9, 1.4, 1.6), V(12.1, 0.95, 0.3), 30); labels.push([`palm on rail · gap ${(g * 1000).toFixed(1)} mm`, 970, 566]); }
    ctx.drawImage(gl, 0, 0); labels.forEach((l) => label(...l));
  },
};
// flicker: render n frames of slow head turn + breathing at 1/24 s steps; flag pixels that jump and return
function flicker(id) {
  reset(); clearAll();
  const p = person(id); const w = 960, h = 540;
  r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h);
  const cam = new THREE.PerspectiveCamera(22, w / h, 0.02, 100);
  const frames = [];
  const k = document.createElement('canvas'); k.width = w; k.height = h; const kx = k.getContext('2d', { willReadFrequently: true });
  for (let f = 0; f < 6; f++) {
    const t = f / 24;
    p.pose({ yaw: 0.3 + t * 0.4, pitch: 0.05 * Math.sin(t * 3), breath: Math.sin(t * 2), expr: 'neutral', look: [0.2, 0] });
    const hp = headPos(p); cam.position.set(hp.x + 0.25, hp.y + 0.15, hp.z + 1.6); cam.lookAt(hp.x, hp.y - 0.25, hp.z);
    r.render(scene, cam); kx.clearRect(0, 0, w, h); kx.drawImage(gl, 0, H - h, w, h, 0, 0, w, h); frames.push(kx.getImageData(0, 0, w, h));
  }
  const L = (d, i) => (d.data[i] + d.data[i + 1] + d.data[i + 2]) / 3; const img = new ImageData(w, h); let hot = 0;
  for (let i = 0; i < img.data.length; i += 4) {
    let bad = false;
    for (let f = 1; f < frames.length - 1; f++) { const a = L(frames[f - 1], i), b = L(frames[f], i), c = L(frames[f + 1], i); if (Math.abs(a - b) > 26 && Math.abs(b - c) > 26 && Math.abs(a - c) < 13) bad = true; }
    const g = L(frames[2], i) * 0.6; if (bad) hot++;
    img.data[i] = bad ? 255 : g; img.data[i + 1] = bad ? 0 : g; img.data[i + 2] = bad ? 255 : g; img.data[i + 3] = 255;
  }
  return { img, hot };
}
SHEETS.flicker = () => {
  ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, W, H);
  ['captain', 'lookout', 'sailor', 'boy'].forEach((id, i) => {
    const { img, hot } = flicker(id); const c = document.createElement('canvas'); c.width = 960; c.height = 540; c.getContext('2d').putImageData(img, 0, 0);
    ctx.drawImage(c, (i % 2) * 960, Math.floor(i / 2) * 540); label(`${id} · flicker px ${hot}`, (i % 2) * 960 + 10, Math.floor(i / 2) * 540 + 26, hot ? '#f6f' : '#8f8');
  });
};
window.REF = { sheets: Object.keys(SHEETS), render(n) { ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, W, H); SHEETS[n](); return out.toDataURL('image/png'); }, ready: true };
