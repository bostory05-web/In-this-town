// Ep17 props in the cel-shaded look: Granny's sun hat, her big fishbowl, a teapot, a compass, the shopping bag with
// a cucumber, her long list, a jumbo jet, a thermometer, an elephant on a thumb, little sailing boats, the three
// country flags, a city skyline, the moon, a water splash, the Triangle markers.
import * as THREE from 'three';
import { toon, M, canvasTex } from '../epgranny/toon3d.js';
import { mulberry32 } from '../util.js';

const V = (...a) => new THREE.Vector3(...a);

export function makeSunHat() {
  const g = new THREE.Group(), straw = toon(0xf3d27a);
  M(new THREE.CylinderGeometry(0.36, 0.38, 0.02, 32), straw, { parent: g, ink: 0.7 });
  M(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), straw, { parent: g, pos: [0, 0.0, 0], scale: [1.15, 0.9, 1.15], ink: 0.7 });
  M(new THREE.CylinderGeometry(0.197, 0.197, 0.045, 28, 1, true), toon(0xff5d95, { side: THREE.DoubleSide }), { parent: g, pos: [0, 0.03, 0], ink: 0.5 });
  M(new THREE.SphereGeometry(0.035, 10, 8), toon(0xffe23a), { parent: g, pos: [0.15, 0.05, 0.08], ink: 0.6 });
  return g;
}
export function makeBigBowl() { // Granny's fishbowl helmet
  const m = new THREE.MeshToonMaterial({ color: 0xcff4ff, transparent: true, opacity: 0.25, depthWrite: false });
  const b = M(new THREE.SphereGeometry(0.33, 32, 22), m, { ink: 0.5, shadow: false, receive: false }); b.renderOrder = 5;
  return b;
}
export function makeTeapot() { // origin at the handle (where the hand holds it), the spout toward +x
  const g = new THREE.Group(), china = toon(0xffffff, { map: canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff6c9e'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(i * 32 + 16, h * 0.5, 9, 0, 7); c.fill(); } }) });
  const pot = new THREE.Group(); pot.position.set(0.12, -0.02, 0); g.add(pot);
  M(new THREE.SphereGeometry(0.1, 24, 16), china, { parent: pot, scale: [1, 0.85, 1], ink: 0.7 });
  M(new THREE.CylinderGeometry(0.045, 0.06, 0.03, 16), toon(0xff6c9e), { parent: pot, pos: [0, 0.085, 0], ink: 0.6 });
  M(new THREE.SphereGeometry(0.02, 8, 6), toon(0xff6c9e), { parent: pot, pos: [0, 0.11, 0], ink: 0.5 });
  const spout = M(new THREE.CylinderGeometry(0.012, 0.022, 0.13, 10), china, { parent: pot, pos: [0.13, 0.02, 0], rot: [0, 0, -0.9], ink: 0.6 });
  M(new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI * 1.3), china, { parent: pot, pos: [-0.1, 0.0, 0], rot: [0, 0, Math.PI * 0.35], ink: 0.6 });
  const tip = new THREE.Object3D(); tip.position.set(0, 0.07, 0); spout.add(tip);
  return { group: g, tip };
}
export function makeStream() { // a tea stream between two points: set(a, b, on)
  const m = M(new THREE.CylinderGeometry(0.008, 0.006, 1, 8), toon(0xb26a32), { ink: 0.5, shadow: false });
  const up = V(0, 1, 0);
  m.userData.set = (a, b, on = true) => { m.visible = on; if (!on) return; const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(up, d.clone().normalize()); m.scale.set(1, d.length(), 1); };
  return m;
}
export function makeCompass() { // a brass compass held flat, the needle spins with setSpin(angle)
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 28), toon(0xd9a23a), { parent: g, ink: 0.7 });
  M(new THREE.CylinderGeometry(0.06, 0.06, 0.004, 28), toon(0xffffff, { map: canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#fff8e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1022'; c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', w / 2, 16); c.fillText('S', w / 2, h - 16); c.fillText('E', w - 16, h / 2); c.fillText('W', 16, h / 2); }) }), { parent: g, pos: [0, 0.013, 0], ink: 0 });
  const needle = new THREE.Group(); needle.position.y = 0.018; g.add(needle);
  M(new THREE.ConeGeometry(0.012, 0.05, 4), toon(0xe8263a), { parent: needle, pos: [0, 0, -0.025], rot: [-Math.PI / 2, 0, 0], ink: 0.5 });
  M(new THREE.ConeGeometry(0.012, 0.05, 4), toon(0x3a4a6a), { parent: needle, pos: [0, 0, 0.025], rot: [Math.PI / 2, 0, 0], ink: 0.5 });
  return { group: g, needle };
}
export function makeBag() { // a paper shopping bag with a cucumber sticking out
  const g = new THREE.Group();
  M(new THREE.BoxGeometry(0.28, 0.34, 0.18), toon(0xc89a62), { parent: g, pos: [0, 0.17, 0], ink: 1 });
  for (const s of [-1, 1]) M(new THREE.TorusGeometry(0.06, 0.008, 6, 14, Math.PI), toon(0x8a6238), { parent: g, pos: [0, 0.34, s * 0.06], ink: 0.5 });
  const cu = M(new THREE.CapsuleGeometry(0.035, 0.26, 6, 12), toon(0x3a9a3a), { parent: g, pos: [0.05, 0.4, -0.02], rot: [0.2, 0, -0.3], ink: 0.8 });
  M(new THREE.CapsuleGeometry(0.03, 0.06, 4, 8), toon(0x2a6a2a), { parent: g, pos: [-0.06, 0.37, 0.05], rot: [-0.3, 0, 0.7], ink: 0.6 });
  void cu; return g;
}
export function makeCucumber() { return M(new THREE.CapsuleGeometry(0.045, 0.3, 6, 12), toon(0x3a9a3a), { rot: [0, 0, Math.PI / 2], ink: 0.8 }); }
export function makeList() { // Granny's long list: a paper strip, top at the origin, hanging down -y (setLen)
  const items = ['GRANNY\'S LIST', '', '1. A VOLCANO', '2. MOUNT EVEREST', '3. THE MARIANA TRENCH', '4. DEATH VALLEY', '5. THE BERMUDA TRIANGLE', '', '6. THE MOON'];
  const tex = canvasTex(320, 1024, (c, w, h) => { c.fillStyle = '#fffbea'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,140,220,0.35)'; c.lineWidth = 2; for (let y = 90; y < h; y += 56) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10, y); c.stroke(); }
    c.fillStyle = '#2a2050'; c.textAlign = 'left'; items.forEach((s, i) => { c.font = i === 0 ? 'bold 30px sans-serif' : 'bold 19px sans-serif'; c.fillText(s, i === 0 ? 40 : 12, 70 + i * 112); }); });
  const g = new THREE.Group();
  const paper = M(new THREE.PlaneGeometry(0.32, 1.0), toon(0xffffff, { map: tex, side: THREE.DoubleSide }), { parent: g, pos: [0, -0.5, 0], ink: 0.5, shadow: false });
  return { group: g, paper, setLen(k) { paper.scale.y = Math.max(k, 0.01); paper.position.y = -0.5 * k; tex.repeat.set(1, Math.max(k, 0.01)); tex.offset.set(0, 1 - Math.max(k, 0.01)); } };
}
export function makePlane() { // a jumbo jet, nose toward +x, ~10 m long
  const g = new THREE.Group(), wh = toon(0xf4f6fa), bl = toon(0x2f6bd8);
  M(new THREE.CapsuleGeometry(0.6, 8, 8, 16), wh, { parent: g, rot: [0, 0, Math.PI / 2], ink: 0.8 });
  M(new THREE.BoxGeometry(2.2, 0.12, 9), wh, { parent: g, pos: [0.2, -0.2, 0], ink: 0.8 });
  M(new THREE.BoxGeometry(1.2, 0.1, 3.4), wh, { parent: g, pos: [-4.1, 0.2, 0], ink: 0.8 });
  M(new THREE.BoxGeometry(1.3, 1.8, 0.12), bl, { parent: g, pos: [-4.2, 1.1, 0], ink: 0.8 });
  for (const s of [-1, 1]) M(new THREE.CylinderGeometry(0.32, 0.32, 1.0, 14), bl, { parent: g, pos: [0.6, -0.55, s * 2.2], rot: [0, 0, Math.PI / 2], ink: 0.7 });
  M(new THREE.BoxGeometry(6, 0.18, 0.02), bl, { parent: g, pos: [0.3, 0.05, 0.6], ink: 0 }); M(new THREE.BoxGeometry(6, 0.18, 0.02), bl, { parent: g, pos: [0.3, 0.05, -0.6], ink: 0 });
  return g;
}
export function makeThermometer() { // stuck in the ground, ~1.6 m tall; setLevel(0..1)
  const g = new THREE.Group();
  const tube = M(new THREE.CylinderGeometry(0.07, 0.07, 1.5, 16), new THREE.MeshToonMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.55, depthWrite: false }), { parent: g, pos: [0, 0.95, 0], ink: 1 });
  M(new THREE.SphereGeometry(0.14, 20, 14), toon(0xe8263a), { parent: g, pos: [0, 0.15, 0], ink: 1 });
  const red = M(new THREE.CylinderGeometry(0.04, 0.04, 1, 12), toon(0xe8263a), { parent: g, pos: [0, 0.2, 0], ink: 0 });
  const board = M(new THREE.PlaneGeometry(0.26, 1.5), toon(0xffffff, { map: canvasTex(128, 640, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1022'; for (let i = 0; i <= 12; i++) { const y = h - 20 - i * (h - 40) / 12; c.fillRect(0, y, i % 2 ? 26 : 44, 4); } c.fillStyle = '#e8263a'; c.font = 'bold 28px sans-serif'; c.fillText('HOT', 52, 40); }) }), { parent: g, pos: [0, 0.95, -0.075], ink: 0.6 });
  void tube; void board;
  return { group: g, setLevel(k) { const L = 0.05 + 1.4 * k; red.scale.y = L; red.position.y = 0.2 + L / 2; } };
}
export function makeElephant() { // an elephant standing on a giant thumb
  const g = new THREE.Group(), grey = toon(0x8a90a8), skin = toon(0xf0a070);
  const thumb = M(new THREE.CapsuleGeometry(0.5, 1.4, 8, 20), skin, { parent: g, pos: [0, 0.6, 0], ink: 1 });
  M(new THREE.SphereGeometry(0.34, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xffe6dc), { parent: thumb, pos: [0, 0.98, 0.18], rot: [0.5, 0, 0], scale: [1, 0.3, 1], ink: 0.6 });
  const el = new THREE.Group(); el.position.set(0, 1.65, 0); g.add(el);
  M(new THREE.SphereGeometry(0.5, 24, 16), grey, { parent: el, pos: [0, 0.75, 0], scale: [1.35, 1, 1], ink: 1 });
  for (const [x, z] of [[-0.4, -0.25], [-0.4, 0.25], [0.4, -0.25], [0.4, 0.25]]) M(new THREE.CylinderGeometry(0.13, 0.14, 0.5, 12), grey, { parent: el, pos: [x * 0.6, 0.25, z * 0.6], ink: 1 });
  const head = new THREE.Group(); head.position.set(0.7, 1.0, 0); el.add(head);
  M(new THREE.SphereGeometry(0.33, 20, 14), grey, { parent: head, ink: 1 });
  for (const s of [-1, 1]) { M(new THREE.CircleGeometry(0.3, 20), toon(0x8a92a8, { side: THREE.DoubleSide }), { parent: head, pos: [-0.12, 0.05, s * 0.28], rot: [0, s * 0.5, 0], ink: 0.8 });
    M(new THREE.SphereGeometry(0.05, 10, 8), toon(0x1b1022), { parent: head, pos: [0.25, 0.1, s * 0.15], ink: 0 }); }
  const trunk = new THREE.CatmullRomCurve3([V(0.28, -0.05, 0), V(0.45, -0.3, 0), V(0.5, -0.6, 0), V(0.62, -0.75, 0)]);
  M(new THREE.TubeGeometry(trunk, 16, 0.07, 8), grey, { parent: head, ink: 1 });
  const tail = new THREE.CatmullRomCurve3([V(-0.66, 0.85, 0), V(-0.8, 0.6, 0), V(-0.82, 0.4, 0)]);
  M(new THREE.TubeGeometry(tail, 8, 0.025, 6), grey, { parent: el, ink: 0.6 });
  return { group: g, el, thumb };
}
export function makeBoat(rnd, color = 0xe8263a) { // a little sailing boat, bow toward +z, ~3 m
  const g = new THREE.Group();
  M(new THREE.BoxGeometry(1.1, 0.5, 3), toon(color), { parent: g, pos: [0, 0.2, 0], ink: 1 });
  M(new THREE.BoxGeometry(0.9, 0.05, 2.6), toon(0xc89a62), { parent: g, pos: [0, 0.46, 0], ink: 0.6 });
  M(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), toon(0x7a5232), { parent: g, pos: [0, 1.9, 0.2], ink: 0.7 });
  const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(0, 2.5); sail.lineTo(1.3 + rnd() * 0.3, 0.1); sail.closePath();
  M(new THREE.ShapeGeometry(sail), toon(0xfffbea, { side: THREE.DoubleSide }), { parent: g, pos: [0, 0.6, 0.25], rot: [0, Math.PI / 2, 0], ink: 0.7 });
  return g;
}
export function makeFlag(kind) { // a little flag on a stick: es, it, de
  const tex = canvasTex(96, 64, (c, w, h) => {
    if (kind === 'es') { c.fillStyle = '#c60b1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc400'; c.fillRect(0, h * 0.25, w, h * 0.5); }
    else if (kind === 'it') { ['#009246', '#ffffff', '#ce2b37'].forEach((f, i) => { c.fillStyle = f; c.fillRect(i * w / 3, 0, w / 3 + 1, h); }); }
    else { ['#000000', '#dd0000', '#ffce00'].forEach((f, i) => { c.fillStyle = f; c.fillRect(0, i * h / 3, w, h / 3 + 1); }); }
  });
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), toon(0x7a5232), { parent: g, pos: [0, 0.35, 0], ink: 0.5 });
  M(new THREE.PlaneGeometry(0.3, 0.2), toon(0xffffff, { map: tex, side: THREE.DoubleSide }), { parent: g, pos: [0.15, 0.6, 0], ink: 0.5 });
  return g;
}
export function makeCity() { // a row of toon skyscrapers on a pavement
  const g = new THREE.Group(), rnd = mulberry32(132);
  const win = (base) => canvasTex(128, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); c.fillStyle = '#bfe6ff'; for (let y = 10; y < h - 10; y += 24) for (let x = 10; x < w - 10; x += 22) c.fillRect(x, y, 12, 14); }, { repeat: [2, 3] });
  const cols = ['#e8a04a', '#7a8ac8', '#d86a6a', '#8ac87a', '#c8a8e0'];
  for (let i = 0; i < 9; i++) { const h = 5 + rnd() * 9, w = 1.8 + rnd() * 1.2;
    M(new THREE.BoxGeometry(w, h, 2), toon(0xffffff, { map: win(cols[i % 5]) }), { parent: g, pos: [-9 + i * 2.3, h / 2, -2 - rnd() * 2], ink: 0.8 }); }
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(26, 8), toon(0xb8b8c0)); pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.01, 0); pave.receiveShadow = true; g.add(pave);
  return g;
}
export function makeMoon() {
  const tex = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff8dc'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(190,180,150,0.6)'; const r = mulberry32(5); for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(r() * w, r() * h, 3 + r() * 10, 0, 7); c.fill(); } });
  return M(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ map: tex, fog: false }), { ink: 0, shadow: false, receive: false });
}
export function makeSplash(n = 30, color = 0xffffff) { // pooled blobs + a ring: set(at, k)
  const g = new THREE.Group(), m = toon(color), rnd = mulberry32(n);
  const blobs = []; for (let i = 0; i < n; i++) { const b = M(new THREE.IcosahedronGeometry(0.08 + rnd() * 0.1, 1), m, { parent: g, ink: 0.6, shadow: false }); b.userData = { a: rnd() * Math.PI * 2, v: 0.6 + rnd() * 2.2, u: 3 + rnd() * 4 }; blobs.push(b); }
  const ring = M(new THREE.TorusGeometry(1, 0.06, 8, 32), m, { parent: g, rot: [Math.PI / 2, 0, 0], ink: 0.6, shadow: false });
  g.userData.set = (at, k, size = 1) => { g.position.copy(at); const on = k > 0 && k < 1.6; g.visible = on; if (!on) return;
    blobs.forEach((b) => { const u = b.userData, y = u.u * size * k - 4.9 * k * k; b.visible = y > -0.2; b.position.set(Math.cos(u.a) * u.v * size * k, y, Math.sin(u.a) * u.v * size * k); });
    const s = size * (0.3 + Math.min(k * 3, 1.5)); ring.scale.set(s, s, 1); ring.visible = k < 0.6; };
  g.visible = false;
  return g;
}
export function makeMarker(label) { // a map pin with a name, for the Triangle's corners
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.4, 0.4, 14, 10), toon(0xffffff), { parent: g, pos: [0, 7, 0], ink: 1 });
  M(new THREE.SphereGeometry(2.2, 20, 14), toon(0xe8263a), { parent: g, pos: [0, 15, 0], ink: 1 });
  const tex = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 30); c.fill(); c.strokeStyle = '#1b1022'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#1b1022'; c.font = 'bold 64px Anton, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, w / 2, h / 2 + 4); });
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false })); sign.scale.set(24, 6, 1); sign.position.set(0, 21, 0); g.add(sign);
  return g;
}
