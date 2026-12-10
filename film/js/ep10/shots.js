// LOST LEGENDS — Episode 010: GIANT SQUID ("What if a giant squid grabbed your ship?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep10_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship, becalmed at the origin on a calm sunny sea;
// the three speakers (Finn, Captain Crane, Bosun Haldor) are on screen, mouths on their own voice, when they talk.
// Ruth and the hands never speak. The squid's arms are 3D (sets.js); its eye, the sperm whale, its spout and flukes
// are drawn cards (draw.js); the history and the deep sea are whole drawn pictures (the 'pic' set).
// Opening (the viewer, Dec 2026: no thumbnail picture, no big words at the start): Haldor's tall tale, alive. The squid
// drags the crew into the sea and Finn is left alone; then the truth (that's just how Haldor tells it) and the promise.
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, WATERLINE, QDECK } from '../ep7/ship.js';
import { A, G, sea, camS, shade, L2W, glowSun } from '../ep7/shots.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, splash, fish as fishDraw, INK } from '../toonprops.js';
import { whale, flukes, spout, eye as eyeDraw, drench, picture } from './draw.js';
import { buildSquidWorld, makeArm, makeSquidHead } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B, INWATER } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, pic: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                 // ship space -> world y (the Kestrel sits at the origin)

// ------------------------------------------------------------------ light
const A10 = {
  calm: { ...A.day, amp: 0.025, cloudCover: 0.12, fogDensity: 0.0009 },
  sail: { ...A.day, amp: 0.05, cloudCover: 0.16 },
  sunset: { ...A.golden, amp: 0.04 },
  morning: { ...A.day, amp: 0.035, cloudCover: 0.12, fogDensity: 0.0009 },
};
const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.05, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.04, bloom: 0.25, thresh: 1.0, sat: 1.2, vignette: 0.2, ...extra });
const OLD = (extra = {}) => GR({ sepia: 0.6, sat: 0.85, vignette: 0.36, contrast: 1.1, ...extra });
const PICG = (extra = {}) => GR({ vignette: 0.25, sat: 1.12, bloom: 0.18, ...extra });

// ------------------------------------------------------------------ the cast and where things are (ship space)
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'sailor', 'sailor2', 'sailor3'];
const SAY = { crane: 'captain', haldor: 'bosun', finn: 'finn' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, sailor: 4, sailor2: 5, sailor3: 6 };
// deck: guns at x -6.6, -1.2, 3.0 on both sides, the bell frame at (1.9, -1.6), barrels at (-1.1, 2.75) (-0.4, 3.0),
// crates at (6.2, 2.6) (6.3, 1.55), the mainmast at 0.6, the fore hatch x 3.7..4.9. Starboard (+z) rail z 4.0, port -4.0.
const AX = 4.25;                       // the squid's arm comes over the starboard rail here (between the gun and the crates)
const FISH = [5.05, 3.05];             // Haldor fishing at the starboard rail
const ST = { captain: [1.55, 0.6], ruth: [2.25, 1.35], bosun: [3.0, 0.75], finn: [3.6, 1.9], sailor: [-0.2, 1.0], sailor2: [2.4, -0.3], sailor3: [4.6, -0.6] };
const PORT = [1.0, -3.15];             // Haldor at the port rail (the whale's side)
const WH = { x: 11.0, z: -11.0 };      // the whale asleep beside the port side (world), head to the stern (-x): its left side faces the ship
const WY = -13.6;                      // the whale card's y when it swims at the surface (its middle line 1.6 m down)
const EYE = { x: AX + 0.3, z: 5.3 };   // the squid's eye under the water by the starboard side (world)

let C = {}, PC = {}, ALL = [], ROPES = [], FLAT = {};
let NOW = 0, TINT = [1, 1, 1], WORLD = null;

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2'], ['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildSquidWorld(), sh = S.ship.group;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  C.fisher = add(toon('bosun', 500, { box: [2.9, 2.3] }));                // Haldor with the rod (room for it)
  C.finnRod = add(toon('finn', 500, { box: [2.6, 1.9] }));                // Finn with the cut line
  C.mopper = add(toon('bosun', 500, { box: [4.8, 2.3] }));                // Haldor with the long mop
  C.ruth2 = add(toon('ruth', 500)); C.cap2 = add(toon('captain', 500));   // second copies for the tug of war line
  // cards in the world: the whale (turns from swimming to upright), its spout, its flukes, splashes
  PC.whale = add(propCard(24, 24, 100, (x, o) => { x.save(); x.translate(0, 12); x.scale((o.dir || 1) * 1.4, 1.4); x.rotate(o.rot || 0); whale(x, o); x.restore(); }), S.scene);   // a 20 m whale
  PC.spout = add(propCard(6, 6.5, 90, (x, o) => { x.save(); x.scale(o.dir || 1, 1); spout(x, o); x.restore(); }), S.scene);
  PC.flukes = add(propCard(6.6, 4.6, 140, (x, o) => flukes(x, o)), S.scene);
  PC.splash = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.splash2 = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.splash3 = add(propCard(3.2, 2.4, 200, (x, o) => splash(x, 0, 0.04, o.u, o.s || 2)), S.scene);
  PC.drench = add(propCard(2.0, 3.0, 320, (x, o) => drench(x, o)));
  PC.zzz = add(propCard(2.4, 2.6, 160, (x, o) => { // the sleeping whale's z z z, drifting up
    for (let i = 0; i < 3; i++) { const u = ((o.t || 0) * 0.35 + i / 3) % 1, a = Math.sin(u * PI); x.save(); x.translate(-0.6 + u * 1.0 + 0.15 * Math.sin(u * 6 + i), 0.2 + u * 2.0); x.scale(0.01, -0.01);
      x.font = `${40 + 50 * u}px Anton`; x.textAlign = 'center'; x.lineWidth = 9; x.strokeStyle = `rgba(27,23,20,${a})`; x.strokeText('z', 0, 0); x.fillStyle = `rgba(255,255,255,${a})`; x.fillText('z', 0, 0); x.restore(); } }), S.scene);
  PC.fishDeck = add(propCard(1.0, 0.5, 700, (x, o) => { // the gift on the deck: the hook, the line, a big fat fish
    x.beginPath(); x.moveTo(-0.45, 0.05); x.quadraticCurveTo(-0.2, 0.0, -0.05, 0.1); x.lineWidth = 0.008; x.strokeStyle = '#ddd'; x.stroke();
    fishDraw(x, 0.12, 0.12, 1.6, 0.15, Math.sin((o.t || 0) * 9) * (o.flap || 0), '#f0a040'); }));
  PC.tip = add(propCard(1.2, 1.6, 300, (x, o) => { // a far-off arm tip waving from the sea
    x.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20; x.lineTo(0.15 * Math.sin(u * 4 + (o.t || 0) * 3) * u, u * 1.4); } x.lineWidth = 0.16 * 1.0 + 0.04; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.14; x.strokeStyle = '#cf4a58'; x.stroke(); }), S.scene);
  // the squid's eye: a card laid flat on the sea (not camera-facing)
  FLAT.eye = propCard(1.4, 1.4, 900, (x, o) => eyeDraw(x, o)); FLAT.eye.group.rotation.x = -PI / 2; FLAT.eye.mat.alphaTest = 0.0; FLAT.eye.mat.depthWrite = false; S.scene.add(FLAT.eye.group);
  // ropes (3D): the fishing line, the tug of war
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, roughness: 0.9 })); r.castShadow = true; S.scene.add(r); ROPES.push(r); }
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
const as = (card, tid, x, z, o = {}, y = DECK) => show(C[card], tid, x, y, z, o);    // a second card of someone (props, copies)
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp && !o.mute) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = Math.max(lp[1], o.minRound || 0); p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...TINT);
}
function finish(S, cam, at, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c); }
    else { const o = typeof c._o === 'function' ? c._o() : c._o || {}; c.pose({ t: NOW, ...o }); c.tint(...TINT); }
    c.face(cam);
  }
  if (FLAT.eye.group.visible) { FLAT.eye.pose({ t: NOW, ...FLAT.eye._o }); }
  if (at) shade(S, at, r);
}
const prop = (k, x, y, z, o = {}) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; return c; };
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };
function rope(i, pts, r = 0.02) { const m = ROPES[i]; m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 32, r, 6, false); m.visible = true; }

// one frame on the calm sea. o: atmo, wind (0 flat sails .. 1 full), speed, beast [x, z, heading, k, len, wid], marks
function deck(W, t, o = {}) {
  NOW = t; const atmo = o.atmo || A10.calm;
  const S = sea(W, t, atmo, { speed: o.speed ?? 0, roll: o.roll ?? 0.35, wind: o.wind ?? 0.15, flag: o.flag ?? 0.15, sand: 0, heel: o.heel || 0 });
  const U9 = S.U; U9.uAmp.value = atmo.amp;
  if (o.beast) { const [bx, bz, hd, k, len = 9, wid = 3] = o.beast; U9.uBeast.value.set(bx, bz, hd, k); U9.uBeastSize.value.set(len, wid); U9.uGlowColor.value.setRGB(-0.05, -0.16, -0.21); } else { U9.uBeast.value.set(0, 0, 0, 0); U9.uGlowColor.value.setRGB(0.2, 0.7, 1.6); }
  S.arms.forEach((a) => { a.group.visible = false; });
  if (o.arms !== false) { armNow(S, t); armB(S, t); }
  S.marks.visible = o.marks ?? (t >= B.marks);
  for (const c of ALL) { c.group.visible = false; c._o = {}; }
  FLAT.eye.group.visible = false; ROPES.forEach((r) => { r.visible = false; });
  TINT = o.tint || [1, 1, 1];
  return S;
}
function pic(W, name, o) { W.pic.draw(name, o); }
// the blowhole on the whale card (offset from the card's bottom middle): the whale drawn 1.4x, turned by rot, flipped by dir
function blowAt(o = {}) { const r = o.rot || 0, d = o.dir || 1, bx = 6.45, by = 1.66; return [d * 1.4 * (bx * Math.cos(r) - by * Math.sin(r)), 12 + 1.4 * (bx * Math.sin(r) + by * Math.cos(r))]; }
// a point on a camera-facing card, in the world (cards turn about y to face the camera)
function onCard(card, cam, dx, dy) { const p = card.group.position, c = cam.position, ax = p.x - c.x, az = p.z - c.z, l = Math.hypot(ax, az) || 1; return [p.x - (az / l) * dx, p.y + dy, p.z + (ax / l) * dx]; }
// the spout out of the whale's blowhole (call after the camera is set)
function spoutFrom(c, o) { const w = PC.whale, [bx, by] = blowAt(w._o), [x, y, z] = onCard(w, c, bx, by); return prop('spout', x, Math.max(y, 0.05), z, { dir: w._o.dir || 1, ...o }); }
const PICCAM = (c, k = 0, z0 = 7.8, z1 = 7.4) => camW(c, [0, 0, lerp(z0, z1, E(k))], [0, 0, 0], 60);

// ------------------------------------------------------------------ the arm (ship space): out 0..1 risen from the sea,
// grip 0..1 over the rail and down onto the deck, wig: how much it writhes, x0: where along the rail
// reach: standing tall out of the sea like a question mark, its tip hanging over the deck; wrap: draped over the rail,
// down onto the deck, the tip curled up like a hook (between the gun at x 3.0 and the crates at 6.2)
function armPts(t, { x0 = AX, out = 1, grip = 1, wig = 1, side = 1, sq = 0, tall = 1 } = {}) {
  const z = (v) => side * v, w = (a, f, p) => wig * a * Math.sin(t * f + p), h = (y) => 0.4 + (y - 0.4) * tall;
  const reach = [[x0 + 1.5, -3.0, z(10.0)], [x0 + 1.2, 1.0, z(8.6)], [x0 + 0.9 + w(0.15, 1.1, 0), h(5.0), z(7.6)], [x0 + 0.6 + w(0.3, 1.3, 1), h(8.0), z(6.6 + w(0.2, 0.9, 1))],
    [x0 + 0.3 + w(0.4, 1.5, 2), h(9.6), z(5.2 + w(0.3, 1.1, 2))], [x0 + w(0.45, 1.8, 3), h(9.8), z(3.8 + w(0.3, 1.3, 3))], [x0 - 0.2 + w(0.4, 2.1, 4), h(8.9), z(2.8 + w(0.25, 1.6, 4))],
    [x0 - 0.3 + w(0.35, 2.5, 5), h(7.6), z(2.5)], [x0 - 0.2 + w(0.3, 2.9, 6), h(6.6), z(2.9 + w(0.2, 2.2, 5))], [x0 + w(0.25, 3.3, 7), h(6.2), z(3.4)]];
  const wrap = [[x0 + 1.2, -2.8, z(7.6)], [x0 + 1.0, 0.2, z(6.3)], [x0 + 0.8, 1.6, z(5.35)], [x0 + 0.6 + w(0.05, 1.3, 0), 3.0, z(5.0)], [x0 + 0.45, 3.72 + w(0.05, 1.7, 1) + sq * 0.04, z(4.25)],
    [x0 + 0.3, 3.4, z(3.5)], [x0 + 0.12, 2.45, z(3.0)], [x0 + 0.2, 2.2, z(2.4)], [x0 + 0.6 + w(0.1, 2.4, 2), 2.4, z(1.95)], [x0 + 0.6 + w(0.12, 2.9, 3), 2.95 + w(0.08, 3.3, 4), z(1.7)]];
  const g = E(grip), pts = [];
  for (let i = 0; i < 10; i++) { const a = reach[i], b = wrap[i]; pts.push(V(lerp(a[0], b[0], g), lerp(a[1], b[1], g) - (1 - out) * 11, lerp(a[2], b[2], g))); }
  return pts;
}
function arm(S, i, t, o = {}) { const a = S.arms[i]; a.group.visible = true; a.set(armPts(t, o), { r0: o.r0 ?? 0.62, tip: 0.05, hint: [0, -0.3, -(o.side ?? 1)], squeeze: o.sq || 0 }); return a; }
// the arm across the story: rises (a20..a21), grips until the mop (b16), lets go (b17)
function armNow(S, t, o = {}) {
  if (t < B.armUp) return null;
  const out = U(B.armUp, B.armUp + 1.2, t), grip = U(B.armUp + 0.7, B.armGrip, t), off = U(B.letGo, B.letGo + 1.0, t), down = U(B.letGo + 0.6, B.letGo + 2.2, t);
  if (down >= 1) return null;
  return arm(S, 0, t, { out: out * (1 - down), grip: grip * (1 - off), wig: 1 - 0.6 * grip * (1 - off), sq: grip * (1 - off) * (0.5 + 0.5 * Math.sin(t * 2.2)), ...o });
}
// the second arm stays up, tall and swaying, its tip over the deck (the picture everybody remembers)
const armB = (S, t, o = {}) => (t >= B.armUp + 0.4 && t < B.letGo + 2.5 ? arm(S, 1, t, { x0: TALL, grip: 0, r0: 0.55, tall: 0.92, wig: 0.6, out: E(U(B.armUp + 0.4, B.armUp + 2.0, t)) * (1 - E(U(B.letGo + 0.3, B.letGo + 2.3, t))), ...o }) : null);
// the squid's shadow in the water (world): big and dark under the ship
const SHADOW = (k) => [AX + 1, 6.5, 1.5, 1.3 * k, 14, 5];
const EYEW = () => SHADOW(0.5);          // shots that look down at the eye: a lighter shadow round it
function eyeAt(o = {}) { const e = FLAT.eye; e.group.visible = true; e.group.position.set(EYE.x, 0.03, EYE.z + 0.7); e._o = o; return e; }

// ------------------------------------------------------------------ poses
const HIPS = { bosun: [0.33, 0.62], captain: [0.27, 0.66], finn: [0.17, 0.45], ruth: [0.25, 0.6], sailor: [0.25, 0.6], sailor2: [0.26, 0.62], sailor3: [0.25, 0.59] };
const hips = (id) => ({ armL: { reach: [-HIPS[id][0], HIPS[id][1]] }, armR: { reach: [HIPS[id][0], HIPS[id][1]] } });
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const arm2 = (a, b, extra = {}) => Object.assign([a, b], extra);
const wave = (t, k = 0) => ({ armR: [2.55, 0.25 + 0.45 * Math.sin(t * 10 + k)] });
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const point = (up = 0) => ({ armR: arm2(1.55 + up, 0.05, { point: true }) });
const scared = (t, k = 0) => ({ armL: arm2(-2.6 - 0.04 * Math.sin(t * 9 + k), 0.2), armR: arm2(2.6 + 0.04 * Math.sin(t * 9 + k), -0.2), brows: 'shock', wide: 1, mouth: 0.6, round: 0.8, lid: 0 });
const lean = (o = {}) => ({ lean: 0.25, armL: { reach: [0.2, 0.9] }, armR: { reach: [0.28, 0.95] }, ...o });     // leaning on the rail, looking over
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
function tiptoe(ph, o = {}) { const s = Math.sin(ph); return { view: 'side', bob: 0.02 * Math.abs(s), legL: [0.25 * s, -0.5 - 0.3 * Math.max(0, s)], legR: [-0.25 * s, -0.5 - 0.3 * Math.max(0, -s)], armL: [-1.0, 0.9], armR: [1.1, -0.9], lean: 0.12, ...o }; }
const pull = (t, k = 0, o = {}) => { const s = Math.sin(t * 5 + k); return { view: 'side', lean: -0.25 - 0.05 * s, legL: [0.5, -0.1], legR: [-0.2, 0.2], armL: { reach: [0.55 + 0.04 * s, 0.85] }, armR: { reach: [0.45 + 0.04 * s, 0.9] }, brows: 'worried', mouth: 0.3, ...o }; };
const fishPose = (o = {}) => ({ view: 'side', armR: arm2(1.5, 0.35, { hold: 'rod' }), rodA: 2.0, rodLen: 1.25, armL: arm2(1.15, 0.55), ...o });
const fallen = { view: 'side', kneel: 1, lean: -0.6, armL: [-2.2, 0.6], armR: [2.3, -0.5], legL: [1.2, 0.2], legR: [1.4, -0.2], brows: 'shock', mouth: 0.5, round: 0.8 };

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, run, set = 'sea') => CUTS.push({ at, name, set, run });
const cutP = (at, name, draw) => cut(at, name, (W, t, k, c) => { const g = draw(W, t, k, c); return g; }, 'pic');

// ===== the thumbnail's picture (now only the YouTube thumbnail and a21, Finn's shout; no longer the opening): the camera
// low on the deck looking up at starboard: the tall arm curling over the deck (middle), the thick arm over the rail
// (behind), Finn screaming (right, close)
const TH = { a: { cam: [5.2, DECK + 0.8, -1.2], look: [2.4, DECK + 3.4, 4.0], fov: 58, finn: [3.95, 0.0] },
  b: { cam: [5.6, DECK + 0.8, -1.0], look: [2.6, DECK + 3.2, 4.0], fov: 56, finn: [4.35, 0.15] },
  c: { cam: [5.2, DECK + 0.9, -1.6], look: [2.2, DECK + 3.6, 4.2], fov: 56, finn: [3.95, -0.45] } };
const TALL = 2.9;                      // the tall arm stands up here, forward of the mainsail, behind the arm on the rail
function thumbScene(W, t, c, k = 0, o = {}) {
  const S = deck(W, t, { beast: SHADOW(0.8) }), g = 0.012 * Math.sin(t * 2.1), V0 = TH[o.v || 'b'];
  arm(S, 0, t, { out: 1, grip: o.grip ?? 1, wig: 0.5, sq: 0.6 + 0.4 * Math.sin(t * 2.2) });
  arm(S, 1, t, { x0: TALL, grip: 0, r0: 0.55, tall: 0.92, wig: 0.6, out: o.tallOut ?? 1 });
  put('finn', ...V0.finn, { mute: true, ...scared(t), armL: arm2(-2.6 - g, 0.2), armR: arm2(2.6 + g, -0.2), look: 0.25, blush: 0.25, mouth: 1, round: 1, wide: 1, sweat: 1, ...o.finn });
  at('captain', { ...point(0.5), brows: 'shock', wide: 1, mouth: 0.5, look: 0.5 }, -0.4, 0.4);
  const [cx, cy, cz] = V0.cam, z = o.push ?? k;
  cam(S, c, [cx - 0.2 * z, cy, cz + 0.25 * z], V0.look, V0.fov - 3 * z);
  finish(S, c, V(2.5, 3, 2), 10); return GR({ exposure: 1.05, sat: 1.3 });
}
// ===== the cold open: Haldor's tall tale. Three arms come up over the starboard rail, each grabs one of the crew round
// the middle and drags them over the rail into the sea. (Each arm crosses the rail where it is clear: between the gun
// at x 3.0 and the crates at 6.2, or between the guns at -1.2 and 3.0.)
const TALE = [['captain', 1.75, 2.75, 1.5], ['bosun', 4.35, 2.55, 4.3], ['ruth', 5.3, 2.35, 5.3]];   // who, x, z (by the starboard rail), the arm's x at the rail
const WAIST = 0.72;
const bez = (a, b, c, d, u) => [0, 1, 2].map((j) => (1 - u) ** 3 * a[j] + 3 * u * (1 - u) ** 2 * b[j] + 3 * u * u * (1 - u) * c[j] + u ** 3 * d[j]);
// where the tip of arm i is at t (ship space): hanging over them (risen), down round their middle (t0), then up, back
// over the rail and down into the water beside the hull (t0 + INWATER)
function taleTip(t, [, px, pz, ax], t0, i) {
  // rising, the tip stays out over the sea; once up, it comes in over the rail to hang over them
  const rin = E(U(B.rise + 0.15 * i + 0.35, B.rise + 1.15 + 0.15 * i, t));
  const hi = [ax - 0.2, DECK + 4.3, lerp(6.4, pz + 0.5, rin)], W0 = [px, DECK + WAIST, pz];
  if (t < t0 + 0.05) { const sw = E(U(t0 - 0.5, t0, t)); return { tip: [lerp(hi[0], W0[0], sw), lerp(hi[1], W0[1], sw), lerp(hi[2], W0[2], sw)], gone: false }; }
  const u = clamp((t - t0 - 0.05) / (INWATER - 0.05)), q = u * u * (3 - 2 * u);
  const tip = bez(W0, [px, DECK + 3.4, pz + 0.2], [ax + 0.2, DECK + 3.6, 4.9], [ax + 0.4, WATERLINE - 0.2, 6.6], q);
  return { tip, gone: u >= 1 };
}
function taleArm(S, i, t, who, t0) {
  const a = S.arms[i], ax = who[3], rise = E(U(B.rise + 0.15 * i, B.rise + 1.1 + 0.15 * i, t));
  if (rise <= 0) return null;
  const tw = t0 + INWATER, sink = E(U(tw, tw + 0.35, t));
  if (sink >= 1) {   // then up again, tall and swaying over the empty deck (still hungry)
    const up = E(U(tw + 0.3, tw + 1.2, t)); if (up <= 0) return null;
    a.group.visible = true; a.set(armPts(t + 1.3 * i, { x0: ax, grip: 0, tall: 0.8, wig: 0.9, out: up }), { r0: 0.46, tip: 0.04, hint: [0, -0.3, -1] }); return a;
  }
  const { tip, gone } = taleTip(t, who, t0, i), w = (f, p) => 0.12 * Math.sin(t * f + p + i * 2);
  const dn = (1 - rise) * 9 + sink * 7;
  const base = [ax + 1.2, -3.0, 8.6], top = [ax + 0.3 + w(1.3, 0), Math.max(DECK + 3.0, tip[1] + 1.2), lerp(4.6, 6.0, U(t0 + 0.4, tw, t))];
  const pts = [];
  for (const u of [0, 0.16, 0.32, 0.47, 0.6, 0.72, 0.82]) {        // the body: base (in the sea) - over the rail - to the tip
    const p = [0, 1, 2].map((j) => (1 - u) * (1 - u) * base[j] + 2 * u * (1 - u) * top[j] + u * u * tip[j]);
    pts.push(V(p[0] + w(1.7, u * 3) * u, p[1] - dn * (1 - u * 0.15), p[2]));
  }
  // the tip curls round their middle (passing in front of them, toward the camera on the port side)
  for (const d of [[-0.3, 0.14, 0.2], [-0.12, -0.02, -0.24], [0.24, 0.06, -0.12]]) pts.push(V(tip[0] + d[0], tip[1] + d[1] - dn, tip[2] + d[2]));
  a.group.visible = true; a.set(pts, { r0: 0.46, tip: 0.04, hint: [0, -0.3, -1], squeeze: 0.3 });
  return a;
}
// the crew in the tale: chatting by the rail, then scared (the arms rise behind them), grabbed (kicking, held round the
// middle), gone over the rail with a splash
function taleCrew(S, t) {
  TALE.forEach((who, i) => {
    const [id, px, pz] = who, t0 = B.grabs[i], { tip, gone } = taleTip(t, who, t0, i);
    taleArm(S, i, t, who, t0);
    const sp = U(t0 + INWATER, t0 + INWATER + 1.1, t);
    if (sp > 0 && sp < 1) prop(['splash', 'splash2', 'splash3'][i], who[3] + 0.5, 0, 7.0, { u: sp, s: 3.0 });
    if (gone) return;
    const kick = Math.sin(t * 15 + i * 2), up = t >= t0 + 0.05, fear = t > B.rise + 0.5 + 0.2 * i;
    const o = up ? { ...scared(t, i), legL: [0.5 * kick, -0.5], legR: [-0.5 * kick, -0.4], mouth: 0.9, round: 1, smile: -0.5, mute: true }
      : fear ? { ...scared(t, i), smile: -0.4, look: [0.2, 0, -0.2][i], mute: true }
      : { ...rest, smile: 0.5, look: [-0.4, 0.3, 0.4][i], mute: true };
    put(id, up ? tip[0] : px, up ? tip[2] : pz, o, up ? tip[1] - WAIST : DECK);
  });
}
cut(0, 'open: the tall tale — the squid takes the crew (Crane, Haldor, Ruth)', (W, t, k, c) => {
  const S = deck(W, t, { beast: SHADOW(U(0.2, B.rise, t) * 0.9) });
  taleCrew(S, t);
  cam(S, c, [3.5, DECK + 1.45, lerp(-1.35, -1.0, E(k))], [3.5, DECK + 1.85, 3.0], 50);
  finish(S, c, V(3.5, 2, 2.5), 10); return GR();
});
cut(S_('o2', -0.35), 'open: Finn alone on the deck — it got everybody!', (W, t, k, c) => {
  const S = deck(W, t, { beast: SHADOW(0.9) });
  arm(S, 0, t, { x0: 4.3, grip: 0, tall: 0.85, wig: 0.9, r0: 0.5 }); arm(S, 1, t + 1.3, { x0: 1.5, grip: 0, tall: 0.75, wig: 0.8, r0: 0.46 });
  put('finn', 4.8, 2.0, { ...scared(t), smile: -0.6, brows: 'worried', sweat: 1, shout: true, minRound: 0.75, look: 0.15 });   // a scream, not a grin
  cu(S, c, C.finn, { d: -2.1, fov: 38, side: 0.3, up: 0.15, dy: -0.15 });
  finish(S, c, V(4.7, 2, 2.0)); return GR();
});
// the truth, that evening: Haldor telling it big, Finn believing every word, Crane not buying any of it
cut(S_('o2b', -0.25), "open: that's just how Haldor tells it (sunset)", (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.sunset, wind: 1, flag: 0.8, roll: 0.5, marks: true, tint: [1.0, 0.86, 0.74] });
  const g = Math.sin(t * 3.1), big = t > W_('o2b', 'haldor', 0, -0.5);
  put('bosun', 4.0, 1.7, { view: 'front', armL: arm2(-2.35 - 0.25 * g, 0.45), armR: arm2(2.35 + 0.25 * g, -0.45), brows: 'angry', wide: 1, smile: 0.6, mouth: 0.35 + 0.15 * Math.abs(g), look: 0.4, mute: true });
  put('finn', 5.2, 2.3, { ...rest, look: -0.5, wide: 1, brows: 'shock', mouth: 0.35, round: 0.8, mute: true });
  put('captain', 2.25, 1.45, { ...cross('captain'), brows: 'neutral', lid: 0.5, smile: -0.2, look: big ? 0.45 : 0.2, mute: true });
  cam(S, c, [lerp(3.95, 3.75, E(k)), DECK + 1.35, -1.9], [3.75, DECK + 1.2, 1.9], 44);
  finish(S, c, V(3.5, 2, 1.8)); return GOLDG({ tint: [1.1, 0.93, 0.78] });
});
// but a giant squid really did grab the Kestrel (the real arm, round the ship, from the sea)
cut(S_('o2c', -0.1), 'open: but a squid really did grab the Kestrel', (W, t, k, c) => {
  const S = deck(W, t, { beast: SHADOW(0.9) }); arm(S, 0, t, { wig: 0.5, sq: 0.5 }); arm(S, 1, t, { x0: TALL, grip: 0, r0: 0.55, tall: 0.92, wig: 0.6 });
  at('finn', scared(t)); at('bosun', scared(t, 1)); at('captain', scared(t, 2)); at('ruth', scared(t, 3));
  camW(c, [lerp(16, 13, E(k)), 1.2, lerp(26, 22, E(k))], [1, 3.2, 0], 42); glowSun(S, c, 0.3);
  finish(S, c, V(2, 2, 3), 14); return GR();
});
cut(S_('o3', -0.1), 'open: by the end, a real sea monster in the eye', (W, t, k, c) => {
  const S = deck(W, t, { beast: EYEW() }); eyeAt({ lx: 0, ly: -1, alpha: 1 });
  camW(c, [EYE.x - 0.1, lerp(3.4, 2.4, E(k)), EYE.z + 0.15], [EYE.x, 0, EYE.z], 26);
  finish(S, c, null); return GR({ vignette: 0.25 });
});
cutP(W_('o3', 'find', 0, -0.2), 'open: the one thing in the whole ocean that scares it', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'hide', shake: 1 }); PICCAM(c, k); return PICG(); });

// ===== act 1: a calm day
cut(S_('a1', -0.4), 'a1: you are Finn, the youngest pirate on the Kestrel', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0.8, flag: 0.5, roll: 0.6 }), wv = U(S_('a1', 0.2), S_('a1', 1.6), t);
  at('finn', { ...rest, ...(wv > 0 && wv < 1 ? wave(t) : {}), smile: 0.8, look: 0.05 }); at('ruth', { ...rest, look: 0.3, smile: 0.3 });
  cu(S, c, C.finn, { d: lerp(-2.6, -2.0, E(k)), fov: 36, up: 0.1, dy: -0.25 });
  finish(S, c, V(3.6, 2, 1.9)); return GR();
});
cut(S_('a2', -0.15), 'a2: sailing past the Canary Islands', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.sail, speed: 2.2, wind: 1, flag: 0.8, roll: 0.8 });
  cam(S, c, [lerp(-26, -20, k), lerp(14, 11, k), lerp(26, 22, k)], [2, 3, 0], 42); glowSun(S, c, 0.3);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cutP(W_('a2', 'over', 0, -0.2), 'a2: over water more than three kilometres deep', (W, t, k, c) => { pic(W, 'depth', { t, km: 3, floor: true }); PICCAM(c, k, 7.8, 7.5); return PICG(); });
cut(S_('a3', -0.1), 'a3: the wind stopped, the sails went flat', (W, t, k, c) => {
  const w = 1 - U(W_('a3', 'stopped'), W_('a3', 'flat', 0, 0.6), t), S = deck(W, t, { wind: w, flag: 0.8 * w, roll: 0.5 });
  cam(S, c, [-1.5, DECK + 1.6, -2.2], [1.8, DECK + 9, 0], 52);
  finish(S, c, V(0, 6, 0), 14); return GR();
});
cut(S_('a3b', -0.1), 'a3b: sailors hated days like this', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('sailor', 0.0, 1.4, { ...rest, view: 'side', dir: -1, lean: -0.15, lid: 0.7, brows: 'worried', mouth: 0.25, round: 0.8 });          // fanning? no: slumped, yawning
  put('sailor2', 2.6, -0.6, { armL: arm2(-2.4, 0.9), armR: arm2(2.4, -0.9), lid: 0.8, mouth: 0.7, round: 0.9, tilt: -0.15 });   // a big yawn and stretch
  at('ruth', { ...cross('ruth'), lid: 0.4, smile: -0.2, look: 0.2 }); at('finn', { ...rest, armR: { reach: [0.12, 1.45] }, brows: 'worried', smile: -0.2, look: -0.3 });  // wipes his brow
  put('sailor3', 4.5, -0.9, { ...rest, look: 0.4, lid: 0.5, sweat: 1 });
  cam(S, c, [lerp(6.2, 5.8, k), DECK + 1.6, lerp(4.0, 3.6, k)], [1.5, DECK + 1.0, -0.3], 46);
  finish(S, c, V(2, 2, 0.5)); return GR({ exposure: 1.1 });
});
cut(S_('a4', -0.2), 'a4: Crane — no wind, no sailing; Haldor, catch us dinner', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), p = U(W_('a4', 'haldor', 0, -0.2), W_('a4', 'haldor', 0, 0.3), t);
  at('captain', { ...(p > 0 ? point(0.1) : hips('captain')), look: p > 0 ? 0.6 : 0.1, brows: 'neutral' });
  cu(S, c, C.captain, { d: 2.0, fov: 34, side: -0.3, dy: -0.2 });
  finish(S, c, V(1.5, 2, 0.6)); return GR();
});
cut(S_('a5', -0.15), 'a5: Haldor drops a fishing line over the side', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), cast = U(S_('a5', 0.3), S_('a5', 1.3), t), turn = t > W_('a5', 'while', 0, -0.1);
  as('fisher', 'bosun', ...FISH, fishPose({ dir: turn ? -1 : 1, rodA: lerp(0.6, 2.0, cast), smile: turn ? 0.7 : 0.2, look: turn ? -0.4 : 0.2, brows: turn ? 'angry' : 'neutral' }));
  put('finn', 3.3, 2.2, { ...rest, look: 0.4 });
  rope(0, [[FISH[0] + 0.6, 3.05 + DY, FISH[1] + 1.4], [FISH[0] + 0.7, 1.5 + DY, FISH[1] + 2.4], [FISH[0] + 0.75, 0.0, FISH[1] + 3.2]], 0.008);
  cam(S, c, [lerp(2.6, 2.9, k), DECK + 1.35, -0.4], [4.6, DECK + 1.2, 2.6], 44);
  finish(S, c, V(4.5, 2, 2.5)); return GR();
});
cut(S_('a6', -0.15), 'a6: Haldor — have you ever heard of the Kraken?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), wide = W_('a6', 'island', 0, -0.3) < t;
  as('fisher', 'bosun', ...FISH, fishPose({ dir: -1, smile: 0.5, look: -0.5, brows: 'angry', armL: wide ? arm2(-2.4, 0.5) : arm2(1.15, 0.55) }));
  put('finn', 3.9, 2.0, { ...rest, look: 0.5, brows: wide ? 'shock' : 'neutral', wide: wide ? 1 : 0 });
  cam(S, c, [3.6, DECK + 1.3, -0.6], [4.6, DECK + 1.15, 2.6], 38);
  finish(S, c, V(4.5, 2, 2.5)); return GR();
});
cutP(S_('a7', -0.1), 'a7: the 1750s, a bishop in Norway writes the Kraken into his book', (W, t, k, c) => { pic(W, 'kraken', { t, k: k * 0.4 }); PICCAM(c, k); return OLD(); });
cutP(S_('a8', -0.1), 'a8: its back like a group of little islands', (W, t, k, c) => { pic(W, 'kraken', { t, k: 0.4 + 0.6 * k }); PICCAM(c, k, 7.4, 7.0); return OLD(); });   // (6.6 cut the title off)
cut(S_('a9', -0.15), 'a9: Haldor — it reaches up and grabs a whole ship!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), g = U(W_('a9', 'grabs', 0, -0.1), W_('a9', 'grabs', 0, 0.25), t);
  as('fisher', 'bosun', ...FISH, { view: 'front', armL: arm2(-2.5 + 0.9 * g, 0.4 + 0.6 * g), armR: arm2(2.5 - 0.9 * g, -0.4 - 0.6 * g, { hold: 'rod' }), rodA: 2.6, rodLen: 1.2, brows: 'angry', smile: 0.4, wide: 1, look: -0.3 });
  cu(S, c, C.fisher, { d: -2.1, fov: 36, side: 0.4, dy: -0.15, tid: 'bosun' });
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a10', -0.15), 'a10: Crane — stop scaring the boy', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('captain', 3.0, 1.2, { ...cross('captain'), brows: 'angry', look: 0.3 }); put('finn', 3.9, 2.0, { ...rest, look: -0.4, brows: 'worried' });
  as('fisher', 'bosun', ...FISH, fishPose({ dir: -1, smile: -0.2, look: -0.4, brows: 'worried' }));
  cam(S, c, [2.2, DECK + 1.35, -1.2], [3.6, DECK + 1.25, 1.6], 42);
  finish(S, c, V(3.5, 2, 1.5)); return GR();
});
cut(S_('a11', -0.1), 'a11: nothing in the sea is as big as an island', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  camW(c, [lerp(-40, -46, k), lerp(22, 26, k), lerp(-30, -36, k)], [0, 0, 0], 40); glowSun(S, c, 0.25);
  finish(S, c, V(0, 2, 0), 16); return GR();
});
cutP(S_('a12', -0.1), 'a12: for hundreds of years, sailors told stories of giant arms', (W, t, k, c) => { pic(W, 'tales', { t, k }); PICCAM(c, k); return OLD(); });
cut(W_('a12', 'some', 0, -0.2), 'a12: and some of those stories were true', (W, t, k, c) => {
  const tr = U(W_('a12', 'some', 0, 0), END('a12', 0.5), t), S = deck(W, t, { wind: 0, beast: [AX + 4, lerp(15, 9, tr), 2.2, 1.5 * tr, 10, 3.5] });
  camW(c, [AX + 1, lerp(6.0, 5.4, k), lerp(16, 15, k)], [AX + 4, -0.3, 10], 44);
  finish(S, c, null); return GR();
});
cut(S_('a13', -0.15), 'a13: the fishing line went tight', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), tug = U(S_('a13', 0.2), S_('a13', 0.6), t), j = 0.03 * Math.sin(t * 23) * tug;
  as('fisher', 'bosun', FISH[0] - 0.15 * tug, FISH[1], fishPose({ rodA: lerp(2.0, 2.6, tug) + j * 3, lean: -0.15 * tug, brows: tug > 0.5 ? 'shock' : 'neutral', wide: tug, mouth: 0.4 * tug, round: 0.8, look: 0.3 }));
  rope(0, [[FISH[0] + 0.6, 3.05 + DY, FISH[1] + 1.4], [FISH[0] + 0.9 + j, 1.4 + DY, FISH[1] + 2.0], [FISH[0] + 1.2, -0.2, FISH[1] + 2.6]], 0.01);
  cu(S, c, C.fisher, { d: -2.3, fov: 38, side: 0.8, dy: -0.25, tid: 'bosun' });
  finish(S, c, V(5, 2, 3)); return GR();
});
cut(S_('a14', -0.15), 'a14: Haldor — I have got one! help me pull!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), j = 0.04 * Math.sin(t * 19);
  as('fisher', 'bosun', FISH[0] - 0.2, FISH[1], fishPose({ rodA: 2.6 + j, lean: -0.2, legL: [0.45, -0.1], legR: [-0.2, 0.2], brows: 'worried', shout: true, look: -0.3 }));
  rope(0, [[FISH[0] + 0.5, 3.05 + DY, FISH[1] + 1.4], [FISH[0] + 0.9, 1.4 + DY, FISH[1] + 2.0], [FISH[0] + 1.2, -0.2, FISH[1] + 2.6]], 0.01);
  cam(S, c, [3.4, DECK + 1.2, 0.3], [5.0, DECK + 1.2, 2.8], 40);
  finish(S, c, V(5, 2, 3)); return GR();
});
// the tug of war: the line over the rail at AX + 0.8, the crew pulling inboard toward port (seen from the bow)
const TUG = ['bosun', 'finn', 'captain', 'ruth', 'sailor', 'sailor2'];
const TUGZ = [3.0, 2.3, 1.6, 0.9, 0.2, -0.5];
function tugOfWar(S, t, slack = 0) {
  const fall = E(slack);
  TUG.forEach((id, i) => { const z = TUGZ[i] - 0.4 * fall - 0.05 * Math.sin(t * 5 + i), x = AX + 0.8 + (i % 2 ? 0.12 : -0.12);
    put(id, x, z, slack > 0.3 ? { ...fallen, dir: -1, mouth: 0.5 } : pull(t, i, { dir: -1, mute: id !== 'bosun' })); });
  const y = DECK + 1.0 + DY, xr = AX + 0.8;
  if (slack < 0.3) rope(1, [[xr, 3.05 + DY, 4.1], [xr, y + 0.2, 3.2], [xr, y, -0.6]], 0.02);
  else rope(1, [[xr, 3.05 + DY, 4.1], [xr - 0.2, DECK + 0.05 + DY, 3.0], [xr + 0.3, DECK + 0.05 + DY, 1.0], [xr, y - 0.3, -0.9]], 0.02);
  rope(0, [[xr, 3.05 + DY, 4.1], [xr + 0.2, 1.4 + DY, 5.0 + (slack > 0.3 ? -0.5 : 0)], [xr + 0.3, -0.2, 5.6]], 0.012);
}
cut(S_('a15', -0.1), 'a15: you grabbed the line, then Crane, then the whole crew', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); tugOfWar(S, t, 0);
  cam(S, c, [AX + 4.6, DECK + 3.1, lerp(1.6, 1.2, k)], [AX + 0.8, DECK + 0.9, 1.2], 52);
  finish(S, c, V(AX, 2, 1.5)); return GR();
});
cut(S_('a16', -0.1), 'a16: the line went slack — bitten straight through', (W, t, k, c) => {
  const s = U(W_('a16', 'slack', 0, -0.2), W_('a16', 'slack', 0, 0.3), t), S = deck(W, t, { wind: 0 }); tugOfWar(S, t, s);
  cam(S, c, [AX + 4.6, DECK + 3.1, 1.2], [AX + 0.8, DECK + 0.7, 1.2], 52);
  finish(S, c, V(AX, 2, 1.5)); return GR();
});
cut(S_('a17', -0.15), 'a17: Finn — what fish can bite through that?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  as('finnRod', 'finn', AX + 0.9, 2.2, { armR: arm2(1.4, 0.4, { hold: 'rod' }), rodA: 1.4, rodLen: 0.6, rodLine: null, armL: arm2(-0.1, 0.05), brows: 'worried', look: 0.35 });
  cu(S, c, C.finnRod, { d: -1.9, fov: 34, side: 0.3, dy: -0.18, tid: 'finn' });
  finish(S, c, V(AX + 1, 2, 2)); return GR();
});
cut(S_('a18', -0.1), 'a18: the water under the ship turned dark', (W, t, k, c) => {
  const d = U(W_('a18', 'water', 0, -0.2), W_('a18', 'dark', 0, 0.6), t), S = deck(W, t, { wind: 0, beast: [AX + 1, 6.0, 1.5, 1.6 * d, 9 + 6 * d, 3.4 + 2.4 * d] });
  camW(c, [lerp(16, 14, k), lerp(16, 14, k), lerp(20, 18, k)], [2, 0, 3], 44);
  finish(S, c, V(2, 2, 3), 14); return GR();
});
cut(S_('a19', -0.1), 'a19: but not a single cloud in the sky', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) });
  for (const [id, dx] of [['finn', 0], ['captain', 0], ['bosun', 0], ['ruth', 0]]) at(id, { ...rest, look: 0.2, headY: 0.04, brows: 'worried', eyeY: 0.6 }, dx);
  cam(S, c, [2.6, DECK + 0.6, -1.4], [3.0, DECK + lerp(3, 10, E(k)), 1.5], 50);
  finish(S, c, V(2.5, 2, 1)); return GR();
});
cutP(S_('a20', -0.1), 'a20: something enormous coming up from the deep', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'rise' }); PICCAM(c, k); return PICG(); });
cut(W_('a20', 'then', 0, -0.15), 'a20: and then it came out of the water', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) }); armNow(S, t); armB(S, t);
  const sp = U(B.armUp, B.armUp + 1.0, t); if (sp > 0 && sp < 1) prop('splash', AX + 1.2, 0, 6.6, { u: sp, s: 2.4 });
  for (const id of ['finn', 'captain', 'bosun']) at(id, scared(t, BK[id]));
  camW(c, [AX + 8, 1.6, 15], [AX, 3.2, 3], 46); glowSun(S, c, 0.25);
  finish(S, c, V(AX, 2, 3), 12); return GR();
});
cut(S_('a21', -0.2), 'a21: Finn — something has got the ship! (the thumbnail again)', (W, t, k, c) => thumbScene(W, t, c, 0.2 + 0.5 * E(k), { grip: U(B.armUp + 0.7, B.armGrip, t), finn: { mute: false, shout: true } }));
cut(S_('a22', -0.15), 'a22: Crane — everybody back! away from the rail!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) }); armNow(S, t); armB(S, t);
  const b = E(U(S_('a22', 0.2), END('a22', 0.4), t));
  put('captain', 2.4, 0.2, { ...point(0.3), view: 'front', shout: true, brows: 'angry', look: 0.4 });
  put('finn', 3.7, lerp(2.6, 1.0, b), walk(t * 9, { dir: -1, brows: 'shock', wide: 1, mute: true }));
  put('bosun', 4.6, lerp(2.4, 0.4, b), walk(t * 8 + 1, { dir: -1, brows: 'shock', wide: 1, mouth: 0.6, round: 0.9 }));
  put('ruth', 5.3, lerp(2.2, 0.6, b), walk(t * 8.5 + 2, { dir: -1, brows: 'worried' }));
  cam(S, c, [6.4, DECK + 1.7, -2.6], [3.4, DECK + 1.9, 2.4], 50);
  finish(S, c, V(3.5, 2, 1.5), 10); return GR();
});

// ===== act 2: it's real
cut(S_('b1', -0.2), 'b1: an arm, as thick as a tree trunk, covered in suckers', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) }); armNow(S, t);
  cam(S, c, [lerp(AX - 1.8, AX - 1.4, k), DECK + 1.7, 1.4], [AX + 0.1, DECK + 1.25, 3.9], 40);
  finish(S, c, V(AX, 3, 3.5), 6); return GR();
});
cut(W_('b1', 'wrapped', 0, -0.3), 'b1: wrapped around the Kestrel', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) }); armNow(S, t); armB(S, t);
  camW(c, [lerp(10, 13, k), lerp(6, 8, k), lerp(20, 24, k)], [1, 2.5, 0], 44); glowSun(S, c, 0.25);
  finish(S, c, V(1, 2, 3), 14); return GR();
});
cut(S_('b2', -0.15), 'b2: Haldor — it is the Kraken! I told you!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', 0.35, -1.5, { view: 'side', dir: 1, armL: { reach: [0.25, 1.2] }, armR: { reach: [0.3, 1.0] }, brows: 'shock', wide: 1, shout: true, look: 0.3, lean: -0.1 });   // beside the mainmast, clear of it
  cam(S, c, [-1.4, DECK + 1.4, -2.7], [0.5, DECK + 1.3, -0.9], 40);
  finish(S, c, V(0.6, 2, -0.5)); return GR();
});
cutP(S_('b3', -0.1), 'b3: not the Kraken — a giant squid', (W, t, k, c) => { pic(W, 'body', { t, mode: 'none' }); PICCAM(c, k, 8.2, 7.4); return PICG(); });
cutP(S_('b4', -0.1), 'b4: about twelve metres, as long as a bus', (W, t, k, c) => { pic(W, 'bus', { t, k: U(S_('b4', 0), W_('b4', 'bus', 0, 0.6), t) }); PICCAM(c, k); return PICG(); });
cutP(S_('b5', -0.1), 'b5: eight arms and two long tentacles', (W, t, k, c) => { pic(W, 'body', { t, mode: 'arms' }); PICCAM(c, k); return PICG(); });
cutP(W_('b5', 'suckers', 0, -0.2), 'b5: suckers with rings of tiny sharp teeth', (W, t, k, c) => { pic(W, 'body', { t, mode: 'suckers' }); PICCAM(c, k); return PICG(); });
cutP(S_('b6', -0.1), 'b6: a hard sharp beak like a parrot', (W, t, k, c) => { pic(W, 'body', { t, mode: 'beak' }); PICCAM(c, k); return PICG(); });
cut(S_('b7', -0.15), 'b7: Finn — so that cut the fishing line!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); armNow(S, t);
  as('finnRod', 'finn', 2.2, 0.9, { armR: arm2(1.3, 0.3, { hold: 'rod' }), rodA: 1.2, rodLen: 0.6, armL: arm2(-1.4, 0.2, { point: true }), brows: 'shock', wide: 1, look: 0.4 });
  cam(S, c, [1.7, DECK + 1.25, -0.9], [2.9, DECK + 1.35, 2.4], 40);   // the arm beside him, not behind his head
  finish(S, c, V(2.5, 2, 1.5)); return GR();
});
cutP(S_('b8', -0.1), 'b8: three hearts, and blue blood', (W, t, k, c) => { pic(W, 'body', { t, mode: t > W_('b8', 'blood', 0, -0.4) ? 'blood' : 'hearts' }); PICCAM(c, k); return PICG(); });
cut(S_('b9', -0.15), 'b9: Haldor — three whole hearts, and not one likes me', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', 0.6, -0.9, { view: 'side', dir: 1, armL: { reach: [0.25, 1.1] }, armR: arm2(0.4, 0.2), brows: 'worried', smile: -0.6, look: 0.1, nod: -0.3 });
  cu(S, c, C.bosun, { d: -1.9, fov: 34, side: 0.5, dy: -0.15 });
  finish(S, c, V(0.6, 2, -0.5)); return GR();
});
cutP(S_('b10', -0.1), 'b10: 1861, the French warship Alecton', (W, t, k, c) => { pic(W, 'alecton', { t, k }); PICCAM(c, k); return OLD(); });
cutP(S_('b11', -0.1), 'b11: the rope, and only a piece of the tail', (W, t, k, c) => { pic(W, 'alecton', { t, k, tear: U(W_('b11', 'tore', 0, -0.2), W_('b11', 'tore', 0, 1.4), t) }); PICCAM(c, k, 7.6, 7.0); return OLD(); });
cutP(S_('b12', -0.1), 'b12: Jules Verne — Twenty Thousand Leagues Under the Sea', (W, t, k, c) => { pic(W, 'verne', { t, k }); PICCAM(c, k); return OLD({ sepia: 0.3 }); });
cutP(S_('b13', -0.1), 'b13: the first photo in the deep (2004), the first video (2012)', (W, t, k, c) => {
  const v = t > W_('b13', 'video', 0, -0.3); pic(W, 'deep', { t, k: k * 0.7, flash: v ? null : W_('b13', 'photo', 0, 0), rec: v, lure: false }); PICCAM(c, k); return PICG({ sat: 1.0 });
});
cutP(S_('b14', -0.1), 'b14: a fake jellyfish with flashing lights as bait', (W, t, k, c) => { pic(W, 'deep', { t, k, k0: 0.0, lure: true, rec: true }); PICCAM(c, k, 7.8, 7.0); return PICG({ sat: 1.0, bloom: 0.35, thresh: 0.8 }); });
cut(S_('b15', -0.15), 'b15: Crane — fetch the biggest mop we have got', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); armNow(S, t);
  put('captain', 2.3, 0.4, { ...(t > W_('b15', 'haldor', 0, -0.2) ? point(0.2) : cross('captain')), brows: 'angry', look: 0.5 });
  cam(S, c, [4.3, DECK + 1.5, -0.9], [2.7, DECK + 1.55, 1.1], 36);   // from forward: the arm is not behind his hat, the mast out of frame
  finish(S, c, V(2.5, 2, 1)); return GR();
});
cut(S_('b16', -0.1), 'b16: Haldor pokes the arm with the mop, from very far away', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); const p = Math.max(0, Math.sin((t - S_('b16')) * 3.2));
  as('mopper', 'bosun', 3.45, 0.35, { view: 'side', dir: -1, lean: -0.3, legL: [0.7, -0.05], legR: [-0.5, 0.25], armR: arm2(1.6, 0.0, { hold: 'mop', tip: [1.85 + 0.25 * p, 0.95] }), armL: arm2(1.4, 0.1), brows: 'worried', mouth: 0.3, round: 0.8, look: 0.2, sweat: 1 });
  cam(S, c, [7.4, DECK + 1.4, -1.2], [4.1, DECK + 1.0, 1.15], 46);
  finish(S, c, V(AX, 2, 2)); return GR();
});
cut(S_('b17', -0.1), 'b17: the arm lets go and slides back into the water', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); armNow(S, t);
  const sp = U(B.letGo + 0.9, B.letGo + 2.0, t); if (sp > 0 && sp < 1) prop('splash', AX + 1.1, 0, 6.2, { u: sp, s: 2 });
  camW(c, [AX + 6, 2.0, 14], [AX, 2.0, 4], 42);
  finish(S, c, V(AX, 2, 4), 10); return GR();
});
cut(W_('b17', 'leaving', 0, -0.2), 'b17: a row of perfect round marks on the side', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, marks: true });
  camW(c, [lerp(1.0, 2.0, k), 2.0, 9.5], [3.0, 1.6, 4.0], 38);
  finish(S, c, V(3, 1.5, 4), 8); return GR();
});
cut(S_('b18', -0.15), 'b18: the crew cheered', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), look = t > W_('b18', 'but', 0, -0.1);
  for (const [id, x, z] of [['captain', 1.4, 0.5], ['bosun', 2.6, 0.2], ['ruth', 2.0, 1.3], ['sailor', 0.4, 1.4], ['sailor2', 3.2, -0.7], ['sailor3', 1.0, -0.5]]) put(id, x, z, cheer(t, BK[id]));
  put('finn', AX + 0.6, 3.25, look ? lean({ view: 'side', dir: -1, look: 0.4, brows: 'worried' }) : { ...rest, look: 0.4 });
  cam(S, c, [lerp(6.6, 6.2, k), DECK + 1.6, -2.2], [2.6, DECK + 1.3, 1.4], 50);
  finish(S, c, V(2.5, 2, 1)); return GR();
});
cut(S_('b19', -0.1), 'b19: in the clear blue water, something looking back', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: EYEW() }), a = U(W_('b19', 'something', 0, -0.2), END('b19', 0.3), t);
  eyeAt({ alpha: a, lid: 1 - a, ly: -1, t });
  camW(c, [EYE.x - 0.4, 3.6, EYE.z - 1.6], [EYE.x, 0, EYE.z + 0.3], lerp(44, 34, E(k)));
  finish(S, c, null); return GR();
});
cut(S_('b20', -0.1), 'b20: an eye, as big as a dinner plate', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: EYEW() }); eyeAt({ ly: -1, lx: 0.2 * Math.sin(t), t });
  camW(c, [EYE.x - 0.05, lerp(2.6, 2.1, E(k)), EYE.z + 0.05], [EYE.x, 0, EYE.z], 26);
  finish(S, c, null); return GR({ vignette: 0.22 });
});
cut(S_('b21', -0.15), 'b21: Finn — captain, it is looking at me', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: EYEW() }); eyeAt({ ly: -1, t });
  put('finn', AX + 0.3, 3.35, { view: 'front', armL: { reach: [-0.3, 0.9] }, armR: arm2(0.3, 0.1), brows: 'worried', wide: 1, look: 0.4 });   // turns from the rail to the captain
  cam(S, c, [AX - 0.6, DECK + 1.25, 1.3], [AX + 0.25, DECK + 1.15, 3.4], 36);
  finish(S, c, V(AX, 2, 3)); return GR();
});

// ===== act 3: the eye
cut(S_('c1', -0.2), 'c1: the biggest eyes of any animal on Earth', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: EYEW() }); eyeAt({ lx: Math.sin(t * 0.8), ly: -0.6, t });
  camW(c, [EYE.x + lerp(0.6, 0.2, k), lerp(1.6, 1.3, k), EYE.z - 1.0], [EYE.x, 0, EYE.z], 34);
  finish(S, c, null); return GR({ vignette: 0.22 });
});
cutP(S_('c2', -0.1), 'c2: deep down it is almost completely dark', (W, t, k, c) => { pic(W, 'deep', { t, k: 0.6, lure: false, dark: true }); PICCAM(c, k); return PICG({ exposure: 0.9 }); });
cutP(S_('c3', -0.1), 'c3: eyes made to spot their biggest enemy far away', (W, t, k, c) => { pic(W, 'deep', { t, k: 0.8, enemy: E(k) }); PICCAM(c, k, 7.8, 7.2); return PICG({ bloom: 0.3, thresh: 0.8 }); });
cut(S_('c4', -0.15), 'c4: Finn — what could it be scared of?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(1) });
  put('finn', AX + 0.3, 3.3, { view: 'side', dir: -1, armL: { reach: [-0.2, 0.95] }, armR: arm2(-0.6, 0.6), brows: 'worried', look: -0.4 });
  cu(S, c, C.finn, { d: -2.0, fov: 34, side: 0.5, dy: -0.15 });
  finish(S, c, V(AX, 2, 3)); return GR();
});
cutP(S_('c5', -0.1), 'c5: it is pressed flat against the bottom of the ship, hiding', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'hide', shake: 0.3 }); PICCAM(c, k); return PICG(); });
cutP(S_('c6', -0.1), 'c6: all of its arms are trembling', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'hide', shake: 1.0 }); PICCAM(c, k, 7.0, 6.2); return PICG(); });
cut(S_('c7', -0.15), 'c7: Crane — it is hiding; something out there is scaring it', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('captain', AX - 0.5, 3.2, { view: 'side', dir: 1, armL: { reach: [0.2, 0.95] }, armR: arm2(1.0, 0.6), brows: 'worried', look: 0.3 });
  put('finn', AX + 0.4, 3.4, lean({ view: 'side', dir: 1, look: 0.3, brows: 'worried' }));
  cam(S, c, [AX - 0.1, DECK + 1.4, 0.8], [AX, DECK + 1.2, 3.4], 40);
  finish(S, c, V(AX, 2, 3)); return GR();
});
cut(S_('c8', -0.1), 'c8: a tall cloud of mist, something huge and grey came up', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), s0 = B.spout1, up = U(B.surface, END('c8', 0.5), t);
  cam(S, c, [4.6, DECK + 1.6, -3.0], [18, 1.6, -30], 40);
  prop('whale', 24, lerp(WY - 2.5, WY, E(up)), -36, { t, swim: 0.1, dir: -1 });
  spoutFrom(c, { u: U(s0, s0 + 1.2, t), fade: U(s0 + 2.6, s0 + 4.5, t), t, lean: 0.55 });
  finish(S, c, null); return GR();
});
cut(S_('c9', -0.1), 'c9: a sperm whale, the giant squid\'s worst enemy', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  prop('whale', 22 - 1.5 * (t - S_('c9')), WY + 0.5, -24, { t, swim: 0.15, lx: -1, dir: -1 });
  camW(c, [lerp(11, 12.5, k), 1.2, -10], [19, 0.3, -24], 42); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cut(S_('c10', -0.1), 'c10: the biggest hunter with teeth, almost as long as a pirate ship', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  prop('whale', lerp(-6, -2, k), WY, -12, { t, swim: 0.2, dir: -1 });
  camW(c, [lerp(-2, 0, k), 9, -46], [-2, 1, -6], 34); glowSun(S, c, 0.2);
  finish(S, c, null); return GR();
});
cutP(S_('c11', -0.1), 'c11: they dive over a kilometre, and hold their breath for an hour', (W, t, k, c) => { pic(W, 'depth', { t, km: 2, dive: U(S_('c11', 0.2), W_('c11', 'dark', 0, 0.5), t), clock: t > W_('c11', 'hold', 0, -0.3) }); PICCAM(c, k); return PICG(); });
cutP(S_('c12', -0.1), 'c12: thousands of squid beaks in one whale\'s stomach', (W, t, k, c) => { pic(W, 'depth', { t, km: 2, beaks: t > W_('c12', 'thousands', 0, -0.5), dive: 1 }); PICCAM(c, k); return PICG(); });
cut(S_('c13', -0.15), 'c13: Haldor — even the sea monster has a sea monster?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', 2.6, -1.0, { ...cross('bosun'), brows: 'worried', smile: -0.5, look: -0.2, sweat: 1 });
  cu(S, c, C.bosun, { d: 2.0, fov: 34, side: 0.4, dy: -0.15 });
  finish(S, c, V(2.6, 2, -1)); return GR();
});
cut(S_('c14', -0.1), 'c14: round scars from squid suckers', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  prop('whale', -12, WY + 1.4, -16, { t, swim: 0.05, lx: 1 });
  camW(c, [lerp(-5.2, -5.8, k), 1.0, -7], [-5.5, 0.5, -16], 38);
  finish(S, c, null); return GR();
});
cut(S_('c15', -0.1), 'c15: the whale turned and swam straight toward the Kestrel', (W, t, k, c) => {
  const u = E(k), S = deck(W, t, { wind: 0, beast: [lerp(24, 18, u), lerp(-26, -18, u), -1.0, 0.8, 12, 3] });
  prop('whale', lerp(24, 18, u), WY, lerp(-27, -19, u), { t, swim: 0.3, dir: 1 });
  cam(S, c, [6.0, DECK + 1.8, -2.6], [18, 0.8, -20], 44);
  finish(S, c, null); return GR();
});
cut(S_('c16', -0.15), 'c16: Finn — do whales ever attack ships?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('finn', 1.4, -2.6, { view: 'side', dir: -1, armL: { reach: [-0.2, 0.95] }, armR: arm2(-0.5, 0.4), brows: 'worried', look: 0.2 });
  put('captain', 0.2, -2.3, { ...cross('captain'), brows: 'worried', look: -0.5 });
  cam(S, c, [-1.6, DECK + 1.3, 0.2], [0.9, DECK + 1.2, -2.5], 40);
  finish(S, c, V(1, 2, -2.5)); return GR();
});
cutP(S_('c17', -0.1), 'c17: 1820, a sperm whale rams the Essex', (W, t, k, c) => { pic(W, 'essex', { t, k: U(S_('c17'), W_('c17', 'sank', 0, 0.4), t) }); PICCAM(c, k); return OLD(); });
cutP(W_('c17', 'inspired', 0, -0.3), 'c17: it inspired the book Moby Dick', (W, t, k, c) => { pic(W, 'essex', { t, k, book: true }); PICCAM(c, k); return OLD({ sepia: 0.25 }); });
cut(S_('c18', -0.15), 'c18: Crane — everybody hold on to something!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('captain', 1.4, -0.6, { ...point(0.6), shout: true, brows: 'angry', look: -0.4 });
  put('bosun', 2.1, -1.9, { view: 'front', armL: { reach: [-0.3, 1.1] }, armR: { reach: [0.3, 1.1] }, brows: 'shock', wide: 1, mouth: 0.5, round: 0.9 });    // hugging the bell frame
  put('finn', 3.3, -0.6, { ...scared(t), mute: true }); put('ruth', 4.1, -0.5, { view: 'side', dir: -1, armL: { reach: [-0.3, 1.0] }, armR: { reach: [-0.25, 0.95] }, brows: 'worried' });
  cam(S, c, [lerp(4.8, 4.5, k), DECK + 1.7, 2.4], [1.8, DECK + 1.2, -1.0], 50);
  finish(S, c, V(2, 2, -1)); return GR();
});
cut(S_('c19', -0.1), 'c19: the whale coming, the squid hiding, the Kestrel in the middle', (W, t, k, c) => {
  const u = E(k), S = deck(W, t, { wind: 0, beast: SHADOW(0.9) });
  prop('whale', lerp(24, 20, u), WY, lerp(-24, -20, u), { t, swim: 0.3, dir: -1 });
  camW(c, [lerp(-18, -22, k), lerp(12, 14, k), lerp(-30, -34, k)], [6, 0, -8], 46); glowSun(S, c, 0.2);
  finish(S, c, V(0, 2, 0), 18); return GR();
});

// ===== act 4: the sleeping giant
// the whale beside the port side: dist 1 far .. 0 alongside; up 0..1 tips upright
function whaleBy(t, { dist = 0, up = 0, shut = false, lid = 0, jaw = 0, wide = false } = {}) {
  if (shut && up > 0.9) prop('zzz', WH.x - 1.2, 4.6, WH.z + 0.5, { t });
  return prop('whale', WH.x + 14 * dist, lerp(WY, -15.9, up), WH.z - 10 * dist, { t, swim: 0.2 * (1 - up), rot: up * PI / 2, dir: -1, shut, lid, jaw, wide });
}
cut(S_('d1', -0.2), 'd1: the whale came closer and closer', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), d = 1 - E(U(S_('d1'), W_('d1', 'stopped', 0, 0), t));
  whaleBy(t, { dist: d });
  for (const [id, x] of [['finn', 1.55], ['bosun', 2.3], ['captain', 0.6]]) put(id, x, -3.35, { ...scared(t, BK[id]), mute: true });
  camW(c, [-4, 1.1, -8.5], [12, 1.4, -11], 48);
  finish(S, c, V(0, 2, -4), 16); return GR();
});
cut(S_('d2', -0.1), 'd2: head up, tail down, standing straight up like a log', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), up = E(U(S_('d2', 0.3), W_('d2', 'hung', 0, 0), t));
  whaleBy(t, { up, shut: up > 0.7 });
  cam(S, c, [9, DECK + 2.6, -2.6], [10.5, 2.9, -11], 46);
  finish(S, c, null); return GR();
});
cut(S_('d3', -0.15), 'd3: Haldor — is it going to jump on us?', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); whaleBy(t, { up: 1, shut: true });
  put('bosun', PORT[0], PORT[1], { view: 'front', ...scared(t), mute: false, look: -0.3 });
  cam(S, c, [PORT[0] - 1.4, DECK + 1.5, PORT[1] + 2.4], [PORT[0] + 2.4, DECK + 1.6, PORT[1] - 3], 46);
  finish(S, c, V(1, 2, -3)); return GR();
});
cut(S_('d4', -0.1), 'd4: no, the whale was fast asleep', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }); whaleBy(t, { up: 1, shut: true });
  camW(c, [WH.x - 1.0, 1.2, WH.z + 5.5], [WH.x - 1.1, 0.9, WH.z], 34);
  finish(S, c, null); return GR();
});
cutP(S_('d5', -0.1), 'd5: sperm whales nap standing straight up', (W, t, k, c) => { pic(W, 'naps', { t, k: 0, boat: false }); PICCAM(c, k); return PICG(); });
cutP(S_('d6', -0.1), 'd6: 2008, scientists drift into a group of sleeping whales', (W, t, k, c) => { pic(W, 'naps', { t, k, boat: true }); PICCAM(c, k); return PICG(); });
cut(S_('d7', -0.15), 'd7: Finn — psst, squid! go home!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: EYEW() }); eyeAt({ ly: -1, t });
  put('finn', AX + 0.3, 3.4, { view: 'side', dir: 1, lean: 0.35, armL: { reach: [0.25, 0.95] }, armR: { reach: [0.3, 1.28] }, brows: 'neutral', look: 0.3, eyeY: -0.5 });   // a hand by his mouth, whispering down
  cam(S, c, [AX - 2.0, DECK + 1.35, 2.3], [AX + 0.4, DECK + 1.05, 3.6], 38);
  finish(S, c, V(AX, 2, 3)); return GR();
});
cut(S_('d8', -0.1), 'd8: maybe it understood you', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0, beast: SHADOW(0.5 * (1 - E(k))) }); eyeAt({ ly: -1, t, lid: U(0.2, 0.4, k) > 0 && k < 0.45 ? 1 : 0, alpha: 1 - U(0.55, 0.95, k) });   // a blink, then it sinks away
  camW(c, [EYE.x - 0.05, 2.4, EYE.z + 0.05], [EYE.x, 0, EYE.z], 28);
  finish(S, c, null); return GR();
});
cutP(W_('d8', 'let', 0, -0.2), 'd8: it let go and slid down into the dark', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'sink' }); PICCAM(c, k); return PICG(); });
cut(S_('d9', -0.1), 'd9: perfectly quiet; Haldor\'s nose began to itch', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), itch = t > W_('d9', 'nose', 0, -0.2);
  put('bosun', PORT[0], PORT[1], { ...rest, armR: itch ? { reach: [0.06, 1.3] } : rest.armR, brows: itch ? 'worried' : 'neutral', mouth: itch ? 0.15 : 0, look: 0.1, nod: 0.1 * Math.sin(t * 9) * (itch ? 1 : 0) });
  cu(S, c, C.bosun, { d: lerp(2.4, 1.5, E(k)), fov: 32, dy: -0.1 });
  finish(S, c, V(1, 2, -3)); return GR();
});
cut(S_('d10', -0.1), 'd10: he held it, he held it, then he sneezed', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), sn = W_('d10', 'sneezed', 0, -0.1), pre = U(S_('d10'), sn, t), boom = U(sn, sn + 0.25, t);
  put('bosun', PORT[0], PORT[1], { ...rest, armL: arm2(-0.6, 0.6), armR: arm2(0.6, -0.6), headY: 0.05 * pre * (1 - boom), nod: lerp(-0.5 * pre, 0.6, boom), lid: boom > 0 && boom < 1 ? 1 : 0.4 * pre, mouth: boom > 0 ? 0.9 : 0.3 * pre, round: 0.9, brows: 'worried', bob: -0.05 * boom });
  cu(S, c, C.bosun, { d: 1.6 + 0.4 * boom, fov: 32, dy: -0.1, side: 0.04 * Math.sin(t * 50) * (boom > 0 && boom < 1 ? 1 : 0) });
  finish(S, c, V(1, 2, -3)); return GR({ flash: 0.15 * (boom > 0 && boom < 1 ? 1 - boom : 0) });
});
cut(S_('d11', -0.1), 'd11: the whale woke up and gave a deep click', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), wake = t > S_('d11', 0.5), click = U(W_('d11', 'click', 0, 0), W_('d11', 'click', 0, 0.5), t), jolt = click > 0 && click < 1 ? Math.sin(click * PI * 6) * (1 - click) : 0;
  whaleBy(t, { up: 1, shut: !wake, wide: wake, jaw: jolt ? 0.6 : 0 });
  for (const id of ['finn', 'bosun', 'captain', 'ruth']) at(id, { ...scared(t, BK[id]), mute: true, bob: 0.04 * Math.abs(jolt) }, 0, -1.4);
  cam(S, c, [3.2, DECK + 1.4 + 0.03 * jolt, 2.6], [0, 1.4, -9], 48);
  finish(S, c, V(1, 2, -4), 14); return GR();
});
cutP(S_('d12', -0.1), 'd12: the loudest sounds of any animal, a flashlight made of sound', (W, t, k, c) => { pic(W, 'under', { t, k, mode: 'click' }); PICCAM(c, k); return PICG(); });
cut(S_('d13', -0.1), 'd13: it found nothing, so it took a breath and blew', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), down = E(U(S_('d13'), S_('d13', 1.6), t)), bl = B.blow;
  c.position.set(4.5, 3.6, -1.5); whaleBy(t, { up: 1 - down }); const bh = onCard(PC.whale, c, ...blowAt(PC.whale._o));
  camW(c, [4.5, 3.6, -1.5], [lerp(bh[0], WH.x, 0.35), 1.6, lerp(bh[2], WH.z, 0.35)], 52);
  spoutFrom(c, { u: U(bl, bl + 0.8, t), fade: U(bl + 2.5, bl + 4, t), t, lean: 0.6 });
  finish(S, c, null); return GR();
});
cut(S_('d14', -0.1), 'd14: the blowhole on the left, the spout forward and to the left', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  c.position.set(8, 1.6, -5.5); whaleBy(t, {}); const bh = onCard(PC.whale, c, ...blowAt(PC.whale._o));
  camW(c, [8, 1.6, -5.5], [bh[0], bh[1] + 1.6, bh[2]], 42);
  spoutFrom(c, { u: 1, fade: 0.15 + 0.15 * Math.sin(t), t, lean: 0.6 });
  finish(S, c, null); return GR();
});
cut(S_('d15', -0.1), 'd15: on the left side of the deck stood Bosun Haldor', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 });
  put('bosun', PORT[0], PORT[1], { ...rest, smile: 0.6, look: 0.2, happyEyes: 1 });
  cam(S, c, [lerp(-1.8, -1.4, k), DECK + 1.5, -0.4], [PORT[0], DECK + 1.1, PORT[1]], 40); whaleBy(t, {});
  spoutFrom(c, { u: 1, fade: 0.1, t, lean: 0.6 });
  finish(S, c, V(1, 2, -3)); return GR();
});
cut(S_('d16', -0.3), 'd16: Haldor, soaked — it smells like a thousand old fish!', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), u = U(S_('d16', -0.3), END('d16', 0.8), t);
  put('bosun', PORT[0], PORT[1], { ...rest, armR: { reach: [0.05, 1.2] }, armL: arm2(-1.6, 0.5), brows: 'angry', shout: true, look: 0.0, sweat: 1 });   // holding his nose
  prop('drench', PORT[0], DECK, PORT[1] + 0.05, { u, t });
  cu(S, c, C.bosun, { d: 2.2, fov: 36, dy: -0.25 });
  finish(S, c, V(1, 2, -3)); return GR();
});
cut(S_('d17', -0.1), 'd17: the whale dived, and its tail waved goodbye', (W, t, k, c) => {
  const S = deck(W, t, { wind: 0 }), r = U(S_('d17', 0.2), S_('d17', 1.4), t), s = U(END('d17', -0.6), END('d17', 1.0), t);
  prop('flukes', 5, lerp(-4.6, -0.4, E(r)) - 4.5 * E(s), -9, { t, tilt: 0.12 * Math.sin(t * 3), drip: 1 });
  put('finn', 2.3, -3.0, { ...wave(t), smile: 0.7, look: -0.6 });
  cam(S, c, [3.0, DECK + 1.9, 1.2], [5, 1.8, -9], 44);
  finish(S, c, V(2, 2, -3), 14); return GR();
});
cut(S_('d18', -0.1), 'd18: that evening the wind came back', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.sunset, speed: 2.2, wind: 1, flag: 0.8, roll: 0.8, tint: [1.0, 0.86, 0.74] });
  cam(S, c, [lerp(30, 24, k), lerp(10, 8, k), lerp(-26, -22, k)], [0, 3, 0], 40); glowSun(S, c, 0.6);
  finish(S, c, V(0, 2, 0), 18); return GOLDG();
});
cut(W_('d18', 'next', 0, -0.2), 'd18: the next morning, something on the deck', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.morning, wind: 0.5, flag: 0.4 });
  put('bosun', lerp(1.2, 3.6, E(k)), 1.7, walk(t * 5, { dir: 1, look: 0.2, brows: t > END('d18', -0.6) ? 'shock' : 'neutral' }));
  prop('fishDeck', 4.3, DECK, 3.1, { t, flap: 0.6 });
  cam(S, c, [2.0, DECK + 1.3, -0.8], [4.0, DECK + 0.6, 2.8], 42);
  finish(S, c, V(3.5, 2, 2.5)); return GR();
});
cut(S_('d19', -0.1), 'd19: his fishing line, the hook, and a big fat fish', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.morning, wind: 0.5 });
  prop('fishDeck', 4.3, DECK, 3.1, { t, flap: 0.6 });
  cam(S, c, [lerp(4.0, 4.15, k), DECK + 0.75, 2.0], [4.35, DECK + 0.12, 3.1], 34);
  finish(S, c, V(4.3, 2, 3)); return GR();
});
cut(S_('d20', -0.15), 'd20: Haldor — at least somebody out there likes me', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.morning, wind: 0.5 }), tw = U(END('d20', -0.6), END('d20', 1.2), t);
  put('bosun', 3.9, 2.6, { ...rest, armR: arm2(2.2, -0.4, { hold: 'fish' }), smile: 0.8, happyEyes: 1, look: 0.3, blush: 0.3 });
  if (tw > 0) prop('tip', AX + 6, lerp(-1.6, 0, E(tw)), 22, { t });
  cam(S, c, [3.1, DECK + 1.35, 0.6], [4.2, DECK + 1.2, 3.4], 42);
  finish(S, c, V(4, 2, 2.6)); return GR();
});
cutP(S_('d21', -0.1), 'd21: 1930s, the Brunswick said a giant squid attacked her three times', (W, t, k, c) => { pic(W, 'brunswick', { t, k }); PICCAM(c, k); return OLD(); });
cut(S_('d22', -0.15), 'd22: would you wave hello, or run? (Finn waves to the eye)', (W, t, k, c) => {
  const S = deck(W, t, { atmo: A10.morning, wind: 0.5, beast: EYEW() }); eyeAt({ ly: -1, t, lid: blink(t, 3) });
  const toCam = t > W_('d22', 'comments', 0, -0.8);
  put('finn', AX + 0.3, 3.5, { view: 'front', lean: 0.2, lift: 0.25, armL: { reach: [-0.22, 0.95] }, ...wave(t), smile: 0.85, look: 0, eyeY: toCam ? 0 : -0.7, headY: -0.03, mute: true });
  camW(c, [AX + 0.3, lerp(4.4, 4.8, E(k)), lerp(8.0, 8.6, E(k))], [AX + 0.3, 1.5, 5.0], 58);
  finish(S, c, V(AX, 2, 3)); return GR();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// no words over the picture (the viewer, Dec 2026: no thumbnail title at the start)
export function overlay() { return []; }

// thumbnail (thumb.js): the YouTube thumbnail only (the film no longer opens on it). v: a camera variant
export function thumbShot(W, c, v = 'a') {
  return thumbScene(W, 1.6, c, 0, { push: 0, v });
}

// ===== thumbnail v2 (Dec 2026, the viewer: 'change the style completely: the squid big, grabbing the ship with one arm
// and the crew with the other; HE ATE THE CREW'). Seen from the port side, out over the water: the squid's head and
// mantle rising behind the Kestrel, its eyes on the crew; one arm over the deck and round the hull; another up out of
// the sea close to the camera with Crane, Haldor and Ruth in its curl. Built only here (the film never calls it).
let BIG = null;
function bigWorld(S) {
  if (BIG) return BIG;
  const sh = S.ship.group, head = makeSquidHead();
  sh.add(head.group);
  const arms = Array.from({ length: 9 }, () => makeArm({ N: 120, M: 18, MAXS: 180 }));
  arms.forEach((a) => { a.group.visible = false; sh.add(a.group); });
  // the backstay (mainmast top to the stern) would cross the squid's face: leave it out of the thumbnail
  const m4 = new THREE.Matrix4(), p = V(0, 0, 0), q = new THREE.Quaternion(), sc = V(0, 0, 0), d = V(0, 0, 0);
  sh.traverse((o) => { if (!o.isInstancedMesh || !(o.geometry instanceof THREE.CylinderGeometry)) return;
    for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); m4.decompose(p, q, sc); d.set(0, 1, 0).applyQuaternion(q).multiplyScalar(sc.y / 2);
      const a = p.clone().add(d), b = p.clone().sub(d); if (Math.min(a.x, b.x) < -13 && Math.max(a.y, b.y) > 20) { o.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; } } });
  BIG = { head, arms }; return BIG;
}
export const BIGV = {
  a: { cam: [-1.5, 6.4, -23], look: [-12.5, 10.2, 3.0], fov: 56, head: [-19.8, 8.8, 11.5], s: 1, tilt: 0.2, yaw: -0.3, crew: [7.2, 3.62, 1.0], look2: [-0.8, 0.15] },
};
export function thumbBig(W, c, v = 'a') {
  const P = BIGV[v] || BIGV.a, t = 1.6;
  const S = deck(W, t, { arms: false, beast: [P.head[0], P.head[2] - 2, 0, 0.9, 16, 12] }), { head, arms } = bigWorld(S);
  // the head: behind the stern quarter, facing the camera side and leaning over the ship
  const hg = head.group; hg.visible = true; hg.position.set(...P.head); hg.rotation.order = 'YXZ'; hg.rotation.set(P.tilt, PI + P.yaw, 0); hg.updateMatrix();
  head.eyes(P.look2, { lid: 0.1 });
  const H = (r, phi, y) => V(r * Math.sin(phi), y, r * Math.cos(phi)).applyMatrix4(hg.matrix);   // head space (phi 0: the face) -> ship space
  // the camera, and the crew placed in front of it (dist, right, up in the camera's frame)
  const cp = V(...P.cam), lk = V(...P.look), fw = lk.clone().sub(cp).normalize(), rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
  const at = (d, r, u) => cp.clone().addScaledVector(fw, d).addScaledVector(rt, r).addScaledVector(up, u);
  const W0 = at(...P.crew);                                   // the middle of the bundle, at their waists
  const AK = { hint: [0, -1, 0], sk: 0.62, every: 3 }, Q = QDECK + 0.15;
  let n = 0; const A = (pts, o) => { const a = arms[n++]; a.group.visible = true; a.set(pts, { ...AK, ...o }); return a; };
  arms.forEach((a) => { a.group.visible = false; });
  // the arms come out from under the eyes (the head's bottom, just above the water)
  // 1: over the quarterdeck (starboard rail, across, port rail) and down round the hull
  A([H(4.2, 1.2, -4.0), H(6.5, 1.4, -5.0), V(-13.8, Q + 1.6, 5.4), V(-12.6, Q + 1.25, 3.7), V(-12.2, Q + 0.95, 1.2), V(-12.0, Q + 0.95, -1.4), V(-11.9, Q + 1.2, -3.7), V(-11.8, Q - 0.6, -4.9), V(-11.6, 1.2, -5.0), V(-11.3, -0.8, -4.3)], { r0: 1.15, tip: 0.3 });
  // 2: over the waist of the ship (between the guns at -1.2 and -6.6), down the port side
  A([H(4.0, 1.6, -4.6), H(7.0, 1.7, -6.5), V(-9.0, 1.5, 7.6), V(-6.4, 3.6, 5.3), V(-4.6, 4.35, 4.0), V(-4.2, 3.9, 1.5), V(-4.0, 3.9, -1.5), V(-3.9, 4.2, -4.1), V(-3.8, 2.6, -5.2), V(-3.6, 0.8, -5.2), V(-3.4, -0.8, -4.6)], { r0: 1.0, tip: 0.26 });
  // 3-6: the rest of the arms curling out round its base, into the sea and up again
  for (const [phi, len, rise, curl] of [[-0.55, 7, 2.0, 1], [-1.35, 8, 3.2, -1], [0.55, 6, 1.4, 1], [2.3, 7, 2.6, -1]]) {
    const pts = [H(4.0, phi, -4.2), H(5.4 + len * 0.25, phi, -4.6), H(5.5 + len * 0.6, phi, -7.0), H(5.5 + len * 0.9, phi, -8.2)];
    const tipB = H(5.5 + len, phi + 0.15 * curl, -6.5 + rise);
    pts.push(tipB, H(5.0 + len, phi + 0.35 * curl, -5.2 + rise), H(4.6 + len, phi + 0.3 * curl, -5.8 + rise));
    A(pts, { r0: 0.9, tip: 0.08, hint: [0, 1, 0] });
  }
  // 7-9: three more come round the stern, up out of the sea near the camera, each tip wrapped once round the middle of
  // one of them (Crane, Haldor, Ruth: kicking, screaming, arms up)
  const back = fw.clone(), front = fw.clone().negate();
  [['captain', -1.05, -0.05, 0.15, 0.34, -0.12], ['bosun', 0.0, 0.25, 0.0, 0.5, 0.04], ['ruth', 1.15, -0.05, -0.15, 0.32, 0.16]].forEach(([id, dx, dy, dz, wr, ln], i) => {
    const Wi = W0.clone().addScaledVector(rt, dx).addScaledVector(up, dy).addScaledVector(fw, dz);
    const rel = (r, f, y) => Wi.clone().addScaledVector(rt, r).addScaledVector(front, f).add(V(0, y, 0));
    const exitW = at(P.crew[0] + 1.6 - 0.4 * i, P.crew[1] + 2.6 + 0.5 * i, -7.5);
    const sway = exitW.clone().lerp(rel(1.6 + 0.2 * i, -0.3, -2.2), 0.5).addScaledVector(rt, [0.9, -0.8, 0.7][i]).addScaledVector(front, 0.5);
    A([H(4.0, -0.7 - 0.25 * i, -4.4), H(7.0, -0.9 - 0.25 * i, -6.5), V(-20.0 + 1.5 * i, -2.0, -2.0 - 2 * i), exitW, sway,
      rel(1.6 + 0.2 * i, -0.3, -2.2), rel(1.0, -0.5, 0.9), rel(wr * 0.9, -wr * 0.7, 0.25),      // up behind them, then down round the right side
      rel(wr * 0.95, wr * 0.25, 0.12), rel(0.05, wr * 0.95, -0.02), rel(-wr * 0.75, wr * 0.7, -0.1), rel(-wr * 0.95, wr * 0.35, 0.12), rel(-wr * 0.8, wr * 0.55, 0.42)],   // the tip curls up in front
      { r0: 0.62, tip: 0.05, hint: [0, 0, 1], sk: 0.8 });
    put(id, Wi.x, Wi.z, { mute: true, ...scared(t, i), legL: [0.45 * (i % 2 ? 1 : -1), -0.5], legR: [-0.4 * (i % 2 ? 1 : -1), -0.35], mouth: 1, round: 1, wide: 1, smile: -0.6, brows: 'shock', sweat: i === 1 ? 1 : 0, look: [-0.5, -0.2, 0.3][i], lean: ln }, Wi.y - WAIST);
  });
  cam(S, c, P.cam, P.look, P.fov);
  finish(S, c, V(-12, 4, 2), 24);
  return GR({ exposure: 1.06, sat: 1.32, contrast: 1.08, vignette: 0.18 });
}
