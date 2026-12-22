// Ep19 EL DORADO: the shot list, cut to the voice timeline (timing.js)
import { clamp, lerp, noise1, smooth } from '../util.js';
import { DURATION as D0, WHO, T, WT, LIP } from './timing.js';
import { lazy, actor, shoot, ez, span } from '../ink/play.js';
import * as S1 from './sets1.js';
import * as S2 from './sets2.js';
import * as S3 from './sets3.js';
import { act0 } from './act0.js';
import { act1 } from './act1.js';
import { act2 } from './act2.js';
import { act3 } from './act3.js';
import { act4 } from './act4.js';

export const DURATION = D0, MSAA = 0;
const B = { river: () => S1.river(), riverE: () => S1.river({ evening: true }), edge: S1.edge, falls: S1.falls, jungle: () => S1.jungle(), rain: () => S1.jungle({ mood: 'rain', seed: 40 }), night: () => S1.jungle({ mood: 'night', seed: 80 }),
  lip: S2.lip, dawn: () => S2.lake({ mood: 'dawn' }), lake: () => S2.lake({ mood: 'day' }), dark: S2.dark, eve: () => S2.lake({ mood: 'eve' }), low: () => S2.lake({ level: 2.2 }), tavern: S3.tavern, cave: () => S3.cave({ carve: false }), carve: () => S3.cave({ mouth: false }), tomb: () => S3.cave({ mouth: false, carve: false, warm: true, seed: 6 }), tunnel: S3.tunnel, high: S3.high, village: () => S3.high({ village: true, seed: 8 }), cut: S3.cut, mudw: () => S3.mud(), mudd: () => S3.mud({ dry: true }), under: S3.under, port: S3.port, mapdesk: S3.mapdesk, sea: S3.sea, tower: S3.tower, museum: S3.museum, aerial: S3.aerial };
export const NEAR = Object.fromEntries(Object.keys(B).map((k) => [k, 0.1]));
export const buildWorld = () => lazy(B, 3);

// the mouth of whoever speaks now: m open, r round, e = a slow accent on the loud words
export function lip(id, t) { for (const q in LIP) { if (WHO[q] !== id) continue; const [a, d] = T[q]; if (t < a - 0.25 || t > a + d + 0.55) continue; const L = LIP[q], at = (A, u) => { const x = clamp(u * 24, 0, A.length - 1), i = Math.floor(x); return lerp(A[i], A[Math.min(A.length - 1, i + 1)], x - i); }; const u = t - a + 1 / 24, on = t >= a - 0.05 && t <= a + d + 0.1, g = smooth(a - 0.25, a + 0.15, t) * (1 - smooth(a + d - 0.05, a + d + 0.55, t)); let e = 0; for (let j = -4; j <= 4; j++) e += at(L.m, u + j * 0.05); return { m: on ? at(L.m, u) : 0, r: on ? at(L.r, u) : 0, e: on ? clamp(e / 9 * 1.5 - 0.25) : 0, g, on: on ? 1 : 0 }; } return null; }
export const word = (id, n) => { const w = WT[id]; return w[clamp(n < 0 ? w.length + n : n, 0, w.length - 1)][1]; }; // when the n-th word of a line starts
export const after = (id) => T[id][0] + T[id][1];

const K = { T, word, after, lip }, DBG = new URLSearchParams(location.search).get('dbg');
// ?dbg=falls,jungle: look at bare sets, one a second (camera c=x,y,z,lx,ly,lz,fov)
const dbg = () => { const c = (new URLSearchParams(location.search).get('c') || '0,1.7,7,0,1.7,0,38').split(',').map(Number); return DBG.split(',').map((n, i) => ({ t0: i, set: n, name: n, run: (st, t, k, cam) => { shoot(cam, { p: c.slice(0, 3), l: c.slice(3, 6), f: c[6] }, null, 0, { t }); } })); };
export const SHOTS = DBG ? dbg() : [...act0(K), ...act1(K), ...act2(K), ...act3(K), ...act4(K)];
{ // one shot runs straight into the next; every shot gets the drawn look's grade
  const G = { aces: 0, split: 0.25, contrast: 1.07, sat: 1.14, vignette: 0.16, grain: 0.012, bloom: 0.16, thresh: 0.92, bars: 0, aberr: 0.0004 };
  SHOTS.sort((a, b) => a.t0 - b.t0); SHOTS.forEach((s, i) => { s.t1 = i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DURATION; const run = s.run; s.run = (w, t, k, cam) => { const st = w[s.set]; st.tick(t, cam); return { ...G, ...(run(st, t, k, cam, t - s.t0) || {}) }; }; }); }

// captions: 2-6 words at the bottom, the gold words in yellow
const HOT = /^(gold|golden|dorado|waterfall!?|king|hand|city|lake|lasers|floats|cheats|raft|empire)[.,!?]*$/i;
const CAPS = []; for (const id in WT) { let c = []; const push = () => { if (c.length) CAPS.push({ t0: c[0][1], t1: c[c.length - 1][2], w: c.map((x) => x[0]) }); c = []; }; for (const w of WT[id]) { c.push(w); if (/[.!?]$/.test(w[0]) || (/,$/.test(w[0]) && c.length > 2) || c.length >= 6) push(); } push(); }
CAPS.sort((a, b) => a.t0 - b.t0); CAPS.forEach((c, i) => { const n = CAPS[i + 1]; c.t1 = Math.min(c.t1 + 0.35, n ? n.t0 : 1e9); });
const meas = document.createElement('canvas').getContext('2d');
export function overlay(t) { const c = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!c) return []; const size = 50, k = clamp((t - c.t0) / 0.1), y = 0.935, out = []; meas.font = `${size}px Luckiest`; const sp = 15, W = c.w.map((w) => meas.measureText(w).width + w.length * 1.5); let x = 960 - (W.reduce((a, b) => a + b, 0) + sp * (W.length - 1)) / 2; c.w.forEach((w, i) => { out.push({ block: 1, text: w, font: 'Luckiest', size, x: x / 1920, y: y + (1 - k) * 0.008, color: HOT.test(w) ? '#ffec82' : '#ffffff', edge: 0.17, track: 1.5, alpha: 0.35 + 0.65 * k, shadow: 0.35 }); x += W[i] + sp; }); return out; }
