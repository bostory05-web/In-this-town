// Ep24 shorthand: people by name, one line per shot, the light of every world, the genie (big, small, or the moon)
import { kit as kit22, D, FL, man, thing, lamp, ambient, clamp, lerp, smooth, ez, noise1, onCam, side, drone, fly, sky, DP, PI, rush, handPoint, falling, splash, burst, sword, GRIP, KNEEL, hangP, climbP, bits } from '../ep22/kit.js';
import { TAIL, moonFace } from './looks.js';
import { fade, boing, N2 } from './world.js';
import { dune } from './lands.js';
import { slopeY, vfloor } from './lands.js';
import * as B from './beasts.js';
import { carpet } from './props3.js';
import { jar, jarInHands } from '../ep23/props.js';
import { dust, torch } from '../ep19/props2.js';
export { D, FL, man, thing, lamp, ambient, clamp, lerp, smooth, ez, noise1, onCam, side, drone, fly, sky, DP, PI, rush, handPoint, falling, splash, burst, sword, GRIP, KNEEL, hangP, climbP, bits, TAIL, moonFace, fade, boing, N2, dune, slopeY, vfloor, B, carpet, jar, jarInHands, dust, torch };
export { dance, clapP, flyers } from '../ep23/kit.js';
const sin = Math.sin, cos = Math.cos;

// ---- arms
const both = (a, e, h) => ({ nA: { a, e, h, front: 2 }, fA: { a, e, h } });
export const PT = { nA: { a: 1.5, e: 0.12, h: 'point', front: 2 } }, PTF = { fA: { a: 1.45, e: 0.15, h: 'point', front: 1 } }, PTU = { nA: { a: 2.45, e: 0.1, h: 'point', front: 0 } }, OPEN = both(1.05, 0.65, 'open'), UP2 = { nA: { a: 2.4, e: 0.35, h: 'open', front: 0 }, fA: { a: 2.4, e: 0.35, h: 'open' } }, HIPS = { nA: { a: 0.62, e: -1.5, h: 'fist' }, fA: { a: 0.62, e: 1.7, h: 'fist' } }, THINK = { nA: { a: 0.75, e: 1.95, h: 'fist', front: 2 } }, HEAD = { nA: { a: 2.5, e: 1.5, h: 'open', front: 2 }, fA: { a: 2.5, e: 1.5, h: 'open' } }, HOLD = { nA: { a: 1.05, e: 1.2, h: 'grip', front: 2 }, fA: { a: 1.0, e: 1.15, h: 'grip', front: 1 } }, REST = { nA: { a: -0.12, e: 0.22, h: 'rest', front: 1 }, fA: { a: 0.12, e: 0.25, h: 'rest' } }, TELL = { nA: { a: 1.35, e: 0.75, h: 'open', front: 2 }, fA: { a: 0.9, e: 0.9, h: 'open' } }, HEROP = { nA: { a: 0.62, e: -1.5, h: 'fist' }, fA: { a: 1.9, e: 1.6, h: 'fist' } }, SIT = { hip: -0.5, nF: { x: 0.42, y: 0.0, r: 0 }, fF: { x: 0.34, y: 0.0, r: 0 } }, SITG = { hip: -0.62, nF: { x: 0.55, y: 0.05, r: 0.5 }, fF: { x: 0.48, y: 0.05, r: 0.5 } }, COVER = { nA: { a: 1.0, e: 2.35, h: 'flat', front: 2 }, fA: { a: 1.0, e: 2.3, h: 'flat', front: 2 } }, HUG = { nA: { a: 1.45, e: 0.35, h: 'grip', front: 2 }, fA: { a: 1.35, e: 0.4, h: 'grip', front: 0 } };
export const GUP = { nA: { a: -2.3, e: -0.4, h: 'open', front: 2 }, fA: { a: 2.3, e: 0.4, h: 'open' } }, GCLAW = { nA: { a: -1.2, e: -1.0, h: 'claw', front: 2 }, fA: { a: 1.2, e: 1.0, h: 'claw' } }, GOPEN = { nA: { a: -0.9, e: -0.9, h: 'open', front: 2 }, fA: { a: 0.9, e: 0.9, h: 'open' } }, GPT = { nA: { a: -1.2, e: -1.6, h: 'point', front: 2 }, fA: { a: 0.3, e: 0.6, h: 'fist' } }, GCHIN = { nA: { a: 0.45, e: 1.95, h: 'fist', front: 2 }, fA: { a: 0.3, e: 1.2, h: 'rest' } }, GFWD = { nA: { a: 1.05, e: 0.25, h: 'open', front: 2 }, fA: { a: -0.3, e: 0.5, h: 'rest' } }; // the genie's arms stay clear of his face
export const q = (face, ...o) => Object.assign({ face, turn: 0.4, yaw: 0.3 }, ...o);
const SEED = { crane: 4, finn: 5, haldor: 2, hero: 7, genie: 6, gmoon: 6, chief: 8, chiefk: 8, thief1: 11, thief2: 12, thief3: 13, thief4: 14 };
export const TH = ['thief1', 'thief2', 'thief3', 'thief4'], HC = [['#8a5234', '#2a1a1c'], ['#3a3040', '#14101c'], ['#c8a27a', '#fff0d8'], ['#a8623a', '#4a2418'], ['#6a4a4a', '#1c1420']];

// ---- cameras: C(target, yaw, pitch, distance, field of view); every value may be [from, to]
export const C = (tg, yaw = 0.2, pitch = 0.05, dist = 4, f = 40, o = {}, e) => D({ tg, yaw, pitch, dist, f, ...o }, e);

// the same, but the height is counted from the ground of a world
export const CG = (g) => (tg, ...r) => { const f = ([x, y, z]) => [x, y + g(x, z), z]; return C(Array.isArray(tg[0]) ? tg.map(f) : f(tg), ...r); };

// ---- the light of the worlds
export const GROUND = { mount: slopeY, desert: dune, valley: vfloor };
const LIT = {
  desert: (st) => ambient(st, 1.6, '#f2b48c'),
  city: (st) => { lamp(st, 0, [0, 3.4, 1.5], 13, '#ffc07a', 0.03, 1.1); lamp(st, 1, [0, 4, -14], 15, '#ffb070', 0.03, 1); lamp(st, 2, [0, 4, -31], 17, '#ffa86a', 0.03, 1); },
  cave: (st) => { lamp(st, 0, [-3, 4, -1], 16, '#ffb45a', 0.03, 1.2); lamp(st, 1, [4.5, 13, -2], 13, '#8ab0ff', 0, 0.8); lamp(st, 2, [8, 3, -4], 10, '#ffc86a', 0.02, 0.8); },
  palace: (st) => { lamp(st, 0, [0, 6, 0], 17, '#ffd0a0', 0.02, 1.05); lamp(st, 1, [0, 15, 0], 16, '#ffc8b0', 0.02, 0.85); },
  jar: (st) => { lamp(st, 0, [0, 4.2, 0], 8.5, '#ffd9a0', 0.01); }, valley: (st) => { lamp(st, 0, [0, 4, 0], 14, '#a8f0ff', 0, 0.9); },
  book: (st) => { lamp(st, 0, [-19, 5, -8], 26, '#ffb060', 0.04, 1.3); lamp(st, 1, [19, 6, -7], 26, '#ffb060', 0.04, 1.3); lamp(st, 2, [0, 8, 10], 22, '#ffd0a0', 0.01, 0.9); },
};
export const kit = (K0) => { const chief = (i) => i === 'gmoon' ? 'genie' : i === 'chiefk' ? 'chief' : i, K = { ...K0, lip: (i, t) => K0.lip(chief(i), t) }, k = kit22(K), { T, after } = K0; K0.moonFace = moonFace;
  // an actor from a pose or a list of keys
  const act = (id, keys, o = {}) => k.A(id, Array.isArray(keys) ? keys : [[0, keys]], { seed: SEED[id] ?? 3, ...o });
  // one shot: L = [[who, x, z, keys, {dir, up, a: actor options, ...options of man}], ...]
  const sh = (t0, set, name, cam, L = [], fn, near) => { const P = L.map(([id, x, z, keys, o = {}]) => { const { a, up = 0, ...r } = o; return { id, x, z, up, A: keys?.fn ? keys : act(id, keys, a), o: r }; }), g = GROUND[set]; const cam2 = !g ? cam : (c, t, k, st, u) => { cam(c, t, k, st, u); const y = g(c.position.x, c.position.z) + 0.4; if (c.position.y < y) { c.position.y = y; c.updateMatrixWorld(true); } }; K0.S.push({ t0, set, name, cam: cam2, near, run: (st, t, kk, cam, u) => { LIT[set]?.(st, t); fn?.pre?.(st, t, kk, cam, u); const R = []; P.forEach((p, i) => { const f = (v) => typeof v === 'function' ? v(t, u) : v, x = f(p.x), z = f(p.z), up = f(p.up), at = set === 'ship' || set === 'dawn' || set === 'early' || set === 'duel' || set === 'beach' ? DP(x, z, up) : [x, (g ? g(x, z) + 0.04 : 0) + up, z], o = p.o.dir && typeof p.o.dir === 'function' ? { ...p.o, dir: p.o.dir(t, cam) } : p.o; if (o.hide?.(t)) return; R.push(man(st, p.id + i, at, p.A, t, o)); }); return (typeof fn === 'function' ? fn : fn?.run)?.(st, t, kk, cam, u, R); } }); };
  const ev = (n, ...t) => { K0[n] = (K0[n] ?? []).concat(t); };
  return { ...k, K: K0, act, sh, ev, B4: (id, d = 0.14) => T[id][0] - d, moonC: (yaw = 0.2, el = 0.3, f = [11, 9], y = 12) => (cam, t, kk) => { const p = [0, y, 0], a = [sin(yaw) * cos(el) * 420, y + sin(el) * 420, -cos(yaw) * cos(el) * 420]; fly(cam, t, ez.soft(kk), [p, p], [a, a], { f, drift: 0 }); } }; };
// ---- the genie: s times as big as a man, his tail ends at j (metres from his place, in the world)
export function gen(st, name, at, A, t, s = 1, { j = [0, 0], w = 0.05, dir = 1, post, n = 0, h = s, pull, op = 1, bright, tint, sh = 0 } = {}) { let R; void bright; thing(st, name, at, [-2.3 * s, 2.3 * s, Math.min(-0.4, j[1] - 0.3), 3.4 * s], (pen, g) => { g.globalAlpha = op; const S0 = pen.S; pen.push(0, 0, 0, s, s); pen.S *= s; TAIL.x = j[0] / s * dir; TAIL.y = j[1] / s; TAIL.w = w / s + 0.012; R = A.draw(pen, t, 0, 0, dir); if (post) post(pen, g, R); pen.S = S0; pen.pop(); g.globalAlpha = 1; }, { h, n, pull, sh, ...(tint ? { tint } : {}) }); return R; }
// his face in the moon of a story, 420 m away: yaw from the street's end, el = how high
export function moon(st, A, t, { yaw = 0.2, el = 0.3, r = 26, y = 12 } = {}) { const p = [sin(yaw) * cos(el) * 420, y + sin(el) * 420, -cos(yaw) * cos(el) * 420]; const e = st.cam.matrixWorld.elements; thing(st, 'moon', p, [-2.6 * r, 2.6 * r, -2.2 * r, 2.9 * r], (pen, g) => { const q = g.createRadialGradient(0, 0, r * 1.05, 0, 0, r * 2.5); q.addColorStop(0, 'rgba(255,232,170,0.5)'); q.addColorStop(1, 'rgba(255,232,170,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r * 2.5, 0, 7); g.fill(); moonFace(pen, A, t, 0, 0, r); }, { tint: '#ffffff', n: -9e5 }); void e; }
// people in one drawing: riders of the forty, L = [[x, y, scale, phase, actor index]]
export const herd = (st, name, at, t, acts, L, { dir = 1, run = 1, n = 0, w = 14, h = 7, hooks } = {}) => thing(st, name, at, [-w, w, -0.6, h], (pen, g) => { for (const [x, y, s, ph, i] of L) B.rider(pen, t, acts[i % acts.length], { x, y, s, ph, dir, run, col: HC[i % 5][0], mane: HC[i % 5][1], hooks: hooks?.(pen, g, i) }); }, { h: 1.4, n });
// running along: x metres a second (for the legs), the place comes from the shot
export const RUN = (v = 4, o = {}) => ({ walk: (t) => ({ x: t * v, k: 1, run: 1, arms: 1 }), ...o }), WALK = (v = 1.2, o = {}) => ({ walk: (t) => ({ x: t * v, k: 1, run: 0, arms: 1 }), ...o });
export const white = (st, t, t0, d = 0.5) => { const u = t - t0; return u < 0 ? 0 : 1 - clamp(u / d); };
export const jarAt = (st, name, at, o = {}) => thing(st, name, at, [-0.8, 0.8, -0.3, 1.4], (pen, g) => jar(pen, g, 0, 0, o.r ?? 0, o.s ?? 1.25, o), { h: 0.4, n: o.n ?? 0, sh: [0.2, 0.5] });
