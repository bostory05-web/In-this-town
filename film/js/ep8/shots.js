// LOST LEGENDS — Episode 008: KID CAPTAIN ("What if you became a pirate captain at 12?")
// The edit: every cut keyed to the voice timeline (timing.js from audio/ep8_timing.py) and the beats in events.js.
// The crew of the Kestrel are flat toon cards (toon.js) in ship space on the Ep7 ship; the three speakers (Finn,
// Captain Crane, Bosun Haldor) are on screen, mouths on their own voice, whenever they talk. Ruth and the two
// deckhands never speak. Swimmers, splashes and the rope live in world space (the ship sails on without them).
import * as THREE from 'three';
import { clamp, lerp, ease, smooth } from '../util.js';
import { buildSea } from '../ep7/sets.js';
import { DECK, QDECK, QX, MAINX, WATERLINE, widthAt } from '../ep7/ship.js';
import { A, G, sea, camS, shade, L2W, glowSun } from '../ep7/shots.js';
import { woodTexture } from '../textures.js';
import { toon, LOOKS } from '../toon.js';
import { propCard, text, hatBowl, scrap, splash, cake, map as mapDraw, brush as brushDraw, biscuit, INK } from '../toonprops.js';
import { DURATION as DUR, T, LIP, WHO } from './timing.js';
import { S_, END, W_, W1, B, JUMPERS } from './events.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05 };
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const E = (k) => ease(clamp(k));
const U = (a, b, t) => clamp((t - a) / (b - a));   // 0..1 across [a, b]
const SPEED = 2.2;                                   // the Kestrel's speed (ep7 sea())
const DBG = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('dbg') : null;

// ------------------------------------------------------------------ the cast
const CREW = ['captain', 'bosun', 'finn', 'ruth', 'sailor', 'sailor2', 'sailor3'];
const SAY = { crane: 'captain', haldor: 'bosun', finn: 'finn' };
const HEAD = (id) => LOOKS[id].neck + LOOKS[id].headR * 0.82;            // head centre above the feet
const WY = { finn: 0.64, bosun: 0.93, ruth: 0.86, sailor: 0.87, sailor2: 0.9, sailor3: 0.85, captain: 0.95 }; // the waterline on a swimmer
// the crew assembled on the main deck between the mainmast (x 0.6) and the fore hatch (x 3.7..4.9, z +-0.7), the bell
// frame behind at x 1.9, z -1.2..-2.0: nobody shares a depth
const ST = { captain: [1.45, -0.5], ruth: [2.15, -0.85], bosun: [2.75, -0.42], finn: [3.35, -0.18], sailor: [4.05, -1.15], sailor2: [4.7, -0.98], sailor3: [5.35, -1.22] };
const BARREL = [2.45, 0.65], BTOP = 0.82;            // the vote barrel (its top above the deck)
const WHEEL = [QX - 2.0, 0.0], HELM = [QX - 2.0, 0.9]; // the wheel on the quarterdeck; the helmsman beside it
const FISH = [4.6, 3.0];                             // where Crane fishes over the starboard rail (main deck)
const BK = { captain: 0, bosun: 1, finn: 2, ruth: 3, sailor: 4, sailor2: 5, sailor3: 6, vane: 2 };
const GOLD = [1.0, 0.9, 0.78], SUNSET = [1.0, 0.8, 0.68], DUSK = [0.92, 0.78, 0.74];

let C = {}, SW = {}, PC = {}, P3 = {}, ALL = [], NOTE = null, ROPE = null, SPL = [];
let NOW = 0, TINT = [1, 1, 1];

// ------------------------------------------------------------------ props
function rulesTexture(kind) { // the notice nailed to the mainmast
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 480; const x = cv.getContext('2d');
  x.fillStyle = '#f3e7c6'; x.fillRect(0, 0, 360, 480); x.strokeStyle = 'rgba(120,80,30,0.35)'; x.lineWidth = 14; x.strokeRect(0, 0, 360, 480);
  x.fillStyle = '#2a1c12'; x.textAlign = 'center'; x.font = '700 64px Pirata'; x.fillText(kind === 1 ? 'RULES' : 'NEW RULES', 180, 82);
  x.font = '700 40px Caveat'; x.textAlign = 'left';
  const L = kind === 1 ? ['1. Breakfast at 4 am', '2. NO singing!', '3. Nobody touches', '    my hat.'] : ['1. Breakfast at 7', '2. Singing allowed', '3. FRIDAY = CAKE!', '4. Nobody touches', '    my hat.'];
  L.forEach((s, i) => x.fillText(s, 30, 160 + i * 64));
  x.font = '700 30px Caveat'; x.textAlign = 'right'; x.fillText('- Capt. Crane', 330, 455);
  for (const px of [30, 330]) { x.beginPath(); x.arc(px, 26, 9, 0, 7); x.fillStyle = '#4a4a50'; x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function makeBarrel() {
  const g = new THREE.CylinderGeometry(0.3, 0.3, 0.82, 24, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.41, k = 1 + 0.1 * (1 - y * y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  const b = new THREE.Group(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 5, base: [120, 82, 52], planks: 4 }), roughness: 0.75 }));
  m.position.y = 0.41; m.castShadow = m.receiveShadow = true; b.add(m);
  for (const hy of [0.13, 0.69]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 8, 32), new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.6, roughness: 0.5 })); h.rotation.x = PI / 2; h.position.y = hy; b.add(h); }
  return b;
}
function makeSmears() { // pink frosting and crumbs trodden all over the deck (day two)
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xff8fb5, roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
  const cm = new THREE.MeshStandardMaterial({ color: 0xe6c690, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const spots = [[1.4, 0.9, 0.32, 0.18], [2.3, 1.4, 0.22, 0.14], [3.1, 0.6, 0.4, 0.2], [2.0, -0.3, 0.18, 0.12], [3.3, 1.9, 0.26, 0.16], [1.0, 1.8, 0.2, 0.2], [2.7, 2.2, 0.3, 0.12], [0.9, 0.2, 0.15, 0.1]];
  spots.forEach(([x, z, a, b], i) => { const s = new THREE.Mesh(new THREE.CircleGeometry(1, 20), m); s.rotation.x = -PI / 2; s.rotation.z = i; s.scale.set(a, b, 1); s.position.set(x, DECK + 0.004, z); s.receiveShadow = true; g.add(s); });
  for (let i = 0; i < 40; i++) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.018 + 0.012 * ((i * 0.37) % 1), 8), cm); c.rotation.x = -PI / 2; c.position.set(0.8 + ((i * 0.618) % 1) * 3, DECK + 0.005, -0.4 + ((i * 0.377) % 1) * 2.6); g.add(c); }
  return g;
}

export async function buildWorld() {
  for (const [n, u] of [['Pirata', 'fonts/pirata.woff2'], ['Caveat', 'fonts/caveat700.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
  const S = buildSea(), sh = S.ship.group;
  const add = (c, parent = sh) => { c.group.visible = false; parent.add(c.group); ALL.push(c); return c; };
  for (const id of CREW) C[id] = add(toon(id, 500));
  C.crane2 = add(toon('captain', 500, { box: [2.9, 2.1] }));             // Crane fishing (room for the rod)
  C.vane = add(toon('vane', 500), S.merchant.group);
  for (const id of ['finn', 'bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) SW[id] = add(toon(id, 420), S.scene);
  // camera-facing prop cards (ship space unless said)
  PC.hat = add(propCard(0.9, 0.45, 600, (x, o) => hatBowl(x, 0, 0.02, 0.26, o.n ?? 7, o.t || 0)));
  PC.cake = add(propCard(0.8, 0.62, 600, (x, o) => { cake(x, 0, 0.02, 0.5, o.t || 0, o.eaten || 0);
    if (o.eaten >= 1) { x.fillStyle = '#c89a5a'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(((i * 0.618) % 1 - 0.5) * 0.4, 0.03 + ((i * 0.37) % 1) * 0.02, 0.008 + 0.006 * (i % 3), 0, 7); x.fill(); } x.fillStyle = '#ff8fb5'; x.beginPath(); x.ellipse(0.06, 0.035, 0.05, 0.012, 0, 0, 7); x.fill(); } }));
  PC.scraps = add(propCard(0.9, 1.2, 500, (x, o) => { for (let i = 0; i < (o.n ?? 7); i++) { const u = o.u + i * 0.07, fy = 1.1 - u * 1.1 - ((i * 0.31) % 1) * 0.2; if (fy < 0.02 || u < 0) continue;
    x.save(); x.translate(Math.sin(u * 7 + i * 2) * 0.12 + ((i * 0.53) % 1 - 0.5) * 0.4, fy); x.rotate(Math.sin(u * 9 + i) * 0.8); scrap(x, 0, 0, 1.1); x.restore(); } }));
  PC.brush = add(propCard(0.4, 0.3, 600, (x, o) => { x.save(); x.translate(0, 0.15); x.rotate(o.r || 0); brushDraw(x, [0, 0.03]); x.restore(); }));
  PC.articles = add(propCard(1.0, 1.3, 900, (x, o) => { // a page of pirate articles (Bartholomew Roberts' crew, 1720s)
    x.beginPath(); x.moveTo(-0.46, 0.02); x.lineTo(0.46, 0.04); x.lineTo(0.48, 1.26); x.lineTo(-0.47, 1.25); x.closePath(); x.fillStyle = '#ecdcae'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke();
    x.save(); x.clip(); x.strokeStyle = 'rgba(140,90,30,0.35)'; x.lineWidth = 0.05; x.stroke(); x.restore();
    text(x, 'ARTICLES', 0, 1.1, 0.13, { font: 'Pirata', color: '#2a1a10' }); text(x, 'of the Ship', 0, 0.98, 0.07, { font: 'Pirata', color: '#2a1a10' });
    text(x, 'I.  Every man has a vote', -0.38, 0.8, 0.068, { color: '#2a1a10', align: 'left' }); text(x, '     in affairs of moment.', -0.38, 0.71, 0.068, { color: '#2a1a10', align: 'left' });
    for (let i = 0; i < 5; i++) { const y = 0.56 - i * 0.085; x.strokeStyle = 'rgba(40,26,16,0.55)'; x.lineWidth = 0.008; x.beginPath(); x.moveTo(-0.38, y); x.lineTo(0.2 + 0.15 * ((i * 0.53) % 1), y); x.stroke(); }
    text(x, 'II.', -0.38, 0.6, 0.06, { color: '#2a1a10', align: 'left' });
    x.save(); x.translate(0.28, 0.17); x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(0, 0.03, 0.06, 0, 7); x.fill(); x.fillStyle = '#ecdcae'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 0.022, 0.035, 0.015, 0, 7); x.fill(); } x.restore();
    if (o.u > 0) { x.beginPath(); x.moveTo(-0.39, 0.665); x.lineTo(-0.39 + 0.8 * clamp(o.u), 0.665 + 0.01 * Math.sin(o.u * 9)); x.lineWidth = 0.014; x.strokeStyle = '#c0281e'; x.stroke(); } }));
  PC.slate = add(propCard(1.0, 0.75, 800, (x, o) => { // the tally, chalk on a slate
    x.beginPath(); x.roundRect(-0.47, 0.02, 0.94, 0.7, 0.03); x.fillStyle = '#8a5a30'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.rect(-0.42, 0.07, 0.84, 0.6); x.fillStyle = '#2c3430'; x.fill();
    text(x, 'FINN', -0.2, 0.52, 0.12, { color: '#f4f2ea' }); text(x, 'CRANE', -0.2, 0.24, 0.1, { color: '#f4f2ea' });
    x.strokeStyle = '#f4f2ea'; x.lineWidth = 0.016;
    for (let i = 0; i < Math.min(o.f || 0, 4); i++) { x.beginPath(); x.moveTo(0.06 + i * 0.065, 0.45); x.lineTo(0.07 + i * 0.065, 0.6); x.stroke(); }
    if ((o.f || 0) >= 5) { x.beginPath(); x.moveTo(0.02, 0.47); x.lineTo(0.3, 0.58); x.stroke(); }
    for (let i = 0; i < (o.c || 0); i++) { x.beginPath(); x.moveTo(0.06 + i * 0.065, 0.17); x.lineTo(0.07 + i * 0.065, 0.31); x.stroke(); } }));
  PC.vote = add(propCard(0.8, 0.5, 900, (x, o) => { // Finn's vote: CRANE in a twelve-year-old's capitals
    x.save(); x.translate(0, 0.25); x.rotate(-0.04); x.beginPath(); x.rect(-0.34, -0.2, 0.68, 0.4); x.fillStyle = '#fbf6e8'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(0, -0.2); x.lineTo(0, 0.2); x.strokeStyle = 'rgba(0,0,0,0.1)'; x.lineWidth = 0.006; x.stroke();
    const s = 'CRANE', n = Math.floor(clamp(o.u) * 5.99); text(x, s.slice(0, n), -0.24, 0.0, 0.2, { color: '#22306a', align: 'left' }); x.restore(); }));
  for (let i = 0; i < 6; i++) SPL.push(add(propCard(1.6, 1.2, 300, (x, o) => splash(x, 0, 0.04, o.u, o.s || 1)), S.scene));
  // 3D: the vote barrel, the notice on the mainmast, the frosting, the rope
  P3.barrel = makeBarrel(); sh.add(P3.barrel);
  P3.barrel2 = makeBarrel(); sh.add(P3.barrel2);
  NOTE = { m1: new THREE.MeshStandardMaterial({ map: rulesTexture(1), roughness: 0.9 }), m2: new THREE.MeshStandardMaterial({ map: rulesTexture(2), roughness: 0.9 }) };
  P3.notice = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.48), NOTE.m1); P3.notice.position.set(MAINX, DECK + 1.62, 0.312); P3.notice.receiveShadow = true; sh.add(P3.notice);
  P3.smears = makeSmears(); sh.add(P3.smears);
  ROPE = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 0.95 })); ROPE.castShadow = true; S.scene.add(ROPE); P3.rope = ROPE;
  return { sea: S };
}

// ------------------------------------------------------------------ helpers
const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.6; return u < 0.12 ? 1 : 0; };
const SPEAKS = {}; for (const [id, w] of Object.entries(WHO)) if (SAY[w]) (SPEAKS[SAY[w]] ||= []).push(id);
function lipOf(tid, t) { // [mouth, roundness, energy] while toon tid is speaking, else null
  for (const id of SPEAKS[tid] || []) {
    const L = LIP[id]; if (!L) continue; const f = (t - T[id][0]) * 24; if (f < 0 || f >= L.m.length - 1) continue;
    const i = Math.floor(f), k = f - i, g = (a) => a[i] * (1 - k) + a[i + 1] * k;
    let e = 0, n = 0; for (let j = Math.max(0, i - 8); j <= Math.min(L.m.length - 1, i + 4); j++) { e += L.m[j]; n++; }
    return [g(L.m), g(L.r), e / n];
  }
  return null;
}
// show toon c (look id tid) at x,y,z; its pose is drawn in finish() once the camera is placed (the drawing size
// follows how close the camera is). o: a pose, or (g) => pose with g = speaking energy. Speakers get lips.
function show(c, tid, x, y, z, o = {}) { c.group.visible = true; c.group.position.set(x, y, z); c._o = o; c._tid = tid; return c; }
const put = (id, x, z, o = {}, y = DECK) => show(C[id], id, x, y, z, o);
const at = (id, o = {}, dz = 0) => put(id, ST[id][0], ST[id][1] + dz, o);
function poseNow(c) {
  const t = NOW, tid = c._tid, lp = lipOf(tid, t), g = lp ? lp[2] : 0;
  const o = typeof c._o === 'function' ? c._o(g) : c._o;
  const p = { t, lid: blink(t, BK[tid] ?? 0), ...o };
  if (lp && !o.mute) { p.mouth = Math.min(1, lp[0] * 1.1); p.round = lp[1]; p.headY = (p.headY || 0) + 0.012 * lp[0]; p.tilt = (p.tilt || 0) + 0.035 * Math.sin(t * 5.3) * g; if (o.shout) p.shout = lp[0] > 0.35 ? 1 : 0; }
  c.pose(p); c.tint(...TINT);
}
function finish(S, cam, at, r = 8, after = null) {
  if (DBG === 'top') { cam.position.copy(L2W(S, V(1, 40, 0))); cam.up.set(1, 0, 0); cam.lookAt(L2W(S, V(1, 0, 0))); cam.fov = 40; cam.updateProjectionMatrix(); }
  const cp = cam.getWorldPosition(V(0, 0, 0)), th = Math.tan((cam.fov * PI) / 360);
  for (const c of ALL) {
    if (!c.group.visible) continue;
    if (c._tid) { // a person: draw at the size the camera needs (pixels per metre on a 1080-line frame)
      const p = c.group.getWorldPosition(V(0, 0, 0)); p.y += 1.0; const need = (1.15 * 1080) / (2 * Math.max(0.3, p.distanceTo(cp)) * th);
      c.setRes([300, 420, 600, 850, 1150].find((r) => r >= need) || 1150); poseNow(c);
    } else { c.pose(c._o || {}); c.tint(...TINT); }
    c.face(cam);
  }
  if (after) after();
  if (at) shade(S, at, r);
}
const prop = (k, x, y, z, o = {}, parent = null) => { const c = PC[k]; c.group.visible = true; c.group.position.set(x, y, z); c._o = { t: NOW, ...o }; return c; };
function deck(W, t, atmo = A.day, o = {}) {
  NOW = t; const S = sea(W, t, atmo, { roll: 0.8, ...o });
  for (const c of ALL) c.group.visible = false;
  P3.barrel.visible = P3.barrel2.visible = P3.smears.visible = ROPE.visible = false;
  P3.notice.visible = t >= B.bang[0] - 0.05; P3.notice.material = t < S_('e11') ? NOTE.m1 : NOTE.m2;
  TINT = o.tint || (atmo === A.golden ? GOLD : atmo === A.sunset ? SUNSET : [1, 1, 1]);
  return S;
}
const barrel = (x = BARREL[0], z = BARREL[1], k = 'barrel') => { P3[k].visible = true; P3[k].position.set(x, DECK, z); };
const cam = (S, c, p, l, fov = 40) => camS(S, c, V(...p), V(...l), fov);
// a camera on toon c: d in front (+z), side offset, up/down, aim dy below the head
function cu(S, c2, c, { d = 1.7, side = 0, up = 0, fov = 34, dy = -0.06, dx = 0, tid = c._tid } = {}) {
  const p = c.group.position, h = p.y + HEAD(tid);
  camS(S, c2, V(p.x + side, h + up, p.z + d), V(p.x + side * 0.25 + dx, h + dy, p.z), fov);
}
const GR = (extra = {}) => G('day', { sat: 1.28, contrast: 1.07, exposure: 1.06, bloom: 0.12, thresh: 1.2, vignette: 0.12, grain: 0, aberr: 0, bars: 0, ...extra });
const GOLDG = (extra = {}) => GR({ exposure: 1.02, bloom: 0.25, thresh: 1.0, sat: 1.2, vignette: 0.2, ...extra });
const SUNG = (extra = {}) => GR({ exposure: 1.22, bloom: 0.25, thresh: 1.05, ...extra });
const OLD = (extra = {}) => GR({ sepia: 0.55, sat: 0.9, vignette: 0.35, contrast: 1.1, ...extra }); // 1718: an old-picture look
function mixA(a, b, k) { const o = {}; for (const key in a) { const u = a[key], v = b[key]; o[key] = Array.isArray(u) ? u.map((q, i) => lerp(q, v[i], k)) : typeof u === 'number' ? lerp(u, v, k) : u; } return o; }

// ------------------------------------------------------------------ poses
const HIPS = { bosun: [0.33, 0.62], captain: [0.27, 0.66], finn: [0.17, 0.45], ruth: [0.25, 0.6], sailor: [0.25, 0.6], sailor2: [0.26, 0.62], sailor3: [0.25, 0.59], vane: [0.27, 0.65] };
const hips = (id) => ({ armL: { reach: [-HIPS[id][0], HIPS[id][1]] }, armR: { reach: [HIPS[id][0], HIPS[id][1]] } });
const rest = { armL: [-0.1, 0.05], armR: [0.1, -0.05] };
const cross = (id) => { const y = LOOKS[id].neck - 0.3, w = LOOKS[id].body === 'belly' ? 0.2 : 0.12; return { armL: { reach: [w, y], bend: 1 }, armR: { reach: [-w, y + 0.03], bend: -1 } }; };
const salute = (id) => ({ armR: { reach: [LOOKS[id].headR * 1.08, HEAD(id) + LOOKS[id].headR * 0.62] } });
const arm = (a, b, extra = {}) => Object.assign([a, b], extra);
const wave = (t, k = 0) => ({ armR: [2.55, 0.25 + 0.45 * Math.sin(t * 10 + k)] });
const cheer = (t, k = 0) => { const s = Math.sin(t * 7 + k); return { armL: [-2.75 - 0.12 * s, 0.25], armR: [2.75 + 0.12 * s, -0.25], happyEyes: 1, smile: 0.9, mouth: 0.45 + 0.15 * s, bob: 0.03 * Math.abs(s) }; };
const write = (t, k = 0) => ({ armL: arm(1.25, 1.2, { hold: 'paper' }), armR: arm(0.62 + 0.05 * Math.sin(t * 15 + k), 1.33, { hold: 'quill' }), nod: -0.6, look: -0.15 });
function walk(ph, o = {}) { const s = Math.sin(ph), c = Math.cos(ph); // side view steps
  return { view: 'side', bob: -0.03 * s * s, legL: [0.36 * s, -0.12 - 0.8 * Math.max(0, c)], legR: [-0.36 * s, -0.12 - 0.8 * Math.max(0, -c)], armL: [-0.3 * s, -0.2], armR: [0.3 * s, -0.2], ...o }; }
function dance(t, k = 0, o = {}) { const p = t * 2 * PI * 1.9 + k, s = Math.sin(p), u = Math.max(0, s), v = Math.max(0, -s); // a jig: knee up, knee up
  return { bob: 0.035 * Math.abs(Math.cos(p)), legL: [-0.12 - 0.55 * u, 1.0 * u], legR: [0.12 + 0.55 * v, -1.0 * v], armL: [-2.0 + 0.35 * s, 0.7], armR: [2.0 + 0.35 * s, -0.7], happyEyes: 1, smile: 0.9, mouth: 0.4, tilt: 0.08 * s, ...o }; }
const swim = (t, k = 0, o = {}) => { const s = Math.sin(t * 4 + k); return { armL: [-1.5 + 0.35 * s, 0.6], armR: [1.5 + 0.35 * s, -0.6], legL: [-0.4, 0.3], legR: [0.4, -0.3], ...o }; };
const star = { armL: [-2.5, 0.2], armR: [2.5, -0.2], legL: [-0.45, 0.1], legR: [0.45, -0.1], mouth: 0.7, smile: 0.9, happyEyes: 1 };
const frog = { armL: [-2.6, 0.4], armR: [2.6, -0.4], legL: [-1.3, 2.1], legR: [1.3, -2.1], mouth: 0.8, round: 0.6, wide: 1 };
// Finn in the captain's hat (too big)
const FHAT = (drop = 0.12) => ({ hat: 'tricorne', hatScale: 1.32, hatDrop: drop });
const finnCap = (t) => t >= B.plop && t < B.hatBack[0];        // Finn wears the hat (after the vote, until he gives it back)
const craneBare = (t) => t >= S_('v1') && t < B.hatBack[2];    // Crane's hat is the ballot box, then Finn's
const capHat = (t) => (craneBare(t) ? { hatOff: true } : {});
const fHat = (t, drop) => (finnCap(t) ? FHAT(drop) : {});

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, run) => CUTS.push({ at, name, set: 'sea', run });
// the whole crew at the assembly (o: per-id pose overrides; skip: ids not shown)
function crewAt(t, o = {}, skip = []) {
  for (const id of CREW) { if (skip.includes(id)) continue; const v = o[id] || {}; at(id, typeof v === 'function' ? v : { ...rest, ...v }); }
}
const WIDE = (S, c, k = 0, fov = 46) => cam(S, c, [3.35 + 0.2 * k, DECK + 1.45, 3.3 - 0.3 * k], [3.3, DECK + 0.95, -0.6], fov);

// ===== cold open: a twelve-year-old in the captain's hat, the crew saluting
cut(0, 'open: you are twelve', (W, t, k, c) => {
  const S = deck(W, t);
  put('finn', 2.6, 0.4, { smile: 0.55, look: 0.05, brows: 'neutral', ...rest, armR: arm(0.2, -0.1) });
  at('captain', { ...hips('captain'), look: 0.3 }); at('bosun', { ...rest, look: 0.2 }); at('ruth', { ...rest, look: 0.1 });
  cu(S, c, C.finn, { d: lerp(2.1, 1.55, E(k)), fov: 34, up: 0.05, dy: -0.12 });
  finish(S, c, V(2.6, 2, 0.4)); return GR();
});
cut(W_('o1', 'and', 0, -0.1), 'open: the crew salutes their new captain', (W, t, k, c) => {
  const S = deck(W, t), d = W_('o1', 'and'), dropT = U(d + 0.2, d + 0.45, t), push = U(d + 1.2, d + 1.7, t);
  const drop = lerp(lerp(0.12, 1, dropT), 0.15, push);
  put('finn', 3.0, 0.55, { ...FHAT(drop), smile: lerp(0.2, 0.9, push), mouth: push > 0.5 ? 0.3 : 0, brows: drop > 0.6 ? 'worried' : 'neutral', blush: 0.4 * push,
    armL: [-0.1, 0.05], armR: push > 0 && push < 1 ? { reach: [0.3, 1.25] } : arm(0.1, -0.05) });  // pushes the brim up from the side, not across the face
  for (const id of ['captain', 'bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) at(id, { ...rest, ...(id === 'captain' ? { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.4 } : salute(id)), look: -0.15, smile: id === 'captain' ? -0.4 : 0.3 });
  cam(S, c, [lerp(2.3, 2.35, k), DECK + 0.8, lerp(2.75, 2.6, k)], [3.2, DECK + 1.2, -0.5], 50);  // inside the rail, clear of the gun
  finish(S, c, V(3, 2, 0)); return GR();
});
cut(S_('o2', -0.25), 'open: Haldor salutes — aye aye, captain', (W, t, k, c) => {
  const S = deck(W, t);
  at('bosun', { ...salute('bosun'), brows: 'worried', smile: -0.15, look: 0.35, armL: arm(-0.1, 0.05) });
  at('finn', { ...FHAT(0.15), smile: 0.8, ...rest, look: -0.5 });
  cu(S, c, C.bosun, { d: 1.75, side: 0.2, fov: 34, dy: -0.1 });
  finish(S, c, V(2.75, 2, -0.4)); return GR();
});

// ===== the new rules
cut(S_('r1', -0.2), 'r1: you are Finn (waves)', (W, t, k, c) => {
  const S = deck(W, t);
  put('finn', 2.2, 0.9, { ...wave(t), smile: 0.85, mouth: 0.25, armL: arm(-0.1, 0.05), look: 0 });
  put('sailor', 3.6, -1.4, { ...rest, look: 0.4 }); put('bosun', 1.4, -0.9, { ...hips('bosun'), look: 0.3 });
  cu(S, c, C.finn, { d: lerp(2.6, 2.2, E(k)), fov: 36, dy: -0.25 });
  finish(S, c, V(2.2, 2, 0.9)); return GR();
});
cut(S_('r2', -0.1), 'r2: every job nobody else wants (scrubbing)', (W, t, k, c) => {
  const S = deck(W, t), ph = t * PI * 2 * 2.3, bx = 0.37 + 0.08 * Math.sin(ph);
  put('finn', 1.6, 1.3, { view: 'side', kneel: 1, dir: 1, bob: -0.185, lean: 0.75 + 0.05 * Math.sin(ph), legL: [0.22, -1.79], legR: [0.3, -1.87],
    armL: { reach: [bx - 0.04, 0.1], hold: 'brick' }, armR: { reach: [bx + 0.03, 0.1] }, brows: 'worried', mouth: 0.2, fly: 1, sweat: 1, foam: [0.37], headX: -0.03, headY: 0.03 });
  put('bosun', 3.1, -0.6, { ...hips('bosun'), look: -0.6, brows: 'angry', smile: -0.3 });
  cam(S, c, [lerp(1.75, 1.6, k), DECK + 0.85, 3.4], [2.1, DECK + 0.62, 0.7], 38);
  finish(S, c, V(1.8, 2, 0.6)); return GR();
});
cut(S_('r3', -0.1), 'r3: and this is your captain', (W, t, k, c) => {
  const S = deck(W, t);
  put('captain', 1.5, 0.2, { ...hips('captain'), brows: 'angry', smile: -0.2, look: 0.08 });
  cam(S, c, [1.75, DECK + 0.5, lerp(3.3, 2.9, E(k))], [1.5, DECK + 1.3, 0.2], 40);
  finish(S, c, V(1.5, 2, 0.2)); return GR();
});
cut(W_('r3', 'big', 0, -0.08), 'r3: big hat', (W, t, k, c) => {
  const S = deck(W, t); put('captain', 1.5, 0.2, { ...hips('captain'), brows: 'angry', look: 0.08 });
  cam(S, c, [1.5, DECK + HEAD('captain') + 0.32, 1.25], [1.5, DECK + HEAD('captain') + 0.3, 0.2], lerp(26, 23, k));
  finish(S, c, V(1.5, 2, 0.2)); return GR();
});
cut(W_('r3', 'big', 1, -0.08), 'r3: big beard', (W, t, k, c) => {
  const S = deck(W, t); put('captain', 1.5, 0.2, { armL: { reach: [-HIPS.captain[0], HIPS.captain[1]] }, armR: { reach: [0.1, HEAD('captain') - 0.33 + 0.03 * Math.sin(t * 9)] }, brows: 'angry', look: 0.05, smile: 0.2 });
  cam(S, c, [1.5, DECK + HEAD('captain') - 0.18, 1.2], [1.5, DECK + HEAD('captain') - 0.2, 0.2], lerp(27, 24, k));
  finish(S, c, V(1.5, 2, 0.2)); return GR();
});
cut(W_('r3', 'big', 2, -0.08), 'r3: big rules (the notice)', (W, t, k, c) => {
  const S = deck(W, t); put('captain', 1.5, 0.2, { armL: { reach: [-0.52, 1.0 + 0.02 * Math.sin(t * 6)], hold: 'notice' }, armR: { reach: [HIPS.captain[0], HIPS.captain[1]] }, brows: 'angry', look: 0.25 });
  cam(S, c, [1.45, DECK + 1.3, lerp(2.6, 2.3, k)], [1.45, DECK + 1.25, 0.2], 36);
  finish(S, c, V(1.5, 2, 0.2)); return GR();
});
cut(S_('r4', -1.3), 'r4: Crane nails his rules to the mast', (W, t, k, c) => {
  const S = deck(W, t), sw = B.bang.reduce((a, b) => { const u = (t - b + 0.22) / 0.22; return u > 0 && u < 1.2 ? Math.min(u, 1) : a; }, 0);
  const swing = sw > 0 && sw < 1 ? lerp(3.0, 1.75, sw * sw) : 2.6; // hammer raised, then down on the nail
  put('captain', MAINX + 0.62, 0.45, { view: 'side', dir: -1, brows: 'angry', mouth: 0, armL: { reach: [0.5, 1.48] }, armR: arm(swing, -0.4, { hold: 'hammer' }), lean: 0.05 });
  cam(S, c, [MAINX + 1.2, DECK + 1.5, 2.6], [MAINX + 0.35, DECK + 1.5, 0.3], 36);
  finish(S, c, V(0.8, 2, 0.4)); return GR();
});
cut(S_('r4', -0.05), 'r4: new rules!', (W, t, k, c) => {
  const S = deck(W, t);
  put('captain', MAINX + 0.85, 0.5, (g) => ({ armL: arm(-1.9 - 0.1 * g, -0.5, { point: true }), armR: arm(0.6 + 0.5 * g, -1.2 - 0.3 * g, { hold: 'hammer' }), brows: 'angry', shout: 1, look: 0.15 }));
  cam(S, c, [MAINX + 1.25, DECK + 1.45, 2.65], [MAINX + 0.6, DECK + 1.4, 0.4], 38);
  finish(S, c, V(0.9, 2, 0.4)); return GR();
});
cut(S_('r5', -0.15), 'r5: nobody touches my hat', (W, t, k, c) => {
  const S = deck(W, t), pt = U(W_('r5', 'my', 0, -0.2), W_('r5', 'my'), t);
  put('captain', MAINX + 0.85, 0.5, { armL: arm(-0.12, 0.08), armR: pt > 0 ? { reach: [lerp(0.35, 0.22, pt), lerp(1.3, HEAD('captain') + 0.35, pt)], point: true } : arm(2.55 + 0.12 * Math.sin(t * 11), 0.2, { point: true }), brows: 'angry', look: 0.02, eyeY: pt });
  cu(S, c, C.captain, { d: lerp(1.6, 1.4, k), fov: 34, dy: 0.0, up: 0.05 });
  finish(S, c, V(1.4, 2, 0.5)); return GR();
});
cut(S_('r6', -0.15), 'r6: Haldor — no singing?', (W, t, k, c) => {
  const S = deck(W, t), sad = U(W_('r6', 'but', 0, -0.1), W_('r6', 'but', 0, 0.2), t);
  at('bosun', (g) => ({ brows: sad > 0.5 ? 'worried' : 'shock', wide: 1 - sad, smile: -0.6, look: 0.1, armL: sad > 0.5 ? arm(-0.9 - 0.2 * g, 0.9) : arm(-0.6, 1.9), armR: sad > 0.5 ? arm(0.9 + 0.2 * g, -0.9) : arm(0.6, -1.9) }));
  at('ruth', { ...rest, look: 0.5, brows: 'worried' });
  cu(S, c, C.bosun, { d: 1.9, side: -0.2, fov: 36, dy: -0.15 });
  finish(S, c, V(2.7, 2, -0.4)); return GR();
});
cut(S_('r7', -0.2), 'r7: here is something about real pirates (the ship)', (W, t, k, c) => {
  const S = deck(W, t);
  cam(S, c, [lerp(30, 24, E(k)), lerp(6, 8, k), lerp(26, 22, k)], [0, 5, 0], 40); glowSun(S, c, 0.3);
  finish(S, c, V(0, 2, 0), 18); return GR();
});
cut(S_('r8', -0.1), 'r8: the pirate articles (page)', (W, t, k, c) => {
  const S = deck(W, t), u = U(W_('r8', 'every', 0), W1('r8', 'vote', 1), t), close = E(U(W_('r8', 'every', 0, -0.5), W_('r8', 'every', 0), t));
  prop('articles', -2.0, DECK + 0.6, 1.6, { u });
  cam(S, c, [-2.0, DECK + 1.25 + 0.08 * close, lerp(lerp(3.3, 3.0, k), 2.4, close)], [-2.0, DECK + 1.25 + 0.12 * close, 1.6], lerp(38, 30, close));
  finish(S, c, V(-2, 2, 1.6)); return OLD({ sepia: 0.35, focus: 1.4, aperture: 0.02 });
});
cut(S_('r9', -0.1), 'r9: they could vote him out', (W, t, k, c) => {
  const S = deck(W, t), gulp = U(W_('r9', 'vote', 0, -0.2), W_('r9', 'vote'), t);
  put('captain', 1.3, 0.6, { ...rest, armL: arm(-0.15, 0.1), armR: arm(0.15, -0.1), brows: 'worried', sweat: gulp > 0 ? 2 : 1, look: 0.55 - 0.5 * gulp, wide: gulp, smile: -0.3 });
  for (const id of ['bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) at(id, { ...cross(id), brows: 'angry', look: -0.6, smile: -0.2 }, -0.15);
  cam(S, c, [lerp(1.6, 1.75, k), DECK + 1.5, 3.1], [2.7, DECK + 1.15, -0.4], 42);
  finish(S, c, V(2.5, 2, 0)); return GR();
});
// Charles Vane, 1718: put off in a little sloop while his crew sail away
const VANE_T = S_('r10', -0.1);
cut(VANE_T, 'r10: Charles Vane, 1718', (W, t, k, c) => {
  const S = deck(W, t, A.day, { merchant: { dx: -14 - SPEED * (t - VANE_T), dz: 24, h: 0.15, sails: 0.85 } });
  show(C.vane, 'vane', -2.5, 1.5, 0.9, { ...cross('vane'), brows: 'angry', smile: -0.7, look: 0.05 });
  const m = S.merchant.group, h = m.localToWorld(V(-2.5, 1.5 + HEAD('vane'), 0.9));
  c.position.copy(h).add(V(0.25, -0.05, lerp(2.2, 1.8, E(k)))); c.up.set(0, 1, 0); c.lookAt(h.clone().add(V(0, -0.12, 0))); c.fov = 34; c.updateProjectionMatrix();
  finish(S, c, null); return OLD();
});
cut(W_('r10', 'they', 0, -0.15), 'r10: they sailed away without him', (W, t, k, c) => {
  const S = deck(W, t, A.day, { merchant: { dx: -14 - SPEED * (t - VANE_T), dz: 24, h: 0.15, sails: 0.85 } });
  const shake = Math.sin(t * 12) * 0.25 * U(W_('r10', 'away', 0, -0.3), W_('r10', 'away'), t);
  show(C.vane, 'vane', -2.5, 1.5, 0.9, { armL: { reach: [-0.27, 0.65] }, armR: arm(2.5 + shake, 0.2), brows: 'angry', shout: 1, mouth: 0.4 + 0.2 * Math.abs(Math.sin(t * 8)), look: -0.5 });
  const m = S.merchant.group, base = m.localToWorld(V(-2.5, 1.5, 0.9));
  const k0 = V(SPEED * t, 3, 0), aim = base.clone().add(V(0, 1.2, 0)).lerp(k0, 0.35);
  c.position.copy(base).add(V(-1.6, 1.9, 3.4)); c.up.set(0, 1, 0); c.lookAt(aim); c.fov = 44; c.updateProjectionMatrix();
  finish(S, c, null); return OLD();
});
cut(S_('r11', -0.15), 'r11: right. that\'s it, then. I call a vote.', (W, t, k, c) => {
  const S = deck(W, t), up = U(W_('r11', 'call', 0, -0.4), W_('r11', 'call', 0, -0.1), t);  // the hand goes up on "I call" (not on "it")
  at('bosun', (g) => ({ brows: 'angry', armL: { reach: [-HIPS.bosun[0], HIPS.bosun[1]] }, armR: up > 0 ? arm(lerp(0.4, 2.85, E(up)), lerp(-0.3, -0.25, up)) : arm(0.5, -1.5), smile: 0.1, look: -0.1 }));
  at('ruth', { ...rest, look: 0.5, smile: 0.4 }); at('captain', { ...rest, look: 0.6, brows: 'worried', sweat: 1 });
  cu(S, c, C.bosun, { d: lerp(2.3, 2.0, k), fov: 38, dy: -0.12, side: -0.3 });
  finish(S, c, V(2.5, 2, -0.4)); return GR();
});

// ===== the vote
cut(S_('v1', -0.15), 'v1: everyone writes a name', (W, t, k, c) => {
  const S = deck(W, t); barrel();
  crewAt(t, Object.fromEntries(CREW.map((id, i) => [id, { ...write(t, i), smile: id === 'captain' ? -0.3 : 0.4, brows: id === 'captain' ? 'angry' : 'neutral', hatOff: id === 'captain' }])));
  WIDE(S, c, k);
  finish(S, c, V(3.3, 2, -0.5), 10); return GR();
});
cut(W_('v1', 'dropped', 0, -0.15), 'v1: dropped into a ballot box', (W, t, k, c) => {
  const S = deck(W, t); barrel(); prop('hat', BARREL[0], DECK + BTOP, BARREL[1], { n: Math.floor(lerp(4, 7, k)) });
  const u = ((t - W_('v1', 'dropped', 0, -0.15)) * 1.3) % 1;
  put('ruth', BARREL[0] + 0.62, BARREL[1] - 0.45, { armL: { reach: [-0.45, 1.02] }, armR: arm(0.1, -0.05), look: -0.45, nod: -0.5, smile: 0.4 });
  prop('scraps', BARREL[0] + 0.12, DECK + BTOP + 0.0, BARREL[1] + 0.05, { u: 0.55 + u * 0.4, n: 1 });
  cam(S, c, [BARREL[0] - 0.2, DECK + 1.35, BARREL[1] + 1.7], [BARREL[0] + 0.25, DECK + 1.0, BARREL[1] - 0.2], 38);
  finish(S, c, V(BARREL[0], 2, BARREL[1]), 5); return GR();
});
cut(S_('v2', -0.1), 'v2: the captain\'s hat (bare head)', (W, t, k, c) => {
  const S = deck(W, t);
  at('captain', { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.7, look: 0.4, blush: 0.6 });
  cu(S, c, C.captain, { d: lerp(1.55, 1.4, k), fov: 34, dy: -0.02 });
  finish(S, c, V(1.45, 2, -0.5)); return GR();
});
cut(S_('v3', -0.1), 'v3: what every pirate was thinking', (W, t, k, c) => {
  const S = deck(W, t); barrel(); prop('hat', BARREL[0], DECK + BTOP, BARREL[1], { n: 7 });
  crewAt(t, Object.fromEntries(CREW.map((id, i) => [id, { ...write(t, i), smile: id === 'captain' ? -0.3 : 0.55, look: i % 2 ? 0.4 : -0.4, brows: id === 'captain' ? 'angry' : 'neutral', hatOff: id === 'captain' }])));
  cam(S, c, [lerp(4.6, 4.2, k), DECK + 1.25, 2.4], [3.5, DECK + 1.15, -0.8], 40);
  finish(S, c, V(3.3, 2, -0.5), 10); return GR();
});
cut(S_('v4', -0.1), 'v4: nobody votes for the kid (sailor)', (W, t, k, c) => {
  const S = deck(W, t); at('sailor2', { ...write(t, 2), smile: 0.75, look: 0.45 }); at('sailor', { ...write(t, 1), smile: 0.4 });
  cu(S, c, C.sailor2, { d: 1.7, fov: 34, dy: -0.1 });
  finish(S, c, V(4.7, 2, -1)); return GR();
});
cut(W_('v4', 'so', 0, -0.1), 'v4: so I\'ll write Finn (Haldor snickers)', (W, t, k, c) => {
  const S = deck(W, t); at('bosun', { ...write(t, 3), happyEyes: 1, smile: 0.9, mouth: 0.15 + 0.1 * Math.abs(Math.sin(t * 14)), mute: true, look: 0.3 });
  cu(S, c, C.bosun, { d: 1.75, fov: 34, dy: -0.12, side: 0.15 });
  finish(S, c, V(2.75, 2, -0.4)); return GR();
});
cut(W_('v4', 'as', 0, -0.1), 'v4: as a joke (Ruth)', (W, t, k, c) => {
  const S = deck(W, t); at('ruth', { ...write(t, 4), smile: 0.8, look: 0.05, nod: 0 });
  cu(S, c, C.ruth, { d: 1.65, fov: 34, dy: -0.08, side: -0.1 });
  finish(S, c, V(2.15, 2, -0.85)); return GR();
});
cut(S_('v5', -0.1), 'v5: and you? (Finn writes)', (W, t, k, c) => {
  const S = deck(W, t); at('finn', { ...write(t, 5), brows: 'worried', smile: 0.1 });
  cu(S, c, C.finn, { d: 1.45, fov: 34, dy: -0.12 });
  finish(S, c, V(3.35, 2, -0.2)); return GR();
});
cut(W_('v5', 'because', 0, -0.4), 'v5: CRANE (his vote)', (W, t, k, c) => {
  const S = deck(W, t); prop('vote', 3.35, DECK + 0.7, 0.4, { u: U(W_('v5', 'because', 0, -0.4), W_('v5', 'because', 0, 0.5), t) });
  cam(S, c, [3.35, DECK + 0.95, lerp(1.35, 1.25, k)], [3.35, DECK + 0.95, 0.4], 34);
  finish(S, c, V(3.35, 2, 0.4)); return GR({ focus: 0.9, aperture: 0.02 });
});
// Haldor reads the votes out of the hat; Crane (bareheaded) and Finn watch
function count(W, t, k, c, wide = false) {
  const S = deck(W, t); barrel();
  const reads = [...B.finns, ...B.cranes], i = reads.filter((q) => t >= q - 0.25).length, n = 7 - i;
  prop('hat', BARREL[0], DECK + BTOP, BARREL[1], { n });
  const last = reads[i - 1] ?? -9, lift = E(U(last - 0.25, last, t)), dig = i < 7 && t > (reads[i] ?? 1e9) - 0.6;
  put('bosun', BARREL[0] + 0.12, BARREL[1] - 0.5, { armL: dig ? { reach: [-0.08, BTOP + 0.35] } : { reach: [-HIPS.bosun[0], HIPS.bosun[1]] }, armR: i ? { reach: [0.35, lerp(1.0, 1.5, lift)], hold: 'scrap' } : arm(0.5, -0.4), look: i ? 0.35 : -0.3, nod: i ? 0.2 : -0.4, brows: 'neutral' });
  const f = B.finns.filter((q) => t >= q).length, cr = B.cranes.filter((q) => t >= q).length;
  put('captain', 1.4, -0.35, { hatOff: true, ...cross('captain'), brows: f >= 3 ? 'shock' : 'angry', wide: f >= 4 ? 1 : 0, smile: cr === 1 ? 0.6 : -0.3 - 0.1 * f, look: 0.4, sweat: f >= 2 ? 1 : 0 });
  put('finn', 3.4, -0.1, { ...rest, brows: 'worried', look: -0.4, smile: -0.2 + 0.0 * f, wide: f >= 5 ? 1 : 0 });
  if (wide) cam(S, c, [2.4, DECK + 1.3, 3.2], [2.4, DECK + 1.05, -0.2], 42);
  else cam(S, c, [lerp(2.35, 2.45, k), DECK + 1.45, 2.45], [2.35, DECK + 1.2, -0.3], 40);
  finish(S, c, V(2.4, 2, 0)); return GR();
}
cut(S_('v6', -1.0), 'v6: Finn. Finn. Finn.', (W, t, k, c) => count(W, t, k, c, true));
cut(W_('v6', 'finn', 2, -0.1), 'v6: Finn. Finn. (closer)', (W, t, k, c) => count(W, t, k, c));
cut(S_('v7', -0.15), 'v7: Crane. And... Crane.', (W, t, k, c) => count(W, t, k, c, true));
cut(S_('v8', -0.1), 'v8: the tally', (W, t, k, c) => {
  const S = deck(W, t), f = Math.min(5, Math.floor((t - W_('v8', 'five', 0, -0.05)) / 0.13) + 1), cc = (t >= W_('v8', 'two', 0) ? 1 : 0) + (t >= W_('v8', 'two', 0, 0.2) ? 1 : 0);
  prop('slate', 4.5, DECK + 0.55, 0.9, { f: t >= W_('v8', 'five', 0, -0.05) ? f : 0, c: cc });
  cam(S, c, [4.5, DECK + 0.92, lerp(2.4, 2.25, k)], [4.5, DECK + 0.92, 0.9], 34);
  finish(S, c, V(4.5, 2, 0.9)); return GR({ focus: 1.4, aperture: 0.02 });
});
cut(S_('v9', -0.1), 'v9: the joke vote (smiles fade)', (W, t, k, c) => {
  const S = deck(W, t), r = E(U(W_('v9', 'when', 0), END('v9'), t));
  crewAt(t, Object.fromEntries(CREW.filter((id) => id !== 'finn').map((id, i) => [id, { ...rest, hatOff: id === 'captain', smile: lerp(0.6, -0.2, r), wide: r, brows: r > 0.5 ? 'shock' : 'neutral', look: (i % 2 ? 0.3 : -0.3) * (1 - r) }])), ['finn']);
  cam(S, c, [lerp(3.0, 3.2, k), DECK + 1.5, 2.8], [3.3, DECK + 1.2, -0.7], 44);
  finish(S, c, V(3.3, 2, -0.6), 10); return GR();
});
cut(S_('v10', -0.1), 'v10: the joke wins (everyone looks at Finn)', (W, t, k, c) => {
  const S = deck(W, t), turn = E(U(S_('v10', -0.1), S_('v10', 0.35), t));
  put('finn', 3.3, 0.6, { ...rest, brows: 'worried', wide: 1, smile: -0.2, look: 0 });
  for (const id of ['captain', 'bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) { const dx = 3.3 - ST[id][0]; at(id, { ...rest, hatOff: id === 'captain', look: Math.sign(dx) * 0.6 * turn, wide: 1, brows: 'shock', smile: -0.1 }); }
  cam(S, c, [3.3, DECK + 0.9, lerp(2.3, 2.1, k)], [3.3, DECK + 1.15, -0.4], 50);
  finish(S, c, V(3.3, 2, 0), 10); return GR();
});
cut(S_('v11', -1.0), 'v11: congratulations... captain (the hat)', (W, t, k, c) => {
  const S = deck(W, t); barrel();
  const tip = U(B.dump - 0.1, B.dump + 0.35, t), go = U(B.plop - 0.6, B.plop - 0.05, t), on = t >= B.plop;
  // Crane lifts the hat off the barrel, tips the votes out, then reaches over and drops it on Finn's head
  const hx = lerp(-0.05, 0.72, E(go)), hy = lerp(BTOP + 0.35, 1.42, E(go));
  put('captain', BARREL[0] - 0.55, BARREL[1] - 0.55, {
    hatOff: true, brows: 'angry', smile: -0.3, look: go > 0.3 ? 0.5 : 0.1,
    ...(tip < 0.3 ? { both: 'hat', votes: tip > 0 ? 3 : 7, armL: { reach: [0.12, 0.86] }, armR: { reach: [0.62, 0.86] } }
      : on ? { armL: arm(-0.1, 0.05), armR: { reach: [0.78, 1.32] } } : { armL: arm(-0.1, 0.05), armR: { reach: [hx, hy], hold: 'hat' } }) });
  if (tip > 0 && tip < 1) prop('scraps', BARREL[0] - 0.2, DECK + 0.1, BARREL[1] - 0.3, { u: tip * 0.9, n: 7 });
  put('finn', BARREL[0] + 0.3, BARREL[1] - 0.25, { ...(on ? FHAT(1) : {}), brows: 'worried', wide: on ? 0 : 1, ...rest, look: -0.4, smile: -0.2, mouth: on ? 0.25 : 0 });
  cam(S, c, [BARREL[0] - 0.05, DECK + 1.3, BARREL[1] + 2.35], [BARREL[0] - 0.05, DECK + 1.15, BARREL[1] - 0.4], 40);
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
});
cut(S_('v12', -0.12), 'v12: wait. me? I\'m the captain?', (W, t, k, c) => {
  const S = deck(W, t), push = E(U(B.pushUp - 0.25, B.pushUp + 0.2, t));
  put('finn', 2.75, 0.4, (g) => ({ ...FHAT(lerp(1, 0.12, push)), brows: 'worried', wide: push, armL: arm(-0.1 - 0.4 * g * push, 0.2), armR: push < 1 ? { reach: [0.22, lerp(1.22, 1.4, push)] } : arm(0.55 + 0.4 * g, -0.6), look: 0, blush: 0.3 }));
  cu(S, c, C.finn, { d: lerp(1.5, 1.35, k), fov: 34, up: 0.04, dy: 0.0 });
  finish(S, c, V(2.75, 2, 0.4)); return GR();
});

// ===== Captain Finn
const onBarrel = (o) => put('finn', BARREL[0], BARREL[1], o, DECK + BTOP);   // Finn up on the barrel, so the crew can see him
cut(S_('k1', -0.15), 'k1: what\'s your first order?', (W, t, k, c) => {
  const S = deck(W, t); barrel();
  onBarrel({ ...FHAT(0.15), ...hips('finn'), smile: 0.35, look: 0.0 });
  at('captain', { hatOff: true, ...cross('captain'), brows: 'angry', look: 0.6 }); at('bosun', { ...rest, look: -0.3 }); at('ruth', { ...rest, look: 0.4, smile: 0.4 });
  at('sailor', { ...rest, look: -0.6 }); at('sailor2', { ...rest, look: -0.6 }); at('sailor3', { ...cross('sailor3'), look: -0.6 });
  cam(S, c, [BARREL[0] + 0.3, DECK + 1.2, lerp(2.4, 2.25, k)], [BARREL[0] + 0.55, DECK + 1.62, -0.3], 54);
  finish(S, c, V(2.8, 2, 0), 10); return GR();
});
cut(S_('k2', -0.15), 'k2: um... cake!', (W, t, k, c) => {
  const S = deck(W, t); barrel();
  const yes = t >= W_('k2', 'cake', 0, -0.05);
  onBarrel((g) => yes ? { ...FHAT(0.15), happyEyes: 1, smile: 0.9, armL: arm(-0.1, 0.05), armR: arm(2.7 + 0.1 * g, -0.1, { point: true }), look: 0 }
    : { ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: { reach: [0.04, HEAD('finn') - 0.25], point: true }, look: 0.35, eyeY: 1, brows: 'worried' });
  cu(S, c, C.finn, { d: 1.6, fov: 34, up: -0.15, dy: 0.0 });
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
});
cut(S_('k3', -0.1), 'k3: the crew went wild (Ruth brings the cake)', (W, t, k, c) => {
  const S = deck(W, t), rx = lerp(5.8, 3.9, E(U(S_('k3', 0.2), S_('k3', 2.4), t)));
  for (const [i, id] of ['bosun', 'sailor', 'sailor2', 'sailor3'].entries()) at(id, cheer(t, i * 1.3));
  at('captain', { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.4, look: 0.5 });
  put('ruth', rx, 0.35, { both: 'cake', cakeW: 0.4, smile: 0.75, armL: { reach: [-0.24, 0.58] }, armR: { reach: [0.24, 0.58] }, look: -0.3, bob: 0.015 * Math.abs(Math.sin(t * 9)) });
  WIDE(S, c, k, 48);
  finish(S, c, V(3.3, 2, -0.5), 10); return GR();
});
cut(W_('k3', 'because', 0, -0.1), 'k3: real pirates almost never had cake', (W, t, k, c) => {
  const S = deck(W, t);
  put('ruth', 3.9, 0.35, { both: 'cake', cakeW: 0.4, smile: 0.75, armL: { reach: [-0.24, 0.58] }, armR: { reach: [0.24, 0.58] }, look: -0.45 });
  at('bosun', { ...rest, happyEyes: 1, smile: 0.7, mouth: 0.35, look: 0.5, armL: arm(-0.5, 1.6), armR: arm(0.5, -1.6) });
  cam(S, c, [3.3, DECK + 1.4, 2.4], [3.3, DECK + 1.05, -0.1], 38);
  finish(S, c, V(3.3, 2, 0)); return GR();
});
// Haldor and the hardtack, at the barrel
function hardtack(W, t, k, c, close) {
  const S = deck(W, t); barrel();
  const knock = B.knocks.reduce((a, b) => { const u = (t - b + 0.18) / 0.3; return u > 0 && u < 1 ? u : a; }, -1);
  const y = knock >= 0 ? BTOP + 0.06 + 0.3 * Math.abs(Math.cos(knock * PI)) : BTOP + 0.5, bugs = t >= B.bugs ? 6 : 0;
  put('bosun', BARREL[0] - 0.55, BARREL[1] - 0.35, { armL: { reach: [-HIPS.bosun[0], HIPS.bosun[1]] }, armR: { reach: [0.55, y], hold: 'biscuit' }, bugs, t: t - B.bugs,
    brows: bugs ? 'shock' : 'angry', smile: bugs ? -0.7 : -0.3, look: bugs ? 0.4 : 0.3, wide: bugs ? 1 : 0 });
  if (close) cam(S, c, [BARREL[0] - 0.25, DECK + 1.3, BARREL[1] + 1.55], [BARREL[0] - 0.2, DECK + 1.1, BARREL[1] - 0.3], 32);
  else cam(S, c, [BARREL[0] - 0.4, DECK + 1.35, BARREL[1] + 2.0], [BARREL[0] - 0.3, DECK + 1.0, BARREL[1] - 0.3], 38);
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
}
cut(S_('k4', -0.1), 'k4: they ate hardtack', (W, t, k, c) => hardtack(W, t, k, c, false));
cut(W_('k4', 'to', 1, -0.15), 'k4: to knock the bugs out', (W, t, k, c) => hardtack(W, t, k, c, true));
cut(S_('k5', -1.0), 'k5: order number two — nobody scrubs the deck', (W, t, k, c) => {
  const S = deck(W, t); barrel();
  onBarrel((g) => ({ ...FHAT(0.15), smile: 0.6, armL: arm(-0.1, 0.05), armR: arm(1.9 + 0.3 * g, -0.3, { point: true }), look: 0.3 }));
  const th = U(B.throwBrush - 0.35, B.throwBrush, t);
  put('bosun', BARREL[0] + 1.0, BARREL[1] + 0.45, { happyEyes: th > 0, smile: 0.8, armL: arm(-0.1, 0.05), armR: th <= 0 ? arm(0.45, -0.3, { hold: 'brush' }) : th < 1 ? arm(lerp(0.4, 3.0, th), -0.4, { hold: 'brush' }) : arm(2.7, -0.2), look: -0.4 });
  if (t > B.throwBrush) { const u = (t - B.throwBrush) / (B.brushSplash - B.throwBrush); if (u < 1) prop('brush', BARREL[0] + 1.3 + 1.2 * u, DECK + 1.8 + 2.0 * u - 5.4 * u * u, BARREL[1] + 0.6 + 3.2 * u, { r: u * 12 }); }
  cam(S, c, [BARREL[0] + 0.7, DECK + 1.2, BARREL[1] + 3.0], [BARREL[0] + 0.6, DECK + 1.3, BARREL[1]], 44);
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
});
cut(END('k5', 0.25), 'k5: the brush goes overboard (splash)', (W, t, k, c) => {
  const S = deck(W, t), u = (t - B.brushSplash) / 1.1, sp = SPL[0];
  const x = SPEED * B.brushSplash + BARREL[0] + 2.5, z = widthAt(BARREL[0] + 2.5, 3.0) + 1.2;
  if (u > 0 && u < 1) { sp.group.visible = true; sp.group.position.set(x, 0, z); sp._o = { u, s: 1.0 }; }
  c.position.set(x - 0.9, 0.95, z + 3.3); c.up.set(0, 1, 0); c.lookAt(x, 0.55, z - 0.5); c.fov = 40; c.updateProjectionMatrix();
  finish(S, c, null); return GR();
});
cut(S_('k6', -0.5), 'k6: order number three... everybody sings!', (W, t, k, c) => {
  const S = deck(W, t); barrel(); const sing = t >= W_('k6', 'sings', 0, -0.1);
  onBarrel((g) => ({ ...FHAT(0.15), smile: 0.8, look: 0, armL: sing ? arm(-2.2, 0.3) : arm(-0.1, 0.05), armR: sing ? arm(2.2, -0.3) : arm(1.0 + 0.4 * g, -0.6), happyEyes: sing }));
  cu(S, c, C.finn, { d: lerp(1.9, 1.65, k), fov: 36, dy: -0.1 });
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
});
cut(S_('k7', -0.1), 'k7: Haldor — finally!', (W, t, k, c) => {
  const S = deck(W, t); at('bosun', { ...cheer(t), mouth: undefined, smile: 0.9 });
  cu(S, c, C.bosun, { d: 2.0, fov: 38, dy: -0.15 });
  finish(S, c, V(2.75, 2, -0.4)); return GR();
});
// the party: a fiddle, a jig, and Crane pretending not to tap his foot
function party(W, t, c, view, k) {
  const S = deck(W, t);
  const fid = (t2) => ({ armL: arm(1.0, 1.75, { hold: 'fiddle' }), armR: arm(0.95 + 0.25 * Math.sin(t2 * 9), 0.85, { hold: 'bow' }), bowA: -1.95 + 0.25 * Math.sin(t2 * 9), tilt: 0.22, happyEyes: 1, smile: 0.8, legR: [0.06 + 0.06 * Math.max(0, Math.sin(t2 * 12)), -0.12 * Math.max(0, Math.sin(t2 * 12))] });
  const tap = Math.max(0, Math.sin(t * 2 * PI * 1.9));
  put('sailor3', 5.0, -1.1, fid(t));
  put('bosun', 2.6, -0.1, dance(t, 0)); put('finn', 3.45, 0.35, dance(t, 1.6, FHAT(0.15))); put('sailor', 4.1, -0.5, dance(t, 3.1));
  put('ruth', 1.9, -0.8, { armL: arm(-0.95, -0.42 + 0.14 * Math.max(0, Math.sin(t * 12))), armR: arm(0.95, 0.42 - 0.14 * Math.max(0, Math.sin(t * 12))), happyEyes: 1, smile: 0.85 });
  put('sailor2', 4.55, 0.55, dance(t, 4.4));
  put('captain', 1.2, 0.3, { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.3, look: 0.5, legR: [0.06 + 0.08 * tap, -0.15 * tap] });
  if (view === 'wide') WIDE(S, c, k, 48);
  else if (view === 'fiddle') cam(S, c, [5.0, DECK + 1.35, -1.1 + 1.9], [5.0, DECK + 1.2, -1.1], 34);
  else if (view === 'feet') cam(S, c, [1.25, DECK + 0.45, 1.5], [1.2, DECK + 0.4, 0.3], 38);
  else cam(S, c, [1.3, DECK + 1.5, 2.0], [1.2, DECK + 1.25, 0.3], 34);
  finish(S, c, V(3, 2, 0), 10); return GR();
}
cut(B.party, 'k8: the party (wide)', (W, t, k, c) => party(W, t, c, 'wide', k));
cut(S_('k8', -0.1), 'k8: the ship\'s musicians', (W, t, k, c) => party(W, t, c, 'fiddle', k));
cut(W_('k8', 'the', 1, -0.15), 'k8: the other six days — Crane\'s foot', (W, t, k, c) => party(W, t, c, 'feet', k));
cut(W_('k8', 'they', 0, -0.15), 'k8: they played (Crane pretends not to enjoy it)', (W, t, k, c) => party(W, t, c, 'crane', k));
cut(END('k8', 0.2), 'k9: day one. perfect. (golden)', (W, t, k, c) => {
  const S = deck(W, t, A.golden);
  for (const [i, id] of ['bosun', 'finn', 'sailor', 'sailor2', 'ruth'].entries()) put(id, 1.8 + i * 0.7, -0.3 - 0.2 * (i % 2), dance(t, i * 1.4, id === 'finn' ? FHAT(0.15) : {}), DECK);
  cam(S, c, [lerp(14, 11, E(k)), lerp(3.2, 4.2, k), lerp(16, 13, k)], [2.5, 3.2, 0], 40); glowSun(S, c, 0.6);
  finish(S, c, V(2, 2, 0), 14); return GOLDG();
});

// ===== everybody swims
cut(S_('d1', -1.3), 'd1: day two (frosting everywhere)', (W, t, k, c) => {
  const S = deck(W, t); P3.smears.visible = true; barrel(); prop('cake', BARREL[0], DECK + BTOP, BARREL[1], { eaten: 1 });
  cam(S, c, [lerp(0.6, 1.0, k), DECK + 0.55, 2.8], [2.6, DECK + 0.05, 0.6], 40);
  finish(S, c, V(2, 2, 0.8)); return GR();
});
cut(W_('d1', 'and', 0, -0.3), 'd1: Haldor slips on the cake', (W, t, k, c) => {
  const S = deck(W, t); P3.smears.visible = true;
  const s = U(B.slip, B.thud, t), x = lerp(1.3, 2.9, U(W_('d1', 'and', 0, -0.3), B.slip, t)) + 0.35 * E(s);
  const o = s <= 0 ? walk((t - W_('d1', 'and')) * 6.5, { dir: 1, smile: 0.3, look: 0 })
    : { spin: lerp(0, 1.45, E(s)), lift: 0.35 * Math.sin(PI * Math.min(1, s * 1.15)) - 0.12 * E(s), legL: [lerp(0, 1.1, s), 0], legR: [lerp(0, 0.6, s), -0.3], armL: arm(-2.4, 0.3), armR: arm(2.4, -0.3), brows: 'shock', mouth: 0.7, round: 1, wide: 1 };
  put('bosun', x, 1.0, o);  // feet fly forward, he lands on his back
  cam(S, c, [lerp(1.9, 2.1, k), DECK + 0.95, 2.7], [2.6, DECK + 0.85, 0.8], 52);  // inside the rail; he falls back into frame
  finish(S, c, V(2.3, 2, 1)); return GR();
});
cut(S_('d2', -2.4), 'd2: hot and sticky', (W, t, k, c) => {
  const S = deck(W, t, A.noon); P3.smears.visible = true; barrel();
  onBarrel((g) => ({ ...FHAT(0.15), sweat: 2, brows: t < S_('d2') ? 'tired' : 'neutral', smile: t < S_('d2') ? -0.2 : 0.8, armL: arm(-0.1, 0.05), armR: t < S_('d2') ? arm(0.1, -0.05) : arm(2.6, -0.1, { point: true }), look: 0 }));
  for (const id of ['bosun', 'ruth', 'sailor', 'sailor3']) at(id, { ...rest, brows: 'tired', sweat: 2, smile: -0.2, look: 0.2 });
  cam(S, c, [BARREL[0] + 0.5, DECK + 1.2, lerp(2.4, 2.25, k)], [BARREL[0] + 0.5, DECK + 1.62, -0.3], 54);
  finish(S, c, V(2.8, 2, 0), 10); return GR();
});
cut(S_('d2', -0.1), 'd2: everybody goes swimming!', (W, t, k, c) => {
  const S = deck(W, t, A.noon); barrel();
  onBarrel((g) => ({ ...FHAT(0.15), smile: 0.9, happyEyes: 1, armL: arm(-2.2, 0.2), armR: arm(2.2, -0.2), look: 0 }));
  cu(S, c, C.finn, { d: 1.8, fov: 36, dy: -0.15 });
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return GR();
});
// the cannonballs: off the starboard rail one after another (ship space in the air, world space once in the water)
const JX = [0.9, 1.7, 2.5, 3.5, 4.3];
const railZ = (x) => widthAt(x, 2.95) - 0.08;
const landT = (i) => B.jumps[i] + 0.55;
const swimAt = (i) => [SPEED * landT(i) + JX[i], railZ(JX[i]) + 1.7];       // where jumper i is in the water (world)
function jumpers(S, t) {
  JUMPERS.forEach((id, i) => {
    const tj = B.jumps[i], u = (t - tj) / 0.55, z0 = railZ(JX[i]);
    if (u < 0) { put(id, JX[i], z0, { ...(id === 'finn' ? FHAT(0.15) : {}), ...rest, smile: 0.7, look: 0.1, bob: -0.04 * Math.max(0, Math.sin((t - tj) * 9)) }, 2.95); return; }
    if (u < 1) { put(id, JX[i], z0 + 1.7 * u, { ...(id === 'bosun' ? frog : star), ...(id === 'finn' ? FHAT(0.15) : {}), spin: (id === 'bosun' ? 0 : 0.3) * u }, 2.95 + 1.0 * 4 * u * (1 - u) * 0.5 + (WATERLINE - WY[id] - 2.95) * u * u); return; }
    const [wx, wz] = swimAt(i); show(SW[id], id, wx, -WY[id] + 0.05 * Math.sin(t * 2.1 + i), wz, swim(t, i, { waterY: WY[id], smile: 0.9, mouth: 0.3, happyEyes: 1, ...(id === 'finn' ? FHAT(0.15) : {}) }));
  });
  B.jumps.forEach((tj, i) => { const u = (t - landT(i)) / 1.1; if (u > 0 && u < 1) { const [wx, wz] = swimAt(i), s = SPL[i]; s.group.visible = true; s.group.position.set(wx, 0, wz + 0.1); s._o = { u, s: JUMPERS[i] === 'bosun' ? 1.3 : 0.9 }; } });
}
cut(END('d2', 0.15), 'd3: cannonballs off the side', (W, t, k, c) => {
  const S = deck(W, t, A.noon); jumpers(S, t);
  cam(S, c, [2.6, 1.9, 13.5], [2.6, 2.3, 3.5], 38);
  finish(S, c, null); return GR();
});
cut(S_('d3', -0.1), 'd3: everybody (in the water)', (W, t, k, c) => {
  const S = deck(W, t, A.noon); jumpers(S, t);
  const [x0, z0] = swimAt(2);
  c.position.set(x0 + 0.5, 1.1, z0 + 4.2); c.up.set(0, 1, 0); c.lookAt(x0 - 0.2, 0.5, z0 - 2); c.fov = 42; c.updateProjectionMatrix();
  finish(S, c, null); return GR();
});
cut(W_('d3', 'even', 0, -0.15), 'd3: even the helmsman', (W, t, k, c) => {
  const S = deck(W, t, A.noon); const go = U(B.helm - 0.15, B.helm + 0.5, t);
  if (go < 1) put('sailor2', HELM[0] + 0.15, HELM[1] + 2.2 * E(go), { ...(go > 0 ? star : { armL: arm(-0.1, 0.05), armR: { reach: [0.36, 1.02] } }), smile: 0.6, look: go > 0 ? 0 : -0.5 + 0.5 * U(W_('d3', 'steering', 0), B.helm - 0.2, t) }, QDECK + 1.4 * Math.sin(PI * go));
  cam(S, c, [QX + 1.2, QDECK + 1.4, 3.0], [HELM[0], QDECK + 1.1, 0.4], 40);
  finish(S, c, V(QX - 2, 4, 0.5)); return GR();
});
cut(END('d3', 0.4), 'd4: the ship sails on without them', (W, t, k, c) => {
  const S = deck(W, t, A.noon); jumpers(S, t);
  const worry = U(S_('d4', -0.6), S_('d4', -0.1), t);
  JUMPERS.forEach((id, i) => { const sw = SW[id]; if (sw.group.visible) sw._o = swim(t, i, { waterY: WY[id], smile: lerp(0.9, -0.4, worry), mouth: worry > 0.5 ? 0.4 : 0.3, happyEyes: worry < 0.5, brows: worry > 0.5 ? 'worried' : 'neutral', wide: worry, ...(id === 'finn' ? FHAT(0.15) : {}) }); });
  const [x0, z0] = swimAt(1);
  c.position.set(x0 + 2.5, 0.9, z0 + 3.6); c.up.set(0, 1, 0); c.lookAt(x0 - 4, 1.6, z0 - 4); c.fov = 44; c.updateProjectionMatrix();
  finish(S, c, null); return GR();
});
// Crane alone at the stern rail; the rope runs from his fists to the swimmers
const STERN = [-14.0, 2.3];   // Crane at the starboard quarter rail
function ropeTo(S, from, to, sag = 0.6) {
  const a = from, b = to, m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - sag;
  const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(m, 0.5).add(V(0, -sag * 0.25, 0)), m, m.clone().lerp(b, 0.5), b]);
  ROPE.geometry.dispose(); ROPE.geometry = new THREE.TubeGeometry(curve, 40, 0.022, 6, false); ROPE.visible = true;
}
cut(S_('d4', -0.1), 'd4: grab the rope, you fools!', (W, t, k, c) => {
  const S = deck(W, t, A.noon); jumpers(S, t);
  const th = U(B.rope - 0.3, B.rope + 0.1, t);
  put('captain', STERN[0] + 0.4, STERN[1], (g) => ({ hatOff: true, brows: 'angry', shout: 1, look: -0.3, armL: th < 1 ? arm(-0.4, 0.4) : arm(-1.2, 0.3), armR: th < 1 ? arm(lerp(0.6, 2.6, th), -0.3) : arm(1.6, -0.2) }), QDECK);
  cam(S, c, [STERN[0] + 2.2, QDECK + 1.45, 1.2], [STERN[0] + 0.5, QDECK + 1.3, STERN[1]], 40);
  finish(S, c, V(STERN[0], 4, STERN[1]), 8, () => {
    if (t < B.rope) return; const u = E(U(B.rope, B.rope + 0.8, t)), hand = C.captain.pt(C.captain.S.arms.R.h);
    const [wx, wz] = swimAt(0), end = hand.clone().lerp(V(wx, 0.2, wz), u); ropeTo(S, hand, end, 0.4 + 0.8 * u);
  }); return GR();
});
cut(S_('d5', -0.1), 'd5: Crane hauls them back aboard', (W, t, k, c) => {
  // at the waist, from the water: Crane hauls hand over hand at the rail, the crew towed in along the hull
  const S = deck(W, t, A.noon), pull = Math.sin(t * 5), rz = railZ(4.4), tow = E(U(S_('d5', -0.1), END('d5'), t));
  put('captain', 4.4, rz - 0.35, { hatOff: true, brows: 'angry', smile: -0.4, look: 0, armL: { reach: [-0.13, 1.18 + 0.12 * pull] }, armR: { reach: [0.13, 1.18 - 0.12 * pull] } });
  JUMPERS.forEach((id, i) => { const p = L2W(S, V(4.4 + (i - 2) * 0.62, WATERLINE, rz + lerp(2.6, 1.1, tow) + (i % 2) * 0.35));
    show(SW[id], id, p.x, -WY[id] + 0.04 * Math.sin(t * 2 + i), p.z, { waterY: WY[id], armL: arm(-2.55, 0.3), armR: arm(2.55, -0.3), brows: 'worried', smile: 0.1, ...(id === 'finn' ? FHAT(0.15) : {}) }); });
  cam(S, c, [4.8, 3.0, rz + 6.8], [4.4, 1.75, rz + 0.8], 44);
  finish(S, c, V(4.4, 2, rz), 8, () => { const hand = C.captain.pt(C.captain.S.arms.L.h), sw = SW.sailor; ropeTo(S, hand, sw.pt(sw.S.arms.R.h), 0.15); });
  return GR();
});
cut(W_('d5', 'he', 0, -0.2), 'd5: he didn\'t say a word (dripping crew)', (W, t, k, c) => {
  const S = deck(W, t, A.noon);
  for (const id of ['bosun', 'ruth', 'sailor', 'sailor3', 'sailor2']) at(id, { ...rest, brows: 'worried', smile: -0.3, fly: 1, sweat: 2, look: -0.4 }, 0.1);
  put('finn', 3.2, 0.45, { ...FHAT(0.3), ...rest, brows: 'worried', blush: 0.6, fly: 1, sweat: 2, smile: -0.2, look: -0.6 });
  put('captain', 2.05, 1.0, { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.5, look: 0.55, mouth: 0 });
  WIDE(S, c, k, 46);
  finish(S, c, V(3, 2, 0), 10); return GR();
});

// ===== lost
cut(S_('l1', -0.1), 'l1: day three — Finn at the wheel', (W, t, k, c) => {
  const S = deck(W, t); const look = t >= W_('l1', 'so', 0);
  put('finn', HELM[0] + 0.1, HELM[1] + 0.12, look ? { ...FHAT(0.15), both: 'map', mapRot: PI, armL: { reach: [-0.22, 0.66] }, armR: { reach: [0.22, 0.66] }, nod: -0.4, brows: 'neutral', smile: 0.3 }
    : { ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: { reach: [0.32, 0.85] }, smile: 0.7, look: 0.3 }, QDECK);
  cam(S, c, [lerp(QX - 0.5, QX - 0.8, k), QDECK + 1.3, 3.0], [HELM[0] + 0.2, QDECK + 0.95, HELM[1]], 42);
  finish(S, c, V(QX - 2, 4, 0.5)); return GR();
});
cut(S_('l2', -0.12), 'l2: the island is up here', (W, t, k, c) => {
  const S = deck(W, t); const up = t >= W_('l2', 'so', 0, -0.05);
  put('finn', HELM[0] + 0.1, HELM[1] + 0.12, (g) => up ? { ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: arm(3.0, 0.0, { point: true }), smile: 0.9, look: 0.1, nod: 0.5 }
    : { ...FHAT(0.15), both: 'map', mapRot: PI, armL: { reach: [-0.2, 0.6] }, armR: { reach: [0.2, 0.6] }, nod: -0.2, smile: 0.5 }, QDECK);
  cu(S, c, C.finn, { d: 1.45, fov: 36, dy: up ? 0.05 : -0.2, up: up ? -0.05 : -0.1 });
  finish(S, c, V(QX - 2, 4, 0.5)); return GR();
});
cut(S_('l3', -0.1), 'l3: you sailed up, and up, for a whole day', (W, t, k, c) => {
  const a = k < 0.5 ? mixA(A.day, A.golden, k * 2) : mixA(A.golden, A.sunset, (k - 0.5) * 2);
  const S = deck(W, t, a, { tint: [1, lerp(1, 0.8, k), lerp(1, 0.68, k)] });
  put('finn', HELM[0] + 0.1, HELM[1] + 0.12, { ...FHAT(0.15), armL: { reach: [-0.3, 0.85] }, armR: arm(0.1, -0.05), smile: lerp(0.7, -0.1, k), brows: k > 0.6 ? 'worried' : 'neutral', look: 0.3 }, QDECK);
  cam(S, c, [-26, 9, 24], [-6, 4, 0], 40); glowSun(S, c, 0.3 + 0.3 * k);
  finish(S, c, V(-6, 3, 0), 18); return GR({ exposure: lerp(1.06, 1.02, k), bloom: lerp(0.12, 0.3, k), thresh: lerp(1.2, 0.95, k) });
});
cut(S_('l4', -0.1), 'l4: captain... are we lost?', (W, t, k, c) => {
  const S = deck(W, t, A.sunset);
  put('bosun', HELM[0] + 1.25, HELM[1] - 0.35, (g) => ({ brows: 'worried', smile: -0.3, armL: { reach: [-0.15, 0.6] }, armR: { reach: [0.15, 0.55] }, look: -0.55 }), QDECK);
  put('finn', HELM[0] + 0.1, HELM[1] + 0.12, { ...FHAT(0.15), armL: { reach: [-0.3, 0.85] }, armR: arm(0.1, -0.05), smile: -0.1, brows: 'worried', look: 0.5 }, QDECK);
  cu(S, c, C.bosun, { d: 1.9, fov: 36, dy: -0.12, side: 0.3 });
  finish(S, c, V(QX - 1.5, 4, 0.5)); return SUNG();
});
cut(S_('l5', -0.12), 'l5: a little bit... okay, a lot', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), lot = t >= W_('l5', 'okay', 0, -0.1);  // the shrug, then the wince
  put('finn', HELM[0] + 0.1, HELM[1] + 0.12, { ...FHAT(0.15), armL: arm(-0.55, 1.5), armR: arm(0.55, -1.5), smile: lot ? -0.25 : 0.35, brows: 'worried', blush: 0.7, sweat: lot ? 1 : 0, look: 0.15, headY: -0.02 }, QDECK);
  cu(S, c, C.finn, { d: 1.35, fov: 34, dy: -0.05 });
  finish(S, c, V(QX - 2, 4, 0.5)); return SUNG();
});
cut(S_('l6', -0.1), 'l6: and the cake?', (W, t, k, c) => {
  const S = deck(W, t, A.sunset); barrel(); prop('cake', BARREL[0], DECK + BTOP, BARREL[1], { eaten: 1 });
  cam(S, c, [BARREL[0], DECK + BTOP + 0.35, BARREL[1] + lerp(1.2, 1.0, k)], [BARREL[0], DECK + BTOP + 0.05, BARREL[1]], 34);
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return SUNG({ focus: 1.1, aperture: 0.02 });
});
cut(B.growl - 0.15, 'l6: all the food (Haldor\'s stomach)', (W, t, k, c) => {
  const S = deck(W, t, A.sunset); const gr = U(B.growl, B.growl + 0.8, t), sh = Math.sin(t * 40) * 0.01 * (gr > 0 && gr < 1 ? 1 : 0);
  at('bosun', { armL: { reach: [-0.15, 0.6 + sh] }, armR: { reach: [0.15, 0.55 - sh] }, brows: 'worried', smile: -0.5, wide: gr > 0 ? 1 : 0, look: gr > 0 ? 0.3 : 0, nod: gr > 0 ? -0.5 : 0 });
  cu(S, c, C.bosun, { d: 2.0, fov: 38, dy: -0.3 });
  finish(S, c, V(2.75, 2, -0.4)); return SUNG();
});
cut(W_('l6', 'now', 0, -0.15), 'l6: hungry, sticky, lost, and looking at you', (W, t, k, c) => {
  const S = deck(W, t, A.sunset); const lk = E(U(W_('l6', 'looking', 0, -0.2), W_('l6', 'looking', 0, 0.3), t));
  for (const id of ['captain', 'bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) at(id, { ...(id === 'captain' ? { hatOff: true, ...cross('captain') } : rest), brows: id === 'captain' ? 'neutral' : 'tired', smile: -0.4, look: lerp(0.4 * Math.sign(3.3 - ST[id][0]), 0, lk) }, 0.2);
  cam(S, c, [3.3, DECK + 1.0, lerp(3.4, 2.8, E(k))], [3.3, DECK + 1.3, -0.5], 46);
  finish(S, c, V(3.3, 2, -0.4), 10); return SUNG();
});

// ===== the last vote: Crane fishing off the starboard rail at sunset, Finn comes to him
// (his barrel sits between the gun at x 3 and the crates at x 6; his card stands on the barrel's camera side so the
// barrel never cuts through his legs)
function CR2(o) { return show(C.crane2, 'captain', FISH[0], DECK, FISH[1], o); }
const sitFish = (o = {}) => ({ view: 'side', dir: -1, hatOff: true, armR: arm(1.5, 0.35, { hold: 'rod' }), rodA: 2.15, rodLen: 1.1, armL: arm(1.15, 0.55), ...o });
const FSPOT = [3.9, 1.85];   // where Finn stands by him
const SUN = (extra = {}) => GOLDG({ bloom: 0.3, exposure: 1.15, ...extra });
cut(S_('e1', -0.1), 'e1: the hardest thing a captain has to do', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), wk = U(S_('e1', -0.1), END('e1', 1.4), t), cp = [6.0, DECK + 1.4, 0.3];
  CR2(sitFish({ smile: -0.1, brows: 'neutral', look: 0 }));
  put('finn', lerp(2.5, FSPOT[0], wk), lerp(0.1, FSPOT[1], wk), walk(t * 5.5, { ...FHAT(0.15), dir: -1, brows: 'worried', smile: -0.2 }));
  cam(S, c, cp, [4.2, DECK + 1.0, 2.2], 46); glowSun(S, c, 0.55);
  finish(S, c, V(4.2, 2, 2), 8); return SUN();
});
cut(END('e1', 1.4), 'e2: Captain Crane? I need your help. I don\'t know where we are.', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), cp = [4.7, DECK + 1.3, 0.0];
  CR2(sitFish({ look: 0 }));
  put('finn', FSPOT[0], FSPOT[1], (g) => ({ ...FHAT(0.15), brows: 'worried', smile: -0.1, armL: arm(-0.3, 0.6), armR: arm(0.3, -0.6), look: 0.4 }));
  cam(S, c, cp, [4.25, DECK + 1.3, 2.4], 44); glowSun(S, c, 0.45);
  finish(S, c, V(4.2, 2, 2.2), 6); return SUN();
});
cut(S_('e3', -0.12), 'e3: I\'m not the captain anymore, lad', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), cp = [FISH[0] + 1.05, DECK + 1.5, FISH[1] - 1.25];
  CR2(sitFish({ look: 0, brows: 'tired', smile: -0.15 }));
  const p = C.crane2.group.position;
  cam(S, c, cp, [p.x - 0.05, DECK + 1.42, p.z], 34); glowSun(S, c, 0.45);
  finish(S, c, V(FISH[0], 2, FISH[1]), 6); return SUN();
});
cut(S_('e4', -0.12), 'e4: you are to me', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), cp = [FSPOT[0] + 0.45, DECK + 1.02, FSPOT[1] - 1.45];
  CR2(sitFish({ look: 0 }));
  put('finn', FSPOT[0], FSPOT[1], (g) => ({ ...FHAT(0.15), brows: 'worried', smile: 0.25, armL: arm(-0.1, 0.05), armR: arm(0.5 + 0.3 * g, -0.9), look: 0.45 }));
  cam(S, c, cp, [FSPOT[0] + 0.1, DECK + 0.98, FSPOT[1]], 34); glowSun(S, c, 0.4);
  finish(S, c, V(FSPOT[0], 2, FSPOT[1]), 6); return SUN();
});
cut(S_('e5', -1.6), 'e5: you had the map upside down', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), rot = lerp(PI, 0, E(U(B.mapTurn[0], B.mapTurn[1], t))), cp = [5.0, DECK + 1.2, 0.2];
  CR2({ hatOff: true, both: 'map', mapRot: rot, armL: { reach: [-0.22, 0.92] }, armR: { reach: [0.22, 0.92] }, smile: 0.3, look: -0.3, nod: -0.3 });
  put('finn', FSPOT[0], FSPOT[1], { ...FHAT(0.15), ...rest, brows: 'worried', blush: t > S_('e5', 0.5) ? 0.8 : 0.2, smile: t > S_('e5', 0.5) ? 0.4 : 0, look: 0.5 });
  cam(S, c, cp, [4.25, DECK + 1.1, 2.3], 40); glowSun(S, c, 0.45);
  finish(S, c, V(4.2, 2, 2.2), 6); return SUN();
});
cut(S_('e6', -0.1), 'e6: Crane caught fish for the whole crew', (W, t, k, c) => {
  const S = deck(W, t, A.sunset), reel = U(S_('e6', 0.3), S_('e6', 1.4), t), cp = [6.0, DECK + 1.3, 1.1];
  CR2(sitFish({ rodA: lerp(2.2, 2.75, E(reel)), smile: 0.5, look: 0, armL: arm(1.2 + 0.15 * Math.sin(t * 12) * (reel < 1 ? 1 : 0), 0.6) }));
  cam(S, c, cp, [4.3, DECK + 1.4, 3.1], 40); glowSun(S, c, 0.5);
  finish(S, c, V(FISH[0], 2, FISH[1]), 6); return SUN();
});
cut(W_('e6', 'for', 0, 0.1), 'e6: fish supper', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK });
  at('captain', { hatOff: true, both: 'plate', armL: { reach: [-0.22, 0.78] }, armR: { reach: [0.22, 0.78] }, smile: 0.4, look: 0.4 });
  for (const [i, id] of ['bosun', 'ruth', 'sailor', 'sailor2', 'sailor3'].entries()) at(id, { both: 'plate', armL: { reach: [-0.2, 0.72] }, armR: { reach: [0.2, 0.72] }, happyEyes: 1, smile: 0.8, mouth: 0.15 + 0.15 * Math.abs(Math.sin(t * 6 + i)), look: (i % 2 ? 0.3 : -0.3) });
  at('finn', { ...FHAT(0.15), both: 'plate', armL: { reach: [-0.18, 0.55] }, armR: { reach: [0.18, 0.55] }, smile: 0.6, look: -0.4 });
  WIDE(S, c, k, 46);
  finish(S, c, V(3.3, 2, -0.5), 10); return SUNG();
});
cut(W_('e6', 'and', 1, -0.1), 'e6: one last vote', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); barrel();
  onBarrel({ ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: arm(2.3, 0.2), brows: 'worried', smile: 0.1, look: 0 });
  for (const id of ['captain', 'bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) at(id, { ...(id === 'captain' ? { hatOff: true } : {}), ...rest, look: Math.sign(BARREL[0] - ST[id][0]) * 0.5 });
  cam(S, c, [BARREL[0] + 0.3, DECK + 1.2, lerp(2.4, 2.25, k)], [BARREL[0] + 0.55, DECK + 1.62, -0.3], 54);
  finish(S, c, V(2.8, 2, 0), 10); return SUNG();
});
cut(S_('e7', -0.12), 'e7: who wants Captain Crane back?', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); barrel();
  onBarrel((g) => ({ ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: t > W_('e7', 'hands', 0, -0.1) ? arm(2.85, 0.1) : arm(1.2 + 0.4 * g, -0.6), smile: 0.3, look: 0 }));
  cu(S, c, C.finn, { d: 1.8, fov: 36, dy: -0.12, up: -0.1 });
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return SUNG();
});
cut(S_('e8', -0.12), 'e8: every hand went up', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); barrel();
  const up = E(U(B.hands, B.hands + 0.35, t));
  onBarrel({ ...FHAT(0.15), armL: arm(-0.1, 0.05), armR: arm(2.85, 0.1), smile: 0.6, look: 0 });
  for (const [i, id] of ['bosun', 'ruth', 'sailor', 'sailor2', 'sailor3'].entries()) at(id, { armL: arm(-0.1, 0.05), armR: arm(lerp(0.1, 2.6, up), lerp(-0.05, 0.25, up)), smile: 0.7, look: 0.2 * (i % 2 ? 1 : -1) });
  at('captain', { hatOff: true, ...rest, brows: 'shock', wide: up, smile: 0.2, look: 0.3 });
  cam(S, c, [BARREL[0] + 0.6, DECK + 1.3, 2.4], [BARREL[0] + 0.75, DECK + 1.6, -0.4], 56);
  finish(S, c, V(3, 2, 0), 10); return SUNG();
});
cut(S_('e9', -0.12), 'e9: and everyone who still wants me as captain... hands up?', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); barrel();
  onBarrel({ ...FHAT(0.25), armL: arm(-0.1, 0.05), armR: arm(1.9, 0.6), smile: 0.0, brows: 'worried', look: 0 });
  cu(S, c, C.finn, { d: 1.6, fov: 34, dy: -0.08, up: -0.1 });
  finish(S, c, V(BARREL[0], 2, BARREL[1])); return SUNG();
});
cut(END('e9', 0.15), 'e10: one hand. the captain\'s.', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); barrel();
  const up = E(U(B.craneHand[0], B.craneHand[1], t));
  onBarrel({ ...FHAT(0.25), ...rest, brows: up > 0.6 ? 'neutral' : 'worried', smile: lerp(-0.1, 0.85, up), wide: up > 0.6 ? 1 : 0, look: lerp(0, -0.6, up) });
  for (const id of ['bosun', 'ruth', 'sailor', 'sailor2', 'sailor3']) at(id, { ...rest, look: lerp(0, -0.6, up), smile: 0.2 });
  at('captain', { hatOff: true, armL: arm(-0.1, 0.05), armR: arm(lerp(0.1, 2.85, up), 0.1), smile: 0.6 * up, look: 0.5, brows: 'neutral' });
  cam(S, c, [lerp(2.4, 2.1, k), DECK + 1.3, 3.4], [2.0, DECK + 1.3, -0.2], 42);
  finish(S, c, V(2.3, 2, 0), 10); return SUNG();
});
cut(S_('e11', -1.65), 'e11: the hat goes back to Crane', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK });
  const [a, b, d] = B.hatBack, off = t >= a, hand = t >= b, on = t >= d;
  const lift = E(U(a - 0.3, a, t)), pass = E(U(a, b, t));
  put('finn', 2.25, 0.35, { ...(off ? {} : FHAT(lerp(0.15, -0.3, lift))), smile: 0.7, look: -0.5, armL: arm(-0.1, 0.05),
    armR: !off ? { reach: [0.18, lerp(1.25, 1.35, lift)] } : !hand ? { reach: [lerp(0.2, -0.35, pass), lerp(1.3, 1.15, pass)], hold: 'hat' } : arm(0.1, -0.05) });
  put('captain', 1.55, 0.05, { ...(on ? {} : { hatOff: true }), smile: on ? 0.75 : 0.4, look: 0.45, armL: arm(-0.1, 0.05),
    armR: !hand ? arm(0.1, -0.05) : !on ? { reach: [lerp(0.4, 0.05, E(U(b, d, t))), lerp(1.2, HEAD('captain') + 0.25, E(U(b, d, t)))], hold: 'hat' } : arm(0.1, -0.05) });
  cam(S, c, [1.95, DECK + 1.3, 2.75], [1.9, DECK + 1.2, 0.2], 38);
  finish(S, c, V(1.9, 2, 0.2)); return SUNG();
});
cut(S_('e11', -0.05), 'e11: new rules! cake on Fridays', (W, t, k, c) => {
  const S = deck(W, t, A.sunset, { tint: DUSK }); const ch = t >= B.cheer;
  put('captain', 1.55, 0.05, (g) => ({ smile: 0.6, look: 0.2, armL: arm(-0.12, 0.08), armR: arm(0.6 + 0.5 * g, -1.25 - 0.3 * g), brows: 'neutral' }));
  put('finn', 2.25, 0.35, ch ? { ...cheer(t, 2) } : { ...rest, smile: 0.7, look: -0.5 });
  for (const [i, id] of ['bosun', 'ruth', 'sailor', 'sailor2', 'sailor3'].entries()) at(id, ch ? cheer(t, i) : { ...rest, smile: 0.5, look: -0.5 }, -0.1);
  cam(S, c, [lerp(1.95, 2.25, k), DECK + 1.45, 3.0], [2.3, DECK + 1.25, -0.2], 42);
  finish(S, c, V(2.3, 2, 0), 10); return SUNG();
});
cut(S_('e12', -0.1), 'e12: Finn\'s Friday', (W, t, k, c) => {
  const S = deck(W, t); barrel(); prop('cake', BARREL[0], DECK + BTOP, BARREL[1], { eaten: 0 });
  put('finn', BARREL[0] + 0.55, BARREL[1] - 0.15, { happyEyes: 1, smile: 0.9, mouth: 0.3, ...rest, armR: arm(0.6, -0.9) });
  put('bosun', BARREL[0] - 0.65, BARREL[1] - 0.45, { happyEyes: 1, smile: 0.9, mouth: 0.4, ...rest });
  put('ruth', BARREL[0] + 1.25, BARREL[1] - 0.7, { smile: 0.7, ...rest, look: -0.4 });
  cam(S, c, [lerp(1.3, 1.7, E(k)), DECK + 1.35, 3.0], [lerp(0.8, 2.2, E(k)), DECK + 1.25, 0.2], 40);
  finish(S, c, V(2, 2, 0.4)); return GR();
});
cut(S_('e13', -1.5), 'e13: nobody touches my hat', (W, t, k, c) => {
  const S = deck(W, t), sn = E(U(B.sneak[0], B.sneak[1], t)), back = E(U(B.sneak[1], B.sneak[1] + 0.25, t));
  put('captain', 1.6, 0.3, { armL: arm(-0.12, 0.08), armR: t > W_('e13', 'my', 0, -0.2) ? { reach: [0.22, HEAD('captain') + 0.35], point: true } : arm(2.55, 0.2, { point: true }), brows: 'angry', look: 0.0, smile: 0.1 });
  put('bosun', 2.25, -0.05, { armL: { reach: [lerp(-0.2, -0.62, sn * (1 - back)), lerp(0.9, 1.62, sn * (1 - back))] }, armR: arm(0.1, -0.05), look: -0.5, smile: lerp(0.5, -0.3, back), brows: back > 0.5 ? 'worried' : 'neutral' });
  cam(S, c, [1.95, DECK + 1.45, 2.6], [1.95, DECK + 1.4, 0.1], 38);
  finish(S, c, V(1.9, 2, 0.2)); return GR();
});
cut(S_('e14', -0.1), 'e14: what if you were captain at twelve?', (W, t, k, c) => {
  const S = deck(W, t, A.golden);
  cam(S, c, [lerp(-20, -14, E(k)), lerp(4, 6, k), lerp(22, 18, k)], [2, 4, 0], 40); glowSun(S, c, 0.5);
  finish(S, c, V(0, 2, 0), 18); return GOLDG();
});
cut(W_('e14', 'you\'d', 0, -0.15), 'e14: (Finn scrubs, happily)', (W, t, k, c) => {
  const S = deck(W, t, A.golden), ph = t * PI * 2 * 1.6, bx = 0.37 + 0.08 * Math.sin(ph);
  put('finn', 1.6, 1.3, { view: 'side', kneel: 1, dir: 1, bob: -0.185, lean: 0.75 + 0.05 * Math.sin(ph), legL: [0.22, -1.79], legR: [0.3, -1.87],
    armL: { reach: [bx - 0.04, 0.1], hold: 'brick' }, armR: { reach: [bx + 0.03, 0.1] }, smile: 0.8, happyEyes: 1, foam: [0.37], headX: -0.03, headY: 0.03 });
  cam(S, c, [lerp(1.75, 1.6, k), DECK + 0.85, 3.4], [2.1, DECK + 0.62, 0.7], 38); glowSun(S, c, 0.3);
  finish(S, c, V(1.8, 2, 0.6)); return GOLDG();
});
cut(S_('e15', -0.1), 'e15: the one everybody listens to', (W, t, k, c) => {
  const S = deck(W, t, A.golden);
  put('captain', HELM[0] + 0.1, HELM[1] + 0.1, { armL: { reach: [-0.36, 1.0] }, armR: arm(0.1, -0.05), smile: 0.5, look: 0.4 }, QDECK);
  put('finn', HELM[0] + 0.45, HELM[1] + 1.55, { ...rest, smile: 0.8, look: 0.5 }, QDECK);
  cam(S, c, [lerp(QX - 0.35, QX - 0.6, k), QDECK + 1.35, 3.45], [HELM[0] + 0.3, QDECK + 1.15, HELM[1] + 0.6], 46); glowSun(S, c, 0.4);
  finish(S, c, V(QX - 2, 4, 0.5)); return GOLDG();
});
cut(S_('e16', -0.1), 'e16: what would your first order be? (the crew waves)', (W, t, k, c) => {
  const S = deck(W, t, A.golden);
  crewAt(t, { captain: { ...wave(t, 0), smile: 0.6 }, bosun: { ...wave(t, 1), smile: 0.9, happyEyes: 1 }, finn: { ...wave(t, 2), smile: 0.9, mouth: 0.3 }, ruth: { ...wave(t, 3), smile: 0.8 },
    sailor: { ...wave(t, 4), smile: 0.7 }, sailor2: { ...wave(t, 5), smile: 0.7 }, sailor3: { ...wave(t, 6), smile: 0.7 } });
  WIDE(S, c, k, 46); glowSun(S, c, 0.35);
  finish(S, c, V(3.3, 2, -0.5), 10); return GOLDG();
});

CUTS.sort((a, b) => a.at - b.at);
export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));
export function overlay() { return []; }

// thumbnail (thumb.js): one real frame from the ship. Finn up on a barrel in the captain's hat (far too big), arm up,
// yelling his first order; the crew cheering beside him; Crane, hatless, arms crossed, not pleased. The camera looks
// forward past the mainmast so the sky top left is clear for the words. v: a camera ('d' | 'e' | 'f')
export function thumbShot(W, c, v = 'k') {
  const t = END('k2', 0.4), S = deck(W, t), [bx, bz] = [3.5, 1.5]; barrel(bx, bz);
  put('finn', bx, bz, { ...FHAT(0.08), mute: true, brows: 'shock', wide: 1, smile: 0.95, mouth: 0.72, armL: arm(-2.55, 0.15, { point: true }), armR: { reach: [HIPS.finn[0], HIPS.finn[1]] }, look: -0.1, blush: 0.2, lid: 0 }, DECK + BTOP);
  const cr = { sailor2: [2.4, -0.9], bosun: [2.95, 0.35], sailor: [3.0, -0.55], sailor3: [3.55, -1.05], ruth: [4.4, -1.0] };
  for (const [i, [id, [x, z]]] of Object.entries(cr).entries()) put(id, x, z, { ...cheer(1.3 + i * 0.37, i * 1.7), look: x < bx ? 0.4 : -0.4, lid: 0 });
  put('captain', 4.7, 1.55, { hatOff: true, ...cross('captain'), brows: 'angry', smile: -0.55, look: -0.6, lid: 0 });
  const V0 = { j: [[1.6, DECK + 1.0, 3.05], [3.4, DECK + 1.95, 0.35], 46], k: [[1.55, DECK + 0.9, 3.0], [3.4, DECK + 2.1, 0.35], 48], l: [[1.6, DECK + 1.1, 3.05], [3.4, DECK + 1.9, 0.35], 44] };
  cam(S, c, ...(V0[v.replace(/_.*/, '')] || V0.j));
  finish(S, c, V(3.6, 2.5, 1.2), 10);
  return GR({ exposure: 1.08, sat: 1.32, contrast: 1.1 });
}
