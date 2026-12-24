// Ep23 shorthand: everything from Ep22 plus the state of the city through the film, the way down, the crowd
import { kit as kit22, D, FL, man, thing, lamp, clamp, lerp, smooth, ez, noise1, onCam, side } from '../ep22/kit.js';
import { pol, spiral, HARB, LV } from './city3.js';
import * as PR from './props.js';
import { handPoint } from '../ink/rig.js';
import { bullHead, PIG } from '../ep21/looks.js';
import { flyP } from '../ep21/kit.js';
export * from '../ep22/kit.js';
export { flyP, mover, quake, skid, LAN, HOLD, lanternAt, route, boots, bull, inWall, hatProp, lamplet } from '../ep21/kit.js';
export { pol, spiral, HARB, LV, PR };
export const kit = (K0) => { K0.CRASH ??= K0.wd('c6', 'golden') + 0.12; const K = { ...K0, lip: (i, t) => K0.lip(i === 'atking' ? 'king' : i, t) }, k = kit22(K), { T, after } = K0;
  const add = (t0, set, name, cam, run, near) => K0.S.push({ t0, set, name, cam, run, near });
  // how high the water stands and which rings are gone, at every moment of the film
  const W = [[0, LV, 0, 0], [T.a16[0] - 0.6, LV, 0, 0], [T.a16[0] - 0.4, 0.1, 0, 0], [after('b9'), 0.12, 0, 0], [K0.wd('b10', 'piece') - 0.5, 0.12, 0, 0], [after('b10') + 0.9, 0.2, 15, 0], [T.c1[0], 0.16, 15, 0], [T.c9[0] - 0.2, 0.2, 15, 0], [T.c9[0] - 0.1, 0.42, 15, 0], [T.c12[0], 0.46, 15, 0], [after('c14'), 0.5, 15, 0], [T.d1[0], 0.6, 15, 0], [T.d5[0], 1.6, 15, 0], [after('d5') + 0.2, 2.6, 15, 14], [T.d7[0], 3.3, 15, 14], [T.d12[0], 3.5, 15, 14], [1e5, 3.5, 15, 14]];
  const wet = (st, t, o = {}) => { let i = 0; while (i < W.length - 2 && t > W[i + 1][0]) i++; const a = W[i], b = W[i + 1], u = clamp((t - a[0]) / (b[0] - a[0])), y = lerp(a[1], b[1], u), s3 = lerp(a[2], b[2], u), s2 = lerp(a[3], b[3], u); st.flood({ y, sink: [0, 0, s2, s3], ...o }); if (st.door) { const b = t > (K0.CRASH ?? 1e9); st.door.whole.visible = !b; st.door.holed.visible = b; st.door.whole.position.y = 3.1; } return y; };
  // the way down: 0 the lip .. 1 the bottom
  const D0 = after('o6') - 0.9, D1 = T.a5[0] + 3.2, dk = (t) => 0.02 + 0.95 * Math.pow(clamp((t - D0) / (D1 - D0)), 0.92);
  const dive = (st, t, o = {}) => { const q = spiral(o.k ?? dk(t)); st.ride(q.p, q.f, q.u); st.wU.uSw.value = 0.6; return q; }, slide = (st, t, o = {}) => { const q = spiral(o.k ?? dk(t)); st.moor(q.p, q.f, q.u); st.wU.uSw.value = 0.6; return q; };
  const harbour = (st, t) => { st.ride([HARB.p[0], HARB.p[1] + 0.06 * Math.sin(t * 1.1), HARB.p[2]], HARB.f, [0.012 * Math.sin(t * 0.9), 1, 0.01 * Math.sin(t * 0.7)]); };
  const folk = (keys, o = {}) => [1, 2, 3, 4, 5].map((i) => k.A('atl' + i, typeof keys === 'function' ? keys(i) : keys, { seed: 30 + i * 3, ...o, mod: o.mod ? (Q, t) => o.mod(Q, t, i) : undefined }));
  // drawn people in the background of a talk (the little pegs are for far views only)
  const MB = folk((i) => [[0, { face: i % 2 ? 'laugh' : 'happy', turn: 0.4, yaw: 0.3 }]], { mod: (Q, t, i) => dance(Q, t, i * 1.3) }), MP = [[-4.4, 37.4], [-2.6, 36.4], [3.0, 36.6], [4.6, 37.6], [0.4, 35.2]];
  const mob = (st, t, P = MP, s = 1) => MB.forEach((a, i) => { if (P[i]) man(st, 'mb' + i, [P[i][0], 0, P[i][1]], a, t, { dir: P[i][0] > 0 ? -s : s }); });
  return { ...k, add, mob, wet, dk, dive, slide, harbour, folk }; };
// a happy dance: a hop, both arms up, one foot out
export const dance = (Q, t, ph = 0, k = 1) => { const s = Math.sin(t * 5.2 + ph), c = Math.sin(t * 2.6 + ph); return { ...Q, y: (Q.y ?? 0) + 0.09 * Math.abs(s) * k, lean: 0.1 * c * k, roll: 0.12 * c * k, nA: { ...Q.nA, ik: 0, a: 2.35 + 0.4 * s, e: 0.55, h: 'open', front: 0 }, fA: { ...Q.fA, ik: 0, a: 2.35 - 0.4 * s, e: 0.55, h: 'open' }, nF: { x: 0.12 + 0.1 * Math.max(0, c), y: 0.13 * Math.max(0, c) * k, r: -0.3 * Math.max(0, c) }, fF: { x: -0.12 - 0.1 * Math.max(0, -c), y: 0.13 * Math.max(0, -c) * k, r: 0.3 * Math.max(0, -c) } }; };
export const clapP = (Q, t, ph = 0) => { const s = 0.5 + 0.5 * Math.sin(t * 13 + ph); return { ...Q, y: (Q.y ?? 0) + 0.03 * s, nA: { ...Q.nA, ik: 1, x: 0.24 + 0.09 * s, y: 1.18, h: 'flat', front: 2 }, fA: { ...Q.fA, ik: 1, x: 0.26 - 0.09 * s, y: 1.2, h: 'flat', front: 2 } }; };
export const Hand = PR.inHand, HH = { a: 1.0, e: 1.15, h: 'pinch', front: 2 }; // the letter in the near hand
// something small held in the near hand
export const holdIt = (fn, dx = 0, dy = 0) => (pen, g) => ({ near: (k2) => { const p = handPoint(k2.nA, 0.06); fn(pen, g, p[0] + dx, p[1] + dy); } });
export const J = (p) => ({ ext: [-1.8, 1.8, -0.5, 3.2], ...p }); // the king needs room for his hat
export const HUG = { nA: { a: 1.45, e: 0.35, h: 'grip', front: 2 }, fA: { a: 1.35, e: 0.4, h: 'grip', front: 0 } };
export const UP2 = { nA: { a: 2.4, e: 0.35, h: 'open', front: 0 }, fA: { a: 2.4, e: 0.35, h: 'open' } };
export const OPEN = { nA: { a: 1.05, e: 0.65, h: 'open', front: 2 }, fA: { a: 1.05, e: 0.65, h: 'open' } };
export const HIPS = { nA: { a: 0.62, e: -1.5, h: 'fist' }, fA: { a: 0.62, e: 1.7, h: 'fist' } };
// water that jumps up: a crown of drops with a tail, white at the tips (u: seconds since the hit)
export const splash = (st, name, at, u, s = 1) => { if (u < 0 || u > 1.25) return; thing(st, name, at, [-3.4 * s, 3.4 * s, -0.6 * s, 4.6 * s], (pen) => { const g = pen.ctx; g.globalAlpha = clamp((1.25 - u) * 2.2); const n = 13; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.3 + noise1(i * 7) * 0.16, v = (3.4 + 2.2 * Math.abs(noise1(i * 3.1))) * s, vx = Math.sin(a) * v * 0.8, vy = Math.cos(a) * v - 6.6 * s * u, x = vx * u, y = Math.cos(a) * v * u - 3.3 * s * u * u, r = (0.2 - 0.09 * u) * s * (0.65 + 0.7 * Math.abs(noise1(i * 5))); if (y < -0.3 * s) continue; const d = Math.atan2(-vx, vy), L = r * (1.6 + 1.6 * Math.hypot(vx, vy) / (4 * s)); pen.push(x, y, d); pen.shape([[0, r * 1.1], [r * 0.85, 0.05 * r], [r * 0.5, -r * 0.8], [0, -L, 1], [-r * 0.5, -r * 0.8], [-r * 0.85, 0.05 * r]], { fill: i % 3 ? '#dff6ff' : '#9fdcf2', w: 0.7, shade: 0.12, rim: 0.6 }); pen.pop(); } g.globalAlpha = clamp((1.0 - u) * 1.3); const R = (0.5 + u * 2.2) * s; pen.shape(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283, q = 1 + 0.09 * (i % 2); return [Math.cos(a) * R * q, Math.sin(a) * R * 0.2 * q]; }), { fill: 'rgba(255,255,255,0.55)', w: 0, col: 'rgba(0,0,0,0)', shade: 0, rim: 0 }); g.globalAlpha = 1; }, { n: 30 }); };
// things that fly out of a crash: draw(pen, g, x, y, r, i)
export function flyers(st, name, at, u, draw, { n = 12, v = 5, up = 6, seed = 1, w = 9, h = 8, gr = 12, life = 2.2, nn = 6 } = {}) { if (u < 0 || u > life) return; thing(st, name, at, [-w, w, -1, h], (pen, g) => { for (let i = 0; i < n; i++) { const a = noise1(i * 7.3 + seed), b = 0.5 + 0.5 * noise1(i * 3.1 + seed * 2), x = a * v * u * 1.4, y = 0.6 + (up * (0.5 + 0.6 * b)) * u - gr / 2 * u * u; if (y < 0) continue; draw(pen, g, x, y, a * 6 + u * (4 + b * 7), i); } }, { n: nn }); }
// a bull that runs straight at us; the head is the one from Ep21, the body rolls behind it
export function bullFront(pen, x, y, s, t, { mo = 0, still = 0, steam = 0 } = {}) { pen.push(x, y, 0, s, s); const S0 = pen.S; pen.S *= s; const b = still ? 0 : Math.sin(t * 13), c = PIG.white, sp = '#a8482e'; for (const q of [-1, 1]) { const u = still ? 0 : Math.max(0, q * b); pen.tube([[q * 0.42, 1.0], [q * 0.46, 0.55 + u * 0.35], [q * 0.44, 0.06 + u * 0.5]], [0.2, 0.13, 0.1], { fill: c }); pen.shape([[q * 0.44 - 0.12, 0.1 + u * 0.5, 1], [q * 0.44 + 0.12, 0.1 + u * 0.5, 1], [q * 0.44 + 0.14, -0.04 + u * 0.5, 1], [q * 0.44 - 0.14, -0.04 + u * 0.5, 1]], { fill: '#33211f' }); } const yb = 0.06 * b; pen.oval(0, 1.35 + yb, 0.86, 0.8, { fill: c, inside: (g) => { g.fillStyle = sp; for (const [a, d, e, f] of [[-0.55, 1.75, 0.3, 0.24], [0.6, 1.4, 0.26, 0.34], [-0.4, 0.9, 0.26, 0.2]]) { g.beginPath(); g.ellipse(a, d, e, f, 0.3, 0, 7); g.fill(); } } }); pen.push(0.03 * b, 1.55 + yb * 1.6, 0.05 * b, 0.62, 0.62); pen.S *= 0.62; bullHead({ pen, D: { hx: 0, hy: 0 }, yw: 0, fc: { l: 1, r: 1 }, P: { mo, blink: 0, lx: 0, ly: -0.2, still } }, { col: c, horn: PIG.ochre, muz: '#e8a890' }); pen.pop(); if (steam) for (const q of [-1, 1]) for (let i = 0; i < 4; i++) { const w = (t * 1.1 + i / 4) % 1; pen.ctx.globalAlpha = 0.85 * (1 - w); pen.oval(q * (0.2 + w * 0.7), 0.95 - w * 0.35, 0.07 + w * 0.16, 0.06 + w * 0.13, { fill: '#ffffff', w: 0.8 }); pen.ctx.globalAlpha = 1; } pen.S = S0; pen.pop(); }
// Haldor holds on to the horns and flies behind like a flag
export const flag = (Q, t, up = 0) => ({ ...Q, ...flyP(t, { up: 1.25 + up, face: 'shock' }), face: Q.face, mo: Q.mo, mr: Q.mr });
void D; void FL; void man; void thing; void lamp; void smooth; void ez; void noise1; void onCam; void side;
