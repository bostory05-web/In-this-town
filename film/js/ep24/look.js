// test pictures of every set and every new face: EXTRA=look=1 ... stills 0.5 2.5 ...
import { mkA } from '../ep20/kit.js';
import { drone, fly } from '../ep20b/isle3.js';
import { lamp, man, thing, ambient } from '../ep21/lamp.js';
import { DP } from '../ep22/ship3.js';
import { moonFace, TAIL } from './looks.js';
import { fade } from './world.js';
export function looks(K) { const { S } = K, A = mkA({ lip: () => null, ...K }); let n = 0; const add = (set, cam, run, near) => S.push({ t0: n++ * 2, set, name: set + n, cam, run, near }); const D = (o) => (cam, t, k) => drone(cam, t, k, o), F = (p, l, f = 40) => (cam, t, k) => fly(cam, t, k, [p, p], [l, l], { f });
  const h = A('haldor', [[0, { face: 'scared', turn: 0.4, yaw: 0.3 }]], { seed: 1 }), c = A('crane', [[0, { face: 'sus', turn: 0.4, yaw: 0.3 }]], { seed: 3 }), f = A('finn', [[0, { face: 'shock', turn: 0.4, yaw: 0.3 }]], { seed: 4 }), he = A('hero', [[0, { face: 'grin', turn: 0.4, yaw: 0.35, nA: { a: 0.62, e: -1.5, h: 'fist' }, fA: { a: 1.9, e: 1.6, h: 'fist' } }]], { seed: 7 });
  const g = A('genie', [[0, { face: 'angry', turn: 0.4, yaw: 0.3, nA: { a: 0.9, e: 1.2, h: 'claw' }, fA: { a: 1.5, e: 0.7, h: 'point' } }]], { seed: 6 }), g2 = A('genie', [[0, { face: 'awe', turn: 0.4, yaw: 0.2, nA: { a: 0.7, e: 1.9, h: 'fist' } }]], { seed: 6 }), ch = ['chief', 'thief1', 'thief2', 'thief3', 'thief4', 'chiefk'].map((i, j) => A(i, [[0, { face: j ? 'angry' : 'smirk', turn: 0.4, yaw: 0.3 }]], { seed: 20 + j })), m = A('gmoon', [[0, { face: 'sus', turn: 0, yaw: -0.15 }]], { seed: 6 });
  const SET = new URLSearchParams(location.search).get('look'), people = (st, t, L, y = 0, z = 0) => L.forEach(([a, x], i) => man(st, 'p' + i, [x, y, z], a, t)), X = { K, A, add, D, F, h, c, f, he, g, g2, ch, m, people, lamp, man, thing, ambient, DP, moonFace, TAIL, fade };
  LOOK[SET ?? 1]?.(X); }
import { LK2 } from './look2.js';
export const LOOK = { ...LK2, 1: ({ add, D, F, people, h, c, f, he, g, g2, ch, m, lamp, thing, moonFace, TAIL, fade, A }) => {
  const lit = (st) => { lamp(st, 0, [0, 3.4, 1.5], 13, '#ffc07a', 0.03, 1.1); lamp(st, 1, [0, 4, -14], 15, '#ffb070', 0.03, 1); lamp(st, 2, [0, 4, -30], 16, '#ffa86a', 0.03, 1); };
  add('city', D({ tg: [0, 1.6, -4], yaw: 0.2, pitch: 0.1, dist: 11, f: 46 }), (st, t) => { lit(st); people(st, t, [[h, -2.4], [c, -1], [f, 0.4], [he, 2.0]], 0, 1.5); }); // 0 street
  add('city', D({ tg: [0, 0, -34], yaw: 0.5, pitch: 0.42, dist: 120, f: 46 }), lit, 2); // 2 air
  add('city', D({ tg: [0, 3, -30], yaw: 0, pitch: 0.12, dist: 22, f: 50 }), (st, t) => { lit(st); thing(st, 'moon', [60, 130, -420], [-60, 60, -60, 60], (pen) => moonFace(pen, m, t, 0, 0, 26), { tint: '#ffffff', n: -9e5 }); }); // 4 end of the street
  add('city', D({ tg: [0, 1.6, -4], yaw: 0.2, pitch: 0.1, dist: 11, f: 46 }), (st, t) => { lit(st); st.told([0, 1, 1], ...[9, 20], 1); people(st, t, [[h, -2.4], [c, -1], [f, 0.4], [he, 2.0]], 0, 1.5); }); // 6 half told
  add('city', D({ tg: [0, 6, -20], yaw: 0.35, pitch: 0.3, dist: 60, f: 46 }), (st, t) => { lit(st); st.told([0, 1, 1], ...fade(0.5), 1); }, 1); // 8 paper
  add('city', F([1.4, 1.5, 4.6], [1.0, 1.35, 0], 40), (st, t) => { lit(st); people(st, t, [[ch[0], -1.2], [ch[1], 0.1], [ch[2], 1.4], [ch[3], 2.6], [ch[4], 3.8]], 0, 0.6); }); // 10 thieves
  add('city', F([0, 1.5, 4.0], [0, 1.4, 0], 40), (st, t) => { lit(st); people(st, t, [[he, -1.1], [ch[5], 0.4], [g2, 1.8]], 0, 0.6); }); // 12
  add('ship', D({ tg: [1, 3.6, 0], yaw: 0.35, pitch: 0.02, dist: 15, f: 44 }), (st, t) => { lamp(st, 0, [1, 4, 2], 12, '#ff8a4a', 0.05, 1.2); thing(st, 'gen', [3.2, 0, -1], [-6, 6, -0.5, 13], (pen) => { const s = 4.2; pen.push(0, 0, 0, s, s); pen.S *= s; TAIL.x = 0; TAIL.y = 0.05; g.draw(pen, t, 0, 0, -1); }, { h: 5 }); people(st, t, [[h, -1.2], [c, -2.6], [f, -3.8]], 0, 1); }); // 14 genie on the ship
}, };
import { lamp as _l } from '../ep21/lamp.js'; void _l;
