// test pictures of every set: EXTRA=look=1 ... stills 0.5 2.5 ...
import { mkA } from '../ep20/kit.js';
import { drone, fly } from '../ep20b/isle3.js';
import { lamp, man } from '../ep21/lamp.js';
import { DP, yAt } from './ship3.js';
export function looks(K) { const { S } = K, A = mkA({ lip: () => null, ...K }); let n = 0; const add = (set, cam, run) => S.push({ t0: n++ * 2, set, name: set + n, cam, run }); const D = (o) => (cam, t, k) => drone(cam, t, k, o);
  const h = A('haldor', [[0, { face: 'scared', turn: 0.4, yaw: 0.3 }]], { seed: 1 }), c = A('crane', [[0, { face: 'grin', turn: 0.4, yaw: 0.3, nA: { a: 1.0, e: 1.3, h: 'fist' } }]], { seed: 3 }), f = A('finn', [[0, { face: 'shock', turn: 0.4, yaw: 0.3 }]], { seed: 4 });
  const crew = (st, t) => { lamp(st, 0, [1.2, 1.6, 1.2], 7, '#ffb45c'); lamp(st, 1, [20, 30, 25], 60, st.M.moon ? st.M.moon[4] : '#8a90c0', 0, 0.45); man(st, 'h', DP(-1.6, 0.2), h, t); man(st, 'c', DP(0.2, 0.9), c, t); man(st, 'f', DP(2.4, 0.4), f, t); };
  add('night', D({ tg: [0, 4, 0], yaw: 0.5, pitch: 0.12, dist: 44, f: 40 }), (st, t) => { st.sky.y = -60; crew(st, t); st.K.position.set(-34, -9, 0); st.K.rotation.z = 0.35; });
  add('night', D({ tg: [0, 1.6, 0], yaw: 0.2, pitch: 0.12, dist: 8, f: 44 }), (st, t) => { st.sky.y = -60; crew(st, t); st.K.position.set(-34, -9, 0); st.K.rotation.z = 0.35; });
  add('sea', D({ tg: [0, 3, 0], yaw: -0.6, pitch: 0.06, dist: 34, f: 40 }), (st, t) => { crew(st, t); });
  add('storm', D({ tg: [-7, 3.4, 0], yaw: 0.5, pitch: 0.1, dist: 9, f: 46 }), (st, t) => { crew(st, t); man(st, 'c2', DP(-9.2, 0.3), c, t); });
  add('violet', D({ tg: [1, 12.8, 0], yaw: 1.2, pitch: 0.06, dist: 10, f: 46 }), (st, t) => { st.sky.y = -40; crew(st, t); man(st, 'f2', [1, 12.68, 0.5], f, t); });
  add('dawn', D({ tg: [0, 4, 0], yaw: 2.6, pitch: 0.1, dist: 40, f: 40 }), (st, t) => { crew(st, t); st.K.position.set(8, 0, -26); });
  add('blue', D({ tg: [0, 0, 0], yaw: 0.2, pitch: 1.1, dist: 22, f: 44 }), (st, t) => { st.sky.y = -50; crew(st, t); });
  add('kesD', D({ tg: [2, 2, 0], yaw: 0.3, pitch: 0.15, dist: 13, f: 46 }), (st, t) => { crew(st, t); });
  void fly; void yAt; }
