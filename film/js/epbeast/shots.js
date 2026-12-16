// LOST LEGENDS — MrBeast's cartoon on the Kestrel (an unofficial fan parody): a look test (two photos) and the two
// voice auditions as talking close-ups, before he is in an episode.
//   EP=beast W=1920 H=1080 STILLS=photo node render/render.mjs stills 1 3
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';
import { DECK } from '../ep7/ship.js';
import { A, G, sea, camS, shade } from '../ep7/shots.js';
import { toon } from '../toon.js';
import { buildGoldChest } from '../ep14/props.js';
import { LIP } from './timing.js';

// 0-4 s: the two photos; then each voice test (VOICE 1, VOICE 2) as a talking close-up, mouth from the take
export const VSTART = { A: 4, B: 10 };
export const DURATION = 16;
export const NEAR = { sea: 0.05 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let C = null, CH = null;
const IDS = ['beast', 'captain', 'bosun', 'finn', 'ruth'];
export async function buildWorld() {
  const S = buildSea();
  C = Object.fromEntries(IDS.map((id) => [id, toon(id, 900)]));
  for (const c of Object.values(C)) S.ship.group.add(c.group);
  CH = buildGoldChest(1.35); S.ship.group.add(CH.group);
  return { sea: S };
}
const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.06, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const place = (id, x, z, o) => { const c = C[id]; c.group.visible = true; c.group.position.set(x, DECK, z); c.pose(o); };
const chest = (x, z, ry = 0, open = 1) => { CH.group.visible = true; CH.group.position.set(x, DECK, z); CH.group.rotation.y = ry; CH.open(open); };
const faceAll = (cam) => { for (const c of Object.values(C)) if (c.group.visible) c.face(cam); };
const hide = () => { for (const c of Object.values(C)) c.group.visible = false; CH.group.visible = false; };

const SHOTS_ = [
  { name: 'he shows off his chest of gold', run: (W, t, k, cam) => { // one arm out to the open chest, a huge grin
    const S = sea(W, t, A.day, { roll: 0.6 }); hide();
    chest(1.85, 0.3, 0.5);
    place('beast', 2.85, -0.45, { t, look: -0.25, mouth: 0.7, smile: 1, brows: 'shock', armL: [-1.25, -0.35], armR: [2.5, -0.25] });
    camS(S, cam, V(2.45, DECK + 1.4, 3.3), V(2.3, DECK + 0.9, -0.3), 44); shade(S, V(2.4, 2, -0.3), 8); faceAll(cam); return GR(); } },
  { name: 'the crew sees the gold', run: (W, t, k, cam) => { // he presents the chest; the crew crowds round it, amazed
    const S = sea(W, t, A.day, { roll: 0.6 }); hide();
    chest(2.45, 0.55, 0, 1.3);
    place('beast', 1.45, -0.2, { t, look: 0.4, mouth: 0.65, smile: 1, brows: 'shock', armL: [-0.3, 0.15], armR: [1.3, 0.3] });
    place('captain', 2.0, -0.78, { t, look: 0.0, brows: 'shock', mouth: 0.45, round: 1, armL: [-0.3, 0.2], armR: [0.25, -0.15] });
    place('finn', 2.45, -0.38, { t, look: 0.1, brows: 'shock', smile: 0.9, mouth: 0.7, armL: [-2.6, 0.3], armR: [2.6, -0.3] });
    place('ruth', 2.95, -0.86, { t, look: -0.2, brows: 'shock', smile: 0.6, mouth: 0.4, armL: [-0.35, 0.2], armR: [0.3, -0.1] });
    place('bosun', 3.4, -0.55, { t, look: -0.4, brows: 'shock', wide: 1, mouth: 0.8, smile: 0.7, armL: [-1.2, -0.4], armR: [1.2, 0.4] });
    camS(S, cam, V(2.55, DECK + 1.95, 3.9), V(2.5, DECK + 0.85, -0.35), 42); shade(S, V(2.5, 2, -0.4), 8); faceAll(cam); return GR(); } },
];
const mouthAt = (tag, t) => { const L = LIP[tag]; if (!L) return 0; const f = (t - VSTART[tag] - 0.3) * 24; if (f < 0 || f >= L.length - 1) return 0;
  const i = Math.floor(f), k = f - i; return L[i] * (1 - k) + L[i + 1] * k; };
const talk = (tag) => (W, t, k, cam) => { // he talks to camera with a big grin, one hand toward the chest on the words
  const S = sea(W, t, A.day, { roll: 0.6 }); hide(); const m = mouthAt(tag, t);
  chest(3.15, -0.25, -0.3);
  place('beast', 2.25, -0.5, { t, mouth: m, smile: 0.85, brows: 'shock', headY: 0.01 * m, tilt: 0.03 * Math.sin(t * 2.1), armL: [-0.15, 0.05], armR: [1.05 + 0.25 * m, 0.4] });
  camS(S, cam, V(2.5, DECK + 1.25, 1.85 - 0.15 * k), V(2.5, DECK + 1.2, -0.45), 36); shade(S, V(2.5, 2, -0.45), 8); faceAll(cam); return GR(); };
export const SHOTS = [...SHOTS_.map((s, i) => ({ t0: i * 2, t1: i * 2 + 2, name: s.name, set: 'sea', run: s.run })),
  { t0: VSTART.A, t1: VSTART.B, name: 'voice 1', set: 'sea', run: talk('A') }, { t0: VSTART.B, t1: DURATION, name: 'voice 2', set: 'sea', run: talk('B') }];
export function overlay() { return []; }
