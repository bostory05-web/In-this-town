// LOST LEGENDS — Episode 012: DOCTOR DOOM'S SUBMARINE ("What if Doctor Doom attacked our pirate ship?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep12_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship, on a calm 1776 summer sea off New York; the
// three speakers (Finn, Bosun Haldor and Doom) are on screen, mouths on their own voice, when they talk. Captain Crane and
// Ruth never speak.
// Doom's iron submarine is a card (draw.js doomSub): it comes up beside the Kestrel, its glass "eye" dome swings open and
// Doom stands in the hatch (his toon card, clipped at the rim, the rim's front on a card in front of him). Under the sea
// ('uw' set) it drills at the Kestrel's hull; inside it ('sub' set) Doom cranks in the foxfire glow. Below deck ('in' set)
// the scraping and the leak. The history and the facts are whole drawn pictures ('pic' set). Cold open: no title words.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, WATERLINE } from '../ep7/ship.js';
import { BERTH, LADDER } from '../ep7/sets.js';
import { A, G, sea, camS, shade, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, splash } from '../toonprops.js';
import { doomSub, rimFront, bomb, rowboat, waterTower, fishRain, leak, trail, bubbles, grawlix, picture, HATCH, BOAT_GW } from './draw.js';
import { buildDoomSea, buildUnderShip, buildSubInside, buildInside, flatCard } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05, uw: 0.05, sub: 0.05, in: 0.02 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                 // ship space -> world y (the Kestrel sits at the origin)

// ------------------------------------------------------------------ light: a calm, clear summer morning off New York
const SEA = { deep: [0.0, 0.11, 0.18], sss: [0.02, 0.27, 0.32] };
const A12 = {
  calm: { ...A.day, ...SEA, amp: 0.02, cloudCover: 0.12, fogDensity: 0.0009 },
  sail: { ...A.day, ...SEA, amp: 0.045, cloudCover: 0.14 },
  sunset: { ...A.golden, amp: 0.03, deep: [0.02, 0.1, 0.14], sss: [0.08, 0.22, 0.2] },
};
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.04, bloom: 0.25, thresh: 1.0, sat: 1.2, vignette: 0.2, ...extra });
const OLD = (extra = {}) => GR({ sepia: 0.5, sat: 0.85, vignette: 0.34, contrast: 1.1, ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const UWG = (extra = {}) => GR({ sat: 1.15, bloom: 0.22, thresh: 0.95, vignette: 0.3, contrast: 1.04, ...extra });
const SUBG = (extra = {}) => GR({ exposure: 1.1, bloom: 0.35, thresh: 0.8, vignette: 0.4, sat: 1.15, contrast: 1.08, ...extra });
const ING = (extra = {}) => GR({ exposure: 1.24, bloom: 0.22, thresh: 0.95, vignette: 0.28, sat: 1.1, ...extra });

// ------------------------------------------------------------------ the cast and where things are
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'sailor', 'sailor2'];
const SAY = { haldor: 'bosun', finn: 'finn', doom: 'doom' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, sailor: 4, sailor2: 5, doom: 6 };
// deck (ship space): guns at x -6.6, -1.2, 3.0 on both sides, the mainmast at 0.6, barrels at (-1.1, 2.75) (-0.4, 3.0),
// crates at (6.2, 2.6) (6.3, 1.55), the fore hatch x 3.7..4.9. The starboard (+z) rail at z 4.0.
const RAIL = { captain: [2.0, 3.3], ruth: [1.1, 3.2], finn: [4.4, 3.35], bosun: [5.3, 3.05], sailor: [-0.2, 3.1], sailor2: [3.85, 2.6] };
const SUBP = { x: 3.4, z: 12.0 };      // Doom's submarine off the starboard side (world)
const UPY = -1.3, DOWNY = -6.2, PEEKY = -3.62;   // the sub card's foot (world y): surfaced, gone, only the eye showing
const WYF = 0.64;                       // the waterline on Finn when he swims

let C = {}, PC = {}, UC = {}, SC = {}, IC = {}, FL = {}, ALL = [], FLATS = [];
let NOW = 0, TINT = [1, 1, 1], WORLD = null;

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildDoomSea(), sh = S.ship.group, UW = buildUnderShip(), SUB = buildSubInside(), IN = buildInside();
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  C.doom = add(toon('doom', 600), S.scene);                               // Doom in the hatch (world)
  C.fall = add(toon('finn', 500, { box: [2.6, 2.6] }));                   // Finn diving off the rail
  C.swim = add(toon('finn', 500, { box: [2.6, 2.6] }), S.scene);          // Finn in the water (world)
  C.boatH = add(toon('bosun', 500, { box: [3.0, 2.4] }), S.scene);        // Haldor in the rowing boat (world), the oar
  C.walk = add(toon('finn', 500));                                        // Finn walking across the deck
  // the sea cards (world): the submarine, the rim of its hatch, the bomb, the boat, the tower of water, fish, splashes
  const subCard = (res) => propCard(9.0, 5.2, res, (x, o) => { x.save(); x.scale(o.dir || 1, 1); doomSub(x, o); x.restore(); });
  PC.sub = add(subCard(150), S.scene);
  PC.rim = add(propCard(1.5, 0.3, 400, (x, o) => rimFront(x, o)), S.scene);
  PC.bomb = add(propCard(0.8, 0.95, 420, (x, o) => bomb(x, o)), S.scene);
  PC.boat = add(propCard(3.5, 1.0, 240, (x, o) => { x.save(); x.scale(o.dir || 1, 1); rowboat(x, o); x.restore(); }), S.scene);
  PC.tower = add(propCard(10, 28, 40, (x, o) => waterTower(x, o)), S.scene);
  PC.rain = Array.from({ length: 3 }, (_, i) => add(propCard(12, 12, 60, (x, o) => fishRain(x, { ...o, w: 12, h: 12, seed: i * 17 })), S.scene));
  PC.splash = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.splash2 = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.bub = add(propCard(2.4, 2.0, 160, (x, o) => bubbles(x, { ...o, s: 2.2, spread: 1.6, h: 1.9 })), S.scene);
  PC.grawlix = add(propCard(1.4, 1.0, 360, (x, o) => { x.save(); x.translate(0, 0.05); grawlix(x, o); x.restore(); }));
  // the bubble trail on the sea (flat)
  FL.trail = flatCard(14, 2.4, 80, (x, o) => trail(x, o)); S.scene.add(FL.trail.group); FLATS.push(FL.trail.group);
  // under the sea: the submarine under the hull, bubbles
  UC.sub = add(subCard(160), UW.scene); UC.sub.mat.fog = true; UC.sub.mat.needsUpdate = true;
  UC.bub = add(propCard(1.2, 2.4, 200, (x, o) => bubbles(x, { ...o, s: 2, spread: 0.6, h: 2.2 })), UW.scene);
  // inside the submarine: Doom at the crank or the lever
  SC.doom = add(toon('doom', 700, { box: [3.0, 2.6] }), SUB.scene);
  // below deck: Finn and Haldor, the leak
  IC.finn = add(toon('finn', 600), IN.scene); IC.bosun = add(toon('bosun', 600, { box: [2.4, 2.4] }), IN.scene);
  IC.leak = add(propCard(1.0, 1.0, 300, (x, o) => leak(x, o)), IN.scene);
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, uw: UW, sub: SUB, in: IN, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
  return WORLD;
}

// ------------------------------------------------------------------ helpers
const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.6; return u < 0.12 ? 1 : 0; };
const SPEAKS = {}; for (const [id, w] of Object.entries(WHO)) if (SAY[w]) (SPEAKS[SAY[w]] ||= []).push(id);
function lipOf(tid, t) {
  for (const id of SPEAKS[tid] || []) {
    const L = LIP[id]; if (!L) continue; const f = (t - T[id][0]) * 24; if (f < 0 || f >= L.m.length - 1) continue;
    const i = Math.floor(f), k = f - i, g = (a) => a[i] * (1 - k) + a[i + 1] * k;
    let e = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(L.m.length - 1, i + 4); j++) { e += L.m[j]; n++; }
    return [g(L.m), g(L.r), e / n];
  }
  return null;
}
function show(c, tid, x, y, z, o = {}) { c.group.visible = true; c.group.position.set(x, y, z); c._o = o; c._tid = tid; return c; }
const put = (id, x, z, o = {}, y = DECK) => show(C[id], id, x, y, z, o);
const rail = (id, o = {}, dx = 0, dz = 0) => put(id, RAIL[id][0] + dx, RAIL[id][1] + dz, o);
const as = (card, tid, x, z, o = {}, y = DECK) => show(C[card], tid, x, y, z, o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: tid === 'doom' ? 0 : blink(t, BK[tid] ?? 0), ...o };      // Doom never blinks
  if (lp && !o.mute) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...(o.tint || TINT));
}
function finish(S, cam, at, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { if (c === PC.sub || c === UC.sub) subDir(c, cp); const o = typeof c._o === 'function' ? c._o() : c._o || {}; c.pose({ t: NOW, ...o }); if (!o.keepTint) c.tint(...(o.tint || TINT)); }
    c.face(cam);
  }
  if (FL.trail.group.visible) FL.trail.pose({ t: NOW, ...FL.trail._o });
  if (at && S && S.sun) shade(S, at, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };
function flat(f, x, z, h = 0, o = {}, y = 0.04) { f.group.visible = true; f.group.position.set(x, y, z); f.group.rotation.set(0, h, 0); f._o = o; return f; }
// a point on a camera-facing card (its own coords lx, ly from its foot, scaled by s) in the world, nudged d toward the camera
function onCard(g, cam, lx, ly, d = 0, s = 1) {
  const p = g.position, cp = cam.position, dx = cp.x - p.x, dz = cp.z - p.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
  return V(p.x + fz * lx * s + fx * d, p.y + ly * s, p.z - fx * lx * s + fz * d);
}

// one frame on the sea. o: atmo, wind (0 flat sails .. 1 full), speed, beast [x, z, heading, k, len, wid]
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A12.calm;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.3, wind: o.wind ?? 0.25, flag: o.flag ?? 0.2, sand: 0, heel: o.heel || 0 });
  const U9 = S.U; U9.uAmp.value = atmo.amp;
  if (o.beast) { const [bx, bz, hd, k, len = 8, wid = 2.6] = o.beast; U9.uBeast.value.set(bx, bz, hd, k); U9.uBeastSize.value.set(len, wid); U9.uGlowColor.value.setRGB(-0.05, -0.14, -0.18); } else { U9.uBeast.value.set(0, 0, 0, 0); U9.uGlowColor.value.setRGB(0.2, 0.7, 1.6); }
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); }
  for (const g of FLATS) { g.visible = false; g.scale.setScalar(1); }
  TINT = o.tint || [1, 1, 1];
  return S;
}
// the dark shape of the submarine under the water (the sea shader), heading along x
const SHAPE = (x, z, k = 1, len = 7.5, wid = 2.8) => [x, z, PI, k, len, wid];
function under(W, t) { NOW = t; for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); } TINT = [0.84, 0.96, 1.03]; return W.uw; }
function finishU(W, cam) { W.uw.update(NOW, cam); finish(null, cam, null); }
function subIn(W, t, o = {}) { NOW = t; for (const c of ALL) { c.group.visible = false; c._o = {}; } TINT = [0.78, 1.0, 0.84]; W.sub.draw({ t, glow: 1, ...o }); return W.sub; }
function below(W, t) {
  const I = W.in; NOW = t; I.update(t, { sway: 0.25 });
  for (const p of [...Object.values(I.P), ...I.extras]) p.group.visible = false;
  I.myBiscuit.visible = false; I.weevils.forEach((w) => { w.visible = false; }); I.cartridge.visible = false; I.openList.visible = false;
  I.hammocks.forEach((h) => { h.g.visible = false; });
  I.lanterns.forEach((l) => l.set(0.9)); I.shaft.intensity = 4; I.shaftGlow.material.opacity = 0.06;
  I.skyM.color.setRGB(1.0, 0.96, 0.86); I.hemiB.intensity = 0.8; I.winSun.intensity = 0; I.cabFill.intensity = 0; I.dust.material.opacity = 0;
  for (const c of ALL) { c.group.visible = false; c._o = {}; }
  TINT = [0.95, 0.88, 0.8]; return I;
}
const shake = (t, beats, a = 0.03) => { let s = 0; for (const b of beats) { const u = t - b; if (u > 0 && u < 0.7) s += a * Math.exp(-u * 5) * Math.sin(u * 60); } return s; };
function pic(W, name, o) { W.pic.draw(name, o); }
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);
const picShot = (name, o = {}, g = PICG, z = [7.8, 7.4]) => (W, t, k, c) => { pic(W, name, { t, k, ...(typeof o === 'function' ? o(t, k) : o) }); PICCAM(c, k, ...z); return g(); };

// ------------------------------------------------------------------ the submarine on the sea and Doom in its hatch
// sub(x, y, z, o): its card's foot at world (x, y, z); o: open, look, glow, wet, prop, spin, drill, head (1: the nose to
// world +x, -1: to -x). The card turns to the camera, so its drawing is mirrored to keep the nose the same way round.
function sub(x, y, z, o = {}) { return prop('sub', x, y, z, { t: NOW, ...o }); }
function subDir(card, cp) { const p = card.group.position; card._o.dir = (card._o.head || 1) * (Math.sign(cp.z - p.z) || 1); return card._o.dir; }
// the hatch rim in the world (the sub card's nose to world +x when head is 1)
const hatchW = () => { const g = PC.sub.group, s = g.scale.x; return V(g.position.x + HATCH[0] * (PC.sub._o.head || 1) * s, g.position.y + HATCH[1] * s, g.position.z); };
// a camera on Doom in his hatch: off = the camera's offset from the rim, dy = how far above the rim it looks
function camDoom(c, off, { fov = 30, dy = 0.5, dx = 0 } = {}) { const h = hatchW(); camW(c, [h.x + off[0], h.y + off[1], h.z + off[2]], [h.x + dx, h.y + dy, h.z], fov); }
// Doom standing in the open hatch; up 0..1 (0 hidden inside, 1 out to the waist); o his pose. Call after the camera is set.
function doomIn(c, up = 1, o = {}, at = 0.85) {
  const g = PC.sub.group, s = g.scale.x, dir = subDir(PC.sub, c.position);
  const h = onCard(g, c, HATCH[0] * dir, HATCH[1], 0.05, s), rim = onCard(g, c, HATCH[0] * dir, HATCH[1] - 0.2, 0.1, s);
  const feet = lerp(1.9, at, E(up));
  show(C.doom, 'doom', h.x, h.y - feet, h.z, { view: 'front', ...o, clipY: feet });
  const r = PC.rim; r.group.visible = true; r.group.position.copy(rim); r._o = {};
  return C.doom;
}
const doomRest = { armL: { reach: [-0.3, 0.64] }, armR: { reach: [0.3, 0.64] } };          // hands on hips
const doomPoint = (up = 0) => ({ armL: { reach: [-0.3, 0.64] }, armR: Object.assign([1.4 + up, 0.1], { point: true }) });
const doomFist = (t) => ({ armL: { reach: [-0.3, 0.64] }, armR: [2.75 + 0.12 * Math.sin(t * 9), -0.4] });
const doomCross = { armL: { reach: [0.18, 0.92], bend: 1 }, armR: { reach: [-0.18, 0.95], bend: -1 } };

// ------------------------------------------------------------------ poses
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const arm2 = (a, b, extra = {}) => Object.assign([a, b], extra);
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const point = (up = 0) => ({ armR: arm2(1.55 + up, 0.05, { point: true }) });
const pointDown = { armR: arm2(0.55, 0.05, { point: true }) };
const scared = (t, k = 0) => ({ armL: arm2(-2.6 - 0.04 * Math.sin(t * 9 + k), 0.2), armR: arm2(2.6 + 0.04 * Math.sin(t * 9 + k), -0.2), brows: 'shock', wide: 1, mouth: 0.6, round: 0.8, lid: 0 });
const lean = (o = {}) => { const r = { lean: 0.25, armL: { reach: [0.2, 0.9] }, armR: { reach: [0.28, 0.95] }, ...o }; if (r.view !== 'side') r.lean = 0; return r; };
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
const swimUp = (t, k = 0, o = {}) => { const s = Math.sin(t * 4 + k); return { armL: [-1.5 + 0.35 * s, 0.6], armR: [1.5 + 0.35 * s, -0.6], legL: [-0.4, 0.3], legR: [0.4, -0.3], waterY: WYF, ...o }; };
// Finn in the water pushing the barrel (side view, facing +x in his card): arms out straight, then bent
const pushPose = (p, o = {}) => ({ view: 'side', dir: 1, armL: { reach: [lerp(0.28, 0.5, p), 1.0] }, armR: { reach: [lerp(0.3, 0.52, p), 1.05] }, legL: [-0.5, 0.2], legR: [-0.3, 0.1], waterY: WYF + 0.05, brows: 'angry', mouth: 0, smile: 0.2, ...o });
// Haldor in the boat with the oar out to the right (his card faces +x); p 0..1 the shove
const oarPose = (p, o = {}) => ({ view: 'side', dir: 1, armR: { reach: [lerp(0.25, 0.55, p), 1.05], hold: 'oar', tip: [lerp(1.55, 1.95, p), lerp(0.45, 0.4, p)] }, armL: { reach: [lerp(0.0, 0.3, p), 1.0] }, lean: 0.15 + 0.2 * p, ...o });

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, run, set = 'sea') => CUTS.push({ at, name, set, run });
const cutP = (at, name, run) => cut(at, name, run, 'pic');
const cutU = (at, name, run) => cut(at, name, run, 'uw');
const cutS = (at, name, run) => cut(at, name, run, 'sub');
const cutI = (at, name, run) => cut(at, name, run, 'in');

// the crew at the starboard rail, seen from the sea (they face the camera, so they face the submarine)
function crewRail(t, o = {}, who = ['captain', 'ruth', 'finn', 'bosun']) {
  for (const id of who) rail(id, typeof o === 'function' ? o(id) : { ...rest, look: 0.1, brows: 'worried', mute: true, ...o });
}
// the rowing boat at (x, z) world with Haldor in it; p: the shove; o: Haldor's pose over oarPose
function boat(x, z, t, o = {}, bob = 1) {
  const y = -0.3 + 0.03 * Math.sin(t * 1.6) * bob;
  prop('boat', x, y, z, { dir: 1 });
  const feet = y + 0.22;
  return show(C.boatH, 'bosun', x - 0.35, feet, z + 0.02, { clipY: BOAT_GW - 0.22 + 0.03, ...o });
}
// Finn in the water (world)
function finnSwim(x, z, t, o = {}) { return show(C.swim, 'finn', x, -WYF + 0.04 * Math.sin(t * 2.1), z, o); }
// the bomb barrel bobbing on the sea
function bombAt(x, z, t) { return prop('bomb', x, -0.42 + 0.04 * Math.sin(t * 2.3), z, { t }); }

// ===== the cold open (no title words): the iron monster comes up beside the Kestrel; the masked man climbs out
cut(0, 'open: one calm morning in 1776, an iron sea monster came up right next to your ship', (W, t, k, c) => {
  const r = E(U(B.rise0, B.rise0 + 2.2, t)), S = deck(W, t, { beast: SHAPE(SUBP.x, SUBP.z, 1.2 * (1 - r)) });
  sub(SUBP.x, lerp(DOWNY, UPY, r) + 0.03 * Math.sin(t * 1.1), SUBP.z, { look: 0.6, wet: r > 0 ? 1 - U(B.rise0 + 2.2, B.rise0 + 6, t) : 0, prop: t * 1.5 });
  const sp = U(B.rise0 + 0.3, B.rise0 + 2.2, t); if (sp > 0 && sp < 1) prop('splash', SUBP.x - 1.5, 0, SUBP.z + 0.5, { u: sp, s: 3.2 });
  crewRail(t, (id) => ({ ...(r > 0.3 ? scared(t, BK[id]) : rest), mute: true, look: 0.2 }));
  camW(c, [lerp(-3.5, -2.5, k), 1.0, lerp(23, 21.5, k)], [3.2, 1.6, 8.0], 42); glowSun(S, c, 0.2);
  finish(S, c, V(3, 2, 4), 16); return GR();
});
cut(S_('o2', -0.2), 'open: and a man in a steel mask climbed out of it', (W, t, k, c) => {
  const S = deck(W, t), op = E(U(B.open0, B.open0 + 1.0, t)), up = U(B.open0 + 0.6, END('o2', 0.2), t);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: op, look: 0.6, wet: 0.3 });
  camDoom(c, [lerp(0.9, 0.7, k), 0.85, lerp(4.6, 4.1, k)], { fov: 34, dy: 0.3 });
  if (op > 0.3) doomIn(c, up, { ...doomRest, mute: true });
  finish(S, c, V(3.4, 1, SUBP.z), 8); return GR();
});
cut(S_('o3', -0.25), 'open: Doom — Kneel before me, pirates. This ship now belongs to Doom.', (W, t, k, c) => {
  const S = deck(W, t), pt = t > W_('o3', 'ship', 0, -0.3);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1, look: 0.6 });
  camDoom(c, [lerp(0.55, 0.35, k), 0.2, -3.0], { fov: 30, dy: 0.45 });
  doomIn(c, 1, pt ? { ...doomPoint(-0.05), look: -0.2 } : { ...doomRest, look: -0.1 });
  finish(S, c, V(3.4, 1, SUBP.z), 8); return GR();
});
cut(S_('o4', -0.15), "open: that's Doctor Doom (the crew at the rail)", (W, t, k, c) => {
  const S = deck(W, t);
  crewRail(t, (id) => ({ ...scared(t, BK[id]), mute: true, look: 0.1 }));
  cam(S, c, [lerp(3.5, 3.2, k), DECK + 1.45, -1.3], [3.2, DECK + 1.15, 3.2], 50);
  finish(S, c, V(3.4, 2, 3.2)); return GR();
});
cut(W_('o4', 'and', 0, -0.2), 'open: and that monster is a submarine, in 1776', (W, t, k, c) => {
  const S = deck(W, t);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1, look: 0.6 });
  camW(c, [lerp(9.5, 8.5, k), 1.3, lerp(21, 19.5, k)], [3.0, 1.6, 9.0], 40);
  doomIn(c, 1, { ...doomCross, mute: true, look: -0.3 });
  finish(S, c, V(3.4, 1, 9), 12); return GR();
});
cutP(W_('o4', 'by', 0, -0.2), 'open: by the end, the real reason the first submarine attack failed', picShot('eagle', { why: 0 }, OLD, [7.6, 7.2]));
cut(W_('o4', 'something', 0, -0.2), "open: and it's something you do every single day (walking)", (W, t, k, c) => {
  const S = deck(W, t), x = lerp(1.6, 4.6, k);
  as('walk', 'finn', x, 0.9, walk(t * 7, { dir: 1, smile: 0.6, look: 0.2 }));
  cam(S, c, [lerp(2.4, 3.8, k), DECK + 1.0, -2.6], [x + 0.3, DECK + 0.85, 0.9], 40);
  finish(S, c, V(3, 2, 1)); return GR();
});

// ===== act 1: a calm morning
cut(S_('a1', -0.4), 'a1: once again, you are Finn', (W, t, k, c) => {
  const S = deck(W, t);
  put('finn', 4.4, 1.6, { ...rest, armR: arm2(2.55, 0.25 + 0.45 * Math.sin(t * 10)), smile: 0.8, look: 0.05 });
  put('ruth', 3.2, 0.2, { ...cross('ruth'), look: 0.3, smile: 0.3, mute: true });
  cu(S, c, C.finn, { d: lerp(-2.6, -2.0, E(k)), fov: 36, up: 0.1, dy: -0.25 });
  finish(S, c, V(4, 2, 1.5)); return GR();
});
cut(S_('a2', -0.15), 'a2: summer 1776, sailing along the coast of North America', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A12.sail, speed: 2.0, wind: 1, flag: 0.8, roll: 0.7 });
  cam(S, c, [lerp(-26, -20, k), lerp(14, 11, k), lerp(26, 22, k)], [2, 3, 0], 42); glowSun(S, c, 0.3);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cutP(W_('a2', 'not', 0, -0.2), 'a2: not far from New York (map)', picShot('map1776', (t, k) => ({ k: 0.3 + 0.7 * k })));
cut(S_('a3', -0.1), 'a3: the sea was flat and calm; too calm', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, flag: 0.05, roll: 0.1 });
  camW(c, [lerp(20, 18, k), 2.2, lerp(30, 27, k)], [0, 3.5, 0], 40); glowSun(S, c, 0.25);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cut(S_('a4', -0.15), 'a4: Haldor was fishing over the side; nothing all morning', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { view: 'side', dir: 1, armR: arm2(1.1, 0.2, { hold: 'rod' }), armL: arm2(0.8, 0.3), rodA: 1.9 + 0.03 * Math.sin(t * 0.8), rodLen: 1.5, rodLine: [1.9, -1.5], lid: 0.45, smile: -0.25, look: 0.2 });
  cam(S, c, [lerp(2.2, 2.5, k), DECK + 1.4, 2.6], [6.2, DECK + 0.8, 3.7], 46);
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a5', -0.15), 'a5: Haldor — the fish are hiding, Finn; something big is coming', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { view: 'front', armR: arm2(1.6, 0.2, { hold: 'rod' }), armL: { reach: [0.12, 0.7] }, rodA: 2.0, rodLen: 1.3, brows: 'worried', look: -0.4 });
  put('finn', RAIL.finn[0], RAIL.finn[1] - 0.25, { ...rest, look: 0.4, mute: true });
  cam(S, c, [4.55, DECK + 1.55, 0.7], [4.95, DECK + 1.25, 3.2], 38);
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a6', -0.15), 'a6: Finn — you said that about the whale shark, and it was nice', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('finn', RAIL.finn[0], RAIL.finn[1] - 0.25, { ...cross('finn'), smile: 0.6, brows: 'neutral', look: 0.4 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { view: 'front', armR: arm2(1.6, 0.2, { hold: 'rod' }), armL: { reach: [0.12, 0.7] }, rodA: 2.0, rodLen: 1.3, brows: 'worried', look: -0.4, mute: true });
  cu(S, c, C.finn, { d: -2.1, fov: 34, side: -0.3, dy: -0.2 });
  finish(S, c, V(4.6, 2, 3)); return GR();
});
cut(S_('a7', -0.15), 'a7: Haldor — it was nice to you; it looked at me funny', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { view: 'front', armR: arm2(1.6, 0.2, { hold: 'rod' }), armL: { reach: [0.12, 0.7] }, rodA: 2.0, rodLen: 1.3, brows: 'angry', lid: 0.35, smile: -0.3, look: -0.5 });
  cu(S, c, C.bosun, { d: -2.2, fov: 34, side: 0.3, dy: -0.12 });
  finish(S, c, V(5.2, 2, 3)); return GR();
});
// the line of bubbles coming at the ship (its head at (x, z), coming along a from far out)
const TRAILA = Math.atan2(-15, -9);      // from far out (+x, +z) toward the starboard side
const trailHead = (t) => { const u = E(U(B.bubbles - 1.0, S_('a10', 0.4), t)); return [lerp(SUBP.x + 9, SUBP.x + 2.6, u), lerp(SUBP.z + 14, SUBP.z + 0.8, u)]; };
// the trail laid on the sea behind its head, s times its size
function trailAt(hx, hz, o, s = 1) { flat(FL.trail, hx - 7 * s * Math.cos(TRAILA), hz - 7 * s * Math.sin(TRAILA), -TRAILA, o); FL.trail.group.scale.setScalar(s); }
cut(S_('a8', -0.1), 'a8: then you saw it: a line of bubbles coming straight toward the ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), [hx, hz] = trailHead(t);
  trailAt(hx, hz, { len: U(B.bubbles - 0.5, B.bubbles + 2.5, t) }, 1.7);
  if (t > B.bubbles - 0.3) sub(hx, PEEKY - 0.25 + 0.04 * Math.sin(t * 2), hz, { look: 0.6, glow: 0.2, drill: 0 });
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ view: 'side', dir: 1, look: 0.3, brows: 'worried', mute: true }));
  cam(S, c, [lerp(2.6, 2.9, k), DECK + 5.0, 2.2], [hx - 2.0, 0.3, hz - 3.0], 40);
  finish(S, c, V(4.4, 2, 3)); return GR();
});
cut(S_('a9', -0.1), 'a9: in the middle of the bubbles, something round and shiny: like a big glass eye', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHAPE(...trailHead(t), 0.5) }), [hx, hz] = trailHead(t);
  flat(FL.trail, hx - 7 * Math.cos(TRAILA), hz - 7 * Math.sin(TRAILA), -TRAILA, { len: 1 });
  sub(hx, PEEKY + 0.04 * Math.sin(t * 2), hz, { look: -0.7, glow: 0.2, drill: 0 });
  camW(c, [hx + 0.5 - lerp(1.3, 1.0, E(k)), 0.55, hz - lerp(3.6, 3.1, E(k))], [hx + 0.5, 0.22, hz], 28);
  finish(S, c, null); return GR();
});
cut(S_('a10', -0.2), 'a10: Haldor — sea monster! I told you! I always tell you!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1] - 0.2, { ...scared(t), view: 'front', armR: arm2(1.5, 0.1, { point: true }), mute: false, shout: true, sweat: 1, look: 0.3 });
  put('finn', RAIL.finn[0], RAIL.finn[1] - 0.3, { ...scared(t, 2), mute: true, look: 0.3 });
  cam(S, c, [4.7, DECK + 1.5, 0.6], [4.85, DECK + 1.2, 3.2], 40);
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a11', -0.15), 'a11: the eye turned, slowly, and it looked right at you', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), [hx, hz] = trailHead(S_('a10', 0.4)), lk = E(U(B.turn, W_('a11', 'looked', 0, 0.4), t));
  flat(FL.trail, hx - 7 * Math.cos(TRAILA), hz - 7 * Math.sin(TRAILA), -TRAILA, { len: 1 });
  sub(hx, PEEKY + 0.03 * Math.sin(t * 2), hz, { look: lerp(-0.8, 0, lk), lookY: -0.3 * lk, glow: 0.2, drill: 0 });
  camW(c, [hx + 0.45, 0.42, hz - lerp(2.9, 2.3, E(k))], [hx + 0.5, 0.2, hz], 28);
  finish(S, c, null); return GR({ vignette: 0.25 });
});
cut(W_('a11', 'looked', 0, 0.5), 'a11: (Finn, frozen)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('finn', RAIL.finn[0], RAIL.finn[1], { ...rest, brows: 'shock', wide: 1, mouth: 0.3, round: 1, mute: true, look: 0, eyeY: 0 });
  cu(S, c, C.finn, { d: -1.8, fov: 30, dy: -0.15 });
  finish(S, c, V(4.4, 2, 3)); return GR();
});
cut(S_('a12', -0.15), 'a12: then it sank, and the bubbles stopped', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), [hx, hz] = trailHead(S_('a10', 0.4)), d = E(U(B.sink1, B.sink1 + 1.4, t));
  flat(FL.trail, hx - 7 * Math.cos(TRAILA), hz - 7 * Math.sin(TRAILA), -TRAILA, { len: 1, fade: U(B.sink1 + 0.5, END('a12', 0.5), t) });
  if (d < 1) sub(hx, lerp(PEEKY, PEEKY - 1.0, d), hz, { look: 0, glow: 0.2, drill: 0 });
  const sp = U(B.sink1 + 0.6, B.sink1 + 1.8, t); if (sp > 0 && sp < 1) prop('splash', hx + 0.5, 0, hz, { u: sp, s: 1.4 });
  crewRail(t, (id) => lean({ look: 0.2, eyeY: -0.6, brows: 'worried', mute: true }), ['finn', 'bosun']);
  camW(c, [lerp(4.6, 4.8, k), 3.5, 1.5], [hx - 0.5, 0.0, hz], 44);
  finish(S, c, V(4.8, 2, 3)); return GR();
});
cutP(S_('a13', -0.1), 'a13: you might think a submarine in 1776 is impossible', picShot('timeline', (t, k) => ({ k: 0.75, q: true })));
cutP(S_('a14', -0.1), 'a14: people going under water in boats 400 years ago', picShot('timeline', (t, k) => ({ k: U(S_('a14'), END('a14'), t) * 0.4, ago: true })));
cutP(S_('a15', -0.1), 'a15: 1620, Cornelis Drebbel rows a leather boat under the Thames', picShot('drebbel', (t, k) => ({ k }), OLD));
cutP(S_('a16', -0.1), 'a16: King James I watched it', picShot('drebbel', (t, k) => ({ k: 0.8, king: t < W_('a16', 'some', 1, -0.2) , ride: t >= W_('a16', 'some', 1, -0.2) }), OLD, [7.4, 7.0]));
cutP(S_('a17', -0.1), 'a17: 1775, David Bushnell builds the Turtle', picShot('bushnell', (t, k) => ({ k }), OLD));
cutP(S_('a18', -0.1), "a18: it didn't have a glass eye, or teeth", picShot('bushnell', { plain: true }, OLD, [7.4, 7.2]));
// the iron monster comes up beside the Kestrel (seen from the sea, the crew behind at the rail)
cut(S_('a19', -0.1), 'a19: right next to the Kestrel the water began to bulge, and something huge came up', (W, t, k, c) => {
  const b = U(B.bulge, B.rise, t), r = E(U(B.rise, B.rise + 2.4, t)), S = deck(W, t, { wind: 0, beast: SHAPE(SUBP.x, SUBP.z, 1.4 * b * (1 - r)) });
  if (r > 0) sub(SUBP.x, lerp(DOWNY, UPY, r) + 0.03 * Math.sin(t * 1.1), SUBP.z, { look: 0.6, wet: 1 - U(B.rise + 2.4, END('a19', 4), t) });
  const sp = U(B.rise + 0.2, B.rise + 2.2, t); if (sp > 0 && sp < 1) { prop('splash', SUBP.x - 1.8, 0, SUBP.z + 0.6, { u: sp, s: 3.4 }); prop('splash2', SUBP.x + 2.0, 0, SUBP.z + 0.4, { u: sp * 0.95, s: 3.0 }); }
  crewRail(t, (id) => ({ ...(r > 0.2 ? scared(t, BK[id]) : lean({ look: 0.1, eyeY: -0.5, brows: 'worried' })), mute: true }));
  camW(c, [lerp(3.6, 3.0, k), 0.9, lerp(21, 20, k)], [3.0, 1.9, 7.5], 46);
  finish(S, c, V(3, 2, 5), 14); return GR();
});
cut(S_('a20', -0.1), 'a20: rivets, a painted mouth full of teeth, and one glass eye on top', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), u = E(k);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { look: 0.4, prop: t * 1.2 });
  const p = t < W_('a20', 'painted', 0, -0.2) ? [SUBP.x - 1.6, 1.0] : t < W_('a20', 'that', 0, -0.2) ? [SUBP.x + 2.3, 0.55] : [SUBP.x + 0.5, 2.4];
  const d = t < W_('a20', 'that', 0, -0.2) ? 4.2 : 3.6;
  camW(c, [p[0] + lerp(-0.4, 0.4, u), p[1] + 0.35, SUBP.z - d], [p[0], p[1], SUBP.z], 34);
  finish(S, c, null); return GR();
});
cut(S_('a21', -0.15), 'a21: then, with a long squeak, the top of the eye began to open', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), op = 0.35 * E(U(B.squeak, END('a21', 0.5), t));
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: op, look: 0.6 });
  camW(c, [SUBP.x + 0.6, 2.75, SUBP.z - lerp(5.0, 4.2, E(k))], [SUBP.x + 0.6, 2.35, SUBP.z], 32);
  finish(S, c, null); return GR();
});

// ===== act 2: Doctor Doom
cut(S_('b1', -0.25), 'b1: Doom — Kneel before me, pirates (the dome swings open, he stands up)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), op = lerp(0.35, 1, E(U(S_('b1', -0.25), S_('b1', 0.6), t))), up = U(S_('b1', -0.1), S_('b1', 1.0), t), pt = t > W_('b1', 'ship', 0, -0.3);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: op, look: 0.6 });
  camDoom(c, [lerp(0.9, 0.7, k), 0.15, -4.4], { fov: 34, dy: 0.25 });
  doomIn(c, up, pt ? { ...doomPoint(0.05), look: -0.25 } : { ...doomRest, look: -0.1 });
  finish(S, c, V(3.4, 1, SUBP.z), 8); return GR();
});
cut(S_('b2', -0.1), "b2: a steel mask, a green hood, and eyes that didn't blink", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1 });
  camDoom(c, [0.05, 0.72, -lerp(2.1, 1.75, E(k))], { fov: 28, dy: 0.68 });
  doomIn(c, 1, { ...doomCross, mute: true, look: 0 });
  finish(S, c, null); return GR({ vignette: 0.22 });
});
cut(S_('b3', -0.1), 'b3: this was Doctor Doom; he had come a long way to steal a ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1, look: 0.6 });
  crewRail(t, (id) => ({ ...cross(id), brows: 'angry', look: 0.1, mute: true }));
  camW(c, [lerp(-9, -7.5, k), 5.0, lerp(27, 25, k)], [3.2, 2.0, 6.5], 36);
  doomIn(c, 1, { ...doomRest, mute: true, look: -0.3 });
  finish(S, c, V(3.2, 2, 6), 14); return GR();
});
cut(S_('b4', -0.2), 'b4: Doom — your captain has one minute; give me this ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), bot = t > W_('b4', 'bottom', 0, -0.4);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1 });
  camDoom(c, [lerp(-0.4, -0.25, k), 0.3, -2.9], { fov: 30, dy: 0.42 });
  doomIn(c, 1, bot ? { armL: { reach: [-0.3, 0.64] }, armR: arm2(0.4, -0.2, { point: true }), look: -0.1, eyeY: -0.4 } : { ...doomPoint(0.1), look: -0.2 });
  finish(S, c, null); return GR();
});
cut(S_('b5', -0.15), 'b5: Captain Crane said no; something much ruder than no', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), rude = t > W_('b5', 'well', 0, -0.2);
  rail('captain', rude ? { view: 'front', armR: arm2(2.75 + 0.1 * Math.sin(t * 9), -0.4), armL: arm2(-0.4, 0.2), brows: 'angry', mouth: 0.75 + 0.2 * Math.sin(t * 17), round: 0.3, mute: true, look: 0.2 } : { ...cross('captain'), brows: 'angry', look: 0.1, mute: true });
  rail('ruth', { ...cross('ruth'), brows: 'neutral', smile: 0.2, look: 0.4, mute: true });
  if (rude) prop('grawlix', RAIL.captain[0] + 0.6, DECK + 2.25, RAIL.captain[1] - 0.12, { t });
  cam(S, c, [1.75, DECK + 1.5, 0.6], [1.65, DECK + 1.35, 3.25], 40);
  finish(S, c, V(2, 2, 3)); return GR();
});
cut(S_('b6', -0.2), 'b6: Haldor — oi, tin face! bite us with your paint?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), laugh = t > W_('b6', 'bite', 0, -0.2);
  rail('bosun', { view: 'front', ...point(0.15), armL: laugh ? { reach: [0.0, 0.62] } : arm2(-0.4, 0.2), brows: laugh ? 'neutral' : 'angry', smile: laugh ? 0.8 : 0.2, shout: true, look: 0.25, bob: laugh ? 0.02 * Math.abs(Math.sin(t * 10)) : 0 });
  cu(S, c, C.bosun, { d: -2.1, fov: 34, side: 0.25, dy: -0.15 });
  finish(S, c, V(5.3, 2, 3)); return GR();
});
cut(S_('b7', -0.2), 'b7: Doom — laugh while you can, little pirates; watch the water', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), w = t > W_('b7', 'watch', 0, -0.2);
  sub(SUBP.x, UPY + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: 1 });
  camDoom(c, [0.2, 0.45, -lerp(2.5, 2.15, E(k))], { fov: 30, dy: 0.5 });
  doomIn(c, 1, w ? { armL: { reach: [-0.3, 0.64] }, armR: arm2(0.7, -0.2, { point: true }), look: -0.3, eyeY: -0.5 } : { armL: { reach: [-0.3, 0.64] }, armR: arm2(2.4, 0.3 + 0.1 * Math.sin(t * 4), { point: true }), look: -0.2 });
  finish(S, c, null); return GR();
});
cut(S_('b8', -0.2), 'b8: the hatch slammed shut, and the iron monster sank straight down', (W, t, k, c) => {
  const dn = E(U(B.slam - 0.6, B.slam, t)), sk = E(U(B.sink2, B.sink2 + 2.6, t)), S = deck(W, t, { wind: 0, beast: SHAPE(SUBP.x, SUBP.z, 1.2 * sk) });
  const op = 1 - E(U(B.slam - 0.1, B.slam + 0.15, t));
  if (sk < 1) sub(SUBP.x, lerp(UPY, DOWNY, sk) + 0.03 * Math.sin(t * 1.1), SUBP.z, { open: op, look: 0.6 });
  camW(c, [lerp(3.4, 3.2, k), 1.2, 18.0], [3.2, 1.0, 10.5], 38);
  if (op > 0.5 && sk < 1) doomIn(c, 1 - dn, { ...doomCross, mute: true, look: -0.2 });
  if (sk > 0.1) prop('bub', SUBP.x + 0.5, -0.05, SUBP.z + 0.2, { t: t * 1.5, n: 16 });
  const sp = U(B.sink2 + 1.4, B.sink2 + 2.8, t); if (sp > 0 && sp < 1) prop('splash', SUBP.x, 0, SUBP.z, { u: sp, s: 2.6 });
  finish(S, c, null); return GR();
});
cut(S_('b9', -0.2), 'b9: Finn — how does a boat go down and come back up?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  rail('finn', { view: 'front', armL: arm2(-0.9, 0.4), armR: t > W_('b9', 'come', 0, -0.2) ? arm2(1.9, 0.3) : arm2(0.6, -0.3), brows: 'worried', look: -0.3 });
  rail('bosun', { ...cross('bosun'), brows: 'worried', look: -0.4, mute: true });
  cu(S, c, C.finn, { d: -2.1, fov: 34, side: 0.35, dy: -0.18 });
  finish(S, c, V(4.6, 2, 3)); return GR();
});
cutP(S_('b10', -0.1), 'b10: the real Turtle: inside, a tank', picShot('turtleCut', { mode: 'tank' }));
cutP(S_('b11', -0.1), 'b11: to dive: a foot valve lets sea water into the tank', picShot('turtleCut', (t, k) => ({ mode: 'dive', k: U(S_('b11', 1.0), END('b11', -0.5), t) })));
cutP(S_('b12', -0.1), 'b12: to come up: pump it out by hand', picShot('turtleCut', (t, k) => ({ mode: 'pump', k: U(S_('b12', 0.6), END('b12', -0.2), t) })));
cutP(S_('b13', -0.1), 'b13: a crank, like bicycle pedals for your hands, spins the propeller', picShot('turtleCut', (t, k) => ({ mode: 'crank', k })));
cutS(S_('b14', -0.1), 'b14: inside it was dark (Doom at his crank in the green glow)', (W, t, k, c) => {
  const I = subIn(W, t, { glow: 1 }), a = t * 3.2, cx = 0.52, cy = 1.25, r = 0.16;
  show(SC.doom, 'doom', 0, 0.35, 0, { view: 'side', dir: 1, armR: { reach: [cx + r * Math.cos(a), cy + r * Math.sin(a)], hold: 'crank', c: [cx, cy] }, armL: { reach: [cx + r * Math.cos(a) - 0.02, cy + r * Math.sin(a) + 0.02] }, look: 0.3, mute: true, lean: 0.1, bob: 0.01 * Math.sin(a) });
  camW(c, [lerp(-0.5, -0.25, k), 1.7, 3.1], [0.2, 1.5, 0], 42);
  finish(null, c, null); return SUBG();
});
cutP(W_('b14', 'foxfire', 0, -0.2), 'b14: foxfire, a fungus that glows in the dark', picShot('foxfire'));
cut(S_('b15', -0.2), "b15: Haldor — so it's a barrel, a grumpy man, and glowing mushrooms", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  rail('bosun', { ...cross('bosun'), brows: 'neutral', lid: 0.35, smile: 0.2, look: -0.4 });
  rail('finn', { ...rest, smile: 0.5, look: 0.4, mute: true });
  cam(S, c, [4.6, DECK + 1.55, 0.7], [4.95, DECK + 1.25, 3.2], 38);
  finish(S, c, V(5, 2, 3)); return GR();
});
cutP(S_('b16', -0.1), 'b16: pretty much; and only about thirty minutes of air', picShot('air30', (t, k) => ({ k: U(W_('b16', 'thirty', 0, -0.3), END('b16'), t) * 0.3 })));
cut(S_('b17', -0.2), 'b17: the deck went very quiet; everyone watched the water; nothing', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, flag: 0, roll: 0.1 });
  crewRail(t, (id) => lean({ look: 0.1 * (BK[id] - 1.5), eyeY: -0.6, brows: 'worried', mute: true }));
  rail('sailor', lean({ look: 0.2, eyeY: -0.6, mute: true }));
  camW(c, [lerp(2.6, 2.4, k), 4.1, lerp(10.6, 10.0, k)], [2.5, 2.75, 3.0], 42);
  finish(S, c, V(2.5, 2, 3), 10); return GR();
});
cut(S_('b18', -0.15), 'b18: then right under your feet: scrape, scrape, scrape', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), sh = shake(t, B.scrape, 0.04), hit = B.scrape.some((s) => t > s && t < s + 0.6);
  put('finn', 4.3, 1.8, { ...rest, armL: arm2(-0.6, 0.3), armR: arm2(0.6, -0.3), brows: 'shock', wide: 1, eyeY: -1, look: 0, mouth: hit ? 0.3 : 0, round: 1, mute: true, bob: sh * 0.5 });
  put('bosun', 5.3, 2.4, { ...scared(t), mute: true, eyeY: -1, look: -0.3 });
  put('captain', 3.0, 0.8, { ...rest, brows: 'shock', eyeY: -1, look: 0.4, mute: true });
  cam(S, c, [4.1 + sh, DECK + 0.5 + sh, -0.4], [4.4, DECK + 1.15, 1.8], 52);
  finish(S, c, V(4.3, 2, 1.8)); return GR();
});
cut(S_('b19', -0.2), "b19: Finn — he's under us! right under the ship!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('finn', 4.3, 1.8, { ...pointDown, armL: arm2(-1.2, 0.3), brows: 'shock', wide: 1, shout: true, look: 0.1 });
  cu(S, c, C.finn, { d: -2.0, fov: 36, side: -0.4, dy: -0.25 });
  finish(S, c, V(4.3, 2, 1.8)); return GR();
});

// ===== act 3: under the ship
const LX = LADDER.x;
cutI(S_('c1', -0.2), 'c1: you ran down the ladder into the dark belly of the ship; Haldor puffing behind', (W, t, k, c) => {
  const I = below(W, t), f = U(S_('c1', 0.0), S_('c1', 1.4), t), h = U(W_('c1', 'haldor', 0, -0.3), END('c1', 0.4), t);
  show(IC.finn, 'finn', lerp(LX + 0.3, LX - 1.2, E(f)), 0, 0.5, f < 1 ? walk(t * 9, { dir: -1, brows: 'worried', mute: true }) : { ...rest, look: 0.4, brows: 'worried', mute: true });
  const hy = lerp(1.4, 0, E(h));
  show(IC.bosun, 'bosun', LX + 0.35 + 0.45 * hy * 0.38, hy, -0.15, { view: 'side', dir: -1, armL: arm2(2.4, 0.3), armR: arm2(2.2, 0.2), legL: [0.3 * Math.sin(t * 8), -0.3], legR: [-0.3 * Math.sin(t * 8), -0.2], sweat: 1, mouth: 0.5 + 0.2 * Math.sin(t * 6), round: 1, brows: 'worried', mute: true });
  camW(c, [lerp(1.6, 1.9, k), 1.25, 1.6], [LX - 0.2, 1.0, 0], 52);
  finish(null, c, null); return ING();
});
cutI(S_('c2', -0.15), 'c2: down here the scraping was loud; something pushing on the planks', (W, t, k, c) => {
  const I = below(W, t), sc = [S_('c2', 1.2), W_('c2', 'pushing', 0, 0)], sh = shake(t, sc, 0.03);
  show(IC.finn, 'finn', 3.2, 0, 0.6, { view: 'side', kneel: 1, dir: 1, bob: -0.185, lean: 0.4, legL: [0.22, -1.79], legR: [0.3, -1.87], armL: { reach: [0.42, 0.1] }, armR: { reach: [0.55, 0.12] }, tilt: 0.3, brows: 'worried', eyeY: -0.6, mute: true });
  show(IC.bosun, 'bosun', 4.4, 0, -0.4, { ...cross('bosun'), brows: 'worried', sweat: 1, eyeY: -0.8, look: -0.3, mute: true });
  camW(c, [3.75 + sh, 0.8 + sh, 2.3], [3.75, 0.62, 0], 46);
  finish(null, c, null); return ING();
});
cutI(S_('c3', -0.15), 'c3: one plank creaked, and a thin line of water began to drip through', (W, t, k, c) => {
  const I = below(W, t), lk = U(B.drip, END('c3', 1.0), t), sh = shake(t, [B.creak], 0.02);
  show(IC.leak, null, 3.6, 0.005, 0.9, { t, u: 0.25 + 0.75 * lk });
  camW(c, [3.4 + sh, 0.5, 1.95], [3.6, 0.16, 0.9], 36);
  finish(null, c, null); return ING();
});
cutI(S_('c4', -0.2), "c4: Haldor — he's drilling a hole in my ship!", (W, t, k, c) => {
  const I = below(W, t);
  show(IC.bosun, 'bosun', 4.2, 0, 0.4, { ...scared(t), armR: arm2(0.9, 0.1, { point: true }), mute: false, shout: true, sweat: 1, eyeY: -0.6, look: -0.3 });
  show(IC.leak, null, 3.6, 0.005, 0.9, { t, u: 1 });
  camW(c, [4.0, 1.3, 2.6], [4.15, 1.3, 0.4], 38);
  finish(null, c, null); return ING();
});
cutP(S_('c5', -0.1), 'c5: the real Turtle had a drill on its roof, a long iron screw', picShot('turtleCut', { mode: 'screw' }));
cutP(S_('c6', -0.1), 'c6: screw it into an enemy ship, leave a bomb hanging on it', picShot('plan', (t, k) => ({ k })));
cutP(S_('c7', -0.1), 'c7: a barrel of gunpowder with a clock inside; boom', picShot('bombCut', (t, k) => ({ k: t > W_('c7', 'boom', 0, -0.1) ? 1 : 0.5 * k })));
// under the Kestrel: the submarine with its drill against the hull
const HULLY = -2.5, UZ = 2.0;
function subUnder(t, push) { const y = HULLY - 4.55 - 0.06 - push; return show(UC.sub, null, 0.8, y, UZ, { t, open: 0, look: 0.5, glow: 1, spin: t * 6, prop: t * 0.5, drill: 1 }); }
cutU(S_('c8', -0.2), 'c8: under the ship, Doctor Doom turned his drill, and turned it', (W, t, k, c) => {
  const U_ = under(W, t), push = 0.12 * Math.max(0, Math.sin(t * 2.6));
  subUnder(t, push);
  show(UC.bub, null, 2.85, HULLY - 0.6, UZ + 0.3, { t, n: 8 });
  camW(c, [lerp(-1.8, -1.2, k), -4.9, 8.4], [1.5, -3.8, UZ], 46);
  finishU(W, c); return UWG();
});
cutS(S_('c9', -0.2), "c9: Doom — turn! why won't it bite?", (W, t, k, c) => {
  const I = subIn(W, t, { glow: 1 }), a = t * 5.5, cx = 0.52, cy = 1.25, r = 0.16;
  show(SC.doom, 'doom', 0, 0.35, 0, { view: 'side', dir: 1, armR: { reach: [cx + r * Math.cos(a), cy + r * Math.sin(a)], hold: 'crank', c: [cx, cy] }, armL: { reach: [cx + r * Math.cos(a) - 0.02, cy + r * Math.sin(a) + 0.02] }, look: 0.4, lean: 0.15, shout: true, bob: 0.015 * Math.sin(a) });
  camW(c, [0.6, 1.8, lerp(2.9, 2.6, k)], [0.25, 1.7, 0], 40);
  finish(null, c, null); return SUBG();
});
cutU(S_('c10', -0.15), 'c10: every time he pushed the drill up, his submarine went down', (W, t, k, c) => {
  const U_ = under(W, t), ph = (t - S_('c10')) * 1.3, push = 0.9 * Math.max(0, Math.sin(ph * PI)) * (0.6 + 0.4 * Math.min(1, ph));
  subUnder(t, push);
  show(UC.bub, null, 2.85, HULLY - 0.6 - push, UZ + 0.3, { t, n: 6 });
  camW(c, [lerp(-0.8, -0.4, k), -5.3, 9.4], [1.2, -4.2, UZ], 46);
  finishU(W, c); return UWG();
});
// Haldor in the rowing boat shoving the Kestrel with his oar (seen along the ship's side from the bow)
const BOAT0 = { x: 2.2, z: 5.6 };
const boatZ = (t) => BOAT0.z + 5.5 * E(U(B.shove, B.shove + 7, t)) + 0.4 * Math.max(0, t - B.shove - 7);
cut(S_('c11', -0.2), 'c11: Haldor had a plan: the rowing boat, an oar, a shove at the ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), p = E(U(B.shove - 0.6, B.shove, t)) * (1 - U(B.shove + 0.3, B.shove + 1.2, t)), z = boatZ(t);
  boat(BOAT0.x, z, t, oarPose(p, { brows: 'angry', mouth: 0.3 * p, mute: true, look: 0.4 }));
  camW(c, [lerp(9.0, 8.4, k), 1.4, 7.0], [2.2, 0.9, 5.0], 36);
  finish(S, c, V(2.2, 1, 6), 8); return GR();
});
cut(S_('c12', -0.15), "c12: the ship didn't move; Haldor did", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), z = boatZ(t);
  boat(BOAT0.x, z, t, { ...oarPose(0.1), brows: 'shock', wide: 1, mouth: 0.4, round: 1, mute: true, look: 0.3 });
  camW(c, [9.5, 1.4, 8.4], [2.2, 0.9, lerp(5.2, 7.6, k)], 40);
  finish(S, c, V(2.2, 1, 8), 8); return GR();
});
cut(S_('c13', -0.2), 'c13: Haldor — oi! come back! somebody grab the boat!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), z = boatZ(t);
  boat(BOAT0.x, z, t, { view: 'front', armL: arm2(-2.5 - 0.1 * Math.sin(t * 8), 0.3), armR: arm2(2.5 + 0.1 * Math.sin(t * 8), -0.3, { hold: 'oar', tip: [1.2, 2.2] }), brows: 'shock', sweat: 1, shout: true, look: -0.3 });
  camW(c, [BOAT0.x + 0.3, 1.45, z - 3.1], [BOAT0.x, 1.05, z], 36);
  finish(S, c, V(2.2, 1, z), 8); return GR();
});
cut(S_('c14', -0.2), "c14: Finn — that's it! push something in the water, it pushes you back!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  rail('finn', { view: 'front', armR: arm2(2.6, 0.2, { point: true }), armL: arm2(-0.5, 0.3), brows: 'neutral', smile: 0.8, happyEyes: 0, look: -0.2 });
  cu(S, c, C.finn, { d: -2.0, fov: 36, side: -0.3, dy: -0.15 });
  finish(S, c, V(4.4, 2, 3)); return GR();
});
cutP(S_('c15', -0.1), 'c15: Isaac Newton, 1687: every push comes with an equal push back', picShot('newton', (t, k) => ({ k: U(W_('c15', 'every', 0, -0.2), END('c15'), t) }), OLD));
cutP(S_('c16', -0.1), 'c16: walking you push the ground back; swimming you push the water back', picShot('walkSwim', (t) => ({ mode: t > W_('c16', 'when', 1, -0.3) ? 'swim' : 'walk' })));
cutP(S_('c17', -0.1), 'c17: on land the ground holds you; under the sea nothing to hold on to', picShot('pushAway', (t, k) => ({ mode: t > W_('c17', 'but', 0, -0.2) ? 'sea' : 'land', k: U(W_('c17', 'every', 0), END('c17'), t) })));
cutU(S_('c18', -0.15), 'c18: and then the scraping stopped', (W, t, k, c) => {
  const U_ = under(W, t), d = E(U(B.stop, END('c18', 1.0), t));
  show(UC.sub, null, 0.8 - 1.2 * d, HULLY - 4.61 - 1.4 * d, UZ, { t, open: 0, look: 0.5, glow: 1, spin: 0, prop: t * 0.5, drill: 1 });
  camW(c, [-1.6, -4.8, 11.5], [0.6, -4.6, UZ], 44);
  finishU(W, c); return UWG();
});
cutS(S_('c19', -0.2), "c19: Doom — if I can't fix it to your ship, I'll just let it go", (W, t, k, c) => {
  const I = subIn(W, t, { glow: 1 }), p = E(U(W_('c19', 'let', 0, -0.4), W_('c19', 'go', 0, 0.2), t)), a = lerp(-0.5, 0.75, p), lc = [0.5, 0.62];
  show(SC.doom, 'doom', 0, 0.35, 0, { view: 'front', armR: { reach: [lc[0] + 0.55 * Math.sin(a), lc[1] + 0.55 * Math.cos(a)], hold: 'lever', c: lc }, armL: { reach: [-0.3, 0.64] }, look: -0.15, shout: true });
  camW(c, [lerp(0.4, 0.3, k), 1.62, lerp(2.8, 2.5, k)], [0.25, 1.45, 0], 42);
  finish(null, c, null); return SUBG();
});
// the bomb pops up beside the Kestrel
const BOMB0 = { x: 5.6, z: 5.3 };
cut(S_('c20', -0.15), 'c20: something came bobbing up beside the Kestrel: a barrel', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), u = E(U(B.pop, B.pop + 0.8, t));
  if (u > 0) { const b = bombAt(BOMB0.x, BOMB0.z, t); b.group.position.y = lerp(-1.4, -0.42, u) + 0.06 * Math.sin(t * 3) * (1 - u); }
  const sp = U(B.pop + 0.4, B.pop + 1.5, t); if (sp > 0 && sp < 1) prop('splash', BOMB0.x, 0, BOMB0.z, { u: sp, s: 0.9 });
  const close = t > B.tick[0] - 0.4;
  if (close) camW(c, [BOMB0.x - 0.1, 0.45, BOMB0.z + 1.6], [BOMB0.x, 0.0, BOMB0.z], 32);
  else camW(c, [lerp(8.8, 8.3, k), 1.6, 9.0], [5.3, 0.25, 4.9], 36);
  finish(S, c, V(5.5, 1, 5), 8); return GR(close ? { vignette: 0.24 } : {});
});

// ===== act 4: the ticking bomb
const finnX = 5.4;
// the bomb and Finn after he dives in: pushes move the bomb out (+z) and Finn back toward the hull
function bombZ(t) { let z = BOMB0.z + 0.6 * E(U(B.dive, B.dive + 1.6, t)); B.push.forEach((p, i) => { z += [1.8, 2.3, 2.8][i] * E(U(p, p + 1.6, t)); }); z += 6.5 * E(U(B.shove2, B.shove2 + 3.5, t)); return z; }
function finnZ(t) { let z = BOMB0.z - 0.55; B.push.forEach((p, i) => { z -= 0.45 * E(U(p, p + 1.0, t)); z += [1.8, 2.3, 2.8][i] * E(U(p + 1.4, p + 3.0, t)); }); return z; }
const boatZ2 = (t) => boatZ(S_('d1')) + 0.25 * (t - S_('d1'));     // still drifting
cut(S_('d1', -0.2), 'd1: Haldor — nobody touch it, nobody breathe on it, nobody even look at it!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), lookAt = t > W_('d1', 'look', 0, -0.3), z = boatZ2(t);
  boat(BOAT0.x + 1.0, z, t, lookAt ? { view: 'front', armL: { reach: [-0.05, 1.32] }, armR: { reach: [0.05, 1.34] }, brows: 'worried', sweat: 1, shout: true, look: 0 }
    : { view: 'front', armL: arm2(-1.7, 0.2), armR: arm2(1.7, -0.2, { hold: 'oar', tip: [1.1, 2.1] }), brows: 'shock', wide: 1, sweat: 1, shout: true, look: -0.3 });
  camW(c, [BOAT0.x + 1.0 + 0.3, 1.45, z - 3.1], [BOAT0.x + 1.0, 1.05, z], 36);
  finish(S, c, V(3, 1, z), 8); return GR();
});
cut(S_('d2', -0.15), 'd2: the clock was ticking; the barrel floating right up against the ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), b = bombAt(BOMB0.x, BOMB0.z - 0.08 * Math.max(0, Math.sin(t * 1.3)), t);
  camW(c, [BOMB0.x + lerp(1.7, 1.4, k), 0.55, BOMB0.z + 0.9], [BOMB0.x - 0.3, 0.1, BOMB0.z - 0.4], 40);
  finish(S, c, V(5.5, 1, 5), 6); return GR();
});
cut(S_('d3', -0.2), "d3: Finn — if pushing sends them away, then I'll push it!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  rail('finn', { view: 'front', armL: { reach: [-0.15, 0.62] }, armR: arm2(1.3, 0.3), brows: 'angry', smile: 0.4, look: -0.1 });
  cu(S, c, C.finn, { d: -2.1, fov: 34, side: 0.3, dy: -0.15 });
  finish(S, c, V(4.4, 2, 3)); return GR();
});
cut(S_('d4', -0.15), 'd4: before anyone could stop you, you dived in', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), s = U(B.dive, B.dive + 0.55, t), [fx] = RAIL.finn, fz = 4.0, TOP = 3.05;   // he jumps up on the rail, then dives
  if (t < B.dive + 0.55) { const y = TOP + 0.4 * Math.sin(PI * Math.min(1, s * 1.6)) - (TOP - WATERLINE + 0.6) * s * s;
    as('fall', 'finn', fx, fz + 2.2 * s, s > 0 ? { spin: lerp(0, 2.9, E(s)), lift: 0.6, view: 'front', armL: arm2(-2.9, 0.1), armR: arm2(2.9, -0.1), legL: [0.1, 0], legR: [-0.1, 0], brows: 'angry', mute: true } : { armL: arm2(-2.9, 0.1), armR: arm2(2.9, -0.1), brows: 'angry', mute: true }, y); }
  const sp = U(B.dive + 0.5, B.dive + 1.7, t); if (sp > 0 && sp < 1) prop('splash', fx, 0, fz + 2.2, { u: sp, s: 2.2 });
  rail('captain', { ...scared(t), armR: arm2(1.6, 0.1), mute: true, look: 0.5 }, 1.0, 0.2);
  bombAt(BOMB0.x, BOMB0.z + 0.6 * E(U(B.dive, B.dive + 1.6, t)), t);
  camW(c, [fx + 2.2, 2.0, lerp(10.6, 10.2, k)], [fx + 0.2, 2.2, 5.0], 46);
  finish(S, c, V(4.4, 2, 4)); return GR();
});
cut(S_('d5', -0.15), 'd5: you swam to the barrel and pushed; it slid away, and you slid back', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), p = E(U(B.push[0] - 0.4, B.push[0], t)) * (1 - U(B.push[0] + 0.5, B.push[0] + 1.4, t)), bz = bombZ(t), fz = finnZ(t);
  bombAt(finnX + 0.05, bz + 0.45, t);
  finnSwim(finnX, fz, t, pushPose(p, { dir: -1 }));
  camW(c, [finnX + 4.6, 0.95, (bz + fz) / 2 + 0.2], [finnX, 0.3, (bz + fz) / 2 + 0.1], 38);
  finish(S, c, V(finnX, 0, fz), 6); return GR();
});
cut(S_('d6', -0.15), 'd6: push, push again; every push sent the bomb further out to sea', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), bz = bombZ(t), fz = finnZ(t);
  let p = 0; for (const q of B.push.slice(1)) p = Math.max(p, E(U(q - 0.4, q, t)) * (1 - U(q + 0.5, q + 1.4, t)));
  bombAt(finnX + 0.05, bz + 0.45, t);
  finnSwim(finnX, fz, t, pushPose(p, { dir: -1 }));
  B.push.slice(1).forEach((q, i) => { const sp = U(q, q + 1.0, t); if (sp > 0 && sp < 1) prop(i ? 'splash2' : 'splash', finnX, 0, bz + 0.5, { u: sp, s: 0.8 }); });
  camW(c, [finnX + 5.6, 1.7, (bz + fz) / 2 - 0.4], [finnX, 0.3, (bz + fz) / 2], 44);
  finish(S, c, V(finnX, 0, fz), 8); return GR();
});
cut(S_('d7', -0.15), 'd7: Haldor, still drifting, gave it one last shove with his oar', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), p = E(U(B.shove2 - 0.5, B.shove2, t)) * (1 - U(B.shove2 + 0.4, B.shove2 + 1.3, t)), bz = bombZ(t);
  const bx = finnX + 0.05, hz = bombZ(B.shove2) - 2.4 - 0.8 * E(U(B.shove2, B.shove2 + 3, t));
  bombAt(bx, bz + 0.45, t);
  boat(bx - 0.6, hz, t, { ...oarPose(p), dir: 1, brows: 'angry', mouth: 0.3 * p, mute: true });
  camW(c, [bx + 5.4, 1.3, (bz + hz) / 2], [bx - 0.3, 0.55, (bz + hz) / 2], 40);
  finish(S, c, V(bx, 0, hz), 8); return GR();
});
cut(S_('d8', -0.15), 'd8: Haldor — and stay away!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), hz = bombZ(B.shove2) - 3.2;
  boat(finnX - 0.55, hz, t, { view: 'front', armL: arm2(-0.5, 0.3), armR: arm2(2.5 + 0.15 * Math.sin(t * 9), -0.3, { hold: 'oar', tip: [0.9, 2.3] }), brows: 'angry', shout: true, look: 0.4 });
  camW(c, [finnX - 0.6, 1.8, hz - 4.2], [finnX - 0.6, 1.4, hz], 36);
  finish(S, c, V(finnX, 0, hz), 6); return GR();
});
// BOOM: the tower of water far out, higher than the masts
const TOWER = { x: 7.0, z: 25 };
cut(S_('d9', -0.3), 'd9: then... boom', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), u = U(B.boom, B.boom + 7.5, t);
  if (t < B.boom) bombAt(TOWER.x, TOWER.z, t);
  if (u > 0) prop('tower', TOWER.x, -0.2, TOWER.z, { u, t });
  crewRail(t, (id) => ({ ...(u > 0 ? scared(t, BK[id]) : lean({ look: 0.2, eyeY: -0.3 })), mute: true }), ['captain', 'ruth', 'finn', 'bosun']);
  camW(c, [lerp(16.0, 15.4, k), 2.2, 0.5], [7.0, 3.5, TOWER.z], 50);
  const fl = t > B.boom ? Math.exp(-(t - B.boom) * 5) : 0;
  finish(S, c, V(1, 2, 2), 14); return GR({ flash: 0.6 * fl });
});
cut(S_('d10', -0.2), 'd10: a tower of water higher than the masts; and then it rained fish', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), u = U(B.boom, B.boom + 7.5, t), rain = t > B.fish - 0.4;
  if (!rain) { prop('tower', TOWER.x, -0.2, TOWER.z, { u, t }); camW(c, [lerp(15.0, 14.2, k), 1.4, 5.0], [TOWER.x, 9, TOWER.z], 56); finish(S, c, V(1, 2, 2), 16); return GR(); }
  const r = (t - B.fish + 0.4) / 3.2;
  rail('captain', { view: 'front', armL: arm2(-2.4, 0.3), armR: arm2(2.4, -0.3), brows: 'shock', wide: 1, mouth: 0.5, round: 1, eyeY: 1, mute: true }, 0, -1.2);
  rail('ruth', { view: 'front', armL: arm2(-0.5, 0.2), armR: arm2(2.4, 0.4, { hold: 'fish' }), smile: 0.8, happyEyes: 1, mute: true }, -0.2, -1.0);
  rail('sailor', { ...scared(t, 3), eyeY: 1, mute: true }, 0.3, -1.4);
  for (let i = 0; i < 3; i++) { const q = PC.rain[i]; q.group.visible = true; q.group.position.set([0.0, 3.4, 1.6][i], DECK + DY - 0.2, [2.0, 1.4, 3.4][i]); q._o = { u: r - i * 0.12, t }; }
  cam(S, c, [3.2, DECK + 1.3, -2.4], [2.0, DECK + 1.6, 2.6], 48);
  finish(S, c, V(1.3, 2, 2)); return GR();
});
// the iron monster comes back up, out of air
const SUB2 = { x: -2.0, z: 11.5 };
cut(S_('d11', -0.2), 'd11: the iron monster came bubbling back up; the hatch flew open; Doom gasped', (W, t, k, c) => {
  const r = E(U(B.up, B.up + 1.8, t)), S = deck(W, t, { wind: 0, beast: SHAPE(SUB2.x, SUB2.z, 1.2 * (1 - r)) }), op = E(U(B.pop2, B.pop2 + 0.35, t));
  if (r > 0) sub(SUB2.x, lerp(DOWNY, UPY, r) + 0.03 * Math.sin(t * 1.1), SUB2.z, { open: op, look: 0.6, wet: 1 - U(B.up + 1.8, B.up + 6, t) });
  else prop('bub', SUB2.x, -0.05, SUB2.z, { t: t * 2, n: 20 });
  camW(c, [lerp(-1.4, -1.7, k), 2.0, 20.0], [SUB2.x + 0.4, 1.6, SUB2.z], 36);
  if (op > 0.2) doomIn(c, E(U(B.pop2, B.pop2 + 0.4, t)), { ...doomRest, armL: arm2(-2.6, 0.3), armR: arm2(2.6, -0.3), mouth: 0.8, round: 0.6, mute: true, bob: 0.03 * Math.sin(t * 7) });
  finish(S, c, null); return GR();
});
cut(S_('d12', -0.15), 'd12: thirty minutes; his air had run out', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), b = Math.sin(t * 4.2);
  sub(SUB2.x, UPY + 0.03 * Math.sin(t * 1.1), SUB2.z, { open: 1 });
  camDoom(c, [0.0, 0.5, -2.4], { fov: 30, dy: 0.5 });
  doomIn(c, 1, { armL: { reach: [-0.2, 0.66] }, armR: { reach: [0.2, 0.68] }, mouth: 0.55 + 0.35 * b, round: 0.7, mute: true, bob: 0.025 * b, headY: 0.01 * b, look: -0.1 });
  finish(S, c, null); return GR();
});
cut(S_('d13', -0.2), 'd13: Doom — this is not over, pirates; Doom will return', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  sub(SUB2.x, UPY + 0.03 * Math.sin(t * 1.1), SUB2.z, { open: 1 });
  camDoom(c, [0.25, 0.3, -2.9], { fov: 30, dy: 0.5 });
  doomIn(c, 1, { ...doomFist(t), look: 0.1 });
  finish(S, c, null); return GR();
});
// cranking away at walking speed (to -x)
const awayX = (t) => SUB2.x - 0.55 * Math.max(0, t - B.away);
cut(S_('d14', -0.15), 'd14: he started cranking away, slowly, very slowly', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), x = awayX(t);
  sub(x, UPY + 0.03 * Math.sin(t * 1.1), SUB2.z, { open: 1, prop: t * 6, head: -1 });
  cam(S, c, [lerp(2.9, 2.5, k), DECK + 1.6, 3.2], [x - 1, 1.4 - DY, SUB2.z], 40);
  doomIn(c, 1, { ...doomCross, mute: true, look: 0.3 });
  finish(S, c, V(1, 2, 3), 10); return GR();
});
cutP(S_('d15', -0.1), "d15: the Turtle's top speed: about three miles an hour, a walk", picShot('speed', (t, k) => ({ k })));
cut(S_('d16', -0.15), 'd16: ten minutes later, still there; an hour later, still cranking', (W, t, k, c) => {
  const late = t > W_('d16', 'an', 0, -0.2), tt = late ? t + 3600 * 0 : t;
  const S = deck(W, t, late ? { wind: 0.1, atmo: A12.sunset, tint: [1.0, 0.9, 0.8] } : { wind: 0 });
  const x = late ? SUB2.x - 9 : SUB2.x - 4.5;
  sub(x - 0.3 * (t - S_('d16')), UPY + 0.03 * Math.sin(t * 1.1), SUB2.z + (late ? 6 : 2), { open: 1, prop: t * 6, head: -1 });
  cam(S, c, [-2.0, DECK + 2.0, 1.4], [x - 3, 1.0 - DY, SUB2.z + 3], 40);
  if (late) glowSun(S, c, 0.5);
  doomIn(c, 1, { ...doomCross, mute: true, look: 0.3 });
  finish(S, c, V(-1, 2, 3), 12); return late ? GOLDG() : GR();
});
cut(S_('d17', -0.2), 'd17: Haldor — should we give him a little push?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.1, atmo: A12.sunset, tint: [1.0, 0.9, 0.8] });
  rail('bosun', { view: 'front', armR: arm2(2.9, -0.2, { hold: 'oar', tip: [0.5, 2.0] }), armL: { reach: [-0.15, 0.62] }, brows: 'neutral', lid: 0.35, smile: 0.5, look: 0.4 }, -4.4, 0);
  rail('finn', { ...rest, smile: 0.6, look: -0.4, mute: true }, -2.8, 0);
  cam(S, c, [1.0, DECK + 1.5, 0.7], [1.3, DECK + 1.2, 3.2], 40);
  finish(S, c, V(2, 2, 3)); return GOLDG();
});

// ===== the true story
cutP(S_('d18', -0.1), 'd18: now the strangest part: almost all of it really happened', picShot('harbor', { k: 0 }, OLD, [8.2, 7.6]));
cutP(S_('d19', -0.1), 'd19: September 1776, New York Harbor: Ezra Lee climbs into the real Turtle', picShot('harbor', (t, k) => ({ k: U(W_('d19', 'climbed', 0, -0.2), END('d19'), t) }), OLD));
cutP(S_('d20', -0.1), 'd20: under HMS Eagle, trying to screw the bomb into its bottom', picShot('eagle', { why: 0 }, OLD));
cutP(S_('d21', -0.1), "d21: the drill wouldn't bite: an iron plate? or pushing itself away?", picShot('eagle', (t) => ({ why: t > W_('d21', 'maybe', 1, -0.2) ? 2 : t > W_('d21', 'maybe', 0, -0.2) ? 1 : 0 }), OLD));
cutP(S_('d22', -0.1), 'd22: at dawn the British rowed out; Lee let the bomb go and cranked away', picShot('dawn', (t, k) => ({ k }), OLD));
cutP(S_('d23', -0.1), 'd23: the bomb went off in the river; nobody hurt', picShot('eastRiver', (t, k) => ({ k: U(S_('d23'), END('d23'), t) }), OLD));
cutP(S_('d24', -0.1), 'd24: Washington: an effort of genius', picShot('washington', (t, k) => ({ k: U(S_('d24', 0.4), W1('d24', 'genius', 0, 0.2), t) }), OLD));

cutP(S_('d25', -0.1), 'd25: 88 years later, the Hunley (1864)', picShot('hunley', {}, OLD));
cutP(W_('d25', 'today', 0, -0.2), 'd25: today submarines stay under for months', picShot('today', (t, k) => ({ k })));
cut(S_('d26', -0.2), 'd26: would you climb into a barrel under the sea? tell us in the comments', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.1, atmo: A12.sunset, tint: [1.0, 0.88, 0.76] });
  sub(-6 - 0.3 * (t - S_('d26')), UPY + 0.03 * Math.sin(t * 1.1), 22, { open: 1, prop: t * 6, head: -1 });
  rail('finn', { ...rest, smile: 0.7, look: 0, eyeY: 0, mute: true });
  cam(S, c, [lerp(4.1, 3.9, E(k)), DECK + 1.4, lerp(0.7, 1.0, E(k))], [2.6, DECK + 1.0, 10.8], 44); glowSun(S, c, 0.6);
  doomIn(c, 1, { ...doomCross, mute: true });
  finish(S, c, V(3, 2, 3), 12); return GOLDG();
});
cut(S_('d27', -0.2), 'd27: Finn — is he still out there, Haldor?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.1, atmo: A12.sunset, tint: [1.0, 0.88, 0.76] });
  rail('finn', { view: 'front', armR: arm2(1.6, 0.1, { point: true }), armL: arm2(-0.3, 0.2), brows: 'neutral', look: 0.4 });
  rail('bosun', { view: 'front', armR: arm2(2.9, -0.2, { hold: 'oar', tip: [0.5, 2.0] }), armL: { reach: [-0.15, 0.62] }, lid: 0.3, look: -0.3, mute: true }, -0.2, 0);
  cam(S, c, [4.7, DECK + 1.5, 0.6], [4.8, DECK + 1.2, 3.2], 40);
  finish(S, c, V(4.8, 2, 3)); return GOLDG();
});
cut(S_('d28', -0.2), 'd28: Haldor — still cranking', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.1, atmo: A12.sunset, tint: [1.0, 0.88, 0.76] }), wide = t > END('d28', 0.3);
  if (!wide) { rail('bosun', { view: 'front', armR: arm2(2.9, -0.2, { hold: 'oar', tip: [0.5, 2.0] }), armL: { reach: [-0.15, 0.62] }, lid: 0.45, smile: 0.2, look: 0.2 }, -0.2, 0);
    cu(S, c, C.bosun, { d: -2.0, fov: 32, dy: -0.12 }); finish(S, c, V(5, 2, 3)); return GOLDG(); }
  const x = -6 - 0.3 * (t - S_('d26'));
  sub(x, UPY + 0.03 * Math.sin(t * 1.1), 22, { open: 1, prop: t * 6, head: -1 });
  camW(c, [x + 4.0, 2.6, 22 - 8.0], [x - 0.8, 1.6, 22], 32); glowSun(S, c, 0.6);

  doomIn(c, 1, { ...doomCross, mute: true, look: 0.4 });
  finish(S, c, null); return GOLDG();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title in the video)
export function overlay() { return []; }

// ------------------------------------------------------------------ the thumbnail (film/js/ep12/thumb.js): Doom huge in the
// hatch of his iron monster right beside the Kestrel, pointing at the crew, the crew screaming at the rail behind him.
// the second thumbnail (the viewer, after the first one: "wtf is that thumbnail"): the iron monster surging up out of
// the sea with Doom in its hatch, huge, both steel fists up and his eyes glowing green; the crew screaming at the rail
// behind him; a low camera on the water so he stands against clear sky. Only the words DOCTOR DOOM go on it.
export function thumbDoom(W, c, v = 'a') {
  const t = 1.3, S = deck(W, t, { wind: 0.5, flag: 0.4 });
  // d: the camera's distance from Doom; up: how far above the hatch rim it sits (low, so he towers over the crew);
  // the camera tilts up just enough to keep the rim below the frame; cx/lx: the camera and its aim to the left of Doom
  const P = { a: { d: 2.7, fov: 32, up: 0.3, cx: 0.8, lx: 0.55 }, b: { d: 2.7, fov: 35, up: 0.3, cx: 0.8, lx: 0.65 },
              c: { d: 3.0, fov: 31, up: 0.35, cx: 0.85, lx: 0.6 }, d: { d: 2.5, fov: 36, up: 0.25, cx: 0.75, lx: 0.6 },
              e: { d: 2.5, fov: 36, up: 0.25, cx: 0.95, lx: 0.72, big: 1.3 }, f: { d: 2.5, fov: 37, up: 0.25, cx: 1.0, lx: 0.72, big: 1.38 } }[v] || {};
  const SX = 5.5, SZ = 7.6;                          // past the mainmast's shrouds, so no rope crosses a face
  sub(SX, UPY, SZ, { open: 1, look: 0.6, wet: 0.4, head: -1, noLid: true, noDrill: true });
  const hx = SX - HATCH[0], hy = UPY + HATCH[1];
  const pitch = (P.fov / 2) * PI / 180 - Math.atan(P.up / P.d) + 0.02, cy = hy + P.up;
  camW(c, [hx - P.cx, cy, SZ + P.d], [hx - P.lx, cy + Math.tan(pitch) * P.d, SZ], P.fov); glowSun(S, c, 0.15);
  doomIn(c, 1, { armL: [-2.7, 0.45], armR: Object.assign([2.0, 0.15], { point: true }), dir: -1, look: -0.5, mouth: 1, glow: 1, mute: true });
  PC.rim.group.visible = false;                       // the rim is below the frame
  for (const g of S.ship.guns || []) g.visible = false;   // a gun muzzle at the bulwark read as a black hole at the frame's foot
  if (P.big) { const g = C.doom.group; g.scale.setScalar(P.big); g.position.y -= 0.85 * (P.big - 1); }   // a touch closer than he is (the waist stays at the rim)
  for (const [id, x, z, k] of [['ruth', 1.4, 3.25, 3], ['captain', 2.12, 3.35, 0], ['finn', 2.82, 3.15, 2], ['bosun', 3.55, 3.3, 1]])
    put(id, x, z, { ...scared(t, k), mouth: 1, round: 1, wide: 1, mute: true, look: 0.5, sweat: 1 }, DECK + 0.45);
  finish(S, c, V(3.6, 2, 6), 16);
  return GR({ exposure: 1.08, sat: 1.32, contrast: 1.08, vignette: 0.14 });
}
export function thumbBig(W, c, v = 'a') {
  const t = 1.3, S = deck(W, t, { wind: 0.5, flag: 0.4 });
  for (const g of S.ship.guns || []) g.visible = true;
  const P = { a: { cam: [1.6, 2.95, 11.8], look: [1.6, 2.9, 0], fov: 44 },
              b: { cam: [1.6, 3.35, 11.8], look: [1.6, 2.65, 0], fov: 44 },
              c: { cam: [1.75, 3.0, 11.35], look: [1.75, 2.95, 0], fov: 48 },
              d: { cam: [1.85, 2.55, 11.1], look: [1.85, 3.05, 0], fov: 48 },
              e: { cam: [1.85, 2.75, 11.0], look: [1.8, 3.0, 0], fov: 50 } }[v] || {};
  sub(3.0, UPY, 9.5, { open: 1, look: 0.6, wet: 0.25, head: -1 });     // the nose (the painted teeth) to the left, the lid swung right
  camW(c, P.cam, P.look, P.fov); glowSun(S, c, 0.15);
  doomIn(c, 1, { ...doomPoint(0.3), dir: -1, look: -0.5, mute: true });
  // the crew screaming at the rail (lifted so they show from the waist up over the bulwark)
  for (const [id, x, z, k] of [['ruth', 0.45, 3.25, 3], ['captain', 1.2, 3.35, 0], ['finn', 2.0, 3.15, 2], ['bosun', 2.8, 3.3, 1]])
    put(id, x, z, { ...scared(t, k), mouth: 1, round: 1, wide: 1, mute: true, look: 0.5, sweat: 1 }, DECK + 0.45);
  finish(S, c, V(3, 2, 5), 16);
  return GR({ exposure: 1.06, sat: 1.3, contrast: 1.08, vignette: 0.16 });
}
