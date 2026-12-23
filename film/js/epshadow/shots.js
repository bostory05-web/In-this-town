// "One Shadow": In this town, your shadow disappears on the day you die. Vertical 1080x1920, about 100 s, 30 fps.
// The clue is on screen from the first minute: the one shadow always has Milo's tuft of hair and never the big brother's
// cap, because the big brother NEVER casts a shadow (big.shade(false) from the front door to the last frame).
import * as THREE from 'three';
import { T, WT, DURATION as DUR } from './timing.js';
import { clamp, lerp, smooth, ease, easeOut, easeIn, noise1 } from '../util.js';
import { setInk, toon, M } from './../epgranny/toon3d.js';
import { buildTown, buildBridge, BW } from './world.js';
import { makePerson, makeShade, gait, handW, headW } from './kids.js';
import { makePiano, makeTruck, makeDonut, makeCat, makeDuck, makeBench, makePuffs, makeSparks } from './props.js';
import { sheetShots } from './sheet.js';
import { buildLife } from './life.js';
import { WIND } from './look.js';

const QS = new URLSearchParams(location.search), PI = Math.PI;
export const NEAR = { town: 0.05, bridge: 0.05 };
export const MSAA = 4;
const S = (id, f = 0) => T[id][0] + f * T[id][1], E = (id, o = 0) => T[id][0] + T[id][1] + o;
const Wd = (id, i, end) => { const w = WT[id][Math.min(i, WT[id].length - 1)]; return end ? w[2] : w[1]; };
const V = (...a) => new THREE.Vector3(...a), mix3 = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k));
const val = (v, k) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v);

// ---- company -------------------------------------------------------------------------------------------------
let big, milo, man, old, lady, baker, post, gran, girl, boy, sBig, sMilo, sOld, O = {}, ALL, LIFE, HATY = 0;
export async function buildWorld() {
  const w = { town: buildTown(), bridge: buildBridge() };
  if (QS.has('sheet')) return w;
  big = makePerson('big'); milo = makePerson('milo'); man = makePerson('man'); old = makePerson('old'); lady = makePerson('lady'); baker = makePerson('baker');
  post = makePerson('post'); gran = makePerson('gran'); girl = makePerson('girl'); boy = makePerson('boy'); for (const P of [post, gran, girl, boy, lady]) flatShade(P); HATY = old.hat.position.y; LIFE = buildLife(w);
  sBig = makeShade('big'); sMilo = makeShade('milo'); sOld = makeShade('old');
  big.shade(false); man.shade(false); old.shade(false); // the ones whose shadow is gone (their own shade figures cast for them)
  O.piano = makePiano(); O.truck = makeTruck(); O.donut = { root: makeDonut() }; O.cat = makeCat(); O.duck = makeDuck(); O.bench = { root: makeBench() }; O.puff = makePuffs(); O.puff.root = O.puff.g; O.spark = makeSparks(170); O.spark.root = O.spark.g;
  O.key = { root: new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.24), toon(0xfffaf0, { emissive: 0x77706a })) };
  O.scoop = { root: new THREE.Group() }; { M(new THREE.SphereGeometry(0.14, 24, 16), toon(0xff9ac0), { parent: O.scoop.root }); M(new THREE.ConeGeometry(0.1, 0.28, 18), toon(0xe8a55a), { parent: O.scoop.root, pos: [0, 0.21, 0] }); }
  O.hat = { root: new THREE.Group() }; O.hat.root.add(old.hat.clone()); O.hat.root.children[0].position.set(0, 0, 0); O.hat.root.children[0].rotation.set(0, 0, 0);
  O.phone = { root: new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.18, 0.016), new THREE.MeshToonMaterial({ color: 0x2b2438 })) };
  ALL = [big, milo, man, old, lady, baker, post, gran, girl, boy, O.toy = makeToyBalloon(), sBig, sMilo, sOld, ...Object.values(O)];
  for (const q of w.bridge.rails) if (q.userData.s > 0) q.traverse((o) => { o.castShadow = false; }); // the near rail's shadow would lie across the shadow that matters
  w.bridge.rails.find((q) => q.userData.s > 0 && q.userData.x === 0).children[1].visible = false; // the broken bar: where they sit
  big.cream = big.root; return w;
}
const SHM = new THREE.MeshBasicMaterial({ color: 0x3a2f86, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function flatShade(P) { const L = P.L, s = new THREE.Shape(), H = L.hip + L.tor, w = L.sh; s.moveTo(-w * 0.75, 0); s.lineTo(-w * 1.0, L.hip); s.lineTo(-w * 1.25, H * 0.98); s.lineTo(-L.R * 0.35, H); s.absarc(0, H + L.R * 0.85, L.R, -2.2, -0.94, true); s.lineTo(w * 1.25, H * 0.98); s.lineTo(w * 1.0, L.hip); s.lineTo(w * 0.75, 0); s.lineTo(w * 0.2, 0); s.lineTo(0, L.hip * 0.8); s.lineTo(-w * 0.2, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 14).rotateX(-PI / 2), SHM); P.flat = m; m.visible = false; m.renderOrder = 1; }
function makeToyBalloon() { const root = new THREE.Group(); M(new THREE.SphereGeometry(0.17, 28, 20), toon(0xe23b34), { parent: root, scale: [0.92, 1.1, 0.92] }); M(new THREE.SphereGeometry(0.035, 12, 8), toon(0xfff0f0), { parent: root, pos: [0.07, 0.08, 0.12], ink: 0 }); M(new THREE.ConeGeometry(0.03, 0.05, 10), toon(0xe23b34), { parent: root, pos: [0, -0.2, 0], ink: 0.6 }); root.string = M(new THREE.CylinderGeometry(0.004, 0.004, 1, 5), toon(0xffffff), { parent: root, pos: [0, -0.7, 0], ink: 0, shadow: false }); return { root }; }
// somebody of the town: P walks or stands somewhere behind the scene, with a flat shadow away from the sun
function ext(w, set, P, t, p, f) { const sc = w[set].scene, d = w[set].L.U.uSun.value; if (P.root.parent !== sc) sc.add(P.root); P.root.visible = true; P.shade(false); if (P.flat.parent !== sc) sc.add(P.flat); act(P, t, p, f); P.flat.visible = true; P.flat.position.set(p.at[0], p.at[1] + 0.012, p.at[2]); P.flat.rotation.set(0, Math.atan2(-d.x, -d.z) + PI, 0); P.flat.scale.set(1, 1, Math.min(3.6, Math.hypot(d.x, d.z) / Math.max(0.08, d.y))); }
const stroll = (w, set, P, t, x, z0, v, u, o = {}) => ext(w, set, P, t, { at: [x, o.y ?? (Math.abs(x) > 3.5 ? 0.125 : 0), z0 + v * u], ry: v < 0 ? PI : 0, gait: gait(P, step(P, Math.abs(v) * u, 0.5) + 0.3, { stride: 0.5 }), ...o }, o.face || { mouth: 'smile' });
const toy = (w, set, t, P) => { const h = handW(P, -1), q = O.toy.root; if (q.parent !== w[set].scene) w[set].scene.add(q); q.visible = true; q.position.set(h.x + 0.1 * noise1(t * 0.9), h.y + 1.0, h.z - 0.12 + 0.12 * noise1(t * 0.7 + 4)); q.string.position.set((h.x - q.position.x) / 2, (h.y - q.position.y - 0.2) / 2, (h.z - q.position.z) / 2); q.string.scale.y = 0.82; q.string.quaternion.setFromUnitVectors(V(0, 1, 0), V(q.position.x - h.x, q.position.y - 0.2 - h.y, q.position.z - h.z).normalize()); };
const also = (w, set, q) => { if (q.root.parent !== w[set].scene) w[set].scene.add(q.root); q.root.visible = true; };
function use(w, set, list) { const sc = w[set].scene; for (const q of ALL) { const on = list.includes(q); q.root.visible = on; if (q.flat) { q.flat.visible = false; q.shade(true); } if (on && q.root.parent !== sc) sc.add(q.root); } w[set].L.U.uT.value = NOW; }
let NOW = 0;

// ---- camera and acting helpers ---------------------------------------------------------------------------------
function cm(cam, k, { tg, tg2, yaw = 0, pitch = 8, dist = 4, fov = 38, roll = 0, e = ease, up }) {
  const q = e(clamp(k)), a = tg2 ? mix3(tg, tg2, q) : tg, y = val(yaw, q), p = THREE.MathUtils.degToRad(val(pitch, q)), d = val(dist, q);
  cam.position.set(a[0] + Math.sin(y) * Math.cos(p) * d, a[1] + Math.sin(p) * d, a[2] + Math.cos(y) * Math.cos(p) * d); cam.up.set(...(up || [0, 1, 0])); cam.lookAt(...a); const r = val(roll, q); if (r) cam.rotateZ(r);
  const f = val(fov, q); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
}
const lin = (k) => clamp(k), hand = (cam, t, a = 1) => { cam.rotateX(noise1(t * 0.8) * 0.005 * a); cam.rotateY(noise1(t * 0.7 + 9) * 0.006 * a); };
function shake(cam, t, amt) { if (amt <= 0.001) return; cam.rotateX(noise1(t * 24) * 0.022 * amt); cam.rotateY(noise1(t * 24 + 40) * 0.022 * amt); cam.rotateZ(noise1(t * 24 + 90) * 0.012 * amt); }
const hit = (t, t0, d = 0.5) => (t < t0 ? 0 : Math.exp(-(t - t0) / d * 3)); // a jolt that dies away
let CUT = 0; const blink = (t, seed) => { if (t - CUT < 0.35) return 1; const u = (((t * 0.31 + seed * 0.37) % 1) + 1) % 1 / 0.31; return u < 0.035 ? 0.55 : u < 0.115 ? 0 : u < 0.155 ? 0.6 : 1; }; // lids: half, shut, half
const spring = (u, a = 0.12) => (u <= 0 ? 0 : -a * Math.exp(-u * 7.5) * Math.cos(u * 23)); // a scare goes through the body: squashed, stretched, settled
const hop = (u, h = 0.08, d = 0.26) => (u <= 0 || u >= d ? 0 : h * 4 * (u / d) * (1 - u / d));
const step = (P, dist, stride, run) => dist * (run ? 0.42 : 0.58) / stride; // steps for metres walked, so that no foot ever slides
const H3 = (P, h) => P.L.R / 0.22 * h;
function idle(P, t, seed = 0, a = 1) { // weight, breath, small head life
  return { sway: noise1(t * 0.5 + seed) * 0.02 * a, tilt: noise1(t * 0.5 + seed + 3) * 0.03 * a, lean: 0.03 + Math.sin(t * 2.4 + seed) * 0.012 * a, head: [noise1(t * 0.6 + seed + 7) * 0.05 * a, noise1(t * 0.45 + seed + 11) * 0.09 * a, noise1(t * 0.4 + seed + 5) * 0.05 * a], tuft: [Math.sin(t * 3 + seed) * 0.05 + noise1(t * 1.4 + 3) * 0.07, Math.sin(t * 2.3 + seed) * 0.06 + 0.1 * noise1(t * 1.9)], squash: 1 + 0.008 * Math.sin(t * 2.4 + seed) * a };
}
function act(P, t, p, f, seed = P.L.hip * 10) {
  const i = idle(P, t, seed, p.still ? 0.25 : 1), q = { ...i, ...(p.gait || {}), ...p }; if (p.head) q.head = [0, 1, 2].map((j) => (p.head[j] || 0) + i.head[j] * 0.6); if (p.gait && p.lean === undefined) q.lean = p.gait.lean;
  if (p.gait && p.hand) q.hand = { ...p.gait.hand, ...p.hand };
  if (p.jolt !== undefined) { q.squash = (q.squash || 1) + spring(p.jolt); if (p.at) q.at = [p.at[0], p.at[1] + hop(p.jolt - 0.03, p.hop ?? 0.07), p.at[2]]; }
  { const L = P.L, y = L.hip + 0.03 + L.tor * 0.8 - (L.arm[0] + L.arm[1] + 0.04) * 0.94 - (q.hipY || 0); q.hand = { ...(q.hand || {}) }; for (const a of [-1, 1]) if (!q.hand[a] && !q.world?.[a]) q.hand[a] = [a * (L.sh + 0.072 + 0.012 * noise1(t * 0.8 + seed + a)), y, 0.05 + 0.03 * noise1(t * 0.7 + seed + a * 4)]; } // hanging arms are never frozen
  P.pose(q);
  const open = f.open ?? 1, lid = open > 0.3 && !f.noblink ? blink(t, seed) : 1, dt = Math.floor(t * 0.9 + seed * 0.31), dart = f.noblink ? 0 : 0.11, lk = f.look || [0, 0]; // small eye movements, now and then
  const g = dart ? { ...f, look: [lk[0] + dart * Math.sin(dt * 12.9), lk[1] + dart * 0.6 * Math.sin(dt * 7.7)] } : f; P.face(lid === 0 ? { ...g, open: 0, shut: 'calm' } : lid < 1 ? { ...g, open: open * lid } : g);
}
// Milo and his brother holding hands: h = [x, y, z] of the joined hands in the world
const joined = (a, b, y = 0.6) => V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + y, (a[2] + b[2]) / 2);
const crouch = (P, k, o = {}) => ({ hipY: lerp(0, P.L.hip * 0.62, k), lean: 0.12 + 0.5 * k, foot: { [-1]: [-P.L.sh * 0.7, 0, 0.1 * k, 0], 1: [P.L.sh * 0.7, 0.0, -0.12 * k, 0.6 * k] }, hipZ: -0.06 * k, ...o });

const base = { aces: 0, split: 0, bloom: 0.28, thresh: 0.98, vignette: 0.22, grain: 0.018, contrast: 1.04, sat: 1.06, bars: 0, aberr: 0.0008 };
const DAWN = PI - 0.12, memory = { sat: 0.8, tint: [1.02, 1.0, 1.06], vignette: 0.55, contrast: 1.02 }; // the replays look like a memory

// ---- the same places, used more than once --------------------------------------------------------------------
const BIG0 = [0, 0, 0.28], MILO0 = [0, 0, -0.36]; // on the road: Milo stands on the sun's side, so HIS shadow runs past his brother's feet
function roadDuo(t, o = {}) { // dawn, both facing the houses across the road (+x), hand in hand
  const b = o.bigAt || BIG0, m = o.miloAt || MILO0, h = o.apart ? null : joined(b, m, 0.58);
  act(milo, t, { at: m, ry: o.mry ?? PI / 2, head: o.mhead || [0, 0, 0], ...(h ? { world: { [-1]: h }, curl: { [-1]: 0.7 } } : {}), ...(o.mpose || {}) }, o.mface || { mouth: 'soft' });
  act(big, t, { at: b, ry: o.bry ?? PI / 2, head: o.bhead || [0, 0, 0], ...(h ? { world: { 1: h }, curl: { 1: 0.7 } } : {}), ...(o.bpose || {}) }, o.bface || { mouth: 'soft' });
}
// turned to look down the shadow (+z): Milo stands right behind his brother, on the sun's side, so the one shadow (a boy
// with a tuft) runs out from under his brother's feet
function lookDuo(t, o = {}) {
  const m = o.miloAt || [0.0, 0, -0.42], b = [-0.07, 0, 0.3], h = o.apart ? null : V(0.12, 0.62, -0.06);
  act(milo, t, { at: m, ry: o.mry ?? 0.05, head: o.mhead || [0.25, 0, 0], hand: { 1: [0.36, 0.52, 0.04], [-1]: [-0.36, 0.5, 0.04] }, foot: { [-1]: [-0.11, 0, 0, 0], 1: [0.11, 0, 0, 0] }, ...(o.mpose || {}) }, o.mface || { mouth: 'soft', look: [0, -0.7] });
  act(big, t, { at: b, ry: 0.0, head: o.bhead || [0.45, 0, 0], ...(h ? { world: { 1: h }, curl: { 1: 0.7 } } : {}) }, o.bface || { mouth: 'o', look: [0, -0.9] });
}
const dawnLight = (w, c = V(0, 0, 1.6), r = 4.6, el = 14.5) => { w.town.L.mood('dawn'); w.town.L.sunAt(DAWN, el, c, r); w.town.door.rotation.y = 0; };
const stoop = (x) => (x < -8.1 ? 0.34 : x < -7.85 ? lerp(0.18, 0.34, (-7.85 - x) / 0.25) : x < -7.7 ? 0.18 : x < -7.5 ? lerp(0.09, 0.18, (-7.5 - x) / 0.2) : x < -5.95 ? 0.09 : 0.125);
function doorDuo(w, t, u, o = {}) { // coming out of the front door; u = metres walked
  w.town.door.rotation.y = -1.9 * easeOut(clamp(u / 0.5 + 0.35)); const xb = -8.75 + u, xm = -8.7 + u, b = [xb, stoop(xb), 0.27], m = [xm, stoop(xm), -0.25], h = joined(b, m, 0.58), mv = o.moving ?? 1;
  act(big, t, { at: b, ry: PI / 2, ...(mv ? { gait: gait(big, step(big, u, 0.42), { stride: 0.42 }) } : {}), world: { 1: h }, curl: { 1: 0.7 }, head: o.bhead || [0, 0, 0] }, o.bface || { mouth: 'grin', look: [0, 0] });
  act(milo, t, { at: m, ry: PI / 2, ...(mv ? { gait: gait(milo, step(milo, u, 0.36) + 0.2, { stride: 0.36 }) } : {}), world: { [-1]: h }, curl: { [-1]: 0.7 }, head: o.mhead || [0, 0, 0] }, o.mface || { mouth: 'grin' });
}
const PIA = [4.8, 0.12, -17]; // where the piano comes down
function pianoDuo(w, t, o = {}) { // on the pavement, heading for -z; Milo crouches at a cat, his brother pulls ahead. c: time since the crash
  const c = o.c ?? -1, jump = smooth(0, 0.16, c) * (1 - 0.35 * smooth(0.3, 1.0, c)), b = [4.62, 0.12, -15.05 + jump * 0.34], m = [4.95, 0.12, -14.55 + jump * 0.12];
  O.cat.root.position.set(5.5, 0.12, -14.95); O.cat.root.rotation.y = -0.9; O.cat.pose(t); const cr = 1 - 0.75 * smooth(0, 0.2, c), h = V(4.72, 0.72 + 0.16 * jump, -14.72 + 0.2 * jump);
  act(milo, t, { at: m, ry: 2.1, jolt: c > 0 && c < 1 ? c - 0.05 : undefined, hop: 0.12, ...crouch(milo, cr), hand: { 1: c < 0 ? [0.12, 0.42 + Math.sin(t * 7) * 0.02, 0.5 + Math.sin(t * 7) * 0.05] : [0.3, 0.75, 0.2] }, curl: { 1: 0.05, [-1]: 0.8 }, world: { [-1]: h }, head: o.mhead || (c < 0 ? [-0.32, -0.3, 0.12] : [-0.2, 0.2, 0]) }, o.mface || (c < 0 ? { mouth: 'grin', open: 0, shut: 'happy' } : { mouth: 'O', big: 1.12 }));
  act(big, t, { at: b, ry: PI + 0.1, jolt: c > 0 && c < 1 ? c - 0.02 : undefined, hop: 0.16, lean: c < 0 ? 0.2 : -0.18 * jump, foot: c < 0 ? { [-1]: [-0.07, 0, 0.16, 0], 1: [0.07, 0, -0.2, 0.5] } : { [-1]: [-0.09, 0.0, 0.2, -0.25], 1: [0.09, 0, -0.16, 0] }, world: { 1: undefined, [-1]: undefined }, hand: {}, ...(o.bpose || {}), ...(c < 0 ? {} : { hand: { 1: [0.42, 1.15, 0.12], [-1]: [-0.42, 1.12, 0.1] }, curl: { 1: 0, [-1]: 0 } }) }, o.bface || (c < 0 ? { mouth: 'grit', brow: 0.5 } : { mouth: 'yell', big: 1.2, pupil: 0.6, browUp: 1, noblink: 1 }));
  if (c < 0.05) { big.pose({ ...idle(big, t, 6), at: b, ry: PI + 0.1, lean: 0.2, foot: { [-1]: [-0.07, 0, 0.16, 0], 1: [0.07, 0, -0.2, 0.5] }, world: { [-1]: h }, curl: { [-1]: 0.8 }, head: o.bhead || [0.05, 0, 0] }); }
}
function pianoFall(t, c) { // c: time since it hits the pavement (negative: still falling)
  O.piano.root.position.set(PIA[0], PIA[1], PIA[2]); O.piano.root.rotation.set(0, -PI / 2 + 0.25, 0); if (c < 0) { O.piano.root.position.y = PIA[1] + 9 * c * c * 0.9; O.piano.root.rotation.z = 0.12 * c * 2; O.piano.hang(0); } else O.piano.crash(c);
  O.puff.root.position.set(PIA[0], PIA[1], PIA[2]); O.puff.burst(c, { r: 2.0, up: 1.1, size: 0.42, life: 0.8 });
}
const CURB = -30 + 58; // z of the crossing where the truck goes by
function curbDuo(t, o = {}) { // on the kerb, facing the road (+x). c: time since the truck went past; o.k: how far Milo is down at his shoe
  const c = o.c ?? -1, k = o.k ?? 1, lean = hit(t, t - c, 1.1) * (c > 0 ? 1 : 0), b = [-3.72, 0.12, CURB + 0.3], m = [-3.86, 0.12, CURB - 0.3], h = V(-3.68, 0.78, CURB + 0.0);
  act(milo, t, { at: m, ry: PI / 2 - 0.1, ...crouch(milo, k), foot: { [-1]: [-0.09, 0, -0.14, 0.6], 1: [0.1, 0, 0.2, 0] }, hand: { 1: [0.12, 0.17 + Math.sin(t * 11) * 0.012, 0.3 + Math.cos(t * 11) * 0.012] }, curl: { 1: 0.5, [-1]: 0.8 }, world: { [-1]: h }, head: o.mhead || [0.35, 0, 0], tuft: [0, lean * 0.9] }, o.mface || { mouth: 'soft', look: [0.2, -0.9] });
  act(big, t, { at: b, ry: PI / 2, ...(o.bjolt !== undefined ? { jolt: o.bjolt, hop: 0 } : {}), tilt: -0.3 * lean, lean: -0.12 * lean, world: { 1: h }, curl: { 1: 0.8, [-1]: lean > 0.1 ? 0 : 0.4 }, hand: { [-1]: lean > 0.05 ? [-0.46, 0.95 + lean * 0.15, 0.1] : [-0.27, 0.62, 0.06] }, head: o.bhead || [0, 0, 0] }, o.bface || { mouth: 'flat', brow: 0.2 });
}
const DON = [-5.0, 0.125, -30]; // the spot
function donutDuo(t, o = {}) { // both on the spot, close together, facing the road
  const u = o.pull ?? 1, b = mix3([-4.75, 0.125, -29.15], [DON[0] - 0.06, DON[1], DON[2] + 0.27], u), m = mix3([DON[0] + 0.05, DON[1], DON[2] - 0.25], [DON[0] + 0.05, DON[1], DON[2] - 0.25], u), h = joined(b, m, 0.6);
  act(milo, t, { at: m, ry: PI / 2 + (o.mturn || 0), world: { [-1]: h }, curl: { [-1]: 0.8, 1: 0.2 }, ...(o.point ? { hand: { 1: [0.2, 0.36 + Math.sin(t * 13) * 0.03, 0.26] }, lean: 0.2 } : {}), head: o.mhead || [0, 0, 0], ...(o.mpose || {}) }, o.mface || { mouth: 'soft' });
  act(big, t, { at: b, ry: PI / 2 + (o.bturn || 0), world: { 1: h }, curl: { 1: 0.8 }, head: o.bhead || [0, 0, 0], ...(u > 0 && u < 1 ? { gait: gait(big, u * 1.5, { stride: 0.4 }) } : {}), ...(o.bpose || {}) }, o.bface || { mouth: 'o', brow: -0.2 });
}
// the bridge: they sit on the edge (z = +BW) with their legs over the water; the sun stands at the -x end
const SITM = [-0.42, 0, BW - 0.16], SITB = [0.22, 0, BW - 0.16];
const sit = (P, t, sd) => ({ hipY: P.L.hip - 0.03, foot: { [-1]: [-P.L.sh * 0.55, -P.L.hip * 0.42 + Math.sin(t * 2.1 + sd) * 0.015, 0.24 + P.L.hip * 0.22 + Math.sin(t * 2.1 + sd) * 0.07, 0.2], 1: [P.L.sh * 0.55, -P.L.hip * 0.42 + Math.sin(t * 2.1 + sd + 2.4) * 0.015, 0.24 + P.L.hip * 0.22 + Math.sin(t * 2.1 + sd + 2.4) * 0.07, 0.2] }, lean: 0.02 });
const waveMilo = (t, k) => (k <= 0 ? {} : { hand: { [-1]: [-0.42 - Math.sin(t * 11) * 0.09 * k, lerp(0.1, 0.62 + Math.cos(t * 11) * 0.03, k), 0.0] }, curl: { [-1]: 0.02 }, spread: { [-1]: 0.3 }, elbow: { [-1]: [-1, -0.5, 0] } });
function wavePose(P, t, k, s) { return k <= 0 ? {} : { hand: { [s]: [s * (P.L.sh + 0.16 + Math.sin(t * 11) * 0.09 * k), lerp(0.2, P.L.tor + P.L.R * 1.85 + 0.05, k), 0.08] }, curl: { [s]: 0.02 }, spread: { [s]: 0.2 }, elbow: { [s]: [s, -0.2, 0.1] } }; }
function edgeDuo(t, o = {}) { // o.mw, o.bw: 0..1 how far each hand is up in a wave
  const j = V(-0.1, 0.24, BW - 0.02), M = waveMilo(t, o.mw || 0), Bg = wavePose(big, t + 0.1, o.bw || 0, 1);
  act(milo, t, { at: SITM, ry: o.mry || 0, ...sit(milo, t, 0), twist: o.mtwist || 0, ...M, world: { 1: o.apart ? undefined : j }, curl: { 1: 0.8, ...(M.curl || {}) }, hand: { 1: [0.2, 0.1, 0.1], ...(M.hand || { [-1]: [-0.2, 0.06, 0.06] }) }, head: o.mhead || [0, 0, 0] }, o.mface || { mouth: 'smile' });
  if (o.bw) act(big, t, { at: SITB, ry: o.bry || 0, ...sit(big, t, 1.3), ...Bg, hand: { ...Bg.hand, [-1]: [-0.22, 0.05, 0.08] }, head: o.bhead || [0, 0, 0] }, o.bface || { mouth: 'smile' });
  else act(big, t, { at: SITB, ry: o.bry || 0, ...sit(big, t, 1.3), world: { [-1]: o.apart ? undefined : j }, curl: { [-1]: 0.8 }, hand: { 1: [0.24, 0.06, 0.06], [-1]: [-0.24, 0.06, 0.06] }, head: o.bhead || [0, 0, 0] }, o.bface || { mouth: 'smile' });
}
const SUNB = -PI / 2 + 0.2;
const evening = (w, el, c = V(1.6, 0, 0.3), r = 4.6, m = ['late', 'sunset', 0.75]) => { w.bridge.mood(...m); return w.bridge.L.sunAt(SUNB, el, c, r); };
// the break: Milo on the sun's side, his brother on the other; the gap is X0..X1
const X0 = -0.9, X1 = 1.2, MB = [-1.25, 0, 0.72], BB = [2.75, 0, -0.05], CR = () => S('k1') + 0.12, PU = () => S('k2') + 0.35;
const BT = (t) => (t < PU() ? Math.min(0.24, Math.max(0, t - CR()) * 0.4) : 0.24 + t - PU()); // a few boards go at the crack, the rest at the push
function apart(w, t, o = {}) { // Milo at the edge of the gap reaching over; his brother on his knees on the far side
  w.bridge.breakAt(t - CR(), X0, X1); const r = o.reach ?? 1;
  act(milo, t, { at: MB, ry: PI / 2 - 0.05, lean: 0.12 * r, foot: { [-1]: [-0.09, 0, 0.12, 0], 1: [0.09, 0, -0.12, 0.3] }, hand: { [-1]: o.high ? [-0.2, 1.3, 0.12] : [-0.12, lerp(0.45, 0.78, Math.min(r, 1.1)), lerp(0.1, 0.42, r)], 1: [0.27, 0.42, -0.02] }, curl: { [-1]: 0.02, 1: 0.6 }, spread: { [-1]: 0.24 }, elbow: { [-1]: [-1, 0, 0.2] }, head: o.mhead || [0, 0, 0] }, o.mface || { mouth: 'wobble', brow: -1, wet: 1, worry: 0.5, tear: 0.7 });
  act(big, t, { at: BB, ry: -PI / 2 + (o.bturn || 0), hipY: 0.36, hipZ: -0.08, lean: o.blean ?? 0.3, foot: { [-1]: [-0.1, 0.0, -0.42, 1.2], 1: [0.1, 0, -0.42, 1.2] }, knee: { [-1]: [-0.1, -0.3, 1], 1: [0.1, -0.3, 1] }, hand: { [-1]: o.bhand || [-0.12, 0.09, 0.52], 1: [0.22, 0.09, 0.4] }, curl: { [-1]: 0.05, 1: 0.1 }, head: o.bhead || [-0.35, 0, 0] }, o.bface || { mouth: 'soft', brow: -0.9, wet: 1, worry: 0.5 });
}

// ---- the film --------------------------------------------------------------------------------------------------
const LIST = [];
const shot = (at, set, name, run) => LIST.push({ at, set, name, run });

// 1. the rule
shot(0, 'town', 'the old man loses his shadow', (w, t, k, cam) => {
  use(w, 'town', [old, sOld, lady]); w.town.L.mood('dawn'); w.town.L.sunAt(PI - 0.02, 33, V(-0.3, 0, -2.9), 4.6, 17); w.town.door.rotation.y = 0;
  const a = [0.35, 0, -4.2 + Math.min(t, 0.55) * 0.9], off = Math.max(0, t - 0.6), g0 = gait(old, step(old, Math.min(t, 0.55) * 0.9, 0.5) + 0.15, { stride: 0.5 });
  act(old, t, { at: a, ry: 0.0, ...(t < 0.55 ? { gait: g0 } : { hand: { 1: [0.42, 1.05, 0.2], [-1]: [-0.42, 1.0, 0.2] }, curl: { 1: 0, [-1]: 0 } }), jolt: t - 0.62, hop: 0.12, head: [0.45 * smooth(0.6, 0.95, t), 0, 0] }, t < 0.7 ? { mouth: 'soft' } : { mouth: 'O', big: 1.15, look: [0, -0.9], pupil: 0.7 });
  old.hat.position.y = HATY + 1.6 * hop(t - 0.66, 0.07, 0.36);
  if (off <= 0) sOld.pose({ ...idle(old, t, 7.4), ...g0, at: a, ry: 0 }); // stuck to his feet, then it walks off on its own
  else sOld.pose({ ...gait(sOld, 0.1 + step(sOld, off * 0.95, 0.72), { stride: 0.72, arms: 1.3, lift: 0.14 }), at: [a[0] - off * 0.92 * smooth(0, 0.35, off), 0, a[2] + 0.35 * smooth(0, 0.5, off)], ry: -1.45 * smooth(0, 0.4, off) });
  act(lady, t, { at: [-1.7, 0, -10 + t * 1.0], ry: 0.1, gait: gait(lady, step(lady, t, 0.55), { stride: 0.55 }) }, { mouth: 'soft' });
  cm(cam, k, { tg: [0.3, 0.7, -3.6], tg2: [-0.02, 0.0, -2.5], yaw: [0.42, 0.06], pitch: [20, 47], dist: [5.0, 6.1], fov: 46, e: (x) => smooth(0.12, 0.62, x) }); hand(cam, t);
});
shot(S('h1', 0.62), 'town', 'no shadow at his feet', (w, t, k, cam) => {
  use(w, 'town', [old]); dawnLight(w, V(0.35, 0, -3.4), 3.4, 17); const u = t - S('h1', 0.62);
  act(old, t, { at: [0.35, 0, -3.7], ry: 0.05, hand: { 1: [0.36, 0.82, 0.26], [-1]: [-0.36, 0.8, 0.26] }, curl: { 1: 0, [-1]: 0 }, head: [lerp(0.5, -0.05, smooth(0.45, 0.8, u)), 0, 0], foot: { [-1]: [-0.12, 0, 0.05, 0], 1: [0.14, 0, 0.0, 0] } }, u < 0.6 ? { mouth: 'O', look: [0, -1], big: 1.1 } : { mouth: 'wobble', brow: -1, big: 1.12, pupil: 0.75, noblink: 1 });
  cm(cam, u / 0.95, { tg: [0.35, 0.2, -3.6], tg2: [0.35, 1.42, -3.7], yaw: [0.35, 0.12], pitch: [30, 2], dist: [2.7, 1.9], fov: 40 }); hand(cam, t);
});
shot(S('h2') - 0.08, 'town', 'he goes with the sun', (w, t, k, cam) => {
  use(w, 'town', [old, O.bench, O.spark, O.hat]); const u = t - S('h2'), d = T.h2[1], tg = d * 0.62, el = lerp(5.2, -1.5, smooth(0, d, u));
  w.town.L.mood('sunset', 'dusk', smooth(d * 0.55, d + 0.1, u) * 0.75); w.town.L.sunAt(PI - 0.02, Math.max(2.5, el + 3), V(0, 0, -3), 5, el);
  O.bench.root.position.set(0.5, 0, -3); O.bench.root.rotation.y = PI - 0.45; const gone = u > tg; old.root.visible = !gone;
  old.pose({ ...idle(old, t, 2), at: [0.5, 0, -3.02], ry: PI - 0.45, hipY: 0.25, hipZ: -0.06, foot: { [-1]: [-0.12, 0, 0.42, 0], 1: [0.12, 0, 0.42, 0] }, hand: { [-1]: [-0.14, 0.62, 0.32], 1: [0.14, 0.62, 0.32] }, head: [-0.05, 0, 0] }); old.face({ mouth: 'soft', open: 0.6 });
  O.spark.root.position.set(0.5, 0.42, -3.0); O.spark.rise(u - tg + 0.12, { w: 0.55, h: 1.15, d: 0.45, up: 1.5, size: 0.034 });
  O.hat.root.visible = gone; const f = Math.max(0, u - tg), hy = Math.max(0.52, 1.72 - 4.4 * f * f); O.hat.root.position.set(0.5, hy, -2.95); O.hat.root.rotation.set(hy > 0.53 ? f * 0.9 : 0.05, 0, hy > 0.53 ? f * 0.7 : 0.1);
  cm(cam, k, { tg: [0.35, 1.25, -3.2], tg2: [0.3, 1.1, -3.2], yaw: [-0.22, 0.06], pitch: [2, 6], dist: [5.2, 4.3], fov: 42 }); hand(cam, t);
  return { flash: 0.35 * hit(u, tg, 0.35), bloom: 0.5 };
});

// 2. two kids, one shadow
shot(S('h3') - 0.1, 'town', 'out of the front door', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w, V(-7.6, 0, 0.8), 4.5); const u = Math.max(0, t - S('h3') + 0.1) * 0.82;
  const q = smooth(-1.25, -0.95, t - E('h3')), q2 = smooth(-0.35, -0.05, t - E('h3')); // the clue: he glances down at the shadow, then up at his brother
  doorDuo(w, t, u, { mhead: [lerp(-0.15 + 0.52 * q, -0.3, q2), lerp(-0.5 * smooth(1, 1.6, u) * (1 - 0.5 * q), -0.6, q2), 0], bhead: [0.1, 0.35 * smooth(0.8, 1.5, u) * (1 - q), 0], ...(q > 0.35 ? { mface: { mouth: q2 > 0.5 ? 'soft' : 'o', brow: -0.5 * q, look: [-0.3 * q, lerp(-0.9 * q, 0.6, q2)], noblink: 1 } } : {}) });
  cm(cam, k, { tg: [-8.6, 1.0, 0], tg2: [-6.4, 0.72, 0.1], yaw: [PI / 2 - 0.5, PI / 2 + 0.22], pitch: [12, 5], dist: [5.2, 3.6], fov: 44, e: (x) => smooth(0, 1, x) }); hand(cam, t);
});
shot(S('h4') - 0.12, 'town', 'two kids', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w); const u = t - S('h4');
  roadDuo(t, { bhead: [0.45 * smooth(0.2, 0.5, u), 0.0, 0], mhead: [0.35 * smooth(0.3, 0.6, u), 0, 0], bface: { mouth: u < 0.35 ? 'smile' : 'o', look: [0, -0.8 * smooth(0.2, 0.5, u)] }, mface: { mouth: 'soft', look: [0, -0.8 * smooth(0.3, 0.6, u)] } });
  cm(cam, k, { tg: [0, 0.78, 0], yaw: [PI / 2 - 0.12, PI / 2 + 0.05], pitch: [4, 14], dist: [4.0, 3.7], fov: 36 }); hand(cam, t);
});
const LONG = 21, ONE = { tg: [-0.1, 0, 2.05], yaw: 0, pitch: [68, 72], dist: [7.6, 6.9], fov: 46 };
shot(Wd('h4', 2) - 0.06, 'town', 'ONE SHADOW', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w, V(-0.2, 0, 1.6), 3.4, LONG); const u = t - Wd('h4', 2); lookDuo(t); cm(cam, k, { ...ONE, e: easeOut }); shake(cam, t, hit(u, 0.04, 0.35) * 0.7); return { vignette: 0.42 };
});
shot(S('h5') - 0.1, 'town', 'I was eleven', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w); const u = t - S('h5');
  roadDuo(t, { bhead: [lerp(0.35, 0.02, smooth(0.1, 0.45, u)), -0.12, 0.05], bface: { mouth: 'flat', brow: -0.5, look: [0, lerp(-0.8, 0, smooth(0.1, 0.4, u))] }, mhead: [-0.35, 0.8, 0] });
  cm(cam, k, { tg: [0.05, 1.24, 0.28], yaw: [PI / 2 - 0.35, PI / 2 - 0.15], pitch: [2, 4], dist: [2.0, 1.75], fov: 36 }); hand(cam, t);
});
shot(Wd('h5', 3) - 0.06, 'town', 'Milo was five', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w); const u = t - Wd('h5', 3);
  roadDuo(t, { mhead: [-0.32, -0.55, 0.08], mface: { mouth: u < 0.45 ? 'soft' : 'grin', look: [-0.3, 0.5], mk: 0.9 }, bhead: [0.3, 0.6, 0] });
  cm(cam, k, { tg: [0.02, 0.88, -0.3], yaw: [PI / 2 - 0.1, PI / 2 - 0.35], pitch: [14, 9], dist: [1.95, 1.65], fov: 36 }); hand(cam, t);
});
shot(S('h6') - 0.08, 'town', 'along the long shadow', (w, t, k, cam) => { // the tuft of hair is right there
  use(w, 'town', [big, milo]); dawnLight(w, V(-0.2, 0, 1.6), 3.4, LONG - 2); lookDuo(t, { bface: { mouth: 'flat', brow: -0.4, look: [0, -0.9] } });
  cm(cam, k, { tg: [-0.25, 0.05, 2.5], tg2: [-0.1, 0.4, 1.0], yaw: [0.55, 0.3], pitch: [36, 22], dist: [3.6, 4.7], fov: 44 }); hand(cam, t);
});
shot(Wd('h6', 4) - 0.05, 'town', 'so it was mine', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w); const u = t - Wd('h6', 4), q = smooth(0.35, 0.75, u);
  roadDuo(t, { bhead: [lerp(0.35, 0.3, q), lerp(-0.5, 0.75, q), 0], bface: { mouth: q < 0.5 ? 'soft' : 'o', big: 1 + 0.14 * q, pupil: 1 - 0.3 * q, brow: -0.9 * q, look: [lerp(-0.5, 0.6, q), -0.5], noblink: 1 }, mhead: [-0.4, -0.75, 0], mface: { mouth: 'soft', look: [-0.2, 0.6], brow: -0.3 } });
  cm(cam, k, { tg: [0.05, 1.02, 0.02], yaw: [PI / 2 - 0.05, PI / 2 + 0.12], pitch: [3, 3], dist: [2.9, 2.35], fov: 36 }); hand(cam, t);
});
shot(S('h7') - 0.12, 'town', 'until sunset', (w, t, k, cam) => { // the sun is the clock
  use(w, 'town', [milo]); dawnLight(w, V(0, 0, 0), 3, 12);
  act(milo, t, { at: [0.12, 0, -0.35], ry: 0.18, hand: { 1: [0.2, 0.42, 0.08], [-1]: [-0.2, 0.42, 0.08] }, head: [-0.22, -0.05, 0.05] }, { mouth: 'soft', look: [0, 0.5], brow: -0.35 });
  cm(cam, k, { tg: [0.1, 1.02, -0.35], tg2: [0.1, 1.05, -0.35], yaw: [0.12, -0.05], pitch: [-3, -4], dist: [3.3, 2.5], fov: 44 }); hand(cam, t); return { bloom: 0.5 };
});
shot(S('h8') - 0.08, 'town', 'he grabs his hand', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w); const u = t - S('h8'), q = easeOut(clamp((u - 0.1) / 0.25)), h = V(0.02, 0.62, -0.03);
  act(milo, t, { at: MILO0, ry: PI / 2, world: { [-1]: V(0.02, 0.56 + 0.06 * q, -0.05) }, curl: { [-1]: lerp(0.1, 0.75, q) } }, { mouth: 'o', big: 1.05 });
  act(big, t, { at: BIG0, ry: PI / 2, world: { 1: V(lerp(0.1, 0.02, q), lerp(0.95, 0.63, q), lerp(0.25, 0.0, q)) }, curl: { 1: lerp(0, 0.85, q) } }, { mouth: 'grit', brow: 0.8 }); void h;
  cm(cam, k, { tg: [0.02, 0.68, -0.03], yaw: [PI / 2 - 0.2, PI / 2 + 0.1], pitch: [8, 4], dist: [1.5, 1.2], fov: 38, e: easeOut }); shake(cam, t, hit(u, 0.28, 0.3) * 0.6);
});
shot(Math.max(S('h8') + 0.75, Wd('h8', 5) - 0.1), 'town', 'and they run', (w, t, k, cam) => {
  use(w, 'town', [big, milo, lady]); w.town.L.mood('dawn', 'day', 0.45); const u = t - S('h8') - 0.7, z = -2 - u * 4.6; w.town.L.sunAt(DAWN, 22, V(0, 0, z), 5);
  const b = [0.3, 0, z], m = [-0.28, 0, z + 0.3], h = V(0.02, 0.72, z + 0.16), g = step(big, u * 4.6, 0.95, 1);
  act(big, t, { at: b, ry: PI, gait: gait(big, g, { run: 1, stride: 0.95 }), world: { 1: h }, curl: { 1: 0.8 }, head: [0.05, 0, 0] }, { mouth: 'grit', brow: 0.7 });
  act(milo, t, { at: m, ry: PI, gait: gait(milo, step(milo, u * 4.6, 0.72, 1) + 0.3, { run: 1, stride: 0.72 }), world: { [-1]: h }, curl: { [-1]: 0.8 } }, { mouth: 'O', big: 1.08, mk: 0.8 });
  act(lady, t, { at: [2.6, 0, -9], ry: -0.6, hand: { [-1]: [-0.5, 1.7, 0.1] } }, { mouth: 'O' });
  cm(cam, k, { tg: [0, 0.8, z - 0.2], yaw: [PI + 0.5, PI - 0.1], pitch: [5, 9], dist: [4.4, 4.0], fov: 46 }); shake(cam, t, 0.25);
});

// 3. three near misses
const TC = () => Wd('a2', 6, true) + 0.16; // the piano hits the pavement
shot(S('a1') - 0.1, 'town', 'a piano', (w, t, k, cam) => {
  use(w, 'town', [O.piano]); w.town.L.mood('day'); w.town.L.sunAt(2.55, 44, V(4.8, 7, -17), 7); const u = t - S('a1'), sw = Math.sin(t * 3.1) * 0.16, dr = 0.35 * smooth(0.55, 0.7, u) + 0.05 * Math.sin(t * 40) * hit(u, 0.6, 0.3);
  const y = 7.0 - dr; O.piano.root.position.set(4.8 + sw * 0.4, y, -17 + sw); O.piano.root.rotation.set(0.3 + sw * 0.35, -0.62 + sw * 1.4, sw * 0.5, 'YXZ'); O.piano.hang(10.9 - y - 2.3);
  cm(cam, k, { tg: [4.8, 7.4, -17], tg2: [4.8, 7.7, -17], yaw: [-0.75, -0.45], pitch: [-34, -30], dist: [8.6, 6.4], fov: 46 }); shake(cam, t, hit(u, 0.6, 0.4) * 0.7);
});
shot(S('a2') - 0.12, 'town', 'Milo pets a cat', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.cat]); w.town.L.mood('day'); w.town.L.sunAt(2.55, 44, V(4.8, 0, -15), 4); w.town.door.rotation.y = 0; pianoDuo(w, t, { bhead: [-0.1, 0.75, 0], bface: { mouth: 'grit', brow: 0.4, look: [0.5, -0.4] } });
  cm(cam, k, { tg: [4.9, 0.72, -14.8], tg2: [4.95, 0.62, -14.72], yaw: [PI / 2 + 0.2, PI / 2 + 0.02], pitch: [9, 11], dist: [3.9, 3.2], fov: 40 }); hand(cam, t);
});
shot(TC() - 0.22, 'town', 'CRASH', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.cat, O.piano, O.puff]); w.town.L.mood('day'); w.town.L.sunAt(2.55, 44, V(4.8, 0, -16), 5); const c = t - TC(); pianoDuo(w, t, { c }); pianoFall(t, c);
  cm(cam, k, { tg: [4.7, 1.0, -16.0], tg2: [4.75, 0.9, -15.8], yaw: [-PI / 2 - 0.25, -PI / 2 - 0.12], pitch: [7, 9], dist: [6.6, 6.0], fov: 46, e: easeOut }); shake(cam, t, hit(c, 0, 0.6) * 2.4); return { flash: 0.55 * hit(c, 0, 0.18) };
});
shot(Wd('a2', 11) - 0.1, 'town', 'by an inch', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.piano, O.key]); w.town.L.mood('day'); w.town.L.sunAt(2.55, 44, V(4.8, 0, -16), 5); const c = t - TC(), u = t - Wd('a2', 11); pianoFall(t, Math.max(c, 1)); O.puff.root.visible = false; pianoDuo(w, t, { c, bface: { mouth: 'wobble', big: 1.2, pupil: 0.55, browUp: 1, noblink: 1 }, mface: { mouth: 'O', big: 1.1, look: [0.2, -0.3] } });
  const f = u - 0.15, y = f < 0 ? 2.6 : Math.max(0.15, 1.66 + 1.2 * f - 5 * f * f); O.key.root.position.set(4.66 - 0.0, f < 0 ? 1.62 + 5 * f * f : y, -15.0 - Math.max(0, f) * 0.5); O.key.root.rotation.set(f * 8, 0.4, f * 5);
  cm(cam, k, { tg: [4.72, 1.22, -14.75], yaw: [PI + 0.25, PI + 0.1], pitch: [3, 5], dist: [2.7, 2.35], fov: 42 }); hand(cam, t);
});
const truckAt = (w, t, z, x = -1.72) => { O.truck.root.position.set(x, 0.03 + Math.abs(noise1(t * 9)) * 0.06, z); O.truck.root.rotation.set(0, noise1(t * 1.7) * 0.06, noise1(t * 7) * 0.035); O.truck.roll(z);
  baker.root.visible = true; if (baker.root.parent !== O.truck.root) O.truck.root.add(baker.root); baker.pose({ at: [0.05, 0.78, 1.42], ry: 0, hipY: 0.5, foot: { [-1]: [-0.1, 0.1, -0.1, 0], 1: [0.1, 0.1, -0.1, 0] }, hand: { 1: [0.5 + Math.sin(t * 15) * 0.08, 1.35 + Math.cos(t * 15) * 0.06, 0.12], [-1]: [-0.5 + Math.cos(t * 14) * 0.08, 1.35 + Math.sin(t * 13) * 0.06, 0.12] }, elbow: { 1: [1, -0.2, 0], [-1]: [-1, -0.2, 0] }, curl: { 1: 0, [-1]: 0 } }); baker.face({ mouth: 'yell', big: 1.2, pupil: 0.6 }); };
shot(S('b1') - 0.1, 'town', 'the ice cream truck', (w, t, k, cam) => {
  use(w, 'town', [O.truck]); w.town.L.mood('day'); const u = t - S('b1') + 0.1, z = -6 + u * 9.5; w.town.L.sunAt(2.3, 48, V(-1, 0, z), 7); truckAt(w, t, z);
  cm(cam, k, { tg: [-1.4, 2.0, z + 0.4], yaw: [0.55, 0.12], pitch: [-3, -5], dist: [9.0, 5.6], fov: 50, e: lin }); shake(cam, t, 0.5 + k * 0.6);
});
const TP = () => Wd('b2', 6, true) + 0.3; // the truck is level with them
shot(S('b2') - 0.1, 'town', 'he ties his shoe', (w, t, k, cam) => { // look at the shoe: velcro
  use(w, 'town', [big, milo]); w.town.L.mood('day'); w.town.L.sunAt(2.3, 48, V(-3.7, 0, CURB), 3); curbDuo(t, { bhead: [0.35, 0.7, 0], bface: { mouth: 'flat', brow: 0.3, look: [0.5, -0.6] }, mhead: [-0.12, 0.1, 0.1], mface: { mouth: 'smile', look: [0.35, -0.55] } });
  cm(cam, k, { tg: [-3.6, 0.42, CURB - 0.08], tg2: [-3.55, 0.5, CURB - 0.1], yaw: [PI / 2 + 0.3, PI / 2 + 0.02], pitch: [6, 7], dist: [3.7, 3.3], fov: 42 }); hand(cam, t);
});
shot(TP() - 0.42, 'town', 'WHOOSH', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.truck]); w.town.L.mood('day'); w.town.L.sunAt(2.3, 48, V(-3, 0, CURB), 6); const c = t - TP(), z = CURB + c * 17; truckAt(w, t, z); curbDuo(t, { c: c + 0.1, bface: { mouth: c > -0.15 ? 'yell' : 'flat', big: c > -0.15 ? 1.2 : 1, pupil: c > -0.15 ? 0.6 : 1 }, mface: { mouth: 'o', look: [-0.8, 0] }, mhead: [0, 0.2, 0] });
  cm(cam, k, { tg: [-3.4, 1.05, CURB], yaw: [PI / 2 - 0.1, PI / 2 + 0.12], pitch: [6, 8], dist: [7.0, 5.0], fov: 46 }); shake(cam, t, Math.exp(-Math.abs(c) * 4) * 1.8);
});
shot(TP() + 0.62, 'town', 'by a hair', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.scoop]); w.town.L.mood('day'); w.town.L.sunAt(2.3, 48, V(-3.7, 0, CURB), 3); const u = t - TP() - 0.62, f = clamp(u / 0.32), on = f >= 1;
  curbDuo(t, { c: 0.8 + u, k: 0.35, bjolt: u - 0.32, bface: on ? { mouth: 'flat', open: 0.55, look: [0, 0.9] } : { mouth: 'O', big: 1.2, pupil: 0.6 }, bhead: [on ? 0.06 * hit(u, 0.32, 0.4) : 0, 0, 0], mhead: [-0.35, -0.7, 0], mface: { mouth: 'grin', look: [-0.3, 0.6] } });
  big.root.updateMatrixWorld(true); const hd = headW(big); O.scoop.root.position.set(hd.x + 0.03, hd.y + lerp(1.3, big.L.R * 1.22, f * f), hd.z); O.scoop.root.scale.set(1 + 0.25 * hit(u, 0.32, 0.4), 1 - 0.3 * hit(u, 0.32, 0.4), 1); O.scoop.root.rotation.z = 0.25;
  cm(cam, k, { tg: [-3.6, 1.2, CURB + 0.1], yaw: [PI / 2 - 0.12, PI / 2 + 0.05], pitch: [2, 4], dist: [2.9, 2.5], fov: 42 }); hand(cam, t);
});
const TD = () => E('c2', 0.06); // the donut lands
const late = (w, c = V(-5, 0, -30), r = 4.5) => { w.town.L.mood('day', 'late', 0.75); w.town.L.sunAt(0.75, 34, c, r); };
shot(S('c1') - 0.1, 'town', 'the giant donut', (w, t, k, cam) => {
  use(w, 'town', [O.donut]); late(w, V(-8, 7, -30), 6); const u = t - S('c1'), d = T.c1[1], q = easeIn(clamp((u - d * 0.45) / (d * 0.6))), wob = Math.sin(t * 9) * 0.05 * smooth(0, 0.3, u);
  O.donut.root.position.set(-8.9 + q * 1.6, 8.4 + Math.sin(q * PI) * 0.1 - q * q * 1.0, -30); O.donut.root.rotation.set(0, 0, -PI / 2 + wob + q * 1.05);
  cm(cam, k, { tg: [-8.6, 7.4, -30], tg2: [-7.6, 6.9, -30], yaw: [PI / 2 + 0.5, PI / 2 + 0.15], pitch: [-32, -38], dist: [10.5, 8.6], fov: 48 }); shake(cam, t, 0.2 + q);
});
shot(S('c2') - 0.1, 'town', 'stand right here', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); late(w); const u = t - S('c2'), p = smooth(0.25, 0.85, u);
  donutDuo(t, { pull: p, point: u > 0.15, mhead: [0.15, -0.5, 0], mface: { mouth: u < 0.3 ? 'soft' : 'o', brow: 0.5, look: [-0.3, 0.3] }, bhead: [0.35, 0.5, 0], bface: { mouth: 'o', brow: -0.3, look: [0.4, -0.7] } });
  cm(cam, k, { tg: [-4.95, 0.85, -29.9], yaw: [PI / 2 - 0.3, PI / 2 - 0.05], pitch: [12, 8], dist: [4.4, 3.5], fov: 42 }); hand(cam, t);
});
shot(Wd('c2', 5) - 0.12, 'town', 'it falls', (w, t, k, cam) => { // from above: the donut drops away from us, over them
  use(w, 'town', [big, milo, O.donut, O.puff]); late(w); const c = t - TD(); donutDuo(t, { mhead: [-0.9, 0, 0], bhead: c > -0.35 ? [-0.9, 0, 0] : [0.1, 0.2, 0], mface: { mouth: 'soft', look: [0, 1] }, bface: { mouth: 'O', big: 1.2, pupil: 0.6, look: [0, 1], mk: 1.1 } });
  const y = c < 0 ? 0.6 + 14 * c * c : 0.6 + 0.12 * Math.abs(Math.sin(c * 12)) * Math.exp(-c * 6); O.donut.root.position.set(DON[0], y, DON[2]); O.donut.root.rotation.set(0, t * 0.0 + Math.min(0, c) * 1.2, 0); O.puff.root.position.set(DON[0], 0.12, DON[2]); O.puff.burst(c, { r: 3.2, up: 0.5, size: 0.38, life: 0.7 });
  cm(cam, k, { tg: [-4.6, 0.6, -30], yaw: [PI / 2 - 0.2, PI / 2], pitch: [66, 56], dist: [7.4, 6.2], fov: 48, e: easeOut }); shake(cam, t, hit(c, 0, 0.5) * 2.0);
});
shot(TD() + 0.5, 'town', 'in the hole', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.donut]); late(w); const u = t - TD() - 0.5; O.donut.root.position.set(DON[0], 0.6, DON[2]); O.donut.root.rotation.set(0, 0, 0);
  donutDuo(t, { bhead: [0.05, 0.45 * smooth(0.25, 0.5, u), 0], mhead: [0, -0.45 * smooth(0.35, 0.6, u), 0], bface: { mouth: u < 0.5 ? 'wobble' : 'grin', big: u < 0.5 ? 1.2 : 1, pupil: u < 0.5 ? 0.6 : 1 }, mface: { mouth: 'smile' }, bpose: { hand: { [-1]: [-0.4, 1.2, 0.1] }, jolt: u - 0.05, hop: 0.05 } });
  cm(cam, k, { tg: [-4.95, 1.05, -30], yaw: [PI / 2 - 0.35, PI / 2 - 0.15], pitch: [13, 10], dist: [4.9, 4.2], fov: 42 }); hand(cam, t);
});

// 4. the proud walk
const walkers = (t, z, o = {}) => { const b = [0.3, 0, z], m = [-0.3, 0, z + 0.05], h = joined(b, m, 0.6), g = z * 0.58; // walking to +z, into the light from behind
  act(big, t, { at: b, ry: 0, gait: gait(big, g / 0.6, { stride: 0.6 }), world: { [-1]: h }, curl: { [-1]: 0.8 }, head: o.bhead || [0, 0, 0], ...(o.bpose || {}) }, o.bface || { mouth: 'grin' });
  act(milo, t, { at: m, ry: 0, gait: gait(milo, g / 0.46 + 0.2, { stride: 0.46 }), world: { 1: h }, curl: { 1: 0.8 }, head: o.mhead || [0, 0, 0] }, o.mface || { mouth: 'soft' }); };
const lateWalk = (w, z, el = 20) => { w.town.L.mood('late', 'sunset', 0.25); w.town.L.sunAt(PI + 0.16, el, V(0, 0, z + 0.8), 4); };
shot(S('m1') - 0.12, 'town', 'the hero', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); const z = 8 + (t - S('m1')) * 1.1; lateWalk(w, z); walkers(t, z, { bhead: [-0.12, 0, 0], bface: { mouth: 'grin', open: k > 0.55 ? 0 : 1, shut: 'happy' }, bpose: { hand: { 1: [0.34, 0.98, 0.08] }, curl: { 1: 1, [-1]: 0.8 } }, mhead: [-0.3, 0.55, 0], mface: { mouth: 'soft', look: [0.4, 0.5] } });
  cm(cam, k, { tg: [0.0, 0.72, z + 0.2], tg2: [0.05, 0.86, z + 0.1], yaw: [-0.4, 0.2], pitch: [11, 6], dist: [5.0, 3.7], fov: 42, e: lin }); hand(cam, t, 1.5);
});
shot(S('m2') - 0.08, 'town', 'he never let go', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); const z = 13 + (t - S('m2')) * 1.1; lateWalk(w, z, 16); walkers(t, z);
  cm(cam, k, { tg: [0, 0.62, z], yaw: [PI - 0.35, PI - 0.1], pitch: [8, 5], dist: [1.7, 1.45], fov: 40, e: lin }); hand(cam, t, 2);
});
shot(S('m3') - 0.08, 'town', 'he never asked', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); const u = t - S('m3'), z = 17 + u * 1.0; lateWalk(w, z, 14); const q = smooth(0.7, 1.15, u) - smooth(1.9, 2.3, u);
  walkers(t, z, { mhead: [lerp(0.08, -0.36, q), 0.6 * q, 0], mface: { mouth: 'soft', brow: -0.7, look: [0.4 * q, 0.55 * q - 0.2] }, bface: { mouth: 'smile' } });
  cm(cam, k, { tg: [-0.2, 0.76, z], yaw: [-0.12, 0.12], pitch: [6, 3], dist: [2.9, 2.0], fov: 40, e: lin }); hand(cam, t, 1.5);
});

// 5. the bridge
shot(S('t1') - 0.2, 'bridge', 'the old bridge', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 10, V(0.5, 0, 0), 9, ['late', 'sunset', 0.8]); edgeDuo(t, { bhead: [0, 0.15, 0] });
  cm(cam, k, { tg: [-0.7, 1.15, 1.15], tg2: [-0.1, 0.45, BW], yaw: [1.68, 0.62], pitch: [7, 7], dist: [7.6, 4.8], fov: [50, 42], e: (x) => smooth(0, 1, x) }); hand(cam, t); return { bloom: 0.42 };
});
shot(S('t2') - 0.12, 'bridge', 'waving at a duck', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo, O.duck]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 10, V(0, 0, 1), 4); const u = t - S('t2');
  edgeDuo(t, { mw: smooth(0.1, 0.35, u), mface: { mouth: 'grin' }, mhead: [0.25, 0, 0], bhead: [0.25, 0.1, 0], bface: { mouth: 'smile', look: [0, -0.6] } });
  O.duck.root.position.set(1.15 - u * 0.4, -3.62 + Math.sin(t * 3) * 0.03, 14.5); O.duck.root.rotation.y = -PI / 2 - 0.2; O.duck.h.rotation.y = 1.9; O.duck.root.scale.setScalar(3.4);
  cm(cam, k, { tg: [-0.05, 0.1, 2.0], tg2: [-0.05, 0.15, 2.0], yaw: [PI - 0.2, PI - 0.06], pitch: [29, 26], dist: [5.4, 4.8], fov: 46 }); hand(cam, t);
});
const PLANK = { tg: [0.75, 0.1, 0.45], tg2: [0.7, 0.15, 0.5], yaw: [PI - 0.7, PI - 0.76], pitch: [44, 41], dist: [5.6, 5.1], fov: 44 }; // the shadow on the planks, the two of them behind it
const plankSun = (w) => { w.bridge.mood('late', 'sunset', 0.75); return w.bridge.L.sunAt(-0.77, 21, V(0.6, 0, 0.5), 3); }; // from in front of them: Milo's whole outline, arm and all, falls across the deck
shot(Wd('t2', 5) - 0.08, 'bridge', 'the shadow waved too', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; plankSun(w); edgeDuo(t, { mtwist: -0.55, mw: 1, bhead: [0.1, -0.2, 0], mface: { mouth: 'grin' } }); cm(cam, k, PLANK); hand(cam, t);
});
shot(S('t3') - 0.15, 'bridge', 'so I waved', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 12.5, V(0, 0, 1), 3); const u = t - S('t3');
  edgeDuo(t, { apart: 1, bw: smooth(0.05, 0.35, u), bface: { mouth: 'grin', look: [0.9, -0.1] }, bhead: [0.05, 0.55, 0.06], mhead: [0.1, 0.4, 0], mface: { mouth: 'soft', look: [0.6, 0.2], brow: -0.5 } });
  cm(cam, k, { tg: [0.05, 0.62, BW], yaw: [0.42, 0.28], pitch: [5, 4], dist: [3.3, 2.9], fov: 40 }); hand(cam, t);
});
shot(E('t3', 0.12), 'bridge', "the shadow didn't", (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; plankSun(w); const u = t - E('t3', 0.12);
  edgeDuo(t, { apart: 1, mtwist: -0.55, bw: 1, bhead: [0.2, 1.1, 0], bface: { mouth: u < 0.9 ? 'grin' : 'o', look: [0.6, -0.4] }, mhead: [0.35, 0, 0], mface: { mouth: 'sad', brow: -0.8, look: [0, -0.8] } });
  cm(cam, k, { ...PLANK, tg2: [0.75, 0.05, 0.3], dist: [5.3, 4.2], pitch: [43, 47], e: lin }); hand(cam, t, 0.6); return { vignette: 0.22 + 0.4 * k, sat: 1.06 - 0.25 * k };
});
shot(E('t4', 0.02), 'bridge', 'his face', (w, t, k, cam) => { // a dolly zoom: the world slides away behind him
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 11, V(0, 0, 1), 3); const u = t - E('t4');
  edgeDuo(t, { apart: 1, bw: lerp(1, 0.55, smooth(0.2, 0.9, u)), bhead: [0.05, 0.42, 0], bface: { mouth: 'o', mk: 0.8, big: 1 + 0.2 * smooth(0, 0.2, u), pupil: 1 - 0.5 * smooth(0, 0.25, u), brow: -1, browUp: 0.6, look: [0.35, -0.2], noblink: 1 }, mhead: [0.4, 0, 0] });
  const f = lerp(30, 72, easeOut(k)), hd = headW(big); const d = 0.78 / Math.tan(THREE.MathUtils.degToRad(f / 2)); cm(cam, 0, { tg: [hd.x, hd.y - 0.04, hd.z], yaw: 0.5, pitch: 2, dist: d, fov: f }); return { vignette: 0.6, sat: 0.85 };
});

// 6. what really happened
shot(S('r1') - 0.15, 'town', 'memory: whose shadow', (w, t, k, cam) => { // Milo steps aside, and the shadow goes with him
  use(w, 'town', [big, milo]); dawnLight(w, V(0.3, 0, 1.6), 3.6, LONG); const u = t - S('r1'), q = smooth(0.45, 1.5, u), m = [1.05 * q, 0, -0.42 + 0.3 * q];
  lookDuo(t, { apart: q > 0.02, miloAt: m, mpose: q > 0.02 && q < 0.98 ? { foot: { [-1]: [-0.11 + 0.1 * Math.sin(q * 12), 0.05 * Math.max(0, Math.sin(q * 12)), 0, 0], 1: [0.11 + 0.1 * Math.sin(q * 12), 0.05 * Math.max(0, -Math.sin(q * 12)), 0, 0] } } : {}, bhead: [0.45, 0.35 * q, 0] });
  cm(cam, k, { tg: [0.1, 0, 2.1], tg2: [0.4, 0, 2.05], yaw: 0, pitch: [72, 68], dist: [7.2, 6.8], fov: 46 }); return memory;
});
shot(Wd('r1', 7) - 0.05, 'town', 'memory: the tuft', (w, t, k, cam) => {
  use(w, 'town', [milo]); dawnLight(w, V(0.9, 0, 1.8), 2.6, LONG); act(milo, t, { at: [1.05, 0, -0.3], ry: 0.05, hand: { [-1]: [-0.36, 0.5, 0.04], 1: [0.34 + 0.05 * Math.sin(t * 9), 1.0, 0.05] }, elbow: { 1: [1, -0.2, 0] }, curl: { 1: 0.02 }, spread: { 1: 0.3 }, head: [0, 0, 0.05] }, { mouth: 'soft' });
  cm(cam, k, { tg: [0.7, 0.0, 2.45], tg2: [0.85, 0.15, 1.35], yaw: [0.12, -0.05], pitch: [58, 40], dist: [3.6, 4.5], fov: 44 }); return memory;
});
shot(S('r2') - 0.1, 'town', 'it was never mine', (w, t, k, cam) => {
  use(w, 'town', [big]); dawnLight(w, V(0, 0, 1.2), 1.5); // (a small light box: a far lamp must not throw its shadow into the one shot without any)
  act(big, t, { at: [0, 0, 0], ry: 0.12, head: [0.5, 0, 0], hand: { 1: [0.24, 0.6, 0.12], [-1]: [-0.24, 0.6, 0.12] }, curl: { 1: 0.05, [-1]: 0.05 } }, { mouth: 'soft', look: [0, -1], brow: -0.8 });
  cm(cam, k, { tg: [0, 0.6, 0.6], yaw: [0.05, -0.05], pitch: [34, 38], dist: [4.6, 6.6], fov: 42 }); return memory;
});
shot(S('r3') - 0.12, 'town', 'memory: Milo sees it', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); dawnLight(w, V(-6.5, 0, 0.8), 4.5); const u = t - S('r3'), q = smooth(0.35, 0.65, u), q2 = smooth(1.05, 1.5, u);
  doorDuo(w, t, 2.55, { moving: 0, mhead: [lerp(0.05 + 0.4 * q, -0.32, q2), lerp(-0.35 * q, -0.6, q2), 0], mface: { mouth: q2 > 0.5 ? 'wobble' : q > 0.4 ? 'o' : 'smile', look: [-0.35 * q, lerp(-0.9 * q, 0.6, q2)], brow: -1 * q, big: 1 + 0.12 * q, wet: q2 > 0.5 ? 1 : 0, noblink: 1 }, bface: { mouth: 'grin' }, bhead: [0, -0.3, 0] });
  cm(cam, k, { tg: [-6.1, 0.95, -0.1], yaw: [PI / 2 - 0.2, PI / 2 - 0.02], pitch: [3, 5], dist: [2.8, 2.0], fov: 40 }); hand(cam, t); return memory;
});
shot(S('r4') - 0.1, 'town', 'memory: he pulls me back', (w, t, k, cam) => {
  use(w, 'town', [big, milo, O.cat, O.piano, O.puff]); w.town.L.mood('day'); w.town.L.sunAt(2.55, 44, V(4.8, 0, -15.6), 5); const u = t - S('r4'), hitT = 1.15, c = (u - hitT) * 0.55; // slow motion
  const p = smooth(0.35, 0.95, u); pianoDuo(w, t * 0.55, { c: -1, mhead: [-0.45, -0.75, 0], mface: { mouth: 'grit', brow: 0.6, look: [-0.4, 0.8] } });
  const b = [4.62, 0.12, -15.55 + 0.6 * p], h = V(4.74, 0.78, -14.85 + 0.25 * p); act(big, t, { at: b, ry: PI, lean: lerp(0.28, -0.42, p), foot: { [-1]: [-0.07, 0.12 * Math.sin(p * PI), lerp(0.34, 0.1, p), -0.2 * p], 1: [0.07, 0, lerp(-0.2, -0.1, p), 0.5 * (1 - p)] }, world: { [-1]: h }, hand: { 1: [0.4, 0.95 + 0.2 * p, 0.3 - 0.1 * p] }, curl: { [-1]: 0.8, 1: 0 }, head: [0, 0, 0] }, { mouth: p > 0.4 ? 'O' : 'smile', big: 1 + 0.15 * p });
  act(milo, t, { at: [4.95, 0.12, -14.4], ry: PI - 0.35, ...crouch(milo, 0.35 + 0.25 * p), lean: lerp(0.2, -0.25, p), world: { [-1]: h }, curl: { [-1]: 0.9 }, hand: { 1: [0.24, 0.5, 0.14] }, head: [-0.35 + 0.25 * p, 0, 0] }, { mouth: 'grit', brow: 0.9, look: [0, 0.8 - p] });
  O.piano.root.position.set(PIA[0], PIA[1], PIA[2]); pianoFall(t, c); cm(cam, k, { tg: [4.6, 1.0, -15.5], yaw: [-PI / 2 - 0.5, -PI / 2 - 0.3], pitch: [5, 7], dist: [5.6, 4.8], fov: 46 }); shake(cam, t, hit(u, hitT, 0.5) * 1.6); return memory;
});
shot(S('r5') - 0.1, 'town', 'memory: velcro', (w, t, k, cam) => {
  use(w, 'town', [big, milo]); w.town.L.mood('day'); w.town.L.sunAt(2.3, 48, V(-3.7, 0, CURB), 2.2); const u = t - S('r5'); curbDuo(t, { mhead: [0.1, 0.55, 0], mface: { mouth: 'grit', look: [0.9, 0.1], brow: 0.3 } });
  cm(cam, u / T.r5[1], { tg: [-3.6, 0.62, CURB - 0.32], tg2: [-3.62, 0.17, CURB - 0.36], yaw: [PI / 2 - 0.1, PI / 2 - 0.55], pitch: [6, 24], dist: [1.9, 0.72], fov: 40, e: (x) => smooth(0.1, 0.62, x) }); hand(cam, t); return memory;
});
shot(S('r6') - 0.1, 'town', 'memory: stand right here', (w, t, k, cam) => { // he watches it fall and moves his brother under the hole
  use(w, 'town', [big, milo, O.donut]); late(w); const u = t - S('r6'), p = smooth(0.15, 0.7, u); donutDuo(t, { pull: p, mhead: [-0.75, 0.0, 0], mface: { mouth: 'grit', brow: 0.7, look: [0, 1], noblink: 1 }, bhead: [0.1, 0.3, 0], bface: { mouth: 'o' } });
  O.donut.root.position.set(DON[0], 6.4 - 1.15 * u, DON[2]); O.donut.root.rotation.set(0.1, 0, 0.12);
  cm(cam, k, { tg: [-5.0, 1.75, -30], tg2: [-5.0, 1.6, -30], yaw: [PI / 2 - 0.2, PI / 2 + 0.1], pitch: [-24, -22], dist: [4.6, 4.0], fov: 56 }); hand(cam, t); return memory;
});
shot(S('r7') - 0.2, 'bridge', "I wasn't saving him", (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 8.5, V(0, 0, 1), 3, ['sunset', 'sunset', 0]); edgeDuo(t, { apart: 0, bhead: [0.3, -0.75, 0], bface: { mouth: 'wobble', brow: -1, wet: 1, look: [-0.5, -0.4] }, mhead: [-0.1, 0.35, 0], mface: { mouth: 'soft', brow: -0.6, look: [0.6, 0.4] } });
  cm(cam, k, { tg: [-0.08, 0.6, BW], yaw: [0.35, 0.2], pitch: [6, 4], dist: [3.4, 3.0], fov: 38 }); hand(cam, t);
});
shot(Wd('r7', 4) - 0.08, 'bridge', 'he was saving me', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 8, V(0, 0, 1), 3, ['sunset', 'sunset', 0]); const u = t - Wd('r7', 4); edgeDuo(t, { bhead: [0.3, -0.75, 0], mhead: [-0.22, 0.62, 0.05], mface: { mouth: u > 0.5 ? 'smile' : 'soft', brow: -0.8, wet: 1, look: [0.35, 0.45], tear: clamp((u - 0.3) / 1.1) * 0.9, noblink: 1 } });
  cm(cam, k, { tg: [-0.4, 0.62, BW - 0.1], yaw: [0.62, 0.5], pitch: [3, 5], dist: [1.75, 1.45], fov: 38 }); hand(cam, t);
});

// 7. half of mine
shot(S('k1') - 0.12, 'bridge', 'the crack', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 15, V(0.3, 0, 0.4), 4, ['sunset', 'sunset', 0]); const c = t - CR(); w.bridge.breakAt(BT(t), X0, X1);
  const up = smooth(0.15, 0.6, c); act(milo, t, { at: [-0.75, 0, 0.75 - 0.2 * up], ry: 1.0, ...crouch(milo, 1 - up), hand: { 1: [0.36, 0.8, 0.1], [-1]: [-0.36, 0.8, 0.1] } }, { mouth: 'O', big: 1.2, pupil: 0.6 }); act(big, t, { at: [0.35, 0, 0.75 - 0.15 * up], ry: -0.9, ...crouch(big, 1 - up), hand: { 1: [0.42, 1.05, 0.1], [-1]: [-0.42, 1.05, 0.1] } }, { mouth: 'yell', big: 1.2, pupil: 0.6, look: [0, -0.7] });
  cm(cam, k, { tg: [-0.1, 0.35, 0.4], tg2: [-0.1, 0.6, 0.4], yaw: [0.5, 0.25], pitch: [30, 22], dist: [4.4, 5.4], fov: 44, e: easeOut }); shake(cam, t, 0.6 + 2.2 * hit(c, 0, 0.6));
});

shot(S('k2') - 0.1, 'bridge', 'the push', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 15, V(0.6, 0, 0.2), 4.5, ['sunset', 'sunset', 0]); w.bridge.breakAt(BT(t), X0, X1);
  const u = t - PU(), q = easeOut(clamp(u / 0.45)), r = smooth(0.12, 0.62, u), mx = lerp(-0.55, -1.75, q), b = [lerp(-0.02, 1.9, r), 0.3 * Math.sin(r * PI), 0.35 * (1 - r)]; // he shoves Milo off to the sun's side and is thrown back himself
  act(milo, t, { at: [mx, 0.12 * Math.sin(q * PI), 0.3], ry: PI / 2, lean: lerp(0, -0.5, Math.sin(q * PI)), hipY: 0.18 * q, foot: { [-1]: [-0.09, 0, 0.28 * q, -0.4 * q], 1: [0.09, 0, 0.1 * q, -0.2 * q] }, hand: { 1: [0.34, 0.75, 0.3], [-1]: [-0.34, 0.8, 0.32] }, curl: { 1: 0, [-1]: 0 } }, { mouth: 'yell', big: 1.2, pupil: 0.65, brow: -0.8 });
  act(big, t, { at: b, ry: -PI / 2, lean: lerp(0.4 * smooth(-0.3, 0, u), -0.35, r), hipY: 0.08 + 0.12 * r, foot: { [-1]: [-0.09, 0, 0.18, 0], 1: [0.09, 0, -0.24, 0.5] }, hand: { 1: [0.12, 0.92, lerp(0.16, 0.44, smooth(-0.15, 0.03, u))], [-1]: [-0.12, 0.92, lerp(0.16, 0.44, smooth(-0.15, 0.03, u))] }, curl: { 1: 0, [-1]: 0 } }, { mouth: 'grit', brow: -0.4, big: 1.08 });
  cm(cam, k, { tg: [-0.35, 0.75, 0.2], tg2: [0.45, 0.55, 0.15], yaw: [0.75, 1.16], pitch: [12, 15], dist: [5.2, 6.6], fov: 46 }); shake(cam, t, 0.7 + hit(u, 0, 0.4));
});
shot(Wd('k2', 7) - 0.1, 'bridge', 'not taking him with me', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 13, V(3, 0, 0), 3.5, ['sunset', 'sunset', 0]); apart(w, t, { reach: 0.2, bhead: [-0.12, 0.25 * noise1(t * 0.6), 0], bface: { mouth: 'soft', brow: -1, wet: 1, worry: 0.6, look: [0, 0.1], tear: clamp((t - Wd('k2', 7)) / 1.5) * 0.7 } });
  cm(cam, k, { tg: [2.65, 0.78, 0.0], yaw: [-PI / 2 + 0.5, -PI / 2 + 0.3], pitch: [6, 3], dist: [2.6, 2.0], fov: 40 }); hand(cam, t);
});
shot(S('k3') - 0.12, 'bridge', "he couldn't reach me", (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, lerp(12.5, 11.5, k), V(1, 0, 0), 5, ['sunset', 'sunset', 0]); apart(w, t, { reach: easeOut(clamp((t - S('k3')) / 0.6)) * (1.5 + 0.12 * Math.sin(t * 5)), blean: 0.2, bhand: [-0.16, 0.62 + 0.03 * Math.sin(t * 4.3), 0.62], bhead: [-0.2, 0.1, 0], mface: { mouth: 'grit', brow: -0.6, wet: 1, worry: 0.6, tear: 0.6 } });
  cm(cam, k, { tg: [0.85, 0.75, 0.3], tg2: [0.85, 0.75, 0.32], yaw: [PI / 2 - 0.42, PI / 2 - 0.3], pitch: [14, 11], dist: [7.0, 6.2], fov: 46 }); hand(cam, t);
});
shot(S('k4') - 0.35, 'bridge', 'but his shadow could', (w, t, k, cam) => { // the sun sinks, so the shadow grows, all the way over
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, lerp(26, 16.5, ease(k)), V(2.0, 0, 0), 3.0, ['sunset', 'sunset', 0]); apart(w, t, { high: 1, blean: 0.42, bhead: [0.3, 0, 0], bface: { mouth: 'o', brow: -0.8, wet: 1, look: [0, -0.8] } });
  cm(cam, k, { tg: [1.9, 0.1, 0.15], tg2: [2.15, 0.12, 0.1], yaw: [-0.5, -0.25], pitch: [48, 40], dist: [4.8, 3.7], fov: 44 }); hand(cam, t);
});
shot(S('k5') - 0.25, 'bridge', 'half of mine', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, 7, V(-1, 0, 0), 3, ['sunset', 'sunset', 0]); const u = t - S('k5'); apart(w, t, { high: 1, mhead: [0.05, 0, 0.05], mface: { noblink: 1, mouth: u > 0.5 ? 'grin' : 'soft', mk: 0.85, brow: -0.9, wet: 1, tear: clamp(0.3 + u * 0.5), look: [0, 0] } });
  cm(cam, k, { tg: [MB[0], 0.98, MB[2]], yaw: [PI / 2 + 0.16, PI / 2 + 0.03], pitch: [-2, -3], dist: [2.3, 1.85], fov: 42 }); hand(cam, t); return { bloom: 0.6 };
});
shot(Wd('k5', 5) - 0.12, 'bridge', 'the shadow covers him', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; evening(w, lerp(9, 2.6, ease(k * 1.15)), V(2.8, 0.3, 0), 2.6, ['sunset', 'sunset', 0]); big.root.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); apart(w, t, { high: 1, blean: 0.1, bhead: [-0.12, 0, 0], bface: { mouth: 'cry', brow: -1, wet: 1, worry: 0.6, tear: 0.95, look: [0, 0.2], noblink: 1 } });
  cm(cam, k, { tg: [2.6, 0.72, 0.05], yaw: [-PI / 2 + 0.55, -PI / 2 + 0.35], pitch: [16, 10], dist: [3.3, 2.7], fov: 42 }); hand(cam, t);
});
shot(S('k6') - 0.15, 'bridge', 'the sun goes down', (w, t, k, cam) => {
  use(w, 'bridge', [big, milo]); w.bridge.reset(); w.bridge.water.material.uniforms.uT.value = t; const u = t - S('k6'), d = T.k6[1], el = lerp(4.6, -2.6, smooth(-0.1, d + 0.35, u)); w.bridge.mood('sunset', 'dusk', smooth(d * 0.45, d + 0.55, u)); w.bridge.L.sunAt(SUNB - 0.08, Math.max(4, el + 3), V(1, 0, 0), 6, el);
  apart(w, t, { high: 1, blean: 0.05, bhead: [-0.1, 0, 0], bhand: [-0.16, 0.95, 0.36] });
  cm(cam, k, { tg: [0.6, 1.05, 0.25], tg2: [0.3, 1.2, 0.25], yaw: [PI / 2 + 0.03, PI / 2 - 0.03], pitch: [7, 5], dist: [7.6, 6.7], fov: 46 }); hand(cam, t); return { fade: smooth(d + 0.55, d + 1.05, u), bloom: 0.5 };
});

// 8. nineteen years later
const eve = (w, z, el = 13, r = 5) => { w.town.L.mood('late', 'sunset', 0.7); w.town.L.sunAt(DAWN + 0.12, el, V(0, 0, z + 1.6), r); w.town.door.rotation.y = 0; };
function manShade(t, a, o = {}) { // his shadow: two kids, hand in hand (each stands where he stands, so they start at his feet)
  const b = [a[0] + 0.24, 0, a[2]], m = [a[0] - 0.34, 0, a[2]], h = joined(b, m, 0.6), g = o.g ?? null, gb = g === null ? {} : gait(sBig, g, { stride: 0.5 }), gm = g === null ? {} : gait(sMilo, g * 1.3, { stride: 0.4 });
  sBig.pose({ ...idle(sBig, t, 1), ...gb, at: b, ry: 0.0, hand: { ...(gb.hand || {}), }, world: { [-1]: h }, curl: { [-1]: 0.8 } });
  const wv = o.wave || 0; sMilo.pose({ ...idle(sMilo, t, 4), ...gm, at: m, ry: 0.0, hand: { ...(gm.hand || {}), ...(wv ? { [-1]: [-0.4 - 0.05 * Math.sin(t * 9) * wv, lerp(0.42, 0.88 + 0.09 * Math.sin(t * 9), wv), 0.02] } : {}) }, elbow: wv ? { [-1]: [-1, -0.2, 0] } : undefined, curl: { [-1]: wv ? 0 : 0.4, 1: 0.8 }, spread: { [-1]: 0.3 }, world: { 1: h } });
}
shot(S('e1') - 0.55, 'town', 'thirty now', (w, t, k, cam) => {
  use(w, 'town', [man]); const u = t - S('e1') + 0.55, z = 20 + u * 1.15; eve(w, z, 14, 4); act(man, t, { at: [0, 0, z], ry: 0, gait: gait(man, step(man, u * 1.15, 0.8), { stride: 0.8, lift: 0.1 }), head: [0, 0, 0] }, { mouth: 'smile' });
  cm(cam, u / 1.5, { tg: [0, 0.18, z + 0.1], tg2: [0, 1.72, z], yaw: [0.55, 0.3], pitch: [6, 1], dist: [2.0, 2.3], fov: 42, e: (x) => smooth(0.25, 1, x) }); hand(cam, t); return { fade: 1 - smooth(0, 0.35, u) };
});
shot(S('e2') - 0.12, 'town', 'every Sunday', (w, t, k, cam) => {
  use(w, 'town', [man, O.phone, lady]); const u = t - S('e2'), z = 26 + u * 0.95; eve(w, z, 14, 4); act(man, t, { at: [0, 0, z], ry: 0.1, gait: gait(man, step(man, u * 0.95, 0.7), { stride: 0.7 }), hand: { 1: [0.27, 1.66, 0.1] }, elbow: { 1: [1, -0.6, 0.3] }, curl: { 1: 0.7 }, head: [0.02, 0.1, 0.12] }, u < 1.2 ? { mouth: 'smile' } : { mouth: 'grin', open: u < 2.1 ? 0 : 1, shut: 'happy' });
  const h = handW(man, 1); O.phone.root.position.set(h.x - 0.03, h.y + 0.05, h.z + 0.02); O.phone.root.rotation.set(0.15, 0, -0.15); act(lady, t, { at: [-1.7, 0, z - 7 + u * 0.3], ry: 0, gait: gait(lady, step(lady, u * 1.25, 0.6), { stride: 0.6 }) }, { mouth: 'smile' });
  cm(cam, k, { tg: [0, 1.62, z], yaw: [0.5, 0.2], pitch: [3, 2], dist: [2.5, 2.2], fov: 42, e: lin }); hand(cam, t, 1.4);
});
shot(S('e3') - 0.15, 'town', 'look at my shadow', (w, t, k, cam) => {
  use(w, 'town', [man, sBig, sMilo]); const u = t - S('e3'), d = T.e3[1], z = 31; eve(w, z + 0.4, 19, 4.4); act(man, t, { at: [0, 0, z], ry: 0.15, head: [0.35 * smooth(d * 0.55, d * 0.8, u), 0, 0], }, { mouth: 'smile', look: [0, -0.7 * smooth(d * 0.55, d * 0.8, u)] }); manShade(t, [0, 0, z]);
  cm(cam, k, { tg: [0, 1.55, z], tg2: [0, 0.9, z + 0.6], yaw: [-0.55, -0.12], pitch: [3, 14], dist: [3.0, 5.2], fov: 42, e: (x) => smooth(0.35, 1, x) }); hand(cam, t);
});
shot(S('e4') - 0.3, 'town', "it's still holding his hand", (w, t, k, cam) => {
  use(w, 'town', [man, sBig, sMilo]); const u = t - S('e4'), d = T.e4[1], z = 31; eve(w, z + 0.4, 22, 3.6); act(man, t, { at: [0, 0, z], ry: 0.0, head: [0.5, 0, 0], }, { mouth: 'smile', look: [0, -1] });
  manShade(t, [0, 0, z], { wave: smooth(d + 0.35, d + 0.7, u) }); // and at the very end the small one waves at us
  cm(cam, u / (d + 1.2), { tg: [-0.1, 0.1, z + 1.7], tg2: [-0.15, 0, z + 1.85], yaw: 0, pitch: [50, 64], dist: [6.8, 6.6], fov: 46, e: easeOut }); return { vignette: 0.4, fade: smooth(DUR - 0.35, DUR - 0.02, t) };
});

// ---- what goes on behind them: u = seconds since the cut -----------------------------------------------------------------
const TW = 'town', BR = 'bridge', post2 = (w, t, x, z, v, u, o = {}) => { ext(w, TW, post, t, { at: [x, 0, z + v * u] }, { mouth: 'smile' }); LIFE.bike(TW, post, [x, 0, z + v * u], v < 0 ? PI : 0, v * u * Math.sign(v), o); };
const wreck = () => { O.piano.root.position.set(PIA[0], PIA[1], PIA[2]); O.piano.root.rotation.set(0, -PI / 2 + 0.25, 0); O.piano.crash(4); };
const bark = (t, a) => Math.max(...a.map((x) => (t < x ? 0 : Math.exp(-(t - x) * 11)))), river = (t, u, o = {}) => { LIFE.boat(BR, t, [(o.bx ?? -4) + u * 0.45, -3.85, o.bz ?? -16], o.bry ?? 0.35, o.k ?? 1.5); };
const sky = (set, t, at, dir, v, k) => LIFE.flock(set, t, at, dir, v, k);
const doorLife = (w, t, u) => { LIFE.butterflies(TW, t, [[-6.7, 0.75, 1.5], [-6.8, 0.8, -1.55], [-6.2, 0.7, 1.0]]); LIFE.pigeons(TW, t, [-6.6, 0.12, -2.6], { n: 4, r: 0.6, off: t - u + 0.7, dir: -2.2 }); };
const crashBirds = (t, t0) => LIFE.pigeons(TW, t, [2.5, 0, -15.6], { n: 6, r: 1.0, off: t0, dir: -1.2, sp: 1.2 });
// a soft background in the close-ups: name -> [distance of the face, strength]; the distance follows the camera
const SOFT = { 'no shadow at his feet': 0.5, 'I was eleven': 0.8, 'Milo was five': 0.8, 'so it was mine': 0.6, 'he grabs his hand': 0.8, 'by an inch': 0.7, 'by a hair': 0.6, 'he never let go': 0.6, 'he never asked': 0.5, 'so I waved': 0.5, 'his face': 0.5, 'memory: Milo sees it': 0.6, "I wasn't saving him": 0.5, 'he was saving me': 0.8, 'not taking him with me': 0.6, 'half of mine': 0.7, 'thirty now': 0.5, 'every Sunday': 0.6 };
const FACE = { 'Milo was five': 'milo', 'he never asked': 'milo', 'he was saving me': 'milo', 'half of mine': 'milo', 'memory: Milo sees it': 'milo', 'no shadow at his feet': 'old', 'thirty now': 'man', 'every Sunday': 'man' };
const softness = (name, cam) => { const a = QS.has('sharp') ? 0 : SOFT[name]; if (!a) return {}; const P = { milo, old, man }[FACE[name]] || big, h = headW(P), f = name === 'he grabs his hand' || name === 'he never let go' ? 1.45 : cam.position.distanceTo(h) - P.L.R * 0.6; return { focus: f, aperture: a }; };
const BG = {
  'the old man loses his shadow': (w, t, u) => { LIFE.dog(TW, t, [1.12, 0, -4.0], -0.95, { bark: bark(t, [0.86, 1.1, 1.5, 1.74]), hop: hop(t - 0.84, 0.09, 0.2) + hop(t - 1.48, 0.09, 0.2), wag: 0.3, look: [0.15, 0.1] }); LIFE.leaves(TW, t, [0, 0, -6], { w: 6, h: 3.4, gain: 0.5 }); stroll(w, TW, boy, t, 4.4, -13, 1.0, u); },
  'no shadow at his feet': (w, t, u) => { post2(w, t, 1.9, -17, 3.4, u, { wave: 1 }); LIFE.leaves(TW, t, [0.3, 0, -6.5], { w: 4, h: 4, d: 4 }); sky(TW, u, [-6, 14, -45], 0, 6, 1.6); },
  'he goes with the sun': (w, t, u) => { sky(TW, u, [-9, 9.5, -46], 0.05, 5.2, 1.7); LIFE.flies(TW, t, [0.3, 0.3, -4.2], [3.4, 1.8, 3], smooth(0.4, 1.6, u)); LIFE.leaves(TW, t, [0, 0, -6], { w: 5, h: 3.6, gain: 0.4 }); },
  'out of the front door': doorLife,
  'two kids': (w, t, u) => { stroll(w, TW, gran, t, -4.9, -1.75, 0.85, u); LIFE.butterflies(TW, t, [[-6.7, 0.9, 1.3]]); LIFE.petals(TW, t, [-3, 0, 0], { w: 5, d: 4, h: 3.0, gain: 0.5 }); },
  'I was eleven': (w, t, u) => { post2(w, t, -2.6, -2.6, 4.2, u, { wave: 1 }); LIFE.petals(TW, t, [-2.5, 0, 0], { w: 4, d: 3, h: 3.0, gain: 0.5 }); },
  'Milo was five': (w, t, u) => { LIFE.butterflies(TW, t, [[0.05, 1.1, -0.6, 0.22]]); stroll(w, TW, girl, t, -4.8, 0.7, -0.8, u); toy(w, TW, t, girl); },
  'so it was mine': (w, t, u) => { stroll(w, TW, lady, t, -4.9, 1.75, -0.9, u); LIFE.petals(TW, t, [-3, 0, 0], { w: 5, d: 4, h: 3.0, gain: 0.5 }); },
  'until sunset': (w, t, u) => { sky(TW, u, [-7, 15, -52], 0, 6.5, 1.7); LIFE.leaves(TW, t, [0, 0, -4], { w: 5, h: 4, gain: 0.5 }); },
  'he grabs his hand': (w, t, u) => { LIFE.pigeons(TW, t, [-3.0, 0, 0.0], { n: 5, r: 0.7, off: t - u + 0.24, dir: -1.6 }); },
  'and they run': (w, t, u) => { const z = -2 - (t - S('h8') - 0.7) * 4.6; LIFE.dog(TW, t, [1.05, 0, z + 0.9], PI, { run: 1, freq: 3.4, bark: bark(u, [0.15, 0.4, 0.85]), hop: 0.03 * Math.abs(Math.sin(t * 21)) }); LIFE.lines(TW, t, [0, 0.9, z], 0, { R: 1.5, len: 1.7 }); LIFE.pigeons(TW, t, [-0.2, 0, -5.4], { n: 7, r: 0.9, off: t - u + 0.3, dir: 1.5 }); post2(w, t, -2.6, 9, -3.4, u); O.puff.root.position.set(0, 0, 0); },
  'a piano': (w, t, u) => { sky(TW, u, [-3, 14.5, -36], 0.1, 6, 1.4); LIFE.balloon(TW, t - S('a1'), [18, 26, -52], 2.2); LIFE.pigeons(TW, t, [6.2, 9.2, -17.2], { n: 5, r: 0.9, off: S('a1') + 0.58, dir: -1.2, sp: 1.3 }); },
  'Milo pets a cat': (w, t, u) => { post2(w, t, -0.9, -17.4, 3.0, u); stroll(w, TW, gran, t, -4.9, -13.0, -0.8, u); LIFE.butterflies(TW, t, [[5.3, 0.75, -15.5], [4.4, 0.95, -13.9]]); },
  'CRASH': (w, t) => crashBirds(t, TC()),
  'by an inch': (w, t, u) => { crashBirds(t, TC() + 0.25); stroll(w, TW, gran, t, 4.7, -9.0, 0, 0, { ry: PI, gait: undefined, jolt: u - 0.05, hand: { 1: [0.36, 0.95, 0.15], [-1]: [-0.36, 0.95, 0.15] }, curl: { 1: 0, [-1]: 0 }, face: { mouth: 'O', big: 1.15 } }); LIFE.leaves(TW, t, [4.4, 0, -12], { w: 5, h: 4, gain: 0.5 }); },
  'the ice cream truck': (w, t, u) => { const z = -6 + (t - S('b1') + 0.1) * 9.5; LIFE.dog(TW, t, [0.6, 0, z - 1.6], 0.05, { run: 1, freq: 4, bark: bark(u, [0.3, 0.6, 1.2, 1.5]) }); sky(TW, u, [6, 15, -40], PI - 0.1, 6, 1.4); LIFE.leaves(TW, t * 1.8, [-0.5, 0, z - 3], { w: 7, d: 6, h: 3 }); LIFE.balloon(TW, t - S('b1'), [-13, 24, -64], 2.0); LIFE.lines(TW, t, [-1.4, 1.6, z], PI, { R: 2.3, len: 2.2, L: 14 }); },
  'he ties his shoe': (w, t, u) => { stroll(w, TW, girl, t, -5.45, 26.7, 0.55, u, { y: 0.125 }); toy(w, TW, t, girl); LIFE.butterflies(TW, t, [[-6.3, 0.75, 28.6]]); LIFE.petals(TW, t, [-5.5, 0, 28], { w: 4, d: 4, h: 3, gain: 0.5 }); },
  'WHOOSH': (w, t, u) => { stroll(w, TW, girl, t, -5.45, 26.7, 0.55, u + 1.2, { y: 0.125, face: { mouth: 'O' } }); toy(w, TW, t, girl); const c = t - TP(); LIFE.lines(TW, t, [-2.0, 1.4, CURB], PI, { R: 1.5, len: 2.4, L: 12 }); LIFE.leaves(TW, t * 2.4, [-3, 0, CURB + Math.max(0, c) * 5], { w: 5, d: 6, h: 2.6 }); LIFE.pigeons(TW, t, [-2.4, 0, CURB + 0.9], { n: 5, r: 0.7, off: TP() - 0.28, dir: -1.2, sp: 1.3 }); },
  'by a hair': (w, t, u) => { LIFE.leaves(TW, t * 1.5, [-4.5, 0, CURB], { w: 4, d: 4, h: 2.8 }); LIFE.dog(TW, t, [-2.6 - 2.6, 0.125, CURB - 1.6 + u * 3.6], 0, { run: 1, freq: 4, bark: bark(u, [0.1, 0.5]) }); },
  'the giant donut': (w, t, u) => { sky(TW, u, [-14, 13.4, -44], 0.2, 5, 1.3); LIFE.pigeons(TW, t, [-8.7, 9.2, -29.4], { n: 5, r: 0.8, off: S('c1') + T.c1[1] * 0.45, dir: 1.2, sp: 1.3 }); LIFE.balloon(TW, t - S('c1'), [-46, 27, -44], 2.0); },
  'stand right here': (w, t, u) => { LIFE.pigeons(TW, t, [-3.0, 0, -29.9], { n: 5, r: 0.55, off: TD() - 0.7, dir: 1.5 }); LIFE.petals(TW, t, [-6, 0, -30], { w: 4, d: 4, h: 3, gain: 0.4 }); },
  'it falls': (w, t, u) => { LIFE.pigeons(TW, t, [-3.0, 0, -29.9], { n: 5, r: 0.55, off: TD() - 0.45, dir: 1.5 }); },
  'in the hole': (w, t, u) => { LIFE.petals(TW, t * 1.4, [-5, 0, -30], { w: 3.4, d: 3.4, h: 2.6 }); stroll(w, TW, boy, t, -6.9, -31.5, 0, 0, { y: 0.125, ry: 1.9, gait: undefined, hand: { 1: [0.34, 1.3, 0.1], [-1]: [-0.34, 1.3, 0.1] }, curl: { 1: 0, [-1]: 0 }, jolt: (u % 0.42) - 0.02, hop: 0.12, face: { mouth: 'grin' } }); },
  'the hero': (w, t, u) => { const z = 8 + (t - S('m1')) * 1.1; also(w, TW, O.piano); wreck(); also(w, TW, O.donut); O.donut.root.position.set(DON[0], 0.6, DON[2]); O.donut.root.rotation.set(0, 0, 0); LIFE.dog(TW, t, [0.95, 0, z - 1.0], 0, { run: 0.6, freq: 1.9, look: [-0.15, -0.3] }); stroll(w, TW, gran, t, 3.0, -13.2, 0, 0, { ry: 2.4, gait: undefined, hand: { 1: [0.2, 1.0, 0.2] } }); sky(TW, u, [-9, 15, -55], 0, 6, 1.7); LIFE.leaves(TW, t, [0, 0, z - 4], { w: 6, h: 4, gain: 0.7 }); },
  'he never let go': (w, t, u) => { const z = 13 + (t - S('m2')) * 1.1; stroll(w, TW, girl, t, 0.25, z + 7 - 0.9 * u, 0, 0, { ry: PI, gait: gait(girl, step(girl, u * 2.0, 0.42), { stride: 0.42 }) }); toy(w, TW, t, girl); LIFE.leaves(TW, t, [0, 0, z + 4], { w: 5, h: 3.4, gain: 0.7 }); },
  'he never asked': (w, t, u) => { const z = 17 + (t - S('m3')) * 1.0; LIFE.dog(TW, t, [0.95, 0, z - 1.0], 0, { run: 0.6, freq: 1.9, look: [-0.1, -0.4] }); post2(w, t, -2.5, z - 6, -3.2, u); LIFE.butterflies(TW, t, [[-1.0, 1.2, z - 0.4]]); sky(TW, u, [8, 13, -50], PI, 6, 1.6); LIFE.leaves(TW, t, [0, 0, z - 3], { w: 5, h: 3.4, gain: 0.5 }); },
  'the old bridge': (w, t, u) => { river(t, u, { bx: -6.2, bz: -8.5 }); sky(BR, u, [-60, 17, 10], 1.35, 6, 1.7); LIFE.butterflies(BR, t, [[1.2, 1.2, 1.7]]); LIFE.leaves(BR, t, [-2, -1, -1], { w: 9, d: 5, h: 5, gain: 0.4 }); },
  'waving at a duck': (w, t, u) => { LIFE.ducklings(BR, t, [1.15 - (t - S('t2')) * 0.4, -3.62, 14.5], -PI / 2 - 0.2, 3.4); LIFE.fish(BR, u - 0.35, [-1.9, -3.6, 11.5], 0.9, 2.4); LIFE.butterflies(BR, t, [[-0.9, 0.9, 2.1], [0.9, 0.5, 2.6]]); },
  'so I waved': (w, t, u) => { river(t, u, { bx: -7.4, bz: -15 }); sky(BR, u, [-30, 11, -60], 0.3, 6, 1.7); LIFE.leaves(BR, t, [-1, -1, -1.5], { w: 6, d: 3, h: 5, gain: 0.4 }); },
  'his face': (w, t, u) => { river(t, u, { bx: -2.0, bz: -14 }); sky(BR, u, [-26, 11, -60], 0.3, 6, 1.7); },
  "it was never mine": (w, t, u) => { LIFE.leaves(TW, t, [0, 0, -1.5], { w: 6, d: 3, h: 4, gain: 0.35 }); },
  'memory: Milo sees it': (w, t, u) => { LIFE.butterflies(TW, t, [[-6.7, 0.75, 1.5], [-6.8, 0.8, -1.1]]); },
  'memory: he pulls me back': (w, t, u) => { LIFE.pigeons(TW, t * 0.55, [2.5, 0, -15.6], { n: 6, r: 1.0, off: (S('r4') + 1.15) * 0.55, dir: -1.2, sp: 1.2 }); },
  'memory: velcro': (w, t, u) => { stroll(w, TW, girl, t, -5.45, 26.7, 0.55, u, { y: 0.125 }); toy(w, TW, t, girl); },
  'memory: stand right here': (w, t, u) => { sky(TW, u, [-14, 14, -40], 0.1, 5, 1.2); LIFE.balloon(TW, 0, [-42, 26, -34], 2.0); },
  "I wasn't saving him": (w, t, u) => { river(t, u, { bx: -6.4, bz: -17 }); sky(BR, u, [-30, 12, -60], 0.3, 6, 1.7); LIFE.flies(BR, t, [-0.2, 0, -0.2], [5, 2, 3], 0.7); },
  'he was saving me': (w, t, u) => { river(t, u, { bx: -5.5, bz: -8 }); LIFE.flies(BR, t, [-1.4, 0, 0.2], [4, 2, 2.4], 0.8); },
  'the crack': (w, t, u) => { LIFE.pigeons(BR, t, [0.0, 0.95, -1.48], { n: 5, r: 0.12, off: CR(), dir: PI, sp: 1.3 }); LIFE.splash(BR, 0, t - CR() - 0.95, [0.1, -3.6, 0.4], 1.2); },
  'the push': (w, t, u) => { const P0 = PU() + 0.86; LIFE.splash(BR, 0, t - P0, [0.2, -3.6, 0.8], 1.6); LIFE.splash(BR, 1, t - P0 - 0.16, [0.9, -3.6, -0.5], 1.4); LIFE.splash(BR, 2, t - P0 - 0.3, [-0.7, -3.6, 0.2], 1.5); river(t, u, { bx: -5, bz: -9 }); sky(BR, u, [-50, 13, -40], 0.7, 7, 1.7); },
  'not taking him with me': (w, t, u) => { LIFE.flies(BR, t, [3.6, 0.0, 0], [3, 2, 4], 0.6); LIFE.leaves(BR, t, [6.4, -0.5, 0], { w: 4, d: 6, h: 4, gain: 0.4 }); },
  "he couldn't reach me": (w, t, u) => { LIFE.flies(BR, t, [0.5, -0.4, -1.5], [8, 2.6, 4], 0.7); river(t, u, { bx: -5.4, bz: -7.5, bry: 0.2 }); sky(BR, u, [-14, 12, -55], 0.05, 6, 1.7); LIFE.fish(BR, u - 0.25, [2.0, -3.6, -6], 1.2, 1.8); },
  'but his shadow could': (w, t, u, k) => { LIFE.flies(BR, t * 1.6, [2.15, 0.02, 0.05], [1.5, 0.9, 0.9], smooth(0.5, 0.85, k), 0.028); }, // it reaches him: the boards come alive
  'half of mine': (w, t, u) => { LIFE.flies(BR, t, [-1.9, 0.3, 0.6], [3, 1.8, 3], 0.9); sky(BR, u, [-60, 16, 14], 1.3, 6, 1.6); },
  'the shadow covers him': (w, t, u) => { LIFE.flies(BR, t * 1.4, [2.75, 0.1, 0.0], [1.3, 1.5, 1.2], 1, 0.026); },
  'the sun goes down': (w, t, u) => { LIFE.flies(BR, t, [0.5, -0.5, -0.8], [8, 3, 4], 1, 0.03); river(t, u, { bx: -7, bz: -4.2, bry: 0.1, k: 1.1 }); sky(BR, u, [-10, 13, -60], 0.05, 5, 1.7); },
  'thirty now': (w, t, u) => { const z = 20 + u * 1.15; stroll(w, TW, girl, t, -2.2, z - 7.5, 0.9, u); toy(w, TW, t, girl); LIFE.leaves(TW, t, [0, 0, z - 3], { w: 6, h: 4 }); LIFE.flies(TW, t, [0, 0.2, z - 3], [6, 2, 5], 0.6); },
  'every Sunday': (w, t, u) => { const z = 26 + (t - S('e2')) * 0.95; post2(w, t, 1.8, z - 14, 3.2, u); sky(TW, u, [-9, 13, -40], 0.05, 6, 1.7); LIFE.leaves(TW, t, [0, 0, z - 4], { w: 6, h: 4 }); LIFE.flies(TW, t, [0, 0.4, z - 3], [6, 2, 4], 0.6); },
  'look at my shadow': (w, t, u) => { stroll(w, TW, gran, t, 2.4, 19, -0.7, u); LIFE.flies(TW, t, [0, 0.2, 28.5], [6, 2, 3], 0.7); sky(TW, u, [-8, 13, -30], 0.05, 6, 1.7); LIFE.leaves(TW, t, [0, 0, 27], { w: 6, d: 4, h: 4, gain: 0.6 }); },
};
LIST.sort((a, b) => a.at - b.at);
const fr = (t) => Math.round(t * 30) / 30;
const FILM = LIST.map((s, i) => ({ t0: i ? fr(s.at) : 0, t1: i + 1 < LIST.length ? fr(LIST[i + 1].at) : DUR, set: s.set, name: s.name, run: (w, t, k, cam) => { NOW = t; CUT = i ? fr(s.at) : 0; WIND.uW.value = t; if (old) old.hat.position.y = HATY; LIFE.begin(s.set, t); LIFE.cam = cam; setInk(6, 4.2); if (big) big.root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); if (baker.root.parent === O.truck.root) baker.root.visible = false; const r = s.run(w, t, k, cam) || {}, b = BG[s.name]; if (b) b(w, t, t - (i ? fr(s.at) : 0), k, cam); return { ...base, ...softness(s.name, cam), ...r }; } }));
// the cover (EXTRA=cover=1, stills 0.5): the whole idea in one picture
const COVER = [{ t0: 0, t1: 1, set: 'town', name: 'cover', run: (w, t, k, cam) => {
  CUT = 0; WIND.uW.value = 1.3; LIFE.begin('town', 1.3); setInk(6, 4.2); use(w, 'town', [big, milo]); w.town.L.mood('dawn', 'late', 0.55); w.town.L.sunAt(PI + 0.0, 31, V(0, 0, 0.9), 3.2); w.town.door.rotation.y = 0; const b = [-0.42, 0, 0], m = [0.36, 0, 0.04], h = V(-0.02, 0.62, 0.1);
  act(big, 1.3, { at: b, ry: 0.0, head: [-0.42, 0.12, 0.05], world: { 1: h }, curl: { 1: 0.75, [-1]: 0 }, spread: { [-1]: 0.3 }, hand: { [-1]: [-0.42, 0.72, 0.16] } }, { mouth: 'wobble', big: 1.28, pupil: 0.55, browUp: 1, brow: -0.9, look: [0.45, -0.75], noblink: 1 });
  act(milo, 1.3, { at: m, ry: 0.0, head: [-0.5, -0.16, -0.06], world: { [-1]: h }, curl: { [-1]: 0.75, 1: 0.05 }, spread: { 1: 0.3 }, hand: { 1: [0.36, 0.98, 0.08] }, elbow: { 1: [1, -0.3, 0] } }, { mouth: 'soft', look: [-0.1, 0.3], big: 1.08, noblink: 1 });
  cm(cam, 0, { tg: [0.0, 0.76, 0.62], yaw: 0.0, pitch: 35, dist: 4.7, fov: 46 }); return { ...base, vignette: 0.2, bloom: 0.3, sat: 1.2, contrast: 1.1, tint: [1.1, 1.05, 0.98] }; } }];
export const SHOTS = QS.has('sheet') ? sheetShots() : QS.has('cover') ? COVER : FILM;
export const DURATION = QS.has('sheet') || QS.has('cover') ? SHOTS.length : DUR;

// ---- captions: one to three words at a time, the hot words in yellow --------------------------------------------
const HOT = new Set(['SHADOW', 'SHADOW.', 'DISAPPEARS', 'DIE.', 'SUNSET.', 'PIANO.', 'INCH.', 'TRUCK', 'BRAKES.', 'HAIR.', 'DONUT', 'HERE.', 'HERE,', "DIDN'T.", 'KNEW.', 'LACES.', 'ME.', 'CRACKED.', 'COULD.', 'HALF', 'DOWN.', 'HAND.', 'THREE', 'NEVER', 'MINE.']);
const WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'so', 'but', 'and', 'my', 'his', 'your', 'i', 'he', 'was', 'by', 'had', 'with', 'you', 'we', 'for']);
const CHUNKS = (() => { const out = [];
  for (const id of Object.keys(WT)) { let c = null; for (const [w, t0, t1] of WT[id]) { const len = c ? c.words.join(' ').length + 1 + w.length : 99; if (!c || len > 13 || c.words.length >= 3 || /[.?!,]$/.test(c.words[c.words.length - 1])) { c = { words: [], wt: [], t0, t1, line: id }; out.push(c); } c.words.push(w); c.wt.push(t0); c.t1 = t1; } }
  for (let i = 0; i < out.length - 1; i++) { const c = out[i], n = out[i + 1], l = c.words[c.words.length - 1]; if (c.words.length > 1 && WEAK.has(l.toLowerCase()) && n.line === c.line && (l + ' ' + n.words.join(' ')).length <= 15) { c.words.pop(); n.words.unshift(l); n.t0 = c.wt.pop(); n.wt.unshift(n.t0); } }
  for (let i = 0; i < out.length - 1; i++) { const c = out[i], n = out[i + 1]; if (c.words.length === 1 && WEAK.has(c.words[0].toLowerCase()) && n.line === c.line) { n.words.unshift(...c.words); n.wt.unshift(c.t0); n.t0 = c.t0; out.splice(i--, 1); } } // no lonely "in" or "he"
  out.forEach((c, i) => { const n = out[i + 1], cut = FILM.find((s) => s.t0 > c.t1 - 0.02); c.end = Math.min(n ? n.t0 : 1e9, c.t1 + (n ? 0.35 : 0.6), cut ? cut.t0 : 1e9); }); return out; })();
export function overlay(t) {
  if (QS.has('cover')) return [['1 SHADOW.', 0.222, '#ffe600'], ['2 KIDS.', 0.112, '#ffffff']].map(([text, y, color]) => ({ block: true, text, size: 122, scale: 1, x: 0.5, y, align: 'center', color, track: 3, edge: 0.16, shadow: 0.7 }));
  if (QS.has('nocap') || QS.has('sheet')) return []; const c = CHUNKS.find((x) => t >= x.t0 - 0.03 && t < x.end); if (!c) return [];
  const pop = 1 + 0.18 * (1 - easeOut((t - c.t0 + 0.03) / 0.12)), text = c.words.join(' ').toUpperCase(), hot = c.words.some((w) => HOT.has(w.toUpperCase()));
  return [{ block: true, text, size: 72 * Math.min(1, 13 / text.length), scale: pop, x: 0.5, y: 0.735, align: 'center', color: hot ? '#ffe600' : '#ffffff', track: 2, edge: 0.18, shadow: 0.6 }];
}
