// Ep20b shorthand: figures standing in the real 3D sets, a 3D cart and rope, and the stone clock of the second version
import * as THREE from 'three';
import { clamp, lerp, noise1, smooth } from '../util.js';
import { put, putH, putS } from '../ep20/kit.js';
import { inst, mergeG, LOOK, hAt, onRoad } from './isle3.js';
export * from '../ep20/kit.js';

// painter's order by distance, and how far a figure is pulled towards the camera so the ground never cuts its feet
export const far3 = (cam, p) => Math.hypot(p[0] - cam.position.x, p[1] - cam.position.y, p[2] - cam.position.z);
export const ord3 = (cam, p, n = 0) => Math.round(30000 - 40 * far3(cam, p)) + n;
const pull = (c, cam, at, m) => { if (!c) return c; const d = Math.max(0.5, far3(cam, at)); c.m.polygonOffset = true; c.m.polygonOffsetFactor = 0; c.m.polygonOffsetUnits = -(cam.near * m / (d * d)) * 16777216; return c; };
const hz3 = (st, cam, at) => st.i3 ? 0.55 * smooth(LOOK[st.mood].far * 0.12, LOOK[st.mood].far, far3(cam, at)) : 0;
// put / putH / putS / any drawing, at a point of the 3D world; o.n = order among things at the same place, o.pull in metres
export const put3 = (st, name, at, A, t, { n = 0, pull: m = 0.5, ...o } = {}) => pull(put(st, name, at, A, t, { nod: 0, order: ord3(st.cam, at, n), hz: hz3(st, st.cam, at), haze: st.i3 ? LOOK[st.mood].haze : undefined, ...o }), st.cam, at, m);
export const putH3 = (st, name, at, A, t, L, { n = 0, pull: m = 0.5, ...o } = {}) => pull(putH(st, name, at, A, t, L, { nod: 0, order: ord3(st.cam, at, n), ...o }), st.cam, at, m);
export const putS3 = (st, name, at, A, t, { n = 0, pull: m = 0.5, ...o } = {}) => pull(putS(st, name, at, A, t, { nod: 0, order: ord3(st.cam, at, n), ...o }), st.cam, at, m);
export const cel3 = (st, name, at, ext, fn, { n = 0, pull: m = 0.5, ...o } = {}) => pull(st.cel(name, at, ext, fn, { nod: 0, order: ord3(st.cam, at, n), hz: hz3(st, st.cam, at), haze: st.i3 ? LOOK[st.mood].haze : undefined, ...o }), st.cam, at, m);
// which way a walk along dir looks on screen: +1 = to the right
export const side = (cam, d) => { const e = cam.matrixWorld.elements; return e[0] * d[0] + e[2] * d[1] >= 0 ? 1 : -1; };

const cyl = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n), box = () => new THREE.BoxGeometry(1, 1, 1);
// the market cart as a real object: +x is forward; group.userData.wheels turn
export function cart3(st, m = st.mood) { if (st.cart3) return st.cart3; const G = new THREE.Group(), wd = '#a8713f', dk = '#7a4c2c'; inst(st, m, box(), [{ p: [0, 0.46, 0], s: [1.7, 0.09, 1.0], c: dk }, { p: [0, 0.66, 0.5], s: [1.76, 0.34, 0.07], c: wd }, { p: [0, 0.66, -0.5], s: [1.76, 0.34, 0.07], c: wd }, { p: [0.85, 0.66, 0], s: [0.07, 0.34, 1.0], c: wd }, { p: [-0.85, 0.66, 0], s: [0.07, 0.34, 1.0], c: wd }, ...[-0.42, 0.42].map((z) => ({ p: [-1.25, 0.72, z], s: [1.1, 0.07, 0.07], c: dk, rz: -0.35 })), { p: [-1.72, 0.9, 0], s: [0.07, 0.07, 0.98], c: dk }, ...[-0.8, 0, 0.8].flatMap((x) => [0.53, -0.53].map((z) => ({ p: [x, 0.66, z], s: [0.09, 0.4, 0.05], c: dk })))], { par: G });
  const W = []; for (const z of [-0.66, 0.66]) { const w = new THREE.Group(); w.position.set(0, 0.42, z); const rim = new THREE.TorusGeometry(0.38, 0.055, 8, 20), hub = cyl(0.09, 0.09, 0.16, 10); hub.rotateX(Math.PI / 2); inst(st, m, mergeG([[rim, 0, 0, 0, 1, 1, 1.3], [hub]]), [{ p: [0, 0, 0], s: 1, c: '#8a5a34' }], { par: w }); inst(st, m, box(), [0, 1, 2].map((i) => ({ p: [0, 0, 0], s: [0.72, 0.055, 0.05], rz: i * Math.PI / 3, c: dk })), { par: w }); G.add(w); W.push(w); }
  G.visible = false; st.scene.add(G); st.items.push({ mesh: G, upd: () => { G.visible = false; } }); G.rotation.order = 'YXZ'; return st.cart3 = { G, set(p, d, roll = 0, tilt = 0, lean = 0) { G.visible = true; G.position.set(...p); G.rotation.set(lean, -Math.atan2(d[1], d[0]), tilt); for (const w of W) w.rotation.z = -roll / 0.43; } }; }
// a rope (or any straight stick) between points
export function rope3(st, name, P, r = 0.035, col = '#c89a5c') { const R = st.ropes ??= {}; let o = R[name]; if (!o) { o = R[name] = { q: [] }; } while (o.q.length < P.length - 1) { const G = new THREE.Group(), g = cyl(1, 1, 1, 6); g.translate(0, 0.5, 0); inst(st, st.mood ?? 'hall', g, [{ p: [0, 0, 0], s: 1, c: col }], { par: G, px: 1 }); st.scene.add(G); st.items.push({ mesh: G, upd: () => { G.visible = false; } }); o.q.push(G); } const up = new THREE.Vector3(0, 1, 0); for (let i = 0; i < P.length - 1; i++) { const a = new THREE.Vector3(...P[i]), d = new THREE.Vector3(...P[i + 1]).sub(a), l = d.length(), G = o.q[i]; G.visible = true; G.position.copy(a); G.scale.set(r, l * 1.01, r); G.quaternion.setFromUnitVectors(up, d.normalize()); } }
// speed lines over the picture; dust behind something fast
export const rush = (st, cam, t, n = 14, a = 0.7, col = '255,255,255') => { const e = cam.matrixWorld.elements, D = 2, at = [0, 1, 2].map((i) => cam.position.getComponent(i) - e[8 + i] * D), h = Math.tan(cam.fov * Math.PI / 360) * D; st.cel('rush', at, [-h * 1.8, h * 1.8, -h, h], (pen) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283 + 0.4 * noise1(i * 3.1), u = (t * 2.6 + i * 0.37) % 1, r0 = h * (0.95 + u * 0.6), c = Math.cos(q) * 1.45, s = Math.sin(q); pen.line([[c * r0, s * r0], [c * (r0 + h * 0.5), s * (r0 + h * 0.5)]], { w: 2.4 + 2 * (i % 3), col: `rgba(${col},${a * Math.sin(u * Math.PI)})`, ta: 0.5, tb: 0 }); } }, { nod: 1, order: 60000 }); };
export { hAt, onRoad };

// how high the stone has climbed (metres): boots .18, knees .36, belt .62, belly .95, chest 1.1, chin 1.31, all 2.1
export function clock({ T, after, wd }) { const P = [[0, 0], [T.o3[0] - 0.1, 0], [after('o3') + 0.25, 0.17], [T.a1[0], 0.19], [after('a3'), 0.22], [T.s1[0], 0.26], [T.s3[0], 0.36], [T.b2[0] - 0.2, 0.44], [after('b2'), 0.56], [after('s16'), 0.6], [T.t4[0], 0.63], [T.t9[0] - 0.2, 0.72], [after('t9'), 0.95], [after('t18'), 0.98], [T.b11[0], 1.0], [T.c7[0], 1.06], [after('c8'), 1.13], [T.w2[0], 1.17], [T.w5[0] - 0.3, 1.24], [after('w5'), 1.31], [after('c10'), 1.325], [after('c10') + 0.35, 1.335], [T.c11[0] - 0.25, 1.52], [T.c11[0] + 0.25, 2.1], [1e6, 2.1]];
  const L = (t) => { let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const [a, x] = P[i - 1], [b, y] = P[i]; return lerp(x, y, clamp((t - a) / (b - a || 1))); }; L.v = (t) => clamp((L(t + 0.12) - L(t - 0.12)) / 0.24 * 5); return L; }
