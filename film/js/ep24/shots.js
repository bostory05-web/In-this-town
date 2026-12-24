// Ep24 IF HALDOR STOPS TALKING, WE DIE: the shot list, cut to the voice timeline (timing.js)
import { clamp, lerp, smooth } from '../util.js';
import { DURATION as D0, WHO, T, WT, LIP } from './timing.js';
import { lazy } from '../ink/play.js';
import { SETS } from './sets.js';
import { captions } from './caps.js';
import { looks } from './look.js';
import { ACTS } from './acts.js';

const LOOKS = new URLSearchParams(location.search).get('look');
export const DURATION = LOOKS ? 120 : D0, MSAA = 4;
const B = SETS;
export const NEAR = Object.fromEntries(Object.keys(B).map((k) => [k, 0.1]));
export const buildWorld = () => lazy(B, 3);

export function lip(id, t) { for (const q in LIP) { if (WHO[q] !== id) continue; const [a, d] = T[q]; if (t < a - 0.25 || t > a + d + 0.55) continue; const L = LIP[q], at = (A, u) => { const x = clamp(u * 24, 0, A.length - 1), i = Math.floor(x); return lerp(A[i], A[Math.min(A.length - 1, i + 1)], x - i); }; const u = t - a + 1 / 24, on = t >= a - 0.05 && t <= a + d + 0.1, g = smooth(a - 0.25, a + 0.15, t) * (1 - smooth(a + d - 0.05, a + d + 0.55, t)); let e = 0; for (let j = -4; j <= 4; j++) e += at(L.m, u + j * 0.05); return { m: on ? at(L.m, u) : 0, r: on ? at(L.r, u) : 0, e: on ? clamp(e / 9 * 1.5 - 0.25) : 0, g, on: on ? 1 : 0 }; } return null; }
const nrm = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, '');
// when a word of a line starts: wd('a5', 'door') or wd('a5', 'tiny', 2)
export function wd(id, w, n = 0) { let c = 0; for (const q of WT[id]) if ((nrm(q[0]) === w || nrm(q[0]) === w + "'s") && c++ === n) return q[1]; throw new Error(`no word ${w} #${n} in ${id}`); }
const word = (id, n) => { const w = WT[id]; return w[clamp(n < 0 ? w.length + n : n, 0, w.length - 1)][1]; }, after = (id) => T[id][0] + T[id][1];

const S = [], K = { T, wd, word, after, lip, S, DUR: DURATION };
if (LOOKS) looks(K); else { for (const f of ACTS) f(K); if (!S.length) looks(K); }
export const SHOTS = S;
window.EV = Object.fromEntries(Object.entries(K).filter(([k, v]) => k !== 'S' && k !== 'T' && k !== 'WT' && (typeof v === 'number' || (Array.isArray(v) && v.every((q) => typeof q === 'number' || Array.isArray(q))))));
{ const G = { aces: 0, split: 0.18, contrast: 1.06, sat: 1.16, vignette: 0.16, grain: 0.012, bloom: 0.24, thresh: 0.88, bars: 0, aberr: 0.0004 };
  SHOTS.sort((a, b) => a.t0 - b.t0); SHOTS.forEach((s, i) => { s.t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DURATION; const run = s.run; s.run = (w, t, k, cam) => { const st = w[s.set], u = t - s.t0; if (s.cam) s.cam(cam, t, k, u, st);
    // the near plane goes with what is close, so far things keep their depth apart (no flicker)
    const near = (n) => { if (Math.abs(cam.near - n) > 1e-4) { cam.near = n; cam.updateProjectionMatrix(); } }; if (s.near) near(typeof s.near === 'function' ? s.near(k, u) : s.near); else if (st.ship && !st.cityOn) { const p = cam.position, o = Math.max(Math.abs(p.z) - 5, p.x - 24, -19 - p.x, p.y - 17, -5 - p.y); near(clamp(o * 0.25, 0.1, 1)); } else if (st.cityOn) near(clamp(st.nearK ?? 0.4, 0.1, 6));
    st.t = t; st.cam = cam; st.tick(t, cam); st.keep = 0; st.lean = 0; if (st.G) { st.G.rotation.set(0, 0, 0); st.G.position.set(0, 0, 0); } const r = run(st, t, k, cam, u) || {}; if (st.setSky) st.setSky(t, cam); if (st.last) st.last(t, cam); if (st.hideSides) st.hideSides(cam); for (const f of st.late ?? []) f(t); return { ...G, ...r }; }; }); }

// captions: big, one thought at a time, the words that matter in yellow
const HOT = /^(genie|jar|story|stories|legend|legends|never|haldor|haldor's|haldors|talk|talking|die|end|ends|sun|sunrise|handsome|carpet|thieves|thief|forty|gold|golden|bird|egg|diamonds|snakes|snake|tiger|chicken|voice|sesame|potato|camel|wings|cake|door|treasure|wish|wishes|moon|mother|elephants|jar's|open|king|stopped|disappearing|gone|ham|meat|legs)[.,!?"]*$/i;
const CAPS = LOOKS ? [] : captions(WT); window.CAPS = CAPS;
for (const c of CAPS) { const cut = SHOTS.find((q) => q.t0 >= c.e - 0.06 && q.t0 < c.t1); if (cut) c.t1 = cut.t0; }  // the words are said: the caption goes with the picture
const meas = document.createElement('canvas').getContext('2d');
export function overlay(t) { const c = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!c) return []; const size = 68, k = clamp((t - c.t0) / 0.1), y = 0.918, out = []; meas.font = `${size}px Luckiest`; const sp = 20, W = c.w.map((w) => meas.measureText(w).width + w.length * 2); let x = 960 - (W.reduce((a, b) => a + b, 0) + sp * (W.length - 1)) / 2; c.w.forEach((w, i) => { out.push({ block: 1, text: w, font: 'Luckiest', size, x: x / 1920, y: y + (1 - k) * 0.008, color: HOT.test(w) ? '#ffec82' : '#ffffff', edge: 0.17, track: 2, alpha: 0.35 + 0.65 * k, shadow: 0.35 }); x += W[i] + sp; }); return out; }
