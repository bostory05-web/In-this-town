// LOST LEGENDS — Episode 015: SHIP'S CAT ("What if a cat took over our pirate ship?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep15_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship and in the Ep7 berth deck and cabin. The cat is
// a flat drawing too (cat.js): a calico, white with big orange and black patches, six toes on each front paw. The three
// speakers (Bosun Haldor, Captain Crane and Finn) are on screen, mouths on their own voice, when they talk; Ruth and the
// cat never speak (the cat's meows and purrs are sounds).
// Night below (the food store in the dark, the glowing eyes, Haldor's lantern), a sunny day on deck (the chase, the
// rigging, the rat), the storm (black sky, rain, the big wave, the cat in the sea), dawn and the next port, the cabin
// (the chair, the hat under the bed, the kittens), golden evening for the true part. The facts are drawn pictures ('pic'
// set). Cold open on the glowing eyes with the narrator speaking; no title words in the video.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, QDECK, WATERLINE, HATCHX } from '../ep7/ship.js';
import { A, G, sea, camS, shade, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard } from '../toonprops.js';
import { rain, squallCloud } from '../ep14/draw.js';
import { cat, rats, hatNest, flour, bones, catHeld, fishOnString } from './cat.js';
import { sacks, fishBarrel, bait, ratRow, wave, coast, picture, lanternHeld, ropeEnd, fishHeld } from './draw.js';
import { buildCatSea, buildCatInside, flatCard, BED, CABIN, LADDER } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05, in: 0.02 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));

// ------------------------------------------------------------------ light
const SEA = { deep: [0.0, 0.11, 0.18], sss: [0.02, 0.27, 0.32] };
const A15 = {
  day: { ...A.day, ...SEA, amp: 0.04, cloudCover: 0.15 },
  // the storm: a black sky, rain, a rough sea
  storm: { ...A.day, zenith: [0.06, 0.07, 0.1], horizon: [0.17, 0.19, 0.24], fog: [0.15, 0.17, 0.21], fogDensity: 0.016,
    sunColor: [0.3, 0.32, 0.36], sunSize: 3, cloud: [0.12, 0.13, 0.16], cloudCover: 1.0, horizonFog: 0.9, amp: 0.15,
    light: [0.62, 0.68, 0.82], lightIntensity: 1.15, sky: [0.32, 0.36, 0.44], ground: [0.18, 0.18, 0.2], hemi: 1.05,
    deep: [0.01, 0.03, 0.05], sss: [0.02, 0.05, 0.06] },
  dawn: { ...A.dawn, amp: 0.05 },
  gold: { ...A.golden, amp: 0.04 },
};
function mixA(a, b, u) {
  const o = {}; for (const k of Object.keys(a)) { const p = a[k], q = b[k] ?? p; o[k] = Array.isArray(p) ? p.map((v, i) => lerp(v, q[i], u)) : typeof p === 'number' ? lerp(p, q, u) : p; }
  return o;
}
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const STG = (extra = {}) => GR({ exposure: 1.2, sat: 0.85, contrast: 1.1, bloom: 0.16, thresh: 1.0, vignette: 0.34, tint: [0.94, 0.98, 1.06], ...extra });
const DAWNG = (extra = {}) => GR({ exposure: 1.06, bloom: 0.3, thresh: 0.95, sat: 1.15, vignette: 0.2, tint: [1.05, 0.98, 0.94], ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.03, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.2, tint: [1.05, 0.99, 0.93], ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const ING = (extra = {}) => GR({ exposure: 1.24, bloom: 0.22, thresh: 0.95, vignette: 0.28, sat: 1.1, ...extra });
const INNG = (extra = {}) => GR({ exposure: 1.35, bloom: 0.35, thresh: 0.8, vignette: 0.45, sat: 1.0, ...extra });
const TST = [0.62, 0.66, 0.76], TGOLD = [1.05, 0.95, 0.86], TDAWN = [1.04, 0.92, 0.86];
const TDARK = [0.3, 0.34, 0.5], TLAMP = [1.0, 0.86, 0.68];

// ------------------------------------------------------------------ the cast
const CREW = ['captain', 'bosun', 'finn', 'ruth'];
const SAY = { haldor: 'bosun', crane: 'captain', finn: 'finn' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3 };
// deck (ship space): guns at x -6.6, -1.2, 3.0 on both sides (z +-3.3), the mainmast at 0.6, the bell frame at (1.9, -1.6),
// coils at (0.3, -2.9) (8.0, 2.9) (-7.2, -2.9), barrels at (-1.1, 2.75) (-0.4, 3.0), crates at (6.2, 2.6) (6.3, 1.55), the
// main hatch x -4.3..-2.9, z -0.8..0.8, the fore hatch x 3.7..4.9, z -0.6..0.6. The rails at z +-4.0. The quarterdeck
// (QDECK) from x -9 aft, the wheel at (-11, 0). Cameras on the +z side unless a shot says otherwise.
// The deck "stage" between the mainmast and the fore hatch: where the cat lands, meets the crew, brings the rat.
const ST = { cat: [2.2, 1.2], captain: [1.7, 0.45], finn: [3.0, 0.5], bosun: [2.3, -0.4], ruth: [3.1, -0.9] };
const SACKS = [-3.0, -2.6];                 // the biscuit sacks brought up on deck
const RAILP = { captain: [4.6, 3.05], finn: [3.95, 2.1], bosun: [5.3, 1.8], ruth: [4.35, 1.05] };   // at the starboard rail, the port ahead
const WHEEL_AT = [-11.7, 0.0];
// below (berth space, floor y 0): the food store at the -x end; Finn's trap
const FS = { cat: [-5.45, -0.45], barrel: [-4.55, -1.45], sacks: [-6.05, 1.0], flour: [-4.3, 0.45], bones: [-4.95, -0.75], bait: [-4.45, 0.05], finn: [-2.85, 0.85], bosun: [-3.55, 0.35], captain: [-2.75, -1.05] };
const CAB = { chair: [CABIN.x - 1.6, 0], hat: [CABIN.x + BED.x, BED.z - 0.02], out: [CABIN.x + 1.05, 1.25] };
// the captain's chair from the side (z +), Crane standing beyond it, past the table's corner
const CRANE_CH = [CABIN.x - 0.75, -1.6];
const CHAIRCAM = (c, k = 0) => camW(c, [CABIN.x - 1.25 + 0.05 * E(k), 1.05, 1.45 - 0.1 * E(k)], [CABIN.x - 1.25, 0.8, -0.6], 44);

let C = {}, IC = {}, PC = {}, FL = {}, ALL = [], WORLD = null, STRING = null, ROPE = null, GLOW = null;
const SINK = 0.04;
let NOW = 0, TINT = [1, 1, 1];

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildCatSea(), sh = S.ship.group, I = buildCatInside();
  // the captain's chair stands back from the table (room for the cat on it)
  for (const g of I.C.children) if (g.isGroup && Math.abs(g.position.x + 1.25) < 0.01) g.position.x = -1.6;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500, id === 'bosun' ? { box: [2.4, 2.4] } : {}));
  for (const id of ['captain', 'bosun', 'finn']) IC[id] = add(toon(id, 600, id === 'bosun' ? { box: [2.4, 2.4] } : {}), I.scene);
  // the cat: one card on the deck, one in the world (in the sea), one below; kittens playing (golden evening)
  const catCard = (res = 800) => propCard(1.5, 1.1, res, (x, o) => { x.save(); x.translate(0, (o.lift || 0) + SINK + 0.015); cat(x, o); x.restore(); });
  PC.cat = add(catCard()); PC.catW = add(catCard(500), S.scene); PC.catI = add(catCard(), I.scene);
  PC.kits = add(propCard(1.6, 0.5, 400, (x, o) => kits(x, o)));
  // the food store (below) and its clues
  PC.sacksI = add(propCard(1.3, 1.0, 360, (x, o) => sacks(x, o)), I.scene);
  PC.barrel = add(propCard(1.1, 1.0, 360, (x, o) => fishBarrel(x, o)), I.scene);
  PC.bait = add(propCard(0.5, 0.2, 500, (x, o) => bait(x, o)), I.scene);
  PC.ratsI = add(propCard(2.2, 0.3, 400, (x, o) => rats(x, { ...o, w: 2.0 })), I.scene);
  PC.hat = add(propCard(1.0, 0.5, 900, (x, o) => hatNest(x, o)), I.scene);
  FL.flour = flatCard(1.4, 0.9, 400, (x, o) => flour(x, o)); FL.bones = flatCard(0.9, 0.55, 400, (x, o) => bones(x, o));
  for (const f of Object.values(FL)) { f.group.visible = false; I.scene.add(f.group); }
  FL.flour.pose({ u: 1 }); FL.bones.pose({});
  // on deck: the sacks, the eleven rats, the wave; in the world: the far coast, the storm cloud, the rain
  PC.sacksD = add(propCard(1.3, 1.0, 300, (x, o) => sacks(x, o)));
  PC.ratRow = add(propCard(2.3, 0.3, 360, (x, o) => ratRow(x, { ...o, w: 2.1 })));
  PC.wave = add(propCard(6, 3.4, 120, (x, o) => wave(x, { ...o, w: 6 })));
  PC.coast = add(propCard(260, 44, 7, (x, o) => coast(x, { ...o, w: 260, h: 44 })), S.scene);
  PC.cloud = add(propCard(320, 80, 4, (x, o) => squallCloud(x, { ...o, w: 320, h: 80 })), S.scene);
  PC.rain = add(propCard(12, 8, 90, (x, o) => rain(x, { ...o, w: 12, h: 8 })), S.scene);
  PC.rain2 = add(propCard(30, 16, 40, (x, o) => rain(x, { ...o, w: 30, h: 16, n: 260 })), S.scene);
  // the trap's string (below) and the rope over the side (ship space)
  STRING = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 5).translate(0, 0.5, 0).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8dcc0 }));
  STRING.visible = false; I.scene.add(STRING);
  ROPE = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6).translate(0, 0.5, 0).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8a37a, roughness: 0.9 }));
  ROPE.visible = false; sh.add(ROPE);
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gg.addColorStop(0, 'rgba(255,220,150,0.9)'); gg.addColorStop(0.18, 'rgba(255,200,120,0.45)'); gg.addColorStop(0.5, 'rgba(255,170,80,0.12)'); gg.addColorStop(1, 'rgba(255,160,60,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
  GLOW = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  GLOW.scale.setScalar(1.1); GLOW.visible = false; I.scene.add(GLOW);
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, in: I, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
  return WORLD;
}
// three kittens playing on the deck (the cat's colours mixed): o.t
const KITF = [{ black: '#ef8b32', white: '#fbf6ec' }, { orange: '#2e2725' }, { orange: '#9a9894', black: '#6e6c6a' }];
function kits(x, o = {}) {
  const t = o.t || 0;
  KITF.forEach((f, i) => { const ph = t * 2.2 + i * 2.1, px = -0.55 + i * 0.55 + 0.08 * Math.sin(ph * 0.5), hop = Math.max(0, Math.sin(ph)) * 0.05;
    cat(x, i === 1 ? { pose: 'side', gait: 'stand', s: 0.42, x: px, y: hop, fur: f, t, dir: Math.sin(ph * 0.3) > 0 ? 1 : -1, tail: 'up', pupil: 1 } : { pose: 'sit', s: 0.42, x: px, y: hop, fur: f, t, tail: 'up', pupil: 1, pawR: i === 2 && Math.sin(ph) > 0 ? [0.1, 0.36] : null }); });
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
const inn = (id, P, o = {}, y = 0) => show(IC[id], id, P[0], y, P[1], o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = c._o.mute ? null : lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...(o.tint || TINT));
}
// a side-view cat walks along head (a direction in its parent's x/z): the drawing faces the way it goes on screen
function catFacing(c, cp) {
  const o = c._o, h = o.head; if (h == null) return;
  const lp = c.group.parent.worldToLocal(cp.clone()), p = c.group.position, dx = lp.x - p.x, dz = lp.z - p.z;
  const [hx, hz] = Array.isArray(h) ? h : [h, 0]; o.dir = Math.sign(hx * dz - hz * dx) || 1;
}
function finish(S, cam, at_, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { const o = c._o || {}; catFacing(c, cp); c.pose({ t: NOW, ...o }); c.tint(...(o.tint || (o.raw ? [1, 1, 1] : TINT))); c.mat.opacity = o.opacity ?? 1; }
    c.face(cam);
  }
  if (at_ && S && S.sun) shade(S, at_, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
// the cat (o: the cat.js options; head: the way a side-view cat goes; wet, dark, glow ...)
const kat = (x, z, o = {}, y = DECK) => prop('cat', x, y - SINK, z, { s: 0.85, t: NOW, ...o });
const katI = (x, z, o = {}, y = 0) => prop('catI', x, y - SINK, z, { s: 0.85, t: NOW, ...o });
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
function cuA(S, c2, c, ang, { d = 1.8, up = 0, fov = 34, dy = -0.08, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)), V(p.x, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };
// inside: a close-up of a card (berth space = world space there)
function cuI(c2, c, { d = 1.5, side = 0, up = 0, fov = 34, dy = -0.06, ang = 0 } = {}) {
  const p = c.group.position, h = p.y + HEAD(c._tid);
  camW(c2, [p.x + side + d * Math.sin(ang), h + up, p.z + d * Math.cos(ang)], [p.x + side * 0.25, h + dy, p.z], fov);
}
// a rope or string from a to b, both in the mesh's parent space (lookAt wants the target in world space)
function line(M, a, b) { M.visible = true; M.position.copy(a); M.parent.updateMatrixWorld(true); M.lookAt(M.parent.localToWorld(b.clone())); M.scale.set(1, 1, a.distanceTo(b)); }

// one frame on the sea. o: atmo, wind, heel, roll, tint, lamp
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A15.day;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.3, wind: o.wind ?? 0.7, flag: o.flag ?? 0.4, sand: 0, heel: o.heel || 0, heading: o.heading || 0, lamp: o.lamp || 0 });
  S.U.uAmp.value = atmo.amp;
  for (const b of S.ship.qBarrels || []) b.visible = false;
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); }
  ROPE.visible = false;
  TINT = o.tint || [1, 1, 1];
  return S;
}
const storm = (W, t, o = {}) => deck(W, t, { atmo: A15.storm, wind: 1, flag: 1, roll: 1.6, tint: TST, heel: 0.06 * Math.sin(t * 0.5), ...o });
const dawn = (W, t, o = {}) => deck(W, t, { atmo: A15.dawn, wind: 0.5, flag: 0.3, tint: TDAWN, ...o });
const golden = (W, t, o = {}) => deck(W, t, { atmo: A15.gold, wind: 0.5, flag: 0.3, tint: TGOLD, ...o });
function rainOn(S, c, a = 0.75) {
  const p = c.getWorldPosition(V(0, 0, 0)), d = c.getWorldDirection(V(0, 0, 0)); d.y = 0; d.normalize();
  const n = p.clone().addScaledVector(d, 4.5), f = p.clone().addScaledVector(d, 16);
  prop('rain', n.x, n.y - 4, n.z, { t: NOW, a, raw: true }); prop('rain2', f.x, f.y - 8, f.z, { t: NOW + 3, a: a * 0.9, raw: true });
}
// below deck. mode: 'day' (lanterns lit, the sun down the hatch), 'night' (dark; a little blue from the hatch), 'lamp'
// (night, Haldor's lantern at lampAt). The flat clues on the floor show where the scene says.
function below(W, t, mode = 'day', o = {}) {
  const I = W.in; NOW = t; I.update(t, { sway: 0.25 });
  for (const p of [...Object.values(I.P), ...I.extras]) p.group.visible = false;
  I.myBiscuit.visible = false; I.weevils.forEach((w) => { w.visible = false; }); I.cartridge.visible = false; I.openList.visible = false;
  I.hammocks.forEach((h) => { h.g.visible = false; });
  for (const c of ALL) { c.group.visible = false; c._o = {}; c.group.scale.setScalar(1); }
  for (const f of Object.values(FL)) f.group.visible = false;
  STRING.visible = false; GLOW.visible = false; I.lamp.intensity = 0; I.winSun.intensity = 0; I.cabFill.intensity = 0; I.dust.material.opacity = 0;
  if (mode === 'day') {
    I.lanterns.forEach((l) => l.set(0.9)); I.shaft.color.set(0xfff0d0); I.shaft.intensity = 4; I.shaftGlow.material.opacity = 0.06;
    I.skyM.color.setRGB(1.0, 0.96, 0.86); I.hemiB.intensity = 0.8; TINT = [0.95, 0.88, 0.8];
  } else {
    I.lanterns.forEach((l) => l.set(0)); I.shaft.color.set(0x5a78c0); I.shaft.intensity = 1.2; I.shaftGlow.material.opacity = 0;
    I.skyM.color.setRGB(0.1, 0.14, 0.26); I.hemiB.intensity = 0.12; TINT = TDARK;
    if (mode === 'lamp' && o.lampAt) { I.lamp.position.copy(o.lampAt); I.lamp.intensity = o.lamp ?? 5; TINT = o.tint || TLAMP; }
  }
  // the store as it is (props shown per scene: barrel, sacks, flour, bones)
  if (o.store !== false) {
    const dk = mode === 'day' ? 0 : mode === 'lamp' ? 0.25 : 0.72;
    prop('barrel', FS.barrel[0], 0, FS.barrel[1], { n: o.fish ?? 1, dark: dk });
    prop('sacksI', FS.sacks[0], 0, FS.sacks[1], { holes: true, dark: dk });
    FL.flour.group.visible = o.flour ?? true; FL.flour.group.position.set(FS.flour[0], 0.006, FS.flour[1]); FL.flour.mat.opacity = mode === 'night' ? 0.35 : 1;
    FL.bones.group.visible = o.bones ?? true; FL.bones.group.position.set(FS.bones[0], 0.006, FS.bones[1]); FL.bones.mat.opacity = mode === 'night' ? 0.35 : 1;
  }
  return I;
}
// the cabin by day: the sun through the stern windows
function cabin(W, t) {
  const I = below(W, t, 'day', { store: false });
  I.winSun.intensity = 2.6; I.cabFill.intensity = 1.6; I.dust.material.opacity = 0.05; TINT = [1.0, 0.95, 0.88];
  return I;
}
// a hand's place in the world (for the lantern light): card-space point (hx, hy) on toon card c
function handW(c, hx, hy, cam_) { c.group.updateMatrixWorld(true); const v = V(hx, hy, 0.05); return c.group.localToWorld(v); }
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
const talk = (t, o = {}) => (g) => ({ armL: [-0.2, 0.1], armR: [0.75 + 0.35 * g + 0.06 * Math.sin(t * 5), 0.5], ...o });
const wave_ = (t, k = 0) => ({ armR: arm2(2.5, 0.3 + 0.45 * Math.sin(t * 9 + k)), armL: [-0.3, 0.2], smile: 0.9 });
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
function run(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', lean: 0.12, bob: -0.05 * s * s, legL: [0.6 * s, -0.2 - 1.1 * Math.max(0, c)], legR: [-0.6 * s, -0.2 - 1.1 * Math.max(0, -c)], armL: [-0.8 * s, -0.9], armR: [0.8 * s, -0.9], ...o }; }
const kneel = (dir, o = {}) => ({ view: 'side', kneel: 1, dir, bob: -0.185, lean: 0.25, legL: [0.22, -1.79], legR: [0.3, -1.87], armL: { reach: [0.35, 0.35] }, armR: { reach: [0.45, 0.4] }, ...o });
// Haldor's lantern, held up high in his right hand (the light follows it)
const LAMPUP = { armR: { reach: [0.32, 1.95], hold: lanternHeld(1) } }, LAMPLOW = { armR: { reach: [0.42, 1.05], hold: lanternHeld(1) } };
const lampHand = (c, up = true) => handW(c, up ? 0.32 : 0.42, up ? 1.78 : 0.88);
function lampAt(I, b, up, cam_, hx) { b.face(cam_); const p = hx ? handW(b, ...hx) : lampHand(b, up); I.lamp.position.copy(p); const cp = cam_.position.clone().sub(p).normalize().multiplyScalar(0.12); GLOW.position.copy(p).add(cp); GLOW.visible = true; }
// the cat in a pair of arms (Crane, Haldor): held up in front of the chest
const holdCat = (id, o = {}) => { const y = LOOKS[id].neck - 0.32; return { armL: { reach: [-0.1, y], hold: catHeld({ dx: 0.1, ...o }) }, armR: { reach: [0.1, y] } }; };

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at_, name, run_, set = 'sea') => CUTS.push({ at: at_, name, set, run: run_ });
const cutP = (at_, name, run_) => cut(at_, name, run_, 'pic');
const cutI = (at_, name, run_) => cut(at_, name, run_, 'in');
const FKNEEL = [-4.95, 0.95];   // Finn kneeling by the flour, facing +x
// the food store seen from the middle of the berth deck, low (berth space)
const STORECAM = (c, k = 0, fov = 44) => camW(c, [lerp(-2.4, -2.9, E(k)), 1.0, 1.7], [-5.3, 0.45, -0.4], fov);

// ===== the cold open (no title words): something in the food store at night
cutI(0, 'open: what if something was creeping round your ship at night, eating all the food (the dark store)', (W, t, k, c) => {
  const I = below(W, t, 'night', { fish: 1 });
  const u = U(S_('o1', 0.8), S_('o1', 4.0), t);   // a shape slinks across between the barrels
  if (u > 0 && u < 1) katI(lerp(-6.4, -4.6, u), -0.95, { pose: 'side', gait: 'walk', ph: t * 7, dark: 0.95, head: 1, ears: 0.3 });
  camW(c, [lerp(-2.2, -2.9, E(k)), 0.75, lerp(1.9, 1.5, E(k))], [-5.4, 0.4, -0.6], 46);
  finish(null, c, null); return INNG();
});
cutI(B.eyes, 'open: something with glowing eyes', (W, t, k, c) => {
  const I = below(W, t, 'night');
  katI(-5.45, -0.45, { pose: 'sit', dark: 1, glow: 1, ears: 0.1, pupil: 0.95, lid: blink(t) ? 1 : 0, tail: 'wrap' });
  camW(c, [-4.55, 0.42, 0.55], [-5.45, 0.44, -0.45], lerp(30, 24, E(k)));
  finish(null, c, null); return INNG({ exposure: 1.2 });
});
cutI(S_('o2', -0.15), "open: Haldor — It's a ghost! This ship is haunted!", (W, t, k, c) => {
  const b = IC.bosun, I = below(W, t, 'lamp', { lampAt: V(-3.2, 1.6, 0.7), lamp: 4 });
  inn('bosun', FS.bosun, { ...scared(t), ...LAMPLOW, armL: arm2(-2.4, 0.25), shout: true, sweat: 1, look: -0.4 });
  cuI(c, b, { d: 1.75, fov: 36, up: 0.05, dy: -0.12 }); lampAt(I, b, false, c);
  finish(null, c, null); return ING({ exposure: 1.3, vignette: 0.4 });
});
cut(S_('o3', -0.15), "open: it wasn't a ghost; much smaller, much more trouble (the cat, a fish in its mouth, on the sunny deck)", (W, t, k, c) => {
  const S = deck(W, t);
  kat(...ST.cat, { pose: 'sit', hold: 'fish', turn: 0.15, lid: 0.2 });
  cam(S, c, [ST.cat[0] + 0.1, DECK + 0.5, ST.cat[1] + lerp(1.6, 1.25, E(k))], [ST.cat[0], DECK + 0.36, ST.cat[1]], 34); glowSun(S, c, 0.2);
  finish(S, c, V(ST.cat[0], 2, ST.cat[1])); return GR();
});
cutI(W_('o3', 'by', 0, -0.2), "open: by the end it will be running the whole ship (in the captain's chair, Crane glaring)", (W, t, k, c) => {
  const I = cabin(W, t);
  katI(CAB.chair[0], CAB.chair[1], { pose: 'loaf', lid: 0.6, smile: 0.6 }, 0.49);
  inn('captain', CRANE_CH, { ...cross('captain'), brows: 'angry', look: 0.5, eyeY: -0.5, mute: true });
  CHAIRCAM(c, k);
  finish(null, c, null); return ING({ exposure: 1.15 });
});
cut(W_('o3', 'twist', 0, -0.9), 'open: and a twist nobody saw coming (Crane without his hat)', (W, t, k, c) => {
  const S = deck(W, t);
  const cr = at('captain', ST.captain, { hatOff: true, armL: { reach: [-0.06, LOOKS.captain.neck + LOOKS.captain.headR * 1.9] }, armR: [0.3, -0.1], brows: 'shock', wide: 1, look: 0.3, mouth: 0.3, round: 1, mute: true });
  cu(S, c, cr, { d: lerp(2.0, 1.7, E(k)), fov: 34, up: 0.05, dy: -0.15 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});

// ===== act 1: the ghost
cut(S_('a1', -0.6), 'a1: once again, you are Finn (a sunny morning on deck)', (W, t, k, c) => {
  const S = deck(W, t);
  const f = at('finn', ST.finn, { ...rest, ...wave_(t), look: 0.05, mute: true });
  cu(S, c, f, { d: lerp(2.4, 2.0, E(k)), fov: 34, up: 0.1, dy: -0.22, side: -0.6 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.finn[0], 2, ST.finn[1])); return GR();
});
cut(S_('a2', -0.15), 'a2: three days out of port (the Kestrel, wide)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.6 });
  camW(c, [lerp(-26, -23, k), lerp(7, 6.5, k), lerp(22, 19, k)], [0, 3, 0], 42); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cutI(W_('a2', 'food', 1, -0.3), 'a2: food missing from the food store, down at the bottom of the ship', (W, t, k, c) => {
  const I = below(W, t, 'day', { fish: 3, flour: false, bones: false });
  STORECAM(c, k, 44);
  finish(null, c, null); return ING();
});
cutP(S_('a3', -0.1), 'a3: one fish, then three (picture: the food store, morning by morning)', picShot('missing', (t) => ({ d: lerp(0.2, 3, U(S_('a3', 0), W_('a3', 'third', 0, 0.4), t) * 1.05) })));
cutI(W_('a3', 'whole', 0, -0.3), 'a3: the whole crew went down to look (Crane, Haldor and Finn at the store)', (W, t, k, c) => {
  const I = below(W, t, 'day');
  inn('captain', FS.captain, { ...hips('captain'), look: -0.4, brows: 'angry', mute: true });
  inn('bosun', FS.bosun, { ...worried, look: -0.5, mute: true });
  inn('finn', [-2.75, 1.1], { ...rest, look: -0.5, brows: 'worried', mute: true });
  camW(c, [-0.9, 1.45, 0.25], [-4.3, 0.8, 0.1], 50);
  finish(null, c, null); return ING();
});
cutI(S_('a4', -0.1), 'a4: the fish barrel open, bones all over the floor, holes chewed in the biscuit sacks', (W, t, k, c) => {
  const I = below(W, t, 'day');
  const u = U(S_('a4', 0), END('a4'), t), sh = u < 0.35 ? 0 : u < 0.7 ? 1 : 2;
  const P = [[[-3.85, 0.95, -0.55], [-4.55, 0.45, -1.4]], [[-4.2, 1.0, 0.25], [-4.95, 0.02, -0.75]], [[-5.0, 0.9, 2.1], [-6.0, 0.4, 1.0]]][sh];
  camW(c, P[0], P[1], 40 - 3 * E(u));
  finish(null, c, null); return ING();
});
cutI(S_('a5', -0.15), 'a5: Haldor — Bones, and no fish. A ghost did this. A hungry ghost.', (W, t, k, c) => {
  const I = below(W, t, 'day');
  const b = inn('bosun', FS.bosun, (g) => ({ ...worried, ...talk(t)(g), armR: arm2(0.9 + 0.2 * g, 0.4, { point: true }), sweat: 1, eyeY: -0.4, look: -0.3 }));
  cuI(c, b, { d: 1.8, fov: 34, side: 0.2, dy: -0.12 });
  finish(null, c, null); return ING();
});
cutI(S_('a6', -0.15), "a6: Crane — Ghosts don't eat fish, Haldor. Somebody on this ship is a thief.", (W, t, k, c) => {
  const I = below(W, t, 'day');
  const cr = inn('captain', FS.captain, (g) => ({ ...cross('captain'), brows: 'angry', look: 0.3, ...(g > 0.2 ? { armR: arm2(1.2, 0.3, { point: true }) } : {}) }));
  inn('bosun', FS.bosun, { ...worried, look: -0.4, mute: true });
  cuI(c, cr, { d: 2.0, fov: 34, side: 0.35, dy: -0.12 });
  finish(null, c, null); return ING();
});
cutP(S_('a7', -0.1), 'a7: food was everything: barrels of salt meat and fish, biscuit, water, for months; nowhere to buy more', picShot('food', (t) => ({ k: lerp(0, 0.6, U(S_('a7', 0), W_('a7', 'if', 0, -0.1), t)) + (t > W_('a7', 'if', 0, -0.1) ? 0.4 : 0) })));
cutI(S_('a8', -0.1), 'a8: then you found the footprints, little round ones in the spilled flour', (W, t, k, c) => {
  const I = below(W, t, 'day');
  inn('finn', FKNEEL, kneel(1, { armL: { reach: [0.45, 0.2] }, armR: { reach: [0.55, 0.25] }, brows: 'shock', eyeY: -0.6, mute: true }));
  camW(c, [-3.35, 1.35, 2.1], [-4.6, 0.3, 0.6], lerp(50, 44, E(k)));
  finish(null, c, null); return ING();
});
cutP(W_('a8', 'every', 0, -0.2), 'a8: every one of them had six toes (picture: one print, counted)', picShot('toes', (t) => ({ k: U(W_('a8', 'every', 0, -0.2), END('a8', 0.6), t) })));
cutI(S_('a9', -0.15), "a9: Haldor — Six toes! No animal has six toes. It's a ghost, I tell you.", (W, t, k, c) => {
  const I = below(W, t, 'day');
  const b = inn('bosun', FS.bosun, (g) => ({ ...scared(t), armR: arm2(1.0, 0.2, { point: true }), sweat: 1, eyeY: -0.5, look: -0.4, mouth: undefined, shout: true }));
  inn('finn', FKNEEL, kneel(1, { armL: { reach: [0.45, 0.2] }, armR: { reach: [0.55, 0.25] }, look: 0.4, eyeY: 0.3, mute: true }));
  cuI(c, b, { d: 2.2, fov: 38, side: 0.7, dy: -0.25 });
  finish(null, c, null); return ING();
});
cutP(S_('a10', -0.1), "a10: sailors were superstitious: no whistling on deck, it calls up a storm; and ghosts", picShot('whistle', (t) => ({ k: lerp(0, 0.6, U(S_('a10', 0), W_('a10', 'and', 1, -0.2), t)) + (t > W_('a10', 'and', 1, -0.2) ? 0.4 : 0) })));
cutI(S_('a11', -0.1), 'a11: Crane believed in food; so he gave you a job: catch the thief', (W, t, k, c) => {
  const I = below(W, t, 'day');
  const jb = W_('a11', 'job', 0, -0.2);
  inn('captain', FS.captain, t > jb ? { ...point(0.1), armL: [-0.2, 0.1], brows: 'angry', look: 0.5, mute: true } : { ...cross('captain'), look: 0.2, mute: true });
  inn('finn', FS.finn, { ...rest, look: -0.4, brows: t > jb ? 'shock' : null, wide: t > jb ? 1 : 0, mute: true });
  camW(c, [-1.15, 1.35, 0.65], [-3.1, 1.05, 0.05], 46);
  finish(null, c, null); return ING();
});
cutI(S_('a12', -0.15), "a12: Finn — Don't worry, Captain. I'll catch it tonight.", (W, t, k, c) => {
  const I = below(W, t, 'day');
  const f = inn('finn', FS.finn, (g) => ({ armL: { reach: [-0.18, 0.62] }, armR: arm2(0.9 + 0.3 * g, 0.4), smile: 0.6, look: -0.3 }));
  cuI(c, f, { d: 1.5, fov: 34, side: 0.25, dy: -0.12 });
  finish(null, c, null); return ING();
});
cutI(S_('a13', -0.3), 'a13: that night you set a trap: one fish on a long string tied to your finger', (W, t, k, c) => {
  const I = below(W, t, 'night', { fish: 0 });
  prop('bait', ...[FS.bait[0], 0, FS.bait[1]], { dark: 0.55 });
  const f = inn('finn', FS.finn, kneel(-1, { armL: { reach: [0.4, 0.38] }, armR: { reach: [0.5, 0.3] }, look: 0.1, mute: true }));
  line(STRING, V(FS.bait[0] + 0.18, 0.03, FS.bait[1]), handW(f, 0.5, 0.28)); STRING.visible = true;
  camW(c, [lerp(-3.0, -3.3, E(k)), 0.8, 2.6], [-3.8, 0.35, 0.35], 46);
  finish(null, c, null); return INNG();
});
cutI(W_('a13', 'sat', 0, -0.2), 'a13: you sat down in the dark, and waited', (W, t, k, c) => {
  const I = below(W, t, 'night', { fish: 0 });
  prop('bait', FS.bait[0], 0, FS.bait[1], { dark: 0.55 });
  const f = inn('finn', FS.finn, kneel(-1, { armL: { reach: [0.4, 0.38] }, armR: { reach: [0.5, 0.3] }, lid: blink(t) || 0.35, look: -0.1, mute: true }));
  line(STRING, V(FS.bait[0] + 0.18, 0.03, FS.bait[1]), handW(f, 0.5, 0.28)); STRING.visible = true;
  cuI(c, f, { d: 1.5, fov: 36, ang: 0.5, dy: -0.25, up: -0.1 });
  finish(null, c, null); return INNG();
});
cutI(S_('a14', -0.15), 'a14: around midnight, the string went tight', (W, t, k, c) => {
  const I = below(W, t, 'night', { fish: 0 }), u = U(B.tight, B.tight + 0.5, t);
  const bx = FS.bait[0] - 0.55 * E(u);
  prop('bait', bx, 0, FS.bait[1], { dark: 0.55 });
  const f = inn('finn', FS.finn, kneel(-1, { armL: { reach: [0.4, 0.38] }, armR: { reach: [0.5 + 0.08 * u, 0.3] }, brows: u > 0 ? 'shock' : null, wide: u > 0 ? 1 : 0, lid: u > 0 ? 0 : 0.35, mute: true }));
  line(STRING, V(bx + 0.18, 0.03, FS.bait[1]), handW(f, 0.5 + 0.08 * u, 0.28)); STRING.visible = true;
  camW(c, [-3.2, 0.42, 1.55], [-4.4, 0.12, 0.2], 40);
  finish(null, c, null); return INNG();
});
cutI(B.eyes2, 'a14: two eyes looking right back at you, glowing green', (W, t, k, c) => {
  const I = below(W, t, 'night');
  katI(FS.cat[0], FS.cat[1], { pose: 'sit', hold: 'fish', dark: 1, glow: 1, pupil: 0.95, ears: 0.1, lid: blink(t + 1) ? 1 : 0 });
  camW(c, [lerp(-4.0, -4.4, E(k)), 0.42, 0.75], [FS.cat[0], 0.42, FS.cat[1]], 30);
  finish(null, c, null); return INNG({ exposure: 1.2 });
});
cutP(S_('a15', -0.1), 'a15: why some eyes glow: a mirror at the back of the eye; the light goes through a second time', picShot('eyeshine', (t) => ({ k: U(W_('a15', 'light', 1, -0.3), END('a15', 0.3), t) * 0.95 + (t > END('a15', 0.2) ? 0.05 : 0) })));
cutP(S_('a16', -0.1), 'a16: they need six times less light than you', picShot('sixth', (t) => ({ k: U(S_('a16', 0), END('a16', 0.6), t) })));
cutI(S_('a17', -0.15), "a17: Finn — Haldor! Bring the lantern! I've got it!", (W, t, k, c) => {
  const I = below(W, t, 'night', { fish: 0 });
  const f = inn('finn', FS.finn, kneel(-1, { armL: { reach: [0.45, 0.36] }, armR: { reach: [0.62, 0.3] }, brows: 'shock', shout: true, look: 0.6 }));
  line(STRING, V(FS.bait[0] - 0.4, 0.03, FS.bait[1]), handW(f, 0.62, 0.28)); STRING.visible = true;
  cuI(c, f, { d: 1.45, fov: 36, ang: 0.4, dy: -0.25, up: -0.08 });
  finish(null, c, null); return INNG({ exposure: 1.45 });
});
cutI(S_('a18', -0.2), 'a18: Haldor came running down the stairs with the lantern', (W, t, k, c) => {
  const I = below(W, t, 'lamp', { lampAt: V(5.5, 1.5, 0), lamp: 5, store: false }), u = U(S_('a18', -0.1), W_('a18', 'held', 0, -0.4), t), hy = 1.6 * (1 - E(u));
  const b = show(IC.bosun, 'bosun', LADDER.x + 0.35 - 0.4 * (1.3 - hy) + 0.05, hy, -0.15, { view: 'side', dir: -1, armL: arm2(2.4, 0.3), armR: { reach: [0.35, 1.1], hold: lanternHeld(1) }, legL: [0.3 * Math.sin(t * 9), -0.3], legR: [-0.3 * Math.sin(t * 9), -0.2], sweat: 1, mouth: 0.4, round: 1, brows: 'worried', mute: true });
  camW(c, [3.1, 1.0, 2.3], [5.0, 1.15, -0.1], 48); lampAt(I, b, false, c, [0.35, 0.95]);
  finish(null, c, null); return INNG({ exposure: 1.3 });
});
cutI(W_('a18', 'held', 0, -0.2), 'a18: and held the lantern up high; for the first time, you saw the thief', (W, t, k, c) => {
  const b = IC.bosun, I = below(W, t, 'lamp', { lampAt: V(-3.4, 1.8, 0.5), fish: 0 });
  inn('bosun', FS.bosun, { ...LAMPUP, armL: [-0.3, 0.2], brows: 'shock', wide: 1, look: -0.6, mute: true });
  inn('finn', FS.finn, kneel(-1, { armL: { reach: [0.45, 0.36] }, armR: { reach: [0.62, 0.3] }, brows: 'shock', wide: 1, mute: true }));
  katI(FS.cat[0], FS.cat[1], { pose: 'sit', hold: 'fish', pupil: 0.2, ears: 0.2, tint: [1.0, 0.86, 0.68] });
  camW(c, [-1.6, 1.25, 2.3], [-4.3, 0.75, -0.1], 50); lampAt(I, b, true, c);
  finish(null, c, null); return ING({ exposure: 1.2 });
});

// ===== act 2: the stowaway
cutI(S_('b1', -0.1), 'b1: it was a cat: white with big orange and black patches, a fish in its mouth', (W, t, k, c) => {
  const I = below(W, t, 'lamp', { lampAt: V(-3.4, 1.8, 0.5), fish: 0 });
  katI(FS.cat[0], FS.cat[1], { pose: 'sit', hold: 'fish', pupil: 0.15, ears: 0.15, turn: 0.1 * Math.sin(t), tint: [1.02, 0.9, 0.76] });
  camW(c, [FS.cat[0] + 0.1, 0.45, FS.cat[1] + lerp(1.35, 1.05, E(k))], [FS.cat[0], 0.36, FS.cat[1]], 34);
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutI(W_('b1', 'six', 0, -0.3), 'b1: ... and six toes on each front paw', (W, t, k, c) => {
  const I = below(W, t, 'lamp', { lampAt: V(-3.4, 1.8, 0.5), fish: 0 });
  katI(FS.cat[0], FS.cat[1], { pose: 'sit', hold: 'fish', pupil: 0.15, ears: 0.15, tint: [1.02, 0.9, 0.76] });
  camW(c, [FS.cat[0] + 0.05, 0.12, FS.cat[1] + 0.55], [FS.cat[0], 0.03, FS.cat[1]], 30);
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutI(S_('b2', -0.15), 'b2: Haldor — A cat? All this trouble, from one little cat?', (W, t, k, c) => {
  const b = IC.bosun, I = below(W, t, 'lamp', { lampAt: V(-3.4, 1.8, 0.5), fish: 0 });
  inn('bosun', FS.bosun, (g) => ({ ...LAMPLOW, armL: arm2(-1.0 - 0.3 * g, -0.2), brows: 'shock', look: -0.5, tilt: 0.06 }));
  cuI(c, b, { d: 1.9, fov: 36, side: 0.3, dy: -0.15 }); lampAt(I, b, false, c);
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutP(S_('b3', -0.1), 'b3: he must have crept on board in port, three days ago', picShot('stowaway', (t) => ({ k: U(S_('b3', 0), W_('b3', 'cats', 0, 0), t) })));
cutI(W_('b3', 'living', 0, -0.4), 'b3: living in the food store, eating like a king (on top of the barrels)', (W, t, k, c) => {
  const I = below(W, t, 'day', { fish: 2 });
  katI(-5.8, -1.55, { pose: 'loaf', hold: 'fish', lid: 0.55, smile: 0.6 }, 1.27);
  camW(c, [lerp(-4.75, -4.95, E(k)), 1.5, lerp(-0.35, -0.5, E(k))], [-5.8, 1.42, -1.55], 38);
  finish(null, c, null); return ING();
});
cutI(S_('b4', -0.15), 'b4: Crane — A stowaway! There will be no cats on my ship. He goes ashore at the next port.', (W, t, k, c) => {
  const I = below(W, t, 'lamp', { lampAt: V(-3.4, 1.8, 0.5), fish: 0 });
  const cr = inn('captain', FS.captain, (g) => ({ ...cross('captain'), brows: 'angry', look: -0.4, ...(g > 0.15 ? { armR: arm2(2.0 + 0.2 * g, 0.2, { point: true }) } : {}) }));
  cuI(c, cr, { d: 2.0, fov: 34, side: -0.35, dy: -0.12 });
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutI(S_('b5', -0.1), 'b5: catching him was another story: he ran up the stairs', (W, t, k, c) => {
  const I = below(W, t, 'day', { store: false }), u = U(B.run1 - 0.6, B.run1 + 1.2, t); I.shaftGlow.material.opacity = 0;
  // up the ladder: from the floor at x 4.2 to the hatch
  const x = u < 0.35 ? lerp(3.4, 5.1, u / 0.35) : lerp(5.1, 5.9, (u - 0.35) / 0.65), y = u < 0.35 ? 0 : lerp(0, 2.1, (u - 0.35) / 0.65);
  if (u < 1) katI(x, 0.0, { pose: 'side', gait: 'run', ph: t * 14, head: 1, rot: u < 0.35 ? 0 : 0.95, rotY: 0.15, lift: 0.3 }, y - 0.3);
  const rs = U(B.run1 - 0.2, B.run1 + 1.6, t);
  show(IC.bosun, 'bosun', lerp(2.0, 4.4, rs), 0, 0.5, run(t * 11, { dir: 1, brows: 'angry', mouth: 0.4, mute: true }));
  camW(c, [3.2, 1.0, 2.7], [4.9, 1.0, 0.0], 50);
  finish(null, c, null); return ING();
});
cut(W_('b5', 'ran', 1, -0.15), 'b5: he ran across the deck (out of the main hatch, the crew after him)', (W, t, k, c) => {
  const S = deck(W, t), u = U(W_('b5', 'ran', 1, -0.15), W_('b5', 'then', 0, 0), t);
  kat(lerp(HATCHX + 0.4, 0.3, u), 0.95, { pose: 'side', gait: 'run', ph: t * 15, head: 1 });
  const rs = U(W_('b5', 'ran', 1, 0.4), W_('b5', 'then', 0, 0.4), t);
  put('bosun', lerp(HATCHX - 0.6, -1.6, rs), -0.45, run(t * 10, { dir: 1, brows: 'angry', mouth: 0.4, mute: true }));
  put('finn', lerp(HATCHX - 1.4, -2.7, rs), -1.25, run(t * 11 + 1, { dir: 1, brows: 'shock', mouth: 0.3, mute: true }));
  const mx = (lerp(HATCHX + 0.4, 0.3, u) + lerp(HATCHX - 0.6, -1.6, rs)) / 2;
  cam(S, c, [mx - 0.3, DECK + 2.0, 3.5], [mx + 0.2, DECK + 0.45, -0.2], 54); glowSun(S, c, 0.2);
  finish(S, c, V(-1.5, 2, 0.6)); return GR();
});
// the cat on the starboard mainmast shrouds (ship space), f: how high (0..1), a: along
const SHR = (S, f, a = 0.45) => S.ship.shroud(1, f, a);
cut(W_('b5', 'then', 0, -0.1), 'b5: then he ran straight up the rigging, faster than any sailor', (W, t, k, c) => {
  const S = deck(W, t), u = U(B.run3, B.run3 + 2.2, t), p = SHR(S, lerp(0.02, 0.45, E(u)));
  kat(p.x, p.z - 0.1, { pose: 'side', gait: 'run', ph: t * 15, rot: 1.25, rotY: 0.15, head: 1, lift: 0.3 }, p.y - 0.3);
  const q = SHR(S, lerp(0.05, 0.42, E(U(B.run3 - 0.2, B.run3 + 2.6, t))));
  cam(S, c, [q.x - 2.6, q.y - 0.5, q.z - 1.9], [q.x, q.y + 0.1, q.z - 0.1], 44); glowSun(S, c, 0.3);
  finish(S, c, V(q.x, 4, q.z)); return GR();
});
cut(S_('b6', -0.15), "b6: Haldor — Come down here, you little thief! I'm not climbing up there!", (W, t, k, c) => {
  const S = deck(W, t), q = SHR(S, 0.0);
  const b = put('bosun', q.x - 0.3, q.z - 1.0, (g) => ({ armL: arm2(-2.6, 0.2), armR: arm2(2.3 + 0.25 * Math.sin(t * 9) * g, 0.3), brows: 'angry', look: 0.4, eyeY: 0.8, shout: true }));
  cuA(S, c, b, PI + 0.45, { d: 2.1, fov: 38, up: -0.4, dy: 0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(q.x, 2, q.z - 1)); return GR();
});
cut(S_('b7', -0.1), 'b7: so he came down: he jumped from halfway up the mast', (W, t, k, c) => {
  const S = deck(W, t), p0 = SHR(S, 0.45), u = U(B.jump, B.land, t), L1 = [ST.cat[0], DECK, ST.cat[1]];
  const x = lerp(p0.x, L1[0], u), z = lerp(p0.z - 0.1, L1[2], u), y = lerp(p0.y - 0.3, DECK, u * u);
  if (t < B.jump) kat(p0.x, p0.z - 0.1, { pose: 'side', gait: 'crouch', rot: 1.25, rotY: 0.15, head: 1, lift: 0.3, ears: 0.2 }, p0.y - 0.3);
  else if (t < B.land) kat(x, z, { pose: 'side', gait: 'leap', head: 1, rot: lerp(-0.4, 0.3, u), rotY: 0.15, lift: 0.3 }, y);
  else kat(...ST.cat, { pose: 'side', gait: t < B.land + 0.4 ? 'land' : 'stand', head: 1, lid: 0.4, smile: 0.4 });
  at('bosun', [ST.bosun[0] - 1.0, ST.bosun[1]], { ...scared(t), look: 0.4, eyeY: 0.6, mute: true });
  const e = E(u), lk = V(lerp(p0.x, L1[0], e), lerp(p0.y - 0.1, DECK + 0.5, e), lerp(p0.z - 0.1, L1[2], e));
  cam(S, c, [lerp(p0.x - 2.6, L1[0] - 1.5, e), lerp(p0.y - 0.6, DECK + 1.1, e), lerp(p0.z - 1.9, L1[2] + 1.6, e)], [lk.x, lk.y, lk.z], 50); glowSun(S, c, 0.2);
  finish(S, c, V(2, 2, 1)); return GR();
});
cut(W_('b7', 'landed', 0, -0.05), 'b7: ... and landed on his feet, like it was nothing (he licks a paw)', (W, t, k, c) => {
  const S = deck(W, t), lk = t > B.land + 0.6;
  kat(...ST.cat, lk ? { pose: 'sit', pawR: [0.06, 0.34], lick: 1, lid: 0.6, tilt: 0.15 } : { pose: 'side', gait: 'land', head: 1 });
  cam(S, c, [ST.cat[0] - 0.1, DECK + 0.4, ST.cat[1] + 1.35], [ST.cat[0], DECK + 0.3, ST.cat[1]], 34); glowSun(S, c, 0.2);
  finish(S, c, V(ST.cat[0], 2, ST.cat[1])); return GR();
});
cutP(S_('b8', -0.1), 'b8: cats almost always land on their feet; Paris 1894, a scientist filmed a falling cat', picShot('marey', (t) => ({ k: U(W_('b8', 'so', 0, -0.2), END('b8', 0.4), t) })));
cutP(S_('b9', -0.1), 'b9: picture by picture: head and front legs, then the back legs, feet first', picShot('frames', (t) => ({ k: U(S_('b9', 0.2), END('b9', 0.3), t) })));
cut(S_('b10', -0.15), "b10: Finn — Captain, he's amazing! Can we keep him?", (W, t, k, c) => {
  const S = deck(W, t);
  const f = at('finn', ST.finn, (g) => ({ armL: arm2(-1.1 - 0.4 * g, 0.4), armR: arm2(1.1 + 0.4 * g, -0.4), happyEyes: 1, smile: 0.9, look: -0.4, bob: 0.02 * g }));
  kat(ST.finn[0] - 0.6, ST.finn[1] + 0.35, { pose: 'sit', lid: 0.3, look: 0.3, smile: 0.5, tail: 'up' });
  cu(S, c, f, { d: 2.3, fov: 42, side: -0.7, dy: -0.5 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.finn[0], 2, ST.finn[1])); return GR();
});
cut(S_('b11', -0.15), 'b11: Crane — Absolutely not.', (W, t, k, c) => {
  const S = deck(W, t);
  const cr = at('captain', ST.captain, { ...cross('captain'), brows: 'angry', look: 0.3 });
  cu(S, c, cr, { d: 1.8, fov: 34, side: 0.25, dy: -0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});
// the sacks on deck: the cat stalks them from (-1.3, -1.7), facing -x
const STALK = [-1.45, -1.75];
cut(S_('b12', -0.1), 'b12: then the cat froze; ears flat; he stared at the biscuit sacks, wiggled, and pounced', (W, t, k, c) => {
  const S = deck(W, t), pu = U(B.pounce, B.pounce + 0.45, t);
  prop('sacksD', SACKS[0], DECK, SACKS[1], { holes: true });
  if (t < B.freeze + 0.2) kat(...STALK, { pose: 'side', gait: 'stand', head: -1, ears: 0.1 });
  else if (pu <= 0) kat(...STALK, { pose: 'side', gait: 'crouch', head: -1, ears: 0.9, pupil: 1, wiggle: t > W_('b12', 'wiggled', 0, -0.2) ? 1 : 0 });
  else if (pu < 1) kat(lerp(STALK[0], SACKS[0] + 0.35, pu), lerp(STALK[1], SACKS[1] + 0.25, pu), { pose: 'side', gait: 'leap', head: -1, lift: 0.3 }, DECK + 0.5 * Math.sin(PI * pu));
  cam(S, c, [-1.2, DECK + 0.65, 0.9], [-2.2, DECK + 0.35, -2.2], lerp(40, 34, E(k)));
  finish(S, c, V(-2, 2, -2)); return GR();
});
cut(S_('b13', -0.1), 'b13: he came out with a rat, a big fat one, and dropped it at Captain Crane\'s boots', (W, t, k, c) => {
  const S = deck(W, t), u = U(S_('b13', 0.6), B.drop, t), CB = [-0.75, 0.85];
  prop('sacksD', SACKS[0], DECK, SACKS[1], { holes: true });
  const x = lerp(SACKS[0] + 0.5, CB[0] - 0.4, u), z = lerp(SACKS[1] + 0.4, CB[1] - 0.1, u);
  if (t < B.drop) kat(x, z, { pose: 'side', gait: u > 0 ? 'walk' : 'stand', ph: t * 8, hold: 'rat', head: [CB[0] - SACKS[0], CB[1] - SACKS[1]], lid: 0.3 });
  else { kat(CB[0] - 0.4, CB[1] - 0.1, { pose: 'sit', lid: 0.35, smile: 0.6, look: 0.4 }); prop('ratRow', CB[0] + 0.05, DECK, CB[1] + 0.05, { n: 1, w: 0.3 }); }
  at('captain', CB, { ...cross('captain'), brows: t > B.drop ? 'shock' : 'angry', look: -0.4, eyeY: -0.8, mute: true }, 0, 0.15);
  cam(S, c, [lerp(-2.45, -2.25, E(k)), DECK + 1.0, 3.1], [-1.15, DECK + 0.75, 0.35], 48);
  finish(S, c, V(-1.3, 2, 0)); return GR();
});
cutI(S_('b14', -0.1), 'b14: suddenly it made sense: the fish was the cat; the holes were rats; lots of rats', (W, t, k, c) => {
  const I = below(W, t, 'day', { fish: 2 }), u = U(B.rats - 0.2, END('b14', 0.6), t);
  if (u > 0) prop('ratsI', -4.8, 0.005, 1.25, { t: t - B.rats, n: 7, dir: 1 });
  camW(c, [-3.4, 0.55, 2.75], [-5.4, 0.3, 1.0], 44);
  finish(null, c, null); return ING();
});
cutP(S_('b15', -0.1), "b15: rats were a ship's worst enemy: the food, the ropes, the sails; one pair becomes hundreds a year", picShot('ratsMul', (t) => ({ k: lerp(0, 0.45, U(S_('b15', 0), W_('b15', 'one', 0, -0.2), t)) + 0.55 * U(W_('b15', 'one', 0, -0.2), END('b15', 0.3), t) })));
cutP(S_('b16', -0.1), 'b16: ships have carried cats for thousands of years; the British Navy until 1975', picShot('navyCats', (t) => ({ k: U(S_('b16', 0), END('b16', 0.4), t) })));
cut(S_('b17', -0.1), 'b17: by the end of the day, eleven rats (in a row on the deck; Crane still says he has to go)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.35), tint: [1.02, 0.98, 0.94] });
  prop('ratRow', 1.9, DECK, 1.55, { n: 11 });
  kat(3.25, 1.5, { pose: 'sit', lid: 0.3, smile: 0.5, tail: 'up' });
  at('captain', [1.05, 0.55], { ...cross('captain'), brows: 'angry', look: 0.5, mute: true });
  at('finn', [2.3, 0.15], { ...rest, happyEyes: 1, smile: 0.8, look: 0.4, mute: true });
  cam(S, c, [lerp(1.75, 2.0, E(k)), DECK + 1.25, 3.55], [2.05, DECK + 0.7, 0.9], 46); glowSun(S, c, 0.3);
  finish(S, c, V(2.4, 2, 1.2)); return GR();
});
cut(W_('b17', 'but', 0, -0.2), 'b17: but then the cat started acting strange', (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.35), tint: [1.02, 0.98, 0.94] });
  kat(3.25, 1.5, { pose: 'sit', ears: 0.0, pupil: 1, look: Math.sin(t * 3) * 0.8, turn: Math.sin(t * 3) * 0.4, tail: 'up' });
  cam(S, c, [3.95, DECK + 0.45, 2.55], [3.25, DECK + 0.36, 1.5], 34);
  finish(S, c, V(3.25, 2, 1.5)); return GR();
});
cut(S_('b18', -0.1), 'b18: he raced up and down the deck, washed behind his ears, and his tail went big and fluffy', (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.4), tint: [1.02, 0.97, 0.93] });
  const wash = W_('b18', 'washed', 0, -0.2), puff = W_('b18', 'tail', 0, -0.3);
  if (t < wash) { const u = U(S_('b18', 0), wash, t), x = 4.4 - 5.4 * Math.abs(Math.sin(u * PI * 1.0)); kat(x, 1.45, { pose: 'side', gait: 'run', ph: t * 15, head: Math.cos(u * PI) > 0 ? -1 : 1, ears: 0.2 });
    cam(S, c, [1.3, DECK + 1.05, 3.5], [1.2, DECK + 0.4, 1.2], 52); }
  else if (t < puff) { kat(2.3, 1.45, { pose: 'sit', pawR: [0.12 + 0.02 * Math.sin(t * 12), 0.46], lick: 0, tilt: 0.3, lid: 0.5, ears: 0.3 });
    cam(S, c, [2.2, DECK + 0.45, 2.7], [2.3, DECK + 0.36, 1.45], 34); }
  else { kat(2.3, 1.45, { pose: 'sit', tail: 'puff', ears: 0.15, pupil: 1, turn: -0.3 });
    cam(S, c, [2.1, DECK + 0.45, 2.8], [2.3, DECK + 0.4, 1.45], 36); }
  glowSun(S, c, 0.3); finish(S, c, V(2.3, 2, 1.45)); return GR();
});
cut(S_('b19', -0.15), "b19: Haldor — Uh oh. Captain, look at the cat. There's a storm coming.", (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.45), tint: [1.02, 0.97, 0.93] });
  const b = at('bosun', [1.75, 0.45], (g) => ({ ...worried, armR: arm2(1.1, 0.1, { point: true }), sweat: 1, look: 0.4 }));
  at('captain', [1.15, -0.85], { ...cross('captain'), look: 0.5, mute: true });
  kat(2.3, 1.45, { pose: 'sit', tail: 'puff', ears: 0.15, pupil: 1 });
  cu(S, c, b, { d: 2.4, fov: 40, side: -0.45, dy: -0.35 });
  finish(S, c, V(1.75, 2, 0.45)); return GR();
});
cut(S_('b20', -0.15), "b20: Crane — Nonsense. There isn't a cloud in the sky.", (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.45), tint: [1.02, 0.97, 0.93] });
  const cr = at('captain', [1.15, -0.85], (g) => ({ armL: arm2(-1.9 - 0.3 * g, 0.3), armR: [0.2, -0.1], brows: null, smile: 0.3, look: -0.3, eyeY: 0.5 }));
  cu(S, c, cr, { d: 2.0, fov: 36, side: 0.45, dy: -0.15, up: -0.15 }); glowSun(S, c, 0.3);
  finish(S, c, V(1.15, 2, -0.85)); return GR();
});
cut(S_('b21', -0.2), "b21: there wasn't; not yet (the Kestrel, wide; far off, one dark cloud)", (W, t, k, c) => {
  const S = deck(W, t, { atmo: mixA(A15.day, A15.gold, 0.5), wind: 0.6 });
  prop('cloud', lerp(-260, -250, k), -2, -330, { t, raw: true, opacity: 0.9 });
  camW(c, [lerp(18, 16, k), 5.5, lerp(26, 24, k)], [-6, 4, -20], 44); glowSun(S, c, 0.3);
  finish(S, c, null); return GR();
});

// ===== act 3: the storm
cutP(S_('c1', -0.1), "c1: a sailors' saying: a frisky cat has a gale in its tail", picShot('gale', (t) => ({ k: U(S_('c1', 0), END('c1', 0.3), t) })));
cutP(S_('c2', -0.1), 'c2: cats may feel the air change, hours before a storm', picShot('pressure', (t) => ({ k: U(S_('c2', 0), END('c2', 0.4), t) })));
cut(S_('c3', -0.15), 'c3: three hours later the sky turned black; wind, rain sideways, bigger waves', (W, t, k, c) => {
  const u = U(S_('c3', 0), B.storm + 0.8, t), S = deck(W, t, { atmo: mixA(mixA(A15.day, A15.gold, 0.5), A15.storm, E(u)), wind: lerp(0.6, 1, u), flag: lerp(0.4, 1, u), roll: lerp(0.3, 1.6, u), heel: 0.06 * u * Math.sin(t * 0.5), tint: [lerp(1, TST[0], u), lerp(1, TST[1], u), lerp(1, TST[2], u)] });
  camW(c, [lerp(-24, -21, k), lerp(6.5, 6, k), lerp(20, 18, k)], [0, 3, 0], 44);
  if (u > 0.6) rainOn(S, c, 0.75 * U(0.6, 1, u));
  finish(S, c, null); return mixG(u);
});
const mixG = (u) => { const a = GR(), b = STG(); const o = {}; for (const k of Object.keys(a)) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], u)) : typeof a[k] === 'number' ? lerp(a[k], b[k], u) : a[k]; return o; };
cut(S_('c4', -0.15), 'c4: Crane — Close the hatches! Tie everything down! (at the wheel, in the rain)', (W, t, k, c) => {
  const S = storm(W, t);
  const cr = put('captain', ...WHEEL_AT, (g) => ({ armL: { reach: [-0.34, 0.95] }, armR: g > 0.1 ? arm2(2.0, 0.2, { point: true }) : { reach: [0.34, 0.95] }, brows: 'angry', shout: true, look: 0.5 }), QDECK);
  cuA(S, c, cr, 0.25, { d: 2.4, fov: 38, dy: -0.25 });
  rainOn(S, c);
  finish(S, c, V(WHEEL_AT[0], 4, 0)); return STG();
});
const PCAT = [-0.1, -3.4];   // the cat by the port rail in the storm (between the port guns at -1.2 and 3.0)
cut(S_('c5', -0.15), 'c5: everyone ran to work; nobody was watching the cat', (W, t, k, c) => {
  const S = storm(W, t);
  const ru = U(S_('c5', -0.2), END('c5', 0.3), t);
  put('bosun', lerp(3.2, -1.6, ru), 0.35, run(t * 10, { dir: -1, brows: 'angry', mouth: 0.3, mute: true }));
  put('finn', lerp(-1.4, 3.4, ru), 1.1, run(t * 11 + 1, { dir: 1, brows: 'worried', mute: true }));
  put('ruth', lerp(3.6, 0.2, ru), -1.35, run(t * 10.5 + 2, { dir: -1, brows: 'angry', mute: true }));
  if (t > W_('c5', 'nobody', 0, -0.3)) kat(...PCAT, { pose: 'sit', wet: true, ears: 0.6, mood: 'worried', tail: 'wrap' });
  cam(S, c, [lerp(0.2, -0.1, E(k)), DECK + 1.8, 3.45], [-0.05, DECK + 0.6, -1.6], 54);
  rainOn(S, c); finish(S, c, V(1.4, 2, 0)); return STG();
});
cut(S_('c6', -0.1), 'c6: a big wave crashed over the side; when it was gone, so was the cat', (W, t, k, c) => {
  const S = storm(W, t), u = U(B.wave - 0.4, B.wave + 2.2, t);
  if (t < B.wave + 0.6) kat(...PCAT, { pose: 'sit', wet: true, ears: 0.6, mood: 'worried', pupil: t > B.wave - 0.2 ? 1 : 0.5 });
  prop('wave', PCAT[0], DECK - 1.2, -4.7, { u, t, raw: true, tint: [0.8, 0.85, 0.95] });
  cam(S, c, [-0.15, DECK + 1.35, lerp(-0.6, -0.9, E(k))], [PCAT[0], DECK + 0.95, -3.6], 40);
  rainOn(S, c); finish(S, c, V(PCAT[0], 2, -3)); return STG();
});
cut(S_('c7', -0.15), "c7: Finn — Captain, look! The cat fell in! He's in the water!", (W, t, k, c) => {
  const S = storm(W, t);
  const f = put('finn', 0.55, -3.25, (g) => ({ armL: { reach: [-0.3, 1.0] }, armR: arm2(1.25, 0.4, { point: true }), brows: 'shock', shout: true, look: 0.6, eyeY: -0.6 }));
  cuA(S, c, f, -0.9, { d: 2.0, fov: 38, dy: -0.2 });
  rainOn(S, c); finish(S, c, V(0.7, 2, -3)); return STG();
});
// the cat in the sea off the port side (world space; the ship sits at the origin)
const SW = [1.6, -5.4];
// the rope's end in the water by the cat, in ship space (the ship rolls in the storm; the sea does not)
const ROPEW = (S) => { S.ship.group.updateMatrixWorld(true); return S.ship.group.worldToLocal(V(SW[0] - 0.25, 0.05, SW[1])); };
cut(S_('c8', -0.1), 'c8: one little white head in the waves, swimming as hard as he could', (W, t, k, c) => {
  const S = storm(W, t);
  prop('catW', SW[0] + 0.2 * Math.sin(t * 0.7), 0.02 + 0.05 * Math.sin(t * 1.3), SW[1], { pose: 'swim', s: 0.9, t, wet: true });
  camW(c, [SW[0] + 0.9, 1.05, SW[1] - lerp(2.4, 2.0, E(k))], [SW[0], 0.2, SW[1]], 28);
  rainOn(S, c, 0.65); finish(S, c, null); return STG();
});
cut(S_('c9', -0.1), 'c9: you grabbed a rope and threw the end into the sea (Finn at the port rail, side on)', (W, t, k, c) => {
  const S = storm(W, t), u = U(B.rope - 0.2, B.rope + 0.25, t);
  // side on: the sea is screen-right; Finn swings the coil back, then throws it out over the rail
  put('finn', 1.2, -3.5, { view: 'side', dir: 1, lean: 0.1 * u, armL: arm2(-0.4 + 1.6 * u, 0.2), armR: u > 0.5 ? arm2(1.5, 0.1, { hold: ropeEnd(0.55, -0.5) }) : arm2(-0.9 + 1.2 * u, 0.4, { hold: ropeEnd(-0.25, -0.35) }), legL: [0.25, -0.05], legR: [-0.2, -0.05], brows: 'angry', mouth: 0.4, mute: true });
  cam(S, c, [lerp(3.7, 3.5, E(k)), DECK + 1.3, -2.45], [1.25, DECK + 1.05, -3.75], 44);
  rainOn(S, c); finish(S, c, V(1.2, 2, -3.5)); return STG();
});
cut(B.rope + 0.3, 'c9: ... right next to him (the rope end lands in the water by the cat)', (W, t, k, c) => {
  const S = storm(W, t), u = U(B.rope + 0.2, B.rope + 0.7, t);
  const a = V(1.5, DECK + 1.05, -4.0), w = ROPEW(S).add(V(0.6 * (1 - u), 0.3 * (1 - u), 0.5 * (1 - u)));
  line(ROPE, a, w);
  prop('catW', SW[0], 0.02 + 0.05 * Math.sin(t * 1.3), SW[1], { pose: 'swim', s: 0.9, t, wet: true, ears: 0.5 + 0.4 * u });
  camW(c, [SW[0] + 0.8, 1.0, SW[1] - lerp(2.2, 1.9, E(k))], [SW[0] - 0.15, 0.35, SW[1]], 32);
  rainOn(S, c, 0.6); finish(S, c, null); return STG();
});
cut(S_('c10', -0.1), 'c10: he grabbed it with his claws and climbed, up the rope, up the side of the ship', (W, t, k, c) => {
  const S = storm(W, t), u = U(B.climb, B.onDeck - 0.2, t);
  const a = V(1.5, DECK + 1.05, -4.0), w = ROPEW(S);
  line(ROPE, a, w);
  if (t < B.climb) prop('catW', SW[0] - 0.2, 0.05, SW[1], { pose: 'swim', s: 0.9, t, wet: true, ears: 0.9 });
  else { const p = w.clone().lerp(a, E(u) * 0.97); kat(p.x, p.z + 0.12, { pose: 'side', gait: 'walk', ph: t * 9, rot: 1.45, rotY: 0.15, wet: true, ears: 0.8, head: 1, lift: 0.3 }, p.y - 0.3); }
  cam(S, c, [1.3, lerp(DECK - 1.1, DECK + 0.2, E(u)), -7.4], [1.5, lerp(DECK - 1.2, DECK + 0.5, E(u)), -4.4], 38);
  rainOn(S, c); finish(S, c, null); return STG();
});
cut(W_('c10', 'soaking', 0, -0.2), 'c10: onto the deck: soaking wet, and very, very cross', (W, t, k, c) => {
  const S = storm(W, t, { roll: 1.0 });
  kat(1.4, -2.9, { pose: 'sit', wet: true, mood: 'cross', ears: 0.85, hiss: t > B.onDeck + 0.2 && t < B.onDeck + 1.4 ? 1 : 0, mouth: t > B.onDeck + 0.2 && t < B.onDeck + 1.4 ? 0.8 : 0 });
  cam(S, c, [1.5, DECK + 0.42, -1.75], [1.4, DECK + 0.33, -2.9], 34);
  rainOn(S, c, 0.6); finish(S, c, V(1.4, 2, -2.9)); return STG();
});
cutP(S_('c11', -0.1), 'c11: that really happened, to a ship\'s cat called Trim: he swam back and climbed up a rope', picShot('trimRope', (t) => ({ k: U(W_('c11', 'swam', 0, -0.3), END('c11', 0.2), t) })));
cutP(S_('c12', -0.1), 'c12: Trim sailed round Australia with Matthew Flinders; his statue is in Sydney', picShot('australia', (t) => ({ k: lerp(0, 0.6, U(S_('c12', 0), W_('c12', 'today', 0, -0.2), t)) + (t > W_('c12', 'today', 0, -0.2) ? 0.4 : 0) })));
cut(S_('c13', -0.15), "c13: Haldor — Come here, you. Let's get you dry.", (W, t, k, c) => {
  const S = storm(W, t, { roll: 0.8 });
  const b = put('bosun', 0.9, -2.2, { ...holdCat('bosun', { wet: true, mood: 'cross', ears: 0.7 }), smile: 0.5, look: -0.1, eyeY: -0.4 });
  cu(S, c, b, { d: 2.0, fov: 36, side: 0.35, dy: -0.32 });
  rainOn(S, c, 0.45); finish(S, c, V(0.9, 2, -2.2)); return STG({ exposure: 1.25 });
});
// the next port: the far coast ahead, a little to starboard (world)
const COAST = [130, -1, 260];
cut(S_('c14', -0.4), 'c14: the storm blew out by morning; the sun came up; land, right ahead', (W, t, k, c) => {
  const S = dawn(W, t), u = U(B.land2 - 0.6, B.land2 + 1.5, t);
  prop('coast', ...COAST, { raw: true, haze: 0.35, opacity: 0.25 + 0.75 * E(u), tint: [1.0, 0.9, 0.86] });
  camW(c, [lerp(-20, -17, k), 6.0, lerp(-12, -11, k)], [40, 2, 70], 42); glowSun(S, c, 0.5);
  finish(S, c, null); return DAWNG();
});
cut(S_('c15', -0.15), 'c15: the next port; Crane had made a promise: the cat goes ashore', (W, t, k, c) => {
  const S = dawn(W, t);
  prop('coast', ...COAST, { raw: true, haze: 0.3, tint: [1.0, 0.9, 0.86] });
  at('captain', RAILP.captain, { ...cross('captain'), look: -0.5, eyeY: -0.6, brows: 'angry', mute: true });
  kat(RAILP.captain[0] - 0.6, RAILP.captain[1] - 0.95, { pose: 'sit', look: 0.5, turn: 0.3, eyeY: 0.6 });
  cam(S, c, [lerp(4.1, 4.3, E(k)), DECK + 1.2, -0.9], [4.3, DECK + 1.0, 2.6], 44); glowSun(S, c, 0.4);
  finish(S, c, V(4.3, 2, 2.4)); return DAWNG();
});

// ===== act 4: the port
cut(S_('d1', -0.1), 'd1: Crane picked up the cat and walked to the rail', (W, t, k, c) => {
  const S = deck(W, t), u = U(S_('d1', 0.4), END('d1', 0.2), t);
  prop('coast', ...COAST, { raw: true, haze: 0.25 });
  const x = lerp(3.7, RAILP.captain[0], u), z = lerp(0.95, RAILP.captain[1], u);
  const hy = LOOKS.captain.neck - 0.3, carry = { armL: { reach: [0.3, hy], hold: catHeld({ dx: -0.03 }) }, armR: { reach: [0.33, hy - 0.02] } };
  put('captain', x, z, u > 0 && u < 1 ? walk(t * 7, { dir: -1, ...carry, brows: 'angry', mute: true }) : { ...holdCat('captain'), brows: 'angry', look: 0.4, mute: true });
  cam(S, c, [lerp(3.3, 3.9, E(u)), DECK + 1.4, lerp(-1.3, -0.4, E(u))], [lerp(3.8, 4.5, E(u)), DECK + 1.15, lerp(1.0, 2.8, E(u))], 40); glowSun(S, c, 0.2);
  finish(S, c, V(3.4, 2, 2)); return GR();
});
cut(S_('d2', -0.15), 'd2: Finn — Captain, please! He caught the rats. He warned us about the storm.', (W, t, k, c) => {
  const S = deck(W, t);
  prop('coast', ...COAST, { raw: true, haze: 0.25 });
  at('captain', RAILP.captain, { ...holdCat('captain'), brows: 'angry', look: -0.4, mute: true });
  const f = at('finn', RAILP.finn, (g) => ({ armL: { reach: [-0.08, 0.95] }, armR: { reach: [0.08, 0.97] }, brows: 'worried', look: 0.5, ...(g > 0.25 ? { armR: arm2(1.0 + 0.3 * g, 0.4) } : {}) }));
  cuA(S, c, f, PI - 0.35, { d: 2.3, fov: 40, dy: -0.25 }); glowSun(S, c, 0.2);
  finish(S, c, V(4.2, 2, 2.4)); return GR();
});
cut(S_('d3', -0.15), 'd3: Haldor — And he keeps the ghosts away! Everybody knows that.', (W, t, k, c) => {
  const S = deck(W, t);
  prop('coast', ...COAST, { raw: true, haze: 0.25 });
  const b = at('bosun', RAILP.bosun, (g) => ({ armL: [-0.2, 0.1], armR: arm2(2.5, 0.1, { point: true }), brows: null, smile: 0.4, look: -0.3, nod: g }));
  cu(S, c, b, { d: 2.1, fov: 36, side: -0.4, dy: -0.15 }); glowSun(S, c, 0.2);
  finish(S, c, V(5.3, 2, 1.8)); return GR();
});
cutP(S_('d4', -0.1), 'd4: in Japan, sailors believed a three-coloured cat brought luck and kept away the ghosts of the sea', picShot('japan', (t) => ({ k: U(W_('d4', 'in', 0, -0.2), END('d4', 0.3), t) })));
cut(S_('d5', -0.1), 'd5: Crane looked at the cat', (W, t, k, c) => {
  const S = deck(W, t);
  const cr = at('captain', RAILP.captain, { ...holdCat('captain', { mood: null, lid: 0, pupil: 1, smile: 0.2 }), brows: 'angry', look: 0, eyeY: -0.5, mute: true });
  cuA(S, c, cr, PI - 0.2, { d: 1.6, fov: 34, dy: -0.25 }); glowSun(S, c, 0.2);
  finish(S, c, V(4.6, 2, 3)); return GR();
});
cut(W_('d5', 'cat', 1, -0.1), 'd5: the cat looked at Captain Crane (big round eyes)', (W, t, k, c) => {
  const S = deck(W, t);
  const cr = at('captain', RAILP.captain, { ...holdCat('captain', { mood: null, lid: 0, pupil: 1, smile: 0.2, tilt: 0.15 * Math.sin(t * 0.8) }), brows: 'angry', look: 0, eyeY: -0.5, mute: true });
  const p = cr.group.position, h = p.y + LOOKS.captain.neck - 0.25;
  cam(S, c, [p.x + 0.1, h, p.z - lerp(0.9, 0.75, E(k))], [p.x + 0.05, h, p.z], 30); glowSun(S, c, 0.2);
  finish(S, c, V(4.6, 2, 3)); return GR();
});
cut(S_('d6', -0.15), "d6: Crane — Fine. He can stay. But he is not sleeping in my cabin.", (W, t, k, c) => {
  const S = deck(W, t), st = t > B.stay + 0.4;
  prop('coast', ...COAST, { raw: true, haze: 0.25 });
  const cr = at('captain', RAILP.captain, st ? { ...hips('captain'), brows: 'angry', look: -0.3 } : { ...holdCat('captain', { mood: null, smile: 0.4, lid: 0.3 }), brows: null, look: -0.2 });
  if (st) kat(RAILP.captain[0] - 0.5, RAILP.captain[1] - 0.6, { pose: 'sit', lid: 0.45, smile: 0.7, tail: 'up' });
  at('finn', RAILP.finn, t > B.stay ? { ...cheer(t), mute: true } : { ...rest, brows: 'worried', mute: true });
  cam(S, c, [4.3, DECK + 1.3, -0.4], [4.35, DECK + 1.05, 2.5], 40); glowSun(S, c, 0.2);
  finish(S, c, V(4.3, 2, 2.4)); return GR();
});
cut(S_('d7', -0.1), 'd7: the cat joined the crew: within a week, the best spot in the sun', (W, t, k, c) => {
  const S = deck(W, t);
  kat(2.3, 1.0, { pose: 'loaf', lid: 0.8, smile: 0.7 });
  cam(S, c, [lerp(2.2, 2.35, E(k)), DECK + 0.6, 2.4], [2.3, DECK + 0.2, 1.0], 36); glowSun(S, c, 0.4);
  finish(S, c, V(2.3, 2, 1)); return GR({ bloom: 0.25 });
});
cut(W_('d7', 'first', 0, -0.2), 'd7: the first fish of every catch', (W, t, k, c) => {
  const S = deck(W, t);
  at('finn', ST.finn, { armR: { reach: [0.42, 0.62], hold: fishHeld() }, armL: [-0.2, 0.1], smile: 0.8, look: 0.5, eyeY: -0.5, mute: true });
  kat(ST.finn[0] + 0.55, ST.finn[1] + 0.35, { pose: 'sit', pawL: [-0.1, 0.4 + 0.03 * Math.sin(t * 6)], pupil: 1, look: 0.6, eyeY: 0.5, tail: 'up' });
  cam(S, c, [ST.finn[0] + 0.15, DECK + 1.0, ST.finn[1] + 1.75], [ST.finn[0] + 0.3, DECK + 0.65, ST.finn[1]], 44); glowSun(S, c, 0.3);
  finish(S, c, V(ST.finn[0], 2, ST.finn[1])); return GR();
});
cutI(W_('d7', 'and', 1, -0.15), "d7: ... and Captain Crane's chair", (W, t, k, c) => {
  const I = cabin(W, t);
  katI(CAB.chair[0], CAB.chair[1], { pose: 'loaf', lid: 0.7, smile: 0.7 }, 0.49);
  inn('captain', CRANE_CH, { ...hips('captain'), brows: 'angry', look: 0.5, eyeY: -0.5, mute: true });
  CHAIRCAM(c, k);
  finish(null, c, null); return ING({ exposure: 1.15 });
});
cut(S_('d8', -0.1), "d8: then one morning something else went missing: Captain Crane's hat", (W, t, k, c) => {
  const S = deck(W, t), off = t > B.hat - 0.2;
  const cr = at('captain', ST.captain, off ? { hatOff: true, armL: { reach: [-0.06, LOOKS.captain.neck + LOOKS.captain.headR * 1.9] }, armR: [0.3, -0.1], brows: 'shock', wide: 1, look: 0.3, mute: true } : { ...rest, mute: true, hatOff: true, look: 0.2 });
  cu(S, c, cr, { d: lerp(2.6, 1.9, E(k)), fov: 34, up: 0.05, dy: -0.12 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});
cut(S_('d9', -0.15), 'd9: Crane — Where is my hat? Who took my hat?', (W, t, k, c) => {
  const S = deck(W, t);
  const cr = at('captain', ST.captain, (g) => ({ hatOff: true, armL: arm2(-1.2 - 0.3 * g, 0.3), armR: arm2(1.2 + 0.3 * g, -0.3), brows: 'angry', shout: true, look: 0.1 }));
  at('bosun', ST.bosun, { ...worried, look: -0.4, hatOff: false, mute: true });
  cu(S, c, cr, { d: 2.4, fov: 38, side: 0.5, dy: -0.3 }); glowSun(S, c, 0.2);
  finish(S, c, V(ST.captain[0], 2, ST.captain[1])); return GR();
});
cut(S_('d10', -0.1), 'd10: you searched the whole ship (Finn looks behind the barrels)', (W, t, k, c) => {
  const S = deck(W, t);
  prop('sacksD', SACKS[0], DECK, SACKS[1], { holes: true });
  at('finn', [SACKS[0] + 0.75, SACKS[1] + 0.25], { view: 'side', dir: -1, lean: 0.3, armL: { reach: [0.5, 0.75] }, armR: { reach: [0.55, 0.9] }, look: 0.5, eyeY: -0.6, brows: 'worried', mute: true });
  cam(S, c, [-1.6, DECK + 1.3, 0.25], [-2.55, DECK + 0.65, -2.3], 46); glowSun(S, c, 0.2);
  finish(S, c, V(-2.4, 2, -2.3)); return GR();
});
cutI(W_('d10', 'in', 0, -0.2), "d10: ... in the captain's cabin, under the bed (Finn kneels and looks)", (W, t, k, c) => {
  const I = cabin(W, t);
  inn('finn', [CABIN.x + 0.6, 1.05], kneel(-1, { armL: { reach: [0.4, 0.2] }, armR: { reach: [0.5, 0.25] }, look: -0.6, eyeY: -0.8, brows: t > B.found ? 'shock' : 'worried', wide: t > B.found ? 1 : 0, mute: true }));
  prop('hat', ...[CAB.hat[0], 0.0, CAB.hat[1]], { t, kits: 0, lid: 1 });
  camW(c, [CABIN.x + 1.45, 0.6, -0.45], [CABIN.x + 1.0, 0.32, 1.9], 50);
  finish(null, c, null); return ING({ exposure: 1.15 });
});
cutI(B.found, 'd10: the hat, with the cat curled up inside it', (W, t, k, c) => {
  const I = cabin(W, t);
  prop('hat', CAB.hat[0], 0.0, CAB.hat[1], { t, kits: 0, lid: 0.95 });
  camW(c, [CAB.hat[0] - 0.05, 0.28, CAB.hat[1] - lerp(1.35, 1.1, E(k))], [CAB.hat[0], 0.2, CAB.hat[1]], 34);
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutI(S_('d11', -0.15), 'd11: and five tiny kittens', (W, t, k, c) => {
  const I = cabin(W, t), u = U(S_('d11', 0), END('d11', 1.0), t);
  prop('hat', CAB.hat[0], 0.0, CAB.hat[1], { t, kits: 5, lid: 0.95, open: [u > 0.3, u > 0.6, u > 0.2, u > 0.8, u > 0.45] });
  camW(c, [CAB.hat[0], 0.3, CAB.hat[1] - lerp(1.05, 0.85, E(k))], [CAB.hat[0], 0.2, CAB.hat[1]], 34);
  finish(null, c, null); return ING({ exposure: 1.2 });
});
cutI(S_('d12', -0.1), "d12: he wasn't a he; she was a she (the crew crowd round the bed)", (W, t, k, c) => {
  const I = cabin(W, t);
  prop('hat', ...[CAB.out[0], 0.0, CAB.out[1]], { t, kits: 5, lid: 0.6, open: [1, 1, 0, 1, 1] });
  inn('captain', [CABIN.x + 0.45, 0.85], { hatOff: true, ...rest, brows: 'shock', wide: 1, mouth: 0.4, round: 1, look: 0.5, eyeY: -0.8, mute: true });
  inn('bosun', [CABIN.x + 2.15, 0.55], { armL: [-0.9, 0.5], armR: [0.9, 0.5], brows: 'shock', wide: 1, mouth: 0.6, round: 1, look: -0.5, eyeY: -0.8, mute: true });
  inn('finn', [CABIN.x + 1.6, 1.15], kneel(1, { armL: { reach: [0.4, 0.25] }, armR: { reach: [0.5, 0.3] }, happyEyes: 1, smile: 0.9, look: -0.3, eyeY: -0.8, mute: true }));
  camW(c, [CABIN.x + 1.15, 1.75, -1.25], [CABIN.x + 1.2, 0.6, 1.2], 56);
  finish(null, c, null); return ING({ exposure: 1.15 });
});
cutP(W_('d12', 'that', 0, -0.2), "d12: that's why she was eating so much: she was eating for six", picShot('six', (t) => ({ k: U(W_('d12', 'that', 0, -0.2), END('d12', 0.3), t) })));
cutP(S_('d13', -0.1), 'd13: a cat with three colours, white, orange and black, is almost always a girl; it is in their genes', picShot('calico', (t) => ({ k: U(W_('d13', 'cat', 0, -0.3), END('d13', 0.3), t) })));
cutI(S_('d14', -0.15), "d14: Haldor — Five kittens! That's five more ghost catchers!", (W, t, k, c) => {
  const I = cabin(W, t);
  const b = inn('bosun', [CABIN.x + 2.0, 0.7], (g) => ({ ...cheer(t), happyEyes: 0, smile: 0.9, look: -0.3 }));
  cuI(c, b, { d: 2.0, fov: 38, ang: -0.3, dy: -0.25 });
  finish(null, c, null); return ING({ exposure: 1.15 });
});
cutI(S_('d15', -0.15), "d15: Crane — In my hat. Of course it's my hat.", (W, t, k, c) => {
  const I = cabin(W, t);
  const cr = inn('captain', [CABIN.x + 0.45, 0.85], (g) => ({ hatOff: true, armL: { reach: [-0.1, LOOKS.captain.neck + 0.05] }, armR: [0.4 + 0.3 * g, 0.3], brows: 'worried', lid: 0.45, look: 0.3, eyeY: -0.5 }));
  cuI(c, cr, { d: 1.8, fov: 34, ang: 0.25, dy: -0.15 });
  finish(null, c, null); return ING({ exposure: 1.15 });
});

// ===== the true part (golden evening)
cut(S_('e1', -0.4), "e1: ship's cats were real; almost every sailing ship had one (the Kestrel at sunset)", (W, t, k, c) => {
  const S = golden(W, t);
  camW(c, [lerp(26, 23, k), lerp(7, 6.5, k), lerp(-20, -18, k)], [0, 3, 0], 42); glowSun(S, c, 0.4);
  finish(S, c, null); return GOLDG();
});
cut(W_('e1', 'some', 0, -0.2), 'e1: and some of them became famous (the cat on the deck, kittens playing)', (W, t, k, c) => {
  const S = golden(W, t);
  kat(1.45, 1.2, { pose: 'sit', lid: 0.4, smile: 0.6, tail: 'up' });
  prop('kits', 2.35, DECK, 1.5, { t });
  cam(S, c, [lerp(1.75, 1.95, E(k)), DECK + 0.75, 3.3], [1.95, DECK + 0.3, 1.3], 40); glowSun(S, c, 0.4);
  finish(S, c, V(1.95, 2, 1.3)); return GOLDG();
});
cutP(S_('e2', -0.1), 'e2: Simon, 1949: hurt under fire, kept catching rats; the only cat with the medal', picShot('simon', (t) => ({ k: lerp(0, 0.42, U(S_('e2', 0), W_('e2', 'he', 0, -0.2), t)) + (t > W_('e2', 'he', 0, -0.2) ? 0.42 + 0.58 * U(W_('e2', 'he', 0, -0.2), END('e2'), t) : 0) })));
cutP(S_('e3', -0.1), 'e3: sailors loved cats with extra toes: lucky, better at rats, better grip', picShot('paws', (t) => ({ k: lerp(0, 0.45, U(S_('e3', 0), W_('e3', 'they', 0, -0.2), t)) + (t > W_('e3', 'they', 0, -0.2) ? 0.45 + 0.55 * U(W_('e3', 'they', 0, -0.2), END('e3'), t) : 0) })));
cutP(S_('e4', -0.1), "e4: six-toed cats went from port to port; Hemingway's house: about 60 cats, half with six toes", picShot('hemingway', (t) => ({ k: lerp(0, 0.42, U(S_('e4', 0), W_('e4', 'today', 0, -0.2), t)) + (t > W_('e4', 'today', 0, -0.2) ? 0.42 + 0.58 * U(W_('e4', 'today', 0, -0.2), END('e4'), t) : 0) })));
cut(S_('e5', -0.2), "e5: the Kestrel's cat is still the boss of the ship (by the wheel; Crane steering, no hat)", (W, t, k, c) => {
  const S = golden(W, t);
  put('captain', ...WHEEL_AT, { hatOff: true, armL: { reach: [-0.34, 0.95] }, armR: { reach: [0.34, 0.95] }, smile: 0.3, look: 0.4, eyeY: -0.6, mute: true }, QDECK);
  kat(WHEEL_AT[0] + 0.75, 0.6, { pose: 'sit', lid: 0.35, smile: 0.6, tail: 'up' }, QDECK);
  prop('kits', WHEEL_AT[0] + 1.6, QDECK, 0.9, { t });
  cam(S, c, [lerp(-8.9, -9.2, E(k)), QDECK + 1.3, 2.8], [-11.0, QDECK + 0.7, 0.4], 46); glowSun(S, c, 0.5);
  finish(S, c, V(-11, 4, 0.4)); return GOLDG();
});
cut(S_('e6', -0.15), 'e6: what would you name the ship\'s cat? Tell us in the comments (Finn with a kitten, the crew waving)', (W, t, k, c) => {
  const S = golden(W, t);
  at('finn', [2.25, 1.15], { ...holdCat('finn', { s: 0.5, fur: KITF[0], mood: null, lid: 0, pupil: 1 }), smile: 0.9, look: 0, mute: true });
  at('bosun', [3.3, 0.55], { ...wave_(t, 1), smile: 0.8, look: -0.2, mute: true });
  at('captain', [1.35, 0.5], { ...wave_(t, 2), hatOff: true, smile: 0.4, look: 0.2, mute: true });
  at('ruth', [2.75, -0.35], { ...wave_(t, 3), smile: 0.8, mute: true });
  kat(2.85, 1.6, { pose: 'sit', lid: 0.3, smile: 0.6, tail: 'up' });
  cam(S, c, [lerp(2.0, 2.15, k), DECK + 1.45, 3.45], [2.3, DECK + 1.0, 0.5], 52); glowSun(S, c, 0.4);
  finish(S, c, V(2.6, 2, 0.8)); return GOLDG();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title in the video)
export function overlay() { return []; }

// ------------------------------------------------------------------ the thumbnail (film/thumb15.html, ep15/thumb.js)
// the cat at the wheel in Captain Crane's hat, Crane behind, shocked; clear sky top left for the words
export function thumbCat(W, c, v = 'a') {
  const t = 1.3, S = deck(W, t, { wind: 0.6 });
  // the cat sits on the quarterdeck just aft of the wheel in Crane's tricorne; Crane, hatless, gapes at it from behind.
  // The camera is low on the starboard side, looking across to port: the wheel to the right, open sky over the stern
  // rail on the left for the words (the stern lantern's post is hidden for the thumbnail only).
  const P = {
    a: { cam: [-10.2, 0.55, 2.9], at: [-12.0, 0.8, 0.0], fov: 36, cat: [-11.55, 0.95], cap: [-12.35, -0.45] },
    b: { cam: [-10.0, 0.5, 2.6], at: [-12.1, 0.85, 0.0], fov: 40, cat: [-11.5, 0.85], cap: [-12.4, -0.35] },
    c: { cam: [-10.6, 0.45, 2.5], at: [-11.7, 0.8, 0.0], fov: 38, cat: [-11.6, 1.0], cap: [-12.35, -0.5] },
    d: { cam: [-10.4, 0.6, 3.1], at: [-12.2, 0.85, -0.1], fov: 34, cat: [-11.5, 1.05], cap: [-12.4, -0.6] },
    // close: the cat big on the right, Crane further back
    e: { cam: [-10.5, 0.5, 2.6], at: [-12.3, 0.85, 0.9], fov: 38, cat: [-11.3, 1.45], cap: [-12.5, -0.35], lid: 0.35 },
    f: { cam: [-10.5, 0.5, 2.6], at: [-12.3, 0.85, 0.9], fov: 38, cat: [-11.3, 1.45], cap: [-12.5, -0.35], lid: 0, pupil: 1 },
    g: { cam: [-10.4, 0.45, 2.75], at: [-12.5, 0.8, 1.3], fov: 36, cat: [-11.2, 1.6], cap: [-12.6, -0.1], lid: 0.35 },
    h: { cam: [-10.6, 0.55, 2.5], at: [-12.2, 0.9, 0.6], fov: 42, cat: [-11.4, 1.3], cap: [-12.45, -0.45], lid: 0.35 },
    // the cat up on a barrel (its head level with Crane's chest), big on the right; Crane gaping behind it
    i: { cam: [-11.2, 1.1, 2.7], at: [-12.85, 1.1, 0.3], fov: 38, cat: [-12.0, 1.0], cap: [-11.8, -1.1], lid: 0.35, up: 0.82 },
    j: { cam: [-11.2, 1.1, 2.7], at: [-12.85, 1.1, 0.3], fov: 38, cat: [-12.0, 1.0], cap: [-11.8, -1.1], lid: 0, pupil: 1, up: 0.82 },
    k: { cam: [-11.25, 1.05, 2.75], at: [-12.9, 1.1, 0.35], fov: 38, cat: [-12.05, 1.0], cap: [-11.95, -1.2], lid: 0.35, up: 0.82 },
    l: { cam: [-11.4, 1.15, 2.35], at: [-12.95, 1.1, 0.2], fov: 38, cat: [-12.0, 1.0], cap: [-12.0, -0.95], lid: 0.35, up: 0.82 },
    m: { cam: [-11.4, 1.15, 2.35], at: [-12.95, 1.1, 0.2], fov: 38, cat: [-12.0, 1.0], cap: [-12.0, -0.95], lid: 0, pupil: 1, up: 0.82 },
    n: { cam: [-11.45, 1.2, 2.3], at: [-13.0, 1.15, 0.15], fov: 40, cat: [-12.0, 1.0], cap: [-12.1, -0.85], lid: 0.35, up: 0.82 },
    o: { cam: [-11.45, 1.2, 2.3], at: [-13.0, 1.15, 0.15], fov: 40, cat: [-12.0, 1.0], cap: [-12.3, -0.8], lid: 0.35, up: 0.82, tail: 'wrap' },
    p: { cam: [-11.45, 1.2, 2.3], at: [-13.05, 1.15, 0.15], fov: 40, cat: [-12.0, 1.0], cap: [-12.35, -0.75], lid: 0, pupil: 1, up: 0.82, tail: 'wrap' },
    q: { cam: [-11.45, 1.2, 2.3], at: [-12.95, 1.15, 0.15], fov: 40, cat: [-12.0, 1.0], cap: [-11.95, -0.95], lid: 0.35, up: 0.82, tail: 'wrap' },
    r: { cam: [-11.5, 1.2, 2.35], at: [-12.95, 1.15, 0.1], fov: 41, cat: [-12.05, 1.0], cap: [-11.9, -1.0], lid: 0.35, up: 0.82, tail: 'wrap' },
  }[v] || {};
  const bq = S.ship.qBarrels && S.ship.qBarrels[0];
  if (P.up && bq) { bq.visible = true; bq.position.set(P.cat[0], QDECK + 0.41, P.cat[1]); }
  for (const o of S.ship.group.children) if (o.position.x < -12.6 && o.position.x > -13.5 && Math.abs(o.position.z) < 0.2 && o.position.y > QDECK + 0.5) o.visible = false;
  kat(P.cat[0], P.cat[1], { pose: 'sit', s: 1.0, lid: P.lid ?? 0, smile: 0.8, pupil: P.pupil ?? 0.6, tail: P.tail || 'up', hat: true }, QDECK + (P.up || 0));
  put('captain', P.cap[0], P.cap[1], { hatOff: true, armL: arm2(-2.6, 0.2), armR: arm2(2.6, -0.2), brows: 'shock', wide: 1, mouth: 0.9, round: 1, look: 0.5, mute: true }, QDECK);
  cam(S, c, [P.cam[0], QDECK + P.cam[1], P.cam[2]], [P.at[0], QDECK + P.at[1], P.at[2]], P.fov); glowSun(S, c, 0.2);
  finish(S, c, V(-10.4, 4, 0.2), 10);
  return GR({ exposure: 1.08, sat: 1.32, contrast: 1.08, vignette: 0.12 });
}
