// Ep22 WE BOARDED THE FLYING DUTCHMAN: the shot list, cut to the voice timeline (timing.js)
import { clamp, lerp, smooth } from '../util.js';
import { DURATION as D0, WHO, T, WT, LIP } from './timing.js';
import { lazy } from '../ink/play.js';
import { shipStage, seaStage } from './ship3.js';
import * as BL from './below3.js';
import * as PS from './past.js';
import { captions } from './caps.js';
import { looks } from './look.js';
import { clockOf } from './kit.js';
import { act0 } from './act0.js';
import { act1 } from './act1.js';
import { act2 } from './act2.js';
import { act3 } from './act3.js';
import { act4 } from './act4.js';
import { act5 } from './act5.js';
import { act6 } from './act6.js';

const LOOKS = new URLSearchParams(location.search).get('look');
export const DURATION = LOOKS ? 80 : D0, MSAA = 4;
const B = { sea: () => shipStage({ mood: 'sea' }), night: () => shipStage({ mood: 'night', tow: 1 }), blue: () => shipStage({ mood: 'blue' }), violet: () => shipStage({ mood: 'violet', tops: 0 }), storm: () => shipStage({ mood: 'storm' }), dawn: () => shipStage({ mood: 'dawn', tow: 1 }), past: () => shipStage({ mood: 'storm', look: 'alive' }), bac: () => shipStage({ mood: 'night', look: 'alive' }), bacD: () => shipStage({ mood: 'dawn', look: 'alive' }), mir: () => seaStage('dawn'), deep: PS.deepStage, map: PS.mapStage, cape: PS.capeStage, hold: BL.hold, slide: BL.slide, bunks: BL.bunks, cabin: () => BL.cabin({}), kes: () => shipStage({ mood: 'sea', look: 'kestrel' }), kesD: () => shipStage({ mood: 'dawn', look: 'kestrel' }) };
export const NEAR = Object.fromEntries(Object.keys(B).map((k) => [k, 0.1]));
export const buildWorld = () => lazy(B, 3);

export function lip(id, t) { for (const q in LIP) { if (WHO[q] !== id) continue; const [a, d] = T[q]; if (t < a - 0.25 || t > a + d + 0.55) continue; const L = LIP[q], at = (A, u) => { const x = clamp(u * 24, 0, A.length - 1), i = Math.floor(x); return lerp(A[i], A[Math.min(A.length - 1, i + 1)], x - i); }; const u = t - a + 1 / 24, on = t >= a - 0.05 && t <= a + d + 0.1, g = smooth(a - 0.25, a + 0.15, t) * (1 - smooth(a + d - 0.05, a + d + 0.55, t)); let e = 0; for (let j = -4; j <= 4; j++) e += at(L.m, u + j * 0.05); return { m: on ? at(L.m, u) : 0, r: on ? at(L.r, u) : 0, e: on ? clamp(e / 9 * 1.5 - 0.25) : 0, g, on: on ? 1 : 0 }; } return null; }
const nrm = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, '');
// when a word of a line starts: wd('a5', 'door') or wd('a5', 'tiny', 2)
export function wd(id, w, n = 0) { let c = 0; for (const q of WT[id]) if ((nrm(q[0]) === w || nrm(q[0]) === w + "'s") && c++ === n) return q[1]; throw new Error(`no word ${w} #${n} in ${id}`); }
const word = (id, n) => { const w = WT[id]; return w[clamp(n < 0 ? w.length + n : n, 0, w.length - 1)][1]; }, after = (id) => T[id][0] + T[id][1];

const S = [], K = { T, wd, word, after, lip, S, DUR: DURATION }; K.gh = clockOf(K);
if (LOOKS) looks(K); else { act0(K); act1(K); act2(K); act3(K); act4(K); act5(K); act6(K); }
export const SHOTS = S;
window.EV = Object.fromEntries(Object.entries(K).filter(([k, v]) => k !== 'S' && k !== 'T' && k !== 'WT' && (typeof v === 'number' || (Array.isArray(v) && v.every((q) => typeof q === 'number' || Array.isArray(q))))));
{ const G = { aces: 0, split: 0.22, contrast: 1.06, sat: 1.14, vignette: 0.2, grain: 0.012, bloom: 0.24, thresh: 0.86, bars: 0, aberr: 0.0004 };
  SHOTS.sort((a, b) => a.t0 - b.t0); SHOTS.forEach((s, i) => { s.t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DURATION; const run = s.run; s.run = (w, t, k, cam) => { const st = w[s.set], u = t - s.t0; if (s.cam) s.cam(cam, t, k, u, st); if (st.ship) { const p = cam.position, o = Math.max(Math.abs(p.z) - 5, p.x - 24, -19 - p.x, p.y - 17, -5 - p.y), n = clamp(o * 0.25, 0.1, 1); if (Math.abs(cam.near - n) > 1e-4) { cam.near = n; cam.updateProjectionMatrix(); } } st.t = t; st.cam = cam; st.tick(t, cam); st.keep = 0; st.lean = 0; if (st.U.uDis) st.U.uDis.value.w = 0; if (st.G) { st.G.rotation.set(0, 0, 0); st.G.position.set(0, 0, 0); } const r = run(st, t, k, cam, u) || {}; if (st.hideSides) st.hideSides(cam); for (const f of st.late ?? []) f(t); if (st.setSky) st.setSky(t, cam); return { ...G, ...r }; }; }); }

// captions: big, one thought at a time, the ghost words in yellow
const HOT = /^(dead|letter|letters|flying|dutchman|sunrise|legend|legends|haldor|ladder|kestrel|ghosts|storm|storms|cape|finn|sea|cannon|hammock|name|captain|sword|light|atlantis|dust|sun|mast|cabin|boy|princes|king|1881|fata|morgana|daughter|home|v|slide|hurry)[.,!?"]*$/i;
const CAPS = LOOKS ? [] : captions(WT); window.CAPS = CAPS;
for (const c of CAPS) { const cut = SHOTS.find((q) => q.t0 >= c.e - 0.06 && q.t0 < c.t1); if (cut) c.t1 = cut.t0; }  // the words are said: the caption goes with the picture
const meas = document.createElement('canvas').getContext('2d');
export function overlay(t) { const c = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!c) return []; const size = 68, k = clamp((t - c.t0) / 0.1), y = 0.918, out = []; meas.font = `${size}px Luckiest`; const sp = 20, W = c.w.map((w) => meas.measureText(w).width + w.length * 2); let x = 960 - (W.reduce((a, b) => a + b, 0) + sp * (W.length - 1)) / 2; c.w.forEach((w, i) => { out.push({ block: 1, text: w, font: 'Luckiest', size, x: x / 1920, y: y + (1 - k) * 0.008, color: HOT.test(w) ? '#ffec82' : '#ffffff', edge: 0.17, track: 2, alpha: 0.35 + 0.65 * k, shadow: 0.35 }); x += W[i] + sp; }); return out; }
