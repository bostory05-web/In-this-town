// test pictures of every set: EXTRA=look=1 ... stills 0.5 2.5 ...
import { mkA } from '../ep20/kit.js';
import { drone, fly } from '../ep20b/isle3.js';
import { lamp, man } from '../ep21/lamp.js';
import { DP } from '../ep22/ship3.js';
import './looks.js';
import * as CY from './city3.js';
export function looks(K) { const { S } = K, A = mkA({ lip: () => null, ...K }); let n = 0; const add = (set, cam, run, near) => S.push({ t0: n++ * 2, set, name: set + n, cam, run, near }); const D = (o) => (cam, t, k) => drone(cam, t, k, o), F = (p, l, f = 40) => (cam, t, k) => fly(cam, t, k, [p, p], [l, l], { f });
  const h = A('haldor', [[0, { face: 'scared', turn: 0.4, yaw: 0.3 }]], { seed: 1 }), c = A('crane', [[0, { face: 'grin', turn: 0.4, yaw: 0.3, nA: { a: 1.0, e: 1.3, h: 'fist' } }]], { seed: 3 }), f = A('finn', [[0, { face: 'shock', turn: 0.4, yaw: 0.3 }]], { seed: 4 }), kg = A('atking', [[0, { face: 'laugh', turn: 0.4, yaw: 0.25, nA: { a: 1.1, e: 0.8, h: 'open' }, fA: { a: 1.1, e: 0.8, h: 'open' } }]], { seed: 6 });
  const P = [1, 2, 3, 4, 5].map((i) => A('atl' + i, [[0, { face: i % 2 ? 'happy' : 'laugh', turn: 0.4, yaw: 0.25 }]], { seed: 10 + i })), gu = A('guard', [[0, { face: 'set', turn: 0.4, yaw: 0.25 }]], { seed: 20 });
  const SET = new URLSearchParams(location.search).get('look');
  if (SET === '2') { rooms(add, D, F, { h, c, f, kg }); return; }
  add('city', D({ tg: [0, 0, 0], yaw: 0.35, pitch: 0.62, dist: 150, f: 46 }), (st) => { st.pegs = 1; st.moor(CY.HARB.p, CY.HARB.f); }, 4); // 0
  add('city', F([0, 260, 420], [0, 60, 0], 44), (st) => { st.pegs = 1; }, 8); // 2 from outside
  add('city', D({ tg: [0, 4, 40], yaw: 0.25, pitch: 0.16, dist: 62, f: 44 }), (st) => { st.pegs = 1; st.moor(CY.HARB.p, CY.HARB.f); }, 1); // 4 gate and palace
  add('city', D({ tg: [0, 1.6, 41], yaw: 0.0, pitch: 0.12, dist: 7, f: 46 }), (st, t) => { man(st, 'k', [0, 0, 41], kg, t); P.forEach((a, i) => man(st, 'p' + i, [-4 + i * 1.9 + (i > 1 ? 1.6 : 0), 0, 39.4], a, t)); man(st, 'h', [2, 0, 41.5], h, t); }, 0.2); // 6 market
  add('city', D({ tg: [30, 1.6, 28], yaw: -0.8, pitch: 0.1, dist: 12, f: 50 }), (st, t) => { man(st, 'g', CY.pol(0.8, 41), gu, t); man(st, 'c', CY.pol(0.84, 41), c, t); }, 0.2); // 8 street
  add('city', F([0, 7.4, 16.5], [0, 6.6, 9.5], 44), (st, t) => { man(st, 'k', [0.8, CY.BAL.y, 10.6], kg, t); man(st, 'f', [-1, CY.BAL.y, 10.8], f, t); }, 0.2); // 10 balcony
  add('city', F([-2.6, 7.6, 5.4], [1, 5, 60], 50), (st, t) => { man(st, 'c', [0.9, CY.BAL.y, 11.0], c, t); st.moor(CY.HARB.p, CY.HARB.f); }, 0.2); // 12 view from the balcony
  add('city', D({ tg: [0, 0, 0], yaw: 0.35, pitch: 0.62, dist: 150, f: 46 }), (st) => { st.moor(CY.HARB.p, CY.HARB.f); st.flood({ y: 0.4, sink: [0, 0, 9, 14] }); }, 4); // 14 sunk
  add('city', D({ tg: [0, 2, 0], yaw: 0.4, pitch: 0.18, dist: 12, f: 48 }), (st, t) => { const q = CY.spiral(0.35); st.ride(q.p, q.f, q.u); st.wU.uSw.value = 0.6; man(st, 'c', DP(-1.6, 0.4), c, t); man(st, 'h', DP(0.4, 0.4), h, t); man(st, 'f', DP(2.3, 0.4), f, t); }, 0.2); // 16 on the wall
  add('city', (cam, t, k) => { const q = CY.spiral(0.45 + 0.002 * t); fly(cam, t, k, [[q.p[0] * 0.55, q.p[1] + 12, q.p[2] * 0.55 + 20], [q.p[0] * 0.55, q.p[1] + 12, q.p[2] * 0.55 + 20]], [q.p, q.p], { f: 40 }); }, (st, t) => { const q = CY.spiral(0.45 + 0.002 * t); st.moor(q.p, q.f, q.u); st.wU.uSw.value = 0.6; }, 2); // 18 the ship on the wall
  add('city', F([0, 2, 60], [0, 60, -40], 60), (st) => { }, 0.4); // 20 looking up
  add('day', D({ tg: [0, 1.6, 0], yaw: 0.25, pitch: 0.12, dist: 8, f: 44 }), (st, t) => { lamp(st, 1, [20, 40, 25], 90, '#fff0c0', 0, 0.5); man(st, 'h', DP(-1.6, 0.2), h, t); man(st, 'c', DP(0.2, 0.9), c, t); man(st, 'f', DP(2.4, 0.4), f, t); }); // 22
  add('city', F([18, 16, 78], [0, 3, 44], 44), (st) => { st.moor(CY.HARB.p, CY.HARB.f); st.pegs = 1; st.boats = [0, 1, 2, 3, 4].map((i) => ({ p: [26 + i * 4, CY.LV, 56 - i * 4], h: i })); }, 1); // 24 harbour
}

import * as PR from './props.js';
import { thing } from '../ep21/lamp.js';
import * as RM from './rooms3.js';
function rooms(add, D, F, { h, c, f, kg }) {
  add('hall', D({ tg: [0, 3.6, -3], yaw: 0.2, pitch: 0.06, dist: 15, f: 48 }), (st, t) => { st.god(t); man(st, 'k', [2.4, 0, 1], kg, t); man(st, 'h', [-1.4, 0, 1.4], h, t); }); // 0
  add('hall', D({ tg: [-5.4, 1.4, 1.2], yaw: 0.3, pitch: 0.2, dist: 5.4, f: 42 }), (st, t) => { st.god(t); man(st, 'f', [-6.6, 0, 0.2], f, t); man(st, 'c', [-4.2, 0, 0.1], c, t); }); // 2
  add('hall', D({ tg: [7.2, 1.6, -5.4], yaw: 0.2, pitch: 0.08, dist: 6, f: 42 }), (st, t) => { man(st, 'h', [6.4, 0, -4.2], h, t); }); // 4
  add('hall', D({ tg: [6, 2.4, 1.6], yaw: -0.7, pitch: 0.08, dist: 9, f: 46 }), (st, t) => { st.god(t); man(st, 'k', [8.4, 0, 1.8], kg, t); }); // 6
  add('tunnel', D({ tg: [2, 2.6, 0], yaw: 0.25, pitch: 0.12, dist: 7.4, f: 52 }), (st, t) => { st.go(-60 + t * 5); man(st, 'c', DP(-1.6, 0.4), c, t); man(st, 'h', DP(0.4, 0.4), h, t); man(st, 'f', DP(2.3, 0.4), f, t); }); // 8
  add('tunnel', F([23, 5.5, 3], [-10, 3, 0], 56), (st, t) => { st.go(20 + t * 5); st.rocks(t); st.boats = Array.from({ length: 12 }, (_, i) => ({ p: [-24 - i * 5.5, RM.WL, (i % 2 ? 1 : -1) * (1.6 + (i % 3))], h: 0 })); }); // 10
  add('tunnel', F([-16.5, 8.4, 1.4], [20, 4, 0], 56), (st, t) => { st.go(RM.END - 62 + t); }); // 12
  add('tunnel', D({ tg: [1, 1.5, 0], yaw: 0.1, pitch: 0.75, dist: 14, f: 50 }), (st, t) => { st.go(RM.NECK - 2, 0); }); // 14 stuck
  add('day', D({ tg: [0, 2, 0], yaw: 0, pitch: 0, dist: 9, f: 44 }), (st, t) => { thing(st, 'w', [0, 3.2, 0], [-9, 9, -4, 7], (pen, g) => PR.whale(pen, g, 0.5, 0, 0, 0.42, { eye: 1, spout: 1 })); }); // 16
  add('day', D({ tg: [0, 2, 0], yaw: 0, pitch: 0, dist: 5.4, f: 40 }), (st, t) => { thing(st, 'w', [0, 1.9, 0], [-4, 4, -2, 2.4], (pen, g) => { PR.letter(pen, g, -2.3, 0.6, 0.05, 1.9); PR.letter(pen, g, -1.2, 0.6, -0.05, 1.4, { words: 4, stain: 1 }); PR.bottle(pen, g, -0.3, 0.7, 0.2, 1.4); PR.fish(pen, 0.7, 0.8, 0, 0.9, {}); PR.chair(pen, 1.9, 0.0, 0, 0.8); PR.jar(pen, g, -2.2, -1.2, 0, 1.8, {}); PR.cake(pen, -0.6, -1.2, 1.6); PR.party(pen, t, 3, 2); PR.fish(pen, 1.2, -0.8, 0.4, 0.8, { flop: 1, col: '#6fb8d8', shock: 1 }); }); }); // 18
}
