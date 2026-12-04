// LOST LEGENDS — Episode 003: Don't Answer the Voice in the Fog.
// The edit: every shot with its timing, camera, action and grade. Times (s) line up
// with script/ep3/narration.json ("at" cues) and the Episode 003 mix.
//
// Rules this episode follows so nothing shimmers or z-fights:
//  · decals, papers, plates and keyholes sit millimetres proud of what they lie on
//  · the sun's shadow map is fitted tightly to each shot and snapped to texels
//  · fog banks are additive sprites (no sort order, so no popping); ghosts write depth
//  · documents are filmed face-on, never at grazing angles
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, fbm1 } from '../util.js';
import { floatShip } from '../builders.js';
import { buildSea, buildCabin, fitShadow, CREW_IDS } from './sets.js';
import { buildWisps } from './props.js';

export const DURATION = 302.19;
export const NEAR = { sea: 0.05, cabin: 0.02 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const easeIO = (k) => ease(clamp(k));

export async function buildWorld() {
  const sea = buildSea(), cabin = buildCabin();
  sea.wall = buildWisps(70, 21, 30); sea.scene.add(sea.wall.group);
  return { sea, cabin };
}

// ------------------------------------------------------------------ helpers
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
const shake = (t, a, sp = 1) => V(fbm1(t * 0.9 * sp) * a, fbm1(t * 0.8 * sp + 31) * a * 0.7, fbm1(t * 0.7 * sp + 77) * a);
const SL = (obj, x, y, z) => obj.group.localToWorld(V(x, y, z));
// camera riding the ship: position and target in ship coordinates (+x bow, -z port, deck y = 2)
function shipCam(cam, S, p, q, fov = 40, roll = 0) { camLook(cam, SL(S.ship, p.x, p.y, p.z), SL(S.ship, q.x, q.y, q.z), fov, roll); return cam.position.distanceTo(SL(S.ship, q.x, q.y, q.z)); }
function onShip(S, p, x, z, yaw, y = 2) { p.group.visible = true; p.group.position.copy(SL(S.ship, x, y, z)); p.group.quaternion.copy(S.ship.group.quaternion); p.group.rotateY(yaw); }
function place(p, x, y, z, yaw) { p.group.visible = true; p.group.position.set(x, y, z); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)); }
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// a close-up: the camera in front of a person's face (dist m along where they face, side m to their left)
function faceCam(cam, p, { dist = 1, side = 0.2, up = 0.02, fov = 30, aim = [0, 0, 0] } = {}) {
  p.group.updateMatrixWorld(true);
  const head = p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * p.h, 0));
  const fwd = V(0, 0, 1).applyQuaternion(p.group.quaternion); fwd.y = 0; fwd.normalize();
  const left = V(fwd.z, 0, -fwd.x);
  const cp = head.clone().addScaledVector(fwd, dist).addScaledVector(left, side).add(V(0, up, 0));
  camLook(cam, cp, head.clone().add(V(...aim)), fov);
  return cp.distanceTo(head);
}
function mixA(a, b, k) {
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key] ?? b[key], y = b[key] ?? a[key];
    if (x === undefined) continue;
    o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : lerp(x, y, k);
  }
  return o;
}
const talk = (t, t0, t1, sp = 11) => (t > t0 && t < t1 ? 0.25 + 0.45 * Math.abs(Math.sin((t - t0) * sp)) * (0.6 + 0.4 * Math.sin((t - t0) * 3.1)) : 0);
const blink = (t, ph = 0) => { const x = (t + ph) % 4.1; return x < 0.12 ? Math.sin((x / 0.12) * PI) : 0; };
const breath = (t, ph = 0) => Math.sin(t * 1.6 + ph);
// seated: hips just above the seat (person-scaled), thighs forward, shins down
function SIT(p, seatY, knee = 1.3) { const drop = Math.max(0, knee - 0.09) * 0.09; return { legL: -1.32, legR: -1.27, kneeL: knee, kneeR: knee - 0.05, bob: seatY / p.h + 0.1 - 0.74 + drop }; }
// hands over the ears (wax)
const EARS = { armL: [-0.35, 1.05, 0.2], armR: [-0.35, 1.05, 0.2], elbowL: 2.3, elbowR: 2.3, wristL: 0.3, wristR: 0.3 };

// ship geometry (buildShip: L = 30, deck y = 2, rail top y = 3)
const half = (x) => { const u = x / 30 + 0.5; const f = u < 0.6 ? 0.8 + 0.2 * Math.sin((PI / 2) * (u / 0.6)) : Math.pow(Math.cos((PI / 2) * (u - 0.6) / 0.4), 0.8); return 4 * Math.max(f, 0.015); };
const MAST = V(1.8, 2, 0);       // mainmast foot
const HAL_D = 0.6;               // Haldor's centre, aft of the mast
const PIKE_X = -3.2;             // Pike's place at the port rail
const SHIP0 = { x: 0, z: 0, h: 0.0 };

// ------------------------------------------------------------------ light
const A = {
  grey: { // Newfoundland, a cold clear day
    zenith: [0.16, 0.22, 0.32], horizon: [0.55, 0.6, 0.64], fog: [0.48, 0.52, 0.56], fogDensity: 0.005,
    sunDir: [0.5, 0.32, -0.6], sunColor: [1.3, 1.2, 1.05], sunSize: 1.4, cloud: [0.62, 0.64, 0.68], cloudCover: 0.55, horizonFog: 0.25,
    amp: 0.2, light: [0.95, 0.95, 0.95], lightIntensity: 1.6, sky: [0.55, 0.62, 0.72], ground: [0.22, 0.22, 0.22], hemi: 1.0,
    deep: [0.008, 0.03, 0.045], sss: [0.02, 0.07, 0.08],
  },
  white: { // the fog by day: white, flat, shadowless
    zenith: [0.5, 0.53, 0.56], horizon: [0.6, 0.62, 0.64], fog: [0.6, 0.62, 0.64], fogDensity: 0.035,
    sunDir: [0.4, 0.6, -0.5], sunColor: [0.8, 0.8, 0.8], sunSize: 3, cloud: [0.6, 0.62, 0.64], cloudCover: 0.9, horizonFog: 0.7,
    amp: 0.05, light: [0.85, 0.88, 0.92], lightIntensity: 0.45, sky: [0.8, 0.83, 0.88], ground: [0.35, 0.36, 0.38], hemi: 1.25,
    deep: [0.02, 0.04, 0.05], sss: [0.03, 0.06, 0.07],
  },
  night: { // fog at night: black water, a dim moon somewhere above
    zenith: [0.012, 0.016, 0.024], horizon: [0.05, 0.06, 0.072], fog: [0.05, 0.06, 0.072], fogDensity: 0.03,
    sunDir: [0.4, 0.45, -0.8], sunColor: [0.2, 0.25, 0.32], sunSize: 2, cloud: [0.05, 0.06, 0.07], cloudCover: 0.8, horizonFog: 0.5,
    amp: 0.06, light: [0.42, 0.52, 0.72], lightIntensity: 0.28, sky: [0.22, 0.27, 0.36], ground: [0.02, 0.02, 0.03], hemi: 0.32,
    deep: [0.003, 0.008, 0.012], sss: [0.0, 0.015, 0.02],
  },
  dawn: { // grey morning fog after a night
    zenith: [0.2, 0.23, 0.28], horizon: [0.36, 0.39, 0.43], fog: [0.36, 0.39, 0.43], fogDensity: 0.03,
    sunDir: [-0.7, 0.2, -0.4], sunColor: [0.7, 0.65, 0.6], sunSize: 3, cloud: [0.35, 0.38, 0.42], cloudCover: 0.85, horizonFog: 0.6,
    amp: 0.05, light: [0.7, 0.74, 0.8], lightIntensity: 0.5, sky: [0.55, 0.6, 0.68], ground: [0.15, 0.16, 0.18], hemi: 1.0,
    deep: [0.01, 0.025, 0.035], sss: [0.02, 0.04, 0.05],
  },
  lift: { // the ninth day: the fog lifting, low gold sun
    zenith: [0.16, 0.26, 0.42], horizon: [0.8, 0.72, 0.6], fog: [0.72, 0.68, 0.62], fogDensity: 0.009,
    sunDir: [-0.85, 0.2, -0.3], sunColor: [1.8, 1.35, 0.9], sunSize: 1.4, cloud: [0.8, 0.72, 0.65], cloudCover: 0.4, horizonFog: 0.35,
    amp: 0.1, light: [1.0, 0.85, 0.66], lightIntensity: 2.0, sky: [0.55, 0.62, 0.75], ground: [0.25, 0.22, 0.2], hemi: 0.9,
    deep: [0.01, 0.04, 0.06], sss: [0.03, 0.09, 0.1],
  },
};
const fog = (a, d) => ({ ...a, fogDensity: d });
// grades: cold, blue-grey, low saturation; warmth only from lanterns
const G = {
  day: { tint: [0.95, 0.99, 1.04], sat: 0.7, contrast: 1.08, vignette: 0.45 },
  white: { tint: [0.97, 0.99, 1.02], sat: 0.55, contrast: 1.02, vignette: 0.5 },
  night: { tint: [0.84, 0.94, 1.12], sat: 0.75, contrast: 1.12, vignette: 0.62, exposure: 1.15 },
  dawn: { tint: [0.92, 0.97, 1.05], sat: 0.55, contrast: 1.06, vignette: 0.55, exposure: 1.35 },
  lamp: { tint: [1.04, 0.98, 0.92], sat: 0.85, contrast: 1.1, vignette: 0.6 },
  lift: { tint: [1.04, 1.0, 0.95], sat: 0.85, contrast: 1.06, vignette: 0.45 },
  page: { tint: [1.04, 0.99, 0.92], sat: 0.7, contrast: 1.08, vignette: 0.55, exposure: 1.5 },
};

// ------------------------------------------------------------------ set dressing per frame
function sea(W, t, atmo, o = {}) {
  const S = W.sea, U = S.U;
  const { wind = 0.15, sway = 0.25, ship = SHIP0, shipOn = true, lanterns = 0, lampGlow = 1, wisps = 0, wispColor = atmo.fog.map((c) => c * 1.4), tt = t } = o;
  S.atmosphere(atmo);
  U.uTime.value = tt; U.uFlash.value = 0;
  S.ship.group.visible = shipOn;
  if (shipOn) { floatShip(S.ship, ship.x, ship.z, ship.h, tt, U.uAmp.value, {}); S.ship.update(tt, wind, sway); S.ship.group.updateMatrixWorld(true); }
  U.uHull.value[0].set(ship.x, ship.z, ship.h, shipOn ? 1 : 0); U.uHull.value[1].set(0, 0, 0, 0);
  S.ship.lanterns.forEach((l, k) => l.set(lanterns * (0.92 + 0.08 * Math.sin(t * 9 + k * 3))));
  if (shipOn && lanterns) {
    U.uLamp.value[0].set(...SL(S.ship, S.ship.xAt(0) - 0.6, S.ship.topY(0) + 0.6, 0).toArray(), lanterns * lampGlow);
    U.uLamp.value[1].set(...SL(S.ship, S.ship.xAt(0.56) + 0.5, S.ship.deckY + 3, 0).toArray(), lanterns * 0.8 * lampGlow);
  } else U.uLamp.value.forEach((l) => l.set(0, 0, 0, 0));
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uBeast.value.set(0, 0, 0, 0); U.uRipple.value.set(0, 0, 0, 0);
  S.schooner.group.visible = false;
  Object.values(S.people).forEach((p) => { p.group.visible = false; p.head.visible = true; p.pose(); });
  S.ghosts.forEach((g) => g.set(0)); S.child.set(0); S.ghostGlow.material.opacity = 0;
  S.wisps.update(t, ship.x, ship.z, { k: wisps * 0.3, color: wispColor }); S.wall.update(t, 0, 0, { k: 0 });
  S.railLantern.group.visible = false; S.railLantern.set(0); S.handLantern.group.visible = false; S.handLantern.set(0);
  S.lashing.visible = false; S.pistol.visible = false; S.book.visible = false; S.bandana.visible = false; S.scarf.visible = false; S.crate.visible = false;
  S.moonGlow.material.opacity = 0; S.key.intensity = 0; S.hook.visible = false;
  return S;
}
// a warm fill, as if from a lantern just out of frame
function key(S, w, k = 1) { S.key.intensity = 2.2 * k; S.key.position.copy(w); }
function moon(S, cam, op = 0.35) { S.moonGlow.material.opacity = op; S.moonGlow.position.copy(cam.position).addScaledVector(S.U.uSunDir.value, 700); }
// Pike's lantern on its hook above the port rail
function railLantern(S, t, k = 1, swing = 0, x = PIKE_X - 0.75) {
  const L = S.railLantern; L.group.visible = true; L.set(k * (0.93 + 0.07 * Math.sin(t * 13) * Math.sin(t * 7.3)));
  L.group.position.copy(SL(S.ship, x, 3.74, -half(x) - 0.2)); L.group.quaternion.copy(S.ship.group.quaternion);
  S.hook.visible = true; S.hook.position.copy(SL(S.ship, x, 2.98, -half(x) + 0.06)); S.hook.quaternion.copy(S.ship.group.quaternion);
  L.pivot.rotation.set(Math.sin(t * 2.6) * 0.32 * swing * Math.exp(-0.0 * t), 0, Math.sin(t * 2.6 + 0.4) * 0.12 * swing);
  return L.group.position;
}
function ghost(S, i, wx, wz, op, o = {}) { const g = i === 'child' ? S.child : S.ghosts[i]; g.set(op, o); place({ group: g.group }, wx, (o.y ?? -0.15), wz, o.yaw ?? 0); g.group.visible = op > 0.002; return g; }
function lash(S, state) {
  S.lashing.visible = true; S.lashing.position.copy(SL(S.ship, MAST.x, MAST.y, MAST.z)); S.lashing.quaternion.copy(S.ship.group.quaternion);
  if (!S.lashing.userData.built) { S.lashing.userData.build(HAL_D, [[0.92, 0.3, 0.5], [1.16, 0.3, 0.55], [1.4, 0.28, 0.56]]); S.lashing.userData.built = true; }
  S.lashing.userData.state(state);
}
function ripple(S, wx, wz, age, h = 0.08) { S.U.uRipple.value.set(wx, wz, Math.max(0, age), age > 0 ? h * Math.exp(-age * 0.12) : 0); }
// the crew on deck at night: who is still aboard
function crewAt(S, t, ids, spots, extra = {}) {
  ids.forEach((id, i) => { const [x, z, yaw, pose] = spots[i]; onShip(S, S.people[id], x, z, yaw); S.people[id].pose({ breath: breath(t, i), blink: blink(t, i * 1.3), ...pose, ...(extra[id] || {}) }); });
}

function cabin(W, t, { night = 1 } = {}) {
  const C = W.cabin; C.update(t);
  Object.values(C.people).forEach((p) => { p.group.visible = false; p.pose(); });
  C.logbook.position.set(0, C.DY, 0.1); C.logbook.rotation.set(0, 0, 0); C.logbook.userData.setPages('captain', 'blank'); C.logbook.visible = true;
  C.cameo.visible = false; C.key.visible = false;
  C.casement.rotation.set(0, 0, 0); C.fogIn.update(t, -0.6, -3.6, { k: 0 });
  C.candle.group.visible = night > 0.5; C.candleLight.intensity *= night;
  C.hang.set(night ? 0.8 : 0.0); C.hang.group.position.set(1.3, 2.3, 0.3);
  C.paneMat.color.setRGB(...(night ? [0.06, 0.07, 0.09] : [0.42, 0.46, 0.52]));
  C.outside.material.color.setRGB(...(night ? [0.05, 0.06, 0.075] : [0.36, 0.4, 0.46]));
  C.winLight.intensity = night ? 2 : 16; C.hemi.intensity = night ? 0.12 : 0.9;
  C.fLantern.set(0);
  C.scene.fog.density = 0.03;
  return C;
}
function fcsle(W, t) {
  const C = W.cabin; C.update(t);
  Object.values(C.people).forEach((p) => { p.group.visible = false; p.pose(); });
  C.fLantern.set(0.95 + 0.05 * Math.sin(t * 9)); C.hang.set(0); C.candle.group.visible = false; C.candleLight.intensity = 0;
  C.hemi.intensity = 0.1; C.winLight.intensity = 0; C.beanie.visible = false;
  return C;
}
const FX = (x, y, z) => V(40 + x, y, z); // fo'c'sle coordinates
// the evening the rule was told: who sits where (bench tops at y = 0.495)
const BENCH = 0.495, NB = -1.18, SB = 0.38;
const TABLE_SEATS = {
  cook: [0.0, NB, 0], lookout: [-0.85, NB, 0], navigator: [0.85, NB, 0],
  boy: [-0.3, SB, PI], sailor: [0.45, SB, PI], bosun: [-1.1, SB, PI], mate: [1.0, SB, PI],
};
function supper(C, t, mood = {}) {
  for (const [id, [x, z, yaw]] of Object.entries(TABLE_SEATS)) {
    const p = C.people[id]; place(p, 40 + x, 0, z, yaw);
    p.pose({ ...SIT(p, BENCH), armL: [-0.75, 0.12], armR: [-0.75, 0.12], elbowL: 0.9, elbowR: 0.9, lean: 0.12, breath: breath(t, x * 3), blink: blink(t, x * 2), ...(mood[id] || {}) });
  }
}

// the cabin, night six: the captain and Finn at the table
function captainAndFinn(C, t, { cap = {}, boy = {} } = {}) {
  const c = C.people.captain, b = C.people.boy;
  place(c, 0, 0, -1.66, 0); c.pose({ ...SIT(c, 0.525), armL: [-0.9, 0.15], armR: [-0.9, 0.15], elbowL: 0.75, elbowR: 0.75, lean: 0.15, breath: breath(t), blink: blink(t), ...cap });
  place(b, 0, 0, -0.14, PI); b.pose({ ...SIT(b, 0.525), armL: [-0.8, 0.12], armR: [-0.8, 0.12], elbowL: 0.9, elbowR: 0.9, lean: 0.1, breath: breath(t, 2), blink: blink(t, 1.7), ...boy });
}

// ------------------------------------------------------------------ the edit
const SHOTS_RAW = [
  // =============================================================== cold open
  { t0: 0, t1: 6.0, set: 'sea', name: 'Open · Fog on black water',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.045), { shipOn: false, wisps: 0.6 });
      const p = V(lerp(-20, -8, k), 1.4, 30);
      camLook(cam, p, p.clone().add(V(6, -0.4, -20)), 44); moon(S, cam, 0.25);
      return { ...G.night, focus: 20, bloom: 0.6, fade: 1 - smooth(0.2, 2.6, t) };
    } },
  { t0: 6.0, t1: 13.4, set: 'sea', name: 'Open · A lantern in the fog',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.034), { lanterns: 1, lampGlow: 0, wisps: 0.7 });
      const L = railLantern(S, t, 1, 0.2);
      const p = V(lerp(-32, -26, k), 1.2, lerp(-34, -30, k));
      camLook(cam, p, V(-2, 4, -2), 36); moon(S, cam, 0.2);
      // the voice: something pale, far out, behind the camera's line
      ghost(S, 0, -14, -30, 0.25 * smooth(8.5, 11.5, t), { t, sway: 1, yaw: faceTo(-14, -30, 0, 0) });
      fitShadow(S, V(0, 3, 0), 18);
      return { ...G.night, focus: p.distanceTo(L), aperture: 0.15, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 13.4, t1: 17.1, set: 'sea', name: 'Open · You do not answer',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.05), { shipOn: false, wisps: 0.5 });
      const g = ghost(S, 0, 0, 0, 0.55 * smooth(13.4, 14.6, t) * (1 - smooth(16.0, 17.0, t)), { t, sway: 1, reach: smooth(14.2, 16.0, t) * 0.8, yaw: 0 });
      const p = V(0.3, lerp(1.2, 1.3, k), lerp(9.5, 8.2, k));
      camLook(cam, p, V(0, 1.15, 0), 34);
      S.ghostGlow.material.opacity = 0.2 * g.mat.opacity; S.ghostGlow.position.set(0, 1.2, -0.5); S.ghostGlow.scale.setScalar(5);
      return { ...G.night, focus: 9, aperture: 0.3, bloom: 1.0, thresh: 0.5, exposure: 1.4 };
    } },
  { t0: 17.1, t1: 20.6, set: 'sea', name: 'Open · The Margaret Hale, 1751',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.grey, 0.012), { wind: 0.5, wisps: 0.25, ship: { x: lerp(0, 3, k), z: 0, h: 0 } });
      const c = SL(S.ship, -6, 6, 0), p = V(lerp(-48, -42, k), lerp(10, 8, k), lerp(32, 26, k));
      camLook(cam, p, c, 38); fitShadow(S, SL(S.ship, 0, 4, 0), 20);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.1, bloom: 0.35, fade: 1 - smooth(17.1, 17.8, t) };
    } },
  { t0: 20.6, t1: 23.6, set: 'sea', name: 'Open · Her name on the transom',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.grey, 0.012), { wind: 0.5, wisps: 0.25 });
      const c = SL(S.ship, -15.2, 2.55, 0);
      const d = shipCam(cam, S, V(lerp(-24, -22.5, k), 2.4, lerp(-3.5, -2.5, k)), V(-15.2, 2.55, 0), 30);
      fitShadow(S, c, 8);
      return { ...G.day, focus: d, aperture: 0.25, bloom: 0.35 };
    } },
  { t0: 23.6, t1: 26.5, set: 'sea', name: 'Open · Into the fog',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, lerp(0.012, 0.028, k)), { wind: 0.4, ship: { x: lerp(0, 6, k), z: 0, h: 0 }, wisps: 0.4 });
      const p = V(-46, 3.2, 8), c = SL(S.ship, 4, 6, 0);
      camLook(cam, p, c, 40); fitShadow(S, SL(S.ship, 0, 4, 0), 20);
      return { ...G.white, focus: 40, bloom: 0.3 };
    } },
  { t0: 26.5, t1: 30.2, set: 'sea', name: 'Open · Only one came out',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, 0.05), { wind: 0.0, wisps: 0.4 });
      const b = S.people.boy; onShip(S, b, -2, -2.8, PI + 0.25);
      b.pose({ expr: 'sad', brow: 0.2, lid: 0.25, look: [0, -0.05], armL: [-0.45, 0.1], armR: [-0.45, 0.1], elbowL: 1.4, elbowR: 1.4, breath: breath(t), blink: blink(t) * 0.0 });
      const d = shipCam(cam, S, V(-2 + lerp(0.15, 0.05, k), 3.25, -2.8 - lerp(1.55, 1.2, k)), V(-2, 3.22, -2.8), 30);
      return { ...G.white, focus: d, aperture: 0.6, bloom: 0.3, fade: smooth(29.4, 30.2, t) };
    } },
  // title over the fog bank
  { t0: 30.2, t1: 38.5, set: 'sea', name: 'Title',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.05), { shipOn: false, wisps: 0.9 });
      const p = V(lerp(-6, 6, k), 1.6, 20);
      camLook(cam, p, p.clone().add(V(0, 0.2, -10)), 44); moon(S, cam, 0.3);
      return { ...G.night, focus: 12, bloom: 0.7, exposure: 1.2, fade: Math.max(1 - smooth(30.2, 31.2, t), smooth(37.8, 38.5, t)) };
    } },

  // =============================================================== II · the rule
  { t0: 38.5, t1: 46.2, set: 'sea', name: 'II · A fishing ship out of Marblehead',
    run(W, t, k, cam) {
      const S = sea(W, t, A.grey, { wind: 0.7, ship: { x: lerp(-6, 4, k), z: 0, h: 0.05 }, wisps: 0 });
      const a = lerp(0.9, 0.55, easeIO(k)), R = lerp(52, 42, easeIO(k)), c = SL(S.ship, 0, 5, 0);
      const p = c.clone().add(V(Math.cos(a) * R, lerp(16, 9, easeIO(k)), Math.sin(a) * R));
      camLook(cam, p, c, 40); fitShadow(S, c, 22);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.1, bloom: 0.35, fade: 1 - smooth(38.5, 39.3, t) };
    } },
  { t0: 46.2, t1: 51.9, set: 'sea', name: 'II · Captain Elias Crane',
    run(W, t, k, cam) {
      const S = sea(W, t, A.grey, { wind: 0.7 });
      const c = S.people.captain; onShip(S, c, -12.2, 0, PI / 2, 4.75);
      c.pose({ expr: 'determined', armL: [-1.05, 0.05], armR: [-1.05, 0.05], elbowL: 0.6, elbowR: 0.6, curl: 0.8, look: [0.1, 0.05], breath: breath(t), blink: blink(t), yaw: Math.sin(t * 0.3) * 0.15 });
      const d = shipCam(cam, S, V(lerp(-9.0, -9.4, k), 6.7, lerp(-1.6, -1.2, k)), V(-12.2, 6.55, 0), 34);
      fitShadow(S, SL(S.ship, -11.4, 5.5, 0), 5);
      return { ...G.day, focus: d, aperture: 0.6, bloom: 0.35 };
    } },
  { t0: 51.9, t1: 57.3, set: 'sea', name: 'II · Finn, the cabin boy',
    run(W, t, k, cam) {
      const S = sea(W, t, A.grey, { wind: 0.7 });
      const b = S.people.boy; onShip(S, b, 3.2, 1.6, 0.45);
      const s = Math.sin(t * 2.2);
      b.pose({ expr: 'happy', smile: 0.6, armL: [-0.9 - 0.2 * s, 0.1], armR: [-0.7 + 0.2 * s, 0.15], elbowL: 1.1, elbowR: 1.1, lean: 0.12, look: [0.3, -0.25], pitch: 0.2, breath: breath(t), blink: blink(t) });
      const d = shipCam(cam, S, V(lerp(4.6, 4.3, k), 3.0, lerp(3.4, 3.1, k)), V(3.2, 2.95, 1.6), 34);
      fitShadow(S, SL(S.ship, 3.2, 3, 1.6), 5);
      return { ...G.day, focus: d, aperture: 0.6, bloom: 0.35 };
    } },
  { t0: 57.3, t1: 61.3, set: 'cabin', name: "II · Moss tells the rule",
    run(W, t, k, cam) {
      const C = fcsle(W, t); supper(C, t, { cook: { expr: 'worried', lean: 0.25, armR: [-1.2, 0.2], elbowR: 1.2, wristR: -0.3, mouth: talk(t, 57.4, 61.2, 9), look: [0.2, -0.05] }, boy: { expr: 'awe', look: [0, 0.1] } });
      const c = FX(0.0, 1.3, NB), p = FX(lerp(0.9, 0.7, k), 1.25, lerp(0.35, 0.2, k));
      camLook(cam, p, c, 34);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.8, bloom: 0.6, thresh: 0.8 };
    } },
  { t0: 61.3, t1: 63.9, set: 'cabin', name: 'II · Finn laughed. So did the crew',
    run(W, t, k, cam) {
      const C = fcsle(W, t), L = (ph) => 0.4 + 0.5 * Math.abs(Math.sin(t * 12 + ph));
      supper(C, t, { boy: { expr: 'happy', open: L(0), lean: -0.05, pitch: -0.15 }, sailor: { expr: 'happy', open: L(1), lean: -0.1, pitch: -0.2 }, bosun: { expr: 'happy', open: L(2), pitch: -0.25, lean: -0.15 },
        lookout: { expr: 'happy', open: L(3) * 0.6 }, navigator: { expr: 'happy', smile: 0.5 }, mate: { expr: 'happy', smile: 0.7 }, cook: { expr: 'sad', look: [-0.2, -0.1] } });
      const c = FX(-0.2, 1.12, SB), p = FX(lerp(-0.55, -0.5, k), 1.3, lerp(-0.7, -0.6, k));
      camLook(cam, p, c, 40);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.5, bloom: 0.6, thresh: 0.8 };
    } },
  { t0: 63.9, t1: 67.7, set: 'sea', name: 'II · By morning, nobody was laughing',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, 0.012), { wind: 0.3, wisps: 0 });
      crewAt(S, t, ['sailor', 'bosun', 'boy', 'lookout'], [[-1.5, -half(-1.5) + 0.62, PI, {}], [-0.3, -half(-0.3) + 0.64, PI, {}], [0.8, -half(0.8) + 0.6, PI, {}], [2.0, -half(2.0) + 0.62, PI, {}]],
        { sailor: { armL: [-0.8, 0.05], armR: [-0.8, 0.05], elbowL: 0.5, elbowR: 0.5, lean: 0.08 }, bosun: { armL: [0, 0.05], armR: [0, 0.05] }, boy: { expr: 'worried' }, lookout: { armR: [-2.4, 0.1], elbowR: 0.5, pitch: 0.05 } });
      S.wall.update(t, 0, 0, { k: 0 }); fogWall(S, t, lerp(-70, -55, k));
      const d = shipCam(cam, S, V(lerp(0.4, 0.2, k), 3.4, 2.0), V(0.3, 2.9, -12), 40);
      fitShadow(S, SL(S.ship, 0.3, 3, -3), 6);
      return { ...G.white, focus: 4, aperture: 0.1, bloom: 0.3 };
    } },
  { t0: 67.7, t1: 72.0, set: 'sea', name: 'II · The fog came in like a wall',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.grey, lerp(0.005, 0.01, k)), { wind: 0.25 });
      fogWall(S, t, lerp(-60, -10, easeIO(k)));
      const p = V(30, 14, 46), c = V(-8, 4, -10);
      camLook(cam, p, c, 44); fitShadow(S, SL(S.ship, 0, 4, 0), 20);
      return { ...G.day, focus: 50, bloom: 0.3 };
    } },
  { t0: 72.0, t1: 75.4, set: 'sea', name: "II · Couldn't see his own hands",
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, lerp(0.25, 1.6, easeIO(k))), { wind: 0.1 });
      const p = S.people.sailor; onShip(S, p, 0, -1.5, PI);
      p.pose({ armR: [-1.45, 0.05], elbowR: 0.35, wristR: 0.3, armL: [-0.2, 0.05], curlR: 0.15 });
      p.head.visible = false; p.group.updateMatrixWorld(true);
      const hand = p.arms[1].userData.grip.getWorldPosition(V(0, 0, 0));
      const eye = p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * p.h, 0));
      camLook(cam, eye, hand.clone().add(V(0, -0.02, 0)), 50);
      return { ...G.white, focus: eye.distanceTo(hand), aperture: 0.6, bloom: 0.3 };
    } },
  { t0: 75.4, t1: 81.0, set: 'sea', name: 'II · The sails went slack',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, 0.028), { wind: lerp(0.5, 0.0, smooth(75.6, 78.5, t)), sway: 0.1, wisps: 0.5 });
      const d = shipCam(cam, S, V(-4, 3.0, 2.6), V(2.5, lerp(14, 16, k), -0.5), 44);
      fitShadow(S, SL(S.ship, 1.8, 12, 0), 12);
      return { ...G.white, focus: d, bloom: 0.3 };
    } },
  { t0: 81.0, t1: 85.3, set: 'sea', name: 'II · Drifting, blind',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.white, 0.032), { wind: 0.0, sway: 0.05, wisps: 0.6, ship: { x: 0, z: 0, h: lerp(0, 0.06, k) } });
      const p = V(-14, 1.0, lerp(30, 27, k)); camLook(cam, p, V(0, 6, 0), 40); fitShadow(S, V(0, 4, 0), 20);
      return { ...G.white, focus: 30, bloom: 0.3, fade: smooth(84.6, 85.3, t) };
    } },

  // =============================================================== III · the first night
  { t0: 85.3, t1: 88.9, set: 'sea', name: 'III · Jonah Pike had the first watch',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      pike(S, t, {});
      const L = railLantern(S, t, 1, 0.15);
      const d = shipCam(cam, S, V(lerp(-6.5, -6.0, k), 3.9, lerp(-0.8, -1.2, k)), V(PIKE_X + 0.2, 3.4, -half(PIKE_X) + 0.6), 36);
      fitShadow(S, SL(S.ship, PIKE_X, 3, -3), 6); moon(S, cam, 0.2);
      return { ...G.night, focus: d, aperture: 0.3, bloom: 0.9, thresh: 0.6, fade: 1 - smooth(85.3, 86.1, t) };
    } },
  { t0: 88.9, t1: 95.5, set: 'sea', name: 'III · A woman singing',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.6 });
      const turn = smooth(90.0, 92.5, t);
      pike(S, t, { yaw: lerp(0, -0.5, turn), expr: turn > 0.5 ? 'awe' : 'neutral', look: [lerp(0, -0.5, turn), 0], brow: 0.3 * turn });
      railLantern(S, t, 1, 0.15);
      const d = faceCam(cam, S.people.sailor, { dist: lerp(1.5, 1.3, k), side: -0.7, up: 0.05, fov: 32 });
      moon(S, cam, 0.15);
      return { ...G.night, focus: d, aperture: 0.6, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 95.5, t1: 100.3, set: 'sea', name: 'III · Then she called his name',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.6 });
      pike(S, t, { expr: 'awe', look: [0, 0], lean: 0.12 });
      railLantern(S, t, 1, 0.15);
      const gx = PIKE_X - 6, gz = -half(PIKE_X) - 24, gw = SL(S.ship, gx, 0, gz);
      ghost(S, 0, gw.x, gw.z, 0.42 * smooth(95.6, 98.0, t), { t, sway: 1, reach: smooth(97.2, 99.5, t) * 0.7, yaw: faceTo(gw.x, gw.z, 0, 0) });
      const d = shipCam(cam, S, V(PIKE_X + 0.9, 3.75, -half(PIKE_X) + 1.4), V(gx, 1.2, gz), 32);
      S.ghostGlow.material.opacity = 0.25 * smooth(95.6, 98.0, t); S.ghostGlow.position.set(gw.x, 1.2, gw.z); S.ghostGlow.scale.setScalar(7);
      return { ...G.night, focus: 26, aperture: 0.2, bloom: 1.0, thresh: 0.5, exposure: 1.4 };
    } },
  { t0: 100.3, t1: 107.3, set: 'sea', name: "III · His mother's voice",
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      pike(S, t, { expr: 'sad', brow: 0.7, open: 0.15, look: [0.05, -0.05], lean: 0.1, pitch: 0.05 });
      railLantern(S, t, 1, 0.15);
      const d = faceCam(cam, S.people.sailor, { dist: lerp(1.2, 1.05, k), side: 0.2, up: -0.02, fov: 30 }); key(S, SL(S.ship, PIKE_X - 0.8, 3.4, -half(PIKE_X) - 0.3), 0.8);
      return { ...G.night, focus: d, aperture: 0.8, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 107.3, t1: 112.9, set: 'sea', name: 'III · He leaned over the rail. And he answered',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      const lean = smooth(107.5, 110.0, t);
      pike(S, t, { expr: t > 110.2 ? 'awe' : 'sad', open: talk(t, 110.27, 111.0, 7), lean: lerp(0.1, 0.55, lean), pitch: lerp(0.0, 0.35, lean), armL: [-0.9 - 0.3 * lean, 0.25], armR: [-0.9 - 0.3 * lean, 0.25], elbowL: 0.5, elbowR: 0.5 });
      railLantern(S, t, 1, 0.15);
      const d = shipCam(cam, S, V(PIKE_X + 4.2, 3.1, -half(PIKE_X) + 2.6), V(PIKE_X - 0.1, 3.2, -half(PIKE_X) + 0.3), 34);
      fitShadow(S, SL(S.ship, PIKE_X, 3, -3), 6);
      return { ...G.night, focus: d, aperture: 0.35, bloom: 0.9, thresh: 0.6, fade: smooth(112.4, 112.9, t) };
    } },
  { t0: 112.9, t1: 116.8, set: 'sea', name: 'III · One splash',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      // the others come running up the deck
      const run = smooth(112.9, 116.6, t);
      [['bosun', -0.6, 0.7], ['mate', 0.4, -0.3], ['captain', -1.4, -0.9], ['boy', 1.2, 0.2]].forEach(([id, dx, dz], i) => {
        const x = lerp(-10.5 - i * 0.8, PIKE_X - 2.2 + dx * 0.7, run), z = lerp(0.8 + dz, -half(PIKE_X) + 1.5 + dz * 0.6, run);
        onShip(S, S.people[id], x, z, faceTo(x, z, PIKE_X, -half(PIKE_X)) + 0.0);
        S.people[id].walk(t * 11 + i, 1 - smooth(0.85, 1, run) * 0.9, { expr: 'scared' });
      });
      railLantern(S, t, 1, 1.0);
      const d = shipCam(cam, S, V(PIKE_X + 0.6, 3.7, -half(PIKE_X) + 0.5), V(-8.5, 3.0, 0.5), 38);
      fitShadow(S, SL(S.ship, -5, 3, -1), 9);
      return { ...G.night, focus: 6, aperture: 0.2, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 116.8, t1: 119.6, set: 'sea', name: 'III · Only his lantern, still swinging',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      const L = railLantern(S, t, 1, 1.0);
      const lx = PIKE_X - 0.75;
      const d = shipCam(cam, S, V(lx + 1.5, 3.55, -half(lx) + 0.5 - lerp(0, 0.2, k)), V(lx, 3.42, -half(lx) - 0.2), 32);
      return { ...G.night, focus: d, aperture: 0.6, bloom: 1.0, thresh: 0.6 };
    } },
  { t0: 119.6, t1: 126.3, set: 'sea', name: 'III · Ripples on black water',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.025), { lanterns: 1, wisps: 0.25 });
      const L = railLantern(S, t, 1.4, 0.6);
      const w = SL(S.ship, PIKE_X + 0.5, 0, -half(PIKE_X) - 3.2);
      ripple(S, w.x, w.z, t - 118.8, 0.35);
      const d = shipCam(cam, S, V(PIKE_X + 1.2, 4.8, -half(PIKE_X) + 0.2), V(PIKE_X + 0.5, -0.3, -half(PIKE_X) - 3.2 - lerp(0, 0.4, k)), 40);
      return { ...G.night, focus: d, aperture: 0.2, bloom: 0.9, thresh: 0.6, fade: smooth(125.6, 126.3, t) };
    } },

  // =============================================================== IV · the second night
  { t0: 126.3, t1: 131.3, set: 'sea', name: 'IV · Not one. Dozens',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.02), { lanterns: 1, wisps: 0.5 });
      const n = Math.round(lerp(1, 16, smooth(128.4, 130.4, t)));
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4 + 0.5, r = 13 + (i * 7.3) % 8;
        const x = Math.cos(a) * r * 1.3, z = Math.sin(a) * r;
        ghost(S, i, x, z, i < n ? 0.5 * (i === 0 ? smooth(126.6, 128.4, t) : smooth(0, 1, (t - 128.4 - i * 0.12) * 1.5)) : 0, { t: t + i, sway: 1, reach: (i % 3 === 0) * 0.6, yaw: faceTo(x, z, 0, 0) });
      }
      const n0 = 0; const a = lerp(2.2, 2.45, k), p = V(Math.cos(a) * 24, lerp(11, 9, k), Math.sin(a) * 24);
      camLook(cam, p, V(0, 1.5, 0), 50); moon(S, cam, 0.2); fitShadow(S, V(0, 3, 0), 18);
      return { ...G.night, focus: 34, bloom: 0.9, thresh: 0.6, exposure: 1.4, fade: 1 - smooth(126.3, 127.1, t) };
    } },
  { t0: 131.3, t1: 134.7, set: 'sea', name: 'IV · Wives. Mothers. Brothers',
    run(W, t, k, cam) { return listen(W, t, k, cam, 'navigator', { expr: 'scared', look: [-0.3, 0], brow: 0.9 }, -6.0, 0.4); } },
  { t0: 134.7, t1: 136.6, set: 'sea', name: 'IV · Everyone heard someone',
    run(W, t, k, cam) { return listen(W, t, k, cam, 'lookout', { expr: 'awe', look: [0.3, 0.05], open: 0.2 }, 5.2, -0.8); } },
  { t0: 136.6, t1: 138.5, set: 'sea', name: 'IV · Someone different',
    run(W, t, k, cam) { return listen(W, t, k, cam, 'mate', { expr: 'sad', look: [-0.2, -0.05], brow: 0.6 }, -1.0, 1.4); } },
  { t0: 138.5, t1: 143.5, set: 'sea', name: 'IV · Candle wax',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      const up = (d) => smooth(139.0 + d, 140.6 + d, t);
      const ears = (d) => mixA({ armL: [0, 0.05], armR: [0, 0.05], elbowL: 0.15, elbowR: 0.15, wristL: 0, wristR: 0 }, EARS, up(d));
      crewAt(S, t, ['lookout', 'navigator', 'mate', 'cook', 'boy'], [[-1.8, 1.0, -PI / 2 - 0.3, {}], [-2.3, -0.6, -PI / 2 + 0.25, {}], [-3.4, 1.6, -PI / 2 - 0.6, {}], [-3.6, -1.2, -PI / 2 + 0.5, {}], [-2.6, 0.4, -PI / 2, {}]],
        { lookout: { ...ears(0), expr: 'worried' }, navigator: { ...ears(0.4), expr: 'scared' }, mate: { ...ears(0.2), expr: 'determined' }, cook: { ...ears(0.6), expr: 'worried' }, boy: { ...ears(0.9), expr: 'scared' } });
      const c = S.people.captain; onShip(S, c, -6.2, 0.2, PI / 2);
      c.pose({ expr: 'angry', armR: [-1.3, 0.3], elbowR: 0.2, breath: breath(t), blink: blink(t) });
      const d = shipCam(cam, S, V(lerp(-5.0, -4.8, k), 3.7, lerp(2.5, 2.2, k)), V(-2.6, 3.4, 0.3), 42); key(S, SL(S.ship, -4.2, 4.2, 1.5), 1.0);
      fitShadow(S, SL(S.ship, -4, 3, 0.3), 6); moon(S, cam, 0.15);
      return { ...G.night, focus: d, aperture: 0.3, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 143.5, t1: 148.3, set: 'sea', name: 'IV · Tie them to the mast',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      const c = S.people.captain; onShip(S, c, MAST.x - 3.2, 0.9, PI / 2 + 0.3);
      c.pose({ expr: t > 145.9 && t < 148.0 ? 'shout' : 'angry', open: talk(t, 146.07, 147.9, 8) + (t > 145.9 && t < 148 ? 0.3 : 0), armR: [-1.4, 0.35], elbowR: 0.15, wristR: -0.2, armL: [-0.2, 0.1], breath: breath(t), blink: blink(t) });
      haldorTied(S, t, { expr: 'determined', look: [0.2, 0] }, 'tied');
      const d = shipCam(cam, S, V(MAST.x - 0.6, 3.7, 3.2), V(MAST.x - 2.3, 3.45, 0.6), 38); key(S, SL(S.ship, MAST.x - 1.5, 4.2, 2.4), 1.0);
      fitShadow(S, SL(S.ship, MAST.x - 1.5, 3, 0.3), 5); moon(S, cam, 0.15);
      return { ...G.night, focus: d, aperture: 0.4, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 148.3, t1: 152.6, set: 'sea', name: 'IV · Haldor, the strongest man aboard',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      haldorTied(S, t, { expr: 'determined', look: [0, 0.05], breath: breath(t) * 1.5 }, 'tied');
      const d = shipCam(cam, S, V(MAST.x - HAL_D - lerp(2.6, 2.1, k), 3.55, lerp(-0.7, -0.5, k)), V(MAST.x - HAL_D, 3.3, 0), 34); key(S, SL(S.ship, MAST.x - 2.2, 4.0, -1.2), 0.9);
      fitShadow(S, SL(S.ship, MAST.x, 3, 0), 4);
      return { ...G.night, focus: d, aperture: 0.6, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 152.6, t1: 157.3, set: 'sea', name: 'IV · His little daughter',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.024), { lanterns: 1, wisps: 0.4 });
      haldorTied(S, t, { expr: 'awe', look: [-0.15, 0], yaw: -0.4 }, 'tied');
      const g = SL(S.ship, -3, 0, -15);
      ghost(S, 'child', g.x, g.z, 0.5 * smooth(153.2, 155.5, t), { t, sway: 1, reach: smooth(154.5, 157, t) * 0.5, yaw: faceTo(g.x, g.z, 0, 0) });
      S.ghostGlow.material.opacity = 0.2 * smooth(153.2, 155.5, t); S.ghostGlow.position.set(g.x, 0.8, g.z); S.ghostGlow.scale.setScalar(5);
      const d = shipCam(cam, S, V(MAST.x - HAL_D - 0.9, 4.45, 0.7), V(-3, 0.9, -15), 26); key(S, SL(S.ship, MAST.x - 2.0, 4.0, -0.8), 0.8);
      return { ...G.night, focus: 26, aperture: 0.25, bloom: 1.0, thresh: 0.5, exposure: 1.4 };
    } },
  { t0: 157.3, t1: 159.6, set: 'sea', name: 'IV · Papa?',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.4 });
      haldorTied(S, t, { expr: 'sad', smile: 0.2, brow: 0.6, browIn: 1, look: [0, 0], yaw: -0.3, open: 0.1 }, 'tied');
      const d = faceCam(cam, S.people.bosun, { dist: lerp(1.35, 1.2, k), side: 0.35, up: 0.06, fov: 30 }); key(S, SL(S.ship, MAST.x - 2.0, 4.0, -0.8), 0.9);
      return { ...G.night, focus: d, aperture: 0.9, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 159.6, t1: 166.1, set: 'sea', name: 'IV · He snapped the ropes like thread',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.4 });
      const snap = t > 160.2, walk = smooth(161.0, 166.0, t);
      lash(S, snap ? 'torn' : 'tied');
      const hx = MAST.x - HAL_D - walk * 0.3, hz = lerp(0, -half(MAST.x) + 1.35, walk);
      const h = S.people.bosun; onShip(S, h, hx, hz, -PI / 2 - walk * 1.0);
      if (!snap) h.pose({ expr: 'angry', armL: [0.2, 0.3], armR: [0.2, 0.3], chestLean: -0.1, breath: 3 });
      else h.walk(t * 4, 0.6 * smooth(160.6, 161.4, t) * (1 - smooth(0.97, 1, walk)), { expr: 'happy', smile: 0.5, lid: 0.4, armL: [-0.3, 0.4], armR: [-0.3, 0.4], lean: 0.18 });
      // four men holding him back
      const hold = smooth(160.6, 162.0, t);
      [['captain', 0.75, 0.55], ['lookout', 0.7, -0.5], ['navigator', 1.25, 0.25], ['cook', 1.3, -0.35]].forEach(([id, bx, bz], i) => {
        const p = S.people[id], back = 0.25 + 0.06 * Math.sin(t * 3 + i);
        const yaw = -PI / 2 - walk * 1.0, cs = Math.cos(yaw), sn = Math.sin(yaw);
        // behind Haldor (his local -z), side offsets along his local x
        const lx = bz, lz = -bx * lerp(1.8, 1, hold);
        const x = hx + lx * cs + lz * sn, z = hz - lx * sn + lz * cs;
        onShip(S, p, x, z, faceTo(x, z, hx, hz));
        p.pose({ expr: 'shout', open: 0.4 + 0.3 * Math.abs(Math.sin(t * 5 + i)), armL: [-1.3, 0.1], armR: [-1.3, 0.1], elbowL: 0.4, elbowR: 0.4, lean: -back * hold, legL: -0.3 * hold, legR: 0.25 * hold, kneeL: 0.3, kneeR: 0.2, curl: 1, blink: 0 });
      });
      const d = shipCam(cam, S, V(MAST.x - 4.2, 3.9, 2.0), V(MAST.x - 1.0, 3.1, lerp(0, -1.8, walk)), 42); key(S, SL(S.ship, MAST.x - 2.5, 4.2, 1.0), 1.0);
      fitShadow(S, SL(S.ship, MAST.x - 1, 3, -1), 6);
      return { ...G.night, focus: d, aperture: 0.3, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 166.1, t1: 171.3, set: 'sea', name: 'IV · He stepped off the side, smiling',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.35 });
      const h = S.people.bosun, x = MAST.x - 0.9, zr = -half(MAST.x - 0.9);
      const climb = smooth(166.2, 168.0, t), step = smooth(168.3, 170.6, t);
      const fall = Math.max(0, t - 169.0);
      const y = 2 + climb * 1.05 - fall * fall * 4.9, z = zr + 0.55 - climb * 0.5 - step * 1.1;
      onShip(S, h, x, z, PI, Math.max(-3, y));
      h.pose({ expr: 'happy', smile: 1, lid: 0.45, armL: [-0.3 - step * 0.6, 0.22], armR: [-0.3 - step * 0.6, 0.22], elbowL: 0.3, elbowR: 0.3, legL: -0.7 * step, kneeL: 0.3 * step, lean: -0.05, pitch: -0.15 * step, blink: 0 });
      if (y < -2.5) h.group.visible = false;
      const d = shipCam(cam, S, V(x + 0.3, 3.9, zr - 4.4), V(x, 4.55 - smooth(168.8, 170.4, t) * 2.4, zr), 27); key(S, SL(S.ship, x + 0.6, 4.6, zr - 1.6), 1.2);
      return { ...G.night, focus: d, aperture: 0.4, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 171.3, t1: 175.8, set: 'sea', name: 'IV · The sea closed over him',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.025), { lanterns: 1, wisps: 0.35 });
      const w = SL(S.ship, MAST.x - 0.9, 0, -half(MAST.x) - 3.2);
      ripple(S, w.x, w.z, t - 170.2, 0.3);
      lash(S, 'torn');
      const d = shipCam(cam, S, V(MAST.x + 1.0, 4.8, -half(MAST.x) + 0.2), V(MAST.x - 0.9, -0.3, -half(MAST.x) - 3.2), 40);
      return { ...G.night, focus: d, aperture: 0.2, bloom: 0.9, thresh: 0.6, fade: smooth(175.2, 175.8, t) };
    } },

  // =============================================================== V · one by one
  { t0: 175.8, t1: 178.8, set: 'cabin', name: 'V · One by one',
    run(W, t, k, cam) {
      const C = fcsle(W, t); C.fLantern.pivot.rotation.z = Math.sin(t * 0.9) * 0.12;
      const c = FX(0, 0.9, -0.8), p = FX(lerp(2.6, 2.3, k), 1.65, lerp(1.9, 1.6, k));
      camLook(cam, p, c, 40);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.05, bloom: 0.6, thresh: 0.8, fade: 1 - smooth(175.8, 176.6, t) };
    } },
  { t0: 178.8, t1: 182.2, set: 'sea', name: 'V · Marek, on the fourth night',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { lanterns: 0, wisps: 0.5 });
      // his red bandana, tied to the foremast shrouds, flapping
      const B = S.bandana; B.visible = true; B.position.copy(SL(S.ship, 6.4, 3.06, -half(6.4) + 0.05)); B.quaternion.copy(S.ship.group.quaternion); B.rotateY(PI * 0.85); B.userData.update(t, 0.5);
      const d = shipCam(cam, S, V(lerp(5.4, 5.55, k), 3.18, -half(6.4) + 0.95), V(6.3, 3.02, -half(6.4)), 34);
      fitShadow(S, SL(S.ship, 6.4, 3.0, -3), 3);
      return { ...G.dawn, focus: d, aperture: 0.7, bloom: 0.3 };
    } },
  { t0: 182.2, t1: 185.5, set: 'sea', name: 'V · Tobias Wren, on the fifth',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { lanterns: 0, wisps: 0.5 });
      const B = S.scarf; B.visible = true; B.position.copy(SL(S.ship, -4.6, 3.06, half(-4.6) - 0.05)); B.quaternion.copy(S.ship.group.quaternion); B.rotateY(0.15); B.userData.update(t, 0.35);
      const d = shipCam(cam, S, V(lerp(-5.5, -5.35, k), 3.18, half(-4.6) - 0.95), V(-4.5, 3.02, half(-4.6)), 34);
      fitShadow(S, SL(S.ship, -4.6, 3, 3), 3);
      return { ...G.dawn, focus: d, aperture: 0.7, bloom: 0.3 };
    } },
  { t0: 185.5, t1: 189.6, set: 'sea', name: 'V · Okafor by the hatch',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
      const cr = okaforCrate(S);
      const m = S.people.mate; onShip(S, m, cr.x, cr.z, -PI / 2 - 0.3);
      m.pose({ ...SIT(m, 2.5 - 2.0), expr: 'determined', armR: [-1.0, 0.15], elbowR: 0.9, wristR: 0.2, armL: [-0.6, 0.1], elbowL: 1.0, look: [-0.2, 0], breath: breath(t), blink: blink(t) });
      S.pistol.visible = true; m.arms[1].userData.grip.attach(S.pistol); S.pistol.position.set(0, -0.02, 0.02); S.pistol.rotation.set(0, -PI / 2, PI / 2);
      const d = shipCam(cam, S, V(cr.x - 1.7, 3.3, cr.z + lerp(1.0, 0.8, k)), V(cr.x, 3.1, cr.z), 36); key(S, SL(S.ship, cr.x - 0.9, 3.8, cr.z + 0.9), 1.0);
      fitShadow(S, SL(S.ship, cr.x, 3, cr.z), 4); moon(S, cam, 0.15);
      return { ...G.night, focus: d, aperture: 0.5, bloom: 0.9, thresh: 0.6 };
    } },
  { t0: 189.6, t1: 194.2, set: 'sea', name: "V · The pistol was still there. She wasn't",
    run(W, t, k, cam) {
      const S = sea(W, t, A.dawn, { lanterns: 0, wisps: 0.5 });
      const cr = okaforCrate(S);
      S.pistol.visible = true; S.scene.attach(S.pistol);
      S.pistol.position.copy(SL(S.ship, cr.x + 0.05, 2.5 + 0.003, cr.z + 0.04)); S.pistol.quaternion.copy(S.ship.group.quaternion); S.pistol.rotateY(0.5);
      const d = shipCam(cam, S, V(cr.x - lerp(1.0, 0.8, k), 3.15, cr.z + 0.55), V(cr.x + 0.05, 2.52, cr.z + 0.04), 34); S.hemi.intensity *= 1.8;
      fitShadow(S, SL(S.ship, cr.x, 2.5, cr.z), 2);
      return { ...G.dawn, focus: d, aperture: 0.9, bloom: 0.3 };
    } },
  { t0: 194.2, t1: 203.6, set: 'sea', name: 'V · Only three were left',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.035), { lanterns: 1, wisps: 0.6 });
      crewAt(S, t, ['captain', 'cook', 'boy'], [[-7.6, 0.4, PI / 2 - 0.2, { expr: 'determined' }], [-6.9, -0.8, PI / 2 + 0.4, { expr: 'worried', look: [-0.3, 0] }], [-6.6, 0.9, PI / 2, { expr: 'scared', look: [-0.3, 0.05] }]]);
      const p = SL(S.ship, lerp(-1.2, -2.2, k), 4.3, lerp(3.6, 3.1, k));
      camLook(cam, p, SL(S.ship, -7, 3.1, 0.2), 34); moon(S, cam, 0.15);
      fitShadow(S, SL(S.ship, -7, 3, 0), 5);
      return { ...G.night, focus: p.distanceTo(SL(S.ship, -7, 3, 0)), aperture: 0.25, bloom: 0.9, thresh: 0.6, fade: smooth(202.9, 203.6, t) };
    } },

  // =============================================================== VI · the sixth night
  { t0: 203.6, t1: 210.3, set: 'cabin', name: 'VI · The logbook across the table',
    run(W, t, k, cam) {
      const C = cabin(W, t);
      const push = easeIO(smooth(205.2, 208.2, t));
      C.logbook.position.set(0, C.DY, lerp(-0.25, 0.22, push));
      captainAndFinn(C, t, { cap: { armR: [-1.0 - 0.45 * push, 0.05], elbowR: 0.6 - 0.4 * push, lean: 0.15 + 0.15 * push, expr: 'determined', look: [0, -0.2] }, boy: { expr: 'worried', look: [0, -0.3], pitch: 0.2 } });
      const c = V(0, 1.0, -0.9), p = V(lerp(1.9, 1.6, k), lerp(1.7, 1.55, k), lerp(0.7, 0.4, k));
      camLook(cam, p, c, 40);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.5, bloom: 0.6, thresh: 0.8, fade: 1 - smooth(203.6, 204.4, t) };
    } },
  { t0: 210.3, t1: 216.1, set: 'cabin', name: 'VI · Write it down. Don\'t answer',
    run(W, t, k, cam) {
      const C = cabin(W, t); C.logbook.position.set(0, C.DY, 0.22);
      captainAndFinn(C, t, { cap: { expr: 'determined', brow: -0.2, open: talk(t, 210.5, 215.6, 8) * 0.7, look: [0, -0.05], armR: [-1.1, 0.1], elbowR: 0.5 }, boy: { expr: 'scared', look: [0, 0.15] } });
      const f = faceCam(cam, C.people.captain, { dist: lerp(1.35, 1.2, k), side: -0.35, up: -0.04, fov: 32, aim: [0, -0.04, 0] });
      return { ...G.lamp, focus: f, aperture: 0.9, bloom: 0.6, thresh: 0.8 };
    } },
  { t0: 216.1, t1: 220.2, set: 'cabin', name: 'VI · He locked the door',
    run(W, t, k, cam) {
      const C = cabin(W, t); C.logbook.position.set(0, C.DY, 0.22);
      const turn = smooth(217.2, 218.6, t);
      const c = C.people.captain; place(c, 0.0, 0, 2.62, 0.25);
      c.pose({ expr: 'determined', armR: [-1.15, -0.25, 0.3], elbowR: 0.55, wristR: 0.2, armL: [-0.1, 0.1], pitch: 0.25, yaw: 0.2, breath: breath(t), blink: blink(t) });
      C.key.visible = true; C.cabin.add(C.key); C.key.position.set(0.34, 0.98, 3.084 - 0.0); C.key.rotation.set(turn * PI / 2, -PI / 2, 0);
      const b = C.people.boy; place(b, 0, 0, -0.14, PI - 0.6); b.pose({ ...SIT(b, 0.525), expr: 'worried', look: [0.3, 0.1], yaw: 0.6, armL: [-0.8, 0.12], armR: [-0.8, 0.12], elbowL: 0.9, elbowR: 0.9 });
      C.hang.group.position.set(1.0, 2.3, 2.3); C.hang.set(1.2);
      const p = V(lerp(0.85, 0.8, k), 1.08, 2.7), tg = V(0.32, 0.99, 3.08);
      camLook(cam, p, tg, 36);
      return { ...G.lamp, focus: p.distanceTo(tg), aperture: 0.7, bloom: 0.6, thresh: 0.8 };
    } },
  { t0: 220.2, t1: 223.4, set: 'cabin', name: 'VI · And gave Finn the key',
    run(W, t, k, cam) {
      const C = cabin(W, t); C.logbook.position.set(0, C.DY, 0.22);
      const give = smooth(220.4, 221.8, t);
      const c = C.people.captain; place(c, 0.12, 0, 1.25, PI);
      c.pose({ expr: 'sad', armR: [-1.0 * give, -0.1], elbowR: 0.35, pitch: 0.4, breath: breath(t), blink: blink(t) });
      const b = C.people.boy; place(b, 0.0, 0, 0.55, 0); b.pose({ expr: 'scared', look: [0, 0.4], pitch: -0.3, armR: [-1.0 * give, -0.1], elbowR: 0.45, breath: breath(t, 2), blink: blink(t, 1) });
      C.key.visible = true;
      const holder = give < 0.9 ? c : b; holder.group.updateMatrixWorld(true); holder.arms[1].userData.grip.attach(C.key);
      C.key.position.set(0, -0.03, 0.03); C.key.rotation.set(0, 0, PI / 2);
      C.hang.group.position.set(-0.9, 2.3, 1.2); C.hang.set(1.2);
      const c0 = V(0.05, 1.15, 0.9), p = V(lerp(-1.45, -1.3, k), 1.3, lerp(0.85, 0.9, k));
      camLook(cam, p, c0, 34);
      return { ...G.lamp, focus: p.distanceTo(c0), aperture: 0.8, bloom: 0.6, thresh: 0.8, fade: smooth(222.8, 223.4, t) };
    } },
  { t0: 223.4, t1: 226.4, set: 'cabin', name: 'VI · In the morning, the door was still locked',
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 });
      C.key.visible = false; C.hemi.intensity = 5;
      const p = V(lerp(0.9, 0.8, k), 1.2, 1.9), tg = V(0.2, 1.0, 3.1);
      camLook(cam, p, tg, 36);
      return { ...G.dawn, exposure: 1.8, focus: p.distanceTo(tg), aperture: 0.5, bloom: 0.4, fade: 1 - smooth(223.4, 224.0, t) };
    } },
  { t0: 226.4, t1: 231.5, set: 'cabin', name: "VI · The captain's chair was empty. The window wide open",
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.22);
      C.casement.rotation.y = 1.75 + Math.sin(t * 0.6) * 0.05;
      C.fogIn.update(t * 0.6, -0.6, -3.7, { k: 0.35, color: [0.5, 0.53, 0.58], drift: 0.2 });
      const p = V(lerp(0.35, 0.2, k), 1.45, lerp(2.4, 1.9, k)), tg = V(-0.3, 1.1, -2.2);
      camLook(cam, p, tg, 40);
      return { ...G.dawn, focus: p.distanceTo(V(0, 1, -1.7)), aperture: 0.3, bloom: 0.5 };
    } },
  { t0: 231.5, t1: 237.8, set: 'cabin', name: 'VI · Old Moss was gone too',
    run(W, t, k, cam) {
      const C = fcsle(W, t); C.fLantern.set(0.3); C.hemi.intensity = 5; C.beanie.visible = true;
      const c = FX(0.5, 0.8, -0.5), p = FX(lerp(1.3, 1.15, k), 1.35, lerp(0.45, 0.3, k));
      camLook(cam, p, c, 36);
      return { ...G.dawn, focus: p.distanceTo(c), aperture: 0.8, bloom: 0.4, exposure: 1.8, fade: smooth(237.1, 237.8, t) };
    } },

  // =============================================================== VII · nine days later
  { t0: 237.8, t1: 246.7, set: 'sea', name: 'VII · The fog lifted',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.lift, lerp(0.02, 0.008, k)), { wind: 0.0, sway: 0.05, wisps: lerp(0.5, 0.15, k) });
      const sc = S.schooner; sc.group.visible = true;
      floatShip(sc, lerp(-70, -48, easeIO(k)), 26, 0.35, t, S.U.uAmp.value, { draft: 1.2 }); sc.update(t, 0.8, 0.3);
      S.U.uHull.value[1].set(sc.group.position.x, 26, 0.35, 1);
      const b = S.people.boy; onShip(S, b, -1.0, half(-1.0) - 0.55, 0.15);
      b.pose({ armL: [0, 0.05], armR: [0, 0.05], expr: 'sad', lid: 0.4 });
      const p = V(lerp(24, 20, k), lerp(8, 5.5, k), lerp(26, 22, k)), c = V(-10, 4, 6);
      camLook(cam, p, c, 40); fitShadow(S, SL(S.ship, 0, 4, 0), 18);
      return { ...G.lift, focus: p.length(), bloom: 0.45, fade: 1 - smooth(237.8, 238.8, t) };
    } },
  { t0: 246.7, t1: 252.3, set: 'sea', name: 'VII · Finn never spoke again',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.lift, 0.008), { wind: 0.0, sway: 0.05, wisps: 0.1 });
      const b = S.people.boy; onShip(S, b, -1.0, half(-1.0) - 0.55, 0.15);
      b.pose({ armL: [0, 0.05], armR: [0, 0.05], expr: 'neutral', lid: 0.4, look: [0, -0.05] });
      const f = faceCam(cam, b, { dist: lerp(1.0, 0.85, k), side: 0.25, up: 0.03, fov: 30 }); fitShadow(S, b.group.position, 3);
      return { ...G.lift, focus: f, aperture: 1.0, bloom: 0.45 };
    } },
  { t0: 252.3, t1: 259.2, set: 'cabin', name: 'VII · The logbook was full',
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.1); C.logbook.userData.setPages('finn', 'finn');
      C.hemi.intensity = 0.5; C.winLight.intensity = 18;
      const c = V(lerp(-0.1, 0.1, k), C.DY + 0.03, -0.8), p = c.clone().add(V(0, lerp(0.75, 0.62, k), lerp(0.42, 0.34, k)));
      camLook(cam, p, c, 40);
      return { ...G.page, focus: p.distanceTo(c), aperture: 0.6, bloom: 0.4, fade: 1 - smooth(252.3, 253.0, t) };
    } },
  { t0: 259.2, t1: 266.1, set: 'cabin', name: 'VII · I will not answer',
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.1); C.logbook.userData.setPages('finn', 'finn');
      C.hemi.intensity = 0.5; C.winLight.intensity = 18;
      const c = V(-0.12, C.DY + 0.035, -0.8 + lerp(-0.04, 0.06, k)), p = c.clone().add(V(0, 0.36, 0.17));
      camLook(cam, p, c, 40);
      return { ...G.page, focus: p.distanceTo(c), aperture: 0.9, bloom: 0.4 };
    } },
  { t0: 266.1, t1: 272.4, set: 'cabin', name: 'VII · The very last page',
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.1); C.logbook.userData.setPages('finn', 'last');
      C.hemi.intensity = 0.5; C.winLight.intensity = 18;
      const c = V(lerp(0.0, 0.12, easeIO(k)), C.DY + 0.035, -0.8), p = c.clone().add(V(0, lerp(0.62, 0.42, easeIO(k)), lerp(0.28, 0.2, easeIO(k))));
      camLook(cam, p, c, 40);
      return { ...G.page, focus: p.distanceTo(c), aperture: 0.8, bloom: 0.4 };
    } },
  { t0: 272.4, t1: 275.6, set: 'cabin', name: 'VII · Come home, Finn',
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.1); C.logbook.userData.setPages('finn', 'last');
      C.hemi.intensity = 0.5; C.winLight.intensity = 18;
      const c = V(0.122 + 0.005, C.DY + 0.035, -0.8 + 0.155 * 0.31 / 0.31 * 0.0 + 0.045), p = c.clone().add(V(0, lerp(0.24, 0.2, k), lerp(0.1, 0.085, k)));
      camLook(cam, p, c, 40);
      return { ...G.page, focus: p.distanceTo(c), aperture: 1.2, bloom: 0.45 };
    } },
  { t0: 275.6, t1: 284.2, set: 'cabin', name: "VII · Finn's mother",
    run(W, t, k, cam) {
      const C = cabin(W, t, { night: 0 }); C.logbook.position.set(0, C.DY, 0.1); C.logbook.userData.setPages('finn', 'last');
      C.hemi.intensity = 0.5; C.winLight.intensity = 18;
      C.cameo.visible = true; C.cameo.position.set(0.48, C.DY + 0.001, 0.28); C.cameo.rotation.set(0, 0.25, 0);
      const c = V(lerp(0.36, 0.48, easeIO(k)), C.DY + 0.012, -0.9 + 0.28), p = c.clone().add(V(0, lerp(0.5, 0.24, easeIO(k)), lerp(0.34, 0.14, easeIO(k))));
      camLook(cam, p, c, 40);
      return { ...G.page, focus: p.distanceTo(c), aperture: 1.0, bloom: 0.45, fade: smooth(283.6, 284.2, t) };
    } },
  { t0: 284.2, t1: 291.0, set: 'sea', name: 'VII · If you are ever at sea',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.04), { shipOn: false, wisps: 0.8 });
      const g = ghost(S, 0, 0, -6, 0.42 * smooth(286.0, 289.0, t), { t, sway: 1, reach: smooth(288.5, 291, t) * 0.8, yaw: 0 });
      S.ghostGlow.material.opacity = 0.18 * g.mat.opacity; S.ghostGlow.position.set(0, 1.2, -6.5); S.ghostGlow.scale.setScalar(6);
      const p = V(0, lerp(1.6, 1.4, k), lerp(14, 6.5, easeIO(k)));
      camLook(cam, p, V(0, 1.2, -6), 38); moon(S, cam, 0.2);
      return { ...G.night, focus: p.distanceTo(V(0, 1, -6)), aperture: 0.3, bloom: 0.9, thresh: 0.5, exposure: 1.4, fade: 1 - smooth(284.2, 285.0, t) };
    } },
  { t0: 291.0, t1: DURATION, set: 'sea', name: "End · Don't answer",
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.04), { shipOn: false, wisps: 0.8 });
      const g = ghost(S, 0, 0, -6, 0.42 * (1 - smooth(291.0, 291.4, t)), { t, sway: 1, reach: 0.8, yaw: 0 });
      const p = V(0, 1.4, 6.5); camLook(cam, p, V(0, 1.2, -6), 38);
      return { ...G.night, focus: 12, bloom: 0.9, thresh: 0.5, exposure: 1.4 * (1 - smooth(291.0, 291.5, t)), vignette: 1, fade: smooth(301.4, 302.1, t) };
    } },
];

// ------------------------------------------------------------------ shot helpers
function pike(S, t, f) {
  const p = S.people.sailor; onShip(S, p, PIKE_X, -half(PIKE_X) + 0.62, PI);
  p.pose({ armL: [-0.75, 0.12], armR: [-0.75, 0.12], elbowL: 0.55, elbowR: 0.55, lean: 0.08, breath: breath(t), blink: blink(t), ...f });
  return p;
}
function haldorTied(S, t, f, state) {
  lash(S, state);
  const h = S.people.bosun; onShip(S, h, MAST.x - HAL_D, 0, -PI / 2);
  h.pose({ armL: [0.15, 0.12], armR: [0.15, 0.12], elbowL: 0.2, elbowR: 0.2, curl: 0.8, chestLean: -0.04, breath: breath(t), blink: blink(t), ...f });
  return h;
}
function listen(W, t, k, cam, id, f, x, z) {
  const S = sea(W, t, A.night, { lanterns: 1, wisps: 0.5 });
  const p = S.people[id]; onShip(S, p, x, z, PI + 0.2);
  p.pose({ breath: breath(t), blink: blink(t), ...f });
  p.group.updateMatrixWorld(true);
  const head = p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.08 * p.h, 0));
  const yaw = PI + 0.2, dir = SL(S.ship, Math.sin(yaw), 0, Math.cos(yaw)).sub(SL(S.ship, 0, 0, 0)).normalize();
  const side = V(-dir.z, 0, dir.x);
  const cp = head.clone().addScaledVector(dir, lerp(1.0, 0.85, k)).addScaledVector(side, 0.25).add(V(0, 0.02, 0));
  camLook(cam, cp, head, 30); moon(S, cam, 0.15);
  return { ...G.night, focus: cp.distanceTo(head), aperture: 1.0, bloom: 0.9, thresh: 0.6, exposure: 1.35 };
}
let CRATE = null;
function okaforCrate(S) {
  if (!CRATE) { // a free spot on the deck beside the hatch
    for (let dz = 1.7; dz < 3 && !CRATE; dz += 0.1) for (const dx of [0, -0.6, 0.6]) { const x = 4.8 + dx, z = dz; if (S.ship.deckFree(x, z, 0.45)) { CRATE = { x, z }; break; } }
    CRATE = CRATE || { x: 4.8, z: 1.75 };
  }
  S.crate.visible = true; S.crate.position.copy(SL(S.ship, CRATE.x, 2.25, CRATE.z)); S.crate.quaternion.copy(S.ship.group.quaternion);
  return CRATE;
}
// a bank of fog rolling in: wall sprites spread along a line x = front (world), drifting
function fogWall(S, t, front) {
  const W = S.wall; W.group.visible = true; W.mat.opacity = 1; W.mat.color.setRGB(0.6, 0.62, 0.64);
  W.group.children.forEach((s, i) => {
    const u = s.userData, z = -70 + (i / W.group.children.length) * 140 + Math.sin(i * 7.1) * 4;
    s.position.set(front + Math.sin(i * 3.3 + t * 0.1) * 5 + (i % 3) * 4, 2 + (i % 5) * 3.2, z); s.scale.set(30, 16, 1);
  });
}

// QA hook kept for parity with Episode 002 (no island here)
export const SHOTS = SHOTS_RAW;

// ------------------------------------------------------------------ titles
// A typewriter, not a printing press: chapter cards type themselves on, like log entries.
const PALE = '#e6e9ec', RED = '#c23a2e', GREY = '#9aa3ab';
const type = (s, t, t0, cps = 16) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
const CHAPTERS = [
  [39.0, 'MARBLEHEAD, MASSACHUSETTS', 'I.  THE RULE'],
  [85.8, 'OCTOBER 8TH, 1751', 'II.  THE FIRST NIGHT'],
  [126.8, 'OCTOBER 9TH, 1751', 'III.  THE SECOND NIGHT'],
  [176.3, 'OCTOBER 10TH – 12TH', 'IV.  ONE BY ONE'],
  [204.1, 'OCTOBER 13TH, 1751', 'V.  THE LOCKED DOOR'],
  [238.3, 'OCTOBER 22ND, 1751', 'VI.  THE LOGBOOK'],
];
export function overlay(t) {
  const lines = [];
  for (const [t0, a, b] of CHAPTERS) {
    const out = 1 - smooth(t0 + 4.4, t0 + 5.2, t);
    if (t > t0 && out > 0) {
      lines.push({ text: type(a, t, t0, 22), font: '18px "Elite", monospace', x: 0.07, y: 0.765, align: 'left', alpha: out * 0.85, color: GREY, spacing: '2px' });
      lines.push({ text: type(b, t, t0 + a.length / 22 + 0.15, 14), font: '32px "Elite", monospace', x: 0.07, y: 0.82, align: 'left', alpha: out, color: PALE, spacing: '2px' });
    }
  }
  const cap = smooth(17.6, 18.2, t) * (1 - smooth(22.6, 23.4, t));
  if (cap > 0) lines.push({ text: type('The Grand Banks, off Newfoundland  ·  1751', t, 17.6, 24), font: '22px "Elite", monospace', x: 0.93, y: 0.82, align: 'right', alpha: cap, color: PALE });
  const ti = smooth(31.0, 32.2, t) * (1 - smooth(37.2, 38.2, t));
  if (ti > 0) {
    lines.push({ text: 'L O S T   L E G E N D S   ·   E P I S O D E   0 0 3', font: '16px "Elite", monospace', y: 0.37, alpha: ti * 0.8, color: GREY, spacing: '2px' });
    lines.push({ text: "DON'T ANSWER", font: '104px "Anton", sans-serif', y: 0.5, alpha: ti, color: PALE, spacing: '10px' });
    lines.push({ text: type('the voice in the fog.', t, 32.6, 12), font: '30px "Elite", monospace', y: 0.6, alpha: ti, color: RED, spacing: '3px' });
  }
  const y9 = smooth(224.0, 224.6, t) * (1 - smooth(228.4, 229.2, t));
  if (y9 > 0) lines.push({ text: type('Morning.', t, 224.0, 14), font: '22px "Elite", monospace', x: 0.93, y: 0.82, align: 'right', alpha: y9, color: PALE });
  const en = smooth(295.8, 296.8, t) * (1 - smooth(301.0, 302.0, t));
  if (en > 0) {
    lines.push({ text: "DON'T ANSWER.", font: '96px "Anton", sans-serif', y: 0.47, alpha: en, color: PALE, spacing: '10px' });
    lines.push({ text: 'L O S T   L E G E N D S', font: '18px "Elite", monospace', y: 0.59, alpha: en * smooth(296.6, 297.6, t) * 0.85, color: GREY, spacing: '2px' });
  }
  return lines;
}

// ------------------------------------------------------------------ thumbnail frames (film/thumb3.html)
// 'behind': Finn at the rail, frightened; she stands on the water behind him, reaching.
// 'lantern': Pike's lantern on its hook, and her in the fog beyond it.
const THX = -3.6;
export function thumbShot(W, cam, v = 'behind') {
  const t = 12.0;
  // v2 (bright, cartoon-poster look): a blue dusk fog plate with her on the water, and Finn's face for the cutout
  if (v === 'plateGhost' || v === 'faceFinn') {
    const dusk = { ...A.night, zenith: [0.1, 0.17, 0.32], horizon: [0.3, 0.42, 0.56], fog: [0.2, 0.3, 0.44], fogDensity: 0.016, sunColor: [0.5, 0.6, 0.75], cloud: [0.25, 0.32, 0.42], light: [0.6, 0.7, 0.9], lightIntensity: 0.9, sky: [0.5, 0.6, 0.75], ground: [0.1, 0.1, 0.12], hemi: 1.1, deep: [0.01, 0.03, 0.06], sss: [0.01, 0.05, 0.08] };
    const S = sea(W, t, dusk, { lanterns: 1, lampGlow: 0.3, wisps: 0.25 });
    if (v === 'plateGhost') {
      const gw = SL(S.ship, PIKE_X - 2.4, 0, -half(PIKE_X) - 6.5);
      const cp = SL(S.ship, PIKE_X + 1.2, 4.3, -half(PIKE_X) + 1.4);
      ghost(S, 0, gw.x, gw.z, 0.85, { t: 0, sway: 0, reach: 1, yaw: faceTo(gw.x, gw.z, cp.x, cp.z) });
      S.ghostGlow.material.opacity = 0.5; S.ghostGlow.material.depthTest = false; S.ghostGlow.renderOrder = 5; S.ghostGlow.position.set(gw.x, 1.2, gw.z); S.ghostGlow.scale.setScalar(5);
      const d = shipCam(cam, S, V(PIKE_X + 1.2, 4.3, -half(PIKE_X) + 1.4), V(PIKE_X + THX, 2.2, -half(PIKE_X) - 6), 40);
      moon(S, cam, 0.3);
      return { ...G.night, tint: [0.95, 1.0, 1.08], sat: 1.25, contrast: 1.1, exposure: 1.1, focus: d, aperture: 0, bloom: 0.8, thresh: 0.7, grain: 0, vignette: 0.15 };
    }
    const b = S.people.boy; onShip(S, b, -1.0, -half(-1.0) + 1.6, 0);
    b.pose({ expr: 'scared', brow: 1, browIn: 0.95, lid: -0.6, open: 0.85, smile: -0.7, look: [0.75, 0.05], yaw: 0.35, tilt: -0.08, armL: [-0.1, 0.1], armR: [-0.1, 0.1] });
    b.group.updateMatrixWorld(true);
    const hp = b.head.getWorldPosition(V(0, 0, 0));
    key(S, hp.clone().add(V(-1.5, 1.2, 1.5)), 1.4); S.hemi && (S.hemi.intensity = 1.2);
    const d = faceCam(cam, b, { dist: 1.6, side: -0.35, up: -0.05, fov: 34, aim: [0, -0.06, 0] });
    return { ...G.night, tint: [1, 1, 1], sat: 1.3, contrast: 1.05, exposure: 1.9, focus: d, aperture: 0, grain: 0, vignette: 0, bloom: 0.3, thresh: 1.0, cut: b.group };
  }
  if (v === 'behind') {
    const S = sea(W, t, fog(A.night, 0.022), { lanterns: 1, lampGlow: 0.4, wisps: 0.35 });
    const x = -1.0, z = -half(-1.0) + 0.7;
    const b = S.people.boy; onShip(S, b, x, z, 0.25);
    b.pose({ expr: 'scared', brow: 1, browIn: 0.9, lid: -0.4, open: 0.5, look: [0.55, 0.05], yaw: 0.25, tilt: -0.05, armL: [-0.2, 0.15], armR: [-0.35, 0.2], elbowR: 0.9, curl: 0.9 });
    railLantern(S, t, 1.3, 0, x - 1.2);
    const gw = SL(S.ship, x + 3.4, 0, -half(x) - 7.5);
    const g = ghost(S, 0, gw.x, gw.z, 0.62, { t: 0, sway: 0, reach: 0.95, yaw: faceTo(gw.x, gw.z, ...SL(S.ship, x, 0, z).toArray().filter((_, i) => i !== 1)) });
    S.ghostGlow.material.opacity = 0.35; S.ghostGlow.position.set(gw.x, 1.2, gw.z); S.ghostGlow.scale.setScalar(7);
    key(S, SL(S.ship, x - 0.6, 3.1, z + 0.5), 1.6);
    const d = shipCam(cam, S, V(x + 0.55, 3.28, z + 1.45), V(x + 1.05, 3.05, z - 1.0), 42);
    moon(S, cam, 0.25);
    return { ...G.night, exposure: 1.45, focus: d, aperture: 0.25, bloom: 0.9, thresh: 0.55, grain: 0.02, vignette: 0.55 };
  }
  const S = sea(W, t, fog(A.night, 0.03), { lanterns: 1, lampGlow: 0, wisps: 0.4 });
  if (v === 'combo') {
    const b = S.people.boy, bx = -3.24, bz = -3.24; onShip(S, b, bx, bz, 0.78);
    b.pose({ expr: 'scared', brow: 1, browIn: 0.9, lid: -0.45, open: 0.55, look: [-0.6, 0.0], yaw: -0.35, armL: [-0.3, 0.1], armR: [-0.3, 0.1], elbowL: 0.6, elbowR: 0.6, curl: 0.9 });
    key(S, SL(S.ship, -2.7, 3.4, -2.6), 2.6);
  }
  const lp = railLantern(S, t, 1.5, 0, PIKE_X - 0.75);
  const gw = SL(S.ship, PIKE_X - 2.0, 0, -half(PIKE_X) - 9);
  ghost(S, 0, gw.x, gw.z, 0.7, { t: 0, sway: 0, reach: 1, yaw: faceTo(gw.x, gw.z, lp.x, lp.z) });
  S.ghostGlow.material.opacity = 0.4; S.ghostGlow.position.set(gw.x, 1.2, gw.z); S.ghostGlow.scale.setScalar(8);
  const d = shipCam(cam, S, V(PIKE_X + 0.9, 3.75, -half(PIKE_X) + 1.6), V(PIKE_X - 1.6, 2.4, -half(PIKE_X) - 6), 40);
  return { ...G.night, exposure: 1.5, focus: v === 'combo' ? 1.6 : d, aperture: v === 'combo' ? 0.04 : 0.15, bloom: 1.0, thresh: 0.5, grain: 0.02 };
}
