// Things of the story: the piano on its rope, the ice cream truck, the giant donut, the cat, the duck, bits that fly.
import * as THREE from 'three';
import { toon, M, canvasTex, lathe } from './../epgranny/toon3d.js';
import { mt, merge } from './world.js';
import { mulberry32 } from '../util.js';
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const solid = (g) => { const m = merge(g), o = new THREE.Group(); o.add(m); return o; };

export function makePiano() { // a red-brown upright on castors; faces +z
  const root = new THREE.Group(), g = new THREE.Group(), w = mt(0x9a4a34), d = mt(0x74321f), iv = mt(0xfffaf0), bl = mt(0x2b1a22);
  M(box(1.6, 1.25, 0.55), w, { parent: g, pos: [0, 0.72, -0.1] }); M(box(1.72, 0.09, 0.68), d, { parent: g, pos: [0, 1.38, -0.08] }); M(box(1.6, 0.12, 0.42), d, { parent: g, pos: [0, 0.66, 0.36] });
  M(box(1.44, 0.06, 0.3), iv, { parent: g, pos: [0, 0.75, 0.38], ink: 0.6 }); for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) M(box(0.055, 0.06, 0.18), bl, { parent: g, pos: [-0.62 + i * 0.1, 0.8, 0.33], ink: 0 });
  for (let i = 1; i < 15; i++) M(box(0.008, 0.062, 0.3), bl, { parent: g, pos: [-0.72 + i * 0.096, 0.752, 0.381], ink: 0, shadow: false });
  M(box(1.2, 0.42, 0.04), mt(0xb8604a), { parent: g, pos: [0, 1.08, 0.19], ink: 0.6 }); for (const s of [-1, 1]) { M(box(0.12, 0.62, 0.12), d, { parent: g, pos: [s * 0.7, 0.33, 0.48] }); M(new THREE.SphereGeometry(0.06, 10, 8), mt(0xffd23a), { parent: g, pos: [s * 0.7, 0.05, 0.48], ink: 0.6 }); }
  const whole = solid(g); root.add(whole);
  const slg = new THREE.Group(), rp = mt(0xe8d09a); for (const s of [-1, 1]) { M(box(0.07, 1.45, 0.62), rp, { parent: slg, pos: [s * 0.5, 0.74, -0.1], scale: [1, 1, 1.06], ink: 0.6 }); const c = M(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), rp, { parent: slg, pos: [s * 0.25, 1.86, -0.1], ink: 0.6 }); c.rotation.z = s * 0.52; c.scale.y = 1.02; } const sling = solid(slg); root.add(sling);
  const rope = M(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), rp, { parent: root, ink: 0.6 });
  // the wreck: boards, keys, springs, each thrown from where it was
  const wreck = new THREE.Group(); root.add(wreck); const r = mulberry32(4), bits = [];
  for (let i = 0; i < 46; i++) {
    const kd = i % 4, ge = kd === 0 ? box(0.5 + r() * 0.6, 0.06, 0.28) : kd === 1 ? box(0.09, 0.05, 0.3) : kd === 2 ? box(0.06, 0.05, 0.2) : new THREE.TorusGeometry(0.08, 0.018, 6, 14), m = M(ge, kd === 0 ? (i % 8 ? w : d) : kd === 1 ? iv : kd === 2 ? bl : mt(0xffd23a), { parent: wreck, ink: 0.7 });
    bits.push({ m, p: [(r() - 0.5) * 1.5, 0.2 + r() * 1.1, (r() - 0.5) * 0.5], v: [(r() - 0.5) * 5.5, 3 + r() * 5, (r() - 0.5) * 5.5], w: [r() * 9, r() * 9, r() * 9], y: 0.05 + r() * 0.1 });
  }
  const body = M(box(1.5, 0.5, 0.6), w, { parent: wreck, pos: [0, 0.22, 0], rot: [0.1, 0.15, 0.13] }); void body; M(box(1.6, 0.08, 0.6), d, { parent: wreck, pos: [0.1, 0.55, -0.1], rot: [0.2, 0.3, -0.25] });
  return { root, whole, sling, rope,
    hang(L) { whole.visible = sling.visible = true; wreck.visible = false; rope.visible = L > 0; if (L > 0) { rope.position.set(0, 2.3 + L / 2, -0.1); rope.scale.y = L; } },
    crash(t) { whole.visible = sling.visible = rope.visible = false; wreck.visible = true; for (const b of bits) { let y = b.p[1] + b.v[1] * t - 9 * t * t, tt = t; if (y < b.y) { const tl = (b.v[1] + Math.sqrt(b.v[1] ** 2 + 36 * (b.p[1] - b.y))) / 18; tt = tl; y = b.y + Math.max(0, Math.sin(Math.min(1, (t - tl) / 0.3) * Math.PI)) * 0.25 * (1 - Math.min(1, (t - tl) / 0.3)); } b.m.position.set(b.p[0] + b.v[0] * tt, y, b.p[2] + b.v[2] * tt); b.m.rotation.set(b.w[0] * tt, b.w[1] * tt, b.w[2] * tt); } },
  };
}

export function makeTruck() { // drives toward +z
  const root = new THREE.Group(), g = new THREE.Group(), cream = mt(0xfff6e6), pink = mt(0xff86b0), dark = mt(0x2b2438), glass = mt(0x9fdcff);
  M(box(2.0, 2.0, 3.0), cream, { parent: g, pos: [0, 1.6, -0.7] }); M(box(2.03, 0.6, 3.02), pink, { parent: g, pos: [0, 0.92, -0.7], ink: 0 }); M(box(1.94, 0.98, 1.2), pink, { parent: g, pos: [0, 1.06, 1.36] });
  M(box(1.9, 0.85, 0.9), cream, { parent: g, pos: [0, 1.95, 1.0] }); M(box(1.66, 0.66, 0.05), mt(0x5a3a4a), { parent: g, pos: [0, 1.96, 1.44], ink: 0.8 });
  M(box(1.3, 0.34, 0.08), dark, { parent: g, pos: [0, 0.95, 1.96] }); for (let i = 0; i < 6; i++) M(box(0.08, 0.3, 0.1), cream, { parent: g, pos: [-0.5 + i * 0.2, 0.95, 1.97], ink: 0.5 });
  for (const s of [-1, 1]) { M(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 18), mt(0xfff2a0, { emissive: 0x887020 }), { parent: g, pos: [s * 0.8, 1.05, 1.97], rot: [Math.PI / 2, 0, 0] }); M(box(0.05, 0.8, 1.5), glass, { parent: g, pos: [s * 1.02, 1.85, -0.6], ink: 0.8 }); for (let i = 0; i < 6; i++) M(box(0.5, 0.05, 0.27), i % 2 ? cream : pink, { parent: g, pos: [s * 1.22, 2.35, -1.28 + i * 0.27], rot: [0, 0, -s * 0.4], ink: 0.7 }); }
  M(box(2.2, 0.24, 0.2), mt(0xd8dcea), { parent: g, pos: [0, 0.55, 2.02] });
  M(new THREE.ConeGeometry(0.5, 1.3, 20), toon(0xffffff, { map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#e8a55a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8662a'; c.lineWidth = 9; for (let i = -8; i < 16; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 128, h); c.moveTo(i * 32 + 128, 0); c.lineTo(i * 32, h); c.stroke(); } }) }), { parent: g, pos: [0, 3.15, -0.7], rot: [Math.PI, 0, 0] });
  M(new THREE.SphereGeometry(0.6, 22, 16), mt(0xff9ac0), { parent: g, pos: [0, 3.95, -0.7] }); M(new THREE.SphereGeometry(0.48, 22, 16), mt(0xfff3dc), { parent: g, pos: [0, 4.55, -0.7] }); M(new THREE.SphereGeometry(0.15, 14, 10), mt(0xe23b34), { parent: g, pos: [0, 5.05, -0.7] });
  root.add(solid(g)); const wh = [];
  for (const s of [-1, 1]) for (const z of [-1.5, 1.15]) { const q = new THREE.Group(); q.position.set(s * 0.95, 0.42, z); root.add(q); M(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 22), dark, { parent: q, rot: [0, 0, Math.PI / 2] }); M(new THREE.CylinderGeometry(0.2, 0.2, 0.31, 8), mt(0xd8dcea), { parent: q, rot: [0, 0, Math.PI / 2], ink: 0.6 }); wh.push(q); }
  return { root, seat: [0, 1.0, 0.95], roll: (d) => { for (const q of wh) q.rotation.x = d / 0.42; } };
}

export function makeDonut() { // lies flat, centre at the origin; the hole is 0.78 m wide in radius
  const root = new THREE.Group(), R = 1.35, r = 0.56; const dough = mt(0xe0a050), ice = mt(0xff7ab0);
  M(new THREE.TorusGeometry(R, r, 22, 56), dough, { parent: root, rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.86] });
  const ig = new THREE.TorusGeometry(R, r * 1.045, 22, 72); { const p = ig.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), lim = 0.03 + 0.09 * Math.sin(a * 7) + 0.05 * Math.sin(a * 12 + 1); if (z > -lim) { /* icing sits on the top (after the turn, -z is up) */ const q = Math.hypot(x, y), k = 0.94; p.setXYZ(i, x + (x / q * R - x) * (1 - k) * 2.2, y + (y / q * R - y) * (1 - k) * 2.2, Math.min(z * 0.86, -lim * 0.4)); } } ig.computeVertexNormals(); }
  M(ig, ice, { parent: root, rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.9], ink: 0.8 });
  const g = new THREE.Group(), rn = mulberry32(8), C = [0xffffff, 0xffd23a, 0x5ac8fa, 0x7ae07a, 0xb06cf0, 0xff5a3a], cg = new THREE.CapsuleGeometry(0.035, 0.13, 4, 8);
  for (let i = 0; i < 74; i++) { const a = rn() * 6.283, b = (rn() - 0.5) * 2.0, q = R + Math.sin(b) * r * 1.02; M(cg, mt(C[i % 6]), { parent: g, pos: [Math.cos(a) * q, Math.cos(b) * r * 0.94 + 0.01, Math.sin(a) * q], rot: [Math.PI / 2, rn() * 3, rn() * 3], ink: 0.6 }); }
  root.add(solid(g)); return root;
}

export function makeCat() { // a small black-and-white street cat, sitting; faces +z
  const root = new THREE.Group(), bl = mt(0x3a3348), wt = mt(0xffffff), pk = mt(0xff9ab0);
  M(lathe([[0.001, 0], [0.13, 0], [0.15, 0.08], [0.12, 0.2], [0.08, 0.3], [0.001, 0.33]], 20), bl, { parent: root, scale: [1, 1, 1.15] }); M(new THREE.SphereGeometry(0.07, 14, 10), wt, { parent: root, pos: [0, 0.18, 0.09], scale: [0.9, 1.3, 0.6], ink: 0 });
  const head = new THREE.Group(); head.position.set(0, 0.38, 0.05); root.add(head);
  const face = toon(0xffffff, { map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#3a3348'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(w / 2, h * 0.66, 48, 40, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 40, h * 0.5, 15, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } c.strokeStyle = '#24131f'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2 - 14, h * 0.7); c.quadraticCurveTo(w / 2 - 7, h * 0.75, w / 2, h * 0.68); c.quadraticCurveTo(w / 2 + 7, h * 0.75, w / 2 + 14, h * 0.7); c.stroke(); c.fillStyle = '#ff9ab0'; c.beginPath(); c.arc(w / 2, h * 0.63, 7, 0, 7); c.fill(); }) });
  M(new THREE.SphereGeometry(0.115, 28, 20, -Math.PI / 2), face, { parent: head, scale: [1.12, 0.95, 0.95] }); for (const s of [-1, 1]) { M(new THREE.ConeGeometry(0.045, 0.09, 4), bl, { parent: head, pos: [s * 0.07, 0.11, 0], rot: [0, Math.PI / 4, -s * 0.25], ink: 0.8 }); M(new THREE.SphereGeometry(0.035, 10, 8), wt, { parent: root, pos: [s * 0.055, 0.025, 0.14], scale: [1, 0.8, 1.4], ink: 0.7 }); }
  void pk; const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.13); root.add(tail); let q = tail; const segs = []; for (let i = 0; i < 7; i++) { const s = new THREE.Group(); s.position.y = i ? 0.06 : 0; q.add(s); M(new THREE.SphereGeometry(0.034 - i * 0.002, 10, 8), i > 4 ? wt : bl, { parent: s, scale: [1, 1.5, 1], pos: [0, 0.03, 0], ink: 0.7 }); segs.push(s); q = s; }
  return { root, head, pose: (t) => { segs.forEach((s, i) => { s.rotation.x = i === 0 ? -1.0 : 0.22; s.rotation.z = Math.sin(t * 2.2 - i * 0.6) * 0.16; }); head.rotation.set(-0.18 + Math.sin(t * 1.7) * 0.05, 0, Math.sin(t * 2.3) * 0.12); } };
}
export function makeDuck() { // swims toward +z
  const root = new THREE.Group(), y = mt(0xfff6e0), o = mt(0xff9a2a), g = mt(0x2f8f6a);
  M(new THREE.SphereGeometry(0.24, 24, 16), y, { parent: root, scale: [0.85, 0.7, 1.35], pos: [0, 0.08, 0] }); M(new THREE.ConeGeometry(0.1, 0.24, 10), y, { parent: root, pos: [0, 0.2, -0.32], rot: [-0.9, 0, 0], ink: 0.8 }); for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.15, 16, 10), mt(0xc9a27a), { parent: root, pos: [s * 0.17, 0.13, -0.02], scale: [0.4, 0.7, 1.4], ink: 0.8 });
  const h = new THREE.Group(); h.position.set(0, 0.34, 0.24); root.add(h); M(new THREE.CylinderGeometry(0.07, 0.1, 0.18, 12), mt(0xffffff), { parent: h, pos: [0, -0.1, -0.02], ink: 0.8 }); M(new THREE.SphereGeometry(0.13, 20, 14), g, { parent: h }); M(new THREE.SphereGeometry(0.075, 14, 10), o, { parent: h, pos: [0, -0.02, 0.14], scale: [1, 0.4, 1.2], ink: 0.8 });
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(0.03, 10, 8), mt(0xffffff), { parent: h, pos: [s * 0.075, 0.04, 0.085], ink: 0.5 }); M(new THREE.SphereGeometry(0.017, 8, 6), mt(0x1b1022), { parent: h, pos: [s * 0.084, 0.042, 0.106], ink: 0 }); }
  return { root, h };
}
export function makeBench() { const g = new THREE.Group(), w = mt(0xb87a48), d = mt(0x2d3a4e); for (let i = 0; i < 4; i++) M(box(1.9, 0.05, 0.11), w, { parent: g, pos: [0, 0.46, -0.18 + i * 0.13] }); for (let i = 0; i < 3; i++) M(box(1.9, 0.11, 0.05), w, { parent: g, pos: [0, 0.66 + i * 0.16, -0.27 - i * 0.03] }); for (const s of [-1, 1]) { M(box(0.07, 0.46, 0.45), d, { parent: g, pos: [s * 0.8, 0.23, 0] }); M(box(0.07, 0.62, 0.06), d, { parent: g, pos: [s * 0.8, 0.76, -0.3], rot: [-0.15, 0, 0] }); } return solid(g); }

export function makePuffs(n = 40, color = 0xfff0dc) { // round cartoon puffs of dust; also used as sparkles (emissive)
  const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 2), r = mulberry32(12), L = [], pm = toon(color, { emissive: 0x5a4a44 });
  for (let i = 0; i < n; i++) { const m = M(geo, pm, { parent: g, shadow: false, ink: 0.7 }); L.push({ m, a: r() * 6.283, s: r(), h: r(), q: r() }); }
  return { g, burst(t, { r: R = 2, up = 0.8, size = 0.4, life = 0.9 } = {}) { for (const b of L) { const k = t / (life * (0.6 + b.q * 0.5)); b.m.visible = t > 0 && k < 1; if (!b.m.visible) continue; const e = 1 - (1 - k) ** 3, d = R * (0.35 + 0.65 * b.s) * e; b.m.position.set(Math.cos(b.a) * d, 0.1 + up * b.h * e, Math.sin(b.a) * d); b.m.scale.setScalar(Math.max(0.001, size * (0.5 + b.q) * Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.7)); } }, hide() { for (const b of L) b.m.visible = false; } };
}
export function makeSparks(n = 60, color = 0xffd890) { // glowing motes: a body or a light turning into gold dust
  const g = new THREE.Group(), geo = new THREE.OctahedronGeometry(1, 0), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7) }), r = mulberry32(31), L = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); g.add(m); L.push({ m, x: r() - 0.5, y: r(), z: r() - 0.5, d: r(), v: r(), p: r() * 6.28 }); }
  return { g, L, rise(t, { w = 0.6, h = 1.2, d = 0.4, up = 1.2, size = 0.03, spread = 0.7, drift = [0, 0] } = {}) { for (const b of L) { const k = (t - b.d * 0.8) / (0.9 + b.v * 0.8); b.m.visible = k > 0 && k < 1; if (!b.m.visible) continue; b.m.position.set(b.x * w + drift[0] * k + Math.sin(k * 5 + b.p) * 0.07 * spread, b.y * h + up * k * k, b.z * d + drift[1] * k + Math.cos(k * 4 + b.p) * 0.07 * spread); b.m.scale.setScalar(size * (0.6 + b.v) * Math.sin(k * Math.PI)); b.m.rotation.set(k * 5 + b.p, k * 7, 0); } }, hide() { for (const b of L) b.m.visible = false; } };
}
