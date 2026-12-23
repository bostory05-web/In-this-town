// test pictures of every set: EXTRA=look=1 ... stills 0.5 2.5 ...
import { mkA, ez } from '../ep20/kit.js';
import { drone, fly } from '../ep20b/isle3.js';
import { lamp, man, yarn, sag, thing } from './lamp.js';
import { track3, way, cell, coilWay, cu, line3 } from './maze3.js';
import { stairY, SLEN } from './rooms3.js';
import { onHill } from './out3.js';
import { put } from '../ep20/kit.js';
export function looks(K) { const { S } = K, A = mkA({ lip: () => null, ...K }); let n = 0; const add = (set, cam, run) => S.push({ t0: n++ * 2, set, name: set + n, cam, run }); const D = (o) => (cam, t, k) => drone(cam, t, k, o);
  const h = A('haldor', [[0, { face: 'scared', turn: 0.4, yaw: 0.3 }]], { seed: 1 }), r = A('ruth', [[0, { face: 'sus', turn: 0.4, yaw: 0.3 }]], { seed: 2 }), c = A('crane', [[0, { face: 'grin', turn: 0.4, yaw: 0.3, nA: { a: 1.0, e: 1.3, h: 'fist' } }]], { seed: 3 }), f = A('finn', [[0, { face: 'shock', turn: 0.4, yaw: 0.3 }]], { seed: 4 }), m = A('mino', [[0, { face: 'sad', turn: 0.4, yaw: 0.4 }]], { seed: 5 }), hb = A('haldorB', [[0, { face: 'scared', turn: 0.4, yaw: 0.4 }]], { seed: 6 });
  const W = track3(way([7, 14], [2, 3])), at = (s, sd) => W.at(s, sd).p;
  add('maze', D({ tg: at(6), yaw: 0, pitch: 1.2, dist: 34, f: 34 }), (st, t) => { lamp(st, 0, [at(6)[0], 1.6, at(6)[2]], 8); man(st, 'h', at(6), h, t); yarn(st, 's', W.line(0, 6)); });
  add('maze', (cam, t, k) => { const a = W.at(4).p, b = W.at(9).p; fly(cam, t, 0, [[a[0], 1.7, a[2]], [a[0], 1.7, a[2]]], [[b[0], 1.3, b[2]], [b[0], 1.3, b[2]]], { f: 46 }); }, (st, t) => { const p = at(8.2, 0.4), q = at(9.4, -0.5); lamp(st, 0, [p[0], 1.5, p[2]], 8); man(st, 'h', p, h, t); man(st, 'c', q, c, t); yarn(st, 's', W.line(0, 8.2)); });
  { const w = line3(coilWay.map((p) => cu(...p)), 0.8), M = w.at(60); add('coil', D({ tg: [0, 0, 0], yaw: 0, pitch: 1.35, dist: 72, f: 34 }), (st, t) => { lamp(st, 0, [M.p[0], 2.4, M.p[2]], 11); lamp(st, 1, [w.at(w.len).p[0], 3, w.at(w.len).p[2]], 9, '#8ab0ff'); yarn(st, 's', w.line(0, 60)); });
    add('coil', D({ tg: [M.p[0], 1, M.p[2]], yaw: 0.3, pitch: 0.5, dist: 7, f: 40 }), (st, t) => { lamp(st, 0, [M.p[0], 2, M.p[2]], 9); man(st, 'h', M.p, h, t); }); }
  add('hall', D({ tg: [0, 2.2, -2], yaw: 0.25, pitch: 0.06, dist: 13, f: 46 }), (st, t) => { lamp(st, 0, [-1.2, 1.7, 0], 9); lamp(st, 1, [1.5, 5, 0.5], 9, '#8ab0ff', 0, 0.7); man(st, 'h', [-2, 0, 0], h, t); man(st, 'c', [0.6, 0, -0.5], c, t); man(st, 'r', [2.6, 0, 1], r, t); });
  add('store', D({ tg: [0, 1.5, 0], yaw: 0.1, pitch: 0.1, dist: 9, f: 46 }), (st, t) => { lamp(st, 0, [0.4, 1.6, 0.5], 8); man(st, 'h', [-0.5, 0, 0], h, t); man(st, 'c', [1, 0, 1], c, t); });
  add('dolph', D({ tg: [0, 1.5, -1], yaw: 0.2, pitch: 0.05, dist: 7.5, f: 44 }), (st, t) => { lamp(st, 0, [1, 1.8, 0], 8); man(st, 'c', [0, 0, -1.2], c, t); });
  add('doors', D({ tg: [0, 1.7, 0], yaw: 0, pitch: 0.04, dist: 15, f: 40 }), (st, t) => { st.open(1, 1.2); lamp(st, 0, [0, 3.2, 1.5], 14); man(st, 'h', [-3, 0, -0.6], hb, t); man(st, 'c', [1, 0, 0], c, t); });
  add('throne', D({ tg: [0, 1.6, -2], yaw: -0.2, pitch: 0.05, dist: 9, f: 44 }), (st, t) => { lamp(st, 0, [1.4, 1.8, -0.6], 9); man(st, 'c', [0.9, 0, -1.6], c, t); man(st, 'r', [2.2, 0, -0.6], r, t); });
  add('stars', D({ tg: [0, 2.4, -1], yaw: 0.35, pitch: 0.12, dist: 14, f: 46 }), (st, t) => { lamp(st, 0, [2, 1.8, 2], 9); lamp(st, 1, [0, 5.4, -1], 8, '#ffe090', 0, 0.5); man(st, 'f', [1.2, 0, 2], f, t); man(st, 'm', [-2, 0, 1.6], m, t, { ext: [-1.8, 1.8, -0.3, 3.4] }); });
  add('stairs', (cam, t) => fly(cam, t, 0, [[0.6, stairY(10) + 2.2, -8], [0, 0, 0]].map(() => [0.6, stairY(8) + 2.4, -8]), [[0, stairY(20) + 0.6, -20], [0, stairY(20) + 0.6, -20]], { f: 50 }), (st, t) => { const z = 15; lamp(st, 0, [0, stairY(z) + 1.6, -z], 9); man(st, 'h', [0, stairY(z), -z], h, t); st.fall(t, (s) => 100); });
  add('stairs', (cam, t) => fly(cam, t, 0, [[0.6, stairY(33) + 3.4, -33], [0.6, stairY(33) + 3.4, -33]], [[0, stairY(20) + 0.6, -20], [0, stairY(20) + 0.6, -20]], { f: 50 }), (st, t) => { const z = 28; lamp(st, 0, [0, stairY(z) + 1.6, -z], 9); man(st, 'h', [0, stairY(z), -z], h, t); st.fall(t, (s) => t - (24 - s) / 6); });
  add('hill', D({ tg: [0, 1.4, 0], yaw: 0.25, pitch: 0.06, dist: 10, f: 44 }), (st, t) => { lamp(st, 0, [0.8, 1.2, 1.4], 6); man(st, 'f', onHill(0.8, 2.2), f, t); man(st, 'r', onHill(-1.4, 2.4), r, t); });
  add('hill', D({ tg: [3, 0, 6], yaw: Math.PI - 0.5, pitch: 0.12, dist: 14, f: 46 }), (st, t) => { lamp(st, 0, [0.8, 1.2, 2.4], 6); man(st, 'c', onHill(2, 4), c, t); });
  for (const q of ['wall0', 'wall1', 'wall2', 'wall3', 'bed']) add(q, (cam) => { cam.fov = 34; cam.position.set(0, 1.3, 5.4); cam.lookAt(0, 1.3, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }, (st, t) => { void st; });
  void sag; void thing; void put; void SLEN; void ez; void cell; }
