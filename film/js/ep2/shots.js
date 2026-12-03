// LOST LEGENDS — Episode 002: The Island That Wasn't on Any Map.
// The edit: every shot with its timing, camera, action and grade. Times (s) line up
// with script/ep2/narration.json ("at" cues) and the Episode 002 mix.
//
// Rules this episode follows so nothing shimmers or z-fights:
//  · decals and papers sit millimetres proud of what they lie on, never coplanar
//  · the sun's shadow map is fitted tightly to each shot and snapped to texels
//  · cameras stay clear of foliage and of moving people (QA warns if not)
//  · documents are filmed face-on, never at grazing angles
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, easeOut, fbm1 } from '../util.js';
import { floatShip, std } from '../builders.js';
import { waveHeight } from '../env.js';
import { ATMO } from '../sets.js';
import { buildSea, buildCabin, buildUnder, fitShadow, SHIP0, LANDING } from './sets.js';
import { CLEARING, SPRING, pathPoint, isleHeight } from './island.js';

export const DURATION = 295.42;
export const NEAR = { sea: 0.1, cabin: 0.02, under: 0.2 };
const QA = typeof location !== 'undefined' && new URLSearchParams(location.search).has('qa');
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

export async function buildWorld() {
  const sea = buildSea(), cabin = buildCabin(), under = buildUnder();
  // the sounding line, paid out over the rail
  const ropeMat = std({ color: 0x8a7a5a, roughness: 1 });
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 6), ropeMat);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 6, 18), ropeMat);
  const blueFill = new THREE.PointLight(0x4ab0ff, 0, 40, 1.4);
  sea.scene.add(line, coil, blueFill);
  Object.assign(sea, { line, coil, blueFill });
  // the folded map travels with the old logbook
  cabin.oldLog.add(cabin.map);
  return { sea, cabin, under };
}

// ------------------------------------------------------------------ helpers
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
const shake = (t, a, sp = 1) => V(fbm1(t * 0.9 * sp) * a, fbm1(t * 0.8 * sp + 31) * a * 0.7, fbm1(t * 0.7 * sp + 77) * a);
const SL = (obj, x, y, z) => obj.group.localToWorld(V(x, y, z));
const SIT = { legL: -1.45, legR: -1.35, bob: -0.42 };
const KNEEL = { legL: -1.5, legR: -0.2, bob: -0.5 };
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function place(p, x, y, z, yaw) { p.group.visible = true; p.group.position.set(x, y, z); p.group.rotation.set(0, yaw, 0); p.group.quaternion.setFromEuler(p.group.rotation); }
function onGround(p, x, z, yaw) { place(p, x, isleHeight(x, z), z, yaw); }
function onShip(ship, p, x, y, z, yaw) { p.group.visible = true; p.group.position.copy(SL(ship, x, y, z)); p.group.quaternion.copy(ship.group.quaternion); p.group.rotateY(yaw); }
function segment(mesh, a, b) { // stretch a unit Y-cylinder from a to b
  mesh.visible = true; const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(1, d.length(), 1); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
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
const talk = (t, t0, t1, sp = 11) => (t > t0 && t < t1 ? 0.35 + 0.55 * Math.abs(Math.sin((t - t0) * sp)) : 0);

// ------------------------------------------------------------------ light
const A = {
  calm: { // the sixth windless day: white sky, glassy sea, high sun
    zenith: [0.1, 0.2, 0.42], horizon: [0.62, 0.64, 0.62], fog: [0.5, 0.54, 0.56], fogDensity: 0.0035,
    sunDir: [0.3, 0.8, 0.45], sunColor: [1.7, 1.5, 1.2], sunSize: 1.2, cloud: [0.75, 0.75, 0.74], cloudCover: 0.12, horizonFog: 0.28,
    amp: 0.025, light: [1.0, 0.95, 0.85], lightIntensity: 2.6, sky: [0.55, 0.65, 0.8], ground: [0.3, 0.28, 0.22], hemi: 1.0,
    deep: [0.01, 0.05, 0.075], sss: [0.03, 0.13, 0.13],
  },
  mist: { // the seventh dawn
    zenith: [0.1, 0.13, 0.22], horizon: [0.78, 0.55, 0.38], fog: [0.56, 0.5, 0.46], fogDensity: 0.016,
    sunDir: [1, 0.09, 0.25], sunColor: [1.9, 1.05, 0.5], sunSize: 1.4, cloud: [0.6, 0.48, 0.42], cloudCover: 0.25, horizonFog: 0.3,
    amp: 0.05, light: [1.0, 0.72, 0.48], lightIntensity: 2.0, sky: [0.5, 0.5, 0.6], ground: [0.28, 0.22, 0.18], hemi: 0.85,
    deep: [0.012, 0.035, 0.05], sss: [0.03, 0.09, 0.08],
  },
  tropic: { // ashore: clear, hot, high sun from the south-east
    zenith: [0.06, 0.17, 0.45], horizon: [0.55, 0.66, 0.78], fog: [0.52, 0.62, 0.72], fogDensity: 0.003,
    sunDir: [0.45, 0.72, 0.55], sunColor: [1.7, 1.5, 1.2], sunSize: 1.0, cloud: [0.9, 0.9, 0.9], cloudCover: 0.28, horizonFog: 0.12,
    amp: 0.1, light: [1.0, 0.95, 0.84], lightIntensity: 3.0, sky: [0.5, 0.62, 0.85], ground: [0.35, 0.3, 0.2], hemi: 1.1,
    deep: [0.01, 0.06, 0.1], sss: [0.03, 0.18, 0.17],
  },
  eerie: { // the day being pulled away
    zenith: [0.025, 0.03, 0.045], horizon: [0.2, 0.15, 0.13], fog: [0.17, 0.16, 0.16], fogDensity: 0.012,
    sunDir: [-0.9, 0.05, -0.2], sunColor: [0.7, 0.32, 0.2], sunSize: 0.7, cloud: [0.14, 0.13, 0.14], cloudCover: 0.7, horizonFog: 0.3,
    amp: 0.1, light: [0.75, 0.55, 0.5], lightIntensity: 0.7, sky: [0.25, 0.27, 0.32], ground: [0.05, 0.05, 0.05], hemi: 0.45,
    deep: [0.006, 0.02, 0.03], sss: [0.01, 0.05, 0.05],
  },
  gloom: { // fog and failing light: the search
    zenith: [0.03, 0.035, 0.045], horizon: [0.12, 0.125, 0.135], fog: [0.15, 0.16, 0.17], fogDensity: 0.03,
    sunDir: [-0.7, 0.12, 0.3], sunColor: [0.55, 0.32, 0.2], sunSize: 0.6, cloud: [0.1, 0.1, 0.11], cloudCover: 0.7, horizonFog: 0.35,
    amp: 0.08, light: [0.6, 0.55, 0.55], lightIntensity: 0.45, sky: [0.3, 0.32, 0.36], ground: [0.06, 0.06, 0.06], hemi: 0.5,
    deep: [0.005, 0.015, 0.022], sss: [0.01, 0.04, 0.04],
  },
  dusk: { ...ATMO.dusk, amp: 0.08 },
  night: { ...ATMO.moonCalm, fogDensity: 0.005, amp: 0.07 },
  first: { // first light, the morning after
    zenith: [0.1, 0.15, 0.26], horizon: [0.62, 0.55, 0.5], fog: [0.45, 0.46, 0.5], fogDensity: 0.006,
    sunDir: [1, 0.12, 0.3], sunColor: [1.6, 1.0, 0.6], sunSize: 1.6, cloud: [0.5, 0.45, 0.45], cloudCover: 0.3, horizonFog: 0.2,
    amp: 0.07, light: [0.95, 0.78, 0.62], lightIntensity: 1.8, sky: [0.5, 0.55, 0.68], ground: [0.2, 0.18, 0.16], hemi: 0.85,
    deep: [0.01, 0.035, 0.055], sss: [0.03, 0.09, 0.09],
  },
  lost: { ...ATMO.fogNight, fogDensity: 0.011, amp: 0.12 },
};
const fog = (a, d) => ({ ...a, fogDensity: d });

// grades
const G = {
  day: { tint: [1.03, 1.0, 0.95], sat: 1.05, contrast: 1.06, vignette: 0.4 },
  warm: { tint: [1.06, 0.99, 0.9], sat: 1.05, contrast: 1.06, vignette: 0.45 },
  gloom: { tint: [0.95, 0.98, 1.03], sat: 0.75, contrast: 1.08, vignette: 0.6 },
  night: { tint: [0.82, 0.92, 1.15], sat: 0.8, contrast: 1.1, vignette: 0.6, exposure: 1.25 },
  cabin: { tint: [1.05, 0.98, 0.9], sat: 0.95, contrast: 1.08, vignette: 0.55 },
  study: { tint: [1.08, 0.97, 0.85], sat: 0.85, contrast: 1.1, vignette: 0.65, sepia: 0.08 },
};

// ------------------------------------------------------------------ sets per frame
let RAIL = null;
function railSlots(ship) { // free spots along the island-side rail, between the deck props
  if (RAIL) return RAIL; RAIL = [];
  for (let u = 0.25; u <= 0.78; u += 0.005) {
    const x = ship.xAt(u), z = -(ship.half(u) - 0.62);
    if (ship.deckFree(x, z, 0.32) && RAIL.every((o) => Math.abs(o.x - x) > 0.85)) RAIL.push({ x, z, u });
  }
  return RAIL;
}
let FOL = null;
function foliage(S) { // bounding spheres of everything a camera must not sit inside
  if (FOL) return FOL; FOL = [];
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  S.island.group.updateMatrixWorld(true);
  const add = (mesh, k) => {
    const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const n = mesh.isInstancedMesh ? mesh.count : 1;
    for (let i = 0; i < n; i++) {
      if (mesh.isInstancedMesh) mesh.getMatrixAt(i, m); else m.copy(mesh.matrix);
      m.decompose(p, q, s);
      FOL.push([g.boundingSphere.center.clone().multiply(s).applyQuaternion(q).add(p), g.boundingSphere.radius * Math.max(s.x, s.y, s.z) * k]);
    }
  };
  S.island.bushes.forEach((b) => add(b, 0.85)); add(S.island.crowns, 0.75); add(S.island.trunks, 0.3);
  S.island.stones.forEach((st) => add(st.mesh, 0.75)); S.island.palms.forEach(({ F }) => add(F, 0.45));
  return FOL;
}
function checkCam(S, cam, name) {
  if (!S.island.group.visible || S.island.group.position.y < -1) return;
  const iy = isleHeight(cam.position.x, cam.position.z);
  if (cam.position.y < iy + 0.25) console.warn(`[cam] below ground in "${name}"`);
  for (const [c, r] of foliage(S)) if (cam.position.distanceTo(c) < r) { console.warn(`[cam] inside foliage in "${name}" (${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}) r ${r.toFixed(1)}`); return; }
}

function sea(W, t, atmo, o = {}) {
  const S = W.sea, U = S.U, I = S.island;
  const { wind = 0.12, sway = 0.25, ship = SHIP0, shipOn = true, isle = true, isleY = 0, birds = 0, lights = 0, mist = 0, foot = 0, palmWind = 0.35, lanterns = 0, tt = t } = o;
  S.atmosphere(atmo);
  U.uTime.value = tt; U.uFlash.value = 0; U.uWind.value = palmWind;
  S.ship.group.visible = shipOn;
  if (shipOn) { floatShip(S.ship, ship.x, ship.z, ship.h, tt, U.uAmp.value, {}); S.ship.update(tt, wind, sway); S.ship.group.updateMatrixWorld(true); }
  U.uHull.value[0].set(ship.x, ship.z, ship.h, shipOn ? 1 : 0); U.uHull.value[1].set(0, 0, 0, 0);
  S.ship.lanterns.forEach((l, k) => l.set(lanterns * (0.92 + 0.08 * Math.sin(t * 9 + k * 3))));
  if (shipOn) {
    U.uLamp.value[0].set(...SL(S.ship, S.ship.xAt(0) - 0.6, S.ship.topY(0) + 0.6, 0).toArray(), lanterns);
    U.uLamp.value[1].set(...SL(S.ship, S.ship.xAt(0.56) + 0.5, S.ship.deckY + 3, 0).toArray(), lanterns * 0.8);
  } else U.uLamp.value.forEach((l) => l.set(0, 0, 0, 0));
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uBeast.value.set(0, 0, 0, 0);
  I.group.visible = isle; I.group.position.y = isleY; U.uIsleY.value = isleY; U.uIsleK.value = isle ? 1 : 0;
  I.setBirds(t, birds); I.setLights(lights, t); I.setFog(mist, t); I.showFootprints(foot);
  I.springLight.intensity = 0; I.carveMat.emissiveIntensity = 0;
  Object.values(S.people).forEach((p) => { p.group.visible = false; p.pose(); p.lookEyes(0, 0); });
  S.handLanterns.forEach((L) => L.set(0));
  S.boat.group.visible = false; S.beachLantern.group.visible = false; S.beachLantern.set(0); S.hat.visible = false;
  S.moonGlow.material.opacity = 0; S.scope.visible = false; S.line.visible = false; S.coil.visible = false; S.blueFill.intensity = 0;
  return S;
}
function moon(S, cam, op = 0.45) { S.moonGlow.material.opacity = op; S.moonGlow.position.copy(cam.position).addScaledVector(S.U.uSunDir.value, 700); }

// the longboat: 8 rowers, the captain at the tiller, Reed and three more
const SEATS = ['hand1', 'hand2', 'hand3', 'hand4', 'hand5', 'hand6', 'hand7', 'hand8', 'captain', 'reed', 'hand9', 'hand10', 'hand11'];
function boat(S, t, x, z, h, { ground = false, row = 0, phase = 0, missing = [], empty = false } = {}) {
  const B = S.boat; B.group.visible = true;
  if (ground) { B.group.position.set(x, isleHeight(x, z) + 0.6, z); B.group.rotation.set(0.0, h, 0.06, 'YZX'); }
  else floatShip(B, x, z, h, t, S.U.uAmp.value, { draft: 0.75, L: 8.6, B: 2.5, roll: 0.7 });
  B.group.updateMatrixWorld(true);
  S.U.uHull.value[1].set(x, z, h, ground ? 0.6 : 1);
  if (row) B.row(phase, row); else B.shipOars();
  if (empty) return B;
  SEATS.forEach((id, i) => {
    if (missing.includes(id)) return;
    const [sx, sz, f] = B.seats[i], p = S.people[id];
    p.group.visible = true; p.group.position.copy(SL(B, sx, 0.0, sz)); p.group.quaternion.copy(B.group.quaternion); p.group.rotateY(f > 0 ? PI / 2 : -PI / 2);
    if (i < 8 && row) { const s = Math.sin(phase); p.pose({ ...SIT, armL: [-1.25 - 0.4 * s * row, 0.22], armR: [-1.25 - 0.4 * s * row, 0.22], lean: -0.25 * s * row, pitch: 0.1 }); }
    else p.pose({ ...SIT, armL: [-0.45, 0.12], armR: [-0.45, 0.12], yaw: Math.sin(t * 0.3 + i) * 0.25 });
  });
  return B;
}
// crew at the island-side rail (night watch, staring at the empty sea)
function railCrew(S, ids, t, { from = 0, pose = {} } = {}) {
  const slots = railSlots(S.ship);
  ids.forEach((id, k) => {
    const sl = slots[(from + k) % slots.length], p = S.people[id];
    onShip(S.ship, p, sl.x, S.ship.deckY, sl.z, PI + Math.sin(k * 1.7) * 0.15);
    p.pose({ armL: [-0.7, 0.05], armR: [-0.7, 0.05], lean: 0.06, pitch: -0.05, yaw: Math.sin(t * 0.2 + k) * 0.1, ...pose });
  });
  return slots;
}

function cabin(W, t, { day = 1 } = {}) {
  const C = W.cabin; C.update(t);
  C.reed.group.visible = false; C.captain.group.visible = false;
  C.chair.position.set(0, 0, 0.78); C.chair.rotation.set(0, 0, 0);
  C.winLight.intensity = 30 * day; C.paneMat.color.setRGB(0.55 * day + 0.05, 0.62 * day + 0.05, 0.72 * day + 0.07);
  C.quill.position.set(0.9, C.DY + 0.12, -0.3); C.quill.rotation.set(0.5, 0, -0.9);
  C.hemi.intensity = 0.25;
  return C;
}
function study(W, t) {
  const C = W.cabin; C.update(t);
  C.reed.group.visible = false; C.captain.group.visible = false;
  C.oldLog.position.set(0.15, C.DY, -0.3); C.oldLog.rotation.set(0, 0.1, 0);
  C.lidPivot.rotation.set(0, 0, 0);
  C.map.visible = false;
  C.dust.rotation.y = t * 0.01; C.dust.position.y = Math.sin(t * 0.2) * 0.05;
  C.hemi.intensity = 0.18;
  C.sdesk.updateMatrixWorld(true);
  return C;
}
const W2 = (C, obj, x, y, z) => { obj.updateMatrixWorld(true); return obj.localToWorld(V(x, y, z)); };

// walkers along the jungle path, side by side (lanes match the footprints)
function walkers(S, ids, s, t, { speed = 7, lane0 = 0, drift = 0 } = {}) {
  ids.forEach((id, i) => {
    const lane = lane0 + i, off = (lane - 2.5) * 0.75;
    const pp = pathPoint(clamp(s - (i % 2) * 0.004 + drift * Math.sin(i * 2.1)));
    const x = pp.x + Math.cos(pp.dir) * off, z = pp.z - Math.sin(pp.dir) * off;
    onGround(S.people[id], x, z, pp.dir);
    S.people[id].walk(t * speed + i * 1.3, 1, { yaw: Math.sin(t * 0.7 + i) * 0.25 });
  });
}
const P = (s, dy = 0, off = 0) => { const p = pathPoint(s); const x = p.x + Math.cos(p.dir) * off, z = p.z - Math.sin(p.dir) * off; return V(x, isleHeight(x, z) + dy, z); };
const CL = (a, r, dy = 0) => { const x = CLEARING.x + Math.cos(a) * r, z = CLEARING.z + Math.sin(a) * r; return V(x, isleHeight(x, z) + dy, z); };

// ------------------------------------------------------------------ the edit
const SHOTS_RAW = [
  // =============================================================== I · cold open
  { t0: 0, t1: 12.0, set: 'sea', name: 'I · The Anne Marie, 1724',
    run(W, t, k, cam) {
      const ship = { x: -40 + 1.4 * t, z: 128, h: 0 };
      const S = sea(W, t, A.calm, { isle: false, ship, wind: 0.25, sway: 0.2 });
      const c = V(ship.x, 2, ship.z), a = lerp(2.35, 1.7, ease(k)), R = lerp(58, 40, ease(k));
      const p = c.clone().add(V(Math.cos(a) * R, lerp(30, 15, ease(k)), Math.sin(a) * R));
      camLook(cam, p, c.clone().add(V(3, 5, 0)), 42); fitShadow(S, c, 24);
      return { ...G.day, focus: p.distanceTo(c), aperture: 0.15, bloom: 0.45, fade: 1 - smooth(0, 2.2, t) };
    } },
  { t0: 12.0, t1: 18.4, set: 'sea', name: 'I · Three hundred miles of open water',
    run(W, t, k, cam) {
      const S = sea(W, t, A.calm, { isle: false, shipOn: false });
      const yaw = lerp(-2.1, -1.35, ease(k)), p = V(0, 2.0, 300);
      camLook(cam, p, p.clone().add(V(Math.cos(yaw) * 100, -2, Math.sin(yaw) * 100)), 46);
      return { ...G.day, sat: 0.95, focus: 100, bloom: 0.5 };
    } },
  { t0: 18.4, t1: 23.0, set: 'sea', name: 'I · An island was waiting',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.mist, lerp(0.012, 0.009, k)), { birds: 0.6 });
      const p = SL(S.ship, lerp(11.5, 13, k), S.ship.deckY + 3.4, -1.4);
      camLook(cam, p, V(2, 9, 12), 40); fitShadow(S, SL(S.ship, 10, 2, 0), 12);
      return { ...G.warm, focus: 70, aperture: 0.2, bloom: 0.6 };
    } },
  { t0: 23.0, t1: 25.6, set: 'sea', name: 'I · Thirteen men rowed ashore',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 1 }); const z = lerp(104, 98.5, k);
      boat(S, t, -8, z, PI / 2, { row: 1, phase: t * 3.2 });
      const p = V(-1.4, 1.35, z - 7.5);
      camLook(cam, p, V(-8, 1.0, z + 0.5), 42); fitShadow(S, V(-8, 0.5, z), 8);
      return { ...G.day, focus: p.distanceTo(V(-8, 1, z)), aperture: 0.4, bloom: 0.4 };
    } },
  { t0: 25.6, t1: 28.2, set: 'sea', name: 'I · Twelve came back',
    run(W, t, k, cam) {
      const S = sea(W, t, A.dusk, { lanterns: 0.6 }); const z = lerp(84, 88.5, k);
      boat(S, t, -8, z, -PI / 2, { row: 0.8, phase: t * 2.6, missing: ['reed'] });
      const p = V(4.5, 1.1, z + 3);
      camLook(cam, p, V(-8, 1.1, z - 1), 38); fitShadow(S, V(-8, 0.5, z), 8);
      return { ...G.warm, focus: p.distanceTo(V(-8, 1, z)), aperture: 0.4, bloom: 0.7, exposure: 0.95 };
    } },
  { t0: 28.2, t1: 33.5, set: 'sea', name: 'I · The island was gone',
    run(W, t, k, cam) {
      const S = sea(W, t, A.first, { isle: false });
      railCrew(S, ['captain', 'hand3', 'hand7'], t, { from: 3 });
      const sl = railSlots(S.ship)[4];
      const p = SL(S.ship, sl.x + lerp(3.4, 2.8, k), S.ship.deckY + 2.9, sl.z + 3.4);
      camLook(cam, p, V(sl.x - 14, -2, 40), 48); fitShadow(S, SL(S.ship, sl.x, 2, sl.z), 7);
      return { ...G.day, sat: 0.85, focus: 3.2, aperture: 0.25, bloom: 0.5, fade: smooth(32.4, 33.5, t) };
    } },
  { t0: 33.5, t1: 41.4, set: 'sea', name: 'Title',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.mist, 0.012), { birds: 0.8 });
      const p = V(lerp(-150, -136, k), 16, 236);
      camLook(cam, p, V(-10, 7, 10), 30); fitShadow(S, V(0, 5, 30), 100);
      return { ...G.warm, exposure: 0.62, sat: 0.8, focus: 200, bloom: 0.6, vignette: 0.7, fade: 1 - smooth(33.5, 35.0, t) + smooth(40.6, 41.4, t) };
    } },

  // =============================================================== II · the calm
  { t0: 41.4, t1: 45.6, set: 'sea', name: 'II · The wind had died',
    run(W, t, k, cam) {
      const S = sea(W, t, A.calm, { isle: false, wind: 0.02, sway: 0.05 });
      const p = SL(S.ship, -1.5 + k * 0.6, S.ship.deckY + 1.5, 2.3);
      camLook(cam, p, SL(S.ship, 1.8, S.ship.deckY + lerp(10, 13.5, ease(k)), -0.3), 50); fitShadow(S, SL(S.ship, 0, 6, 0), 16);
      return { ...G.day, focus: 9, aperture: 0.1, bloom: 0.55, fade: 1 - smooth(41.4, 42.2, t) };
    } },
  { t0: 45.6, t1: 50.0, set: 'sea', name: 'II · Still as glass',
    run(W, t, k, cam) {
      const S = sea(W, t, { ...A.calm, amp: 0.012 }, { isle: false, wind: 0.02, sway: 0.05 });
      const p = V(lerp(26, 21, k), 0.75, 151);
      camLook(cam, p, V(-6, 4.5, 128), 36); fitShadow(S, V(-6, 4, 128), 22);
      return { ...G.day, focus: p.distanceTo(V(-6, 4, 128)), aperture: 0.25, bloom: 0.55 };
    } },
  { t0: 50.0, t1: 56.4, set: 'cabin', name: 'II · Thomas Reed checks his charts',
    run(W, t, k, cam) {
      const C = cabin(W, t);
      const R = C.reed; R.group.visible = true; R.group.position.set(0, 0.05, -0.82); R.group.rotation.set(0, PI, 0);
      const look = Math.sin(t * 0.9);
      R.pose({ ...SIT, lean: 0.3, pitch: 0.32, yaw: look * 0.25, armL: [-1.05, 0.12], armR: [-1.2 - 0.12 * Math.sin(t * 1.3), -0.05] });
      C.dividers.position.set(0.2 + 0.08 * Math.sin(t * 0.6), C.DY + 0.006, 0.05);
      const p = V(lerp(-1.35, -1.1, k), lerp(1.62, 1.55, k), lerp(-2.95, -2.85, k));
      camLook(cam, p, V(0, 1.05, -1.25), 46);
      return { ...G.cabin, focus: p.distanceTo(V(0, 1.3, -0.85)), aperture: 0.8, bloom: 0.5 };
    } },
  { t0: 56.4, t1: 62.6, set: 'cabin', name: 'II · Every map agreed',
    run(W, t, k, cam) {
      const C = cabin(W, t);
      C.dividers.position.set(lerp(0.0, 0.1, ease(k)), C.DY + 0.006, lerp(0.12, 0.0, ease(k)));
      const c = V(lerp(-0.02, 0.04, ease(k)), C.DY, lerp(-1.58, -1.6, ease(k)));
      const p = c.clone().add(V(0, lerp(0.86, 0.74, ease(k)), lerp(0.21, 0.18, ease(k))));
      camLook(cam, p, c, 40);
      return { ...G.cabin, focus: p.distanceTo(c), aperture: 0.6, bloom: 0.5 };
    } },
  { t0: 62.6, t1: 66.2, set: 'sea', name: 'II · Dawn on the seventh day',
    run(W, t, k, cam) {
      const S = sea(W, t, A.mist, { wind: 0.05 });
      const p = V(-78, 3.2, lerp(117, 119, k));
      camLook(cam, p, V(-6, 6, 129), 34); fitShadow(S, V(-6, 4, 128), 22);
      return { ...G.warm, focus: 75, aperture: 0.1, bloom: 0.9, thresh: 0.85 };
    } },
  { t0: 66.2, t1: 69.6, set: 'sea', name: 'II · The lookout shouts',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.mist, 0.011), { wind: 0.05, birds: 0.5 });
      const L = S.people.hand1; onShip(S.ship, L, 9.6, S.ship.deckY, -2.2, PI + 0.25);
      const point = smooth(66.6, 67.4, t);
      L.pose({ armR: [lerp(-0.2, -2.0, point), 0.12], armL: [-0.3, 0.08], lean: -0.05 * point, pitch: -0.12, mouth: talk(t, 67.6, 69.3, 9) });
      const p = SL(S.ship, 12.5, S.ship.deckY + 1.8, 0.1).add(shake(t, 0.02));
      camLook(cam, p, V(-22, 7, 74), 44); fitShadow(S, SL(S.ship, 9.6, 2, -2), 6);
      return { ...G.warm, focus: 2.6, aperture: 0.5, bloom: 0.7 };
    } },
  { t0: 69.6, t1: 76.8, set: 'sea', name: 'II · Green, sand, birds',
    run(W, t, k, cam) {
      const S = sea(W, t, mixA(fog(A.mist, 0.012), { ...A.tropic, sunDir: [0.8, 0.35, 0.45] }, smooth(0.0, 1.0, k) * 0.7), { birds: 1, mist: 0.3 * (1 - k) });
      const p = V(lerp(-18, -12, ease(k)), lerp(7, 5.5, ease(k)), lerp(120, 104, ease(k)));
      camLook(cam, p, V(0, lerp(9, 12, k), 22), 42); fitShadow(S, V(-4, 4, 48), 40);
      return { ...G.warm, focus: 60, bloom: 0.6 };
    } },
  { t0: 76.8, t1: 80.0, set: 'sea', name: 'II · The captain decides',
    run(W, t, k, cam) {
      const S = sea(W, t, { ...A.tropic, sunDir: [0.8, 0.4, 0.45] }, { birds: 1, wind: 0.05 });
      const sl = railSlots(S.ship)[2], C = S.people.captain; S.scope.visible = true;
      onShip(S.ship, C, sl.x, S.ship.deckY, sl.z, PI - 0.1);
      const lower = smooth(0.45, 0.8, k);
      C.pose({ armR: [lerp(-1.75, -0.3, lower), lerp(-0.35, 0.05, lower)], armL: [-0.25, 0.08], pitch: lerp(-0.05, 0.08, lower), yaw: lerp(0, -0.25, lower) });
      const p = SL(S.ship, sl.x + 1.7, S.ship.deckY + 1.95, sl.z - 2.4);
      camLook(cam, p, SL(S.ship, sl.x, S.ship.deckY + 1.9, sl.z), 36); fitShadow(S, SL(S.ship, sl.x, 2, sl.z), 6);
      return { ...G.day, focus: 3.0, aperture: 0.7, bloom: 0.4 };
    } },
  { t0: 80.0, t1: 83.5, set: 'sea', name: 'II · The boat is lowered',
    run(W, t, k, cam) {
      const S = sea(W, t, { ...A.tropic, sunDir: [0.8, 0.4, 0.45] }, { birds: 1, wind: 0.05 });
      const b = SL(S.ship, 0, 0, -6.6); boat(S, t, b.x, b.z, 0, {});
      const p = SL(S.ship, -5.5, S.ship.deckY + 3.4, -2.0);
      camLook(cam, p, V(b.x + 1.5, 0.6, b.z), 44); fitShadow(S, V(b.x, 1, b.z), 9);
      return { ...G.day, focus: p.distanceTo(V(b.x, 0.6, b.z)), aperture: 0.35, bloom: 0.4 };
    } },

  // =============================================================== III · ashore
  { t0: 83.5, t1: 88.7, set: 'sea', name: 'III · Rowing over the shallows',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 1 }); const z = lerp(81, 70.5, k);
      boat(S, t, -8, z, PI / 2, { row: 1, phase: t * 3.2 });
      const p = V(-3.2, 7.2, z + 11);
      camLook(cam, p, V(-8.5, 0, z - 9), 44); fitShadow(S, V(-8, 0.5, z - 4), 14);
      return { ...G.day, focus: p.distanceTo(V(-8, 0, z)), aperture: 0.2, bloom: 0.4, fade: 1 - smooth(83.5, 84.3, t) };
    } },
  { t0: 88.7, t1: 92.0, set: 'sea', name: 'III · The perfect beach',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 1 });
      boat(S, t, LANDING.x, LANDING.z, PI / 2, { ground: true, empty: true });
      [['captain', -10.0, 58.6, 0.3], ['reed', -6.4, 58.0, -0.4], ['hand1', -9.6, 61, 0.9], ['hand4', -6.2, 60.8, 2.0]].forEach(([id, x, z, yaw]) => { onGround(S.people[id], x, z, yaw + PI); S.people[id].pose({ armL: [-0.15, 0.1], armR: [-0.15, 0.1], yaw: Math.sin(t * 0.5 + x) * 0.3 }); });
      const cx = lerp(5.2, 3.8, k), p = V(cx, isleHeight(cx, 61.6) + 1.55, 61.6);
      camLook(cam, p, V(-9, 1.3, lerp(59.5, 60.5, k)), 40); fitShadow(S, V(-8, 1, 59), 12);
      return { ...G.day, focus: p.distanceTo(V(-8, 1, 60)), aperture: 0.3, bloom: 0.45 };
    } },
  { t0: 92.0, t1: 97.0, set: 'sea', name: 'III · No footprints',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 1 });
      boat(S, t, LANDING.x, LANDING.z, PI / 2, { ground: true, empty: true });
      const kr = 0.06 + smooth(0.15, 1.0, k) * 0.5;
      S.island.showFootprints(kr);
      if (kr > 0) walkers(S, ['hand2', 'hand3', 'captain', 'reed', 'hand5', 'hand6'], kr * 0.24 + 0.012, t);
      const p = V(-12.2, Math.max(0.4, isleHeight(-12.2, 63.6)) + 2.3, 63.6);
      camLook(cam, p, V(-6.6, 0.9, 52), 50); fitShadow(S, V(-7, 1, 56), 9);
      return { ...G.day, focus: 5.5, aperture: 0.5, bloom: 0.4 };
    } },
  { t0: 97.0, t1: 103.2, set: 'sea', name: 'III · Heavy with fruit, silent',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0.4, foot: 0.55 });
      const s = lerp(0.44, 0.5, k);
      walkers(S, ['hand2', 'captain', 'reed', 'hand5'], s, t, { lane0: 1 });
      const p = P(s + 0.075, 1.75, 0.3);
      camLook(cam, p, P(s, 1.5, 0.2), 46); fitShadow(S, P(s + 0.03, 2), 12);
      return { ...G.day, focus: p.distanceTo(P(s, 1.5)), aperture: 0.6, bloom: 0.45, tint: [1.0, 1.02, 0.94] };
    } },
  { t0: 103.2, t1: 107.8, set: 'sea', name: 'III · A spring of clear, cold water',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0.3, foot: 0.55 });
      
      [['hand2', 1.75], ['hand5', 2.35]].forEach(([id, a]) => {
        const x = SPRING.x + Math.cos(a) * 3.05, z = SPRING.z + Math.sin(a) * 3.05;
        onGround(S.people[id], x, z, faceTo(x, z, SPRING.x, SPRING.z));
        S.people[id].pose({ ...KNEEL, lean: 0.7, pitch: 0.5, armL: [-1.1, 0.1], armR: [-1.3 + 0.2 * Math.sin(t * 1.5 + a), 0.1] });
      });
      ['captain', 'reed'].forEach((id, i) => { const x = SPRING.x + 3.6 + i * 1.2, z = SPRING.z + 3.2 - i * 0.6; onGround(S.people[id], x, z, faceTo(x, z, SPRING.x, SPRING.z) + 0.3 * i); S.people[id].pose({ armL: [-0.1, 0.1], armR: [-0.1, 0.1], yaw: -0.3 }); });
      const p = V(lerp(12.8, 12.2, k), CLEARING.h + lerp(2.6, 2.2, k), lerp(0.6, 0.1, k));
      camLook(cam, p, V(SPRING.x, CLEARING.h - 0.2, SPRING.z - 0.6), 42); fitShadow(S, V(SPRING.x + 2, 8, SPRING.z), 9);
      return { ...G.day, focus: p.distanceTo(V(SPRING.x, 8, SPRING.z)), aperture: 0.6, bloom: 0.5 };
    } },
  { t0: 107.8, t1: 111.6, set: 'sea', name: 'III · A circle of standing stones',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0.2, foot: 0.55 });
      ['captain', 'reed', 'hand2', 'hand5'].forEach((id, i) => { const v = CL(1.9 + i * 0.4, 7.2); onGround(S.people[id], v.x, v.z, faceTo(v.x, v.z, CLEARING.x, CLEARING.z)); S.people[id].pose({ armL: [-0.1, 0.1], armR: [-0.1, 0.1], yaw: Math.sin(t * 0.4 + i) * 0.3 }); });
      const e = ease(k), p = V(lerp(10.4, 11.2, e), CLEARING.h + lerp(1.3, 5.2, e), lerp(-1.2, 0.2, e));
      camLook(cam, p, V(CLEARING.x, CLEARING.h + lerp(1.0, 0.6, e), CLEARING.z), lerp(44, 50, e)); fitShadow(S, V(CLEARING.x, 9, CLEARING.z), 10);
      return { ...G.day, focus: p.distanceTo(V(CLEARING.x, 9, CLEARING.z)), aperture: 0.3, bloom: 0.45 };
    } },
  { t0: 111.6, t1: 115.9, set: 'sea', name: 'III · The same spiral',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0, foot: 0.55 });
      const st = S.island.stones[4]; st.mesh.updateMatrixWorld(true);
      const c = st.carve.getWorldPosition(V(0, 0, 0)), n = V(0, 0, 1).applyQuaternion(st.mesh.quaternion);
      const side = V(n.z, 0, -n.x);
      const p = c.clone().addScaledVector(n, lerp(1.9, 1.25, ease(k))).addScaledVector(side, lerp(0.35, -0.1, k)).add(V(0, 0.08, 0));
      camLook(cam, p, c, 38); fitShadow(S, c, 5);
      return { ...G.day, focus: p.distanceTo(c), aperture: 1.2, bloom: 0.4 };
    } },
  { t0: 115.9, t1: 121.0, set: 'sea', name: 'III · Reed stands in the circle',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0, foot: 0.55 });
      S.island.carveMat.emissiveIntensity = 0.08 * k;
      const R = S.people.reed; onGround(R, CLEARING.x, CLEARING.z, 2.4); R.pose({ armL: [-0.08, 0.12], armR: [-0.08, 0.12], pitch: -0.12, yaw: 0.15 * Math.sin(t * 0.3) });
      ['captain', 'hand2', 'hand5', 'hand3'].forEach((id, i) => { const v = CL(1.6 + i * 0.5, 7.4); onGround(S.people[id], v.x, v.z, faceTo(v.x, v.z, CLEARING.x, CLEARING.z)); S.people[id].pose({ armL: [-0.1, 0.1], armR: [-0.1, 0.1] }); });
      const a = lerp(-0.75, -0.25, k), p = CL(a, 3.6, 1.5);
      camLook(cam, p, V(CLEARING.x, CLEARING.h + 1.15, CLEARING.z), 40); fitShadow(S, V(CLEARING.x, 9, CLEARING.z), 10);
      return { ...G.day, focus: p.distanceTo(V(CLEARING.x, 9, CLEARING.z)), aperture: 0.5, bloom: 0.45, sat: 0.95 };
    } },
  { t0: 121.0, t1: 127.5, set: 'sea', name: 'III · He could hear something',
    run(W, t, k, cam) {
      const S = sea(W, t, A.tropic, { birds: 0, foot: 0.55, palmWind: 0.15 });
      S.island.carveMat.emissiveIntensity = 0.08 + 0.15 * k;
      const R = S.people.reed; onGround(R, CLEARING.x, CLEARING.z, 2.4);
      R.pose({ armL: [-0.08, 0.12], armR: [-0.08, 0.12], pitch: lerp(-0.12, -0.2, k), yaw: lerp(0.15, -0.35, smooth(0.3, 0.8, k)) });
      R.lookEyes(lerp(0, -0.6, smooth(0.3, 0.8, k)), 0.2);
      const h = V(CLEARING.x, CLEARING.h + 1.78, CLEARING.z), f = V(Math.sin(2.4), 0, Math.cos(2.4));
      const p = h.clone().addScaledVector(f, lerp(1.7, 1.05, ease(k))).add(V(0.25, -0.05, 0)).add(shake(t, 0.006));
      camLook(cam, p, h, 34); fitShadow(S, h, 4);
      return { ...G.day, focus: p.distanceTo(h), aperture: 1.4, bloom: 0.45, sat: lerp(0.95, 0.8, k), vignette: 0.6, fade: smooth(126.9, 127.5, t) };
    } },

  // =============================================================== IV · the darkening
  { t0: 127.5, t1: 132.6, set: 'sea', name: 'IV · Something happened to the sun',
    run(W, t, k, cam) {
      const S = sea(W, t, mixA(A.tropic, { ...A.eerie, sunDir: A.tropic.sunDir }, smooth(0.35, 1, k) * 0.45), { birds: 0.5 * (1 - k), foot: 0.55 });
      const p = CL(4.4, 1.2, 0.9);
      const d = S.U.uSunDir.value.clone();
      camLook(cam, p, p.clone().addScaledVector(d, 30).add(V(0, -4, 0)), 50); fitShadow(S, V(CLEARING.x, 9, CLEARING.z), 10);
      return { ...G.day, focus: 30, bloom: 0.9, thresh: 0.75, fade: 1 - smooth(127.5, 128.3, t) };
    } },
  { t0: 132.6, t1: 140.6, set: 'sea', name: 'IV · The day pulled away',
    run(W, t, k, cam) {
      const e = ease(k), tt = 132.6 + (t - 132.6) * 6;
      const S = sea(W, t, mixA(A.tropic, A.eerie, e), { tt, birds: 1 - smooth(0.1, 0.6, k), palmWind: lerp(0.35, 0.8, e) });
      boat(S, tt, LANDING.x, LANDING.z, PI / 2, { ground: true, empty: true });
      const p = V(30, 11, 104);
      camLook(cam, p, V(-6, 9, 22), 40); fitShadow(S, V(-4, 6, 30), 90);
      return { ...mixA(G.day, G.gloom, e), focus: 80, bloom: lerp(0.4, 0.7, e) };
    } },
  { t0: 140.6, t1: 144.3, set: 'sea', name: 'IV · Fog crept out of the trees',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.gloom, lerp(0.014, 0.03, k)), { mist: lerp(0.2, 0.9, k), foot: 0.55, palmWind: 0.6 });
      const p = P(0.6, 1.6, 0.2);
      camLook(cam, p, P(0.7, lerp(2.4, 3.6, ease(k))), 44); fitShadow(S, P(0.64, 2), 12);
      return { ...G.gloom, focus: 12, bloom: 0.5 };
    } },
  { t0: 144.3, t1: 149.8, set: 'sea', name: 'IV · "Back to the boat! Now!"',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.gloom, 0.03), { mist: 0.9, foot: 0.55, palmWind: 0.6 });
      const C = S.people.captain, cx = 14.2, cz = -1.6;
      onGround(C, cx, cz, faceTo(cx, cz, 11.6, 3.6) - 0.4);
      const wave = Math.sin((t - 144.3) * 5);
      C.pose({ armR: [-1.6 + 0.6 * wave * smooth(144.6, 145, t) * (1 - smooth(147, 147.6, t)), 0.5], armL: [-0.2, 0.1], yaw: 0.5 * Math.sin(t * 0.8), mouth: talk(t, 144.5, 146.1, 10) });
      ['hand2', 'hand3', 'hand5', 'hand6'].forEach((id, i) => {
        const run = smooth(145.2 + i * 0.4, 148.5 + i * 0.4, t), a = 0.9 + i * 0.45;
        const v0 = CL(a, 5.8), x = lerp(v0.x, 13.2 - i * 0.7, run), z = lerp(v0.z, -0.4 + i * 0.3, run);
        onGround(S.people[id], x, z, faceTo(v0.x, v0.z, 11.6, 3.6)); S.people[id].walk(t * 11 + i, run > 0 && run < 1 ? 1.4 : 0.1);
      });
      const p = V(11.6, isleHeight(11.6, 3.6) + 1.6, 3.6);
      camLook(cam, p, V(14.6, CLEARING.h + 1.6, -2.6), 42); fitShadow(S, V(14, 9, -2), 8);
      return { ...G.gloom, focus: p.distanceTo(V(14.2, 10, -1.6)), aperture: 0.6, bloom: 0.5 };
    } },
  { t0: 149.8, t1: 153.2, set: 'sea', name: 'IV · They counted. Twelve.',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.gloom, 0.024), { mist: 0.5, foot: 0.55 });
      boat(S, t, LANDING.x, LANDING.z, PI / 2, { ground: true, empty: true });
      ['captain', ...Array.from({ length: 11 }, (_, i) => `hand${i + 1}`)].forEach((id, i) => {
        const x = -14.5 + i * 1.05, z = 53.6 + Math.sin(i * 1.7) * 0.2; onGround(S.people[id], x, z, 0.1 * Math.sin(i * 2.3));
        S.people[id].pose({ armL: [-0.08, 0.1], armR: [-0.08, 0.1], pitch: -0.05, yaw: 0.2 * Math.sin(i * 1.3) });
      });
      const x = lerp(-13.2, -7.6, ease(k)), p = V(x, isleHeight(x, 57.8) + 1.8, 57.8);
      camLook(cam, p, V(x + 1.4, isleHeight(x, 53.6) + 1.55, 53.6), 46); fitShadow(S, V(-8, 1, 56), 12);
      return { ...G.gloom, focus: 2.7, aperture: 0.8, bloom: 0.45 };
    } },
  { t0: 153.2, t1: 156.8, set: 'sea', name: 'IV · Thomas Reed was gone',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.gloom, 0.034), { mist: 1, foot: 0.55, palmWind: 0.5 });
      const p = P(0.17, 1.65, 0.2);
      camLook(cam, p.clone().add(shake(t, 0.01)), P(0.36, 2.0), lerp(44, 40, k)); fitShadow(S, P(0.26, 2), 12);
      return { ...G.gloom, focus: 14, bloom: 0.45, exposure: 0.95 };
    } },
  { t0: 156.8, t1: 164.4, set: 'sea', name: 'IV · They called his name',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.gloom, 0.034), { mist: 1, foot: 0.55, palmWind: 0.5 });
      S.handLanterns.forEach((L, i) => L.set(0.9 + 0.1 * Math.sin(t * 8 + i)));
      const calls = [[156.95, 158.2], [159.4, 160.4], [161.6, 162.6], [163.0, 164.0]];
      [['captain', 0.205, -0.9], ['hand2', 0.2, 0.3], ['hand5', 0.212, 1.3], ['hand1', 0.19, 1.6], ['hand3', 0.186, -1.6]].forEach(([id, s, off], i) => {
        const v = P(s, 0, off), pp = pathPoint(s); onGround(S.people[id], v.x, v.z, pp.dir + 0.2 * Math.sin(i * 2));
        const [c0, c1] = calls[i % calls.length], m = talk(t, c0 + i * 0.15, c1 + i * 0.15, 6);
        const hands = id === 'captain' || id === 'hand1';
        S.people[id].pose({ armL: hands ? [-2.2, -0.45] : [-0.2, 0.1], armR: hands ? [-2.2, -0.45] : [-0.9, 0.1], pitch: -0.1, mouth: m, lean: -0.05 });
      });
      const p = P(0.265, 1.75, 0.3);
      camLook(cam, p, P(0.2, 1.6), 42); fitShadow(S, P(0.2, 1), 8);
      return { ...G.gloom, focus: p.distanceTo(P(0.2, 1.6)), aperture: 0.6, bloom: 0.7, exposure: 1.05 };
    } },
  { t0: 164.4, t1: 170.2, set: 'sea', name: 'IV · The boat leaves without him',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(mixA(A.gloom, A.dusk, 0.3), 0.022), { mist: 0.8, foot: 0.55, lanterns: 0.5 });
      const z = lerp(68, 77, k); boat(S, t, -8, z, -PI / 2, { row: 1, phase: t * 3, missing: ['reed'] });
      const p = V(-1.2, 1.25, z + 5.2);
      camLook(cam, p, V(-8.6, 1.4, z - 3.2), 40); fitShadow(S, V(-8, 1, z), 9);
      return { ...G.gloom, focus: p.distanceTo(V(-8, 1, z)), aperture: 0.3, bloom: 0.6 };
    } },
  { t0: 170.2, t1: 175.0, set: 'sea', name: 'IV · A choice he would regret',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(mixA(A.gloom, A.dusk, 0.35), 0.024), { mist: 0.8, foot: 0.55 });
      const z = lerp(79, 85, k), B = boat(S, t, -8, z, -PI / 2, { row: 1, phase: t * 3, missing: ['reed', 'hand1', 'hand2', 'hand10', 'hand11'] });
      const back = smooth(0.25, 0.55, k) * (1 - smooth(0.85, 1, k));
      S.people.captain.pose({ ...SIT, armL: [-0.5, 0.1], armR: [-0.6, 0.15], yaw: lerp(0, 1.25, back), pitch: 0.05 });
      const h = SL(B, -3.6, 1.42, 0), p = SL(B, -2.15, 1.38, 0.2);
      camLook(cam, p, h, 36); fitShadow(S, h, 5);
      return { ...G.gloom, focus: p.distanceTo(h), aperture: 1.0, bloom: 0.55, fade: smooth(174.3, 175.0, t) };
    } },

  // =============================================================== V · the lights
  { t0: 175.0, t1: 180.6, set: 'sea', name: 'V · No one slept',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1 });
      const sl = railCrew(S, ['hand3', 'captain', 'hand6', 'hand9'], t, { from: 2 });
      const a = sl[3], p = SL(S.ship, a.x + lerp(3.2, 2.6, k), S.ship.deckY + 1.85, a.z + 2.8);
      camLook(cam, p, V(a.x - 8, 3, 20), 44); moon(S, cam); fitShadow(S, SL(S.ship, a.x, 2, a.z), 7);
      return { ...G.night, focus: 3.5, aperture: 0.35, bloom: 0.8, fade: 1 - smooth(175, 176, t) };
    } },
  { t0: 180.6, t1: 185.2, set: 'sea', name: 'V · A single lantern on the beach',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1 });
      const L = S.beachLantern; L.group.visible = true; L.set(1); L.group.position.set(-8.5, isleHeight(-8.5, 58.5) + 1.9, 58.5); L.pivot.rotation.set(0, 0, 0.45 * Math.sin(t * 1.5));
      const p = SL(S.ship, -2, S.ship.deckY + 2.0, -3.2);
      camLook(cam, p, L.group.position.clone().add(V(0, -0.6, 0)), lerp(11, 8, ease(k))); moon(S, cam, 0.3);
      return { ...G.night, focus: p.distanceTo(L.group.position), bloom: 1.0, thresh: 0.7 };
    } },
  { t0: 185.2, t1: 192.0, set: 'sea', name: 'V · Signalling the ship',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.night, 0.012), { lanterns: 1 });
      const L = S.beachLantern; L.group.visible = true; L.set(1); L.group.position.set(-8.5, isleHeight(-8.5, 58.5) + 1.9, 58.5); L.pivot.rotation.set(0, 0, 0.55 * Math.sin(t * 1.5));
      const p = V(lerp(-4.6, -5.4, k), isleHeight(-5, 63.2) + 1.25, 63.4);
      camLook(cam, p, V(-8.5, isleHeight(-8.5, 58.5) + 1.3, 58.5), 40); moon(S, cam, 0.2); fitShadow(S, V(-8, 1, 59), 8);
      return { ...G.night, focus: p.distanceTo(L.group.position), aperture: 0.5, bloom: 1.0, thresh: 0.7 };
    } },
  { t0: 192.0, t1: 196.2, set: 'sea', name: 'V · Lights, one by one',
    run(W, t, k, cam) {
      const lk = lerp(0.02, 0.45, smooth(192.6, 196.2, t));
      const S = sea(W, t, A.night, { lanterns: 1, lights: lk });
      railCrew(S, ['hand3', 'captain', 'hand6', 'hand9'], t, { from: 2 });
      const sl = railSlots(S.ship)[4], p = SL(S.ship, sl.x + 1.4, S.ship.deckY + 2.0, sl.z + 2.4);
      camLook(cam, p, V(sl.x - 4, 6, 20), 40); moon(S, cam, 0.35); fitShadow(S, SL(S.ship, sl.x, 2, sl.z), 7);
      return { ...G.night, focus: 70, bloom: 1.1, thresh: 0.6 };
    } },
  { t0: 196.2, t1: 200.0, set: 'sea', name: 'V · Hundreds of them',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, lights: lerp(0.45, 1, k) });
      glowWater(S, 0.25 * k);
      const p = V(lerp(70, 60, k), lerp(74, 66, k), lerp(170, 160, k));
      camLook(cam, p, V(-4, 0, 22), 42); moon(S, cam, 0.35);
      return { ...G.night, focus: 160, bloom: 1.2, thresh: 0.6 };
    } },
  { t0: 200.0, t1: 204.4, set: 'sea', name: 'V · The island began to move',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, lights: 1, isleY: -1.4 * ease(k) });
      glowWater(S, 0.25 + 0.75 * k);
      const p = V(18, 1.5, 94).add(shake(t, 0.03 * k));
      camLook(cam, p, V(-6, 2.5 - 0.5 * k, 60), 40); moon(S, cam, 0.3);
      return { ...G.night, focus: 40, bloom: 1.2, thresh: 0.6 };
    } },
  { t0: 204.4, t1: 210.0, set: 'sea', name: 'V · It simply sank',
    run(W, t, k, cam) {
      const y = -1.4 - 34 * Math.pow(ease(k), 1.2);
      const S = sea(W, t, A.night, { lanterns: 1, lights: 1, isleY: y });
      glowWater(S, 1);
      railCrew(S, ['hand3', 'captain', 'hand6', 'hand9', 'hand1', 'hand4'], t, { from: 1 });
      const p = SL(S.ship, lerp(-24, -21, k), 13, 20);
      camLook(cam, p, V(-2, 4, 30), 40); moon(S, cam, 0.35); fitShadow(S, V(-6, 2, 128), 20);
      return { ...G.night, focus: 100, bloom: 1.2, thresh: 0.6 };
    } },
  { t0: 210.0, t1: 213.0, set: 'sea', name: 'V · Without a sound',
    run(W, t, k, cam) {
      const S = sea(W, t, A.night, { lanterns: 1, lights: 1, isleY: -35.4 - 25 * k });
      glowWater(S, 1 - k); S.blueFill.intensity = 30 * (1 - k);
      const ids = ['hand3', 'captain', 'hand6'], sl = railCrew(S, ids, t, { from: 3, pose: { pitch: -0.08 } });
      const a = sl[4], b = sl[3]; S.blueFill.position.copy(SL(S.ship, a.x, S.ship.deckY + 3, a.z - 12));
      const mid = SL(S.ship, (a.x + b.x) / 2, S.ship.deckY + 1.8, a.z);
      const p = SL(S.ship, (a.x + b.x) / 2 + lerp(-0.8, 0.8, k), S.ship.deckY + 1.75, a.z - 2.6);
      camLook(cam, p, mid, 40); fitShadow(S, mid, 5);
      return { ...G.night, focus: p.distanceTo(mid), aperture: 0.9, bloom: 0.9, fade: smooth(212.3, 213, t) };
    } },

  // =============================================================== VI · first light
  { t0: 213.0, t1: 217.9, set: 'sea', name: 'VI · The fog was gone',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.first, lerp(0.05, 0.008, ease(k))), { isle: false });
      const p = V(-2, 1.4, lerp(112, 106, k));
      camLook(cam, p, V(-8, 3, 20), 44);
      return { ...G.day, sat: 0.85, focus: 80, bloom: 0.7, fade: 1 - smooth(213, 214.2, t) };
    } },
  { t0: 217.9, t1: 220.1, set: 'sea', name: 'VI · So was the island',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.first, 0.008), { isle: false });
      const sl = railCrew(S, ['captain'], t, { from: 5 });
      const p = SL(S.ship, sl[5].x + 2.2, S.ship.deckY + 2.2, sl[5].z + 3.2);
      camLook(cam, p, V(sl[5].x - 30, 2, 20), 52); fitShadow(S, SL(S.ship, sl[5].x, 2, sl[5].z), 7);
      return { ...G.day, sat: 0.85, focus: 3.5, aperture: 0.25, bloom: 0.6 };
    } },
  { t0: 220.1, t1: 224.6, set: 'sea', name: 'VI · Only open ocean',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.first, 0.008), { isle: false });
      const sl = railCrew(S, ['hand4', 'captain', 'hand1', 'hand7'], t, { from: 3 });
      const a = sl[4], b = sl[5];
      const x = lerp(a.x - 0.2, a.x + 0.9, ease(k)), p = SL(S.ship, x, S.ship.deckY + 1.85, a.z - 3.1);
      camLook(cam, p, SL(S.ship, x + 0.3, S.ship.deckY + 1.8, a.z), 38); fitShadow(S, SL(S.ship, a.x, 2, a.z), 7);
      return { ...G.day, sat: 0.85, focus: 2.9, aperture: 0.8, bloom: 0.5 };
    } },
  { t0: 224.6, t1: 227.4, set: 'sea', name: 'VI · A sounding line',
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.first, 0.008), { isle: false });
      const sl = railSlots(S.ship)[2], H = S.people.hand6;
      onShip(S.ship, H, sl.x, S.ship.deckY, sl.z, PI);
      const pay = Math.sin(t * 4) * 0.12;
      H.pose({ armL: [-1.2 + pay, -0.1], armR: [-1.0 - pay, -0.1], lean: 0.35, pitch: 0.6 });
      const top = SL(S.ship, sl.x, S.ship.topY(sl.u) + 0.04, -S.ship.half(sl.u) - 0.06);
      segment(S.line, top, V(top.x, waveHeight(top.x, top.z - 0.4, t, S.U.uAmp.value) - 0.2, top.z - 0.4));
      S.coil.visible = true; S.coil.position.copy(SL(S.ship, sl.x + 0.9, S.ship.deckY + 0.07, sl.z + 0.5)); S.coil.quaternion.copy(S.ship.group.quaternion); S.coil.rotateX(PI / 2);
      const p = SL(S.ship, sl.x + 2.1, S.ship.topY(sl.u) + 0.7, sl.z - 2.9);
      camLook(cam, p, V(top.x - 0.2, top.y - 0.7, top.z - 0.2), 46); fitShadow(S, SL(S.ship, sl.x, 2, sl.z), 6);
      return { ...G.day, sat: 0.85, focus: p.distanceTo(top), aperture: 0.7, bloom: 0.5 };
    } },
  { t0: 227.4, t1: 231.6, set: 'under', name: 'VI · No bottom',
    run(W, t, k, cam) {
      const U = W.under; U.U.uTime.value = t; U.U.uFlash.value = 0; U.ship.group.visible = false;
      const y = lerp(-4, -34, k);
      U.lead.position.set(0, y, 0); segment(U.rope, V(0, 0.5, 0), V(0, y + 0.17, 0)); U.lead.visible = true;
      const p = V(0.9, y - lerp(0.3, 1.1, k), 1.4);
      camLook(cam, p, V(0, y - 0.6, 0), 46);
      return { focus: p.distanceTo(V(0, y, 0)), aperture: 0.9, bloom: 0.6, vignette: 0.7, sat: 0.85, exposure: 1.1 };
    } },
  { t0: 231.6, t1: 237.8, set: 'sea', name: "VI · Thomas Reed's hat",
    run(W, t, k, cam) {
      const S = sea(W, t, fog(A.first, 0.008), { isle: false });
      const hx = -8 + 0.15 * t - 0.15 * 231.6, hz = 66; const amp = S.U.uAmp.value;
      const hy = waveHeight(hx, hz, t, amp), dx = waveHeight(hx + 0.3, hz, t, amp) - waveHeight(hx - 0.3, hz, t, amp), dz = waveHeight(hx, hz + 0.3, t, amp) - waveHeight(hx, hz - 0.3, t, amp);
      S.hat.visible = true; S.hat.position.set(hx, hy - 0.01, hz); S.hat.rotation.set(dz * 1.6, t * 0.08, -dx * 1.6);
      const c = V(hx, hy + 0.06, hz), p = c.clone().add(V(lerp(2.2, 1.3, ease(k)), lerp(0.7, 0.42, k), lerp(1.7, 1.0, ease(k))));
      camLook(cam, p, c, 32); fitShadow(S, c, 3);
      return { ...G.day, sat: 0.9, focus: p.distanceTo(c), aperture: 1.6, bloom: 0.8, thresh: 0.85 };
    } },
  { t0: 237.8, t1: 242.4, set: 'cabin', name: 'VI · He wrote the position',
    run(W, t, k, cam) {
      const C = cabin(W, t, { day: 0.85 });
      const K = C.captain; K.group.visible = true; K.group.position.set(0.28, 0.05, -0.84); C.chair.position.set(0.28, 0, 0.78); K.group.rotation.set(0, PI, 0);
      K.pose({ ...SIT, lean: 0.35, pitch: 0.6, armL: [-1.0, 0.18], armR: [-1.12, -0.22] });
      const lb = C.logbook, pg = W2(C, lb, 0.122 + 0.02 * Math.sin(t * 3), 0.05, 0.06 + 0.012 * Math.sin(t * 9.5));
      C.quill.position.copy(C.desk.worldToLocal(pg.clone().add(V(0.0, 0.11, -0.02)))); C.quill.rotation.set(-0.35, 0, -0.4 + 0.08 * Math.sin(t * 9.5));
      const c = W2(C, lb, 0.122, 0.035, 0), p = c.clone().add(V(lerp(0.46, 0.4, k), lerp(0.64, 0.56, k), lerp(0.36, 0.3, k)));
      camLook(cam, p, c, 40);
      return { ...G.cabin, focus: p.distanceTo(c), aperture: 1.2, bloom: 0.5 };
    } },
  { t0: 242.4, t1: 247.0, set: 'sea', name: 'VI · And sailed for home',
    run(W, t, k, cam) {
      const ship = { x: lerp(-6, 6, k), z: 128, h: 0 };
      const S = sea(W, t, fog(A.first, 0.0035), { isle: false, ship, wind: 0.9, sway: 0.4 });
      const hx = -8 + 0.15 * (t - 231.6), hz = 66, hy = waveHeight(hx, hz, t, S.U.uAmp.value);
      S.hat.visible = true; S.hat.position.set(hx, hy - 0.01, hz); S.hat.rotation.set(0, t * 0.08, 0);
      const p = V(hx - 0.5, 0.85, hz - 1.9);
      camLook(cam, p, V(ship.x, -7, ship.z), 50); fitShadow(S, V(ship.x, 3, ship.z), 20);
      return { ...G.day, sat: 0.85, focus: lerp(2.0, 62, smooth(0.35, 0.65, k)), aperture: 0.5, bloom: 0.7, fade: smooth(246.3, 247, t) };
    } },

  // =============================================================== VII · the map
  { t0: 247.0, t1: 254.0, set: 'cabin', name: 'VII · A collection of old sea charts',
    run(W, t, k, cam) {
      const C = study(W, t), e = ease(k);
      const p = V(lerp(37.0, 40.2, e), lerp(1.55, 1.45, e), lerp(-1.15, 0.95, e));
      const lb = W2(C, C.oldLog, 0.13, 0.03, 0);
      camLook(cam, p, V(lerp(37.2, lb.x, e), lerp(1.4, lb.y, e), lerp(-2.3, lb.z, e)), 42);
      return { ...G.study, focus: lerp(1.3, p.distanceTo(lb), e), aperture: 0.8, bloom: 0.6, fade: 1 - smooth(247, 248.2, t) };
    } },
  { t0: 254.0, t1: 258.8, set: 'cabin', name: 'VII · Tucked inside',
    run(W, t, k, cam) {
      const C = study(W, t);
      C.lidPivot.rotation.set(0, 0, (PI - 0.15) * ease(smooth(0.05, 0.55, k)));
      C.map.visible = true; C.map.position.set(0.15, 0.047, 0.01); C.map.rotation.set(0, 0.32, 0); C.map.scale.setScalar(0.44);
      C.mapHinge.position.set(0, 0.009, 0); C.mapHinge.rotation.set(PI - 0.07, 0, 0);
      const c = W2(C, C.oldLog, 0.06, 0.04, 0), p = c.clone().add(V(0.12, lerp(0.62, 0.48, k), lerp(0.55, 0.42, k)));
      camLook(cam, p, c, 40);
      return { ...G.study, focus: p.distanceTo(c), aperture: 1.0, bloom: 0.6 };
    } },
  { t0: 258.8, t1: 264.2, set: 'cabin', name: 'VII · It showed an island',
    run(W, t, k, cam) {
      const C = study(W, t); mapOpen(C);
      const e = ease(k), c = W2(C, C.map, lerp(0, 0.02, e), 0, lerp(0.0, -0.02, e));
      const p = c.clone().add(V(0, lerp(0.5, 0.41, e), lerp(0.13, 0.11, e)));
      camLook(cam, p, c, 40);
      return { ...G.study, focus: p.distanceTo(c), aperture: 0.6, bloom: 0.55 };
    } },
  { t0: 264.2, t1: 268.0, set: 'cabin', name: "VII · Thomas Reed's handwriting",
    run(W, t, k, cam) {
      const C = study(W, t); mapOpen(C);
      const c = W2(C, C.map, lerp(0.13, 0.17, k), 0, 0.165), p = c.clone().add(V(0.02, lerp(0.26, 0.2, k), 0.09));
      camLook(cam, p, c, 40);
      return { ...G.study, focus: p.distanceTo(c), aperture: 1.0, bloom: 0.55 };
    } },
  { t0: 268.0, t1: 273.6, set: 'cabin', name: 'VII · Dated 1734',
    run(W, t, k, cam) {
      const C = study(W, t); mapOpen(C);
      const c = W2(C, C.map, 0.175, 0, 0.207), p = c.clone().add(V(-0.01, lerp(0.21, 0.15, ease(k)), lerp(0.08, 0.055, ease(k))));
      camLook(cam, p, c, 40);
      return { ...G.study, focus: p.distanceTo(c), aperture: 1.3, bloom: 0.6, fade: smooth(273.0, 273.6, t) };
    } },
  { t0: 273.6, t1: 279.1, set: 'sea', name: 'VII · Ships that are lost',
    run(W, t, k, cam) {
      const ship = { x: -10, z: lerp(240, 232, k), h: PI / 2 + 0.1 };
      const S = sea(W, t, A.lost, { ship, lanterns: 1, lights: 0.12, wind: 0.3 });
      glowWater(S, 0.15);
      const p = V(ship.x + 7, 2.4, ship.z + 30);
      camLook(cam, p, V(-6, 5, 60), 38); fitShadow(S, V(ship.x, 3, ship.z), 20);
      return { ...G.night, focus: 30, aperture: 0.2, bloom: 1.0, thresh: 0.6, fade: 1 - smooth(273.6, 274.6, t) };
    } },
  { t0: 279.1, t1: 283.3, set: 'sea', name: 'VII · Water and shelter',
    run(W, t, k, cam) {
      const S = sea(W, t, { ...A.night, sunDir: [-0.45, 0.25, 0.85], fogDensity: 0.004 }, { palmWind: 0.4, shipOn: false });
      const x = lerp(9, 7.4, k), p = V(x, isleHeight(x, 60) + 1.6, 60);
      camLook(cam, p, V(-20, 2.6, 63), 46); moon(S, cam, 0.5); fitShadow(S, V(-6, 2, 58), 16);
      return { ...G.night, focus: 15, bloom: 0.9, exposure: 1.35 };
    } },
  { t0: 283.3, t1: 288.6, set: 'sea', name: 'VII · It always keeps one',
    run(W, t, k, cam) { return circleNight(W, t, k, cam, 0); } },
  { t0: 288.6, t1: DURATION, set: 'sea', name: 'End card',
    run(W, t, k, cam) { return circleNight(W, t, 1, cam, k); } },
];

function glowWater(S, k) {
  [[-40, 55], [10, 66], [50, 46], [-80, 18], [82, 8], [-20, -62]].forEach(([x, z], i) => S.U.uGlow.value[i].set(x, z, 32, k * 1.4));
}
function mapOpen(C) {
  C.lidPivot.rotation.set(0, 0, PI - 0.15);
  C.map.visible = true; C.map.position.set(0.06, 0.004, 0.43); C.map.rotation.set(0, -0.12, 0); C.map.scale.setScalar(1);
  C.mapHinge.position.set(0, 0, 0); C.mapHinge.rotation.set(0, 0, 0);
  C.map.updateMatrixWorld(true);
}
function circleNight(W, t, k, cam, end) {
  const S = sea(W, t, { ...A.night, sunDir: [0.3, 0.45, 0.85] }, { palmWind: 0.25, shipOn: false, foot: 0 });
  S.island.carveMat.emissiveIntensity = lerp(0.2, 1.6, smooth(0.1, 0.8, k));
  const L = S.beachLantern; L.group.visible = true; L.set(0.9 + 0.1 * Math.sin(t * 7)); L.pivot.rotation.set(0, 0, 0);
  L.group.position.set(CLEARING.x, isleHeight(CLEARING.x, CLEARING.z) + 0.545, CLEARING.z);
  const e = ease(k), p = CL(0.55, lerp(8.0, 6.2, e), lerp(1.3, 0.95, e));
  camLook(cam, p, V(CLEARING.x, CLEARING.h + 0.6, CLEARING.z), 40); moon(S, cam, 0.3); fitShadow(S, V(CLEARING.x, 9, CLEARING.z), 10);
  return { ...G.night, focus: p.distanceTo(L.group.position), aperture: 0.6, bloom: 1.0, thresh: 0.6, exposure: lerp(1.3, 0.55, smooth(0, 0.4, end)), fade: end ? smooth(0.82, 1, end) : 0 };
}

// QA wrapper: warn if a camera lands inside foliage or under the ground
export const SHOTS = SHOTS_RAW.map((s) => (QA && s.set === 'sea' ? { ...s, run(W, t, k, cam) { const r = s.run(W, t, k, cam); checkCam(W.sea, cam, s.name); return r; } } : s));

// ------------------------------------------------------------------ titles
const GOLD = '#d6b46a', PALE = '#e9e1cf';
const CHAPTERS = [[0.8, 'CHAPTER I', 'THE ISLAND'], [41.6, 'CHAPTER II', 'THE CALM'], [83.7, 'CHAPTER III', 'ASHORE'], [127.7, 'CHAPTER IV', 'THE DARKENING'],
  [175.2, 'CHAPTER V', 'THE LIGHTS'], [213.2, 'CHAPTER VI', 'FIRST LIGHT'], [247.2, 'CHAPTER VII', 'THE MAP']];
export function overlay(t) {
  const lines = [];
  for (const [t0, a, b] of CHAPTERS) {
    const al = smooth(t0, t0 + 0.8, t) * (1 - smooth(t0 + 3.4, t0 + 4.2, t));
    if (al > 0) {
      lines.push({ text: a, font: '17px "FellSC", serif', x: 0.07, y: 0.77, align: 'left', alpha: al * 0.85, color: GOLD, spacing: '5px' });
      lines.push({ text: b, font: '30px "FellSC", serif', x: 0.07, y: 0.82, align: 'left', alpha: al, color: PALE, spacing: '3px' });
    }
  }
  const cap = smooth(5.6, 6.4, t) * (1 - smooth(10.2, 11.0, t));
  if (cap > 0) lines.push({ text: 'The Western Atlantic  ·  1724', font: 'italic 24px "Fell", serif', x: 0.93, y: 0.82, align: 'right', alpha: cap, color: PALE });
  const ti = smooth(34.4, 35.8, t) * (1 - smooth(40.0, 40.9, t));
  if (ti > 0) {
    lines.push({ text: 'LOST LEGENDS', font: '84px "FellSC", serif', y: 0.44, alpha: ti, color: GOLD, spacing: '14px' });
    lines.push({ text: "THE ISLAND THAT WASN'T ON ANY MAP", font: '26px "FellSC", serif', y: 0.56, alpha: ti * smooth(35.2, 36.4, t), color: PALE, spacing: '5px' });
  }
  const y2 = smooth(249.0, 249.8, t) * (1 - smooth(252.6, 253.4, t));
  if (y2 > 0) lines.push({ text: 'Years later', font: 'italic 24px "Fell", serif', x: 0.93, y: 0.82, align: 'right', alpha: y2, color: PALE });
  const en = smooth(289.2, 290.6, t) * (1 - smooth(294.3, 295.3, t));
  if (en > 0) {
    lines.push({ text: 'LOST LEGENDS', font: '84px "FellSC", serif', y: 0.44, alpha: en, color: GOLD, spacing: '14px' });
    lines.push({ text: "SOME PLACES DON'T WANT TO BE FOUND.", font: '28px "FellSC", serif', y: 0.56, alpha: en * smooth(290.4, 291.6, t), color: PALE, spacing: '5px' });
  }
  return lines;
}
