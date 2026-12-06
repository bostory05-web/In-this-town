// LOST LEGENDS — Episode 006: What If You Found a Lighthouse Still Lit… With No One Inside?
// The edit: every shot with its timing, camera, action and grade. Shot times are tied to the line
// timings in timing.js (audio/ep6_timing.py), so the picture follows the voices exactly.
//
// Told in the second person ("you" are seventeen, a hand on the supply boat Kittiwake). Three
// speaking characters only (Captain Reid, Joseph the relief keeper, old Donald), each on screen with
// lip movement when they speak. Cold open on the beam; no title card.
//
// No-z-fight rules kept here: held things are held (lantern bail in the fist, the horn at the lips, the
// gate leaf by the hand) with IK and the gap reported to window.QAC; people stand on rockHeight() or on
// a step top; nothing is placed flush on anything.
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, fbm1 } from '../util.js';
import { buildRockWorld, buildInside, fitShadow, SPIRAL_X, BOAT_S, QUAY } from './sets.js';
import { TOWER, TOP, LAMP_Y, GALLERY_Y, LROOM, stairPoint, STAIR_TOP, LANDING, GATE, COTTAGE, FLAG, rockHeight, YARD } from './rock.js';
import { KITCHEN, SPIRAL, setDrown } from './props.js';
import { DURATION as DUR, T, LIPS } from './timing.js';

export const DURATION = DUR;
export const NEAR = { rock: 0.05, inside: 0.02 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const E = (k) => ease(clamp(k));
export async function buildWorld() { return { rock: buildRockWorld(), inside: buildInside() }; }
const S_ = (id, o = 0) => T[id][0] + o;            // a line's start
const END = (id, o = 0) => T[id][0] + T[id][1] + o;  // a line's end

// ------------------------------------------------------------------ helpers
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return pos.distanceTo(target);
}
const shake = (t, a, sp = 1) => V(fbm1(t * 0.9 * sp) * a, fbm1(t * 0.8 * sp + 31) * a * 0.7, fbm1(t * 0.7 * sp + 77) * a);
function headOf(p) { p.group.updateMatrixWorld(true); return p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * p.h, 0)); }
function fwdOf(p) { const f = V(0, 0, 1).applyQuaternion(p.group.quaternion); f.y = 0; return f.normalize(); }
function faceCam(cam, p, { dist = 1, side = 0.2, up = 0.02, fov = 30, aim = [0, 0, 0] } = {}) {
  const head = headOf(p), fwd = fwdOf(p), left = V(fwd.z, 0, -fwd.x);
  const cp = head.clone().addScaledVector(fwd, dist).addScaledVector(left, side).add(V(0, up, 0));
  return camLook(cam, cp, head.clone().add(V(...aim)), fov);
}
const blink = (t, ph = 0) => { const x = (t + ph) % 4.1; return x < 0.12 ? Math.sin((x / 0.12) * PI) : 0; };
const breath = (t, ph = 0) => Math.sin(t * 1.6 + ph);
const QA = (who, gap) => { if (typeof window !== 'undefined' && window.QAC) window.QAC.push({ who, gap }); return gap; };
function lip(id, t, s = 0.85) {
  const L = LIPS[id]; if (!L) return 0;
  const f = (t - L.at) * 24; if (f < 0 || f >= L.env.length - 1) return 0;
  const i = Math.floor(f), k = f - i; return s * (L.env[i] * (1 - k) + L.env[i + 1] * k);
}
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function place(p, x, y, z, yaw) { p.group.visible = true; p.group.position.set(x, y, z); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)); }
function onRock(p, x, z, yaw, dy = 0) { place(p, x, rockHeight(x, z) + dy, z, yaw); }
function carry(p, l, i, at = null, k = 1, t = 0) {
  p.group.updateMatrixWorld(true);
  const s = i === 1 ? 1 : -1;
  const target = at || p.group.localToWorld(V(s * 0.34, 0.8, 0.2));
  QA(`${p.id}-lantern`, p.reach(i, target));
  const h = p.handPoint(i, 'hold');
  l.group.position.copy(h).sub(l.grip); l.group.rotation.set(0, 0, 0);
  l.pivot.rotation.set(0.05 * Math.sin(t * 2.1 + i), 0, 0.06 * Math.sin(t * 1.7 + s));
  l.set(k);
  return h;
}
const idle = (t, i = 0, o = {}) => ({ breath: breath(t, i), blink: blink(t, i * 1.3), armL: [-0.06, 0.06], armR: [-0.06, 0.06], elbowL: 0.25, elbowR: 0.25, ...o });
// the lamp turns once every 12 s (a flash every 6 s from anywhere)
const LAMP_RATE = (2 * PI) / 12;
const lampAng = (t) => t * LAMP_RATE + 0.4;

// ------------------------------------------------------------------ light
const A = {
  grey: { zenith: [0.2, 0.23, 0.28], horizon: [0.42, 0.45, 0.49], fog: [0.38, 0.41, 0.45], fogDensity: 0.0042,
    sunDir: [-0.55, 0.42, 0.6], sunColor: [0.45, 0.45, 0.46], sunSize: 3, cloud: [0.4, 0.42, 0.46], cloudCover: 0.85, horizonFog: 0.22,
    amp: 0.75, foam: 0.55, light: [0.85, 0.88, 0.94], lightIntensity: 1.5, sky: [0.58, 0.63, 0.7], ground: [0.26, 0.26, 0.27], hemi: 1.0, deep: [0.01, 0.028, 0.038], sss: [0.02, 0.07, 0.08] },
  dusk: { zenith: [0.06, 0.07, 0.13], horizon: [0.75, 0.38, 0.22], fog: [0.3, 0.2, 0.2], fogDensity: 0.0035,
    sunDir: [-0.85, 0.04, 0.5], sunColor: [1.6, 0.6, 0.28], sunSize: 1.4, cloud: [0.32, 0.2, 0.2], cloudCover: 0.6, horizonFog: 0.14,
    amp: 0.85, foam: 0.6, light: [1.0, 0.55, 0.32], lightIntensity: 1.1, sky: [0.3, 0.32, 0.5], ground: [0.12, 0.09, 0.08], hemi: 0.6, deep: [0.006, 0.016, 0.03], sss: [0.02, 0.05, 0.06] },
  night: { zenith: [0.004, 0.008, 0.02], horizon: [0.022, 0.035, 0.05], fog: [0.02, 0.03, 0.045], fogDensity: 0.0035,
    sunDir: [0.3, 0.45, -0.8], sunColor: [0.4, 0.5, 0.7], sunSize: 2.5, cloud: [0.035, 0.045, 0.06], cloudCover: 0.65, horizonFog: 0.2,
    amp: 1.05, foam: 0.7, light: [0.35, 0.45, 0.72], lightIntensity: 0.4, sky: [0.12, 0.18, 0.3], ground: [0.02, 0.02, 0.03], hemi: 0.32, deep: [0.002, 0.006, 0.012], sss: [0.0, 0.015, 0.02] },
  storm: { zenith: [0.006, 0.01, 0.02], horizon: [0.03, 0.04, 0.055], fog: [0.03, 0.04, 0.055], fogDensity: 0.009,
    sunDir: [0.3, 0.5, -0.8], sunColor: [0.1, 0.12, 0.16], sunSize: 0, cloud: [0.04, 0.05, 0.06], cloudCover: 0.9, horizonFog: 0.3,
    amp: 1.7, foam: 1, light: [0.35, 0.45, 0.7], lightIntensity: 0.35, sky: [0.2, 0.25, 0.4], ground: [0.02, 0.02, 0.03], hemi: 0.3, deep: [0.004, 0.012, 0.02], sss: [0.01, 0.05, 0.06] },
  dawn: { zenith: [0.16, 0.22, 0.38], horizon: [1.0, 0.66, 0.52], fog: [0.7, 0.6, 0.6], fogDensity: 0.0025,
    sunDir: [0.9, 0.06, 0.4], sunColor: [2.4, 1.4, 0.8], sunSize: 1.4, cloud: [0.95, 0.72, 0.68], cloudCover: 0.3, horizonFog: 0.16,
    amp: 0.15, foam: 0.1, light: [1.3, 0.92, 0.7], lightIntensity: 1.9, sky: [0.55, 0.6, 0.8], ground: [0.45, 0.4, 0.4], hemi: 0.95, deep: [0.004, 0.02, 0.04], sss: [0.02, 0.07, 0.09] },
  photo: { zenith: [0.3, 0.42, 0.6], horizon: [0.8, 0.8, 0.78], fog: [0.7, 0.72, 0.74], fogDensity: 0.002,
    sunDir: [0.3, 0.7, 0.6], sunColor: [1.6, 1.5, 1.3], sunSize: 1.5, cloud: [0.9, 0.9, 0.9], cloudCover: 0.3, horizonFog: 0.1,
    amp: 0.2, foam: 0.1, light: [1.3, 1.25, 1.15], lightIntensity: 2.4, sky: [0.6, 0.65, 0.75], ground: [0.4, 0.38, 0.34], hemi: 1.0, deep: [0.01, 0.03, 0.05], sss: [0.02, 0.08, 0.09] },
  harbour: { zenith: [0.004, 0.008, 0.02], horizon: [0.02, 0.03, 0.045], fog: [0.015, 0.022, 0.032], fogDensity: 0.0007,
    sunDir: [0.3, 0.45, -0.8], sunColor: [0.4, 0.5, 0.7], sunSize: 2.5, cloud: [0.03, 0.04, 0.05], cloudCover: 0.55, horizonFog: 0.12,
    amp: 0.35, foam: 0.2, light: [0.3, 0.4, 0.65], lightIntensity: 0.3, sky: [0.12, 0.18, 0.3], ground: [0.02, 0.02, 0.03], hemi: 0.3, deep: [0.002, 0.006, 0.012], sss: [0.0, 0.015, 0.02] },
};
const mixAtmo = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : typeof x === 'number' ? lerp(x, y, k) : x; } return o; };
const G = {
  grey: { tint: [0.97, 0.99, 1.03], sat: 0.9, contrast: 1.1, vignette: 0.45, bloom: 0.35, thresh: 0.9, grain: 0.035, exposure: 1.05 },
  dusk: { tint: [1.04, 0.98, 0.95], sat: 1.08, contrast: 1.08, vignette: 0.45, bloom: 0.45, thresh: 0.8, grain: 0.035, exposure: 1.1 },
  night: { tint: [0.9, 0.98, 1.08], sat: 1.05, contrast: 1.12, vignette: 0.55, bloom: 0.65, thresh: 0.55, grain: 0.04, exposure: 1.5 },
  lamp: { tint: [1.04, 0.98, 0.92], sat: 1.0, contrast: 1.14, vignette: 0.6, bloom: 0.55, thresh: 0.7, grain: 0.04, exposure: 1.3 },
  room: { tint: [1.0, 0.98, 0.96], sat: 0.95, contrast: 1.1, vignette: 0.55, bloom: 0.4, thresh: 0.85, grain: 0.04, exposure: 1.3 },
  dawn: { tint: [1.05, 0.99, 0.95], sat: 1.1, contrast: 1.06, vignette: 0.4, bloom: 0.45, thresh: 0.85, grain: 0.03, exposure: 1.0 },
  photo: { tint: [1, 1, 1], sat: 0.0, sepia: 1.0, contrast: 1.2, vignette: 0.85, bloom: 0.3, thresh: 0.9, grain: 0.09, exposure: 1.05 },
};

// ------------------------------------------------------------------ the rock world, every frame
const PARK = V(0, -80, 0);
function rock(W, t, atmo, o = {}) {
  const S = W.rock, U = S.U;
  const { lamp = 0, flick = 0, near = false, beast = 0, rain = 0, boat = null, ang = lampAng(t) } = o;
  S.atmosphere(atmo); U.uTime.value = t; U.uFlash.value = 0; U.uRipple.value.set(0, 0, 0, 0);
  S.rock.setLamp(lamp, ang, flick, near); S.rock.halo.scale.setScalar(o.halo ?? (near ? 1.2 : 5));
  U.uLamp.value[0].set(TOWER.x, LAMP_Y, TOWER.z, lamp * (1 - flick) * 1.2); U.uLamp.value[1].set(0, 0, 0, 0);
  U.uLampColor.value.setRGB(1.0, 0.8, 0.5);
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uHull.value[0].set(0, 0, 0, 0); U.uHull.value[1].set(0, 0, 0, 0);
  U.uBeast.value.set(0, 0, 0, 0); S.beast.visible = false;
  for (const p of Object.values(S.people)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  for (const p of Object.values(S.ghosts)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  S.lantern.group.position.copy(PARK); S.lantern.set(0);
  S.horn.position.copy(PARK); S.blankets.forEach((b) => b.position.copy(PARK));
  S.key.intensity = 0; S.warm.intensity = 0;
  S.rock.gate.forEach((g) => { g.hinge.rotation.y = 0; }); S.rock.door.rotation.y = 0;
  S.rock.winMats.forEach((m) => m.color.setRGB(0.03, 0.035, 0.04));
  if (boat) floatBoat(S, t, boat); else S.boat.group.visible = false;
  S.updateRain(S.__cam || { position: V(0, 0, 0) }, t, rain);
  return S;
}
function floatBoat(S, t, { x, z, h, amp = 1, sail = true }) {
  const B = S.boat, U = S.U, a = U.uAmp.value * amp;
  B.group.visible = true;
  const bob = 0.25 * a * Math.sin(t * 0.9) + 0.12 * a * Math.sin(t * 1.7 + 1);
  B.group.position.set(x, -0.55 + bob, z);
  B.group.rotation.set(0.05 * a * Math.sin(t * 0.8), h, 0.035 * a * Math.sin(t * 0.63 + 0.5), 'YZX');
  B.group.updateMatrixWorld(true);
  B.sails.forEach((s) => { s.mesh.visible = sail; });
  B.update(t, 0.9, 0.6);
  B.lanterns.forEach((l, k) => l.set(0));
}
// a point on the Kittiwake's deck (local x along, z across; deck height), and a person standing there
const DL = (S, x, z, dy = 0) => S.boat.group.localToWorld(V(x, S.boat.deckY + dy, z));
function onBoat(S, p, x, z, yaw) { p.group.visible = true; p.group.position.copy(DL(S, x, z)); p.group.quaternion.setFromEuler(new THREE.Euler(0, S.boat.group.rotation.y + yaw, 0)); }
// where the Kittiwake lies off the landing (broadside, bow to the west)
const OFF = { x: LANDING.x + 6, z: LANDING.z + 17, h: PI };
const follow = (S, cam) => { S.sky.position.copy(cam.position); const g = 700 / 320; S.ocean.position.set(Math.round(cam.position.x / g) * g, 0, Math.round(cam.position.z / g) * g); };
// the lantern room
const GF = GALLERY_Y + 0.006;                      // its floor
const LR = (a, r) => V(TOWER.x + Math.cos(a) * r, GF, TOWER.z + Math.sin(a) * r);
const GHOST_A = [0.6, 3.9, 4.9];                    // donald, thomas, james: where they stand round the lamp (the hatch is at 2.84)
const JOE_A = 2.0;                                  // Joseph, pressed against the wall by the hatch
function keepersAtLamp(S, t, { turn = 0, look = 0 } = {}) {
  ['donald', 'thomas', 'james'].forEach((id, i) => {
    const p = S.ghosts[id], a = GHOST_A[i], q = LR(a, 1.5);
    let yaw = Math.atan2(Math.cos(a), Math.sin(a));
    if (i === 0 && turn) { // the oldest turns round to Joseph (the shorter way)
      const j = LR(JOE_A, 2.0); let to = Math.atan2(j.x - q.x, j.z - q.z), d = to - yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * turn;
    }
    place(p, q.x, q.y, q.z, yaw);
    p.pose({ ...idle(t * 0.4, i * 2), expr: 'neutral', lid: 0.35, curl: 0.5, pitch: 0.12 });
    p.lookEyes(0, -0.1);
  });
}

// ------------------------------------------------------------------ inside, every frame
function inside(W, t, mode = 'day', o = {}) {
  const S = W.inside, K = S.k; S.__mode = mode;
  for (const p of Object.values(S.people)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  S.lantern.group.position.copy(PARK); S.lantern.set(0);
  K.setLamp(mode === 'night' || mode === 'dusk' ? 1 : 0);
  K.clock.userData.pend.rotation.z = 0; K.door.rotation.y = 0;
  K.log.userData.setKept(!!o.kept);
  S.stairFill.intensity = 0; S.hatchGlow.intensity = 0; S.beam.intensity = 0;
  if (mode === 'day') { S.win.intensity = 1.25; S.win.color.setRGB(0.8, 0.85, 0.95); S.hemi.intensity = 0.55; K.outside.material.color.setRGB(0.55, 0.6, 0.68); }
  if (mode === 'dawn') { S.win.intensity = 1.6; S.win.color.setRGB(1.0, 0.8, 0.62); S.hemi.intensity = 0.55; K.outside.material.color.setRGB(1.0, 0.75, 0.6); }
  if (mode === 'dusk') { S.win.intensity = 0.4; S.win.color.setRGB(1.0, 0.55, 0.35); S.hemi.intensity = 0.2; K.outside.material.color.setRGB(0.45, 0.22, 0.16); }
  if (mode === 'night') {
    S.win.intensity = 0.05; S.hemi.intensity = 0.1; K.outside.material.color.setRGB(0.012, 0.018, 0.03);
    // the beam passes the window once a turn (12 s): a bright sweep across the room
    if (o.beam) {
      const ph = ((lampAng(t) / (2 * PI)) % 1 + 1) % 1, a = (ph - 0.5) * 2 * PI, k = Math.exp(-Math.pow(a / 0.35, 2));
      S.beam.intensity = 70 * k * o.beam; S.beam.target.position.set(1.05 + Math.sin(a) * 6, 1.0, -1.0);
      K.outside.material.color.setRGB(0.012 + 1.2 * k * o.beam, 0.018 + 1.0 * k * o.beam, 0.03 + 0.7 * k * o.beam);
    }
  }
  if (mode === 'stair') { S.stairFill.intensity = 1.4; S.hemi.intensity = 0.06; S.win.intensity = 0; S.hatchGlow.intensity = o.hatch ?? 4; S.sp.hatchLight.material.color.setRGB(1.0, 0.8, 0.5).multiplyScalar(o.hatch ? 1.6 : 0); }
  return S;
}
// a person in the kitchen / on the stair
function inK(p, x, z, yaw, y = 0) { place(p, x, y, z, yaw); }
function onSpiral(p, n, { up = true, lift = 0 } = {}) { // stand on step n (fractional), facing up the stair
  const S = SPIRAL, a = n / S.perTurn * 2 * PI, y = S.rise * (Math.floor(n) + 1) * 1 + (n % 1) * S.rise;
  const r = S.r - 0.62, x = SPIRAL_X + Math.cos(a) * r, z = Math.sin(a) * r;
  // walking up: the stair turns with +a, i.e. the tangent (-sin a, cos a)
  const yaw = Math.atan2(-Math.sin(a), Math.cos(a)) * (up ? 1 : 1) + (up ? 0 : PI);
  place(p, x, y + lift, z, yaw); return { x, y, z, a };
}

// ===================================================================== the shots
const sh = (t0, t1, set, name, run) => ({ t0, t1, set, name, run });
const SHOTS_RAW = [];
const add = (...a) => SHOTS_RAW.push(sh(...a));

// ---- 1. cold open: the beam sweeps over us; the lighthouse on its rock at night, the keepers gone
add(0, S_('c1b'), 'rock', 'open: the beam', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, rain: 0.5, ang: 2.15 + t * LAMP_RATE * 1.2 });
  const p = V(lerp(-95, -78, E(k)), 9 + 1.2 * Math.sin(t * 0.7), lerp(120, 98, E(k)));
  camLook(cam, p.add(shake(t, 0.25)), V(TOWER.x, 26, TOWER.z), 34);
  S.__cam = cam; fitShadow(S, V(0, 20, 0), 40);
  const flash = Math.exp(-Math.pow((t - 1.9) / 0.35, 2));
  return { ...G.night, flash: flash * 0.5, fade: 1 - smooth(0, 0.5, t) };
});
// ---- 2. "The door was shut."
add(S_('c1b'), S_('c1b', 1.75), 'rock', 'the door, shut', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const d = V(COTTAGE.x - 0.0, TOP + 1.2, COTTAGE.z - COTTAGE.d / 2);
  camLook(cam, V(d.x + lerp(1.6, 1.3, k), TOP + 1.25, d.z - lerp(3.4, 2.9, k)), d, 40);
  fitShadow(S, d, 8); return { ...G.grey };
});
// ---- 3. "The table was set. Their dinner was still on the plates."
add(S_('c1b', 1.75), S_('c1c'), 'inside', 'the table, set', (W, t, k, cam) => {
  inside(W, t, 'day');
  camLook(cam, V(lerp(-1.4, 0.6, E(k)), 1.25, 1.3), V(lerp(-0.7, 0.2, E(k)), 0.8, 0.3), 42);
  return { ...G.room };
});
// ---- 4. "And every single night since... the light had still come on."
add(S_('c1c'), S_('c1d'), 'rock', 'the light comes on', (W, t, k, cam) => {
  const t0 = S_('c1c'), on = smooth(t0 + 1.6, t0 + 2.3, t) * (1 - 0.6 * Math.exp(-Math.pow((t - t0 - 1.75) / 0.08, 2)));
  const S = rock(W, t, mixAtmo(A.dusk, A.night, 0.55), { lamp: on, ang: 1.0 + (t - t0) * LAMP_RATE * on });
  const back = E((t - t0 - 2.0) / 3);
  camLook(cam, V(TOWER.x + lerp(7, 26, back), GF + lerp(1.0, 4, back), TOWER.z + lerp(9, 34, back)), V(TOWER.x, GF + 1.6 - 3 * back, TOWER.z), lerp(30, 38, back));
  S.__cam = cam; return { ...G.night, exposure: 1.3 };
});
// ---- 5. "This is your story." You, on the deck of the Kittiwake
add(S_('c1d'), S_('c2a'), 'rock', 'you', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, { boat: { x: 40, z: 150, h: PI * 0.62 } });
  const y = S.people.you; onBoat(S, y, 4.5, 2.6, -1.2);
  y.pose({ ...idle(t), expr: 'determined', lid: 0.25, pitch: -0.05 }); y.lookEyes(0.15, 0.05);
  faceCam(cam, y, { dist: 1.1, side: 0.3, fov: 30, aim: [0, -0.04, 0] }); cam.position.add(shake(t, 0.03));
  fitShadow(S, headOf(y), 5); S.__cam = cam; return { ...G.grey };
});

// ---- 6. "December, nineteen hundred..." the Kittiwake in a heavy grey sea, the rock far ahead
const BOAT_RUN = (t) => ({ x: 60 - (t - S_('c2a')) * 1.2, z: 260 - (t - S_('c2a')) * 3.4, h: PI * 0.6 });
add(S_('c2a'), S_('c2a', 5.2), 'rock', 'the Kittiwake', (W, t, k, cam) => {
  const b = BOAT_RUN(t), S = rock(W, t, A.grey, { boat: b });
  ['reid', 'you', 'joseph'].forEach((id, i) => { const p = S.people[id]; onBoat(S, p, [8.5, 3, -1][i], [0, 2.5, -2.4][i], [-1.57, -1.2, 1.4][i]); p.pose(idle(t, i)); });
  camLook(cam, V(b.x + lerp(28, 20, k), lerp(4, 6, k), b.z + 24), V(b.x - 6, 4, b.z - 20), 36);
  S.__cam = cam; fitShadow(S, V(b.x, 2, b.z), 14); return { ...G.grey };
});
add(S_('c2a', 5.2), S_('c2b'), 'rock', 'you at the rail', (W, t, k, cam) => {
  const b = BOAT_RUN(t), S = rock(W, t, A.grey, { boat: b });
  const y = S.people.you; onBoat(S, y, 3, 2.5, -1.2); y.pose({ ...idle(t), expr: 'neutral', lid: 0.2, armL: [-0.5, 0.1], armR: [-0.5, -0.05], elbowL: 0.9, elbowR: 0.9 }); y.lookEyes(0.1, 0.1);
  const h = headOf(y);
  camLook(cam, h.clone().add(V(-1.6, 0.05, 2.6)).add(shake(t, 0.04)), h.clone().add(V(0.6, -0.15, -1.5)), 40);
  S.__cam = cam; fitShadow(S, h, 6); return { ...G.grey };
});
// ---- 7. "Three keepers live out there. Thomas. James. And old Donald..." a photograph
add(S_('c2b'), S_('c2c'), 'rock', 'the photograph', (W, t, k, cam) => {
  const S = rock(W, t, A.photo, {});
  const cx = COTTAGE.x, cz = COTTAGE.z - COTTAGE.d / 2 - 1.4;
  [['thomas', 1.0], ['james', -0.05], ['donald', -1.1]].forEach(([id, dx], i) => {
    const p = S.people[id]; place(p, cx + dx, TOP, cz, PI);
    p.pose({ expr: 'neutral', lid: 0.15, armL: [0, 0.05], armR: [0, 0.05], elbowL: 0.1, elbowR: 0.1, curl: 0.6, pitch: -0.02 });
  });
  const focusX = [cx + 1.0, cx - 0.05, cx - 1.1], tt = t - S_('c2b'), w = tt < 2.4 ? 0 : tt < 3.7 ? 1 : 2;
  const fx = lerp(cx - 0.2, focusX[w], smooth(0, 1, k * 3)), zoom = smooth(1.5, 6.5, tt);
  camLook(cam, V(lerp(cx, fx, zoom), TOP + 1.45, cz - lerp(6, 2.6, zoom)), V(lerp(cx, fx, zoom), TOP + lerp(1.2, 1.55, zoom), cz), 32);
  fitShadow(S, V(cx, TOP + 1, cz), 8); S.__cam = cam;
  return { ...G.photo };
});
// ---- 8. "...every night, from the harbour, you've watched the light..."
add(S_('c2c'), S_('c2c', 5.6), 'rock', 'the harbour', (W, t, k, cam) => {
  const S = rock(W, t, A.harbour, { lamp: 1, halo: 70 });
  const y = S.people.you; place(y, QUAY.x - 0.6, 1.6, QUAY.z + 1.6, PI); y.pose({ ...idle(t), armL: [0, 0.05], armR: [0, 0.05], pitch: -0.05 });
  camLook(cam, V(QUAY.x + lerp(1.6, 1.0, k), 2.8, QUAY.z + lerp(8, 6.5, k)), V(QUAY.x - 4, 4, QUAY.z - 200), 34);
  S.__cam = cam; fitShadow(S, V(QUAY.x, 2, QUAY.z + 3), 10);
  return { ...G.night, exposure: 1.6 };
});
add(S_('c2c', 5.6), S_('c2d'), 'rock', 'you watch the light', (W, t, k, cam) => {
  const S = rock(W, t, A.harbour, { lamp: 1, halo: 70 });
  const y = S.people.you; place(y, QUAY.x - 0.6, 1.6, QUAY.z + 1.6, PI); y.pose({ ...idle(t), expr: 'neutral', lid: 0.2, smile: 0.15, pitch: -0.03 }); y.lookEyes(0, 0.05);
  faceCam(cam, y, { dist: 1.0, side: -0.35, fov: 32, aim: [0, -0.03, 0] });
  S.warm.position.copy(headOf(y)).add(V(2.2, 1.5, 3.5)); S.warm.intensity = 2.0;
  S.__cam = cam; return { ...G.night, exposure: 1.5 };
});
// ---- 9. "But when the Kittiwake comes round the rock... there's no flag on the pole. Nobody on the landing."
const ROUND = (t) => { const k = clamp((t - S_('c2d')) / 9); return { x: lerp(OFF.x + 50, OFF.x, E(k)), z: lerp(OFF.z + 40, OFF.z, E(k)), h: lerp(PI * 0.8, PI, E(k)) }; };
add(S_('c2d'), S_('c2d', 3.2), 'rock', 'round the rock', (W, t, k, cam) => {
  const b = ROUND(t), S = rock(W, t, A.grey, { boat: b });
  const bow = DL(S, 9, 0, 2.2);
  camLook(cam, bow.add(shake(t, 0.06)), V(0, 14, 0), 42);
  S.__cam = cam; fitShadow(S, V(10, 10, 15), 30); return { ...G.grey };
});
add(S_('c2d', 3.2), S_('c2d', 5.0), 'rock', 'no flag', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  camLook(cam, V(FLAG.x - 7, TOP + 3.6, FLAG.z + 8), V(FLAG.x, TOP + lerp(3.6, 4.6, k), FLAG.z), 42);
  S.__cam = cam; fitShadow(S, V(FLAG.x, TOP + 3, FLAG.z), 10); return { ...G.grey };
});
add(S_('c2d', 5.0), S_('c2d', 7.1), 'rock', 'nobody on the landing', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const pier = S.rock.pier, c = pier.localToWorld(V(0, 2.4, 1.5));
  camLook(cam, pier.localToWorld(V(lerp(9, 8, k), 6, 14)), c, 38);
  S.__cam = cam; fitShadow(S, c, 14); return { ...G.grey };
});
add(S_('c2d', 7.1), S_('c2e'), 'rock', 'the horn', (W, t, k, cam) => {
  const b = ROUND(t), S = rock(W, t, A.grey, { boat: b });
  const r = S.people.reid; onBoat(S, r, -4, 0.5, PI * 0.5);
  r.pose({ ...idle(t), expr: 'determined', lid: 0.2, pitch: -0.1 });
  const h = headOf(r), f = fwdOf(r), m = h.clone().add(V(0, -0.12 * r.h, 0)).addScaledVector(f, 0.1);
  S.horn.position.copy(m); S.horn.quaternion.setFromUnitVectors(V(0, 0, 1), f.clone().add(V(0, 0.12, 0)).normalize());
  const g1 = S.horn.localToWorld(V(0.03, -0.02, 0.12)), g2 = S.horn.localToWorld(V(-0.04, -0.03, 0.32));
  QA('reid-horn-0', r.reach(1, g1)); QA('reid-horn-1', r.reach(0, g2));
  { const l = V(f.z, 0, -f.x); camLook(cam, h.clone().addScaledVector(f, 1.5).addScaledVector(l, 1.7).add(V(0, -0.1, 0)), h.clone().addScaledVector(f, 0.3).add(V(0, -0.12, 0)), 38); }
  S.__cam = cam; fitShadow(S, h, 6); return { ...G.grey };
});
// ---- 10. "Nothing."
add(S_('c2e'), S_('x_reid1', -0.3), 'rock', 'nothing', (W, t, k, cam) => {
  const b = ROUND(t), S = rock(W, t, A.grey, { boat: b });
  camLook(cam, V(lerp(60, 57, k), 9, lerp(70, 66, k)), V(0, 22, 0), 34);
  S.__cam = cam; fitShadow(S, V(0, 15, 0), 30); return { ...G.grey, sat: 0.8 };
});
// ---- 11. Reid: "Three men on that rock..."
add(S_('x_reid1', -0.3), S_('x_joseph1', -0.2), 'rock', 'Reid', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, { boat: OFF });
  const r = S.people.reid, j = S.people.joseph, y = S.people.you;
  onBoat(S, r, -4, 0.5, PI * 0.5); r.pose({ ...idle(t), expr: 'worried', lid: 0.1, open: lip('x_reid1', t), pitch: -0.08 }); r.lookEyes(0, 0.15);
  onBoat(S, j, -2.2, 1.6, PI * 0.15); j.pose(idle(t, 1)); onBoat(S, y, -2.8, 2.4, PI * 0.3); y.pose(idle(t, 2));
  faceCam(cam, r, { dist: 1.25, side: 0.45, fov: 30, aim: [0, -0.06, 0] });
  S.__cam = cam; fitShadow(S, headOf(r), 5); return { ...G.grey };
});
// ---- 12. Joseph: "I'll go up, Captain. Lad, you're with me."
add(S_('x_joseph1', -0.2), S_('c3a'), 'rock', 'Joseph', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, { boat: OFF });
  const j = S.people.joseph, y = S.people.you, t0 = S_('x_joseph1');
  onBoat(S, j, -2.2, 1.6, PI * 0.15 + 0.9 * smooth(t0 + 1.1, t0 + 1.6, t));
  j.pose({ ...idle(t, 1), expr: 'determined', lid: 0.15, open: lip('x_joseph1', t) }); j.lookEyes(smooth(t0 + 1.1, t0 + 1.5, t) * 0.4, 0);
  onBoat(S, y, -2.8, 2.4, PI * 0.3); y.pose(idle(t, 2));
  faceCam(cam, j, { dist: 1.2, side: -0.4, fov: 30, aim: [0, -0.05, 0] });
  S.__cam = cam; fitShadow(S, headOf(j), 5); return { ...G.grey };
});

// ---- 13. "...A hundred and sixty steps, cut into the cliff." the climb
const climbS = (t, t0, dur, s0 = 0, s1 = 1) => lerp(s0, s1, clamp((t - t0) / dur));
function climber(p, s, t, ph = 0) {
  const { p: q, dir } = stairPoint(s); place(p, q.x, q.y, q.z, dir);
  p.walk(ph + s * 160 * PI * 0.5, 0.9, { lean: 0.14, kneeL: 0.35 + 0.35 * Math.max(0, Math.sin(ph + s * 160 * PI * 0.5)), kneeR: 0.35 + 0.35 * Math.max(0, -Math.sin(ph + s * 160 * PI * 0.5)), blink: blink(t, ph) });
}
add(S_('c3a'), S_('c3a', 4.6), 'rock', 'the steps, wide', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, { boat: OFF });
  const s = climbS(t, S_('c3a'), 30, 0.12, 0.6);
  climber(S.people.joseph, s + 0.012, t); climber(S.people.you, s, t, 1.3);
  const q = stairPoint(s).p;
  camLook(cam, V(q.x + lerp(46, 40, k), q.y + 4, q.z + lerp(22, 18, k)), q.clone().add(V(0, 2, 0)), 34);
  S.__cam = cam; fitShadow(S, q, 14); return { ...G.grey };
});
add(S_('c3a', 4.6), S_('c3b'), 'rock', 'the steps, close', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const s = climbS(t, S_('c3a', 4.6), 40, 0.78, 0.9);
  climber(S.people.joseph, s + 0.014, t); climber(S.people.you, s, t, 1.3);
  const { p: q, dir } = stairPoint(s - 0.02);
  const back = V(-Math.sin(dir), 0, -Math.cos(dir));
  camLook(cam, q.clone().addScaledVector(back, 1.2).add(V(0, 0.9, 0)).add(V(q.x, 0, q.z).normalize().multiplyScalar(1.4)), stairPoint(s + 0.02).p.add(V(0, 1.4, 0)), 50);
  S.__cam = cam; fitShadow(S, q, 8); return { ...G.grey };
});
// ---- 14. "The gate at the top is shut. The door is shut. Inside, the clock on the wall has stopped."
add(S_('c3b'), S_('c3b', 2.0), 'rock', 'the gate', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const j = S.people.joseph, open = smooth(0.45, 0.95, k);
  S.rock.gate.forEach((g) => { g.hinge.rotation.y = g.s * open * 1.4; });
  const leaf = S.rock.gate[0].hinge; leaf.updateMatrixWorld(true);
  const e0 = leaf.localToWorld(V(0.66, 0, 0)), gy = rockHeight(e0.x - 0.15, e0.z - 0.34);
  const end = leaf.localToWorld(V(0.66, clamp(gy + 0.98 - (TOP + 0.05), 0.2, 1.2), 0));   // the free end of the left leaf, at hand height
  onRock(j, end.x - 0.15, end.z - 0.34, 0); j.pose({ ...idle(t, 1), lean: 0.1 });
  QA('joseph-gate', j.reach(1, end));
  camLook(cam, V(GATE.x + 1.6, TOP + 3.0, GATE.z - 4.2), V(GATE.x, TOP + 0.9, GATE.z + 0.3), 44);
  S.__cam = cam; fitShadow(S, V(GATE.x, TOP, GATE.z), 8); return { ...G.grey };
});
add(S_('c3b', 2.0), S_('c3b', 3.9), 'rock', 'the door', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const j = S.people.joseph, y = S.people.you, dz = COTTAGE.z - COTTAGE.d / 2;
  S.rock.door.rotation.y = -smooth(0.5, 1, k) * 1.0;
  S.rock.door.updateMatrixWorld(true); const hd = S.rock.doorLeaf.localToWorld(V(0.35, 0, -0.06));
  place(j, clamp(hd.x + 0.12, COTTAGE.x - 0.15, COTTAGE.x + 0.25), TOP, hd.z - 0.3, 0); j.pose({ ...idle(t, 1) });
  QA('joseph-door', j.reach(0, hd));
  onRock(y, COTTAGE.x + 0.9, dz - 1.9, -0.3); y.pose(idle(t, 2));
  camLook(cam, V(COTTAGE.x - 2.6, TOP + 1.6, dz - 4.6), V(COTTAGE.x, TOP + 1.2, dz), 40);
  S.__cam = cam; fitShadow(S, V(COTTAGE.x, TOP, dz), 8); return { ...G.grey };
});
add(S_('c3b', 3.9), S_('c3c'), 'inside', 'the stopped clock', (W, t, k, cam) => {
  const S = inside(W, t, 'day'); const c = S.k.clock.getWorldPosition(V(0, 0, 0)).add(V(0, 0.08, 0));
  camLook(cam, c.clone().add(V(lerp(1.4, 1.0, k), -0.05, 0.25)), c, 34);
  return { ...G.room };
});
// ---- 15. "The table is set for three... One chair lies on its side"
add(S_('c3c'), S_('c3c', 5.4), 'inside', 'set for three', (W, t, k, cam) => {
  const S = inside(W, t, 'day');
  const y = S.people.you; inK(y, 1.9, -1.4, -0.9); y.pose({ ...idle(t), expr: 'worried', lid: 0.1, pitch: 0.25 }); y.lookEyes(0, -0.3);
  camLook(cam, V(lerp(-1.3, 0.7, E(k)), 1.15, 1.25), V(lerp(-0.8, 0.3, E(k)), 0.78, 0.2), 40);
  return { ...G.room };
});
add(S_('c3c', 5.4), S_('c3d'), 'inside', 'the chair', (W, t, k, cam) => {
  const S = inside(W, t, 'day');
  const y = S.people.you; inK(y, 1.6, -1.6, -1.6 + 0.3 * k); y.pose({ ...idle(t), expr: 'worried', pitch: 0.3 }); y.lookEyes(-0.2, -0.3);
  { const c = S.k.fallen.getWorldPosition(V(0, 0, 0)); camLook(cam, c.clone().add(V(-0.5, 1.0, 0.9)), c.clone().add(V(0.1, 0.05, -0.1)), 46); }
  return { ...G.room };
});
// ---- 16. "By the door, three hooks... One coat is still hanging there."
add(S_('c3d'), S_('x_joseph2', -0.2), 'inside', 'three hooks', (W, t, k, cam) => {
  const S = inside(W, t, 'day'); const H = S.k.hooks;
  const aim = H[2].clone().lerp(H[0], E((k - 0.3) / 0.5)).add(V(0, -0.2 - 0.25 * E((k - 0.3) / 0.5), 0));
  camLook(cam, V(-0.5, 1.5, 0.5), aim, 50);
  return { ...G.room };
});
// ---- 17. Joseph: "Nobody goes out in a storm without his coat. Nobody."
add(S_('x_joseph2', -0.2), S_('c4a'), 'inside', 'Joseph, the coat', (W, t, k, cam) => {
  const S = inside(W, t, 'day');
  const j = S.people.joseph; inK(j, -1.05, -1.65, PI + 0.5); j.pose({ ...idle(t, 1), expr: 'worried', lid: 0.15, open: lip('x_joseph2', t), pitch: 0.05 }); j.lookEyes(-0.3, 0.05);
  faceCam(cam, j, { dist: 1.15, side: 0.35, fov: 32, aim: [0, -0.05, 0] });
  return { ...G.room };
});
// ---- 18. "You search the whole rock. The crane. The landing. The cliffs. There's no one."
add(S_('c4a'), S_('c4a', 2.6), 'rock', 'search: the landing', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const pier = S.rock.pier, j = S.people.joseph, y = S.people.you;
  const pj = pier.localToWorld(V(-0.8, 1.8, 2.2)), py = pier.localToWorld(V(1.4, 1.8, 3.4));
  place(j, pj.x, 1.8, pj.z, pier.rotation.y + 0.4 + 0.6 * Math.sin(t * 0.5)); j.pose({ ...idle(t, 1), pitch: 0.1 });
  place(y, py.x, 1.8, py.z, pier.rotation.y - 0.3); y.pose({ ...idle(t, 2), pitch: 0.15 });
  camLook(cam, pier.localToWorld(V(lerp(6, 4, k), 5, 11)), pier.localToWorld(V(0, 2.4, 2.5)), 40);
  S.__cam = cam; fitShadow(S, pj, 10); return { ...G.grey };
});
add(S_('c4a', 2.6), S_('c4b'), 'rock', 'search: the cliffs', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  const y = S.people.you, j = S.people.joseph;
  onRock(y, -1.6, 5.6, 0.15); y.pose({ ...idle(t, 2), pitch: 0.45, lean: 0.08 }); y.lookEyes(0, -0.4);
  onRock(j, 0.9, 5.2, -0.35 + 0.4 * Math.sin(t * 0.4)); j.pose({ ...idle(t, 1), pitch: 0.35 });
  camLook(cam, V(lerp(-2.6, -1.6, k), TOP + 3.2, 0.6), V(0.5, TOP - 6, 24), 46);
  S.__cam = cam; fitShadow(S, V(0, TOP, 5), 10); return { ...G.grey };
});
// ---- 19. "On the desk, the keepers' log. Old Donald's handwriting..."
const LOGP = (S) => S.k.log.getWorldPosition(V(0, 0, 0));
add(S_('c4b'), S_('x_donald1', -0.2), 'inside', 'the log', (W, t, k, cam) => {
  const S = inside(W, t, 'day'); const L = LOGP(S);
  const y = S.people.you; inK(y, L.x + 0.62, L.z + 0.05, -PI / 2); y.pose({ ...idle(t), pitch: 0.5, lean: 0.12, armL: [-0.6, 0.1], armR: [-0.6, 0.1], elbowL: 0.6, elbowR: 0.6 }); y.lookEyes(0, -0.5);
  camLook(cam, L.clone().add(V(lerp(0.9, 0.55, E(k)), lerp(1.0, 0.65, E(k)), -0.55)), L.clone().add(V(0, 0.02, 0)), 40);
  return { ...G.room };
});
// ---- 20. Donald's voice (the log): the page, then that night at the landing
add(S_('x_donald1', -0.2), S_('x_donald1', 3.4), 'inside', 'the page', (W, t, k, cam) => {
  const S = inside(W, t, 'day'); const L = LOGP(S);
  camLook(cam, L.clone().add(V(lerp(0.3, 0.2, k), lerp(0.38, 0.3, k), lerp(-0.05, 0.08, k))), L.clone().add(V(-0.02, 0.02, 0.1)), 36);
  return { ...G.room, tint: [1.04, 0.99, 0.92] };
});
add(S_('x_donald1', 3.4), S_('c4c', -0.1), 'rock', 'that night: something in the water', (W, t, k, cam) => {
  const S = rock(W, t, A.storm, { lamp: 1, rain: 1 });
  const d = S.people.donald, pier = S.rock.pier, at = pier.localToWorld(V(0.5, 1.8, 4.2));
  place(d, at.x, 1.8, at.z, pier.rotation.y); d.pose({ ...idle(t, 3), expr: 'worried', lid: 0.1, pitch: 0.45, lean: 0.1 }); d.lookEyes(0, -0.4);
  carry(d, S.lantern, 1, d.group.localToWorld(V(0.35, 1.0, 0.35)), 1, t);
  const out = pier.localToWorld(V(0, 0, 16));
  S.U.uBeast.value.set(out.x, out.z, pier.rotation.y + PI / 2, 0.85 * smooth(0.2, 0.7, k));
  camLook(cam, pier.localToWorld(V(-3.5, 4.5, -2.5)).add(shake(t, 0.08)), pier.localToWorld(V(0.3, 1.0, 9)), 44);
  S.__cam = cam; fitShadow(S, at, 8);
  return { ...G.night, exposure: 1.35, flash: 0.25 * Math.exp(-Math.pow((k - 0.62) / 0.03, 2)) };
});
// ---- 21. "That's the last entry. The fifteenth. Eleven days ago."
add(S_('c4c', -0.1), S_('c4d'), 'inside', 'the last entry', (W, t, k, cam) => {
  const S = inside(W, t, 'day'); const L = LOGP(S);
  camLook(cam, L.clone().add(V(0.2, 0.26, -0.1 + 0.02 * k)), L.clone().add(V(-0.03, 0.03, -0.1)), 32);
  return { ...G.room };
});
// ---- 22. "But the light came on last night. You saw it."
add(S_('c4d'), S_('c4e'), 'inside', 'you, at the window', (W, t, k, cam) => {
  const S = inside(W, t, 'day');
  const y = S.people.you; inK(y, 1.05, KITCHEN.D / 2 - 0.55, 0); y.pose({ ...idle(t), expr: 'worried', lid: 0.05, pitch: -0.35 }); y.lookEyes(0, 0.35);
  faceCam(cam, y, { dist: -1.1, side: 0.45, up: 0.0, fov: 34 });
  camLook(cam, headOf(y).add(V(-0.55, 0.05, -1.15)), headOf(y).add(V(0.3, 0.2, 2)), 40);
  return { ...G.room };
});
// ---- 23. "So who has been lighting it?"
add(S_('c4e'), S_('c5a'), 'rock', 'who lights it', (W, t, k, cam) => {
  const S = rock(W, t, A.grey, {});
  camLook(cam, V(TOWER.x + 4.5, TOP + 1.2, TOWER.z - 6.5), V(TOWER.x, lerp(GF - 3, GF + 1.5, E(k)), TOWER.z), lerp(46, 30, E(k)));
  S.__cam = cam; return { ...G.grey, sat: 0.75, vignette: 0.6 };
});
// ---- 24. "The captain can't stay... So Joseph keeps the rock tonight... and you stay with him."
add(S_('c5a'), S_('c5a', 4.2), 'rock', 'the boat leaves', (W, t, k, cam) => {
  const tt = t - S_('c5a'), b = { x: OFF.x + 10 + tt * 1.5, z: OFF.z + 30 + tt * 6, h: PI * 0.6 };
  const S = rock(W, t, mixAtmo(A.grey, A.dusk, 0.25), { boat: b });
  const y = S.people.you, j = S.people.joseph;
  onRock(y, 9.2, 4.0 + 6.5, 2.6); y.pose({ ...idle(t, 2), pitch: 0.2 });
  onRock(j, 10.4, 10.0, 2.5); j.pose({ ...idle(t, 1), pitch: 0.15 });
  camLook(cam, V(8.4, TOP + 2.2, 7.0), V(b.x, 2, b.z), 40);
  S.__cam = cam; fitShadow(S, V(10, TOP, 10), 8); return { ...G.grey };
});
add(S_('c5a', 4.2), S_('c5b'), 'rock', 'two on the rock', (W, t, k, cam) => {
  const S = rock(W, t, mixAtmo(A.grey, A.dusk, 0.4), {});
  const y = S.people.you, j = S.people.joseph;
  onRock(y, 9.2, 10.5, 2.6); y.pose(idle(t, 2)); onRock(j, 10.4, 10.0, 2.5); j.pose(idle(t, 1));
  camLook(cam, V(lerp(38, 46, k), 12, lerp(60, 70, k)), V(6, 20, 4), 30);
  S.__cam = cam; fitShadow(S, V(5, TOP, 5), 25); return { ...G.dusk };
});
// ---- 25. "The sun goes down. You're in the kitchen, with the stopped clock..."
add(S_('c5b'), S_('c5b', 2.6), 'rock', 'sundown', (W, t, k, cam) => {
  const S = rock(W, t, mixAtmo(A.dusk, A.night, smooth(0.2, 1, k)), {});
  camLook(cam, V(-80, 18, -60), V(0, 24, 0), 34);
  S.rock.winMats.forEach((m) => m.color.setRGB(1.0, 0.6, 0.25).multiplyScalar(0.6 * smooth(0.3, 0.8, k)));
  S.__cam = cam; return { ...G.dusk, exposure: lerp(1.1, 1.4, k) };
});
add(S_('c5b', 2.6), S_('c5c'), 'inside', 'the kitchen at night', (W, t, k, cam) => {
  const S = inside(W, t, 'night');
  const y = S.people.you, j = S.people.joseph;
  inK(y, -1.8, -0.15, PI / 2); y.pose({ ...idle(t), ...{ legL: -1.4, legR: -1.36, kneeL: 1.4, kneeR: 1.35, bob: 0.46 / y.h + 0.1 - 0.74 + 0.12 }, expr: 'worried', lid: 0.2, pitch: 0.2, armL: [-0.7, 0.1], armR: [-0.7, 0.1], elbowL: 1.0, elbowR: 1.0 });
  inK(j, 1.05, KITCHEN.D / 2 - 0.6, 0); j.pose({ ...idle(t, 1), pitch: -0.1 });
  camLook(cam, V(2.6, 1.7, -1.6), V(-0.6, 0.9, 0.6), 46);
  return { ...G.lamp };
});
// ---- 26. "And right on time... the tower lights up above you. All by itself."
add(S_('c5c'), S_('c5c', 2.9), 'rock', 'it lights itself', (W, t, k, cam) => {
  const t0 = S_('c5c'), on = smooth(t0 + 1.1, t0 + 1.7, t) * (1 - 0.7 * Math.exp(-Math.pow((t - t0 - 1.25) / 0.06, 2)));
  const S = rock(W, t, A.night, { lamp: on, ang: lampAng(t) });
  S.rock.winMats.forEach((m) => m.color.setRGB(1.0, 0.6, 0.25).multiplyScalar(0.7));
  camLook(cam, V(COTTAGE.x + 6, TOP + 1.4, COTTAGE.z - 10), V(TOWER.x, GF + 1.5, TOWER.z), 40);
  S.__cam = cam; return { ...G.night };
});
add(S_('c5c', 2.9), S_('x_joseph3', -0.2), 'inside', 'the beam through the window', (W, t, k, cam) => {
  const S = inside(W, t, 'night', { beam: 1 });
  const y = S.people.you, j = S.people.joseph;
  inK(y, 0.6, 1.3, 0.2); y.pose({ ...idle(t), expr: 'awe', lid: -0.1, pitch: -0.3 }); y.lookEyes(0, 0.4);
  inK(j, 1.6, 1.4, -0.2); j.pose({ ...idle(t, 1), expr: 'worried', pitch: -0.35 }); j.lookEyes(0, 0.4);
  camLook(cam, V(-0.6, 1.4, -0.9), V(1.1, 1.5, 1.6), 44);
  return { ...G.lamp };
});
// ---- 27. Joseph: "Stay here. I mean it. Whatever you hear, you stay here."
add(S_('x_joseph3', -0.2), S_('c5d'), 'inside', 'Joseph: stay here', (W, t, k, cam) => {
  const S = inside(W, t, 'night', { beam: 0.6 });
  const j = S.people.joseph; inK(j, 0.2, -1.2, PI * 0.85); j.pose({ ...idle(t, 1), expr: 'determined', lid: 0.15, open: lip('x_joseph3', t) }); j.lookEyes(0.1, -0.05);
  carry(j, S.lantern, 1, null, 1, t);
  faceCam(cam, j, { dist: 1.15, side: -0.35, fov: 32, aim: [0, -0.05, 0] });
  return { ...G.lamp };
});
// ---- 28. "He takes the stairs. Seventy-six steps... you count them. And then... you follow him."
add(S_('c5d'), S_('c5d', 3.6), 'inside', 'the stair, Joseph climbing', (W, t, k, cam) => {
  const S = inside(W, t, 'stair', { hatch: 0 });
  const j = S.people.joseph, n = lerp(20, 34, k);
  onSpiral(j, n); j.walk(n * PI * 0.5, 0.8, { lean: 0.12 }); carry(j, S.lantern, 1, null, 1, t);
  camLook(cam, V(SPIRAL_X + 0.1, 0.9, 0.2), V(SPIRAL_X - 0.2, 9, 0), 70);
  return { ...G.lamp, exposure: 1.5 };
});
add(S_('c5d', 3.6), S_('c6a'), 'inside', 'you follow', (W, t, k, cam) => {
  const S = inside(W, t, 'stair', { hatch: 2 });
  const y = S.people.you, n = lerp(0.5, 9, E(k));
  onSpiral(y, n); y.walk(n * PI * 0.5, 0.8, { lean: 0.1, pitch: -0.3, blink: blink(t) }); y.lookEyes(0, 0.4);
  const h = headOf(y), b = n - 3.5, ba = b / SPIRAL.perTurn * 2 * PI, br = SPIRAL.r - 0.7;
  camLook(cam, V(SPIRAL_X + Math.cos(ba) * br, SPIRAL.rise * (b + 1) + 1.45, Math.sin(ba) * br), h.clone().add(V(0, 0.15, 0)), 56);
  return { ...G.lamp, exposure: 1.5 };
});
// ---- 29. "At the top, the great lamp is turning... three men in oilskin coats."
add(S_('c6a'), S_('c6a', 4.0), 'rock', 'up through the hatch', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t);
  const hx = TOWER.x - 1.3, hz = TOWER.z + 0.4;
  camLook(cam, V(hx, GF + lerp(0.2, 1.45, E(k * 1.4)), hz), LR(4.4, 1.7).add(V(0, 1.3, 0)), 58);
  S.__cam = cam; S.warm.position.set(TOWER.x, GF + 1.7, TOWER.z); S.warm.intensity = 1.2;
  return { ...G.lamp, exposure: 1.25 };
});
add(S_('c6a', 4.0), S_('c6b'), 'rock', 'their backs', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t);
  const a = lerp(3.25, 3.4, k);
  camLook(cam, LR(a, 2.05).add(V(0, 1.55, 0)), LR(4.4, 1.5).add(V(0, 1.3, 0)), 50);
  S.__cam = cam; return { ...G.lamp, exposure: 1.25 };
});
// ---- 30. "Two in coats. One in his shirtsleeves. All three staring out at the black water."
add(S_('c6b'), S_('c6c'), 'rock', 'staring out', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t);
  const a = (GHOST_A[1] + GHOST_A[2]) / 2;   // from the gallery outside, through the glass: their faces
  camLook(cam, LR(a + 0.05 * k, lerp(3.6, 3.2, E(k))).add(V(0, 1.5, 0)), LR(a, 1.5).add(V(0, 1.5, 0)), 42);
  S.warm.position.copy(LR(a, 0.7).add(V(0, 1.7, 0))); S.warm.intensity = 2.0;
  S.__cam = cam; return { ...G.lamp, exposure: 1.3 };
});
// ---- 31. "Joseph is pressed against the wall, white as a sheet. Then the oldest one turns around."
add(S_('c6c'), S_('c6c', 2.6), 'rock', 'Joseph, white as a sheet', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t);
  const j = S.people.joseph, q = LR(JOE_A, 2.0); place(j, q.x, q.y, q.z, Math.atan2(-Math.cos(JOE_A), -Math.sin(JOE_A)));
  j.pose({ ...idle(t * 2.5, 1), expr: 'worried', brow: 0.9, lid: -0.2, open: 0.25, lean: -0.08, armL: [0.2, 0.25], armR: [0.2, 0.25] }); j.lookEyes(0.2, 0);
  S.lantern.group.position.copy(LR(JOE_A + 0.4, 2.1).add(V(0, 0.32, 0))); S.lantern.set(0.6);
  faceCam(cam, j, { dist: 0.95, side: 0.25, fov: 34, aim: [0, -0.03, 0] }); cam.position.add(shake(t, 0.01, 3));
  S.__cam = cam; return { ...G.lamp, exposure: 1.3, sat: 0.85 };
});
add(S_('c6c', 2.6), S_('x_donald2', -0.2), 'rock', 'the oldest one turns', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t, { turn: E(k * 1.15) });
  const d = S.ghosts.donald;
  const jp = S.people.joseph, j = LR(JOE_A, 2.0), q = LR(GHOST_A[0], 1.5);   // over Joseph's shoulder
  place(jp, j.x, j.y, j.z, Math.atan2(q.x - j.x, q.z - j.z)); jp.pose({ ...idle(t * 2.5, 1), expr: 'worried', brow: 0.9, lid: -0.2, open: 0.25, lean: -0.08 });
  const dir = q.clone().sub(j).setY(0).normalize(), side = V(dir.z, 0, -dir.x);
  camLook(cam, j.clone().addScaledVector(dir, -0.45).addScaledVector(side, 0.38).add(V(0, 1.72, 0)), headOf(d).add(V(0, -0.05, 0)), 34);
  S.__cam = cam; return { ...G.lamp, exposure: 1.25 };
});
// ---- 32. Donald: "Don't let the light go out, lad..."
add(S_('x_donald2', -0.2), S_('c6d'), 'rock', 'Donald', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, near: true });
  keepersAtLamp(S, t, { turn: 1 });
  const d = S.ghosts.donald;
  d.pose({ ...idle(t * 0.4, 0), expr: 'sad', lid: 0.25, open: lip('x_donald2', t, 0.75), pitch: -0.05 }); d.lookEyes(0, -0.05);
  faceCam(cam, d, { dist: lerp(1.15, 0.85, k), side: 0.18, fov: 30, aim: [0, -0.04, 0] });
  S.warm.position.copy(headOf(d)).add(V(0, 0.3, 0)).lerp(V(TOWER.x, GF + 1.9, TOWER.z), 0.6); S.warm.intensity = 0.8;
  S.__cam = cam; return { ...G.lamp, exposure: 1.2, sat: 0.8 };
});
// ---- 33. "Down below, past the landing, something moves in the waves. Something big."
add(S_('c6d'), S_('c6e'), 'rock', 'something big', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1 });
  const pier = S.rock.pier, at = pier.localToWorld(V(-4, 0, 34)), hd = pier.rotation.y + PI / 2;
  S.U.uBeast.value.set(at.x + Math.sin(hd) * 4 * k, at.z + Math.cos(hd) * 4 * k, hd, 1.0);
  const B = S.beast; B.visible = true; B.position.set(at.x, -1.6 + 0.85 * smooth(0.45, 0.85, k) - 0.2 * Math.sin(t), at.z); B.rotation.y = hd;
  const c0 = pier.localToWorld(V(0.6, 0, 2.5)); c0.y = 3.4;
  camLook(cam, c0.add(shake(t, 0.04)), at.clone().add(V(0, 0.6, 0)), 38);
  S.__cam = cam; return { ...G.night, exposure: 1.6 };
});
// ---- 34. "And the light... starts to flicker."
add(S_('c6e'), S_('c7a', -0.3), 'rock', 'the light flickers', (W, t, k, cam) => {
  const f = clamp(0.5 + 0.5 * Math.sin(t * 37) * Math.sin(t * 11.3) + (k > 0.85 ? 1 : 0));
  const S = rock(W, t, A.night, { lamp: 1, near: true, flick: f });
  keepersAtLamp(S, t, { turn: 1 });
  const d = S.ghosts.donald; d.pose({ ...idle(t * 0.4), expr: 'sad', lid: 0.3 });
  faceCam(cam, d, { dist: 1.6, side: -0.5, fov: 40, aim: [0, -0.2, 0] });
  S.__cam = cam; return { ...G.lamp, exposure: 1.25, fade: smooth(0.85, 1.0, k) };
});
// ---- 35. "The Kittiwake comes back at first light... the two of you on the landing, wrapped in blankets"
const BACK = (t) => { const k = clamp((t - S_('c7a')) / 10); return { x: lerp(OFF.x + 30, OFF.x + 4, E(k)), z: lerp(OFF.z + 50, OFF.z + 4, E(k)), h: PI * 0.92, amp: 0.4 }; };
function blanketed(S, p, b, x, z, yaw) {
  place(p, x, 1.8, z, yaw);
  p.pose({ legL: -1.3, legR: -1.25, kneeL: 1.5, kneeR: 1.45, bob: 0.38 / p.h + 0.1 - 0.74 + 0.13, armL: [-0.9, -0.15], armR: [-0.9, -0.15], elbowL: 1.6, elbowR: 1.6, curl: 0.9, lean: 0.15, expr: 'sad', lid: 0.45 });
  b.position.copy(p.group.localToWorld(V(0, 1.03, -0.02))); b.quaternion.copy(p.group.quaternion); b.scale.setScalar(p.h * 0.95);
}
add(S_('c7a'), S_('x_reid2', -0.2), 'rock', 'first light', (W, t, k, cam) => {
  const S = rock(W, t, A.dawn, { boat: BACK(t) });
  const pier = S.rock.pier, py = pier.localToWorld(V(0.4, 1.8, 3.2)), pj = pier.localToWorld(V(-0.6, 1.8, 3.0));
  blanketed(S, S.people.you, S.blankets[0], py.x, py.z, pier.rotation.y); blanketed(S, S.people.joseph, S.blankets[1], pj.x, pj.z, pier.rotation.y + 0.15);
  camLook(cam, pier.localToWorld(V(lerp(-8, -6, k), 6, lerp(-7, -5, k))), pier.localToWorld(V(0.2, 1.4, 10)), 42);
  S.__cam = cam; fitShadow(S, py, 10); return { ...G.dawn };
});
// ---- 36. Reid: "Joseph. Lad. What happened up there?"
add(S_('x_reid2', -0.2), S_('c7b'), 'rock', 'Reid asks', (W, t, k, cam) => {
  const S = rock(W, t, A.dawn, { boat: { ...BACK(S_('c7a') + 10), amp: 0.3 } });
  const r = S.people.reid, pier = S.rock.pier, at = pier.localToWorld(V(-0.2, 1.8, 4.6));
  place(r, at.x, 1.8, at.z, pier.rotation.y + PI);
  r.pose({ ...idle(t), expr: 'worried', brow: 0.7, lid: 0.0, open: lip('x_reid2', t), pitch: 0.25 }); r.lookEyes(0, -0.3);
  faceCam(cam, r, { dist: 1.2, side: -0.4, fov: 30, aim: [0, -0.06, 0] });
  S.__cam = cam; fitShadow(S, at, 6); return { ...G.dawn };
});
// ---- 37. "Joseph never answers. He never goes back to the rock again."
add(S_('c7b'), S_('c7c'), 'rock', 'Joseph never answers', (W, t, k, cam) => {
  const S = rock(W, t, A.dawn, {});
  const pier = S.rock.pier, pj = pier.localToWorld(V(-0.6, 1.8, 3.0)), j = S.people.joseph;
  blanketed(S, j, S.blankets[1], pj.x, pj.z, pier.rotation.y + 0.15); j.pose({ ...j.__p, legL: -1.3, legR: -1.25, kneeL: 1.5, kneeR: 1.45, bob: 0.38 / j.h + 0.1 - 0.74 + 0.13, armL: [-0.9, -0.15], armR: [-0.9, -0.15], elbowL: 1.6, elbowR: 1.6, curl: 0.9, lean: 0.15, expr: 'sad', lid: 0.35, blink: blink(t) }); j.lookEyes(0, -0.05);
  faceCam(cam, j, { dist: lerp(1.3, 1.0, k), side: 0.35, fov: 30, aim: [0, -0.05, 0] });
  S.__cam = cam; fitShadow(S, pj, 6); return { ...G.dawn, sat: 0.95 };
});
// ---- 38. "And in the keepers' log, under Donald's last entry, there's a new line. In your handwriting." / "Light kept."
add(S_('c7c'), S_('c7d'), 'inside', 'a new line', (W, t, k, cam) => {
  const S = inside(W, t, 'dawn', { kept: true }); const L = LOGP(S);
  camLook(cam, L.clone().add(V(lerp(0.45, 0.26, E(k)), lerp(0.5, 0.3, E(k)), -0.05)), L.clone().add(V(0.0, 0.03, -0.06)), 36);
  return { ...G.room, tint: [1.05, 0.99, 0.93] };
});
add(S_('c7d'), S_('c7e'), 'inside', 'Light kept.', (W, t, k, cam) => {
  const S = inside(W, t, 'dawn', { kept: true }); const L = LOGP(S);
  camLook(cam, L.clone().add(V(0.22, 0.2, -0.1 + 0.01 * k)), L.clone().add(V(0.06, 0.03, -0.1)), 26);
  return { ...G.room, tint: [1.05, 0.99, 0.93] };
});
// ---- 39. "You don't remember writing it."
add(S_('c7e'), S_('c7f'), 'rock', 'your face', (W, t, k, cam) => {
  const S = rock(W, t, A.dawn, {});
  const pier = S.rock.pier, py = pier.localToWorld(V(0.4, 1.8, 3.2)), y = S.people.you;
  blanketed(S, y, S.blankets[0], py.x, py.z, pier.rotation.y); y.lookEyes(0.1, -0.05);
  faceCam(cam, y, { dist: lerp(1.0, 0.8, k), side: -0.25, fov: 30, aim: [0, -0.05, 0] });
  S.__cam = cam; fitShadow(S, py, 6); return { ...G.dawn };
});
// ---- 40. "They say the light on Skerra Rock still comes on every night..."
add(S_('c7f'), S_('c7g'), 'rock', 'still lit', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1 });
  camLook(cam, V(lerp(-70, -40, E(k)), lerp(20, 34, E(k)), lerp(80, 46, E(k))), V(TOWER.x, lerp(26, 38, E(k)), TOWER.z), 34);
  S.__cam = cam; return { ...G.night };
});
// ---- 41. "So... would you have climbed those stairs?" Four figures at the lamp now.
add(S_('c7g'), DUR, 'rock', 'four at the lamp', (W, t, k, cam) => {
  const S = rock(W, t, A.night, { lamp: 1, ang: 2.4 + (t - S_('c7g')) * LAMP_RATE * 0.8 });
  keepersAtLamp(S, t);
  const y = S.ghosts.you, a = 2.1, q = LR(a, 1.5); place(y, q.x, q.y, q.z, Math.atan2(Math.cos(a), Math.sin(a))); y.pose({ ...idle(t * 0.4, 5), lid: 0.35 });
  const c = V(TOWER.x, GF + 1.5, TOWER.z), dir = V(Math.cos(1.2), 0, Math.sin(1.2));
  camLook(cam, c.clone().addScaledVector(dir, lerp(16, 9, E(k * 0.8))).add(V(0, lerp(-1, 0.5, k), 0)), c, 34);
  S.__cam = cam;
  return { ...G.night, fade: smooth(0.9, 1.0, k), flash: 0.35 * Math.exp(-Math.pow((k - 0.83) / 0.04, 2)) };
});

// ------------------------------------------------------------------ the far things follow the camera; rain needs the camera
const FILL = { day: [0.9, 0xdfe6f0], dawn: [0.8, 0xffe0c8], dusk: [0.35, 0xffc080], night: [0.35, 0xffc080], stair: [0.5, 0xffc890] };
export const SHOTS = SHOTS_RAW.map((s) => s.set === 'rock'
  ? { ...s, run(W, t, k, cam) { W.rock.__cam = cam; const r = s.run(W, t, k, cam); follow(W.rock, cam); return r; } }
  : { ...s, run(W, t, k, cam) { const r = s.run(W, t, k, cam), I = W.inside, m = I.__mode || 'day', [f, c] = FILL[m];
      I.fill.position.copy(cam.position).add(V(0, 0.35, 0)); I.fill.intensity = f; I.fill.color.setHex(c); return r; } });

// ------------------------------------------------------------------ text
const WHITE = '#f2eee4', WARM = '#ffe2b0', COLD = '#cfe6ff';
const fadeIO = (t, a, b, f = 0.5) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
export function overlay(t) {
  const L = [];
  const pl = fadeIO(t, S_('c2a', 0.4), S_('c2a', 5.0), 0.5);
  if (pl > 0) { L.push({ text: 'Skerra Rock', font: '48px "Anton", sans-serif', x: 0.06, y: 0.8, align: 'left', alpha: pl, color: WHITE, spacing: '3px' }); L.push({ text: 'December, 1900', font: '40px "Caveat", cursive', x: 0.062, y: 0.865, align: 'left', alpha: pl * smooth(S_('c2a', 0.8), S_('c2a', 1.4), t), color: WARM }); }
  const NAMES = [[S_('c2b', 2.0), S_('c2b', 3.1), 'THOMAS', ''], [S_('c2b', 3.2), S_('c2b', 4.1), 'JAMES', ''], [S_('c2b', 4.4), S_('c2c', -0.2), 'OLD DONALD', 'principal keeper, 30 years'],
    [S_('x_reid1', 0.2), END('x_reid1', -0.3), 'CAPTAIN REID', 'of the Kittiwake'], [S_('x_joseph1', 0.1), END('x_joseph1', 0.2), 'JOSEPH', 'the relief keeper']];
  for (const [a, b, name, role] of NAMES) {
    const o = fadeIO(t, a, b, 0.3); if (o <= 0) continue;
    L.push({ text: name, font: '52px "Anton", sans-serif', x: 0.94, y: 0.8, align: 'right', alpha: o, color: WHITE, spacing: '3px' });
    if (role) L.push({ text: role, font: '36px "Caveat", cursive', x: 0.94, y: 0.865, align: 'right', alpha: o * smooth(a + 0.2, a + 0.6, t), color: WARM });
  }
  const en = smooth(DUR - 4.2, DUR - 3.2, t);
  if (en > 0) {
    L.push({ text: 'Would YOU have climbed those stairs?', font: '68px "Anton", sans-serif', y: 0.42, alpha: en, color: WHITE, spacing: '2px' });
    L.push({ text: 'tell me in the comments', font: '48px "Caveat", cursive', y: 0.54, alpha: en * smooth(DUR - 3.4, DUR - 2.6, t), color: WARM });
    L.push({ text: 'LOST LEGENDS', font: '28px "Caveat", cursive', y: 0.68, alpha: en * smooth(DUR - 2.8, DUR - 2.0, t) * 0.85, color: COLD, spacing: '6px' });
  }
  return L;
}
void PI; void STAIR_TOP; void YARD; void LROOM; void setDrown;

// ------------------------------------------------------------------ thumbnail layers (film/thumb6.html)
export const TH = { bx: 10, bz: 20, ang: 2.2, moon: [0.7, 0.4, 0.75], turn: -0.85, head: -0.55, pitch: -0.3, ex: 0.95, ey: 0.5, cs: -1.1, cf: -0.5, cu: -0.12, wH: 1.15, fov: 52, face: 1.6 };
export const TBS = [ // bigface tries: the scared face fills the left half, the lit tower on the right
  { cs: -0.75, cf: -0.3, cu: -0.1, wH: 1.0, fov: 50, face: 1.0 },
  { cs: -0.85, cf: -0.15, cu: -0.15, wH: 0.8, fov: 54, face: 1.0 },
  { cs: -0.65, cf: -0.45, cu: -0.12, wH: 0.9, fov: 58, face: 1.0 },
];
export let TB = TBS[0];
export const TK = { az: 1.2, dist: 6.5, up: -1.2, aimUp: 0.3, side: -1.6, fov: 34, ang: 2.0, halo: 4, exp: 1.3 };
export function thumbShot(W, cam, v = 'plate') {
  const t = 200;
  if (v === 'plate') { // the tower at night from the sea, lamp blazing, one beam across the sky
    const S = rock(W, t, A.night, { lamp: 1, ang: 2.75, halo: 9 }); S.__cam = cam;
    camLook(cam, V(-52, 6, 62), V(TOWER.x + 18, 24, TOWER.z), 40); follow(S, cam);
    return { ...G.night, grain: 0, sat: 1.25, contrast: 1.15, exposure: 1.9, bloom: 0.9, thresh: 0.6, vignette: 0.2, set: 'rock' };
  }
  if (v.startsWith('kid') || v.startsWith('joe')) { // QA turnaround: kidN / kidNn (nudged 0.4 mm), joeN for the peaked cap
    const S = rock(W, t, A.grey, {}); S.__cam = cam;
    const p = v.startsWith('kid') ? S.people.you : S.people.joseph, n = +v[3], nudge = v.endsWith('n') ? 0.0004 : 0;
    onRock(p, 9, 2, 0); p.pose({ expr: 'neutral' }); p.group.updateMatrixWorld(true);
    const hd = headOf(p).add(V(0, -0.08, 0)), a = n * PI / 3, el = [0.1, 0.5, -0.2, 0.9, 0.2, 0.05][n];
    camLook(cam, hd.clone().add(V(Math.sin(a) * 1.3 + nudge, el * 0.9 + nudge, Math.cos(a) * 1.3)), hd, 34); follow(S, cam);
    return { ...G.grey, grain: 0, vignette: 0, bloom: 0, aberr: 0, set: 'rock' };
  }
  if (v === 'keepers') { // the lantern room close, blazing, the three vanished keepers standing at the glass
    const S = rock(W, t, A.night, { lamp: 1, ang: TK.ang, halo: TK.halo }); S.__cam = cam;
    keepersAtLamp(S, t);
    const c = V(TOWER.x, GF + 1.5, TOWER.z), dir = V(Math.cos(TK.az), 0, Math.sin(TK.az));
    camLook(cam, c.clone().addScaledVector(dir, TK.dist).add(V(0, TK.up, 0)), c.clone().add(V(0, TK.aimUp, 0)).addScaledVector(V(dir.z, 0, -dir.x), TK.side), TK.fov);
    follow(S, cam);
    return { ...G.night, grain: 0.02, vignette: 0.35, sat: 1.1, contrast: 1.15, exposure: TK.exp, bloom: 0.7, thresh: 0.65, set: 'rock' };
  }
  if (v === 'see' || v.startsWith('bigface')) { // one real frame: you on the Kittiwake at night, shocked, staring up at the lit tower (the keepers at the lamp)
    const P = v.startsWith('bigface') ? { ...TH, ...(TBS[+v.slice(7)] || TB) } : TH, bt = { x: OFF.x + P.bx, z: OFF.z + P.bz, h: PI * 0.95, amp: 0.3, sail: false };
    const S = rock(W, t, { ...A.night, sunDir: P.moon }, { lamp: 1, ang: P.ang, halo: 3.5, boat: bt }); S.__cam = cam;
    keepersAtLamp(S, t);
    const y = S.people.you, at = DL(S, 1.5, 1.2), tw = V(TOWER.x, GF + 1.4, TOWER.z);
    const yawT = Math.atan2(tw.x - at.x, tw.z - at.z);
    place(y, at.x, at.y, at.z, yawT + P.turn);
    y.pose({ expr: 'scared', brow: 1, browIn: 0.9, lid: -0.55, open: 0.7, smile: -0.6, pitch: P.pitch, yaw: P.head, tilt: 0.0,
      armL: [-0.1, 0.1], armR: [-0.1, 0.1], elbowL: 0.3, elbowR: 0.3, curl: 0.6 });
    y.lookEyes(P.ex, P.ey); y.group.updateMatrixWorld(true);
    const hd = headOf(y), f = V(Math.sin(yawT), 0, Math.cos(yawT)), side = V(f.z, 0, -f.x);
    const cp = hd.clone().addScaledVector(side, P.cs).addScaledVector(f, P.cf).add(V(0, P.cu, 0));
    const dH = hd.clone().sub(cp).normalize(), dL = tw.clone().sub(cp).normalize();
    camLook(cam, cp, cp.clone().add(dH.multiplyScalar(P.wH).add(dL).normalize()), P.fov);
    S.key.intensity = 0.6; S.key.color.setRGB(0.55, 0.7, 1.0); S.key.position.copy(hd.clone().add(V(0, 4, 0)).addScaledVector(side, P.cs * 4).addScaledVector(f, -3)); S.key.target.position.copy(hd);
    // a soft warm light on the face (the boat's lantern, just off frame): enough to read the eyes, not bright
    S.warm.position.copy(hd.clone().lerp(cp, 0.6).add(V(0, -0.15, 0)).addScaledVector(f, 0.35)); S.warm.intensity = P.face; S.warm.distance = 3;
    // clean sky for the words: hide the Kittiwake's masts, yards and rigging in this one frame
    const deck = at.y + 2.0, bb = new THREE.Box3();
    S.boat.group.updateMatrixWorld(true);
    S.boat.group.traverse((o) => { if ((o.isMesh || o.isLine) && o !== S.boat.group) { bb.setFromObject(o); if (bb.max.y > deck) o.visible = false; } });
    follow(S, cam);
    return { ...G.night, focus: cp.distanceTo(hd), grain: 0.02, vignette: 0.45, sat: 1.05, contrast: 1.12, exposure: 1.35, bloom: 0.55, thresh: 0.7, set: 'rock' };
  }
  const S = rock(W, t, A.night, { lamp: 1, near: true }); S.__cam = cam;
  if (v === 'faceDonald') { // the drowned keeper, staring right at you, eyes pale and lit
    const d = S.ghosts.donald; place(d, 0, GF, 0, 0);
    d.pose({ expr: 'neutral', lid: -0.3, brow: -0.4, browIn: -0.7, open: 0.12, smile: -0.4, pitch: 0.05, armL: [-0.1, 0.1], armR: [-0.1, 0.1], curl: 1 });
    d.lookEyes(0, 0); d.group.updateMatrixWorld(true);
    for (const b of d.eyes || []) {
      const [, ir, pu] = b.children;
      if (ir && ir.material) { ir.material.color.set(0xd8fff4); if (ir.material.emissive) { ir.material.emissive.set(0x7fffe0); ir.material.emissiveIntensity = 2.2; } }
      if (pu) pu.geometry = new THREE.SphereGeometry(0.0326, 40, 10, 0, PI * 2, 0, 0.12).rotateX(PI / 2);
    }
    const hd = headOf(d), f = fwdOf(d), l = V(f.z, 0, -f.x);
    S.key.intensity = 2.2; S.key.color.setRGB(0.6, 0.85, 1.0); S.key.position.copy(hd.clone().add(V(0, 2, 0)).addScaledVector(f, 2).addScaledVector(l, 4)); S.key.target.position.copy(hd);
    S.warm.position.copy(hd.clone().addScaledVector(f, 0.6).addScaledVector(l, -0.9).add(V(0, -0.35, 0))); S.warm.intensity = 3.5;
    const dd = faceCam(cam, d, { dist: 1.25, side: 0.0, up: 0.04, fov: 30, aim: [0, -0.12, 0] }); follow(S, cam);
    return { ...G.night, focus: dd, grain: 0, vignette: 0, sat: 1.15, contrast: 1.3, exposure: 0.95, bloom: 0.45, thresh: 0.9, set: 'rock', cut: d.group };
  }
  // you, terrified, lit from below by a lantern
  const y = S.people.you; place(y, 0, GF, 0, 0);
  y.pose({ expr: 'scared', brow: 1, browIn: 0.95, lid: -0.6, open: 0.85, smile: -0.7, yaw: 0.3, tilt: -0.08, armL: [-0.1, 0.1], armR: [-0.1, 0.1] });
  y.lookEyes(0.7, 0.05); y.group.updateMatrixWorld(true);
  const hd = headOf(y), f = fwdOf(y), l = V(f.z, 0, -f.x);
  S.warm.position.copy(hd.clone().addScaledVector(f, 0.5).add(V(0, -0.55, 0))); S.warm.intensity = 4;
  S.key.intensity = 1.4; S.key.position.copy(hd.clone().add(V(0, 3, 0)).addScaledVector(l, -5).addScaledVector(f, -2)); S.key.target.position.copy(hd);
  const dd = faceCam(cam, y, { dist: 1.3, side: 0.0, up: 0.04, fov: 30, aim: [0, -0.12, 0] }); follow(S, cam);
  return { ...G.night, focus: dd, grain: 0, vignette: 0, sat: 1.15, contrast: 1.2, exposure: 1.3, bloom: 0.4, thresh: 0.9, set: 'rock', cut: y.group };
}
