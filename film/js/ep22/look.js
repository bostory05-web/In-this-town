// test pictures of every set: EXTRA=look=1 ... stills 0.5 2.5 ...
import { mkA } from '../ep20/kit.js';
import { drone, fly } from '../ep20b/isle3.js';
import { lamp, man } from '../ep21/lamp.js';
import { DP, yAt } from './ship3.js';
import { gman, inHand, spread } from './ghosts.js';
import { SL } from './below3.js';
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
  const du = A('dutch', [[0, { face: 'angry', turn: 0.35, yaw: 0.25, nA: { a: 0.7, e: 1.1, h: 'point' } }]], { seed: 6 }), DE = [1, 2, 3, 4].map((i) => A('dead' + i, [[0, { face: 'sad', turn: 0.4, yaw: 0.2, nA: { a: 1.4, e: 0.1, h: 'point', front: 2 } }]], { seed: 10 + i })), la = A('lad', [[0, { face: 'sad', turn: 0.3, yaw: 0.2, nA: { a: 0.9, e: 0.7, h: 'open', front: 2 } }]], { seed: 17 });
  add('hold', D({ tg: [0, 1.2, 0], yaw: 0.35, pitch: 0.08, dist: 7, f: 46 }), (st, t) => { lamp(st, 0, [0.6, 1.5, 1.0], 6, '#ffb45c'); st.cannon(-5, 0); man(st, 'h', [-1.4, 0, 0.2], h, t); man(st, 'c', [0, 0, 0.5], c, t); man(st, 'f', [1.4, 0, 0.6], f, t, { hooks: inHand({ V: 1 }), post: spread(0.8) }); });
  add('hold', (cam, t) => fly(cam, t, 0, [[-9, 1.7, 1.2], [-9, 1.7, 1.2]], [[4, 0.9, -0.6], [4, 0.9, -0.6]], { f: 52 }), (st, t) => { st.lean = 0.3; lamp(st, 0, [-4, 1.5, 0.5], 7, '#ffb45c'); lamp(st, 1, [6, 1.8, 0], 7, '#7affc8', 0, 0.8); man(st, 'c', [-4.5, 0, -0.3], c, t); });
  add('slide', D({ tg: SL.at(12, 0, 0.6), yaw: 0.3, pitch: 0.25, dist: 7, f: 46 }), (st, t) => { st.setFlow(t * 6, t); const p = SL.at(12); lamp(st, 0, [p[0], p[1] + 1.4, 1.2], 8, '#ffb45c'); man(st, 'h', SL.at(11), h, t); man(st, 'f', SL.at(13), f, t); });
  add('bunks', D({ tg: [6, 1.4, -1], yaw: -0.35, pitch: 0.05, dist: 7, f: 46 }), (st, t) => { lamp(st, 0, [6.5, 1.5, 1.0], 7, '#ffb45c'); man(st, 'h', [6.6, 0, 0.2], h, t); man(st, 'f', [9.9, 0, 0], f, t); });
  add('bunks', D({ tg: [-2, 1.2, -1], yaw: -0.9, pitch: 0.06, dist: 12, f: 46 }), (st, t) => { lamp(st, 0, [-4, 1.5, 1.0], 8, '#7affc8'); });
  add('cabin', D({ tg: [0.2, 1.3, -0.6], yaw: 0.15, pitch: 0.06, dist: 6.6, f: 46 }), (st, t) => { lamp(st, 0, [1.6, 1.5, 0.6], 6, '#ffb45c'); lamp(st, 1, [-1.4, 1.6, 0.2], 5, '#7affc8', 0.05, 0.9); gman(st, 'du', [-1.7, 0, 0.2], du, t, { feet: 0 }); man(st, 'c', [1.7, 0, 0.3], c, t); man(st, 'f', [2.5, 0, 0.5], f, t, { hooks: inHand({ V: 1 }), post: spread(1.4) }); });
  add('cabin', D({ tg: [0, 0.9, -0.5], yaw: 0.0, pitch: 1.0, dist: 3, f: 46 }), (st, t) => { lamp(st, 0, [0.6, 1.8, 0.2], 6, '#ffb45c'); });
  add('night', D({ tg: [6.6, 1.2, 0.4], yaw: 0.1, pitch: 0.05, dist: 5.5, f: 46 }), (st, t) => { st.sky.y = -60; lamp(st, 0, [7, 1.6, 1.6], 6, '#7affc8', 0.03, 0.9); DE.forEach((a, i) => gman(st, 'd' + i, DP(5.2 + i * 0.95, i % 2 ? -0.4 : 0.1), a, t)); gman(st, 'la', DP(9.0, 0.5), la, t); });
  add('blue', D({ tg: [6.4, 1.6, 0.4], yaw: 0.2, pitch: 0.02, dist: 2.6, f: 40 }), (st, t) => { st.sky.y = -60; lamp(st, 0, [7, 1.6, 1.6], 6, '#7affc8', 0.03, 0.9); DE.forEach((a, i) => i < 2 && gman(st, 'd' + i, DP(5.9 + i * 0.95, i % 2 ? -0.4 : 0.1), a, t)); });
  void fly; void yAt; }
