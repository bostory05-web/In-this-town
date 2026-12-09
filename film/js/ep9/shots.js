// LOST LEGENDS — Episode 009: FROZEN SEA ("What if the sea froze overnight?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep9_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) on the Ep7 ship, stuck in the frozen bay (sets.js); the
// three speakers (Finn, Captain Crane, Bosun Haldor) are on screen, mouths on their own voice, when they talk.
// Ruth, the hands, the village riders and Haldor's mum never speak. The old-picture cutaways (1814, 1915, 1658,
// 1795) play on the same ice with the Kestrel, the village and the hills hidden, in a sepia grade.
// Opening: the thumbnail's own picture, alive, with its big words for the first seconds (the narrator already talking).
import * as THREE from 'three';
import { clamp, lerp, ease } from '../util.js';
import { DECK, QDECK, QX, MAINX, FOREX, HATCHX, WATERLINE, LAMP, halfB, topY, wIn, SHIP } from '../ep7/ship.js';
import { A, G, sea, camS, shade, L2W, glowSun } from '../ep7/shots.js';
import { buildInside } from '../ep7/sets.js';
import { woodTexture } from '../textures.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, text, splash, INK } from '../toonprops.js';
import { horse, elephant, cannon, flag, tent, london, wreck, RIDE } from './draw.js';
import { buildIceWorld, ICE, EDGE, VILLAGE } from './sets.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, inside: 0.02, pic: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));
const DY = -WATERLINE;                                   // ship space -> world y (the Kestrel is stuck at the origin)
const u2x = (u) => (u - 0.5) * SHIP.L;

// ------------------------------------------------------------------ light
const A9 = {
  day: { ...A.day, zenith: [0.05, 0.22, 0.64], horizon: [0.7, 0.84, 0.96], fog: [0.8, 0.88, 0.96], fogDensity: 0.0011, sunDir: [0.5, 0.42, 0.62], cloudCover: 0.16, horizonFog: 0.16,
    amp: 0.01, light: [1.2, 1.15, 1.08], lightIntensity: 2.3, sky: [0.55, 0.68, 0.95], ground: [0.72, 0.78, 0.88], hemi: 0.95 },
  dusk: { ...A.golden, sunDir: [-0.8, 0.14, 0.45], amp: 0.01, fogDensity: 0.0013, ground: [0.45, 0.38, 0.36], deep: [0.004, 0.016, 0.038], sss: [0.01, 0.045, 0.065] },   // a dark northern sea, not tropical turquoise
  night: { ...A.night, amp: 0.008, ground: [0.06, 0.07, 0.1], hemi: 0.6, lightIntensity: 0.8 },
  dawn: { ...A.dawn, sunDir: [0.15, 0.1, -1], amp: 0.01, fogDensity: 0.0014, ground: [0.6, 0.5, 0.5], hemi: 1.05, lightIntensity: 2.2, horizon: [1.05, 0.66, 0.5] },
  old: { ...A.day, zenith: [0.3, 0.34, 0.4], horizon: [0.78, 0.8, 0.82], fog: [0.8, 0.81, 0.83], fogDensity: 0.0035, sunDir: [0.4, 0.5, 0.6], cloudCover: 0.75, horizonFog: 0.3,
    amp: 0.01, light: [1.1, 1.06, 1.0], lightIntensity: 1.6, sky: [0.7, 0.72, 0.78], ground: [0.7, 0.72, 0.76], hemi: 1.15 },
};
const TINTS = new Map([[A9.day, [1, 1, 1]], [A9.dusk, [1.0, 0.84, 0.72]], [A9.night, [0.48, 0.54, 0.76]], [A9.dawn, [1.0, 0.86, 0.8]], [A9.old, [1, 1, 1]]]);
const GR = (extra = {}) => G('day', { sat: 1.26, contrast: 1.07, exposure: 1.0, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const DUSKG = (extra = {}) => GR({ exposure: 1.04, bloom: 0.25, thresh: 1.0, sat: 1.2, vignette: 0.22, ...extra });
const NIGHTG = (extra = {}) => GR({ exposure: 1.35, bloom: 0.35, thresh: 0.8, sat: 1.05, vignette: 0.35, tint: [0.92, 0.98, 1.08], ...extra });
const DAWNG = (extra = {}) => GR({ exposure: 1.05, bloom: 0.3, thresh: 0.95, sat: 1.18, vignette: 0.2, ...extra });
const OLD = (extra = {}) => GR({ sepia: 0.6, sat: 0.85, vignette: 0.38, contrast: 1.1, ...extra });

// ------------------------------------------------------------------ the cast and props
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'sailor', 'sailor2', 'sailor3'];
const SAY = { crane: 'captain', haldor: 'bosun', finn: 'finn' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, sailor: 4, sailor2: 5, sailor3: 6, mum: 2.5 };
// the crew on deck (ship space) between the mainmast (x 0.6) and the fore hatch, the bell frame behind: no shared depths
const ST = { captain: [1.45, -0.5], ruth: [2.15, -0.85], bosun: [2.75, -0.42], finn: [3.35, -0.18], sailor: [4.05, -1.15], sailor2: [4.7, -0.98], sailor3: [5.35, -1.22] };
// the crew on the ice off the starboard side (world): nobody shares a depth
const SI = { captain: [1.2, 7.2], ruth: [-0.6, 8.6], bosun: [3.0, 8.0], finn: [2.2, 9.6], sailor: [-2.4, 7.6], sailor2: [5.0, 7.0], sailor3: [-3.8, 9.0] };
const LADDER = 4.6;                                    // the rope ladder down the starboard side (ship x; clear of the gun at 3.0 and the crates at 6)
const BOW = 15.2;                                      // the stem at the waterline (world x)

let C = {}, IC = {}, POOL = [], HZ = [], PC = {}, P3 = {}, ALL = [], ROPES = [];
let NOW = 0, TINT = [1, 1, 1], WORLD = null;

function makeBarrel() {
  const g = new THREE.CylinderGeometry(0.33, 0.33, 0.9, 24, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.45, k = 1 + 0.1 * (1 - y * y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  const b = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 5, base: [120, 82, 52], planks: 4 }), roughness: 0.75, side: THREE.DoubleSide }));
  m.position.y = 0.45; m.castShadow = m.receiveShadow = true; b.add(m);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.33, 24), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1 })); inside.rotation.x = -PI / 2; inside.position.y = 0.6; b.add(inside);
  for (const hy of [0.14, 0.76]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.018, 8, 32), new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.6, roughness: 0.5 })); h.rotation.x = PI / 2; h.position.y = hy; b.add(h); }
  return b;
}
function makeLadder() { // a rope ladder from the starboard rail down to the ice (ship space)
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 0.95 }), w = new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 9, base: [140, 100, 60], planks: 2 }), roughness: 0.8 });
  const u = LADDER / SHIP.L + 0.5, z = halfB(u) + 0.06, top = topY(u);
  for (const dx of [-0.22, 0.22]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, top - 0.42, 6), m); r.position.set(LADDER + dx, (top + 0.42) / 2, z); g.add(r); }
  for (let y = 0.6; y < top - 0.1; y += 0.32) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.07), w); s.position.set(LADDER, y, z + 0.01); s.castShadow = true; g.add(s); }
  return g;
}
function chalkTexture(kind) { // the slate on the easel: why the sea is slow to freeze (cold sinks, warm comes up)
  const cv = document.createElement('canvas'); cv.width = 800; cv.height = 600; const x = cv.getContext('2d');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { t, draw(k) {
    x.fillStyle = '#8a5a30'; x.fillRect(0, 0, 800, 600); x.fillStyle = '#2c3430'; x.fillRect(24, 24, 752, 552);
    x.strokeStyle = '#f4f2ea'; x.fillStyle = '#f4f2ea'; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round';
    x.font = '700 56px Caveat'; x.textAlign = 'center'; x.fillText(kind === 1 ? 'FRESH  0°      SALT  -2°' : 'THE SEA', 400, 92);
    if (kind === 1) { // two little buckets: the fresh one frozen solid, the salty one still sloshing
      for (const [cx, frozen] of [[230, 1], [570, 0]]) { x.beginPath(); x.moveTo(cx - 110, 200); x.lineTo(cx + 110, 200); x.lineTo(cx + 85, 470); x.lineTo(cx - 85, 470); x.closePath(); x.stroke();
        if (frozen) { x.strokeRect(cx - 90, 220, 180, 70); x.beginPath(); x.moveTo(cx - 60, 240); x.lineTo(cx - 20, 275); x.moveTo(cx + 30, 230); x.lineTo(cx + 60, 270); x.stroke(); }
        else { x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(cx - 100 + i * 10, 250 + 10 * Math.sin(i * 0.9 + k * 6)); x.stroke(); } } }
    else { // the sea in cross-section: the cold top sinking, warmer water coming up
      x.beginPath(); x.moveTo(60, 170); for (let i = 0; i <= 34; i++) x.lineTo(60 + i * 20, 170 + 8 * Math.sin(i * 0.8)); x.stroke();
      x.font = '700 44px Caveat'; x.fillText('cold', 230, 235); x.fillText('warm', 570, 540);
      const arrow = (x0, y0, x1, y1, col) => { x.strokeStyle = col; x.fillStyle = col; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); const a = Math.atan2(y1 - y0, x1 - x0); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - 26 * Math.cos(a - 0.5), y1 - 26 * Math.sin(a - 0.5)); x.lineTo(x1 - 26 * Math.cos(a + 0.5), y1 - 26 * Math.sin(a + 0.5)); x.closePath(); x.fill(); };
      const s = (k * 1.6) % 1; arrow(230, 260 + s * 60, 230, 380 + s * 60, '#8fd0ff'); arrow(330, 260 + s * 60, 330, 380 + s * 60, '#8fd0ff');
      arrow(570, 470 - s * 60, 570, 340 - s * 60, '#ffb070'); arrow(470, 470 - s * 60, 470, 340 - s * 60, '#ffb070');
      x.strokeStyle = '#f4f2ea'; x.fillStyle = '#f4f2ea'; }
    t.needsUpdate = true; } };
}

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['Anton', 'fonts/anton.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildIceWorld(), sh = S.ship.group;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));                      // on deck (ship space)
  C.mum = add(toon('mum', 500));
  for (const id of [...CREW, 'mum']) IC[id] = add(toon(id, 500), S.scene); // on the ice (world)
  IC.lying = add(toon('bosun', 500, { box: [2.9, 2.2] }), S.scene);       // Haldor flat on the ice (needs a wider card)
  for (let i = 0; i < 26; i++) POOL.push(add(toon('rider1', 300, { box: [2.8, 2.95] }), S.scene));  // riders, soldiers, the fair crowd
  for (let i = 0; i < 5; i++) HZ.push(add(propCard(5.0, 2.5, 380, (x, o) => { x.save(); x.scale(o.dir || 1, 1); horse(x, { ...o, squash: o.sq || 1 }); x.restore(); }), S.scene));
  PC.hatHorse = add(propCard(3.0, 2.6, 900, (x, o) => { x.save(); x.scale(o.dir || 1, 1); horse(x, { ...o, squash: o.sq || 1 }); x.restore(); }), S.scene);
  PC.elephant = add(propCard(3.8, 3.0, 420, (x, o) => { x.save(); x.scale(o.dir || 1, 1); elephant(x, o); x.restore(); }), S.scene);
  PC.cannons = [0, 1, 2].map(() => add(propCard(2.2, 1.2, 380, (x, o) => { x.save(); x.scale(o.dir || 1, 1); cannon(x, o); x.restore(); }), S.scene));
  PC.flags = [0, 1, 2, 3].map(() => add(propCard(1.8, 3.2, 300, (x, o) => flag(x, o)), S.scene));
  PC.tents = [0, 1, 2, 3, 4].map(() => add(propCard(3.2, 3.6, 320, (x, o) => tent(x, o)), S.scene));
  PC.london = add(propCard(66, 16, 42, (x) => london(x, { w: 64 })), S.scene);
  PC.splash = add(propCard(1.6, 1.2, 300, (x, o) => splash(x, 0, 0.04, o.u, o.s || 1)), S.scene);
  PC.keg = add(propCard(0.6, 0.7, 700, (x) => { x.beginPath(); x.ellipse(0, 0.32, 0.22, 0.3, 0, 0, 7); x.fillStyle = '#3a3030'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
    for (const y of [0.12, 0.52]) { x.fillStyle = '#6a6a6a'; x.fillRect(-0.21, y, 0.42, 0.035); } text(x, 'POWDER', 0, 0.32, 0.075, { font: 'Pirata', color: '#e8dcc0' });
    x.beginPath(); x.moveTo(0, 0.62); x.quadraticCurveTo(0.05, 0.68, 0.02, 0.7); x.lineWidth = 0.012; x.stroke(); }));
  // 3D: Haldor's barrel, the rope ladder, the slate on its easel, the fishing hole, the ropes to the horses
  P3.barrel = makeBarrel(); sh.add(P3.barrel);
  P3.ladder = makeLadder(); sh.add(P3.ladder);
  P3.slates = [1, 2].map((k) => { const c = chalkTexture(k), m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshStandardMaterial({ map: c.t, roughness: 0.9 }));
    const g = new THREE.Group(); m.position.y = 1.25; g.add(m); const leg = new THREE.MeshStandardMaterial({ color: 0x6a4a2a });
    for (const dx of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.7, 0.05), leg); l.position.set(dx, 0.85, -0.12); l.rotation.x = 0.12; g.add(l); }
    g.userData.c = c; sh.add(g); return g; });
  P3.hole = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshStandardMaterial({ color: 0x12283a, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -3 })); P3.hole.rotation.x = -PI / 2; S.scene.add(P3.hole);
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 0.95 })); r.castShadow = true; S.scene.add(r); ROPES.push(r); }
  // the berth deck (Ep7) for the hammock: Finn's card hangs in hammock 0
  const I = buildInside(); IC.bunk = add(toon('finn', 600, { box: [2.7, 1.6] }), I.scene);
  // the picture: the Endurance on the sea floor (a drawing, full frame)
  const pic = new THREE.Scene(), pcv = document.createElement('canvas'); pcv.width = 1920; pcv.height = 1080;
  const ptex = new THREE.CanvasTexture(pcv); ptex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map: ptex })); pic.add(plane);
  WORLD = { sea: S, inside: I, pic: { scene: pic, draw(t, pan) { wreck(pcv.getContext('2d'), 1920, 1080, { t, pan }); ptex.needsUpdate = true; } } };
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
function show(c, tid, x, y, z, o = {}) { c.group.visible = true; c.group.position.set(x, y, z); c._o = o; c._tid = tid; c._head = null; c._shadow = null; return c; }
const put = (id, x, z, o = {}, y = DECK) => show(C[id], id, x, y, z, o);              // on deck (ship space)
const at = (id, o = {}, dz = 0) => put(id, ST[id][0], ST[id][1] + dz, o);
const ice = (id, x, z, o = {}) => show(IC[id], id, x, ICE, z, o);                       // on the ice (world)
const onIce = (id, o = {}, dx = 0, dz = 0) => ice(id, SI[id][0] + dx, SI[id][1] + dz, o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp && !o.mute) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = lp[1]; p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...TINT);
}
const _r = new THREE.Vector3();
function finish(S, cam, at, r = 8) {
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  _r.set(1, 0, 0).applyQuaternion(cam.quaternion);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._head) { const d = c._head[0] * _r.x + c._head[1] * _r.z; c._dir = d >= 0 ? 1 : -1; c._sq = Math.max(0.5, Math.min(1, Math.abs(d))); }
    if (c._tid) {
      const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((q) => q >= need) || 1150); poseNow(c);
      if (c._shadow) c.shadow.scale.set(c._shadow[0] * (c._sq || 1), c._shadow[1], 1);
    } else { const o = typeof c._o === 'function' ? c._o() : c._o || {}; c.pose({ t: NOW, dir: c._dir || 1, sq: c._sq || 1, ...o }); c.tint(...TINT); }
    c.face(cam);
  }
  if (at) shade(S, at, r);
}
const prop = (k, x, y, z, o = {}) => { const c = typeof k === 'string' ? PC[k] : k; c.group.visible = true; c.group.position.set(x, y, z); c._o = { ...o }; c._head = o.hd || null; return c; };  // o.hd: its heading on the ice [x, z] (sets the facing)
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
// a camera on toon c: d in front (+z), side offset, up/down, aim dy below the head
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  if (c.group.parent === S.ship.group) camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
  else { c2.position.set(p.x + side, h + up, p.z + d); c2.up.set(0, 1, 0); c2.lookAt(p.x + side * 0.25 + dx, h + dy, p.z); c2.fov = fov; c2.updateProjectionMatrix(); }
}
const camW = (c, p, l, fov = 40) => { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.fov = fov; c.updateProjectionMatrix(); };  // world space
// a rope between points (world), sagging a little
function rope(i, a, b, sag = 0.4, r = 0.025) {
  const m = ROPES[i], pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u))); }
  m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 6, false); m.visible = true;
}

// one frame of the bay. o: ice (sheet on), ridges, big (the 1915 field), squeeze 0..1, grease, pan (0..1 grown),
// chan [x0, x1, w], lane [x0, x1, w], crack 0..1, village, fleet, x (the ship), heel, ship (false: hidden), old (a cutaway)
function bay(W, t, atmo = A9.day, o = {}) {
  NOW = t; const S = sea(W, t, atmo, { speed: 0, roll: 0, heel: o.heel || 0, flag: o.flag ?? 0.25, wind: o.wind ?? 0.15, sand: 0, lamp: o.lamp || 0 });
  const sx = o.x || 0, U9 = S.U;
  S.ship.group.position.x = sx; S.ship.group.position.y = DY + (o.dy || 0); S.ship.group.rotation.z = o.pitch || 0; S.ship.group.visible = o.ship !== false; S.ship.group.updateMatrixWorld(true);
  S.follow(sx, 0); U9.uHull.value[0].set(sx, 0, 0, o.ship === false ? 0 : 1); U9.uAmp.value = atmo.amp ?? 0.01;
  const old = !!o.old, iceOn = o.ice ?? 1;
  S.ice.sheet.visible = S.ice.edge.visible = !!iceOn; S.ice.sheet.position.x = S.ice.home.x + (o.iceX || 0); S.ice.edge.position.x = o.iceX || 0;
  S.ocean.visible = (o.ocean ?? !old) && !window.DBG_NOOCEAN;
  S.ridges.visible = !!iceOn && (o.ridges ?? !old); S.bigRidges.visible = !!o.big;
  S.hullIce.visible = !!iceOn && o.ship !== false && !old; S.hullIce.userData.set(o.squeeze || 0, sx, o.chan ? 1 : 0); S.channel.material.emissive.setScalar(0);
  S.grease.visible = !!o.grease; S.grease.material.opacity = o.grease || 0;
  S.pancakes.visible = !!o.pan; if (o.pan) S.pancakes.userData.set(t, o.pan);
  S.channel.userData.set(...(o.chan || [0, 0, 0])); S.lane.userData.set(...(o.lane || [0, 0, 0])); S.crack.userData.set(o.crack || 0);
  S.village.visible = o.village ?? !old; S.fleet.visible = !!o.fleet; S.frost.visible = !!iceOn || !!o.frost;
  furl(S, o.sails ?? 0);
  if (Array.isArray(o.fleet)) S.navy.forEach((n, i) => { const f = o.fleet[i]; n.group.visible = !!f; if (f) { n.group.position.set(f[0], f[3] ?? -1.2, f[1]); n.group.rotation.set(f[4] || 0, f[2] || 0, 0, 'YXZ'); furlShip(n, 0); } });   // frozen-in ships: sails furled
  for (const c of ALL) { c.group.visible = false; c._o = {}; }
  for (const k of Object.values(P3)) if (k.isObject3D) k.visible = false; P3.slates.forEach((s) => { s.visible = false; });
  ROPES.forEach((r) => { r.visible = false; });
  TINT = o.tint || TINTS.get(atmo) || [1, 1, 1];
  return S;
}
// the sails furled up to their yards (stuck at anchor) or set (k = 1: sailing away)
const JIBS = new Map();
function furlShip(sh, set = 0) {   // sails rolled up to their yards (set 0) or set (1); the jibs (same cloth, not in sails) hidden when furled
  const M = (q) => q.m || q.mesh;   // the Kestrel's sails ({m}) or a builders.js Sail ({mesh}) on the navy ships
  if (!JIBS.has(sh)) { const js = [], m0 = M(sh.sails[0]).material; sh.group.traverse((m) => { if (m.isMesh && (m.name === 'jib' || (m.material === m0 && !sh.sails.some((q) => M(q) === m)))) js.push(m); }); JIBS.set(sh, js); }
  const k = lerp(0.07, 1, set);
  for (const q of sh.sails) { const m = M(q); if (m.userData.y0 == null) { m.userData.y0 = m.position.y; m.userData.z0 = m.scale.z; } m.scale.y = k; m.scale.z = m.userData.z0 * lerp(0.55, 1, set); m.position.y = m.userData.y0 + (q.h * (1 - k)) / 2; }
  JIBS.get(sh).forEach((m) => { m.visible = set > 0.5; });
}
const furl = (S, set = 0) => furlShip(S.ship, set);
const barrel = (x, z) => { P3.barrel.visible = true; P3.barrel.position.set(x, DECK, z); };

// ------------------------------------------------------------------ poses
const HIPS = { bosun: [0.33, 0.62], captain: [0.27, 0.66], finn: [0.17, 0.45], ruth: [0.25, 0.6], sailor: [0.25, 0.6], sailor2: [0.26, 0.62], sailor3: [0.25, 0.59], mum: [0.33, 0.6] };
const hips = (id) => ({ armL: { reach: [-HIPS[id][0], HIPS[id][1]] }, armR: { reach: [HIPS[id][0], HIPS[id][1]] } });
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const arm = (a, b, extra = {}) => Object.assign([a, b], extra);
const wave = (t, k = 0) => ({ armR: [2.55, 0.25 + 0.45 * Math.sin(t * 10 + k)] });
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const point = (id, up = 0) => ({ armR: arm(1.55 + up, 0.05, { point: true }) });
const shiver = (t, k = 0) => ({ ...cross('finn'), headX: 0.006 * Math.sin(t * 40 + k), bob: 0.004 * Math.sin(t * 37 + k) });
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph);
  return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
function run(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph);
  return { view: 'side', bob: 0.05 * Math.abs(c), lean: 0.22, legL: [0.6 * s, -0.2 - 1.2 * Math.max(0, c)], legR: [-0.6 * s, -0.2 - 1.2 * Math.max(0, -c)], armL: [-0.9 * s, 1.4], armR: [0.9 * s, 1.4], ...o }; }
// slipping on the ice: legs going different ways, arms windmilling
const wobble = (t, k = 0, o = {}) => { const s = Math.sin(t * 6 + k), c = Math.cos(t * 4.3 + k); return { legL: [-0.35 + 0.25 * s, 0.1], legR: [0.4 - 0.2 * c, -0.1], armL: [-2.2 + 0.6 * s, 0.4], armR: [2.2 + 0.6 * c, -0.4], tilt: 0.12 * s, brows: 'worried', mouth: 0.35, round: 0.6, ...o }; };
const skate = (t, k = 0, o = {}) => { const s = Math.sin(t * 2.2 + k); return { view: 'side', lean: 0.25, legL: [0.35 + 0.25 * s, -0.1], legR: [-0.45 - 0.25 * s, 0.2], armL: [-1.4, 0.2], armR: [1.6, -0.2], smile: 0.8, ...o }; };
const saw = (t, k = 0, o = {}) => { const s = Math.sin(t * 7 + k), hy = 0.95 + 0.12 * s; return { lean: 0.15, legL: [-0.2, 0.15], legR: [0.25, -0.15], armL: { reach: [-0.08, hy], hold: 'saw' }, armR: { reach: [0.08, hy] }, brows: 'worried', ...o }; };
const chop = (t, k = 0, o = {}) => { const s = Math.sin(t * 4 + k); return { lean: 0.2 + 0.15 * s, legL: [-0.2, 0.1], legR: [0.25, -0.1], armL: { reach: [0.12, 1.15 + 0.3 * s] }, armR: arm(2.6 - 1.4 * (0.5 + 0.5 * s), -0.4, { hold: 'axe' }), ...o }; };
// on horseback: the rider's toon (look) lifted onto the saddle, the horse drawn under him, both turned to the camera
function ride(c, look, x, z, head, ho = {}, ro = {}) {
  c.as(look); show(c, look, x, ICE, z, () => { const L = LOOKS[look], lift = RIDE.saddle - L.hip, sq = c._sq || 1, hands = [RIDE.hands[0], RIDE.hands[1] - lift];
    return { view: 'side', dir: c._dir || 1, lift, lean: ho.gait === 'trot' ? 0.18 : 0.08, legL: [1.35, -1.5], legR: [1.38, -1.52], armL: { reach: hands }, armR: { reach: [hands[0] + 0.03, hands[1] + 0.02] },
      under: (xx) => horse(xx, { saddle: true, bridle: true, reins: [RIDE.hands[0] / sq, RIDE.hands[1]], squash: sq, t: NOW, ...ho }), ...ro }; });
  c._head = head; c._shadow = [1.9, 0.6]; return c;
}
function stand(c, look, x, z, o = {}) { c.as(look); show(c, look, x, ICE, z, { ...rest, ...o }); return c; }
const horseAt = (i, x, z, head, o = {}) => { const c = HZ[i]; c.group.visible = true; c.group.position.set(x, ICE, z); c._head = head; c._o = () => ({ t: NOW, ...o }); return c; };
// the village riders: who rides where (looks and horses fixed for the whole episode)
const RIDERS = [['rider1', 'grey'], ['rider2', 'bay'], ['rider3', 'chestnut'], ['rider2', 'dun'], ['rider1', 'black'], ['rider3', 'white'], ['rider1', 'bay'], ['rider2', 'chestnut'],
  ['rider3', 'grey'], ['rider1', 'dun'], ['rider2', 'black'], ['rider3', 'bay'], ['rider1', 'chestnut'], ['rider2', 'white']];
const MUMHORSE = 'chestnut';
const CRANEHAT = { plume: true };                       // his best hat (from c10 on)
const best = (t) => t >= END('c10') ? CRANEHAT : {};

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, run, set = 'sea') => CUTS.push({ at, name, set, run });

// ---- set helpers
const DAY = (W, t, o = {}) => bay(W, t, A9.day, { ice: 1, ...o });
const DAWN = (W, t, o = {}) => bay(W, t, A9.dawn, { ice: 1, ...o });
function berth(W, t) { // the berth deck at night: hammocks slung, lanterns low, the 3D sleepers hidden; Finn's toon in hammock 0
  const I = W.inside; NOW = t; I.update(t, { sway: 0.4 });
  for (const p of [...Object.values(I.P), ...I.extras]) p.group.visible = false;
  I.myBiscuit.visible = false; I.weevils.forEach((w) => { w.visible = false; }); I.cartridge.visible = false; I.openList.visible = false;
  I.hammocks.forEach((h) => { h.g.visible = true; });
  I.lanterns.forEach((l) => l.set(0.75)); I.shaft.intensity = 0; I.shaftGlow.material.opacity = 0;
  I.skyM.color.setRGB(0.05, 0.07, 0.12); I.hemiB.intensity = 0.14; I.winSun.intensity = 0; I.cabFill.intensity = 0; I.dust.material.opacity = 0;
  for (const c of ALL) { c.group.visible = false; c._o = {}; }
  TINT = [0.78, 0.7, 0.62]; return I;
}
// Finn's card lying in hammock 0 (it runs along z at x -5.2); eyes shut unless awake
function inHammock(I, o = {}) {
  const h = I.hammocks[0].g, p = h.position;
  return show(IC.bunk, 'finn', p.x, p.y - 0.45 + 0.02 * Math.sin(NOW * 0.7), p.z, { spin: PI / 2 - 0.08, view: 'front', armL: [0.15, 0.1], armR: [-0.15, -0.1], legL: [0.04, 0], legR: [-0.04, 0], ...o });
}
function pic(W, t, k) { W.pic.draw(t, k); return W.pic.scene; }

// riders far out on the ice coming in (i0: first pool card, n riders, from [x, z] along head, speed m/s; gait)
function riders(t, n, from, head, { i0 = 0, speed = 1.6, gait = 'walk', spread = [7, 4], ro = {}, t0 = 0, look = null } = {}) {
  const [hx, hz] = head, L = Math.hypot(hx, hz), ux = hx / L, uz = hz / L, d = (t - t0) * speed;
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 4), col = i % 4, off = (col - 1.5) * spread[0] + (row % 2) * spread[0] * 0.5, back = row * spread[1] + ((i * 0.37) % 1) * 2;
    const x = from[0] + ux * (d - back) - uz * off, z = from[1] + uz * (d - back) + ux * off;
    const [lk, coat] = RIDERS[i % RIDERS.length];
    ride(POOL[i0 + i], look || lk, x, z, [ux, uz], { coat, gait, ph: t * (gait === 'trot' ? 7.5 : 4.2) + i * 1.3 }, ro);
  }
}

// ===== the cold open: the thumbnail's own picture, alive (FROZEN SEA / THEN THE HORSES CAME.), the narrator already talking
// Finn on the ice off the starboard bow, both hands up in shock; the Kestrel frozen in behind him on the right; the riders coming
// across the ice in the clear gap between the words and Finn
const TH = { finn: [23.5, 9.1], cam: [26.0, 1.02, 10.0], look: [-20, 2.5, 8.0], fov: 44, riders: [6.04, 7.84] };
const THR = (t, o = {}) => riders(t, 7, o.from || TH.riders, [1, -0.05], { speed: 0.5, spread: o.spread || [1.0, 1.8] });   // the riders between the words and Finn
function thumbScene(W, t, c, k = 0, o = {}) {
  const S = DAY(W, t, { squeeze: 0.2 });
  const g = 0.012 * Math.sin(t * 2.1);
  ice('finn', ...(o.finnAt || TH.finn), { mute: true, brows: 'shock', wide: 1, mouth: 0.72, round: 0.75, armL: arm(-2.6 - g, 0.2), armR: arm(2.6 + g, -0.2), look: -0.15, lid: 0, blush: 0.25, ...o.finn });
  THR(t, o);
  const [cx, cy, cz] = TH.cam, z = o.push ?? k;
  camW(c, [cx - 0.45 * z, cy, cz - 0.05 * z], TH.look, TH.fov - 2 * z);
  finish(S, c, V(18, 2.4, 6), 14); glowSun(S, c, 0.25); return GR({ exposure: 1.04, sat: 1.3 });
}
cut(0, 'open: the thumbnail, alive (FROZEN SEA)', (W, t, k, c) => thumbScene(W, t, c, E(k)));
cut(W_('o1', 'middle', 0, -0.2), 'open: the middle of a frozen sea (crane up)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.2 }), u = E(k);
  ice('finn', ...TH.finn, { mute: true, brows: 'shock', wide: 1, mouth: 0.4, round: 0.6, armL: arm(-2.6, 0.2), armR: arm(2.6, -0.2), look: -0.15 });
  THR(t);
  camW(c, [lerp(26, 60, u), lerp(3, 46, u), lerp(14, 58, u)], [lerp(16, 0, u), lerp(1.5, 0, u), lerp(8, -10, u)], lerp(44, 50, u));
  finish(S, c, V(10, 2, 4), 30); glowSun(S, c, 0.3); return GR();
});
cut(S_('o2', -0.2), 'open: Finn shouts down the hatch', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.2 });
  put('finn', HATCHX + 1.25, 1.2, (g) => ({ armL: arm(-1.4 - 0.1 * g, 0.1, { point: true }), armR: arm(2.45 + 0.2 * Math.sin(t * 9), 0.5), brows: 'shock', wide: 1, shout: 1, lean: 0.04 + 0.04 * g, look: -0.1 }));
  cam(S, c, [HATCHX + 1.6, DECK + 0.95, 3.2], [HATCHX + 1.15, DECK + 0.95, 1.0], 38);
  finish(S, c, V(HATCHX + 1, 2, 1)); return GR();
});
cut(S_('o3', -0.1), 'open: you will walk on the sea', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.2 }), ph = t * 5;
  ice('finn', 4.5 + 0.9 * k, 9.6, { ...skate(t, 0, { dir: 1 }), happyEyes: 1, smile: 0.95, mouth: 0.3 });
  camW(c, [lerp(3.6, 5.6, k), 0.7, 12.4], [lerp(4.6, 5.6, k), 0.75, 9.4], 40);
  finish(S, c, V(5, 1, 9), 10); return GR();
});
// 1658: the Swedish army on the ice (sepia)
const AT = (t, t0) => t0 == null ? t : t - t0 + 15;     // the march clock: 15 s in at the first army shot of a scene
function army(W, t0, k, c, o = {}) {
  const S = bay(W, t0, A9.old, { ice: 1, old: true, ship: false, village: false, ridges: false }), t = AT(t0, o.t0);
  let n = 0;
  for (let i = 0; i < 12; i++) { const x = -30 + (i % 6) * 2.4 + t * 1.1 + (i > 5 ? 1.2 : 0), z = 8 + (i > 5 ? 2.6 : 0) + ((i * 0.7) % 1);
    const c2 = stand(POOL[n++], 'swede', x, z, { ...walk(t * 6 + i * 1.7, { dir: 1 }), hold: undefined, armR: arm(0.6, -0.3, { hold: 'stick' }) }); c2._shadow = [0.5, 0.3]; }
  for (let i = 0; i < 6; i++) { const x = -34 + i * 4.2 + t * 1.1, z = 2.5 + (i % 2) * 1.6; const c2 = ride(POOL[n++], 'swede', x, z, [1, 0], { coat: ['bay', 'black', 'grey', 'chestnut', 'dun', 'bay'][i], gait: 'walk', ph: t * 4.2 + i }); }
  prop(PC.cannons[0], -24 + t * 1.1, ICE, 5.2, { hd: [1, 0], roll: t * 1.1 / 0.4 });
  prop(PC.flags[0], -20 + t * 1.1, ICE, 9.4, { kind: 'sweden', h: 3, t });
  return S;
}
cut(W_('o3', 'army', 0, -0.25), 'open: an army that marched across one (1658)', (W, t, k, c) => {
  const S = army(W, t, k, c);
  camW(c, [lerp(-12, -8, k), 1.3, 15], [-16 + (t - S_('o3')) * 1.0, 1.5, 5], 40);
  finish(S, c, V(-14, 1.5, 6), 24); return OLD();
});
cut(W_('o3', 'watch', 0, -0.15), 'open: a horse will eat the captain\'s hat (tease)', (W, t, k, c) => {
  const T = B.bow + 0.8 + (t - W_('o3', 'watch', 0, -0.15)) * 0.6;          // the bow from Act 4, stopped just before the bite
  const S = DAY(W, T, iceAt(T)); bowing(S, B.bite + 0.7 + (T - B.bow) * 0.3, { mum: false, crane: { view: 'front', lean: 0, armL: arm(-2.4, 0.4), armR: arm(2.4, -0.4), brows: 'shock', wide: 1, mouth: 0.6, round: 1, smile: -0.2, happyEyes: 0, lid: 0, hatOff: true } });
  camW(c, [BW[0] + 1.25, 1.4, BW[1] + 3.3], [BW[0] + 1.35, 1.3, BW[1]], lerp(34, 30, k));
  finish(S, c, V(BW[0] + 1, 1, BW[1]), 8); return GR();
});


// ------------------------------------------------------------------ crew helpers
const RAILZ = (x) => wIn(x / SHIP.L + 0.5, DECK + 0.5) - 0.38;          // standing at the starboard rail (ship space)
function crewAt(o = {}, skip = []) { for (const id of CREW) { if (skip.includes(id)) continue; const v = o[id] || {}; at(id, typeof v === 'function' ? v : { ...rest, ...v }); } }
function crewIce(o = {}, skip = []) { for (const id of CREW) { if (skip.includes(id)) continue; const v = o[id] || {}; onIce(id, typeof v === 'function' ? v : { ...rest, ...v }); } }
const DUSK = (W, t, o = {}) => bay(W, t, A9.dusk, { ice: 0, ocean: true, ...o });
const NIGHT = (W, t, o = {}) => bay(W, t, A9.night, { ice: 0, ocean: true, lamp: 1, ...o });

// ===== 1. LAST NIGHT: the quiet bay, Haldor's bad feeling, everyone below
cut(S_('a1', -0.25), 'a1: you are Finn, twelve (waves)', (W, t, k, c) => {
  const S = DUSK(W, t);
  put('finn', 2.2, 0.9, { ...wave(t), smile: 0.85, mouth: 0.25, armL: arm(-0.1, 0.05), look: 0 });
  put('sailor', 3.6, -1.4, { ...rest, look: 0.4 }); put('ruth', 1.0, -1.1, { ...hips('ruth'), look: 0.3, smile: 0.4 });
  cu(S, c, C.finn, { d: lerp(2.6, 2.2, E(k)), fov: 36, dy: -0.25 });
  finish(S, c, V(2.2, 2, 0.9)); glowSun(S, c, 0.4); return DUSKG();
});
cut(S_('a2', -0.1), 'a2: a quiet bay far up north, a fishing village', (W, t, k, c) => {
  const S = DUSK(W, t);
  camW(c, [lerp(46, 38, k), lerp(9, 7, k), lerp(30, 26, k)], [lerp(-6, -12, k), 2, -40], 40); glowSun(S, c, 0.5);
  finish(S, c, V(0, 2, 0), 20); return DUSKG();
});
cut(S_('a3', -0.1), 'a3: everybody was happy to rest', (W, t, k, c) => {
  const S = DUSK(W, t);
  put('ruth', 1.2, RAILZ(1.2), { ...cross('ruth'), smile: 0.6, happyEyes: 1, look: -0.4 });
  put('sailor', 3.3, 1.5, { ...hips('sailor'), smile: 0.7, look: -0.3 }); put('sailor2', 2.2, 1.85, { armL: arm(-2.4, 1.6), armR: arm(2.4, -1.6), smile: 0.6, happyEyes: 1 });
  put('captain', 1.6, -0.55, { ...hips('captain'), smile: 0.5, look: 0.2 }); put('finn', 2.65, 0.5, { ...rest, smile: 0.8, look: 0.3 });
  cam(S, c, [lerp(4.6, 4.3, k), DECK + 1.6, -2.2], [2.0, DECK + 1.0, 1.2], 46); glowSun(S, c, 0.4);
  finish(S, c, V(3, 2, 0.3), 9); return DUSKG();
});
cut(W_('a3', 'except', 0, -0.15), 'a3: except Bosun Haldor', (W, t, k, c) => {
  const S = DUSK(W, t);
  put('bosun', 4.6, -RAILZ(4.6) + 0.05, { brows: 'worried', smile: -0.4, sweat: 2, look: 0.45, eyeX: 1, ...cross('bosun') });
  cam(S, c, [lerp(6.2, 6.0, k), DECK + 1.5, -1.0], [4.4, DECK + 1.45, -4.2], lerp(38, 34, k));
  finish(S, c, V(4.6, 2, 3)); glowSun(S, c, 0.3); return DUSKG();
});
cut(S_('a4', -0.2), 'a4: Haldor — this bay?', (W, t, k, c) => {
  const S = DUSK(W, t);
  put('bosun', 3.0, 0.2, (g) => ({ brows: 'worried', smile: -0.3, sweat: 1, armL: arm(-0.9 - 0.25 * g, 0.9), armR: arm(0.9 + 0.25 * g, -0.9), look: -0.35 }));
  put('captain', 1.85, -0.45, { ...hips('captain'), look: 0.4, brows: 'neutral' });
  cu(S, c, C.bosun, { d: 2.4, side: -0.5, fov: 38, dy: -0.2 });
  finish(S, c, V(2.6, 2, 0)); glowSun(S, c, 0.3); return DUSKG();
});
cut(S_('a5', -0.15), 'a5: Crane — far too cold, everyone below', (W, t, k, c) => {
  const S = DUSK(W, t), pt = t > W_('a5', 'everyone', 0, -0.15);
  put('captain', 1.85, -0.45, (g) => ({ armL: arm(-0.1, 0.05), armR: pt ? arm(1.25, 0.1, { point: true }) : arm(0.5 + 0.3 * g, -1.2), brows: 'neutral', look: pt ? -0.3 : 0.1 }));
  put('bosun', 3.0, 0.2, { ...shiver(t, 1), brows: 'worried', smile: -0.3, look: -0.4 });
  cu(S, c, C.captain, { d: 2.0, side: 0.35, fov: 36, dy: -0.15 });
  finish(S, c, V(2.2, 2, 0)); glowSun(S, c, 0.3); return DUSKG();
});
cut(S_('a6', -0.2), 'a6: into your hammock (asleep)', (W, t, k, c) => {
  const I = berth(W, t); inHammock(I, { lid: 1, smile: 0.2 });
  const h = I.hammocks[0].g.position;
  camW(c, [h.x + lerp(1.8, 1.4, E(k)), 1.75, h.z + 0.5], [h.x, 1.05, h.z + 0.1], 44);
  finish(W.sea, c, null); return NIGHTG({ exposure: 1.5, vignette: 0.45 });
}, 'inside');
cut(W_('a6', 'while', 0, -0.15), 'a6: the sea began to change (the lamp on the water)', (W, t, k, c) => {
  const S = NIGHT(W, t, { grease: 0.25 * k });
  camW(c, [lerp(-12, -16, k), 2.2, 11], [-13, 0.1, 3], 42);
  finish(S, c, V(-12, 2, 2), 12); return NIGHTG();
});
cut(S_('a7', -0.1), 'a7: grease ice (thick and slow, like cold soup)', (W, t, k, c) => {
  const S = NIGHT(W, t, { grease: lerp(0.4, 0.95, k) });
  camW(c, [lerp(-8, -11, k), 1.1, 9.5], [-14, -0.2, 2], 40);
  finish(S, c, V(-12, 2, 2), 12); return NIGHTG();
});
cut(S_('a8', -0.1), 'a8: pancake ice (round white plates)', (W, t, k, c) => {
  const S = NIGHT(W, t, { grease: 0.9, pan: lerp(0.15, 1, E(k)) });
  camW(c, [lerp(-4, 2, k), lerp(7, 9, k), 18], [lerp(-6, 0, k), 0, 4], 44);
  finish(S, c, V(0, 2, 0), 18); return NIGHTG();
});
cut(S_('a9', -0.1), 'a9: by morning, frozen together', (W, t, k, c) => {
  const S = DAWN(W, t);
  camW(c, [lerp(30, 40, k), lerp(14, 24, k), lerp(34, 44, k)], [0, 1, 0], 44); glowSun(S, c, 0.6);
  finish(S, c, V(0, 2, 0), 22); return DAWNG();
});
cut(S_('a10', -0.25), 'a10: Finn — come and look! (at the hatch)', (W, t, k, c) => {
  const S = DAY(W, t);
  put('finn', HATCHX + 1.2, 1.15, (g) => ({ view: 'side', dir: -1, lean: 0.35 + 0.05 * g, armL: arm(-0.6, 0.5), armR: { reach: [0.22, 0.92] }, brows: 'shock', shout: 1 }));
  cam(S, c, [HATCHX + 0.5, DECK + 1.25, 3.1], [HATCHX + 0.6, DECK + 0.8, 0.6], 44);
  finish(S, c, V(HATCHX + 1, 2, 1)); return GR();
});
cut(B.hatch, 'a11: Crane comes up — ice? impossible', (W, t, k, c) => {
  const S = DAY(W, t), up = E(U(B.hatch, B.hatch + 1.0, t));
  put('captain', HATCHX - 0.1, 0.05, (g) => ({ brows: up < 1 ? 'neutral' : 'angry', smile: -0.2, armL: arm(-0.15, 0.1), armR: t > W_('a11', 'sea', 0, -0.3) ? arm(1.2 + 0.2 * g, 0.4, { point: true }) : arm(0.4 + 0.3 * g, -0.9), look: 0.15 }), DECK - 1.7 * (1 - up));
  put('finn', HATCHX + 1.25, 1.15, { brows: 'worried', ...rest, armR: arm(1.1, 0.2, { point: true }), look: -0.4 });
  cam(S, c, [HATCHX + 0.5, DECK + 1.3, 3.6], [HATCHX + 0.35, DECK + 0.95, 0.3], 40);
  finish(S, c, V(HATCHX, 2, 0.5)); return GR();
});
cut(S_('a12', -0.1), 'a12: Captain Crane is almost right', (W, t, k, c) => {
  const S = DAY(W, t);
  put('captain', 1.6, RAILZ(1.6), { ...hips('captain'), brows: 'worried', smile: -0.3, look: 0.1 }); put('finn', 2.25, RAILZ(2.25) - 0.08, { ...rest, smile: 0.4, look: -0.4 });
  cam(S, c, [lerp(1.45, 1.6, k), DECK + 1.45, 0.9], [2.0, DECK + 1.25, 3.4], 36);
  finish(S, c, V(2, 2, 3)); return GR();
});
// the slate on its easel by the mainmast, Ruth with a pointer
function slate(S, t, i, k) {
  const g = P3.slates[i]; g.visible = true; g.position.set(2.6, DECK, -1.2); g.rotation.set(0, 0.15, 0); g.userData.c.draw(k);
  put('ruth', 3.45, -0.85, { armR: arm(1.35 + 0.08 * Math.sin(t * 2), 0.3, { hold: 'stick' }), armL: arm(-0.1, 0.05), look: 0.4, smile: 0.4, view: 'front' });
}
cut(S_('a13', -0.1), 'a13: fresh water 0, salt water -2 (the slate)', (W, t, k, c) => {
  const S = DAY(W, t); slate(S, t, 0, t);
  put('finn', 1.8, 0.2, { ...rest, look: -0.5, smile: 0.2 });
  cam(S, c, [lerp(2.85, 2.75, k), DECK + 1.3, 2.4], [2.75, DECK + 1.15, -1.2], 38);
  finish(S, c, V(2.7, 2, -1)); return GR();
});
cut(S_('a14', -0.1), 'a14: cold sinks, warm comes up (the slate)', (W, t, k, c) => {
  const S = DAY(W, t); slate(S, t, 1, t * 0.6);
  cam(S, c, [2.72, DECK + 1.25, lerp(1.4, 1.2, k)], [2.62, DECK + 1.25, -1.2], 36);
  finish(S, c, V(2.7, 2, -1)); return GR();
});
cut(S_('a15', -0.1), 'a15: the open ocean almost never freezes (the bay mouth)', (W, t, k, c) => {
  const S = DAY(W, t), u = E(k);
  camW(c, [lerp(230, 60, u), lerp(60, 26, u), lerp(-40, 40, u)], [lerp(140, 0, u), 0, lerp(0, 0, u)], 46);
  finish(S, c, V(0, 2, 0), 24); return GR();
});
cut(S_('a16', -0.2), 'a16: Haldor — can we walk on it?', (W, t, k, c) => {
  const S = DAY(W, t);
  put('bosun', 4.5, RAILZ(4.5), (g) => ({ brows: 'neutral', smile: 0.3, armL: arm(-0.1, 0.05), armR: arm(1.0 + 0.3 * g, 0.2, { point: true }), look: -0.1 }));
  put('captain', 5.25, RAILZ(5.25) - 0.15, { ...hips('captain'), look: -0.4 });
  cam(S, c, [lerp(3.7, 3.9, k), DECK + 1.45, 0.9], [4.85, DECK + 1.25, 3.4], 38);
  finish(S, c, V(4.8, 2, 3)); return GR();
});
cut(S_('a17', -0.15), 'a17: Crane — Finn, you are the lightest', (W, t, k, c) => {
  const S = DAY(W, t), pt = t > W_('a17', 'finn', 0, -0.2);
  put('captain', 3.2, 1.4, (g) => ({ armL: arm(-0.1, 0.05), armR: pt ? arm(1.5, 0.05, { point: true }) : arm(0.5, -1), brows: 'neutral', smile: 0.3, look: 0.3 }));
  put('finn', 4.3, 1.7, { ...rest, brows: 'worried', smile: -0.2, look: -0.5 }); put('bosun', 2.3, 0.9, { ...cross('bosun'), smile: 0.5, look: 0.4 });
  cam(S, c, [3.5, DECK + 1.4, -2.2], [3.5, DECK + 1.05, 1.5], 44);
  finish(S, c, V(3.4, 2, 1.4)); return GR();
});
cut(S_('a18', -0.1), 'a18: so you go first. Lucky you. (the whole crew points)', (W, t, k, c) => {
  const S = DAY(W, t);
  put('finn', LADDER, RAILZ(LADDER) + 0.1, { brows: 'worried', smile: -0.45, ...rest, look: 0.1, headY: -0.02 });
  const P = { captain: [3.3, 1.4], bosun: [2.4, 0.95], ruth: [5.5, 1.15], sailor: [6.4, 0.6], sailor2: [3.0, 0.25] };
  for (const [id, [x, z]] of Object.entries(P)) put(id, x, z, { armR: arm(x < LADDER ? -1.45 : 1.45, 0.05, { point: true }), armL: arm(-0.1, 0.05), look: x < LADDER ? -0.5 : 0.5, smile: 0.4 });   // (+x is screen left here)
  cam(S, c, [4.55, DECK + 1.5, lerp(-2.5, -2.3, k)], [4.6, DECK + 1.05, 3.4], 26);
  finish(S, c, V(4.5, 2, 1.5)); return GR();
});
// Finn on the rope ladder (world): rung r from the top (0) to the ice (1)
const LZ = halfB(LADDER / SHIP.L + 0.5) + 0.2;
cut(S_('a19', -0.1), 'a19: the ten centimetre rule (down the ladder)', (W, t, k, c) => {
  const S = DAY(W, t), r = E(U(S_('a19'), END('a19', -1.0), t)), ph = t * 5;
  P3.ladder.visible = true;
  ice('finn', LADDER, LZ, { view: 'front', brows: 'worried', armL: { reach: [-0.22, 1.1 + 0.05 * Math.sin(ph)] }, armR: { reach: [0.22, 1.1 - 0.05 * Math.sin(ph)] }, legL: [0.1, -0.4 * Math.max(0, Math.sin(ph))], legR: [-0.1, -0.4 * Math.max(0, -Math.sin(ph))], look: 0.6 * Math.sin(t * 0.7) }).group.position.y = lerp(2.0, ICE + 0.22, r);
  IC.finn._shadow = [0.0001, 0.0001];
  camW(c, [LADDER + 1.6, 1.0, LZ + 4.3], [LADDER, lerp(2.4, 1.0, r), LZ], 40);
  finish(S, c, V(LADDER, 1.5, 4)); return GR();
});
cut(S_('a20', -0.1), 'a20: tap the ice with a stick, listen, one small step', (W, t, k, c) => {
  const S = DAY(W, t); P3.ladder.visible = true;
  const tap = B.taps.reduce((a, b) => { const u = (t - b + 0.12) / 0.24; return u > 0 && u < 1 ? Math.sin(u * PI) : a; }, 0);
  const lis = t > W_('a20', 'listen', 0, -0.1) && t < B.step - 0.2, st = E(U(B.step, B.step + 0.5, t));
  const f = ice('finn', LADDER + 0.15 + 0.45 * st, LZ + 0.35 * st, { view: 'side', dir: 1, lean: 0.25 - 0.15 * st, brows: 'worried', smile: -0.1, armR: arm(lis ? 2.7 : 1.15 - 0.35 * tap, lis ? 1.6 : 0.2, { hold: lis ? undefined : 'stick' }), armL: arm(-0.6, 0.6),
    legL: [0.25 * Math.sin(st * PI), -0.3 * Math.sin(st * PI)], legR: [-0.1, 0], eyeY: lis ? -1 : 0 });
  f.group.position.y = lerp(ICE + 0.22, ICE, st);
  camW(c, [LADDER + 2.0, 0.55, LZ + 2.6], [LADDER + 0.5, 0.7, LZ], 38);
  finish(S, c, V(LADDER, 1, 4)); return GR();
});
cut(S_('a21', -0.15), 'a21: Finn — it is holding! I am standing on the sea!', (W, t, k, c) => {
  const S = DAY(W, t); P3.ladder.visible = true;
  ice('finn', LADDER + 0.9, LZ + 1.2, (g) => ({ ...cheer(t), mouth: undefined, smile: 0.9, bob: 0.025 * Math.abs(Math.sin(t * 6)) }));
  cu(S, c, IC.finn, { d: lerp(2.6, 2.1, E(k)), fov: 38, dy: -0.2, up: -0.1 });
  finish(S, c, V(LADDER + 1, 1, 5)); return GR();
});
cut(S_('a22', -0.1), 'a22: the whole crew climbs down', (W, t, k, c) => {
  const S = DAY(W, t); P3.ladder.visible = true; const d = E(U(S_('a22', 0.3), S_('a22', 2.6), t));
  ice('finn', LADDER + 0.9, LZ + 1.2, { ...rest, smile: 0.8, look: -0.4 });
  ice('ruth', LADDER, LZ, { view: 'front', armL: { reach: [-0.22, 1.25] }, armR: { reach: [0.22, 1.2] }, look: 0.4, smile: 0.4 }).group.position.y = lerp(1.6, ICE + 0.1, d);
  IC.ruth._shadow = [0.0001, 0.0001];
  ice('bosun', LADDER - 1.0, LZ + 0.8, { ...wobble(t, 1), mouth: 0.2 });
  ice('captain', LADDER + 2.0, LZ + 0.4, { ...wobble(t, 2), brows: 'angry', mouth: 0.1 });
  camW(c, [LADDER + 0.8, 1.6, LZ + 7.5], [LADDER + 0.4, 1.4, LZ], 44);
  finish(S, c, V(LADDER, 1, 5), 9); return GR();
});
cut(W_('a22', 'worst', 0, -0.4), 'a22: the worst ice skaters in the world', (W, t, k, c) => {
  const S = DAY(W, t);
  crewIce({ captain: wobble(t, 0, { brows: 'angry' }), bosun: wobble(t, 1.3), finn: wobble(t, 2.1, { smile: 0.5 }), ruth: skate(t, 0, { dir: 1 }), sailor: wobble(t, 3.3), sailor2: { ...wobble(t, 4.2), spin: 0.4 * Math.sin(t * 3) }, sailor3: wobble(t, 5.1) });
  IC.ruth.group.position.x = SI.ruth[0] + 1.5 * Math.sin(t * 0.8);
  camW(c, [lerp(-0.5, 1.5, k), 1.7, 17.5], [0.8, 0.9, 8.2], 42);
  finish(S, c, V(0.5, 1, 8), 10); return GR();
});
cut(B.slide, 'a23: Haldor slides by on his belly — grab me!', (W, t, k, c) => {
  const S = DAY(W, t), u = U(B.slide, B.bump, t), hit = t > B.bump, rb = hit ? Math.exp(-(t - B.bump) * 6) * Math.sin((t - B.bump) * 30) : 0;
  const x = lerp(-3, 5.6, 1 - (1 - u) ** 1.6), z = lerp(10.5, 4.95, 1 - (1 - u) ** 1.6);
  show(IC.lying, 'bosun', x, ICE, z, (g) => ({ spin: -PI / 2 + 0.06 * rb, lift: -0.22, dir: 1, view: 'front', brows: hit ? 'shock' : 'worried', wide: hit ? 1 : 0, armL: arm(-2.6, 0.2), armR: arm(2.6, -0.2), legL: [0.2, 0], legR: [-0.2, 0], shout: hit ? 0 : 1, mouth: hit ? 0.3 : undefined, sweat: hit ? 0 : 1 }));
  IC.lying._shadow = [1.6, 0.5];
  crewIce({ ruth: skate(t, 0, { dir: -1 }), finn: wobble(t, 2.1, { look: 0.6 }) }, ['captain', 'bosun', 'sailor', 'sailor2', 'sailor3']);
  camW(c, [x + 0.6, 0.85, z + 4.2], [x + 1.4, 0.35, z], 44);
  finish(S, c, V(2, 1, 6), 10); return GR();
});
cut(S_('a24', -0.1), 'a24: don\'t laugh (Haldor dizzy; Ruth skates past)', (W, t, k, c) => {
  const S = DAY(W, t);
  show(IC.lying, 'bosun', 5.6, ICE, 4.95, { spin: -PI / 2, lift: -0.22, dir: 1, view: 'front', happyEyes: 1, smile: 0.3, armL: arm(-0.6, 0.2), armR: arm(0.6, -0.2) });
  IC.lying._shadow = [1.6, 0.5];
  camW(c, [6.4, 0.95, 9.6], [5.4, 0.55, 5.0], 38);
  finish(S, c, V(5, 1, 6), 8); return GR();
});
// 1814: the frost fair on the frozen Thames (sepia): tents, flags, the crowd, St Paul's behind
function fair(W, t, o = {}) {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, ridges: false });
  prop(PC.london, -8, ICE - 0.5, -60, {});
  const T5 = [[-9, -4, '#b8322a', 'GIN'], [-3.5, -6, '#2a5a8a', 'ROAST'], [2.5, -4.5, '#d8a82a', 'SKITTLES'], [8, -6.5, '#4a7a4a', 'PRINTING'], [13, -4, '#8a3a7a', 'TOYS']];
  T5.forEach(([x, z, color, sign], i) => prop(PC.tents[i], x, ICE, z, { color, sign, w: 3, h: 3.2, t }));
  prop(PC.flags[1], -6, ICE, -8, { kind: 'fair', h: 3.2, t }); prop(PC.flags[2], 5.5, ICE, -8.5, { kind: 'fair', h: 3.0, t: t + 1 });
  const CR = [['fair1', -7.5, 0.5, 0], ['fair2', -6.4, 1.1, 1], ['fair1', -2.2, -0.5, 2], ['fair2', 0.4, 1.8, 3], ['fair1', 3.6, 0.2, 4], ['fair2', 4.6, 0.9, 5], ['fair1', 9.2, -0.8, 6], ['fair2', 10.4, 1.4, 7], ['fair1', -10.5, -1.2, 8], ['fair2', 12.5, 0.4, 9]];
  CR.forEach(([lk, x, z, i]) => { const sk = i % 3 === 0; stand(POOL[i], lk, x + (sk ? 1.2 * Math.sin(t * 0.7 + i) : 0), z, sk ? skate(t, i, { dir: Math.cos(t * 0.7 + i) > 0 ? 1 : -1, smile: 0.7 }) : { ...wave(t, i), armL: arm(-0.1, 0.05), smile: 0.7 }); });
  return S;
}
cut(W_('a25', 'london', 0, -0.25), 'a25: London frost fairs, 1814 (sepia)', (W, t, k, c) => {
  const S = fair(W, t);
  camW(c, [lerp(-3, 2, k), 1.7, 11], [lerp(-1, 2, k), 1.9, -4], 44);
  finish(S, c, V(0, 1, 0), 16); return OLD();
});
cut(W_('a26', 'elephant', 0, -0.6), 'a26: someone led an elephant across the ice', (W, t, k, c) => {
  const S = fair(W, t), x = lerp(-9, -3, k);
  prop(PC.elephant, x, ICE, 3.2, { hd: [1, 0], t, ph: t * 3 });
  stand(POOL[12], 'fair1', x + 2.0, 3.6, { ...walk(t * 6, { dir: 1 }), armL: arm(1.3, 0.1) });
  camW(c, [x + 0.8, 1.5, 11.5], [x + 0.6, 1.7, 3.2], 38);
  finish(S, c, V(x, 1, 3), 12); return OLD();
});
cut(S_('a27', -0.15), 'a27: Finn — then a little pirate ship should be easy', (W, t, k, c) => {
  const S = DAY(W, t);
  ice('finn', SI.finn[0], SI.finn[1], (g) => ({ ...cross('finn'), smile: 0.8, brows: 'neutral', look: 0.1, nod: 0.05 * g }));
  ice('ruth', SI.ruth[0] + 1.0, SI.ruth[1] - 0.9, { ...hips('ruth'), smile: 0.5, look: 0.4 });
  cu(S, c, IC.finn, { d: 2.3, side: -0.4, fov: 36, dy: -0.15 });
  finish(S, c, V(2, 1, 9)); return GR();
});
cut(S_('a28', -0.1), 'a28: under your feet, a sound', (W, t, k, c) => {
  const S = DAY(W, t), s = t > W_('a28', 'sound', 0, -0.1);
  ice('finn', SI.finn[0], SI.finn[1], { brows: s ? 'shock' : 'neutral', wide: s ? 1 : 0, smile: s ? -0.2 : 0.6, armL: arm(-0.3, 0.3), armR: arm(0.3, -0.3), eyeY: s ? -1 : 0, headY: s ? -0.02 : 0, look: 0 });
  cu(S, c, IC.finn, { d: lerp(1.9, 1.5, E(k)), fov: 34, dy: -0.1 });
  finish(S, c, V(2, 1, 9)); return GR();
});
cut(S_('a29', -0.1), 'a29: it came from the ship (push in on the hull)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.12 * E(U(B.groan, B.groan + 2, t)) });
  camW(c, [lerp(3, 2.2, E(k)), lerp(0.7, 1.0, k), lerp(12, 7.5, E(k))], [1.5, 1.2, 3.0], 40);
  finish(S, c, V(1.5, 1, 4)); return GR({ vignette: 0.25 });
});
cut(S_('a30', -0.2), 'a30: Crane — that\'s my hull', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: lerp(0.12, 0.3, k) });
  ice('captain', 0.9, 5.05, (g) => ({ view: 'side', dir: -1, armL: { reach: [0.45, 1.3] }, armR: arm(0.3 + 0.3 * g, -0.6), brows: 'worried', smile: -0.4 }));
  camW(c, [2.6, 1.3, 8.6], [0.8, 1.25, 4.8], 40);
  finish(S, c, V(1, 1, 5)); return GR();
});


// ===== 2. THE SQUEEZE: ice moves, the Endurance, the saws
const SQ = (t) => lerp(0.3, 0.6, U(B.squeeze[0], B.squeeze[1], t));     // how hard the ice presses on the Kestrel
cut(S_('b1', -0.1), 'b1: the ice does not stay still (from above)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: SQ(t) }), a = lerp(0.4, 1.1, k);
  camW(c, [60 * Math.cos(a), lerp(30, 24, k), 60 * Math.sin(a)], [0, 0, 0], 44);
  finish(S, c, V(0, 2, 0), 26); return GR();
});
cut(W_('b1', 'crash', 0, -0.4), 'b1: the pieces crash together (at the hull)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: SQ(t) + 0.1 * Math.max(0, Math.sin((t - W_('b1', 'crash')) * 5)) * (t > W_('b1', 'crash') ? 1 : 0) });
  camW(c, [lerp(-2, -1, k), 0.9, 8.4], [-0.5, 0.6, 4.2], 40);
  finish(S, c, V(0, 1, 4)); return GR();
});
cut(S_('b2', -0.1), 'b2: pressure ridges, taller than a house', (W, t, k, c) => {
  const S = bay(W, t, A9.day, { ice: 1, ship: false, village: false, big: true });
  ice('sailor', 4, -9.8, { ...rest, brows: 'shock', wide: 1, eyeY: 1, look: 0.2 });
  camW(c, [lerp(9, 6, k), 1.0, -2.5], [2, 2.6, -15], 44);
  finish(S, c, V(3, 1, -12), 16); return GR();
});
cut(W_('b2', 'anything', 0, -0.2), 'b2: anything in the middle gets squeezed', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: SQ(t), heel: -0.02 * k });
  camW(c, [lerp(8, 6, k), lerp(4.5, 3.5, k), 9], [1, 0.6, 3.6], 40);
  finish(S, c, V(1, 1, 3)); return GR();
});
// 1915: the Endurance in the Weddell Sea ice (one of the old ships at the Kestrel's place, sepia)
const END15 = (t, sink = 0, heel = 0.08) => [[0, 0, 0.0, -1.2 - 7 * sink, heel]];
cut(W_('b3', 'nineteen', 0, -0.2), 'b3: 1915, the Endurance (sepia)', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, big: true, fleet: END15(t) });
  camW(c, [lerp(-40, -34, k), lerp(9, 7, k), 30], [0, 4, 0], 40);
  finish(S, c, V(0, 2, 0), 30); return OLD();
});
cut(S_('b4', -0.1), 'b4: the ice squeezed her until she sank', (W, t, k, c) => {
  const u = U(B.e15[0], B.e15[1], t), cr = W_('b4', 'cracked', 0, 0), sink = E(U(cr + 0.3, END('b4', 0.3), t));
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, big: true, fleet: END15(t, sink, lerp(0.08, 0.32, E(u))) });
  camW(c, [lerp(-26, -22, k), 4.5, 24], [0, 2.5 - 2 * sink, 0], 40);
  finish(S, c, V(0, 2, 0), 30); return OLD();
});
cut(S_('b5', -0.1), 'b5: found in 2022, 3 km down, her name on the back', (W, t, k, c) => {
  pic(W, t, lerp(0.08, -0.08, k)); camW(c, [0, 0, lerp(7.8, 7.0, k)], [0, 0, 0], 60); return GR({ vignette: 0.35, sat: 1.1, bloom: 0.2 });
}, 'pic');
cut(S_('b6', -0.15), 'b6: Haldor — three kilometres down?', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 });
  ice('bosun', 3.0, 6.6, (g) => ({ brows: 'worried', wide: 1, sweat: 2, armL: arm(-0.8 - 0.25 * g, 1.2), armR: arm(0.8 + 0.25 * g, -1.2), look: -0.3 }));
  ice('captain', 1.4, 6.0, { ...hips('captain'), brows: 'worried', look: 0.4 });
  cu(S, c, IC.bosun, { d: 2.4, side: 0.6, fov: 38, dy: -0.2 });
  finish(S, c, V(2.5, 1, 6)); return GR();
});
cut(S_('b7', -0.15), 'b7: Crane — grab a saw, we are cutting her free', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }), pt = t > W_('b7', 'cutting', 0, -0.2);
  ice('captain', 1.4, 6.0, (g) => ({ armL: { reach: [-0.35, 0.95], hold: 'saw' }, armR: pt ? arm(1.5, 0.05, { point: true }) : arm(0.5 + 0.3 * g, -1.1), brows: 'angry', smile: 0.2, look: 0.2 }));
  ice('bosun', 3.0, 6.6, { ...rest, brows: 'worried', look: -0.5 });
  cu(S, c, IC.captain, { d: 2.4, side: -0.4, fov: 38, dy: -0.2 });
  finish(S, c, V(2, 1, 6)); return GR();
});
// the crew sawing the channel in front of the bow (world; the channel grows from the stem along +x)
const CH = (t) => 15.5 + lerp(0.25, 1.8, U(B.saw[0], S_('b13', 1), t));  // its far end
function sawing(S, t, o = {}) {
  const x1 = CH(t); S.channel.userData.set(15.5, x1, 1.0, 0); S.hullIce.userData.set(0.6, 0, 1);
  ice('bosun', x1 - 0.2, 1.15, saw(t, 0, { dir: 1, view: 'side' }));
  ice('sailor', x1 + 0.3, -1.05, saw(t, 1.7, { dir: -1, view: 'side' }));
  ice('ruth', x1 + 1.6, 0.9, chop(t, 0.6, { dir: -1, view: 'side' }));
  ice('sailor2', 16.9, -2.0, saw(t, 2.9, { dir: 1, view: 'side' }));
  ice('finn', x1 + 0.9, 1.7, saw(t, 4.1, { dir: -1, view: 'side', ...o.finn }));
  ice('captain', 18.9, -1.6, { ...hips('captain'), look: -0.3, ...o.captain });
}
cut(S_('b8', -0.1), 'b8: saws and axes (a real trick)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }); sawing(S, t);
  camW(c, [lerp(19.2, 19.7, k), 1.8, 6.0], [17.5, 0.9, 0.4], 42);
  finish(S, c, V(17, 1, 0), 8); return GR();
});
cut(W_('b8', 'gunpowder', 0, -0.5), 'b8: and sometimes even gunpowder (pfft)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }), hop = t > B.powder ? Math.max(0, Math.sin((t - B.powder) * 9)) * Math.exp(-(t - B.powder) * 3) * 0.25 : 0;
  prop('keg', 19.5, ICE + hop, 1.0, {});
  ice('bosun', 18.6, 1.3, { armL: { reach: [-0.42, 1.42] }, armR: { reach: [0.42, 1.42] }, brows: 'worried', wide: 1, smile: -0.3, look: 0.4, eyeX: 1 });
  camW(c, [19.3, 1.1, 4.9], [19.0, 0.85, 1.0], 40);
  finish(S, c, V(19, 1, 0.5), 6); return GR();
});
cut(S_('b9', -0.1), 'b9: Shackleton\'s men tried it too (sepia)', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, big: true, fleet: END15(t) });
  const M = [['sailor', 17.5, 3.2, 1], ['sailor2', 18.8, -2.6, -1], ['sailor3', 20.2, 2.6, 1], ['sailor', 21.4, -3.0, -1], ['sailor2', 16.6, -3.4, 1]];
  M.forEach(([lk, x, z, d], i) => stand(POOL[i], lk, x, z, i % 2 ? chop(t, i, { dir: d, view: 'side' }) : saw(t, i * 1.3, { dir: d, view: 'side' })));
  camW(c, [lerp(26, 24, k), 2.2, 12], [16, 2.0, 0], 40);
  finish(S, c, V(18, 1, 0), 12); return OLD();
});
cut(S_('b10', -0.15), 'b10: Finn — how long until the open water?', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }); sawing(S, t, { finn: { view: 'front', armL: { reach: [-0.08, 0.62], hold: 'saw' }, armR: arm(0.1, -0.05), lean: 0, brows: 'worried', sweat: 1, look: 0.4 } });
  cu(S, c, IC.finn, { d: 1.9, side: 0.3, fov: 36, dy: -0.2 });
  finish(S, c, V(17, 1, 0), 8); return GR();
});
cut(S_('b11', -0.15), 'b11: Crane — sometime next spring', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }); sawing(S, t, { captain: { ...cross('captain'), brows: 'neutral', smile: 0.1, look: 0.3 } });
  cu(S, c, IC.captain, { d: 2.2, side: -0.3, fov: 36, dy: -0.2 });
  finish(S, c, V(18, 1, -1), 8); return GR();
});
cut(S_('b12', -0.1), 'b12: the saws were slow, the ice was thick', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }); sawing(S, t); const x1 = CH(t);
  camW(c, [x1 - 1.5, 0.6, 3.2], [x1 - 0.35, 0.75, 1.15], 40);
  finish(S, c, V(17, 1, 1), 6); return GR();
});
cut(W_('b12', 'every', 0, -0.2), 'b12: new ice behind you', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }); sawing(S, t);
  S.channel.material.emissive.setRGB(0.2 * k, 0.24 * k, 0.28 * k);   // a grey film of new ice skins the channel
  camW(c, [15.9, 2.2, 3.4], [16.2, 0.0, 0.0], 40);
  finish(S, c, V(16, 1, 0), 6); return GR();
});
cut(S_('b13', -0.1), 'b13: by sunset, a channel as long as Bosun Haldor', (W, t, k, c) => {
  const S = bay(W, t, A9.dusk, { ice: 1, squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  for (const [id, x, z] of [['ruth', 19.6, 1.4], ['sailor', 20.2, -1.5], ['finn', 18.3, 1.9], ['captain', 19.0, -1.9]]) ice(id, x, z, { ...rest, brows: 'worried', smile: -0.2, sweat: 1, look: x > 19 ? -0.4 : 0.3 });
  const ly = t > B.lie ? 1 : 0;
  if (!ly) ice('bosun', 16.4, 1.35, { ...rest, look: 0.3, brows: 'neutral' });
  camW(c, [lerp(22, 21, k), 3.6, 7.5], [16.6, 0.2, 0.3], 40); glowSun(S, c, 0.5);
  finish(S, c, V(17, 1, 0), 10); return DUSKG();
});
cut(B.lie, 'b14: Haldor lies down by it — a very good channel', (W, t, k, c) => {
  const S = bay(W, t, A9.dusk, { ice: 1, squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  const d = E(U(B.lie, B.lie + 0.5, t));
  show(IC.lying, 'bosun', 16.38, ICE, 1.05, (g) => ({ spin: -d * PI / 2, lift: d * -0.24, view: 'front', dir: 1, armL: arm(-2.6, 0.2), armR: arm(2.6 + 0.2 * g, -0.2), smile: 0.7, brows: 'neutral' }));
  IC.lying._shadow = [0.0001, 0.0001];
  camW(c, [16.4, 1.4, 4.8], [16.4, 0.35, 0.8], 40); glowSun(S, c, 0.4);
  finish(S, c, V(16.4, 1, 1), 6); return DUSKG();
});
cut(S_('b15', -0.2), 'b15: that night the Kestrel creaked (Finn awake)', (W, t, k, c) => {
  const I = berth(W, t), cr = B.creaks.reduce((a, b) => Math.max(a, Math.exp(-Math.max(0, t - b) * 2) * (t > b ? 1 : 0)), 0);
  I.hammocks.forEach((h, i) => { h.piv.rotation.x += 0.08 * cr * Math.sin(t * 6 + i); });
  inHammock(I, { lid: 0, brows: 'worried', eyeX: Math.sin(t * 0.8), wide: cr > 0.3 ? 1 : 0 });
  const h = I.hammocks[0].g.position;
  camW(c, [h.x + 1.3, 1.6, h.z + 0.4], [h.x, 1.08, h.z + 0.2], 40);
  finish(W.sea, c, null); return NIGHTG({ exposure: 1.5, vignette: 0.45 });
}, 'inside');
cut(S_('b16', -0.1), 'b16: sunrise, something far out on the ice', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  put('finn', 2.0, -RAILZ(2.0) + 0.05, { armR: { reach: [0.18, 1.12] }, armL: arm(-0.1, 0.05), brows: 'worried', look: 0.5, eyeX: 1 });
  cam(S, c, [lerp(3.5, 3.2, k), DECK + 1.2, -0.6], [1.6, DECK + 1.0, -3.6], 38); glowSun(S, c, 0.6);
  finish(S, c, V(2, 2, -3)); return DAWNG();
});
cut(S_('b17', -0.1), 'b17: riders, dozens of them, heading straight for the ship', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  riders(t, 14, [-30, -150], [0.2, 1], { speed: 2.6, gait: 'trot', spread: [8, 6], t0: S_('b17') });
  camW(c, [0, 2.2, -6], [-26, 2.0, -130], lerp(22, 18, k)); glowSun(S, c, 0.8);
  finish(S, c, V(0, 2, -4), 20); return DAWNG({ exposure: 0.95, contrast: 1.12 });
});
cut(S_('b18', -0.2), 'b18: Finn — somebody\'s coming across the ice!', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  put('finn', 2.0, -RAILZ(2.0) + 0.3, (g) => ({ armL: arm(-1.55, 0.05, { point: true }), armR: arm(2.4 + 0.2 * Math.sin(t * 9), -0.4), brows: 'shock', wide: 1, shout: 1, look: 0.1 }));
  cam(S, c, [2.9, DECK + 1.25, -1.4], [2.0, DECK + 1.1, -3.4], 38);
  finish(S, c, V(2, 2, -3)); return DAWNG();
});

// ===== 3. RIDERS ON THE ICE: armies on frozen seas, a fleet captured by horsemen, the village comes to help
cut(S_('c1', -0.2), 'c1: Crane — horses on the sea? everybody up', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), up = E(U(S_('c1', 1.2), S_('c1', 2.2), t));
  put('captain', 0.9, -1.0, (g) => ({ armL: arm(-0.1, 0.05), armR: t > W_('c1', 'everybody', 0, -0.2) ? arm(2.5 + 0.2 * Math.sin(t * 8), -0.3) : arm(0.5 + 0.3 * g, -1.1), brows: 'angry', look: 0.1 }));
  put('ruth', HATCHX + 0.2, 0.1, { ...rest, brows: 'worried', look: 0.5 }, DECK - 1.6 * (1 - up));
  cam(S, c, [lerp(2.6, 2.4, k), DECK + 1.4, 1.9], [0.0, DECK + 1.2, -0.8], 42); glowSun(S, c, 0.4);
  finish(S, c, V(0, 2, -0.5)); return DAWNG();
});
cut(S_('c2', -0.1), 'c2: soldiers on horses have crossed frozen seas before', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  riders(t, 10, [-14, -70], [0.2, 1], { speed: 3.0, gait: 'trot', spread: [6, 5], t0: S_('c2') });
  camW(c, [-6, 0.7, -38], [-14, 1.5, -70], 34); glowSun(S, c, 0.6);
  finish(S, c, V(-10, 1, -60), 20); return DAWNG();
});
const C3 = () => W_('c3', 'sixteen', 0, -0.2);
cut(W_('c3', 'sixteen', 0, -0.2), 'c3: 1658, the King of Sweden marches across a frozen sea', (W, t, k, c) => {
  const S = army(W, t, k, c, { t0: C3() });
  camW(c, [lerp(-16, -12, k), 1.5, 16], [-14 + (t - C3()) * 1.0, 1.6, 5], 42);
  finish(S, c, V(-14, 1.5, 6), 24); return OLD();
});
cut(W_('c3', 'cannons', 0, -0.4), 'c3: and even cannons', (W, t, k, c) => {
  const S = army(W, t, k, c, { t0: C3() }), x = -24 + AT(t, C3()) * 1.1;
  camW(c, [x + 4.2, 1.3, 6.6], [x + 0.6, 0.7, 5.2], 38);
  finish(S, c, V(x, 1, 5), 10); return OLD();
});
cut(S_('c4', -0.1), 'c4: the ice broke, some riders fell through', (W, t, k, c) => {
  const S = army(W, t, k, c, { t0: C3() }), f = B.fell, d = E(U(f, f + 0.8, t)), x0 = -30 + AT(f, C3()) * 1.1 + 8;
  POOL[12].group.visible = false; POOL[13].group.position.y = ICE - 2.2 * d; POOL[13].group.position.x = x0;
  P3.hole.visible = t > f - 0.1; P3.hole.position.set(x0 + 0.3, ICE + 0.01, 2.5 + 1.6); P3.hole.scale.setScalar(lerp(0.3, 3, E(U(f - 0.1, f + 0.2, t))));
  if (t > f) prop('splash', x0 + 0.3, ICE, 4.3, { u: clamp((t - f) / 0.9), s: 1.6 });
  camW(c, [x0 - 0.5, 2.0, -6], [x0, 0.5, 4], 36);
  finish(S, c, V(x0, 1, 4), 12); return OLD();
});
cut(W_('c4', 'denmark', 0, -0.2), 'c4: Denmark gave up a huge piece of land', (W, t, k, c) => {
  const S = army(W, t, k, c, { t0: C3() }), ax = -30 + AT(t, C3()) * 1.1 + 6;
  camW(c, [ax + lerp(-10, -6, k), 4.0, 26], [ax, 1.2, 6], 40);
  finish(S, c, V(-10, 1.5, 6), 24); return OLD();
});
cut(S_('c5', -0.15), 'c5: Haldor — that\'s not fair at all', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  put('bosun', 2.4, -0.2, (g) => ({ ...cross('bosun'), brows: 'angry', smile: -0.5, look: 0.15, tilt: 0.05 * g }));
  put('finn', 3.4, 0.25, { ...rest, look: -0.5, brows: 'worried' });
  cu(S, c, C.bosun, { d: 2.2, side: 0.3, fov: 38, dy: -0.2 });
  finish(S, c, V(2.5, 2, 0)); glowSun(S, c, 0.3); return DAWNG();
});
// 1795: the Dutch fleet frozen in at Den Helder; French hussars ride out across the ice
const DUTCH = [[-30, -12, 0.3], [10, -26, -0.2], [46, -10, 0.15]];
function hussars(t, x0, z0, n = 10, gait = 'trot') { for (let i = 0; i < n; i++) { const x = x0 + (i % 5) * 3.2 + (t * (gait === 'trot' ? 3.2 : 0)), z = z0 + Math.floor(i / 5) * 3 + ((i * 0.37) % 1);
  ride(POOL[i], 'hussar', x, z, [1, -0.4], { coat: ['black', 'bay', 'grey', 'black', 'chestnut'][i % 5], gait, ph: t * 7.5 + i }); } }
cut(S_('c6', -0.1), 'c6: it gets even stranger (the frozen fleet)', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH });
  camW(c, [lerp(-10, 0, k), 7, 40], [8, 3, -14], 44);
  finish(S, c, V(0, 2, -14), 40); return OLD();
});
cut(W_('c7', 'seventeen', 0, -0.2), 'c7: 1795, a Dutch war fleet frozen in the ice', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH });
  camW(c, [lerp(30, 24, k), 3, 22], [6, 4, -22], 40);
  finish(S, c, V(10, 2, -20), 40); return OLD();
});
cut(W_('c7', 'french', 0, -0.2), 'c7: French soldiers rode out on their horses', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH }), t0 = W_('c7', 'french', 0, -0.2);
  hussars(t - t0, -40, 14);
  camW(c, [-14, 1.2, 26], [-26 + (t - t0) * 3.2, 1.6, 14], 40);
  finish(S, c, V(-24, 1, 14), 20); return OLD();
});
cut(W_('c7', 'captured', 0, -0.25), 'c7: ...and captured it', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH });
  for (let i = 0; i < 6; i++) ride(POOL[i], 'hussar', 2 + i * 3.4, -14 + (i % 2) * 2.2, [i % 2 ? 1 : -1, 0], { coat: ['black', 'bay', 'grey', 'black', 'chestnut', 'dun'][i], gait: 'stand' }, i === 2 ? { armR: arm(2.6, -0.2, { hold: 'stick' }) } : {});
  camW(c, [lerp(9, 11, k), 1.6, 0], [10, 3.5, -26], 44);
  finish(S, c, V(10, 2, -18), 20); return OLD();
});
cut(S_('c8', -0.1), 'c8: the only time horsemen captured a fleet', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH });
  for (let i = 0; i < 8; i++) ride(POOL[i], 'hussar', -8 + i * 6.5, -2 - (i % 3) * 2, [1, 0], { coat: ['black', 'bay', 'grey', 'black', 'chestnut', 'dun', 'bay', 'grey'][i], gait: 'stand' });
  camW(c, [lerp(10, 18, k), lerp(16, 20, k), 34], [10, 0, -12], 44);
  finish(S, c, V(10, 2, -10), 40); return OLD();
});
cut(S_('c9', -0.1), 'c9: the Dutch sailors had been told not to fight', (W, t, k, c) => {
  const S = bay(W, t, A9.old, { ice: 1, old: true, ship: false, village: false, fleet: DUTCH });
  stand(POOL[0], 'sailor2', 9.2, -6.5, { armL: arm(-0.9, -1.5), armR: arm(0.9, 1.5), smile: 0.3, brows: 'worried', look: 0.4 });
  stand(POOL[1], 'sailor', 7.9, -7.6, { armL: arm(-2.6, 0.2), armR: arm(2.6, -0.2), smile: 0.2 });
  ride(POOL[2], 'hussar', 11.4, -7.2, [-1, 0], { coat: 'black', gait: 'stand' }, { smile: 0.5 });
  camW(c, [lerp(9.6, 9.4, k), 1.5, -0.2], [9.6, 1.3, -7], 40);
  finish(S, c, V(10, 1, -7), 10); return OLD();
});
cut(S_('c10', -0.15), 'c10: Crane — fetch the swords, and my best hat', (W, t, k, c) => {
  const S = DAWN(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), hat = t > W_('c10', 'hat', 0, -0.1);
  put('captain', 1.5, -0.3, (g) => ({ ...best(t), armL: arm(-0.1, 0.05), armR: hat ? { reach: [0.2, HEAD('captain') + 0.32] } : arm(0.6 + 0.3 * g, -1.1), brows: 'angry', smile: 0.3, look: 0.2 }));
  put('bosun', 2.5, 0.1, { ...rest, brows: 'worried', look: -0.4 });
  cu(S, c, C.captain, { d: 2.2, side: 0.4, fov: 38, dy: -0.15 });
  finish(S, c, V(2, 2, 0)); glowSun(S, c, 0.3); return DAWNG();
});
const BAR = [-0.4, -1.35];                                 // Haldor's barrel on deck (ship space), aft of the mainmast (so the mast never hides it), clear of the hatches, guns and bell
cut(S_('c11', -0.1), 'c11: Haldor climbs into a barrel', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), b = B.barrel, hop = U(b, b + 0.35, t), sink = E(U(b + 0.35, b + 1.3, t));
  barrel(...BAR);
  const pre = t < b, x = pre ? BAR[0] + 0.85 : lerp(BAR[0] + 0.85, BAR[0], E(hop));
  put('bosun', x, BAR[1] + 0.02, { ...(pre ? { armL: arm(-0.1, 0.05), armR: arm(0.1, -0.05), look: Math.sin(t * 3) * 0.6, eyeX: Math.sin(t * 3), brows: 'worried', sweat: 2 } : { armL: arm(-2.5, 0.3), armR: arm(2.5, -0.3), brows: 'worried', wide: 1 }),
    lift: pre ? 0 : 0.95 * Math.sin(hop * PI * 0.5) - (hop >= 1 ? 0.85 + 1.0 * sink : 0), clipY: pre || hop < 0.6 ? undefined : 0.9 - (0.95 * Math.sin(hop * PI * 0.5) - (hop >= 1 ? 0.85 + 1.0 * sink : 0)) });
  C.bosun._shadow = pre ? null : [0.0001, 0.0001];
  cam(S, c, [lerp(-1.9, -1.7, k), DECK + 1.3, 1.7], [BAR[0] + 0.3, DECK + 0.9, BAR[1]], 40);
  finish(S, c, V(BAR[0], 2, BAR[1])); return GR();
});
// the riders arrive at the far end of the little channel (world, in front of the bow)
const RSTOP = [[23.5, 0.4], [25.6, -2.4], [25.2, 3.0], [28.0, 0.9], [28.4, -3.6], [27.4, 4.6], [30.6, -1.2], [30.2, 2.6], [32.4, 0.4], [32.0, -3.8], [33.6, 3.4]];
function arrived(t, { mumOn = false, from = 0 } = {}) {
  RSTOP.forEach(([x, z], i) => { if (i === 0 && !mumOn) return; const [lk, coat] = RIDERS[i % RIDERS.length];
    if (i === 0) ride(POOL[0], 'mum', x, z, [-1, 0], { coat: MUMHORSE, gait: 'stand' }, { smile: 0.8 });
    else ride(POOL[i], lk, x, z, [-1, 0.1 * ((i % 3) - 1)], { coat, gait: 'stand', head: 0.15 * Math.max(0, Math.sin(t * 0.7 + i)) }, { smile: 0.6 }); });
}
cut(S_('c12', -0.1), 'c12: the riders stop at the end of your channel', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), a = E(U(S_('c12', -0.6), B.stop + 0.4, t));
  RSTOP.forEach(([x, z], i) => { const [lk, coat] = RIDERS[i % RIDERS.length], dx = 16 * (1 - a);
    ride(POOL[i], i === 0 ? 'mum' : lk, x + dx, z, [-1, 0], { coat: i === 0 ? MUMHORSE : coat, gait: a < 1 ? 'trot' : 'stand', ph: t * 7.5 + i }, { smile: 0.6 }); });
  camW(c, [17.5, 3.4, 9], [24, 1.3, 0], 40);
  finish(S, c, V(22, 1, 0), 14); return GR();
});
cut(W_('c12', 'leader', 0, -0.15), 'c12: their leader jumps down from her horse', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), j = U(B.jump, B.jump + 0.45, t);
  arrived(t, { mumOn: t < B.jump });
  if (t >= B.jump) { horseAt(0, 23.5, 0.4, [-1, 0], { coat: MUMHORSE, gait: 'stand', saddle: true, bridle: true });
    ice('mum', lerp(23.6, 22.4, j), 1.4, { ...rest, lift: 0.7 * Math.sin(j * PI) * (1 - j) + 0.65 * (1 - j), smile: 0.8, look: -0.2 }); }
  camW(c, [20.2, 1.6, 6.4], [23, 1.4, 0.6], 38);
  finish(S, c, V(23, 1, 1), 8); return GR();
});
cut(S_('c13', -0.1), 'c13: no sword — a coil of rope and a big, warm smile', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), sm = t > W_('c13', 'warm', 0, -0.2);
  arrived(t); horseAt(0, 23.5, 0.4, [-1, 0], { coat: MUMHORSE, gait: 'stand', saddle: true, bridle: true });
  ice('mum', 22.4, 1.4, { armL: { reach: [-0.32, 0.78], hold: 'coil' }, armR: arm(0.1, -0.05), smile: sm ? 0.95 : 0.4, happyEyes: sm ? 1 : 0, look: 0 });
  cu(S, c, IC.mum, { d: lerp(2.7, 2.1, E(k)), fov: 36, dy: -0.25 });
  finish(S, c, V(22, 1, 1), 8); return GR();
});
cut(S_('c14', -0.1), 'c14: they came from the fishing village across the bay', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  arrived(t); horseAt(0, 23.5, 0.4, [-1, 0], { coat: MUMHORSE, gait: 'stand', saddle: true, bridle: true });
  ice('mum', 22.4, 1.4, { armL: { reach: [-0.32, 0.78], hold: 'coil' }, armR: wave(t).armR, smile: 0.9 });
  camW(c, [lerp(34, 33.5, k), 2.6, 8], [-48, 0, -220], lerp(30, 26, k));
  finish(S, c, V(28, 1, 0), 14); return GR();
});
// the ice road: sledges with nets and mail, a man fishing through a hole (world, out on the bay)
cut(S_('c15', -0.1), 'c15: the frozen sea as a road (horses and sledges)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }), x = -60 + t * 1.5 - S_('c15') * 1.5;
  horseAt(1, x, -40, [1, 0], { coat: 'dun', gait: 'walk', ph: t * 4.2, sledge: 'nets', bridle: true });
  stand(POOL[20], 'rider2', x + 1.3, -38.8, walk(t * 4.2, { dir: 1 }));
  camW(c, [x + 2, 1.3, -32], [x - 0.5, 1.0, -40], 40);
  finish(S, c, V(x, 1, -40), 10); return GR();
});
cut(W_('c15', 'fished', 0, -0.2), 'c15: fishing through a hole in the ice', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }), bite = Math.max(0, Math.sin((t - W_('c15', 'fished')) * 2.2));
  P3.hole.visible = true; P3.hole.position.set(-41.0, ICE + 0.012, -51); P3.hole.scale.setScalar(1);
  stand(POOL[20], 'rider3', -40.1, -50.6, { kneel: 1, view: 'side', dir: -1, bob: -0.2, legL: [0.22, -1.79], legR: [0.3, -1.87], armR: { reach: [0.55, 0.65 + 0.1 * bite], hold: 'stick' }, armL: arm(-0.4, 0.5), smile: 0.6 });
  camW(c, [-38.6, 1.1, -47.4], [-40.7, 0.45, -50.9], 38);
  finish(S, c, V(-40, 1, -50), 6); return GR();
});
cut(W_('c15', 'mail', 0, -0.4), 'c15: and even carried the mail', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6 }), x = -20 + (t - W_('c15', 'mail')) * 2.5;
  horseAt(1, x, -30, [1, 0], { coat: 'grey', gait: 'trot', ph: t * 7.5, sledge: 'mail', bridle: true });
  camW(c, [x - 0.5, 0.9, -24.5], [x - 0.6, 0.8, -30], 36);
  finish(S, c, V(x, 1, -30), 8); return GR();
});
cut(S_('c16', -0.1), 'c16: when a ship got stuck, they came to help', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  arrived(t); horseAt(0, 23.5, 0.4, [-1, 0], { coat: MUMHORSE, gait: 'stand', saddle: true, bridle: true });
  ice('mum', 22.4, 1.4, { armL: { reach: [-0.32, 0.78], hold: 'coil' }, armR: arm(0.1, -0.05), smile: 0.9 });
  camW(c, [lerp(34, 30, k), lerp(9, 7, k), 22], [12, 1.5, 0], 44);
  finish(S, c, V(18, 1, 0), 22); return GR();
});
cut(W_('c16', 'next', 0, -0.25), 'c16: on the ice, next time, it could be you', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  arrived(t);
  camW(c, [lerp(22.5, 23.5, k), 2.2, 9.5], [29.5, 1.5, 0], 40);
  finish(S, c, V(28, 1, 0), 10); return GR();
});
cut(S_('c17', -0.15), 'c17: Finn — they rode all the way out here to help us?', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] });
  put('finn', 9.4, 0.4, (g) => ({ armL: arm(-0.1, 0.05), armR: arm(0.8 + 0.4 * g, -1.2), smile: 0.6, brows: 'worried', look: 0.3 }));
  arrived(t);
  cam(S, c, [8.2, DECK + 1.25, 2.0], [10.2, DECK + 0.95, 0.0], 40);
  finish(S, c, V(9, 2, 0)); return GR();
});
// the crew lined up on deck (ship space, starboard of the fore hatch), the barrel at the end
const LINE = [['captain', -3.8], ['ruth', -3.25], ['finn', -2.7], ['sailor', -2.15], ['sailor2', -1.6], ['sailor3', -1.05]];
const LZD = -1.3;
cut(S_('c18', -0.1), 'c18: she walks along the line of pirates', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), w = U(B.walk, B.halt, t), x = lerp(-2.75, BAR[0] - 0.55, w), st = t >= B.halt;
  barrel(...BAR);
  LINE.forEach(([id, lx], i) => put(id, lx, LZD - (i % 2) * 0.12, { ...rest, ...(id === 'captain' ? best(t) : {}), look: x < lx ? -0.4 : 0.4, brows: 'worried', smile: -0.1 }));
  put('mum', x, LZD + 0.8, st ? { ...hips('mum'), smile: 0.3, look: 0.5, eyeX: 1 } : walk(t * 5, { dir: 1, armR: { reach: [0.32, 0.78], hold: 'coil' } }));
  cam(S, c, [x + 0.4, DECK + 1.5, 2.5], [x + 0.6, DECK + 1.0, LZD], 44);
  finish(S, c, V(x, 2, -0.5)); return GR();
});


// ===== 4. THE BIG PULL: Haldor's mum, sallying ship, the crack, the horse and the hat
const MUMAT = [BAR[0] - 0.55, LZD + 0.8];               // where she stopped, beside the barrel (ship space)
const up = (t) => E(U(B.pop, B.pop + 0.35, t));         // Haldor standing up in his barrel
const inBarrel = (t, o = {}) => { const l = -0.85 * (1 - up(t)) - 0.3; return { lift: l, clipY: 0.9 - l, ...o }; };
cut(B.pop - 0.4, 'd1: Haldor pops up — hello, Mum', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }); barrel(...BAR);
  put('bosun', BAR[0], BAR[1], (g) => inBarrel(t, { armL: arm(-0.1, 0.05), armR: arm(1.6 + 0.6 * Math.max(0, Math.sin(t * 7)) * g, 0.6), smile: 0.5, brows: 'worried', sweat: 1, blush: 0.6, look: -0.3 }));
  C.bosun._shadow = [0.0001, 0.0001];
  put('mum', ...MUMAT, { ...hips('mum'), smile: 0.2, brows: 'neutral', look: 0.4 });
  cam(S, c, [lerp(-0.6, -0.7, k), DECK + 1.45, 1.9], [-0.75, DECK + 1.2, -1.0], 40);
  finish(S, c, V(-0.7, 2, -1)); return GR();
});
cut(S_('d2', -0.1), 'd2: that\'s right — Haldor grew up in this village', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), fish = t > W_('d2', 'fisherman', 0, -0.4); barrel(...BAR);
  put('bosun', BAR[0], BAR[1], inBarrel(t, { ...rest, smile: 0.4, brows: 'worried', look: -0.4 }));
  C.bosun._shadow = [0.0001, 0.0001];
  put('mum', ...MUMAT, fish ? { ...hips('mum'), brows: 'angry', smile: -0.3, look: 0.5 } : { ...rest, smile: 0.5, look: 0.4 });
  cam(S, c, [lerp(0.2, 0.3, k), DECK + 1.5, 1.2], [-0.7, DECK + 1.35, -1.0], lerp(36, 32, k));
  finish(S, c, V(-0.7, 2, -1)); return GR();
});
cut(W_('d2', 'and', 0, -0.2), 'd2: his mum thought he was a fisherman (the crew stares)', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }); barrel(...BAR);
  LINE.forEach(([id, lx], i) => put(id, lx, LZD - (i % 2) * 0.12, { ...rest, ...(id === 'captain' ? best(t) : {}), brows: 'shock', wide: 1, mouth: 0.3, round: 0.8, look: 0.5 }));
  put('bosun', BAR[0], BAR[1], inBarrel(t, { ...rest, smile: -0.2, brows: 'worried', sweat: 2 }));
  put('mum', ...MUMAT, { ...hips('mum'), brows: 'angry', smile: -0.3, look: 0.5 });
  cam(S, c, [-2.2, DECK + 1.6, 2.6], [-2.1, DECK + 1.0, -1.2], 50);
  finish(S, c, V(-2, 2, -1)); return GR();
});
cut(S_('d3', -0.15), 'd3: Haldor — I was waiting for the right moment', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }); barrel(...BAR);
  put('bosun', BAR[0], BAR[1], (g) => inBarrel(t, { armL: arm(-0.7 - 0.2 * g, 1.3), armR: arm(0.7 + 0.2 * g, -1.3), smile: 0.3, brows: 'worried', sweat: 1, look: -0.5 }));
  put('mum', ...MUMAT, { ...hips('mum'), brows: 'angry', smile: -0.3, look: 0.5 });
  cu(S, c, C.bosun, { d: 1.9, side: 0.6, fov: 36, dy: -0.15 });
  finish(S, c, V(-0.6, 2, -1)); return GR();
});
cut(S_('d4', -0.1), 'd4: she\'d deal with him later — first, the ship', (W, t, k, c) => {
  const S = DAY(W, t, { squeeze: 0.6, chan: [15.5, CH(t), 1.0] }), first = t > W_('d4', 'first', 0, -0.2); barrel(...BAR);
  put('bosun', BAR[0], BAR[1], inBarrel(t, { ...rest, smile: -0.3, brows: 'worried', look: -0.5 }));
  put('mum', ...MUMAT, first ? { armR: arm(-1.5, 0.05, { point: true }), armL: { reach: [-0.32, 0.78], hold: 'coil' }, smile: 0.6, look: -0.2 } : { armR: arm(1.4, 0.6 + 0.3 * Math.sin(t * 9)), armL: { reach: [-0.32, 0.78], hold: 'coil' }, brows: 'angry', smile: -0.2, look: 0.5 });
  cam(S, c, [-0.7, DECK + 1.45, 1.7], [-0.85, DECK + 1.2, -1.0], 40);
  finish(S, c, V(-0.7, 2, -1)); return GR();
});
// the pull: four horses in front of the bow on ropes to the stem; the ship moves along x (SX) once the crack opens
const SX = (t) => t < S_('d10') ? 0 : t < END('d10') ? 12 * E(U(S_('d10'), END('d10'), t)) : t < S_('d15') ? 12 : 12 + 40 * U(S_('d15'), END('d16', 1), t) + (t > END('d16', 1) ? 4 * (t - END('d16', 1)) : 0);
const HORSES = [[23.2, -1.4, 'chestnut'], [23.6, 1.5, 'grey'], [27.0, -1.6, 'bay'], [27.4, 1.3, 'black']];
const leanOf = (t) => t > S_('d9') ? 0.12 + 0.05 * Math.sin(t * 3) : 0;
function team(S, t, sx = 0, o = {}) {
  HORSES.forEach(([x, z, coat], i) => { const pull = t > S_('d10') && t < END('d10');
    horseAt(i, x + sx, z, [1, 0], { coat, gait: pull ? 'pull' : 'stand', ph: t * 4 + i, bridle: true, lean: leanOf(t), rope: true });
    rope(i, [15.4 + sx, 2.3, 0.35 * Math.sign(z)], [x + sx - 1.55, ICE + 1.0, z], 0.25); });
  if (o.riders !== false) [[25.0, -3.6, 'rider2'], [25.6, 3.4, 'rider3'], [29.4, 3.6, 'rider1']].forEach(([x, z, lk], i) => stand(POOL[14 + i], lk, x + sx, z, { ...rest, smile: 0.6, look: -0.3 }));
}
const iceAt = (t, o = {}) => { const sx = SX(t), cr = U(B.split, B.open, t), op = E(U(B.open, B.open + 1.5, t));
  return { squeeze: lerp(0.6, 0.2, op), chan: [15.5, CH(t), 1.0], crack: t > B.split ? cr : 0, lane: t > B.open ? [-15.5, EDGE + 5, lerp(1.4, 9.5, op)] : [0, 0, 0], x: sx, ...o }; };
cut(S_('d5', -0.1), 'd5: the plan — ropes from the ship to the horses', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)); team(S, t);
  ice('mum', 21.4, -2.8, { ...rest, armR: arm(-1.5, 0.05, { point: true }), smile: 0.7, look: -0.3 });
  camW(c, [lerp(36, 32, k), lerp(8, 6.5, k), 16], [16, 1.5, 0], 44);
  finish(S, c, V(20, 1, 0), 18); return GR();
});
cut(W_('d5', 'crew', 0, -0.2), 'd5: the crew rocks the ship side to side', (W, t, k, c) => {
  const beats = every(W_('d5', 'crew', 0, 0.2), 6, 1.2), h = sally(t, beats), S = DAY(W, t, { ...iceAt(t), heel: 0.035 * h }); sally(t, beats);
  cam(S, c, [-1.2, DECK + 4.8, 5.2], [-1.0, DECK, 0], 46);
  finish(S, c, V(-1, 2, 0), 9); return GR();
});
// sallying: the crew runs together from rail to rail between the main hatch and the mainmast (ship space)
const SALLY = { captain: -2.6, ruth: -2.1, finn: -1.6, sailor: -0.95, sailor2: -0.35, sailor3: 0.2, bosun: -1.3 };
function sally(t, beats, o = {}) {     // before the first beat everyone is at the port rail; each beat sends them all to the other rail
  let n = 0, last = -9; for (const q of beats) if (t > q) { n++; last = q; }
  let sum = 0;
  for (const id of CREW) {
    const i = CREW.indexOf(id), lag = id === 'bosun' ? 0.45 : 0.04 * i, r2 = n ? U(last + lag, last + 0.8 + lag * 1.5, t) : 0;
    const to = n % 2 ? 1 : -1, z = n ? lerp(-to * 1.9, to * 1.9, E(r2)) : -1.9, moving = r2 > 0 && r2 < 1;
    sum += z / 1.9;
    put(id, SALLY[id], z + (i % 2) * 0.1, moving ? run2(t, id) : { ...rest, look: 0, smile: 0.3, ...(id === 'captain' ? best(t) : {}), ...(id === 'bosun' ? { sweat: 2, brows: 'worried' } : {}), ...(o[id] || {}) });
  }
  return sum / CREW.length;
}
const every = (t0, n, dt = 1.2) => Array.from({ length: n }, (_, i) => t0 + i * dt);
function run2(t, id) { return { ...run(t * 9 + CREW.indexOf(id), { dir: 1 }), view: 'front', legL: [0.2 * Math.sin(t * 12), -0.3 * Math.max(0, Math.sin(t * 12))], legR: [-0.2 * Math.sin(t * 12), -0.3 * Math.max(0, -Math.sin(t * 12))], armL: arm(-0.5, 0.8), armR: arm(0.5, -0.8), ...(id === 'bosun' ? { sweat: 2, brows: 'worried', mouth: 0.5 } : { smile: 0.4 }) }; }
cut(W_('d6', 'sallying', 0, -0.4), 'd6: sallying ship — everyone runs rail to rail', (W, t, k, c) => {
  const beats = [W_('d6', 'everyone', 0, 0), W_('d6', 'other', 0, 0), W_('d6', 'together', 0, 0)];
  const h = sally(t, beats), S = DAY(W, t, { ...iceAt(t), heel: 0.035 * h });
  sally(t, beats);
  cam(S, c, [-5.0, DECK + 2.0, lerp(0.3, -0.3, k)], [-0.8, DECK + 0.8, 0], 52);
  finish(S, c, V(-1, 2, 0), 9); return GR();
});
cut(S_('d7', -0.2), 'd7: Crane — run to the left rail! now the right!', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)), r = t > W_('d7', 'right', 0, -0.2), ag = t > W_('d7', 'again', 0, -0.2);
  put('captain', -3.0, 1.0, (g) => ({ ...best(t), armL: arm(-0.1, 0.05), armR: arm(ag ? 2.6 : r ? -1.5 : 1.5, 0.05, { point: true }), brows: 'angry', shout: 1, look: 0.1 }));
  cu(S, c, C.captain, { d: 2.0, side: 0.3, fov: 38, dy: -0.15 });
  finish(S, c, V(-3, 2, 1)); return GR();
});
cut(S_('d8', -0.15), 'd8: Haldor — I\'m built for standing still', (W, t, k, c) => {
  const S = DAY(W, t, { ...iceAt(t), heel: 0.02 * Math.sin(t * 2) });
  put('bosun', -1.3, lerp(-1.6, 1.4, E(k)), (g) => ({ ...run2(t * 0.6, 'bosun'), lean: 0.05, sweat: 2, brows: 'worried', tilt: 0.04 * Math.sin(t * 5) }));
  cu(S, c, C.bosun, { d: 2.3, side: 0.5, fov: 40, dy: -0.15 });
  finish(S, c, V(-1, 2, 0)); return GR();
});
cut(S_('d9', -0.1), 'd9: left, right, left, right (the whole ship rocks)', (W, t, k, c) => {
  const h = sally(t, B.rocks), S = DAY(W, t, { ...iceAt(t), heel: 0.05 * h });
  sally(t, B.rocks); team(S, t);
  camW(c, [lerp(-8, -6, k), 9, 15], [1, 1.5, 0], 46);
  finish(S, c, V(0, 2, 0), 14); return GR();
});
cut(W_('d9', 'horses', 0, -0.2), 'd9: the horses lean into their ropes', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t, { heel: 0.03 * Math.sin(t * 3) })); team(S, t);
  ice('mum', 21.4, -2.8, { ...rest, armR: arm(2.6, -0.2), smile: 0.5, brows: 'neutral', look: 0.3, shout: 0 });
  camW(c, [30, 1.0, 7.5], [24, 1.2, 0], 40);
  finish(S, c, V(25, 1, 0), 10); return GR();
});
cut(B.groan2 - 0.1, 'd9: the ice groaned... and split, all the way to the open water', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)); team(S, t);
  const u = U(B.split, B.open, t), sh = t > B.crack && t < B.crack + 0.6 ? 0.15 * Math.sin(t * 90) * (1 - (t - B.crack) / 0.6) : 0;
  camW(c, [lerp(10, 40, E(u)), lerp(14, 30, E(u)) + sh, lerp(18, 26, E(u))], [lerp(26, 90, E(u)), 0, 0], 44);
  finish(S, c, V(20, 1, 0), 30); return GR();
});
cut(S_('d10', -0.1), 'd10: the horses pull the Kestrel down the crack', (W, t, k, c) => {
  const sx = SX(t), S = DAY(W, t, iceAt(t)); team(S, t, sx);
  camW(c, [sx + lerp(4, 10, k), 4.5, 16], [sx + 10, 1.5, 0], 44);
  finish(S, c, V(sx + 8, 1, 0), 18); return GR();
});
cut(S_('d11', -0.2), 'd11: Finn — we did it! we\'re free!', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)); team(S, t, SX(t), { riders: false });
  put('finn', 9.0, 0.3, (g) => ({ ...cheer(t), mouth: undefined, smile: 0.95 }));
  put('ruth', 8.1, -0.6, { ...cheer(t, 1), smile: 0.9 }); put('sailor', 10.1, -0.9, { ...cheer(t, 2), smile: 0.9 });
  cu(S, c, C.finn, { d: 2.4, side: -0.4, fov: 40, dy: -0.25 });
  finish(S, c, V(9, 2, 0)); return GR();
});
// the bow to the horse (world, on the ice beside the lane; the Kestrel waits in it behind)
const BW = [22, 6.6];
const hatState = (t) => t < B.bite ? 'hand' : 'horse';
function bowing(S, t, o = {}) {
  const b = E(U(B.bow, B.bow + 0.7, t)), inHand = hatState(t) === 'hand';
  ice('captain', BW[0], BW[1], { view: 'side', dir: 1, lean: 0.5 * b, armR: inHand ? { reach: [lerp(0.3, 0.62, b), lerp(1.6, 0.9, b)], hold: 'hat' } : arm(1.1, 0.3), ...CRANEHAT, hatOff: b > 0.05 || !inHand, armL: arm(-0.6 * b, 0.4 * b), smile: inHand ? 0.6 : -0.3, happyEyes: inHand ? 1 : 0, brows: inHand ? 'neutral' : 'shock', ...o.crane });
  const reach = inHand ? E(U(B.bite - 0.5, B.bite, t)) : 1 - E(U(B.bite, B.bite + 0.4, t));
  prop('hatHorse', BW[0] + 2.35, ICE, BW[1] - 0.05, { coat: MUMHORSE, head: lerp(0.1, 0.42, reach), bridle: true, dir: -1, t, hat: !inHand, plume: true, chew: inHand ? 0 : 1, happy: !inHand, ...o.horse });
  if (o.mum !== false) ice('mum', BW[0] + 3.3, BW[1] - 0.9, { ...rest, smile: 0.7, look: -0.4, ...o.mum });
}
cut(S_('d12', -0.1), 'd12: Crane takes off his best hat and bows', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)); bowing(S, t);
  camW(c, [BW[0] + 1.2, 1.3, BW[1] + 4.6], [BW[0] + 1.3, 1.15, BW[1]], lerp(38, 34, k));
  finish(S, c, V(BW[0] + 1, 1, BW[1]), 8); return GR();
});
cut(B.bite - 0.6, 'd13: a big mistake — horses love to chew things', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t)); bowing(S, t);
  camW(c, [BW[0] + 1.3, 1.45, BW[1] + 3.2], [BW[0] + 1.4, 1.3, BW[1]], 32);
  finish(S, c, V(BW[0] + 1, 1, BW[1]), 8); return GR();
});
cut(S_('d14', -0.15), 'd14: Crane — no, no, no! put that down!', (W, t, k, c) => {
  const S = DAY(W, t, iceAt(t));
  bowing(S, t, { crane: { view: 'front', lean: 0, armR: arm(1.5 + 0.15 * Math.sin(t * 12), 0.05, { point: true }), armL: arm(-0.6, 0.6), brows: 'angry', shout: 1, hatOff: true } });
  camW(c, [BW[0] + 1.1, 1.35, BW[1] + 3.6], [BW[0] + 1.2, 1.3, BW[1]], 36);
  finish(S, c, V(BW[0] + 1, 1, BW[1]), 8); return GR();
});
const MUMEND = () => [SX(W_('d15', 'bosun', 0, -0.25)) - 22, 6.2];   // where she watches them go (world, beside the lane)
const GOLD = (W, t, o = {}) => bay(W, t, A9.dusk, { ice: 1, ...iceAt(t), sails: 1, ...o });
cut(S_('d15', -0.1), 'd15: the Kestrel sails away, free at last', (W, t, k, c) => {
  const S = GOLD(W, t), sx = SX(t);
  camW(c, [sx - 30, 6, 26], [sx + 4, 4, 0], 42); glowSun(S, c, 0.55);
  finish(S, c, V(sx, 2, 0), 22); return DUSKG();
});
cut(W_('d15', 'captain', 0, -0.25), 'd15: one captain without a hat', (W, t, k, c) => {
  const S = GOLD(W, t);
  put('captain', QX - 1.4, 0.7, { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.5, look: 0.2 }, QDECK);
  cu(S, c, C.captain, { d: 2.1, side: 0.3, fov: 36, dy: -0.15 }); glowSun(S, c, 0.4);
  finish(S, c, V(QX - 1, 4, 0.5)); return DUSKG();
});
cut(W_('d15', 'bosun', 0, -0.25), 'd15: one bosun in big trouble with his mum', (W, t, k, c) => {
  const S = GOLD(W, t), sx = SX(t);
  put('bosun', QX - 3.0, 1.4, { ...wave(t), armL: arm(-0.1, 0.05), smile: 0.2, brows: 'worried', sweat: 1 }, QDECK);
  const m = MUMEND();
  ice('mum', m[0], m[1], { armR: arm(1.6, 0.7 + 0.3 * Math.sin(t * 9)), armL: { reach: [-HIPS.mum[0], HIPS.mum[1]] }, brows: 'angry', smile: -0.2, look: 0.3 });
  prop('hatHorse', m[0] + 2.2, ICE, m[1] + 0.9, { coat: MUMHORSE, head: 0.05, bridle: true, dir: 1, t, hatOn: true, plume: true, happy: true });
  camW(c, [m[0] - 4.5, 1.6, m[1] + 4.2], [sx - 13, 4.0, 0], 38); glowSun(S, c, 0.4);
  finish(S, c, V(-12, 3, 1), 16); return DUSKG();
});
cut(S_('d16', -0.1), 'd16: and one very happy horse', (W, t, k, c) => {
  const S = GOLD(W, t);
  const m = MUMEND(), hx = m[0] + 2.2, hz = m[1] + 0.9;
  prop('hatHorse', hx, ICE, hz, { coat: MUMHORSE, head: 0.05, bridle: true, dir: 1, t, hatOn: true, plume: true, happy: true, chew: 0.4 });
  ice('mum', m[0], m[1], { ...cross('mum'), smile: 0.6, happyEyes: 1, look: 0.4 });
  camW(c, [hx + 0.4, 1.7, hz + 3.4], [hx + 0.5, 1.6, hz], 34); glowSun(S, c, 0.4);
  finish(S, c, V(hx, 1, hz), 6); return DUSKG();
});
cut(S_('d17', -0.1), 'd17: the Baltic Sea still freezes most winters', (W, t, k, c) => {
  const S = GOLD(W, t), sx = SX(t);
  camW(c, [sx + 40, lerp(40, 60, k), 70], [sx + 30, 0, -10], 48); glowSun(S, c, 0.55);
  finish(S, c, V(sx, 2, 0), 30); return DUSKG();
});
cut(S_('d18', -0.1), 'd18: would you dare to walk on it? (Finn waves)', (W, t, k, c) => {
  const S = GOLD(W, t);
  put('finn', QX - 2.0, 1.0, (g) => ({ ...wave(t), armL: arm(-0.1, 0.05), smile: 0.9, mouth: 0.25, look: 0 }), QDECK);
  put('bosun', QX - 3.2, 0.2, { ...wave(t, 1), armL: arm(-0.1, 0.05), smile: 0.7 }, QDECK);
  cu(S, c, C.finn, { d: lerp(2.4, 3.0, k), fov: 38, dy: -0.25 }); glowSun(S, c, 0.45);
  finish(S, c, V(QX - 2, 4, 0.5)); return DUSKG();
});

// ------------------------------------------------------------------ the edit
CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));

// the thumbnail's words on the living opening: they pop in with the first words and go as Finn's sea is revealed
const WORDS = [{ text: 'FROZEN', y: 0.245, size: 250, color: '#FFE600', at: 0 }, { text: 'SEA', y: 0.47, size: 250, color: '#FFE600', at: 0.16 }, { text: 'THEN THE HORSES CAME.', y: 0.585, size: 84, color: '#ffffff', at: 0.5, track: 3 }];
export function overlay(t) {
  if (t > B.wordsOut + 0.5) return [];
  return WORDS.map((w) => {
    const u = clamp((t - B.words[0] - w.at) / 0.32), out = clamp((t - B.wordsOut) / 0.4);
    const back = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;            // ease out with a small overshoot
    return { block: true, text: w.text, x: 0.035, y: w.y, size: w.size, color: w.color, track: w.track ?? 4, scale: u <= 0 ? 0.01 : 0.6 + 0.4 * back, alpha: Math.min(1, u * 4) * (1 - out) };
  }).filter((w) => w.alpha > 0.002);
}

// thumbnail (thumb.js): the opening frame, still. v: a camera variant
export function thumbShot(W, c, v = 'a') {
  const t = 1.6, push = { a: 0.35, b: 0.7, c: 0 }[v] ?? 0.35;
  return thumbScene(W, t, c, 0, { push });
}
