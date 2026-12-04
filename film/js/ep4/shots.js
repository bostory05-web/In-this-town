// LOST LEGENDS — Episode 004: The Island That Only Appears at Low Tide.
// The edit: every shot with its timing, camera, action and grade. Times (s) line up with
// script/ep4/narration.json and the Episode 004 mix (audio/ep4_audio.py reads BELL_HITS).
//
// What this episode does differently: a bright, saturated Caribbean day that runs from dawn
// to sunset (the light itself is the clock), a time/countdown HUD instead of chapter cards,
// name cards for the crew, and Vane's handwriting on screen.
//
// No-z-fight rules kept here:
//  · held things are held: every grip is solved with two-bone IK onto the object, and the
//    remaining gap is reported to window.QAC so the flicker/contact scan can fail a frame
//  · coins, maps and carvings sit millimetres proud; the shadow map is fitted per shot and
//    snapped to texels; flat things are never filmed at grazing angles
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, easeOut, fbm1 } from '../util.js';
import { floatShip } from '../builders.js';
import { buildSea, buildVault, fitShadow, VAULT, SHIP_M, SHIP_G } from './sets.js';
import { LANDING, TURTLE, PLAZA, TOWER, PILLAR, SLAB, WRECK, POOLS, isleHeight, pathPoint } from './island.js';

export const DURATION = 338.58;
export const NEAR = { sea: 0.05, vault: 0.02 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const easeIO = (k) => ease(clamp(k));

export async function buildWorld() { return { sea: buildSea(), vault: buildVault() }; }

// The bells: Pip pulls the big bell; it swings with a 0.9 s period and strikes at every
// extreme, but he lets it ride one extreme between pairs: two... two... two... and two.
export const BELL_T0 = 160.3, BELL_DT = 0.45;
export const BELL_HITS = [0, 1, 3, 4, 6, 7, 9, 10].map((k) => +(BELL_T0 + k * BELL_DT).toFixed(3));
const bellAngle = (t) => {
  const env = smooth(BELL_T0 - 0.5, BELL_T0, t) * (1 - smooth(BELL_T0 + 10 * BELL_DT, BELL_T0 + 10 * BELL_DT + 2.5, t));
  return 0.42 * env * Math.cos(PI * (t - BELL_T0) / BELL_DT);
};

// ------------------------------------------------------------------ helpers
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return pos.distanceTo(target);
}
const shake = (t, a, sp = 1) => V(fbm1(t * 0.9 * sp) * a, fbm1(t * 0.8 * sp + 31) * a * 0.7, fbm1(t * 0.7 * sp + 77) * a);
const SL = (obj, x, y, z) => obj.group.localToWorld(V(x, y, z));
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function shipCam(cam, sh, p, q, fov = 40) { return camLook(cam, SL(sh, p.x, p.y, p.z), SL(sh, q.x, q.y, q.z), fov); }
function onShip(sh, p, x, z, yaw, y = 2) { p.group.visible = true; p.group.position.copy(SL(sh, x, y, z)); p.group.quaternion.copy(sh.group.quaternion); p.group.rotateY(yaw); }
function place(p, x, y, z, yaw) { p.group.visible = true; p.group.position.set(x, y, z); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)); }
// a close-up: the camera in front of a face (dist m along where they face, side m to their left)
function headOf(p) { p.group.updateMatrixWorld(true); return p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * p.h, 0)); }
function faceCam(cam, p, { dist = 1, side = 0.2, up = 0.02, fov = 30, aim = [0, 0, 0] } = {}) {
  const head = headOf(p);
  const fwd = V(0, 0, 1).applyQuaternion(p.group.quaternion); fwd.y = 0; fwd.normalize();
  const left = V(fwd.z, 0, -fwd.x);
  const cp = head.clone().addScaledVector(fwd, dist).addScaledVector(left, side).add(V(0, up, 0));
  return camLook(cam, cp, head.clone().add(V(...aim)), fov);
}
const talk = (t, t0, t1, sp = 11) => (t > t0 && t < t1 ? 0.25 + 0.45 * Math.abs(Math.sin((t - t0) * sp)) * (0.6 + 0.4 * Math.sin((t - t0) * 3.1)) : 0);
const blink = (t, ph = 0) => { const x = (t + ph) % 4.1; return x < 0.12 ? Math.sin((x / 0.12) * PI) : 0; };
const breath = (t, ph = 0) => Math.sin(t * 1.6 + ph);
function SIT(p, seatY, knee = 1.3) { const drop = Math.max(0, knee - 0.09) * 0.09; return { legL: -1.32, legR: -1.27, kneeL: knee, kneeR: knee - 0.05, bob: seatY / p.h + 0.1 - 0.74 + drop }; }
const QA = (who, gap) => { if (typeof window !== 'undefined' && window.QAC) window.QAC.push({ who, gap }); return gap; };
// two-hand grip: each target goes to the nearer shoulder, then both arms are solved onto it
function grip2(p, a, b, who, o = {}) {
  p.group.updateMatrixWorld(true);
  const s0 = p.arms[0].getWorldPosition(V(0, 0, 0)), s1 = p.arms[1].getWorldPosition(V(0, 0, 0));
  const side = V(1, 0, 0).applyQuaternion(p.group.getWorldQuaternion(new THREE.Quaternion())); // arm 1 is at +x
  const la = a.clone().sub(s0).dot(side), lb = b.clone().sub(s0).dot(side);
  const [t0, t1] = Math.abs(la - lb) < 0.06 ? (o.swap ? [b, a] : [a, b]) : (la < lb ? [a, b] : [b, a]);
  QA(`${who}-L`, p.reach(0, t0, o)); QA(`${who}-R`, p.reach(1, t1, o));
}
function grip1(p, a, who, o = {}) {
  p.group.updateMatrixWorld(true);
  const i = p.arms[0].getWorldPosition(V(0, 0, 0)).distanceTo(a) < p.arms[1].getWorldPosition(V(0, 0, 0)).distanceTo(a) ? 0 : 1;
  QA(who, p.reach(i, a, o)); return i;
}
const idle = (t, i = 0) => ({ breath: breath(t, i), blink: blink(t, i * 1.3), armL: [-0.08, 0.06], armR: [-0.08, 0.06], elbowL: 0.25, elbowR: 0.25 });
// ship rail half-width (buildShip: L = 30)
const half = (x) => { const u = x / 30 + 0.5; const f = u < 0.6 ? 0.8 + 0.2 * Math.sin((PI / 2) * (u / 0.6)) : Math.pow(Math.cos((PI / 2) * (u - 0.6) / 0.4), 0.8); return 4 * Math.max(f, 0.015); };

// ------------------------------------------------------------------ light: the day is the clock
const A = {
  dawn: { zenith: [0.1, 0.15, 0.32], horizon: [1.0, 0.62, 0.42], fog: [0.82, 0.64, 0.56], fogDensity: 0.0016,
    sunDir: [1, 0.1, 0.32], sunColor: [2.4, 1.35, 0.7], sunSize: 1.3, cloud: [1.0, 0.66, 0.6], cloudCover: 0.3, horizonFog: 0.22,
    amp: 0.06, light: [1.15, 0.82, 0.6], lightIntensity: 2.2, sky: [0.5, 0.55, 0.78], ground: [0.42, 0.34, 0.26], hemi: 0.95, deep: [0.0, 0.035, 0.065], sss: [0.03, 0.13, 0.15] },
  day: { zenith: [0.07, 0.25, 0.66], horizon: [0.62, 0.8, 0.94], fog: [0.62, 0.78, 0.9], fogDensity: 0.0011,
    sunDir: [0.62, 0.6, 0.5], sunColor: [2.6, 2.4, 2.1], sunSize: 1.2, cloud: [1.05, 1.05, 1.08], cloudCover: 0.22, horizonFog: 0.1,
    amp: 0.08, light: [1.3, 1.2, 1.04], lightIntensity: 3.3, sky: [0.5, 0.68, 0.98], ground: [0.58, 0.52, 0.4], hemi: 1.15, deep: [0.0, 0.07, 0.11], sss: [0.03, 0.24, 0.24] },
  noon: { zenith: [0.05, 0.22, 0.64], horizon: [0.66, 0.82, 0.95], fog: [0.66, 0.8, 0.92], fogDensity: 0.001,
    sunDir: [0, 0.866, 0.5], sunColor: [3, 2.8, 2.5], sunSize: 1.1, cloud: [1.08, 1.08, 1.1], cloudCover: 0.18, horizonFog: 0.1,
    amp: 0.08, light: [1.35, 1.28, 1.12], lightIntensity: 3.8, sky: [0.5, 0.66, 0.95], ground: [0.6, 0.55, 0.42], hemi: 1.05, deep: [0.0, 0.07, 0.11], sss: [0.03, 0.25, 0.25] },
  golden: { zenith: [0.1, 0.2, 0.46], horizon: [1.05, 0.74, 0.46], fog: [0.9, 0.72, 0.55], fogDensity: 0.0015,
    sunDir: [-0.85, 0.2, 0.3], sunColor: [2.8, 1.8, 0.9], sunSize: 1.3, cloud: [1.1, 0.8, 0.6], cloudCover: 0.28, horizonFog: 0.16,
    amp: 0.16, light: [1.4, 1.0, 0.62], lightIntensity: 2.8, sky: [0.5, 0.55, 0.75], ground: [0.5, 0.38, 0.26], hemi: 0.9, deep: [0.0, 0.05, 0.08], sss: [0.04, 0.18, 0.17] },
  sunset: { zenith: [0.08, 0.1, 0.28], horizon: [1.2, 0.5, 0.24], fog: [0.85, 0.45, 0.3], fogDensity: 0.0018,
    sunDir: [-1, 0.03, 0.14], sunColor: [3.4, 1.3, 0.4], sunSize: 1.5, cloud: [1.1, 0.5, 0.4], cloudCover: 0.32, horizonFog: 0.25,
    amp: 0.18, light: [1.4, 0.66, 0.34], lightIntensity: 2.0, sky: [0.42, 0.38, 0.58], ground: [0.35, 0.22, 0.16], hemi: 0.75, deep: [0.0, 0.03, 0.05], sss: [0.06, 0.1, 0.1] },
  dusk: { zenith: [0.03, 0.04, 0.12], horizon: [0.55, 0.26, 0.2], fog: [0.32, 0.2, 0.2], fogDensity: 0.0018,
    sunDir: [-1, -0.02, 0.14], sunColor: [1.6, 0.5, 0.2], sunSize: 1.5, cloud: [0.6, 0.3, 0.3], cloudCover: 0.3, horizonFog: 0.3,
    amp: 0.12, light: [0.7, 0.45, 0.45], lightIntensity: 0.6, sky: [0.25, 0.25, 0.4], ground: [0.12, 0.1, 0.1], hemi: 0.6, deep: [0.0, 0.015, 0.03], sss: [0.02, 0.04, 0.05] },
  night: { zenith: [0.008, 0.014, 0.034], horizon: [0.04, 0.06, 0.1], fog: [0.03, 0.045, 0.07], fogDensity: 0.002,
    sunDir: [0.3, 0.5, -0.8], sunColor: [0.3, 0.36, 0.5], sunSize: 1.4, cloud: [0.06, 0.07, 0.1], cloudCover: 0.25, horizonFog: 0.3,
    amp: 0.06, light: [0.45, 0.55, 0.8], lightIntensity: 0.35, sky: [0.2, 0.25, 0.4], ground: [0.03, 0.03, 0.05], hemi: 0.35, deep: [0.002, 0.008, 0.015], sss: [0.0, 0.02, 0.03] },
  haze: { zenith: [0.32, 0.42, 0.56], horizon: [0.95, 0.9, 0.8], fog: [0.9, 0.86, 0.78], fogDensity: 0.0045,
    sunDir: [-0.5, 0.45, 0.5], sunColor: [2.2, 2.0, 1.7], sunSize: 2.5, cloud: [1, 0.98, 0.95], cloudCover: 0.4, horizonFog: 0.4,
    amp: 0.06, light: [1.2, 1.12, 1.0], lightIntensity: 2.4, sky: [0.7, 0.74, 0.85], ground: [0.55, 0.5, 0.42], hemi: 1.2, deep: [0.01, 0.07, 0.1], sss: [0.05, 0.22, 0.22] },
  hazeSet: { zenith: [0.14, 0.12, 0.24], horizon: [1.15, 0.6, 0.36], fog: [0.95, 0.6, 0.45], fogDensity: 0.004,
    sunDir: [0.32, 0.03, 0.95], sunColor: [3.2, 1.4, 0.5], sunSize: 1.8, cloud: [1, 0.6, 0.5], cloudCover: 0.3, horizonFog: 0.4,
    amp: 0.08, light: [1.3, 0.7, 0.4], lightIntensity: 1.6, sky: [0.45, 0.4, 0.55], ground: [0.3, 0.22, 0.18], hemi: 0.8, deep: [0.0, 0.03, 0.05], sss: [0.05, 0.1, 0.1] },
};
const mixAtmo = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : typeof x === 'number' ? lerp(x, y, k) : x; } return o; };
// grades: warm, saturated, clean — a postcard, until the light goes
const G = {
  dawn: { tint: [1.05, 0.98, 0.95], sat: 1.12, contrast: 1.06, vignette: 0.35, bloom: 0.45, thresh: 0.85, grain: 0.03 },
  day: { tint: [1.02, 1.0, 0.97], sat: 1.22, contrast: 1.08, vignette: 0.28, bloom: 0.3, thresh: 0.95, grain: 0.025 },
  noon: { tint: [1.03, 1.01, 0.95], sat: 1.15, contrast: 1.12, vignette: 0.3, bloom: 0.35, thresh: 0.9, grain: 0.025 },
  golden: { tint: [1.08, 0.98, 0.88], sat: 1.15, contrast: 1.1, vignette: 0.38, bloom: 0.45, thresh: 0.85, grain: 0.03 },
  sunset: { tint: [1.1, 0.95, 0.86], sat: 1.18, contrast: 1.12, vignette: 0.45, bloom: 0.6, thresh: 0.75, grain: 0.03 },
  dusk: { tint: [0.95, 0.92, 1.05], sat: 0.95, contrast: 1.1, vignette: 0.55, bloom: 0.5, thresh: 0.7, grain: 0.035, exposure: 1.2 },
  night: { tint: [0.86, 0.95, 1.12], sat: 0.85, contrast: 1.12, vignette: 0.6, bloom: 0.75, thresh: 0.6, grain: 0.035, exposure: 1.25 },
  lamp: { tint: [1.08, 0.97, 0.86], sat: 1.0, contrast: 1.1, vignette: 0.55, bloom: 0.7, thresh: 0.65, grain: 0.035, exposure: 1.2 },
  vault: { tint: [1.05, 0.98, 0.88], sat: 1.05, contrast: 1.12, vignette: 0.5, bloom: 0.55, thresh: 0.8, grain: 0.03, exposure: 0.85 },
  ghost: { tint: [1.02, 1.0, 0.96], sat: 0.62, contrast: 1.02, vignette: 0.5, bloom: 0.5, thresh: 0.8, grain: 0.05, lift: [0.03, 0.03, 0.03] },
  ghostSet: { tint: [1.08, 0.94, 0.88], sat: 0.8, contrast: 1.05, vignette: 0.55, bloom: 0.7, thresh: 0.7, grain: 0.05 },
};

// ------------------------------------------------------------------ the sea, every frame
function sea(W, t, atmo, o = {}) {
  const S = W.sea, U = S.U, I = S.island;
  const { isleY = 0, birds = 1, palmWind = 0.35, marigold = SHIP_M, gull = SHIP_G, mOn = true, gOn = true, spray = 0, lanterns = 0, tt = t } = o;
  S.atmosphere(atmo);
  for (const p of Object.values(S.people)) p.head.visible = true;
  U.uTime.value = tt; U.uFlash.value = 0; U.uWind.value = palmWind;
  const on = isleY > -15;
  I.group.visible = on; I.group.position.y = isleY; U.uIsleY.value = isleY; U.uIsleK.value = on ? 1 : 0;
  I.group.updateMatrixWorld(true);
  I.setBirds(t, birds * smooth(-1.5, 0, isleY)); I.setFish(t);
  I.bells.forEach((b) => { b.group.rotation.set(0, 0, 0); b.clap.rotation.set(0, 0, 0); });
  I.ropes.forEach((r, i) => I.pullRope(i, 0));
  I.slab.position.set(SLAB.x, PLAZA.h + 0.065, SLAB.z); I.slab.rotation.set(0, 0, 0);
  for (const [sh, p, vis] of [[S.marigold, marigold, mOn], [S.gull, gull, gOn]]) {
    sh.group.visible = vis;
    if (vis) { floatShip(sh, p.x, p.z, p.h, tt, U.uAmp.value, {}); sh.update(tt, 0.25, 0.2); sh.group.updateMatrixWorld(true); }
    sh.lanterns.forEach((l, k) => l.set(lanterns * (0.92 + 0.08 * Math.sin(t * 9 + k * 3))));
  }
  U.uHull.value[0].set(marigold.x, marigold.z, marigold.h, mOn ? 1 : 0); U.uHull.value[1].set(0, 0, 0, 0);
  if (mOn && lanterns) U.uLamp.value[0].set(...SL(S.marigold, S.marigold.xAt(0) - 0.6, S.marigold.topY(0) + 0.6, 0).toArray(), lanterns * 0.7);
  else U.uLamp.value[0].set(0, 0, 0, 0);
  U.uLamp.value[1].set(0, 0, 0, 0);
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uBeast.value.set(0, 0, 0, 0); U.uRipple.value.set(0, 0, 0, 0);
  for (const p of [...Object.values(S.people), ...S.extras]) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  S.boatM.group.visible = false; S.boatG.group.visible = false;
  S.map.visible = false; S.coin.visible = false; S.sacks.forEach((s) => { s.visible = false; });
  S.lantern.group.visible = false; S.lantern.set(0); S.key.intensity = 0; S.sunGlow.material.opacity = 0;
  S.sprayMat.opacity = spray;
  if (spray > 0) S.sprays.forEach(({ s, ph }, i) => { s.position.y = isleY * 0.15 + 0.3 + Math.sin(t * 1.3 + ph) * 0.15; s.material.rotation = 0; });
  return S;
}
function sunGlow(S, cam, op = 0.5, scale = 220) { S.sunGlow.material.opacity = op; S.sunGlow.scale.setScalar(scale); S.sunGlow.position.copy(cam.position).addScaledVector(S.U.uSunDir.value, 700); }
// the island over the day: risen 0, sinks after the tide turns
function isleSink(t) { return lerp(0, -0.45, smooth(232, 247, t)) + lerp(0, -1.0, smooth(247, 253.4, t)) + lerp(0, -1.6, smooth(253.4, 257, t)) + lerp(0, -4, smooth(257, 266, t)); }
const G0 = (S, x, z) => S.island.ground(x, z);
// standing height: the paving on the plaza (it covers the stairwell's terrain pit), else the ground
function floorAt(S, x, z) { return Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r - 0.65 ? PLAZA.h + 0.035 + S.island.group.position.y : G0(S, x, z); }
function stand(S, p, x, z, yaw, dy = 0) { p.group.visible = true; p.group.position.set(x, floorAt(S, x, z) + dy, z); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)); }
// walking along a line on the island; returns {x, z, yaw}
function walkOn(S, p, t, a, b, t0, t1, { amt = 1, stride = 1.45, pose = {}, phase0 = 0 } = {}) {
  const k = clamp((t - t0) / (t1 - t0)), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), yaw = faceTo(a[0], a[1], b[0], b[1]);
  stand(S, p, x, z, yaw);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) * k;
  if (k > 0 && k < 1) p.walk(phase0 + (d / stride) * 2 * PI, amt, { blink: blink(t, phase0), ...pose });
  else p.pose({ ...idle(t, phase0), ...pose });
  return { x, z, yaw };
}

// ------------------------------------------------------------------ boats
// Marigold's boat: Kofi, Tom and Nell row (seats face aft), Reyes at the tiller, Pip in the bow.
const MSEATS = { kofi: 2, tom: 3, nell: 5, reyes: 8, pip: 9 };
// the oar's loom runs inboard from the oarlock to u = 1.12 m; each hand takes the point of the loom
// opposite its own shoulder (pulled 25% toward the middle of the grip), so the grip suits the rower
function oarAt(B, i, phase, amt, p) {
  const o = B.oars[i], s = o.s; o.piv.visible = true;
  o.piv.rotation.set(s * (0.36 + 0.1 * Math.sin(phase) * amt), s * 0.32 * Math.cos(phase) * amt, 0);
  o.piv.updateMatrixWorld(true);
  p.group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(o.piv.matrixWorld).invert();
  const us = [0, 1].map((k) => -s * p.arms[k].getWorldPosition(V(0, 0, 0)).applyMatrix4(inv).z);
  const mid = (us[0] + us[1]) / 2;
  return us.map((u) => o.piv.localToWorld(V(0, 0, -s * clamp(lerp(u, mid, 0.35), 0.45, 1.08))));
}
function boat(S, B, t, x, z, h, crew, { row = 0, phase = 0, beached = false, pose = {} } = {}) {
  B.group.visible = true;
  if (beached) { B.group.position.set(x, Math.max(isleHeight(x, z) + S.island.group.position.y + 0.32, -0.25), z); B.group.rotation.set(0, h, 0.05, 'YZX'); }
  else floatShip(B, x, z, h, t, S.U.uAmp.value, { draft: 0.75, L: 8.6, B: 2.5, roll: 0.7 });
  B.group.updateMatrixWorld(true);
  S.U.uHull.value[1].set(x, z, h, 0.6);
  const rowing = new Set();
  for (const [id, i] of Object.entries(crew)) if (i < 8 && row) rowing.add(i);
  B.oars.forEach((o, i) => { o.piv.visible = rowing.has(i) || (!row && !beached); if (!row) o.piv.rotation.set(-o.s * 1.45, 0, 0); });
  for (const [id, i] of Object.entries(crew)) {
    const p = S.people[id] || S.extras[+id.slice(1)], [sx, sz, f] = B.seats[i];
    p.group.visible = true; p.group.position.copy(SL(B, sx, 0.02, sz)); p.group.quaternion.copy(B.group.quaternion); p.group.rotateY(f > 0 ? PI / 2 : -PI / 2);
    const ph = phase + (i % 2) * 0.05;
    if (i < 8 && row) {
      // lean in further if a hand can't quite reach the loom at the end of the stroke
      const tryLean = (extra) => {
        p.pose({ ...SIT(p, 0.355), lean: 0.14 + 0.36 * Math.cos(ph) * row + extra, pitch: -0.15 * Math.cos(ph) * row, curl: 0.85, expr: 'determined', blink: blink(t, i), ...(pose[id] || {}) });
        const [h0, h1] = oarAt(B, i, ph, row, p); return [p.reach(0, h0), p.reach(1, h1)];
      };
      // smallest extra lean (fine steps, so it changes smoothly from frame to frame) that closes the grip
      let best = [0, Math.max(...tryLean(0))];
      for (let j = 1; j <= 45 && best[1] > 0.001; j++) for (const e of [j * 0.01, -j * 0.01]) { const g = Math.max(...tryLean(e)); if (g < best[1] - 1e-4) best = [e, g]; }
      const [g0, g1] = tryLean(best[0]);
      QA(`${id}-oar-L`, g0); QA(`${id}-oar-R`, g1);
    } else if (i === 9) p.pose({ ...idle(t, i), lean: 0.08, kneeL: 0.25, kneeR: 0.2, armL: [-0.35, 0.2], armR: [-0.35, 0.2], elbowL: 0.6, elbowR: 0.6, ...(pose[id] || {}) }); // the bow: Pip stands, looking ahead
    else p.pose({ ...SIT(p, i === 8 ? 0.455 : 0.355), armL: [-0.5, 0.12], armR: [-0.5, 0.12], elbowL: 0.7, elbowR: 0.7, blink: blink(t, i), breath: breath(t, i), ...(pose[id] || {}) });
  }
  return B;
}
// Reyes's hand on the tiller (the boat's stern post): a point aft of her
function tiller(S, B, p) { return grip1(p, B.group.localToWorld(B.tillerEnd.clone()), 'reyes-tiller'); }
const GSEATS = { gull1: 0, gull2: 1, x0: 2, x1: 3, x2: 4, x3: 5, crowe: 8 };

// ------------------------------------------------------------------ deck of the Marigold
const RAIL = (x) => -half(x) + 0.55; // standing spot at the port (island-side) rail
function crewRail(S, t, ids, xs, pose = {}) {
  ids.forEach((id, i) => { const p = S.people[id], x = xs[i]; onShip(S.marigold, p, x, RAIL(x), PI + Math.sin(i * 1.7) * 0.1); p.pose({ ...idle(t, i), armL: [-0.55, 0.08], armR: [-0.55, 0.08], elbowL: 0.9, elbowR: 0.9, ...(pose[id] || {}) }); });
}

// ------------------------------------------------------------------ the vault, every frame
const VW = VAULT.W, VD = VAULT.D, VH = VAULT.H;
const STEP = (k) => ({ x: VW / 2 - 0.4 - k * 0.32, y: VH - 0.02 - k * 0.33, z: VD / 2 - 0.66 }); // top of step k
function stepAt(u) { const k = clamp(u, 0, 13), a = STEP(k), kk = Math.min(13, Math.floor(k + 0.5)); return { x: a.x, y: STEP(kk).y, z: a.z }; }
function vault(W, t, { water = -1, stream = 0, beams = 1 } = {}) {
  const Vt = W.vault;
  for (const p of Object.values(Vt.people)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  Vt.sacks.forEach((s) => { s.visible = false; }); Vt.coin.visible = false;
  Vt.water.position.y = water; Vt.water.visible = water > -0.5;
  Vt.stream.visible = stream > 0.01;
  if (stream > 0.01) { // a sheet running down the stair treads (follows the 45° slope)
    const a = STEP(0), b = STEP(13), mid = V((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, a.z - 0.05);
    const L = Math.hypot(a.x - b.x, a.y - b.y);
    Vt.stream.position.copy(mid); Vt.stream.rotation.set(-PI / 2, 0, 0); Vt.stream.rotateOnWorldAxis(V(0, 0, 1), Math.atan2(a.y - b.y, a.x - b.x));
    Vt.stream.scale.set(L, 0.2 + stream * 0.9, 1); Vt.stream.material.opacity = 0.35 + 0.4 * stream;
  }
  Vt.beams.forEach((b, i) => { b.material.opacity = 0.09 * beams * (0.85 + 0.15 * Math.sin(t * 0.7 + i)); });
  Vt.gold.group.visible = true;
  return Vt;
}

// ------------------------------------------------------------------ hands on things
// Nell holds Vane's map in both hands in front of her chest. flip 0 = front up, 1 = back up.
function holdMap(S, p, t, flip = 0, tilt = 0.75) {
  const M = S.map; M.visible = true;
  p.group.updateMatrixWorld(true);
  const chest = p.chest.getWorldPosition(V(0, 0, 0));
  const fwd = V(0, 0, 1).applyQuaternion(p.group.quaternion); fwd.y = 0; fwd.normalize();
  M.position.copy(chest).addScaledVector(fwd, 0.3 * p.h).add(V(0, -0.1 * p.h, 0));
  const yaw = Math.atan2(fwd.x, fwd.z);
  // front faces up (+y): tip it toward her (about the sheet's long x axis), and turn it over for the back
  M.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt + flip * PI * 0.0, 0, 0)));
  if (flip > 0) M.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), flip * PI));
  M.updateMatrixWorld(true);
  const s = flip > 0.5 ? -1 : 1;
  grip2(p, M.localToWorld(V(0.272, -0.012 * s, 0.02)), M.localToWorld(V(-0.272, -0.012 * s, 0.02)), 'nell-map');
}
// Pip's open hand with the coin on the palm (coin face up = Vane, flipped = the year)
function coinInPalm(S, p, side = 'face', open = 1) {
  const C = S.coin; C.visible = open > 0.35;
  p.group.updateMatrixWorld(true);
  const w = p.wrists[1]; const pos = p.handPoint(1, 'palm');
  const q = w.getWorldQuaternion(new THREE.Quaternion());
  const n = V(0, 0, -1).applyQuaternion(q).normalize(); // out of the palm
  C.quaternion.setFromUnitVectors(V(0, 1, 0), n);
  if (side === 'year') C.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI));
  C.position.copy(pos).addScaledVector(n, 0.0026 + 0.0015);
  return { pos, n };
}
// a sack held by its neck, hanging from hand i
function sackIn(S, p, i, sack) {
  sack.visible = true; const h = p.handPoint(i, 'hold');
  sack.position.copy(h).add(V(0, -0.53 * sack.scale.y + 0.03, 0)); sack.rotation.set(0, 0, 0);
  return QA('sack', 0);
}

// ------------------------------------------------------------------ the edit
const SHOTS_RAW = [
  // ================================================================ cold open
  { t0: 0, t1: 6.9, set: 'sea', name: 'Open · An empty sea at dawn',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { isleY: -15.5, mOn: false, gOn: false });
      const p = V(lerp(-30, -18, k), lerp(3.2, 2.6, k), 120);
      camLook(cam, p, p.clone().add(V(30, 0.2, -40)), 46); sunGlow(S, cam, 0.6);
      return { ...G.dawn, focus: 60, fade: 1 - smooth(0.3, 2.6, t) };
    } },
  { t0: 6.9, t1: 16.0, set: 'sea', name: 'Open · An island rises out of the Caribbean',
    run(W, t, k, cam) {
      const iy = lerp(-14, -0.6, easeIO(k));
      const S = sea(W, t, mixAtmo(A.dawn, A.day, smooth(0.2, 1, k) * 0.6), { isleY: iy, mOn: false, gOn: false, spray: 0.6 * smooth(0.45, 0.8, k) });
      const a = lerp(-0.4, 0.35, k), R = lerp(175, 150, k), c = V(0, lerp(-2, 2, k), 4);
      const p = V(Math.sin(a) * R, lerp(40, 55, k), Math.cos(a) * R);
      camLook(cam, p, c, 42); sunGlow(S, cam, 0.45); fitShadow(S, c, 70, 200);
      return { ...G.dawn, sat: 1.15, focus: R, bloom: 0.4 };
    } },
  { t0: 16.0, t1: 17.7, set: 'sea', name: 'Open · White sand',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, {});
      const x = lerp(-4, -1.5, k), z = 43.2;
      const p = V(x, G0(S, x, z) + 0.45, z);
      camLook(cam, p, V(x + 3.5, G0(S, x + 3.5, z - 3) + 0.1, z - 3), 38); fitShadow(S, V(x, 1, z - 3), 10);
      return { ...G.day, focus: 3.5, aperture: 0.6, exposure: 0.62, contrast: 1.12 };
    } },
  { t0: 17.7, t1: 19.4, set: 'sea', name: 'Open · Green palms',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { palmWind: 0.6 });
      const p = V(-6 + k * 0.8, 1.3, 40.5);
      camLook(cam, p, V(-3 + k * 0.5, 10, 33), 50); fitShadow(S, V(-4, 4, 36), 14);
      return { ...G.day, focus: 9, bloom: 0.4 };
    } },
  { t0: 19.4, t1: 21.6, set: 'vault', name: 'Open · And the lost gold of a pirate king',
    run(W, t, k, cam) {
      vault(W, t, {});
      const p = V(lerp(-1.4, -1.9, k), 1.5, lerp(-0.6, -0.9, k));
      camLook(cam, p, V(-2.8, 1.12, -2.2), 34);
      return { ...G.vault, focus: p.distanceTo(V(-2.8, 1.12, -2.2)), aperture: 0.9, bloom: 0.8, thresh: 0.65 };
    } },
  { t0: 21.6, t1: 26.3, set: 'sea', name: 'Open · They called it the Tide Island',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const p = V(lerp(-60, -48, k), 6, lerp(150, 140, k)), c = V(-5, 4, 10);
      camLook(cam, p, c, 36); fitShadow(S, V(0, 2, 20), 70, 200);
      return { ...G.day, focus: 140 };
    } },
  { t0: 26.3, t1: 30.1, set: 'sea', name: 'Open · When the sun touches the sea',
    run(W, t, k, cam) {
      const S = sea(W, t, A.sunset, { isleY: lerp(-0.4, -1.4, k), mOn: false, gOn: false, birds: 0 });
      const p = V(70 + k * 4, 2.2, -40), c = V(-200, 4, 20);
      camLook(cam, p, c, 34); sunGlow(S, cam, 0.9, 260); fitShadow(S, V(0, 2, 0), 70, 200);
      return { ...G.sunset, focus: 80, bloom: 0.8 };
    } },
  { t0: 30.1, t1: 32.0, set: 'sea', name: 'Open · Or you belong to it',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dusk, { isleY: lerp(-4.8, -7.4, k), mOn: false, gOn: false, birds: 0 });
      const p = V(4, 1.4, 66), c = V(0, 1, 30);
      camLook(cam, p, c, 40); sunGlow(S, cam, 0.5); fitShadow(S, V(0, 0, 36), 30, 160);
      return { ...G.dusk, focus: 30, fade: smooth(31.2, 32.0, t) };
    } },
  { t0: 32.0, t1: 40.6, set: 'sea', name: 'Title · Tide Island from above',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false, birds: 1 });
      const a = lerp(0.2, 0.55, k), c = V(0, 0, 4);
      const p = V(Math.sin(a) * 40, 175 - k * 10, Math.cos(a) * 70 + 30);
      camLook(cam, p, c, 46); fitShadow(S, c, 75, 250);
      return { ...G.day, sat: 1.28, focus: 170, fade: Math.max(1 - smooth(32.0, 33.2, t), smooth(40.0, 40.6, t) * 0.6) };
    } },

  // ================================================================ I · the sea goes out
  { t0: 40.6, t1: 44.2, set: 'sea', name: 'I · The Marigold at anchor, dawn',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { isleY: -15.5, gOn: false, lanterns: 0.6 });
      const c = SL(S.marigold, 0, 6, 0), p = V(SHIP_M.x + lerp(36, 30, k), 3.2, SHIP_M.z + lerp(26, 22, k));
      camLook(cam, p, c, 36); sunGlow(S, cam, 0.6); fitShadow(S, c, 22);
      return { ...G.dawn, focus: p.distanceTo(c), aperture: 0.1, fade: 1 - smooth(40.6, 41.4, t) };
    } },
  { t0: 44.2, t1: 47.7, set: 'sea', name: 'I · Captain Isabel Reyes',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { isleY: -15.5, gOn: false });
      const r = S.people.reyes, x = -2.5; onShip(S.marigold, r, x, RAIL(x) + 0.1, PI);
      r.pose({ ...idle(t), expr: 'neutral', brow: 0.35, look: [0.1, 0.05], armL: [-0.5, 0.08], armR: [-0.5, 0.08], elbowL: 0.9, elbowR: 0.9, yaw: Math.sin(t * 0.4) * 0.12 });
      const d = shipCam(cam, S.marigold, V(x + lerp(1.0, 0.85, k), 3.75, RAIL(x) - 1.3), V(x, 3.65, RAIL(x) + 0.1), 32);
      fitShadow(S, SL(S.marigold, x, 3, RAIL(x)), 5);
      return { ...G.dawn, focus: d, aperture: 0.7 };
    } },
  { t0: 47.7, t1: 51.7, set: 'sea', name: 'I · The waves had stopped, and the sea was going out',
    run(W, t, k, cam) {
      const S = sea(W, t, mixAtmo(A.dawn, A.day, 0.35), { isleY: lerp(-12.6, -10.8, k), gOn: false, mOn: false, birds: 0 });
      const p = V(-2, 3.2 - k * 0.3, 85), c = V(-6, -0.5, 2);
      camLook(cam, p, c, 34); sunGlow(S, cam, 0.4); fitShadow(S, V(-6, 0, 4), 30, 160);
      return { ...G.dawn, focus: 40, sat: 1.15 };
    } },
  { t0: 51.7, t1: 55.6, set: 'sea', name: 'I · Further than any tide',
    run(W, t, k, cam) {
      const S = sea(W, t, mixAtmo(A.dawn, A.day, 0.5), { isleY: lerp(-9, -5.5, k), gOn: false });
      crewRail(S, t, ['tom', 'kofi', 'nell', 'pip'], [-4.6, -3.2, -1.7, -0.6], { pip: { armL: [-1.0, 0.1], armR: [-1.0, 0.1], elbowL: 0.6, elbowR: 0.6 } });
      const d = shipCam(cam, S.marigold, V(-2.2, 4.9, 2.6), V(-2.6, 2.6, -26), 44);
      fitShadow(S, SL(S.marigold, -2.6, 3, -2.5), 9);
      return { ...G.day, focus: 3.5, aperture: 0.05, sat: 1.1 };
    } },
  { t0: 55.6, t1: 59.4, set: 'sea', name: 'I · Past the old wrecks',
    run(W, t, k, cam) {
      const iy = lerp(-2.4, -0.6, easeIO(k));
      const S = sea(W, t, A.day, { isleY: iy, gOn: false, mOn: false, spray: 0.7 });
      const p = V(WRECK.x + lerp(14, 11, k), 2.4, WRECK.z + 15), c = V(WRECK.x, iy + 0.6, WRECK.z);
      camLook(cam, p, c, 40); fitShadow(S, c, 16);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.08 };
    } },
  { t0: 59.4, t1: 62.8, set: 'sea', name: 'I · Dripping and shining in the sun — there it was',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { isleY: lerp(-0.7, 0, easeIO(k)), gOn: false, spray: 0.55 * (1 - k * 0.5) });
      crewRail(S, t, ['tom', 'kofi', 'nell', 'pip', 'reyes'], [-4.6, -3.2, -1.7, -0.6, 0.8], { pip: { expr: 'awe' }, nell: { expr: 'awe' } });
      const d = shipCam(cam, S.marigold, V(lerp(-1.5, -2.5, k), lerp(4.0, 8.5, easeIO(k)), lerp(4.5, 6.5, k)), V(-2, lerp(3.2, 2.0, k), -40), 50);
      fitShadow(S, SL(S.marigold, -2, 3, -2.5), 10);
      return { ...G.day, focus: 60, aperture: 0.02 };
    } },
  { t0: 62.8, t1: 66.2, set: 'sea', name: 'I · Old Tom Bly: "Tide Island... it\'s real."',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const tm = S.people.tom, x = -4.6; onShip(S.marigold, tm, x, RAIL(x), PI - 0.15);
      tm.pose({ ...idle(t), expr: 'awe', smile: 0.4, open: talk(t, 63.27, 65.5), look: [0.1, 0.05], armL: [-0.55, 0.08], armR: [-0.55, 0.08], elbowL: 0.9, elbowR: 0.9 });
      const d = faceCam(cam, tm, { dist: lerp(1.25, 1.1, k), side: 0.35, fov: 30 });
      fitShadow(S, headOf(tm), 3);
      return { ...G.day, focus: d, aperture: 0.8 };
    } },
  { t0: 66.2, t1: 69.9, set: 'sea', name: 'I · Not the only ship watching',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, {});
      const p = SL(S.marigold, -13.5, 6.0, 1.2), c = SL(S.gull, 0, 6, 0);
      camLook(cam, p.add(V(0, 0, 0)), c, lerp(16, 14, k)); fitShadow(S, SL(S.gull, 0, 4, 0), 24);
      return { ...G.day, focus: 240, aperture: 0.02 };
    } },
  { t0: 69.9, t1: 74.2, set: 'sea', name: 'I · The Black Gull lowers her boats',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, {});
      const bx = SHIP_G.x - 9 + k * 2.2, bz = SHIP_G.z - 7 - k * 1.5;
      boat(S, S.boatG, t, bx, bz, 2.4, GSEATS, { row: 1, phase: t * 3.2 });
      S.people.crowe.group.visible = false;
      const p = V(SHIP_G.x - 34, 3.0, SHIP_G.z - 32), c = V(SHIP_G.x - 4, 3.5, SHIP_G.z - 2);
      camLook(cam, p, c, 34); fitShadow(S, V(SHIP_G.x - 4, 3, SHIP_G.z - 4), 24);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.05 };
    } },
  { t0: 74.2, t1: 78.2, set: 'sea', name: 'I · Captain Silas Crowe',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, {});
      const c = S.people.crowe, x = 2.5, z = -half(2.5) + 0.55; onShip(S.gull, c, x, z, PI);
      c.pose({ ...idle(t), expr: 'neutral', smile: lerp(0, 0.8, smooth(75.5, 77, t)), lid: 0.4, brow: -0.2, browIn: -0.3, look: [0.05, 0.02], armL: [-0.5, 0.08], armR: [-0.5, 0.08], elbowL: 0.9, elbowR: 0.9 });
      const d = faceCam(cam, c, { dist: lerp(1.6, 1.25, easeIO(k)), side: -0.35, fov: 30 });
      fitShadow(S, headOf(c), 3);
      return { ...G.day, focus: d, aperture: 0.8, sat: 1.1 };
    } },
  { t0: 78.2, t1: 79.8, set: 'sea', name: 'I · She looked at the island',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const r = S.people.reyes, x = -2.5; onShip(S.marigold, r, x, RAIL(x) + 0.1, PI);
      r.pose({ ...idle(t), expr: 'determined', look: [0, 0.05], armL: [-0.5, 0.08], armR: [-0.5, 0.08], elbowL: 0.9, elbowR: 0.9 });
      const d = shipCam(cam, S.marigold, V(x - 0.55, 3.85, RAIL(x) + 0.9), V(x - 1.5, 3.4, -30), 40);
      fitShadow(S, SL(S.marigold, x, 3, RAIL(x)), 5);
      return { ...G.day, focus: 30, aperture: 0.02 };
    } },
  { t0: 79.8, t1: 81.2, set: 'sea', name: 'I · Then at the sun',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const d = S.U.uSunDir.value.clone();
      const p = SL(S.marigold, -2.5, 3.8, 0);
      camLook(cam, p, p.clone().addScaledVector(d, 100).add(V(0, -18 + k * 4, 0)), 40); sunGlow(S, cam, 0.7);
      fitShadow(S, SL(S.marigold, 0, 5, 0), 20);
      return { ...G.day, focus: 100, bloom: 0.5, thresh: 0.95, exposure: 0.4, contrast: 1.15 };
    } },
  { t0: 81.2, t1: 83.0, set: 'sea', name: 'I · Then at her crew',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const spots = [['tom', -0.5, 0.75], ['kofi', 0.1, -0.35], ['nell', 0.35, 1.45], ['pip', -1.25, 0.15]];
      spots.forEach(([id, x, z], i) => { const p = S.people[id]; onShip(S.marigold, p, x, z, -PI / 2 + 0.1); p.pose({ ...idle(t, i), expr: i === 3 ? 'awe' : 'determined', look: [0, 0.05] }); });
      const d = shipCam(cam, S.marigold, V(lerp(-3.4, -3.2, k), 3.65, 0.5), V(0, 3.4, 0.5), 38);
      fitShadow(S, SL(S.marigold, 0, 3, 0.5), 5);
      return { ...G.day, focus: d, aperture: 0.25 };
    } },
  { t0: 83.0, t1: 85.2, set: 'sea', name: 'I · "We have until sunset. Row!"',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const r = S.people.reyes; onShip(S.marigold, r, -1.0, 0.5, PI / 2);
      r.pose({ ...idle(t), expr: 'shout', open: talk(t, 83.01, 84.9, 9) * 1.4, armR: [-1.1, 0.35], elbowR: 0.5, curlR: 0.9, yaw: -0.1 });
      const d = faceCam(cam, r, { dist: lerp(1.2, 1.05, k), side: -0.2, fov: 30 });
      fitShadow(S, headOf(r), 3);
      return { ...G.day, focus: d, aperture: 0.8 };
    } },
  { t0: 85.2, t1: 88.7, set: 'sea', name: 'I · The race to the island',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const z = lerp(82, 66, k), x = lerp(-4, -1, k);
      const B = boat(S, S.boatM, t, x, z, PI / 2, MSEATS, { row: 1.2, phase: t * 4.2, pose: { pip: { expr: 'happy' } } });
      tiller(S, B, S.people.reyes);
      boat(S, S.boatG, t, x + 34, z + 30, PI / 2 + 0.15, GSEATS, { row: 1.2, phase: t * 4.3 + 1 });
      const p = V(x - 8.5, 1.25, z - 3 - k * 2.5);
      camLook(cam, p, V(x, 1.0, z), 36); fitShadow(S, V(x, 1, z), 8);
      return { ...G.day, focus: p.distanceTo(V(x, 1, z)), aperture: 0.15 };
    } },

  // ================================================================ II · the beach
  { t0: 88.7, t1: 91.7, set: 'sea', name: 'II · Up close, the island was impossible',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const z = lerp(51, 47.6, easeOut(k));
      const B = boat(S, S.boatM, t, LANDING.x, z, PI / 2, MSEATS, { row: 1 - smooth(0.6, 0.95, k), phase: t * 4 });
      tiller(S, B, S.people.reyes);
      const p = V(4.2, G0(S, 4.2, 42.5) + 0.35, 42.5), c = V(LANDING.x, 0.9, z);
      camLook(cam, p, c, 40); fitShadow(S, V(2, 1, 46), 9);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.15 };
    } },
  { t0: 91.7, t1: 95.6, set: 'sea', name: 'II · Seaweed hung from the palms',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false, palmWind: 0.4 });
      boat(S, S.boatM, t, LANDING.x, 47.6, PI / 2, {}, { beached: true });
      [['reyes', [1.5, 45], [0.4, 39.5], 0], ['tom', [0.3, 45.6], [-1.2, 40.2], 1.3], ['nell', [2.4, 45.8], [1.6, 40.4], 2.1], ['kofi', [0.9, 46.4], [-0.2, 41.2], 0.8], ['pip', [3.2, 45.2], [3.3, 40.0], 2.8]]
        .forEach(([id, a, b, ph]) => walkOn(S, S.people[id], t, a, b, 91.7 - ph * 0.3, 98.5, { phase0: ph }));
      const p = V(lerp(-4.5, -2.0, k), 1.8 + G0(S, -4, 37), 35.0), c = V(0, 1.6 + G0(S, 0, 43), 43);
      camLook(cam, p, c, 40); fitShadow(S, V(-1, 2, 40), 10);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.25 };
    } },
  { t0: 95.6, t1: 99.1, set: 'sea', name: 'II · Little fish flapped in the pools',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const [px, pz, pr] = POOLS[0]; const y = isleHeight(px, pz) + 0.2;
      const p = V(px + lerp(1.9, 1.5, k), y + 0.75, pz + 1.6), c = V(px + pr * 0.6, y, pz + 0.2);
      camLook(cam, p, c, 36); fitShadow(S, c, 3);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.9 };
    } },
  { t0: 99.1, t1: 103.1, set: 'sea', name: 'II · Pip at the pool',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const [px, pz] = POOLS[0];
      const pip = S.people.pip; stand(S, pip, px + 1.0, pz + 1.0, faceTo(px + 1, pz + 1, px, pz));
      pip.pose({ ...idle(t), legL: -1.5, legR: -1.4, kneeL: 2.4, kneeR: 2.35, bob: -0.24, lean: 0.55, pitch: 0.35, armL: [-0.9, 0.2], armR: [-0.9, 0.2], elbowL: 1.4, elbowR: 1.4, expr: 'awe', smile: 0.6, look: [0, -0.3] });
      const kofi = S.people.kofi; stand(S, kofi, px + 2.4, pz + 2.1, faceTo(px + 2.4, pz + 2.1, px, pz));
      kofi.pose({ ...idle(t, 1), expr: 'happy', smile: 0.4, look: [0, -0.25], pitch: 0.2, armL: [0.05, 0.15], armR: [0.05, 0.15], elbowL: 1.3, elbowR: 1.3 });
      const c = V(px + 1.3, G0(S, px + 1, pz + 1) + 0.7, pz + 1.2), p = c.clone().add(V(lerp(-1.6, -1.4, k), 0.25, 2.2));
      camLook(cam, p, c, 36); fitShadow(S, c, 4);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.6 };
    } },
  { t0: 103.1, t1: 108.6, set: 'sea', name: 'II · Nell unrolls the map',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const n = S.people.nell, nx = 1.2, nz = 41.2; stand(S, n, nx, nz, PI);
      n.pose({ ...idle(t), expr: 'neutral', look: [0, -0.35], pitch: 0.25, open: 0 });
      holdMap(S, n, t, 0, 0.9);
      const around = [['reyes', -0.2, 40.4, 0.9], ['tom', 2.5, 40.3, -0.9], ['kofi', 1.6, 39.3, 0.15], ['pip', 0.4, 39.6, 0.6]];
      around.forEach(([id, x, z, yaw], i) => { const p = S.people[id]; stand(S, p, x, z, faceTo(x, z, nx, nz - 0.5)); p.pose({ ...idle(t, i + 1), pitch: 0.25, look: [0, -0.25], expr: i === 3 ? 'awe' : 'neutral' }); });
      const c = V(1.2, G0(S, 1.2, 40.6) + 1.3, 40.6), p = V(lerp(-2.6, -2.2, k), c.y + 0.7, lerp(37.0, 37.4, k));
      camLook(cam, p, c, 36); fitShadow(S, c, 5);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.4 };
    } },
  { t0: 108.6, t1: 113.5, set: 'sea', name: 'II · Drawn by Bartholomew Vane',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const n = S.people.nell, nx = 1.2, nz = 41.2; stand(S, n, nx, nz, PI);
      n.pose({ ...idle(t), look: [0, -0.4], pitch: 0.3 });
      holdMap(S, n, t, 0, 0.9);
      S.map.updateMatrixWorld(true);
      const m = S.map.position.clone(), nrm = V(0, -1, 0).transformDirection(S.map.matrixWorld);
      const p = headOf(n).add(V(0, 0.04, 0)).lerp(m, lerp(0.34, 0.46, k)); n.head.visible = false;
      camLook(cam, p, m.clone().add(V(0, 0.07, 0)), 46); fitShadow(S, m, 2.5);
      return { ...G.day, focus: p.distanceTo(m), aperture: 0.5 };
    } },
  { t0: 113.5, t1: 116.4, set: 'sea', name: 'II · On the back, three lines',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const n = S.people.nell, nx = 1.2, nz = 41.2; stand(S, n, nx, nz, PI);
      n.pose({ ...idle(t), look: [0, -0.4], pitch: 0.3 });
      holdMap(S, n, t, easeIO((k - 0.1) / 0.6), 0.9);
      const m = S.map.position.clone(), h = headOf(n);
      const p = V(nx + 0.9, h.y + 0.05, nz - 1.4);
      camLook(cam, p, m.clone().add(V(0, 0.1, 0)), 34); fitShadow(S, m, 2.5);
      return { ...G.day, focus: p.distanceTo(m), aperture: 0.4 };
    } },
  { t0: 116.4, t1: 121.8, set: 'sea', name: 'II · Follow the turtle to the bells',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const n = S.people.nell, nx = 1.2, nz = 41.2; stand(S, n, nx, nz, PI);
      n.pose({ ...idle(t), look: [0, -0.4], pitch: 0.3 });
      holdMap(S, n, t, 1, 0.9);
      S.map.updateMatrixWorld(true);
      const m = S.map.position.clone(), nrm = V(0, -1, 0).transformDirection(S.map.matrixWorld);
      if (nrm.dot(headOf(n).sub(m)) > 0) nrm.negate();
      const p = m.clone().addScaledVector(nrm, lerp(0.62, 0.5, k)).add(V(0, 0.0, 0));
      camLook(cam, p, m, 40); fitShadow(S, m, 2);
      return { ...G.day, focus: p.distanceTo(m), aperture: 0.3, vignette: 0.45 };
    } },
  { t0: 121.8, t1: 125.3, set: 'sea', name: 'II · ...and the shadow will show you the door',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const r = S.people.reyes; stand(S, r, 0.4, 40.2, PI - 0.1);
      r.pose({ ...idle(t), expr: 'determined', look: [0, 0.15], pitch: -0.12, armR: [-0.1, 0.15], armL: [-0.1, 0.15] });
      ['tom', 'kofi', 'nell', 'pip'].forEach((id, i) => { const p = S.people[id], x = 1.6 + i * 0.7, z = 41.2 + (i % 2) * 0.5; stand(S, p, x, z, PI + 0.2); p.pose({ ...idle(t, i), look: [0, 0.15], pitch: -0.1 }); });
      const h = headOf(r); const p = V(h.x + lerp(1.1, 1.3, k), h.y - 0.45, h.z - 1.5);
      camLook(cam, p, h.clone().add(V(0.5, -0.05, 0.6)), 40); fitShadow(S, h, 5);
      return { ...G.day, focus: p.distanceTo(h), aperture: 0.1 };
    } },
  { t0: 125.3, t1: 130.9, set: 'sea', name: 'II · Over the jungle',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false, birds: 1.4 });
      const p = V(lerp(-12, -4, k), 26 - k * 3, lerp(56, 34, k)), c = V(6, 4, -8);
      camLook(cam, p, c, 46); fitShadow(S, V(4, 4, 10), 40, 160);
      return { ...G.day, focus: 50 };
    } },

  // ================================================================ III · the turtle and the bells
  { t0: 130.9, t1: 134.6, set: 'sea', name: 'III · A stone turtle the size of a rowboat',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      ['reyes', 'nell', 'kofi', 'tom', 'pip'].forEach((id, i) => walkOn(S, S.people[id], t, [TURTLE.x - 3.0 - (i % 2) * 0.6, TURTLE.z + 2.5 + i * 1.3], [TURTLE.x - 2.8 - (i % 2) * 0.6, TURTLE.z - 6 + i * 1.3], 130.9, 140, { phase0: i * 1.7 }));
      const p = V(TURTLE.x + lerp(5.6, 5.0, k), G0(S, TURTLE.x + 5, TURTLE.z + 1) + 0.9, TURTLE.z + lerp(2.6, 2.0, k)), c = V(TURTLE.x - 0.6, G0(S, TURTLE.x, TURTLE.z) + 0.8, TURTLE.z - 1.4);
      camLook(cam, p, c, 40); fitShadow(S, V(TURTLE.x, 1.5, TURTLE.z), 7);
      return { ...G.day, focus: p.distanceTo(V(TURTLE.x, 1.4, TURTLE.z)), aperture: 0.3 };
    } },
  { t0: 134.6, t1: 138.5, set: 'sea', name: 'III · Into the jungle',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false, palmWind: 0.25 });
      const s0 = 0.36 + k * 0.08;
      const ids = ['reyes', 'nell', 'kofi', 'tom', 'pip'];
      ids.forEach((id, i) => {
        const a = pathPoint(clamp(s0 - i * 0.018)), b = pathPoint(clamp(s0 - i * 0.018 + 0.002));
        const p = S.people[id]; stand(S, p, a.x + (i % 2 ? 0.35 : -0.3), a.z, faceTo(a.x, a.z, b.x, b.z));
        p.walk(t * 4.2 + i * 1.3, 1, { blink: blink(t, i), look: [0, 0.05] });
      });
      const a = pathPoint(s0 + 0.03), lead = pathPoint(s0);
      const a2 = pathPoint(s0 + 0.075); const p = V(a2.x + 0.8, G0(S, a2.x, a2.z) + 2.1, a2.z), c = V(lead.x, G0(S, lead.x, lead.z) + 1.2, lead.z + 1.5);
      camLook(cam, p, c, 40); fitShadow(S, c, 8);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.3 };
    } },
  { t0: 138.5, t1: 142.4, set: 'sea', name: 'III · A ruined tower',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      ['reyes', 'nell', 'kofi', 'tom', 'pip'].forEach((id, i) => walkOn(S, S.people[id], t, [7.6 + (i % 2) * 0.8 - 0.4, 3.5 + i * 1.2], [5.0 + (i % 2) * 0.8, -5 + i * 1.2], 138.5, 146, { phase0: i * 1.1 }));
      const p = V(lerp(9.5, 8.6, k), lerp(5.4, 9.0, easeIO(k)), lerp(8.5, 7.5, k)), c = V(TOWER.x, lerp(6.5, 8.5, k), TOWER.z);
      camLook(cam, p, c, 46); fitShadow(S, V(5, 6, -6), 14);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.05 };
    } },
  { t0: 142.4, t1: 146.3, set: 'sea', name: 'III · Three bronze bells, green with the sea',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const T = S.island.tower; T.updateMatrixWorld(true);
      const p = T.localToWorld(V(lerp(-0.6, 0.2, k), 1.6, 1.0)), c = T.localToWorld(V(0, 8.6, 0));
      camLook(cam, p, c, 52); fitShadow(S, T.localToWorld(V(0, 5, 0)), 8);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.08, exposure: 1.15 };
    } },
  { t0: 146.3, t1: 149.6, set: 'sea', name: 'III · Nell: "...but how?"',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const T = S.island.tower, n = S.people.nell, w = T.localToWorld(V(0.6, 0, 1.6));
      stand(S, n, w.x, w.z, 0.5 + PI + 0.3);
      n.pose({ ...idle(t), expr: 'worried', brow: 0.7, open: talk(t, 146.35, 149.1), pitch: -0.22, look: [0, 0.35], armL: [-0.2, 0.1], armR: [0.0, 0.25], elbowR: 1.6, curlR: 0.5 });
      const d = faceCam(cam, n, { dist: 1.15, side: 0.35, up: -0.04, fov: 32 });
      fitShadow(S, headOf(n), 3);
      return { ...G.day, focus: d, aperture: 0.7 };
    } },
  { t0: 149.6, t1: 153.9, set: 'sea', name: 'III · Pip, the cabin boy, worked it out',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const T = S.island.tower, p = S.people.pip, w = T.localToWorld(V(-0.5, 0, 2.2));
      stand(S, p, w.x, w.z, 0.5 + PI - 0.2);
      p.pose({ ...idle(t), expr: 'neutral', brow: 0.4, browIn: 0.3, pitch: -0.35, look: [lerp(-0.3, 0.2, k), 0.45], armR: [-0.4, 0.2], elbowR: 2.0, curlR: 0.8, tilt: 0.1 });
      const d = faceCam(cam, p, { dist: lerp(1.0, 0.85, k), side: -0.25, up: -0.1, fov: 30 });
      fitShadow(S, headOf(p), 3);
      return { ...G.day, focus: d, aperture: 0.8 };
    } },
  { t0: 153.9, t1: 158.3, set: 'sea', name: 'III · Eight bells: the watch is over',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const T = S.island.tower, p = S.people.pip, tm = S.people.tom;
      const wp = T.localToWorld(V(-0.5, 0, 2.2)), wt = T.localToWorld(V(0.6, 0, 3.0));
      stand(S, p, wp.x, wp.z, faceTo(wp.x, wp.z, wt.x, wt.z) - 0.4);
      p.pose({ ...idle(t), expr: 'happy', smile: smooth(154.5, 156, t), brow: 0.6, look: [0.4, 0.1] });
      stand(S, tm, wt.x, wt.z, faceTo(wt.x, wt.z, wp.x, wp.z));
      tm.pose({ ...idle(t, 1), expr: 'neutral', brow: 0.4, look: [0, -0.1], pitch: 0.15 });
      const mid = headOf(p).lerp(headOf(tm), 0.5), side = V(wt.z - wp.z, 0, -(wt.x - wp.x)).normalize();
      const c = mid.clone(), pos = mid.clone().addScaledVector(side, -2.4).add(V(0, 0.1, 0));
      camLook(cam, pos, c, 34); fitShadow(S, c, 4);
      return { ...G.day, focus: pos.distanceTo(c), aperture: 0.4 };
    } },
  { t0: 158.3, t1: 160.0, set: 'sea', name: 'III · "Eight bells!"',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const T = S.island.tower, p = S.people.pip, w = T.localToWorld(V(-0.5, 0, 2.2));
      stand(S, p, w.x, w.z, 0.5 + PI - 0.1);
      p.pose({ ...idle(t), expr: 'happy', smile: 0.8, brow: 0.9, open: talk(t, 158.55, 159.6, 13) * 1.5, armL: [-0.2, 0.35], armR: [-2.4, 0.25], elbowR: 0.3, curlR: 0.2, pitch: -0.2 });
      const d = faceCam(cam, p, { dist: 1.15, side: 0.2, up: -0.15, fov: 32 });
      fitShadow(S, headOf(p), 3);
      return { ...G.day, focus: d, aperture: 0.7 };
    } },
  { t0: 160.0, t1: 162.4, set: 'sea', name: 'III · Pip rang them',
    run(W, t, k, cam) { return bellShot(W, t, k, cam, 'wide'); } },
  { t0: 162.4, t1: 164.6, set: 'sea', name: 'III · Two... two...',
    run(W, t, k, cam) { return bellShot(W, t, k, cam, 'bells'); } },
  { t0: 164.6, t1: 167.0, set: 'sea', name: 'III · ...and two',
    run(W, t, k, cam) { return bellShot(W, t, k, cam, 'pip'); } },
  { t0: 167.0, t1: 171.1, set: 'sea', name: 'III · Under their feet, something heavy moved',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { gOn: false });
      const jolt = Math.exp(-Math.max(0, t - 167.6) * 2.2) * smooth(167.5, 167.65, t);
      S.island.slab.position.y = PLAZA.h + 0.065 + 0.012 * jolt * Math.abs(Math.sin(t * 40));
      ['reyes', 'nell', 'kofi'].forEach((id, i) => { const p = S.people[id], x = SLAB.x - 2.4 - i * 0.9, z = SLAB.z + 1.2 + (i % 2) * 0.8; stand(S, p, x, z, faceTo(x, z, SLAB.x, SLAB.z)); p.pose({ ...idle(t, i), legL: -0.15 * jolt, kneeL: 0.3 * jolt, kneeR: 0.3 * jolt, armL: [-0.3, 0.35 * jolt + 0.06], armR: [-0.3, 0.35 * jolt + 0.06], expr: jolt > 0.1 ? 'scared' : 'neutral', look: [0, -0.4], pitch: 0.3 }); });
      const p = V(SLAB.x + 0.6, PLAZA.h + 0.55, SLAB.z + 3.6).add(shake(t, 0.05 * jolt, 6)), c = V(SLAB.x - 1.6, PLAZA.h + 0.7, SLAB.z + 0.4);
      camLook(cam, p, c, 40); fitShadow(S, c, 4);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.6 };
    } },
  { t0: 171.1, t1: 175.3, set: 'sea', name: 'III · At noon, the sun stood over a pillar',
    run(W, t, k, cam) {
      const a = mixAtmo(A.noon, A.noon, 0); a.sunDir = [lerp(0.35, 0, easeIO(k)), 0.866, 0.5];
      const S = sea(W, t, a, { gOn: false });
      const p = V(PILLAR.x + 5.5, PLAZA.h + lerp(10, 11.5, k), PILLAR.z + 6.5), c = V(PILLAR.x, PLAZA.h + 0.6, PILLAR.z - 1.2);
      camLook(cam, p, c, 40); fitShadow(S, c, 6);
      return { ...G.noon, focus: p.distanceTo(c), aperture: 0.03 };
    } },
  { t0: 175.3, t1: 179.3, set: 'sea', name: 'III · Its shadow pointed at the crown stone',
    run(W, t, k, cam) {
      const a = { ...A.noon, sunDir: [lerp(0.06, 0, easeIO(k)), 0.866, 0.5] };
      const S = sea(W, t, a, { gOn: false });
      const n = S.people.nell; stand(S, n, SLAB.x - 1.2, SLAB.z - 1.4, faceTo(SLAB.x - 1.2, SLAB.z - 1.4, SLAB.x, SLAB.z));
      n.pose({ ...idle(t), expr: 'awe', look: [0, -0.5], pitch: 0.4 });
      const p = V(SLAB.x + 1.9, PLAZA.h + 1.85, SLAB.z + 1.5), c = V(SLAB.x, PLAZA.h + 0.2, SLAB.z - 0.1);
      camLook(cam, p, c, 38); fitShadow(S, c, 4);
      return { ...G.noon, focus: p.distanceTo(c), aperture: 0.4 };
    } },
  { t0: 179.3, t1: 184.7, set: 'sea', name: 'III · Kofi and Tom slide the stone',
    run(W, t, k, cam) {
      const S = sea(W, t, A.noon, { gOn: false });
      const off = 1.45 * easeIO((k - 0.2) / 0.75);
      const sl = S.island.slab; sl.position.x = SLAB.x + off; sl.rotation.z = -0.022 * smooth(0.55, 1.2, off);
      sl.updateMatrixWorld(true);
      const HW = SLAB.s / 2 + 0.03;
      [['kofi', -0.33], ['tom', 0.33]].forEach(([id, dz], i) => {
        const p = S.people[id], x = SLAB.x + off - HW - (id === 'kofi' ? 0.3 : 0.42), z = SLAB.z + dz * (id === 'kofi' ? 1.0 : 1.15);
        stand(S, p, x, z, PI / 2);
        p.pose({ legL: -1.3, legR: 0.35, kneeL: 2.1, kneeR: 1.5, bob: id === 'kofi' ? -0.42 : -0.3, lean: 0.95, pitch: -0.35, expr: 'angry', brow: -0.5, open: 0.25, blink: 0, armL: [-1.2, 0.1], armR: [-1.2, 0.1], elbowL: 0.4, elbowR: 0.4, curl: 0.1 });
        grip2(p, sl.localToWorld(V(-HW - 0.01, 0.1, dz * 0.9 - 0.2)), sl.localToWorld(V(-HW - 0.01, 0.1, dz * 0.9 + 0.2)), `${id}-slab`, { point: 'palm' });
      });
      ['reyes', 'pip'].forEach((id, i) => { const p = S.people[id], x = SLAB.x + 0.4 + i * 0.7, z = SLAB.z - 2.1; stand(S, p, x, z, faceTo(x, z, SLAB.x, SLAB.z)); p.pose({ ...idle(t, i), look: [0, -0.4], pitch: 0.3, expr: 'awe' }); });
      const p = V(SLAB.x + 2.4, PLAZA.h + 1.35, SLAB.z + 2.2), c = V(SLAB.x - 0.25, PLAZA.h + 0.45, SLAB.z - 0.15);
      camLook(cam, p, c, 44); fitShadow(S, c, 4);
      return { ...G.noon, focus: p.distanceTo(c), aperture: 0.3 };
    } },

  // ================================================================ IV · the vault
  { t0: 184.7, t1: 187.6, set: 'sea', name: 'IV · Under the stone, a staircase',
    run(W, t, k, cam) {
      const S = sea(W, t, A.noon, { gOn: false });
      S.island.slab.position.x = SLAB.x + 1.45; S.island.slab.rotation.z = -0.022;
      const p = V(SLAB.x - 0.2, PLAZA.h + lerp(2.6, 2.1, k), SLAB.z - 0.9), c = V(SLAB.x, PLAZA.h - 2.4, SLAB.z + 0.5);
      camLook(cam, p, c, 44); fitShadow(S, V(SLAB.x, PLAZA.h, SLAB.z), 3);
      return { ...G.noon, focus: p.distanceTo(V(SLAB.x, PLAZA.h - 0.5, SLAB.z)), aperture: 0.1 };
    } },
  { t0: 187.6, t1: 191.7, set: 'vault', name: 'IV · And at the bottom, the treasure',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const ids = ['reyes', 'pip', 'nell'];
      ids.forEach((id, i) => { if (true) return; const p = Vt.people[id], u = lerp(8.6, 13.4, k) - i * 1.6, s = stepAt(u); place(p, s.x, s.y, s.z + (i % 2 ? 0.18 : -0.18), -PI / 2); p.walk(u * PI + i, 0.8, { blink: blink(t, i), expr: 'awe', look: [0, -0.1] }); });
      const s = stepAt(lerp(2, 4.2, easeIO(k)));
      const p = V(s.x + 0.6, s.y + 1.75, s.z - 0.15), c = V(-2.6, 0.8, -1.8);
      camLook(cam, p, c, 46);
      return { ...G.vault, focus: p.distanceTo(c), aperture: 0.1, fade: 1 - smooth(187.6, 188.2, t) * 1 };
    } },
  { t0: 191.7, t1: 195.4, set: 'vault', name: 'IV · Gold. Mountains of it',
    run(W, t, k, cam) {
      vault(W, t, {});
      const p = V(lerp(-0.4, -4.8, easeIO(k)), lerp(1.4, 1.25, k), lerp(-0.3, 0.2, k)), c = V(lerp(-2.0, -4.2, k), 0.65, lerp(-2.2, 0.8, k));
      camLook(cam, p, c, 38);
      return { ...G.vault, focus: p.distanceTo(c), aperture: 0.7, bloom: 0.8 };
    } },
  { t0: 195.4, t1: 199.8, set: 'vault', name: 'IV · Faces in the gold light',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const spots = [['pip', 0.9, 1.3], ['nell', 1.5, 1.9], ['tom', 2.2, 1.0], ['kofi', 2.8, 2.0]];
      spots.forEach(([id, x, z], i) => { const p = Vt.people[id]; place(p, x, 0, z, faceTo(x, z, -2.6, -1.8)); p.pose({ ...idle(t, i), expr: 'awe', smile: i === 0 ? 0.5 : 0.15, look: [0, -0.1], pitch: 0.1 }); });
      const p = V(lerp(-0.2, -0.1, k), 1.45, lerp(0.4, 0.7, k)), c = V(1.6, 1.45, 1.6);
      camLook(cam, p, c, 38);
      return { ...G.vault, focus: p.distanceTo(V(0.9, 1.4, 1.3)), aperture: 0.5 };
    } },
  { t0: 199.8, t1: 204.3, set: 'vault', name: 'IV · Enough to buy a kingdom',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const spots = [['reyes', 0.4, 0.9], ['pip', 0.9, 1.3], ['nell', 1.5, 1.9], ['tom', 2.2, 1.0], ['kofi', 2.8, 2.0]];
      spots.forEach(([id, x, z], i) => { const p = Vt.people[id]; place(p, x, 0, z, faceTo(x, z, -2.6, -1.8)); p.pose({ ...idle(t, i), expr: 'awe', look: [0, -0.1] }); });
      const p = V(-5.2, lerp(3.4, 3.0, k), -3.6), c = V(0.5, 0.8, 1.0);
      camLook(cam, p, c, lerp(48, 44, k));
      return { ...G.vault, focus: p.distanceTo(c), aperture: 0.08 };
    } },
  { t0: 204.3, t1: 206.6, set: 'vault', name: 'IV · Nobody said a word',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const r = Vt.people.reyes; place(r, 0.4, 0, 0.9, faceTo(0.4, 0.9, -2.6, -1.8));
      r.pose({ ...idle(t), expr: 'awe', smile: 0.2, look: [0, -0.15] });
      const d = faceCam(cam, r, { dist: lerp(0.95, 0.85, k), side: 0.25, fov: 30 });
      return { ...G.vault, focus: d, aperture: 0.9 };
    } },
  { t0: 206.6, t1: 209.4, set: 'vault', name: 'IV · Then someone behind them did',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const turn = easeIO((t - 207.6) / 0.8);
      const spots = [['reyes', 0.4, 0.9], ['pip', 0.9, 1.3], ['nell', 1.5, 1.9], ['tom', 2.2, 1.0], ['kofi', 2.8, 2.0]];
      spots.forEach(([id, x, z], i) => { const p = Vt.people[id]; const y0 = faceTo(x, z, -2.6, -1.8), y1 = faceTo(x, z, 4.6, 3.8); let d = y1 - y0; d = Math.atan2(Math.sin(d), Math.cos(d)); place(p, x, 0, z, y0 + d * turn); p.pose({ ...idle(t, i), expr: turn > 0.5 ? 'scared' : 'awe' }); });
      const c = Vt.people.crowe, s = stepAt(lerp(0, 1.5, k)); place(c, s.x, s.y, s.z, -PI / 2); c.walk(k * 3, 0.6, {});
      const p = V(-2.6, 1.4, -1.5), q = V(2.4, 1.6, 2.4);
      camLook(cam, p, q, 36);
      return { ...G.vault, focus: p.distanceTo(V(1.5, 1.4, 1.5)), aperture: 0.15 };
    } },
  { t0: 209.4, t1: 214.0, set: 'vault', name: 'IV · Crowe: "Thank you, Captain."',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const c = Vt.people.crowe, s = stepAt(lerp(4.5, 6.0, k)); place(c, s.x, s.y, s.z, -PI / 2 - 0.35);
      c.walk(lerp(4.5, 6.0, k) * PI, 0.35, { expr: 'happy', smile: 0.7, lid: 0.45, brow: -0.1, open: talk(t, 209.6, 213.4, 9), armR: [-0.6, 0.6], elbowR: 0.8, curlR: 0.1 });
      const h = headOf(c);
      const p = V(h.x - 2.0, h.y - 1.0, h.z - 1.2);
      camLook(cam, p, h.clone().add(V(0, -0.15, 0)), 34);
      return { ...G.vault, focus: p.distanceTo(h), aperture: 0.4, exposure: 1.05 };
    } },
  { t0: 214.0, t1: 217.8, set: 'vault', name: 'IV · He had followed them all day',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const c = Vt.people.crowe, s = stepAt(lerp(7.5, 11.5, k)); place(c, s.x, s.y, s.z, -PI / 2);
      c.walk(lerp(7.5, 11.5, k) * PI, 0.6, { expr: 'happy', smile: 0.6 });
      ['gull1', 'gull2'].forEach((id, i) => { const p = Vt.people[id], u = lerp(7.5, 11.5, k) - 2.2 - i * 1.6, s2 = stepAt(u); place(p, s2.x, s2.y, s2.z + (i ? 0.2 : -0.2), -PI / 2); p.walk(u * PI + i, 0.6, { expr: 'angry' }); });
      const spots = [['reyes', 0.4, 0.9], ['pip', 0.9, 1.3], ['nell', 1.5, 1.9], ['tom', 2.2, 1.0], ['kofi', 2.8, 2.0]];
      spots.forEach(([id, x, z], i) => { const p = Vt.people[id]; place(p, x, 0, z, faceTo(x, z, 4.4, 3.8)); p.pose({ ...idle(t, i), expr: id === 'reyes' ? 'angry' : 'scared' }); });
      const p = V(-1.4, 1.1, -0.6), q = V(3.0, 2.0, 3.0);
      camLook(cam, p, q, 46);
      return { ...G.vault, focus: p.distanceTo(q), aperture: 0.08 };
    } },
  { t0: 217.8, t1: 221.7, set: 'vault', name: 'IV · Face to face',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const r = Vt.people.reyes, c = Vt.people.crowe;
      place(r, 0.4, 0, 0.9, faceTo(0.4, 0.9, 1.5, 2.2));
      r.pose({ ...idle(t), expr: 'angry', brow: -0.6, look: [0, 0.08] });
      const cx = lerp(1.5, 0.9, easeIO(k)), cz = lerp(2.2, 1.9, k); place(c, cx, 0, cz, faceTo(cx, cz, 0.4, 0.9));
      c.pose({ ...idle(t, 2), expr: 'happy', smile: 0.85, lid: 0.45, look: [0, -0.05] });
      const h = headOf(r), q = headOf(c), fwd = q.clone().sub(h).setY(0).normalize(), right = V(-fwd.z, 0, fwd.x);
      const p = h.clone().addScaledVector(fwd, -0.95).addScaledVector(right, 0.5).add(V(0, 0.08, 0));
      camLook(cam, p, q, 30);
      return { ...G.vault, focus: p.distanceTo(q), aperture: 0.8 };
    } },

  // ================================================================ V · the tide
  { t0: 221.7, t1: 224.8, set: 'vault', name: 'V · He was watching the gold',
    run(W, t, k, cam) {
      const Vt = vault(W, t, {});
      const c = Vt.people.crowe; place(c, -1.25, 0, -0.9, faceTo(-1.25, -0.9, -2.8, -2.2));
      c.pose({ legL: -1.5, legR: -1.4, kneeL: 2.4, kneeR: 2.35, bob: -0.24, lean: 0.45, pitch: 0.2, breath: breath(t), blink: blink(t), expr: 'happy', smile: 1, open: 0.3 + 0.2 * Math.abs(Math.sin(t * 5)), lid: 0.3, armL: [-1.0, 0.2], armR: [-1.0, 0.2], elbowL: 0.6, elbowR: 0.6, curl: 0.5 });
      const H0 = V(-2.8, 0, -2.2), dir = V(-1.25, 0, -0.9).sub(H0).normalize(), lat = V(-dir.z, 0, dir.x);
      const onHeap = (d, l) => { const q = H0.clone().addScaledVector(dir, d).addScaledVector(lat, l); q.y = 1.15 * Math.sqrt(Math.max(0, 1 - (q.distanceTo(H0) / 1.6) ** 2)) + 0.012; return q; };
      grip2(c, onHeap(1.42, 0.2), onHeap(1.42, -0.2), 'crowe-gold', { point: 'palm' });
      const h = headOf(c), fwd = V(-2.8 + 1.25, 0, -2.2 + 0.9).normalize(), left = V(fwd.z, 0, -fwd.x);
      const p = h.clone().addScaledVector(left, -1.35).addScaledVector(fwd, 0.55).add(V(0, -0.05, 0));
      camLook(cam, p, h.clone().addScaledVector(fwd, 0.45).add(V(0, -0.3, 0)), 40);
      return { ...G.vault, focus: p.distanceTo(h), aperture: 0.5 };
    } },
  { t0: 224.8, t1: 228.3, set: 'vault', name: 'V · He wasn\'t watching the water',
    run(W, t, k, cam) {
      vault(W, t, { stream: 0.15 * smooth(225.4, 227.5, t) });
      const s = STEP(3), p = V(-0.8, 1.3, 0.2), q = V(lerp(3.4, 3.8, k), lerp(2.3, 2.6, k), 3.4);
      camLook(cam, p, q, lerp(40, 34, k));
      return { ...G.vault, focus: p.distanceTo(q), aperture: 0.1 };
    } },
  { t0: 228.3, t1: 232.4, set: 'vault', name: 'V · A trickle, then a stream',
    run(W, t, k, cam) {
      vault(W, t, { stream: lerp(0.3, 1, k), water: lerp(-0.2, 0.025, smooth(0.3, 1, k)) });
      const s = STEP(6), p = V(-2.2, 1.3 - k * 0.15, -1.0);
      camLook(cam, p, V(s.x, s.y * 0.6, s.z - 0.3), 44);
      return { ...G.vault, focus: 3, aperture: 0.4 };
    } },
  { t0: 232.4, t1: 237.7, set: 'sea', name: 'V · The sea was coming back',
    run(W, t, k, cam) {
      const S = sea(W, t, A.golden, { isleY: isleSink(t), birds: 0.4 });
      boat(S, S.boatM, t, LANDING.x, 47.6, PI / 2, {}, { beached: true });
      boat(S, S.boatG, t, LANDING.x + 7, 47.9, PI / 2 - 0.2, {}, { beached: true });
      const p = V(lerp(-10, -8, k), 2.3, 52), c = V(TURTLE.x, 0.6, TURTLE.z + 2);
      camLook(cam, p, c, 40); sunGlow(S, cam, 0.35); fitShadow(S, V(2, 1, 44), 12);
      return { ...G.golden, focus: p.distanceTo(c), aperture: 0.05 };
    } },
  { t0: 237.7, t1: 240.6, set: 'vault', name: 'V · Reyes didn\'t argue',
    run(W, t, k, cam) {
      const Vt = vault(W, t, { stream: 1, water: lerp(0.03, 0.06, k) });
      const r = Vt.people.reyes; place(r, 0.6, 0, 1.2, faceTo(0.6, 1.2, 4.4, 3.8) - 0.3);
      r.pose({ ...idle(t), expr: k < 0.4 ? 'worried' : 'determined', look: [lerp(0.3, -0.2, k), -0.2] });
      const d = faceCam(cam, r, { dist: 0.95, side: -0.3, fov: 30 });
      return { ...G.vault, focus: d, aperture: 0.9 };
    } },
  { t0: 240.6, t1: 244.0, set: 'vault', name: 'V · She grabbed Pip by the collar, and she ran',
    run(W, t, k, cam) {
      const Vt = vault(W, t, { stream: 1, water: lerp(0.06, 0.1, k) });
      const r = Vt.people.reyes, pp = Vt.people.pip;
      const u = lerp(-1.4, 4.2, easeIO(k));
      const toStair = (u) => u < 0 ? { x: lerp(-0.2, STEP(13).x - 0.3, (u + 1.4) / 1.4), y: 0, z: lerp(3.3, STEP(13).z, (u + 1.4) / 1.4) } : stepAt(13 - u);
      const a = toStair(u), b = toStair(u - 0.9);
      place(r, a.x, a.y, a.z, PI / 2 + 0.1); r.walk(u * 3.4, 1.3, { expr: 'determined', blink: 0 });
      const bp = toStair(u); place(pp, bp.x + 0.05, bp.y, bp.z - 0.34, PI / 2); pp.walk(u * 3.4 + 1.5, 1.3, { expr: 'scared' });
      place(r, a.x, a.y, a.z + 0.22, PI / 2 + 0.1);
      pp.group.updateMatrixWorld(true);
      const collar = pp.neck.getWorldPosition(V(0, 0, 0)).add(V(0, 0.0, 0)).add(V(0, 0, -0.07 * pp.h).applyQuaternion(pp.group.quaternion));
      r.walk(u * 3.4, 1.3, { expr: 'determined', blink: 0 }); grip1(r, collar, 'reyes-collar');
      ['tom', 'nell', 'kofi'].forEach((id, i) => { const p = Vt.people[id], c = toStair(u - 2.2 - i * 0.9); place(p, c.x, c.y, c.z + (i - 1) * 0.25, PI / 2); p.walk(u * 3.4 + i * 2, 1.2, { expr: 'scared' }); });
      const p = V(-0.8, 1.3, 0.2), q = V(lerp(2.2, 3.6, k), lerp(1.2, 2.4, k), 3.2);
      camLook(cam, p, q, 44);
      return { ...G.vault, focus: p.distanceTo(q), aperture: 0.1 };
    } },
  { t0: 244.0, t1: 247.3, set: 'vault', name: 'V · Crowe\'s men were still filling their sacks',
    run(W, t, k, cam) {
      const Vt = vault(W, t, { stream: 1, water: lerp(0.14, 0.24, k) });
      const g1 = Vt.people.gull1, g2 = Vt.people.gull2, c = Vt.people.crowe;
      place(g1, -3.6, 0, 0.0, faceTo(-3.6, 0, -4.4, 1.4)); g1.pose({ ...idle(t), lean: 0.5, kneeL: 0.6, kneeR: 0.6, armL: [-0.9, 0.2], armR: [-1.1, 0.1], elbowL: 0.6, elbowR: 0.8, expr: 'happy', smile: 0.8 });
      Vt.sacks[0].scale.setScalar(1); Vt.sacks[0].visible = true; Vt.sacks[0].position.set(-3.75, 0.0, 0.5);
      place(g2, -1.2, 0, -1.3, faceTo(-1.2, -1.3, -2.8, -2.2)); g2.pose({ ...idle(t, 1), armL: [-0.3, 0.1], elbowL: 0.4, expr: 'happy', smile: 0.6 });
      sackIn(Vt, g2, 0, Vt.sacks[1]);
      place(c, -2.0, 0, 0.6, faceTo(-2.0, 0.6, -2.8, -2.2) + 0.5);
      c.pose({ ...idle(t, 2), expr: 'happy', smile: 1, open: 0.35 + 0.25 * Math.abs(Math.sin(t * 6)), pitch: -0.25, armL: [-0.6, 0.6], armR: [-2.2, 0.5], elbowR: 0.4, curlR: 0.9 });
      const p = V(lerp(1.0, 0.7, k), 0.55, lerp(2.6, 2.4, k)), q = V(-2.2, 0.9, -0.3);
      camLook(cam, p, q, 40);
      return { ...G.vault, focus: p.distanceTo(q), aperture: 0.2 };
    } },
  { t0: 247.3, t1: 250.6, set: 'sea', name: 'V · They ran as the water rose',
    run(W, t, k, cam) {
      const S = sea(W, t, A.sunset, { isleY: isleSink(t), birds: 0 });
      S.island.slab.position.x = SLAB.x + 1.45;
      const ids = ['reyes', 'pip', 'tom', 'nell', 'kofi'];
      ids.forEach((id, i) => { const p = S.people[id], s0 = lerp(0.95, 0.72, k) + i * 0.022; const a = pathPoint(clamp(s0)), b = pathPoint(clamp(s0 - 0.01)); stand(S, p, a.x + (i % 2 ? 0.4 : -0.4), a.z, faceTo(a.x, a.z, b.x, b.z)); p.walk(t * 7.5 + i * 1.7, 1.45, { expr: 'scared', blink: 0, lean: 0.2 }); });
      const r = S.people.reyes, pp = S.people.pip; pp.group.updateMatrixWorld(true);
      const lead = pathPoint(lerp(0.95, 0.72, k));
      const p = V(lead.x + 2.6, G0(S, lead.x, lead.z - 5) + 1.2, lead.z - 5.5);
      camLook(cam, p, V(lead.x, G0(S, lead.x, lead.z) + 1.1, lead.z), 40); sunGlow(S, cam, 0.4); fitShadow(S, V(lead.x, 3, lead.z), 8);
      return { ...G.sunset, focus: p.distanceTo(V(lead.x, 2, lead.z)), aperture: 0.15 };
    } },
  { t0: 250.6, t1: 253.4, set: 'sea', name: 'V · To their ankles. Then their knees',
    run(W, t, k, cam) {
      const iy = isleSink(t);
      const S = sea(W, t, A.sunset, { isleY: iy, birds: 0 });
      const ids = ['reyes', 'pip', 'tom', 'nell', 'kofi'];
      const zz = lerp(38.5, 44.5, k);
      ids.forEach((id, i) => { const p = S.people[id], x = 1.5 + (i - 2) * 1.0, z = zz - i * 0.7 - (i % 2) * 0.4; p.group.visible = true; p.group.position.set(x, Math.max(G0(S, x, z), G0(S, x, z)), z); p.group.rotation.set(0, 0, 0); p.walk(t * 6.5 + i * 1.7, 1.35, { expr: 'scared', blink: 0, lean: 0.25 }); });
      const p = V(lerp(-4.4, -4.1, k), 1.1, zz - 2), c = V(1.0, 0.5, zz - 1.2);
      camLook(cam, p, c, 38); sunGlow(S, cam, 0.5); fitShadow(S, c, 7);
      return { ...G.sunset, focus: p.distanceTo(c), aperture: 0.15 };
    } },
  { t0: 253.4, t1: 256.6, set: 'sea', name: 'V · The palms were sinking. The turtle was gone',
    run(W, t, k, cam) {
      const S = sea(W, t, A.sunset, { isleY: isleSink(t), birds: 0, palmWind: 0.7 });
      const p = V(TURTLE.x - 4, 1.2, TURTLE.z + 7), c = V(TURTLE.x + 1, 1.5, TURTLE.z - 8);
      camLook(cam, p, c, 44); sunGlow(S, cam, 0.5); fitShadow(S, V(TURTLE.x, 0, TURTLE.z), 14);
      return { ...G.sunset, focus: 10, aperture: 0.05 };
    } },
  { t0: 256.6, t1: 260.0, set: 'sea', name: 'V · They reached the boat as the sun touched the sea',
    run(W, t, k, cam) {
      const S = sea(W, t, A.sunset, { isleY: isleSink(t), birds: 0 });
      const z = lerp(48.5, 51, k);
      const B = boat(S, S.boatM, t, LANDING.x, z, -PI / 2, MSEATS, { row: smooth(0.3, 0.8, k) * 1.2, phase: t * 4.8 });
      tiller(S, B, S.people.reyes);
      const p = V(LANDING.x + 34, 1.6, z + 10), c = V(LANDING.x, 1.2, z);
      camLook(cam, p, c, 32); sunGlow(S, cam, 0.9, 260); fitShadow(S, c, 8);
      return { ...G.sunset, focus: p.distanceTo(c), aperture: 0.05, bloom: 0.8 };
    } },
  { t0: 260.0, t1: 264.7, set: 'sea', name: 'V · They rowed, and did not look back',
    run(W, t, k, cam) {
      const S = sea(W, t, A.sunset, { isleY: isleSink(t), birds: 0 });
      const z = lerp(54, 66, k);
      const B = boat(S, S.boatM, t, LANDING.x - 1, z, -PI / 2, MSEATS, { row: 1.3, phase: t * 4.8, pose: { reyes: { expr: 'determined', look: [0, 0] } } });
      tiller(S, B, S.people.reyes);
      const p = SL(B, 6.5, 1.5, 0.6), c = SL(B, -2.5, 1.3, 0);
      camLook(cam, p, c, 44); fitShadow(S, SL(B, 0, 1, 0), 6);
      return { ...G.sunset, focus: p.distanceTo(SL(B, -3.6, 1.3, 0)), aperture: 0.08 };
    } },
  { t0: 264.7, t1: 267.6, set: 'sea', name: 'VI · When they finally did...',
    run(W, t, k, cam) {
      const S = sea(W, t, mixAtmo(A.sunset, A.dusk, k * 0.5), { isleY: -14, birds: 0 });
      const B = boat(S, S.boatM, t, LANDING.x - 1, 68 + k, -PI / 2, MSEATS, { row: 0.4 * (1 - k), phase: t * 3, pose: { reyes: { expr: 'worried', yaw: lerp(0, 1.4, easeIO((k - 0.15) / 0.5)), look: [0.6, 0] } } });
      tiller(S, B, S.people.reyes);
      const r = S.people.reyes; const h = headOf(r);
      const p = SL(B, -2.3, 1.55, -1.25), q = h.clone();
      camLook(cam, p, q, 32); fitShadow(S, h, 3);
      return { ...G.sunset, focus: p.distanceTo(q), aperture: 0.7 };
    } },
  { t0: 267.6, t1: 275.2, set: 'sea', name: 'VI · Just flat, blue, empty sea',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dusk, { isleY: -15.5, birds: 0, lanterns: smooth(0.4, 1, k) });
      const B = boat(S, S.boatM, t, LANDING.x - 1, 70 + k * 3, -PI / 2, MSEATS, { row: 0.6, phase: t * 3 });
      tiller(S, B, S.people.reyes);
      const p = V(LANDING.x - 8 - k * 2, 3.5 + k * 2, 88), c = V(LANDING.x, 0.5, 20);
      camLook(cam, p, c, 42); sunGlow(S, cam, 0.3); fitShadow(S, SL(B, 0, 1, 0), 8);
      return { ...G.dusk, focus: 20, fade: smooth(273.8, 275.2, t) };
    } },

  // ================================================================ VI · the coin
  { t0: 275.2, t1: 278.6, set: 'sea', name: 'VI · That night',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { isleY: -15.5, birds: 0, lanterns: 1 });
      const sh = S.marigold; nightDeck(S, t, 0);
      const d = shipCam(cam, sh, V(lerp(-6.2, -5.8, k), 4.2, 2.8), V(-3.0, 2.8, -0.3), 40);
      return { ...G.lamp, focus: d, aperture: 0.2, fade: 1 - smooth(275.2, 276.2, t) };
    } },
  { t0: 278.6, t1: 281.2, set: 'sea', name: 'VI · Pip opened his fist',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { isleY: -15.5, birds: 0, lanterns: 1 });
      const open = smooth(279.0, 280.0, t); nightDeck(S, t, open);
      const pip = S.people.pip, { pos } = coinInPalm(S, pip, 'face', open);
      const hd = headOf(pip), out = pos.clone().sub(hd).setY(0).normalize(), p = pos.clone().addScaledVector(out, 1.1).add(V(0.25, 0.45, 0));
      camLook(cam, p, pos.clone().lerp(hd, 0.5), 40);
      return { ...G.lamp, focus: p.distanceTo(pos), aperture: 0.6 };
    } },
  { t0: 281.2, t1: 284.4, set: 'sea', name: 'VI · The face of Bartholomew Vane',
    run(W, t, k, cam) { return coinShot(W, t, k, cam, 'face', 0.16, 0.12); } },
  { t0: 284.4, t1: 287.7, set: 'sea', name: 'VI · On the other side, a year',
    run(W, t, k, cam) { return coinShot(W, t, k, cam, 'year', 0.2, 0.14); } },
  { t0: 287.7, t1: 289.8, set: 'sea', name: 'VI · Not 1727. 1827',
    run(W, t, k, cam) { return coinShot(W, t, k, cam, 'year', 0.13, 0.1); } },
  { t0: 289.8, t1: 291.9, set: 'sea', name: 'VI · Reyes and Nell understand',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { isleY: -15.5, birds: 0, lanterns: 1 });
      nightDeck(S, t, 1);
      const r = S.people.reyes, n = S.people.nell;
      const a = headOf(r), b = headOf(n), m = a.clone().lerp(b, 0.5);
      const ab = b.clone().sub(a).setY(0).normalize(); let perp = V(-ab.z, 0, ab.x); const old = SL(S.marigold, -3.25, 3.35, -0.25);
      if (perp.dot(old.clone().sub(m)) < 0) perp.negate();
      const p = m.clone().addScaledVector(perp, lerp(2.5, 2.3, k)).add(V(0, -0.05, 0));
      camLook(cam, p, m, 38);
      return { ...G.lamp, focus: p.distanceTo(m), aperture: 0.4 };
    } },
  { t0: 291.9, t1: 296.3, set: 'sea', name: 'VI · The next time the island would rise',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { isleY: -15.5, birds: 0, lanterns: 1 });
      const sh = S.marigold;
      const pip = S.people.pip, r = S.people.reyes;
      onShip(sh, pip, -3.0, RAIL(-3.0), PI); pip.pose({ ...idle(t), armL: [-0.6, 0.08], armR: [-0.6, 0.08], elbowL: 1.0, elbowR: 1.0, look: [0, 0.05] });
      onShip(sh, r, -2.1, RAIL(-2.1), PI + 0.1); r.pose({ ...idle(t, 1), armL: [-0.55, 0.08], armR: [-0.55, 0.08], elbowL: 0.9, elbowR: 0.9, look: [0, 0.05] });
      S.lantern.group.visible = true; S.lantern.set(1); S.lantern.group.position.copy(SL(sh, -2.6, 3.2, RAIL(-2.6) + 0.15));
      const d = shipCam(cam, sh, V(lerp(-2.2, -2.6, k), 4.0, 2.6), V(-2.6, 3.2, -30), 40);
      return { ...G.night, focus: 3, aperture: 0.05, fade: smooth(295.6, 296.3, t) * 0.7 };
    } },

  // ================================================================ VII · the man in the red coat
  { t0: 296.3, t1: 300.0, set: 'sea', name: 'VII · It still comes back',
    run(W, t, k, cam) {
      const S = sea(W, t, A.haze, { gOn: false, marigold: { x: 30, z: 150, h: 1.9 } });
      const p = V(lerp(24, 20, k), 4.5, 175), c = V(0, 3, 20);
      camLook(cam, p, c, 38); fitShadow(S, V(0, 2, 30), 60, 200);
      return { ...G.ghost, focus: 140, fade: 1 - smooth(296.3, 297.3, t) };
    } },
  { t0: 300.0, t1: 303.9, set: 'sea', name: 'VII · Someone is waiting on the beach',
    run(W, t, k, cam) {
      const S = sea(W, t, A.haze, { gOn: false, mOn: false });
      ghostCrowe(S, t, 0.6);
      const p = V(lerp(6, 4, k), 1.6, 72), c = V(1, 1.6, 42);
      camLook(cam, p, c, lerp(16, 14, k)); fitShadow(S, c, 8);
      return { ...G.ghost, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 303.9, t1: 307.6, set: 'sea', name: 'VII · A man in a red coat. Waving',
    run(W, t, k, cam) {
      const S = sea(W, t, A.haze, { gOn: false, mOn: false });
      const c = ghostCrowe(S, t, 0.8);
      const h = headOf(c); const p = V(h.x + lerp(1.2, 1.0, k), h.y - 0.5, h.z + lerp(7.5, 6.5, k));
      camLook(cam, p, h.clone().add(V(0, -0.6, 0)), 34); fitShadow(S, h, 4);
      return { ...G.ghost, focus: p.distanceTo(h), aperture: 0.2 };
    } },
  { t0: 307.6, t1: 313.3, set: 'sea', name: 'VII · Holding a sack of gold',
    run(W, t, k, cam) {
      const S = sea(W, t, A.haze, { gOn: false, mOn: false });
      const c = ghostCrowe(S, t, 1);
      const h = headOf(c); const p = V(h.x + 0.5, h.y - 0.25, h.z + lerp(3.6, 2.4, easeIO(k)));
      camLook(cam, p, h.clone().add(V(0, -0.35, 0)), 32); fitShadow(S, h, 4);
      return { ...G.ghost, focus: p.distanceTo(h), aperture: 0.4 };
    } },
  { t0: 313.3, t1: 315.3, set: 'sea', name: 'VII · 1827',
    run(W, t, k, cam) {
      const S = sea(W, t, A.haze, { gOn: false, mOn: false });
      ghostCrowe(S, t, 1);
      const p = V(4, 1.4, 58), c = V(1, 1.5, 42.5);
      camLook(cam, p, c, 22); fitShadow(S, c, 6);
      return { ...G.ghost, focus: p.distanceTo(c), aperture: 0.05, sepia: 0.35 };
    } },
  { t0: 315.3, t1: 317.3, set: 'sea', name: 'VII · 1927',
    run(W, t, k, cam) {
      const S = sea(W, t, mixAtmo(A.haze, A.golden, 0.5), { gOn: false, mOn: false });
      ghostCrowe(S, t, 1);
      const p = V(4, 1.4, 58), c = V(1, 1.5, 42.5);
      camLook(cam, p, c, 22); fitShadow(S, c, 6);
      return { ...G.ghost, focus: p.distanceTo(c), aperture: 0.05, sat: 0.35, contrast: 1.15 };
    } },
  { t0: 317.3, t1: 322.8, set: 'sea', name: 'VII · The island rises again next summer',
    run(W, t, k, cam) {
      const S = sea(W, t, A.day, { isleY: lerp(-3, -0.3, easeIO(k)), gOn: false, mOn: false, spray: 0.6 });
      const a = lerp(0.9, 0.5, k), R = 120, c = V(0, 2, 6);
      const p = V(Math.sin(a) * R, lerp(30, 38, k), Math.cos(a) * R);
      camLook(cam, p, c, 40); fitShadow(S, c, 70, 200);
      return { ...G.day, focus: R, sat: 1.25 };
    } },
  { t0: 322.8, t1: 327.4, set: 'sea', name: 'VII · A man in a red coat, waving from the sand',
    run(W, t, k, cam) {
      const S = sea(W, t, mixAtmo(A.golden, A.hazeSet, k), { gOn: false, mOn: false });
      const c = ghostCrowe(S, t, 1);
      const h = headOf(c); const p = V(h.x - 1.5, 0.75, h.z + lerp(16, 12, k));
      camLook(cam, p, h.clone().add(V(0, -0.7, 0)), 28); sunGlow(S, cam, 0.5); fitShadow(S, h, 5);
      return { ...G.ghostSet, focus: p.distanceTo(h), aperture: 0.08 };
    } },
  { t0: 327.4, t1: 331.1, set: 'sea', name: 'VII · Be off that island by sunset',
    run(W, t, k, cam) {
      const S = sea(W, t, A.hazeSet, { gOn: false, mOn: false, birds: 0 });
      const c = ghostCrowe(S, t, 1);
      const h = headOf(c);
      const p = V(h.x - lerp(4.2, 3.4, k), h.y - 0.7, h.z - lerp(12.5, 10, k));
      camLook(cam, p, h.clone().add(V(0, -0.2, 0)), 30); sunGlow(S, cam, 1.0, 300); fitShadow(S, h, 5);
      return { ...G.ghostSet, focus: p.distanceTo(h), aperture: 0.1, bloom: 0.9 };
    } },
  { t0: 331.1, t1: 334.2, set: 'sea', name: 'VII · "Captain... help me carry it..."',
    run(W, t, k, cam) {
      const S = sea(W, t, A.hazeSet, { gOn: false, mOn: false, birds: 0 });
      const c = ghostCrowe(S, t, 1, { open: talk(t, 331.18, 333.5, 7) * 0.8 });
      const d = faceCam(cam, c, { dist: lerp(0.8, 0.62, k), side: -0.12, fov: 30 });
      fitShadow(S, headOf(c), 2);
      return { ...G.ghostSet, focus: d, aperture: 1.0, fade: smooth(333.6, 334.2, t) };
    } },
  { t0: 334.2, t1: DURATION, set: 'sea', name: 'End card',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dusk, { isleY: -15.5, mOn: false, gOn: false, birds: 0 });
      camLook(cam, V(0, 2, 120), V(-60, 2, 0), 40);
      return { ...G.dusk, fade: 0, exposure: 0, bloom: 0, grain: 0, vignette: 0, lift: [0, 0, 0] }; // black, but the end-card text still draws
    } },
];

// ------------------------------------------------------------------ shared shot bodies
function bellShot(W, t, k, cam, v) {
  const S = sea(W, t, A.day, { gOn: false });
  const I = S.island, T = I.tower; T.updateMatrixWorld(true);
  const ang = bellAngle(t);
  I.bells.forEach((b, i) => { const a = i === 1 ? ang : ang * 0.25 * Math.sin(t * 3 + i); b.group.rotation.x = a; b.clap.rotation.x = -a * 0.55 + Math.sin(t * 9) * 0.05 * Math.abs(a); });
  const pull = clamp(0.5 - 0.5 * Math.cos(PI * (t - BELL_T0) / BELL_DT)) * smooth(BELL_T0 - 0.5, BELL_T0, t) * (1 - smooth(BELL_T0 + 10 * BELL_DT, BELL_T0 + 10 * BELL_DT + 1, t));
  I.pullRope(1, pull);
  const end = I.ropeEnd(1).add(V(0, -pull * 0.35, 0));
  const pip = S.people.pip, pw = T.localToWorld(V(0, 0, 0.44));
  stand(S, pip, pw.x, pw.z, 0.5 + PI);
  pip.pose({ expr: 'happy', smile: 0.7, brow: 0.5, blink: blink(t), pitch: -0.25, lean: 0.1 + pull * 0.2, kneeL: 0.25 + pull * 0.5, kneeR: 0.25 + pull * 0.5, legL: -0.15 * pull, legR: -0.15 * pull, armL: [-2.2, 0.15], armR: [-2.0, 0.15], elbowL: 0.4, elbowR: 0.5, curl: 1 });
  grip2(pip, end.clone().add(V(0, 0.22, 0)), end.clone().add(V(0, 0.05, 0)), 'pip-rope');
  const crew = [['reyes', 1.45, 2.4], ['nell', 2.15, 2.6], ['tom', -1.45, 2.45], ['kofi', -2.25, 2.7]];
  crew.forEach(([id, x, z], i) => { const p = S.people[id], w = T.localToWorld(V(x, 0, z)); stand(S, p, w.x, w.z, 0.5 + PI); p.pose({ ...idle(t, i), expr: t > 162 ? 'awe' : 'neutral', pitch: -0.4, look: [0, 0.5] }); });
  if (v === 'wide') { const p = T.localToWorld(V(0.15, 1.5, 4.6)), c = T.localToWorld(V(0, 1.6, 0.5)); camLook(cam, p, c, 50); fitShadow(S, c, 6); return { ...G.day, focus: p.distanceTo(T.localToWorld(V(0, 1, 0.6))), aperture: 0.1, exposure: 1.1 }; }
  if (v === 'bells') { const p = T.localToWorld(V(0.9, 5.6, 1.3)), c = T.localToWorld(V(0, 8.4, 0)); camLook(cam, p.add(shake(t, 0.01, 4)), c, 46); fitShadow(S, c, 6); return { ...G.day, focus: p.distanceTo(c), aperture: 0.25, exposure: 1.15 }; }
  const d = faceCam(cam, pip, { dist: 1.3, side: 0.5, up: -0.15, fov: 36 }); fitShadow(S, headOf(pip), 3);
  return { ...G.day, focus: d, aperture: 0.6 };
}
// the night deck: the lantern, the crew around Pip, who sits on the hatch with his fist closed
function nightDeck(S, t, open) {
  const sh = S.marigold;
  S.lantern.group.visible = true; S.lantern.set(0.95 + 0.05 * Math.sin(t * 9)); S.lantern.group.position.copy(SL(sh, -2.6, 2.32, 0.7));
  S.key.intensity = 3.5; S.key.position.copy(SL(sh, -2.6, 2.9, 0.5));
  const pip = S.people.pip; onShip(sh, pip, -3.0, -0.2, PI * 0.25);
  pip.pose({ ...SIT(pip, 0.45), breath: breath(t), blink: blink(t), expr: open > 0.5 ? 'awe' : 'neutral', look: [0, -0.4], pitch: 0.35, armL: [-0.5, 0.15], elbowL: 0.9,
    armR: [-0.95, 0.05, PI * 0.95 * open], elbowR: 1.25 - 0.3 * open, wristR: -0.15, curlR: 1 - 0.85 * open });
  const spots = [['reyes', -1.9, -0.9, 0.3, 0], ['nell', -2.0, 0.7, -0.3, 1], ['tom', -3.6, 1.2, -0.25, 1], ['kofi', -4.1, -0.9, 0.5, 0]];
  spots.forEach(([id, x, z, yaw, sit], i) => {
    const p = S.people[id], tgt = SL(sh, -3.0, 0, -0.2), me = SL(sh, x, 0, z); onShip(sh, p, x, z, 0); p.group.rotateY(Math.atan2(tgt.x - me.x, tgt.z - me.z) - p.group.rotation.y + yaw * 0.2);
    p.pose({ ...(sit ? SIT(p, 0.45) : idle(t, i)), breath: breath(t, i), blink: blink(t, i * 1.3), look: [0, -0.3], pitch: 0.25, expr: open > 0.5 ? 'awe' : 'neutral' });
  });
  return pip;
}
function coinShot(W, t, k, cam, side, d0, d1) {
  const S = sea(W, t, A.night, { isleY: -15.5, birds: 0, lanterns: 1 });
  nightDeck(S, t, 1);
  const { pos, n } = coinInPalm(S, S.people.pip, side, 1);
  const up = V(0, 1, 0).applyQuaternion(S.marigold.group.quaternion);
  const p = pos.clone().addScaledVector(n, lerp(d0, d1, easeIO(k))).addScaledVector(V(0.3, 0, 0.2), 0.03);
  camLook(cam, p, pos, 30);
  return { ...G.lamp, focus: p.distanceTo(pos), aperture: 0.35, bloom: 0.8, thresh: 0.6, exposure: 1.4 };
}
// Crowe on the beach, a hundred years on: waving, smiling, a sack of gold in his left hand
function ghostCrowe(S, t, k = 1, extra = {}) {
  const c = S.people.crowe; stand(S, c, 1.0, 42.0, 0.05);
  const w = Math.sin(t * 5.5);
  c.pose({ breath: breath(t), blink: blink(t), expr: 'happy', smile: 0.85, lid: 0.35, look: [0, 0.02], armL: [-0.1, 0.12], elbowL: 0.3, curlL: 1,
    armR: [-0.2, 2.35 + 0.12 * w], elbowR: 0.55 + 0.35 * w, wristR: 0.1, curlR: 0.05, ...extra });
  const sk = S.sacks[0]; sk.scale.setScalar(1); sackIn(S, c, 0, sk);
  return c;
}

export const SHOTS = SHOTS_RAW;

// ------------------------------------------------------------------ titles: gold, ink and a clock
const GOLD = '#f4c25a', CREAM = '#fff4dc', INKC = '#2a1a0a', SEA = '#bff3ee';
const fadeIO = (t, a, b, f = 0.5) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
// the HUD: the time of day and how long until sunset
const CLOCK = [
  [41.2, 46.6, '6:02 AM', 'the tide goes out'],
  [85.6, 90.6, '7:15 AM', 'sunset in 11 hours 45 minutes'],
  [126.0, 131.0, '9:40 AM', 'sunset in 9 hours 20 minutes'],
  [171.4, 176.6, '12:00', 'noon'],
  [232.8, 237.6, '5:48 PM', 'sunset in 1 hour 13 minutes'],
  [256.9, 262.0, '7:01 PM', 'sunset'],
  [275.6, 280.4, 'that night', ''],
];
const NAMES = [
  [44.6, 47.6, 'Captain Isabel Reyes', 'of the Marigold'],
  [63.3, 66.1, 'Old Tom Bly', 'bosun · forty years at sea'],
  [74.6, 78.1, 'Captain Silas Crowe', 'of the Black Gull'],
  [104.0, 108.4, 'Nell', 'navigator'],
  [150.2, 153.8, 'Pip', 'cabin boy · twelve years old'],
  [180.0, 184.4, 'Kofi', 'the strongest man aboard'],
];
const VANE = [[116.4, 'Follow the turtle to the bells.'], [118.75, 'Ring them as the sea once rang for me.'], [121.6, 'Then wait for noon... and the shadow will show you the door.']];
export function overlay(t) {
  const L = [];
  for (const [a, b, time, sub] of CLOCK) {
    const o = fadeIO(t, a, b, 0.45); if (o <= 0) continue;
    L.push({ text: time, font: '64px "Pirata", serif', x: 0.06, y: 0.8, align: 'left', alpha: o, color: GOLD, spacing: '2px' });
    if (sub) L.push({ text: sub, font: '40px "Caveat", cursive', x: 0.062, y: 0.865, align: 'left', alpha: o * smooth(a + 0.3, a + 0.9, t), color: CREAM });
  }
  for (const [a, b, name, role] of NAMES) {
    const o = fadeIO(t, a, b, 0.4); if (o <= 0) continue;
    L.push({ text: name, font: '54px "Pirata", serif', x: 0.94, y: 0.8, align: 'right', alpha: o, color: GOLD, spacing: '1px' });
    L.push({ text: role, font: '36px "Caveat", cursive', x: 0.94, y: 0.86, align: 'right', alpha: o * smooth(a + 0.25, a + 0.8, t), color: CREAM });
  }
  // Vane's three lines, written on as they are read
  const vo = smooth(116.2, 116.6, t) * (1 - smooth(125.0, 125.5, t));
  if (vo > 0) VANE.forEach(([a, s], i) => { const o = smooth(a, a + 0.5, t) * vo; if (o > 0) L.push({ text: s, font: '50px "Caveat", cursive', x: 0.5, y: 0.73 + i * 0.075, alpha: o, color: CREAM }); });
  // the cold-open rule
  const ru = fadeIO(t, 26.6, 31.6, 0.6);
  if (ru > 0) L.push({ text: 'be off the island by sunset', font: '46px "Caveat", cursive', x: 0.5, y: 0.86, alpha: ru * 0.95, color: CREAM });
  // title
  const ti = fadeIO(t, 33.0, 40.3, 0.9);
  if (ti > 0) {
    L.push({ text: 'LOST LEGENDS  ·  EPISODE 004', font: '28px "Caveat", cursive', y: 0.3, alpha: ti * 0.9, color: CREAM, spacing: '3px' });
    L.push({ text: 'The Island', font: '150px "Pirata", serif', y: 0.46, alpha: ti, color: GOLD, spacing: '4px' });
    L.push({ text: 'that only appears at low tide', font: '62px "Caveat", cursive', y: 0.585, alpha: ti * smooth(34.0, 35.0, t), color: CREAM });
  }
  // 1827, 1927, 2027
  for (const [a, b, s] of [[296.6, 301.5, 'June, 1827'], [313.4, 315.25, '1827'], [315.35, 317.3, '1927'], [317.5, 322.6, 'next summer']]) {
    const o = fadeIO(t, a, b, 0.25); if (o > 0) L.push({ text: s, font: s.length < 6 ? '120px "Pirata", serif' : '64px "Pirata", serif', x: 0.06, y: s.length < 6 ? 0.84 : 0.82, align: 'left', alpha: o, color: GOLD, spacing: '3px' });
  }
  // end card
  const en = smooth(334.6, 335.6, t);
  if (en > 0) {
    L.push({ text: 'Be off the island', font: '110px "Pirata", serif', y: 0.44, alpha: en, color: GOLD, spacing: '3px' });
    L.push({ text: 'by sunset.', font: '70px "Caveat", cursive', y: 0.56, alpha: en * smooth(335.2, 336.2, t), color: CREAM });
    L.push({ text: 'LOST LEGENDS', font: '28px "Caveat", cursive', y: 0.68, alpha: en * smooth(336.0, 337.0, t) * 0.85, color: SEA, spacing: '6px' });
  }
  return L;
}

// ------------------------------------------------------------------ thumbnail frames (film/thumb4.html)
export function thumbShot(W, cam, v = 'beach') {
  const t = 120;
  const CREEPY = { brow: -0.45, browIn: -0.75, smile: 1, lid: 0.4, look: [0, 0.02], tilt: 0.12 };
  // ---- v2 thumbnails: background plates + big faces that thumb.js cuts out and outlines
  if (v === 'plateSink') { // sunset, the island going under, Crowe waving knee-deep on the beach
    const S = sea(W, 256, A.sunset, { isleY: -1.25, birds: 0, palmWind: 0.6 });
    const c = ghostCrowe(S, 1.0, 1, CREEPY); c.group.position.y = Math.min(c.group.position.y, -0.62); c.group.updateMatrixWorld(true); sackIn(S, c, 0, S.sacks[0]);
    const p = V(3.0, 0.95, 51.0), q = V(-0.6, 1.05, 42.0);
    camLook(cam, p, q, 29); sunGlow(S, cam, 0.6); fitShadow(S, V(1, 0, 42), 8);
    return { ...G.sunset, focus: p.distanceTo(q), aperture: 0.05, grain: 0, sat: 1.35, contrast: 1.12, set: 'sea' };
  }
  if (v === 'plateWho') { // bright noon, an empty beach, one man waving with a sack of gold
    const S = sea(W, t, A.day, { gOn: false, birds: 0.3 });
    ghostCrowe(S, 1.0, 1, CREEPY);
    const p = V(2.6, 1.3, 47.8), q = V(0.2, 1.3, 42.0);
    camLook(cam, p, q, 38); fitShadow(S, V(1, 0, 42), 6);
    return { ...G.day, focus: p.distanceTo(q), aperture: 0.05, grain: 0, sat: 1.4, exposure: 0.9, set: 'sea' };
  }
  if (v === 'faceReyes' || v === 'facePip') { // a big frightened face, rendered on its own for the cutout
    const S = sea(W, t, A.golden, { gOn: false, birds: 0 });
    const r = S.people[v === 'faceReyes' ? 'reyes' : 'pip']; stand(S, r, 0, 52, 0);
    r.pose({ expr: 'scared', brow: 1, browIn: 0.95, lid: -0.6, open: 0.8, smile: -0.7, look: [0.75, 0.05], yaw: 0.35, tilt: -0.08, armL: [-0.1, 0.1], armR: [-0.1, 0.1] });
    const d = faceCam(cam, r, { dist: v === 'faceReyes' ? 1.6 : 1.25, side: -0.35, up: -0.05, fov: 34, aim: [0, v === 'faceReyes' ? -0.06 : -0.12, 0] });
    return { ...G.golden, focus: d, aperture: 0, grain: 0, vignette: 0, sat: 1.3, exposure: 1.1, set: 'sea', cut: r.group };
  }
  if (v === 'gold') {
    const Vt = vault(W, t, {});
    const r = Vt.people.pip; place(r, 0.2, 0, 0.4, faceTo(0.2, 0.4, -1.6, -0.9) - 0.25);
    r.pose({ expr: 'awe', smile: 0.7, brow: 1, open: 0.6, look: [0.35, 0.05], yaw: 0.2, pitch: 0.05, armL: [-0.3, 0.5], armR: [-0.3, 0.5], elbowL: 0.9, elbowR: 0.9 });
    const p = V(-1.15, 1.05, -0.75); camLook(cam, p, V(0.55, 0.92, 0.75), 44);
    return { ...G.vault, focus: p.distanceTo(headOf(r)), aperture: 0.25, bloom: 0.9, grain: 0.01 };
  }
  const S = sea(W, t, A.day, { gOn: false });
  const c = ghostCrowe(S, 1.0, 1);
  const r = S.people.reyes; stand(S, r, -1.6, 44.6, faceTo(-1.6, 44.6, -2.4, 47.6) - 0.45);
  r.pose({ expr: 'scared', brow: 1, browIn: 0.9, lid: -0.4, open: 0.4, look: [-0.7, 0], yaw: -0.45, armL: [-0.2, 0.15], armR: [-0.3, 0.2], elbowR: 0.6 });
  const p = V(-2.4, 1.55, 47.6), q = V(0.2, 1.25, 42.0);
  camLook(cam, p, q, 36); fitShadow(S, q, 6);
  return { ...G.day, focus: p.distanceTo(headOf(r)), aperture: 0.2, bloom: 0.35, grain: 0.01, sat: 1.3 };
}
