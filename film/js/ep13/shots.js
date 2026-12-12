// LOST LEGENDS — Episode 013: SPEED ABOARD ("What if IShowSpeed joined our pirate crew?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep13_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship. Speed is a cartoon of the streamer IShowSpeed
// (an unofficial fan parody: the toon look 'speed', the voice actor 'streamer'; loud, fast, talks to "chat" — he looks
// straight into the camera when he does — barks, and does his jump-spin celebration). The three speakers (Speed, Bosun
// Haldor and Finn) are on screen, mouths on their own voice, when they talk; Captain Crane and Ruth never speak.
// Morning in the harbour (the pier and the town, sets.js), a sunny day at sea, the fog bank in the afternoon, the fog at
// dusk with the barks and their echoes, the rocks at dawn, the harbour again. The facts are drawn pictures ('pic' set).
// Cold open on the action with the narrator speaking; no title words in the video.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, QDECK, QX, MAINX, FOREX, TOPY, WATERLINE, halfB, topY } from '../ep7/ship.js';
import { A, G, sea, camS, shade, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, splash } from '../toonprops.js';
import { sandglass, cup, leadLine, reel, gull, logChip, rocks, fogBank, barkWave, zoom, swabWater, picture } from './draw.js';
import { buildSpeedSea, PIER } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                 // ship space -> world y (the Kestrel sits at the origin)
const PY = PIER.top - DY;              // the pier's top in ship space

// ------------------------------------------------------------------ light
const SEA = { deep: [0.0, 0.11, 0.18], sss: [0.02, 0.27, 0.32] };
const FOGSEA = { deep: [0.05, 0.08, 0.1], sss: [0.05, 0.1, 0.11] };
const A13 = {
  harbour: { ...A.day, ...SEA, amp: 0.015, cloudCover: 0.16, fogDensity: 0.0008 },
  sail: { ...A.day, ...SEA, amp: 0.045, cloudCover: 0.18 },
  noon: { ...A.noon, ...SEA, amp: 0.05, cloudCover: 0.14 },
  // the afternoon: still sunny, a white wall far out on the sea
  pm: { ...A.day, ...SEA, amp: 0.04, cloudCover: 0.2, horizonFog: 0.3, fogDensity: 0.0016 },
  // inside the fog (daylight): everything past ~25 m is white
  fog: { ...A.day, ...FOGSEA, zenith: [0.66, 0.7, 0.74], horizon: [0.8, 0.83, 0.86], fog: [0.8, 0.83, 0.86], fogDensity: 0.045,
    sunColor: [0.6, 0.6, 0.6], sunSize: 3, cloud: [0.85, 0.87, 0.9], cloudCover: 1, horizonFog: 1, amp: 0.03,
    light: [1.0, 1.0, 1.02], lightIntensity: 1.5, sky: [0.75, 0.78, 0.82], ground: [0.5, 0.5, 0.5], hemi: 1.5 },
  thick: null,                         // set below: the fog at its thickest (on the main top)
  // the fog at dusk (the barks): blue-grey
  dusk: { ...A.day, ...FOGSEA, zenith: [0.2, 0.24, 0.31], horizon: [0.33, 0.37, 0.43], fog: [0.33, 0.37, 0.43], fogDensity: 0.05,
    sunColor: [0.3, 0.3, 0.35], sunSize: 3, cloud: [0.35, 0.38, 0.44], cloudCover: 1, horizonFog: 1, amp: 0.035,
    light: [0.75, 0.82, 1.0], lightIntensity: 1.2, sky: [0.45, 0.5, 0.62], ground: [0.25, 0.26, 0.3], hemi: 1.1, deep: [0.02, 0.04, 0.06], sss: [0.02, 0.05, 0.06] },
  dawn: { ...A.dawn, amp: 0.03, fogDensity: 0.004, horizonFog: 0.45 },
};
A13.thick = { ...A13.fog, fogDensity: 0.11 };
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const FOGG = (extra = {}) => GR({ sat: 1.0, contrast: 1.02, bloom: 0.2, thresh: 1.0, vignette: 0.22, ...extra });
const DUSKG = (extra = {}) => GR({ exposure: 1.15, sat: 0.95, contrast: 1.06, bloom: 0.2, thresh: 0.9, vignette: 0.32, tint: [0.95, 0.98, 1.05], ...extra });
const DAWNG = (extra = {}) => GR({ exposure: 1.04, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.22, ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const TFOG = [0.92, 0.94, 0.97], TDUSK = [0.66, 0.72, 0.84], TDAWN = [1.04, 0.94, 0.86];

// ------------------------------------------------------------------ the cast and where things are
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'speed'];
const SAY = { haldor: 'bosun', finn: 'finn', speed: 'speed' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, speed: 4 };
// deck (ship space): guns at x -6.6, -1.2, 3.0 on both sides, the mainmast at 0.6, the bell frame at (1.9, -1.6), coils
// at (0.3, -2.9) (8.0, 2.9) (-7.2, -2.9), barrels at (-1.1, 2.75) (-0.4, 3.0), crates at (6.2, 2.6) (6.3, 1.55), the
// fore hatch x 3.7..4.9, the main hatch at x -3.6. The rails at z +-4.0 (narrower at the bow: 1.8 at x 12). The
// quarterdeck (QDECK) from x -9 aft, the wheel at (-11, 0), the stern lantern's post at (-13.2, 0).
const RAIL = { captain: [2.0, 3.3], ruth: [1.1, 3.2], finn: [4.4, 3.35], bosun: [5.3, 3.05], speed: [-0.2, 3.1] };
const PORT = { speed: [5.0, -3.1], finn: [4.2, -2.6], bosun: [-0.1, -3.05], captain: [1.3, -3.2], ruth: [-2.2, -3.0] };
const BOW = [11.0, 0.0];               // Speed at the bow (barking ahead)
const COIL = [0.3, -2.9];              // Haldor's nap
const BELL = [1.9, -1.6];
const QD = { finn: [-13.6, 1.3], bosun: [-12.3, -1.9], speed: [-11.9, 1.4], ruth: [-11.6, -2.2] };   // on the quarterdeck, by the stern rail
// the harbour scenes: aft of the mainmast, round the main hatch (x -4.3..-2.9, z -0.8..0.8), clear of the guns at -6.6
// and -1.2; close-ups from -z, so the starboard bulwark and the town are behind them
const H = { speed: [-4.2, 1.5], bosun: [-2.8, 1.8], finn: [-5.3, 0.9], captain: [-2.8, 1.8], ruth: [-5.6, -1.3] };
// the scenes at sea: the fore deck, port side (between the gun at 3.0 and the foremast's shrouds from 6.4, clear of the
// fore hatch at x 3.7..4.9, z -0.6..0.6); close-ups from +z, so the port bulwark and the sea are behind them
const F = { speed: [5.2, -1.4], bosun: [6.2, -0.6], finn: [4.3, -2.2], captain: [3.6, -1.0], ruth: [6.7, -2.4] };
const LAND = H.speed;                  // where Speed lands on the deck

let C = {}, PC = {}, ALL = [], WORLD = null, ROPE = null;
let NOW = 0, TINT = [1, 1, 1];

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildSpeedSea(), sh = S.ship.group;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  C.speed2 = add(toon('speed', 500));                                     // a second Speed (the climb race, the far end of a run)
  C.finn2 = add(toon('finn', 500));
  C.dock = add(toon('speed', 500, { box: [2.4, 2.6] }), S.scene);         // Speed on the pier and in the air (world)
  // prop cards
  PC.gull = add(propCard(0.8, 0.6, 500, (x, o) => { x.save(); x.scale(o.dir || 1, 1); gull(x, o); x.restore(); }));
  PC.chip = add(propCard(0.6, 0.5, 400, (x, o) => logChip(x, o)), S.scene);
  PC.lead = add(propCard(0.3, 0.3, 400, (x, o) => { x.save(); x.translate(0, 0.08); leadLine(0, 0.0)(x, [0, 0.16], 0, 'back'); x.restore(); }), S.scene);
  PC.rocks = add(propCard(16, 6, 70, (x, o) => rocks(x, { ...o, w: 16 })), S.scene);
  PC.cliff = add(propCard(80, 26, 14, (x, o) => cliffs(x, o)), S.scene);
  PC.fog = add(propCard(160, 26, 10, (x, o) => fogBank(x, { ...o, w: 160, h: 26 })), S.scene);
  PC.fog2 = add(propCard(160, 26, 10, (x, o) => fogBank(x, { ...o, w: 160, h: 26 })), S.scene);
  PC.wave = add(propCard(3.2, 1.6, 300, (x, o) => barkWave(x, { ...o, w: 1.5 })));
  PC.zoom = add(propCard(1.4, 1.6, 300, (x, o) => { x.save(); x.scale(o.dir || 1, 1); zoom(x, o); x.restore(); }));
  PC.zoomW = add(propCard(1.4, 1.6, 300, (x, o) => { x.save(); x.scale(o.dir || 1, 1); zoom(x, o); x.restore(); }), S.scene);
  PC.water = add(propCard(2.6, 0.8, 300, (x, o) => swabWater(x, o)));
  PC.splash = add(propCard(2.4, 1.8, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 1.5)), S.scene);
  // the log line from the stern to the log in the water
  ROPE = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8a37a }));
  ROPE.visible = false; S.scene.add(ROPE);
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
  return WORLD;
}

// dark cliffs far off in the fog (a flat card)
function cliffs(x, o = {}) {
  x.beginPath(); x.moveTo(-40, 0); const P = [[-40, 6], [-34, 14], [-27, 17], [-20, 22], [-12, 19], [-6, 24], [2, 21], [9, 25], [16, 18], [24, 20], [31, 13], [40, 9]];
  for (const [a, b] of P) x.lineTo(a, b); x.lineTo(40, 0); x.closePath(); x.fillStyle = o.color || '#34383e'; x.fill();
  x.lineWidth = 0.3; x.strokeStyle = '#1c1e22'; x.stroke();
}

// ------------------------------------------------------------------ helpers
const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.6; return u < 0.12 ? 1 : 0; };
const SPEAKS = {}; for (const [id, w] of Object.entries(WHO)) if (SAY[w]) (SPEAKS[SAY[w]] ||= []).push(id);
function lipAt(id, t0, t) {
  const L = LIP[id]; if (!L) return null; const f = (t - t0) * 24; if (f < 0 || f >= L.m.length - 1) return null;
  const i = Math.floor(f), k = f - i, g = (a) => a[i] * (1 - k) + a[i + 1] * k;
  let e = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(L.m.length - 1, i + 4); j++) { e += L.m[j]; n++; }
  return [g(L.m), g(L.r), e / n];
}
function lipOf(tid, t) {
  for (const id of SPEAKS[tid] || []) { const r = lipAt(id, T[id][0], t); if (r) return r; }
  if (tid === 'speed') { const r = lipAt('d3', B.bark4, t); if (r) return r; }       // the bark to the right (a sound effect: his d3 take)
  return null;
}
function show(c, tid, x, y, z, o = {}) { c.group.visible = true; c.group.position.set(x, y, z); c._o = o; c._tid = tid; return c; }
const put = (id, x, z, o = {}, y = DECK) => show(C[id], id, x, y, z, o);
const at = (id, P, o = {}, dx = 0, dz = 0) => put(id, P[0] + dx, P[1] + dz, o);
const as = (card, tid, x, z, o = {}, y = DECK) => show(C[card], tid, x, y, z, o);
const qd = (id, o = {}, dx = 0, dz = 0) => put(id, QD[id][0] + dx, QD[id][1] + dz, o, QDECK);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = c._o.mute ? null : lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...(o.tint || TINT));
}
function finish(S, cam, at_, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { const o = c._o || {}; c.pose({ t: NOW, ...o }); c.tint(...(o.tint || TINT)); c.mat.opacity = o.opacity ?? 1; }
    c.face(cam);
    const sq = c._o && c._o.squeeze; c.card.scale.x = sq == null ? 1 : Math.max(0.08, sq);     // the spin: the card turns edge-on and back
    // a jump: the whole card goes up (a big 'lift' inside the drawing would cut the hair off at the card's top edge);
    // the shadow stays on the deck
    const rise = (c._o && c._o.rise) || 0; c.group.position.y += rise; if (c.shadow) c.shadow.position.y = 0.02 - rise;
  }
  if (at_ && S && S.sun) shade(S, at_, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
// a close-up from the side: the camera at angle ang (0: from +z, PI/2: from +x) round the card, d away
function cuA(S, c2, c, ang, { d = 1.8, up = 0, fov = 34, dy = -0.08, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)), V(p.x, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };

// one frame on the sea. o: atmo, wind (0 flat sails .. 1 full), speed, harbour (the pier and the town), heading, tint
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A13.sail;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.3, wind: o.wind ?? 0.7, flag: o.flag ?? 0.4, sand: 0, heel: o.heel || 0, heading: o.heading || 0 });
  S.U.uAmp.value = atmo.amp;
  S.pier.visible = !!o.harbour; S.backdrop.pose({});
  for (const b of S.ship.qBarrels || []) b.visible = false;
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); c.card && (c.card.scale.x = 1); }
  ROPE.visible = false;
  TINT = o.tint || (atmo === A13.fog || atmo === A13.thick ? TFOG : atmo === A13.dusk ? TDUSK : atmo === A13.dawn ? TDAWN : [1, 1, 1]);
  return S;
}
const fogDeck = (W, t, o = {}) => deck(W, t, { atmo: A13.fog, wind: 0.3, flag: 0.15, roll: 0.25, ...o });
const duskDeck = (W, t, o = {}) => deck(W, t, { atmo: A13.dusk, wind: 0.35, flag: 0.15, roll: 0.25, ...o });
const harbour = (W, t, o = {}) => deck(W, t, { atmo: A13.harbour, harbour: true, roll: 0, wind: 0.2, flag: 0.3, ...o });
function pic(W, name, o) { W.pic.draw(name, o); }
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);
const picShot = (name, o = {}, g = PICG, z = [7.8, 7.4]) => (W, t, k, c) => { pic(W, name, { t, k, ...(typeof o === 'function' ? o(t, k) : o) }); PICCAM(c, k, ...z); return g(); };
// a rope between two world points
function rope(a, b) { ROPE.visible = true; ROPE.position.copy(a); ROPE.lookAt(b); ROPE.scale.set(1, 1, a.distanceTo(b)); }
const L2W = (S, v) => S.ship.group.localToWorld(v.clone());

// ------------------------------------------------------------------ poses
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const arm2 = (a, b, extra = {}) => Object.assign([a, b], extra);
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const hips = (id) => { const y = LOOKS[id].hip + 0.04, w = LOOKS[id].body === 'belly' ? 0.36 : 0.24; return { armL: { reach: [-w, y] }, armR: { reach: [w, y] } }; };
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const point = (up = 0) => ({ armR: arm2(1.55 + up, 0.05, { point: true }) });
const pointL = (up = 0) => ({ armL: arm2(-1.55 - up, -0.05, { point: true }) });
const scared = (t, k = 0) => ({ armL: arm2(-2.6 - 0.04 * Math.sin(t * 9 + k), 0.2), armR: arm2(2.6 + 0.04 * Math.sin(t * 9 + k), -0.2), brows: 'shock', wide: 1, mouth: 0.6, round: 0.8, lid: 0 });
const worried = { armL: [-0.25, 0.3], armR: [0.25, -0.3], brows: 'worried' };
// Speed: big grin, one hand going on the words; to chat = straight into the camera
const hype = (t, o = {}) => (g) => ({ smile: 0.8, brows: 'shock', look: 0, armL: [-0.35, 0.15], armR: [1.1 + 0.4 * g + 0.1 * Math.sin(t * 6), 0.5], ...o });
const hype2 = (t, o = {}) => (g) => ({ smile: 0.85, brows: 'shock', look: 0, armL: [-1.2 - 0.5 * g, 0.4], armR: [1.2 + 0.5 * g, -0.4], bob: 0.02 * g, ...o });
const bark = (t, o = {}) => ({ brows: 'angry', shout: 1, smile: 0.2, armL: [-0.55, 0.5], armR: [0.55, -0.5], bob: 0.015 * Math.abs(Math.sin(t * 9)), ...o });
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
function run(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', lean: 0.22, bob: 0.05 * Math.abs(s) - 0.02, legL: [0.75 * s, -0.25 - 1.2 * Math.max(0, c)], legR: [-0.75 * s, -0.25 - 1.2 * Math.max(0, -c)], armL: [-0.9 * s, -1.2], armR: [0.9 * s, -1.2], smile: 0.8, brows: 'angry', mouth: 0.3, ...o }; }
// the celebration, u from the take-off: a crouch, a jump with a half spin (the card turns edge-on and back), a landing with
// the arms out wide and down, the chest out
function celeb(u, o = {}) {
  if (u < 0.25) { const k = u / 0.25; return { bob: -0.1 * k, armL: [-0.4 * k, 0.6 * k], armR: [0.4 * k, -0.6 * k], legL: [0.1, -0.5 * k], legR: [-0.1, -0.5 * k], smile: 0.8, brows: 'angry', ...o }; }
  if (u < 0.95) { const k = (u - 0.25) / 0.7, ph = PI * k, sq = Math.abs(Math.cos(ph));
    return { rise: 0.75 * Math.sin(PI * k), squeeze: sq, view: sq < 0.35 ? 'side' : 'front', dir: 1, armL: [-1.4, 0.3], armR: [1.4, -0.3], legL: [0.15, -0.6], legR: [-0.15, -0.6], smile: 0.9, mouth: 0.5, round: 0.8, brows: 'shock', ...o }; }
  const k = clamp((u - 0.95) / 0.2);
  return { bob: -0.09 * (1 - 0.5 * k), armL: [-1.15, 0.0], armR: [1.15, 0.0], legL: [0.32, -0.25], legR: [-0.32, -0.25], smile: 0.9, mouth: 0.7, round: 0.9, brows: 'shock', happyEyes: 0, ...o };
}
// lying flat on the back, seen from the side (head to -x of the card when dir 1)
const lie = (o = {}) => ({ view: 'side', dir: 1, spin: PI / 2, lift: 0.17, armL: [0.2, 0.2], armR: [-0.3, 0.1], legL: [0.1, -0.1], legR: [-0.05, -0.2], ...o });
// climbing (front view on the shrouds): hands up in turn, knees up in turn
const climb = (t, k = 0, o = {}) => { const s = Math.sin(t * 7 + k); return { armL: arm2(-2.5 - 0.25 * s, 0.4), armR: arm2(2.5 - 0.25 * s, -0.4), legL: [-0.1, -0.5 - 0.5 * Math.max(0, s)], legR: [0.1, -0.5 - 0.5 * Math.max(0, -s)], bob: 0.02 * s, ...o }; };
const cling = (o = {}) => ({ armL: arm2(-2.4, 0.4), armR: arm2(2.4, -0.4), legL: [-0.1, -0.6], legR: [0.1, -0.4], ...o });
// the chip log held up in a fist
const chipHold = (x, h, a, layer) => { if (layer !== 'back') return; x.save(); x.translate(h[0], h[1] - 0.24); x.scale(0.75, 0.75); logChip(x, {}); x.restore(); };
const bucketR = { armR: { reach: [0.32, 0.55], hold: 'bucket' } };

// a Speed card in the air between two points (ship space), u 0..1; apex h above the straight line
function hop(card, tid, a, b, u, hgt, o = {}) {
  const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + 4 * hgt * u * (1 - u), z = lerp(a[2], b[2], u);
  return show(C[card], tid, x, y, z, o);
}

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at_, name, run_, set = 'sea') => CUTS.push({ at: at_, name, set, run: run_ });
const cutP = (at_, name, run_) => cut(at_, name, run_, 'pic');

// the gull: on the rail (sit), or flying off with or without the biscuit
const gullAt = (x, y, z, o = {}) => prop('gull', x, y, z, { t: NOW, ...o });

// ===== the cold open (no title words): the fog at dusk, Speed at the bow barking, the crew frozen behind him
const fogCrew = (t, o = {}) => { put('finn', 10.0, -1.4, { ...worried, mute: true, look: 0.5, ...o }); put('bosun', 8.9, -0.9, { ...worried, mute: true, look: 0.5, ...o }); };
cut(0, 'open: what if the loudest, fastest streamer joined your crew for one day (the Kestrel creeping through the fog)', (W, t, k, c) => {
  const S = duskDeck(W, t);
  at('speed', BOW, { ...worried, look: 0.3, mute: true, view: 'side', dir: 1 }); fogCrew(t);
  cam(S, c, [lerp(8.4, 8.7, k), DECK + 2.2, lerp(2.7, 2.5, k)], [10.4, DECK + 1.2, -0.5], 46);
  finish(S, c, V(10, 2, -0.5), 10); return DUSKG();
});
cut(W_('o1', 'joined', 0, -0.25), 'open: ... joined your pirate crew (Speed lands on the deck, sunny morning)', (W, t, k, c) => {
  const S = harbour(W, t), u = U(W_('o1', 'joined', 0, -0.25), W_('o1', 'joined', 0, 0.55), t);
  if (u < 1) hop('dock', 'speed', [LAND[0] - 0.6, PIER.top, 6.5], [LAND[0], DECK + DY, LAND[1]], E(u), 1.6, { armL: [-2.6, 0.3], armR: [2.6, -0.3], legL: [0.3, -1.0], legR: [-0.2, -0.9], smile: 0.9, brows: 'shock', mouth: 0.5, mute: true });
  else at('speed', LAND, { ...cheer(t, 0), mute: true, look: 0 });
  at('finn', H.finn, { ...scared(t, 2), mute: true, look: 0.3 });
  cam(S, c, [LAND[0] - 0.2, DECK + 1.7, -1.6], [LAND[0], DECK + 1.9, 3.0], 52); glowSun(S, c, 0.2);
  finish(S, c, V(LAND[0], 2, 1)); return GR();
});
cut(S_('o2', -0.1), 'open: and that night, in thick fog (the ship in the fog)', (W, t, k, c) => {
  const S = duskDeck(W, t);
  camW(c, [lerp(-17, -15, k), 5.5, lerp(-14, -12, k)], [2, 3, 0], 42);
  finish(S, c, null); return DUSKG();
});
cut(W_('o2', 'one', 0, -0.2), 'open: one bark was all that stood between your ship and the rocks (rocks in the fog ahead)', (W, t, k, c) => {
  const S = duskDeck(W, t);
  prop('rocks', 30, -0.5, 1.5, { t, opacity: 0.55 });
  cam(S, c, [lerp(9.5, 10.5, k), DECK + 2.6, 2.2], [30, 1.2, 1.0], 38);
  finish(S, c, null); return DUSKG();
});
cut(S_('o3', -0.15), 'open: Speed barks at the fog — Woof! Woof! Woof!', (W, t, k, c) => {
  const S = duskDeck(W, t), sp = at('speed', BOW, bark(t, { view: 'side', dir: 1 }));
  const u = ((t - S_('o3')) / 0.55) % 1; if (t > S_('o3')) prop('wave', BOW[0] + 0.55, DECK + 0.75, BOW[1], { u });
  cuA(S, c, sp, -0.95, { d: 2.4, fov: 38, dy: -0.25 });
  finish(S, c, V(11, 2, 0)); return DUSKG();
});
cut(S_('o4', -0.15), "open: that's IShowSpeed — well, a cartoon of him (sunny, his celebration)", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), u = (t - S_('o4', 0.1)) / 1.4;
  at('speed', F.speed, u > 0 && u < 1.4 ? celeb(u, { mute: true }) : { ...cheer(t, 1), mute: true });
  cam(S, c, [F.speed[0], DECK + 1.1, F.speed[1] + 3.4], [F.speed[0], DECK + 1.25, F.speed[1]], 44); glowSun(S, c, 0.3);
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(W_('o4', 'and', 0, -0.2), "open: by the end, you'll know how a bark can see through fog (Finn and Speed, the fog)", (W, t, k, c) => {
  const S = duskDeck(W, t);
  at('speed', BOW, { ...worried, look: 0.6, mute: true, view: 'side', dir: 1 }); put('finn', 9.6, -0.9, { ...worried, look: 0.6, mute: true });
  cam(S, c, [lerp(7.8, 8.2, k), DECK + 1.5, lerp(2.2, 1.9, k)], [10.6, DECK + 1.3, -0.4], 40);
  finish(S, c, V(10, 2, 0)); return DUSKG();
});

// ===== act 1: the new crewman (the harbour)
cut(S_('a1', -0.4), 'a1: once again, you are Finn (morning in the harbour)', (W, t, k, c) => {
  const S = harbour(W, t);
  const f = at('finn', H.finn, { ...rest, armR: arm2(2.55, 0.25 + 0.45 * Math.sin(t * 10)), smile: 0.8, look: 0.05, mute: true });
  cu(S, c, f, { d: lerp(-2.4, -2.0, E(k)), fov: 34, up: 0.1, dy: -0.22 });
  finish(S, c, V(H.finn[0], 2, H.finn[1])); return GR();
});
cut(S_('a2', -0.15), 'a2: that morning, leaving the harbour (wide: the Kestrel by the pier, the town)', (W, t, k, c) => {
  const S = harbour(W, t, { wind: 0.5 });
  cam(S, c, [lerp(-30, -26, k), lerp(9, 8, k), lerp(-26, -22, k)], [0, 2.5, 6], 42); glowSun(S, c, 0.2);
  finish(S, c, V(0, 2, 4), 18); return GR();
});
// on the pier: a camera out on the water, looking at the pier with the Kestrel behind it
cut(W_('a2', 'somebody', 0, -0.3), 'a2: somebody came running down the dock — fast, really fast', (W, t, k, c) => {
  const S = harbour(W, t), u = U(W_('a2', 'somebody', 0, -0.3), S_('a3', 0.4), t), x = lerp(-19, LAND[0] - 2.2, u);
  show(C.dock, 'speed', x, PIER.top, 7.4, run(t * 15, { dir: 1, mute: true }));
  prop('zoomW', x - 0.4, PIER.top + 0.1, 7.4, { t, dir: 1 });
  camW(c, [x + 2.5, 2.3, 14.5], [x + 0.6, 1.9, 7.4], 40); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('a3', -0.1), 'a3: he jumped the gap ...', (W, t, k, c) => {
  const S = harbour(W, t), u = U(B.jump, B.jump + 0.85, t);
  if (u <= 0) { const x = lerp(LAND[0] - 2.4, LAND[0] - 0.6, U(S_('a3', -0.1), B.jump, t)); show(C.dock, 'speed', x, PIER.top, 7.0, run(t * 15, { dir: 1, mute: true })); }
  else if (u < 1) hop('dock', 'speed', [LAND[0] - 0.6, PIER.top, 6.5], [LAND[0], DECK + DY, LAND[1]], u, 1.6, { armL: [-2.6, 0.3], armR: [2.6, -0.3], legL: [0.3, -1.0], legR: [-0.2, -0.9], smile: 0.9, brows: 'shock', mouth: 0.4, mute: true });
  camW(c, [LAND[0] + 1.2, 2.6, 13.5], [LAND[0] - 0.2, 2.2, 5.0], 46); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(W_('a3', 'landed', 0, -0.25), "a3: ... and landed on the deck like he'd done it a hundred times", (W, t, k, c) => {
  const S = harbour(W, t), u = U(B.land - 0.25, B.land, t), l = U(B.land, B.land + 0.4, t);
  if (u < 1) hop('dock', 'speed', [LAND[0], DECK + DY + 1.2, LAND[1] + 0.9], [LAND[0], DECK + DY, LAND[1]], u, 0.1, { armL: [-2.6, 0.3], armR: [2.6, -0.3], legL: [0.3, -1.0], legR: [-0.2, -0.9], smile: 0.9, mute: true });
  else at('speed', LAND, { bob: -0.1 * (1 - l), armL: [-1.2 + 0.4 * l, 0.2], armR: [1.2 - 0.4 * l, -0.2], legL: [0.25, -0.4 * (1 - l)], legR: [-0.25, -0.4 * (1 - l)], smile: 0.9, brows: 'shock', mute: true });
  at('finn', H.finn, { ...(l > 0 ? scared(t, 2) : rest), mute: true, look: 0.4 });
  at('bosun', H.bosun, { ...(l > 0 ? scared(t, 1) : cross('bosun')), mute: true, look: -0.5 });
  cam(S, c, [LAND[0] + 0.1, DECK + 1.6, -2.6], [LAND[0], DECK + 1.1, 1.5], 50); glowSun(S, c, 0.2);
  finish(S, c, V(LAND[0], 2, 1.5)); return GR();
});
cut(S_('a4', -0.1), 'a4: Speed — Yo, chat! I\'m on a real pirate ship! Let\'s go!', (W, t, k, c) => {
  const S = harbour(W, t), lg = t > W_('a4', 'let', 0, -0.1);
  const sp = at('speed', LAND, lg ? hype2(t) : hype(t));
  cu(S, c, sp, { d: -2.0, fov: 38, up: 0.05, dy: -0.2 });
  finish(S, c, V(LAND[0], 2, LAND[1])); return GR();
});
cut(S_('a5', -0.15), "a5: Haldor — Who's Chat? Who is he talking to?", (W, t, k, c) => {
  const S = harbour(W, t);
  const h = at('bosun', H.bosun, { ...worried, look: t > W_('a5', 'who', 1, -0.2) ? 0.7 : -0.6, armR: arm2(1.1, 1.2) });
  at('speed', LAND, { ...hype(t)(0.5 + 0.5 * Math.sin(t * 3)), mouth: 0.3 * Math.abs(Math.sin(t * 7)), mute: true });
  cu(S, c, h, { d: -2.3, fov: 34, side: -0.5, dy: -0.15 });
  finish(S, c, V(H.bosun[0], 2, H.bosun[1])); return GR();
});
cut(S_('a6', -0.1), 'a6: you looked around; nobody called Chat', (W, t, k, c) => {
  const S = harbour(W, t), lk = Math.sin(t * 1.8);
  at('finn', H.finn, { ...rest, look: lk, mute: true, brows: 'worried' });
  at('bosun', H.bosun, { ...cross('bosun'), look: -lk * 0.8, mute: true, brows: 'worried' });
  cam(S, c, [lerp(-4.2, -4.0, k), DECK + 1.5, -2.6], [-4.1, DECK + 1.2, 1.4], 48);
  finish(S, c, V(-4, 2, 1.3)); return GR();
});
cut(W_('a6', 'speed', 0, -0.2), 'a6: Speed talked to Chat all day (he waves into the camera)', (W, t, k, c) => {
  const S = harbour(W, t), sp = at('speed', LAND, { ...hype(t)(0.6 + 0.4 * Math.sin(t * 3)), mouth: 0.35 + 0.3 * Math.abs(Math.sin(t * 8)), mute: true });
  cu(S, c, sp, { d: -1.7, fov: 36, dy: -0.12, side: -0.15 });
  finish(S, c, V(LAND[0], 2, LAND[1])); return GR();
});
cut(S_('a7', -0.15), 'a7: Captain Crane looked at the red shirt with the big number seven', (W, t, k, c) => {
  const S = harbour(W, t), nod = t > W_('a7', 'nodded', 0, -0.2) && t < W_('a7', 'nodded', 0, 0.6);
  const cp = at('captain', H.captain, { ...cross('captain'), look: -0.5, brows: 'neutral', headY: nod ? -0.03 * Math.abs(Math.sin((t - W_('a7', 'nodded')) * 9)) : 0, smile: t > W_('a7', 'nodded') ? 0.3 : 0, mute: true });
  at('speed', LAND, { armL: { reach: [-0.08, 1.0] }, armR: { reach: [0.08, 1.0] }, smile: 0.9, brows: 'shock', look: 0.5, mute: true });
  if (t < W_('a7', 'on', 1, -0.2)) cam(S, c, [lerp(-3.6, -3.4, k), DECK + 1.4, -1.4], [-3.5, DECK + 1.2, 1.6], 44);
  else cu(S, c, cp, { d: -2.0, fov: 34, side: 0.3 });
  finish(S, c, V(-3.5, 2, 1.6)); return GR();
});
cut(S_('a9', -0.15), 'a9: Haldor — Right, new boy. Grab a bucket. You\'re swabbing the deck.', (W, t, k, c) => {
  const S = harbour(W, t, { wind: 0.6, flag: 0.5 }), h = at('bosun', H.bosun, { ...bucketR, armL: arm2(-1.1, 0.4, { point: true }), look: -0.5, brows: 'angry', smile: 0.2 });
  at('speed', LAND, { ...rest, smile: 0.6, brows: 'neutral', look: 0.5, mute: true });
  cam(S, c, [lerp(-3.6, -3.4, k), DECK + 1.4, -1.3], [-3.5, DECK + 1.2, 1.6], 44);
  finish(S, c, V(-3.5, 2, 1.6)); return GR();
});
cutP(S_('a10', -0.1), 'a10: sea water every morning; wet planks swell up tight', picShot('swab', (t, k) => ({ k })));
// at sea from here: the swab run along the deck (a high camera, so the bulwark does not hide him)
cut(S_('a11', -0.1), 'a11: most sailors took an hour; Speed took fifteen seconds (the swab run)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), ph = (t * 0.9) % 2, f = ph < 1 ? ph : 2 - ph, x = lerp(-7.5, 9.0, E(f)), dir = ph < 1 ? 1 : -1;
  put('speed', x, -1.2, run(t * 16, { dir, armR: { reach: [0.32, 0.6], hold: 'bucket' }, mute: true }));
  prop('zoom', x - 0.45 * dir, DECK + 0.1, -1.2, { t, dir });
  prop('water', x - 1.0 * dir, DECK, -1.15, { u: 0.6 + 0.4 * Math.sin(t * 5) });
  cam(S, c, [lerp(-1, 2, k), DECK + 5.2, 9.5], [x * 0.4, DECK + 0.6, -1.0], 50); glowSun(S, c, 0.2);
  finish(S, c, V(0, 2, -1), 14); return GR();
});
cut(S_('a12', -0.1), 'a12: water everywhere ... and Haldor stepped right into it', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), u = U(S_('a12', -0.1), B.splashH - 0.6, t);
  if (u < 1) put('speed', lerp(7.2, -1.0, u), -0.95, run(t * 16, { dir: -1, armR: { reach: [0.32, 0.6], hold: 'bucket' }, mute: true }));
  prop('water', F.bosun[0] - 0.3, DECK, F.bosun[1], { u: 1 });
  const w = U(B.splashH - 1.4, B.splashH, t);
  put('bosun', lerp(4.0, F.bosun[0], w), F.bosun[1], walk(t * 6, { dir: 1, look: 0.3, mute: true, brows: 'neutral' }));
  cam(S, c, [lerp(5.0, 5.2, k), DECK + 1.8, 3.4], [5.4, DECK + 0.8, -1.2], 46);
  finish(S, c, V(5.4, 2, -1)); return GR();
});
cut(S_('a13', -0.1), 'a13: Haldor slips — Whoa! Who made the deck so slippery?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), u = U(B.slip, B.slip + 0.9, t);
  prop('water', F.bosun[0] - 0.3, DECK, F.bosun[1], { u: 1 });
  at('bosun', F.bosun, { view: 'side', dir: 1, spin: lerp(0, 1.2, E(u)), lift: 0.25 * Math.sin(PI * u) + 0.12 * E(u), legL: [0.9 * E(u), -0.1], legR: [0.5 * E(u), -0.3], armL: [-2.4, 0.5], armR: [2.4, -0.5], brows: 'shock', wide: 1 });
  cam(S, c, [lerp(6.0, 6.2, k), DECK + 1.2, 2.4], [F.bosun[0], DECK + 0.8, F.bosun[1]], 46);
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return GR();
});
cut(S_('a14', -0.1), "a14: Speed — Bro, I'm the fastest sailor on this ship!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), sp = at('speed', F.speed, hype2(t, { armR: { reach: [0.32, 0.6], hold: 'bucket' }, armL: [-2.6, 0.3] }));
  cu(S, c, sp, { d: 2.0, fov: 38, dy: -0.2 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
// the nap and the bell: Haldor on the coil at (0.3, -2.9), the bell at (1.9, -1.6); seen from aft of the mainmast
const BS = [1.3, -0.9];                // by the bell, on its aft side (seen from aft, port of the mainmast)
cut(S_('a15', -0.2), 'a15: Haldor lay down on a coil of rope for a nap', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), u = U(B.nap - 0.4, B.nap + 0.8, t);
  at('bosun', COIL, u < 1 ? { view: 'side', dir: -1, spin: -PI / 2 * E(u), lift: 0.17 * E(u), lid: E(u), armL: [-0.2, 0.3], armR: [0.2, 0.2], mute: true } : lie({ dir: -1, spin: -PI / 2, lid: 1, mute: true, mouth: 0.15 + 0.1 * Math.sin(t * 2), round: 1 }), 0, 0.05);
  if (t > W_('a15', 'then', 0, -0.2)) at('speed', BS, { ...rest, look: -0.7, smile: 0.8, brows: 'shock', mute: true });
  cam(S, c, [lerp(-2.6, -2.4, k), DECK + 2.1, -0.3], [0.8, DECK + 0.6, -1.6], 46);
  finish(S, c, V(1, 2, -2)); return GR();
});
cutP(S_('a16', -0.1), 'a16: no clock on a ship; the half-hour glass and the bell; eight bells', picShot('bells', (t, k) => ({ k: k * 1.05 })));
cut(S_('a18', -0.15), 'a18: Speed rang eight bells. Then eight more. Then eight more.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), ring = t > B.bell - 0.1 ? Math.sin(t * 26) : 0;
  S.ship.bellPiv.rotation.x = 0.35 * ring;
  at('speed', BS, { armL: { reach: [-0.5, 1.2 + 0.06 * ring] }, armR: [1.2, -0.3], smile: 0.9, happyEyes: 1, mouth: 0.5, mute: true });
  at('bosun', COIL, lie({ dir: -1, spin: -PI / 2, lid: 1, mute: true }), 0, 0.05);
  cam(S, c, [lerp(-2.5, -2.3, k), DECK + 2.0, -0.2], [1.0, DECK + 0.9, -1.5], 46);
  finish(S, c, V(1.6, 2, -1.8)); return GR();
});
cut(S_('a19', -0.2), "a19: Haldor jumps up — Is it my watch? Whose watch is it? What time is it?", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), u = U(B.wake, B.wake + 0.5, t);
  S.ship.bellPiv.rotation.x = 0.35 * Math.sin(t * 26) * (1 - U(S_('a19'), S_('a19', 1.0), t));
  const h = at('bosun', COIL, u < 1 ? lie({ dir: -1, spin: -PI / 2 * (1 - E(u)), lift: 0.17 * (1 - E(u)), lid: 0, brows: 'shock', wide: 1, mute: true }) : { ...scared(t, 1), look: Math.sin(t * 4), lid: 0 }, 0, 0.05);
  cuA(S, c, h, -0.75, { d: 2.4, fov: 38, dy: -0.3 });
  finish(S, c, V(0.3, 2, -2.9)); return GR();
});
cut(S_('a20', -0.1), "a20: Speed — It's party time, bro!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }); S.ship.bellPiv.rotation.x = 0.3 * Math.sin(t * 22);
  const sp = at('speed', BS, { ...cheer(t), armL: { reach: [-0.5, 1.2 + 0.06 * Math.sin(t * 22)] } });
  cuA(S, c, sp, -2.0, { d: 2.1, fov: 38, dy: -0.15 });
  finish(S, c, V(BS[0], 2, BS[1])); return GR();
});
// the gull at the port rail
const GS = [5.0, -2.4];
cut(S_('a21', -0.3), 'a21: a seagull landed on the rail, looked at the biscuit ... and took it', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), took = t > B.grab;
  at('speed', GS, { armR: took ? [0.4, -0.2] : { reach: [0.22, 1.02], hold: 'biscuit' }, armL: [-0.2, 0.1], look: took ? 0.5 : (t > W_('a21', 'looked', 0, -0.2) ? 0.5 : 0), smile: took ? -0.2 : 0.6, brows: took ? 'shock' : 'neutral', mute: true });
  const g = U(B.gull, B.gull + 0.7, t), gx = GS[0] + 0.85;
  const sw = U(B.grab - 0.35, B.grab, t);        // the swoop from the rail to the biscuit in Speed's hand
  if (!took && sw <= 0) gullAt(lerp(gx + 2.5, gx, E(g)), DECK + 1.02 + 1.5 * (1 - E(g)), -3.75, { sit: g >= 1, dir: -1 });
  else if (!took) gullAt(lerp(gx, GS[0] + 0.32, E(sw)), lerp(DECK + 1.02, DECK + 0.78, E(sw)) + 0.18 * Math.sin(PI * sw), lerp(-3.75, -2.6, E(sw)), { dir: -1 });
  else { const f = U(B.grab, B.grab + 1.2, t); gullAt(lerp(GS[0] + 0.32, GS[0] + 2.4, f), DECK + 0.78 + 1.3 * f, lerp(-2.6, -3.6, f), { biscuit: true, dir: 1 }); }
  cam(S, c, [lerp(5.4, 5.5, k), DECK + 1.5, 0.6], [5.4, DECK + 1.3, -3.0], 40);
  finish(S, c, V(5, 2, -3)); return GR();
});
cut(S_('a22', -0.1), "a22: Speed — Hey! That's my biscuit! Woof! Woof! Woof!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), w = t > W_('a22', 'woof', 0, -0.15);
  at('speed', GS, w ? bark(t, { view: 'side', dir: 1 }) : { ...point(0.1), armL: [-0.3, 0.2], brows: 'angry', look: 0.6, shout: 1 });
  const f = U(S_('a22', -0.1), END('a22'), t); gullAt(lerp(GS[0] + 1.6, GS[0] + 3.0, f), DECK + 1.9 + 0.3 * Math.sin(t * 3), -3.9, { biscuit: true, dir: 1 });
  cam(S, c, [lerp(3.6, 3.8, k), DECK + 1.5, 0.8], [6.0, DECK + 1.55, -3.0], 44);
  finish(S, c, V(5, 2, -3)); return GR();
});
cut(S_('a23', -0.1), 'a23: the seagull dropped the biscuit and flew away as fast as it could', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), f = U(B.drop, B.drop + 2.0, t);
  gullAt(GS[0] + 3.0 + 9 * E(f), DECK + 2.1 + 3 * f, -4.0 - 6 * f, { biscuit: t < B.drop, dir: 1 });
  at('speed', GS, { ...hips('speed'), view: 'side', dir: 1, smile: 0.4, brows: 'angry', mute: true });
  cam(S, c, [lerp(3.4, 3.2, k), DECK + 1.3, 1.6], [7.0, DECK + 2.0, -4.0], 44);
  finish(S, c, V(5, 2, -3)); return GR();
});
cut(S_('a24', -0.1), 'a24: Finn — Wait. Did he just bark? Like a dog?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), f = at('finn', F.finn, { brows: 'shock', wide: 1, armL: [-0.2, 0.3], armR: [0.25, -0.3], look: 0.5 });
  cu(S, c, f, { d: 2.0, fov: 36, side: -0.3, dy: -0.12 });
  finish(S, c, V(F.finn[0], 2, F.finn[1])); return GR();
});
cut(S_('a25', -0.1), 'a25: nobody had ever heard a man bark; it would not be the last time', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail });
  at('speed', GS, { ...hips('speed'), smile: 0.8, brows: 'shock', look: -0.3, mute: true }, 0.6, -0.4);
  at('finn', F.finn, { ...rest, look: 0.5, brows: 'shock', mute: true }, -0.4, 0.6); at('captain', F.captain, { ...cross('captain'), look: 0.6, brows: 'worried', mute: true });
  at('ruth', F.ruth, { ...cross('ruth'), look: -0.7, smile: 0.4, mute: true });
  cam(S, c, [lerp(4.6, 4.9, k), DECK + 1.6, 3.4], [5.0, DECK + 1.0, -1.8], 50);
  finish(S, c, V(5, 2, -1.5)); return GR();
});
cut(S_('a26', -0.15), "a26: Speed — This ship is so slow, bro. I'm faster than this whole ship!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), late = t > W_('a26', "i'm", 0, -0.1);
  const sp = at('speed', F.speed, late ? hype2(t) : { ...hips('speed'), brows: 'tired', smile: -0.1, look: 0.4 });
  cu(S, c, sp, { d: 2.2, fov: 38, side: -0.2, dy: -0.15 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('a27', -0.1), 'a27: Haldor — Faster than the Kestrel? Then prove it.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail }), late = t > W_('a27', 'then', 0, -0.15);
  const h = at('bosun', F.bosun, late ? { ...pointL(-0.2), armR: { reach: [0.36, 0.64] }, smile: 0.5, brows: 'angry', look: -0.6 } : { ...cross('bosun'), brows: 'worried', look: -0.6 });
  at('speed', F.speed, { ...hips('speed'), look: 0.6, smile: 0.6, brows: 'shock', mute: true });
  cu(S, c, h, { d: 2.3, fov: 36, side: 0.4, dy: -0.15 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return GR();
});
cut(S_('a28', -0.1), 'a28: and the loser would clean the head', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail });
  at('bosun', F.bosun, { ...point(0.1), armL: { reach: [-0.36, 0.64] }, look: 0.8, smile: 0.6, mute: true });
  at('speed', F.speed, { ...hips('speed'), look: 0.9, smile: 0.4, brows: 'shock', mute: true });
  at('finn', F.finn, { ...rest, look: 0.6, smile: -0.4, brows: 'worried', mute: true });
  cam(S, c, [lerp(4.6, 4.9, k), DECK + 1.5, 3.0], [5.6, DECK + 1.1, -1.2], 48);
  finish(S, c, V(5.2, 2, -1.2)); return GR();
});
cutP(S_('a29', -0.1), 'a29: the head is the ship\'s toilet, at the very front (the wind takes the smell away)', picShot('head', (t, k) => ({ k })));
cut(S_('a30', -0.2), 'a30: but how do you race a ship, when you can\'t even tell how fast she is going?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail, wind: 1 });
  cam(S, c, [lerp(30, 24, k), lerp(4, 6, k), lerp(-24, -20, k)], [0, 4, 0], 40); glowSun(S, c, 0.35);
  finish(S, c, null); return GR();
});

// ===== act 2: knots (on the quarterdeck at the stern; close-ups look aft, the stern rail and the sea behind)
const qcu = (S, c, card, { d = 3.0, side = 0, fov = 30, dy = -0.15, up = 0.15 } = {}) => {
  const p = card.group.position, h = p.y + HEAD(card._tid);
  camS(S, c, V(p.x + d, h + up, p.z + side), V(p.x, h + dy, p.z), fov);
};
cut(S_('b1', -0.4), 'b1: no speedometer, no GPS; so sailors used this (Finn holds up the log and the reel)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  const f = qd('finn', { armR: { reach: [0.3, 1.25], hold: reel(0) }, armL: { reach: [-0.3, 1.2], hold: chipHold }, smile: 0.7, mute: true, look: 0 });
  qcu(S, c, f, { d: 2.8, side: -0.4, dy: -0.05 });
  finish(S, c, V(QD.finn[0], 4, QD.finn[1])); return GR();
});
cutP(W_('b2', 'a', 0, -0.2), 'b2: a flat piece of wood, a rope on a reel, a knot every 14 metres', picShot('chiplog', (t, k) => ({ k: 0.0 })));
cut(S_('b4', -0.2), 'b4: you throw the wood off the back of the ship; the rope runs out', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), u = U(B.throw, B.throw + 0.8, t);
  qd('finn', { view: 'side', dir: -1, armR: u <= 0 ? arm2(-2.4, 0.3, { hold: chipHold }) : arm2(lerp(-2.4, -1.2, E(u * 3)), 0.2), armL: { reach: [-0.2, 0.9], hold: reel(t * 6 * (u > 0.5 ? 1 : 0)) }, smile: 0.5, mute: true });
  const st = L2W(S, V(-14.6, QDECK + 1.2, 1.3)), w = V(-22, -0.3, 2.2);
  if (u > 0) { const p = st.clone().lerp(w, E(u)); p.y += 2.2 * u * (1 - u); prop('chip', p.x, p.y, p.z, {}); rope(L2W(S, V(-13.9, QDECK + 1.0, 1.3)), p); }
  const sp = U(B.throw + 0.75, B.throw + 1.6, t); if (sp > 0 && sp < 1) prop('splash', w.x, -0.3, w.z, { u: sp, s: 1 });
  cam(S, c, [lerp(-10.4, -10.8, k), QDECK + 2.0, lerp(3.0, 3.2, k)], [-16, QDECK + 0.2, 1.0], 46);
  finish(S, c, V(-13.5, 4, 1)); return GR();
});
cut(S_('b5', -0.1), 'b5: someone turns a little sandglass — twenty-eight seconds', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), fl = E(U(B.glass, B.glass + 0.5, t));
  const h = qd('bosun', { armR: { reach: [0.18, 1.12], hold: sandglass(fl, fl > 0.99 ? U(B.glass + 0.5, B.glass + 28, t) : 0.98) }, armL: [-0.3, 0.2], look: 0.2, brows: 'neutral', mute: true });
  qcu(S, c, h, { d: 2.2, side: 0.5, fov: 30, dy: -0.3, up: 0 });
  finish(S, c, V(QD.bosun[0], 4, QD.bosun[1])); return GR();
});
cut(S_('b6', -0.1), 'b6: Haldor — Glass is turned! Count the knots!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), run_ = U(B.glass + 0.5, B.glass + 28, t);
  qd('bosun', { armR: { reach: [0.34, 0.8], hold: sandglass(1, run_) }, armL: arm2(-1.6, 0.4, { point: true }), look: 0.6, brows: 'angry' });
  qcu(S, c, C.bosun, { d: 2.9, side: -0.7, fov: 36, dy: -0.3, up: 0.05 });
  finish(S, c, V(-13, 4, 0)); return GR();
});
cut(S_('b7', -0.1), 'b7: the reel spins, the knots fly out; you count them', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  const f = qd('finn', { view: 'side', dir: -1, armL: { reach: [-0.22, 0.95], hold: reel(t * 12) }, armR: [-1.0, 0.2], smile: 0.4, brows: 'angry', mouth: 0.3 * Math.abs(Math.sin(t * 3.2)), mute: true });
  rope(L2W(S, V(-13.9, QDECK + 1.0, 1.3)), V(-34, -0.35, 2.4));
  qcu(S, c, f, { d: 1.6, side: 1.4, fov: 36, dy: -0.25, up: 0 });
  finish(S, c, V(QD.finn[0], 4, QD.finn[1])); return GR();
});
cutP(W_('b7', 'you', 0, -0.2), 'b7: count the knots (the chip log picture, running)', picShot('chiplog', (t, k) => ({ k, run: 1 })));
cut(S_('b8', -0.15), 'b8: Haldor — Stop! How many was that?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  const h = qd('bosun', { armR: { reach: [0.34, 0.8], hold: sandglass(1, 1) }, armL: arm2(-2.5, 0.3), look: 0.5, brows: 'shock' });
  qcu(S, c, h, { d: 2.4, side: 0.6, fov: 32, dy: -0.15, up: 0.05 });
  finish(S, c, V(QD.bosun[0], 4, QD.bosun[1])); return GR();
});
cut(S_('b9', -0.1), 'b9: Finn — Six knots, Bosun! We counted six knots!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  const f = qd('finn', { armL: { reach: [-0.24, 0.9], hold: reel(0) }, armR: arm2(2.5, -0.3), smile: 0.9, brows: 'shock' });
  qcu(S, c, f, { d: 2.6, side: -0.3, fov: 32, dy: -0.1 });
  finish(S, c, V(QD.finn[0], 4, QD.finn[1])); return GR();
});
cutP(S_('b10', -0.1), 'b10: six knots; where the word comes from; ships and planes still use it', picShot('knots', (t, k) => ({ k: 0 })));
cutP(S_('b11', -0.1), 'b11: one knot is a little faster than a mile an hour; seven mph, jogging speed', picShot('knots', (t, k) => ({ k: 1 })));
cut(S_('b12', -0.15), "b12: Speed — Seven? Bro, that's nothing. I'm way faster than that. Watch!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), late = t > W_('b12', 'watch', 0, -0.15);
  const sp = qd('speed', late ? { ...point(0.3), armL: [-0.3, 0.2], brows: 'angry', smile: 0.8, look: 0 } : hype(t, { brows: 'tired', smile: 0.4 }));
  qcu(S, c, sp, { d: 2.6, side: -0.5, fov: 34, dy: -0.12, up: 0.05 });
  finish(S, c, V(QD.speed[0], 4, QD.speed[1])); return GR();
});
cut(S_('b13', -0.1), 'b13: he held the end of the rope and ran from the back of the ship to the front', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), u = U(B.run, B.run + 4.0, t), x = lerp(-8.4, 10.0, u);
  put('speed', x, -1.2, run(t * 16, { dir: 1, armR: { reach: [-0.3, 0.75] }, mute: true }));
  prop('zoom', x - 0.45, DECK + 0.1, -1.2, { t, dir: 1 });
  rope(L2W(S, V(-9.2, QDECK + 0.9, -0.8)), L2W(S, V(x - 0.2, DECK + 0.75, -1.2)));
  cam(S, c, [x * 0.8 - 1, DECK + 4.6, 9.4], [x, DECK + 0.7, -1.2], 44); glowSun(S, c, 0.2);
  finish(S, c, V(x, 2, -1.2), 12); return GR();
});
cutP(Math.max(S_('b14', -0.15), B.run + 4.15), 'b14: thirty metres, four seconds; about fifteen knots, twice the ship', picShot('deckrun', (t, k) => ({ k })));
cut(S_('b15', -0.1), 'b15: Speed — Let\'s go! I told you, chat! I told you!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), sp = at('speed', F.speed, hype2(t, { look: 0 }));
  cu(S, c, sp, { d: 2.0, fov: 40, side: -0.2, dy: -0.15 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('b16', -0.15), 'b16: his famous celebration: a jump, a spin, a landing with his arms out wide', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), u = (t - B.celeb) / 1.3;
  at('speed', F.speed, u < 0 ? { ...rest, smile: 0.8, mute: true } : celeb(u, { mute: true }));
  at('finn', F.ruth, { ...(u > 1 ? cheer(t, 2) : rest), look: -0.6, mute: true }); at('ruth', F.finn, { ...cross('ruth'), look: 0.6, smile: 0.5, mute: true }, -0.6, -0.2);
  cam(S, c, [lerp(5.2, 5.4, k), DECK + 1.3, 2.4], [F.speed[0], DECK + 1.3, F.speed[1]], 46);
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cutP(S_('b17', -0.15), 'b17: the fastest human ever measured, Usain Bolt, about twenty-four knots', picShot('bolt', (t, k) => ({ k })));
cut(S_('b18', -0.15), 'b18: Haldor — Very fast. Now keep it up until tomorrow.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), h = at('bosun', F.bosun, { ...cross('bosun'), look: -0.5, smile: 0.5, brows: 'angry', lid: 0.3 });
  at('speed', F.speed, { armL: [-1.15, 0.0], armR: [1.15, 0.0], smile: 0.6, look: 0.6, brows: 'shock', mute: true });
  cu(S, c, h, { d: 2.4, fov: 36, side: 0.3, dy: -0.15 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return GR();
});
cutP(S_('b19', -0.15), 'b19: six knots all day and all night: more than 160 miles a day', picShot('oneday', (t, k) => ({ k })));
cut(S_('b20', -0.15), 'b20: three more lengths of the deck, then he lay down flat', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), ly = U(B.lie, B.lie + 0.6, t);
  // up and down the deck (a lane at z -1.0: clear of both hatches and in front of the bell frame), counted back from
  // the moment he drops, so the last length always ends on his mark whatever the line's timing; the camera follows him
  const Lt = 1.7, xa = -4.6, xb = F.speed[0], s = Math.max(0, B.lie - t), n = Math.floor(s / Lt), f = (s - n * Lt) / Lt;
  const ef = 0.5 - 0.5 * Math.cos(PI * f), x = n % 2 === 0 ? lerp(xb, xa, ef) : lerp(xa, xb, ef), dir = n % 2 === 0 ? 1 : -1;
  if (ly <= 0) put('speed', x, lerp(-1.0, F.speed[1], U(xb - 1.6, xb, x)), run(t * 12, { dir, lean: 0.35, mouth: 0.6, brows: 'tired', mute: true }));
  else at('speed', F.speed, { ...lie({ dir: 1, spin: PI / 2 * E(ly), lift: 0.17 * E(ly) }), lid: 0.5, mouth: 0.5, brows: 'tired', mute: true });
  const k2 = E(U(B.lie - 0.4, B.lie + 0.6, t)), lv = (a_, b_) => a_.map((v, i) => lerp(v, b_[i], k2));
  cam(S, c, lv([x - 1.1, DECK + 2.4, 2.8], [F.speed[0] - 0.6, DECK + 2.6, F.speed[1] + 4.4]), lv([x, DECK + 0.75, -1.0], [F.speed[0], DECK + 0.45, F.speed[1]]), lerp(46, 40, k2));   // inside the rail, under the shrouds
  finish(S, c, V(3, 2, -1), 12); return GR();
});
cut(S_('b21', -0.15), "b21: Speed (flat on the deck) — Bro, I need a nap. That's crazy.", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  at('speed', F.speed, { ...lie({ dir: 1 }), lid: 0.4, brows: 'tired' });
  cam(S, c, [F.speed[0], DECK + 2.2, F.speed[1] + 2.0], [F.speed[0], DECK + 0.4, F.speed[1]], 40);
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('b22', -0.15), 'b22: so who won? over one deck, Speed; over one day, the ship; they argued until lunch', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), a = Math.sin(t * 2.2);
  at('speed', F.speed, { ...hype2(t)(0.5 + 0.5 * a), mouth: 0.4 * Math.max(0, a), mute: true, look: 0.6 });
  at('bosun', F.bosun, { ...(a > 0 ? cross('bosun') : pointL(-0.1)), mouth: 0.4 * Math.max(0, -a), brows: 'angry', look: -0.6, mute: true });
  at('finn', F.finn, { ...rest, look: Math.sign(a) * 0.5, mute: true, smile: 0.4 });
  cam(S, c, [lerp(5.0, 5.3, k), DECK + 1.5, 3.2], [5.3, DECK + 1.1, -1.2], 48);
  finish(S, c, V(5.2, 2, -1.2)); return GR();
});
cut(S_('b23', -0.2), 'b23: lunch on the Kestrel came with a cup of lime juice (Ruth hands out the cups)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  at('ruth', F.bosun, { armR: { reach: [0.3, 1.0], hold: cup(0) }, armL: { reach: [-0.3, 1.0], hold: cup(0) }, smile: 0.5, look: -0.6, mute: true });
  at('speed', F.speed, { armR: { reach: [0.3, 1.0], hold: cup(0) }, armL: [-0.3, 0.2], smile: 0.8, brows: 'shock', look: 0.5, mute: true });
  cam(S, c, [lerp(5.5, 5.7, k), DECK + 1.4, 2.4], [5.7, DECK + 1.2, -1.0], 44);
  finish(S, c, V(5.7, 2, -1)); return GR();
});
cut(S_('b24', -0.1), 'b24: Speed — Lemonade? Let\'s go!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), sp = at('speed', F.speed, hype(t, { armR: { reach: [0.32, 1.25], hold: cup(0) }, smile: 0.9 }));
  cu(S, c, sp, { d: 1.9, fov: 36, dy: -0.12 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('b25', -0.1), 'b25: it was not lemonade', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), u = U(B.sip, B.sip + 0.6, t), sour = U(B.sip + 0.8, B.sip + 1.1, t);
  const sp = at('speed', F.speed, { view: 'side', dir: 1, armR: { reach: [lerp(0.25, 0.2, u), lerp(1.0, 1.32, u)], hold: cup(-0.9 * E(u)) }, armL: [-0.3, 0.2], lid: sour, smile: -0.6 * sour, brows: sour > 0.5 ? 'angry' : 'neutral', mouth: 0.0, mute: true });
  cuA(S, c, sp, 0.4, { d: 1.9, fov: 36, dy: -0.12 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('b26', -0.1), "b26: Speed — Ugh! That's so sour! Woof! Woof!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), w = t > W_('b26', 'woof', 0, -0.15);
  const sp = at('speed', F.speed, w ? bark(t, { armR: { reach: [0.4, 0.8], hold: cup(0.3) } }) : { armR: { reach: [0.35, 0.95], hold: cup(0) }, armL: arm2(-1.0, 1.8), lid: 0.7, brows: 'angry', smile: -0.6, tilt: 0.06 * Math.sin(t * 11) });
  cu(S, c, sp, { d: 2.0, fov: 38, dy: -0.12 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cutP(S_('b27', -0.1), 'b27: scurvy: no fresh food; gums bled, teeth fell out', picShot('scurvy', (t, k) => ({ k })));
cutP(S_('b28', -0.1), 'b28: 1747, James Lind: six cures, twelve sailors; oranges and lemons', picShot('lind', (t, k) => ({ k })));
cut(S_('b29', -0.15), 'b29: Haldor — Drink it all, new boy. Every drop.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), h = at('bosun', F.bosun, { ...pointL(0.05), armR: { reach: [0.36, 0.64] }, look: -0.5, brows: 'angry' });
  at('speed', F.speed, { armR: { reach: [0.25, 1.0], hold: cup(0) }, armL: [-0.3, 0.2], look: 0.5, brows: 'tired', smile: -0.3, mute: true });
  cu(S, c, h, { d: 2.4, fov: 36, side: 0.2, dy: -0.15 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return GR();
});
cut(S_('b30', -0.15), 'b30: Speed — Okay, okay. But I bet I can climb that mast faster than anybody here.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), late = t > W_('b30', 'climb', 0, -0.2);
  const sp = at('speed', F.speed, late ? { ...point(1.2), armL: [-0.3, 0.2], smile: 0.8, brows: 'shock', look: 0.3 } : { armR: { reach: [0.25, 1.0], hold: cup(0) }, armL: arm2(-0.6, 0.8), brows: 'tired', smile: 0.2 });
  cu(S, c, sp, { d: 2.2, fov: 38, side: -0.3, dy: -0.15, up: late ? -0.2 : 0 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return GR();
});
cut(S_('b31', -0.15), "b31: Finn — Faster than me? No way! I'm the best climber on this ship!", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), f = at('finn', F.finn, { ...cross('finn'), smile: 0.7, brows: 'angry', look: 0.5, lid: 0.25 }, 0.4, 0.4);
  cu(S, c, f, { d: 2.0, fov: 36, side: -0.3, dy: -0.15 });
  finish(S, c, V(F.finn[0], 2, F.finn[1])); return GR();
});
// the mainmast's starboard shrouds: the race (seen from aft, then from out over the water)
cut(S_('b32', -0.15), 'b32: you were the fastest climber on the Kestrel (both at the shrouds)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon });
  const a = S.ship.shroud(1, 0.02, 0.25), b = S.ship.shroud(1, 0.02, 0.75);
  put('finn', -0.2, 2.3, { ...rest, look: 0.6, smile: 0.6, brows: 'angry', mute: true }); put('speed', 1.3, 2.2, { ...hips('speed'), look: -0.6, smile: 0.7, brows: 'angry', mute: true });
  cam(S, c, [lerp(3.8, 3.6, k), DECK + 1.6, 0.5], [0.6, DECK + 1.3, 2.3], 46);
  finish(S, c, V(0.3, 2, 3)); return GR();
});
cut(S_('b33', -0.15), 'b33: Haldor — On your marks... get set... go!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), go = t > B.go;
  const h = put('bosun', -1.8, 1.2, go ? { armR: arm2(1.0, 0.1), armL: [-0.3, 0.2], brows: 'angry', look: 0.5 } : { armR: arm2(2.7, -0.2), armL: [-0.3, 0.2], brows: 'angry', look: 0.5 });
  cuA(S, c, h, PI / 2 + 0.25, { d: 2.4, fov: 36, dy: -0.12 });
  finish(S, c, V(-1.8, 2, 1.2)); return GR();
});
cut(B.go + 0.2, 'b33: the race up the shrouds', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.noon }), u = U(B.go + 0.2, S_('b34', 1.5), t);
  const fa = S.ship.shroud(1, 0.06 + 0.4 * E(u), 0.25), fb = S.ship.shroud(1, 0.06 + 0.38 * E(u), 0.75);
  put('finn', fa.x, fa.z + 0.18, climb(t, 0, { mute: true, smile: 0.5, brows: 'angry', look: 0.4 }), fa.y - 1.1);
  put('speed', fb.x, fb.z + 0.18, climb(t, 1.6, { mute: true, smile: 0.6, brows: 'angry', mouth: 0.3, look: -0.4 }), fb.y - 1.1);
  cam(S, c, [lerp(0.0, 0.4, k), lerp(DECK + 2.5, DECK + 5.0, E(u)), 10.5], [0.6, lerp(DECK + 2.4, DECK + 5.0, E(u)), 3.5], 44);
  finish(S, c, V(0.6, 4, 3.5), 10); return GR();
});
cut(W_('b34', 'you', 0, -0.2), 'b34: halfway up, you both saw something that made you stop climbing', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.pm });
  const fa = S.ship.shroud(1, 0.46, 0.25), fb = S.ship.shroud(1, 0.44, 0.75), stop = t > W_('b34', 'stop', 0, -0.4);
  put('finn', fa.x, fa.z + 0.18, cling({ look: stop ? 0.9 : 0.3, brows: stop ? 'shock' : 'angry', wide: stop ? 1 : 0, mute: true }), fa.y - 1.1);
  put('speed', fb.x, fb.z + 0.18, cling({ look: stop ? 0.9 : -0.3, brows: stop ? 'shock' : 'angry', wide: stop ? 1 : 0, mouth: stop ? 0.5 : 0, round: 1, mute: true }), fb.y - 1.1);
  cam(S, c, [lerp(-1.6, -1.2, k), fa.y + 0.4, 7.4], [0.7, fa.y + 0.2, fa.z], 40);
  finish(S, c, V(0.6, 7, 3.5), 10); return GR();
});

// ===== act 3: the fog
cut(S_('c1', -0.4), 'c1: out on the sea, a white wall rolling toward the ship (from halfway up the shrouds)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.pm }), u = U(S_('c1', -0.4), END('c1', 0.5), t);
  prop('fog', 30, -0.4, lerp(85, 68, u), { t });
  cam(S, c, [1.0, DECK + 6.5, 6.0], [24, DECK + 3.5, 60], 48);
  finish(S, c, null); return GR({ exposure: 1.02 });
});
cut(S_('c2', -0.1), 'c2: Speed — Yo, what is that? Is that smoke?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.pm });
  prop('fog', 30, -0.4, lerp(68, 64, k), { t });
  const fb = S.ship.shroud(1, 0.44, 0.75), sp = put('speed', fb.x, fb.z + 0.18, cling({ armR: arm2(1.5, 0.1, { point: true }), look: 0.3, brows: 'shock', wide: 1 }), fb.y - 1.1);
  cuA(S, c, sp, -0.3, { d: 2.0, fov: 38, dy: -0.15, tid: 'speed' });
  finish(S, c, V(0.6, 7, 3.5), 10); return GR();
});
cut(S_('c3', -0.1), "c3: Finn — It's fog. And it's coming fast.", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.pm });
  const fa = S.ship.shroud(1, 0.46, 0.25), f = put('finn', fa.x, fa.z + 0.18, cling({ look: 0.4, brows: 'worried' }), fa.y - 1.1);
  cuA(S, c, f, 0.3, { d: 2.0, fov: 38, dy: -0.15, tid: 'finn' });
  finish(S, c, V(0.6, 7, 3.5), 10); return GR();
});
cutP(S_('c4', -0.1), 'c4: fog is a cloud on the sea: warm wet air over cold water', picShot('fogform', (t, k) => ({ k })));
cutP(S_('c5', -0.1), 'c5: off Newfoundland, fog on more than a hundred days a year', picShot('newfoundland', (t, k) => ({ k })));
cut(S_('c6', -0.15), 'c6: you reached the top first; a minute later you couldn\'t see the deck below you', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.thick });
  put('finn', MAINX - 0.7, -0.45, { ...worried, look: 0.6, mute: true }, TOPY);
  cam(S, c, [MAINX - 2.5, TOPY + 1.8, 1.7], [MAINX - 0.6, TOPY + 0.6, -0.2], 46);
  finish(S, c, V(0.6, TOPY, 0), 6); return FOGG();
});
cut(S_('c7', -0.15), 'c7: somewhere close, there was land; where there\'s land, there are rocks', (W, t, k, c) => {
  const S = fogDeck(W, t);
  cam(S, c, [lerp(-18, -16, k), DECK + 6, lerp(10, 9, k)], [4, DECK + 2, 0], 42);
  finish(S, c, null); return FOGG();
});
// the lead: Haldor at the bow, starboard, by the forestay (FB)
const FB = [9.2, 1.7];
cut(S_('c8', -0.15), 'c8: Haldor threw a lead weight on a long rope, far ahead of the ship', (W, t, k, c) => {
  const S = fogDeck(W, t), u = U(B.lead1, B.lead1 + 0.9, t), sw = Math.sin(t * 6) * 1.1;
  at('bosun', FB, u <= 0 ? { view: 'side', dir: 1, armR: { reach: [0.25, 1.0], hold: leadLine(sw, 0.55) }, armL: [0.4, 0.3], brows: 'angry', mute: true }
    : { view: 'side', dir: 1, armR: arm2(lerp(2.2, 1.2, E(u)), 0.1), armL: { reach: [0.3, 0.95] }, brows: 'angry', mute: true });
  if (u > 0 && u < 1) { const p = L2W(S, V(FB[0] + 0.6, DECK + 1.6, FB[1] + 0.1)).lerp(L2W(S, V(17, DY + 0.5, 4.6)), u); p.y += 3 * u * (1 - u); prop('lead', p.x, p.y, p.z, {}); rope(L2W(S, V(FB[0] + 0.3, DECK + 1.05, FB[1])), p); }
  if (u >= 1) rope(L2W(S, V(FB[0] + 0.3, DECK + 1.05, FB[1])), V(16.5, -0.38, 4.4));
  const sp = U(B.lead1 + 0.85, B.lead1 + 1.6, t); if (sp > 0 && sp < 1) prop('splash', 17, -0.35, 4.6, { u: sp, s: 0.8 });
  cam(S, c, [lerp(6.6, 6.9, k), DECK + 2.1, 0.9], [12.5, DECK + 0.8, 3.0], 48);
  finish(S, c, V(FB[0], 2, FB[1])); return FOGG();
});
cutP(S_('c9', -0.1), 'c9: the rope was marked in fathoms; one fathom, a man\'s arms stretched out', picShot('fathom', (t, k) => ({ k: 0, find: 0 })));
cutP(S_('c10', -0.1), 'c10: the hollow bottom filled with tallow brought up the sea floor', picShot('fathom', (t, k) => ({ k: 1, find: 0 })));
cut(S_('c11', -0.15), 'c11: Haldor — By the mark, five! Keep her going!', (W, t, k, c) => {
  const S = fogDeck(W, t), h = at('bosun', FB, { armR: { reach: [0.3, 1.05] }, armL: { reach: [-0.05, 0.9] }, look: 0.6, brows: 'angry', shout: 1 });
  rope(L2W(S, V(FB[0] + 0.2, DECK + 1.0, FB[1] + 0.2)), V(15, -0.38, 4.4));
  cuA(S, c, h, -PI / 2 + 0.5, { d: 2.3, fov: 38, dy: -0.12 });
  finish(S, c, V(FB[0], 2, FB[1])); return FOGG();
});
cut(S_('c12', -0.15), 'c12: five fathoms, about nine metres; he threw it again', (W, t, k, c) => {
  const S = fogDeck(W, t), u = U(B.lead2, B.lead2 + 0.9, t);
  at('bosun', FB, u <= 0 ? { view: 'side', dir: 1, armR: { reach: [0.25, 1.0], hold: leadLine(Math.sin(t * 6) * 1.1, 0.55) }, armL: [0.4, 0.3], brows: 'angry', mute: true }
    : { view: 'side', dir: 1, armR: arm2(lerp(2.2, 1.2, E(u)), 0.1), armL: { reach: [0.3, 0.95] }, brows: 'angry', mute: true });
  at('finn', F.speed, { ...worried, look: 0.6, mute: true }); at('speed', F.bosun, { ...worried, look: 0.7, mute: true });
  cam(S, c, [lerp(3.0, 3.4, k), DECK + 2.4, 2.6], [8.0, DECK + 1.0, 0.0], 48);
  finish(S, c, V(7, 2, 0.5)); return FOGG();
});
cut(S_('c13', -0.15), "c13: Haldor — By the mark, three! It's getting shallow!", (W, t, k, c) => {
  const S = fogDeck(W, t), late = t > W_('c13', "it's", 0, -0.15);
  const h = at('bosun', FB, { armR: { reach: [0.3, 1.05] }, armL: late ? arm2(-1.5, 0.3, { point: true }) : { reach: [-0.05, 0.9] }, look: late ? -0.6 : 0.6, brows: late ? 'shock' : 'angry', wide: late ? 1 : 0, shout: 1 });
  rope(L2W(S, V(FB[0] + 0.2, DECK + 1.0, FB[1] + 0.2)), V(14, -0.38, 4.4));
  cuA(S, c, h, -PI / 2 + 0.3, { d: 2.2, fov: 36, dy: -0.12 });
  finish(S, c, V(FB[0], 2, FB[1])); return FOGG();
});
cutP(S_('c14', -0.1), 'c14: three fathoms; on the tallow, no sand; black chips of rock', picShot('fathom', (t, k) => ({ k: 1, find: 1 })));
cut(S_('c15', -0.15), 'c15: Speed — Chat, this is not good. This is not good, bro.', (W, t, k, c) => {
  const S = fogDeck(W, t), sp = at('speed', F.speed, { armL: { reach: [-0.22, 1.45] }, armR: { reach: [0.22, 1.45] }, brows: 'worried', smile: -0.4, look: 0, sweat: 1 });
  cu(S, c, sp, { d: 1.8, fov: 36, dy: -0.1 });
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return FOGG();
});
cut(S_('c16', -0.3), 'c16: then you heard it: waves crashing on rocks, somewhere very close', (W, t, k, c) => {
  const S = fogDeck(W, t), hear = t > B.surf;
  at('finn', F.finn, { ...worried, look: hear ? Math.sin(t * 1.5) : 0.3, brows: hear ? 'shock' : 'worried', mute: true });
  at('speed', F.speed, { ...worried, look: hear ? -Math.sin(t * 1.3) : 0.4, mute: true }); at('bosun', F.bosun, { ...worried, look: -0.4, mute: true });
  at('ruth', F.ruth, { ...cross('ruth'), look: -0.6, brows: 'worried', mute: true });
  cam(S, c, [lerp(5.0, 5.3, k), DECK + 1.6, 3.2], [5.4, DECK + 1.1, -1.4], 50);
  finish(S, c, V(5.4, 2, -1.4)); return FOGG();
});
cut(S_('c17', -0.1), 'c17: but where? ahead? left? right? nobody could tell', (W, t, k, c) => {
  const S = fogDeck(W, t), q = Math.floor((t - S_('c17')) / 1.1);
  cam(S, c, [8, DECK + 1.6, 0], [q % 3 === 0 ? 30 : 8, DECK + 1, q % 3 === 1 ? -30 : q % 3 === 2 ? 30 : 0], 50);
  finish(S, c, null); return FOGG();
});

// ===== act 4: the bark (dusk, in the fog)
cut(S_('d1', -0.25), 'd1: Haldor — Everybody quiet! Listen!', (W, t, k, c) => {
  const S = duskDeck(W, t), h = at('bosun', F.bosun, { armR: arm2(2.4, -1.6), armL: [-0.3, 0.2], brows: 'angry', look: -0.3 });
  cu(S, c, h, { d: 2.3, fov: 36, side: 0.3, dy: -0.12 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return DUSKG();
});
cut(S_('d2', -0.1), 'd2: everybody was quiet; everybody except Speed', (W, t, k, c) => {
  const S = duskDeck(W, t), late = t > W_('d2', 'except', 0, -0.2);
  at('bosun', F.bosun, { armR: arm2(2.4, -1.6), armL: [-0.3, 0.2], brows: 'angry', look: 0.5, mute: true }, -1.2, 0);
  at('finn', F.finn, { ...worried, look: 0.6, mute: true }); at('ruth', F.ruth, { ...worried, look: 0.6, mute: true }, -2.4, 0.4);
  at('speed', BOW, { ...(late ? { armL: { reach: [-0.15, 1.3] }, armR: { reach: [0.15, 1.3] } } : rest), view: late ? 'front' : 'side', dir: 1, look: 0.4, brows: 'angry', mute: true });
  cam(S, c, [lerp(2.6, 3.0, k), DECK + 2.0, 1.8], [9.0, DECK + 1.2, -0.4], 46);
  finish(S, c, V(7, 2, -0.5)); return DUSKG();
});
cut(S_('d3', -0.1), 'd3: Speed barks into the fog — Woof! Woof! Woof!', (W, t, k, c) => {
  const S = duskDeck(W, t), sp = at('speed', BOW, bark(t, { view: 'side', dir: 1 }));
  const u = ((t - S_('d3')) / 0.55) % 1; if (t > S_('d3')) prop('wave', BOW[0] + 0.55, DECK + 0.75, BOW[1], { u });
  cuA(S, c, sp, -1.0, { d: 2.3, fov: 38, dy: -0.2 });
  finish(S, c, V(11, 2, 0)); return DUSKG();
});
cut(S_('d4', -0.1), 'd4: and two seconds later, out of the fog ... (the echo)', (W, t, k, c) => {
  const S = duskDeck(W, t), heard = t > B.echo1 + 0.1;
  for (const [id, P] of [['finn', F.finn], ['bosun', F.bosun], ['ruth', F.ruth]]) at(id, P, { ...(heard ? scared(t, BK[id]) : worried), look: heard ? -0.8 : 0.5, mute: true });
  at('speed', BOW, { ...rest, view: 'side', dir: 1, look: 0.4, mute: true, brows: heard ? 'shock' : 'neutral' });
  cam(S, c, [lerp(2.4, 2.6, k), DECK + 2.0, 2.6], [7.0, DECK + 1.2, -1.2], 52);
  finish(S, c, V(6, 2, -1)); return DUSKG();
});
cut(S_('d5', -0.1), "d5: Haldor — Oh no. There's another one of him out there.", (W, t, k, c) => {
  const S = duskDeck(W, t), h = at('bosun', F.bosun, { ...scared(t, 1), look: -0.8, mouth: undefined, lid: 0 });
  cu(S, c, h, { d: 2.2, fov: 36, side: -0.2, dy: -0.12 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return DUSKG();
});
cutP(S_('d6', -0.1), 'd6: an echo: the bark hit something hard and bounced back', picShot('echo', (t, k) => ({ k: 2 * k })));
cut(S_('d7', -0.1), "d7: Finn — It's the cliffs! Speed, bark again! That way!", (W, t, k, c) => {
  const S = duskDeck(W, t), late = t > W_('d7', 'that', 0, -0.2);
  const f = at('finn', F.finn, late ? { ...pointL(0.1), armR: [0.3, -0.2], look: -0.7, brows: 'angry' } : { armL: [-0.3, 0.2], armR: arm2(1.2, 0.6), brows: 'shock', look: 0.5 }, 0.4, 0.6);
  cu(S, c, f, { d: 2.0, fov: 38, side: 0.2, dy: -0.12 });
  finish(S, c, V(F.finn[0], 2, F.finn[1])); return DUSKG();
});
cutP(S_('d8', -0.1), 'd8: 340 metres a second; out and back; every second = about 170 metres', picShot('echo', (t, k) => ({ k: 2, nums: 1 })));
const PL = [5.4, -2.6];               // Speed at the port rail (barking to the left)
cut(S_('d9', -0.1), 'd9: So Speed turned to the left, and barked into the fog', (W, t, k, c) => {
  const S = duskDeck(W, t);
  at('speed', PL, { ...rest, look: 0, brows: 'angry', mute: true });
  at('finn', F.finn, { ...pointL(0.1), look: -0.6, mute: true, brows: 'angry' }, -0.4, 1.0);
  cam(S, c, [lerp(4.8, 5.0, k), DECK + 1.6, 2.2], [5.0, DECK + 1.2, -2.4], 44);
  finish(S, c, V(5, 2, -2.2)); return DUSKG();
});
cut(S_('d10', -0.1), 'd10: Woof! Woof! Woof! (to the left)', (W, t, k, c) => {
  const S = duskDeck(W, t), sp = at('speed', PL, bark(t));
  const u = ((t - S_('d10')) / 0.55) % 1; if (t > S_('d10') && t < END('d10')) prop('wave', PL[0], DECK + 0.75, PL[1] - 0.5, { u });
  cu(S, c, sp, { d: 2.3, fov: 38, dy: -0.15 });
  finish(S, c, V(PL[0], 2, PL[1])); return DUSKG();
});
cutP(END('d10', 0.4), 'd10/d11: two seconds; the cliffs about 340 m away, on the left (the map)', picShot('echomap', (t, k) => ({ step: 1, k: U(S_('d10'), B.echo2 + 0.5, t) })));
cut(S_('d12', -0.1), 'd12: then he barked straight ahead (he runs to the bow)', (W, t, k, c) => {
  const S = duskDeck(W, t), u = U(S_('d12', -0.1), END('d12', 0.1), t), x = lerp(PL[0], BOW[0], E(u));
  put('speed', x, lerp(PL[1], 0, E(u)), u < 1 ? run(t * 14, { dir: 1, mute: true, brows: 'angry' }) : { ...rest, view: 'side', dir: 1, mute: true, brows: 'angry' });
  cam(S, c, [lerp(2.7, 3.2, k), DECK + 2.2, -3.0], [10, DECK + 0.9, -0.6], 44);   // from the port side: the foremast stays behind his path
  finish(S, c, V(9, 2, 0)); return DUSKG();
});
cut(S_('d13', -0.1), 'd13: Woof! Woof! Woof! (straight ahead)', (W, t, k, c) => {
  const S = duskDeck(W, t), sp = at('speed', BOW, bark(t, { view: 'side', dir: 1 }));
  const u = ((t - S_('d13')) / 0.55) % 1; if (t > S_('d13') && t < END('d13')) prop('wave', BOW[0] + 0.55, DECK + 0.75, BOW[1], { u });
  cuA(S, c, sp, -0.9, { d: 2.2, fov: 38, dy: -0.2 });
  finish(S, c, V(11, 2, 0)); return DUSKG();
});
cutP(END('d13', 0.3), 'd14: one second; rocks 170 metres ahead, right in front of the ship', picShot('echomap', (t, k) => ({ step: 2, k: U(S_('d13'), B.echo3 + 0.6, t) })));
cut(S_('d15', -0.1), 'd15: Finn — Captain, rocks dead ahead! Turn right, now!', (W, t, k, c) => {
  const S = duskDeck(W, t), late = t > W_('d15', 'turn', 0, -0.2);
  const f = at('finn', F.finn, late ? { ...point(0.1), armL: [-0.3, 0.2], look: 0.7, brows: 'shock', shout: 1 } : { ...scared(t, 2), mouth: undefined, look: -0.5 }, 0.4, 0.6);
  cu(S, c, f, { d: 2.0, fov: 38, side: -0.2, dy: -0.12 });
  finish(S, c, V(F.finn[0], 2, F.finn[1])); return DUSKG();
});
cut(S_('d16', -0.15), 'd16: Captain Crane spun the wheel; the Kestrel turned, slowly, slowly', (W, t, k, c) => {
  const late = t > W_('d16', 'kestrel', 0, -0.2);
  if (!late) {
    const S = duskDeck(W, t), sp = U(B.wheel, B.wheel + 1.2, t);
    put('captain', QX - 2.7, 0.0, { armL: { reach: [-0.32 + 0.2 * Math.sin(sp * 8), 1.1] }, armR: { reach: [0.32 - 0.2 * Math.sin(sp * 8), 1.18] }, brows: 'angry', look: 0, mute: true }, QDECK);
    cam(S, c, [QX + 1.6, QDECK + 1.6, 1.4], [QX - 2.6, QDECK + 1.3, 0], 42);
    finish(S, c, V(QX - 2.6, 4, 0)); return DUSKG();
  }
  const S = duskDeck(W, t, { heading: -0.35 * E(U(W_('d16', 'kestrel', 0, -0.2), END('d16', 1.0), t)) });
  camW(c, [-20, 9, 16], [4, 2, 0], 40);
  finish(S, c, null); return DUSKG();
});
const PR = [4.7, 2.9];                // Speed at the starboard rail (barking to the right)
cut(S_('d17', -1.6), 'd17: Speed barked to the right; this time nothing came back', (W, t, k, c) => {
  const S = duskDeck(W, t, { heading: -0.35 }), sp = at('speed', PR, t < B.bark4 + 1.3 ? bark(t) : { ...rest, look: 0.3, brows: 'neutral', mute: true });
  const u = ((t - B.bark4) / 0.55) % 1; if (t > B.bark4 && t < B.bark4 + 1.3) prop('wave', PR[0], DECK + 0.75, PR[1] + 0.5, { u });
  if (t < S_('d17', 1.0)) cu(S, c, sp, { d: -2.2, fov: 36, dy: -0.15 });
  else cam(S, c, [PR[0] - 0.2, DECK + 1.6, -0.6], [PR[0] + 0.4, DECK + 1.0, 30], 46);
  finish(S, c, V(PR[0], 2, PR[1])); return DUSKG();
});
cutP(W_('d17', 'only', 0, -0.3), 'd17: only open sea (the map: right, nothing)', picShot('echomap', (t, k) => ({ step: 3, k: 1 })));
cut(S_('d18', -0.1), 'd18: the Kestrel sailed out into open water; the echoes came later, then not at all', (W, t, k, c) => {
  const S = duskDeck(W, t, { heading: -0.35 });
  camW(c, [lerp(-14, -18, k), 7, lerp(-14, -16, k)], [6, 2, 3], 40);
  finish(S, c, null); return DUSKG();
});
cutP(W_('d18', 'and', 0, -0.2), 'd18: the turn (the map)', picShot('echomap', (t, k) => ({ step: 4, k })));
cut(S_('d19', -0.4), 'd19: when the fog lifted: black rocks, right where the Kestrel would have been', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.dawn, heading: -0.35, wind: 0.5 }), u = U(S_('d19', -0.4), S_('d19', 3.0), t);
  prop('fog', 40, -0.4, lerp(-6, -40, E(u)), { t, a: 1 - 0.8 * E(u), tint: TDAWN });
  prop('rocks', 26, -0.5, -3, { t, tint: [0.9, 0.85, 0.8] });
  prop('cliff', 70, -0.6, -80, { tint: [0.75, 0.68, 0.66] });
  camW(c, [lerp(-11, -9, k), 6.5, lerp(9, 8, k)], [22, 1.5, -3], 40); glowSun(S, c, 0.6);
  finish(S, c, null); return DAWNG();
});
cut(S_('d20', -0.15), 'd20: Haldor — That bark of yours ... just saved my ship.', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.dawn, heading: -0.35 });
  at('bosun', F.bosun, { armL: { reach: [-0.55, 1.05] }, armR: [0.3, -0.2], look: -0.5, smile: 0.5, brows: 'worried' });
  at('speed', F.speed, { ...rest, look: 0.5, smile: 0.6, brows: 'shock', mute: true });
  cam(S, c, [lerp(5.6, 5.7, k), DECK + 1.4, 2.0], [5.7, DECK + 1.3, -1.0], 42); glowSun(S, c, 0.4);
  finish(S, c, V(5.7, 2, -1)); return DAWNG();
});
cut(S_('d21', -0.1), 'd21: Speed — Chat, did you see that? I saved the whole ship! Let\'s go!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.dawn, heading: -0.35 }), lg = t > W_('d21', 'let', 0, -0.1);
  const sp = at('speed', F.speed, lg ? hype2(t) : hype(t));
  cu(S, c, sp, { d: 2.0, fov: 38, dy: -0.15 }); glowSun(S, c, 0.4);
  finish(S, c, V(F.speed[0], 2, F.speed[1])); return DAWNG();
});
cut(S_('d22', -0.1), 'd22: Haldor — Who is Chat?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.dawn, heading: -0.35 });
  const h = at('bosun', F.bosun, { ...worried, look: Math.sin(t * 2.5) * 0.8, armR: arm2(1.1, 1.2), lid: 0.2 });
  cu(S, c, h, { d: 2.2, fov: 36, side: 0.3, dy: -0.12 });
  finish(S, c, V(F.bosun[0], 2, F.bosun[1])); return DAWNG();
});

// ===== act 5: the true part
cut(S_('e1', -0.4), "e1: now here's the twist: Speed's barking wasn't just luck", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A13.sail, wind: 1 });
  cam(S, c, [lerp(-24, -20, k), lerp(3, 4.5, k), lerp(22, 18, k)], [0, 5, 0], 40); glowSun(S, c, 0.3);
  finish(S, c, null); return GR();
});
cutP(S_('e2', -0.1), 'e2: real sailors did it: a short blast on the whistle, listen for the echo off the cliffs', picShot('whistle', (t, k) => ({ k })));
cutP(S_('e4', -0.1), 'e4: bats, dolphins, and sonar', picShot('bats', (t, k) => ({ k })));
cut(S_('e5', -0.2), 'e5: next morning, back in the harbour, Speed jumped onto the dock and ran off', (W, t, k, c) => {
  const S = harbour(W, t), j = U(B.hop, B.hop + 0.85, t);
  const rz = halfB(LAND[0] / 30 + 0.5) * 0.985 - 0.05, ry = topY(LAND[0] / 30 + 0.5) + 0.1;   // on the cap rail
  if (j <= 0) put('speed', LAND[0], rz, { armR: arm2(2.6, 0.3 + 0.4 * Math.sin(t * 9)), armL: [-0.3, 0.2], look: 0.5, smile: 0.8, mute: true }, ry);
  else if (j < 1) hop('dock', 'speed', [LAND[0], ry + DY, rz], [LAND[0] - 0.6, PIER.top, 6.8], j, 1.2, { armL: [-2.6, 0.3], armR: [2.6, -0.3], legL: [0.3, -1.0], legR: [-0.2, -0.9], smile: 0.9, mouth: 0.4, mute: true });
  else { const x = LAND[0] - 0.6 + 14 * U(B.hop + 0.85, B.hop + 3.5, t); show(C.dock, 'speed', x, PIER.top, 6.9, run(t * 15, { dir: 1, mute: true })); prop('zoomW', x - 0.35, PIER.top + 0.1, 6.9, { t, dir: 1 }); }
  camW(c, [LAND[0] + 2.0, 2.6, 14.0], [LAND[0] + 1.2, 2.0, 5.0], 48); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('e6', -0.1), 'e6: Speed (on the dock) — Bye, chat! Bye, pirates! Woof! Woof!', (W, t, k, c) => {
  const S = harbour(W, t), w = t > W_('e6', 'woof', 0, -0.15);
  show(C.dock, 'speed', 8.0, PIER.top, 7.0, w ? bark(t) : { armR: arm2(2.6, 0.3 + 0.4 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.9, brows: 'shock', look: 0 });
  camW(c, [8.0, PIER.top + 1.6, 9.6], [8.0, PIER.top + 1.25, 7.0], 36); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('e7', -0.15), 'e7: Haldor never found out who Chat was; he tied up the bell rope, just in case', (W, t, k, c) => {
  const S = harbour(W, t), u = U(B.tie, B.tie + 1.6, t);
  at('bosun', BS, { armL: { reach: [-0.5 + 0.05 * Math.sin(t * 8) * (u < 1 ? 1 : 0), 1.2] }, armR: { reach: [-0.3, 1.25] }, look: -0.4, brows: 'angry', smile: 0.3, mute: true });
  cam(S, c, [lerp(-2.6, -2.4, k), DECK + 1.9, -0.4], [1.2, DECK + 1.1, -1.4], 40);
  finish(S, c, V(1.6, 2, -1.3)); return GR();
});
cut(S_('e8', -0.2), 'e8: so, if Speed joined your crew, what job would you give him? (the crew waves)', (W, t, k, c) => {
  const S = harbour(W, t);
  for (const [id, x, z, kk] of [['ruth', -5.6, 3.1, 3], ['captain', -4.8, 3.25, 0], ['finn', -3.9, 3.3, 2], ['bosun', -3.0, 3.1, 1]])
    put(id, x, z, { armR: arm2(2.5, 0.3 + 0.4 * Math.sin(t * 7 + kk)), armL: [-0.3, 0.2], smile: 0.8, look: 0.3, mute: true }, DECK + 0.35);
  show(C.dock, 'speed', lerp(-7.6, -7.9, k), PIER.top, 8.0, { armR: arm2(2.6, 0.3 + 0.4 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.9, brows: 'shock', look: 0.4, mute: true });
  camW(c, [lerp(-9.6, -9.9, k), 2.6, 12.5], [-4.6, 2.5, 4.0], 46); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title in the video)
export function overlay() { return []; }

// ------------------------------------------------------------------ the thumbnail (film/thumb13.html, ep13/thumb.js)
// Speed huge on the right, shouting with both arms up (his hype face), the sea and the sky behind him so the words go
// top left in clear sky; behind him Haldor covers his ears and Finn laughs. v: framing variants.
export function thumbSpeed(W, c, v = 'a') {
  const t = 1.3, S = deck(W, t, { atmo: A13.sail, wind: 0.5 });
  for (const g of S.ship.guns || []) g.visible = false;            // a muzzle at the bulwark reads as a black hole
  // the camera low (the crew's chests), tilted up: the sky fills the top for the words, the crew stays under them
  const P = { a: { cx: -0.1, lx: -0.85, d: 2.1, up: 0.95, ly: 1.75, fov: 42 }, b: { cx: -0.2, lx: -0.78, d: 2.15, up: 0.85, ly: 1.6, fov: 42 },
              c: { cx: -0.25, lx: -1.05, d: 2.6, up: 0.95, ly: 1.7, fov: 38 } }[v] || {};
  const SP = [5.4, -1.2];
  put('speed', SP[0], SP[1], { armL: [-2.7, 0.3], armR: [2.7, -0.3], shout: 1, smile: 0.9, mouth: 1, brows: 'shock', wide: 1, look: 0.05, mute: true });
  put('bosun', 4.1, -2.7, { ...scared(t, 1), mouth: 0.9, round: 1, look: 0.4, sweat: 1, mute: true });
  put('finn', 3.0, -2.9, { armL: [-0.4, 0.6], armR: [0.6, -0.4], happyEyes: 1, smile: 1, mouth: 0.8, look: 0.4, mute: true });
  cam(S, c, [SP[0] + P.cx, DECK + P.up, SP[1] + P.d], [SP[0] + P.lx, DECK + P.ly, SP[1] - 1.0], P.fov); glowSun(S, c, 0.2);
  finish(S, c, V(4.5, 2, -1.5), 12);
  return GR({ exposure: 1.08, sat: 1.32, contrast: 1.08, vignette: 0.12 });
}
