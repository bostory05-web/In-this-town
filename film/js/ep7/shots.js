// LOST LEGENDS — Episode 007: Your Life as the Youngest Pirate on the Ship (1716)
// The edit: every shot with its timing, camera, action and light. Shot times are tied to the line timings
// in timing.js (audio/ep7_timing.py), so the picture follows the voices.
//
// Second person: "you" are Finn, three days aboard the Black Kestrel (no lines). Three speakers, each on
// screen with lip movement when they speak: Tom Wick (young), Captain Crane (captain), Ruth (mate).
// A summer day: pre-dawn berth, gold dawn, bright morning, noon chase, sunlit cabin, sunset, moonlit
// midnight, dawn. Cold open, no title card.
//
// Everyone on deck lives in ship space (children of the ship group), so they ride her roll; cameras are
// placed in ship space too and kept level with the world horizon. Held things are held (IK to the hand);
// nothing is placed flush on anything.
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, fbm1 } from '../util.js';
import { buildWorld as BW, fitShadow, CABIN, LADDER, MESS, POWDER } from './sets.js';
import { DECK, QDECK, QX, MAINX, FOREX, HATCHX, TOPY, LAMP, WATERLINE } from './ship.js';
import { DURATION as DUR, T, LIPS } from './timing.js';

export const DURATION = DUR;
export const NEAR = { sea: 0.05, inside: 0.02 };
export async function buildWorld() { return BW(); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const E = (k) => ease(clamp(k));
const S_ = (id, o = 0) => T[id][0] + o;
const END = (id, o = 0) => T[id][0] + T[id][1] + o;

// ------------------------------------------------------------------ light
const A = {
  dawn: { zenith: [0.1, 0.15, 0.32], horizon: [1.0, 0.62, 0.42], fog: [0.82, 0.64, 0.56], fogDensity: 0.0016,
    sunDir: [1, 0.13, 0.35], sunColor: [2.4, 1.35, 0.7], sunSize: 1.3, cloud: [1.0, 0.66, 0.6], cloudCover: 0.3, horizonFog: 0.22,
    amp: 0.07, light: [1.2, 0.84, 0.6], lightIntensity: 2.4, sky: [0.5, 0.55, 0.78], ground: [0.42, 0.34, 0.26], hemi: 1.0, deep: [0.0, 0.035, 0.065], sss: [0.03, 0.13, 0.15] },
  day: { zenith: [0.07, 0.25, 0.66], horizon: [0.62, 0.8, 0.94], fog: [0.62, 0.78, 0.9], fogDensity: 0.0011,
    sunDir: [0.45, 0.62, 0.55], sunColor: [2.6, 2.4, 2.1], sunSize: 1.2, cloud: [1.05, 1.05, 1.08], cloudCover: 0.22, horizonFog: 0.1,
    amp: 0.08, light: [1.3, 1.2, 1.04], lightIntensity: 3.3, sky: [0.5, 0.68, 0.98], ground: [0.58, 0.52, 0.4], hemi: 1.15, deep: [0.0, 0.07, 0.11], sss: [0.03, 0.24, 0.24] },
  noon: { zenith: [0.05, 0.22, 0.64], horizon: [0.66, 0.82, 0.95], fog: [0.66, 0.8, 0.92], fogDensity: 0.001,
    sunDir: [0.2, 0.86, 0.45], sunColor: [3, 2.8, 2.5], sunSize: 1.1, cloud: [1.08, 1.08, 1.1], cloudCover: 0.18, horizonFog: 0.1,
    amp: 0.12, light: [1.35, 1.28, 1.12], lightIntensity: 3.6, sky: [0.5, 0.66, 0.95], ground: [0.6, 0.55, 0.42], hemi: 1.1, deep: [0.0, 0.07, 0.11], sss: [0.03, 0.25, 0.25] },
  golden: { zenith: [0.1, 0.2, 0.46], horizon: [1.05, 0.74, 0.46], fog: [0.9, 0.72, 0.55], fogDensity: 0.0015,
    sunDir: [-0.85, 0.22, 0.35], sunColor: [2.8, 1.8, 0.9], sunSize: 1.3, cloud: [1.1, 0.8, 0.6], cloudCover: 0.28, horizonFog: 0.16,
    amp: 0.1, light: [1.4, 1.0, 0.62], lightIntensity: 2.8, sky: [0.5, 0.55, 0.75], ground: [0.5, 0.38, 0.26], hemi: 0.95, deep: [0.0, 0.05, 0.08], sss: [0.04, 0.18, 0.17] },
  sunset: { zenith: [0.08, 0.1, 0.28], horizon: [1.2, 0.5, 0.24], fog: [0.85, 0.45, 0.3], fogDensity: 0.0018,
    sunDir: [-1, 0.06, 0.3], sunColor: [3.4, 1.3, 0.4], sunSize: 1.5, cloud: [1.1, 0.5, 0.4], cloudCover: 0.32, horizonFog: 0.25,
    amp: 0.08, light: [1.45, 0.7, 0.36], lightIntensity: 2.2, sky: [0.45, 0.4, 0.6], ground: [0.35, 0.22, 0.16], hemi: 0.85, deep: [0.0, 0.03, 0.05], sss: [0.06, 0.1, 0.1] },
  night: { zenith: [0.008, 0.016, 0.042], horizon: [0.05, 0.08, 0.14], fog: [0.035, 0.055, 0.09], fogDensity: 0.002,
    sunDir: [-0.35, 0.4, -0.85], sunColor: [0.55, 0.62, 0.8], sunSize: 2.6, cloud: [0.08, 0.1, 0.14], cloudCover: 0.22, horizonFog: 0.25,
    amp: 0.06, light: [0.55, 0.66, 0.98], lightIntensity: 0.7, sky: [0.22, 0.28, 0.48], ground: [0.03, 0.03, 0.05], hemi: 0.5, deep: [0.002, 0.01, 0.02], sss: [0.0, 0.03, 0.04] },
  haze: { zenith: [0.14, 0.14, 0.26], horizon: [1.0, 0.66, 0.46], fog: [0.86, 0.66, 0.54], fogDensity: 0.0026,
    sunDir: [0.9, 0.08, -0.4], sunColor: [2.6, 1.3, 0.6], sunSize: 1.8, cloud: [0.9, 0.6, 0.5], cloudCover: 0.3, horizonFog: 0.4,
    amp: 0.06, light: [1.2, 0.75, 0.5], lightIntensity: 1.5, sky: [0.45, 0.42, 0.55], ground: [0.3, 0.22, 0.18], hemi: 0.85, deep: [0.0, 0.03, 0.05], sss: [0.05, 0.1, 0.1] },
};
const GRADE = {
  dawn: { exposure: 1.0, bloom: 0.45, thresh: 0.9, tint: [1.04, 0.98, 0.92], sat: 1.1, contrast: 1.06, vignette: 0.35 },
  day: { exposure: 1.0, bloom: 0.3, thresh: 1.0, tint: [1.02, 1.0, 0.97], sat: 1.12, contrast: 1.06, vignette: 0.3 },
  noon: { exposure: 0.97, bloom: 0.3, thresh: 1.0, tint: [1.02, 1.0, 0.97], sat: 1.12, contrast: 1.07, vignette: 0.3 },
  golden: { exposure: 1.0, bloom: 0.4, thresh: 0.95, tint: [1.06, 0.98, 0.9], sat: 1.1, contrast: 1.06, vignette: 0.35 },
  sunset: { exposure: 1.02, bloom: 0.5, thresh: 0.85, tint: [1.06, 0.95, 0.88], sat: 1.12, contrast: 1.08, vignette: 0.4 },
  night: { exposure: 1.3, bloom: 0.55, thresh: 0.7, tint: [0.92, 0.98, 1.08], sat: 0.95, contrast: 1.1, vignette: 0.5 },
  berth: { exposure: 1.25, bloom: 0.5, thresh: 0.8, tint: [1.05, 0.97, 0.9], sat: 1.0, contrast: 1.08, vignette: 0.5 },
  cabin: { exposure: 1.1, bloom: 0.45, thresh: 0.9, tint: [1.04, 0.99, 0.93], sat: 1.05, contrast: 1.06, vignette: 0.4 },
};
const G = (k, extra = {}) => ({ ...GRADE[k], ...extra });

// ------------------------------------------------------------------ people
const blink = (t, k = 0) => { const u = (t + k * 0.77) % 3.9; return u < 0.13 ? Math.sin((u / 0.13) * PI) : 0; };
const idle = (t, k = 0, extra = {}) => ({ breath: Math.sin(t * 1.7 + k), blink: blink(t, k), yaw: 0.08 * Math.sin(t * 0.4 + k), pitch: 0.03 * Math.sin(t * 0.6 + k * 2),
  armL: [0.03 * Math.sin(t * 0.8 + k), 0.07], armR: [-0.03 * Math.sin(t * 0.8 + k), 0.07], curl: 0.35, ...extra });
function lip(id, t, s = 0.9) {
  const L = LIPS[id]; if (!L) return 0;
  const f = (t - L.at) * 24; if (f < 0 || f >= L.env.length - 1) return 0;
  const i = Math.floor(f), k = f - i; return s * (L.env[i] * (1 - k) + L.env[i + 1] * k);
}
const talk = (id, t, k = 0, extra = {}) => { const m = lip(id, t); return idle(t, k, { mouth: m, pitch: 0.04 * Math.sin(t * 2.3) * (m > 0.1 ? 1 : 0.3), ...extra }); };
const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
const KNEEL = { legL: 0, legR: 0, kneeL: 1.55, kneeR: 1.55, bob: -0.38, lean: 0.55, armL: [-0.9, 0.12], armR: [-0.9, -0.05], elbowL: 0.35, elbowR: 0.35, pitch: 0.35 };
const SIT = { legL: -1.5, legR: -1.45, kneeL: 1.5, kneeR: 1.45, bob: -0.44 };
const CROUCH = { legL: -1.2, legR: -0.9, kneeL: 2.1, kneeR: 1.9, bob: -0.5, lean: 0.35 };
function headW(p) { p.group.updateMatrixWorld(true); return p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * (p.h || 1), 0)); }
function fwdW(p) { const q = new THREE.Quaternion(); p.group.getWorldQuaternion(q); const f = V(0, 0, 1).applyQuaternion(q); f.y = 0; return f.normalize(); }
function faceCam(cam, p, { dist = 1, side = 0.2, up = 0.02, fov = 30, aim = [0, 0, 0] } = {}) {
  const h = headW(p), f = fwdW(p), left = V(f.z, 0, -f.x);
  cam.position.copy(h).addScaledVector(f, dist).addScaledVector(left, side).add(V(0, up, 0)); cam.up.set(0, 1, 0); cam.lookAt(h.clone().add(V(...aim)));
  cam.fov = fov; cam.updateProjectionMatrix();
}
function walkTo(p, a, b, k, stride, extra = {}) { // walk from a=[x,z] to b, k 0..1 (linear); phase from distance
  const x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), d = Math.hypot(b[0] - a[0], b[1] - a[1]) * k;
  p.group.position.x = x; p.group.position.z = z; p.group.rotation.y = yawTo(a[0], a[1], b[0], b[1]);
  p.walk((d / stride) * PI, 1, extra);
}

// ------------------------------------------------------------------ the sea, every frame
const SPEED = 2.2;
let SX = 0; // the ship's world x this frame
function sea(W, t, atmo, o = {}) {
  const S = W.sea, U = S.U, sh = S.ship;
  const { speed = SPEED, heading = 0, flag = 0, lamp = 0, merchant = null, bay = false, sand = 1, wind = 1, roll = 1, heel = 0, sharks = 0 } = o;
  S.atmosphere(atmo); U.uTime.value = t; U.uFlash.value = 0;
  SX = speed * t;
  sh.group.position.set(SX, -WATERLINE, 0);
  sh.group.rotation.set(0.012 * roll * Math.sin(t * 0.55) + heel, heading, 0.005 * roll * Math.sin(t * 0.43 + 1), 'YXZ');
  sh.group.updateMatrixWorld(true);
  sh.update(t, { flag, wind });
  sh.sternLantern.set(lamp); S.lampKey.intensity = lamp * 7; S.lampKey.position.set(LAMP.x + 0.36, QDECK + 1.45, LAMP.z);
  sh.doorPiv.rotation.y = 0; sh.bellPiv.rotation.x = 0; sh.tally.material.map = sh.tallyM.map;
  S.follow(SX, 0);
  U.uIsleK.value = sand; U.uIsleY.value = 0;
  U.uHull.value[0].set(SX, 0, heading, 1); U.uHull.value[1].set(0, 0, 0, 0);
  U.uLamp.value[0].set(0, 0, 0, 0); U.uLamp.value[1].set(0, 0, 0, 0);
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uRipple.value.set(0, 0, 0, 0);
  if (sharks) { U.uBeast.value.set(SX + 3 + 4 * Math.sin(t * 0.21), 9 + 2 * Math.sin(t * 0.17), 0.4 + 0.5 * Math.sin(t * 0.2), 0.55 * sharks); U.uBeastSize.value.set(3.2, 0.9); }
  else U.uBeast.value.set(0, 0, 0, 0);
  for (const p of [...Object.values(S.P), ...S.extras]) { p.group.visible = false; p.group.rotation.set(0, 0, 0); p.lookEyes(0, 0); if (p.h) p.group.scale.setScalar(p.h); }
  S.msail.forEach((p) => { p.group.visible = false; });
  Object.values(S.props).forEach((m) => { m.visible = false; m.rotation.set(0, 0, 0); });
  S.merchant.group.visible = !!merchant;
  if (merchant) { const m = S.merchant; m.group.position.set(SX + merchant.dx, -0.35 + 0.08 * Math.sin(t * 0.7), merchant.dz); m.group.rotation.set(0.02 * Math.sin(t * 0.6), merchant.h ?? 0, 0, 'YXZ'); m.sails.forEach((s) => { s.scale.y = merchant.sails ?? 1; }); m.group.updateMatrixWorld(true); }
  S.bay.visible = bay;
  S.sunGlow.material.opacity = 0; S.moonKey.intensity = atmo === A.night ? 1.2 : 0;
  if (atmo === A.night) { S.moonKey.position.copy(L2W(S, V(-30, 40, -60))); S.moonKey.target.position.copy(L2W(S, V(0, 2, 0))); S.moonKey.target.updateMatrixWorld(); }
  return S;
}
function on(S, id, x, z, yaw = 0, y = DECK) { const p = S.P[id] || S.extras[id]; p.group.visible = true; p.group.position.set(x, y, z); p.group.rotation.set(0, yaw, 0); return p; }
const L2W = (S, v) => S.ship.group.localToWorld(v.clone());
function camS(S, cam, p, l, fov = 40, roll = 0) { // a camera given in ship space (kept level with the horizon)
  cam.position.copy(L2W(S, p)); cam.up.set(0, 1, 0); cam.lookAt(L2W(S, l)); if (roll) cam.rotateZ(roll); cam.fov = fov; cam.updateProjectionMatrix();
}
function shade(S, at, r = 14) { fitShadow(S, L2W(S, at), r); }
function glowSun(S, cam, op = 0.5, scale = 220) { S.sunGlow.material.opacity = op; S.sunGlow.scale.setScalar(scale); S.sunGlow.position.copy(cam.position).addScaledVector(S.U.uSunDir.value, 700); }
// the working deck: hands busy about the ship (background life)
function crew(S, t, mode = 'work', skip = []) {
  const spots = {
    work: [['x0', 5.6, 2.6, -0.3, 'look'], ['x1', -5.0, -2.4, 1.4, 'idle'], ['x2', 9.6, -1.8, -1.2, 'talk'], ['x3', -1.8, 2.2, 0.2, 'idle'], ['x4', 2.6, -2.6, 2.6, 'look'], ['x5', 11.5, 1.2, -2.0, 'talk'],
      ['bosun', 3.6, 0.9, -1.4, 'idle'], ['sailor', -6.2, 1.6, 0.8, 'talk'], ['navigator', -10.2, -1.2, 1.6, 'idle', QDECK], ['cook', 7.0, -0.6, 2.0, 'idle']],
    party: [['x0', 3.0, 1.2, -1.2, 'dance'], ['x1', 4.2, -0.4, 1.6, 'dance'], ['x2', 2.0, -1.4, 0.6, 'clap'], ['x3', 5.4, 1.6, -2.4, 'cheer'], ['x4', 1.2, 0.8, 2.6, 'clap'], ['x5', 6.2, -1.4, -1.0, 'clap'],
      ['bosun', 3.4, -2.4, 0.3, 'clap'], ['sailor', 6.0, 0.3, -1.8, 'dance'], ['navigator', 0.4, 2.4, 2.8, 'idle'], ['cook', 7.0, -2.6, -0.6, 'cheer'], ['lookout', 1.6, -2.8, 0.9, 'fiddle']],
  }[mode];
  spots.forEach(([id, x, z, yaw, act, y = DECK], i) => {
    if (skip.includes(id)) return;
    const p = id[0] === 'x' ? S.extras[+id[1]] : S.P[id]; p.group.visible = true; p.group.position.set(x, y, z); p.group.rotation.set(0, yaw, 0);
    const k = i * 1.3;
    // simple, readable actions only (arms flung about with nothing in the hands read as random)
    if (act === 'talk') { const g = Math.sin(t * 1.3 + k); p.pose(idle(t, k, { mouth: 0.25 * Math.max(0, Math.sin(t * 7 + k)) * (g > -0.3 ? 1 : 0), armR: [-0.45 - 0.12 * g, 0.12], elbowR: 1.25, yaw: 0.25 * Math.sin(t * 0.5 + k) })); }
    else if (act === 'look') p.pose(idle(t, k, { yaw: 0.5 * Math.sin(t * 0.25 + k), pitch: -0.05 }));
    else if (act === 'dance') { const s2 = Math.sin(t * 4.4 + k), b = Math.abs(s2); p.pose(idle(t, k, { expr: 'happy', bob: 0.035 * b, armL: [-0.55 + 0.3 * s2, 0.12], armR: [-0.55 - 0.3 * s2, 0.12], elbowL: 1.5, elbowR: 1.5, curl: 0.9,
      legL: -0.5 * Math.max(0, s2), kneeL: 0.04 + 0.9 * Math.max(0, s2), legR: -0.5 * Math.max(0, -s2), kneeR: 0.04 + 0.9 * Math.max(0, -s2), twist: 0.15 * s2 })); }
    else if (act === 'clap') { const c = Math.max(0, Math.sin(t * 8.4 + k)); p.pose(idle(t, k, { expr: 'happy', armL: [-0.95, -0.42 + 0.14 * c], armR: [-0.95, -0.42 + 0.14 * c], elbowL: 1.35, elbowR: 1.35, curl: 0.1 })); }
    else if (act === 'cheer') { const c = Math.abs(Math.sin(t * 2.2 + k)); p.pose(idle(t, k, { expr: 'happy', mouth: 0.35 * c, armR: [-2.75, 0.2], elbowR: 0.35 + 0.3 * c, curl: 1, bob: 0.02 * c })); }
    else if (act === 'fiddle') { const s2 = Math.sin(t * 7); p.pose(idle(t, k, { expr: 'happy', armL: [-1.2, 0.5], elbowL: 1.9, armR: [-0.9, 0.4 + 0.15 * s2], elbowR: 1.4 + 0.2 * s2, tilt: 0.3, curl: 0.8 })); }
    else p.pose(idle(t, k, { expr: mode === 'party' ? 'happy' : 'neutral' }));
  });
}
// Finn and Tom on the starboard mainmast shrouds: ratline r (float), across a (0..1); body outside the shrouds facing in
// (drop: lower the body half a rung in close-ups so no ratline crosses the face)
function onShrouds(S, p, r, a, t, { reachUp = 3, look = 0, expr = 'determined', phase = 0, still = false, drop = 0 } = {}) {
  const sh = S.ship, n = sh.ratN;
  const foot = sh.ratline(1, r, a), nrm = V(0, 0.275, 0.961), up = sh.ratline(1, r + 1, a).sub(foot).normalize();
  p.group.visible = true; p.group.position.copy(foot).addScaledVector(nrm, 0.16).addScaledVector(up, -drop); p.group.rotation.set(0.24, PI, 0, 'YXZ');
  const ph = still ? 0 : phase;
  p.pose(idle(t, 0, { expr, legL: -0.55 - 0.35 * Math.max(0, Math.sin(ph)), kneeL: 0.8 + 0.5 * Math.max(0, Math.sin(ph)), legR: -0.55 - 0.35 * Math.max(0, -Math.sin(ph)), kneeR: 0.8 + 0.5 * Math.max(0, -Math.sin(ph)), yaw: look, pitch: -0.15, curl: 0.9 }));
  p.group.updateMatrixWorld(true);
  const rl = Math.min(n - 1, Math.round(r + reachUp + (still ? 0 : 0.5 * Math.sin(ph)))), rr = Math.min(n - 1, Math.round(r + reachUp - 0.6 + (still ? 0 : -0.5 * Math.sin(ph))));
  const sp = still ? 0.166 : 0.13; p.reach(0, L2W(S, sh.ratline(1, rl, clamp(a + sp))), { point: 'hold' }); p.reach(1, L2W(S, sh.ratline(1, rr, clamp(a - sp))), { point: 'hold' });
}

// ------------------------------------------------------------------ inside, every frame
function inside(W, t, mode = 'berth', o = {}) {
  const I = W.inside; I.update(t);
  for (const p of [...Object.values(I.P), ...I.extras]) { p.group.visible = false; p.group.rotation.set(0, 0, 0); p.lookEyes(0, 0); }
  I.myBiscuit.visible = false; I.weevils.forEach((w) => { w.visible = false; }); I.cartridge.visible = false;
  I.openList.visible = false; I.oldBook.visible = true; I.logbook.position.set(0.2, I.TOP + 0.061, 0.05); I.logbook.rotation.set(0, 0, 0); I.doorPiv.rotation.y = 0;
  const dark = mode === 'predawn', morning = mode === 'morning', powder = mode === 'powder', cab = mode === 'cabin';
  I.hammocks.forEach((h) => { h.g.visible = dark; h.piv.rotation.x = 0; }); // slung at night, stowed by day
  I.lanterns.forEach((l, k) => l.set(dark ? 0.75 : powder ? (k === 2 ? 1.6 : 1.0) : morning ? 1.0 : 0));
  I.shaft.intensity = morning ? 55 : powder ? 30 : 0; I.shaftGlow.material.opacity = morning ? 0.07 : powder ? 0.04 : 0;
  I.skyM.color.setRGB(...(dark ? [0.05, 0.07, 0.12] : [1.0, 0.95, 0.85]));
  I.hemiB.intensity = dark ? 0.12 : morning ? 0.55 : powder ? 0.32 : 0.45;
  I.winSun.intensity = cab ? 3.6 : 0; I.cabFill.intensity = cab ? 2.2 : 0; I.dust.material.opacity = 0;
  I.cabFill.position.set(CABIN.x - 0.2, 1.45, 0.5); // bounce off the sunlit table onto faces
  return I;
}
function inP(I, id, x, z, yaw = 0, y = 0) { const p = I.P[id]; p.group.visible = true; p.group.position.set(x, y, z); p.group.rotation.set(0, yaw, 0); return p; }
function camI(cam, p, l, fov = 45) { cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); cam.fov = fov; cam.updateProjectionMatrix(); }
// Finn lying in his hammock (hammocks[0]): on his back, head toward the hull (-z), facing up
function inHammock(I, t, { wake = 0, look = 0 } = {}) {
  const h = I.hammocks[0].g, b = I.P.boy;
  b.group.visible = true; b.group.position.set(h.position.x, 0.86, -0.98); b.group.rotation.set(-PI / 2, 0, 0);
  b.pose({ expr: wake > 0.5 ? 'worried' : 'neutral', blink: wake < 0.5 ? 1 : blink(t), breath: Math.sin(t * (wake < 0.5 ? 1.1 : 1.8)), armL: [0, 0.1], armR: [0, 0.1], kneeL: 0.2, kneeR: 0.25, pitch: -0.2, yaw: look * wake });
  return b;
}

// ------------------------------------------------------------------ the shots
const CUTS = [];
const cut = (at, name, set, run) => CUTS.push({ at, name, set, run });

// ===== 1. cold open
cut(0, 'open: the Kestrel under sail', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work');
  const b = on(S, 'boy', 12.6, 1.4, 0.6); b.pose(idle(t, 0, { expr: 'happy' }));
  camS(S, cam, V(lerp(34, 27, k), lerp(1.6, 2.6, k), lerp(17, 20, k)), V(1, 6.0, 0), 44); shade(S, V(2, 2, 0), 18); glowSun(S, cam, 0.35);
  return G('day');
});
cut(S_('c1a', 2.4), 'open: Finn at the rail', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x0', 'x3']);
  const b = on(S, 'boy', -2.2, 2.85, 0.15); b.pose(idle(t, 0, { expr: 'awe', yaw: 0.25 - 0.15 * k, armL: [-0.6, 0.3], armR: [-0.6, 0.3], elbowL: 0.7, elbowR: 0.7 }));
  const h = S.ship.group.worldToLocal(headW(b)); camS(S, cam, V(h.x + 0.9 - 0.3 * k, h.y + 0.05, h.z + 2.0), V(h.x, h.y - 0.12, h.z), 30); shade(S, V(-2, 2, 2), 10);
  return G('day', { focus: 3.2, aperture: 0.012 });
});
cut(S_('c1b', -0.2), 'open: what everyone tells you', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['bosun', 'sailor', 'x3', 'x1']);
  const b = on(S, 'boy', -2.2, 2.85, PI - 0.5 + 0.4 * E(k * 2)); b.pose(idle(t, 0, { expr: 'worried', yaw: -0.3 }));
  const bo = on(S, 'bosun', -4.4, 1.0, 1.0); bo.pose(idle(t, 3, { expr: 'happy', armL: [0, 0.3], armR: [-1.1, 0.2], elbowR: 1.6 }));
  const sa = on(S, 'sailor', -3.4, -0.2, 0.6); sa.pose(idle(t, 5, { expr: 'happy', yaw: 0.4 }));
  faceCam(cam, b, { dist: 1.5, side: -0.5, fov: 34, up: 0.05, aim: [0, -0.1, 0] }); shade(S, V(-3, 2, 2), 10);
  return G('day', { focus: 1.6, aperture: 0.015 });
});
cut(S_('c1c', -0.3), 'open: the lantern at night', 'sea', (W, t, k, cam) => {
  const lt = smooth(S_('c1c', 3.2), S_('c1c', 3.6), t) * (0.92 + 0.08 * Math.sin(t * 11));
  const S = sea(W, t, A.night, { lamp: lt, speed: 1.0 });
  const tm = on(S, 'tom', LAMP.x + 0.6, LAMP.z + 0.35, -PI / 2 - 0.3, QDECK); tm.pose(idle(t, 0, { armR: [-2.4, 0.15], elbowR: 0.4, curl: 0.5 }));
  camS(S, cam, V(lerp(-8.6, -9.6, k), QDECK + 1.4, lerp(3.0, 2.4, k)), V(LAMP.x, QDECK + 1.3, 0), 38); shade(S, V(-12, 4, 0), 8);
  return G('night', { exposure: 1.1 });
});
cut(S_('c1d', -0.2), 'open: your eyes over the barrels', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { lamp: 1, speed: 1.0 });
  const b = on(S, 'boy', -12.0, -1.85, -PI / 2, QDECK); b.pose(idle(t, 0, { ...CROUCH, expr: 'scared', pitch: -0.1 })); b.lookEyes(0, 0.1);
  faceCam(cam, b, { dist: 0.85, side: 0.12, up: -0.02, fov: 32 }); shade(S, V(-12.5, 4, -1.8), 6);
  return G('night', { exposure: 1.2, focus: 0.85, aperture: 0.02 });
});

// ===== 2. waking up
cut(S_('c2a', -1.2), 'berth: in the hammock', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn'); const b = inHammock(I, t, { wake: smooth(S_('c2a', 2.6), S_('c2a', 3.0), t), look: t > S_('c2a', 3.4) ? 0.6 * Math.sin((t - S_('c2a', 3.4)) * 0.9) : 0 });
  const h = headW(b), q = new THREE.Quaternion(); b.head.getWorldQuaternion(q);
  const f = V(0, 0, 1).applyQuaternion(q), u = V(0, 1, 0).applyQuaternion(q); // where his face points, and his head's up
  cam.position.copy(h).addScaledVector(f, 0.66).addScaledVector(u, -0.05).add(V(0.12, 0, 0)); cam.up.copy(u); cam.lookAt(h.clone().addScaledVector(u, 0.03)); cam.fov = 38; cam.updateProjectionMatrix();
  return G('berth', { exposure: 1.5 });
});
cut(S_('c2b', -0.2), 'berth: forty pirates', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn'); inHammock(I, t, { wake: 1 });
  camI(cam, V(lerp(3.6, 2.2, k), 1.2, -0.45), V(-5.5, 1.05, -0.9), 52);
  return G('berth');
});
cut(S_('c2c', -0.2), 'berth: the bosun\'s whistle', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn'); const k2 = smooth(S_('c2c', 3.0), S_('c2c', 3.6), t);
  const bo = inP(I, 'bosun', -3.0 - 1.4 * E(k * 1.5), 0.3, -PI / 2 - 0.3);
  bo.pose(idle(t, 2, { expr: 'shout', mouth: 0.4, armR: [-2.0, 0.1], elbowR: 2.3, curl: 0.9, legR: -0.5 * Math.max(0, Math.sin((t - S_('c2c', 2.6)) * 4)) * (t > S_('c2c', 2.6) && t < S_('c2c', 3.4) ? 1 : 0) }));
  I.hammocks[0].piv.rotation.x = 0.35 * Math.sin((t - S_('c2c', 2.8)) * 5) * Math.exp(-Math.max(0, t - S_('c2c', 2.8)) * 1.2) * (t > S_('c2c', 2.8) ? 1 : 0);
  if (k2 < 1) inHammock(I, t, { wake: 1 });
  else { const b = inP(I, 'boy', -5.0, -0.7, 0.5); b.pose(idle(t, 0, { ...SIT, expr: 'scared', lean: -0.2, armL: [0.5, 0.4], armR: [0.5, 0.4] })); }
  camI(cam, V(-1.2, 1.15, 0.45), V(-4.6, 0.95, -0.7), 52);
  return G('berth');
});
cut(S_('c2d', -0.2), 'berth: a hand pulls you up', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn'); const up = E(smooth(S_('c2d', 1.0), S_('c2d', 2.6), t));
  const b = inP(I, 'boy', -5.0, -0.7, 0.5); b.pose(idle(t, 0, { legL: lerp(-1.5, 0, up), legR: lerp(-1.45, 0, up), kneeL: lerp(1.5, 0.05, up), kneeR: lerp(1.45, 0.05, up), bob: lerp(-0.44, 0, up), expr: 'worried', armR: [lerp(-1.2, -0.8, up), 0.1], elbowR: 0.3 }));
  const tm = inP(I, 'tom', -4.3, 0.15, yawTo(-4.3, 0.15, -5.0, -0.7)); tm.pose(idle(t, 1, { expr: 'happy', lean: lerp(0.3, 0.05, up), armR: [-1.2, 0.0], elbowR: 0.4, curl: 0.6 }));
  I.P.tom.group.updateMatrixWorld(true); tm.reach(1, b.handPoint(1, 'palm'));
  camI(cam, V(-2.6, 1.3, 0.9), V(-4.7, lerp(0.7, 1.0, up), -0.3), 46);
  return G('berth', { focus: 2.4, aperture: 0.012 });
});
cut(S_('x_tom1', -0.15), 'berth: Tom', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn');
  const b = inP(I, 'boy', -5.0, -0.7, 0.5); b.pose(idle(t, 0, { expr: 'worried' }));
  const tm = inP(I, 'tom', -4.3, 0.15, yawTo(-4.3, 0.15, -5.0, -0.7)); tm.pose(talk('x_tom1', t, 1, { expr: 'happy' }));
  faceCam(cam, tm, { dist: 0.95, side: 0.25, fov: 32, up: 0.03 });
  return G('berth', { focus: 0.95, aperture: 0.02 });
});
cut(S_('c2e', -0.2), 'berth: the only one who\'s kind', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'predawn'); I.shaft.intensity = 18; I.skyM.color.setRGB(0.6, 0.62, 0.7);
  const b = inP(I, 'boy', 0, 0, 0); walkTo(b, [-3.6, -0.3], [3.8, -0.2], E(k), 1.1, { expr: 'neutral' });
  const tm = inP(I, 'tom', 0, 0, 0); walkTo(tm, [-3.0, 0.45], [4.3, 0.4], E(k), 1.1, { expr: 'happy' });
  camI(cam, V(-6.0, 1.25, 0.1), V(lerp(-2.5, 3.5, E(k)), 1.0, 0.1), 46);
  return G('berth');
});

// ===== 3. dawn: the deck, the holystone, breakfast
cut(S_('c3a', -1.6), 'dawn: the Kestrel in gold', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { sand: 0.8 }); crew(S, t, 'work');
  camS(S, cam, V(lerp(-40, -34, k), 3.0, lerp(-22, -18, k)), V(4, 6, 0), 40); shade(S, V(0, 2, 0), 18); glowSun(S, cam, 0.6, 260);
  return G('dawn');
});
cut(S_('c3a', 3.4), 'dawn: up through the hatch', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { sand: 0.8 }); crew(S, t, 'work', ['x1', 'x3']);
  const rise = E(smooth(0, 0.6, k));
  const b = on(S, 'boy', HATCHX + 0.1, 0.05, PI / 2, lerp(DECK - 1.25, DECK, rise)); b.pose(idle(t, 0, { expr: 'awe', yaw: 0.35 * k, pitch: -0.15, armL: [-0.4, 0.2], armR: [-0.4, 0.2] }));
  camS(S, cam, V(HATCHX + 2.6, DECK + 1.1, 1.3), V(HATCHX, DECK + 0.8, 0), 44); shade(S, V(HATCHX, 2, 0), 8); glowSun(S, cam, 0.5);
  return G('dawn', { focus: 2.8, aperture: 0.01 });
});
cut(S_('c3b', -0.2), 'dawn: the holystone', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { sand: 0.8 }); crew(S, t, 'work', ['x1', 'x3', 'x4', 'bosun', 'sailor']);
  const scrub = (p, x, z, ph) => { const s = Math.sin(t * 3.2 + ph); p.group.position.set(x, DECK, z); p.group.rotation.set(0, PI / 2, 0); p.pose(idle(t, ph, { ...KNEEL, armL: [-0.95 + 0.18 * s, 0.12], armR: [-0.95 + 0.18 * s, -0.05], lean: 0.6 + 0.08 * s, expr: 'determined' })); return s; };
  const b = on(S, 'boy', 0, 0, 0); const s = scrub(b, -6.3, 0.55, 0);
  const tm = on(S, 'tom', 0, 0, 0); scrub(tm, -6.1, -0.65, 1.3);
  S.props.stone.visible = true; S.props.stone.position.set(-6.3 + 0.62 + 0.12 * s, DECK + 0.046, 0.55); S.props.stone2.visible = true; S.props.stone2.position.set(-6.1 + 0.62 + 0.12 * Math.sin(t * 3.2 + 1.3), DECK + 0.046, -0.65);
  camS(S, cam, V(lerp(-4.1, -4.4, k), DECK + 0.7, lerp(2.1, 1.8, k)), V(-6.0, DECK + 0.4, 0), 42); shade(S, V(-6, 2, 0), 7); glowSun(S, cam, 0.45);
  return G('dawn', { focus: 4.0, aperture: 0.01 });
});
cut(S_('c3c', -0.2), 'dawn: raw hands, the cook\'s pot', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { sand: 0.8 });
  const b = on(S, 'boy', -5.4, 0.6, PI / 2); b.pose(idle(t, 0, { ...KNEEL, lean: 0.1, bob: -0.36, armL: [-0.7, 0.0], armR: [-0.7, 0.0], elbowL: 1.4, elbowR: 1.4, expr: 'worried', pitch: 0.3, curl: 0.2 }));
  const ck = on(S, 'cook', -7.6, -1.1, PI / 2 + 0.4); const hit = Math.max(0, Math.sin(t * 6));
  ck.pose(idle(t, 3, { expr: 'shout', mouth: 0.5, armL: [-1.0, 0.1], elbowL: 1.3, armR: [-1.3 - 0.5 * hit, 0.2], elbowR: 1.1, curl: 0.9 }));
  S.ship.group.updateMatrixWorld(true);
  const pp = S.ship.group.worldToLocal(ck.handPoint(0, 'hold')); S.props.pot.visible = true; S.props.pot.position.copy(pp).add(V(0, -0.13, 0));
  const lp = S.ship.group.worldToLocal(ck.handPoint(1, 'hold')); S.props.ladle.visible = true; S.props.ladle.position.copy(lp); S.props.ladle.rotation.set(0, 0, 1.2);
  camS(S, cam, V(-4.2, DECK + 0.95, 1.5), V(-5.6, DECK + 0.75, 0.3), 46); shade(S, V(-6, 2, 0), 7);
  return G('dawn', { focus: 1.9, aperture: 0.012 });
});
cut(S_('c3d', -0.2), 'breakfast: knock the biscuit', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'morning');
  const b = inP(I, 'boy', MESS.x - 0.3, MESS.z + 0.78, PI); const knock = Math.max(0, Math.sin((t - S_('c3d', 3.0)) * 9)) * (t > S_('c3d', 3.0) && t < S_('c3d', 5.0) ? 1 : 0);
  b.pose(idle(t, 0, { ...SIT, bob: -0.46, expr: 'neutral', armR: [-0.9 - 0.3 * knock, 0.05], elbowR: 0.9, armL: [-0.5, 0.1], elbowL: 1.2, pitch: 0.4 }));
  I.P.boy.group.updateMatrixWorld(true); const hp = b.handPoint(1, 'hold');
  I.myBiscuit.visible = true; I.myBiscuit.position.copy(hp); I.myBiscuit.rotation.set(PI / 2, 0, 0);
  const fall = t - S_('c3d', 3.2);
  I.weevils.forEach((w, i) => { w.visible = fall > i * 0.15; if (w.visible) { const f = fall - i * 0.15; w.position.set(hp.x + 0.03 * Math.sin(i * 2.1), Math.max(0.79, hp.y - 4.9 * f * f), hp.z + 0.02 * Math.cos(i * 1.7)); w.rotation.z = i; } });
  camI(cam, V(MESS.x + 0.3, 0.98, MESS.z + 0.02), V(MESS.x - 0.3, 0.9, MESS.z + 0.6), 42);
  return G('berth', { focus: 0.8, aperture: 0.02, exposure: 1.5 });
});
cut(S_('c3e', -0.2), 'breakfast: Tom doesn\'t eat', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'morning');
  const offer = E(smooth(S_('c3e', 1.8), S_('c3e', 2.8), t));
  const b = inP(I, 'boy', MESS.x - 0.3, MESS.z + 0.78, PI); b.pose(idle(t, 0, { ...SIT, bob: -0.46, expr: 'happy', yaw: -0.5, armR: [lerp(-0.6, -1.2, offer), lerp(0.05, -0.4, offer)], elbowR: lerp(1.2, 0.5, offer) }));
  const tm = inP(I, 'tom', MESS.x - 1.0, MESS.z + 0.78, PI); const shake = t > S_('c3e', 3.4) ? Math.sin((t - S_('c3e', 3.4)) * 9) * Math.exp(-(t - S_('c3e', 3.4)) * 1.5) : 0;
  tm.pose(idle(t, 1, { ...SIT, bob: -0.46, expr: 'happy', yaw: 0.45 + 0.35 * shake, armL: [-0.5, 0.1], elbowL: 1.3, armR: [-0.5, 0.1], elbowR: 1.3 }));
  camI(cam, V(MESS.x - 0.65, 1.08, MESS.z - 0.3), V(MESS.x - 0.65, 1.02, MESS.z + 0.78), 46);
  return G('berth', { focus: 1.5, aperture: 0.015, exposure: 1.55 });
});
cut(S_('c3f', -0.2), 'breakfast: Ruth is watching', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'morning');
  const r = inP(I, 'mate', MESS.x - 0.6, MESS.z - 0.78, 0); r.pose(idle(t, 2, { ...SIT, bob: -0.46, expr: 'worried', armL: [-0.6, 0.1], elbowL: 1.4, armR: [-0.6, 0.1], elbowR: 1.4 })); r.lookEyes(0.15, -0.1);
  const b = inP(I, 'boy', MESS.x - 0.3, MESS.z + 0.78, PI); b.pose(idle(t, 0, { ...SIT, bob: -0.46, yaw: -0.5 }));
  faceCam(cam, r, { dist: lerp(1.5, 1.2, k), side: 0.35, up: 0.1, fov: 32, aim: [0, -0.04, 0] });
  return G('berth', { focus: 1.4, aperture: 0.018, exposure: 1.6 });
});
cut(S_('x_ruth1', -0.15), 'breakfast: who are you talking to?', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'morning');
  const r = inP(I, 'mate', MESS.x - 0.6, MESS.z - 0.78, 0); r.pose(talk('x_ruth1', t, 2, { ...SIT, bob: -0.46, expr: 'worried', armL: [-0.6, 0.1], elbowL: 1.4, armR: [-0.6, 0.1], elbowR: 1.4 })); r.lookEyes(0.15, -0.1);
  faceCam(cam, r, { dist: 1.0, side: 0.22, up: 0.08, fov: 30, aim: [0, -0.03, 0] });
  return G('berth', { focus: 1.0, aperture: 0.02, exposure: 1.6 });
});
cut(S_('c3g', -0.2), 'breakfast: Tom walks up into the sun', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'morning');
  const b = inP(I, 'boy', MESS.x - 0.3, MESS.z + 0.78, PI); b.pose(idle(t, 0, { ...SIT, bob: -0.46, expr: 'worried', yaw: 0.6 * E(k * 3) }));
  const tm = inP(I, 'tom', 0, 0, 0); const kw = E(k);
  if (kw < 0.7) walkTo(tm, [MESS.x + 1.8, 0.3], [LADDER.x + 0.15, 0.0], kw / 0.7, 1.1, { expr: 'neutral' });
  else { const c = (kw - 0.7) / 0.3; tm.group.position.set(LADDER.x + 0.15 + 0.6 * c, 1.8 * c, 0); tm.group.rotation.y = PI / 2; tm.walk(c * 8, 0.6, { armL: [-2.0, 0.1], armR: [-1.6, 0.1] }); }
  camI(cam, V(MESS.x - 0.6, 1.05, MESS.z + 0.6), V(LADDER.x, 1.3, 0), 44);
  return G('berth', { exposure: 1.3 });
});

// ===== 4. the jobs
cut(S_('c4a', -1.2), 'morning: the working deck from aloft', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work');
  const b = on(S, 'boy', 0, 0, 0); walkTo(b, [-6.0, 1.5], [4.0, 1.0], k, 1.1, { expr: 'determined' });
  camS(S, cam, V(9.0, DECK + 8.5, 7.5), V(lerp(-3.0, 1.0, k), DECK, 0.5), 50); shade(S, V(0, 2, 0), 16);
  return G('day');
});
cut(S_('c4b', -0.2), 'morning: buckets over the side', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x0', 'x3', 'bosun', 'x4']);
  const tip = E(smooth(0.25, 0.65, k));
  const b = on(S, 'boy', 1.6, 2.75, 0); b.pose(idle(t, 0, { expr: 'determined', armL: [-1.3 - 0.6 * tip, 0.15], armR: [-1.3 - 0.6 * tip, -0.15], elbowL: 0.6, elbowR: 0.6, lean: 0.15 * tip }));
  S.ship.group.updateMatrixWorld(true);
  const a = S.ship.group.worldToLocal(b.handPoint(0, 'hold')), c = S.ship.group.worldToLocal(b.handPoint(1, 'hold'));
  const bk = S.props.bucket; bk.visible = true; bk.position.copy(a).add(c).multiplyScalar(0.5).add(V(0, -0.24, 0.04)); bk.rotation.x = 1.6 * tip; bk.getObjectByName('water').visible = tip < 0.5;
  camS(S, cam, V(4.6, DECK + 1.4, 0.6), V(1.6, DECK + 1.2, 2.9), 40); shade(S, V(1.6, 2, 2.6), 6);
  return G('day', { focus: 3.2, aperture: 0.01 });
});
cut(S_('c4b', 5.2), 'morning: picking old rope', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x3', 'sailor']);
  const run = t > S_('c4b', 9.0);
  const b = on(S, 'boy', 0, 0, 0);
  if (!run) { b.group.position.set(-6.9, DECK, -2.4); b.group.rotation.y = 0.4; b.pose(idle(t, 0, { ...SIT, bob: -0.5, expr: 'neutral', armL: [-0.7, 0.1], armR: [-0.7, -0.1], elbowL: 1.4 + 0.2 * Math.sin(t * 5), elbowR: 1.4 - 0.2 * Math.sin(t * 5), pitch: 0.45, curl: 0.8 })); }
  else { const kk = clamp((t - S_('c4b', 9.0)) / 2.2); walkTo(b, [-6.9, -2.2], [-1.0, 0.4], kk, 1.6, { expr: 'determined' }); }
  const sa = on(S, 'sailor', -5.2, -2.0, -0.6); sa.pose(idle(t, 4, { expr: run ? 'shout' : 'neutral', mouth: run ? 0.6 : 0, armR: run ? [-1.6, 0.4] : [0, 0.1], elbowR: 0.3 }));
  camS(S, cam, V(-4.6, DECK + 1.2, 0.8), V(-6.5, DECK + 0.7, -2.2), 44); shade(S, V(-6, 2, -1.5), 7);
  return G('day', { focus: 3.0, aperture: 0.01 });
});
cut(S_('c4b2', -0.2), 'morning: somebody does half your work', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x0', 'x3', 'x5']);
  const b = on(S, 'boy', 0.3, 2.0, 0.9); b.pose(idle(t, 0, { expr: 'awe', pitch: k > 0.55 ? 0 : 0.4, yaw: k > 0.55 ? -0.6 : 0 }));
  const bk = S.props.bucket; bk.visible = true; bk.position.set(1.1, DECK + 0.002, 2.9);
  const tm = on(S, 'tom', FOREX + 2.4, 1.4, -PI / 2 - 0.4); tm.pose(idle(t, 1, { expr: 'happy' }));
  if (k < 0.55) camS(S, cam, V(2.3, DECK + 1.1, 1.7), V(0.9, DECK + 0.45, 2.6), 42);
  else camS(S, cam, V(-0.6, DECK + 1.45, 1.6), V(FOREX + 2.4, DECK + 1.2, 1.4), 28);
  shade(S, V(3, 2, 1.5), 10);
  return G('day', { focus: k < 0.55 ? 1.6 : 9, aperture: 0.01 });
});
cut(S_('c4c', -0.2), 'morning: the captain\'s door', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work');
  const b = on(S, 'boy', 0, 0, 0); walkTo(b, [-6.0, 1.6], [-7.6, -1.6], E(k), 1.1, { expr: 'worried', yaw: -0.6 });
  camS(S, cam, V(-4.4, DECK + 1.3, -0.4), V(QX, DECK + 1.1, 0), 44); shade(S, V(-7, 2, 0), 8);
  return G('day');
});
cut(S_('c4d', -0.2), 'morning: Captain Crane walks the deck', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x1', 'x3', 'bosun', 'sailor']);
  const c = on(S, 'captain', 0, 0, 0); walkTo(c, [-7.4, -0.4], [-2.2, 0.4], E(k * 0.85), 1.35, { expr: 'determined' });
  for (const [id, x, z, yw] of [['bosun', -3.2, 2.2, -2.4], ['sailor', -4.2, -2.3, 0.6], ['x1', -1.6, -2.0, -0.4], ['x3', -1.0, 2.4, PI]]) { const p = on(S, id[0] === 'x' ? +id[1] : id, x, z, yw); p.pose(idle(t, x, { expr: 'worried', pitch: 0.25 })); }
  camS(S, cam, V(1.2, DECK + 0.5, 0.9), V(-4.5, DECK + 1.4, 0), 40); shade(S, V(-4, 2, 0), 10);
  return G('day', { contrast: 1.1 });
});
cut(S_('x_crane1', -0.15), 'morning: up the mainmast', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work', ['x3']);
  const c = on(S, 'captain', -2.2, 0.4, yawTo(-2.2, 0.4, -1.4, 1.5)); c.pose(talk('x_crane1', t, 0, { expr: 'determined', armR: [lerp(0, -2.7, E(smooth(S_('x_crane1', 1.2), S_('x_crane1', 1.8), t))), 0.3], elbowR: 0.15 }));
  const b = on(S, 'boy', -1.4, 1.5, yawTo(-1.4, 1.5, -2.2, 0.4)); b.pose(idle(t, 0, { expr: 'scared', pitch: -0.3 }));
  faceCam(cam, c, { dist: 1.35, side: -0.45, up: -0.12, fov: 32, aim: [0, -0.05, 0] }); shade(S, V(-2, 2, 1), 6);
  return G('day', { focus: 1.4, aperture: 0.015 });
});

// ===== 5. the mainmast
cut(S_('c5a', -1.4), 'mast: a hundred feet of rope', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work');
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, lerp(0.5, 2.2, k), 0.5, t, { phase: t * 4 });
  const f = S.ship.ratline(1, 0, 0.5); camS(S, cam, V(f.x - 1.0, f.y + 0.7, f.z + 2.4), V(MAINX - 0.3, DECK + 7.5, 2.4), 64); shade(S, V(MAINX, 6, 3), 10);
  return G('day');
});
cut(S_('c5a', 4.2), 'mast: climbing', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day, { sharks: 1 }); crew(S, t, 'work');
  const r = lerp(6, 12, k); const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, r, 0.5, t, { phase: t * 4 });
  const p = S.ship.ratline(1, r + 2, 0.5); camS(S, cam, V(p.x - 3.4, p.y + 0.4, p.z + 2.6), V(p.x, p.y + 0.3, p.z), 40); shade(S, V(MAINX, p.y, 3), 6);
  return G('day', { focus: 4.3, aperture: 0.008 });
});
cut(S_('c5b', -0.2), 'mast: looking down', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day, { sharks: 1.2 }); crew(S, t, 'work');
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, 13, 0.5, t, { still: true, look: 0.2, expr: 'scared' });
  const h = S.ship.group.worldToLocal(headW(b));
  if (k < 0.3) camS(S, cam, V(h.x - 1.2, h.y + 0.25, h.z + 1.2), V(h.x, h.y - 0.1, h.z), 34);
  else camS(S, cam, V(h.x - 0.25, h.y + 0.15, h.z + 0.5), V(h.x - 0.6, -2, h.z + 2.2), lerp(62, 54, k));
  shade(S, V(MAINX, 6, 3), 14);
  return G('day', { exposure: 1.02 });
});
cut(S_('c5c', -0.2), 'mast: frozen', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day, { sharks: 1 });
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, 13, 0.5, t, { still: true, expr: 'scared', look: 0.1 * Math.sin(t * 3), drop: 0.19 });
  faceCam(cam, b, { dist: 0.95, side: 0.3, up: 0.02, fov: 32 }); shade(S, V(MAINX, 9, 3), 5);
  return G('day', { focus: 0.9, aperture: 0.02 });
});
cut(S_('c5d', -0.2), 'mast: Tom beside you', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day);
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, 13, 0.5, t, { still: true, expr: 'scared', look: 0.5 * E(k * 2) });
  const tm = on(S, 'tom', 0, 0, 0); onShrouds(S, tm, 13, 0.167, t, { still: true, expr: 'happy', look: -0.5 });
  const p = S.ship.ratline(1, 15, 0.4); camS(S, cam, V(p.x + 0.9, p.y + 0.3, p.z + 2.4), V(p.x, p.y - 0.2, p.z), 40); shade(S, V(MAINX, p.y, 3), 5);
  return G('day', { focus: 2.5, aperture: 0.012 });
});
cut(S_('x_tom2', -0.15), 'mast: one rope at a time', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day);
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, 13, 0.5, t, { still: true, expr: 'worried', look: 0.5, drop: 0.19 });
  const tm = on(S, 'tom', 0, 0, 0); tm.pose(talk('x_tom2', t, 1, { expr: 'happy' })); onShrouds(S, tm, 13, 0.167, t, { still: true, expr: 'happy', look: -0.5, drop: 0.19 });
  tm.pose(talk('x_tom2', t, 1, { expr: 'happy', legL: -0.55, kneeL: 0.8, legR: -0.55, kneeR: 0.8, yaw: -0.45, pitch: -0.1, curl: 0.9 }));
  S.ship.group.updateMatrixWorld(true);
  tm.reach(0, L2W(S, S.ship.ratline(1, 16, 0.333)), { point: 'hold' }); tm.reach(1, L2W(S, S.ship.ratline(1, 16, 0.0)), { point: 'hold' });
  faceCam(cam, tm, { dist: 1.05, side: -0.35, fov: 32 }); shade(S, V(MAINX, 9, 3), 5);
  return G('day', { focus: 1.0, aperture: 0.02 });
});
cut(S_('c5e', -0.2), 'mast: you make it', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day); crew(S, t, 'work');
  const b = on(S, 'boy', 0, 0, 0); onShrouds(S, b, lerp(23, 27, k), 0.5, t, { phase: t * 4, expr: 'determined' });
  camS(S, cam, V(MAINX + 2.5, TOPY + 2.6, 2.6), V(MAINX + 0.4, TOPY - 1.6, 2.0), 46); shade(S, V(MAINX, TOPY, 2), 6);
  return G('day');
});
cut(S_('c5f', -0.2), 'top: Marek', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day);
  const b = on(S, 'boy', MAINX - 0.4, 0.5, 0.25, TOPY); b.pose(idle(t, 0, { expr: 'worried', yaw: k > 0.75 ? 0.8 : 0 }));
  const pt = E(smooth(0.5, 0.7, k)), mx = MAINX + 0.35, mz = 1.25;
  const m = on(S, 'lookout', mx, mz, lerp(PI - 0.25, yawTo(mx, mz, MAINX + 0.05, 0.25) + 0.25, pt), TOPY);
  m.pose(idle(t, 3, { expr: 'neutral', armR: [lerp(0, -1.5, pt), lerp(0.1, 0.0, pt)], elbowR: 0.1, curl: 0.6, pointR: pt, yaw: -0.2 * pt }));
  camS(S, cam, V(MAINX - 1.9, TOPY + 1.5, 1.9), V(MAINX - 0.05, TOPY + 1.3, 0.75), 40); shade(S, V(MAINX, TOPY, 0), 4);
  return G('day', { focus: 2.2, aperture: 0.012 });
});
cut(S_('c5g', -0.2), 'top: T. W. and eleven tallies', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day);
  const ty = DECK + S.ship.TALLY_Y;
  camS(S, cam, V(MAINX - 0.03, ty + 0.1, lerp(0.95, 0.78, k)), V(MAINX - 0.03, ty + 0.08, 0.2), 42); shade(S, V(MAINX, ty, 0), 3);
  return G('day', { focus: 0.8, aperture: 0.02, sat: 1.0 });
});
cut(S_('c5h', -0.2), 'top: one more line', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.day);
  if (k > 0.35) S.ship.tally.material.map = S.ship.tally56;
  const m = on(S, 'lookout', MAINX - 0.05, 0.62, PI + 0.1, TOPY); const cutA = Math.sin(t * 7) * (k < 0.35 ? 1 : 0);
  m.pose(idle(t, 3, { expr: k > 0.45 ? 'worried' : 'determined', armR: [-1.75 + 0.1 * cutA, -0.1], elbowR: 1.5, curl: 1, pitch: -0.1, mouth: k > 0.5 ? 0.15 * Math.abs(Math.sin(t * 9)) : 0 }));
  const b = on(S, 'boy', MAINX - 0.75, 0.35, yawTo(MAINX - 0.75, 0.35, MAINX - 0.05, 0.62), TOPY); b.pose(idle(t, 0, { expr: 'scared', yaw: 0.2 }));
  camS(S, cam, V(MAINX + 0.25, TOPY + 1.5, 1.95), V(MAINX - 0.4, TOPY + 1.25, 0.45), 42); shade(S, V(MAINX, TOPY, 0), 4);
  return G('day', { focus: 2.0, aperture: 0.014 });
});

// ===== 6. the chase
cut(S_('c6a', -1.2), 'top: a white sail', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { merchant: { dx: 150, dz: -85, h: 0.4 } });
  const yw = Math.atan2(150, -85); const b = on(S, 'boy', MAINX + 0.75, -0.6, yw, TOPY); const pt = E(smooth(0.25, 0.45, k));
  b.pose(idle(t, 0, { expr: pt > 0.5 ? 'awe' : 'neutral', armR: [lerp(0, -1.6, pt), lerp(0.1, 0.05, pt)], elbowR: 0.05, pitch: -0.05, curl: 0.4, pointR: pt }));
  const h = S.ship.group.worldToLocal(headW(b)), fw = V(Math.sin(yw), 0, Math.cos(yw));
  camS(S, cam, V(h.x - fw.x * 0.85 + fw.z * 0.35, h.y + 0.12, h.z - fw.z * 0.85 - fw.x * 0.35), V(MAINX + 150, 6, -85), 30); shade(S, V(MAINX, TOPY, 0), 4);
  return G('noon');
});
cut(S_('c6b', -0.2), 'top: sail ho', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon);
  const b = on(S, 'boy', MAINX + 0.7, 0.6, PI * 0.82, TOPY); b.pose(idle(t, 0, { expr: 'shout', mouth: 0.6 + 0.3 * Math.sin(t * 7), armR: [-1.55, 0.15], elbowR: 0.05, armL: [-0.6, 0.4], elbowL: 1.6, pitch: 0.15, pointR: 1 }));
  faceCam(cam, b, { dist: 1.1, side: 0.3, fov: 34, up: -0.1 }); shade(S, V(MAINX, TOPY, 0), 4);
  return G('noon');
});
cut(S_('c6b', 3.2), 'chase: the Kestrel starts to fly', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { speed: 4.5, heel: -0.07 * E(k), wind: 2 }); crew(S, t, 'work');
  camS(S, cam, V(lerp(30, 24, k), 3.6, -16), V(-2, 6, 0), 40); shade(S, V(0, 2, 0), 18); glowSun(S, cam, 0.3);
  return G('noon');
});
cut(S_('c6c', -0.2), 'chase: the powder room', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'powder');
  const b = inP(I, 'boy', 0, 0, 0);
  if (k < 0.35) { b.group.position.set(POWDER.x - 0.1, 0, -0.9); b.group.rotation.y = PI + 0.2; b.pose(idle(t, 0, { expr: 'determined', lean: 0.4, armL: [-1.2, 0.0], armR: [-1.2, -0.1], elbowL: 0.5, elbowR: 0.5 })); }
  else walkTo(b, [POWDER.x + 0.2, -0.6], [LADDER.x - 1.0, 0.0], E((k - 0.35) / 0.65), 1.5, { expr: 'determined', armL: [-1.0, 0.1], elbowL: 1.6 });
  I.P.boy.group.updateMatrixWorld(true); I.cartridge.visible = true; I.cartridge.position.copy(b.handPoint(0, 'hold')); I.cartridge.rotation.set(0, 0, PI / 2);
  camI(cam, V(POWDER.x + 3.3, 1.25, 0.75), V(lerp(POWDER.x - 0.2, POWDER.x + 1.2, E(k)), 0.7, lerp(-1.0, -0.3, E(k))), 54);
  return G('berth', { exposure: 1.55 });
});
cut(S_('c6c', 5.4), 'chase: running powder to the guns', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { speed: 4.5, heel: -0.07, wind: 2 }); crew(S, t, 'work', ['x0', 'x1', 'x3']);
  const b = on(S, 'boy', 0, 0, 0); walkTo(b, [HATCHX + 0.8, 0.0], [-1.2, 1.6], E(k * 1.2), 1.5, { expr: 'determined', armL: [-1.0, 0.1], elbowL: 1.6 });
  S.ship.group.updateMatrixWorld(true); S.props.cart.visible = true; S.props.cart.position.copy(S.ship.group.worldToLocal(b.handPoint(0, 'hold'))); S.props.cart.rotation.set(0, 0, PI / 2);
  for (const [i, x, z] of [[0, -1.2, 2.1], [1, -0.4, 2.0], [3, -6.6, 2.0]]) { const p = S.extras[i]; p.group.visible = true; p.group.position.set(x, DECK, z); p.group.rotation.y = 0; p.pose(idle(t, i, { expr: 'determined', ...(i === 0 ? CROUCH : {}), lean: 0.3 })); }
  camS(S, cam, V(-3.8, DECK + 1.0, -1.2), V(-1.4, DECK + 0.7, 1.4), 46); shade(S, V(-2, 2, 1), 7);
  return G('noon', { focus: 3.2, aperture: 0.01 });
});
cut(S_('c6d', -0.2), 'chase: faces on her deck', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { speed: 4.0, heel: -0.05, merchant: { dx: lerp(34, 26, k), dz: -24, h: 0.0 } }); crew(S, t, 'work');
  S.msail.forEach((p, i) => { p.group.visible = true; p.group.position.set(-3 + i * 2.2, S.merchant.deckY, 0.6 * (i - 1)); p.group.rotation.y = PI + 0.4; p.pose(idle(t, i, { expr: 'scared' })); });
  const b = on(S, 'boy', 4.2, -2.85, PI - 0.4); b.pose(idle(t, 0, { expr: 'awe', armL: [-0.6, 0.3], armR: [-0.6, 0.3], elbowL: 0.6, elbowR: 0.6 }));
  camS(S, cam, V(1.6, DECK + 1.5, -0.4), V(24, DECK, -22), 40); shade(S, V(4, 2, -2), 10);
  return G('noon');
});
cut(S_('c6e', -0.2), 'chase: the black flag goes up', 'sea', (W, t, k, cam) => {
  const f = E(smooth(0.2, 0.95, k));
  const S = sea(W, t, A.noon, { speed: 3.6, flag: f, merchant: { dx: 24, dz: -22, h: 0.0 } });
  const c = on(S, 'captain', -4.0, 0.2, PI / 2 - 0.6); c.pose(idle(t, 0, { expr: 'determined', armR: [k < 0.25 ? -2.2 : -0.8, 0.3], elbowR: 0.2, pitch: -0.2 }));
  const sa = on(S, 'sailor', MAINX + 0.55, 0.6, PI / 2); const pull = Math.sin(t * 5);
  sa.pose(idle(t, 3, { expr: 'determined', armL: [-2.2 + 0.4 * pull, 0.1], armR: [-1.8 - 0.4 * pull, 0.05], elbowL: 0.3, elbowR: 0.4, curl: 1 }));
  camS(S, cam, V(-1.5, DECK + 0.6, 2.6), V(MAINX + 0.2, DECK + lerp(5, 18, f), 0.2), 46); shade(S, V(-2, 4, 0), 12);
  return G('noon');
});
cut(S_('c6f', -0.2), 'chase: hands up', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { speed: 2.0, flag: 1, merchant: { dx: 12, dz: -15, h: 0.05, sails: lerp(1, 0.35, E(k)) } }); crew(S, t, 'work', ['bosun']);
  const up = E(smooth(0.35, 0.6, k));
  S.msail.forEach((p, i) => { p.group.visible = true; p.group.position.set(-3 + i * 2.2, S.merchant.deckY, 1.2 + 0.4 * (i - 1)); p.group.rotation.y = 0; p.pose(idle(t, i, { expr: 'scared', armL: [lerp(0, -2.9, up), 0.3], armR: [lerp(0, -2.9, up), 0.3], elbowL: 0.3, elbowR: 0.3 })); });
  const b = on(S, 'boy', 9.6, -2.6, PI - 0.25); b.pose(idle(t, 0, { expr: 'awe' }));
  const bo = on(S, 'bosun', 8.4, -2.4, PI - 0.1); bo.pose(idle(t, 2, { expr: 'happy' }));
  camS(S, cam, V(11.0, DECK + 2.7, 0.2), V(12, 1.0, -15), 40); shade(S, V(10, 2, -2), 8);
  return G('noon', { focus: 4, aperture: 0.006 });
});
cut(S_('x_crane2', -0.15), 'chase: the flag does the fighting', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.noon, { speed: 1.8, flag: 1, merchant: { dx: 12, dz: -19, h: 0.05, sails: 0.35 } });
  const c = on(S, 'captain', 7.2, -1.6, yawTo(7.2, -1.6, 8.2, -0.4)); c.pose(talk('x_crane2', t, 0, { expr: 'happy', smile: 0.3, armL: [-0.3, 0.2], elbowL: 1.4 }));
  const b = on(S, 'boy', 8.2, -0.4, yawTo(8.2, -0.4, 7.2, -1.6)); b.pose(idle(t, 0, { expr: 'happy', pitch: -0.3 }));
  faceCam(cam, c, { dist: 1.35, side: 0.4, fov: 32, up: -0.08 }); shade(S, V(7.5, 2, -1), 6);
  return G('noon', { focus: 1.4, aperture: 0.016 });
});
cut(S_('c6g', -0.2), 'chase: the crew is happy', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.golden, { flag: 1, speed: 1.6 }); crew(S, t, 'party');
  const b = on(S, 'boy', 2.6, 2.6, PI + 0.3); b.pose(idle(t, 0, { expr: 'happy', armR: [-2.6, 0.3], elbowR: 0.4 }));
  camS(S, cam, V(-2.0, DECK + 1.4, 3.2), V(4, DECK + 1.0, -0.4), 46); shade(S, V(3, 2, 0), 10);
  return G('golden');
});
cut(S_('c6h', -0.2), 'chase: fetch my logbook', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.golden, { flag: 1, speed: 1.6 }); crew(S, t, 'party', ['navigator']);
  const c = on(S, 'captain', -6.0, -0.8, PI / 2 + 0.4); c.pose(idle(t, 0, { expr: 'neutral', armR: [k > 0.3 ? -1.5 : 0, -0.8], elbowR: 0.1 }));
  const b = on(S, 'boy', 0, 0, 0);
  if (k < 0.45) { b.group.position.set(-5.0, DECK, 0.4); b.group.rotation.y = yawTo(-5.0, 0.4, -6.0, -0.8); b.pose(idle(t, 0, { expr: 'scared' })); }
  else walkTo(b, [-5.0, 0.4], [QX + 0.9, 0.0], E((k - 0.45) / 0.55), 1.1, { expr: 'worried' });
  S.ship.doorPiv.rotation.y = -1.2 * smooth(0.85, 1.0, k);
  camS(S, cam, V(-1.6, DECK + 1.5, 1.8), V(QX + 0.5, DECK + 1.0, 0), 44); shade(S, V(-6, 2, 0), 8);
  return G('golden');
});

// ===== 7. the cabin
cut(S_('c7a', -1.4), 'cabin: sunlight through real windows', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin');
  const b = inP(I, 'boy', 0, 0, 0); walkTo(b, [CABIN.x + 2.0, 0.1], [CABIN.x + 0.6, 0.2], E(k), 1.1, { expr: 'awe', yaw: 0.3 * Math.sin(t * 0.6) });
  camI(cam, V(CABIN.x - 1.6, 1.55, lerp(1.9, 1.5, k)), V(CABIN.x + 0.4, 1.0, -0.1), 54);
  return G('cabin');
});
cut(S_('c7b', -0.2), 'cabin: another book underneath', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin'); const grab = E(smooth(0.05, 0.3, k)), lift = E(smooth(0.35, 0.7, k));
  const b = inP(I, 'boy', CABIN.x + 0.42, 0.12, -PI / 2); b.pose(idle(t, 0, { expr: 'awe', lean: 0.3, pitch: 0.5, armR: [-1.0, 0.0], elbowR: 0.6 }));
  const T0 = I.table.localToWorld(V(0.2, I.TOP + 0.061 + 0.03, 0.05)), T1 = I.table.localToWorld(V(0.48, I.TOP + 0.3, 0.32));
  const tgt = T0.clone().lerp(T1, lift); I.P.boy.group.updateMatrixWorld(true);
  const rest = b.handPoint(1, 'hold'); b.reach(1, rest.lerp(tgt, grab));
  if (grab > 0.98) { const hp = I.table.worldToLocal(b.handPoint(1, 'hold')); I.logbook.position.set(hp.x, hp.y - 0.03, hp.z); I.logbook.rotation.z = 0.5 * lift; }
  camI(cam, V(CABIN.x - 0.45 + 0.1 * k, 1.3, -0.5), V(CABIN.x - 0.25, 0.86, 0.1), 40);
  return G('cabin', { focus: 0.9, aperture: 0.02 });
});
cut(S_('c7c', -0.2), 'cabin: the crew list', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin'); I.openList.visible = true; I.oldBook.visible = false; I.logbook.position.set(0.48, I.TOP + 0.001, 0.42);
  const tp = I.table.localToWorld(I.openList.position.clone());
  camI(cam, tp.clone().add(V(lerp(0.3, 0.24, k), lerp(0.62, 0.5, k), 0)), tp.clone().add(V(0.02, 0, 0)), 40);
  return G('cabin', { focus: 0.5, aperture: 0.02 });
});
cut(S_('c7e', -0.3), 'cabin: Thomas Wick', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin'); I.openList.visible = true; I.oldBook.visible = false; I.logbook.position.set(0.48, I.TOP + 0.001, 0.42);
  const tp = I.table.localToWorld(I.openList.position.clone());
  // the list is turned 90 degrees on the table: its lower lines lie toward +x, the lines read toward -z
  const line = tp.clone().add(V(0.1, 0.023, 0.04));
  camI(cam, line.clone().add(V(lerp(0.16, 0.12, k), lerp(0.3, 0.22, k), 0)), line, 38);
  return G('cabin', { focus: 0.25, aperture: 0.03, sat: 0.95 });
});
cut(S_('c7g', -0.2), 'cabin: eleven years ago tonight', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin'); I.openList.visible = true; I.oldBook.visible = false; I.logbook.position.set(0.48, I.TOP + 0.001, 0.42);
  const b = inP(I, 'boy', CABIN.x + 0.35, 0.05, -PI / 2); b.pose(idle(t, 0, { expr: 'scared', lean: 0.15, pitch: 0.35 })); b.lookEyes(0, -0.4);
  faceCam(cam, b, { dist: lerp(1.0, 0.8, k), side: 0.15, fov: 32, up: -0.1 });
  return G('cabin', { focus: 0.9, aperture: 0.02 });
});
cut(S_('c7h', -0.2), 'cabin: the door is open', 'inside', (W, t, k, cam) => {
  const I = inside(W, t, 'cabin'); I.openList.visible = true; I.oldBook.visible = false; I.logbook.position.set(0.48, I.TOP + 0.001, 0.42);
  const turn = E(smooth(0.2, 0.42, k));
  const b = inP(I, 'boy', CABIN.x + 0.35, 0.05, lerp(-PI / 2, PI / 2 - 0.2, turn)); b.pose(idle(t, 0, { expr: turn > 0.5 ? 'scared' : 'worried' }));
  I.doorPiv.rotation.y = -1.4 * smooth(0.0, 0.01, k);
  if (k < 0.5) faceCam(cam, b, { dist: 1.1, side: -0.2, fov: 34 });
  else camI(cam, V(CABIN.x - 0.4, 1.35, -0.6), V(CABIN.x + CABIN.D / 2 + 0.4, 1.0, 0.2), lerp(40, 34, k));
  return G('cabin', { exposure: 1.05 });
});

// ===== 8. sunset
cut(S_('c8a', -1.8), 'sunset: the Kestrel', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party');
  camS(S, cam, V(lerp(-34, -28, k), 2.2, lerp(22, 18, k)), V(2, 6, 0), 40); shade(S, V(0, 2, 0), 16); glowSun(S, cam, 0.7, 300);
  return G('sunset');
});
cut(S_('c8a', 4.0), 'sunset: singing, dancing', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party');
  camS(S, cam, V(lerp(-1.8, -0.6, k), DECK + 1.3, 3.0), V(4, DECK + 1.0, -0.6), 48); shade(S, V(3, 2, 0), 10); glowSun(S, cam, 0.5);
  return G('sunset');
});
cut(S_('c8b', -0.2), 'sunset: have you seen Tom?', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party', ['sailor', 'navigator']);
  const sa = on(S, 'sailor', 5.4, 1.2, PI + 0.6); sa.pose(idle(t, 1, { expr: 'happy' }));
  const nv = on(S, 'navigator', 3.0, 2.3, PI); nv.pose(idle(t, 2, { expr: 'neutral' }));
  const b = on(S, 'boy', 0, 0, 0);
  if (k < 0.5) { b.group.position.set(4.8, DECK, 2.0); b.group.rotation.y = yawTo(4.8, 2.0, 5.4, 1.2); b.pose(idle(t, 0, { expr: 'worried', mouth: 0.3 * Math.abs(Math.sin(t * 8)), armR: [-0.8, 0.2], elbowR: 0.9 })); }
  else { b.group.position.set(3.3, DECK, 3.0); b.group.rotation.y = yawTo(3.3, 3.0, 3.0, 2.3); b.pose(idle(t, 0, { expr: 'worried', mouth: 0.3 * Math.abs(Math.sin(t * 8)) })); }
  camS(S, cam, V(6.4, DECK + 1.3, 3.0), V(4.4, DECK + 1.1, 1.7), 40); shade(S, V(4, 2, 2), 7);
  return G('sunset', { focus: 3.0, aperture: 0.01 });
});
cut(S_('c8c', -0.2), 'sunset: nobody laughs', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party', ['sailor', 'navigator', 'lookout']);
  const sa = on(S, 'sailor', 5.4, 1.2, PI + 0.6 + 0.9 * E(smooth(0.4, 0.8, k))); sa.pose(idle(t, 1, { expr: k > 0.3 ? 'sad' : 'happy', pitch: 0.3 * smooth(0.4, 0.8, k) }));
  faceCam(cam, sa, { dist: 1.3, side: -0.3, fov: 32 }); shade(S, V(5, 2, 1), 5);
  return G('sunset', { focus: 1.3, aperture: 0.016 });
});
cut(S_('c8c2', -0.2), 'sunset: the cook, the bosun', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party', ['cook', 'bosun', 'x2', 'x5']);
  const ck = on(S, 'cook', 6.2, -1.2, -0.6); const drop = t > S_('c8c2', 0.6);
  ck.pose(idle(t, 3, { expr: drop ? 'scared' : 'happy', armR: [-0.9, 0.1], elbowR: 1.1, curl: drop ? 0.2 : 0.9 }));
  S.ship.group.updateMatrixWorld(true); const hp = S.ship.group.worldToLocal(ck.handPoint(1, 'hold'));
  const ld = S.props.ladle; ld.visible = true; const f = Math.max(0, t - S_('c8c2', 0.6)); ld.position.set(hp.x, Math.max(DECK + 0.03, hp.y - 4.9 * f * f), hp.z); ld.rotation.set(0, 0, drop ? PI / 2 + Math.min(1, f * 4) * 0.3 : 1.2);
  const bo = on(S, 'bosun', 0, 0, 0); const kw = smooth(0.5, 1.0, k);
  if (kw <= 0) { bo.group.position.set(5.0, DECK, -2.4); bo.group.rotation.y = 0.4; bo.pose(idle(t, 2, { expr: 'sad', pitch: 0.2 })); } else walkTo(bo, [5.0, -2.4], [9.5, -1.0], kw, 1.4, { expr: 'sad', pitch: 0.25 });
  camS(S, cam, V(3.2, DECK + 1.4, 1.6), V(6.4, DECK + 1.2, -1.6), 44); shade(S, V(6, 2, -1.5), 7);
  return G('sunset');
});
cut(S_('c8d', -0.2), 'sunset: Ruth pulls you aside', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 }); crew(S, t, 'party', ['navigator', 'x4']);
  const kw = E(k);
  const b = on(S, 'boy', 0, 0, 0); walkTo(b, [3.0, 1.8], [0.2, 2.9], kw, 1.1, { expr: 'worried' });
  const r = on(S, 'mate', 0, 0, 0); walkTo(r, [3.3, 1.3], [0.55, 2.4], kw, 1.25, { expr: 'worried', armL: [-1.0, -0.4], elbowL: 0.6 });
  S.ship.group.updateMatrixWorld(true); r.reach(0, b.group.localToWorld(V(0.18, 1.12, 0)));
  camS(S, cam, V(-1.6, DECK + 1.5, 1.4), V(1.4, DECK + 1.1, 2.4), 44); shade(S, V(1, 2, 2), 6);
  return G('sunset');
});
cut(S_('x_ruth2', -0.15), 'sunset: there\'s no Tom', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 });
  const r = on(S, 'mate', 0.55, 2.4, yawTo(0.55, 2.4, 0.2, 2.95)); r.pose(talk('x_ruth2', t, 2, { expr: 'worried', armL: [-0.7, -0.3], elbowL: 0.9 }));
  const b = on(S, 'boy', 0.2, 2.95, yawTo(0.2, 2.95, 0.55, 2.4)); b.pose(idle(t, 0, { expr: 'worried', pitch: -0.25 }));
  faceCam(cam, r, { dist: 1.0, side: -0.6, fov: 32, up: -0.04 }); shade(S, V(0.5, 2, 2.5), 5); glowSun(S, cam, 0.4);
  return G('sunset', { focus: 1.15, aperture: 0.018 });
});
cut(S_('c8e', -0.2), 'sunset: you don\'t go to bed', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { flag: 1, speed: 1.6 });
  const b = on(S, 'boy', -6.2, 0.9, -PI / 2 - 0.15); b.pose(idle(t, 0, { expr: 'determined', pitch: -0.3 }));
  camS(S, cam, V(1.5, DECK + 1.5, 2.0), V(LAMP.x, QDECK + 0.5, -0.2), 26); shade(S, V(-9, 3, 0), 8);
  return G('sunset', { focus: 1.9, aperture: 0.01 });
});

// ===== 9. midnight
cut(S_('c9a', -2.0), 'midnight: silver sea', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4 });
  camS(S, cam, V(lerp(-36, -30, k), 3.0, lerp(-20, -16, k)), V(0, 6, 0), 40); shade(S, V(0, 2, 0), 18);
  return G('night');
});
cut(S_('c9b', -0.2), 'midnight: behind the barrels', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4 });
  const b = on(S, 'boy', -12.0, -1.85, -PI / 2, QDECK); b.pose(idle(t, 0, { ...CROUCH, expr: 'worried' }));
  camS(S, cam, V(-10.2, QDECK + 1.0, -3.2), V(-12.6, QDECK + 0.5, -1.8), 42); shade(S, V(-12.5, 4, -1.8), 6);
  return G('night');
});
cut(S_('c9c', -0.2), 'midnight: the bell, the lantern', 'sea', (W, t, k, cam) => {
  const lt = smooth(S_('c9c', 3.6), S_('c9c', 4.0), t) * (0.92 + 0.08 * Math.sin(t * 11));
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: lt });
  if (t < S_('c9c', 3.2)) { S.ship.bellPiv.rotation.x = 0.35 * Math.sin(t * 6); camS(S, cam, V(MAINX + 2.6, DECK + 1.6, -0.2), V(MAINX + 1.3, DECK + 1.4, -1.6), 36); }
  else camS(S, cam, V(-11.0, QDECK + 1.0, -1.6), V(LAMP.x + 0.36, QDECK + 1.5, 0), 34);
  shade(S, V(-6, 3, 0), 12);
  return G('night');
});
cut(S_('c9d', -0.2), 'midnight: someone beside it', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const tm = on(S, 'tom', LAMP.x + 0.75, 0.55, -PI / 2 - 0.25, QDECK); tm.pose(idle(t, 1, { armR: [-2.3, 0.15], elbowR: 0.5 }));
  const b = on(S, 'boy', -12.0, -1.85, -PI / 2, QDECK); b.pose(idle(t, 0, { ...CROUCH, expr: 'scared' }));
  camS(S, cam, V(-11.6, QDECK + 1.0, -2.1), V(LAMP.x + 0.5, QDECK + 1.0, 0.3), 36); shade(S, V(-12.5, 4, 0), 6);
  return G('night', { focus: 2.2, aperture: 0.012 });
});
cut(S_('c9e', -0.2), 'midnight: Tom', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const tm = on(S, 'tom', LAMP.x + 0.75, 0.55, lerp(-PI / 2 - 0.25, yawTo(LAMP.x + 0.75, 0.55, -12.0, -1.85), E(smooth(0.1, 0.5, k))), QDECK); tm.pose(idle(t, 1, { expr: 'sad', smile: 0.15 }));
  faceCam(cam, tm, { dist: lerp(1.6, 1.15, k), side: -0.25, fov: 32 }); shade(S, V(-12.5, 4, 0), 5);
  return G('night', { focus: 1.3, aperture: 0.016 });
});
cut(S_('x_tom3', -0.15), 'midnight: not the bay', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const tm = on(S, 'tom', LAMP.x + 0.75, 0.55, yawTo(LAMP.x + 0.75, 0.55, -12.0, -1.85), QDECK); tm.pose(talk('x_tom3', t, 1, { expr: 'worried' }));
  const b = on(S, 'boy', -12.0, -1.85, yawTo(-12.0, -1.85, LAMP.x + 0.75, 0.55), QDECK); b.pose(idle(t, 0, { expr: 'scared' }));
  if (k < 0.6) faceCam(cam, tm, { dist: 1.05, side: -0.2, fov: 30 });
  else camS(S, cam, V(-12.2, QDECK + 1.3, -2.8), V(LAMP.x + 0.6, QDECK + 1.1, 0.4), 36);
  shade(S, V(-12.5, 4, 0), 5);
  return G('night', { focus: k < 0.6 ? 1.05 : 2.8, aperture: 0.016 });
});
cut(S_('c9f', -0.2), 'midnight: a hand on your shoulder', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const gone = k > 0.55;
  if (!gone) { const tm = on(S, 'tom', LAMP.x + 0.75, 0.55, yawTo(LAMP.x + 0.75, 0.55, -12.0, -1.85), QDECK); tm.pose(idle(t, 1, { expr: 'sad' })); }
  const b = on(S, 'boy', -12.0, -1.85, gone ? yawTo(-12.0, -1.85, LAMP.x + 0.75, 0.55) : 0.6, QDECK); b.pose(idle(t, 0, { expr: 'scared' }));
  const c = on(S, 'captain', -11.45, -2.35, yawTo(-11.45, -2.35, -12.0, -1.85), QDECK); c.pose(idle(t, 2, { expr: 'worried', armR: [-0.9, -0.3], elbowR: 0.4 }));
  S.ship.group.updateMatrixWorld(true); if (!gone) c.reach(1, b.group.localToWorld(V(-0.16, 1.1, 0)));
  if (!gone) camS(S, cam, V(-10.4, QDECK + 1.45, -0.6), V(-11.8, QDECK + 1.1, -2.1), 44);
  else { // you look back: the same view as when he spoke (over your shoulder), the lantern still burning, and he is gone
    camS(S, cam, V(-12.2, QDECK + 1.3, -2.8), V(LAMP.x + 0.6, QDECK + 1.1, 0.4), 36);
  }
  shade(S, V(-12, 4, -1), 6);
  return G('night');
});
cut(S_('x_crane3', -0.15), 'midnight: you saw him', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const c = on(S, 'captain', -11.2, -2.4, yawTo(-11.2, -2.4, -12.0, -1.85), QDECK); c.pose(talk('x_crane3', t, 2, { expr: 'sad' }));
  const b = on(S, 'boy', -12.0, -1.85, yawTo(-12.0, -1.85, -11.2, -2.4), QDECK); b.pose(idle(t, 0, { expr: 'scared', pitch: -0.3 }));
  faceCam(cam, c, { dist: 1.25, side: 0.35, fov: 30, up: -0.05 }); shade(S, V(-11.5, 4, -2), 5);
  return G('night', { focus: 1.25, aperture: 0.018 });
});
cut(S_('c9g', -0.2), 'midnight: the captain says nothing', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const c = on(S, 'captain', -11.6, -1.2, -PI / 2 + 0.2, QDECK); c.pose(idle(t, 2, { expr: 'sad', pitch: -0.1 }));
  const b = on(S, 'boy', -11.3, -0.4, -PI / 2 - 0.2, QDECK); b.pose(idle(t, 0, { expr: 'worried' }));
  camS(S, cam, V(lerp(-9.4, -9.9, k), QDECK + 1.6, -2.6), V(-12.6, QDECK + 1.2, -0.2), 40); shade(S, V(-12, 4, -1), 7);
  return G('night');
});

// ===== 10. dawn, and after
cut(S_('c10a', -1.8), 'dawn: she turns north', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { heading: lerp(0, 0.7, E(k)), sand: 0.8 }); crew(S, t, 'work');
  const p = L2W(S, V(0, 6, 0)); cam.position.set(p.x - 50, 9, p.z + 34); cam.up.set(0, 1, 0); cam.lookAt(p); cam.fov = 40; cam.updateProjectionMatrix();
  shade(S, V(0, 2, 0), 18); glowSun(S, cam, 0.6, 260);
  return G('dawn');
});
cut(S_('c10b', -0.2), 'Sandy Bay: three warships waiting', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.haze, { bay: true, sand: 0 }); S.ship.group.visible = false;
  S.bay.position.set(SX, 0, -200);
  cam.position.set(SX + lerp(-20, 10, k), 5, -40); cam.up.set(0, 1, 0); cam.lookAt(SX, 5, -210); cam.fov = 40; cam.updateProjectionMatrix();
  fitShadow(S, V(SX, 0, -250), 60);
  return G('dawn', { sat: 0.9, contrast: 1.04 });
});
cut(S_('c10c', -0.2), 'dawn: the captain at the wheel', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.dawn, { sand: 0.8, heading: 0.7 }); S.ship.group.visible = true;
  const c = on(S, 'captain', QX - 2.6, 0, PI / 2, QDECK); c.pose(idle(t, 0, { expr: 'neutral', armL: [-1.1, 0.1], armR: [-1.1, -0.1], elbowL: 0.5, elbowR: 0.5, curl: 1, yaw: t > S_('c10c2', 0) ? 0.6 : 0 }));
  S.ship.group.updateMatrixWorld(true); const wp = L2W(S, V(QX - 2.0, QDECK + 1.05, 0)); c.reach(0, wp.clone().add(L2W(S, V(0, 0.35, -0.3)).sub(L2W(S, V(0, 0, 0))))); c.reach(1, wp.clone().add(L2W(S, V(0, 0.35, 0.3)).sub(L2W(S, V(0, 0, 0)))));
  const b = on(S, 'boy', QX - 2.3, 1.0, -PI / 2 + 2.6, QDECK); b.pose(idle(t, 1, { expr: 'neutral' }));
  camS(S, cam, V(QX - 0.4, QDECK + 1.6, -1.6), V(QX - 2.4, QDECK + 1.4, 0.3), 40); shade(S, V(QX - 2, 4, 0), 6); glowSun(S, cam, 0.45);
  return G('dawn');
});
cut(S_('c10d', -0.2), 'years: she sails on', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { speed: 1.8 }); crew(S, t, 'work');
  camS(S, cam, V(lerp(-60, -52, k), 4.0, lerp(-30, -26, k)), V(0, 7, 0), 38); shade(S, V(0, 2, 0), 18); glowSun(S, cam, 0.7, 300);
  return G('sunset');
});
cut(S_('c10e', -0.2), 'years: the youngest on the ship', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.sunset, { speed: 1.4 });
  const b = on(S, 'boy', -12.3, -0.95, -PI / 2 + 0.3, QDECK); b.group.scale.setScalar(b.h * 1.12); b.pose(idle(t, 0, { expr: 'neutral', pitch: -0.15 }));
  camS(S, cam, V(-14.1, QDECK + 1.45, -1.6), V(-12.6, QDECK + 1.5, -0.45), 40); shade(S, V(-12, 4, 0), 6);
  return G('sunset', { focus: 2.8, aperture: 0.01 });
});
cut(S_('c10f', -0.4), 'night: the lantern alone', 'sea', (W, t, k, cam) => {
  const lt = smooth(S_('c10f', 0.6), S_('c10f', 1.0), t) * (0.92 + 0.08 * Math.sin(t * 11));
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: lt });
  camS(S, cam, V(-10.6, QDECK + 1.6, 1.8), V(LAMP.x + 0.36, QDECK + 1.45, 0), 32); shade(S, V(-12, 4, 0), 6);
  return G('night');
});
cut(S_('c10g', 2.6), 'night: still keeping watch', 'sea', (W, t, k, cam) => {
  const S = sea(W, t, A.night, { speed: 1.0, sand: 0.4, lamp: 1 });
  const tm = on(S, 'tom', MAINX + 0.4, 0.9, PI / 2 + 0.3, TOPY); tm.pose(idle(t, 1, { expr: 'neutral', yaw: 0.3 }));
  const p = L2W(S, V(MAINX, TOPY + 1, 0)); const d = lerp(4, 46, E(k));
  cam.position.copy(p).add(V(-d * 0.7, lerp(0.6, 6, E(k)), d * 0.75)); cam.up.set(0, 1, 0); cam.lookAt(p.clone().add(V(0, -lerp(0, 8, E(k)), 0))); cam.fov = 38; cam.updateProjectionMatrix();
  shade(S, V(0, 6, 0), 18);
  return G('night', { fade: smooth(0.86, 1.0, k) });
});

export const SHOTS = CUTS.map((c, i) => ({ t0: i ? c.at : 0, t1: i < CUTS.length - 1 ? CUTS[i + 1].at : DURATION, name: c.name, set: c.set, run: c.run }));
export function overlay() { return []; }
// thumbnail (thumb.js): one real frame. A bright summer deck; you (Finn) big in the foreground, shocked, pointing up
// at the pale boy on the rope ladder; two of the crew stare at YOU (they can't see him). v: 'point' | 'pointB'
export function thumbShot(W, cam, v = 'point') {
  const t = 140.0, S = sea(W, t, A.day, { roll: 0 }), nudge = v.endsWith('_n');
  const tm = on(S, 'tom', 0, 0, 0); onShrouds(S, tm, 1, 0.5, t, { still: true, expr: 'happy', look: -0.2, drop: 0.19 });
  S.ship.group.updateMatrixWorld(true);
  const T = S.ship.group.worldToLocal(headW(tm));
  // a camera-aligned layout: f looks across the deck at the shrouds, r is screen right
  const f = V(-0.3, 0, 1).normalize(), r = V(-f.z, 0, f.x);
  const at = (d, o) => C.clone().addScaledVector(f, d).addScaledVector(r, o);
  const C = T.clone().addScaledVector(f, -3.4).addScaledVector(r, -0.24); C.y = DECK + 1.25;
  // you (Finn), left, facing us, pointing up at the boy on the ratlines
  const F = at(1.45, -0.42); F.y = DECK;
  const toC = Math.atan2(C.x - F.x, C.z - F.z), toT = Math.atan2(T.x - F.x, T.z - F.z);
  let dy = toT - toC; while (dy > PI) dy -= 2 * PI; while (dy < -PI) dy += 2 * PI;
  const b = on(S, 'boy', F.x, F.z, toC + Math.sign(dy) * 0.3);
  b.pose({ expr: 'awe', brow: 1, browIn: 0.05, lid: -0.5, smile: -0.2, mouth: 0.95, blink: 0, yaw: Math.sign(dy) * 0.3, pitch: -0.22, armL: [-0.45, 0.3], elbowL: 1.0, armR: [-0.45, 0.3], elbowR: 1.0, curl: 0.55, curlL: 1, curlR: 1, pointL: 1, pointR: 1 });
  b.lookEyes(Math.sign(dy) * 0.6, 0.5);
  tm.lookEyes(-0.45, -0.45);
  // the crew in a row on the right, side-on to us, every one of them staring at YOU (they can't see him)
  S.ship.group.updateMatrixWorld(true);
  const fh = S.ship.group.worldToLocal(headW(b));
  for (const [id, d, o] of [['mate', 1.95, 0.55], ['bosun', 2.25, 0.95], ['lookout', 2.55, 1.38]]) {
    const q = at(d, o); const p = on(S, id, q.x, q.z, yawTo(q.x, q.z, fh.x, fh.z));
    p.pose({ expr: 'awe', brow: 1, browIn: 0.1, lid: -0.4, smile: -0.3, mouth: 0.7, blink: 0, yaw: 0, pitch: 0.14, lean: -0.03, armL: [-0.15, 0.1], armR: [-0.15, 0.1] });
    p.lookEyes(0, -0.15);
  }
  S.ship.group.updateMatrixWorld(true);
  const look = C.clone().addScaledVector(f, 3); look.y = C.y + 3 * Math.tan(0.11);
  camS(S, cam, C, look, 40); if (nudge) cam.position.add(V(0.0015, 0.001, -0.001)); cam.updateMatrixWorld(true);
  // point across the picture (not into it): aim at where Tom sits on screen, at the depth of the shoulder
  const tw = headW(tm), tl = b.group.worldToLocal(tw.clone()), arm = tl.x > 0 ? 1 : 0;
  const sh = b.arms[arm].getWorldPosition(V(0, 0, 0)), cp = cam.position.clone(), fw = cam.getWorldDirection(V(0, 0, 0));
  const P2 = cp.clone().add(tw.clone().sub(cp).multiplyScalar(sh.clone().sub(cp).dot(fw) / tw.clone().sub(cp).dot(fw)));
  b.reach(arm, sh.clone().addScaledVector(P2.sub(sh).normalize(), 0.6), { point: 'palm' });
  shade(S, V(F.x - 0.8, 3, F.z + 0.5), 8);
  if (v.startsWith('turn')) { // z-fight turnaround of the hero's head (hair, brows, eyes, mouth)
    const k = parseInt(v.slice(4)), hw = headW(b), ang = k * PI / 2 + toC;
    cam.position.copy(hw).add(V(Math.sin(ang) * 0.75, 0.12, Math.cos(ang) * 0.75)); cam.up.set(0, 1, 0); cam.lookAt(hw); if (nudge) cam.position.add(V(0.0015, 0.001, -0.001)); cam.fov = 34; cam.updateProjectionMatrix();
  }
  return { ...G('day', { exposure: 1.08, sat: 1.15, contrast: 1.08, vignette: 0.22 }), set: 'sea', focus: 30, aperture: 0 };
}
// shared with the cartoon style test (epst)
export { A, G, sea, camS, shade, L2W, glowSun };
