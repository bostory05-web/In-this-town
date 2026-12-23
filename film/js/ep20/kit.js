// Ep20 shorthand for the shot lists, and how high the stone has climbed on Haldor at any moment
import { clamp, lerp, smooth } from '../util.js';
import { actor, shoot, ez, span } from '../ink/play.js';
import { snakeTo } from '../ink/cast.js';
import { cloud } from '../ink/pen.js';
import { stoned, frozen, inStone, inVase, speckle } from './stone.js';
export const mkA = (K) => (id, keys, o = {}) => actor(id, keys, { lip: K.lip, ...o });
export function put(st, name, at, A, t, { dir = 1, ext = [-1.35, 1.35, -0.3, 2.75], x = 0, y = 0, hooks, pre, post, ...cel } = {}) { return st.cel(name, at, ext, (pen, g) => { if (pre) pre(pen, g); const k = A.draw(pen, t, x, y, dir, hooks ? (typeof hooks === 'function' ? hooks(pen, g) : hooks) : undefined); if (post) post(pen, g, k); }, { nod: 1, ...cel }); }
export const CAM = { o: null }; // a new camera laid over an old shot (the second version of the film)
export const go = (cam, t, k, a, b, o = {}) => CAM.o ? CAM.o(cam, t, k) : shoot(cam, { p: a[0], l: a[1], f: a[2] ?? 34, r: o.r ?? 0 }, b ? { p: b[0], l: b[1], f: b[2] ?? a[2] ?? 34, r: o.r2 ?? o.r ?? 0 } : null, b ? ez[o.e ?? 'soft'](k) : 0, { t, shake: o.shake ?? 0, drift: o.drift ?? 0.012 });

// the stone line in metres above his soles: boots 0.18, knees 0.36, belt 0.62, belly 0.95, chest 1.1, chin 1.31, all 2.1
export function stoneAt({ T, word, after, L: own }) { if (own) return own; const P = [[0, 0], [T.o3[0] - 0.1, 0], [after('o3') + 0.25, 0.17], [after('o4'), 0.19], [T.a1[0], 0.2], [after('a3'), 0.215], [T.b1[0] - 0.3, 0.27], [T.b1[0] + 1.6, 0.37], [after('b2'), 0.555], [after('b2d'), 0.575], [after('b8'), 0.6], [T.b9[0] - 0.1, 0.62], [word('b9', 8) + 0.3, 0.86], [after('b9'), 0.97], [after('b13'), 1.01], [after('c3'), 1.05], [T.c7[0], 1.08], [after('c8'), 1.13], [word('c9', 9), 1.15], [word('c9', 13), 1.25], [word('c9', 18), 1.302], [after('c9'), 1.315], [after('c10'), 1.325], [after('c10') + 0.35, 1.335], [T.c11[0] - 0.25, 1.52], [T.c11[0] + 0.25, 2.1], [1e4, 2.1]];
  const L = (t) => { let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const [a, x] = P[i - 1], [b, y] = P[i]; return lerp(x, y, clamp((t - a) / (b - a || 1))); }; L.v = (t) => clamp((L(t + 0.12) - L(t - 0.12)) / 0.24 * 5); return L; }
// Haldor with the stone on him
export function putH(st, name, at, A, t, L, { dir = 1, ext = [-1.35, 1.45, -0.3, 2.75], x = 0, y = 0, hooks, pre, post, arm = 0, tone, level, ...cel } = {}) { return st.cel(name, at, ext, (pen, g) => { if (pre) pre(pen, g); const l = level ?? L(t), k = stoned(pen, g, A, t, x, y, dir, l, { hooks: hooks ? (typeof hooks === 'function' ? hooks(pen, g) : hooks) : undefined, arm, tone, puff: level === undefined ? L.v(t) : 0 }); if (post) post(pen, g, k); }, { nod: 1, ...cel }); }
// a figure standing in the dark: everything drawn so far on this cel goes nearly black
export const shadowOver = (g, a, c = '3,14,20') => { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${c},${a})`; g.fillRect(-4, -2, 8, 8); g.restore(); };
// somebody who is a statue (their pose may still be placed by keys)
export const putS = (st, name, at, A, t, { dir = 1, ext = [-1.35, 1.35, -0.3, 2.75], x = 0, y = 0, hooks, pre, post, tone = 'marble', ...cel } = {}) => st.cel(name, at, ext, (pen, g) => { if (pre) pre(pen, g); let k; inStone(pen, () => { k = A.draw(pen, t, x, y, dir, hooks ? hooks(pen, g) : undefined); }, tone); speckle(g, x - 1, y - 0.2, 2, 3, 0.8); if (post) post(pen, g, k); }, { nod: 1, ...cel });
export const freeze = (L) => frozen(L);
export const putV = (st, name, at, A, t, { dir = 1, ext = [-1.35, 1.35, -0.3, 3.0], x = 0, y = 0, hooks, pre, post, white, ...cel } = {}) => st.cel(name, at, ext, (pen, g) => inVase(pen, () => { if (pre) pre(pen, g); const k = A.draw(pen, t, x, y, dir, hooks ? hooks(pen, g) : undefined); if (post) post(pen, g, k); }, white ?? ['#e6b08a', '#a9d49a', '#ecc09a', '#eebb94']), { nod: 1, ...cel });
// hands over the eyes / a hand on the face: head height per person
export const EYE = { crane: 1.68, ruth: 1.6, finn: 1.13, haldor: 1.51, rook: 1.86, gorgon: 1.64 };
export const cover = (id, o = {}) => ({ turn: 0.2, yaw: 0.05, nA: { ik: 1, x: -0.02, y: EYE[id], h: 'flat', front: 2, bs: 1 }, fA: { ik: 1, x: 0.1, y: EYE[id] + 0.02, h: 'flat', front: 2, bs: 1 }, face: 'scared', ...o });
// the back of the Gorgon's head and shoulders, big in the foreground (nobody sees her face yet)
export function gorgonBack(pen, t, { up = 0.6, rim = '#8af0d0' } = {}) { const c = '#0e3a38', L = pen.light; pen.light = { ...L, rim: 1, rimCol: rim, rimW: 1.4 }; pen.shape([[-0.5, -1.0, 1], [-0.44, -0.6], [-0.5, -0.2], [-0.6, 0.12], [-0.42, 0.34], [-0.13, 0.44], [0.13, 0.44], [0.42, 0.34], [0.6, 0.12], [0.5, -0.2], [0.44, -0.6], [0.5, -1.0, 1]], { fill: '#1f4a48' }); pen.shape([[-0.6, 0.0, 1], [-0.58, 0.14], [-0.42, 0.34], [-0.14, 0.44], [0.14, 0.44], [0.42, 0.34], [0.58, 0.14], [0.6, 0.0, 1], [0.3, 0.2], [0, 0.26], [-0.3, 0.2]], { fill: '#5a9a80' }); pen.shape([[-0.12, 0.36, 1], [-0.11, 0.62, 1], [0.11, 0.62, 1], [0.12, 0.36, 1]], { fill: '#5a9a80' }); const COL = ['#1f6a56', '#1a5a5e', '#3f7a3a', '#24505e', '#2f7a58']; for (let i = 0; i < 13; i++) { const a = lerp(3.9, -0.76, i / 12); snakeTo(pen, Math.cos(a) * 0.2, 0.9 + Math.sin(a) * 0.2, a, 0.4 + 0.06 * Math.sin(i * 7) + up * 0.05, 0.036, COL[i % 5], i * 2.1, 0, up * 0.4); }
  pen.shape(cloud(0, 0.9, 0.235, 0.245, 13, 0.09, 4), { fill: '#184f46' }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.055, b = Math.atan2(Math.sin(a), Math.cos(a)); snakeTo(pen, Math.cos(a) * r, 0.92 + Math.sin(a) * r, b, 0.2, 0.032, COL[(i + 2) % 5], i * 1.7 + 4, 0.1, 0); } pen.light = L; }
export { stoned, inStone, inVase, ez, span };
