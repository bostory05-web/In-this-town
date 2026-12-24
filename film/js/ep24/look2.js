export const LK2 = { 3: ({ add, D, F, people, h, c, f, he, g, g2, ch, m, lamp, thing, moonFace, TAIL, A }) => { const lit = (st) => { lamp(st, 0, [0, 3.4, 1.5], 13, '#ffc07a', 0.03, 1.1); lamp(st, 1, [0, 4, -14], 15, '#ffb070', 0.03, 1); };
  const g3 = A('genie', [[0, { face: 'grin', turn: 0.4, yaw: 0.3, nA: { a: 0.9, e: 1.2, h: 'open' } }]], { seed: 6 }), h3 = A('hero', [[0, { face: 'laugh', turn: 0.4, yaw: 0.35, nA: { a: 0.62, e: -1.5, h: 'fist' } }]], { seed: 7 });
  add('city', F([0, 1.6, 3.4], [0, 1.5, 0], 38), (st, t) => { lit(st); people(st, t, [[g3, -0.95], [g2, 0.7]], 0, 0.4); });
  add('city', F([0, 1.7, 2.9], [0, 1.6, 0], 38), (st, t) => { lit(st); people(st, t, [[he, -0.7], [h3, 0.55]], 0, 0.4); });
  add('city', F([0, 40, 60], [0, 40, 0], 44), (st, t) => { lit(st); [['angry', -30], ['laugh', 0], ['sus', 30]].forEach(([k, x], i) => { const a = A('gmoon', [[0, { face: k, turn: 0, yaw: -0.15 + i * 0.1 }]], { seed: i }); thing(st, 'moon' + i, [x, 40, 0], [-16, 16, -16, 16], (pen) => moonFace(pen, a, t, 0, 0, 9), { tint: '#ffffff', n: -9e5 }); }); });
  add('city', D({ tg: [0, 0, -34], yaw: 0.5, pitch: 0.42, dist: 120, f: 46 }), lit, 2);
}, 4: ({ add, D, F, people, h, c, f, lamp }) => {
  add('desert', D({ tg: [0, 3, -20], yaw: 0.35, pitch: 0.12, dist: 34, f: 46 }), (st, t) => { lamp(st, 0, [0, 3, -27], 16, '#ffb060'); st.doorK(0.5); people(st, t, [[h, -2.4], [c, -1], [f, 0.4]], 0, -10); }, 0.5);
  add('desert', D({ tg: [0, 0, -20], yaw: 0.9, pitch: 0.45, dist: 130, f: 46 }), (st) => { lamp(st, 0, [0, 3, -27], 16, '#ffb060'); }, 1);
  add('cave', D({ tg: [0, 3, -4], yaw: 0.25, pitch: 0.16, dist: 18, f: 50 }), (st, t) => { lamp(st, 0, [-3, 4, -2], 15, '#ffb45a', 0.03, 1.2); lamp(st, 1, [4.5, 13, -2], 13, '#8ab0ff', 0, 0.8); lamp(st, 2, [8, 3, -5], 9, '#ffc86a', 0.02, 0.8); people(st, t, [[h, -2.4], [c, -1], [f, 0.4]], 0, 0); });
  add('cave', D({ tg: [-5, 1.4, 3.4], yaw: 2.6, pitch: 0.2, dist: 11, f: 46 }), (st, t) => { lamp(st, 0, [-3, 4, -1], 15, '#ffb45a', 0.03, 1.2); st.lidAt(1, 0.3, 0.2, 0.2); });
  add('high', D({ tg: [0, 1.6, 0], yaw: 0.3, pitch: 0.12, dist: 15, f: 46 }), (st, t) => { people(st, t, [[h, -2.4], [c, -1], [f, 0.4]], 0, 1); });
  add('high', D({ tg: [0, 0, 0], yaw: -0.4, pitch: 0.3, dist: 60, f: 46 }), () => {}, 1);
  add('mount', D({ tg: [0, 1.6, 0], yaw: 0.35, pitch: 0.3, dist: 26, f: 46 }), (st, t) => { st.P.half.visible = false; people(st, t, [[h, -2.4], [c, -1], [f, 0.4]], 0.3, 4); });
  add('mount', D({ tg: [0, -14, 44], yaw: 0.5, pitch: 0.3, dist: 26, f: 50 }), (st, t) => { st.sled(44); });
  add('valley', D({ tg: [0, 2, -10], yaw: 0.2, pitch: 0.14, dist: 20, f: 50 }), (st, t) => { lamp(st, 0, [0, 4, 0], 12, '#a8f0ff'); people(st, t, [[h, -2.4], [c, -1], [f, 0.4]], 0, 0); });
  add('valley', D({ tg: [0, 0, -20], yaw: 0.1, pitch: 0.8, dist: 60, f: 50 }), () => {}, 1);
} };
