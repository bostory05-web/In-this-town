// What every "In this town..." Short shares (grown out of One Shadow): timing, camera, acting, the living background, captions, the film itself.
//   const K = kit({ T, WT, DURATION, hot: [...] }); K.cast({ ... }); K.shot(at, set, name, (w, t, k, cam, u) => {...}); K.bg(name, fn); export const SHOTS = K.film()
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, easeOut, easeIn, noise1 } from '../util.js';
import { setInk, toon, M } from './../epgranny/toon3d.js';
import { makePerson, gait, handW, headW, LOOKS } from './../epshadow/kids.js';
import { buildLife } from './../epshadow/life.js';
import { WIND } from './../epshadow/look.js';
export { THREE, clamp, lerp, smooth, ease, easeOut, easeIn, noise1, gait, handW, headW, makePerson };

const QS = new URLSearchParams(location.search), PI = Math.PI;
export const V = (...a) => new THREE.Vector3(...a), mix3 = (a, b, k) => [0, 1, 2].map((i) => lerp(a[i], b[i], k));
const val = (v, k) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v);

// ---- the people of these stories (a figure's look never changes) ------------------------------------------------------------------------------
const KID = { hip: 0.46, tor: 0.34, sh: 0.13, R: 0.222, arm: [0.16, 0.155], leg: 0.056, armR: 0.045, iris: '#4a2f1a', browC: '#3a2016', freckles: 0 };
const MUM = { hip: 0.86, tor: 0.5, sh: 0.17, R: 0.21, arm: [0.27, 0.25], leg: 0.06, armR: 0.048, iris: '#3a5a40', browC: '#4a2a1c', freckles: 0, sole: 0x2a1a22 };
const DAD = { hip: 0.92, tor: 0.56, sh: 0.215, R: 0.208, arm: [0.3, 0.28], leg: 0.075, armR: 0.06, iris: '#5b3a22', browC: '#3a2016', freckles: 0, sole: 0x2b1a14 };
Object.assign(LOOKS, {
  // The Knock
  nine: { ...KID, skin: '#ffcfa6', hair: 0x6a3a22, hairStyle: 'short', top: 'pj', topC: 0x5a9ad8, pants: 0x5a9ad8, shoe: 0xe2574a, sole: 0xffffff, iris: '#3f7a4a', browC: '#5a3018', freckles: 1 },
  mum: { ...MUM, skin: '#f6c49c', hair: 0x8a4326, hairStyle: 'long', top: 'sweater', topC: 0xd9486a, pants: 0x3f4a78, shoe: 0x6b4226, apron: '#fff3dc', browC: '#6a3018' },
  mumcoat: { ...MUM, skin: '#f6c49c', hair: 0x7a3a22, hairStyle: 'long', top: 'coat', topC: 0xf2c230, pants: 0x3f4a78, shoe: 0x3f7a8a, browC: '#6a3018' },
  // One Lie
  liar: { ...KID, hip: 0.5, tor: 0.36, skin: '#c98a62', hair: 0x2b1b18, hairStyle: 'short', top: 'hoodie', topC: 0x3fae8a, pants: 0x3f4a78, shoe: 0xffffff, sole: 0x3fae8a, browC: '#2b1b18' },
  sis: { ...KID, hip: 0.35, tor: 0.29, sh: 0.118, R: 0.218, arm: [0.135, 0.13], leg: 0.05, armR: 0.042, skin: '#c98a62', hair: 0x2b1b18, hairStyle: 'tails', bow: 0xffd23a, top: 'dress', topC: 0xff7a6a, pants: 0xc98a62, shorts: true, shoe: 0xffd23a, sole: 0xffffff, browC: '#2b1b18' },
  teacher: { ...MUM, skin: '#f0b98e', hair: 0xd8a048, hairStyle: 'bun', top: 'coat', topC: 0x5a7ac8, pants: 0x3a3a5a, shoe: 0x3b2720, browC: '#9a6a28' },
  pal: { ...KID, hip: 0.5, tor: 0.36, skin: '#ffcfa6', hair: 0xe08a2e, hairStyle: 'bob', top: 'hoodie', topC: 0x8a6ad0, pants: 0x4a78c8, shoe: 0xe6402f, sole: 0xffffff, browC: '#a8591a', freckles: 1 },
  kida: { ...KID, hip: 0.48, tor: 0.35, skin: '#8a5638', hair: 0x1f1614, hairStyle: 'tuft', top: 'jacket', topC: 0xf2b030, pants: 0x3f4a78, shoe: 0xe2574a, sole: 0xffffff, browC: '#1f1614' },
  kidb: { ...KID, hip: 0.48, tor: 0.34, skin: '#ffd9bc', hair: 0x6a3a22, hairStyle: 'tails', bow: 0xff6a8a, top: 'sweater', topC: 0x7ac0e8, pants: 0x8a5ab8, shoe: 0xffffff, sole: 0xff6a8a, browC: '#5a3018' },
  doctor: { ...DAD, skin: '#9a6242', hair: 0x4a4550, hairStyle: 'neat', top: 'coat', topC: 0xf4f8ff, pants: 0x4a6a8a, shoe: 0x2b2438, browC: '#3a3038' },
  sis2: { ...KID, hip: 0.35, tor: 0.29, sh: 0.118, R: 0.218, arm: [0.135, 0.13], leg: 0.05, armR: 0.042, skin: '#c98a62', hair: 0x2b1b18, hairStyle: 'tails', bow: 0xffd23a, top: 'pj', topC: 0xffa0b8, pants: 0xffa0b8, shoe: 0xffffff, sole: 0xffffff, browC: '#2b1b18' },
  dadlie: { ...DAD, skin: '#c98a62', hair: 0x2b1b18, hairStyle: 'neat', top: 'sweater', topC: 0x4a78a8, pants: 0x3a3a55, shoe: 0x6b4226, browC: '#2b1b18', mustache: true },
  mumlie: { ...MUM, skin: '#b87a52', hair: 0x2b1b18, hairStyle: 'bob', top: 'sweater', topC: 0x8a5ab8, pants: 0x3a3a5a, shoe: 0x6b4226, browC: '#2b1b18' },
  busdriver: { ...DAD, skin: '#e8ac80', hair: 0x6a5a58, hairStyle: 'cap', cap: 0x3f5fa8, top: 'jacket', topC: 0x4a72b8, pants: 0x2f3a5a, shoe: 0x2b2438, mustache: true, browC: '#5a4a48' },
  // Ten Seconds Early
  twelve: { ...KID, hip: 0.6, tor: 0.4, sh: 0.15, R: 0.222, arm: [0.195, 0.185], leg: 0.06, armR: 0.049, skin: '#f0b98e', hair: 0x2b1b18, hairStyle: 'cap', cap: 0xe8b020, top: 'jacket', topC: 0xe2503a, pants: 0x34406e, shoe: 0xffffff, sole: 0xe8b020, browC: '#2b1b18' },
  bro: { ...KID, hip: 0.38, tor: 0.3, sh: 0.122, R: 0.22, arm: [0.14, 0.135], leg: 0.054, armR: 0.044, skin: '#f0b98e', hair: 0x3a2418, hairStyle: 'short', top: 'hoodie', topC: 0x5ac0e8, pants: 0x4a5a8a, shorts: true, shoe: 0xff8a3a, sole: 0xffffff, browC: '#3a2418' },
  // The Last Call
  snowkid: { ...KID, hip: 0.5, tor: 0.36, skin: '#ffd2b0', hair: 0xc8803a, hairStyle: 'short', top: 'sweater', topC: 0xc8352c, pants: 0x3f5a8a, shoe: 0x6b4226, sole: 0x2b1a14, iris: '#3a6a9a', browC: '#9a5a22', freckles: 1 },
  snowdad: { ...DAD, skin: '#f3bd93', hair: 0xb06a2c, hairStyle: 'neat', beard: true, top: 'coat', topC: 0xe8782a, pants: 0x3a4a5a, shoe: 0x3b2720, iris: '#3a6a9a', browC: '#8a4a1c' },
  snowmum: { ...MUM, skin: '#f0b98e', hair: 0x4a2c22, hairStyle: 'bob', top: 'sweater', topC: 0x4a8a7a, pants: 0x4a4a68, shoe: 0x6b4226, browC: '#3a2018' },
  snowbro: { ...KID, hip: 0.38, tor: 0.3, sh: 0.122, R: 0.22, arm: [0.14, 0.135], leg: 0.054, armR: 0.044, skin: '#ffd2b0', hair: 0x4a2c22, hairStyle: 'short', top: 'pj', topC: 0x7ab86a, pants: 0x7ab86a, shoe: 0xffffff, sole: 0xffffff, browC: '#3a2018' },
  // The Candle
  ten: { ...KID, hip: 0.44, tor: 0.33, skin: '#ffd9bc', hair: 0xe8c060, hairStyle: 'short', top: 'pj', topC: 0x8ab8e8, pants: 0x8ab8e8, shoe: 0xffffff, sole: 0xffffff, iris: '#4a7ac0', browC: '#b08a38' },
  candlemum: { ...MUM, skin: '#f8cda8', hair: 0xd8a848, hairStyle: 'long', top: 'coat', topC: 0x6a5ab0, pants: 0x3a3a5a, shoe: 0x6b4226, iris: '#4a7ac0', browC: '#a87a28', bandage: 1 },
  forty: { ...DAD, skin: '#f3c39c', hair: 0xc8a048, hairStyle: 'neat', beard: false, top: 'sweater', topC: 0x3f7a6a, pants: 0x3a3a55, shoe: 0x6b4226, iris: '#4a7ac0', browC: '#a87a28', bandage: 1 },
  daughter: { ...KID, hip: 0.4, tor: 0.31, sh: 0.122, R: 0.218, arm: [0.145, 0.14], leg: 0.052, armR: 0.043, skin: '#ffd9bc', hair: 0xe8c060, hairStyle: 'tails', bow: 0x5ac8fa, top: 'pj', topC: 0xffb0c8, pants: 0xffb0c8, shoe: 0xffffff, sole: 0xffffff, iris: '#4a7ac0', browC: '#b08a38' },
  // The Empty Chair
  son: { ...KID, hip: 0.48, tor: 0.35, skin: '#f0b98e', hair: 0x2b1b18, hairStyle: 'short', top: 'hoodie', topC: 0xf0a030, pants: 0x34406e, shoe: 0xffffff, sole: 0xf0a030, browC: '#2b1b18' },
  bigbro: { ...KID, hip: 0.6, tor: 0.4, sh: 0.15, R: 0.22, arm: [0.195, 0.185], leg: 0.06, armR: 0.049, skin: '#f0b98e', hair: 0x2b1b18, hairStyle: 'neat', top: 'jacket', topC: 0x3f8a5a, pants: 0x3a3a55, shoe: 0x2b2438, sole: 0xffffff, browC: '#2b1b18' },
  chairmum: { ...MUM, skin: '#f3bd93', hair: 0x2b1b18, hairStyle: 'bob', top: 'sweater', topC: 0x5a7ac8, pants: 0x3a3a5a, shoe: 0x6b4226, browC: '#2b1b18' },
  chairdad: { ...DAD, skin: '#e8ac80', hair: 0x3a2a28, hairStyle: 'neat', mustache: true, top: 'coat', topC: 0x7a4a3a, pants: 0x3a3a55, shoe: 0x3b2720, browC: '#2b1b18' },
  granny: { ...MUM, hip: 0.66, tor: 0.48, sh: 0.18, R: 0.215, arm: [0.25, 0.23], leg: 0.062, armR: 0.052, skin: '#f3c7a0', hair: 0xe4e0ec, hairStyle: 'bun', top: 'coat', topC: 0x4a9a8a, pants: 0x5a4a7a, shoe: 0x6b4226, iris: '#4a7a5a', browC: '#b9b4c8', belly: 1.1 },
  ghostgirl: { ...KID, hip: 0.4, tor: 0.32, sh: 0.12, R: 0.218, arm: [0.15, 0.145], leg: 0.05, armR: 0.042, skin: '#e9dfe6', hair: 0x453c60, hairStyle: 'long', top: 'dress', topC: 0x7f8ab8, pants: 0xe9dfe6, shorts: true, shoe: 0x2b2438, sole: 0x2b2438, iris: '#2a2030', browC: '#1f1a2a' },
});

// ---- camera -------------------------------------------------------------------------------------------------------------------------------------
export function cm(cam, k, { tg, tg2, yaw = 0, pitch = 8, dist = 4, fov = 38, roll = 0, e = ease, up }) {
  const q = e(clamp(k)), a = tg2 ? mix3(tg, tg2, q) : tg, y = val(yaw, q), p = THREE.MathUtils.degToRad(val(pitch, q)), d = val(dist, q);
  cam.position.set(a[0] + Math.sin(y) * Math.cos(p) * d, a[1] + Math.sin(p) * d, a[2] + Math.cos(y) * Math.cos(p) * d); cam.up.set(...(up || [0, 1, 0])); cam.lookAt(...a); const r = val(roll, q); if (r) cam.rotateZ(r);
  const f = val(fov, q); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
}
// from a place to a place, looking at a point that moves too: at, at2, tg, tg2
export function fly(cam, k, { at, at2, tg, tg2, fov = 40, e = ease, roll = 0 }) { const q = e(clamp(k)), p = at2 ? mix3(at, at2, q) : at, a = tg2 ? mix3(tg, tg2, q) : tg; cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(...a); const r = val(roll, q); if (r) cam.rotateZ(r); const f = val(fov, q); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }
export const hand = (cam, t, a = 1) => { cam.rotateX(noise1(t * 0.8) * 0.005 * a); cam.rotateY(noise1(t * 0.7 + 9) * 0.006 * a); };
export function shake(cam, t, amt) { if (amt <= 0.001) return; cam.rotateX(noise1(t * 24) * 0.022 * amt); cam.rotateY(noise1(t * 24 + 40) * 0.022 * amt); cam.rotateZ(noise1(t * 24 + 90) * 0.012 * amt); }
export const hit = (t, t0, d = 0.5) => (t < t0 ? 0 : Math.exp(-(t - t0) / d * 3)), lin = (k) => clamp(k), sm = (a, b) => (x) => smooth(a, b, x);

// ---- acting ---------------------------------------------------------------------------------------------------------------------------------------
let CUT = 0, REC = null; // REC: a rehearsal, only the poses are wanted
const blink = (t, seed) => { if (t - CUT < 0.35) return 1; const u = (((t * 0.31 + seed * 0.37) % 1) + 1) % 1 / 0.31; return u < 0.035 ? 0.55 : u < 0.115 ? 0 : u < 0.155 ? 0.6 : 1; };
const spring = (u, a = 0.13) => (u <= 0 ? 0 : -a * smooth(0, 0.1, u) * Math.exp(-u * 7.5) * Math.cos(u * 23)); // (a tenth of a second to go down: no leap in one frame)
export const hop = (u, h = 0.08, d = 0.26) => (u <= 0 || u >= d ? 0 : h * 4 * (u / d) * (1 - u / d));
export const step = (P, dist, stride, run) => dist * (run ? 0.42 : 0.58) / stride;
export function idle(P, t, seed = 0, a = 1) {
  return { sway: noise1(t * 0.5 + seed) * 0.02 * a, tilt: noise1(t * 0.5 + seed + 3) * 0.03 * a, lean: 0.03 + Math.sin(t * 2.4 + seed) * 0.012 * a, head: [noise1(t * 0.6 + seed + 7) * 0.05 * a, noise1(t * 0.45 + seed + 11) * 0.09 * a, noise1(t * 0.4 + seed + 5) * 0.05 * a], tuft: [Math.sin(t * 3 + seed) * 0.05 + noise1(t * 1.4 + 3) * 0.07, Math.sin(t * 2.3 + seed) * 0.06 + 0.1 * noise1(t * 1.9)], squash: 1 + 0.008 * Math.sin(t * 2.4 + seed) * a };
}
// p: see pose() in epshadow/kids.js, plus gait, jolt (seconds since a scare), still, shiver (0..1); f: a face, plus noblink
export function act(P, t, p, f = { mouth: 'soft' }, seed = P.L.hip * 10) {
  if (!!p.tucked !== !!P.tucked) { P.tucked = p.tucked; for (const s of [-1, 1]) for (const m of [P.legs[s].th, P.legs[s].sh, P.legs[s].foot]) m.visible = !p.tucked; }
  const i = idle(P, t, seed, p.still ? 0.25 : 1), q = { ...i, ...(p.gait || {}), ...p }; if (p.head) q.head = [0, 1, 2].map((j) => (p.head[j] || 0) + i.head[j] * 0.6); if (p.gait && p.lean === undefined) q.lean = p.gait.lean;
  if (p.gait && p.hand) q.hand = { ...p.gait.hand, ...p.hand };
  if (p.jolt !== undefined) { q.squash = (q.squash || 1) + spring(p.jolt); if (p.at) q.at = [p.at[0], p.at[1] + hop(p.jolt - 0.03, p.hop ?? 0.07), p.at[2]]; }
  if (p.shiver) { q.jit = 0.007 * p.shiver * Math.sin(t * 61); q.jitH = 0.02 * p.shiver * Math.sin(t * 57); }
  { const L = P.L, y = L.hip + 0.03 + L.tor * 0.8 - (L.arm[0] + L.arm[1] + 0.04) * 0.94 - (q.hipY || 0); q.hand = { ...(q.hand || {}) }; for (const a of [-1, 1]) if (!q.hand[a] && !q.world?.[a]) q.hand[a] = [a * (L.sh + 0.072 + 0.012 * noise1(t * 0.8 + seed + a)), y, 0.05 + 0.03 * noise1(t * 0.7 + seed + a * 4)]; }
  if (p.grab) for (const a of [-1, 1]) if (p.grab[a]) { const [v, k] = p.grab[a], b = q.hand[a] || [a * (P.L.sh + 0.07), P.L.hip * 0.95, 0.05], dx = v.x - q.at[0], dz = v.z - q.at[2], c = Math.cos(q.ry || 0), s = Math.sin(q.ry || 0), w = [dx * c - dz * s, v.y - q.at[1], dx * s + dz * c]; q.hand[a] = mix3(b, w, k); } // grab: { 1: [a point in the world, 0..1] }: the hand goes there from where it swings
  P.pose(q); P.lastPose = q; if (!p.rx) P.root.position.y += 0.005; // a hair above the ground: soles and floor never share a plane
  if (REC) return;
  const open = f.open ?? 1, lid = open > 0.3 && !f.noblink ? blink(t, seed) : 1, dt = Math.floor(t * 0.9 + seed * 0.31), dart = f.noblink ? 0 : 0.11, lk = f.look || [0, 0];
  const g = dart ? { ...f, look: [lk[0] + dart * Math.sin(dt * 12.9), lk[1] + dart * 0.6 * Math.sin(dt * 7.7)] } : f; P.face(lid === 0 ? { ...g, open: 0, shut: 'calm' } : lid < 1 ? { ...g, open: open * lid } : g);
}
export const walk = (P, m, stride = P.L.hip * 0.9, o = {}) => ({ gait: gait(P, step(P, m, stride) + (o.ph || 0), { stride, ...o }) });
export const run = (P, m, stride = P.L.hip * 1.55, o = {}) => ({ gait: gait(P, step(P, m, stride, 1) + (o.ph || 0), { stride, run: 1, ...o }) });
export const crouch = (P, k = 1, o = {}) => ({ hipY: P.L.hip * 0.62 * k, lean: 0.12 + 0.5 * k, foot: { [-1]: [-P.L.sh * 0.7, 0, 0.1 * k, 0], 1: [P.L.sh * 0.7, 0.0, -0.12 * k, 0.6 * k] }, hipZ: -0.06 * k, ...o });
export const kneel = (P, k = 1) => ({ hipY: P.L.hip * 0.5 * k, hipZ: -0.1 * k, foot: { [-1]: [-P.L.sh * 0.55, P.L.leg * 2.1 * k, -P.L.hip * 0.57 * k, 1.2 * k], 1: [P.L.sh * 0.55, P.L.leg * 2.1 * k, -P.L.hip * 0.57 * k, 1.2 * k] }, knee: { [-1]: [-0.1, -0.35, 1], 1: [0.1, -0.35, 1] } });
// on a chair or a bed edge: y = the seat's height, p.at = the point on the floor under the hips
export const sit = (P, t = 0, y = 0.475) => { const h = y + 0.055, fy = Math.max(0, h - P.L.hip * 0.52 - 0.06), sw = fy > 0.02 ? 0.05 : 0, z = P.L.hip * 0.47; return { hipY: P.L.hip + 0.03 - h, lean: 0.05, foot: { [-1]: [-P.L.sh * 0.6, fy, z + sw * Math.sin(t * 2.6), 0.15 * (sw ? 1 : 0)], 1: [P.L.sh * 0.6, fy, z + sw * Math.sin(t * 2.6 + 2.4), 0.15 * (sw ? 1 : 0)] }, knee: { [-1]: [-0.1, 0.6, 1], 1: [0.1, 0.6, 1] } }; };
// on the floor, knees drawn up, arms round them
export const huddle = (P) => { const L = P.L; return { hipY: L.hip - 0.09, lean: 0.12, foot: { [-1]: [-L.sh * 0.5, 0, L.hip * 0.62, 0], 1: [L.sh * 0.5, 0, L.hip * 0.62, 0] }, knee: { [-1]: [-0.05, 1, 0.5], 1: [0.05, 1, 0.5] }, hand: { [-1]: [-0.035, L.hip * 0.52, L.hip * 0.62], 1: [0.05, L.hip * 0.47, L.hip * 0.63] }, elbow: { [-1]: [-1, -0.2, 0.2], 1: [1, -0.2, 0.2] } }; };
// lying on the back along +x..: at = where the pelvis lies, head toward -x (ry = PI/2 turns the feet to +x)
export const lie = (P, at, ry = PI / 2) => ({ at: [at[0] + Math.sin(ry) * (P.L.hip + 0.03), at[1], at[2] + Math.cos(ry) * (P.L.hip + 0.03)], ry, rx: -PI / 2, hipY: 0, lean: 0, foot: { [-1]: [-P.L.sh * 0.6, 0, 0, 0], 1: [P.L.sh * 0.6, 0, 0, 0] }, tucked: 1 }); // tucked: under a blanket no knee or foot is drawn (they came through it)

// ---- the film --------------------------------------------------------------------------------------------------------------------------------------
const base = { aces: 0, split: 0, bloom: 0.28, thresh: 0.98, vignette: 0.26, grain: 0.018, contrast: 1.04, sat: 1.06, bars: 0, aberr: 0.0008 };
export const MEMORY = { sat: 0.72, tint: [1.04, 1.0, 1.0], vignette: 0.6, contrast: 1.02 };
const SHM = new THREE.MeshBasicMaterial({ color: 0x3a2f86, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function flatShade(P) { const L = P.L, s = new THREE.Shape(), H = L.hip + L.tor, w = L.sh; s.moveTo(-w * 0.75, 0); s.lineTo(-w * 1.0, L.hip); s.lineTo(-w * 1.25, H * 0.98); s.lineTo(-L.R * 0.35, H); s.absarc(0, H + L.R * 0.85, L.R, -2.2, -0.94, true); s.lineTo(w * 1.25, H * 0.98); s.lineTo(w * 1.0, L.hip); s.lineTo(w * 0.75, 0); s.lineTo(w * 0.2, 0); s.lineTo(0, L.hip * 0.8); s.lineTo(-w * 0.2, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 14).rotateX(-PI / 2), SHM); P.flat = m; m.visible = false; m.renderOrder = 1; }

export function kit({ T, WT, DURATION, hot = [], soft = {}, tail = 0.35 }) {
  const S = (id, f = 0) => T[id][0] + f * T[id][1], E = (id, o = 0) => T[id][0] + T[id][1] + o, Wd = (id, i, end) => { const w = WT[id][Math.min(i, WT[id].length - 1)]; return end ? w[2] : w[1]; };
  const LIST = [], BG = {}, K = { S, E, Wd, ALL: [], NOW: 0, LIFE: null, C: {} }; let W0 = null;
  // cast({ name: figure or thing }): everything that comes and goes; only what use() names is on
  K.cast = (o) => { Object.assign(K.C, o); K.ALL = Object.values(K.C); return K.C; };
  K.people = (o) => K.cast(Object.fromEntries(Object.entries(o).map(([k, v]) => { const P = Array.isArray(v) ? makePerson(...v) : makePerson(v); flatShade(P); return [k, P]; })));
  K.world = (w) => { W0 = w; K.LIFE = buildLife(w); if (QS.has('qa')) { K.worlds = w; globalThis.KIT = K; } return w; }; // (KIT: for render/order_check.mjs)
  K.use = (set, list) => { const sc = W0[set].scene; for (const q of K.ALL) { const on = list.includes(q); q.root.visible = on; if (q.flat) { q.flat.visible = false; q.shade(true); } if (on && q.root.parent !== sc) sc.add(q.root); } const L = W0[set].L; if (L) L.U.uT.value = K.NOW; if (L?.pt) { L.pt.userData.home ||= L.pt.position.clone(); L.pt.position.copy(L.pt.userData.home); } }; // (the lamp back in its place: no shot takes the light of the shot before it)
  K.also = (set, q) => { const sc = W0[set].scene; if (q.root.parent !== sc) sc.add(q.root); q.root.visible = true; return q; };
  K.put = (q, at, ry = 0, k) => { q.root.position.set(...at); if (Array.isArray(ry)) q.root.rotation.set(...ry); else q.root.rotation.set(0, ry, 0); if (k) q.root.scale.setScalar(k); return q; };
  K.hold = (q, P, s, off = [0, 0, 0], rot) => { const h = P.arms[s].hand, p = V(...off).applyQuaternion(h.getWorldQuaternion(new THREE.Quaternion())).add(h.getWorldPosition(V())); q.root.position.copy(p); if (rot) { q.root.quaternion.copy(h.getWorldQuaternion(new THREE.Quaternion())); q.root.rotateX(rot[0]); q.root.rotateY(rot[1]); q.root.rotateZ(rot[2]); } }; // a thing in a hand
  // somebody of the town in the background, with a flat shadow away from the sun
  K.ext = (set, P, t, p, f) => { const sc = W0[set].scene, d = W0[set].L.U.uSun.value; if (P.root.parent !== sc) sc.add(P.root); P.root.visible = true; P.shade(false); if (P.flat.parent !== sc) sc.add(P.flat); act(P, t, p, f); P.flat.visible = true; P.flat.position.set(p.at[0], p.at[1] + 0.012, p.at[2]); P.flat.rotation.set(0, Math.atan2(-d.x, -d.z) + PI, 0); P.flat.scale.set(1, 1, Math.min(3.6, Math.hypot(d.x, d.z) / Math.max(0.08, d.y))); };
  K.stroll = (set, P, t, x, z0, v, u, o = {}) => K.ext(set, P, t, { at: [x, o.y ?? (Math.abs(x) > 3.5 ? 0.125 : 0), z0 + v * u], ry: v < 0 ? PI : 0, gait: gait(P, step(P, Math.abs(v) * u, 0.5) + 0.3, { stride: 0.5 }), ...o }, o.face || { mouth: 'smile' });
  K.shot = (at, set, name, run) => LIST.push({ at, set, name, run }); K.bg = (name, fn) => { BG[name] = fn; };
  // a soft background in close-ups: return K.focus(cam, P, strength) with the grade
  K.focus = (cam, P, a = 0.6) => (QS.has('sharp') ? {} : { focus: cam.position.distanceTo(P.isVector3 ? P : headW(P)) - (P.isVector3 ? 0 : P.L.R * 0.6), aperture: a });
  let hole = null; K.peep = (set, cam, r = 0.3) => { if (!hole) { hole = new THREE.Mesh(new THREE.RingGeometry(1, 9, 64), new THREE.MeshBasicMaterial({ color: 0x120a12, transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide })); hole.renderOrder = 99; hole.frustumCulled = false; K.ALL.push(K.C.hole = { root: hole }); } const sc = W0[set].scene; if (hole.parent !== sc) sc.add(hole); hole.visible = true; cam.updateMatrixWorld(); hole.position.copy(cam.localToWorld(V(0, 0, -0.5))); hole.quaternion.copy(cam.quaternion); hole.scale.setScalar(r * 0.5); };

  let FILM = null; const fr = (t) => Math.round(t * 30) / 30;
  // Smooth acting: before a frame is drawn the shot is rehearsed three frames back and three ahead (inside the shot), and arms, hands, head and back take the weighted middle.
  // A move that would leap in one frame gets a start and an end over six; steady moves and touches stay where they are, nothing lags. (Legs, feet and places are not touched: no sliding.)
  const KER = [[-3, 1], [-2, 6], [-1, 15], [0, 20], [1, 15], [2, 6], [3, 1]], CAM2 = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 1600);
  const rehearse = (s, w, t, t0, t1) => { const got = new Map(); let last; globalThis.REHEARSE = true;
    globalThis.POSETAP = (P, r) => { last.set(P, [r, P.root.position.clone(), P.root.rotation.y]); return r; }; // (posed twice in a frame: the second one is what is seen)
    for (const [d, q] of KER) { const T = Math.max(t0, Math.min(t1 - 1 / 30, t + d / 30)), u = T - t0; last = new Map(); REC = got; K.NOW = T; K.LIFE.begin(s.set, T); K.LIFE.cam = CAM2; if (w[s.set].begin) { w[s.set].fire = w[s.set].cold ? 0 : 1; w[s.set].begin(T, CAM2); } const k = u / (t1 - t0); s.run(w, T, k, CAM2, u); const b = BG[s.name]; if (b) b(w, T, u, k, CAM2); if (K.late) { K.late(CAM2); K.late = null; } for (const [P, e] of last) { if (!got.has(P)) got.set(P, []); got.get(P).push([q, ...e]); } }
    REC = null; globalThis.REHEARSE = false;
    globalThis.POSETAP = (P, r) => { const L = got.get(P), mid = (L || []).findIndex((e) => e[0] === 20); if (mid < 0) return r; let i0 = mid, i1 = mid; const near = (a, b) => a[2].distanceTo(b[2]) < 0.5 && Math.abs(Math.sin((a[3] - b[3]) / 2)) < 0.5; while (i0 > 0 && near(L[i0], L[i0 - 1])) i0--; while (i1 < L.length - 1 && near(L[i1], L[i1 + 1])) i1++; const use = L.slice(i0, i1 + 1); // (somebody put down in another place is a cut, not a move)
      const o = {}; let W = 0; for (const [q] of use) W += q;
      // the legs: only where a foot leaps (a walk that ends in a stand); a step that rolls on is left alone, or the feet would slide
      let leap = 0; for (const s of ['f-1', 'f1']) for (let i = 1; i < use.length - 1; i++) { const [a, b, c] = [use[i - 1][1][s], use[i][1][s], use[i + 1][1][s]]; leap = Math.max(leap, Math.hypot(...[0, 1, 2].map((j) => a[j] - 2 * b[j] + c[j])) / P.L.hip); } const g = smooth(0.12, 0.24, leap);
      for (const key of Object.keys(r)) { const v = r[key].map(() => 0); for (const [q, e] of use) e[key].forEach((x, i) => { v[i] += x * q / W; }); o[key] = key[0] === 'f' || key[0] === 'k' ? v.map((x, i) => lerp(r[key][i], x, g)) : v; } return o; }; };
  const frame = (s, t0, t1 = t0 + 1) => (w, t, k, cam) => { if (!QS.has('raw')) rehearse(s, w, t, t0, t1); K.NOW = t; CUT = t0; WIND.uW.value = t; K.LIFE.begin(s.set, t); K.LIFE.cam = cam; setInk(6, 4.2); for (const q of Object.values(w)) if (q.open) q.open = false; if (w[s.set].begin) { w[s.set].fire = w[s.set].cold ? 0 : 1; w[s.set].begin(t, cam); } const u = t - t0, r = s.run(w, t, k, cam, u) || {}, b = BG[s.name]; if (b) b(w, t, u, k, cam); if (K.late) { K.late(cam); K.late = null; } if (w[s.set].cut) w[s.set].cut(cam); globalThis.POSETAP = null; return { ...base, ...r }; };
  K.find = (name) => LIST.find((s) => s.name === name); // a shot by its name (for a cover)
  K.film = (o = {}) => { LIST.sort((a, b) => a.at - b.at); if (QS.has('cover') && o.cover) return [{ t0: 0, t1: 1, set: o.cover.set, name: 'cover', run: frame({ ...o.cover, name: 'cover' }, 0) }]; FILM = LIST.map((s, i) => { const t0 = i ? fr(s.at) : 0, t1 = i + 1 < LIST.length ? fr(LIST[i + 1].at) : DURATION; return { t0, t1, set: s.set, name: s.name, run: frame(s, t0, t1) }; }); return FILM; };
  K.duration = () => (QS.has('cover') ? 1 : DURATION);
  // captions: one to three words at a time, the hot words in yellow
  const HOT = new Set(hot), WEAK = new Set(['a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'so', 'but', 'and', 'my', 'his', 'her', 'your', 'i', 'he', 'she', 'was', 'by', 'had', 'with', 'you', 'we', 'for', 'if', 'then', 'that', 'out']); let CH = null;
  const chunks = () => { const out = [];
    for (const id of Object.keys(WT)) { let c = null; for (const [w, t0, t1] of WT[id]) { const len = c ? c.words.join(' ').length + 1 + w.length : 99; if (!c || len > 13 || c.words.length >= 3 || /[.?!,:]$/.test(c.words[c.words.length - 1])) { c = { words: [], wt: [], t0, t1, line: id }; out.push(c); } c.words.push(w); c.wt.push(t0); c.t1 = t1; } }
    for (let i = 0; i < out.length - 1; i++) { const c = out[i], n = out[i + 1], l = c.words[c.words.length - 1]; if (c.words.length > 1 && WEAK.has(l.toLowerCase()) && n.line === c.line && (l + ' ' + n.words.join(' ')).length <= 15) { c.words.pop(); n.words.unshift(l); n.t0 = c.wt.pop(); n.wt.unshift(n.t0); } }
    for (let i = 0; i < out.length - 1; i++) { const c = out[i], n = out[i + 1]; if (c.words.length === 1 && WEAK.has(c.words[0].toLowerCase()) && n.line === c.line) { n.words.unshift(...c.words); n.wt.unshift(c.t0); n.t0 = c.t0; out.splice(i--, 1); } }
    out.forEach((c, i) => { const n = out[i + 1], cut = (FILM || []).find((s) => s.t0 > c.t1 - 0.02); c.end = Math.min(n ? n.t0 : 1e9, c.t1 + (n ? 0.35 : 0.6), cut ? cut.t0 : 1e9); }); return out; };
  K.overlay = (cover) => (t) => {
    if (QS.has('cover')) return (cover || []).map(([text, y, color, size]) => ({ block: true, text, size: size || 122, scale: 1, x: 0.5, y, align: 'center', color, track: 3, edge: 0.16, shadow: 0.7 }));
    if (QS.has('nocap')) return []; CH ||= chunks(); const c = CH.find((x) => t >= x.t0 - 0.03 && t < x.end); if (!c) return [];
    const pop = 1 + 0.18 * (1 - easeOut((t - c.t0 + 0.03) / 0.12)), text = c.words.join(' ').toUpperCase(), hotOn = c.words.some((w) => HOT.has(w.toUpperCase().replace(/[.,?!:]/g, '')));
    return [{ block: true, text, size: 72 * Math.min(1, 13 / text.length), scale: pop, x: 0.5, y: 0.735, align: 'center', color: hotOn ? '#ffe600' : '#ffffff', track: 2, edge: 0.18, shadow: 0.6 }];
  };
  void soft; void tail; void toon; void M; return K;
}
