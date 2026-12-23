// The Rain Cloud: umbrella, cloud, rain, and a first piece of the pastel street.
import * as THREE from 'three';
import { M, canvasTex, lathe } from '../epgranny/toon3d.js';
import { toon, bake } from './bake.js';

export function makeUmbrella(R = 0.62) { // origin at the grip; the pole runs up +y
  const g = new THREE.Group(), top = 0.98, geo = new THREE.SphereGeometry(R, 96, 20, 0, Math.PI * 2, 0, 1.18), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / R, a = Math.atan2(z, x), sc = Math.abs(Math.sin(a * 4)); p.setXYZ(i, x * (1 - 0.05 * sc * r), p.getY(i) * 0.72 + 0.075 * sc * r ** 3, z * (1 - 0.05 * sc * r)); }
  geo.computeVertexNormals();
  const tex = canvasTex(1024, 64, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffc62e' : '#ffd75a'; c.fillRect(i * w / 8, 0, w / 8 + 1, h); } c.fillStyle = 'rgba(110,50,20,0.7)'; for (let i = 0; i <= 8; i++) c.fillRect(i * w / 8 - 2, 0, 4, h); });
  M(geo, toon(0xffffff, { map: tex, side: THREE.DoubleSide }), { parent: g, pos: [0, top - R * 0.72, 0] });
  M(new THREE.CylinderGeometry(0.011, 0.011, top + 0.09, 12), toon(0x5a3a3a), { parent: g, pos: [0, top / 2 - 0.01, 0], ink: 0.5 });
  M(new THREE.SphereGeometry(0.022, 14, 10), toon(0xe0453a), { parent: g, pos: [0, top + 0.03, 0], ink: 0.6 });
  M(new THREE.TorusGeometry(0.042, 0.015, 10, 24, Math.PI), toon(0xe0453a), { parent: g, pos: [0.042, -0.055, 0], rot: [0, 0, Math.PI], ink: 0.6 });
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); return bake(g);
}
export function makeCloud() {
  const g = new THREE.Group(), m = toon(0x9d97c9, {}); g.userData.mat = m;
  for (const [x, y, z, r] of [[0, 0.06, 0, 0.27], [-0.27, 0, 0.03, 0.2], [0.28, 0.01, 0.02, 0.21], [-0.45, -0.05, 0, 0.13], [0.47, -0.05, 0, 0.14], [0.12, 0.17, -0.04, 0.2], [-0.13, 0.14, -0.05, 0.19], [0.1, -0.05, 0.13, 0.2], [-0.14, -0.06, 0.12, 0.18]]) M(new THREE.SphereGeometry(r, 36, 24), m, { parent: g, pos: [x, y, z], receive: false, shadow: false });
  return bake(g);
}
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export function makeRain(n = 90, W = 0.95, D = 0.6, top = 2.2) { // drops fall from the cloud; `dry(x, z)` gives the height where one stops
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xa9d8f7 }), geo = new THREE.CapsuleGeometry(0.0065, 0.07, 4, 8), dr = [];
  for (let i = 0; i < n; i++) dr.push(M(geo, m, { parent: g, ink: 0, shadow: false, pos: [(rnd(i, 1) - 0.5) * W, 0, (rnd(i, 2) - 0.5) * D] }));
  g.at = (t, dry = () => 0) => dr.forEach((d, i) => { const f = (t * 2.1 + rnd(i, 3)) % 1, y = top * (1 - f); d.position.y = y; d.visible = y > dry(d.position.x + g.position.x, d.position.z + g.position.z) + 0.04; });
  return g;
}

const cobble = () => canvasTex(1024, 1024, (c, w, h) => {
  c.fillStyle = '#75608f'; c.fillRect(0, 0, w, h); const rows = 12, rh = h / rows;
  for (let r = 0; r < rows; r++) for (let i = 0; i < 9; i++) { const cw = w / 9, x = (i + (r % 2) / 2) * cw, k = rnd(r * 9 + i, 5); c.fillStyle = `hsl(${268 + k * 22},${20 + k * 8}%,${64 + k * 9}%)`; for (const o of [0, -w]) { c.beginPath(); c.roundRect(x + 5 + o, r * rh + 5, cw - 10, rh - 10, 22); c.fill(); } }
}, { repeat: [7, 7] });
export function makeStreet() {
  const g = new THREE.Group(), flat = (w, d, mat, x, y, z) => { const m = M(new THREE.PlaneGeometry(w, d), mat, { ink: 0, rot: [-Math.PI / 2, 0, 0], pos: [x, y, z], shadow: false, parent: g }); return m; };
  flat(40, 40, toon(0xffffff, { map: cobble() }), 0, 0, 10);
  M(new THREE.BoxGeometry(40, 0.12, 1.7), toon(0xf3dfc6), { parent: g, pos: [0, 0.04, -2.6] });
  flat(40, 40, toon(0x7cc35a), 0, 0.03, -23.4);
  const board = (col) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(70,30,70,0.28)'; for (let i = 0; i < 14; i++) c.fillRect(0, i * h / 14, w, 4); });
  const house = (x, col, roof, trim, door) => {
    const h = new THREE.Group(); h.position.set(x, 0, -6); g.add(h);
    M(new THREE.BoxGeometry(4.2, 5.2, 3), toon(0xffffff, { map: board(col) }), { parent: h, pos: [0, 2.6, 0] });
    M(new THREE.CylinderGeometry(0.02, 3.3, 1.9, 4, 1), toon(roof), { parent: h, pos: [0, 6.15, 0], rot: [0, Math.PI / 4, 0] });
    const box = (w, hh, d, c, px, py, pz, ink = 0.7) => M(new THREE.BoxGeometry(w, hh, d), toon(c), { parent: h, pos: [px, py, pz], ink });
    box(1.06, 2.1, 0.1, 0xfff4e2, -0.95, 1.1, 1.52); box(0.86, 1.95, 0.1, door, -0.95, 1.03, 1.57); M(new THREE.SphereGeometry(0.05, 12, 8), toon(0xffc62e), { parent: h, pos: [-0.64, 1.0, 1.66], ink: 0.4 });
    M(new THREE.BoxGeometry(1.6, 0.1, 0.9), toon(roof), { parent: h, pos: [-0.95, 2.42, 1.85], rot: [0.32, 0, 0] });
    for (const [wx, wy] of [[0.95, 1.55], [0.95, 3.85], [-0.95, 3.85]]) {
      box(0.98, 1.16, 0.08, 0xfff4e2, wx, wy, 1.52); box(0.78, 0.96, 0.08, 0x9fd0f2, wx, wy, 1.55, 0); box(0.05, 0.96, 0.05, 0xfff4e2, wx, wy, 1.61, 0); box(0.78, 0.05, 0.05, 0xfff4e2, wx, wy, 1.615, 0);
      for (const s of [-1, 1]) box(0.3, 1.16, 0.07, trim, wx + s * 0.67, wy, 1.53);
      box(1.1, 0.2, 0.26, 0x8a4a34, wx, wy - 0.7, 1.68); for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(0.085, 12, 9), toon([0xff6f91, 0xffc62e, 0xfff4e2][i % 3]), { parent: h, pos: [wx - 0.42 + i * 0.168, wy - 0.56, 1.7], ink: 0.5 });
    }
  };
  house(-4.9, '#f6a9b4', 0x9c3f4a, 0xfff4e2, 0x3f8f6b); house(0.1, '#ffe0a0', 0x5b4a9a, 0x2f8f92, 0xd0503f); house(5.1, '#a9dcc0', 0xb5503f, 0x8d6bd1, 0x3c5a9a);
  const tree = (x, z, c) => { M(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 14), toon(0x7a4a38), { parent: g, pos: [x, 0.65, z] }); for (const [a, b, d, r] of [[0, 1.9, 0, 0.72], [-0.45, 1.6, 0.1, 0.5], [0.46, 1.65, 0.1, 0.52]]) M(new THREE.SphereGeometry(r, 32, 22), toon(c), { parent: g, pos: [x + a, b, z + d] }); };
  tree(-2.35, -3.9, 0x58b04a); tree(2.75, -3.9, 0xf08a3c);
  const lamp = (x) => { M(new THREE.CylinderGeometry(0.035, 0.05, 2.7, 14), toon(0x2c2036), { parent: g, pos: [x, 1.35, -2.1] }); M(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff0a8 }), { parent: g, pos: [x, 2.82, -2.1], ink: 0.8 }); M(new THREE.ConeGeometry(0.2, 0.14, 20), toon(0x2c2036), { parent: g, pos: [x, 3.03, -2.1] }); };
  lamp(-1.45); lamp(3.6);
  const cols = [0xff6f91, 0xffc62e, 0x4cb7a5, 0x8d6bd1]; for (let i = 0; i < 17; i++) { const s = i / 16, x = -4 + s * 8, y = 3.75 - Math.sin(s * Math.PI) * 0.45, sh = new THREE.Shape([new THREE.Vector2(-0.14, 0), new THREE.Vector2(0.14, 0), new THREE.Vector2(0, -0.3)]); M(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), toon(cols[i % 4]), { parent: g, pos: [x, y, -3.2], ink: 0.4 }); }
  return g;
}
