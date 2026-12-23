// Ep21 WE GOT LOST IN THE MINOTAUR'S MAZE: the shot list, cut to the voice timeline (timing.js)
import { clamp, lerp, smooth } from '../util.js';
import { DURATION as D0, WHO, T, WT, LIP } from './timing.js';
import { lazy } from '../ink/play.js';
import { maze3, coil3, palace3 } from './maze3.js';
import * as R from './rooms3.js';
import * as O from './out3.js';
import { looks } from './look.js';
import { act0 } from './act0.js';
import { act1 } from './act1.js';
import { act2 } from './act2.js';
import { act3 } from './act3.js';
import { act4 } from './act4.js';
import { act5 } from './act5.js';
import { act6 } from './act6.js';

const LOOKS = new URLSearchParams(location.search).get('look');
export const DURATION = LOOKS ? 60 : D0, MSAA = 4;
const B = { maze: () => maze3(), mazeG: () => maze3({ mood: 'green' }), coil: () => coil3(), palace: palace3, hall: R.hall, store: R.store, dolph: R.dolphins, doors: R.doors, throne: R.throne, stars: R.stars, stairs: R.stairs, hill: O.hill, wall0: () => O.wall({ bg: 0 }), wall1: () => O.wall({ bg: 1 }), wall2: () => O.wall({ bg: 2 }), wall3: () => O.wall({ bg: 3 }), bed: O.bed26 };
export const NEAR = Object.fromEntries(Object.keys(B).map((k) => [k, 0.1]));
export const buildWorld = () => lazy(B, 3);

export function lip(id, t) { for (const q in LIP) { if (WHO[q] !== id) continue; const [a, d] = T[q]; if (t < a - 0.25 || t > a + d + 0.55) continue; const L = LIP[q], at = (A, u) => { const x = clamp(u * 24, 0, A.length - 1), i = Math.floor(x); return lerp(A[i], A[Math.min(A.length - 1, i + 1)], x - i); }; const u = t - a + 1 / 24, on = t >= a - 0.05 && t <= a + d + 0.1, g = smooth(a - 0.25, a + 0.15, t) * (1 - smooth(a + d - 0.05, a + d + 0.55, t)); let e = 0; for (let j = -4; j <= 4; j++) e += at(L.m, u + j * 0.05); return { m: on ? at(L.m, u) : 0, r: on ? at(L.r, u) : 0, e: on ? clamp(e / 9 * 1.5 - 0.25) : 0, g, on: on ? 1 : 0 }; } return null; }
const nrm = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, '');
// when a word of a line starts: wd('a5', 'door') or wd('a5', 'tiny', 2)
export function wd(id, w, n = 0) { let c = 0; for (const q of WT[id]) if ((nrm(q[0]) === w || nrm(q[0]) === w + "'s") && c++ === n) return q[1]; throw new Error(`no word ${w} #${n} in ${id}`); }
const word = (id, n) => { const w = WT[id]; return w[clamp(n < 0 ? w.length + n : n, 0, w.length - 1)][1]; }, after = (id) => T[id][0] + T[id][1];

const S = [], K = { T, wd, word, after, lip, S, DUR: DURATION };
if (LOOKS) looks(K); else { act0(K); act1(K); act2(K); act3(K); act4(K); act5(K); act6(K); }
export const SHOTS = S;
window.EV = Object.fromEntries(Object.entries(K).filter(([k, v]) => k !== 'S' && k !== 'T' && k !== 'WT' && (typeof v === 'number' || (Array.isArray(v) && v.every((q) => typeof q === 'number' || Array.isArray(q))))));
{ const G = { aces: 0, split: 0.22, contrast: 1.06, sat: 1.12, vignette: 0.2, grain: 0.012, bloom: 0.2, thresh: 0.88, bars: 0, aberr: 0.0004 };
  SHOTS.sort((a, b) => a.t0 - b.t0); SHOTS.forEach((s, i) => { s.t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DURATION; const run = s.run; s.run = (w, t, k, cam) => { const st = w[s.set], u = t - s.t0; if (s.cam) s.cam(cam, t, k, u, st); st.t = t; st.cam = cam; st.tick(t, cam); return { ...G, ...(run(st, t, k, cam, u) || {}) }; }; }); }

// captions: 2-6 words at the bottom, the maze words in yellow
const HOT = /^(string|strings|maze|labyrinth|minotaur|horns|horn|goat|goat's|bull|bull's|monster|monsters|stars|star|asterion|honey|toilet|toilets|throne|door|knossos|crete|minos|bed|coin|path|1926|earthquake|legend|haldor|jar|jars|middle|yarn|house|palace)[.,!?"]*$/i;
const CAPS = []; if (!LOOKS) for (const id in WT) { let c = []; const push = () => { if (c.length) CAPS.push({ t0: c[0][1], t1: c[c.length - 1][2], w: c.map((x) => x[0]) }); c = []; }; for (const w of WT[id]) { c.push(w); if (/[.!?]$/.test(w[0]) || (/,$/.test(w[0]) && c.length > 2) || c.length >= 6) push(); } push(); }
CAPS.sort((a, b) => a.t0 - b.t0); CAPS.forEach((c, i) => { const n = CAPS[i + 1]; c.t1 = Math.min(c.t1 + 0.35, n ? n.t0 : 1e9); });
const meas = document.createElement('canvas').getContext('2d');
export function overlay(t) { const c = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!c) return []; const size = 50, k = clamp((t - c.t0) / 0.1), y = 0.935, out = []; meas.font = `${size}px Luckiest`; const sp = 15, W = c.w.map((w) => meas.measureText(w).width + w.length * 1.5); let x = 960 - (W.reduce((a, b) => a + b, 0) + sp * (W.length - 1)) / 2; c.w.forEach((w, i) => { out.push({ block: 1, text: w, font: 'Luckiest', size, x: x / 1920, y: y + (1 - k) * 0.008, color: HOT.test(w) ? '#ffec82' : '#ffffff', edge: 0.17, track: 1.5, alpha: 0.35 + 0.65 * k, shadow: 0.35 }); x += W[i] + sp; }); return out; }
