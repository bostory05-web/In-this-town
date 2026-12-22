// Ep19 shorthand for the shot lists
import { clamp, lerp } from '../util.js';
import { actor, shoot, ez, span } from '../ink/play.js';
export const mkA = (K) => (id, keys, o = {}) => actor(id, keys, { lip: K.lip, ...o });
export function put(st, name, at, A, t, { dir = 1, ext = [-1.35, 1.35, -0.3, 2.75], x = 0, y = 0, hooks, pre, post, ...cel } = {}) { return st.cel(name, at, ext, (pen, g) => { if (pre) pre(pen, g); const k = A.draw(pen, t, x, y, dir, hooks); if (post) post(pen, g, k); }, cel); }
// a move: cam(camera, t, k, [p, l, fov], [p2, l2, fov2], {e, shake, drift, r})
export const go = (cam, t, k, a, b, o = {}) => shoot(cam, { p: a[0], l: a[1], f: a[2] ?? 34, r: o.r ?? 0 }, b ? { p: b[0], l: b[1], f: b[2] ?? a[2] ?? 34, r: o.r2 ?? o.r ?? 0 } : null, b ? ez[o.e ?? 'soft'](k) : 0, { t, shake: o.shake ?? 0, drift: o.drift ?? 0.012 });
export const SIT = { hip: -0.36, nF: { x: 0.28 }, fF: { x: 0.36 } };
export const row = (t, i = 0, W = 2.6, a = 1) => { const q = t * 2 * Math.PI / W + i, c = Math.cos(q) * a, s = Math.sin(q) * a; return (P) => ({ ...P, lean: P.lean + 0.1 + c * 0.14, nA: { ...P.nA, ik: 1, x: 0.42 + c * 0.16, y: 0.9 + s * 0.06, h: [0.86, 0.88, 0.9, 0, 0.5] }, fA: { ...P.fA, ik: 1, x: 0.38 + c * 0.1, y: 1.12 + s * 0.04, front: 1, h: [0.86, 0.88, 0.9, 0, 0.5] } }); };
