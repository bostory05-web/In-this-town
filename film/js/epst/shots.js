// LOST LEGENDS — cartoon style test (10 s): the Ep7 ship and sea, the crew as flat stickmen (toon.js).
// Lines (build/epst/aud): narrator "In 1716, the youngest pirate on the ship got every job nobody wanted."
// Bosun: "Oi, kid! Scrub it AGAIN!"  Narrator: "So he scrubbed. For two hours. With a brick." "And that was before breakfast."
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { buildSea } from '../ep7/sets.js';
import { DECK, QDECK } from '../ep7/ship.js';
import { A, G, sea, camS, shade } from '../ep7/shots.js';
import { toon } from '../toon.js';
import { LINES, DUR } from './timing.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
let C = null, WET = null;
export async function buildWorld() {
  const S = buildSea();
  C = { finn: toon('finn'), bosun: toon('bosun'), captain: toon('captain', 400), sailor: toon('sailor', 400) };
  for (const c of Object.values(C)) { c.group.visible = false; S.ship.group.add(c.group); }
  // the wet patch he scrubs (a soft dark stain on the planks)
  const wc = document.createElement('canvas'); wc.width = wc.height = 64; { const g = wc.getContext('2d'), r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  WET = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x1a2a3a, alphaMap: new THREE.CanvasTexture(wc), transparent: true, opacity: 0.35, depthWrite: false, fog: false }));
  WET.rotation.x = -Math.PI / 2; WET.visible = false; S.ship.group.add(WET);
  return { sea: S };
}

// the bosun's mouth follows his line (24 envelope values a second)
function lip(id, t) { const L = LINES.find((l) => l.id === id); const env = ENV[id]; if (!L || !env) return 0; const f = (t - L.at) * 24; if (f < 0 || f >= env.length - 1) return 0; const i = Math.floor(f), k = f - i; return env[i] * (1 - k) + env[i + 1] * k; }
import { ENV } from './timing.js';

const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.3; return u < 0.12 ? 1 : 0; };
function put(id, x, z, y = DECK) { const c = C[id]; c.group.visible = true; c.group.position.set(x, y, z); return c; }
function walk(ph, carry = true) { // side-view steps (phase in radians)
  const s = Math.sin(ph), c = Math.cos(ph);
  return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)],
    armL: carry ? { 0: -0.12 + 0.04 * s, 1: 0.02, hold: 'bucket' } : [-0.3 * s, -0.2], armR: carry ? { 0: 0.12 - 0.04 * s, 1: 0.02, hold: 'bucket' } : [0.3 * s, -0.2] };
}
const arm = (a, b, hold) => Object.assign([a, b], hold ? { hold } : {});
function scene(W, t, cam) { const S = sea(W, t, A.day, { roll: 0.8 }); for (const c of Object.values(C)) c.group.visible = false; WET.visible = false; return S; }
const DBG = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('dbg') : null;
function faceAll(cam) { if (DBG === 'top') { const S = C.finn.group.parent; cam.position.copy(S.localToWorld(V(0, 40, 0))); cam.up.set(1, 0, 0); cam.lookAt(S.localToWorld(V(0, 0, 0))); cam.fov = 40; cam.updateProjectionMatrix(); }
  for (const c of Object.values(C)) if (c.group.visible) c.face(cam); }
const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.06, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const background = (t) => { // the captain at the quarterdeck rail and a hand at the foremast, looking about
  put('captain', -10.2, 0.6, QDECK).pose({ t, look: 0.4 * Math.sin(t * 0.5), lid: blink(t, 1), armL: { reach: [-0.3, 0.62] }, armR: { reach: [0.3, 0.62] } });
  put('sailor', 6.4, -1.6).pose({ t, look: -0.5 + 0.3 * Math.sin(t * 0.4), smile: 0.3, lid: blink(t, 2), armR: arm(0.25, -0.35) });
};

const CUTS = [];
const cut = (at, name, run) => CUTS.push({ at, name, set: 'sea', run });
// where everyone is (ship space; the deck is clear here: the mainmast at x 0.5-1, a cannon at x 3, z +-2.4..3.6)
const BOS = [2.9, -0.7], FIN = [1.3, 1.3];
const onHips = { armL: { reach: [-0.33, 0.62] }, armR: { reach: [0.33, 0.62] } };

cut(0, 'wide: the ship on a bright sea', (W, t, k, cam) => {
  const S = scene(W, t, cam); background(t);
  put('finn', 0.93 + 0.3 * t, 1.1).setRes(500).pose({ ...walk(t * 6.2), t, dir: 1, brows: 'worried', sweat: 1 });
  put('bosun', ...BOS).setRes(500).pose({ t, look: -0.6, brows: 'angry', ...onHips });
  camS(S, cam, V(lerp(26, 21, E(k)), lerp(10, 8.5, k), lerp(19, 21, k)), V(-0.5, 3.2, 0), 40); shade(S, V(0, 2, 0), 18); faceAll(cam);
  return GR();
});
cut(1.25, 'Finn hauls two buckets', (W, t, k, cam) => {
  const S = scene(W, t, cam); background(t);
  const fx = 1.3 + 0.3 * (t - 1.25);
  put('finn', fx, 1.1).setRes(900).pose({ ...walk((t - 1.25) * 6.2), t, dir: 1, brows: 'worried', smile: -0.5, sweat: 2, lid: blink(t) });
  put('bosun', ...BOS).setRes(500).pose({ t, look: -0.6, brows: 'angry', lid: blink(t, 3), ...onHips });
  camS(S, cam, V(fx + 0.12, DECK + 0.95, 1.1 + 2.35), V(fx + 0.4, DECK + 0.72, 1.1), 38); shade(S, V(fx, 2, 0), 10); faceAll(cam);
  return GR();
});
cut(4.3, 'the bosun: Oi, kid! Scrub it AGAIN!', (W, t, k, cam) => {
  const S = scene(W, t, cam);
  const m = lip('p1', t), again = clamp((t - 5.66) / 0.12), shake = again * (1 - clamp((t - 5.8) / 0.4)) * 0.012, pt = clamp((t - 4.9) / 0.15);
  const armL = pt > 0 ? Object.assign([lerp(-0.6, -1.55, pt) + 0.06 * Math.sin(t * 12) * pt, lerp(-1.6, 0.05, pt)], { point: pt > 0.5 }) : onHips.armL;
  put('bosun', ...BOS).setRes(1100).pose({ t, brows: 'angry', mouth: Math.min(1, m * 1.15), shout: m > 0.25 ? 1 : 0, smile: -0.6, look: -0.12, headY: 0.015 * m, tilt: 0.05 * Math.sin(t * 9) * m,
    armL, armR: onHips.armR });
  const f = lerp(46, 34, E(again));
  camS(S, cam, V(BOS[0] + 0.05 + shake * Math.sin(t * 90), DECK + 0.95 + shake * Math.cos(t * 77), BOS[1] + 2.3), V(BOS[0] - 0.1, DECK + 1.28, BOS[1]), f); shade(S, V(BOS[0], 2, 0), 8); faceAll(cam);
  return GR();
});
cut(6.3, 'he scrubs with a brick', (W, t, k, cam) => {
  const S = scene(W, t, cam);
  const ph = t * Math.PI * 2 * 2.3, bx = 0.37 + 0.08 * Math.sin(ph);
  put('finn', ...FIN).setRes(900).pose({ view: 'side', kneel: 1, dir: 1, t, bob: -0.185, lean: 0.75 + 0.05 * Math.sin(ph), legL: [0.22, -1.79], legR: [0.3, -1.87],
    armL: { reach: [bx - 0.04, 0.1], hold: 'brick' }, armR: { reach: [bx + 0.03, 0.1] }, brows: 'worried', mouth: 0.25 + 0.1 * Math.sin(t * 9), fly: 1, sweat: 1, foam: [0.37], headX: -0.03, headY: 0.03 });
  const tap = Math.max(0, Math.sin(t * 11));
  put('bosun', ...BOS).setRes(600).pose({ t, look: -0.55, brows: 'angry', smile: -0.3, lid: blink(t, 3), ...onHips, legR: [0.06 + 0.05 * tap, -0.1 * tap] });
  WET.visible = true; WET.position.set(FIN[0] + 0.45, DECK + 0.015, FIN[1]); WET.scale.set(1.1, 0.7, 1);
  camS(S, cam, V(lerp(1.62, 1.5, k), DECK + 0.85, lerp(3.5, 3.3, k)), V(1.95, DECK + 0.6, 0.6), 38); shade(S, V(1.8, 2, 0.5), 8); faceAll(cam);
  return GR();
});
cut(8.15, 'before breakfast: worn out', (W, t, k, cam) => {
  const S = scene(W, t, cam);
  const tip = E((t - 9.35) / 0.6) ** 1.6, pant = Math.sin(t * 8);
  put('finn', ...FIN).setRes(1300).pose({ t, bob: -0.19 - 0.02 * Math.abs(pant), brows: 'tired', lid: lerp(0.52, 1, clamp((t - 9.3) / 0.15)), mouth: 0.2 + 0.12 * pant, sweat: 2, look: 0.05, lean: -1.3 * tip, tilt: 0.25 * tip,
    armL: arm(-0.12, 0.05), armR: arm(0.12, -0.05) });
  WET.visible = true; WET.position.set(FIN[0] + 0.45, DECK + 0.015, FIN[1]); WET.scale.set(1.1, 0.7, 1);
  camS(S, cam, V(FIN[0] + 0.02, DECK + 0.86, FIN[1] + lerp(1.35, 1.15, k)), V(FIN[0], DECK + 0.8, FIN[1]), 34); shade(S, V(FIN[0], 2, FIN[1]), 6); faceAll(cam);
  return GR();
});

export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));
export function overlay() { return []; }
