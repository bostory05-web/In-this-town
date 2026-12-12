// LOST LEGENDS — IShowSpeed's cartoon on the Kestrel (an unofficial fan parody): a look test (two photos) and the two
// voice auditions as talking close-ups, before he is in an episode.
//   EP=speed W=1920 H=1080 STILLS=photo node render/render.mjs stills 1 3
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';
import { DECK } from '../ep7/ship.js';
import { A, G, sea, camS, shade } from '../ep7/shots.js';
import { toon } from '../toon.js';
import { LIP } from './timing.js';

// 0-4 s: the two photos; then each voice test (VOICE 1, VOICE 2) as a talking close-up, mouth from the take
export const VSTART = { A: 4, B: 10 };
export const DURATION = 16;
export const NEAR = { sea: 0.05 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let C = null;
const IDS = ['speed', 'captain', 'bosun', 'finn', 'ruth'];
export async function buildWorld() {
  const S = buildSea();
  C = Object.fromEntries(IDS.map((id) => [id, toon(id, 900)]));
  for (const c of Object.values(C)) S.ship.group.add(c.group);
  return { sea: S };
}
const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.06, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const place = (id, x, z, o) => { const c = C[id]; c.group.visible = true; c.group.position.set(x, DECK, z); c.pose(o); };
const faceAll = (cam) => { for (const c of Object.values(C)) if (c.group.visible) c.face(cam); };
const hide = () => { for (const c of Object.values(C)) c.group.visible = false; };

const SHOTS_ = [
  { name: 'he celebrates on the deck', run: (W, t, k, cam) => { // both arms up, a big grin, shouting
    const S = sea(W, t, A.day, { roll: 0.6 }); hide();
    place('speed', 2.95, -0.45, { t, look: -0.1, mouth: 0.75, smile: 0.9, brows: 'shock', armL: [-2.7, 0.3], armR: [2.7, -0.3] });
    camS(S, cam, V(2.85, DECK + 0.7, 2.6), V(2.85, DECK + 1.05, -0.45), 46); shade(S, V(2.95, 2, -0.45), 8); faceAll(cam); return GR(); } },
  { name: 'he barks, the crew stares', run: (W, t, k, cam) => { // he barks at the sea; the crew does not know what to do
    const S = sea(W, t, A.day, { roll: 0.6 }); hide();
    place('speed', 1.35, -0.42, { t, mouth: 1, shout: 1, look: -0.3, brows: 'angry', armL: { reach: [-0.3, 0.62] }, armR: { reach: [0.3, 0.62] } });
    place('captain', 2.35, -0.55, { t, look: -0.5, brows: 'worried', mouth: 0.25, round: 1, armL: [-0.3, 0.2], armR: [0.25, -0.15] });
    place('finn', 2.78, -0.2, { t, look: -0.6, brows: 'shock', smile: 0.8, mouth: 0.55, armL: [-0.25, 0.15], armR: [0.3, -0.1] });
    place('bosun', 3.2, -0.36, { t, look: -0.55, brows: 'worried', wide: 1, mouth: 0.0, smile: -0.4, armL: [-0.3, 0.1], armR: [0.3, -0.1] });
    place('ruth', 3.9, -0.5, { t, look: -0.6, brows: 'tired', smile: 0.3, mouth: 0.0, armL: { reach: [-0.3, 0.62] }, armR: { reach: [0.3, 0.62] } });
    camS(S, cam, V(2.95, DECK + 1.2, 3.25), V(2.6, DECK + 0.95, -0.45), 43); shade(S, V(2.3, 2, -0.45), 8); faceAll(cam); return GR(); } },
];
const mouthAt = (tag, t) => { const L = LIP[tag]; if (!L) return 0; const f = (t - VSTART[tag] - 0.3) * 24; if (f < 0 || f >= L.length - 1) return 0;
  const i = Math.floor(f), k = f - i; return L[i] * (1 - k) + L[i + 1] * k; };
const talk = (tag) => (W, t, k, cam) => { // he talks to camera with a big grin, one hand gesturing on the words
  const S = sea(W, t, A.day, { roll: 0.6 }); hide(); const m = mouthAt(tag, t);
  place('speed', 2.4, -0.45, { t, mouth: m, smile: 0.7, brows: 'shock', headY: 0.01 * m, tilt: 0.03 * Math.sin(t * 2.1), armL: [-0.15, 0.05], armR: [1.0 + 0.25 * m, 0.4] });
  camS(S, cam, V(2.4, DECK + 1.25, 1.75 - 0.15 * k), V(2.4, DECK + 1.3, -0.45), 34); shade(S, V(2.4, 2, -0.45), 8); faceAll(cam); return GR(); };
export const SHOTS = [...SHOTS_.map((s, i) => ({ t0: i * 2, t1: i * 2 + 2, name: s.name, set: 'sea', run: s.run })),
  { t0: VSTART.A, t1: VSTART.B, name: 'voice 1', set: 'sea', run: talk('A') }, { t0: VSTART.B, t1: DURATION, name: 'voice 2', set: 'sea', run: talk('B') }];
export function overlay() { return []; }
