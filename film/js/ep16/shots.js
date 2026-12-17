// LOST LEGENDS — Episode 016: BERMUDA TRIANGLE ("We sailed into the Bermuda Triangle")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep16_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship, the ghost ship and in the Ep7 cabin and berth
// deck. The three speakers (Captain Crane, Bosun Haldor and Finn) are on screen, mouths on their own voice, when they
// talk; Ruth never speaks.
// The animation upgrade (the viewer: "improve the animation and graphics"): the toon cards take real light at night
// (light.js: a lantern in a hand lights the face warm, the storm's lightning puts a cold rim on everyone, Saint Elmo's
// fire lights them blue from above), the camera shakes on the thunder, a scare is a squash and stretch, the cuts are
// faster and the camera pushes in on the scares.
// Light: a sunny day and the golden weed (act 1), a starry night with one lantern, the night storm (black sky, rain,
// lightning, the blue fire, the rogue wave), white fog at night (the ghost ship), the North Star, Bermuda at dawn, a
// candle in a hammock. The facts are drawn pictures ('pic' set). Cold open on the storm with the narrator speaking; no
// title words in the video.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, QDECK, LAMP, MAINX, FOREX } from '../ep7/ship.js';
import { A, G, sea, camS, shade, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard } from '../toonprops.js';
import { rain, squallCloud } from '../ep14/draw.js';
import { lanternHeld } from '../ep15/draw.js';
import { compassFace, rogue, bermuda, fogBank, dinner, clock, logbookOpen, bookHeld, candleHeld, picture } from './draw.js';
import { buildBermudaSea, buildBermudaInside, flatCard, CABIN, LADDER, POLARIS } from './sets.js';
import { litCard, setLight } from './light.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, B, flashAt, strikeAt } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05, in: 0.02 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ light
const SEA = { deep: [0.0, 0.11, 0.18], sss: [0.02, 0.27, 0.32] };
const A16 = {
  day: { ...A.day, ...SEA, amp: 0.04, cloudCover: 0.15 },
  // the third night: clear, stars, a thin moon low behind (cool fill), one lantern
  night: { ...A.night, zenith: [0.004, 0.008, 0.024], horizon: [0.03, 0.05, 0.1], fog: [0.02, 0.035, 0.065], fogDensity: 0.003, cloudCover: 0.04, amp: 0.05, hemi: 0.45, lightIntensity: 0.55 },
  // the storm at night: a black sky, a rough sea, lit by the lightning
  storm: { ...A.night, zenith: [0.008, 0.01, 0.016], horizon: [0.03, 0.035, 0.048], fog: [0.025, 0.03, 0.042], fogDensity: 0.011, sunDir: [-0.4, 0.5, -0.7], sunColor: [0.12, 0.14, 0.2], sunSize: 3,
    cloud: [0.05, 0.055, 0.07], cloudCover: 1.0, horizonFog: 0.6, amp: 0.24, foam: 0.7, light: [0.42, 0.5, 0.72], lightIntensity: 0.4, sky: [0.24, 0.28, 0.4], ground: [0.02, 0.02, 0.03], hemi: 0.42,
    deep: [0.0, 0.008, 0.014], sss: [0.0, 0.02, 0.03] },
  // after the wave: white fog, at night (the moon somewhere above it)
  fog: { ...A.night, zenith: [0.09, 0.11, 0.14], horizon: [0.17, 0.2, 0.24], fog: [0.17, 0.2, 0.24], fogDensity: 0.034, sunDir: [0.3, 0.7, -0.5], sunColor: [0.2, 0.22, 0.26], sunSize: 4,
    cloud: [0.17, 0.19, 0.22], cloudCover: 0.7, horizonFog: 0.7, amp: 0.02, light: [0.55, 0.62, 0.78], lightIntensity: 0.6, sky: [0.42, 0.47, 0.58], ground: [0.06, 0.06, 0.07], hemi: 0.75,
    deep: [0.01, 0.02, 0.03], sss: [0.0, 0.03, 0.04] },
  dawn: { ...A.dawn, amp: 0.05 },
  gold: { ...A.golden, amp: 0.04 },
};
function mixA(a, b, u) { const o = {}; for (const k of Object.keys(a)) { const p = a[k], q = b[k] ?? p; o[k] = Array.isArray(p) ? p.map((v, i) => lerp(v, q[i], u)) : typeof p === 'number' ? lerp(p, q, u) : p; } return o; }
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const NG = (extra = {}) => GR({ exposure: 1.35, sat: 1.05, contrast: 1.12, bloom: 0.5, thresh: 0.75, vignette: 0.5, tint: [0.92, 0.97, 1.1], ...extra });       // night
const SG = (extra = {}) => GR({ exposure: 1.45, sat: 0.92, contrast: 1.15, bloom: 0.45, thresh: 0.7, vignette: 0.55, tint: [0.9, 0.96, 1.12], grain: 0.03, ...extra });   // storm
const FG = (extra = {}) => GR({ exposure: 1.12, sat: 0.75, contrast: 1.04, bloom: 0.35, thresh: 0.8, vignette: 0.48, tint: [0.94, 0.99, 1.05], grain: 0.02, ...extra });   // fog
const DAWNG = (extra = {}) => GR({ exposure: 1.06, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.2, tint: [1.05, 0.98, 0.95], ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.03, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.2, tint: [1.05, 0.99, 0.93], ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const ING = (extra = {}) => GR({ exposure: 1.4, bloom: 0.45, thresh: 0.75, vignette: 0.55, sat: 0.95, contrast: 1.1, ...extra });    // inside, at night

// what the toon cards take (light.js): the night's colour, lamps, a rim
const WARM = [1.5, 1.02, 0.55], ELMO = [0.5, 0.78, 1.5];
const LT = {
  night: { amb: [0.3, 0.34, 0.5], rim: { dir: [-0.45, 0.9], col: [0.16, 0.2, 0.34], w: 3 } },
  storm: { amb: [0.26, 0.29, 0.4], rim: { dir: [-0.5, 0.86], col: [0.2, 0.24, 0.36], w: 3 } },
  fog: { amb: [0.5, 0.54, 0.62], rim: { dir: [0.3, 0.95], col: [0.22, 0.24, 0.28], w: 3 } },
  cabin: { amb: [0.2, 0.24, 0.38], rim: { dir: [-0.9, 0.4], col: [0.3, 0.4, 0.7], w: 3 } },
  berth: { amb: [0.18, 0.18, 0.26], rim: null },
};
let LIGHT = null, LAMPS = [];

// ------------------------------------------------------------------ the cast
const SAY = { haldor: 'bosun', crane: 'captain', finn: 'finn' };
LOOKS.captainNight = { ...LOOKS.captain, coat: '#ece6d6', vest: '#ece6d6', trim: '#cfc6b2', coatLen: 0.52 };   // Crane in his nightshirt (and his hat)
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3 };
// the Kestrel's deck (ship space): guns at x -6.6, -1.2, 3.0 on both sides (z +-3.3), the mainmast at 0.6, the bell
// frame at (1.9, -1.6), coils at (0.3, -2.9) (8.0, 2.9) (-7.2, -2.9), barrels at (-1.1, 2.75) (-0.4, 3.0), crates at
// (6.2, 2.6) (6.3, 1.55), the main hatch x -4.3..-2.9, the fore hatch x 3.7..4.9, z -0.6..0.6. The rails at z +-4.0.
// The quarterdeck (QDECK) from x -9 aft, the wheel at (-11, 0); the binnacle (the compass) in front of it.
const ST = { captain: [1.7, 0.45], finn: [3.0, 0.5], bosun: [2.3, -0.4], ruth: [3.1, -0.9] };
const PORT = { captain: [5.0, -3.05], finn: [4.35, -2.45], bosun: [5.85, -2.2], ruth: [6.6, -2.75] };   // at the port rail
const STBD = { captain: [4.6, 3.05], finn: [3.95, 2.1], bosun: [5.3, 1.8], ruth: [4.35, 1.05] };       // at the starboard rail
const WHEEL_AT = [-11.7, 0.0], BINN = [-10.3, 0.0], QD = { captain: [-10.75, 1.0], bosun: [-10.6, -1.15], finn: [-11.7, 0.0] };
// the ghost ship (her own space): she lies off the port side; her deck between the cabin door (x -8.4) and the mizzen
const GHOST = { x: 3.0, z: -15.5, h: 0.1 };
const GS = { captain: [-6.5, 0.7], finn: [-6.0, -0.35], bosun: [-7.2, -1.0] };
// the ghost cabin (berth space; the Ep7 cabin at x 40): the table x 38.85..40.15, z -1..1; the door at +x
const GC = { captain: [41.35, 0.75], bosun: [41.75, -0.7], finn: [40.9, 0.95] };
// the berth deck: your hammock (slot 1) and Haldor's (slot 3)
const HAM = { finn: [-5.06, 1.7], bosun: [-3.91, 1.7] };   // just in front of the hammock's rim (x -5.2 and -4.05), so its edge never crosses a face

let C = {}, GC_ = {}, IC = {}, PC = {}, FL = {}, ALL = [], WORLD = null;
let NOW = 0, TINT = [1, 1, 1], BINNM = null;

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildBermudaSea(), sh = S.ship.group, I = buildBermudaInside(), gh = S.ghost;
  gh.group.position.set(GHOST.x, -1.0, GHOST.z); gh.group.rotation.y = GHOST.h;
  S.merchant.group.traverse((o) => { if (o.isMesh) o.material.side = THREE.DoubleSide; });   // her hull is single-sided (seen from afar in Ep7)
  for (const i of [1, 3]) I.hammocks[i].piv.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop < 0.02) o.visible = false; });   // no ropes across the faces
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  const crew = (id, parent, look = id) => { const c = add(toon(look, 500, id === 'bosun' ? { box: [2.4, 2.4] } : {}), parent); litCard(c.card); return c; };
  for (const id of ['captain', 'bosun', 'finn', 'ruth']) C[id] = crew(id, sh);
  C.night = crew('captain', sh, 'captainNight');
  for (const id of ['captain', 'bosun', 'finn']) GC_[id] = crew(id, gh.group);
  for (const id of ['captain', 'bosun', 'finn']) IC[id] = crew(id, I.scene);
  // the binnacle: a wooden post in front of the wheel, a brass bowl, the compass card on top
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 }));
  post.position.set(BINN[0], QDECK + 0.5, BINN[1]); post.castShadow = true; sh.add(post);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xc8962e, metalness: 0.7, roughness: 0.35 }));
  bowl.position.set(BINN[0], QDECK + 1.02, BINN[1]); sh.add(bowl);
  FL.compass = flatCard(0.42, 0.42, 1400, (x, o) => compassFace(x, o)); FL.compass.group.position.set(BINN[0], QDECK + 1.065, BINN[1]); FL.compass.group.rotation.y = PI / 2; sh.add(FL.compass.group);
  BINNM = FL.compass;
  // props: the rogue wave, Bermuda, fog banks, the storm cloud, rain
  PC.wall = add(propCard(140, 46, 9, (x, o) => rogue(x, { ...o, w: 140, h: 46 })), S.scene);
  PC.bermuda = add(propCard(320, 48, 7, (x, o) => bermuda(x, { ...o, w: 320, h: 48 })), S.scene);
  PC.fog1 = add(propCard(80, 14, 10, (x, o) => fogBank(x, { ...o, w: 80, h: 14 })), S.scene);
  PC.fog2 = add(propCard(80, 14, 10, (x, o) => fogBank(x, { ...o, w: 80, h: 14 })), S.scene);
  PC.cloud = add(propCard(420, 110, 4, (x, o) => squallCloud(x, { ...o, w: 420, h: 110 })), S.scene);
  PC.rain = add(propCard(12, 8, 90, (x, o) => rain(x, { ...o, w: 12, h: 8 })), S.scene);
  PC.rain2 = add(propCard(30, 16, 40, (x, o) => rain(x, { ...o, w: 30, h: 16, n: 260 })), S.scene);
  // the ghost cabin: dinner on the table, the stopped clock, the open logbook
  for (const k of ['map', 'logbook', 'oldBook']) if (I[k]) I[k].visible = false;
  I.table.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry') o.visible = false; });   // the telescope and the rum
  FL.dinner = flatCard(1.2, 1.45, 500, (x, o) => dinner(x, o)); FL.dinner.group.position.set(CABIN.x - 0.5, I.TOP + 0.004, -0.27); I.scene.add(FL.dinner.group); FL.dinner.pose({});
  FL.book = flatCard(0.54, 0.38, 1400, (x, o) => logbookOpen(x, o)); FL.book.group.position.set(CABIN.x - 0.35, I.TOP + 0.006, 0.72); FL.book.group.rotation.y = 0.2; I.scene.add(FL.book.group); FL.book.pose({});
  PC.clock = add(propCard(0.5, 0.64, 900, (x, o) => clock(x, o)), I.scene);
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, in: I, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
  return WORLD;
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
function lipOf(tid, t) { for (const id of SPEAKS[tid] || []) { const r = lipAt(id, T[id][0], t); if (r) return r; } return null; }
function show(c, tid, x, y, z, o = {}) { c.group.visible = true; c.group.position.set(x, y, z); c._o = o; c._tid = tid; return c; }
const put = (id, x, z, o = {}, y = DECK) => show(C[id], id, x, y, z, o);
const at = (id, P, o = {}, dx = 0, dz = 0) => put(id, P[0] + dx, P[1] + dz, o);
const atQ = (id, P, o = {}) => put(id, P[0], P[1], o, QDECK);
const gst = (id, P, o = {}) => show(GC_[id], id, P[0], WORLD.sea.ghost.deckY, P[1], o);
const inn = (id, P, o = {}, y = 0) => show(IC[id], id, P[0], y, P[1], o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = c._o.mute ? null : lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...(o.tint || TINT));
  if (o.squash) { const s = o.squash; c.group.scale.set(1 + s, 1 - s, 1); }
}
// a scare: squash down, then stretch up, then settle (t0 the scare)
const jolt = (t0, t, k = 1) => { const u = t - t0; if (u < 0 || u > 0.7) return 0; return k * (u < 0.08 ? 0.09 * u / 0.08 : u < 0.22 ? lerp(0.09, -0.07, (u - 0.08) / 0.14) : -0.07 * Math.exp(-(u - 0.22) * 9) * Math.cos((u - 0.22) * 18)); };
function finish(S, cam, at_, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { const o = c._o || {}; c.pose({ t: NOW, ...o }); c.tint(...(o.tint || (o.raw ? [1, 1, 1] : TINT))); c.mat.opacity = o.opacity ?? 1; c.mat.transparent = true; }
    c.face(cam);
  }
  if (LIGHT) { const L = { ...LIGHT, lights: [...(LIGHT.lights || []), ...LAMPS].slice(0, 4) }; setLight(L); } else setLight(null);
  if (at_ && S && S.sun) shade(S, at_, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
const cam = (S, c, p, l, fov = 40, roll = 0) => camS(S, c, V(...p), V(...l), fov, roll);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
function cuA(S, c2, c, ang, { d = 1.8, up = 0, fov = 34, dy = -0.08, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)), V(p.x, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };
function cuI(c2, c, { d = 1.5, side = 0, up = 0, fov = 34, dy = -0.06, ang = 0 } = {}) {
  const p = c.group.position, h = p.y + HEAD(c._tid);
  camW(c2, [p.x + side + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)], [p.x + side * 0.25, h + dy, p.z], fov);
}
// a camera on the ghost ship, given in her space
function camG(S, c, p, l, fov = 40) { const g = S.ghost.group; g.updateMatrixWorld(true); c.position.copy(g.localToWorld(V(...p))); c.up.set(0, 1, 0); c.lookAt(g.localToWorld(V(...l))); c.fov = fov; c.updateProjectionMatrix(); }
function cuG(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, ang = 0 } = {}) { const p = c.group.position, h = p.y + HEAD(c._tid); camG(S, c2, [p.x + side + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)], [p.x + side * 0.25, h + dy, p.z], fov); }
// the camera jumps with the thunder, and drifts a little in the storm (handheld)
function shake(c, t, k = 1) {
  const s = strikeAt(t); let a = 0; if (s) a = s[1] * 0.014 * Math.exp(-(t - s[0]) * 7) * k;
  c.rotateX(a * Math.sin(t * 93) + 0.0035 * k * Math.sin(t * 1.7)); c.rotateY(a * Math.cos(t * 71) + 0.003 * k * Math.sin(t * 1.3 + 1)); c.rotateZ(0.004 * k * Math.sin(t * 0.9));
}
// a hand's place in the world (for a lamp's light): card-space point (hx, hy) on toon card c
function handW(c, hx, hy) { c.group.updateMatrixWorld(true); return c.group.localToWorld(V(hx * ((c._o && c._o.dir) || 1), hy, 0.1)); }
const lamp = (p, col = WARM, r = 3.2) => { LAMPS.push({ p, col, r }); };
const LAMPUP = { armR: { reach: [0.32, 1.95], hold: lanternHeld(1) } }, LAMPLOW = { armR: { reach: [0.42, 1.05], hold: lanternHeld(1) } };
const LAMPMID = (id) => ({ armR: { reach: [0.4, LOOKS[id].neck - 0.12], hold: lanternHeld(1) } });
const lampHand = (c, kind = 'low') => kind === 'up' ? handW(c, 0.32, 1.78) : kind === 'mid' ? handW(c, 0.4, LOOKS[c._tid].neck - 0.29) : handW(c, 0.42, 0.88);
const pic = (W, name, o) => W.pic.draw(name, o);
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);
const picShot = (name, o = {}, g = PICG, z = [7.8, 7.4]) => (W, t, k, c) => { LIGHT = null; pic(W, name, { t, k, ...(typeof o === 'function' ? o(t, k) : o) }); PICCAM(c, k, ...z); return g(); };

// one frame on the sea. o: atmo, wind, heel, roll, tint, lamp (the stern lantern), stars (0..1), cover (stars gone)
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A16.day;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.3, wind: o.wind ?? 0.7, flag: o.flag ?? 0.4, sand: 0, heel: o.heel || 0, heading: o.heading || 0, lamp: o.lamp || 0, merchant: o.merchant || null });
  S.ship.group.visible = true; S.U.uAmp.value = atmo.amp; S.U.uFoam.value = atmo.foam || 0;
  for (const b of S.ship.qBarrels || []) b.visible = false;
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); }
  S.starM.opacity = o.stars || 0; S.starU.uCover.value = o.cover || 0; S.polaris.visible = !!o.polaris; S.polaris.material.opacity = o.polaris || 0;
  S.elmo.forEach((e) => { e.g.visible = false; }); S.elmoLight.intensity = 0;
  S.bolt.visible = false; S.ghost.group.visible = !!o.ghost; S.weed.visible = !!o.weed; S.candle.visible = false;
  BINNM.pose({ ang: o.needle || 0, t, rain: o.rainDrops || 0, dark: o.binDark || 0 });
  TINT = o.tint || [1, 1, 1]; LIGHT = o.light || null; LAMPS = [];
  if (o.lamp) lamp(S.ship.group.localToWorld(V(LAMP.x + 0.36, QDECK + 1.45, LAMP.z)), WARM, 4.5);
  return S;
}
const day = (W, t, o = {}) => deck(W, t, o);
const nightD = (W, t, o = {}) => deck(W, t, { atmo: A16.night, wind: 0.4, flag: 0.2, roll: 0.4, lamp: 1, stars: 1, tint: [1, 1, 1], light: LT.night, ...o });
const fogD = (W, t, o = {}) => deck(W, t, { atmo: A16.fog, wind: 0.1, flag: 0.05, roll: 0.15, lamp: 1, tint: [1, 1, 1], light: LT.fog, ...o });
const dawnD = (W, t, o = {}) => deck(W, t, { atmo: A16.dawn, wind: 0.5, flag: 0.3, tint: [1.04, 0.94, 0.88], ...o });
const goldD = (W, t, o = {}) => deck(W, t, { atmo: A16.gold, wind: 0.5, flag: 0.3, tint: [1.05, 0.95, 0.86], ...o });
// the storm: lightning (the sky, the sea, the cards and the post all flash), rain, the bolt in the sky
function stormD(W, t, o = {}) {
  const f = flashAt(t), S = deck(W, t, { atmo: A16.storm, wind: 1, flag: 1, roll: 1.9, lamp: 1, heel: 0.07 * Math.sin(t * 0.5), tint: [1, 1, 1], ...o });
  S.U.uFlash.value = f * 1.2; S.hemi.intensity = A16.storm.hemi + f * 2.4; S.hemi.color.setRGB(0.5 + 0.5 * f, 0.56 + 0.5 * f, 0.75 + 0.5 * f); S.sun.intensity = A16.storm.lightIntensity + f * 2.5;
  const L = LT.storm; LIGHT = { amb: L.amb.map((v, i) => v + f * [0.9, 0.95, 1.15][i]), rim: { dir: L.rim.dir, col: L.rim.col.map((v, i) => v + f * [1.2, 1.3, 1.6][i]), w: 3 + 2 * f } };
  S._flash = f;
  return S;
}
// the bolt in the sky for the strike now (call after the camera is set): far off, in front of the camera, to one side
function boltOn(S, c, side = 1) {
  const s = strikeAt(NOW); if (!s) return; const u = NOW - s[0]; if (u > 0.3 || (u > 0.07 && u < 0.13)) return;
  S.drawBolt(s[2]); const p = c.getWorldPosition(V(0, 0, 0)), d = c.getWorldDirection(V(0, 0, 0)); d.y = 0; d.normalize(); const r = V(d.z, 0, -d.x);
  const sd = (rnd(s[2]) < 0.5 ? -1 : 1) * side * (40 + 50 * rnd(s[2] + 1));
  S.bolt.position.copy(p).addScaledVector(d, 260).addScaledVector(r, sd); S.bolt.position.y = 70; S.bolt.lookAt(p.x, 70, p.z); S.bolt.visible = true;
}
function rainOn(S, c, a = 0.75) {
  const p = c.getWorldPosition(V(0, 0, 0)), d = c.getWorldDirection(V(0, 0, 0)); d.y = 0; d.normalize();
  const n = p.clone().addScaledVector(d, 4.5), f = p.clone().addScaledVector(d, 16);
  const tn = 1 + 0.8 * (S._flash || 0);
  prop('rain', n.x, n.y - 4, n.z, { t: NOW, a, raw: true, tint: [tn, tn, tn] }); prop('rain2', f.x, f.y - 8, f.z, { t: NOW + 3, a: a * 0.9, raw: true, tint: [tn, tn, tn] });
}
// the blue fire on the masts (s 0..1), its light on the deck and the cards
function elmoOn(S, t, s = 1) {
  S.elmo.forEach((e, i) => { e.g.visible = s > 0; const f = s * (0.75 + 0.25 * Math.sin(t * 31 + i * 2) * Math.sin(t * 17 + i)); e.a.material.opacity = f; e.b.material.opacity = Math.min(1, f * 1.2); e.a.scale.setScalar(2.4 * e.s * (0.9 + 0.2 * Math.sin(t * 23 + i))); });
  S.elmoLight.intensity = 9 * s * (0.85 + 0.15 * Math.sin(t * 29));
  if (LIGHT) { LIGHT = { ...LIGHT, amb: LIGHT.amb.map((v, i) => v + s * [0.12, 0.2, 0.45][i]), rim: { dir: [0, 1], col: [0.35 * s + 0.1, 0.55 * s + 0.1, 1.1 * s + 0.2], w: 4 } }; }
}
// the ghost ship in the fog (o.x/o.z move her, o.sway)
function ghostOn(S, t, o = {}) {
  const g = S.ghost, gr = g.group; gr.visible = true; gr.position.set(o.x ?? GHOST.x, -1.0 + 0.06 * Math.sin(t * 0.6), o.z ?? GHOST.z); gr.rotation.set(0.012 * Math.sin(t * 0.5), o.h ?? GHOST.h, 0.008 * Math.sin(t * 0.4), 'YXZ');
  g.wheel.rotation.set(0, PI / 2, o.wheel ?? 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.31));
  if (g.bellPivot) g.bellPivot.rotation.x = o.bell || 0;
  gr.updateMatrixWorld(true); return g;
}
// one frame below: 'ghost' (the ghost cabin by cold moonlight) or 'berth' (the berth deck at night)
function below(W, t, mode = 'ghost', o = {}) {
  const I = W.in; NOW = t; I.update(t, { sway: mode === 'ghost' ? 0.6 : 0.2 });
  for (const p of [...Object.values(I.P), ...I.extras]) p.group.visible = false;
  I.myBiscuit.visible = false; I.weevils.forEach((w) => { w.visible = false; }); I.cartridge.visible = false; I.openList.visible = false;
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); }
  I.lanterns.forEach((l) => l.set(0)); I.shaft.intensity = 0; I.shaftGlow.material.opacity = 0; I.lamp.intensity = 0; I.winSun.intensity = 0; I.cabFill.intensity = 0; I.dust.material.opacity = 0;
  I.skyM.color.setRGB(0.05, 0.07, 0.14); I.hemiB.intensity = 0.1; I.moon.intensity = 0; TINT = [1, 1, 1]; LAMPS = [];
  I.hammocks.forEach((h) => { h.g.visible = mode === 'berth'; });
  // in a hammock the card is clipped at the rim (clipY), so it never needs the canvas in front of it: the canvas's top edge would cut across the face
  for (const c of Object.values(IC)) { c.card.material.depthTest = mode !== 'berth'; c.card.renderOrder = mode === 'berth' ? 10 : 0; }
  I.hammocks[3].piv.traverse((o) => { if (o.isMesh && (o.geometry.type === 'CapsuleGeometry' || o.geometry.type === 'SphereGeometry')) o.visible = false; });
  FL.dinner.group.visible = mode === 'ghost'; FL.book.group.visible = mode === 'ghost' && o.book !== false;
  if (mode === 'ghost') { I.moon.intensity = 2.2; I.outsideM.color.setRGB(0.1, 0.13, 0.2); I.dust.material.opacity = 0.03; I.dust.material.color.setRGB(0.6, 0.7, 1.0); LIGHT = LT.cabin; I.hemiB.intensity = 0.15;
    prop('clock', CABIN.x - 0.6, 1.05, 2.4, { dark: 0.15 }); }
  else { LIGHT = LT.berth; }
  return I;
}
const lampAt = (I, p, k = 5) => { I.lamp.position.copy(p); I.lamp.intensity = k; lamp(p, WARM, 3.4); };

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
const talk = (t, o = {}) => (g) => ({ armL: [-0.2, 0.1], armR: [0.75 + 0.35 * g + 0.06 * Math.sin(t * 5), 0.5], ...o });
const wave_ = (t, k = 0) => ({ armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9 + k)), armL: [-0.3, 0.2], smile: 0.9 });
const shiver = (t) => ({ dx: 0.012 * Math.sin(t * 41) });
const wheelHands = { armL: { reach: [-0.34, 0.95] }, armR: { reach: [0.34, 0.95] } };
function run(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', lean: 0.12, bob: -0.05 * s * s, legL: [0.6 * s, -0.2 - 1.1 * Math.max(0, c)], legR: [-0.6 * s, -0.2 - 1.1 * Math.max(0, -c)], armL: [-0.8 * s, -0.9], armR: [0.8 * s, -0.9], ...o }; }
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
const callOut = (id) => { const y = LOOKS[id].neck + LOOKS[id].headR * 0.55; return { armL: { reach: [-0.2, y] }, armR: { reach: [0.2, y] } }; };   // hands cupped round the mouth

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at_, name, run_, set = 'sea') => CUTS.push({ at: at_, name, set, run: run_ });
const cutP = (at_, name, run_) => cut(at_, name, run_, 'pic');
const cutI = (at_, name, run_) => cut(at_, name, run_, 'in');
// the compass close-up (ship space): looking down at the card from the helmsman's side
const COMPASSCAM = (S, c, k = 0, d = 0.62, fov = 40) => cam(S, c, [BINN[0] - 0.32 * d / 0.62, QDECK + 1.07 + d, BINN[1] + 0.06], [BINN[0], QDECK + 1.06, BINN[1]], lerp(fov, fov - 6, E(k)));
// the needle: spinning (the open), steady, turning, swinging back
const spinNeedle = (t) => t * 2.6 + 0.6 * Math.sin(t * 1.7);

// ===== the cold open (no title words): the storm, the spinning compass
cut(0, 'open: what if your pirate ship sailed into the Bermuda Triangle? (the Kestrel in the storm, wide)', (W, t, k, c) => {
  const S = stormD(W, t);
  elmoOn(S, t, 0);
  camW(c, [lerp(-30, -26, E(k)), lerp(7, 6, k), lerp(26, 22, E(k))], [0, 4, 0], 44); shake(c, t, 0.6); boltOn(S, c);
  rainOn(S, c, 0.8); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('o1', 'At', 0, -0.1), 'open: at night, in a storm (Crane at the wheel in the rain)', (W, t, k, c) => {
  const S = stormD(W, t);
  const cr = put('captain', ...WHEEL_AT, { ...wheelHands, brows: 'angry', look: 0.4, eyeY: 0.1, mute: true }, QDECK);
  cuA(S, c, cr, 0.6, { d: lerp(2.6, 2.2, E(k)), fov: 36, dy: -0.2 }); shake(c, t); boltOn(S, c);
  rainOn(S, c); finish(S, c, V(WHEEL_AT[0], 4, 0)); return SG({ flash: 0.12 * S._flash });
});
cut(W_('o1', 'With', 0, -0.1), "open: with a compass that won't point north (the needle spinning)", (W, t, k, c) => {
  const S = stormD(W, t, { needle: spinNeedle(t), rainDrops: 30 });
  COMPASSCAM(S, c, k); shake(c, t, 0.5);
  finish(S, c, null); return SG({ flash: 0.1 * S._flash, vignette: 0.6 });
});
cut(S_('o2', -0.15), "open: Haldor — Captain! The compass is spinning! We're in the Triangle!", (W, t, k, c) => {
  const S = stormD(W, t);
  const b = atQ('bosun', QD.bosun, (g) => ({ ...scared(t), ...LAMPMID('bosun'), armL: arm2(-2.4, 0.3), shout: true, sweat: 1, look: 0.4, eyeY: -0.3, squash: jolt(S_('o2', 0), t) }));
  cuA(S, c, b, 0.35, { d: 2.0, fov: 38, dy: -0.15 }); shake(c, t, 1.2); boltOn(S, c);
  finish(S, c, null); lamp(lampHand(b, 'mid')); finish(S, c, null);
  rainOn(S, c); return SG({ flash: 0.12 * S._flash });
});
cut(S_('o3', -0.15), 'open: some ships are never seen again (a dark ship in the fog, lit by lightning)', (W, t, k, c) => {
  const S = stormD(W, t, { ghost: true });
  ghostOn(S, t, { x: 40, z: -70, h: 0.6 });
  camW(c, [lerp(10, 12, k), 3.0, -8], [40, 6, -70], 40); shake(c, t, 0.4); boltOn(S, c, -1);
  rainOn(S, c, 0.6); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('o3', 'Tonight', 0, -0.1), "open: tonight, you'll find out why (Finn, wide-eyed in the rain)", (W, t, k, c) => {
  const S = stormD(W, t);
  const f = put('finn', 1.4, 1.1, { armL: { reach: [-0.15, 0.45] }, armR: { reach: [0.25, 0.5] }, brows: 'worried', wide: 1, look: -0.2, eyeY: 0.3, mute: true });
  cu(S, c, f, { d: lerp(1.9, 1.55, E(k)), fov: 34, dy: -0.12, side: -0.3 }); shake(c, t, 0.8); boltOn(S, c);
  rainOn(S, c); finish(S, c, V(1.4, 2, 1.1)); return SG({ flash: 0.12 * S._flash });
});
cutI(W_('o3', 'one', 0, -0.15), 'open: one page in an old logbook nobody can explain (the open logbook by moonlight)', (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  camW(c, [CABIN.x - 0.05 + 0.1 * E(k), lerp(1.45, 1.3, E(k)), 1.2], [CABIN.x - 0.35, I.TOP, 0.72], 40);
  finish(null, c, null); return ING({ exposure: 1.3 });
});
cut(S_('o4', -0.2), 'open: this is Lost Legends; every legend has a true story (the Kestrel under the blue fire, lightning)', (W, t, k, c) => {
  const S = stormD(W, t);
  elmoOn(S, t, 1);
  camW(c, [lerp(-14, -17, E(k)), lerp(3.5, 4.5, E(k)), lerp(18, 21, E(k))], [2, 11, 0], 48); shake(c, t, 0.5); boltOn(S, c);
  rainOn(S, c, 0.7); finish(S, c, null); return SG({ flash: 0.12 * S._flash, bloom: 0.6 });
});

// ===== act 1: the shortcut
cut(S_('a1', -0.7), 'a1: once again, you are Finn (a sunny morning on deck)', (W, t, k, c) => {
  const S = day(W, t);
  const f = at('finn', ST.finn, { ...rest, ...wave_(t), look: 0.05, mute: true });
  cu(S, c, f, { d: lerp(2.4, 2.0, E(k)), fov: 34, up: 0.1, dy: -0.22, side: -0.6 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.finn[0], 2, ST.finn[1])); return GR();
});
cut(W_('a1', 'Three', 0, -0.15), 'a1: three days earlier: the sun was shining, the sea was calm (the Kestrel, wide)', (W, t, k, c) => {
  const S = day(W, t, { wind: 0.6 });
  camW(c, [lerp(-26, -23, k), lerp(7, 6.5, k), lerp(22, 19, k)], [0, 3, 0], 42); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(W_('a1', 'Captain', 0, -0.15), 'a1: and Captain Crane had a plan (Crane at the wheel, pleased with himself)', (W, t, k, c) => {
  const S = day(W, t);
  const cr = put('captain', ...WHEEL_AT, { ...wheelHands, smile: 0.5, look: 0.3, eyeY: 0.2, mute: true }, QDECK);
  cuA(S, c, cr, 0.5, { d: lerp(2.6, 2.2, E(k)), fov: 36, dy: -0.15 }); glowSun(S, c, 0.2);
  finish(S, c, V(WHEEL_AT[0], 4, 0)); return GR();
});
cut(S_('a2', -0.15), 'a2: Crane — We sail to Bermuda. In a straight line. Four days, and we are there.', (W, t, k, c) => {
  const S = day(W, t);
  const cr = at('captain', ST.captain, (g) => ({ armL: [-0.2, 0.1], armR: g > 0.15 ? arm2(1.55, 0.05, { point: true }) : arm2(0.7 + 0.3 * g, 0.4), smile: 0.4, look: 0.3 }));
  at('finn', ST.finn, { ...rest, look: -0.5, mute: true });
  cu(S, c, cr, { d: 2.1, fov: 34, side: -0.4, dy: -0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});
cutP(S_('a3', -0.1), 'a3: a straight line, right across the map, right through ... (Crane\'s chart, his finger drawing the line)', picShot('chart', (t) => ({ k: U(S_('a3', 0), END('a3', -0.3), t) })));
cut(S_('a4', -0.15), 'a4: Haldor — Straight through the Triangle? Ships go in there and they never come out!', (W, t, k, c) => {
  const S = day(W, t);
  const b = at('bosun', ST.bosun, (g) => ({ ...scared(t), mouth: undefined, armL: arm2(-2.2, 0.4), armR: arm2(2.2 - 0.3 * g, -0.4), shout: true, sweat: 1, look: 0.5, squash: jolt(S_('a4', 0.1), t, 0.7) }));
  at('captain', ST.captain, { ...cross('captain'), look: 0.5, mute: true });
  cu(S, c, b, { d: 2.2, fov: 36, side: 0.5, dy: -0.2 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.bosun[0], 2, ST.bosun[1])); return GR();
});
cutP(S_('a5', -0.1), 'a5-a6: the Triangle: Miami, Bermuda, Puerto Rico; almost twice Texas; ships and planes gone',
  picShot('triangle', (t) => { const a = U(S_('a5', 0.2), END('a5', -0.2), t), b = U(S_('a6', 0), END('a6', -0.3), t); return { k: t < S_('a6', -0.05) ? a * 0.55 : 0.55 + 0.45 * b }; }));
cut(S_('a7', -0.15), "a7: Crane — Stories, Haldor. Sailors' stories, to scare children. No offence, Finn.", (W, t, k, c) => {
  const S = day(W, t), nf = W_('a7', 'No', 0, -0.1);
  const cr = at('captain', ST.captain, (g) => ({ ...cross('captain'), brows: t > nf ? null : 'angry', smile: t > nf ? 0.5 : 0, look: t > nf ? 0.6 : 0.4, eyeY: t > nf ? -0.4 : 0 }));
  cu(S, c, cr, { d: 2.0, fov: 34, side: -0.35, dy: -0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});
cut(S_('a8', -0.15), 'a8: Finn — None taken, Captain. I think.', (W, t, k, c) => {
  const S = day(W, t), th = W_('a8', 'I', 0, -0.1);
  const f = at('finn', ST.finn, (g) => ({ ...rest, armR: t > th ? { reach: [0.1, LOOKS.finn.neck + 0.38] } : [0.1, -0.05], smile: t > th ? 0.2 : 0.6, brows: t > th ? 'worried' : null, look: -0.4, tilt: t > th ? 0.08 : 0 }));
  cu(S, c, f, { d: 1.6, fov: 34, side: 0.2, dy: -0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.finn[0], 2, ST.finn[1])); return GR();
});
cutP(S_('a9', -0.1), "a9-a11: Columbus's log, 1492: the compass pointed wrong; a flame from the sky; a little candle",
  picShot('columbus', (t) => ({ k: t < S_('a10', 0) ? 0.02 : t < W_('a10', 'Two', 0, -0.1) ? 0.05 + 0.25 * U(S_('a10', 0), W_('a10', 'Two', 0, -0.1), t) : t < S_('a11', 0) ? 0.38 + 0.2 * U(W_('a10', 'Two', 0), END('a10'), t) : 0.72 + 0.28 * U(S_('a11', 0), END('a11'), t) })));
cut(S_('a12', -0.15), 'a12: Haldor — You hear that, Finn? Fire from the sky! Little floating candles! And that was Columbus!', (W, t, k, c) => {
  const S = day(W, t);
  at('bosun', ST.bosun, (g) => ({ armL: arm2(-1.2 - 0.6 * g, 0.4), armR: arm2(1.2 + 0.6 * g * Math.sin(t * 4), -0.4), brows: 'worried', wide: 1, look: 0.5, eyeY: -0.2 }));
  at('finn', ST.finn, { ...rest, look: -0.5, brows: 'worried', mute: true });
  cam(S, c, [2.65, DECK + 1.25, lerp(3.6, 3.3, E(k))], [2.65, DECK + 1.15, 0.0], 40); glowSun(S, c, 0.2);
  finish(S, c, V(2.6, 2, 0)); return GR();
});
cut(S_('a13', -0.3), 'a13: on the second day the sea turned gold (the Kestrel in the floating weed)', (W, t, k, c) => {
  const S = day(W, t, { weed: true });
  camW(c, [lerp(18, 22, k), lerp(9, 8, k), lerp(26, 24, k)], [0, 0.5, 0], 46); glowSun(S, c, 0.25);
  finish(S, c, null); return GR({ sat: 1.32 });
});
cut(W_('a13', 'field', 0, -0.2), 'a13: a field of floating seaweed, as far as you could see (low over the weed)', (W, t, k, c) => {
  const S = day(W, t, { weed: true });
  camW(c, [lerp(4, 6, E(k)), 2.6, 9], [9, -0.6, 20], 50);
  finish(S, c, null); return GR({ sat: 1.32 });
});
cut(S_('a14', -0.15), "a14: Haldor — Sea monster hair! That's sea monster hair! Nobody touch it!", (W, t, k, c) => {
  const S = day(W, t, { weed: true });
  const b = at('bosun', STBD.bosun, (g) => ({ ...scared(t), mouth: undefined, armL: arm2(-2.4, 0.3), armR: arm2(1.3, 0.1, { point: true }), shout: true, sweat: 1, look: 0.8, eyeY: -0.6, squash: jolt(S_('a14', 0), t, 0.6) }));
  at('finn', STBD.finn, { ...rest, armR: { reach: [0.3, 0.75] }, look: 0.6, eyeY: -0.6, smile: 0.3, mute: true });
  cuA(S, c, b, -0.5, { d: 2.4, fov: 38, dy: -0.25 }); glowSun(S, c, 0.2);
  finish(S, c, V(STBD.bosun[0], 2, STBD.bosun[1])); return GR({ sat: 1.3 });
});
cutP(S_('a15', -0.1), 'a15: the Sargasso Sea: the only sea with no coast; golden weed in the middle of the ocean', picShot('sargasso', (t) => ({ k: U(S_('a15', 0), W_('a15', 'When', 0, 0), t) })));
cut(W_('a15', 'When', 0, -0.2), "a15: Columbus's sailors were scared they'd get stuck; they didn't, and neither did the Kestrel", (W, t, k, c) => {
  const S = day(W, t, { weed: true, wind: 0.8 });
  camW(c, [lerp(-28, -20, k), lerp(5, 4, k), lerp(-14, -18, k)], [4, 3, 0], 42); glowSun(S, c, 0.25);
  finish(S, c, null); return GR({ sat: 1.3 });
});
cut(S_('a16', -0.5), 'a16: the third night: your turn on watch (the Kestrel under the stars, one lantern)', (W, t, k, c) => {
  const S = nightD(W, t);
  camW(c, [lerp(-34, -30, k), lerp(4, 4.5, k), lerp(16, 14, k)], [-6, 7, 0], 48);
  finish(S, c, null); return NG();
});
cut(W_('a16', 'Alone', 0, -0.15), 'a16: alone at the wheel, with one lantern and the stars', (W, t, k, c) => {
  const S = nightD(W, t);
  const f = put('finn', ...WHEEL_AT, { ...wheelHands, look: 0.3, eyeY: 0.4, mute: true }, QDECK);
  cam(S, c, [lerp(-13.6, -13.9, E(k)), QDECK + 1.0, 2.2], [-11.4, QDECK + 1.45, -0.2], 46);
  finish(S, c, null); return NG();
});
cut(S_('a17', -0.15), 'a17: every few minutes you checked the compass; north straight ahead (the needle steady)', (W, t, k, c) => {
  const S = nightD(W, t, { needle: 0.02 * Math.sin(t * 0.8), binDark: 0.25 });
  COMPASSCAM(S, c, k);
  finish(S, c, null); return NG({ vignette: 0.65 });
});
cut(W_('a17', 'North', 0, -0.2), "a17: good (Finn at the wheel, the lantern's light on his face)", (W, t, k, c) => {
  const S = nightD(W, t);
  const f = put('finn', ...WHEEL_AT, { ...wheelHands, smile: 0.4, look: 0.2, eyeY: -0.5, mute: true }, QDECK);
  cuA(S, c, f, 0.4, { d: 1.6, fov: 34, dy: -0.15 });
  finish(S, c, null); return NG();
});
cut(S_('a18', -0.15), 'a18: and then, the needle moved, all by itself; it kept on turning', (W, t, k, c) => {
  const u = U(B.needle, END('a18'), t), S = nightD(W, t, { needle: 0.02 + 2.6 * u * u, binDark: 0.25 });
  COMPASSCAM(S, c, k, lerp(0.62, 0.44, E(k)));
  finish(S, c, null); return NG({ vignette: 0.7 });
});
cut(W_('a18', 'kept', 0, -0.2), "a18: ... and it kept on turning (Finn's face, lit from below)", (W, t, k, c) => {
  const S = nightD(W, t);
  const f = put('finn', ...WHEEL_AT, { ...wheelHands, brows: 'worried', wide: 1, look: 0.2, eyeY: -0.6, mouth: 0.25, round: 1, mute: true }, QDECK);
  cuA(S, c, f, 0.25, { d: lerp(1.5, 1.2, E(k)), fov: 32, dy: -0.12, up: -0.1 });
  finish(S, c, null); lamp(f.group.parent.localToWorld(V(BINN[0], QDECK + 1.1, BINN[1])), [0.6, 0.45, 0.25], 1.6); finish(S, c, null); return NG();
});
cut(S_('a19', -0.15), "a19: Finn — Captain! Captain, come quick! It's the compass!", (W, t, k, c) => {
  const S = nightD(W, t);
  const f = put('finn', -11.2, 0.5, (g) => ({ armL: { reach: [-0.25, LOOKS.finn.neck + 0.1] }, armR: arm2(1.4, 0.2, { point: true }), brows: 'shock', shout: true, look: 0.7, squash: jolt(S_('a19', 0), t, 0.6) }), QDECK);
  cuA(S, c, f, -0.6, { d: 1.7, fov: 36, dy: -0.15 });
  finish(S, c, null); return NG();
});
cut(S_('a20', -0.3), 'a20: far out in the dark, across the water, a little light floating, going up and down', (W, t, k, c) => {
  const S = nightD(W, t);
  S.candle.visible = true; S.candle.position.set(45, 0.5 + 0.3 * Math.sin(t * 2.1), 70); S.candle.scale.setScalar(4.5 * (0.9 + 0.1 * Math.sin(t * 9)));
  cam(S, c, [lerp(5.2, 5.3, k), DECK + 1.6, 3.6], [45, 1.2, 70], lerp(34, 16, E(k)));
  finish(S, c, null); return NG({ bloom: 0.7 });
});

// ===== act 2: the storm
cut(S_('b1', -0.5), 'b1: Crane came up in his nightshirt, with his hat on', (W, t, k, c) => {
  const S = nightD(W, t);
  const cr = show(C.night, 'captain', -10.75, QDECK, 1.0, { ...rest, brows: 'angry', lid: 0.35, look: -0.3, mute: true });
  atQ('finn', [-11.6, -0.4], { ...rest, look: 0.5, brows: 'worried', mute: true });
  cam(S, c, [-8.4, QDECK + 1.4, 3.6], [-10.7, QDECK + 1.0, 0.3], 44);
  finish(S, c, null); return NG();
});
cut(W_('b1', 'tapped', 0, -0.5), 'b1: he tapped the glass; the needle didn\'t care', (W, t, k, c) => {
  const S = nightD(W, t, { needle: 2.6 + t * 0.4, binDark: 0.2 });
  BINNM.pose({ ang: 2.6 + t * 0.4, t, dark: 0.2, tap: U(B.tap, B.tap + 1.0, t) });
  COMPASSCAM(S, c, k, 0.5);
  finish(S, c, null); return NG({ vignette: 0.65 });
});
cut(S_('b2', -0.15), 'b2: Crane — Somebody has put iron next to it. Iron pulls a needle. Haldor, is that your knife?', (W, t, k, c) => {
  const S = nightD(W, t), hk = W_('b2', 'Haldor', 0, -0.1);
  const cr = show(C.night, 'captain', -10.75, QDECK, 1.0, (g) => ({ armL: [-0.2, 0.1], armR: t > hk ? arm2(1.4, 0.1, { point: true }) : arm2(0.7 + 0.3 * g, 0.4), brows: 'angry', look: t > hk ? -0.6 : 0.2 }));
  cuA(S, c, cr, 0.3, { d: 1.9, fov: 34, dy: -0.15 });
  finish(S, c, null); lamp(S.ship.group.localToWorld(V(BINN[0], QDECK + 1.4, 0.4)), [0.7, 0.5, 0.3], 2.0); finish(S, c, null); return NG();
});
cut(S_('b3', -0.15), "b3: Haldor — My knife's in my boot, Captain! That's not iron. That's the Triangle!", (W, t, k, c) => {
  const S = nightD(W, t), tr = W_('b3', "That's", 0, -0.1);
  const b = atQ('bosun', QD.bosun, (g) => t < tr ? { ...LAMPLOW, armL: { reach: [-0.3, 0.3] }, brows: 'worried', look: -0.3, eyeY: -0.6 } : { ...LAMPMID('bosun'), armL: arm2(-2.4, 0.3), brows: 'shock', wide: 1, shout: true, sweat: 1, look: 0.3 });
  cuA(S, c, b, 0.4, { d: 2.1, fov: 36, dy: -0.2 });
  finish(S, c, null); lamp(lampHand(b, t < tr ? 'low' : 'mid')); finish(S, c, null); return NG();
});
cut(S_('b4', -0.15), 'b4: when you looked up, the stars were going out, one by one', (W, t, k, c) => {
  const S = nightD(W, t, { cover: E(U(B.starsOut, END('b4', -1.5), t)) });
  camW(c, [-8, 2.6, 4], [-30, 40, -10], 70);
  finish(S, c, null); return NG();
});
cut(W_('b4', 'black', 0, -0.2), 'b4: a black wall of cloud rolling across the sky, faster than any ship', (W, t, k, c) => {
  const u = U(W_('b4', 'black', 0, -0.2), END('b4', 0.5), t), S = nightD(W, t, { cover: 0.9, roll: 0.8 });
  prop('cloud', lerp(-190, -120, u), -6, lerp(-120, -95, u), { t, raw: true, tint: [0.16, 0.17, 0.22] });
  camW(c, [lerp(16, 14, k), 4.0, 22], [-60, 22, -60], 52);
  finish(S, c, null); return NG({ exposure: 1.25 });
});
cut(B.hit, 'b5: the storm hit all at once (rain like stones; the ship heels hard)', (W, t, k, c) => {
  const S = stormD(W, t, { heel: 0.12 * Math.sin(t * 0.7) });
  camW(c, [lerp(-22, -20, k), 5, 17], [0, 3.5, 0], 46); shake(c, t, 1.2); boltOn(S, c);
  rainOn(S, c, 0.9); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('b5', 'Rain', 0, -0.1), 'b5: rain like stones (low on the deck, the rain bouncing, crew running)', (W, t, k, c) => {
  const S = stormD(W, t), u = U(W_('b5', 'Rain', 0, -0.1), W_('b5', 'Wind', 0, 0), t);
  put('ruth', lerp(-1.5, 3.2, u), 1.2, run(t * 11, { dir: 1, brows: 'angry', mute: true }));
  put('bosun', lerp(3.8, -0.4, u), -0.9, { ...run(t * 10 + 1, { dir: -1, brows: 'worried', mute: true }), ...LAMPLOW });
  cam(S, c, [1.0, DECK + 0.5, 3.2], [1.0, DECK + 0.9, -1.0], 54); shake(c, t);
  rainOn(S, c, 1.0); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('b5', 'Wind', 0, -0.1), 'b5: wind that screamed in the ropes (up into the rigging)', (W, t, k, c) => {
  const S = stormD(W, t);
  cam(S, c, [MAINX - 3, DECK + 2.5, 3.0], [MAINX, DECK + 16, -1], 64, 0.15 * Math.sin(t * 0.8)); shake(c, t, 1.4); boltOn(S, c);
  rainOn(S, c, 0.9); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('b5', 'lightning', 0, -0.2), 'b5: and lightning, so close you could hear it crack (the bolt over the ship)', (W, t, k, c) => {
  const S = stormD(W, t);
  camW(c, [26, 3, 18], [-10, 14, -30], 56); shake(c, t, 1.6); boltOn(S, c, 0.3);
  rainOn(S, c, 0.8); finish(S, c, null); return SG({ flash: 0.15 * S._flash });
});
cutP(S_('b6', -0.1), 'b6: one bolt is about five times hotter than the surface of the sun', picShot('lightning', (t) => ({ k: U(S_('b6', 0), END('b6', -0.3), t) }), (o) => PICG(o)));
cut(S_('b7', -0.15), 'b7: Crane — All hands on deck! Reef the sails! Tie down everything that moves!', (W, t, k, c) => {
  const S = stormD(W, t);
  const cr = put('captain', ...WHEEL_AT, (g) => ({ armL: { reach: [-0.34, 0.95] }, armR: g > 0.1 ? arm2(2.0, 0.2, { point: true }) : { reach: [0.34, 0.95] }, brows: 'angry', shout: true, look: 0.5 }), QDECK);
  cuA(S, c, cr, 0.25, { d: 2.3, fov: 38, dy: -0.25 }); shake(c, t); boltOn(S, c);
  rainOn(S, c); finish(S, c, V(WHEEL_AT[0], 4, 0)); return SG({ flash: 0.12 * S._flash });
});
cutP(S_('b8', -0.1), 'b8: warm water and cold winds crash together; a calm sea becomes a monster in less than an hour', picShot('storms', (t) => ({ k: U(S_('b8', 0), END('b8', -0.2), t) })));
cut(S_('b9', -0.15), 'b9: then Haldor stopped; he pointed up at the top of the mast; his face went white', (W, t, k, c) => {
  const S = stormD(W, t), p = U(B.elmo, B.elmo + 0.5, t), wh = W_('b9', 'white', 0, -0.2);
  if (t > B.elmo + 0.2) elmoOn(S, t, U(B.elmo + 0.2, B.elmo + 1.2, t));
  const b = put('bosun', 1.6, 1.1, { ...LAMPLOW, ...(p > 0 ? { armL: arm2(-2.7, -0.1, { point: true }) } : { armL: arm2(-0.4, 0.3) }), brows: t > wh ? 'shock' : 'worried', wide: t > wh ? 1 : 0, look: p > 0 ? -0.3 : 0.2, eyeY: p > 0 ? 0.9 : 0, mouth: t > wh ? 0.5 : 0, round: 1, mute: true, tint: t > wh ? [1.25, 1.25, 1.3] : undefined, squash: jolt(wh, t, 0.8) });
  cu(S, c, b, { d: lerp(2.3, 1.9, E(k)), fov: 36, dy: -0.15, side: 0.3 }); shake(c, t);
  finish(S, c, null); lamp(lampHand(b, 'low')); finish(S, c, null); rainOn(S, c); return SG({ flash: 0.12 * S._flash });
});
cut(S_('b10', -0.15), 'b10: Haldor — Ghost fire! Look! The mast is burning with ghost fire!', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 1);
  const b = put('bosun', 1.6, 1.1, (g) => ({ ...LAMPLOW, armL: arm2(-2.6 - 0.1 * Math.sin(t * 9), -0.1, { point: true }), brows: 'shock', wide: 1, shout: true, sweat: 1, look: -0.2, eyeY: 0.7 }));
  cu(S, c, b, { d: 2.0, fov: 38, dy: -0.05, up: -0.5, side: 0.2 }); shake(c, t);
  finish(S, c, null); lamp(lampHand(b, 'low')); finish(S, c, null); rainOn(S, c); return SG({ flash: 0.12 * S._flash });
});
cut(S_('b11', -0.15), 'b11: at the tip of every mast a blue light glowing, flickering, buzzing like bees', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 1);
  cam(S, c, [MAINX - 5.5, DECK + 20.5, 4.5], [MAINX, DECK + 23.4, 0], lerp(44, 36, E(k))); shake(c, t, 0.6);
  rainOn(S, c, 0.6); finish(S, c, null); return SG({ flash: 0.1 * S._flash, bloom: 0.8, thresh: 0.6 });
});
cut(W_('b11', 'nothing', 0, -0.2), 'b11: but nothing was burning (the yardarms glowing blue)', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 1);
  cam(S, c, [MAINX + 4, DECK + 6.5, 10.5], [MAINX, DECK + 9.6, 6.5], 40); shake(c, t, 0.6);
  rainOn(S, c, 0.6); finish(S, c, null); return SG({ flash: 0.1 * S._flash, bloom: 0.8, thresh: 0.6 });
});
cutP(S_('b12', -0.1), "b12: Saint Elmo's fire: so much electricity in the air that it glows round tall pointed things", picShot('elmo', (t) => ({ k: U(S_('b12', 0), END('b12', -0.3), t) })));
cut(S_('b13', -0.15), 'b13: bad luck, or their saint watching over them; Haldor was in the first group (hiding, shaking)', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 1); const fg = W_('b13', 'Haldor', 0, -0.2);
  const b = put('bosun', -0.6, 2.05, { view: 'side', dir: 1, kneel: 1, bob: -0.25, lean: 0.35, legL: [0.22, -1.79], legR: [0.3, -1.87], armL: { reach: [0.1, 1.15] }, armR: { reach: [0.25, 1.2] }, brows: 'worried', wide: 1, sweat: 1, look: 0.6, eyeY: 0.6, mute: true, ...(t > fg ? shiver(t) : {}) });
  cam(S, c, [lerp(1.6, 1.3, E(k)), DECK + 0.9, 0.6], [-0.7, DECK + 0.6, 2.5], 44); shake(c, t, 0.6);
  rainOn(S, c); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(S_('b14', -0.15), "b14: Finn — It's just the storm, Haldor. It's just the storm!", (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 1);
  const f = put('finn', 0.9, 1.5, (g) => ({ armL: { reach: [-0.3, 0.55] }, armR: arm2(1.1 + 0.3 * g, 0.5), brows: 'worried', look: -0.5, eyeY: -0.3 }));
  cu(S, c, f, { d: 1.7, fov: 34, dy: -0.12, side: 0.3 }); shake(c, t, 0.7);
  rainOn(S, c); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(S_('b15', -0.3), 'b15: the biggest wave you had ever seen rose up out of the dark, taller than the mast', (W, t, k, c) => {
  const S = stormD(W, t), u = U(B.wave, B.wave + 2.6, t); elmoOn(S, t, 0.7);
  prop('wall', 6, lerp(-8, -2, u), -50, { u, t, raw: true, flash: S._flash, tint: [1 + S._flash, 1 + S._flash, 1 + S._flash] });
  camW(c, [lerp(-16, -18, k), 2.6, 22], [6, 13, -40], 58); shake(c, t, 1.2);
  rainOn(S, c, 0.8); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cut(W_('b15', 'Taller', 0, -0.2), 'b15: taller than the mast (the crew look up at it)', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 0.7);
  prop('wall', 2, -2, -40, { u: 1, t, raw: true, flash: S._flash, tint: [1 + S._flash, 1 + S._flash, 1 + S._flash] });
  for (const [id, P, d] of [['captain', [1.4, -0.3], 0], ['finn', [2.2, 0.15], 1], ['bosun', [3.1, -0.15], 2], ['ruth', [0.6, 0.35], 3]])
    put(id, ...P, { ...scared(t, d), look: -0.2, eyeY: 0.9, mute: true, squash: jolt(W_('b15', 'Taller', 0, 0.1) + 0.05 * d, t, 0.6) });
  cam(S, c, [2.0, DECK + 0.5, 3.3], [2.0, DECK + 3.2, -3], 62); shake(c, t, 1.0);
  rainOn(S, c); finish(S, c, null); return SG({ flash: 0.12 * S._flash });
});
cutP(S_('b16', -0.1), "b16-b17: giant waves were sailors' stories, until 1995: a platform in the North Sea measured one",
  picShot('rogueFact', (t) => ({ k: t < S_('b17', -0.05) ? 0.42 * U(S_('b16', 0), END('b16', -0.2), t) : 0.42 + 0.58 * U(S_('b17', 0), END('b17', -0.2), t) })));
cut(S_('b18', -0.15), 'b18: Crane — Hold on! Everybody, hold on to something!', (W, t, k, c) => {
  const S = stormD(W, t); elmoOn(S, t, 0.7);
  const cr = put('captain', ...WHEEL_AT, (g) => ({ ...wheelHands, brows: 'angry', shout: true, look: 0.2, eyeY: 0.3, lean: 0.06 }), QDECK);
  cuA(S, c, cr, -0.3, { d: 2.0, fov: 38, dy: -0.2 }); shake(c, t, 1.5); boltOn(S, c);
  rainOn(S, c); finish(S, c, V(WHEEL_AT[0], 4, 0)); return SG({ flash: 0.12 * S._flash });
});
// the ship climbs the wave (bow up), and falls down its back (bow down)
cut(S_('b19', -0.2), 'b19: the wave lifted the Kestrel up, and up, and up, and dropped her down the other side', (W, t, k, c) => {
  const S = stormD(W, t), up = U(B.lift, B.drop, t), dn = U(B.drop, B.drop + 1.1, t);
  const sh = S.ship.group; sh.rotation.z = 0.32 * E(up) - 0.6 * Math.sin(PI * clamp(dn)) * (1 - 0.3 * dn) - 0.32 * E(dn) * 0 ; sh.position.y += 9 * Math.sin(PI * E(up) * 0.5) * (1 - E(dn)); sh.updateMatrixWorld(true);
  prop('wall', lerp(30, -30, E(up)), lerp(-4, -10, dn), 0, { u: 1, t, raw: true, flash: S._flash, tint: [0.8 + S._flash, 0.8 + S._flash, 0.8 + S._flash] });
  camW(c, [-6, lerp(4, 9, E(up)) - 6 * dn, 44], [0, lerp(6, 12, E(up)) - 8 * dn, 0], 50); shake(c, t, 1.6);
  rainOn(S, c); finish(S, c, null); return SG({ flash: 0.12 * S._flash + 0.6 * Math.exp(-((t - B.drop - 0.9) ** 2) / 0.05) });
});
cut(B.calm, 'b19: when the spray cleared, the storm was gone (still water, fog)', (W, t, k, c) => {
  const S = fogD(W, t);
  camW(c, [lerp(-20, -19, k), 4, 18], [0, 3, 0], 44);
  finish(S, c, null); return FG({ flash: 0.5 * Math.exp(-(t - B.calm) * 5) });
});
cut(S_('b20', -0.3), 'b20: everything was quiet; a thick white fog lay on the water (the crew, dripping, still)', (W, t, k, c) => {
  const S = fogD(W, t);
  at('captain', PORT.captain, { ...rest, look: -0.3, brows: 'worried', mute: true });
  at('finn', PORT.finn, { ...rest, look: -0.6, mute: true });
  at('bosun', PORT.bosun, { ...LAMPLOW, armL: [-0.3, 0.2], look: -0.4, brows: 'worried', mute: true });
  at('ruth', PORT.ruth, { ...rest, look: -0.5, mute: true });
  cam(S, c, [lerp(5.2, 5.0, k), DECK + 1.5, 2.2], [5.2, DECK + 1.1, -3.0], 50);
  finish(S, c, null); lamp(lampHand(C.bosun, 'low')); finish(S, c, null); return FG();
});
cut(B.ghost, 'b20: and right in front of you, in the fog, there was a ship', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: lerp(-24, -19, E(k)) });
  cam(S, c, [5.6, DECK + 1.9, -2.2], [3.0, 6.5, -19], lerp(46, 38, E(k)));
  finish(S, c, null); return FG();
});
cut(S_('b21', -0.15), 'b21: a ship with torn sails (looking up at them)', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: -18 });
  cam(S, c, [4.6, DECK + 1.2, -3.1], [2.0, 14, -18], lerp(50, 44, E(k)));
  finish(S, c, null); return FG();
});
cut(W_('b21', 'No', 0, -0.15), 'b21: no lights, no sound (her dark lanterns, her black windows)', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: -18 });
  const g = S.ghost; camG(S, c, [lerp(-25, -24, k), g.deckY + 0.6, 7.5], [-14.5, g.deckY + 2.2, 0], 40);
  finish(S, c, null); return FG();
});
cut(W_('b21', 'nobody', 0, -0.25), 'b21: and nobody at the wheel', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); const g = ghostOn(S, t, { z: -18 });
  camG(S, c, [-9.2, g.deckY + 4.6, 2.6], [-11.4, g.deckY + 3.6, 0], lerp(40, 30, E(k)));
  finish(S, c, null); return FG({ vignette: 0.6 });
});

// ===== act 3: the ghost ship
cut(S_('c1', -0.5), 'c1: Crane called out across the water; nobody answered', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: -18 });
  const cr = at('captain', PORT.captain, { ...callOut('captain'), look: -0.2, brows: 'worried', mute: true });
  cuA(S, c, cr, 2.6, { d: 2.4, fov: 40, dy: -0.25, up: 0.2 });
  finish(S, c, null); return FG();
});
cut(W_('c1', 'Just', 0, -0.2), 'c1: just the creak of her ropes in the fog (her rigging)', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); const g = ghostOn(S, t, { z: -18 });
  camG(S, c, [-2, g.deckY + 3, 9], [2, g.deckY + 12, 0], 50);
  finish(S, c, null); return FG();
});
cut(S_('c2', -0.15), "c2: Crane — Haldor. Finn. With me. We're going aboard.", (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: -18 });
  const cr = at('captain', PORT.captain, (g) => ({ ...LAMPMID('captain'), armL: g > 0.15 ? arm2(-1.3, -0.1, { point: true }) : [-0.2, 0.1], brows: 'angry', look: 0.4 }));
  cu(S, c, cr, { d: 2.0, fov: 34, side: 0.5, dy: -0.12 });
  finish(S, c, null); lamp(lampHand(cr, 'mid')); finish(S, c, null); return FG();
});
cut(S_('c3', -0.15), "c3: Haldor — Aboard the ghost ship? Captain, I'd rather swim to Bermuda!", (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true }); ghostOn(S, t, { z: -18 });
  const b = at('bosun', PORT.bosun, (g) => ({ ...LAMPLOW, armL: arm2(-1.4 - 0.5 * g, 0.4), brows: 'shock', wide: 1, sweat: 1, shout: true, look: -0.4, squash: jolt(S_('c3', 0), t, 0.6) }));
  cu(S, c, b, { d: 2.1, fov: 36, side: -0.4, dy: -0.15 });
  finish(S, c, null); lamp(lampHand(b, 'low')); finish(S, c, null); return FG();
});
cut(S_('c4', -0.15), 'c4: but he came anyway (Haldor alone on deck in the fog; he looks round, and runs after them)', (W, t, k, c) => {
  const S = fogD(W, t), u = U(W_('c4', 'staying', 0, -0.4), END('c4', 0.3), t);
  const b = put('bosun', lerp(5.0, 7.5, u), lerp(-1.0, -3.2, u), u > 0 ? { ...run(t * 10, { dir: 1, brows: 'worried', mouth: 0.4, mute: true }), ...LAMPLOW } : { ...LAMPLOW, armL: [-0.3, 0.3], look: Math.sin(t * 1.6) * 0.8, brows: 'worried', sweat: 1, mute: true });
  cam(S, c, [lerp(1.4, 1.8, k), DECK + 1.2, 1.5], [5.6, DECK + 1.0, -1.6], 46);
  finish(S, c, null); lamp(lampHand(b, 'low')); finish(S, c, null); return FG();
});
cut(S_('c5', -0.5), 'c5: her deck was wet and empty; ropes lay loose everywhere (the three come aboard)', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true, lamp: 0 }); const g = ghostOn(S, t);
  gst('captain', GS.captain, { ...LAMPMID('captain'), armL: [-0.2, 0.2], look: -0.5, brows: 'worried', mute: true });
  gst('finn', GS.finn, { ...rest, look: -0.6, brows: 'worried', mute: true });
  gst('bosun', GS.bosun, { ...LAMPLOW, armL: arm2(-0.5, 0.4), look: -0.3, brows: 'worried', sweat: 1, mute: true });
  camG(S, c, [lerp(-3.4, -3.8, E(k)), g.deckY + 1.7, 2.4], [-6.6, g.deckY + 1.0, -0.1], 50);
  finish(S, c, null); lamp(lampHand(GC_.captain, 'mid')); lamp(lampHand(GC_.bosun, 'low')); finish(S, c, null); return FG();
});
cut(B.wheel - 0.3, 'c5: and the wheel was turning, a little left, a little right, all by itself', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true, lamp: 0 }); const g = ghostOn(S, t, { wheel: 0.5 * Math.sin((t - B.wheel) * 1.3) });
  camG(S, c, [-9.6, g.deckY + 4.0, 1.4], [-11.4, g.deckY + 3.7, 0], lerp(36, 30, E(k)));
  finish(S, c, null); return FG({ vignette: 0.6 });
});
cutI(S_('c6', -0.3), "c6: below, in the captain's cabin, the table was set for dinner (they come in with the lanterns)", (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  const cr = inn('captain', GC.captain, { ...LAMPMID('captain'), armL: [-0.2, 0.2], look: -0.6, eyeY: -0.4, brows: 'worried', mute: true });
  inn('bosun', GC.bosun, { ...LAMPLOW, armL: arm2(-0.5, 0.4), look: -0.6, sweat: 1, brows: 'worried', mute: true });
  inn('finn', GC.finn, { ...rest, look: -0.7, eyeY: -0.5, mute: true });
  camW(c, [lerp(37.95, 38.15, E(k)), 1.65, -1.75], [41.0, 1.0, 0.5], 54);
  finish(null, c, null); lampAt(I, lampHand(cr, 'mid'), 4); finish(null, c, null); return ING();
});
cutI(W_('c6', 'Plates', 0, -0.2), 'c6: plates, cups, bread; half a meal still on the plates', (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  camW(c, [lerp(40.9, 40.6, E(k)), 1.55, lerp(-0.2, -0.3, E(k))], [39.4, I.TOP, -0.3], 46);
  finish(null, c, null); lampAt(I, V(41.0, 1.5, 0.4), 3.5); finish(null, c, null); return ING();
});
cutI(S_('c7', -0.15), 'c7: Finn — They\'re gone, Captain. Every single one of them is gone.', (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  const f = inn('finn', GC.finn, (g) => ({ armL: { reach: [-0.15, 0.5] }, armR: { reach: [0.2, 0.5] }, brows: 'worried', look: -0.3, eyeY: -0.2 }));
  cuI(c, f, { d: 1.3, fov: 34, ang: 1.1, dy: -0.1 });
  finish(null, c, null); lampAt(I, V(41.6, 1.3, 0.4), 3.5); finish(null, c, null); return ING();
});
cutI(S_('c8', -0.15), 'c8: the clock on the wall had stopped, at nine minutes past three', (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  camW(c, [CABIN.x - 0.6, 1.4, lerp(1.25, 1.45, E(k))], [CABIN.x - 0.6, 1.4, 2.4], 40);
  finish(null, c, null); lampAt(I, V(CABIN.x + 0.3, 1.5, 1.4), 3); finish(null, c, null); return ING();
});
cutI(B.book - 0.1, "c8: on the desk lay the ship's logbook, open, with one last page still to read", (W, t, k, c) => {
  const I = below(W, t, 'ghost');
  camW(c, [CABIN.x + 0.25, lerp(1.4, 1.2, E(k)), 1.15], [CABIN.x - 0.35, I.TOP, 0.72], 40);
  finish(null, c, null); lampAt(I, V(CABIN.x + 0.6, 1.4, 1.3), 3.5); finish(null, c, null); return ING();
});
cutI(S_('c9', -0.15), 'c9: you picked it up; your hands were shaking', (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false });
  const f = inn('finn', [40.45, 1.1], { armL: { reach: [-0.08, 0.58] }, armR: { reach: [0.1, 0.58], hold: bookHeld(0) }, brows: 'worried', look: 0.1, eyeY: -0.7, mute: true, ...shiver(t) });
  cuI(c, f, { d: 1.3, fov: 36, ang: 0.4, dy: -0.25, up: -0.1 });
  finish(null, c, null); lampAt(I, V(41.2, 1.4, 1.5), 3.5); finish(null, c, null); return ING();
});
cutI(B.grab - 0.1, 'c9: and before you could read a word, Haldor grabbed your arm', (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false });
  inn('finn', [40.45, 1.1], { armL: { reach: [-0.08, 0.58] }, armR: { reach: [0.1, 0.58], hold: bookHeld(0) }, brows: 'shock', wide: 1, look: 0.6, mute: true, squash: jolt(B.grab, t, 0.7) });
  const b = inn('bosun', [41.05, 0.75], { ...LAMPLOW, armL: { reach: [-0.42, 0.75] }, brows: 'worried', wide: 1, sweat: 1, look: -0.6, mute: true });
  camW(c, [41.9, 1.35, 1.95], [40.75, 1.0, 0.9], 50);
  finish(null, c, null); lampAt(I, lampHand(b, 'low'), 4); finish(null, c, null); return ING();
});
cutI(S_('c10', -0.15), "c10: Haldor — Don't read it, Finn! Never read a ghost's diary! Put it in your pocket, and let's go!", (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false });
  const b = inn('bosun', [41.05, 0.75], (g) => ({ ...LAMPLOW, armL: arm2(-0.9 - 0.3 * g, 0.5), brows: 'worried', wide: 1, sweat: 1, look: -0.5 }));
  cuI(c, b, { d: 1.9, fov: 36, ang: 0.35, dy: -0.15 });
  finish(null, c, null); lampAt(I, lampHand(b, 'low'), 4); finish(null, c, null); return ING();
});
cutI(S_('c11', -0.15), 'c11: so you put it in your pocket; you\'ll read it at the very end', (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false }), u = U(S_('c11', 0.1), W_('c11', "You'll", 0, 0), t);
  const f = inn('finn', [40.45, 1.1], { armL: [-0.1, 0.05], armR: u < 1 ? { reach: [lerp(0.1, 0.16, u), lerp(0.58, 0.4, u)], hold: bookHeld(0) } : [0.15, -0.1], look: -0.2, eyeY: -0.3, brows: 'worried', mute: true });
  cuI(c, f, { d: 1.6, fov: 36, ang: 0.4, dy: -0.25 });
  finish(null, c, null); lampAt(I, V(41.2, 1.4, 1.5), 3.5); finish(null, c, null); return ING();
});
cutP(S_('c12', -0.1), 'c12: the Cyclops, 1918: 306 people on board; no call for help; still missing today', picShot('cyclops', (t) => ({ k: U(S_('c12', 0), END('c12', -0.2), t) })));
cutP(S_('c13', -0.1), 'c13-c14: Flight 19, 1945: both his compasses had stopped; the wrong way until the fuel ran out; the rescue plane too',
  picShot('flight19', (t) => ({ k: t < S_('c14', -0.05) ? 0.49 * U(S_('c13', 0), END('c13', -0.2), t) : 0.5 + 0.5 * U(S_('c14', 0), END('c14', -0.2), t) })));
cutI(S_('c15', -0.5), 'c15: back on the ghost ship, something creaked behind you (the three freeze)', (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false });
  inn('captain', GC.captain, { ...LAMPMID('captain'), armL: [-0.2, 0.2], look: 0.8, brows: 'worried', wide: t > B.creak ? 1 : 0, mute: true, squash: jolt(B.creak, t, 0.5) });
  inn('bosun', GC.bosun, { ...LAMPLOW, armL: arm2(-0.5, 0.4), look: 0.8, sweat: 1, brows: 'worried', wide: t > B.creak ? 1 : 0, mute: true, squash: jolt(B.creak + 0.05, t, 0.6) });
  inn('finn', GC.finn, { ...rest, look: 0.8, wide: t > B.creak ? 1 : 0, brows: 'worried', mute: true, squash: jolt(B.creak + 0.1, t, 0.6) });
  camW(c, [lerp(38.6, 38.9, E(k)), 1.3, 0.3], [41.4, 1.3, 0.4], 48);
  finish(null, c, null); lampAt(I, lampHand(IC.captain, 'mid'), 4); finish(null, c, null); return ING();
});
cutI(B.bell - 0.15, 'c15: then a bell rang, once, down in the dark under your feet (their eyes go down)', (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false });
  inn('captain', GC.captain, { ...LAMPMID('captain'), armL: [-0.2, 0.2], look: -0.2, eyeY: -0.9, brows: 'shock', wide: 1, mute: true });
  inn('bosun', GC.bosun, { ...LAMPLOW, armL: arm2(-2.4, 0.3), look: -0.2, eyeY: -0.9, sweat: 1, brows: 'shock', wide: 1, mouth: 0.5, round: 1, mute: true, squash: jolt(B.bell, t, 0.8) });
  inn('finn', GC.finn, { ...rest, look: -0.2, eyeY: -0.9, wide: 1, brows: 'shock', mute: true });
  camW(c, [40.3, lerp(0.6, 0.5, E(k)), 2.05], [41.5, 1.25, 0.0], 62);
  finish(null, c, null); lampAt(I, lampHand(IC.captain, 'mid'), 4); finish(null, c, null); return ING({ vignette: 0.65 });
});
cutI(S_('c16', -0.15), "c16: Haldor — Nope. No. I'm done. Back to the Kestrel! Now!", (W, t, k, c) => {
  const I = below(W, t, 'ghost', { book: false }), go = W_('c16', 'Back', 0, -0.1);
  const b = inn('bosun', GC.bosun, (g) => ({ ...LAMPLOW, armL: t > go ? arm2(-1.5, 0.1, { point: true }) : arm2(-0.6 - 0.4 * g, 0.5), brows: 'worried', wide: 1, sweat: 1, look: t > go ? 0.8 : -0.4, shout: t > go }));
  cuI(c, b, { d: 2.0, fov: 36, ang: -0.3, dy: -0.15 });
  finish(null, c, null); lampAt(I, lampHand(b, 'low'), 4); finish(null, c, null); return ING();
});
cut(S_('c17', -0.15), 'c17: you ran, all three of you (across her deck, back to the Kestrel)', (W, t, k, c) => {
  const S = fogD(W, t, { ghost: true, lamp: 0 }); const g = ghostOn(S, t), u = U(S_('c17', -0.1), B.jump, t);
  gst('bosun', [lerp(-7.6, -2.5, u), 0.3], { ...run(t * 11, { dir: 1, brows: 'worried', mouth: 0.5, mute: true }), ...LAMPLOW });
  gst('captain', [lerp(-8.6, -3.6, u), -0.5], run(t * 10 + 1, { dir: 1, brows: 'angry', mute: true }));
  gst('finn', [lerp(-9.3, -4.4, u), 0.9], run(t * 12 + 2, { dir: 1, brows: 'worried', mute: true, armR: { reach: [0.2, 0.55], hold: bookHeld(0) } }));
  camG(S, c, [lerp(-3.5, -1.0, u), g.deckY + 1.6, 4.4], [lerp(-6.5, -3.4, u), g.deckY + 1.0, 0], 54);
  finish(S, c, null); lamp(lampHand(GC_.bosun, 'low')); finish(S, c, null); return FG();
});
cut(B.slide - 0.2, 'c17: the ghost ship slid away into the fog, without a sound, until it was gone', (W, t, k, c) => {
  const u = U(B.slide - 0.2, END('c17', 0.6), t), S = fogD(W, t, { ghost: true }); ghostOn(S, t, { x: lerp(3, -30, E(u)), z: lerp(-18, -36, E(u)) });
  at('captain', PORT.captain, { ...LAMPMID('captain'), armL: [-0.2, 0.1], look: -0.4, brows: 'worried', mute: true });
  at('finn', PORT.finn, { ...rest, armR: { reach: [0.15, 0.5], hold: bookHeld(0) }, look: -0.4, mute: true });
  at('bosun', PORT.bosun, { ...LAMPLOW, armL: [-0.3, 0.2], look: -0.4, brows: 'worried', sweat: 1, mute: true });
  cam(S, c, [lerp(6.4, 6.1, k), DECK + 1.8, 0.8], [-1, 3.5, -24], 44);
  finish(S, c, null); lamp(lampHand(C.captain, 'mid')); finish(S, c, null); return FG();
});

// ===== act 4: the way out
cut(S_('d1', -0.5), 'd1: now the Kestrel was alone, in thick fog, with no stars', (W, t, k, c) => {
  const S = fogD(W, t);
  camW(c, [lerp(-26, -24, k), 6, 14], [0, 3, 0], 46);
  finish(S, c, null); return FG();
});
cut(W_('d1', 'and', 1, -0.15), 'd1: and a compass that pointed wherever it liked', (W, t, k, c) => {
  const S = fogD(W, t, { needle: 1.2 + 0.9 * Math.sin(t * 0.7) + 0.3 * Math.sin(t * 1.9), binDark: 0.1 });
  COMPASSCAM(S, c, k, 0.55);
  finish(S, c, null); return FG({ vignette: 0.6 });
});
cut(S_('d2', -0.15), 'd2: Crane — Which way is north? Anyone? Which way is north?', (W, t, k, c) => {
  const S = fogD(W, t);
  const cr = put('captain', ...WHEEL_AT, (g) => ({ ...wheelHands, brows: 'worried', look: Math.sin(t * 1.4) * 0.8, eyeY: 0.2 }), QDECK);
  cuA(S, c, cr, 0.5, { d: 2.0, fov: 36, dy: -0.15 });
  finish(S, c, V(WHEEL_AT[0], 4, 0)); return FG();
});
cut(S_('d3', -0.15), "d3: nobody knew; that's what happened to Flight 19: the leader guessed, and guessed wrong", (W, t, k, c) => {
  const S = fogD(W, t);
  for (const [id, P, d] of [['captain', [-0.2, 0.9], 0], ['bosun', [0.9, -0.6], 1], ['ruth', [2.2, 0.6], 2], ['finn', [1.2, 1.5], 3]])
    put(id, ...P, { ...(id === 'bosun' ? LAMPLOW : rest), look: Math.sin(t * 0.9 + d * 1.7) * 0.9, brows: 'worried', mute: true });
  cam(S, c, [lerp(5.5, 5.0, k), DECK + 2.4, 4.6], [0.8, DECK + 1.0, 0.3], 48);
  finish(S, c, null); lamp(lampHand(C.bosun, 'low')); finish(S, c, null); return FG();
});
cut(S_('d4', -0.3), 'd4: then you remembered something the captain taught you, on your very first night at sea (the memory: a starry night)', (W, t, k, c) => {
  const S = nightD(W, t, { polaris: 1 });
  const cr = at('captain', STBD.captain, { ...point(0.9), armL: [-0.2, 0.1], smile: 0.5, look: 0.6, eyeY: 0.9, mute: true });
  at('finn', STBD.finn, { ...rest, look: 0.6, eyeY: 0.9, smile: 0.4, mute: true, squash: -0.04 });
  cam(S, c, [lerp(2.3, 2.1, k), DECK + 0.7, 0.9], [4.7, DECK + 2.4, 4.4], 58);
  finish(S, c, null); return NG({ sepia: 0.25, tint: [1.05, 0.98, 0.9], vignette: 0.6, bloom: 0.6 });
});
cutP(S_('d5', -0.1), 'd5: one star hardly moves; all the others turn round it: the North Star, almost above the North Pole', picShot('polarisPic', (t) => ({ k: U(S_('d5', 0), END('d5', -0.3), t) })));
cut(S_('d6', -0.3), 'd6: but the fog was too thick; you waited, and waited (Finn looking up into the fog)', (W, t, k, c) => {
  const S = fogD(W, t);
  const f = at('finn', ST.finn, { ...rest, look: 0.2, eyeY: 0.9, brows: 'worried', mute: true });
  cu(S, c, f, { d: 1.6, fov: 36, up: -0.4, dy: 0.15, side: 0.2 });
  finish(S, c, null); return FG();
});
cut(B.tear - 0.2, 'd6: and then, just for a moment, the fog tore open above the mast: the stars, and the North Star', (W, t, k, c) => {
  const u = E(U(B.tear, B.tear + 2.2, t)), S = deck(W, t, { atmo: mixA(A16.fog, A16.night, u), wind: 0.1, flag: 0.05, roll: 0.15, lamp: 1, stars: u, polaris: u, light: LT.fog });
  const p = S.ship.group.localToWorld(V(MAINX + 3.2, DECK + 1.0, 3.2)); camW(c, [p.x, p.y, p.z], [p.x + POLARIS.x * 100 - 14, p.y + POLARIS.y * 100 + 6, p.z + POLARIS.z * 100], 66);
  finish(S, c, null); return mixG(FG(), NG(), u);
});
const mixG = (a, b, u) => { const o = {}; for (const k of Object.keys(a)) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], u)) : typeof a[k] === 'number' ? lerp(a[k], b[k] ?? a[k], u) : a[k]; return o; };
const clear = (W, t, o = {}) => deck(W, t, { atmo: A16.night, wind: 0.2, flag: 0.1, roll: 0.2, lamp: 1, stars: 1, polaris: 1, light: LT.night, ...o });
cut(S_('d7', -0.15), 'd7: Finn — There! The North Star! North is that way, Captain! That way!', (W, t, k, c) => {
  const S = clear(W, t);
  const f = at('finn', ST.finn, (g) => ({ armL: [-0.3, 0.2], armR: arm2(2.4 + 0.1 * Math.sin(t * 6) * g, 0.1, { point: true }), brows: 'shock', smile: 0.6, shout: true, look: 0.5, eyeY: 0.7, squash: jolt(S_('d7', 0), t, 0.5) }));
  cu(S, c, f, { d: 1.8, fov: 36, up: -0.3, dy: 0.05, side: -0.4 });
  finish(S, c, null); return NG();
});
cut(S_('d8', -0.15), "d8: Crane — Hard to starboard! Follow the boy's star!", (W, t, k, c) => {
  const S = clear(W, t);
  const cr = put('captain', ...WHEEL_AT, (g) => ({ armL: { reach: [-0.34 + 0.2 * Math.sin(t * 5), 0.95 + 0.15 * Math.cos(t * 5)] }, armR: { reach: [0.34 - 0.2 * Math.sin(t * 5), 0.95 - 0.15 * Math.cos(t * 5)] }, brows: 'angry', smile: 0.3, shout: true, look: 0.6 }), QDECK);
  cuA(S, c, cr, 0.4, { d: 2.1, fov: 36, dy: -0.2 });
  finish(S, c, V(WHEEL_AT[0], 4, 0)); return NG();
});
cut(S_('d9', -0.15), 'd9: and the compass? as the Kestrel turned toward the star, the needle swung back to north', (W, t, k, c) => {
  const u = U(B.swing, B.swing + 2.5, t), S = clear(W, t, { needle: lerp(2.2, 0, E(u)) + 0.15 * Math.sin((t - B.swing) * 6) * Math.exp(-(t - B.swing - 2.5) * 2) * (u >= 1 ? 1 : 0), binDark: 0.25 });
  COMPASSCAM(S, c, k, 0.5);
  finish(S, c, null); return NG({ vignette: 0.6 });
});
cut(W_('d9', 'As', 0, -0.1) < B.swing - 0.4 ? W_('d9', 'As', 0, -0.1) : S_('d9', 1.2), 'd9: the Kestrel turns under the North Star', (W, t, k, c) => {
  const S = clear(W, t, { heading: lerp(0, 0.5, E(k)) });
  camW(c, [-30, 5, 20], [0, 8, 6], 56);
  finish(S, c, null); return NG();
});
cut(S_('d10', -0.4), 'd10: you sailed all night by that one star; when the sun came up, there it was', (W, t, k, c) => {
  const S = dawnD(W, t);
  prop('bermuda', 220, -1, 150, { raw: true, haze: 0.3 });
  camW(c, [lerp(-30, -27, k), 4.5, -14], [100, 5, 76], 46); glowSun(S, c, 0.5);
  finish(S, c, null); return DAWNG();
});
cut(W_('d10', 'Bermuda', 0, -0.2), 'd10: Bermuda: green hills, a lighthouse, and beaches that are actually pink', (W, t, k, c) => {
  const S = dawnD(W, t);
  prop('bermuda', 220, -1, 150, { raw: true, haze: 0.12, beam: 0.5 });
  at('finn', STBD.finn, { ...rest, look: 0.5, smile: 0.7, mute: true });
  at('captain', STBD.captain, { ...hips('captain'), look: 0.5, smile: 0.5, mute: true });
  cam(S, c, [lerp(2.7, 2.9, k), DECK + 1.5, 0.2], [40, 2, 60], 40); glowSun(S, c, 0.4);
  finish(S, c, null); return DAWNG();
});
cutP(S_('d11', -0.1), "d11: that's real: Bermuda's sand is full of tiny red shells, so the beaches really are pink", picShot('pinksand', (t) => ({ k: U(S_('d11', 0), END('d11', -0.3), t) })));
cut(S_('d12', -0.15), "d12: Haldor — Land! Beautiful land! I'm never leaving land again! I'm going to live in a tree!", (W, t, k, c) => {
  const S = dawnD(W, t);
  prop('bermuda', 220, -1, 150, { raw: true, haze: 0.12 });
  const b = at('bosun', STBD.bosun, (g) => ({ ...cheer(t), mouth: undefined, look: 0.3 }));
  cu(S, c, b, { d: 2.4, fov: 38, side: -0.6, dy: -0.15 }); glowSun(S, c, 0.4);
  finish(S, c, null); return DAWNG();
});
cut(S_('d13', -0.15), 'd13: Crane — Good work, Finn. You got us out of the Triangle.', (W, t, k, c) => {
  const S = dawnD(W, t);
  prop('bermuda', 220, -1, 150, { raw: true, haze: 0.12 });
  const cr = at('captain', [3.45, 2.6], (g) => ({ armL: { reach: [-0.42, LOOKS.captain.neck - 0.25] }, armR: [0.2, 0.1], smile: 0.6, look: -0.5, eyeY: -0.5 }));
  at('finn', [3.0, 2.2], { ...rest, happyEyes: 1, smile: 0.9, look: 0.5, eyeY: 0.5, mute: true });
  cam(S, c, [3.2, DECK + 1.25, 0.2], [3.25, DECK + 1.05, 2.4], 44); glowSun(S, c, 0.4);
  finish(S, c, null); return DAWNG();
});

// ===== act 5: the true story
cut(S_('e1', -0.5), 'e1: so what really happens in the Bermuda Triangle? (the Kestrel off Bermuda, morning)', (W, t, k, c) => {
  const S = goldD(W, t);
  prop('bermuda', 220, -1, 150, { raw: true, haze: 0.15 });
  camW(c, [lerp(-24, -20, k), 6, -16], [10, 4, 20], 48); glowSun(S, c, 0.3);
  finish(S, c, null); return GOLDG();
});
cutP(S_('e2', -0.1), 'e2: the name: Vincent Gaddis, 1964, a magazine story, The Deadly Bermuda Triangle', picShot('gaddis', (t) => ({ k: U(S_('e2', 0), END('e2'), t) })));
cutP(S_('e3', -0.1), "e3: the Coast Guard and Lloyd's: no more losses here than anywhere else; one of the busiest seas", picShot('busy', (t) => ({ k: U(S_('e3', 0), END('e3', -0.3), t) })));
cutP(S_('e4', -0.1), 'e4: real dangers: sudden storms, rogue waves, the Gulf Stream', picShot('gulf', (t) => ({ k: U(S_('e4', 0), END('e4', -0.3), t) })));
cutP(S_('e5', -0.1), 'e5: a compass points to the magnetic north pole; sailors had to correct for the difference', picShot('magnetic', (t) => ({ k: U(S_('e5', 0), END('e5', -0.3), t) })));
cutP(S_('e6', -0.1), "e6: Columbus's candle: a fisherman's torch, or a campfire on an island", picShot('torch', (t) => ({ k: U(S_('e6', 0), END('e6', -0.3), t) })));
cut(S_('e7', -0.2), 'e7: storms, waves, currents and a lot of very good stories; no monsters, no curse', (W, t, k, c) => {
  const S = goldD(W, t);
  at('captain', ST.captain, { ...hips('captain'), smile: 0.4, look: 0.3, mute: true });
  at('finn', ST.finn, { ...rest, smile: 0.5, look: -0.3, mute: true });
  at('bosun', ST.bosun, { ...cross('bosun'), smile: 0.3, look: 0.2, mute: true });
  at('ruth', ST.ruth, { ...rest, smile: 0.5, look: -0.4, mute: true });
  cam(S, c, [lerp(2.6, 2.4, k), DECK + 1.5, 4.0], [2.4, DECK + 1.0, 0], 50); glowSun(S, c, 0.3);
  finish(S, c, V(2.4, 2, 0)); return GOLDG();
});
cutI(S_('e8', -0.4), 'e8: that night, in your hammock, you took the logbook out of your pocket, and opened it to the last page', (W, t, k, c) => {
  const I = below(W, t, 'berth'), op = U(B.open, B.open + 0.6, t);
  const f = inn('finn', HAM.finn, { armL: { reach: [-0.22, 0.6], hold: candleHeld(1) }, armR: { reach: [0.12, 0.6], hold: bookHeld(op > 0.5 ? 1 : 0) }, look: 0.1, eyeY: -0.7, clipY: 0.52, mute: true }, 0.5);
  camW(c, [-4.62, 1.9, lerp(0.35, 0.55, E(k))], [-5.2, 1.35, 1.75], 50);
  finish(null, c, null); lampAt(I, handW(f, -0.22, 0.78), 3); finish(null, c, null); return ING({ exposure: 1.5 });
});
cutP(S_('e9', -0.2), 'e9: the last page: Fog. Compass gone mad. Tonight a pirate ship passed us in the dark ...', picShot('logpage', (t) => ({ k: U(W_('e9', 'Fog', 0, -0.1), END('e9', -0.3), t) }), (o) => PICG({ vignette: 0.4 }), [7.6, 7.3]));
cutI(S_('e10', -0.15), "e10: Finn — That's me. That's us. But how?", (W, t, k, c) => {
  const I = below(W, t, 'berth');
  const f = inn('finn', HAM.finn, (g) => ({ armL: { reach: [-0.22, 0.6], hold: candleHeld(1) }, armR: { reach: [0.12, 0.6], hold: bookHeld(1) }, brows: 'shock', wide: 1, look: 0.2, clipY: 0.52 }), 0.5);
  camW(c, [-4.75, 1.72, lerp(1.0, 1.1, E(k))], [-5.2, 1.5, 1.72], 40);
  finish(null, c, null); lampAt(I, handW(f, -0.22, 0.78), 3); finish(null, c, null); return ING({ exposure: 1.5 });
});
cutP(S_('e11', -0.15), 'e11: the date at the top of the page: written a hundred years ago', picShot('logpage', (t) => ({ k: 1, z: U(B.date, B.date + 1.6, t) }), (o) => PICG({ vignette: 0.45 }), [7.4, 7.3]));
cutI(S_('e12', -0.15), 'e12: Haldor — I told you! I told you it was the Triangle! (sitting up in his hammock)', (W, t, k, c) => {
  const I = below(W, t, 'berth');
  const b = inn('bosun', HAM.bosun, (g) => ({ armL: arm2(-1.4 - 0.4 * g, 0.4), armR: arm2(1.4 + 0.3 * g, -0.4), brows: 'worried', wide: 1, sweat: 1, look: -0.6, clipY: 0.7, shout: true }), 0.25);
  inn('finn', HAM.finn, { armL: { reach: [-0.22, 0.6], hold: candleHeld(1) }, armR: { reach: [0.12, 0.6], hold: bookHeld(1) }, look: 0.6, clipY: 0.52, mute: true }, 0.5);
  camW(c, [-3.55, 1.85, 0.3], [-4.4, 1.4, 1.7], 56);
  finish(null, c, null); lampAt(I, handW(IC.finn, -0.22, 0.78), 3.4); lamp(V(-3.9, 1.7, 1.0), [0.9, 0.62, 0.35], 2.2); finish(null, c, null); return ING({ exposure: 1.5 });
});
cut(S_('e13', -0.3), 'e13: did the Triangle send the Kestrel back in time, or is it a trick? (the Kestrel at night under the North Star)', (W, t, k, c) => {
  const S = clear(W, t);
  camW(c, [lerp(-24, -36, E(k)), lerp(5, 7, k), lerp(20, 28, E(k))], [0, 9, 0], 50);
  finish(S, c, null); return NG();
});
cut(S_('e14', -0.3), 'e14: next time: a ship found sailing all by herself, with no one on board', (W, t, k, c) => {
  const S = deck(W, t, { atmo: { ...A16.fog, fog: [0.62, 0.66, 0.7], fogDensity: 0.012, zenith: [0.4, 0.45, 0.52], horizon: [0.62, 0.66, 0.7], sunColor: [1.2, 1.15, 1.05], light: [1.0, 1.0, 1.0], lightIntensity: 1.6, hemi: 1.0, sky: [0.6, 0.65, 0.72] }, merchant: { dx: 0, dz: 0, h: 0.4 } });
  S.ship.group.visible = false;
  cam(S, c, [lerp(-9, -7, k), 3.0, 21], [0, 3.5, 0], 42);
  finish(S, c, null); return FG({ exposure: 1.0, sat: 0.6 });
});

// ------------------------------------------------------------------ the YouTube thumbnail (thumb.js), Ep6 "Still Lit" style
// A real frame (the viewer's favourite thumbnail was Ep6's): one face big at the lower left, lit warm by the lantern,
// staring up at the ghost ship in the fog on the right; clear dark sky top left for the words. v: 'a' Finn, 'b' Haldor;
// a trailing 'f' adds a far flash of lightning behind her.
export function thumbShot(W, c, v = 'a') {
  const t = 400, who = v[0] === 'b' ? 'bosun' : 'finn', fl = v.includes('f') ? 0.55 : 0;
  const atmo = { ...A16.fog, fogDensity: 0.017, zenith: [0.012, 0.018, 0.034], horizon: [0.055, 0.07, 0.1], fog: [0.055, 0.07, 0.1], cloudCover: 0.85 };
  const S = deck(W, t, { atmo, wind: 0.1, flag: 0.05, roll: 0, lamp: 0, ghost: true, light: { amb: [0.13, 0.16, 0.25], rim: { dir: [0.55, 0.8], col: [0.22, 0.28, 0.42], w: 2 } } });
  S.U.uFlash.value = fl;
  const C = V(6.2, DECK + 1.35, -1.6), L = V(-3, DECK + 5.8, -20);
  const f = L.clone().sub(C); f.y = 0; f.normalize(); const r = V(-f.z, 0, f.x);
  const G = C.clone().addScaledVector(f, 44).addScaledVector(r, 13);
  ghostOn(S, t, { x: G.x, z: G.z, h: v.includes('q') ? 0.35 : 0.95, wheel: 0.3 });
  // nothing of the Kestrel's own rigging between the face and the ghost ship (thumbnail only)
  const sh = S.ship.group; sh.updateMatrixWorld(true);
  const cards = new Set(ALL.map((x) => x.group)), top = sh.localToWorld(V(0, DECK + 2.4, 0)).y, bb = new THREE.Box3();
  const inCard = (o) => { for (let q = o; q; q = q.parent) if (cards.has(q)) return true; return false; };
  sh.traverse((o) => { if (o.isMesh && !inCard(o) && bb.setFromObject(o).max.y > top) o.visible = false; });
  const P = C.clone().addScaledVector(f, 1.42).addScaledVector(r, -0.5), H0 = HEAD(who);
  const y0 = C.y + 0.08 - H0;
  put(who, P.x, P.z, { armL: [-0.15, 0.1], armR: [0.15, -0.1], brows: 'worried', wide: 1, mouth: 0.55, round: 1, look: 0.2, eyeX: 1, eyeY: 0.7, lid: 0, sweat: who === 'bosun' ? 1 : 0, mute: true }, y0);
  // the lantern he holds, just out of the frame below: warm light up onto the face, from the camera's side
  lamp(sh.localToWorld(P.clone().setY(y0 + H0 - 0.6).addScaledVector(f, -0.5).addScaledVector(r, 0.25)), [3.4, 2.1, 0.95], 3.4);
  cam(S, c, [C.x, C.y, C.z], [L.x, L.y, L.z], 40);
  finish(S, c, null);
  return FG({ exposure: 1.0, sat: 1.05, contrast: 1.12, vignette: 0.45, bloom: 0.4, thresh: 0.75, tint: [0.92, 0.98, 1.1], grain: 0 });
}

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));
export function overlay() { return []; }
