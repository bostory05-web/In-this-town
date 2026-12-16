// LOST LEGENDS — Episode 014: MRBEAST CHEST ("What if MrBeast challenged our pirate crew?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep14_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship. MrBeast is a cartoon of the YouTuber (an
// unofficial fan parody: the toon look 'beast', the voice actor 'host'; big grin, hosts the challenge, generous). The
// three speakers (MrBeast, Bosun Haldor and Finn) are on screen, mouths on their own voice, when they talk; Captain
// Crane and Ruth never speak.
// A sunny morning (the rowing boat with the chest, the hoist, the challenge), the squall (dark sky, rain, the ship
// heeling, the chest sliding to the rail), the night (stars, the offer of a ship), the next morning (the share-out),
// golden evening for the true part. The facts are drawn pictures ('pic' set). Cold open on the challenge with the
// narrator speaking; no title words in the video.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, QDECK, QX, WATERLINE } from '../ep7/ship.js';
import { A, G, sea, camS, shade, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, map as mapDraw } from '../toonprops.js';
import { chicken, telescope, coinHeld, pillowHeld, pillow, rain, squallCloud, sparkles, thump, slide, picture } from './draw.js';
import { buildBeastSea, BOAT } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                 // ship space -> world y (the Kestrel sits at the origin)

// ------------------------------------------------------------------ light
const SEA = { deep: [0.0, 0.11, 0.18], sss: [0.02, 0.27, 0.32] };
const A14 = {
  day: { ...A.day, ...SEA, amp: 0.04, cloudCover: 0.18 },
  // the squall: a low dark-grey sky, rain, a rough sea
  squall: { ...A.day, zenith: [0.15, 0.18, 0.23], horizon: [0.3, 0.34, 0.4], fog: [0.3, 0.34, 0.39], fogDensity: 0.012,
    sunColor: [0.4, 0.42, 0.46], sunSize: 3, cloud: [0.24, 0.27, 0.32], cloudCover: 0.95, horizonFog: 0.8, amp: 0.1,
    light: [0.78, 0.82, 0.92], lightIntensity: 1.4, sky: [0.42, 0.46, 0.54], ground: [0.26, 0.26, 0.28], hemi: 1.15,
    deep: [0.01, 0.04, 0.06], sss: [0.02, 0.07, 0.08] },
  morn: { ...A.day, ...SEA, amp: 0.03, cloudCover: 0.14 },
  gold: { ...A.golden, amp: 0.04 },
};
// a sky between two looks (the sky going dark, the squall passing): every number and colour mixed
function mixA(a, b, u) {
  const o = {}; for (const k of Object.keys(a)) { const p = a[k], q = b[k] ?? p; o[k] = Array.isArray(p) ? p.map((v, i) => lerp(v, q[i], u)) : typeof p === 'number' ? lerp(p, q, u) : p; }
  return o;
}
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const SQG = (extra = {}) => GR({ exposure: 1.12, sat: 0.9, contrast: 1.08, bloom: 0.16, thresh: 1.0, vignette: 0.3, tint: [0.96, 0.99, 1.04], ...extra });
const NG = (extra = {}) => G('night', { exposure: 1.45, sat: 1.0, vignette: 0.38, grain: 0, aberr: 0, bars: 0, ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.03, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.2, tint: [1.05, 0.99, 0.93], ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const TSQ = [0.74, 0.78, 0.86], TNIGHT = [0.56, 0.63, 0.88], TGOLD = [1.05, 0.95, 0.86];

// ------------------------------------------------------------------ the cast and where things are
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'beast'];
const SAY = { haldor: 'bosun', finn: 'finn', mrbeast: 'beast' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, beast: 4 };
// deck (ship space): guns at x -6.6, -1.2, 3.0 on both sides, the mainmast at 0.6, the bell frame at (1.9, -1.6), coils
// at (0.3, -2.9) (8.0, 2.9) (-7.2, -2.9), barrels at (-1.1, 2.75) (-0.4, 3.0), crates at (6.2, 2.6) (6.3, 1.55), the
// fore hatch x 3.7..4.9, z -0.6..0.6. The rails at z +-4.0. The quarterdeck (QDECK) from x -9 aft, the wheel at (-11, 0).
// The chest (1.22 x 0.74 m, 0.61 high, its lid hinged on the -z side; open, the lid flops right over and hangs down its
// back, out of sight) stands between the mainmast and the fore hatch; Haldor and Crane at its front ends, Finn and Ruth
// at its back corners, MrBeast behind it. Cameras on the +z side.
// The starboard gun at x 3.0 is left out of this episode (the chest slides into its place at the rail).
const CH = [2.4, 0.5];
const SP = { bosun: [1.2, 1.15], captain: [3.6, 1.15], finn: [1.45, -0.35], ruth: [3.35, -0.35], beast: [2.85, -1.4] };
// after the slide: the chest against the starboard rail; Haldor at its aft end, Finn at its forward end; MrBeast inboard.
// Seen from inboard (-z), so screen right is -x there.
const RS = [2.0, 3.1];
const RP = { bosun: [0.95, 2.85], finn: [3.05, 2.85], beast: [3.9, 1.9] };
// hands on the chest (card space, camera on the +z side): the end walls' top edge, the back corners
const HANDS = {
  bosun: { armR: { reach: [0.5, 0.74] } }, captain: { armL: { reach: [-0.5, 0.74] } },
  finn: { armR: { reach: [0.32, 0.64] } }, ruth: { armL: { reach: [-0.34, 0.72] } },
};
// at the rail, seen from inboard: Haldor reaches to -card x (toward +x world), Finn to +card x
const RHANDS = { bosun: { armL: { reach: [-0.42, 0.72] } }, finn: { armR: { reach: [0.42, 0.66] } } };
const RAIL = { ruth: [0.25, 3.25], finn: [1.05, 3.38], bosun: [1.85, 3.1], captain: [-1.9, 3.3] };     // watching the boat come in
const WHEEL_AT = [-11.7, 0.0];

let C = {}, PC = {}, ALL = [], WORLD = null, ROPE = null, ROPES = [], WHEEL = null;
let NOW = 0, TINT = [1, 1, 1], SHUT = false;

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildBeastSea(), sh = S.ship.group;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  // world cards: the people in the rowing boat
  for (const id of CREW) C[id + 'W'] = add(toon(id, 500), S.scene);
  // prop cards
  PC.spark = add(propCard(1.4, 1.0, 300, (x, o) => sparkles(x, { ...o, w: 1.2 })));
  PC.spark2 = add(propCard(1.4, 1.0, 300, (x, o) => sparkles(x, { ...o, w: 1.2 })), S.scene);
  PC.thump = add(propCard(2.4, 0.7, 200, (x, o) => thump(x, { ...o, w: 1.5 })));
  PC.slide = add(propCard(1.8, 0.6, 200, (x, o) => slide(x, o)));
  PC.rain = add(propCard(12, 8, 90, (x, o) => rain(x, { ...o, w: 12, h: 8 })), S.scene);
  PC.rain2 = add(propCard(30, 16, 40, (x, o) => rain(x, { ...o, w: 30, h: 16, n: 260 })), S.scene);
  PC.cloud = add(propCard(320, 80, 4, (x, o) => squallCloud(x, { ...o, w: 320, h: 80 })), S.scene);
  PC.pillow = add(propCard(0.9, 0.4, 300, (x, o) => pillow(x, o)));
  // the tackle's rope (from the yardarm down to the chest)
  ROPE = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6).translate(0, 0.5, 0).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8a37a, roughness: 0.9 }));
  ROPE.visible = false; S.scene.add(ROPE);
  // the tackle's hauling part (block to Haldor's hands, on to Finn's, and the tail on the deck)
  ROPES = [0, 1, 2].map(() => { const r = ROPE.clone(); r.visible = false; S.scene.add(r); return r; });
  // the wheel (its spokes turn on their own when nobody steers)
  for (const g of S.ship.guns) if (Math.abs(g.position.x - 3.0) < 0.1 && g.position.z > 0) { g.visible = false; g.userData.off = true; }
  sh.traverse((o) => { if (!WHEEL && o.isGroup && Math.abs(o.position.x - (QX - 2.0)) < 0.01 && Math.abs(o.position.y - (QDECK + 1.05)) < 0.01) WHEEL = o; });
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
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
    else { const o = c._o || {}; c.pose({ t: NOW, ...o }); c.tint(...(o.tint || (o.raw ? [1, 1, 1] : TINT))); c.mat.opacity = o.opacity ?? 1; }
    c.face(cam);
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
const L2W = (S, v) => S.ship.group.localToWorld(v.clone());
function rope(a, b, R = ROPE) { R.visible = true; R.position.copy(a); R.lookAt(b); R.scale.set(1, 1, a.distanceTo(b)); }

// the chest on the deck (ship space): position, turn, lid (0 shut, 1 open, 1.3 laid back), tilt while it slides
function chest(S, x, z, { ry = 0, open = SHUT ? 0 : 2.05, y = DECK, tilt = 0 } = {}) {
  const g = S.chest.group; g.visible = true; g.position.set(x, y, z); g.rotation.set(tilt, ry, 0); S.chest.open(open); return g;
}
// sparkles over the gold of the chest at (x, z)
const glint = (x, z, o = {}) => prop('spark', x, DECK + 0.5, z + 0.42, { t: NOW, ...o });
// the rowing boat (world), bow to +x; MrBeast stands in its stern, the chest in its bow
function boatAt(S, x, z, t, o = {}) {
  const b = S.boat; b.group.visible = true; b.group.position.set(x, 0.1 + 0.025 * Math.sin(t * 1.3), z); b.group.rotation.set(0, 0, 0.02 * Math.sin(t * 1.1));
  b.row(o.row || 0); S.chestB.group.visible = o.chest ?? true; S.chestB.open(o.open || 0);
  S.U.uHull.value[1].set(x, z, 0, 0.6); S.U.uHullLB.value[1].set(2.7, 1.0);
  b.group.updateMatrixWorld(true); return b;
}
// a card standing in the boat at boat-local (bx, bz)
const inBoat = (S, id, bx, bz, o = {}) => { const g = S.boat.group.position; return show(C[id + 'W'], id, g.x + bx, g.y + 0.02, g.z + bz, o); };

// one frame on the sea. o: atmo, wind (0 flat sails .. 1 full), heel, roll, tint, lamp
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A14.day;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.3, wind: o.wind ?? 0.7, flag: o.flag ?? 0.4, sand: 0, heel: o.heel || 0, heading: o.heading || 0, lamp: o.lamp || 0, merchant: o.merchant || null });
  S.U.uAmp.value = atmo.amp;
  for (const b of S.ship.qBarrels || []) b.visible = false;
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); c.card && (c.card.scale.x = 1); }
  S.boat.group.visible = false; S.chest.group.visible = false; S.spill.visible = false; ROPE.visible = false; for (const r of ROPES) r.visible = false;
  if (WHEEL) WHEEL.rotation.z = 0;
  TINT = o.tint || [1, 1, 1]; SHUT = !!o.shut;
  return S;
}
const squall = (W, t, o = {}) => deck(W, t, { atmo: A14.squall, wind: 1, flag: 0.9, roll: 1.2, tint: TSQ, shut: true, ...o });   // the lid shut against the rain
// MrBeast's pillow stays on the deck by Finn's feet from the moment he puts it down, all night
const PILW = [3.72, 2.72];
const night = (W, t, o = {}) => { const S = deck(W, t, { atmo: A.night, wind: 0.35, flag: 0.2, roll: 0.25, tint: TNIGHT, lamp: 1, shut: true, ...o }); if (t > B.pillow) prop('pillow', PILW[0], DECK + 0.005, PILW[1]); return S; };
const golden = (W, t, o = {}) => deck(W, t, { atmo: A14.gold, wind: 0.5, flag: 0.3, tint: TGOLD, ...o });
// rain over the frame: a near sheet and a far one, hung in front of the camera
function rainOn(S, c, a = 0.7) {
  const p = c.getWorldPosition(V(0, 0, 0)), d = c.getWorldDirection(V(0, 0, 0)); d.y = 0; d.normalize();
  const n = p.clone().addScaledVector(d, 4.5), f = p.clone().addScaledVector(d, 16);
  prop('rain', n.x, n.y - 4, n.z, { t: NOW, a, raw: true }); prop('rain2', f.x, f.y - 8, f.z, { t: NOW + 3, a: a * 0.9, raw: true });
}
function pic(W, name, o) { W.pic.draw(name, o); }
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);
const picShot = (name, o = {}, g = PICG, z = [7.8, 7.4]) => (W, t, k, c) => { pic(W, name, { t, k, ...(typeof o === 'function' ? o(t, k) : o) }); PICCAM(c, k, ...z); return g(); };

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
// MrBeast: the big grin, one hand going on the words (host); both hands out toward the chest (present)
const host = (t, o = {}) => (g) => ({ smile: 0.85, brows: 'shock', look: 0, armL: [-0.35, 0.15], armR: [1.05 + 0.4 * g + 0.08 * Math.sin(t * 5), 0.45], ...o });
const host2 = (t, o = {}) => (g) => ({ smile: 0.9, brows: 'shock', look: 0, armL: [-1.15 - 0.45 * g, 0.4], armR: [1.15 + 0.45 * g, -0.4], bob: 0.015 * g, ...o });
// a hand on the chest that comes down at time t0 (from 0.45 m above)
const slam = (spec, u) => { const k = Object.keys(spec)[0], r = spec[k].reach; return { [k]: { reach: [r[0], r[1] + 0.45 * (1 - E(u))] } }; };
const handsOn = (id) => HANDS[id];
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
const climb = (t, k = 0, o = {}) => { const s = Math.sin(t * 7 + k); return { armL: arm2(-2.5 - 0.25 * s, 0.4), armR: arm2(2.5 - 0.25 * s, -0.4), legL: [-0.1, -0.5 - 0.5 * Math.max(0, s)], legR: [0.1, -0.5 - 0.5 * Math.max(0, -s)], bob: 0.02 * s, ...o }; };
// straining at a heavy thing (leaning back, knees bent, shaking)
const strain = (t, o = {}) => ({ lean: -0.12, bob: -0.05, legL: [0.2, -0.35], legR: [-0.2, -0.35], brows: 'angry', mouth: 0.35, round: 0.2, shake: 1, headY: 0.008 * Math.sin(t * 40), ...o });
// sliding on the wet deck behind the chest (side view, leaning back, feet first)
const sliding = (t, dir, o = {}) => ({ view: 'side', dir, lean: -0.22, bob: -0.08, legL: [0.55, -0.15], legR: [0.35, -0.3], armL: { reach: [0.5, 0.78] }, armR: { reach: [0.46, 0.72] }, brows: 'shock', wide: 1, mouth: 0.55, round: 0.9, ...o });
const shiver = (t) => ({ armL: { reach: [0.12, LOOKS.finn.neck - 0.32], bend: 1 }, headY: 0.006 * Math.sin(t * 38), tilt: 0.01 * Math.sin(t * 31) });
// held things
const MAPH = (x, h, a, layer) => { if (layer !== 'back') return; mapDraw(x, h[0] + 0.02, h[1] + 0.16, 0.42, 0.12); };
const CHICK = chicken(), SCOPE = telescope(), COIN = coinHeld(), PILLOW = pillowHeld(0.33);

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at_, name, run_, set = 'sea') => CUTS.push({ at: at_, name, set, run: run_ });
const cutP = (at_, name, run_) => cut(at_, name, run_, 'pic');

// the four around the chest (o: per id extras; hands: true = on the chest)
function ring(t, { hands = true, skip = [], o = {}, u = 1 } = {}) {
  for (const id of ['bosun', 'captain', 'finn', 'ruth']) {
    if (skip.includes(id)) continue;
    const H = hands ? (u < 1 ? slam(HANDS[id], u) : HANDS[id]) : rest;
    at(id, SP[id], { ...rest, ...H, look: id === 'bosun' || id === 'finn' ? 0.3 : -0.3, mute: true, ...(o[id] || {}) });
  }
}
// the whole scene at the chest, high, from the +z side
const WIDE = (S, c, k, z = 4.4, y = 2.5, fov = 46) => cam(S, c, [lerp(2.1, 2.7, k), DECK + y, z], [2.4, DECK + 0.8, 0.0], fov);
// a close-up of MrBeast behind the chest: from above the lid
const cuB = (S, c, b, o = {}) => cu(S, c, b, { d: 3.0, fov: 34, up: 0.25, dy: -0.35, ...o });

// ===== the cold open (no title words): the challenge
cut(0, 'open: what if the biggest YouTuber in the world climbed aboard (the gold, then MrBeast behind it)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  at('beast', SP.beast, { ...host2(t)(0.3), mute: true, look: 0 });
  cam(S, c, [2.6, lerp(DECK + 1.15, DECK + 1.55, E(k)), lerp(2.2, 2.9, E(k))], [2.6, lerp(DECK + 0.75, DECK + 1.4, E(k)), -0.4], 40); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('o1', 'with', 0, -0.2), 'open: ... with a chest full of gold (the crew round it, amazed)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { hands: false, o: { bosun: { brows: 'shock', wide: 1, mouth: 0.5, round: 1 }, finn: { happyEyes: 1, smile: 0.9 }, captain: { brows: 'shock' }, ruth: { brows: 'shock', smile: 0.4 } } });
  at('beast', SP.beast, { ...host2(t)(0.4), mute: true });
  WIDE(S, c, k); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('o2', -0.1), 'open: MrBeast — The last pirate with a hand on this chest keeps all of the gold!', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  const b = at('beast', SP.beast, host2(t));
  cuB(S, c, b);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(END('o2', -0.1), "open: four hands slam down on the chest (that's MrBeast)", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { u: U(END('o2', 0.0), END('o2', 0.25), t), o: { bosun: { brows: 'angry' }, captain: { brows: 'angry' }, finn: { brows: 'angry' }, ruth: { brows: 'angry' } } });
  at('beast', SP.beast, { ...cheer(t), mute: true });
  WIDE(S, c, k, 4.2, 2.2, 44);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('o3', 'well', 0, -0.2), 'open: well, a cartoon of him (he waves)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const b = at('beast', SP.beast, { armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.95, brows: 'shock', mute: true });
  cuB(S, c, b, { fov: 36 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('o3', 'by', 0, -0.2), "open: by the end ... (the squall, the chest sliding)", (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.12 }), u = 0.55 + 0.25 * k;
  const x = lerp(CH[0], RS[0], u), z = lerp(CH[1], RS[1], u);
  chest(S, x, z, { open: 0, tilt: 0.06 });
  put('bosun', x - 0.32, z - 0.95, sliding(t, -1, { mute: true })); put('finn', x + 0.34, z - 0.62, sliding(t, -1, { mute: true }));
  cam(S, c, [6.6, DECK + 1.9, 1.2], [2.0, DECK + 0.55, 2.0], 46); rainOn(S, c);
  finish(S, c, V(2, 2, 2)); return SQG();
});
cut(W_('o3', 'not', 0, -0.2), "open: it's not what you think (night, Finn alone at the chest)", (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const f = at('finn', RP.finn, { ...RHANDS.finn, smile: 0.4, look: -0.2, mute: true });
  cuA(S, c, f, PI, { d: lerp(2.6, 2.2, E(k)), fov: 38, dy: -0.35 });
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});

// ===== act 1: the chest
cut(S_('a1', -0.4), 'a1: once again, you are Finn (a sunny morning)', (W, t, k, c) => {
  const S = deck(W, t);
  const f = put('finn', 5.3, -1.6, { ...rest, armR: arm2(2.55, 0.25 + 0.45 * Math.sin(t * 10)), smile: 0.8, look: 0.05, mute: true });
  cu(S, c, f, { d: lerp(2.4, 2.0, E(k)), fov: 34, up: 0.1, dy: -0.22 });
  finish(S, c, V(5.3, 2, -1.6)); return GR();
});
cut(S_('a2', -0.15), 'a2: a quiet, sunny morning (wide)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 });
  camW(c, [lerp(-26, -23, k), lerp(7, 6.5, k), lerp(22, 19, k)], [0, 3, 0], 42); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(W_('a2', 'little', 0, -0.25), 'a2: a little rowing boat came out of nowhere and bumped against the ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }), u = U(W_('a2', 'little', 0, -0.25), B.bump, t), bz = lerp(13, 5.55, E(u)) + (t > B.bump ? 0.12 * Math.exp(-(t - B.bump) * 4) * Math.sin((t - B.bump) * 18) : 0);
  boatAt(S, BOAT.x + lerp(3, 0, E(u)), bz, t);
  inBoat(S, 'beast', -1.4, 0.05, { armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.95, brows: 'shock', mute: true });
  camW(c, [BOAT.x - 6.5, 3.4, 13.5], [BOAT.x, 1.2, 5.5], 44); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('a3', -0.1), 'a3: a man in a bright blue hoodie, and a very large wooden chest (from the rail, looking down)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }); boatAt(S, BOAT.x, 5.55, t);
  inBoat(S, 'beast', -1.4, 0.05, { armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.95, brows: 'shock', look: 0, mute: true });
  camW(c, [BOAT.x + 2.2, 3.4, 4.1], [BOAT.x - 0.6, 0.9, 5.6], 46); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(W_('a3', 'how', 0, -0.2), "a3: how that boat didn't sink, nobody knows (the crew at the rail, looking down)", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }); boatAt(S, BOAT.x, 5.55, t);
  at('ruth', RAIL.ruth, { ...cross('ruth'), look: 0.2, brows: 'shock', mute: true });
  at('finn', RAIL.finn, { armL: [-0.2, 0.3], armR: [0.25, -0.3], look: 0.2, brows: 'shock', wide: 1, mute: true });
  at('bosun', RAIL.bosun, { ...cross('bosun'), look: -0.2, brows: 'worried', mute: true });
  cam(S, c, [lerp(1.0, 1.2, k), DECK + 1.6, 0.4], [1.0, DECK + 1.1, 3.6], 46); glowSun(S, c, 0.2);
  finish(S, c, V(1, 2, 3)); return GR();
});
cut(S_('a4', -0.1), "a4: MrBeast — Hi, pirates! Can you help me get this up there? It's really heavy!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }); boatAt(S, BOAT.x, 5.55, t);
  const up = t > W_('a4', 'help', 0, -0.2), b = inBoat(S, 'beast', -1.4, 0.05, up ? host(t, { armR: arm2(2.1, 0.2, { point: true }), look: 0.2 }) : { ...host2(t)(0.5), armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9)) });
  const p = b.group.position;
  camW(c, [p.x + 0.6, p.y + 1.9, p.z + 2.4], [p.x, p.y + 1.35, p.z], 38); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('a5', -0.15), "a5: Haldor — Heavy? It's only a box. I'll lift it with one hand.", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 });
  const h = at('bosun', RAIL.bosun, { ...cross('bosun'), look: 0.1, smile: 0.4, brows: 'neutral', ...(t > W_('a5', 'one', 0, -0.2) ? { armR: arm2(2.2, 0.2) } : {}) });
  at('finn', RAIL.finn, { ...rest, look: 0.5, mute: true });
  cu(S, c, h, { d: -2.2, fov: 34, side: 0.25, dy: -0.15 });
  finish(S, c, V(RAIL.bosun[0], 2, RAIL.bosun[1])); return GR();
});
// in the boat: Haldor at the chest's aft end (the chest in the bow, boat-local x 0.29 .. 1.51)
cut(S_('a6', -0.1), 'a6: he could not lift it with one hand; not with two; not the whole crew', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }); boatAt(S, BOAT.x, 5.55, t);
  const two = t > B.try2, all = t > B.try3, hy = 0.5;
  inBoat(S, 'bosun', -0.05, 0.05, strain(t, two ? { armR: { reach: [0.4, hy] }, armL: { reach: [0.34, hy - 0.04] } } : { armR: { reach: [0.4, hy] }, armL: [-1.2, 0.5] }));
  if (all) {
    inBoat(S, 'captain', 1.95, -0.05, strain(t + 0.3, { armL: { reach: [-0.38, hy] }, armR: { reach: [-0.3, hy - 0.04] } }));
    inBoat(S, 'finn', 0.75, -0.62, strain(t + 0.6, { armL: { reach: [-0.08, 0.62] }, armR: { reach: [0.1, 0.62] } }));
    inBoat(S, 'ruth', 1.25, -0.7, strain(t + 0.9, { armL: { reach: [-0.08, 0.66] }, armR: { reach: [0.1, 0.66] } }));
  }
  inBoat(S, 'beast', -1.75, 0.1, { ...hips('beast'), smile: 0.6, brows: 'shock', look: 0.4, mute: true });
  const g = S.boat.group.position;
  camW(c, [g.x + 0.3, 2.6, g.z + 4.8], [g.x + 0.3, 0.9, g.z], all ? 46 : 40); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cutP(S_('a7', -0.1), 'a7: gold is heavy: nineteen times water; two tonnes; more than a car', picShot('weight', (t, k) => ({ k: k * 1.1 })));
cutP(S_('a8', -0.1), 'a8: a block and tackle: one rope through a set of pulleys', picShot('tackle', (t, k) => ({ k: k * 1.1 })));
// the hoist: the chest (ship space) comes up out of the boat, over the rail, down onto the deck
const HOIST = [[2.4, 0.55, 5.55], [2.4, DECK + 1.5, 5.55], [2.4, DECK + 1.6, 3.4], [CH[0], DECK, CH[1]]];
function hoistAt(u) {
  const seg = u < 0.45 ? 0 : u < 0.75 ? 1 : 2, k = seg === 0 ? u / 0.45 : seg === 1 ? (u - 0.45) / 0.3 : (u - 0.75) / 0.25;
  const a = HOIST[seg], b = HOIST[seg + 1], e = E(k); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
}
cut(S_('a9', -0.1), 'a9: up it came, over the rail, and down onto the deck', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.4 }), u = U(B.hoist, B.land, t), [x, y, z] = hoistAt(u);
  boatAt(S, BOAT.x, 5.55, t, { chest: false });
  chest(S, x, z, { y, open: 0, tilt: 0.04 * Math.sin(t * 2) * (u < 1 ? 1 : 0) });
  if (u < 1) rope(L2W(S, V(x, DECK + 10, z)), L2W(S, V(x, y + 0.75, z)));
  const l = U(B.land, B.land + 0.4, t); if (t > B.land) prop('thump', CH[0], DECK, CH[1] + 0.45, { u: l });
  // Haldor and Finn haul on the tackle's fall, hand over hand, leaning back (side view, facing the hoist); Ruth guides
  const HB = [1.75, 1.1], FN = [0.85, 1.4], s = Math.sin(t * 7), hh = [0.45, 0.95], fh = [0.36, 0.72];
  if (u < 1) {
    at('bosun', HB, { ...strain(t), view: 'side', dir: -1, lean: -0.16, armR: { reach: [hh[0] + 0.05 * s, hh[1] + 0.1 * s] }, armL: { reach: [hh[0] - 0.05 * s, hh[1] - 0.1 * s] }, mute: true });
    at('finn', FN, { ...strain(t + 0.3), view: 'side', dir: -1, lean: -0.14, armR: { reach: [fh[0] - 0.04 * s, fh[1] - 0.08 * s] }, armL: { reach: [fh[0] + 0.04 * s, fh[1] + 0.08 * s] }, mute: true });
    const H = L2W(S, V(HB[0] + hh[0], DECK + hh[1], HB[1])), F = L2W(S, V(FN[0] + fh[0], DECK + fh[1], FN[1]));
    rope(L2W(S, V(x, DECK + 10, z)), H, ROPES[0]); rope(H, F, ROPES[1]); rope(F, L2W(S, V(FN[0] - 0.5, DECK + 0.02, FN[1] + 0.2)), ROPES[2]);
  } else {
    at('bosun', HB, { ...HANDS.bosun, armL: [-0.4, 0.3], smile: 0.8, look: 0.5, mute: true });
    at('finn', FN, { ...cheer(t, 2), look: 0.5, mute: true });
  }
  at('ruth', [3.9, 1.8], { ...(l > 0 ? { ...cross('ruth'), smile: 0.5 } : { ...worried, armR: arm2(2.2, 0.3, { point: true }) }), look: -0.4, mute: true });
  cam(S, c, [lerp(3.2, 3.4, k), DECK + 1.8, -2.4], [2.4, DECK + 1.5, 3.0], 52); glowSun(S, c, 0.2);
  finish(S, c, V(2.4, 2, 2)); return GR();
});
cut(S_('a10', -0.1), 'a10: MrBeast — Okay! Is everybody ready? Three, two, one!', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH, { open: 0 });
  const n = t > W_('a10', 'three', 0, -0.1) ? Math.sin((t - W_('a10', 'three')) * 9) : 0;
  const b = at('beast', SP.beast, n ? host(t, { armR: arm2(2.4 + 0.15 * n, 0.2, { point: true }), armL: [-0.4, 0.2] }) : host2(t));
  ring(t, { hands: false, o: { finn: { look: 0.2, brows: 'shock' }, bosun: { look: 0.6 } } });
  at('ruth', [4.15, -0.2], { look: -0.6, smile: 0.4, mute: true }); // cheated a step right so she clears the close-up
  cuB(S, c, b, { d: 3.3, side: -0.5, fov: 32, up: 0.35, dy: -0.45 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a11', -0.15), 'a11: he opened the lid: gold, coins and coins, bars on top, shining in the sun', (W, t, k, c) => {
  const S = deck(W, t), u = U(B.open, B.open + 0.9, t); chest(S, ...CH, { open: 2.05 * E(u) });
  if (u > 0.5) glint(...CH);
  at('beast', SP.beast, { armL: { reach: [-0.05, 0.95] }, armR: [1.2, -0.3], smile: 0.9, brows: 'shock', mute: true });
  cam(S, c, [lerp(2.4, 2.5, k), DECK + 1.5, lerp(2.9, 2.5, E(k))], [2.5, DECK + 0.9, -0.2], 44); glowSun(S, c, 0.25);
  finish(S, c, V(CH[0], 2, CH[1])); return GR({ bloom: 0.2 });
});
cut(W_('a11', 'shining', 0, -0.3), 'a11: the crew, eyes wide', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { hands: false, o: { bosun: { brows: 'shock', wide: 1, mouth: 0.6, round: 1 }, finn: { happyEyes: 1, smile: 1, mouth: 0.5 }, captain: { brows: 'shock', wide: 1 }, ruth: { brows: 'shock', smile: 0.5 } } });
  at('beast', SP.beast, { ...host2(t)(0.2), mute: true });
  WIDE(S, c, k, 4.0, 2.0, 46); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a12', -0.15), 'a12: Haldor — Where did you get all that gold?', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  const h = at('bosun', SP.bosun, { armL: [-0.4, 0.3], armR: arm2(1.3, 0.3, { point: true }), brows: 'shock', look: 0.4 });
  cuA(S, c, h, 0.35, { d: 2.0, fov: 36, dy: -0.15 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a13', -0.1), 'a13: MrBeast — I followed a treasure map! X marked the spot, so I just started digging!', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const dig = t > W_('a13', 'digging', 0, -0.3);
  const b = at('beast', SP.beast, dig ? host(t, { armL: arm2(-0.9 - 0.4 * Math.abs(Math.sin(t * 7)), 0.8), armR: arm2(0.9 + 0.4 * Math.abs(Math.sin(t * 7)), -0.8) }) : host(t, { armL: { reach: [-0.32, 1.25], hold: MAPH } }));
  cuB(S, c, b);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a14', -0.15), "a14: Haldor — There's no such thing. Real pirates never bury their gold. We spend it.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const h = at('bosun', SP.bosun, { ...cross('bosun'), brows: 'angry', smile: 0.3, look: 0.3 });
  cuA(S, c, h, 0.3, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a15', -0.1), 'a15: Haldor was right: pirates spent it, fast, in the next port (he flips a coin)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  const fl = (t * 1.3) % 1, h = at('bosun', SP.bosun, { armR: { reach: [0.25, 1.0 + 0.25 * Math.sin(PI * fl)], hold: COIN }, armL: [-0.3, 0.2], smile: 0.6, brows: 'neutral', look: 0.2, mute: true });
  at('beast', SP.beast, { ...hips('beast'), smile: 0.4, brows: 'worried', look: -0.5, mute: true });
  cam(S, c, [lerp(2.0, 2.2, k), DECK + 1.5, 3.4], [2.1, DECK + 1.1, 0.0], 42); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cutP(S_('a16', -0.1), 'a16: Captain Kidd, 1699: buried on an island near New York; dug up; evidence at his trial', picShot('kidd', (t, k) => ({ k: k * 1.1 })));
cutP(S_('a17', -0.1), 'a17: the treasure map with the big X: Treasure Island, 1883', picShot('tisland', (t, k) => ({ k: k * 1.1 })));
cut(S_('a18', -0.1), "a18: MrBeast — Well, it's on your ship now. So here's the challenge.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  const b = at('beast', SP.beast, host(t, { armL: [-0.5, 0.3] }));
  cuB(S, c, b);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a19', -0.1), 'a19: MrBeast — Everybody puts one hand on the chest. The last pirate with a hand on it keeps all of the gold!', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  at('beast', SP.beast, host2(t));
  ring(t, { hands: false, o: { bosun: { look: 0.6, brows: 'shock' }, finn: { look: 0.6, smile: 0.7 }, captain: { look: -0.7 }, ruth: { look: -0.6 } } });
  WIDE(S, c, k, 4.2, 2.3, 44); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
// the look chain: Crane at Haldor, Haldor at Ruth, Ruth at you
cut(S_('a20', -0.15), 'a20: Captain Crane looked at Haldor', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const cp = at('captain', SP.captain, { ...rest, look: -0.8, brows: 'angry', mute: true });
  cuA(S, c, cp, -0.4, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('a20', 'haldor', 1, -0.15), 'a20: Haldor looked at Ruth', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const h = at('bosun', SP.bosun, { ...rest, look: 0.8, brows: 'angry', mute: true });
  cuA(S, c, h, 0.4, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('a20', 'ruth', 1, -0.15), 'a20: Ruth looked at you', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const r = at('ruth', SP.ruth, { ...rest, look: -0.8, brows: 'angry', smile: 0.2, mute: true });
  cuA(S, c, r, -0.2, { d: 1.9, fov: 34, dy: -0.15 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(B.hands - 0.35, 'a20: four hands came down on the chest, all at once', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { u: U(B.hands, B.hands + 0.3, t), o: { bosun: { brows: 'angry' }, captain: { brows: 'angry' }, finn: { brows: 'angry' }, ruth: { brows: 'angry' } } });
  at('beast', SP.beast, { ...(t > B.hands + 0.3 ? cheer(t) : host2(t)(0.3)), mute: true });
  if (t > B.hands + 0.3) prop('thump', CH[0], DECK + 0.62, CH[1] + 0.4, { u: U(B.hands + 0.3, B.hands + 0.7, t) });
  WIDE(S, c, k, 3.9, 1.9, 44); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('a21', -0.2), 'a21: just one problem: somebody still had to sail the ship (the wheel turning on its own)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.8 }); if (WHEEL) WHEEL.rotation.z = 0.35 * Math.sin(t * 0.9) + 0.4 * k;
  cam(S, c, [lerp(-8.2, -8.5, k), QDECK + 1.7, 1.6], [-11.0, QDECK + 1.0, 0.0], 40); glowSun(S, c, 0.2);
  finish(S, c, V(-11, 4, 0)); return GR();
});
cut(W_('a21', 'somebody', 0, -0.2), 'a21: ... the four at the chest, the empty deck behind them', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.8 }); chest(S, ...CH);
  ring(t, { o: { bosun: { brows: 'worried', look: -0.5 }, captain: { brows: 'worried', look: -0.9 }, finn: { brows: 'worried' }, ruth: { brows: 'worried', look: -0.9 } } });
  at('beast', SP.beast, { ...hips('beast'), smile: 0.6, brows: 'shock', mute: true });
  cam(S, c, [lerp(-3.4, -3.8, k), DECK + 4.2, 4.8], [2.4, DECK + 0.6, 0.4], 44); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1]), 10); return GR();
});

// ===== act 2: the deals
cut(S_('b1', -0.4), 'b1: for the first hour, nobody moved (MrBeast walks round them)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { o: { bosun: { look: 0.0 }, captain: { look: 0.0 }, finn: { lid: 0.3 } } });
  const ph = (t - S_('b1', -0.4)) * 0.35, x = lerp(4.6, 0.4, (Math.sin(ph * PI) + 1) / 2);
  put('beast', x, 2.3, walk(t * 6, { dir: Math.cos(ph * PI) > 0 ? -1 : 1, smile: 0.8, mute: true }));
  WIDE(S, c, k, 4.9, 2.7, 48); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('b2', -0.1), "b2: MrBeast — Haldor! I'll give you a whole roast chicken, right now, if you take your hand off.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const b = put('beast', 0.5, 1.75, host(t, { armR: { reach: [0.36, 1.08], hold: CHICK }, look: 0.5 }));
  at('bosun', SP.bosun, { ...HANDS.bosun, armL: [-0.3, 0.2], look: -0.6, brows: 'worried', mute: true });
  cam(S, c, [lerp(0.9, 1.1, k), DECK + 1.45, 3.6], [1.1, DECK + 1.2, 1.2], 42); glowSun(S, c, 0.2);
  finish(S, c, V(1.2, 2, 1.2)); return GR();
});
cut(S_('b3', -0.1), "b3: Haldor's stomach made a noise like a cannon", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const g = U(B.growl, B.growl + 0.8, t);
  const h = at('bosun', SP.bosun, { ...HANDS.bosun, armL: { reach: [-0.05, 0.72] }, look: -0.2, brows: 'shock', wide: 1, mouth: 0.3, round: 1, mute: true, belly: g > 0 && g < 1 ? 0.04 * Math.sin(g * 40) : 0 });
  if (g > 0 && g < 1) prop('thump', SP.bosun[0], DECK + 0.65, SP.bosun[1] + 0.1, { u: g });
  cuA(S, c, h, 0.25, { d: 2.4, fov: 36, dy: -0.4 });
  finish(S, c, V(SP.bosun[0], 2, SP.bosun[1])); return GR();
});
cutP(S_('b4', -0.1), "b4: on a ship a roast chicken was a dream; salt beef and ship's biscuit; knock out the weevils", picShot('biscuit', (t, k) => ({ k: k * 1.1 })));
cut(S_('b6', -0.15), "b6: Haldor — No chicken for me. I've eaten worse things than biscuits. I'm staying right here.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const h = at('bosun', SP.bosun, { ...HANDS.bosun, armL: [-0.8, 0.6], brows: 'angry', smile: 0.2, look: -0.4 });
  cuA(S, c, h, 0.2, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(SP.bosun[0], 2, SP.bosun[1])); return GR();
});
cut(S_('b7', -0.1), 'b7: MrBeast — Okay, Finn! The best telescope in the whole world, if you let go!', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  at('beast', SP.beast, host(t, { armL: { reach: [-0.5, 1.15], hold: SCOPE }, look: -0.5 }));
  at('finn', SP.finn, { ...HANDS.finn, armL: [-0.2, 0.2], look: 0.6, brows: 'shock', smile: 0.3, mute: true });
  cam(S, c, [lerp(1.8, 2.0, k), DECK + 2.0, 2.6], [2.0, DECK + 1.1, -0.9], 42); glowSun(S, c, 0.2);
  finish(S, c, V(2, 2, -0.8)); return GR();
});
cut(S_('b8', -0.15), "b8: Finn — No thank you. I'm keeping my hand right here on the chest.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const f = at('finn', SP.finn, { ...HANDS.finn, armL: [-0.3, 0.25], brows: 'angry', smile: 0.4, look: -0.3 });
  cu(S, c, f, { d: 1.8, fov: 36, side: -0.2, dy: -0.12 });
  finish(S, c, V(SP.finn[0], 2, SP.finn[1])); return GR();
});
cut(S_('b9', -0.1), "b9: then MrBeast pointed at Haldor's eye patch", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  put('beast', 0.5, 1.75, { ...point(0.25), armL: [-0.3, 0.2], brows: 'shock', smile: 0.3, look: 0.5, mute: true });
  at('bosun', SP.bosun, { ...HANDS.bosun, armL: [-0.3, 0.2], look: -0.5, brows: 'neutral', mute: true });
  cam(S, c, [lerp(0.9, 1.1, k), DECK + 1.5, 3.6], [1.1, DECK + 1.3, 1.2], 40); glowSun(S, c, 0.2);
  finish(S, c, V(1.2, 2, 1.2)); return GR();
});
cut(S_('b10', -0.1), 'b10: MrBeast — Wait, what happened to your eye?', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const b = put('beast', 0.5, 1.75, host(t, { armR: arm2(1.6, 0.1, { point: true }), brows: 'worried', smile: 0.2, look: 0.5 }));
  cu(S, c, b, { d: 2.0, fov: 34, side: 0.3, dy: -0.12 });
  finish(S, c, V(0.8, 2, 1.6)); return GR();
});
cut(S_('b11', -0.15), 'b11: Haldor — Lost it in a fight. The crew paid me a hundred pieces of eight for it.', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const h = at('bosun', SP.bosun, { ...HANDS.bosun, armL: t > W_('b11', 'paid', 0, -0.2) ? { reach: [-0.42, 1.12], hold: COIN } : { reach: [-0.12, 1.42] }, brows: 'neutral', smile: 0.5, look: -0.2 });
  cuA(S, c, h, 0.25, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(SP.bosun[0], 2, SP.bosun[1])); return GR();
});
cutP(S_('b12', -0.1), 'b12-13: pirate articles: paid if you got hurt; 1678: 600 / 500 / 100 pieces of eight', picShot('articles', (t, k) => ({ k: k * 1.05 })));
cutP(S_('b14', -0.1), 'b14: a piece of eight: a Spanish silver dollar, cut into eight bits', picShot('eight', (t, k) => ({ k: k * 1.1 })));
cut(S_('b15', -0.1), "b15: MrBeast — Pirates had insurance? That's actually amazing!", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  const b = at('beast', SP.beast, host2(t, { brows: 'shock', smile: 0.95 }));
  cuB(S, c, b);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('b16', -0.1), 'b16: some did, hundreds of years before most workers (the group; Haldor proud)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { o: { bosun: { smile: 0.6, look: 0.6 }, finn: { smile: 0.6, look: 0.5 } } });
  at('beast', SP.beast, { ...hips('beast'), smile: 0.8, brows: 'shock', headY: -0.02 * Math.abs(Math.sin(t * 5)), mute: true });
  WIDE(S, c, k, 4.4, 2.4, 44); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
// six hours later: everybody tired but MrBeast; Haldor's arm asleep; nobody steering, so the Kestrel goes round in circles
cut(S_('b16b', -0.1), 'b16b: by the afternoon, six hours of holding on (from the bow: everybody tired, MrBeast still fresh)', (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH); glint(...CH);
  ring(t, { o: { bosun: { brows: 'worried', lid: 0.4, look: 0 }, captain: { brows: 'worried', lid: 0.35 }, finn: { brows: 'worried', lid: 0.5, headY: -0.02 }, ruth: { brows: 'worried', lid: 0.35 } } });
  put('beast', lerp(4.75, 4.05, k), -1.25, walk(t * 7, { dir: -1, smile: 0.85, brows: 'neutral', mute: true }));   // MrBeast, not tired at all, pacing past them
  cam(S, c, [lerp(5.6, 5.4, k), DECK + 3.3, 4.3], [2.5, DECK + 0.7, 0.1], 40); glowSun(S, c, 0.2);   // high, from the bow quarter: them worn out, him fresh
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('b16b', "haldor's", 0, -0.15), "b16b: Haldor's arm had gone to sleep (he rubs it with his free hand)", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...CH);
  const h = at('bosun', SP.bosun, { ...HANDS.bosun, armL: { reach: [0.34 + 0.04 * Math.sin(t * 10), 1.02 + 0.05 * Math.sin(t * 10)] }, brows: 'worried', smile: 0.05, mouth: 0.2, round: 0.7, look: 0.3, mute: true });
  cuA(S, c, h, 0.25, { d: 2.2, fov: 36, dy: -0.25 });
  finish(S, c, V(SP.bosun[0], 2, SP.bosun[1])); return GR();
});
cut(W_('b16b', 'with', 0, -0.15), 'b16b: nobody at the wheel: the Kestrel sailing in big, slow circles (the wheel hard over, the sky turning)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.8, heading: 0.35 * k }); if (WHEEL) WHEEL.rotation.z = 0.9 + 0.6 * k;
  cam(S, c, [lerp(-8.0, -8.3, k), QDECK + 1.8, -1.5], [-11.2, QDECK + 1.0, 0.0], 40); glowSun(S, c, 0.2);
  finish(S, c, V(-11, 4, 0)); return GR();
});
cut(S_('b17', -0.2), 'b17: and then the sky went dark (everybody looks up)', (W, t, k, c) => {
  const u = U(B.dark - 0.3, B.dark + 1.6, t), S = deck(W, t, { atmo: mixA(A14.day, A14.squall, E(u)), tint: [lerp(1, TSQ[0], u), lerp(1, TSQ[1], u), lerp(1, TSQ[2], u)], wind: lerp(0.7, 1, u) });
  chest(S, ...CH); const up = u > 0.1 ? 0.6 : 0;
  ring(t, { o: { bosun: { headY: 0.03 * up, brows: up ? 'worried' : 'neutral' }, captain: { headY: 0.03 * up, brows: up ? 'worried' : 'neutral' }, finn: { headY: 0.03 * up, brows: up ? 'worried' : 'neutral' }, ruth: { headY: 0.03 * up, brows: up ? 'worried' : 'neutral' } } });
  at('beast', SP.beast, { ...worried, mute: true });
  WIDE(S, c, k, 4.4, 2.4, 44);
  finish(S, c, V(CH[0], 2, CH[1])); return u < 0.5 ? GR() : SQG();
});
cut(S_('b18', -0.1), 'b18: a squall: a sudden hard wind coming fast across the water at the Kestrel, all sails up', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.02 });
  prop('cloud', lerp(-30, -20, k), -1, -95, { t, raw: true, opacity: 1 });
  camW(c, [lerp(26, 22, k), lerp(5, 4.6, k), 30], [-6, 7, -30], 52);
  finish(S, c, null); return SQG();
});
cut(S_('b19', -0.1), 'b19: and four pirates who were not allowed to let go of a chest', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.03 }); chest(S, ...CH);
  ring(t, { o: { bosun: { brows: 'worried', look: -0.6 }, captain: { brows: 'worried', look: -0.9 }, finn: { brows: 'worried', wide: 1 }, ruth: { brows: 'worried', look: -0.9 } } });
  cam(S, c, [lerp(2.6, 2.6, k), DECK + lerp(1.4, 1.2, k), lerp(4.3, 3.7, E(k))], [2.6, DECK + 1.0, 0.6], 40); rainOn(S, c, 0.45);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});

// ===== act 3: the squall
cut(S_('c1', -0.4), 'c1: too much sail in a squall can push a ship over (wide, heeling)', (W, t, k, c) => {
  const S = squall(W, t, { heel: lerp(0.04, 0.1, k) });
  prop('cloud', 40, -1, -90, { t, raw: true });
  camW(c, [lerp(-24, -21, k), 4.5, 26], [0, 4, 0], 46); rainOn(S, c, 0.6);
  finish(S, c, null); return SQG();
});
cut(W_('c1', 'somebody', 0, -0.2), 'c1: somebody had to take in the sails. Now.', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }); chest(S, ...CH);
  ring(t, { o: { captain: { look: -0.5, brows: 'angry' }, ruth: { look: -0.6, brows: 'worried' }, bosun: { brows: 'worried' }, finn: { brows: 'worried' } } });
  cam(S, c, [lerp(3.4, 3.2, k), DECK + 1.6, 3.4], [3.3, DECK + 1.3, 0.4], 40); rainOn(S, c, 0.5);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});
cut(S_('c2', -0.1), 'c2: Crane looked at the chest; then at the sails; and he took his hand off', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }); chest(S, ...CH);
  const off = U(B.crane, B.crane + 0.4, t), lookUp = t > W_('c2', 'sails', 0, -0.4);
  const cp = at('captain', SP.captain, { armL: off > 0 ? { reach: [-0.42 + 0.1 * off, 0.74 + 0.5 * E(off)] } : HANDS.captain.armL, armR: [0.3, -0.2], look: -0.4, headY: lookUp ? 0.03 : -0.02, brows: off > 0 ? 'angry' : 'worried', mute: true });
  cuA(S, c, cp, -0.35, { d: 2.3, fov: 36, dy: -0.3 }); rainOn(S, c, 0.45);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});
cut(S_('c3', -0.1), 'c3: MrBeast — The captain is out! He just walked away from all that gold!', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }); chest(S, ...CH);
  const b = at('beast', SP.beast, host2(t, { brows: 'shock', smile: 0.7 }));
  put('captain', lerp(4.3, 1.2, U(S_('c3'), END('c3'), t)), -2.6, walk(t * 7, { dir: -1, mute: true, brows: 'angry' }));
  cuB(S, c, b, { fov: 38 }); rainOn(S, c, 0.45);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});
cutP(S_('c4', -0.1), 'c4-5: pirate crews voted for their captain; 1718: Vane voted out, left with a little boat', picShot('vane', (t, k) => ({ k })));
cut(S_('c6', -0.15), 'c6: a captain who saves the ship keeps his job: Crane took the wheel', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }); if (WHEEL) WHEEL.rotation.z = 0.5 * Math.sin(t * 0.8);
  const w = WHEEL ? WHEEL.rotation.z : 0;
  put('captain', WHEEL_AT[0], WHEEL_AT[1] + 0.02, { armL: { reach: [-0.32 - 0.05 * w, 1.15 + 0.08 * w] }, armR: { reach: [0.32 - 0.05 * w, 1.15 - 0.08 * w] }, brows: 'angry', smile: 0.2, look: 0, mute: true }, QDECK);
  cam(S, c, [lerp(-9.2, -9.4, k), QDECK + 2.0, 1.0], [-11.7, QDECK + 1.2, 0.0], 40); rainOn(S, c, 0.5);
  finish(S, c, V(-11, 4, 0)); return SQG();
});
cut(S_('c7', -0.1), 'c7: Ruth let go too, and ran up the rigging to tie down the sails', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }), u = U(B.ruth + 0.4, END('c7', 0.6), t);
  if (u <= 0) { chest(S, ...CH); at('ruth', SP.ruth, { armL: { reach: [-0.17, 0.74 + 0.6 * U(B.ruth, B.ruth + 0.4, t)] }, armR: [0.3, -0.2], brows: 'angry', look: -0.3, mute: true });
    cam(S, c, [3.4, DECK + 1.6, 2.6], [3.2, DECK + 1.1, -0.35], 40); }
  else { const fa = S.ship.shroud(1, 0.05 + 0.3 * E(u), 0.5); put('ruth', fa.x, fa.z + 0.18, climb(t, 0, { mute: true, brows: 'angry', look: 0.3 }), fa.y - 1.1);
    cam(S, c, [lerp(-1.6, -1.3, k), lerp(DECK + 1.9, DECK + 3.2, E(u)), 7.6], [fa.x, fa.y - 0.2, fa.z], 40); }
  rainOn(S, c, 0.5);
  finish(S, c, V(0.6, 3, 3)); return SQG();
});
cut(S_('c7b', -0.1), 'c7b: reefing: Ruth up at the sail, rolling it up and tying it down', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.08 }), fa = S.ship.shroud(1, 0.35, 0.5), s = Math.sin(t * 6);
  put('ruth', fa.x, fa.z + 0.18, { armL: { reach: [0.22 + 0.05 * s, 1.0 + 0.05 * s] }, armR: { reach: [0.44 - 0.04 * s, 1.08 - 0.05 * s] }, legL: [-0.1, -0.5], legR: [0.1, -0.75], brows: 'angry', look: 0.3, headY: 0.03, mute: true }, fa.y - 1.1);
  cam(S, c, [fa.x + lerp(-1.0, -0.8, k), fa.y - 0.4, fa.z + 3.3], [fa.x, fa.y + 0.55, fa.z], 42); rainOn(S, c, 0.5);
  finish(S, c, V(0.6, 3, 3)); return SQG();
});
cut(S_('c8', -0.1), "c8: MrBeast — Two pirates are out! Only two left! It's Haldor and Finn!", (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.09 }); chest(S, ...CH);
  const b = at('beast', SP.beast, host(t, { armR: arm2(2.4, 0.2), armL: arm2(-2.4, -0.2), brows: 'shock' }));
  cuB(S, c, b, { fov: 36 }); rainOn(S, c, 0.45);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});
cut(S_('c9', -0.1), 'c9: the rain came down; the ship leaned over; the chest began to slide', (W, t, k, c) => {
  const lean = U(B.lean, B.lean + 1.2, t), S = squall(W, t, { heel: lerp(0.06, 0.16, E(lean)) });
  const s = U(B.slide, B.slide + 2.0, t) * 0.12;
  const x = lerp(CH[0], RS[0], s), z = lerp(CH[1], RS[1], s); chest(S, x, z, { open: 0 });
  at('bosun', SP.bosun, { ...HANDS.bosun, armL: { reach: [0.32, 0.7] }, brows: 'shock', wide: 1, mute: true }, x - CH[0], z - CH[1]);
  at('finn', SP.finn, { ...HANDS.finn, armL: { reach: [-0.05, 0.82] }, brows: 'shock', wide: 1, mute: true }, x - CH[0], z - CH[1]);
  cam(S, c, [2.5, DECK + 2.5, 4.4], [2.4, DECK + 0.45, 0.9], 48); rainOn(S, c, 0.6);
  finish(S, c, V(CH[0], 2, CH[1])); return SQG();
});
cut(S_('c10', -0.15), "c10: Haldor — Hold on tight, lad! Don't you let go, whatever happens!", (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.15 }), s = 0.12 + 0.1 * U(S_('c10'), END('c10'), t);
  const x = lerp(CH[0], RS[0], s), z = lerp(CH[1], RS[1], s); chest(S, x, z, { open: 0 });
  const h = at('bosun', SP.bosun, { ...HANDS.bosun, armL: { reach: [0.3, 0.68] }, brows: 'angry', lean: -0.08, look: 0.5 }, x - CH[0], z - CH[1]);
  cuA(S, c, h, 0.3, { d: 2.0, fov: 36, dy: -0.15 }); rainOn(S, c, 0.45);
  finish(S, c, V(x, 2, z)); return SQG();
});
cut(S_('c11', -0.15), "c11: Finn — I'm not letting go. Not for a chicken, and not for a storm.", (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.15 }), s = 0.22 + 0.08 * U(S_('c11'), END('c11'), t);
  const x = lerp(CH[0], RS[0], s), z = lerp(CH[1], RS[1], s); chest(S, x, z, { open: 0 });
  const f = at('finn', SP.finn, { ...HANDS.finn, armL: { reach: [-0.05, 0.82] }, brows: 'angry', smile: 0.2, look: -0.2 }, x - CH[0], z - CH[1]);
  cu(S, c, f, { d: 1.8, fov: 36, side: -0.25, dy: -0.12 }); rainOn(S, c, 0.45);
  finish(S, c, V(x, 2, z)); return SQG();
});
// the slide, seen from the bow (screen right is -z): the chest and the two of them go right to left, up to the rail
cut(S_('c12', -0.15), 'c12: the chest slid across the wet deck with you and Haldor behind it, right up to the rail', (W, t, k, c) => {
  const S = squall(W, t, { heel: 0.15 }), s = lerp(0.3, 1, E(U(S_('c12', -0.15), B.stop, t)));
  const x = lerp(CH[0], RS[0], s), z = lerp(CH[1], RS[1], s), go = t < B.stop;
  chest(S, x, z, { open: 0, tilt: go ? 0.03 * Math.sin(t * 13) : 0 });
  put('bosun', x - 0.32, z - 0.95, go ? sliding(t, -1) : { ...sliding(t, -1), lean: 0, bob: 0, legL: [0.2, -0.1], legR: [-0.1, -0.1], wide: 0, brows: 'worried', mouth: 0.2 }, DECK);
  put('finn', x + 0.34, z - 0.62, go ? sliding(t + 0.4, -1) : { ...sliding(t, -1), lean: 0, bob: 0, legL: [0.2, -0.1], legR: [-0.1, -0.1], wide: 0, brows: 'worried', mouth: 0.2 }, DECK);
  if (go) prop('slide', x, DECK, z - 0.6, { t });
  else prop('thump', x, DECK, z - 0.4, { u: U(B.stop, B.stop + 0.4, t) });
  cam(S, c, [6.4, DECK + 1.8, lerp(1.6, 1.8, k)], [2.0, DECK + 0.6, 2.0], 48); rainOn(S, c, 0.6); // still: the chest crosses the frame to the rail
  finish(S, c, V(x, 2, z)); return SQG();
});
cut(S_('c13', -0.15), 'c13: then the squall was gone, as fast as it came; sunshine again', (W, t, k, c) => {
  const u = U(B.calm, B.calm + 2.4, t), S = deck(W, t, { atmo: mixA(A14.squall, A14.day, E(u)), tint: [lerp(TSQ[0], 1, u), lerp(TSQ[1], 1, u), lerp(TSQ[2], 1, u)], heel: lerp(0.06, 0, E(u)), roll: lerp(1, 0.3, u), wind: lerp(1, 0.6, u) });
  chest(S, ...RS, { open: 0 });
  at('bosun', RP.bosun, { ...RHANDS.bosun, armR: [0.3, -0.2], look: 0.2, brows: u > 0.5 ? 'neutral' : 'worried', mute: true });
  at('finn', RP.finn, { ...RHANDS.finn, armL: [-0.3, 0.2], look: -0.2, brows: u > 0.5 ? 'neutral' : 'worried', smile: 0.4 * u, mute: true });
  if (u < 0.6) rainOn(S, c, 0.5 * (1 - u / 0.6));
  cam(S, c, [lerp(1.7, 2.2, k), DECK + 1.7, -0.6], [2.0, DECK + 0.8, 3.0], 46); glowSun(S, c, 0.2 * u);
  finish(S, c, V(RS[0], 2, RS[1])); return u > 0.5 ? GR() : SQG();
});
cut(S_('c14', -0.1), "c14: MrBeast — That was insane! You two are still in! Okay. Now I'm making it harder.", (W, t, k, c) => {
  const S = deck(W, t); chest(S, ...RS, { open: 0 });
  const hard = t > W_('c14', 'okay', 0, -0.2);
  const b = at('beast', RP.beast, hard ? host(t, { brows: 'angry', smile: 0.6, look: -0.4 }) : host2(t, { look: -0.4 }));
  cuA(S, c, b, PI + 0.25, { d: 2.2, fov: 36, dy: -0.15 });
  finish(S, c, V(RP.beast[0], 2, RP.beast[1])); return GR();
});
cut(S_('c15', -0.2), 'c15: and that night, he made his biggest offer yet (sunset into night)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: k < 0.5 ? A.sunset : A.night, tint: k < 0.5 ? [1.05, 0.85, 0.75] : TNIGHT, lamp: k < 0.5 ? 0 : 1 });
  camW(c, [lerp(-20, -18, k), 5, lerp(-20, -18, k)], [2, 3, 0], 44);
  finish(S, c, null); return k < 0.5 ? GOLDG() : NG();
});

// ===== act 4: the last hand (night)
cut(S_('d1', -0.4), 'd1: late; the stars out; you and Haldor still standing at the chest, very tired', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  at('bosun', RP.bosun, { ...RHANDS.bosun, armR: [0.3, -0.2], lid: 0.35, look: 0.1, mute: true });
  at('finn', RP.finn, { ...RHANDS.finn, armL: [-0.3, 0.2], lid: 0.55 + 0.3 * Math.max(0, Math.sin(t * 1.3)), look: 0, mute: true, headY: -0.02 });
  cam(S, c, [lerp(1.8, 2.2, k), DECK + 1.8, -0.7], [2.0, DECK + 0.9, 3.0], 46);
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
// MrBeast's plan: a big soft pillow, put down on the deck right next to you
cut(S_('d1b', -0.1), 'd1b: MrBeast had a plan: a big, soft pillow (he puts it down)', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const u = E(U(W_('d1b', 'put', 0, 0), W_('d1b', 'deck', 0, 0.2), t)), y = 1.02 - 0.42 * u;
  const b = at('beast', RP.beast, { armL: { reach: [-0.33, y], hold: PILLOW }, armR: { reach: [0.33, y + 0.03 * Math.abs(Math.sin(t * 6)) * (1 - u)] }, lean: 0.12 * u, smile: 0.8, brows: 'neutral', look: -0.4, mute: true });
  cuA(S, c, b, PI + 0.3, { d: 2.6, fov: 40, dy: -0.45 });
  finish(S, c, V(RP.beast[0], 2, RP.beast[1])); return NG();
});
cut(B.pillow, 'd1b: right next to you, just in case you wanted a little nap (Finn looks down at it, eyes heavy)', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  at('finn', RP.finn, { ...RHANDS.finn, armL: [-0.3, 0.2], lid: 0.55 + 0.3 * Math.max(0, Math.sin(t * 1.4)), look: -0.5, headY: -0.03, brows: 'neutral', smile: 0.15, mute: true });
  cam(S, c, [lerp(3.25, 3.4, k), DECK + 1.45, 0.9], [3.35, DECK + 0.78, 2.8], 42);
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d2', -0.1), "d2: MrBeast — Haldor, I'll give you a ship. A brand new ship, all yours, if you let go.", (W, t, k, c) => {
  const S = night(W, t, { merchant: { dx: 6, dz: 46, h: 0.4 } }); chest(S, ...RS, { open: 0 });
  const pt = t > W_('d2', 'ship', 0, -0.2);
  const b = at('beast', RP.beast, host(t, pt ? { armR: arm2(1.7, 0.1, { point: true }), look: 0.4 } : { look: -0.5 }));
  cuA(S, c, b, PI + 0.35, { d: 2.4, fov: 38, dy: -0.15 });
  finish(S, c, V(RP.beast[0], 2, RP.beast[1])); return NG();
});
cut(S_('d3', -0.1), 'd3: a ship of his own: Haldor had wanted one his whole life (the ship out there in the moonlight)', (W, t, k, c) => {
  const S = night(W, t, { merchant: { dx: 6, dz: 46, h: 0.4 } }); chest(S, ...RS, { open: 0 });
  at('bosun', RP.bosun, { ...RHANDS.bosun, armR: [0.3, -0.2], look: 0.0, smile: 0.4, brows: 'worried', mute: true });
  cam(S, c, [lerp(1.6, 1.4, k), DECK + 1.9, 0.6], [6, DECK + 0.9, 46], 44);
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d4', -0.1), 'd4: he looked at the gold; then at you; you were shivering, your eyes kept closing', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const atYou = t > W_('d4', 'you', 0, -0.2);
  at('bosun', RP.bosun, { ...RHANDS.bosun, armR: [0.3, -0.2], look: atYou ? -0.7 : 0, headY: atYou ? 0 : -0.03, brows: 'worried', mute: true });
  const f = at('finn', RP.finn, { ...RHANDS.finn, ...shiver(t), lid: 0.5 + 0.45 * Math.max(0, Math.sin(t * 1.6)), brows: 'worried', mute: true });
  if (!atYou) cam(S, c, [lerp(0.9, 1.1, k), DECK + 1.6, 0.4], [1.0, DECK + 1.1, 3.0], 40);
  else cuA(S, c, f, PI - 0.2, { d: 1.9, fov: 36, dy: -0.12 });
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d5', -0.15), 'd5: Haldor — Keep your ship. But I\'ll take my hand off. The lad has earned it.', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const h = at('bosun', RP.bosun, { ...RHANDS.bosun, armR: [0.3, -0.2], look: -0.4, smile: 0.5, brows: 'neutral' });
  cuA(S, c, h, PI + 0.3, { d: 2.0, fov: 34, dy: -0.15 });
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d6', -0.2), 'd6: and he let go (the hand lifts off the chest)', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const off = U(B.letgo, B.letgo + 0.6, t);
  at('bosun', RP.bosun, { armL: { reach: [-0.42 + 0.2 * E(off), 0.72 + 0.25 * E(off)] }, armR: [0.3, -0.2], look: -0.5, smile: 0.5, mute: true });
  at('finn', RP.finn, { ...RHANDS.finn, armL: [-0.3, 0.2], lid: 0.2, look: 0.6, brows: off > 0.5 ? 'shock' : 'worried', mute: true });
  cam(S, c, [lerp(1.9, 2.0, k), DECK + 1.5, 0.4], [2.0, DECK + 0.75, 3.1], 44);
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d7', -0.1), 'd7: MrBeast — Finn wins! Finn, all of this gold is yours! What are you going to do with it?', (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const q = t > W_('d7', 'what', 0, -0.2);
  const b = at('beast', RP.beast, q ? host(t, { armR: arm2(1.4, 0.4), look: -0.6 }) : (g) => ({ ...cheer(t), mouth: undefined }));
  cuA(S, c, b, PI + 0.25, { d: 2.4, fov: 38, dy: -0.15 });
  finish(S, c, V(RP.beast[0], 2, RP.beast[1])); return NG();
});
cut(S_('d8', -0.15), "d8: and here's the twist: you didn't keep it", (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const f = at('finn', RP.finn, { armR: [0.3, -0.2], armL: [-0.3, 0.2], smile: 0.6, look: 0.1, mute: true });
  cuA(S, c, f, PI - 0.15, { d: lerp(2.2, 1.8, E(k)), fov: 36, dy: -0.12 });
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d9', -0.15), "d9: Finn — It goes to the whole crew. That's the pirate code. Everybody gets a share.", (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const f = at('finn', RP.finn, { armR: arm2(1.3, 0.4), armL: [-0.3, 0.2], smile: 0.7, look: 0.2 });
  cuA(S, c, f, PI - 0.15, { d: 1.8, fov: 36, dy: -0.12 });
  finish(S, c, V(RS[0], 2, RS[1])); return NG();
});
cut(S_('d10', -0.1), "d10: MrBeast — Wait, you're giving it all away? That's the best thing I've ever seen!", (W, t, k, c) => {
  const S = night(W, t); chest(S, ...RS, { open: 0 });
  const b = at('beast', RP.beast, host(t, { armL: arm2(-2.6, 0.3), armR: arm2(2.6, -0.3), brows: 'shock', smile: 0.9, look: -0.5 }));
  cuA(S, c, b, PI + 0.25, { d: 2.4, fov: 38, dy: -0.12 });
  finish(S, c, V(RP.beast[0], 2, RP.beast[1])); return NG();
});
cutP(S_('d11', -0.1), "d11-13: the real pirate code: shares (sailor 1, bosun 1.5, captain 2); Bartholomew Roberts' rules; merchant ships vs pirate ships", picShot('shares', (t, k) => ({ k, roberts: t > S_('d12b', -0.1) })));
// the next morning: the share-out
cut(S_('d14', -0.1), 'd14: MrBeast — Then let\'s do it the pirate way! Captain, you get two shares! (the next morning)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A14.morn }); chest(S, ...CH); glint(...CH);
  const b = at('beast', SP.beast, t > W_('d14', 'captain', 0, -0.2) ? host(t, { armR: { reach: [0.55, 1.15], hold: COIN }, look: 0.5 }) : host2(t));
  at('captain', [3.4, -1.25], { armL: { reach: [-0.4, 1.1] }, armR: [0.3, -0.2], smile: 0.7, look: -0.5, mute: true });
  cuB(S, c, b, { fov: 40, side: 0.6 });
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(S_('d15', -0.15), 'd15: the gold shared out, coin by coin, the pirate way', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A14.morn }); chest(S, ...CH); glint(...CH);
  S.spill.visible = true; S.spill.position.set(CH[0], DECK, CH[1] + 1.0);
  const sh = U(B.share, B.share + 3.5, t);
  at('beast', SP.beast, { armR: { reach: [0.4, 0.95 + 0.12 * Math.abs(Math.sin(t * 5))], hold: COIN }, armL: [-0.4, 0.2], smile: 0.9, brows: 'shock', mute: true });
  for (const [id, kk] of [['bosun', 0], ['captain', 1], ['finn', 2], ['ruth', 3]]) at(id, SP[id], { armR: arm2(2.2 + 0.2 * Math.sin(t * 6 + kk), 0.2, { hold: sh > kk / 4 ? COIN : null }), armL: [-0.3, 0.2], smile: 0.8, happyEyes: sh > kk / 4 ? 1 : 0, mute: true });
  WIDE(S, c, k, 4.4, 2.3, 46); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});
cut(W_('d15', 'gold', 1, -0.2), 'd15: gold is more fun when you give it away (MrBeast and Finn cheer)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A14.morn }); chest(S, ...CH); glint(...CH);
  const b = at('beast', SP.beast, { ...cheer(t), mute: true });
  at('finn', SP.finn, { ...cheer(t, 1), mute: true }); at('bosun', SP.bosun, { ...cheer(t, 2), mute: true });
  cam(S, c, [lerp(2.4, 2.6, k), DECK + 1.6, 4.0], [2.4, DECK + 1.3, 0.2], 44); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1])); return GR();
});

// ===== the true part (golden evening)
cut(S_('e1', -0.4), 'e1: pirates were thieves; on their own ships, strangely fair (the Kestrel at golden hour)', (W, t, k, c) => {
  const S = golden(W, t);
  camW(c, [lerp(22, 19, k), 4.5, lerp(-24, -21, k)], [0, 3.5, 0], 44); glowSun(S, c, 0.4);
  finish(S, c, null); return GOLDG();
});
cutP(S_('e2', -0.1), 'e2: Blackbeard at Charleston, 1718: he asked for a chest of medicine; he got it, and let the hostages go', picShot('charleston', (t, k) => ({ k: k * 1.1, free: U(S_('e2b', -0.1), END('e2b'), t) })));
cut(S_('e3', -0.1), "e3: sometimes the best treasure isn't gold at all (Finn and Haldor at the rail)", (W, t, k, c) => {
  const S = golden(W, t);
  at('finn', [5.4, -3.0], { ...rest, smile: 0.6, look: 0.2, mute: true }); at('bosun', [6.3, -2.85], { ...cross('bosun'), smile: 0.5, look: -0.4, mute: true });
  cam(S, c, [lerp(5.9, 6.0, k), DECK + 1.5, lerp(0.6, 0.2, k)], [5.85, DECK + 1.2, -3.0], 40); glowSun(S, c, 0.3);
  finish(S, c, V(5.9, 2, -3)); return GOLDG();
});
cut(S_('e4', -0.1), 'e4: so what would you have done? Tell me in the comments (the crew waves)', (W, t, k, c) => {
  const S = golden(W, t);
  for (const [id, x, z, kk] of [['ruth', 1.5, 1.2, 3], ['captain', 2.3, 0.8, 0], ['finn', 3.1, 1.25, 2], ['bosun', 3.95, 0.85, 1]])
    put(id, x, z, { armR: arm2(2.5, 0.3 + 0.4 * Math.sin(t * 7 + kk)), armL: [-0.3, 0.2], smile: 0.8, look: 0, mute: true });
  cam(S, c, [lerp(2.6, 2.7, k), DECK + 1.6, 3.7], [2.7, DECK + 1.1, 0.9], 50); glowSun(S, c, 0.3);
  finish(S, c, V(2.7, 2, 1)); return GOLDG();
});
cut(S_('e5', -0.15), "e5: MrBeast — And I'll see you next time, pirates! (rowing away in his boat)", (W, t, k, c) => {
  const S = golden(W, t), u = U(S_('e5', -0.15), END('e5', 2.5), t); boatAt(S, BOAT.x + lerp(0, 1.5, u), lerp(6.2, 8.0, u), t, { chest: false });
  const b = inBoat(S, 'beast', -1.4, 0.05, { armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9)), armL: [-0.3, 0.2], smile: 0.95, brows: 'shock', look: 0 });
  const p = b.group.position;
  camW(c, [p.x + 0.4, p.y + 1.85, p.z + 2.6], [p.x, p.y + 1.3, p.z], 40); glowSun(S, c, 0.3);
  finish(S, c, null); return GOLDG();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title in the video)
export function overlay() { return []; }

// ------------------------------------------------------------------ the thumbnail (film/thumb14.html, ep14/thumb.js)
// MrBeast huge on the right with both arms out over the open chest of gold, shouting; Haldor and Finn behind, hands on
// the chest, amazed. The sky fills the top left for the words. v: framing variants.
export function thumbBeast(W, c, v = 'a') {
  // MrBeast big on the right behind the open chest of gold, Haldor and Finn shocked on the left (under the words)
  const t = 1.3, S = deck(W, t, { wind: 0.5 });
  for (const g of S.ship.guns || []) g.visible = false;
  chest(S, ...CH); glint(...CH, { t: 0.4 });
  const P = {
    a: { cam: [2.5, 1.25, 3.1], at: [2.2, 1.25, 0], fov: 42, beast: [3.15, -0.15], bosun: [1.05, -0.3], finn: [1.7, -1.0] },
    b: { cam: [2.7, 1.3, 2.4], at: [2.35, 1.3, 0], fov: 40, beast: [3.1, -0.1], bosun: [1.35, 0.05], finn: null },
    c: { cam: [2.6, 0.85, 2.6], at: [2.3, 1.35, 0], fov: 44, beast: [3.1, -0.1], bosun: [1.3, -0.2], finn: [1.85, -0.75] },
    e: { cam: [2.6, 0.9, 2.65], at: [2.3, 1.47, 0], fov: 45, beast: [3.1, -0.1], bosun: [1.3, -0.2], finn: [1.85, -0.75] },
    d: { cam: [2.6, 0.95, 2.6], at: [2.3, 1.62, 0], fov: 46, beast: [3.1, -0.1], bosun: [1.3, -0.2], finn: [1.85, -0.75] },
  }[v] || {};
  at('beast', P.beast, { armL: [-1.2, -0.35], armR: [1.2, 0.35], shout: 1, smile: 0.95, mouth: 1, round: 0.6, brows: 'shock', wide: 1, look: 0, mute: true });
  at('bosun', P.bosun, { armL: [-0.9, 0.5], armR: [0.9, 0.5], brows: 'shock', wide: 1, mouth: 0.9, round: 1, look: 0.5, mute: true });
  if (P.finn) at('finn', P.finn, { armL: [-2.4, 0.3], armR: [2.4, 0.3], happyEyes: 1, smile: 1, mouth: 0.8, look: 0.4, mute: true });
  cam(S, c, [P.cam[0], DECK + P.cam[1], P.cam[2]], [P.at[0], DECK + P.at[1], P.at[2]], P.fov); glowSun(S, c, 0.2);
  finish(S, c, V(CH[0], 2, CH[1]), 12);
  return GR({ exposure: 1.08, sat: 1.32, contrast: 1.08, vignette: 0.12 });
}
