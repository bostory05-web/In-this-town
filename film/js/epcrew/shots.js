// LOST LEGENDS — the cartoon crew and their voices: a lineup on the deck of the Kestrel, each one speaking
// their audition lines (two voices each, "VOICE 1" / "VOICE 2"), the narrator over the ship, and a group photo.
// Timing and mouth shapes come from timing.js (written by audio/crew_voices.py from the takes).
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { buildSea } from '../ep7/sets.js';
import { DECK } from '../ep7/ship.js';
import { A, G, sea, camS, shade } from '../ep7/shots.js';
import { toon } from '../toon.js';
import { SEQ, LIP, DUR } from './timing.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
// the crew, left to right, on a clear stretch of the main deck (ship space)
export const CREW = ['captain', 'bosun', 'finn', 'ruth'];
// (each a little nearer or further, so no two cards ever share a depth)
const POS = { captain: [1.3, -0.48], bosun: [2.1, -0.36], finn: [2.85, -0.54], ruth: [3.55, -0.43] };
const HIPS = { bosun: [0.33, 0.62], captain: [0.27, 0.66], finn: [0.17, 0.45], ruth: [0.25, 0.6] };
let C = null;
export async function buildWorld() {
  const S = buildSea();
  C = Object.fromEntries(CREW.map((id) => [id, toon(id, 700)]));
  for (const c of Object.values(C)) S.ship.group.add(c.group);
  return { sea: S };
}

const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.06, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.4; return u < 0.12 ? 1 : 0; };
// mouth openness and roundness of a take at time t (24 values a second), and a slow "energy" for gestures
function lip(id, t) {
  const L = LIP[id], s = SEQ.find((q) => q.id === id); if (!L || !s) return [0, 0, 0];
  const f = (t - s.at) * 24; if (f < 0 || f >= L.m.length - 1) return [0, 0, 0];
  const i = Math.floor(f), k = f - i, g = (a) => a[i] * (1 - k) + a[i + 1] * k;
  let e = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(L.m.length - 1, i + 4); j++) { e += L.m[j]; n++; }
  return [g(L.m), g(L.r), e / n];
}
const hips = (id) => ({ armL: { reach: [-HIPS[id][0], HIPS[id][1]] }, armR: { reach: [HIPS[id][0], HIPS[id][1]] } });
function talkPose(id, t, m, r, g) {
  const base = { t, mouth: m, round: r, lid: blink(t, 2), headY: 0.012 * m, tilt: 0.04 * Math.sin(t * 5.3) * g };
  if (id === 'captain') return { ...base, brows: 'angry', look: 0.05, armL: [-0.12, 0.08], armR: [0.55 + 0.45 * g, -1.25 - 0.3 * g] };
  if (id === 'bosun') return { ...base, brows: 'angry', shout: m > 0.35 ? 1 : 0, smile: -0.4, look: 0.25, armL: hips('bosun').armL, armR: Object.assign([0.62 + 0.06 * Math.sin(t * 11) * g, 0.3], { point: true }) };
  if (id === 'finn') return { ...base, brows: 'worried', look: -0.35, sweat: 1, armL: [-0.85 - 0.35 * g, 0.75], armR: [0.85 + 0.35 * g, -0.75] };
  return { ...base, brows: 'neutral', smile: 0.15, look: -0.45, armL: [-0.45 - 0.35 * g, 1.2 + 0.2 * g], armR: hips('ruth').armR };
}
function listenPose(id, t, speaker) {
  const dx = speaker ? POS[speaker][0] - POS[id][0] : 0;
  const look = speaker && speaker !== id ? Math.sign(dx) * 0.55 : 0;
  const o = { t, look, lid: blink(t, CREW.indexOf(id) + 1), brows: id === 'captain' ? 'angry' : 'neutral', smile: id === 'ruth' ? 0.25 : id === 'finn' ? -0.2 : 0 };
  if (id === 'finn') return { ...o, armL: [-0.1, 0.05], armR: [0.1, -0.05], brows: speaker === 'bosun' ? 'worried' : 'neutral' };
  if (id === 'captain') return { ...o, armL: [-0.12, 0.08], armR: [0.12, -0.08] };
  return { ...o, ...hips(id) };
}
function crewAt(S, t, speaker, sayId, res = {}) {
  for (const id of CREW) {
    const c = C[id]; c.group.visible = true; c.group.position.set(POS[id][0], DECK, POS[id][1]); c.setRes(res[id] || 600);
    if (id === speaker) { const [m, r, g] = lip(sayId, t); c.pose(talkPose(id, t, Math.min(1, m * 1.1), r, g)); }
    else c.pose(listenPose(id, t, speaker));
  }
}
const faceAll = (cam) => { for (const c of Object.values(C)) if (c.group.visible) c.face(cam); };

const CUTS = [];
const cut = (at, name, run) => CUTS.push({ at, name, set: 'sea', run });
const lead = 0.12;
SEQ.forEach((q, i) => {
  if (q.role === 'narr') {
    cut(i ? q.at - lead : 0, `narrator, voice ${q.opt}`, (W, t, k, cam) => {
      const S = sea(W, t, A.day, { roll: 0.8 }); crewAt(S, t, null, null, { bosun: 300, captain: 300, finn: 300, ruth: 300 });
      if (q.opt === 1) camS(S, cam, V(lerp(26, 21, E(k)), lerp(10, 8.5, k), lerp(19, 21, k)), V(-0.5, 3.2, 0), 40);
      else camS(S, cam, V(lerp(9, 4, E(k)), lerp(6.5, 7.5, k), lerp(29, 26, k)), V(0.5, 3.6, 0), 40); // starboard broadside (both hull ends read badly from the port side)
      shade(S, V(0, 2, 0), 18); faceAll(cam); return GR();
    });
    return;
  }
  const id = { capt: 'captain', bos: 'bosun', finn: 'finn', ruth: 'ruth' }[q.role], [px, pz] = POS[id], kid = id === 'finn';
  cut(q.at - lead, `${id}, voice ${q.opt}`, (W, t, k, cam) => {
    const S = sea(W, t, A.day, { roll: 0.8 }); crewAt(S, t, id, q.id, { [id]: 1200 });
    const side = q.opt === 1 ? 0.05 : 0.55, d = lerp(kid ? 1.75 : 2.15, kid ? 1.6 : 1.95, E(k)), h = kid ? 0.95 : 1.25;
    camS(S, cam, V(px + side, DECK + h, pz + d), V(px + side * 0.25, DECK + h - 0.05, pz), 34); shade(S, V(px, 2, pz), 8); faceAll(cam); return GR();
  });
});
const last = SEQ[SEQ.length - 1];
export const GROUP_T = last.at + last.dur + 0.35;
cut(GROUP_T, 'the crew', (W, t, k, cam) => { // the group photo: everyone looks at you
  const S = sea(W, t, A.day, { roll: 0.8 });
  for (const id of CREW) { const c = C[id]; c.group.visible = true; c.group.position.set(POS[id][0], DECK, POS[id][1]); c.setRes(900); }
  C.bosun.pose({ t, smile: 0.7, look: 0.05, ...hips('bosun') });
  C.captain.pose({ t, smile: 0.35, look: 0.0, brows: 'angry', armL: [-0.12, 0.08], armR: [0.12, -0.08] });
  C.finn.pose({ t, smile: 0.9, mouth: 0.35, look: 0.0, blush: 0.5, armL: [-0.1, 0.05], armR: [2.25, 0.55] });
  C.ruth.pose({ t, smile: 0.6, look: -0.05, ...hips('ruth') });
  // channel art: ?cx=&cy=&cz=&tx=&ty=&tz=&fov= moves the camera (ship space, heights above the deck)
  const q = new URLSearchParams(location.search), n = (k, d) => (q.has(k) ? +q.get(k) : d);
  if (q.has('solo')) for (const id of CREW) C[id].group.visible = id === q.get('solo'); // profile picture: one face
  camS(S, cam, V(n('cx', 2.42), DECK + n('cy', 1.05), n('cz', 3.4)), V(n('tx', 2.42), DECK + n('ty', 0.97), n('tz', -0.45)), n('fov', 33)); shade(S, V(2.4, 2, -0.4), 8); faceAll(cam); return GR();
});
export const PHOTO_T = GROUP_T + 1.0;

export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));
export function overlay() { return []; }
