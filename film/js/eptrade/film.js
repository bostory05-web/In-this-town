// "One mistake": a looping trading explainer in the spotlight-pictogram look. One figure (YOU), one lamp, one number in the corner,
// one picture per sentence. Every move hangs on a spoken word: W(line, word).
import * as D from './draw.js';
const { C, GY, clamp, lerp, seg, eo, ei, eio, back, rnd, money, at, alpha, line, box, disc, text, width, words, pill, spot, man, phone, bill, candle, tick, cross, part } = D;
const TM = await (await fetch(new URL('./timing.json', import.meta.url))).json();
const L = Object.fromEntries(TM.lines.map((l) => [l.id, l])), DUR = TM.duration;
const W = (id, w, n = 0) => { const h = L[id].words.filter((q) => q[0] === w); if (!h[n]) throw new Error(`no word "${w}" in ${id}`); return h[n][1]; };
const q = new URLSearchParams(location.search), PW = +(q.get('w') || 1080), PH = +(q.get('h') || 1920);
const cv = document.getElementById('c'); cv.width = PW; cv.height = PH;
const out = cv.getContext('2d'), sc = new OffscreenCanvas(PW, PH), g = sc.getContext('2d'), sm = new OffscreenCanvas(PW >> 2, PH >> 2), sg = sm.getContext('2d'); D.use(g);
const EV = []; const ev = (t, n, v = 1, p = 1) => EV.push({ t: +t.toFixed(3), n, v, p }); // sounds: time, name, level, pitch
const TAU = Math.PI * 2, bump = (t, a, d = 0.5) => { const k = (t - a) / d; return k < 0 || k > 1 ? 0 : Math.exp(-k * 4) * Math.sin(k * 18); };

// ------------------------------------------------------------------ the moments
const T = {
  s2: L.a2.t0 - 0.1, lose: W('a2', 'lose'), one: W('a2', 'one'), mis: W('a2', 'mistake'),
  s3: L.a3.t0 - 0.16, right: W('a3', 'right'),
  s4: L.b1.t0 - 0.12, nine: W('b1', 'nine'), lose2: W('b1', 'lose'), tenth: W('b1', 'tenth'),
  s5: L.c1.t0 - 0.2, n97: W('c1', 'ninety'), lost: W('c1', 'lost'),
  s6: L.c2.t0 - 0.12, game: W('c2', 'game'),
  s7: L.d0.t0 - 0.1, three: W('d0', 'three'),
  s8: L.d1.t0 - 0.05, onep: W('d1', 'one', 1), ten: W('d2', 'ten'), ninety: W('d2', 'ninety'),
  s9: L.e1.t0 - 0.05, exit: W('e1', 'exit'), enter: W('e1', 'enter'),
  s10: L.f1.t0 - 0.08, skips: W('f1', 'skips'),
  s11: L.f2.t0 - 0.05, wins: W('f2', 'wins'), losses: W('f2', 'losses'), wrong: W('f3', 'wrong'), six: W('f3', 'six'), grow: W('f3', 'grow'),
  s12: L.g1.t0 - 0.12, only: W('g1', 'only'), open: W('g1', 'open'),
  s13: L.g2.t0 - 0.08, prot: W('g2', 'protect'), because: W('g2', 'because'), end: DUR,
};
T.fall = T.enter + 0.75; T.net = T.fall + 0.55; // rule two plays its drop in the pause after the line
const SH = [['open', 0, T.s2], ['zero', T.s2, T.s3], ['right', T.s3, T.s4], ['ten', T.s4, T.s5], ['study', T.s5, T.s6], ['game', T.s6, T.s7], ['cards', T.s7, T.s8], ['risk', T.s8, T.s9], ['exit', T.s9, T.s10], ['skip', T.s10, T.s11], ['size', T.s11, T.s12], ['year', T.s12, T.s13], ['protect', T.s13, DUR]];
/** a scene is on from a to b: comes in with a small push, leaves in 0.24 s */
const inout = (t, a, b, f, lead = 0.3) => { const i = eo(seg(t, a, a + lead)), o = seg(t, b - 0.16, b + 0.03); if (i <= 0 || o >= 1) return; alpha(i * (1 - o), () => { const s = lerp(0.965, 1, i) + 0.03 * ei(o); g.translate(540, 900); g.scale(s, s); g.translate(-540, -900); f(); }); };

// ------------------------------------------------------------------ YOU: keys [time, pose]; every number is eased to the next key
const H = { up: [78, -196], hold: [66, -118], down: [48, -78], fist: [58, -232], point: [128, -128], chin: [30, -108], push: [120, -84] };
const base = { x: 540, y: GY, s: 1.5, v: 252, lamp: 1, ph: 0, rot: 0, R: H.down, L: [-48, -78], hy: 0, lab: 1 }, LIFT = [86, -200];
const K = [];
const key = (t, p, d = 0.45) => { const prev = K.length ? K[K.length - 1].p : base; K.push({ t, d, p: { ...prev, ...p } }); };
const START = { x: 540, y: GY, s: 1.5, v: 252, lamp: 1, ph: 1, R: H.up, L: [-48, -78], hy: 0, rot: 0, lab: 1 };
key(-9, START, 0.01);
key(T.lose - 0.05, { R: H.hold, v: 150, lamp: 0.34, hy: 12 }, 0.4);
key(T.s3 - 0.05, { s: 1.35, v: 252, lamp: 0.95, ph: 0, R: LIFT, hy: 0 }, 0.45);
key(T.s4 - 0.1, { s: 0.8, R: H.down, lamp: 0, lab: 0 }, 0.3);
key(T.s6 - 0.05, { s: 1.45, v: 252, lamp: 1, lab: 1, rot: 0, R: H.down }, 0.01);
key(T.game - 0.25, { R: H.chin }, 0.3);
key(T.s7, { s: 1.35, R: H.down }, 0.5);
key(T.three, { R: LIFT }, 0.35);
key(T.s8, { R: H.down }, 0.4);
key(T.onep - 0.15, { R: [86, -196] }, 0.4);
key(T.ten - 0.4, { R: H.down }, 0.35);
key(T.s9 - 0.05, { lamp: 0.0, lab: 0 }, 0.25);
key(T.s10 - 0.02, { lamp: 1, lab: 1, R: H.down }, 0.01);
key(T.skips - 0.1, { R: LIFT }, 0.35);
key(T.s11, { R: H.down, lamp: 0.9 }, 0.45);
key(T.wins, { R: LIFT }, 0.3);
key(T.wrong - 0.2, { R: H.down }, 0.3);
key(T.grow - 0.1, { R: H.fist, L: [-58, -232] }, 0.3);
key(T.s12 - 0.02, { lamp: 0, lab: 0, R: H.down, L: [-48, -78] }, 0.25);
key(T.s13 - 0.1, { s: 1.5, lamp: 1, lab: 1, v: 252 }, 0.01);
key(T.because - 0.12, START, Math.max(0.3, DUR - T.because - 0.02));
const mix = (a, b, k) => { const o = {}; for (const n in b) o[n] = Array.isArray(b[n]) ? [lerp(a[n][0], b[n][0], k), lerp(a[n][1], b[n][1], k)] : lerp(a[n], b[n], k); return o; };
const pose = (t) => { let p = K[0].p; for (const k of K) { if (t < k.t) break; p = mix(p, k.p, eio(seg(t, k.t, k.t + k.d))); } return p; };
function you(t, p, o = {}) {
  const sp = Math.abs(pose(t + 0.02).x - pose(t - 0.02).x) / 0.04, wk = clamp(sp / 500), bob = Math.abs(Math.sin(t * 15)) * 12 * wk;
  man(p.x, p.y - bob, p.s, { ...p, ph: p.ph > 0.1 ? p.ph : 0, head: [Math.sin(t * 1.7) * 1.5, p.hy + Math.sin(t * 2.3) * 1.6], sq: 0.012 * Math.sin(t * 2.3) + (o.sq || 0), rot: p.rot + Math.sign(pose(t + 0.02).x - pose(t - 0.02).x) * wk * 0.07 });
  if (p.lab > 0.02 && !o.nolab) alpha(p.lab, () => text('YOU', p.x, GY + 58, 30, C.white, { sp: 2.5 }));
}
const crowdman = (x, y, s, v, o = {}) => man(x, y, s, { v, ...o });

// ------------------------------------------------------------------ the corner: the account
const BAL = [[0, 1000, 'w'], [T.lose - 0.05, 4820, 'w'], [T.lose + 0.45, 0, 'r'], [T.s4 - 0.1, 0, 'r']];
function balance(t) {
  if (t < T.lose - 0.05) return [1000 + 3820 * seg(t, 0.12, T.lose - 0.4) ** 1.7, C.white];
  if (t < T.s4 - 0.05) { const k = eo(seg(t, T.lose - 0.05, T.lose + 0.5)); return [4820 * (1 - k), k > 0.3 ? C.red : C.white]; }
  if (t < T.s6 - 0.06) { let v = 1000; for (let i = 0; i < 9; i++) v += 100 * eo(seg(t, hop(i), hop(i) + 0.14)); const k = eo(seg(t, T.crash, T.crash + 0.45)); return [v * (1 - k), k > 0.2 ? C.red : v > 1010 ? C.green : C.white]; }
  if (t < T.s8) return [lerp(0, 1000, eio(seg(t, T.s7, T.s7 + 0.6))), t < T.s7 + 0.1 ? C.red : C.white];
  if (t < T.s9) { let v = 1000; for (let i = 0; i < 10; i++) v = lerp(v, v * 0.99, eo(seg(t, lossAt(i), lossAt(i) + 0.12))); return [v, C.white]; }
  if (t < T.s10 + 0.0) return [1000 - 10 * eo(seg(t, T.net, T.net + 0.3)), C.white];
  if (t < T.s12) { let v = 1000; CH.forEach((w, i) => { v += (w ? 20 : -10) * eo(seg(t, chipAt(i), chipAt(i) + 0.1)); }); return [v, t > T.grow - 0.05 ? C.gold : C.white]; }
  return [1000, C.white];
}
function corner(t) {
  if (t > T.s12 - 0.05 && t < T.s13) return; const [v, col] = balance(t);
  alpha(t > T.s12 - 0.05 && t < T.s13 + 0.25 ? seg(t, T.s13, T.s13 + 0.25) : 1, () => { text('YOUR ACCOUNT', 72, 196, 28, '#8a8a8a', { align: 'left', sp: 3 }); text(money(v), 68, 284, 90, col, { align: 'left', sp: -1.5 }); });
}
function rules(t) { // 1-2-3, top right
  const a = seg(t, T.s8, T.s8 + 0.25) * (1 - seg(t, T.s12 - 0.15, T.s12)); if (a <= 0) return; const n = t < T.s9 ? 1 : t < T.s10 ? 2 : 3;
  alpha(a, () => { line([[800, 210], [980, 210]], '#444', 3); [1, 2, 3].forEach((i) => { const on = i === n, x = 800 + (i - 1) * 90, c = i === 3 ? C.gold : C.white; disc(x, 210, 27, on ? c : '#000', on ? c : i < n ? '#bbb' : '#555', 3.5); text(String(i), x, 220, 28, on ? '#0a0a0a' : i < n ? '#ccc' : '#666'); }); });
}

// ------------------------------------------------------------------ 1. the hook: the chart flies up, money rains
const N1 = 15, PR = [0]; for (let i = 0; i < N1; i++) PR.push(PR[i] + (rnd(i, 3) < 0.27 ? -0.35 : 1) * (0.6 + rnd(i, 1) * 0.9)); const PM = Math.max(...PR);
const cY = (v) => 838 - 400 * (v / PM);
function chart1(t) { // four candles stand already at 0, the rest grow with the sentence
  box(70, 370, 940, 530, 24, '#040404', 'rgba(255,255,255,.85)', 4); for (let i = 1; i < 5; i++) line([[96, 370 + i * 106], [984, 370 + i * 106]], 'rgba(255,255,255,.09)', 2);
  const n = 4 + (N1 - 4) * seg(t, 0.1, T.s2 - 0.1), P = [];
  for (let i = 0; i < N1; i++) { const k = clamp(n - i); if (k <= 0) break; const o = cY(PR[i]), c = cY(PR[i + 1]), up = c < o, x = 122 + i * 60; candle(x, 38, o, c, Math.min(o, c) - 14 - rnd(i, 5) * 26, Math.max(o, c) + 10 + rnd(i, 6) * 24, up ? C.green : C.red, eio(k)); P.push([x, lerp(o, c, eio(k))]); }
  const e = P[P.length - 1]; line([[96, e[1]], [984, e[1]]], 'rgba(126,213,140,.55)', 3, [10, 10]); disc(e[0], e[1], 10 + 0 * t, C.white);
  pill('OPEN IN 5 MINUTES', 540, 900, 38, seg(t, W('a1', 'five') - 0.05, W('a1', 'five') + 0.25));
}
const RAIN = 46; const pileY = (i) => GY - 8 - 11 * Math.floor(6 * rnd(i, 9) * (1 - Math.abs(rnd(i, 7) - 0.5) * 1.7));
function rain(t, x0, from, to, n = RAIN, lost = 1e9) { // bills fall from the lamp, sway, land on the pile
  for (let i = 0; i < n; i++) { const born = lerp(from, to, i / n), d = 1.15 + rnd(i, 2) * 0.35, k = (t - born) / d; if (k < 0) continue; const lx = x0 + (rnd(i, 7) - 0.5) * 420, ly = pileY(i); let x, y, r, f;
    if (k < 1) { x = lx + Math.sin(k * 7 + i) * 60 * (1 - k); y = lerp(-60, ly, k ** 1.15); r = Math.sin(k * 6 + i * 2) * 0.9 * (1 - k * 0.7); f = lerp(Math.cos(k * 11 + i), 0.5, seg(k, 0.8, 1)); if (Math.abs(f) < 0.12) f = 0.12; } else { x = lx; y = ly; r = (rnd(i, 8) - 0.5) * 0.5; f = 0.5; }
    if (t > lost) { const u = (t - lost - rnd(i, 4) * 0.22) / 0.75; if (u >= 1) continue; if (u > 0) { x += (rnd(i, 7) < 0.5 ? -1 : 1) * (900 * ei(u) + 200 * u); y -= (360 + 620 * rnd(i, 6)) * Math.sin(u * 2.4); r += u * 9; f = Math.cos(u * 13 + i) || 0.2; } }
    bill(x, y, r, 1.35, f); }
}

// ------------------------------------------------------------------ 2. most people: zero
function zero(t) { const FY = 985, X = [130, 294, 458, 622, 786, 950]; line([[40, FY + 2], [1040, FY + 2]], 'rgba(255,255,255,.16)', 3, [7, 9]);
  X.forEach((x, i) => { const k = back(seg(t, T.s2 + 0.05 + i * 0.05, T.s2 + 0.35 + i * 0.05)), z = back(seg(t, T.lose + 0.12 + i * 0.05, T.lose + 0.36 + i * 0.05)), up = 1 - eio(seg(t, T.lose, T.lose + 0.4)); if (k <= 0) return;
    crowdman(x, FY + (1 - k) * 60, 0.92 * k, lerp(105, 150, up), { R: [lerp(62, 72, up), lerp(-112, -190, up)], ph: 1, head: [0, 10 * (1 - up)] }); if (z > 0) at(x, FY - 238, z, 0, () => text('$0', 0, 0, 46, C.red)); });
  words(t, [['one', T.one], ['mistake', T.mis, { serif: 1, col: C.red }]], 540, 580, 136);
}

// ------------------------------------------------------------------ 3. they think it is about being right
const PATH = [[90, 980], [180, 910], [252, 955], [356, 830], [444, 890], [556, 760], [644, 812], [772, 680], [852, 724], [970, 600]], RT = [[3, 0], [5, 1], [7, 2]];
function right(t) { const k = eio(seg(t, T.s3 + 0.1, T.right + 0.5)), P = part(PATH, k); line([[70, 1040], [1010, 1040]], 'rgba(255,255,255,.2)', 3, [8, 10]); line(P, C.white, 8); const e = P[P.length - 1]; disc(e[0], e[1], 15, C.white);
  RT.forEach(([i]) => { const p = PATH[i], a = clamp((e[0] - p[0]) / 90); if (a > 0) at(p[0], p[1] - 78, back(a), 0, () => { disc(0, 0, 42, '#000', C.green, 6); tick(0, 2, 0.85, C.green, a * 1.4); }); });
  words(t, [['being', W('a3', 'being')], ['right', T.right, { serif: 1, col: C.green }]], 540, 470, 128);
}

// ------------------------------------------------------------------ 4. nine wins, then the tenth
const hop0 = L.b1.t0 + 0.05, hop = (i) => lerp(hop0, T.lose2 - 0.35, i / 8.4); T.crash = T.tenth - 0.08;
const SX = (i) => 172 + i * 82, SY = (i) => GY - 74 * (i + 1); // stairs of green candles
function ten(t) { const cr = eio(seg(t, T.crash, T.crash + 0.42));
  for (let i = 0; i < 9; i++) { const k = back(seg(t, hop(i) - 0.16, hop(i) + 0.08)); if (k <= 0) continue; const y0 = i ? SY(i - 1) : GY; candle(SX(i), 62, y0, SY(i), SY(i) - 0, y0 + 26, C.green, clamp(k, 0, 1.1)); }
  const x = SX(9) + 4; if (cr > 0) { candle(x, 78, SY(8), GY + 70, SY(8) - 30, GY + 100, C.red, cr); pill('TRADE 10', x, SY(8) - 92, 30, seg(t, T.crash, T.crash + 0.2), { fill: C.red, ink: '#fff' }); }
  // YOU hop from step to step, then ride the red one down
  let p = { x: 80, y: GY, r: 0 }; for (let i = 0; i < 9; i++) { const k = seg(t, hop(i) - 0.05, hop(i) + 0.17); if (k <= 0) break; const e = eio(k); p = { x: lerp(i ? SX(i - 1) : 80, SX(i), e), y: lerp(i ? SY(i - 1) : GY, SY(i), e) - Math.sin(k * Math.PI) * 46, r: 0, sq: k >= 1 ? 0.18 * Math.exp(-(t - hop(i) - 0.17) * 16) : -0.08 * Math.sin(k * Math.PI) }; }
  const step = eio(seg(t, T.crash - 0.26, T.crash + 0.02)); if (step > 0) { p = { x: lerp(SX(8), x, step), y: SY(8) - Math.sin(step * Math.PI) * 50, r: 0 }; const f = seg(t, T.crash + 0.02, T.crash + 0.46); if (f > 0) { p.y = lerp(SY(8), GY + 0, ei(f)); p.r = -0.25 * Math.sin(f * 3.1); p.sq = f >= 1 ? 0.35 * Math.exp(-(t - T.crash - 0.46) * 7) : -0.1; } }
  const fz = seg(t, T.crash + 0.05, T.crash + 0.5), air = fz > 0 && fz < 1 ? 1 : 0;
  man(p.x, p.y, 0.68, { v: lerp(252, 120, fz), rot: p.r, sq: p.sq || 0, R: fz > 0.02 && fz < 1 ? [70, -230] : fz >= 1 ? H.down : t > hop(8) && t < T.crash ? [58, -226] : H.down, L: air ? [-70, -230] : t > hop(8) && t < T.crash ? [-58, -226] : [-48, -78], head: [0, fz >= 1 ? 12 : 0] });
  const n = Math.min(9, [...Array(9).keys()].filter((i) => t >= hop(i)).length); alpha(1 - seg(t, T.crash + 0.1, T.crash + 0.3), () => { text(String(n), 440, 500, 190, C.white, { align: 'right' }); text('wins', 474, 500, 160, C.green, { serif: 1, align: 'left' }); });
  words(t, [['and', 1e9], ['$0', T.crash + 0.3, { col: C.red }]], 400, 500, 210);
}

// ------------------------------------------------------------------ 5. the study: 97 of 100
const CROWD = []; for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) CROWD.push({ x: 126 + c * 92, y: 748 + r * 68, i: r * 10 + c }); const KEEP = new Set([26, 53, 72]); const ORD = CROWD.map((q) => rnd(q.i, 21));
function study(t) {
  const n = 97 * eio(seg(t, T.n97 - 0.1, T.lost + 0.1));
  for (const p of CROWD) { const k = eo(seg(t, T.s5 + 0.02 + (p.x / 1080) * 0.3, T.s5 + 0.25 + (p.x / 1080) * 0.3)); if (k <= 0) continue; const keep = KEEP.has(p.i), hit = keep ? 0 : eo(seg(t, lerp(T.n97, T.lost, ORD[p.i]), lerp(T.n97, T.lost, ORD[p.i]) + 0.25)), lit = keep ? seg(t, T.lost, T.lost + 0.4) : 0;
    const v = lerp(165, 252, lit); man(p.x, p.y + (1 - k) * 30, 0.31 * k * (1 + lit * 0.12), hit > 0 ? { col: `rgb(${lerp(165, 176, hit) | 0},${lerp(165, 40, hit) | 0},${lerp(165, 46, hit) | 0})`, head: [0, hit * 10], sq: hit * 0.1 } : { v }); }
  alpha(seg(t, T.n97 - 0.15, T.n97 + 0.05), () => { text(Math.round(n) + '%', 540, 510, 230); text('lost money', 540, 632, 128, C.red, { serif: 1 }); });
  alpha(seg(t, T.s5 + 0.3, T.s5 + 0.6), () => { text('Day traders in Brazil who kept going for 300+ days', 540, 1420, 30, '#b4b4b4', { w: 600 }); text('Chague, De-Losso & Giovannetti, 2020', 540, 1460, 28, '#8f8f8f', { w: 600 }); });
}

// ------------------------------------------------------------------ 6. the question
function game(t) { for (let i = 0; i < 26; i++) { const row = i < 14 ? 0 : 1, x = row ? -8 + (i - 14) * 100 : 20 + i * 80, y = row ? GY : GY - 84; if (Math.abs(x - 540) < (row ? 150 : 90)) continue; const k = 1 - eio(seg(t, T.s6 + 0.15 + rnd(i, 3) * 0.7, T.s6 + 0.65 + rnd(i, 3) * 0.7)); alpha(0.2 + 0.8 * k, () => crowdman(x, y, row ? 0.8 : 0.55, row ? 92 : 58, {})); }
  words(t, [['how?', W('c2', 'how'), { serif: 1 }]], 540, 620, 230, W('c2', 'in') - 0.12); words(t, [['stay', W('c2', 'in') - 0.02], ['in the game', W('c2', 'in') + 0.08, { serif: 1 }]], 540, 600, 118); }

// ------------------------------------------------------------------ 7. three cards
function card(x, y, w, h, n, col, k = 1, flip = 1, sub) { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(Math.max(0.03, Math.abs(flip)) * back(k), back(k)); box(-w / 2, -h / 2, w, h, 24, col === C.gold ? '#171204' : '#070707', col, 6); text(n, 0, sub ? 22 : 45, sub ? 150 : 130, col); if (sub) text(sub, 0, h / 2 - 44, sub === '?' ? 64 : 40, col, { sp: sub === '?' ? 0 : 3 }); g.restore(); }
function cards(t) { [['1', 'RISK'], ['2', 'EXIT'], ['3', '?']].forEach(([n, s], i) => { const a = T.three - 0.1 + i * 0.17, k = seg(t, a, a + 0.32), sw = Math.sin((t - a) * 5) * 0.05 * Math.exp(-(t - a) * 1.6); if (k <= 0) return; const x = 540 + (i - 1) * 312, y = lerp(-250, 800, eo(k)); g.save(); g.translate(x, 0); g.rotate(sw); line([[0, 0], [0, y - 190]], i === 2 ? '#7a662a' : '#555', 3); card(0, y, 276, 390, n, i === 2 ? C.gold : C.white, 1, 1, s); g.restore(); });
  words(t, [['3', T.three], ['rules', T.three + 0.12, { serif: 1 }]], 540, 480, 150); }

// ------------------------------------------------------------------ 8. rule one: 1 %
const lossAt = (i) => lerp(T.ten + 0.05, T.ninety - 0.15, i / 9.2), GX = (c) => 540 + (c - 4.5) * 92, GYY = (r) => 584 + r * 47;
function risk(t) { const lift = eio(seg(t, T.onep - 0.2, T.onep + 0.2)), rec = seg(t, T.ten - 0.35, T.ten - 0.05);
  for (let r = 9; r >= 0; r--) for (let c = 0; c < 10; c++) { const id = r * 10 + c, k = back(seg(t, T.s8 + 0.05 + (c + 9 - r) * 0.018, T.s8 + 0.3 + (c + 9 - r) * 0.018)); if (k <= 0) continue; let x = GX(c), y = GYY(r), rot = 0, f = 1, s = 1 * k, col = C.green;
    if (r === 0) { const L0 = lossAt(9 - c), u = (t - L0) / 0.7; if (c === 9 && u <= 0) { const h = lift * (1 - rec); x = lerp(x, 672, h); y = lerp(y, 1078, h) - Math.sin(h * Math.PI) * 90; s = lerp(s, 1.5, h); col = h > 0.3 ? C.gold : C.green; rot = -0.1 * h; } if (u > 0) { if (u >= 1) continue; col = C.red; x += 90 * u; y += -190 * u + 900 * u * u; rot = u * 5; f = Math.cos(u * 9); } }
    bill(x, y, rot, s, Math.abs(f) < 0.1 ? 0.1 : f, col); }
  const o = T.ten - 0.25; words(t, [['only', T.onep - 0.35, { serif: 1 }], ['1%', T.onep, { col: C.gold }], ['per trade', W('d1', 'trade') - 0.2, { serif: 1 }]], 540, 480, 116, o);
  const n = [...Array(10).keys()].filter((i) => t >= lossAt(i)).length; alpha(seg(t, T.ten - 0.05, T.ten + 0.1) * (1 - seg(t, T.ninety - 0.12, T.ninety)), () => { text(String(n), 262, 480, 136, C.red, { align: 'right' }); text(n === 1 ? 'loss' : 'losses in a row', 290, 480, 122, C.white, { serif: 1, align: 'left' }); });
  words(t, [['90%', T.ninety - 0.02, { col: C.green }], ['still there', T.ninety + 0.25, { serif: 1 }]], 540, 480, 128);
}

// ------------------------------------------------------------------ 9. rule two: the exit, a net under the rope
const NY = 1190, wire = [[-60, 1010], [160, 980], [340, 890], [500, 930], [670, 835], [760, 856]];
function exitS(t) { const nk = eio(seg(t, T.exit - 0.15, T.exit + 0.35)), wk = eio(seg(t, T.s9 + 0.05, T.exit + 0.1)), fall = seg(t, T.fall, T.net), dip = t > T.net ? 46 * Math.exp(-(t - T.net) * 4) * Math.cos((t - T.net) * 11) : 0;
  const P = part(wire, wk); if (P.length > 1) line(P, C.white, 7);
  if (fall > 0) { const e = wire[5], y = lerp(e[1], GY + 60, eio(seg(t, T.fall, T.net + 0.35))); line([e, [836, lerp(e[1], y, 0.12)], [890, y]], C.red, 8); }
  if (nk > 0) { const a = 485 - 415 * nk, b = 485 + 415 * nk, m = 760; const sag = (x) => NY + dip * Math.max(0, 1 - Math.abs(x - m) / 300); const Q = []; for (let i = 0; i <= 40; i++) { const x = lerp(a, b, i / 40); Q.push([x, sag(x)]); } line(Q, C.gold, 7); for (let i = 0; i < 40; i++) { const x = lerp(a, b, i / 40), x2 = lerp(a, b, (i + 1) / 40); line([[x, sag(x) + 4], [x2, NY + 44]], 'rgba(245,203,85,.4)', 2.5); line([[x2, sag(x2) + 4], [x, NY + 44]], 'rgba(245,203,85,.4)', 2.5); } line([[a, NY + 46], [b, NY + 46]], 'rgba(245,203,85,.5)', 2.5);
    for (const x of [a, b]) line([[x, NY], [x, GY]], C.gold, 7); pill('YOUR EXIT', 485, NY + 112, 40, seg(t, T.exit, T.exit + 0.25), { fill: C.gold }); }
  // YOU step on the rope only once the net is there
  const wx = lerp(-120, 760, eio(seg(t, T.exit + 0.15, T.fall + 0.02))), wy = (() => { for (let i = 0; i < 5; i++) if (wx <= wire[i + 1][0]) return lerp(wire[i][1], wire[i + 1][1], clamp((wx - wire[i][0]) / (wire[i + 1][0] - wire[i][0]))); return wire[5][1]; })();
  let y = wy, rot = Math.sin(t * 8) * 0.07, R = [104, -96 + Math.sin(t * 8) * 14], Lh = [-104, -96 - Math.sin(t * 8) * 14]; if (fall > 0) { y = lerp(wire[5][1], NY, ei(fall) * 0.5 + fall * 0.5) + (fall >= 1 ? dip : 0); rot = lerp(0, 0.18, Math.sin(fall * 3.14)); R = fall < 1 ? [76, -225] : [92, -110]; Lh = fall < 1 ? [-76, -225] : [-92, -110]; }
  man(wx, y, 1.02, { R, L: Lh, rot, head: [0, fall >= 1 ? 4 : 0] });
  pill('−1%', 370, 1120, 56, seg(t, T.net + 0.05, T.net + 0.3), { fill: C.red, ink: '#fff' }); if (t > T.net) words(t, [['and out', T.net + 0.15, { serif: 1 }]], 370, 1040, 92);
  words(t, [['exit', T.exit, { serif: 1, col: C.gold }], ['before', W('e1', 'before')], ['entry', T.enter, { serif: 1 }]], 540, 500, 114);
}

// ------------------------------------------------------------------ 10. rule three: everyone walks past
function skip(t) { for (let i = 0; i < 9; i++) { const x = ((i * 160 + (t - T.s10) * 520 + 100) % 1440) - 180, far = i % 2; alpha(0.95, () => crowdman(x, (far ? GY - 70 : GY) - Math.abs(Math.sin(t * 12 + i)) * 10, far ? 0.85 : 1.1, far ? 62 : 100, { rot: 0.09, R: [60, -96 + Math.sin(t * 12 + i) * 20] })); }
  const fl = seg(t, T.skips - 0.05, T.skips + 0.4), c = Math.cos(fl * Math.PI); card(540, 830, 320, 420, '3', C.gold, seg(t, T.s10, T.s10 + 0.35), c, fl > 0.5 ? 'SIZE' : '?');
  words(t, [['the one', W('f1', 'one') - 0.1, { serif: 1 }]], 540, 430, 118); words(t, [['everyone', W('f1', 'everyone')], ['skips', T.skips, { serif: 1, col: C.gold }]], 540, 558, 122); }

// ------------------------------------------------------------------ 11. bigger wins than losses: the scale, then ten trades
const CH = [0, 1, 0, 0, 1, 0, 1, 0, 0, 1], chipAt = (i) => lerp(T.wrong - 0.1, T.grow - 0.35, i / 9);
function size(t) { const go = eio(seg(t, T.wrong - 0.5, T.wrong - 0.12)), k = seg(t, T.s11 + 0.05, T.s11 + 0.35), y0 = lerp(0, 470, go);
  if (go < 1) alpha(1 - go, () => at(540, 880 - go * 90, lerp(1.08, 0.9, go), 0, () => { // the scale: the loss arrives, then the bigger win tips it
    const la = eio(seg(t, W('f2', 'make') + 0.05, W('f2', 'make') + 0.35)), wi = seg(t, T.wins - 0.22, T.wins + 0.06), tip = t > T.wins + 0.06 ? 0.2 - 0.33 * (1 - Math.exp(-(t - T.wins - 0.06) * 7) * Math.cos((t - T.wins - 0.06) * 13)) : 0.2 * back(seg(t, W('f2', 'make') + 0.3, W('f2', 'make') + 0.55)) * 1;
    alpha(k, () => { line([[-46, 130], [0, 6], [46, 130], [-46, 130]], C.white, 6); line([[-150, 130], [150, 130]], C.white, 6); g.save(); g.rotate(-tip * -1 * -1); line([[-400, 0], [400, 0]], C.white, 9); g.save(); g.translate(-300, -8); g.translate(0, -420 * (1 - la)); alpha(la * 3, () => { box(-70, -124, 140, 120, 12, '#1c0708', C.red, 6); text('$10', 0, -48, 50, C.red); }); g.restore();
      g.save(); g.translate(290, -8 - 560 * (1 - ei(wi))); alpha(wi * 3, () => { box(-115, -244, 230, 240, 14, '#171204', C.gold, 6); text('$20', 0, -98, 82, C.gold); }); g.restore(); g.restore(); disc(0, 0, 13, C.white); }); }));
  words(t, [['win', T.wins - 0.04, { serif: 1, col: C.gold }], ['big,', T.wins + 0.16]], 540, 430, 124, T.wrong - 0.42); words(t, [['lose', T.losses - 0.1, { serif: 1, col: C.red }], ['small', T.losses + 0.12]], 540, 556, 124, T.wrong - 0.42);
  let sum = 0; CH.forEach((w, i) => { const a = chipAt(i), c = back(seg(t, a, a + 0.2)); if (c <= 0) return; sum += w ? 20 : -10; const x = 99 + i * 98, h = w ? 210 : 105, col = w ? C.gold : C.red; at(x, 0, 1, 0, () => { const b = 880; if (w) box(-39, b - h * c, 78, h * c, 10, col); else box(-39, b, 78, h * c, 10, col); alpha(c, () => text(w ? '+20' : '−10', 0, w ? b - 90 : b + 63, 31, w ? '#241b02' : '#fff')); }); });
  if (t > chipAt(0) - 0.1) { alpha(seg(t, chipAt(0) - 0.1, chipAt(0) + 0.1), () => line([[44, 880], [1036, 880]], C.white, 5));
    words(t, [['wrong', T.wrong, { serif: 1, col: C.red }], ['6 of 10', T.six - 0.05]], 540, 510, 130, T.grow - 0.42); words(t, [['still', T.grow - 0.28], ['up', T.grow - 0.16, { serif: 1, col: C.gold }], ['+$20', T.grow, { col: C.gold }]], 540, 510, 124); }
}

// ------------------------------------------------------------------ 12. one year: two accounts
const walk = (n, f) => { const o = []; let v = 0; for (let i = 0; i <= n; i++) o.push(v = f(i, v)); return o; };
const A1 = walk(34, (i, v) => (i < 1 ? 0.45 : i < 26 ? clamp(v + (rnd(i, 31) - 0.47) * 0.42, 0.18, 0.95) : Math.max(0, v - 0.05 - 0.17 * rnd(i, 4)))), A2 = walk(34, (i, v) => (i < 1 ? 0.42 : v + (rnd(i, 44) - 0.42) * 0.05)); A1[33] = A1[34] = 0;
function year(t) { const k = eio(seg(t, T.s12 + 0.1, T.open - 0.15)), day = Math.round(lerp(1, 365, k)); text('DAY', 540, 196, 28, '#8a8a8a', { sp: 3 }); text(String(day), 540, 284, 90);
  line([[70, 890], [1010, 890]], '#333', 3, [8, 10]);
  [[90, A1, C.red, 'NO RULES', 830], [90, A2, C.gold, '3 RULES', 1360]].forEach(([x0, A, col, lab, by], j) => { const dead = seg(t, T.only - 0.2, T.only + 0.05), n = k * 34, y = (v) => by - v * 330, P = [];
    text(lab, x0, by - 388, 44, j ? C.gold : '#a5a5a5', { sp: 4, align: 'left' }); line([[x0, by + 6], [x0 + 900, by + 6]], 'rgba(255,255,255,.35)', 3);
    for (let i = 0; i <= 34; i++) { if (i <= n) P.push([x0 + 30 + i * 24.5, y(A[i])]); else { const f = n - (i - 1); if (f > 0) P.push([x0 + 30 + (i - 1 + f) * 24.5, y(lerp(A[i - 1], A[i], f))]); break; } }
    line(P, j ? C.gold : n > 26 ? C.red : '#c9c9c9', 7); const e = P[P.length - 1]; man(e[0], e[1] - 3, 0.52, { v: j ? 252 : lerp(200, 110, seg(n, 26, 33)), rot: j ? 0 : 0.12 * Math.sin(t * 9) * (n < 33 ? 1 : 0), R: j ? H.down : n > 26 && n < 33 ? [70, -228] : H.down, L: !j && n > 26 && n < 33 ? [-70, -228] : [-48, -78] });
    if (!j) { const s = seg(t, T.open - 0.12, T.open + 0.1); if (s > 0) at(520, by - 170, 1.25 * lerp(1.7, 1, eo(s)), -0.12, () => alpha(s, () => { box(-190, -62, 380, 124, 14, 'rgba(0,0,0,.82)', C.red, 8); text('CLOSED', 0, 27, 76, C.red, { sp: 3 }); })); }
    else pill('STILL OPEN', 520, by - 62, 52, seg(t, T.open - 0.02, T.open + 0.26), { fill: C.gold }); });
}

// ------------------------------------------------------------------ 13. protect the money: a shield round YOU and the pile
function protect(t) { const k = eio(seg(t, T.prot - 0.05, T.prot + 0.5)), o = 1 - seg(t, T.because - 0.1, T.because + 0.2), S = []; for (let i = 0; i <= 60; i++) { const a = i / 60; const f = (u) => (u < 0.18 ? [lerp(0, 270, u / 0.18), lerp(-470, -420, (u / 0.18) ** 2)] : [270 * Math.cos(((u - 0.18) / 0.82) * Math.PI / 2) ** 0.62, lerp(-420, 70, ((u - 0.18) / 0.82) ** 1.15)]); const p = a < 0.5 ? f(a * 2) : f((1 - a) * 2).map((v, q) => (q ? v : -v)); S.push([540 + p[0] * 1.3, GY + 20 - (70 - p[1]) * 1.12]); }
  if (o > 0) alpha(o, () => { if (k > 0) line(part(S, k), C.gold, 10); words(t, [['protect', T.prot, { serif: 1, col: C.gold }], ['first', W('g2', 'first')]], 540, 590, 142); }); }

// ------------------------------------------------------------------ sounds that belong to the picture
ev(0.02, 'air', 0.5); for (let i = 0; i < 10; i++) ev(0.15 + i * (T.s2 - 0.3) / 10, 'tone', 0.5, i); ev(W('a1', 'five'), 'pop');
ev(T.s2, 'whoosh', 0.5); ev(T.lose - 0.02, 'drop'); ev(T.lose + 0.1, 'paper', 0.8); ev(T.mis, 'hit', 0.9);
ev(T.s3, 'whoosh', 0.4); RT.forEach(([i], j) => ev(lerp(T.s3 + 0.1, T.right + 0.5, 0.3 + j * 0.24), 'ding', 0.6, j)); ev(T.s4, 'whoosh', 0.35);
for (let i = 0; i < 9; i++) ev(hop(i) + 0.1, 'step', 0.75, i); ev(T.crash, 'crash', 1); ev(T.crash + 0.44, 'thud', 1);
ev(T.s5, 'whoosh', 0.4); for (let i = 0; i < 24; i++) ev(lerp(T.n97, T.lost, i / 24), 'tick', 0.35 + 0.2 * rnd(i)); ev(T.lost + 0.05, 'hit', 0.8);
ev(T.s6, 'lamp', 1); ev(T.game, 'soft', 0.7); [0, 1, 2].forEach((i) => ev(T.three + i * 0.17, 'card', 0.9, i));
ev(T.s8 + 0.05, 'paper', 0.5); ev(T.onep, 'gold', 0.8); for (let i = 0; i < 10; i++) ev(lossAt(i), 'low', 0.6, i); ev(T.ninety, 'ding', 0.8, 2);
ev(T.s9, 'whoosh', 0.4); ev(T.exit, 'gold', 0.7); ev(T.fall, 'fall', 0.8); ev(T.net, 'net', 1);
ev(T.s10, 'walk', 0.7); ev(T.skips, 'card', 0.9, 2); ev(T.skips + 0.2, 'gold', 0.8);
ev(W('f2', 'make') + 0.34, 'thud', 0.45); ev(T.wins + 0.05, 'thud', 1); ev(T.wins + 0.08, 'gold', 0.6); CH.forEach((w, i) => ev(chipAt(i), w ? 'ding' : 'low', 0.6, w ? 1 : 3)); ev(T.grow, 'gold', 1);
ev(T.s12, 'whoosh', 0.4); ev(T.only - 0.35, 'drop', 0.7); ev(T.open - 0.02, 'stamp', 1); ev(T.open + 0.1, 'ding', 0.6, 2); ev(T.s13, 'whoosh', 0.4); ev(T.prot + 0.1, 'gold', 1); ev(T.because, 'riser', 0.8);
window.EV = EV;

// ------------------------------------------------------------------ one frame
const HIT = [[T.mis, 5], [T.crash + 0.44, 16], [T.lost + 0.05, 5], [T.net, 6], [T.wins + 0.05, 7], [T.open, 6]];
function renderAt(t) {
  t = clamp(t, 0, DUR); const p = pose(t), sh = SH.findLast((s) => t >= s[1]) || SH[0];
  g.setTransform(PW / 1080, 0, 0, PH / 1920, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920);
  let sx = 0, sy = 0; for (const [a, m] of HIT) { sx += bump(t, a, 0.45) * m; sy += bump(t, a + 0.013, 0.45) * m * 1.2; }
  const u = seg(t, sh[1], sh[2]), first = sh[0] === 'open', z = first || sh[0] === 'protect' ? 1 + 0.012 * Math.sin(u * Math.PI) : lerp(1, 1.035, u); // slow push in every scene, one move only
  g.save(); g.translate(540 + sx, 960 + sy); g.scale(z, z); g.translate(-540, -960);
  line([[-60, GY + 2], [1140, GY + 2]], 'rgba(255,255,255,.26)', 3, [7, 9]);
  const back0 = t > T.s4 - 0.1 && t < T.s5; spot(p.x, p.lamp * (back0 ? 1 - 0.8 * seg(t, T.crash, T.crash + 0.2) : 1), GY, p.s / 1.2);
  let CH1 = null; if (t < T.s2 + 0.3) { const o = seg(t, T.s2 - 0.06, T.s2 + 0.2); CH1 = () => alpha(1 - o, () => { g.translate(0, -o * 90); chart1(t); }); }
  const lp = eio(seg(t, T.because - 0.05, DUR)); 
  inout(t, T.s2, T.s3, () => zero(t)); inout(t, T.s3, T.s4, () => right(t)); inout(t, T.s4, T.s5, () => ten(t)); inout(t, T.s5, T.s6, () => study(t)); inout(t, T.s6, T.s7, () => game(t));
  inout(t, T.s7, T.s8, () => cards(t)); inout(t, T.s8, T.s9, () => risk(t)); inout(t, T.s9, T.s10, () => exitS(t)); inout(t, T.s10, T.s11, () => skip(t)); inout(t, T.s11, T.s12, () => size(t)); inout(t, T.s12, T.s13, () => year(t)); inout(t, T.s13, DUR + 9, () => protect(t));
  const own = (t > T.s4 - 0.1 && t < T.s6 - 0.04) || (t > T.s9 - 0.05 && t < T.s10 - 0.01) || (t > T.s12 && t < T.s13 - 0.09); // scenes that move YOU themselves
  if (!own) { const a = Math.min(t < T.s6 ? 1 : seg(t, T.s6 - 0.04, T.s6 + 0.2), t < T.s10 - 0.01 || t > T.s11 ? 1 : seg(t, T.s10 - 0.01, T.s10 + 0.2), t < T.s13 - 0.1 ? 1 : seg(t, T.s13 - 0.09, T.s13 + 0.15)); alpha(a, () => you(t, p)); }
  if (t < T.lose + 1.1) rain(t, 540, -1.5, T.lose - 0.9, RAIN, T.lose - 0.02);
  if (t > T.s13) { alpha(seg(t, T.s13, T.s13 + 0.25) * (1 - lp), () => rain(99, p.x, -9, -5, 26)); if (lp > 0) alpha(ei(lp), () => rain(t - DUR, 540, -1.5, T.lose - 0.9)); }
  if (CH1) CH1(); if (lp > 0) alpha(lp, () => { g.translate(0, -(1 - lp) * 120); chart1(0); }); // the chart hangs in front of the falling money
  g.restore(); corner(t); rules(t); text('EXAMPLE NUMBERS. NOT FINANCIAL ADVICE.', 540, 1514, 24, '#7a7a7a', { sp: 2, w: 600 });
  // a soft glow over everything, then a gentle vignette
  sg.globalCompositeOperation = 'copy'; sg.filter = `blur(${(PW / 180).toFixed(1)}px)`; sg.drawImage(sc, 0, 0, sm.width, sm.height); out.globalCompositeOperation = 'copy'; out.globalAlpha = 1; out.drawImage(sc, 0, 0); out.globalCompositeOperation = 'lighter'; out.globalAlpha = 0.3; out.drawImage(sm, 0, 0, PW, PH); out.globalCompositeOperation = 'source-over'; out.globalAlpha = 1;
  return sh[0];
}
await Promise.all([document.fonts.load('800 40px Inter'), document.fonts.load('600 40px Inter'), document.fonts.load('italic 400 40px Serif')]);
window.FILM = { ready: true, DURATION: DUR, SHOTS: SH.map(([name, t0, t1]) => ({ name, t0, t1, set: 'black' })), renderAt };
renderAt(0);
if (!q.get('render')) { const a = performance.now(); (function f() { renderAt(((performance.now() - a) / 1000) % DUR); requestAnimationFrame(f); })(); } // open the page by hand: it plays as a loop
