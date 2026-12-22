// Acting (Ep19 on): poses keyed on the timeline, with anticipation, overshoot and settle; walk and run cycles whose feet
// do not slide; breathing, blinks, small eye darts; talking with the head and the brows; and the follow-through of hair,
// hats, scarves and coat tails. Everything is a pure function of the time.
import { clamp, lerp, noise1, smooth } from '../util.js';
import { POSE, HANDS, face, FACES, solve } from './rig.js';
import { CAST } from './cast.js';

const isO = (o) => o && typeof o === 'object' && !Array.isArray(o);
export function merge(a, b) { const o = { ...a }; for (const k in b) { const v = b[k]; if (v === undefined) continue; if (k === 'h' && typeof v === 'string') o[k] = HANDS[v]; else if (k === 'face' && typeof v === 'string') o[k] = face(v); else if (isO(v)) o[k] = k === 'face' ? { ...face('neutral'), ...v } : merge(a[k] || {}, v); else o[k] = v; } return o; }
export function mixP(a, b, k) { if (k === 0) return a; if (k === 1) return b; const o = {}; for (const q in b) { const x = a[q], y = b[q]; o[q] = typeof y === 'number' ? lerp(x ?? y, y, k) : Array.isArray(y) ? y.map((v, i) => lerp((x || y)[i], v, k)) : isO(y) ? mixP(x || y, y, k) : y; } return o; }
const E = {
  back: (x) => { x = clamp(x); const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }, // overshoot, settle
  antic: (x) => { x = clamp(x); return x < 0.28 ? -0.1 * Math.sin(x / 0.28 * Math.PI) : E.back((x - 0.28) / 0.72); }, // a small move the other way first
  smooth: (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, snap: (x) => 1 - Math.pow(1 - clamp(x), 4), lin: clamp,
};
// keys: [[t, pose, {d, e}], ...] -> pose(t). Later keys start from wherever the earlier move has got to.
export function track(keys, base = {}) {
  const b0 = merge(POSE, base); let tgt = merge(b0, keys[0] ? keys[0][1] : {}); const K = [{ t: keys.length ? keys[0][0] : 0, from: tgt, to: tgt, d: 0.01, e: 'snap' }];
  const at = (n, t) => { const q = K[n]; return mixP(q.from, q.to, E[q.e](q.d > 0 ? (t - q.t) / q.d : 1)); };
  for (let i = 1; i < keys.length; i++) { const [t, p, o = {}] = keys[i]; const from = at(i - 1, t); tgt = merge(tgt, p); K.push({ t, from, to: tgt, d: o.d ?? 0.42, e: o.e ?? 'back' }); }
  return (t) => { let n = 0; while (n < K.length - 1 && t >= K[n + 1].t) n++; return at(n, t); };
}
// walk / run: x is the distance walked; the planted foot stays where it is on the ground
export function gait(P, x, { run = 0, k = 1, stride = 0.62, arms = 1, bounce = 1, lean, id = 'finn' } = {}) {
  if (k <= 0.001) return P; const C = CAST[id], leg = C.hip; const s = leg * lerp(0.36, 0.55, run) * (stride / 0.62), st = lerp(0.6, 0.36, run), cyc = 2 * s / st, ph = x / cyc;
  const foot = (p) => { p -= Math.floor(p); if (p < st) { const q = p / st; return { x: lerp(s, -s, q), y: 0, r: q < 0.14 ? lerp(run ? 0.08 : 0.36, 0, q / 0.14) : q > 0.62 ? -smooth(0.62, 1, q) * lerp(0.75, 0.95, run) : 0 }; } const q = (p - st) / (1 - st), e = q * q * (3 - 2 * q); return { x: lerp(-s, s, e), y: Math.sin(Math.PI * Math.min(1, q * 1.08)) ** 1.1 * leg * lerp(0.12, 0.42, run) * (q < 1 ? 1 : 0), r: lerp(-0.85, 0.4, smooth(0.1, 0.95, q)) * lerp(1, 0.9, run) }; };
  const a = foot(ph), b = foot(ph + 0.5), w2 = Math.cos(ph * 4 * Math.PI - (run ? 1.0 : 0.6)), sw = Math.cos(ph * 2 * Math.PI), bob = run ? 0.055 : 0.022;
  const g = { hip: P.hip - leg * lerp(0.025, 0.07, run) - w2 * leg * bob * bounce, y: P.y + (run ? Math.max(0, -Math.cos(ph * 4 * Math.PI - 0.3)) * leg * 0.05 * bounce : 0), lean: P.lean + (lean ?? lerp(0.05, 0.3, run)) + w2 * 0.015, bend: P.bend + sw * 0.05, roll: P.roll + sw * 0.02, pitch: P.pitch + w2 * 0.05, turn: Math.max(P.turn, 0.7),
    nF: { x: a.x, y: a.y, r: a.r }, fF: { x: b.x, y: b.y, r: b.r } };
  if (arms) { const am = lerp(0.42, 0.95, run) * arms, lag = Math.cos(ph * 2 * Math.PI - 0.45), e0 = lerp(0.28, 1.55, run); g.nA = { ...P.nA, a: lerp(P.nA.a, -sw * am + run * 0.1, 1), e: e0 + Math.max(0, -lag) * lerp(0.35, 0.3, run), w: lag * 0.2, h: run ? HANDS.fist : HANDS.rest, ik: 0 }; g.fA = { ...P.fA, a: sw * am + run * 0.1, e: e0 + Math.max(0, lag) * lerp(0.35, 0.3, run), w: -lag * 0.2, h: run ? HANDS.fist : HANDS.rest, ik: 0 }; }
  return mixP(P, { ...P, ...g }, k);
}
export const strideOf = (id, run = 0, stride = 0.62) => 2 * CAST[id].hip * lerp(0.36, 0.55, run) * (stride / 0.62) / lerp(0.6, 0.36, run);

const h1 = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
// the life under every pose. talk = {m, r, g}: loudness and rounding of the mouth now, g = 1 while the line runs (the hands
// talk too); emph = a slow accent 0..1. Weight moves from foot to foot, the head follows the eyes, a laugh shakes the belly.
const beat = (t, per, sd, dur = 0.38) => { const q = t / per + sd * 0.37, n = Math.floor(q), k = smooth(0, dur, (q - n) * per), f = (i, j) => h1(i * 5.3 + sd * 2.7 + j * 11.1) * 2 - 1; return (j) => lerp(f(n - 1, j), f(n, j), k); };
export function life(P, t, seed = 1, { talk, emph = 0, calm = 1, still = 0, walking = 0 } = {}) {
  const live = 1 - still, o = { ...P, nA: { ...P.nA }, fA: { ...P.fA } }, b = Math.sin(t * 1.75 + seed * 2.1), W = beat(t, 2.7, seed + 3, 0.9), G = beat(t, 1.15, seed, 0.16);
  o.breath = P.breath + b * 0.8 * calm; o.hip = P.hip + b * 0.0022; o.lean = P.lean + noise1(t * 0.35 + seed * 9) * 0.016 * live;
  o.hx = P.hx + noise1(t * 0.22 + seed * 5) * 0.012 * live; o.roll = P.roll + noise1(t * 0.55 + seed * 3) * 0.03 * live; o.pitch = P.pitch + noise1(t * 0.6 + seed * 4.4) * 0.05 * live;
  if (P.blink < 0.5) { const cyc = 3.1, n = Math.floor((t + seed * 1.37) / cyc), at = (n + 0.25 + 0.6 * h1(n + seed * 13)) * cyc - seed * 1.37, d = t - at, bl = (d) => d < 0 || d > 0.2 ? 0 : d < 0.07 ? d / 0.07 : 1 - (d - 0.07) / 0.13; let v = bl(d); if (h1(n * 3 + seed) > 0.72) v = Math.max(v, bl(d - 0.26)); o.blink = Math.max(P.blink, v); }
  { const n = Math.floor(t / 1.15 + seed * 0.31), k = smooth(0, 0.09, (t / 1.15 + seed * 0.31 - n) * 1.15), f = (q) => (h1(q * 5.3 + seed) - 0.5) * 0.24, g = (q) => (h1(q * 7.9 + seed) - 0.5) * 0.16; o.lx = P.lx + lerp(f(n - 1), f(n), k); o.ly = P.ly + lerp(g(n - 1), g(n), k); }
  if (!walking) { // weight from one foot to the other, the chest against it; the head after the eyes
    const s = W(0) * live, L = beat(t - 0.12, 2.3, seed + 8, 0.45), y = L(1) * live; o.hx += s * 0.03; o.hip -= Math.abs(s) * 0.006; o.bend = P.bend - s * 0.16; o.lean -= s * 0.028; o.roll += s * 0.045 + y * 0.03; o.yaw = P.yaw + y * 0.1; o.pitch += L(2) * 0.05 * live;
    for (const [A, j, sg] of [[o.nA, 3, 1], [o.fA, 4, -1]]) if (A.ik < 0.5) { A.a += -s * 0.05 * sg + b * 0.018; A.e += b * 0.03 + s * 0.04; } else A.y += b * 0.006;
  }
  const lo = P.face.arc ?? 0; if (lo > 0.4 && live) { const q = Math.abs(Math.sin(t * 9.5 + seed)) * lo; o.hip += (q - 0.5) * 0.022; o.breath += q * 1.6; o.pitch += (0.5 - q) * 0.07; o.lean -= 0.03 * lo; }
  if ((P.face.sweat ?? 0) > 0.4) { o.hx += Math.sin(t * 47) * 0.004; o.roll += Math.sin(t * 41) * 0.012; }
  if (talk) {
    const e = emph, g = talk.g ?? 1; if (talk.on ?? 1) { o.mo = talk.m; o.mr = talk.r; o.face = { ...P.face, bh: P.face.bh + e * 0.38, open: P.face.open * 0.3 }; }
    o.pitch += -e * 0.2 + talk.m * 0.05; o.roll += (Math.sin(t * 2.3 + seed) * 0.05 * (0.3 + e) + G(5) * 0.05) * g; o.lean += (e * 0.075 + G(6) * 0.045) * g; o.hip -= e * 0.02 * g; o.bend += G(7) * 0.16 * g; o.yaw += G(8) * 0.12 * g; o.hx += G(9) * 0.02 * g;
    if (!walking) for (const [A, j, far] of [[o.nA, 0, 0], [o.fA, 1, 1]]) { // the hands talk on the beats; a fist on a hip or folded arms stay where they are
      const h = A.h, busy = Array.isArray(h) && h[1] > 0.7; if (A.ik > 0.5) { A.x += G(j + 10) * 0.045 * g; A.y += (G(j + 12) * 0.05 + e * 0.06) * g; continue; }
      if (busy && h[0] > 0.7) { A.e += e * 0.1 * g; continue; } const hi = smooth(0.45, 0.95, Math.abs(A.a)), m = g * (0.6 + 0.4 * e), r = lerp((far ? 0.42 : 0.3) + G(j) * 0.36, G(j) * 0.34 + e * 0.12, hi); A.a += r * m; A.e += lerp(0.55 + G(j + 2) * 0.5, G(j + 2) * 0.45, hi) * m; A.w = (A.w ?? 0) + G(j + 4) * 0.25 * m; if (!busy && Array.isArray(h)) A.h = h.map((x, i) => lerp(x, HANDS.open[i], 0.8 * m)); }
  }
  return o;
}
// follow-through: how far the head and the chest have just moved (hair, hats, tails trail behind)
export function dragOf(id, fn, t, dirX = 1) {
  const f = (u) => { const P = fn(u), k = solve(id, P), c = Math.cos(P.rot), s = Math.sin(P.rot), hx = k.head[0] - k.H[0], hy = k.head[1] - k.H[1]; return [P.x * dirX + k.H[0] + hx * c - hy * s, P.y + k.H[1] + hx * s + hy * c, P.x * dirX + k.T(0, 0.3)[0], P.y + k.T(0, 0.3)[1], P.yaw]; };
  const a = f(t), b = f(t - 0.08), c = f(t - 0.18), R = CAST[id].headR, w = (i) => (a[i] - b[i]) * 0.6 + (b[i] - c[i]) * 0.55, L = (v, m) => m * Math.tanh(v / m);
  return { hx: L(w(0) / R + (a[4] - c[4]) * 0.35, 1.5), hy: L(w(1) / R, 1.5), bx: L(w(2), 0.2), by: L(w(3), 0.2) };
}
