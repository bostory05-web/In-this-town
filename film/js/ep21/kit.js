// Ep21 shorthand: actors, cameras along the corridors, the lantern in Ruth's hand, the string on Haldor's belt, small props
import { clamp, lerp, noise1, smooth } from '../util.js';
import { actor } from '../ink/play.js';
import { handPoint, HANDS } from '../ink/rig.js';
import { drone, fly } from '../ep20b/isle3.js';
import { side, ez, span, rush } from '../ep20b/kit.js';
import { lantern, dust } from '../ep19/props2.js';
import { glow } from '../ep19/bits.js';
import { lamp, litAt, man, thing, yarn, sag, crumbs, occ, C, ambient } from './lamp.js';
import { track3, way, line3, cell, coilWay, cu } from './maze3.js';
import { stairY } from './rooms3.js';
import './looks.js';
export { clamp, lerp, noise1, smooth, handPoint, drone, fly, side, ez, span, rush, lantern, dust, glow, lamp, litAt, man, thing, yarn, sag, crumbs, occ, C, cell, ambient, HANDS };

export const GRIP = [0.86, 0.88, 0.9, 0, 0.5], PI = Math.PI;
const LIPID = { craneN: 'crane', haldorF: 'haldor', haldorB: 'haldor', haldorN: 'haldor' };
export const kit = (K) => { const { S } = K; return { ...K, A: (id, keys, o = {}) => actor(id, keys, { lip: (i, t) => K.lip(LIPID[i] ?? i, t), ...o }), add: (t0, set, name, cam, run) => S.push({ t0, set, name, cam, run }), W: (id) => (w, n) => K.wd(id, w, n) }; };
// cameras: D orbits, cranes and pulls; FL flies along points
export const D = (o, e = 'soft') => (cam, t, k, u, st) => drone(cam, t, (typeof e === 'function' ? e : ez[e])(k), typeof o === 'function' ? o(t, k, u, st) : o);
export const FL = (P, L, o = {}, e = 'soft') => (cam, t, k, u) => fly(cam, t, (typeof e === 'function' ? e : ez[e])(k), typeof P === 'function' ? P(t, k, u) : P, typeof L === 'function' ? L(t, k, u) : L, o);
export const right = (cam) => { const e = cam.matrixWorld.elements, l = Math.hypot(e[0], e[2]) || 1; return [e[0] / l, e[2] / l]; };
export const onCam = (st, at, x, y, z = 0) => { const r = right(st.cam); return [at[0] + r[0] * x - r[1] * -z * 1, at[1] + y, at[2] + r[1] * x + r[0] * z]; }; // x to the right of the picture, y up, z towards the camera
// the front door's string runs along this way (RT.at(s): s metres from the door); the last cell is 315 m in
export const RT = track3(way([7, 14], [3, 13]), 1.05);
export const at = (s, sd = 0, y = 0) => { const p = RT.at(s, sd).p; return [p[0], p[1] + y, p[2]]; };
const Sn = []; { const C0 = way([7, 14], [3, 13]); let s = 0; for (const c of C0) { const [x, z] = cell(...c); let b = 1e9, bs = s; for (let q = s; q < s + 6; q += 0.1) { const p = RT.at(q).p, d = Math.hypot(p[0] - x, p[2] - z); if (d < b - 1e-6) { b = d; bs = q; } } s = bs; Sn.push(bs); } }
export const sc = (i) => { const n = Math.floor(i), f = i - n; return f ? lerp(Sn[n], Sn[n + 1], f) : Sn[n]; }; // metres to the middle of cell i of the way
export const back = (d) => Math.atan2(-d[0], -d[1]), front = (d) => Math.atan2(d[0], d[1]); // camera yaw behind / in front of somebody going in direction d
// the one way into the middle of the Labyrinth
export const CW = line3(coilWay.map((p) => cu(...p)), 0.8);

// the lantern in the near hand
// (its glow is small: a big one would wash out the people behind it)
export function lamplet(pen, g, x, y, s = 1) { glow(g, x, y - 0.14 * s, 0.5 * s, '#ffc25a', 0.5); pen.push(x, y, 0, s, s); pen.line([[-0.06, -0.04], [0, 0.02], [0.06, -0.04]], { w: 1.3 }); pen.shape([[-0.08, -0.05, 1], [0.08, -0.05, 1], [0.065, -0.24, 1], [-0.065, -0.24, 1]], { fill: '#fff3b4', shade: 0, w: 0.9 }); pen.shape([[-0.02, -0.21], [-0.03, -0.15], [0.005, -0.08, 1], [0.035, -0.15], [0.02, -0.21]], { fill: '#ffb02e', shade: 0, w: 0.4, col: '#ff8a1e' }); pen.shape([[-0.1, -0.05, 1], [0, 0.0], [0.1, -0.05, 1]], { fill: '#4a3a34' }); pen.shape([[-0.09, -0.23, 1], [-0.09, -0.28, 1], [0.09, -0.28, 1], [0.09, -0.23, 1]], { fill: '#4a3a34' }); pen.pop(); }
export const LAN = (s = 1) => (pen, g) => ({ near: (k2) => { const p = handPoint(k2.nA, 0.06); lamplet(pen, g, p[0], p[1] - 0.02, s); } });
export const lanternAt = (st, p, dir = 1, { r = 7.6, x = 0.45, y = 1.05, z = 0.5, pow = 1.25, col = '#ffb45c' } = {}) => lamp(st, 0, onCam(st, p, dir * x, y, z), r, col, 0.05, pow);
export const HOLD = { a: 1.05, e: 0.75, h: 'fist', front: 2 };
// string from Haldor's belt
export const beltOf = (st, p, dir = 1, x = 0.4, y = 0.68) => onCam(st, p, dir * x, y, 0.06);
// Haldor pulled through the air by his belt: head first, arms ahead, legs behind
export const flyP = (t, { up = 0.55, wob = 1, face = 'shock' } = {}) => ({ rot: -1.28 + 0.07 * Math.sin(t * 9) * wob, y: up - 0.62 + 0.09 * Math.sin(t * 6.3) * wob, turn: 0.7, yaw: 0.55, pitch: 0.65, lean: 0.05, bend: -0.15, face, nA: { a: 2.7 + 0.2 * Math.sin(t * 13), e: 0.25, h: 'open', front: 2, ik: 0 }, fA: { a: 2.4 + 0.25 * Math.sin(t * 11 + 1), e: 0.3, h: 'open', front: 1, ik: 0 }, nF: { x: -0.12 + 0.12 * Math.sin(t * 14), y: -0.02, r: -0.9 }, fF: { x: 0.1 - 0.12 * Math.sin(t * 14), y: -0.02, r: -0.9 } });
// a pair of boots, held by their tops
export function boots(pen, x, y, r = 0, s = 1) { pen.push(x, y, r, s, s); for (const [dx, a] of [[-0.09, -0.18], [0.09, 0.14]]) { pen.push(dx, 0, a); pen.shape([[-0.1, 0.04, 1], [0.1, 0.04, 1], [0.085, -0.26], [0.24, -0.34], [0.26, -0.42, 1], [-0.09, -0.42, 1], [-0.085, -0.2]], { fill: '#6a4028' }); pen.shape([[-0.115, 0.05, 1], [0.115, 0.05, 1], [0.105, -0.04, 1], [-0.105, -0.04, 1]], { fill: '#a87848', w: 0.9 }); pen.line([[-0.09, -0.4], [0.26, -0.4]], { w: 2.4, col: '#2e1a14', ta: 0, tb: 0 }); pen.pop(); } pen.pop(); }
export const BOOTS = (pen) => ({ near: (k2) => { const p = handPoint(k2.nA, 0.05); boots(pen, p[0], p[1] - 0.03, 0.1, 0.85); } });
// dust round somebody who slides
export const skid = (st, name, p, dir, t, a = 1, s = 0.32) => thing(st, name, p, [-2.4, 2.4, -0.3, 1.6], (pen) => { pen.ctx.globalAlpha = a; dust(pen, -dir * 0.4, 0.02, t, { dir: -dir, n: 8, s, col: '#d8c4b0' }); }, { h: 0.3, n: 3 });
// little horns with the fingers (Finn's joke that nobody gets)
const hz = { ik: 1, e: 0.2, a: 0.1, w: 0, bs: -1 }; export const HORNS = { nA: { ...hz, x: -0.21, y: 1.34, h: HANDS.point, front: 0 }, fA: { ...hz, x: 0.23, y: 1.34, h: HANDS.point, front: 0 } };
// the back of Haldor's head: bandana, knot and ears instead of a face
export const backHead = (pen, k) => { const [x, y] = k.head, R = 0.215; pen.shape([[x - R * 1.02, y + 0.02], [x - R * 0.9, y + R * 0.75], [x, y + R * 1.08], [x + R * 0.9, y + R * 0.75], [x + R * 1.02, y + 0.02], [x + R * 0.86, y - R * 0.75], [x, y - R * 1.02], [x - R * 0.86, y - R * 0.75]], { fill: '#eab089' }); pen.shape([[x - R * 1.06, y - 0.02, 1], [x - R * 0.96, y + R * 0.75], [x, y + R * 1.16], [x + R * 0.96, y + R * 0.75], [x + R * 1.06, y - 0.02, 1], [x, y - R * 0.34]], { fill: '#d8322a', inside: (c) => { c.fillStyle = '#fff4e0'; for (const [a, b] of [[-0.1, 0.12], [0.02, 0.17], [0.12, 0.1], [-0.03, 0.05], [0.07, 0.01], [-0.14, 0.02]]) { c.beginPath(); c.arc(x + a, y + b, 0.022, 0, 7); c.fill(); } } }); for (const s of [-1, 1]) pen.shape([[x, y - 0.06, 1], [x + s * 0.09, y - 0.13], [x + s * 0.06, y - 0.27, 1], [x + s * 0.02, y - 0.15]], { fill: '#d8322a', w: 0.9 }); pen.oval(x, y - 0.07, 0.035, 0.03, { fill: '#b8241f' }); };
// somebody running or walking: x metres per second
export const mover = (A, id, seed, v, keys, { run = 1, t0 = 0, mod, stride, arms = 1, k } = {}) => A(id, keys, { seed, walk: (t) => ({ x: (t - t0) * v, k: k ? k(t) : 1, run, arms, ...(stride ? { stride } : {}) }), mod });
// the whole picture trembles: 0..1 with a slow tail
export const quake = (t, t0, d = 2.2) => { const u = t - t0; return u < 0 ? 0 : smooth(0, 0.12, u) * (1 - smooth(d * 0.35, d, u)); };
export { stairY };
// several people on the same way: L = [{n, A, s, sd, hooks, up, dir}], going towards the door (m = -1) or away from it (m = 1)
export function pack(st, cam, t, L, { track = RT, m = -1, y } = {}) { return L.map((q) => { const o = track.at(q.s, q.sd ?? 0), p = [o.p[0], (y ? y(q.s) : 0) + (q.up ?? 0), o.p[2]], d = [o.d[0] * m, o.d[1] * m], sh = q.dir ?? side(cam, d); return { ...q, p, d, sh }; }).map((q) => { if (q.lamp) lanternAt(st, q.p, q.sh, q.lamp === 1 ? {} : q.lamp); return q; }).map((q) => { q.k = man(st, q.n, q.p, q.A, t, { dir: q.sh, ext: [-1.8, 1.8, -0.5, 2.8], hooks: q.hooks, sh: q.shadow, n: q.o ?? 0, post: q.post }); return q; }); }
// the painted-wall people
import { inWall, bull, PIG, bullHead, hatProp } from './looks.js';
export { inWall, bull, PIG, hatProp };
export const FR = (st, n, A, t, x, { y = 0, z = 0, dir = 1, w = 0, ext = [-1.5, 1.5, -0.3, 3.2], hooks, pre, post, order, s = 1 } = {}) => st.cel(n, [x, y, z], ext.map((v) => v * s), (pen, g) => inWall(pen, () => { pen.push(0, 0, 0, s, s); if (pre) pre(pen, g); const k = A.draw(pen, t, 0, 0, dir, hooks ? hooks(pen, g) : undefined); if (post) post(pen, g, k); pen.pop(); }, w), { nod: 1, order });
export const FD = (st, n, x, ext, fn, o = {}) => st.cel(n, [x, o.y ?? 0, o.z ?? 0], ext, (pen, g) => { if (o.raw) fn(pen, g); else inWall(pen, () => fn(pen, g), o.w); }, { nod: 1, order: o.order });
// a ball of red string
export const ball = (pen, x, y, r, a = 0) => { pen.oval(x, y, r, r, { fill: '#e23a30' }); pen.push(x, y, a); for (const [u, v, w] of [[-0.4, 0.9, 0.3], [0, 1, 0.1], [0.4, 0.9, -0.2]]) pen.line([[u * r, -v * r * 0.8], [u * r + w * r, 0], [u * r, v * r * 0.8]], { w: 0.8, col: '#7a1420' }); pen.pop(); };

// the shadow of something with horns, on a wall
export const hornShadow = (st, name, at, { s = 1, x = 0, sw = 0, a = 0.9, col = '#170b2c' } = {}) => thing(st, name, at, [-3, 3, -0.1, 3.9], (pen, g) => { g.globalAlpha = a; pen.push(x, 0, sw, s, s); const o = { fill: col, col, shade: 0, rim: 0, w: 0.4 }; for (const q of [-1, 1]) { pen.shape([[q * 0.16, 2.2], [q * 0.55, 2.28], [q * 0.85, 2.55], [q * 0.84, 3.15, 1], [q * 1.12, 2.62], [q * 0.86, 2.12], [q * 0.3, 1.98]], o); pen.shape([[q * 0.36, 2.12, 1], [q * 0.74, 1.98], [q * 0.4, 1.86, 1]], o); } pen.shape([[-1.15, -0.1, 1], [-1.05, 0.9], [-0.6, 1.4], [-0.3, 1.62], [-0.36, 2.05], [-0.22, 2.36], [0.22, 2.36], [0.36, 2.05], [0.3, 1.62], [0.6, 1.4], [1.05, 0.9], [1.15, -0.1, 1]], o); pen.pop(); g.globalAlpha = 1; }, { tint: '#ffffff', n: -5 });
// the bull's-head cup in somebody's hands or on a shelf: black stone, gold horns
export const cupProp = (pen, x, y, s = 0.22, r = 0, yw = 0.25) => { const S0 = pen.S; pen.push(x, y, r, s, s); pen.S *= s; bullHead({ pen, D: { hx: 0, hy: 0 }, yw, fc: { l: 1, r: 1 }, P: { still: 1 } }, { cup: 1 }); pen.S = S0; pen.pop(); };
// a way through points [t, x, z, dir?]: where somebody is, which way they look and how far they have run
export const route = (P) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return (t) => { if (t <= P[0][0]) return { x: P[0][1], z: P[0][2], len: 0, mv: 0, dir: P[0][3] ?? 1 }; let i = 0; while (i < P.length - 1 && t >= P[i + 1][0]) i++; const a = P[i], b = P[i + 1]; let dir = 1; for (let j = Math.min(i + 1, P.length - 1); j > 0; j--) { if (P[j][3]) { dir = P[j][3]; break; } const d = P[j][1] - P[j - 1][1]; if (Math.abs(d) > 0.2) { dir = Math.sign(d); break; } } if (!b) return { x: a[1], z: a[2], len: D[i], mv: 0, dir }; const k = clamp((t - a[0]) / (b[0] - a[0])), sp = (D[i + 1] - D[i]) / (b[0] - a[0]); return { x: lerp(a[1], b[1], k), z: lerp(a[2], b[2], k), len: lerp(D[i], D[i + 1], k), mv: clamp(sp / 1.5), sp, dir }; }; };
