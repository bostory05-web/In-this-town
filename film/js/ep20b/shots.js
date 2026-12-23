// Ep20b MEDUSA, second version: the shot list, cut to the new voice timeline (timing.js)
import { clamp, lerp, smooth } from '../util.js';
import { DURATION as D0, WHO, T, WT, LIP } from './timing.js';
import { lazy } from '../ink/play.js';
import * as S1 from '../ep20/sets.js';
import * as S2 from '../ep20/sets2.js';
import { CAM } from '../ep20/kit.js';
import * as V0 from '../ep20/act0.js';
import * as V1 from '../ep20/act1.js';
import * as V2 from '../ep20/act2.js';
import * as V3 from '../ep20/act3.js';
import * as V4 from '../ep20/act4.js';
import { island3 } from './isle3.js';
import { hall3, tunnel3, cave3 } from './places3.js';
import { clock } from './kit.js';
import { act0 } from './act0.js';
import { act1 } from './act1.js';
import { act2 } from './act2.js';
import { act3 } from './act3.js';
import { act4 } from './act4.js';

export const DURATION = D0, MSAA = 4;
const B = { beach: () => S1.beach(), beachE: () => S1.beach({ mood: 'eve' }), beachN: () => S1.beach({ mood: 'night' }), road: () => S1.road(), roadA: () => S1.road({ mood: 'aft' }), roadN: () => S1.road({ mood: 'night' }), mouth: () => S1.mouth(), mouthM: () => S1.mouth({ mood: 'morn' }), mouthE: () => S1.mouth({ mood: 'eve' }), den: () => S1.den(), denW: () => S1.den({ warm: 1 }), denE: () => S1.den({ warm: 1, eve: 1 }), denP: () => S1.den({ warm: 1, empty: 1 }), vase: () => S1.vase(), ...S2.SETS,
  i3m: () => island3({ mood: 'morn' }), i3a: () => island3({ mood: 'aft' }), i3e: () => island3({ mood: 'eve' }), i3n: () => island3({ mood: 'night' }), hall: hall3, tun: tunnel3, cave: () => cave3(), caveW: () => cave3({ mood: 'caveW' }), caveE: () => cave3({ mood: 'caveE' }) };
export const NEAR = Object.fromEntries(Object.keys(B).map((k) => [k, 0.1]));
export const buildWorld = () => lazy(B, 3);

export function lip(id, t) { for (const q in LIP) { if (WHO[q] !== id) continue; const [a, d] = T[q]; if (t < a - 0.25 || t > a + d + 0.55) continue; const L = LIP[q], at = (A, u) => { const x = clamp(u * 24, 0, A.length - 1), i = Math.floor(x); return lerp(A[i], A[Math.min(A.length - 1, i + 1)], x - i); }; const u = t - a + 1 / 24, on = t >= a - 0.05 && t <= a + d + 0.1, g = smooth(a - 0.25, a + 0.15, t) * (1 - smooth(a + d - 0.05, a + d + 0.55, t)); let e = 0; for (let j = -4; j <= 4; j++) e += at(L.m, u + j * 0.05); return { m: on ? at(L.m, u) : 0, r: on ? at(L.r, u) : 0, e: on ? clamp(e / 9 * 1.5 - 0.25) : 0, g, on: on ? 1 : 0 }; } return null; }
const nrm = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, '');
// when a word of a line starts: wd('s5', 'king') or wd('s5', 'the', 2)
export function wd(id, w, n = 0) { let c = 0; for (const q of WT[id]) if ((nrm(q[0]) === w || nrm(q[0]) === w + "'s") && c++ === n) return q[1]; throw new Error(`no word ${w} #${n} in ${id}`); }
const FAR = 1e5, word = (id, n) => { const w = WT[id]; if (!w) return FAR + n; return w[clamp(n < 0 ? w.length + n : n, 0, w.length - 1)][1]; }, after = (id) => T[id] ? T[id][0] + T[id][1] : FAR + 99;
const L = clock({ T, after, wd });

// the first version's shots, asked for by name; a line that has gone may stand in for another one (stretched over its time)
const ALIAS = { // old line: [new line, {old word: time}] ; words in between are spread evenly
  o4: ['p4', { 0: T.p4[0], 9: wd('p4', 'and'), 13: wd('p4', 'but'), 19: wd('p4', 'so'), 26: wd('p4', 'and', 1), 32: wd('p4', 'slowly') }],
  o5: ['r1', { 0: T.r1[0] - 6, 3: T.r1[0] - 5, 6: T.r1[0] - 3, 11: wd('r1', 'have'), 17: wd('r1', 'sunset'), 18: wd('r1', 'sunset') + 0.35 }],
  d5: ['n5', { 0: T.n5[0], 9: T.n5[0] + 0.4, 24: wd('n5', 'dead'), 33: wd('n5', 'rock'), 40: after('n5') }],
  d1: ['t7', { 0: T.t7[0], 11: T.t7[0] + 1.4, 14: wd('t7', 'shields') - 0.4, 26: wd('t7', 'even'), 32: wd('t7', 'baked'), 46: after('t7') }],
  d2: ['t8', { 0: T.t8[0], 5: wd('t8', 'beware') - 0.35, 6: wd('t8', 'beware') - 0.1, 14: wd('t8', 'she'), 30: after('t8') }],
  a4: ['s5', { 19: wd('s5', 'king'), 27: wd('s5', 'then'), 31: wd('s6', 'turned'), 34: after('s6') }],
  a5: ['s5', { 0: wd('s5', 'medusa') - 0.3, 6: wd('s5', 'head'), 9: wd('s5', 'bag'), 10: after('s5') }],
  b13: ['u2', { 0: T.u2[0], 7: wd('u2', 'walked'), 15: wd('u2', 'pan'), 16: wd('u2', 'one'), 18: wd('u2', 'two'), 20: wd('u2', 'and'), 25: wd('u2', 'somebody'), 27: wd('u2', 'back') }],
  c2: ['v1', { 0: T.v1[0], 3: wd('v1', 'everybody'), 4: wd('v1', "i'm"), 10: wd('v1', 'her'), 11: T.v2[0], 12: T.v4[0] }],
  c6: ['v5', { 0: T.v5[0], 3: wd('v5', 'door'), 8: wd('v5', 'and'), 11: wd('v5', 'swords'), 12: after('v5') }],
  c9: ['w5', { 0: T.w5[0], 8: T.w5[0] + 0.4, 13: wd('w5', 'feel'), 18: T.w6[0] + 0.5, 28: after('w6') }],
  c12: ['w7', { 0: T.w7[0] - 6, 4: T.w7[0] - 2, 16: T.w7[0] + 0.3, 26: wd('w7', 'gave') - 0.3, 32: after('w7') }],
  c15: ['w9', { 0: T.w9[0], 2: wd('w9', 'put'), 9: wd('w9', 'cheek'), 13: wd('w11', 'crack') }],
  d8: ['x1', { 0: T.x1[0], 11: wd('x1', 'up'), 12: wd('x1', 'and'), 24: wd('x1', 'sword') }],
  d8b: ['x1', { 0: T.x1[0], 8: wd('x1', 'and') + 0.2, 12: wd('x1', 'this'), 18: wd('x1', 'sword'), 19: wd('x1', 'everybody'), 21: wd('x1', 'soup') }],
  a8b: ['s6', { 11: T.s6[0], 15: T.s6[0] + 0.25, 18: wd('s6', 'opened'), 22: wd('s6', 'bag') }],
};
const spread = (m, n) => { const k = Object.keys(m).map(Number).sort((a, b) => a - b); if (n <= k[0]) return m[k[0]] + (n - k[0]) * 0.3; for (let i = 1; i < k.length; i++) if (n <= k[i]) return lerp(m[k[i - 1]], m[k[i]], (n - k[i - 1]) / (k[i] - k[i - 1])); const e = k[k.length - 1]; return m[e] + (n - e) * 0.3; };
const last = (m) => Math.max(...Object.keys(m).map(Number)), AT = (id) => { const a = ALIAS[id]; if (!a) return null; const m = a[1], v = Object.values(m); return [spread(m, 0), Math.max(...v) - spread(m, 0)]; };
const NW = { d1: 47, d2: 31, o4: 33, o5: 19, d5: 41, a4: 35, a5: 11, a8b: 25, b13: 28, c2: 13, c6: 13, c9: 29, c12: 33, c15: 14, d8: 25, d8b: 22 };
const K0 = { stoneBoots: 1, finnAway: 1, lip, L, T: new Proxy(T, { get: (o, id) => o[id] ?? AT(id) ?? [FAR, 1] }), word: (id, n) => WT[id] ? word(id, n) : ALIAS[id] ? spread(ALIAS[id][1], n < 0 ? NW[id] + n : n) : FAR + n, after: (id) => T[id] ? after(id) : ALIAS[id] ? AT(id)[0] + AT(id)[1] : FAR + 99 };
const OLD = new Map(); for (const f of [V0.act0, V1.act1, V2.act2, V3.act3, V4.act4]) for (const s of f(K0)) if (!OLD.has(s.name)) OLD.set(s.name, s);
const S = [];
function old(name, { t0, set, cam, name: nm, wrap } = {}) { const s = OLD.get(name); if (!s) throw new Error('no old shot ' + name); const at = t0 ?? s.t0; if (at > FAR - 1) throw new Error('old shot without a time: ' + name); S.push({ t0: at, set: set ?? s.set, name: nm ?? name, cam, run: (st, t, k, c, u) => { if (cam) CAM.o = () => {}; try { return wrap ? wrap(s.run, st, t, k, c, u) : s.run(st, t, k, c, u); } finally { CAM.o = null; } } }); }

const K = { T, wd, word, after, lip, L, S, old, DUR: DURATION };
act0(K); act1(K); act2(K); act3(K); act4(K);
export const SHOTS = S;
{ const G = { aces: 0, split: 0.25, contrast: 1.07, sat: 1.14, vignette: 0.16, grain: 0.012, bloom: 0.16, thresh: 0.92, bars: 0, aberr: 0.0004 };
  SHOTS.sort((a, b) => a.t0 - b.t0); SHOTS.forEach((s, i) => { s.t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DURATION; const run = s.run; s.run = (w, t, k, cam) => { const st = w[s.set], u = t - s.t0; if (s.cam) s.cam(cam, t, k, u, st); st.tick(t, cam); return { ...G, ...(run(st, t, k, cam, u) || {}) }; }; }); }

// captions: 2-6 words at the bottom, the stone words in yellow
const HOT = /^(stone|patches|present|statue|statues|medusa|medusa's|gorgon|sister|sisters|sunset|reflection|eyes|swords|sword|soup|monster|guard|snakes|serifos|legend|clue|crack)[.,!?]*$/i;
const CAPS = []; for (const id in WT) { let c = []; const push = () => { if (c.length) CAPS.push({ t0: c[0][1], t1: c[c.length - 1][2], w: c.map((x) => x[0]) }); c = []; }; for (const w of WT[id]) { c.push(w); if (/[.!?]$/.test(w[0]) || (/,$/.test(w[0]) && c.length > 2) || c.length >= 6) push(); } push(); }
CAPS.sort((a, b) => a.t0 - b.t0); CAPS.forEach((c, i) => { const n = CAPS[i + 1]; c.t1 = Math.min(c.t1 + 0.35, n ? n.t0 : 1e9); });
const meas = document.createElement('canvas').getContext('2d');
export function overlay(t) { const c = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!c) return []; const size = 50, k = clamp((t - c.t0) / 0.1), y = 0.935, out = []; meas.font = `${size}px Luckiest`; const sp = 15, W = c.w.map((w) => meas.measureText(w).width + w.length * 1.5); let x = 960 - (W.reduce((a, b) => a + b, 0) + sp * (W.length - 1)) / 2; c.w.forEach((w, i) => { out.push({ block: 1, text: w, font: 'Luckiest', size, x: x / 1920, y: y + (1 - k) * 0.008, color: HOT.test(w) ? '#ffec82' : '#ffffff', edge: 0.17, track: 1.5, alpha: 0.35 + 0.65 * k, shadow: 0.35 }); x += W[i] + sp; }); return out; }
