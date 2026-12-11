// LOST LEGENDS — Episode 011: MEGALODON ("What if a megalodon was still alive?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep11_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship, becalmed at the origin on a warm, clear,
// turquoise Caribbean sea; the three speakers (Finn, Captain Crane, Bosun Haldor) are on screen, mouths on their own
// voice, when they talk. Ruth and the hands never speak.
// The "megalodon" is a whale shark: a dark shape under the sea (the sea shader's beast shadow), a fin and a tail tip
// cutting the surface (cards), its back seen through the water (a flat card), and, under the sea ('uw' set), the whole
// fish from the side and its open mouth from the front (cards), with Finn swimming beside it.
// The history and the facts are whole drawn pictures ('pic' set). Cold open: no title words, the narrator speaking.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, WATERLINE } from '../ep7/ship.js';
import { A, G, sea, camS, shade, L2W, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, splash, fish as fishDraw, INK } from '../toonprops.js';
import { whaleShark, wsFront, wsTop, finCard, tailTip, tooth as toothDraw, school, scraps, bubbles, drips, picture, megaJaws } from './draw.js';
import { buildSharkWorld, buildUnder, flatCard } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05, uw: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                 // ship space -> world y (the Kestrel sits at the origin)

// ------------------------------------------------------------------ light: a warm, clear Caribbean day
const SEA = { deep: [0.0, 0.13, 0.2], sss: [0.02, 0.34, 0.36] };
const A11 = {
  calm: { ...A.day, ...SEA, amp: 0.025, cloudCover: 0.14, fogDensity: 0.0009 },
  sail: { ...A.day, ...SEA, amp: 0.05, cloudCover: 0.16 },
  sunset: { ...A.golden, amp: 0.035, deep: [0.02, 0.1, 0.14], sss: [0.08, 0.22, 0.2] },
};
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.04, bloom: 0.25, thresh: 1.0, sat: 1.2, vignette: 0.2, ...extra });
const OLD = (extra = {}) => GR({ sepia: 0.55, sat: 0.85, vignette: 0.34, contrast: 1.1, ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });
const UWG = (extra = {}) => GR({ sat: 1.18, bloom: 0.22, thresh: 0.95, vignette: 0.3, contrast: 1.04, ...extra });

// ------------------------------------------------------------------ the cast and where things are (ship space)
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'sailor', 'sailor2', 'sailor3'];
const SAY = { crane: 'captain', haldor: 'bosun', finn: 'finn' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, sailor: 4, sailor2: 5, sailor3: 6 };
// deck: guns at x -6.6, -1.2, 3.0 on both sides, the bell frame at (1.9, -1.6), barrels at (-1.1, 2.75) (-0.4, 3.0),
// crates at (6.2, 2.6) (6.3, 1.55), the mainmast at 0.6, the fore hatch x 3.7..4.9. Starboard (+z) rail z 4.0.
const RAIL = { finn: [4.7, 3.35], bosun: [5.4, 3.05] };
const TH = { bosun: [4.1, 1.2], finn: [5.0, 1.75], captain: [3.1, 0.7] };   // the tooth talk, mid-deck   // at the starboard rail, between the gun (3.0) and the crates (6.2)
const ST = { captain: [2.0, 1.2], ruth: [2.6, 0.2], bosun: [4.9, 2.2], finn: [4.6, 2.2], sailor: [-0.3, 1.0], sailor2: [2.4, -1.2], sailor3: [4.6, -0.9] };
const WYF = 0.64;                       // the waterline on Finn when he swims (Ep8)
const SWIM = { x: 5.0, z: 7.4 };       // Finn in the water off the starboard side (world)

let C = {}, PC = {}, UC = {}, FL = {}, ALL = [], ROPES = [], FLATS = [];
let NOW = 0, TINT = [1, 1, 1], WORLD = null;

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildSharkWorld(), sh = S.ship.group, UW = buildUnder();
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  C.fall = add(toon('finn', 500, { box: [2.6, 2.6] }));                 // Finn slipping over the rail (tipping, in the air)
  C.swim = add(toon('finn', 500), S.scene);                              // Finn in the water at the surface (world)
  C.finn2 = add(toon('finn', 500));                                       // a second Finn on deck (wet, later)
  // the sea cards (world): the fin and the tail tip, more fins, splashes, the dripping, the tooth close up
  PC.fin = add(propCard(2.0, 1.5, 320, (x, o) => finCard(x, o)), S.scene);
  PC.tail = add(propCard(1.4, 1.3, 260, (x, o) => tailTip(x, o)), S.scene);
  PC.fins = Array.from({ length: 12 }, () => add(propCard(2.0, 1.5, 150, (x, o) => finCard(x, o)), S.scene));
  PC.splash = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.mega = add(propCard(14.4, 17.6, 110, (x, o) => { x.save(); x.translate(0, 0.8); megaJaws(x, o); x.restore(); }), S.scene);   // the thumbnail's monster
  PC.splash2 = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.drips = add(propCard(1.0, 1.2, 300, (x, o) => drips(x, o)));
  PC.tooth = add(propCard(0.5, 0.52, 1400, (x, o) => { x.save(); x.translate(0, 0.22); x.scale(0.24, 0.24); x.rotate(o.rot || 0);
    toothDraw(x, o);
    x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 0.07; x.beginPath(); x.moveTo(0.52, 0.0); x.lineTo(0.95, -1.2); x.stroke();
    x.beginPath(); x.arc(0.48, 0.12, 0.17, 0, PI * 2); x.fillStyle = '#fbfaf5'; x.fill(); x.lineWidth = 0.03; x.stroke(); x.restore(); }));   // the toon fist (a white ball) pinching its root corner, the arm going down   // the toon fist (a white ball) round its root
  // flat cards on the sea (seen through the water): the whale shark from above (and copies), fish, the scraps
  FL.ws = flatCard(14, 6, 60, (x, o) => wsTop(x, o)); S.scene.add(FL.ws.group); FLATS.push(FL.ws.group);
  FL.many = Array.from({ length: 30 }, () => { const g = FL.ws.copy(); S.scene.add(g); FLATS.push(g); return g; });
  FL.school = flatCard(5, 4, 110, (x, o) => school(x, o)); S.scene.add(FL.school.group); FLATS.push(FL.school.group);
  FL.scraps = flatCard(3, 3, 170, (x, o) => scraps(x, o)); S.scene.add(FL.scraps.group); FLATS.push(FL.scraps.group);
  // under the sea: the whale shark from the side (near and far), its mouth from the front, Finn swimming, bubbles, fish
  const wsCard = (res) => propCard(13.6, 5.8, res, (x, o) => { x.save(); x.translate(0, 2.6); x.scale(o.dir || 1, 1); whaleShark(x, o); x.restore(); });
  UC.ws = add(wsCard(110), UW.scene); UC.wsBig = add(wsCard(240), UW.scene);
  UC.far = Array.from({ length: 6 }, () => add(wsCard(40), UW.scene));
  UC.front = add(propCard(6.8, 3.6, 220, (x, o) => wsFront(x, o)), UW.scene);
  UC.finn = add(toon('finn', 600, { box: [2.6, 2.6] }), UW.scene);
  UC.bub = add(propCard(0.6, 1.8, 300, (x, o) => bubbles(x, o)), UW.scene);
  UC.fish = add(propCard(3.0, 1.6, 160, (x, o) => { for (let i = 0; i < 12; i++) { const ph = (o.t || 0) * 1.5 + i; fishDraw(x, -1.2 + (i % 4) * 0.8 + 0.1 * Math.sin(ph), 0.3 + Math.floor(i / 4) * 0.45 + 0.05 * Math.sin(ph * 1.3), 0.9, 0, Math.sin(ph * 4) * 0.5, i % 3 ? '#f2d050' : '#8fd0e8'); } }), UW.scene);
  for (const c of [...UC.far, UC.ws, UC.wsBig, UC.front, UC.fish]) { c.mat.fog = true; c.mat.needsUpdate = true; }
  // ropes (3D): the rope thrown to Finn
  for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9 })); r.castShadow = true; S.scene.add(r); ROPES.push(r); }
  // the drawn pictures, full frame
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  pic.add(new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })));
  WORLD = { sea: S, uw: UW, pic: { scene: pic, draw(name, o) { picture(pcv.getContext('2d'), name, o); ptex.needsUpdate = true; } } };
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
const at = (id, o = {}, dx = 0, dz = 0) => put(id, ST[id][0] + dx, ST[id][1] + dz, o);
const as = (card, tid, x, z, o = {}, y = DECK) => show(C[card], tid, x, y, z, o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp && !o.mute) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...(o.tint || TINT));
}
function finish(S, cam, at, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { const o = typeof c._o === 'function' ? c._o() : c._o || {}; c.pose({ t: NOW, ...o }); if (!o.keepTint) c.tint(...(o.tint || TINT)); }
    c.face(cam);
  }
  if (FL.ws.group.visible || FL.many.some((g) => g.visible)) FL.ws.pose({ t: NOW, ...FL.ws._o });
  if (FL.school.group.visible) FL.school.pose({ t: NOW, ...FL.school._o });
  if (FL.scraps.group.visible) FL.scraps.pose({ t: NOW, ...FL.scraps._o });
  if (at && S.sun) shade(S, at, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };
function rope(i, pts, r = 0.02) { const m = ROPES[i]; m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 32, r, 6, false); m.visible = true; }
// a flat card on the sea at (x, z) heading h (0 = head to +x), o: its drawing's options
function flat(f, x, z, h = 0, o = {}, y = 0.04) { f.group.visible = true; f.group.position.set(x, y, z); f.group.rotation.set(0, h, 0); f._o = o; return f; }
function many(i, x, z, h, s = 1, y = 0.03) { const g = FL.many[i]; g.visible = true; g.position.set(x, y, z); g.rotation.set(0, h, 0); g.scale.setScalar(s); return g; }

// one frame on the sea. o: atmo, wind (0 flat sails .. 1 full), speed, beast [x, z, heading, k, len, wid]
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A11.calm;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.35, wind: o.wind ?? 0.3, flag: o.flag ?? 0.25, sand: 0, heel: o.heel || 0 });
  const U9 = S.U; U9.uAmp.value = atmo.amp;
  if (o.beast) { const [bx, bz, hd, k, len = 9, wid = 2.6] = o.beast; U9.uBeast.value.set(bx, bz, hd, k); U9.uBeastSize.value.set(len, wid); U9.uGlowColor.value.setRGB(-0.05, -0.16, -0.21); } else { U9.uBeast.value.set(0, 0, 0, 0); U9.uGlowColor.value.setRGB(0.2, 0.7, 1.6); }
  for (const c of ALL) { c.group.visible = false; c._o = {}; }
  for (const g of FLATS) { g.visible = false; g.scale.setScalar(1); }
  FL.ws._o = {}; ROPES.forEach((r) => { r.visible = false; });
  TINT = o.tint || [1, 1, 1];
  return S;
}
// one frame under the sea
function under(W, t) {
  NOW = t; for (const c of ALL) { c.group.visible = false; c._o = {}; }
  TINT = [0.86, 0.97, 1.04];
  return W.uw;
}
function finishU(W, cam) { W.uw.update(NOW, cam); finish({}, cam, null); }
function pic(W, name, o) { W.pic.draw(name, o); }
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);
const picShot = (name, o = {}, g = PICG, z = [7.8, 7.4]) => (W, t, k, c) => { pic(W, name, { t, k, ...(typeof o === 'function' ? o(t, k) : o) }); PICCAM(c, k, ...z); return g(); };

// the whale shark under the water by the ship (world): the dark shadow (the sea shader) + its spotted back (flat card)
// k: how clear it is (0 only a shadow, 1 the back right under the surface)
// a: the way it swims, the angle of its motion in the world xz plane (atan2(dz, dx)). The sea shader's shadow has its
// narrow tail at +heading, the flat card its head at +x turned by -rotation.
const SH = (x, z, a, k = 1, len = 8, wid = 2.4) => [x, z, a + PI, k, len, wid];
function shadowBack(x, z, a, k = 1, s = 1) { const g = flat(FL.ws, x, z, -a, { dark: true, depth: 0.85, alpha: 0.55 * k, t: NOW }); g.group.scale.setScalar(s); return g; }
function back(x, z, a, k, o = {}) { if (k > 0.02) flat(FL.ws, x, z, -a, { depth: 1 - k * 0.75, alpha: clamp(k * 1.6), t: NOW, ...o }); }
// the fin at (x, z) world, rising 0..1 (sinks into the sea below 1), dark until you know what it is
function fin(x, z, up = 1, o = {}) { if (up <= 0) return null; return prop('fin', x, -1.45 * (1 - E(up)) - 0.03, z, { t: NOW, wake: 0.6, ...o }); }

// ------------------------------------------------------------------ poses
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const arm2 = (a, b, extra = {}) => Object.assign([a, b], extra);
const wave = (t, k = 0) => ({ armR: [2.55, 0.25 + 0.45 * Math.sin(t * 10 + k)] });
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const point = (up = 0) => ({ armR: arm2(1.55 + up, 0.05, { point: true }) });
const scared = (t, k = 0) => ({ armL: arm2(-2.6 - 0.04 * Math.sin(t * 9 + k), 0.2), armR: arm2(2.6 + 0.04 * Math.sin(t * 9 + k), -0.2), brows: 'shock', wide: 1, mouth: 0.6, round: 0.8, lid: 0 });
const lean = (o = {}) => { const r = { lean: 0.25, armL: { reach: [0.2, 0.9] }, armR: { reach: [0.28, 0.95] }, ...o }; if (r.view !== 'side') r.lean = 0; return r; };   // at the rail, looking over (bends only in side view)
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
const toothUp = (o = {}) => ({ armR: arm2(2.3, 0.6, { hold: 'tooth' }), ...o });             // Haldor holding his tooth up
const swimUp = (t, k = 0, o = {}) => { const s = Math.sin(t * 4 + k); return { armL: [-1.5 + 0.35 * s, 0.6], armR: [1.5 + 0.35 * s, -0.6], legL: [-0.4, 0.3], legR: [0.4, -0.3], waterY: WYF, ...o }; };
// Finn swimming under the sea, flat out (head to +x in the card), kicking, holding his breath
const swimUW = (t, o = {}) => { const s = Math.sin(t * 5.5); return { view: 'side', dir: 1, spin: -PI / 2 + 0.08, lift: 0.75, armL: [2.95, 0.05 + 0.15 * s], armR: [2.75, 0.1 - 0.15 * s], legL: [0.3 * s, -0.25], legR: [-0.3 * s, -0.15], smile: 0.6, mouth: 0, happyEyes: 0, brows: 'neutral', blush: 0.25, ...o }; };

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, run, set = 'sea') => CUTS.push({ at, name, set, run });
const cutP = (at, name, run) => cut(at, name, run, 'pic');
const cutU = (at, name, run) => cut(at, name, run, 'uw');

// Finn in the water by the starboard side, at the surface (world); the hull behind him
function finnSwim(t, o = {}, dx = 0, dz = 0) { return show(C.swim, 'finn', SWIM.x + dx, -WYF + 0.04 * Math.sin(t * 2.1), SWIM.z + dz, swimUp(t, 0, o)); }

// ===== the cold open (no title words): the fin cuts the sea toward the Kestrel; the shadow slides under her
const OPEN = (t) => { const u = U(0, B.under + 1.0, t); return [lerp(36, 9, u), lerp(30, 9.5, u)]; }, OA = Math.atan2(-20.5, -27);
cut(0, 'open: a giant fin cuts the water toward the Kestrel', (W, t, k, c) => {
  const [x, z] = OPEN(t), S = deck(W, t, { beast: SH(x + 1.5 * Math.cos(OA), z + 1.5 * Math.sin(OA), OA, 1.1, 9, 2.6) });
  fin(x, z, 1, { dark: true, dir: 1, wake: 1 });
  camW(c, [lerp(13.5, 11.5, k), 0.75, lerp(32, 29.5, k)], [x - 3.5, 0.9, z - 2.0], 44); glowSun(S, c, 0.2);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cut(W_('o1', 'swimming', 0, -0.25), 'open: ... and it was swimming right under your ship', (W, t, k, c) => {
  const u = E(U(S_('o1', 2.6), END('o1', 1.2), t)), bx = lerp(1.5, 0.5, u), bz = lerp(17, -2, u), ba = Math.atan2(-19, -1), S = deck(W, t, { beast: SH(bx, bz, ba, 1.6, 14, 3.4) });
  shadowBack(bx, bz, ba, 1, 1.15);
  for (const [id, x, z] of [['finn', RAIL.finn[0], RAIL.finn[1]], ['bosun', RAIL.bosun[0], RAIL.bosun[1]]]) put(id, x, z, lean({ look: 0.3, brows: 'worried', mute: true }));
  camW(c, [lerp(-14, -12, k), 30, lerp(24, 22, k)], [1.5, 0, 2.5], 44);
  finish(S, c, V(2, 2, 2), 16); return GR();
});
cut(S_('o2', -0.2), 'open: Haldor — Megalodon! Nobody go near the water!', (W, t, k, c) => {
  const S = deck(W, t, { beast: SH(-1, 3, Math.atan2(-9, -12), 1.0, 12, 3) }), b = E(U(S_('o2'), END('o2'), t));
  put('bosun', lerp(RAIL.bosun[0], 4.6, b), lerp(RAIL.bosun[1], 1.4, b), { ...scared(t), view: 'front', shout: true, mute: false, sweat: 1, look: 0.3 });
  put('finn', 5.6, 1.5, { ...scared(t, 2), mute: true, look: -0.5 });
  cam(S, c, [5.6, DECK + 1.3, -0.4], [4.6, DECK + 1.3, 2.2], 44);
  finish(S, c, V(4.5, 2, 2)); return GR();
});
cutP(S_('o3', -0.1), 'open: a shark longer than a bus', picShot('size', (t, k) => ({ k: 0.35 + 0.65 * k })));
cutP(W_('o3', 'teeth', 0, -0.2), 'open: teeth as big as your hand', picShot('bigTooth', { k: 0 }));
cutU(W_('o3', 'by', 0, -0.2), 'open: by the end, you will be in the water with it (on purpose)', (W, t, k, c) => {
  const U_ = under(W, t), p = W_('o3', 'purpose', 0, -0.5);
  show(UC.far[0], null, lerp(8, -4, k), -7.5, -10, { t, dark: true, dir: -1 });
  show(UC.finn, 'finn', lerp(-0.6, 0.0, k), -3.2, 0, t > p ? swimUW(t, { smile: 0.9, happyEyes: 1, armR: [2.2, 0.4 + 0.4 * Math.sin(t * 9)] }) : swimUW(t));
  show(UC.bub, null, 0.7, -2.3, 0.1, { t, n: 6 });
  camW(c, [lerp(-0.6, 0.2, k), -2.4, 3.6], [lerp(0.0, 0.5, k), -3.0, -2], 50);
  finishU(W, c); return UWG();
});

// ===== act 1: a warm, blue sea
cut(S_('a1', -0.4), 'a1: once again, you are Finn', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.8, flag: 0.5, roll: 0.6 }), wv = U(S_('a1', 0.2), S_('a1', 1.8), t);
  at('finn', { ...rest, ...(wv > 0 && wv < 1 ? wave(t) : {}), smile: 0.8, look: 0.05 }); at('ruth', { ...rest, look: 0.3, smile: 0.3 }, 0, 0.6);
  cu(S, c, C.finn, { d: lerp(-2.6, -2.0, E(k)), fov: 36, up: 0.1, dy: -0.25 });
  finish(S, c, V(4, 2, 2.5)); return GR();
});
cut(S_('a2', -0.15), 'a2: sailing across the Caribbean Sea', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sail, speed: 2.2, wind: 1, flag: 0.8, roll: 0.8 });
  cam(S, c, [lerp(-26, -20, k), lerp(14, 11, k), lerp(26, 22, k)], [2, 3, 0], 42); glowSun(S, c, 0.3);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cutP(W_('a2', 'off', 0, -0.2), 'a2: off the coast of Mexico (map)', picShot('map', (t, k) => ({ k: 0.3 + 0.7 * k })));
cut(S_('a3', -0.1), 'a3: so clear you could see fish far below the ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  flat(FL.school, 6.8, 8.6, 0.2, { depth: 0.5 }).group.scale.setScalar(1.8);
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ look: 0.2, smile: 0.7, happyEyes: 1, eyeY: -0.6 }));
  camW(c, [lerp(5.2, 5.5, k), 4.6, 5.0], [6.4, -0.4, 8.8], 50);
  finish(S, c, V(4, 2, 3)); return GR();
});
cut(S_('a4', -0.15), 'a4: Haldor had a new treasure, and would not stop showing it off', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 }), sw = 0.15 * Math.sin(t * 2.2);
  put('bosun', 3.5, 1.0, { ...toothUp({ smile: 0.85, look: 0.1 + sw, happyEyes: 1 }), armR: arm2(2.4 + 0.1 * Math.sin(t * 2.2), 0.5, { hold: 'tooth' }), armL: { reach: [-0.2, 0.62] }, bob: 0.015 * Math.abs(Math.sin(t * 4.4)) });
  put('sailor', 2.4, 0.2, { ...cross('sailor'), lid: 0.55, smile: -0.25, look: 0.5 }); put('sailor2', 4.6, -0.1, { ...cross('sailor2'), lid: 0.6, smile: -0.3, look: -0.5 });
  cam(S, c, [lerp(3.4, 3.5, k), DECK + 1.35, lerp(-2.4, -2.1, k)], [3.5, DECK + 1.2, 0.8], 46);
  finish(S, c, V(3.5, 2, 0.5)); return GR();
});
cut(S_('a5', -0.15), "a5: Haldor — look at this, Finn: a real dragon's tongue", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, toothUp({ view: 'front', smile: 0.7, brows: 'angry', look: 0.5 }));
  put('finn', 5.0, 1.75, { ...rest, look: -0.5, brows: 'neutral' });
  cam(S, c, [4.4, DECK + 1.35, -1.2], [4.5, DECK + 1.25, 1.5], 38);
  finish(S, c, V(4.5, 2, 1.5)); return GR();
});
// the tooth close up in Haldor's fist (a big drawn card where his hand is)
function toothCU(S, t, c, k) {
  const ty = DECK + 1.35, tz = 0.9; prop('tooth', 4.3, ty + 0.01 * Math.sin(t * 1.3), tz, { rot: 0.05 * Math.sin(t * 1.1) });
  cam(S, c, [4.3 + lerp(0.06, -0.03, E(k)), ty + 0.24, tz - lerp(0.64, 0.54, E(k))], [4.3, ty + 0.33, tz], 36);
}
cut(S_('a6', -0.1), 'a6: grey, shaped like a triangle, edges like a saw, as big as your hand', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 }); toothCU(S, t, c, k);
  finish(S, c, V(4.3, 2, 1.0), 4); return GR({ vignette: 0.2 });
});
cut(S_('a7', -0.15), "a7: Finn — that doesn't look like a tongue. It looks like a tooth.", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('finn', 5.0, 1.75, { ...cross('finn'), brows: 'neutral', look: -0.5, tilt: 0.06 }); put('bosun', 4.1, 1.2, toothUp({ smile: 0.5, look: 0.5, mute: true }));
  cu(S, c, C.finn, { d: -1.9, fov: 34, side: -0.35, dy: -0.18 });
  finish(S, c, V(4.5, 2, 1.5)); return GR();
});
cut(S_('a8', -0.1), "a8: you were right; Haldor wasn't the first to get it wrong", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, { ...toothUp(), armR: arm2(1.2, 1.2, { hold: 'tooth' }), brows: 'angry', smile: -0.4, look: 0.1, eyeY: 0.6 });   // frowning at his tooth
  put('finn', 5.0, 1.75, { ...rest, smile: 0.6, look: -0.5, brows: 'neutral' });
  cam(S, c, [4.4, DECK + 1.35, -1.2], [4.5, DECK + 1.25, 1.5], 38);
  finish(S, c, V(4.5, 2, 1.5)); return GR();
});
cutP(S_('a9', -0.1), 'a9: tongue stones', picShot('stones', {}, OLD));
cutP(S_('a10', -0.1), 'a10: worn as lucky charms against poison', picShot('charm', {}, OLD));
cutP(S_('a11', -0.1), 'a11: 1666, fishermen in Italy, Nicolas Steno', picShot('steno', { cmp: 0 }, OLD));
cutP(S_('a12', -0.1), 'a12: the same shape: they were shark teeth', picShot('steno', (t) => ({ cmp: U(W_('a12', 'exactly', 0, -0.3), W_('a12', 'exactly', 0, 0.5), t) }), OLD, [7.4, 7.0]));
cut(S_('a13', -0.15), "a13: Crane — if that's a shark's tooth, that shark was enormous", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('captain', 3.1, 0.7, { ...cross('captain'), brows: 'neutral', look: 0.5 }); put('bosun', 4.1, 1.2, toothUp({ smile: 0.3, look: -0.5, mute: true }));
  cu(S, c, C.captain, { d: -1.9, fov: 34, side: 0.4, dy: -0.2 });
  finish(S, c, V(3.5, 2, 1)); return GR();
});
cut(S_('a14', -0.15), 'a14: Haldor — how enormous, Captain?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, { ...rest, armL: arm2(-1.4, -1.0, { hold: 'tooth' }), brows: 'worried', smile: -0.3, look: -0.4, sweat: 0.5 });
  cu(S, c, C.bosun, { d: -2.0, fov: 34, side: -0.3, dy: -0.15 });
  finish(S, c, V(4, 2, 1)); return GR();
});
cut(S_('a15', -0.15), "a15: Crane — let's just say I'm glad it's not around anymore", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('captain', 3.1, 0.7, { view: 'side', dir: 1, armL: arm2(-0.2, 0.1), armR: arm2(0.3, 0.2), brows: 'neutral', look: 0.4, lid: 0.3 });   // looking out to sea
  put('bosun', 4.1, 1.2, { ...toothUp(), armR: arm2(1.4, 1.0, { hold: 'tooth' }), brows: 'worried', mouth: 0.3, round: 0.9, look: -0.4, mute: true });
  cam(S, c, [2.4, DECK + 1.35, -1.3], [3.6, DECK + 1.25, 1.2], 40);
  finish(S, c, V(3.5, 2, 1)); return GR();
});
cutP(S_('a16', -0.15), 'a16: megalodon means BIG TOOTH', picShot('bigTooth', (t, k) => ({ k: 0.2 + 0.8 * k })));
cutP(S_('a17', -0.1), 'a17: the biggest shark that ever lived: longer than a bus, three great whites', picShot('size', (t, k) => ({ k: U(S_('a17'), S_('a17', 2.5), t) }), PICG, [7.6, 7.3]));
cutP(S_('a18', -0.1), 'a18: sharks are older than trees', picShot('ancient', (t, k) => ({ k: U(S_('a18', 0.3), END('a18', -0.5), t) })));
cut(S_('a19', -0.15), 'a19: Haldor — older than trees? even older than me?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, { view: 'front', armR: { reach: [0.05, 0.62] }, armL: arm2(-0.4, -0.6, { hold: 'tooth' }), brows: 'shock', wide: 1, look: 0.3 });   // a hand on his chest: me?
  cu(S, c, C.bosun, { d: -2.0, fov: 34, side: 0.35, dy: -0.15 });
  finish(S, c, V(4, 2, 1)); return GR();
});
cut(S_('a20', -0.15), 'a20: Crane — nothing is older than you, Haldor', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 }), joke = t > END('a20', -0.3);
  put('captain', 3.1, 0.7, { ...cross('captain'), smile: 0.5, lid: 0.3, look: 0.5 });
  put('finn', 5.0, 1.75, joke ? { ...rest, happyEyes: 1, smile: 1, mouth: 0.5, bob: 0.02 * Math.abs(Math.sin(t * 12)) } : { ...rest, look: -0.3, smile: 0.4 });
  put('bosun', 4.1, 1.2, { ...cross('bosun'), brows: 'angry', smile: -0.4, look: -0.4, mute: true });
  cam(S, c, [lerp(3.6, 3.8, k), DECK + 1.4, -1.6], [4.0, DECK + 1.2, 1.3], 44);
  finish(S, c, V(4, 2, 1)); return GR();
});
cutP(S_('a21', -0.1), 'a21: a shark skeleton is cartilage, like your nose and ears', picShot('cartilage', (t) => ({ mode: t > W_('a21', 'nose', 0, -0.4) ? 'nose' : 'shark' })));
cutP(S_('a22', -0.1), 'a22: sharks lose their teeth and grow new ones', picShot('teethRows', (t, k) => ({ k: U(S_('a22'), W_('a22', 'thousands', 0, 0), t) })));
cutP(W_('a22', 'so', 0, -0.2), 'a22: megalodon left its teeth all over the world', picShot('world', (t, k) => ({ k: 0.15 + 0.85 * k })));
cut(S_('a23', -0.15), "a23: Finn — so all that's left of the biggest shark ever is its teeth?", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('finn', 5.0, 1.75, { ...rest, armR: { reach: [-0.15, 0.62] }, brows: 'neutral', look: -0.5 }); put('bosun', 4.1, 1.2, { ...toothUp(), armR: arm2(1.3, 1.1, { hold: 'tooth' }), look: 0.5, smile: 0.2, mute: true });
  cu(S, c, C.finn, { d: -2.1, fov: 36, side: -0.45, dy: -0.2 });
  finish(S, c, V(4.5, 2, 1.5)); return GR();
});
cut(S_('a24', -0.2), "a24: that's what everybody thought", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(10, 16, 0.4, 0.35 * U(S_('a24', 1.0), END('a24'), t), 8, 2.4) });
  camW(c, [lerp(14, 12, k), 1.6, lerp(26, 23, k)], [3, 0.2, 6], 44); glowSun(S, c, 0.25);
  finish(S, c, V(2, 2, 2), 14); return GR();
});
cut(S_('a25', -0.15), 'a25: that afternoon Haldor threw the fish scraps over the side', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), tip = E(U(B.throw, B.throw + 0.6, t));
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { view: 'side', dir: 1, armR: arm2(lerp(1.0, 1.75, tip), lerp(0.3, 0.05, tip), { hold: 'bucket' }), armL: arm2(lerp(0.9, 1.6, tip), 0.2), smile: 0.5, look: 0.3, eyeY: -0.4 });
  if (t > B.throw + 0.6) flat(FL.scraps, RAIL.bosun[0] + 0.3, 5.6, 0, { swirl: 0 });
  const sp = U(B.throw + 0.6, B.throw + 1.6, t); if (sp > 0 && sp < 1) prop('splash', RAIL.bosun[0] + 0.3, 0, 5.6, { u: sp, s: 1.0 });
  cam(S, c, [3.3, DECK + 1.55, 3.55], [5.3, DECK + 0.95, 3.9], 50);
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a26', -0.15), 'a26: a minute later the water round the scraps began to swirl', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(RAIL.bosun[0] + 0.3, 6.6, 0.3, 0.6 * U(B.swirl, END('a26'), t), 6, 2) });
  flat(FL.scraps, RAIL.bosun[0] + 0.3, 5.6, 0, { swirl: U(B.swirl, B.swirl + 1.2, t) });
  camW(c, [RAIL.bosun[0] - 0.2, 4.4, 3.4], [RAIL.bosun[0] + 0.4, 0, 5.8], 44);
  finish(S, c, null); return GR();
});
cut(S_('a27', -0.15), 'a27: a long dark shadow slid out from under the Kestrel, longer than the ship', (W, t, k, c) => {
  const u = E(U(B.shadow, END('a27', 0.5), t)), bx = lerp(0, 3, u), bz = lerp(1.5, 10, u), S = deck(W, t, { wind: 0, beast: SH(bx, bz, Math.atan2(8.5, 3), 1.6, lerp(12, 17, u), lerp(2.6, 3.6, u)) });
  shadowBack(bx, bz, Math.atan2(8.5, 3), clamp(u * 1.5), lerp(1.0, 1.3, u));
  camW(c, [lerp(-8, -6, k), lerp(36, 40, k), lerp(30, 32, k)], [2, 0, 4], 44);
  finish(S, c, V(2, 2, 2), 16); return GR();
});
cut(S_('a28', -0.25), 'a28: Finn — Haldor... how big did you say megalodon was?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(3, 10, Math.atan2(8.5, 3), 1.25, 16, 3.5) });
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ view: 'front', lean: 0.12, look: 0.6, eyeY: -0.6, brows: 'worried', wide: 1 }));
  put('bosun', RAIL.bosun[0] - 0.4, RAIL.bosun[1] - 1.0, { ...rest, armR: arm2(0.3, 0.1, { hold: 'bucket' }), brows: 'shock', wide: 1, mouth: 0.4, round: 0.9, mute: true, look: -0.4 });
  cam(S, c, [lerp(4.0, 4.3, E(k)), DECK + 1.3, lerp(1.3, 1.9, E(k))], [4.6, DECK + 1.1, 3.4], 42);
  finish(S, c, V(4.5, 2, 3)); return GR();
});

// ===== act 2: the fin
cut(S_('b1', -0.2), 'b1: right beside the ship a giant fin rose out of the water', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(4.8, 7.4, 0.05, 1.2, 8, 2.4) }), up = U(B.fin, B.fin + 1.4, t);
  fin(2.6, 11.8, up, { dark: true, dir: 1, wake: 0.3 });
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ view: 'front', look: 0.3, eyeY: -0.6, brows: 'shock', wide: 1, mute: true }));
  cam(S, c, [3.5, DECK + 2.2, 1.0], [5.7, 0.9, 8.4], 46);
  finish(S, c, V(4.5, 2, 4)); return GR();
});
cut(W_('b1', 'almost', 0, -0.2), 'b1: almost as tall as you', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(4.8, 7.4, 0.05, 1.2, 8, 2.4) });
  fin(5.0 - 0.3 * k, 7.0, 1, { dark: true, dir: 1, wake: 0.3 });
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ look: 0.4, eyeY: -0.4, brows: 'shock', wide: 1, mute: true }));
  camW(c, [lerp(11, 10.4, k), 2.5, 14.5], [4.6, 2.2, 4.5], 38);
  finish(S, c, V(4.5, 2, 4), 10); return GR();
});
cut(S_('b2', -0.2), 'b2: Haldor — Megalodon! (backing away from the rail)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), b = E(U(S_('b2'), END('b2', -0.2), t));
  put('bosun', lerp(5.0, 3.8, b), lerp(2.9, 0.4, b), { ...scared(t), view: 'front', armR: arm2(2.6, -0.2, { hold: 'bucket' }), shout: true, mute: false, sweat: 1, look: 0.4 });
  cam(S, c, [lerp(4.2, 4.0, k), DECK + 1.25, -1.6], [4.4, DECK + 1.3, 1.6], 42);
  finish(S, c, V(4.4, 2, 1)); return GR();
});
cutP(S_('b3', -0.1), 'b3: if it was a megalodon, a good reason to scream', picShot('imagine', (t, k) => ({ k: 0.2 + 0.8 * k })));
cutP(S_('b4', -0.1), 'b4: the strongest bite: great white, lion, T-rex', picShot('bite', (t, k) => ({ k: U(S_('b4', 0.2), END('b4', -0.6), t) })));
cutP(S_('b5', -0.1), 'b5: it hunted whales; bite marks on old whale bones', picShot('bones', (t, k) => ({ k: U(S_('b5'), W_('b5', 'scientists', 0, 0.2), t) * 0.5 + (t > W_('b5', 'scientists', 0, -0.1) ? 0.5 : 0) })));
cut(S_('b6', -0.15), 'b6: Finn — it ate whales? what would it think of a pirate ship?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('finn', 3.4, 1.0, { ...rest, armL: arm2(-0.5, 0.4), armR: arm2(0.5, -0.4), brows: 'worried', wide: 1, look: -0.4 });
  cu(S, c, C.finn, { d: -2.0, fov: 34, side: 0.4, dy: -0.2 });
  finish(S, c, V(3.4, 2, 1)); return GR();
});
cut(S_('b7', -0.15), 'b7: Haldor — it would think: lunch, with a bosun on top', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', 3.0, 0.2, { view: 'front', armL: { reach: [-0.05, 0.6] }, armR: arm2(0.2, 0.2, { hold: 'bucket' }), brows: 'worried', smile: -0.6, look: 0.2, sweat: 1, lid: 0.3 });
  cu(S, c, C.bosun, { d: -2.0, fov: 34, side: -0.3, dy: -0.15 });
  finish(S, c, V(3, 2, 0.2)); return GR();
});
cut(S_('b8', -0.15), 'b8: Crane — nobody panic; away from the rail; Haldor, put down that bucket', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), hb = t > W_('b8', 'haldor', 0, -0.2);
  put('captain', 2.0, 0.9, { ...(hb ? point(0.1) : { armL: arm2(-1.4, 0.2), armR: arm2(1.4, -0.2) }), view: 'front', brows: 'angry', look: hb ? 0.6 : 0 });
  put('bosun', 3.0, 0.2, { view: 'front', armL: arm2(-2.8, 0.3, { hold: 'bucket' }), armR: arm2(2.2, -0.4), brows: 'shock', wide: 1, mouth: 0.3, round: 0.8, mute: true, look: -0.5 });   // the bucket up like a club
  put('finn', 3.6, 1.4, { ...rest, look: -0.2, brows: 'worried' });
  cam(S, c, [lerp(3.5, 3.7, k), DECK + 1.5, -2.3], [2.5, DECK + 1.2, 0.8], 46);
  finish(S, c, V(2.5, 2, 0.5)); return GR();
});
// circling: the fin round the ship on a ring (world), anticlockwise seen from above
const RING = (a, r = 13) => [1 + r * Math.cos(a), r * Math.sin(a)];
cut(S_('b9', -0.1), 'b9: the shadow began to circle the ship, once, twice', (W, t, k, c) => {
  const a = 1.0 + (t - B.circle) * 0.55, [x, z] = RING(a), m = a + PI / 2;
  const S = deck(W, t, { wind: 0, beast: SH(x + 1.5 * Math.cos(m), z + 1.5 * Math.sin(m), m, 1.2, 8, 2.4) });
  fin(x, z, 1, { dark: true, dir: 1, wake: 0.7 }); shadowBack(x + 1.5 * Math.cos(m), z + 1.5 * Math.sin(m), m, 1, 0.75);
  camW(c, [lerp(-4, -3, k), lerp(40, 42, k), lerp(24, 26, k)], [1, 0, 1], 46);
  finish(S, c, V(1, 2, 0), 18); return GR();
});
cutP(S_('b10', -0.1), 'b10: 1918, Australia: a giant ghostly white shark takes the lobster traps', picShot('ghost', (t, k) => ({ k }), OLD));
cutP(S_('b11', -0.1), 'b11: they refused to go back out', picShot('ghost', { home: true }, OLD));
cutP(S_('b12', -0.1), 'b12: 1875, the Challenger pulls megalodon teeth from the deep', picShot('challenger', (t, k) => ({ k }), OLD));
cut(S_('b13', -0.15), "b13: Haldor — you see? they're still down there!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0] - 0.4, RAIL.bosun[1] - 0.8, { view: 'side', dir: 1, armR: arm2(1.0, 0.1, { point: true }), armL: arm2(-0.3, 0.2), brows: 'shock', wide: 1, shout: true, look: 0.3 });
  cam(S, c, [3.0, DECK + 1.4, 0.8], [4.9, DECK + 1.2, 2.4], 40);
  finish(S, c, V(4.7, 2, 2.3)); return GR();
});
cut(S_('b14', -0.15), 'b14: Crane — or those are old teeth, Haldor; very, very old', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('captain', 3.6, 1.4, { ...cross('captain'), brows: 'neutral', lid: 0.4, smile: 0.2, look: 0.5 });
  cu(S, c, C.captain, { d: -2.0, fov: 34, side: -0.3, dy: -0.2 });
  finish(S, c, V(3.6, 2, 1.4)); return GR();
});
cut(S_('b15', -0.1), 'b15: it stopped circling, turned, and came straight toward the ship', (W, t, k, c) => {
  const u = E(U(B.turn, END('b15', 0.5), t)), x = lerp(16, 6.5, u), z = lerp(20, 8.5, u), m = Math.atan2(-11.5, -9.5);
  const S = deck(W, t, { wind: 0, beast: SH(x + 1.5 * Math.cos(m), z + 1.5 * Math.sin(m), m, 1.2, 8, 2.4) });
  fin(x, z, 1, { dark: true, dir: -1, wake: 0.6 + 0.4 * u });
  camW(c, [3.0, 2.4, 5.0], [lerp(14, 7, u), 0.7, lerp(18, 9, u)], 42);
  finish(S, c, V(4, 2, 4), 14); return GR();
});
cut(S_('b16', -0.15), 'b16: you leaned over the rail, a little further, a little more', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(5.0, 7.6, 0.4, 1.2, 8, 2.4) }), l = U(S_('b16', 0.4), END('b16'), t);
  fin(9.0, 8.2, 1, { dark: true, dir: -1, wake: 0.2 });
  put('finn', RAIL.finn[0], 3.1, lean({ view: 'side', dir: 1, lean: 0.3 + 0.35 * l, lift: 0.05 * l, armL: { reach: [0.45 + 0.1 * l, 0.85] }, armR: { reach: [0.5 + 0.1 * l, 0.9] }, legL: [0, 0], legR: [-0.2 * l, 0.15 * l], look: 0.3, eyeY: -0.5, brows: 'neutral', mute: true }));
  cam(S, c, [3.4, DECK + 1.6, 3.1], [6.0, DECK + 0.6, 4.7], 50);
  finish(S, c, V(4.4, 2, 3.5)); return GR();
});
cut(S_('b17', -0.15), 'b17: Crane — Finn! not so close to the edge!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('captain', 2.4, 1.4, { ...point(0.2), view: 'front', shout: true, brows: 'angry', look: 0.6 });
  cam(S, c, [lerp(2.0, 2.2, k), DECK + 1.3, -0.6], [2.6, DECK + 1.4, 2.4], 40);
  finish(S, c, V(2.5, 2, 1.5)); return GR();
});
cut(S_('b18', -0.15), 'b18: too late: your foot slipped and you fell head first into the sea', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(5.0, 7.6, 0.4, 1.2, 8, 2.4) });
  const s = U(B.slip, B.splash, t), [fx, fz] = RAIL.finn;
  if (t < B.splash) {
    const y = DECK + 0.2 * Math.sin(PI * Math.min(1, s * 1.6)) - (DECK - WATERLINE + 0.5) * s * s;
    as('fall', 'finn', fx, fz + 3.6 * s, { spin: lerp(0, 2.6, E(s)), lift: 0.6, view: 'front', armL: arm2(-2.6, 0.3), armR: arm2(2.6, -0.3), legL: [0.4, 0], legR: [-0.3, 0.2], brows: 'shock', mouth: 0.7, round: 1, wide: 1, mute: true }, y);
  }
  const sp = U(B.splash, B.splash + 1.2, t); if (sp > 0 && sp < 1) prop('splash', fx, 0, fz + 4.2 - 0.0, { u: sp, s: 2.4 });
  put('captain', 2.6, 2.4, { ...scared(t), mute: true, look: 0.6 });
  camW(c, [fx + 2.4, 1.9, 11.0], [fx, 1.7, 5.6], 40);
  finish(S, c, V(4.4, 2, 4)); return GR();
});
cut(S_('b19', -0.1), 'b19: when you came up, you saw it', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(SWIM.x + 4, SWIM.z + 1.5, PI, 1.4, 8, 2.6) });
  finnSwim(t, { brows: 'shock', wide: 1, mouth: 0.5, round: 0.9, mute: true, look: 0.5 });
  camW(c, [SWIM.x - 2.2, 0.55, SWIM.z + 2.6], [SWIM.x + 1.5, 0.3, SWIM.z - 0.2], 44);
  finish(S, c, V(SWIM.x, 0, SWIM.z), 8); return GR();
});
cutU(B.mouth, 'b19: a huge, wide mouth, opening right in front of you', (W, t, k, c) => {
  const U_ = under(W, t), g = E(U(B.mouth + 0.3, END('b19', 0.4), t));
  show(UC.front, null, 0.6, lerp(-3.0, -2.4, E(k)), lerp(-6.5, -4.2, E(k)), { t, gape: 0.1 + 0.9 * g, dark: true });
  show(UC.finn, 'finn', -1.1, -WYF - 1.2, 0.3, { view: 'front', armL: arm2(-1.6, 0.6), armR: arm2(1.6, -0.6), legL: [-0.4 + 0.2 * Math.sin(t * 6), 0.3], legR: [0.4 - 0.2 * Math.sin(t * 6), -0.3], brows: 'shock', wide: 1, mouth: 0.2, round: 1, mute: true });
  camW(c, [0.2, -1.7, 3.6], [0, -2.0, -6], 50);
  finishU(W, c); return UWG({ exposure: 0.92 });
});

// ===== act 3: face to face
const MOUTH = (t, k) => [0, lerp(-2.4, -2.0, E(k)), lerp(-6.0, -3.6, E(k))];
cutU(S_('c1', -0.2), 'c1: the mouth was as wide as a door; closer, and closer, and then...', (W, t, k, c) => {
  const U_ = under(W, t), step = (U(S_('c1', 1.8), S_('c1', 2.4), t) + U(W_('c1', 'closer', 1, -0.2), W_('c1', 'closer', 1, 0.4), t)) / 2;
  show(UC.front, null, 0, -2.6 + 0.5 * step, lerp(-6.5, -3.4, step), { t, gape: 0.9, keepTint: true }).tint(0.75, 0.85, 0.95);
  show(UC.finn, 'finn', -1.2, -WYF - 1.2, 0.3, { view: 'front', armL: arm2(-1.6, 0.6), armR: arm2(1.6, -0.6), legL: [-0.3, 0.3], legR: [0.3, -0.3], brows: 'shock', wide: 1, mouth: 0, mute: true, look: 0 });
  camW(c, [0.6, -1.0, 3.2], [0, -2.2, -4], 50);
  finishU(W, c); return UWG({ exposure: 0.95 });
});
cutU(S_('c2', -0.15), 'c2: it started drinking, gulp after gulp', (W, t, k, c) => {
  const U_ = under(W, t), g = 0.55 + 0.45 * Math.cos((t - B.drink) * 4.2);
  show(UC.front, null, 0, -2.2, -4.0, { t, gape: g, suck: true });
  camW(c, [lerp(1.2, 0.4, k), -1.4, 2.6], [0, -1.2, -4], 46);
  finishU(W, c); return UWG();
});
cutU(S_('c3', -0.15), 'c3: up close, its skin: dark blue-grey, white spots like stars', (W, t, k, c) => {
  const U_ = under(W, t);
  show(UC.wsBig, null, lerp(1.5, -2.5, k), -6.6, -2.0, { t, swim: 0.1, dir: 1 });
  camW(c, [lerp(1.0, -1.4, k), -3.8, 2.6], [lerp(2.0, -0.4, k), -4.0, -2.0], 40);
  finishU(W, c); return UWG();
});
cut(S_('c4', -0.2), "c4: Finn — Haldor! it's not a megalodon! it's got spots!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(SWIM.x + 2.5, SWIM.z + 1.0, 0.2, 0.6, 7, 2.3) });
  back(SWIM.x + 2.5, SWIM.z + 1.4, 0.2, 0.9);
  finnSwim(t, { armR: arm2(2.4, 0.2, { point: true }), smile: 0.6, brows: 'neutral', wide: 1, shout: true, look: -0.3 });
  camW(c, [SWIM.x + 0.4, 2.2, SWIM.z + 4.4], [SWIM.x + 0.8, 0.0, SWIM.z], 44);
  finish(S, c, V(SWIM.x, 0, SWIM.z), 8); return GR();
});
cutU(S_('c5', -0.15), 'c5: it was a whale shark, the biggest fish alive', (W, t, k, c) => {
  const U_ = under(W, t);
  show(UC.ws, null, lerp(2.0, -1.0, k), -7.0, -3.5, { t, swim: 0.2, dir: 1 });
  show(UC.finn, 'finn', lerp(1.2, -0.6, k), -3.1, 5.0, swimUW(t, { dir: 1 }));
  show(UC.fish, null, 6.5, -3.6, -1.0, { t });
  camW(c, [lerp(1.0, -1.0, k), -3.0, 12.0], [lerp(0.6, -1.4, k), -3.6, -2], 46);
  finishU(W, c); return UWG();
});
cutP(S_('c6', -0.1), 'c6: whale sharks grow up to 18 metres', picShot('compare'));
cutP(W_('c6', 'they', 1, -0.2), 'c6: they eat plankton, smaller than a grain of rice', picShot('plankton'));
cutP(S_('c7', -0.1), 'c7: mouth open, sieving the food like a huge slow strainer', picShot('strainer'));
cut(S_('c8', -0.15), 'c8: Haldor — Finn! get out of there before it eats you!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1] + 0.1, lean({ view: 'front', lean: 0.15, armL: arm2(-2.4, 0.4), armR: arm2(2.4, -0.4), brows: 'shock', shout: true, look: 0, eyeY: -0.6, sweat: 1 }));
  camW(c, [RAIL.bosun[0] + 0.5, 3.2, 9.0], [RAIL.bosun[0], 2.9, 3.0], 34);
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('c9', -0.15), "c9: Finn — it can't eat me, Haldor! it only eats tiny shrimp!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(SWIM.x + 2.5, SWIM.z + 1.4, 0.2, 0.6, 7, 2.3) });
  back(SWIM.x + 2.5, SWIM.z + 1.4, 0.2, 0.9); fin(SWIM.x + 2.0, SWIM.z + 1.4, 1, { dir: 1, wake: 0.1 });
  finnSwim(t, { smile: 0.9, happyEyes: 1, brows: 'neutral', look: -0.4, eyeY: 0.6 });
  camW(c, [SWIM.x - 1.6, 1.2, SWIM.z + 3.2], [SWIM.x + 0.6, 0.3, SWIM.z], 42);
  finish(S, c, V(SWIM.x, 0, SWIM.z), 8); return GR();
});
cutU(S_('c10', -0.15), 'c10: very carefully, you swam right next to it, and it let you', (W, t, k, c) => {
  const U_ = under(W, t), dx = (t - S_('c10')) * 0.5;
  show(UC.ws, null, 1.0 - dx, -6.4, -2.6, { t, swim: 0.2, dir: -1 });
  show(UC.finn, 'finn', -2.4 - dx, -3.5, 0.4, swimUW(t, { dir: -1, smile: 0.9, happyEyes: 1 }));
  show(UC.bub, null, -3.4 - dx, -2.6, 0.5, { t, n: 5 });
  camW(c, [-1.4 - dx, -2.6, 5.4], [-1.2 - dx, -3.0, -2], 50);
  finishU(W, c); return UWG();
});
cutP(S_('c11', -0.1), 'c11: about 3,000 tiny teeth, not for eating', picShot('tinyTeeth'));
cutP(S_('c12', -0.1), 'c12: 2020: tiny teeth on its eyeballs, like armour', picShot('eyeTeeth', (t, k) => ({ k: U(S_('c12', 1.0), S_('c12', 3.5), t) })));
cut(S_('c13', -0.15), "c13: Finn — teeth on its eyes? the weirdest thing I've ever heard!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(SWIM.x + 2.5, SWIM.z + 1.4, 0.2, 0.6, 7, 2.3) });
  back(SWIM.x + 2.5, SWIM.z + 1.4, 0.2, 0.9);
  finnSwim(t, { smile: 0.9, brows: 'shock', wide: 1, look: -0.3 });
  camW(c, [SWIM.x + 0.2, 0.8, SWIM.z + 2.6], [SWIM.x, 0.35, SWIM.z], 36);
  finish(S, c, V(SWIM.x, 0, SWIM.z), 8); return GR();
});
cut(S_('c14', -0.15), "c14: Haldor — teeth on its eyes, and everybody says I'm the strange one", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0] - 0.3, RAIL.bosun[1] - 0.5, { ...cross('bosun'), brows: 'angry', smile: -0.3, lid: 0.3, look: -0.3 });
  put('captain', RAIL.bosun[0] - 1.4, RAIL.bosun[1] - 0.9, { ...cross('captain'), smile: 0.6, lid: 0.3, look: 0.4, mute: true });
  cam(S, c, [lerp(4.2, 4.3, k), DECK + 1.35, -0.2], [4.4, DECK + 1.25, 2.4], 40);
  finish(S, c, V(4.5, 2, 2)); return GR();
});
cutP(S_('c15', -0.1), 'c15: every pattern of spots is different, found with a star program', picShot('stars', (t, k) => ({ k })));
// more fins coming over the sea toward Finn (world), one, another, then ten more
const MORE = [[24, 30, 0], [32, 18, 1], [16, 38, 2], [38, 34, 2], [28, 44, 2], [44, 24, 2], [20, 52, 2], [48, 40, 2], [36, 54, 2], [56, 30, 2], [52, 50, 2], [12, 46, 2]];
function moreFins(t, near = 0) {
  MORE.forEach(([x, z, w], i) => { const t0 = B.more[w] + (w === 2 ? 0.08 * i : 0), u = U(t0, t0 + 0.8, t); if (u <= 0) return;
    const go = clamp((t - t0) / 18) + near, px = lerp(x, SWIM.x + 3 + (i % 4) * 2.5, go * 0.5), pz = lerp(z, SWIM.z + 6 + Math.floor(i / 4) * 2.5, go * 0.5);
    const c = PC.fins[i]; c.group.visible = true; c.group.position.set(px, -1.45 * (1 - E(u)) - 0.03, pz); c._o = { t: NOW + i, dark: true, dir: -1, wake: 0.6 }; });
}
cut(S_('c16', -0.15), 'c16: it turned; another fin, another one, then ten more', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SH(SWIM.x + 2.5 + 2 * U(B.turn2, B.turn2 + 3, t), SWIM.z + 1.4, 0.2 + 1.2 * U(B.turn2, B.turn2 + 2, t), 0.6, 7, 2.3) });
  finnSwim(t, { brows: t > B.more[0] ? 'shock' : 'neutral', wide: t > B.more[0] ? 1 : 0, smile: t > B.more[0] ? -0.2 : 0.7, look: 0.4, mute: true });
  moreFins(t);
  camW(c, [SWIM.x - 3.0, 1.0, SWIM.z - 3.0], [SWIM.x + 10, 0.6, SWIM.z + 16], 46);
  finish(S, c, V(SWIM.x, 0, SWIM.z), 10); return GR();
});
cut(S_('c17', -0.15), "c17: Haldor — Finn! behind you! there's more of them!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1] + 0.1, lean({ view: 'front', lean: 0.12, armR: arm2(1.6, 0.1, { point: true }), armL: arm2(-2.5, 0.3), brows: 'shock', wide: 1, shout: true, look: 0.4, sweat: 1 }));
  put('captain', RAIL.bosun[0] - 1.2, RAIL.bosun[1] - 0.3, { ...scared(t), mute: true, look: 0.5 });
  camW(c, [RAIL.bosun[0] + 0.6, 3.2, 9.4], [RAIL.bosun[0] - 0.4, 2.8, 3.0], 36);
  finish(S, c, V(5, 2, 3)); return GR();
});

// ===== act 4: hundreds of them
const SPOTS = Array.from({ length: 30 }, (_, i) => { const r = (k) => { const s = Math.sin((i + 1) * 12.9898 * (k + 1)) * 43758.5; return s - Math.floor(s); };
  const a = r(1) * PI * 2, d = 12 + r(2) * 34; return [1 + Math.cos(a) * d * 1.3, Math.sin(a) * d, r(3) * PI * 2, 0.8 + 0.35 * r(4)]; });
function crowd(t, n = 30, fade = 1) { for (let i = 0; i < n; i++) { const [x, z, h, s] = SPOTS[i], v = 0.6 + 0.3 * Math.sin(i), dx = Math.cos(h) * v * (t - B.more[2]) * 0.3, dz = -Math.sin(h) * v * (t - B.more[2]) * 0.3; many(i, x + dx, z + dz, h, s); }
  FL.ws._o = { depth: 0.45, alpha: fade, t: NOW }; }
cut(S_('d1', -0.2), 'd1: they were all whale sharks, dozens of them, all round the Kestrel', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); crowd(t);
  camW(c, [lerp(-10, -6, k), lerp(52, 58, k), lerp(40, 44, k)], [2, 0, 0], 46);
  finish(S, c, V(0, 2, 0), 18); return GR();
});
cutU(W_('d1', 'feeding', 0, -0.2), 'd1: feeding together on the plankton', (W, t, k, c) => {
  const U_ = under(W, t);
  [[-10, -8.5, -16, 1], [6, -10, -22, -1], [-3, -12, -28, 1], [14, -7, -14, -1], [-16, -9, -24, -1], [2, -6.5, -7, 1]].forEach(([x, y, z, d], i) => show(UC.far[i], null, x + d * (t - S_('d1')) * 0.6, y, z, { t: t + i, swim: 0.2, dir: d }));
  show(UC.finn, 'finn', 0, -2.8, 0, swimUW(t, { smile: 0.9, happyEyes: 1 }));
  camW(c, [lerp(0.5, -0.5, k), -2.0, 3.6], [0, -3.6, -12], 56);
  finishU(W, c); return UWG();
});
cutP(S_('d2', -0.1), 'd2: 2009, more than 400 whale sharks off Mexico', picShot('mexico', (t, k) => ({ k })));
cut(S_('d3', -0.15), 'd3: Crane — Haldor, throw the boy a rope (and do not scream at the fish)', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), th = U(B.rope - 0.3, B.rope + 0.5, t);
  put('captain', 3.4, 1.8, { ...cross('captain'), smile: 0.5, look: 0.4, lid: 0.2 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1] - 0.3, { view: 'side', dir: 1, armR: arm2(lerp(0.6, 2.2, th), 0.3), armL: arm2(0.6, 0.4), brows: 'neutral', smile: 0.2, look: 0.3, mute: true });
  if (th > 0) { const e = E(th); rope(0, [[RAIL.bosun[0] + 0.3, 3.3 + DY, RAIL.bosun[1] + 1.0], [lerp(RAIL.bosun[0] + 0.5, SWIM.x, e), lerp(3.0, 1.2, e) + DY, lerp(4.4, SWIM.z - 0.6, e)], [lerp(RAIL.bosun[0] + 0.6, SWIM.x, e), lerp(2.6, 0.05, e) + DY * 0, lerp(4.6, SWIM.z, e)]], 0.022); }
  cu(S, c, C.captain, { d: -2.1, fov: 38, side: 0.5, dy: -0.2 });
  finish(S, c, V(3.6, 2, 2)); return GR();
});
cut(S_('d4', -0.15), 'd4: back on deck, dripping wet, one question left', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  as('finn2', 'finn', 4.0, 1.6, { ...rest, armL: { reach: [0.12, 0.56], bend: 1 }, armR: { reach: [-0.12, 0.59], bend: -1 }, brows: 'neutral', look: -0.3, smile: 0.4, tint: [0.92, 0.96, 1.02] });   // arms round himself, wet
  prop('drips', 4.0, DECK, 1.62, { t });
  put('bosun', 3.0, 1.1, { ...rest, look: 0.5, smile: 0.3 }); put('captain', 5.0, 1.0, { ...cross('captain'), look: -0.5, smile: 0.3 });
  cam(S, c, [lerp(4.0, 4.0, k), DECK + 1.3, lerp(-1.6, -1.2, k)], [4.0, DECK + 1.0, 1.6], 40);
  finish(S, c, V(4, 2, 1.5)); return GR();
});
cut(S_('d5', -0.15), 'd5: Finn — so what really happened to megalodon?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  as('finn2', 'finn', 4.0, 1.6, { ...rest, armL: { reach: [0.12, 0.56], bend: 1 }, armR: { reach: [-0.12, 0.59], bend: -1 }, brows: 'worried', look: -0.3, tint: [0.92, 0.96, 1.02] });
  prop('drips', 4.0, DECK, 1.62, { t, fade: U(S_('d5'), END('d5', 2), t) });
  cu(S, c, C.finn2, { d: -2.0, fov: 34, side: 0.3, dy: -0.2, tid: 'finn' });
  finish(S, c, V(4, 2, 1.5)); return GR();
});
cutP(S_('d6', -0.1), 'd6: megalodon disappeared about 3.5 million years ago', picShot('gone', (t, k) => ({ k })));
cutP(S_('d7', -0.1), 'd7: colder oceans; the whales moved; the great white', picShot('causes', (t) => ({ n: t > W_('d7', 'smaller', 0, -0.3) ? 3 : t > W_('d7', 'whales', 0, -0.3) ? 2 : 1 })));
cutP(S_('d8', -0.1), 'd8: a shark that big could not hide: new bite marks', picShot('bones', { k: 1 }));
cutP(W_('d8', 'its', 0, -0.2), 'd8: every megalodon tooth ever found is a fossil', picShot('fossils', (t, k) => ({ k: U(W_('d8', 'its'), END('d8', -0.5), t) })));
cut(S_('d9', -0.15), "d9: Haldor — so my dragon's tongue is a fossil?", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, { ...rest, armL: arm2(-1.3, -1.1, { hold: 'tooth' }), brows: 'worried', look: -0.2, eyeY: 0.5 });
  cu(S, c, C.bosun, { d: -2.0, fov: 34, side: -0.3, dy: -0.15 });
  finish(S, c, V(4, 2, 1)); return GR();
});
cut(S_('d10', -0.1), "d10: it is; and here's the twist: more than 3 million years old", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 }); toothCU(S, t, c, k);
  finish(S, c, V(4.3, 2, 1.0), 4); return GR({ vignette: 0.24 });
});
cutP(W_('d10', 'megalodon', 0, -0.2), 'd10: gone before there were any people; nobody ever saw one alive', picShot('people', (t, k) => ({ k: U(W_('d10', 'megalodon', 0, 0), W_('d10', 'human', 0, 0.3), t) })));
cut(S_('d11', -0.2), "d11: Haldor — three million years old? worth a lot more than a week's pay!", (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.2 });
  put('bosun', 4.1, 1.2, { ...cheer(t, 1), armR: arm2(2.75, -0.25, { hold: 'tooth' }), mouth: undefined, shout: true });
  put('finn', 5.0, 1.75, { ...rest, happyEyes: 1, smile: 0.9, look: -0.4 }); put('captain', 3.1, 0.7, { ...cross('captain'), smile: 0.4, lid: 0.4, look: 0.5 });
  cam(S, c, [lerp(3.9, 4.1, k), DECK + 1.4, -1.6], [4.1, DECK + 1.3, 1.3], 44);
  finish(S, c, V(4, 2, 1)); return GR();
});
cut(S_('d12', -0.15), 'd12: that evening the whale sharks slowly swam away into the sunset', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sunset, wind: 0.4, flag: 0.3, roll: 0.4, tint: [1.0, 0.88, 0.76] }), go = (t - B.away) * 1.2;
  for (let i = 0; i < 8; i++) { const x = -16 - i * 5 - go * (1 + 0.1 * i), z = -10 + (i % 4) * 7 - 0.5 * i; const f = PC.fins[i]; f.group.visible = true; f.group.position.set(x, -0.03, z); f._o = { t: t + i, dark: true, dir: -1, wake: 0.4 }; }
  camW(c, [lerp(14, 12, k), 3.0, lerp(6, 5, k)], [-40, 1.0, -6], 44); glowSun(S, c, 0.7);
  finish(S, c, V(0, 2, 0), 18); return GOLDG();
});
cut(S_('d13', -0.15), 'd13: its spots looked like stars, so you named it Star', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sunset, wind: 0.2, tint: [1.0, 0.88, 0.76], beast: SH(5.5, 7.6, 0.3, 0.5, 7, 2.3) });
  back(5.5, 7.6, 0.3, 0.85);
  put('finn', RAIL.finn[0], RAIL.finn[1], lean({ view: 'front', lean: 0.15, smile: 0.8, happyEyes: t > W_('d13', 'star', 1, -0.3) ? 1 : 0, look: 0.2, eyeY: -0.6, mute: true }));
  camW(c, [lerp(3.5, 3.7, k), 4.4, 2.0], [5.4, 0.4, 7.2], 50);
  finish(S, c, V(4.5, 2, 4)); return GOLDG();
});
cut(S_('d14', -0.15), 'd14: Finn — Bye, Star! See you next summer!', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sunset, wind: 0.2, tint: [1.0, 0.88, 0.76] }), sink = U(S_('d14', 0.5), END('d14', 1.0), t);
  fin(6.0 - 2 * sink, 8.0 + sink, 1 - sink, { dir: -1, wake: 0.2 });
  put('finn', RAIL.finn[0], RAIL.finn[1], { ...wave(t), view: 'front', smile: 0.9, happyEyes: 0, look: 0.3, eyeY: -0.5 });
  cam(S, c, [3.2, DECK + 1.3, 1.3], [4.6, DECK + 1.1, 3.8], 42);
  finish(S, c, V(4.5, 2, 3)); return GOLDG();
});
cutP(S_('d15', -0.1), 'd15: whale sharks come back to the same seas, year after year', picShot('every'));
cut(W_('d15', 'so', 0, -0.2), 'd15: so maybe you will', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sunset, speed: 1.6, wind: 1, flag: 0.8, roll: 0.6, tint: [1.0, 0.88, 0.76] });
  cam(S, c, [lerp(30, 24, k), lerp(10, 8, k), lerp(-26, -22, k)], [0, 3, 0], 40); glowSun(S, c, 0.6);
  finish(S, c, V(0, 2, 0), 18); return GOLDG();
});
cut(S_('d16', -0.2), 'd16: would you jump in and swim with it, or stay on deck with Haldor?', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A11.sunset, wind: 0.2, tint: [1.0, 0.88, 0.76], beast: SH(5.2, 7.6, 0.3, 0.6, 7, 2.3) }), toCam = t > W_('d16', 'write', 0, -1.0);
  fin(2.6, 12.2, 1, { dir: 1, wake: 0.1 });
  put('finn', RAIL.finn[0], RAIL.finn[1] - 0.15, { view: 'front', ...wave(t), smile: 0.85, look: 0, eyeY: toCam ? 0 : -0.5, mute: true });
  put('bosun', RAIL.bosun[0] - 0.2, RAIL.bosun[1] - 0.6, { ...cross('bosun'), smile: -0.2, brows: 'worried', look: 0.2, mute: true });
  cam(S, c, [lerp(3.5, 3.3, E(k)), DECK + lerp(2.0, 2.2, E(k)), lerp(0.8, 0.4, E(k))], [5.9, 0.9, 8.4], 48);
  finish(S, c, V(4.5, 2, 3)); return GOLDG();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title in the video)
export function overlay() { return []; }

// ------------------------------------------------------------------ the thumbnail (film/js/ep11/thumb.js): the monster itself,
// huge, bursting out of the sea beside the Kestrel with its jaws open and an angry eye, Finn screaming in the water in
// front of it, the crew at the rail. STILL (white) / ALIVE? (yellow) go over the sky, top left.
export const BIGV = {
  a: { cam: [-1.0, 1.05, 23.5], look: [4.2, 5.4, 0], fov: 52, shark: [9.5, 9.0], finn: [-2.3, 19.6], beast: [8, 7] },
  b: { cam: [-9.0, 1.4, 25.0], look: [3.0, 5.8, 0], fov: 50, shark: [8.0, 8.0], finn: [-6.6, 20.6], beast: [7, 6] },
  c: { cam: [-9.0, 1.25, 25.0], look: [3.0, 6.0, 0], fov: 50, shark: [7.0, 10.5], finn: [-7.3, 22.3], beast: [6, 8] },
  d: { cam: [-9.0, 1.5, 25.0], look: [3.2, 6.1, 0], fov: 50, shark: [7.6, 9.2], finn: [-6.6, 20.5], beast: [6, 7] },
};
export function thumbBig(W, c, v = 'a') {
  const P = BIGV[v] || BIGV.a, t = 1.3;
  const S = deck(W, t, { wind: 0.6, flag: 0.5, beast: [P.beast[0], P.beast[1], 0.4 + PI, 1.3, 9, 4] });
  prop('mega', P.shark[0], -0.8, P.shark[1], { look: [-0.9, -0.45] });
  show(C.swim, 'finn', P.finn[0], -WYF + 0.06, P.finn[1], { ...swimUp(t, 0), armL: arm2(-2.7, 0.3), armR: arm2(2.7, -0.3), brows: 'shock', wide: 1, mouth: 1, round: 1, smile: -0.5, mute: true, look: 0.6, sweat: 1 });
  put('bosun', RAIL.bosun[0], RAIL.bosun[1], { ...scared(t), mouth: 1, round: 1, wide: 1, mute: true, look: 0.6, sweat: 1 });
  put('captain', 3.6, 3.1, { ...scared(t, 1), mouth: 0.9, round: 1, wide: 1, mute: true, look: 0.6 });
  put('ruth', 2.2, 3.3, { ...scared(t, 2), mouth: 0.8, round: 1, wide: 1, mute: true, look: 0.5 });
  camW(c, P.cam, P.look, P.fov); glowSun(S, c, 0.15);
  finish(S, c, V(2, 2, 2), 20);
  return GR({ exposure: 1.06, sat: 1.3, contrast: 1.08, vignette: 0.16 });
}
