// Ep18's worlds, in the Granny cel-shaded look (toon ramp + ink outlines, bright cartoon colours):
//   jungle  the age of the dinosaurs: steamy green jungle, giant ferns and tree ferns, a smoking volcano far away,
//           long-necked dinosaurs in the distance, flying pterosaurs, a warm haze
//   ice     the Ice Age: a white snow plain, ice boulders, a blue glacier wall, snowy pines, falling snow
//   egypt   ancient Egypt: golden sand, dunes, the pyramids of Giza far away, the Nile with palms, the temple gate
//   temple  inside Bastet's temple: painted columns, walls of hieroglyphs, light shafts, braziers, Bastet's statue
//   tunnel  the tunnel through time (the camera flies inside it)
import * as THREE from 'three';
import { toon, M, canvasTex } from '../epgranny/toon3d.js';
import { skyTex, cloud, lights, rockGeo, dot, palm } from '../epgranny/sets.js';
import { mulberry32 } from '../util.js';
import { makePyramid, makeBastet, makeTunnel, makeMummy } from './props18.js';

const V = (...a) => new THREE.Vector3(...a);
const fr = (x) => x - Math.floor(x);
function points(n, rnd, box, size, color, opacity = 1) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { seed[i * 3 + j] = rnd(); p[i * 3 + j] = box[j][0] + seed[i * 3 + j] * (box[j][1] - box[j][0]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, opacity, depthWrite: false })); o.userData = { seed, box }; o.frustumCulled = false; return o;
}
function movePoints(o, fn) { const p = o.geometry.attributes.position, s = o.userData.seed, b = o.userData.box; for (let i = 0; i < p.count; i++) { const r = fn(s[i * 3], s[i * 3 + 1], s[i * 3 + 2], i); p.setXYZ(i, b[0][0] + r[0] * (b[0][1] - b[0][0]), b[1][0] + r[1] * (b[1][1] - b[1][0]), b[2][0] + r[2] * (b[2][1] - b[2][0])); } p.needsUpdate = true; }
function groundTex(base, spots, n, rs, seed, rep = 12) {
  return canvasTex(512, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); const r = mulberry32(seed); for (let i = 0; i < n; i++) { c.fillStyle = spots[i % spots.length]; c.beginPath(); c.ellipse(r() * w, r() * h, rs * (0.5 + r()), rs * (0.3 + r() * 0.5), r() * 3, 0, 7); c.fill(); } }, { repeat: [rep, rep] });
}

// ---- the jungle ---------------------------------------------------------------------------------------------------
// a fern: fronds (flattened, ink-lined leaves) arching out from the centre
export function fern(rnd, size = 1, col = 0x3fae4a) {
  const g = new THREE.Group(), m = toon(col), m2 = toon(0x2f9a40), n = 7 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4, f = new THREE.Group(); f.rotation.set(0, a, 0); g.add(f);
    const tilt = 0.5 + rnd() * 0.5;
    for (let j = 0; j < 4; j++) { const k = j / 4, len = size * 0.55 * (1 - k * 0.35);
      const leaf = M(new THREE.SphereGeometry(1, 12, 8), j % 2 ? m2 : m, { parent: f, ink: 0.6, shadow: false, receive: false });
      const d = size * (0.25 + k * 0.85), y = size * (0.15 + Math.sin(tilt) * 0.9 * k - 0.55 * k * k);
      leaf.position.set(0, y, d); leaf.scale.set(len * 0.32, len * 0.05, len * 0.5); leaf.rotation.set(-(tilt - k * 1.4) * 0.9, 0, 0); }
  }
  return g;
}
function treeFern(rnd, h = 6) {
  const g = new THREE.Group();
  M(new THREE.CylinderGeometry(0.18, 0.28, h, 10), toon(0x7a5232), { parent: g, pos: [0, h / 2, 0], ink: 0.6 });
  const top = fern(rnd, 2.4, 0x48b84a); top.position.y = h; g.add(top);
  return g;
}
function longNeck(col = 0x86aac4) { // a far-away long-necked dinosaur, ~12 m tall; userData.neck sways
  const g = new THREE.Group(), m = toon(col);
  M(new THREE.SphereGeometry(4, 18, 12), m, { parent: g, pos: [0, 6.5, 0], scale: [0.8, 0.75, 1.4], ink: 0.4, shadow: false });
  for (const [x, z] of [[-1.8, 3], [1.8, 3], [-1.8, -3], [1.8, -3]]) M(new THREE.CylinderGeometry(0.8, 0.9, 6, 10), m, { parent: g, pos: [x, 3, z], ink: 0.4, shadow: false });
  const neck = new THREE.Group(); neck.position.set(0, 8, 4.5); g.add(neck);
  M(new THREE.CylinderGeometry(0.7, 1.4, 11, 10), m, { parent: neck, pos: [0, 5, 1.6], rot: [0.3, 0, 0], ink: 0.4, shadow: false });
  M(new THREE.SphereGeometry(1.1, 14, 10), m, { parent: neck, pos: [0, 10.4, 3.4], scale: [0.8, 0.7, 1.3], ink: 0.4, shadow: false });
  M(new THREE.ConeGeometry(1.2, 10, 10), m, { parent: g, pos: [0, 6, -9], rot: [-1.4, 0, 0], ink: 0.4, shadow: false });
  g.userData.neck = neck; return g;
}
function ptero() { // a little flying pterosaur (seen far off)
  const g = new THREE.Group(), m = toon(0xc0603a);
  M(new THREE.CapsuleGeometry(0.25, 1.0, 4, 8), m, { parent: g, rot: [Math.PI / 2, 0, 0], ink: 0.6, shadow: false });
  M(new THREE.ConeGeometry(0.2, 1.1, 6), toon(0xe8a040), { parent: g, pos: [0, 0.1, 1.1], rot: [Math.PI / 2, 0, 0], ink: 0.6, shadow: false });
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); g.add(w); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 2.6, 0.3); sh.lineTo(0, -0.8);
    M(new THREE.ShapeGeometry(sh), toon(0xd8784a, { side: THREE.DoubleSide }), { parent: w, rot: [Math.PI / 2, 0, 0], ink: 0.5, shadow: false }); return w; });
  g.userData.flap = (t) => { const a = Math.sin(t * 6) * 0.5; wings[0].rotation.z = a; wings[1].rotation.z = -a; };
  return g;
}
export function buildJungle() {
  const scene = new THREE.Scene(); scene.background = skyTex('#2f9be6', '#a6e3d6', '#fff2c6');
  scene.fog = new THREE.Fog(0xe8f2c8, 40, 340);
  const L = lights(scene, { sky: 0xfff6dc, ground: 0x6aa84a, hemi: 1.1, sun: 0xfff0d0, sunI: 2.7, sunPos: [5, 11, 6], shadow: 6 });
  const rnd = mulberry32(66);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon(0xffffff, { map: groundTex('#6cc04a', ['#5cb040', '#7ccf55', '#8a6a3a'], 260, 18, 5, 30) })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // ferns around the clearing, tree ferns and palms behind, rocks
  for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI * 2, d = 4.5 + rnd() * 26; if (Math.abs(Math.sin(a)) < 0.25 && Math.cos(a) > 0 && d < 14) continue; const f = fern(rnd, 1.2 + rnd() * 2.6); f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.rotation.y = rnd() * 6; scene.add(f); }
  for (let i = 0; i < 22; i++) { const a = rnd() * Math.PI * 2, d = 12 + rnd() * 40; const tf = rnd() < 0.55 ? treeFern(rnd, 5 + rnd() * 5) : palm(rnd, 6 + rnd() * 5); tf.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(tf); }
  const rockM = toon(0x8a7a6a);
  for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, d = 3 + rnd() * 12; M(rockGeo(0.3 + rnd() * 0.6, 1, i, 0.6), rockM, { pos: [Math.cos(a) * d, 0.1, Math.sin(a) * d], parent: scene }); }
  // the smoking volcano and green hills far away
  const volc = new THREE.Group(); volc.position.set(-90, 0, -220); scene.add(volc);
  M(new THREE.CylinderGeometry(14, 70, 70, 20), toon(0x7a5a5a), { parent: volc, pos: [0, 35, 0], ink: 0.3, shadow: false });
  M(new THREE.CylinderGeometry(15, 15, 2, 20), toon(0xff7a2a, { emissive: 0xaa3000 }), { parent: volc, pos: [0, 70, 0], ink: 0.3, shadow: false });
  const smoke = []; for (let i = 0; i < 8; i++) { const c = cloud(rnd, 10 + i * 2, 0x8a8a92); c.position.set(0, 80 + i * 14, 0); volc.add(c); smoke.push(c); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + rnd() * 0.3, d = 170 + rnd() * 80, s = 20 + rnd() * 30; M(new THREE.SphereGeometry(1, 16, 10), toon(0x5aa05a), { pos: [Math.cos(a) * d, -s * 0.3, Math.sin(a) * d], scale: [s * 1.8, s, s * 1.4], parent: scene, ink: 0.3, shadow: false }); }
  const necks = [[48, -70, 0.6], [70, -85, 0.2], [-60, -60, 2.2]].map(([x, z, ry]) => { const n = longNeck(); n.position.set(x, 0, z); n.rotation.y = ry; scene.add(n); return n; });
  const pteros = []; for (let i = 0; i < 4; i++) { const p = ptero(); p.scale.setScalar(1.4); scene.add(p); p.userData.ph = i * 1.7; pteros.push(p); }
  const haze = points(600, rnd, [[-14, 14], [0, 6], [-14, 14]], 0.08, 0xfff6c8, 0.55); scene.add(haze);
  const W = { scene, sun: L.sun, hemi: L.hemi, necks, pteros, haze, smoke, ground };
  W.tick = (t) => {
    necks.forEach((n, i) => { n.userData.neck.rotation.set(0.05 * Math.sin(t * 0.4 + i), 0.12 * Math.sin(t * 0.3 + i * 2), 0); });
    pteros.forEach((p, i) => { const a = t * 0.12 + p.userData.ph; p.position.set(Math.cos(a) * (60 + i * 8), 30 + i * 4 + Math.sin(t + i) * 2, -60 + Math.sin(a) * 40); p.rotation.y = -a + Math.PI; p.userData.flap(t + i); });
    smoke.forEach((c, i) => { c.position.x = Math.sin(t * 0.1 + i) * 4 + i * 3; c.rotation.y = t * 0.05 + i; });
    movePoints(haze, (a, b, c) => [fr(a + t * 0.01), fr(b + t * 0.02), fr(c + Math.sin(t * 0.3 + a * 9) * 0.01)]);
  };
  W.tick(0);
  return W;
}

// ---- the Ice Age ----------------------------------------------------------------------------------------------------
function pine(rnd, h = 6) {
  const g = new THREE.Group(), gr = toon(0x2f6a4a), snow = toon(0xf6fbff);
  M(new THREE.CylinderGeometry(0.15, 0.22, h * 0.3, 8), toon(0x6a4a32), { parent: g, pos: [0, h * 0.15, 0], ink: 0.5 });
  for (let i = 0; i < 3; i++) { const r = h * (0.36 - i * 0.09), y = h * (0.3 + i * 0.22);
    M(new THREE.ConeGeometry(r, h * 0.38, 9), gr, { parent: g, pos: [0, y + h * 0.19, 0], ink: 0.5 });
    M(new THREE.ConeGeometry(r * 0.75, h * 0.16, 9), snow, { parent: g, pos: [0, y + h * 0.33, 0], ink: 0.4 }); }
  return g;
}
export function buildIce() {
  const scene = new THREE.Scene(); scene.background = skyTex('#5f9fdc', '#cde4f6', '#f4fbff');
  scene.fog = new THREE.Fog(0xeef6ff, 30, 300);
  const L = lights(scene, { sky: 0xffffff, ground: 0xa8c8f0, hemi: 1.15, sun: 0xfff6ea, sunI: 2.4, sunPos: [-6, 9, 5], shadow: 6 });
  const rnd = mulberry32(77);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), toon(0xffffff, { map: groundTex('#f6faff', ['#e6f0fb', '#ffffff', '#dce9f8'], 200, 22, 8, 26) })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const snow = toon(0xf6fbff), ice = toon(0xbfe6ff), ice2 = toon(0x8fd0f6);
  for (let i = 0; i < 22; i++) { const a = rnd() * Math.PI * 2, d = 6 + rnd() * 40, s = 1 + rnd() * 3; M(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), snow, { pos: [Math.cos(a) * d, -0.1, Math.sin(a) * d], scale: [s * 1.8, s * 0.5, s], rot: [0, a, 0], parent: scene, ink: 0.5, shadow: false }); }
  for (let i = 0; i < 12; i++) { const a = rnd() * Math.PI * 2, d = 5 + rnd() * 22; M(rockGeo(0.5 + rnd() * 1.4, 1, i + 3, 0.8), i % 3 ? ice : ice2, { pos: [Math.cos(a) * d, 0.3, Math.sin(a) * d], parent: scene, ink: 0.8 }); }
  for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, d = 14 + rnd() * 50; const p = pine(rnd, 4 + rnd() * 5); p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(p); }
  // the glacier: a long wall of blue-white ice blocks across the back
  for (let i = 0; i < 18; i++) { const x = -150 + i * 17 + rnd() * 6, h = 25 + rnd() * 25; M(new THREE.BoxGeometry(18, h, 14), i % 2 ? ice : toon(0xdff2ff), { pos: [x, h / 2 - 2, -110 - rnd() * 10], rot: [0, (rnd() - 0.5) * 0.4, 0], parent: scene, ink: 0.4, shadow: false }); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, d = 200 + rnd() * 40, h = 40 + rnd() * 40; M(new THREE.ConeGeometry(h * 0.9, h, 7), toon(0xe8f2ff), { pos: [Math.cos(a) * d, h / 2 - 4, Math.sin(a) * d], parent: scene, ink: 0.3, shadow: false }); }
  const fall = points(1400, rnd, [[-16, 16], [-1, 12], [-16, 16]], 0.07, 0xffffff, 0.95); scene.add(fall);
  const W = { scene, sun: L.sun, hemi: L.hemi, fall, ground };
  W.tick = (t, amt = 1) => { fall.material.opacity = 0.95 * amt; movePoints(fall, (a, b, c) => [fr(a + Math.sin(t * 0.5 + b * 7) * 0.01 + t * 0.012), fr(b - t * 0.05 * (0.6 + a)), fr(c + t * 0.008)]); };
  W.tick(0);
  return W;
}

// ---- ancient Egypt, outside ---------------------------------------------------------------------------------------------
export function buildEgypt() {
  const scene = new THREE.Scene(); scene.background = skyTex('#2a86e2', '#9cd2f5', '#ffe6bc');
  scene.fog = new THREE.Fog(0xffe2b4, 60, 520);
  const L = lights(scene, { sky: 0xfff8ea, ground: 0xf0b070, hemi: 1.15, sun: 0xffffff, sunI: 3.0, sunPos: [4, 12, 5], shadow: 6 });
  const rnd = mulberry32(88);
  const sand = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f2cf8a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0b46c'; c.lineWidth = 4; for (let y = 0; y < h; y += 22) { c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * 0.05 + y) * 5); c.stroke(); } }, { repeat: [40, 40] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), toon(0xffffff, { map: sand })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const duneM = toon(0xf0b864);
  for (let i = 0; i < 20; i++) { const a = rnd() * Math.PI * 2, d = 40 + rnd() * 90; if (Math.sin(a) < -0.5 && d < 110) continue; const s = 8 + rnd() * 12; M(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), duneM, { pos: [Math.cos(a) * d, -0.3, Math.sin(a) * d], scale: [s * 1.7, s * 0.4, s], rot: [0, a, 0], parent: scene, ink: 0.4, shadow: false }); }
  // the pyramids of Giza, far behind the temple
  const pyr = [[-125, -240, 70], [95, -280, 66], [185, -250, 36]].map(([x, z, h]) => { const p = makePyramid(h); p.position.set(x, 0, z); scene.add(p); return p; });
  // the Nile and its palms, off to the right
  const nile = new THREE.Mesh(new THREE.PlaneGeometry(36, 600), toon(0x2f9ad8)); nile.rotation.set(-Math.PI / 2, 0, 0.25); nile.position.set(95, 0.03, -100); scene.add(nile);
  for (let i = 0; i < 22; i++) { const z = 60 - i * 22 + rnd() * 6, x = 70 + (i * 22) * 0.25 + (rnd() < 0.5 ? -8 : 8) * (1 + rnd()); const p = palm(rnd, 6 + rnd() * 4); p.position.set(x - z * 0.25, 0, z); scene.add(p); }
  // the temple gate: two sloping towers and a doorway, painted bands
  const gate = new THREE.Group(); gate.position.set(0, 0, -26); scene.add(gate);
  const stone = toon(0xe8c88a), band = toon(0x2a5ad8), red = toon(0xc0392b);
  for (const sx of [-1, 1]) { M(new THREE.CylinderGeometry(4.2, 5.6, 14, 4), stone, { parent: gate, pos: [sx * 7.6, 7, 0], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.45], ink: 0.6 });
    M(new THREE.BoxGeometry(6.4, 0.5, 2.8), band, { parent: gate, pos: [sx * 7.6, 12.8, 0], ink: 0.5 }); M(new THREE.BoxGeometry(6.8, 0.4, 2.9), red, { parent: gate, pos: [sx * 7.6, 13.4, 0], ink: 0.5 }); }
  M(new THREE.BoxGeometry(5, 9, 2.2), stone, { parent: gate, pos: [0, 4.5, 0], ink: 0.6 });
  M(new THREE.BoxGeometry(2.8, 6.2, 2.4), toon(0x2a1a10), { parent: gate, pos: [0, 3.1, 0.05], ink: 0 });
  M(new THREE.BoxGeometry(5.6, 0.8, 2.6), band, { parent: gate, pos: [0, 9.2, 0], ink: 0.5 });
  M(new THREE.SphereGeometry(0.9, 18, 10), toon(0xffc93a, { emissive: 0x3a2400 }), { parent: gate, pos: [0, 9.3, 1.4], scale: [1, 0.7, 0.3], ink: 0.5 }); // the winged sun
  // two cat statues guarding the gate
  for (const sx of [-1, 1]) { const s = new THREE.Group(); s.position.set(sx * 3.4, 0, -23.5); scene.add(s);
    M(new THREE.BoxGeometry(1.2, 1.0, 1.6), stone, { parent: s, pos: [0, 0.5, 0], ink: 0.6 });
    M(new THREE.CapsuleGeometry(0.4, 0.6, 6, 14), toon(0x1b1b28), { parent: s, pos: [0, 1.7, 0], ink: 0.8 });
    M(new THREE.SphereGeometry(0.32, 16, 12), toon(0x1b1b28), { parent: s, pos: [0, 2.55, 0.12], ink: 0.8 });
    for (const ex of [-1, 1]) M(new THREE.ConeGeometry(0.12, 0.3, 4), toon(0x1b1b28), { parent: s, pos: [ex * 0.18, 2.85, 0.1], rot: [0, Math.PI / 4, ex * -0.3], ink: 0.6 });
    M(new THREE.TorusGeometry(0.3, 0.05, 8, 20), toon(0xffc93a), { parent: s, pos: [0, 2.2, 0.08], rot: [Math.PI / 2, 0, 0], ink: 0.5 }); }
  const sunDisc = M(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.4), fog: false }), { pos: [-80, 140, -260], parent: scene, ink: 0, shadow: false });
  const haze = points(500, rnd, [[-12, 12], [0, 4], [-12, 12]], 0.1, 0xffe0a8, 0.45); scene.add(haze);
  const W = { scene, sun: L.sun, hemi: L.hemi, pyr, gate, nile, sunDisc, haze, ground };
  W.tick = (t) => { movePoints(haze, (a, b, c) => [fr(a + t * 0.02), fr(b + t * 0.01), c]); };
  W.tick(0);
  return W;
}

// ---- inside Bastet's temple --------------------------------------------------------------------------------------------
function glyphTex(seed, rep = 1) {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = '#e9cc92'; c.fillRect(0, 0, w, h); const r = mulberry32(seed), ink = '#3a2416';
    c.fillStyle = '#2a5ad8'; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26); c.fillStyle = '#c0392b'; c.fillRect(0, 26, w, 10); c.fillRect(0, h - 36, w, 10);
    c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round';
    for (let col = 0; col < 16; col++) for (let row = 0; row < 6; row++) {
      const x = 40 + col * 62, y = 70 + row * 70, k = Math.floor(r() * 6);
      c.save(); c.translate(x, y);
      if (k === 0) { c.beginPath(); c.ellipse(0, 0, 18, 10, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill(); c.beginPath(); c.moveTo(-4, 10); c.lineTo(-8, 22); c.stroke(); } // an eye
      else if (k === 1) { c.beginPath(); c.arc(0, -10, 8, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, -2); c.lineTo(0, 22); c.moveTo(-12, 4); c.lineTo(12, 4); c.stroke(); } // an ankh
      else if (k === 2) { c.beginPath(); c.ellipse(0, 6, 12, 14, 0, 0, 7); c.fill(); c.beginPath(); c.arc(0, -14, 8, 0, 7); c.fill(); c.beginPath(); c.moveTo(-7, -18); c.lineTo(-5, -28); c.lineTo(-1, -20); c.moveTo(7, -18); c.lineTo(5, -28); c.lineTo(1, -20); c.fill(); c.beginPath(); c.moveTo(12, 14); c.quadraticCurveTo(26, 10, 20, -4); c.stroke(); } // a sitting cat
      else if (k === 3) { c.beginPath(); c.moveTo(-14, 16); c.lineTo(0, -16); c.lineTo(14, 16); c.closePath(); c.stroke(); } // a pyramid
      else if (k === 4) { c.beginPath(); c.ellipse(0, 0, 16, 8, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(10, -4); c.lineTo(18, -14); c.stroke(); c.beginPath(); c.moveTo(-6, 6); c.lineTo(-10, 18); c.moveTo(4, 6); c.lineTo(6, 18); c.stroke(); } // a bird
      else { c.beginPath(); c.moveTo(-14, 0); for (let i = 0; i < 4; i++) c.lineTo(-14 + i * 8 + 4, i % 2 ? 6 : -6); c.lineTo(14, 0); c.stroke(); } // water
      c.restore();
    }
  }, { repeat: [rep, 1] });
}
export function buildTemple() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a0f08);
  scene.fog = new THREE.Fog(0x2a1a10, 18, 60);
  const hemi = new THREE.HemisphereLight(0xffe2b0, 0x5a3a22, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(2, 12, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 60 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun); scene.add(sun.target);
  const tile = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d8b47a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8844a'; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); }, { repeat: [16, 24] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), toon(0xffffff, { map: tile })); floor.rotation.x = -Math.PI / 2; floor.position.z = -10; floor.receiveShadow = true; scene.add(floor);
  // the side walls of hieroglyphs and the end wall behind Bastet
  for (const sx of [-1, 1]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), toon(0xffffff, { map: glyphTex(sx > 0 ? 3 : 4, 4) })); wall.position.set(sx * 7.5, 4.5, -10); wall.rotation.y = -sx * Math.PI / 2; wall.receiveShadow = true; scene.add(wall); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), toon(0xffffff, { map: glyphTex(9, 1.6) })); back.position.set(0, 4.5, -28); scene.add(back);
  const sky = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#1f3a8a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34a'; const r = mulberry32(21);
    for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 6; c.beginPath(); for (let j = 0; j < 10; j++) { const a = (j / 10) * Math.PI * 2 - Math.PI / 2, rr = j % 2 ? s * 0.4 : s; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); } }, { repeat: [3, 7] });
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), toon(0xffffff, { map: sky })); roof.rotation.x = Math.PI / 2; roof.position.set(0, 9, -10); scene.add(roof);
  // columns with lotus tops, in two rows
  const colM = toon(0xffffff, { map: canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#e9cc92'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a5ad8'; c.fillRect(0, 30, w, 14); c.fillStyle = '#c0392b'; c.fillRect(0, 48, w, 8); c.fillStyle = '#2fa86a'; c.fillRect(0, 60, w, 10); }) });
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 2 - i * 5; M(new THREE.CylinderGeometry(0.55, 0.65, 7, 16), colM, { pos: [sx * 4.6, 3.5, z], parent: scene, ink: 0.6 });
    M(new THREE.CylinderGeometry(1.0, 0.55, 1.1, 16), toon(0x2fa86a), { pos: [sx * 4.6, 7.5, z], parent: scene, ink: 0.6 }); M(new THREE.BoxGeometry(2.2, 0.4, 2.2), toon(0xe9cc92), { pos: [sx * 4.6, 8.2, z], parent: scene, ink: 0.6 }); }
  // light shafts from the roof
  const shafts = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.55), transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(i % 2 ? 1.4 : -1.4, 4.5, 1 - i * 6); m.rotation.z = 0.15; scene.add(m); shafts.push(m); }
  // braziers
  const fires = []; for (const [x, z] of [[-2.6, -14], [2.6, -14], [-2.6, -4], [2.6, -4]]) { const b = new THREE.Group(); b.position.set(x, 0, z); scene.add(b);
    M(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 8), toon(0x6a4a2a), { parent: b, pos: [0, 0.55, 0], ink: 0.5 }); M(new THREE.CylinderGeometry(0.35, 0.2, 0.25, 14), toon(0xc89a3a), { parent: b, pos: [0, 1.2, 0], ink: 0.6 });
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.4, 0.35) })); f.position.y = 1.6; b.add(f);
    const l = new THREE.PointLight(0xffa040, 4, 7, 1.5); l.position.y = 1.8; b.add(l); fires.push([f, l]); }
  const bastet = makeBastet(); bastet.position.set(0, 0, -22); bastet.scale.setScalar(1.6); scene.add(bastet);
  const spot = new THREE.SpotLight(0xffe0a0, 60, 30, 0.45, 0.5, 1.2); spot.position.set(0, 12, -14); spot.target = bastet; scene.add(spot);
  // the mummies (the true story): a row along the left wall
  const mummies = []; for (let i = 0; i < 9; i++) { const m = makeMummy(); m.position.set(-6.6, 0.0, -4 - i * 1.0); m.rotation.y = Math.PI / 2; m.scale.setScalar(1.3); scene.add(m); m.visible = false; mummies.push(m); }
  const dust = points(400, mulberry32(5), [[-6, 6], [0, 7], [-24, 4]], 0.05, 0xffe0a8, 0.5); scene.add(dust);
  const W = { scene, sun, hemi, bastet, fires, shafts, mummies, dust, floor };
  W.tick = (t, mummiesOn = 0) => {
    fires.forEach(([f, l], i) => { const k = 0.85 + 0.15 * Math.sin(t * 17 + i * 3) * Math.sin(t * 11 + i); f.scale.set(1, k * 1.2, 1); l.intensity = 4 * k; });
    shafts.forEach((s, i) => { s.material.opacity = 0.1 + 0.03 * Math.sin(t * 0.7 + i); });
    mummies.forEach((m) => { m.visible = mummiesOn > 0; });
    movePoints(dust, (a, b, c) => [fr(a + Math.sin(t * 0.2 + c * 9) * 0.01), fr(b + t * 0.01), c]);
  };
  W.tick(0);
  return W;
}

// ---- the tunnel through time --------------------------------------------------------------------------------------------
export function buildTunnel() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0420);
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x6a3aff, 1.4); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(1, 3, 4); scene.add(sun);
  const tunnel = makeTunnel(); scene.add(tunnel);
  const W = { scene, sun, hemi, tunnel };
  W.tick = (t, speed = 1, fwd = false) => { tunnel.userData.tick(fwd ? -t : t, speed); };
  W.tick(0);
  return W;
}
