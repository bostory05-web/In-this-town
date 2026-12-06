// LOST LEGENDS — Episode 005: What If You Found a Ship Frozen in Ice for 200 Years?
// The edit: every shot with its timing, camera, action and grade. Times (s) line up with
// script/ep5/narration.json (audio/layout.py) and the Episode 005 mix.
//
// New for this episode: told in the second person ("you" are the youngest hand on the
// Northern Star), real dialogue with lip-sync driven by the voice takes (lips.js), an Arctic
// night under the aurora, and a crack that opens in the ice.
//
// No-z-fight rules kept here:
//  · held things are held: lanterns hang from the fist's hold point; every grip (lantern
//    raised, wheel spokes, rail, mast, door, the pen on the page, Morrow's hand on your wrist)
//    is solved with IK and the leftover gap is reported to window.QAC for the contact scan
//  · frost is a shader effect, never a layer; the crack and the hole are pushed below the sea
//    in the ice shader; the aurora and stars sit at the far plane
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, fbm1 } from '../util.js';
import { buildIce, buildCabin, fitShadow, lockShip, FROZEN } from './sets.js';
import { iceHeight, STAR, OCT, ROUTE, CRACK } from './ice.js';
import { CABIN, BOOK } from './props.js';
import { LIPS } from './lips.js';

export const DURATION = 326.73;
export const NEAR = { ice: 0.05, cabin: 0.02 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const easeIO = (k) => ease(clamp(k));

export async function buildWorld() { return { ice: buildIce(), cabin: buildCabin() }; }

// ------------------------------------------------------------------ helpers
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  return pos.distanceTo(target);
}
const shake = (t, a, sp = 1) => V(fbm1(t * 0.9 * sp) * a, fbm1(t * 0.8 * sp + 31) * a * 0.7, fbm1(t * 0.7 * sp + 77) * a);
const SL = (sh, x, y, z) => sh.group.localToWorld(V(x, y, z));
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
function headOf(p) { p.group.updateMatrixWorld(true); return p.head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1 * p.h, 0)); }
function fwdOf(p) { const f = V(0, 0, 1).applyQuaternion(p.group.quaternion); f.y = 0; return f.normalize(); }
// a close-up: the camera in front of a face (dist m along where they face, side m to their left)
function faceCam(cam, p, { dist = 1, side = 0.2, up = 0.02, fov = 30, aim = [0, 0, 0] } = {}) {
  const head = headOf(p), fwd = fwdOf(p), left = V(fwd.z, 0, -fwd.x);
  const cp = head.clone().addScaledVector(fwd, dist).addScaledVector(left, side).add(V(0, up, 0));
  return camLook(cam, cp, head.clone().add(V(...aim)), fov);
}
const blink = (t, ph = 0) => { const x = (t + ph) % 4.1; return x < 0.12 ? Math.sin((x / 0.12) * PI) : 0; };
const breath = (t, ph = 0) => Math.sin(t * 1.6 + ph);
const QA = (who, gap) => { if (typeof window !== 'undefined' && window.QAC) window.QAC.push({ who, gap }); return gap; };
const idle = (t, i = 0) => ({ breath: breath(t, i), blink: blink(t, i * 1.3), armL: [-0.08, 0.06], armR: [-0.08, 0.06], elbowL: 0.25, elbowR: 0.25 });
function SIT(p, seatY, knee = 1.4) { const drop = Math.max(0, knee - 0.09) * 0.09; return { legL: -1.4, legR: -1.36, kneeL: knee, kneeR: knee - 0.05, bob: seatY / p.h + 0.1 - 0.74 + drop }; }
// your arm 0 and his arm 1 are on the same side when you face each other: hands meet between your shoulders, his fist round your wrist
function clasp(y, m, k = 0.55) {
  y.group.updateMatrixWorld(true); m.group.updateMatrixWorld(true);
  const sy = y.arms[0].getWorldPosition(V(0, 0, 0)), sm = m.arms[1].getWorldPosition(V(0, 0, 0));
  QA('you-reach', y.reach(0, sy.clone().lerp(sm, k)));
  y.group.updateMatrixWorld(true);
  QA('morrow-wrist', m.reach(1, y.wrists[0].getWorldPosition(V(0, 0, 0)).add(V(0, -0.01, 0))));
}
// lip-sync from the actual voice take (24 fps envelope)
function lip(id, t, s = 0.9) {
  const L = LIPS[id]; if (!L) return 0;
  const f = (t - L.at) * 24; if (f < 0 || f >= L.env.length - 1) return 0;
  const i = Math.floor(f), k = f - i; return s * (L.env[i] * (1 - k) + L.env[i + 1] * k);
}
function grip1(p, a, who, o = {}) {
  p.group.updateMatrixWorld(true);
  const i = o.arm ?? (p.arms[0].getWorldPosition(V(0, 0, 0)).distanceTo(a) < p.arms[1].getWorldPosition(V(0, 0, 0)).distanceTo(a) ? 0 : 1);
  QA(who, p.reach(i, a, o)); return i;
}
function grip2(p, a, b, who, o = {}) {
  p.group.updateMatrixWorld(true);
  const side = V(1, 0, 0).applyQuaternion(p.group.getWorldQuaternion(new THREE.Quaternion())); // arm 1 is at +x
  const s0 = p.arms[0].getWorldPosition(V(0, 0, 0));
  const [t0, t1] = a.clone().sub(s0).dot(side) < b.clone().sub(s0).dot(side) ? [a, b] : [b, a];
  QA(`${who}-0`, p.reach(0, t0, o)); QA(`${who}-1`, p.reach(1, t1, o));
}

// ------------------------------------------------------------------ light
const A = {
  twilight: { zenith: [0.035, 0.07, 0.19], horizon: [0.62, 0.42, 0.5], fog: [0.34, 0.36, 0.46], fogDensity: 0.0016,
    sunDir: [-0.92, 0.015, 0.36], sunColor: [1.7, 0.72, 0.48], sunSize: 1.6, cloud: [0.6, 0.45, 0.55], cloudCover: 0.18, horizonFog: 0.2,
    amp: 0.02, light: [0.95, 0.72, 0.68], lightIntensity: 0.9, sky: [0.48, 0.58, 0.85], ground: [0.38, 0.4, 0.5], hemi: 0.95, deep: [0.004, 0.012, 0.022], sss: [0.01, 0.04, 0.05] },
  night: { zenith: [0.004, 0.012, 0.03], horizon: [0.03, 0.07, 0.08], fog: [0.025, 0.05, 0.065], fogDensity: 0.0022,
    sunDir: [-0.38, 0.42, 0.82], sunColor: [0.85, 0.92, 1.1], sunSize: 2.2, cloud: [0.03, 0.05, 0.06], cloudCover: 0.06, horizonFog: 0.22,
    amp: 0.02, light: [0.55, 0.7, 1.0], lightIntensity: 0.95, sky: [0.16, 0.36, 0.38], ground: [0.12, 0.15, 0.2], hemi: 0.6, deep: [0.002, 0.008, 0.014], sss: [0.0, 0.02, 0.03] },
  dark: { zenith: [0.003, 0.008, 0.02], horizon: [0.02, 0.04, 0.05], fog: [0.02, 0.035, 0.045], fogDensity: 0.0026,
    sunDir: [-0.38, 0.42, 0.82], sunColor: [0.7, 0.78, 0.95], sunSize: 2.2, cloud: [0.03, 0.04, 0.05], cloudCover: 0.06, horizonFog: 0.22,
    amp: 0.02, light: [0.45, 0.58, 0.9], lightIntensity: 0.7, sky: [0.12, 0.28, 0.3], ground: [0.08, 0.1, 0.14], hemi: 0.5, deep: [0.002, 0.006, 0.01], sss: [0.0, 0.015, 0.02] },
  dawn: { zenith: [0.12, 0.2, 0.42], horizon: [1.1, 0.66, 0.48], fog: [0.78, 0.66, 0.66], fogDensity: 0.0012,
    sunDir: [0.95, 0.07, 0.3], sunColor: [2.6, 1.45, 0.78], sunSize: 1.4, cloud: [1.0, 0.7, 0.66], cloudCover: 0.25, horizonFog: 0.18,
    amp: 0.07, light: [1.35, 0.9, 0.66], lightIntensity: 2.0, sky: [0.55, 0.62, 0.85], ground: [0.5, 0.46, 0.5], hemi: 1.0, deep: [0.004, 0.02, 0.04], sss: [0.02, 0.07, 0.09] },
};
const mixAtmo = (a, b, k) => { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = Array.isArray(x) ? x.map((v, i) => lerp(v, y[i], k)) : typeof x === 'number' ? lerp(x, y, k) : x; } return o; };
const G = {
  twilight: { tint: [0.96, 0.97, 1.06], sat: 1.12, contrast: 1.08, vignette: 0.4, bloom: 0.45, thresh: 0.8, grain: 0.03, exposure: 1.15 },
  night: { tint: [0.9, 1.0, 1.08], sat: 1.15, contrast: 1.1, vignette: 0.5, bloom: 0.6, thresh: 0.6, grain: 0.035, exposure: 1.45 },
  lamp: { tint: [1.04, 0.98, 0.92], sat: 1.05, contrast: 1.12, vignette: 0.55, bloom: 0.65, thresh: 0.6, grain: 0.035, exposure: 1.35 },
  cabin: { tint: [1.0, 0.97, 0.95], sat: 1.0, contrast: 1.12, vignette: 0.6, bloom: 0.6, thresh: 0.6, grain: 0.04, exposure: 1.4 },
  dawn: { tint: [1.06, 0.99, 0.95], sat: 1.12, contrast: 1.08, vignette: 0.35, bloom: 0.45, thresh: 0.85, grain: 0.03, exposure: 1.0 },
};

// ------------------------------------------------------------------ the ice world, every frame
const PARK = V(0, -60, 0);
const QA_SCAN = typeof location !== 'undefined' && new URLSearchParams(location.search).has('qa');
function ice(W, t, atmo, o = {}) {
  const S = W.ice, U = S.U;
  const { aur = 1, stars = 1, crack = 0, hair = 0, hole = 0, octOn = true, octLights = 0, starLights = 1, starSail = null } = o;
  S.atmosphere(atmo); U.uTime.value = t; U.uFlash.value = 0; U.uFoam.value = 0;
  S.aur.U.uTime.value = t; S.aur.U.uAur.value = aur; S.aur.U.uStars.value = QA_SCAN ? 0 : stars; // the flicker scan can't tell a gliding star field from flicker
  const I = S.ice.U; I.uCrackOpen.value = crack; I.uCrackLine.value = hair; I.uHole.value.set(OCT.x, OCT.z, 17.5, hole * 2.6);
  // ships: locked in place (or, at the end, the Northern Star under sail in open water)
  S.oct.group.visible = octOn;
  S.oct.lanterns.forEach((l, k) => l.set(clamp(octLights * 5 - k)));
  S.octWin.forEach((w, k) => w.color.setRGB(1.0, 0.55, 0.2).multiplyScalar(0.02 + 1.6 * clamp(octLights * 5 - 4 + k * 0.1)));
  S.door.rotation.y = 0;
  if (starSail) { S.star.group.position.set(starSail.x, -0.25 + 0.05 * Math.sin(t * 0.8), starSail.z); S.star.group.rotation.set(0.01 * Math.sin(t * 0.6), starSail.h, 0.012 * Math.sin(t * 0.5), 'YZX'); S.star.group.updateMatrixWorld(true); }
  else lockShip(S.star, STAR);
  S.star.sails.forEach((s) => { s.mesh.visible = !!starSail; }); S.star.jib.visible = !!starSail;
  S.star.update(t, starSail ? 0.8 : 0.15, 0.15);
  S.star.lanterns.forEach((l, k) => l.set(starLights * (0.94 + 0.06 * Math.sin(t * 7 + k * 3))));
  S.floes.visible = !!starSail;
  U.uHull.value[0].set(0, 0, 0, 0); U.uHull.value[1].set(0, 0, 0, 0);
  U.uLamp.value[0].set(0, 0, 0, 0); U.uLamp.value[1].set(0, 0, 0, 0);
  U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); U.uBeast.value.set(0, 0, 0, 0); U.uRipple.value.set(0, 0, 0, 0);
  for (const p of Object.values(S.people)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  S.lanterns.forEach((l) => { l.group.position.copy(PARK); l.set(0); l.pivot.rotation.set(0, 0, 0); });
  S.pen.visible = false; S.key.intensity = 0;
  S.board.U.uReveal.value = 1;
  return S;
}
// the frozen men of the Octavius, always at their posts
function frozenCrew(S, { helmTurn = 0 } = {}) {
  const O = S.oct, d0 = O.deckY, q = d0 + 2.725;
  const [h, a, b, c] = FROZEN.map((id) => S.people[id]);
  // the helmsman at the wheel, both hands on the spokes
  onShip(O, h, -11.96, 0, PI / 2, q);
  h.pose({ expr: 'neutral', lid: 0.05, look: [0, 0.05], lean: 0.05, yaw: helmTurn, curl: 1 });
  for (const s of [-1, 1]) { const a0 = 0.95 * s; grip1(h, SL(O, -11.45, d0 + 3.7 + 0.7 * Math.cos(a0), 0.7 * Math.sin(a0)), 'helm-wheel', { arm: s < 0 ? 1 : 0 }); }
  h.lookEyes(helmTurn ? 0.6 * Math.sign(helmTurn) : 0, 0.05);
  // a man by the mainmast, one hand on it
  onShip(O, a, 1.25, 0.25, PI / 2 - 0.35, d0);
  a.pose({ expr: 'worried', lid: 0.2, armL: [-0.1, 0.1], elbowL: 0.4, pitch: 0.2, curl: 0.8 });
  grip1(a, SL(O, 1.8 - 0.31, d0 + 1.45, 0.12), 'oct1-mast', { point: 'palm', arm: 1 });
  // two at the starboard rail, leaning on it
  const railY = (x) => O.topY(x / 30 + 0.5) + 0.05, railZ = (x) => O.half(x / 30 + 0.5) * 0.985;
  for (const [p, x, yw] of [[b, -4.2, 0.15], [c, 4.6, -0.2]]) {
    onShip(O, p, x, railZ(x) - 0.62, yw, d0);
    p.pose({ expr: 'sad', lid: 0.35, lean: 0.22, pitch: 0.25, curl: 0.9 });
    grip2(p, SL(O, x - 0.25, railY(x) + 0.07, railZ(x) - 0.04), SL(O, x + 0.25, railY(x) + 0.07, railZ(x) - 0.04), p.id + '-rail');
  }
}
function onShip(sh, p, x, z, yaw, y) {
  p.group.visible = true; p.group.position.copy(SL(sh, x, y ?? sh.deckY, z));
  p.group.quaternion.setFromEuler(new THREE.Euler(0, sh.group.rotation.y + yaw, 0));
}
function onIce(p, x, z, yaw, dy = 0) { p.group.visible = true; p.group.position.set(x, iceHeight(x, z) + dy, z); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0)); }
// a lantern in hand i: hanging at the side (default) or held up at a world point
function carry(p, l, i, at = null, k = 1, t = 0) {
  p.group.updateMatrixWorld(true);
  const s = i === 1 ? 1 : -1; // arm 1 is on the person's +x side
  const target = at || p.group.localToWorld(V(s * 0.34, 0.8, 0.2));
  QA(`${p.id}-lantern`, p.reach(i, target));
  const h = p.handPoint(i, 'hold');
  l.group.position.copy(h).sub(l.grip); l.group.rotation.set(0, 0, 0);
  l.pivot.rotation.set(0.05 * Math.sin(t * 2.1 + i), 0, 0.06 * Math.sin(t * 1.7 + s));
  l.set(k);
  return h;
}
// walk along a polyline on the ice: returns the position and heading
function along(L, d) {
  for (let i = 0; i < L.length - 1; i++) {
    const a = L[i], b = L[i + 1], n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= n || i === L.length - 2) { const k = clamp(d / n); return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), yaw: faceTo(a[0], a[1], b[0], b[1]) }; }
    d -= n;
  }
}
function walker(p, t, x, z, yaw, { stride = 1.45, dist = 0, amt = 1, pose = {}, ph = 0 } = {}) {
  onIce(p, x, z, yaw);
  p.walk(ph + (dist / stride) * 2 * PI, amt, { blink: blink(t, ph), ...pose });
}
const S0 = (S) => S.people;
// moonlight shadows around a point
const shadowAt = (S, c, r = 16) => fitShadow(S, c, r);
// put the far-plane things (sky, aurora) and the ocean under the camera
function follow(S, cam) {
  S.sky.position.copy(cam.position); S.aur.mesh.position.copy(cam.position);
  const g = 700 / 320; S.ocean.position.set(Math.round(cam.position.x / g) * g, 0, Math.round(cam.position.z / g) * g);
}

// Northern Star geometry (local): deck, port rail (north side, toward the Octavius), quarterdeck
const NS = (S) => S.star;
const portZ = (sh, x) => -(sh.half(x / 30 + 0.5) - 0.45);
// the crossing: where the route meets the crack (the jump), and the edges either side
const CROSS = { x: 14.2, z: -45.9 }, NRM = V(-0.447, 0, 0.894); // n points south (toward the Northern Star)
const across = (d) => ({ x: CROSS.x + NRM.x * d, z: CROSS.z + NRM.z * d });

// ------------------------------------------------------------------ the cabin, every frame
function cabin(W, t, { candle = 0, moon = 0.35 } = {}) {
  const C = W.cabin;
  for (const p of Object.values(C.people)) { p.group.visible = false; p.pose(); p.lookEyes(0, 0); }
  C.lanterns.forEach((l) => { l.group.position.copy(PARK); l.set(0); });
  const f = C.candle.update(t, candle); C.candleLight.intensity = candle * 2.4 * f;
  C.moon.intensity = moon; C.pen.visible = false;
  return C;
}
const DZ = CABIN.deskZ, DH = CABIN.deskH;
// the book in room space: x across, z toward the door; text rows run toward +z
const BOOKO = V(0.05, DH - 0.002, DZ + 0.04);
const pageAt = (x, z) => V(BOOKO.x + x, BOOKO.y + Math.max(0.0, (() => { const u = Math.abs(x) / BOOK.w; return BOOK.cover + 0.012 + 0.03 * Math.pow(Math.max(0, 1 - u), 2.2) * (1 - u * 0.2) + 0.006 * Math.sin(Math.min(1, u) * PI); })()), BOOKO.z + z);
// canvas (1024 × 1400 px on the right page) → page point
const pagePx = (px, py) => pageAt(0.005 + (px / 1024) * BOOK.w, -BOOK.d / 2 + (py / 1400) * BOOK.d);
const PEN_TIP = () => pagePx(700, 985).add(V(0, 0.0008, 0));
// the captain of the Octavius at his desk, frozen; withPen: the pen in his hand on the page
function captain(C, t, { pen = true, look = [0, 0.05], turn = 0, mouth = 0 } = {}) {
  const a = C.people.ashby;
  a.group.visible = true; a.group.position.set(0, 0, DZ - 0.6); a.group.quaternion.setFromEuler(new THREE.Euler(0, 0, 0));
  a.pose({ ...SIT(a, 0.46), expr: 'neutral', lid: 0.12, look, lean: 0.2, pitch: 0.24 - turn * 0.2, yaw: turn * 0.5, curl: 0.95, mouth,
    armL: [-0.5, 0.12], elbowL: 1.3, armR: [-0.7, 0.15], elbowR: 1.0 });
  // his free hand rests flat on the desk
  QA('ashby-desk', a.reach(0, V(-0.33, DH + 0.012, DZ - 0.12), { point: 'palm' }));
  if (pen) {
    const tip = PEN_TIP(), dir = V(0.22, 0.78, -0.58).normalize();
    QA('ashby-pen', a.reach(1, tip.clone().addScaledVector(dir, 0.1)));
    C.pen.visible = true; C.pen.position.copy(tip); C.pen.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  } else QA('ashby-hand', a.reach(1, V(0.22, DH + 0.012, DZ - 0.18), { point: 'palm' }));
  return a;
}

// ------------------------------------------------------------------ the edit
const SHOTS_RAW = [
  // ================================================================ cold open: what if...
  { t0: 0, t1: 7.62, set: 'ice', name: 'Open · The aurora over the pack ice',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night);
      const e = easeIO(k), p = V(-10, 1.7, -175);
      camLook(cam, p, V(lerp(-18, 46, e), lerp(70, 6, e), lerp(-420, -262, e)), 44); shadowAt(S, V(46, 0, -262), 30);
      return { ...G.night, focus: 80, fade: 1 - smooth(0.2, 2.6, t) };
    } },
  { t0: 7.62, t1: 12.4, set: 'ice', name: 'Open · A whole ship, locked in the ice',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night);
      const p = V(lerp(18, 26, k), 1.9, lerp(-200, -214, k));
      camLook(cam, p, V(44, 7, -262), 34); shadowAt(S, V(46, 0, -262), 30);
      return { ...G.night, focus: p.distanceTo(V(46, 4, -262)), aperture: 0.02 };
    } },
  { t0: 12.4, t1: 17.73, set: 'ice', name: 'Open · Sails still on her masts',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night); const O = S.oct;
      const p = SL(O, lerp(4, -2, k), 1.0, 22), q = SL(O, 1.5, 17, 0);
      camLook(cam, p, q, 46); shadowAt(S, V(46, 0, -262), 30);
      return { ...G.night, focus: 22 };
    } },
  { t0: 17.73, t1: 22.33, set: 'ice', name: 'Open · The helmsman at the wheel',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night); frozenCrew(S); const O = S.oct, h = S.people.helm;
      S.key.intensity = 0.6; S.key.position.copy(SL(O, -6, 12, 6)); S.key.target.position.copy(headOf(h));
      const d = faceCam(cam, h, { dist: lerp(2.2, 0.95, easeIO(k)), side: 1.15, up: 0.05, fov: 32 });
      shadowAt(S, headOf(h), 4);
      return { ...G.night, focus: d, aperture: 0.03 };
    } },
  { t0: 22.33, t1: 26.55, set: 'cabin', name: 'Open · The captain at his desk',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.5 }); const a = captain(C, t);
      C.lanterns[0].group.position.set(-0.9, 1.5, 0.9); C.lanterns[0].set(0.5); // a lantern left on the floor by the door, out of shot
      const d = faceCam(cam, a, { dist: lerp(2.2, 1.45, easeIO(k)), side: -0.3, up: -0.12, fov: 32, aim: [0, -0.1, 0] });
      return { ...G.cabin, exposure: 1.9, focus: d, aperture: 0.03 };
    } },
  { t0: 26.55, t1: 32.99, set: 'ice', name: 'Title · FROZEN',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night);
      const p = V(lerp(-60, -52, k), 14, lerp(40, 30, k));
      camLook(cam, p, V(20, 18, -300), 50); shadowAt(S, V(20, 0, -130), 140);
      return { ...G.night, focus: 200, fade: smooth(31.6, 32.99, t) };
    } },

  // ================================================================ 2 · the Northern Star
  { t0: 32.99, t1: 39.45, set: 'ice', name: 'Ch2 · The Northern Star, frozen in',
    run(W, t, k, cam) {
      const S = ice(W, t, A.twilight, { aur: 0, stars: 0.3, starLights: 0.8 });
      const a = lerp(-0.6, -0.35, k), p = V(Math.cos(a) * 46, 6.5, Math.sin(a) * 46 + 6);
      camLook(cam, p, V(0, 4, 0), 40); shadowAt(S, V(0, 0, 0), 22);
      return { ...G.twilight, focus: 46, fade: 1 - smooth(32.99, 34.0, t) };
    } },
  { t0: 39.45, t1: 45.0, set: 'ice', name: 'Ch2 · You, at the rail',
    run(W, t, k, cam) {
      const S = ice(W, t, A.twilight, { aur: 0, stars: 0.3, starLights: 0.8 }); const N = NS(S), y = S.people.you;
      onShip(N, y, 2.0, portZ(N, 2.0), PI);
      y.pose({ ...idle(t), expr: 'worried', brow: 0.25, look: [0.15, 0.05], yaw: 0.15, armL: [-0.55, 0.1], armR: [-0.55, 0.1], elbowL: 0.9, elbowR: 0.9, curl: 0.9 });
      const rz = -N.half(2 / 30 + 0.5) * 0.985, ry = N.topY(2 / 30 + 0.5) + 0.05;
      grip2(y, SL(N, 1.75, ry + 0.07, rz + 0.03), SL(N, 2.3, ry + 0.07, rz + 0.03), 'you-rail');
      S.key.intensity = 0.5; S.key.position.copy(SL(N, 2, 8, -12)); S.key.target.position.copy(headOf(y));
      const d = faceCam(cam, y, { dist: lerp(1.7, 1.45, k), side: 0.45, up: 0.0, fov: 30 });
      shadowAt(S, headOf(y), 5);
      return { ...G.twilight, focus: d, aperture: 0.035 };
    } },
  { t0: 45.0, t1: 51.15, set: 'ice', name: 'Ch2 · Ice to the end of the world',
    run(W, t, k, cam) {
      const S = ice(W, t, A.twilight, { aur: 0, stars: 0.35, starLights: 0.8 }); const N = NS(S), y = S.people.you;
      onShip(N, y, 2.0, portZ(N, 2.0), PI);
      y.pose({ ...idle(t), armL: [-0.55, 0.1], armR: [-0.55, 0.1], elbowL: 0.9, elbowR: 0.9, curl: 0.9 });
      const rz = -N.half(2 / 30 + 0.5) * 0.985, ry = N.topY(2 / 30 + 0.5) + 0.05;
      grip2(y, SL(N, 1.75, ry + 0.07, rz + 0.03), SL(N, 2.3, ry + 0.07, rz + 0.03), 'you-rail');
      const h = headOf(y), p = h.clone().add(V(lerp(-0.9, -0.6, k), 0.25, 1.6));
      camLook(cam, p, V(30, 0.5, -300), 42); shadowAt(S, h, 8);
      return { ...G.twilight, focus: 200 };
    } },
  { t0: 51.15, t1: 57.64, set: 'ice', name: 'Ch2 · Captain Morrow says the ice will break',
    run(W, t, k, cam) {
      const S = ice(W, t, A.twilight, { aur: 0, stars: 0.4, starLights: 0.9 }); const N = NS(S), P = S.people;
      const q = N.deckY + 2.725;
      onShip(N, P.morrow, -10.6, -1.2, PI / 2 - 0.5, q);
      P.morrow.pose({ ...idle(t), expr: 'determined', pitch: -0.25, yaw: 0.2, armL: [0.25, 0.1], armR: [0.25, 0.1], elbowL: 0.5, elbowR: 0.5, look: [0.1, 0.3] }); // hands behind his back
      onShip(N, P.mara, -4.5, -2.2, PI / 2 + 0.9);
      P.mara.pose({ ...idle(t, 1), expr: 'worried', yaw: k > 0.55 ? 0.55 : -0.3, look: [k > 0.55 ? 0.5 : -0.2, 0.1] });
      onShip(N, P.ezra, -3.6, -0.6, -PI / 2 - 0.4);
      P.ezra.pose({ ...idle(t, 2), expr: 'sad', smile: -0.2, yaw: k > 0.55 ? -0.35 : 0.1, look: [k > 0.55 ? -0.5 : 0, 0.05] });
      const p = SL(N, lerp(-1.5, -2.0, k), N.deckY + 1.65, lerp(-2.4, -2.0, k));
      camLook(cam, p, SL(N, -9.5, N.deckY + 3.6, -0.9), 38); shadowAt(S, SL(N, -7, N.deckY, -1), 9);
      return { ...G.twilight, focus: 7, aperture: 0.02 };
    } },
  { t0: 57.64, t1: 62.22, set: 'ice', name: 'Ch2 · The sky catches fire',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: smooth(58.2, 61.5, t) * 1.1, starLights: 1 }); const N = NS(S);
      const p = SL(N, -3, N.deckY + 1.6, 1.5);
      camLook(cam, p, SL(N, 1.5, N.deckY + lerp(20, 28, easeIO(k)), -14), 56); shadowAt(S, SL(N, 0, 0, 0), 20);
      return { ...G.night, focus: 30 };
    } },
  { t0: 62.22, t1: 66.5, set: 'ice', name: 'Ch2 · Ribbons of light',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.15 });
      const p = V(-24, 2.4, -14);
      camLook(cam, p, V(lerp(-80, 60, easeIO(k)), 120, -400), 58); shadowAt(S, V(0, 0, 0), 20);
      return { ...G.night, focus: 300 };
    } },
  { t0: 66.5, t1: 70.27, set: 'ice', name: 'Ch2 · Faces in the green light',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.15 }); const N = NS(S), P = S.people;
      const r = [['you', 1.6, 0.1], ['mara', 2.5, 0.4], ['ezra', 0.6, -0.3]];
      r.forEach(([id, x, yw], i) => { onShip(N, P[id], x, portZ(N, x) + (i === 1 ? 0.5 : 0), PI + yw);
        P[id].pose({ ...idle(t, i), expr: 'awe', pitch: -0.45, look: [0, 0.4], open: id === 'you' ? 0.3 : 0.15 }); });
      carry(P.mara, S.lanterns[0], 0, null, 1, t);
      const c = headOf(P.you), p = c.clone().add(V(lerp(0.4, 0.2, k), -0.02, -2.2));
      camLook(cam, p, c.clone().add(V(0.3, 0.05, 0)), 38); shadowAt(S, c, 5);
      return { ...G.night, focus: p.distanceTo(c), aperture: 0.03 };
    } },
  { t0: 70.27, t1: 72.72, set: 'ice', name: "Ch2 · Jonas: Captain... there's a ship out there",
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1 }); const N = NS(S), j = S.people.jonas;
      onShip(N, j, 10.5, portZ(N, 10.5) + 0.2, PI - 0.5);
      j.pose({ ...idle(t), expr: 'awe', brow: 0.7, look: [-0.2, 0.15], yaw: 0.25, pitch: -0.05, mouth: lip('x_jonas', t), armR: [-1.55, 0.25], elbowR: 0.1, curlR: 0.5 });
      S.key.intensity = 0.4; S.key.position.copy(SL(N, 14, 10, -8)); S.key.target.position.copy(headOf(j));
      const d = faceCam(cam, j, { dist: 1.25, side: -0.35, up: -0.04, fov: 32 }); shadowAt(S, headOf(j), 4);
      return { ...G.night, focus: d, aperture: 0.03 };
    } },
  { t0: 72.72, t1: 79.36, set: 'ice', name: 'Ch2 · Three masts, white with frost',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1 }); const N = NS(S);
      const p = SL(N, 8, N.deckY + 2.0, -3.4);
      camLook(cam, p.clone().add(shake(t, 0.004)), V(46, 9, -262), lerp(7.5, 5.5, easeIO(k))); shadowAt(S, V(46, 0, -262), 30);
      return { ...G.night, focus: 260, vignette: 0.75 };
    } },
  { t0: 79.36, t1: 83.43, set: 'ice', name: 'Ch2 · Morrow: Nobody sails up here...',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1 }); const N = NS(S), m = S.people.morrow;
      onShip(N, m, 6.5, portZ(N, 6.5), PI - 0.3);
      m.pose({ ...idle(t), expr: 'determined', brow: 0.1, browIn: 0.4, look: [0.15, 0.12], yaw: 0.1, mouth: lip('x_morrow1', t), armL: [-0.55, 0.1], armR: [-0.55, 0.1], elbowL: 0.9, elbowR: 0.9, curl: 0.9 });
      const rz = -N.half(6.5 / 30 + 0.5) * 0.985, ry = N.topY(6.5 / 30 + 0.5) + 0.05;
      grip2(m, SL(N, 6.2, ry + 0.07, rz + 0.03), SL(N, 6.8, ry + 0.07, rz + 0.03), 'morrow-rail');
      carry(S.people.morrow, S.lanterns[1], 0, null, 0, t); S.lanterns[1].group.position.copy(SL(N, 6.5, N.deckY + 3.0, -1.2)); S.lanterns[1].set(1); // a deck lantern behind him
      S.key.intensity = 0.45; S.key.position.copy(SL(N, 6, 10, -12)); S.key.target.position.copy(headOf(m));
      const d = faceCam(cam, m, { dist: 1.35, side: 0.3, up: -0.02, fov: 32 }); shadowAt(S, headOf(m), 4);
      return { ...G.night, focus: d, aperture: 0.03 };
    } },
  { t0: 83.43, t1: 88.94, set: 'ice', name: 'Ch2 · But somebody did',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1 });
      const p = V(lerp(-16, -14, k), 2.2, lerp(-12, -16, k));
      camLook(cam, p, V(38, 5, -262), 30); shadowAt(S, V(0, 0, -6), 20);
      return { ...G.night, focus: 260, fade: smooth(87.8, 88.94, t) * 0.9 };
    } },

  // ================================================================ 3 · across the ice
  { t0: 88.94, t1: 91.9, set: 'ice', name: 'Ch3 · Mara',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const m = S.people.mara;
      const x = 7.5, z = -9.5; onIce(m, x, z, PI - 0.4);
      m.pose({ ...idle(t), expr: 'determined', look: [0.1, 0.05], yaw: 0.1 });
      carry(m, S.lanterns[0], 1, null, smooth(89.0, 89.6, t), t);
      const d = faceCam(cam, m, { dist: 1.5, side: 0.4, up: 0.0, fov: 32 }); shadowAt(S, headOf(m), 4);
      return { ...G.lamp, focus: d, aperture: 0.03, fade: 1 - smooth(88.94, 89.4, t) * 1 };
    } },
  { t0: 91.9, t1: 94.6, set: 'ice', name: 'Ch3 · Old Ezra',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const e = S.people.ezra;
      onIce(e, 9.5, -10.5, PI - 0.2);
      e.pose({ ...idle(t), expr: 'neutral', smile: 0.2, lid: 0.35, look: [-0.15, 0.0], yaw: -0.15 });
      carry(e, S.lanterns[1], 0, null, 1, t);
      const d = faceCam(cam, e, { dist: 1.6, side: -0.45, up: 0.02, fov: 32 }); shadowAt(S, headOf(e), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 94.6, t1: 97.92, set: 'ice', name: 'Ch3 · And you',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const y = S.people.you;
      onIce(y, 8.5, -11.2, PI - 0.1);
      y.pose({ ...idle(t), expr: 'determined', brow: 0.2, look: [0.0, 0.1], pitch: -0.05 });
      carry(y, S.lanterns[2], 1, null, 1, t);
      const d = faceCam(cam, y, { dist: lerp(1.5, 1.2, k), side: 0.1, up: 0.0, fov: 32 }); shadowAt(S, headOf(y), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 97.92, t1: 103.5, set: 'ice', name: 'Ch3 · Three lanterns crossing the ice',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const P = S.people;
      const v = 1.25, d0 = 60 + (t - 97.92) * v;
      [['ezra', 0, 0], ['mara', 2.2, 1], ['you', 4.0, 2]].forEach(([id, back, i]) => {
        const a = along(ROUTE, d0 - back), p = P[id];
        walker(p, t, a.x + (i === 1 ? 0.7 : i === 2 ? -0.5 : 0), a.z, a.yaw, { dist: d0 - back, ph: i * 1.3 });
        carry(p, S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t);
      });
      const c = along(ROUTE, d0 - 2), p = V(c.x - 26, 9, c.z + 14);
      camLook(cam, p, V(c.x + 4, 0.8, c.z - 10), 36); shadowAt(S, V(c.x, 0, c.z), 14);
      return { ...G.night, focus: p.distanceTo(V(c.x, 0, c.z)) };
    } },
  { t0: 103.5, t1: 106.48, set: 'ice', name: 'Ch3 · Boots on the groaning ice',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const y = S.people.you;
      const d = 140 + (t - 103.5) * 1.25, a = along(ROUTE, d);
      walker(y, t, a.x, a.z, a.yaw, { dist: d, ph: 2.6 }); carry(y, S.lanterns[2], 1, null, 1, t);
      const f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw)), side = V(f.z, 0, -f.x);
      const c = V(a.x, iceHeight(a.x, a.z), a.z), p = c.clone().addScaledVector(side, 1.3).addScaledVector(f, 0.6).add(V(0, 0.22, 0));
      camLook(cam, p, c.clone().add(V(0, 0.25, 0)).addScaledVector(f, 0.1), 40); shadowAt(S, c, 4);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.04 };
    } },
  { t0: 106.48, t1: 111.5, set: 'ice', name: "Ch3 · Up close, she's bigger",
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const P = S.people;
      const d0 = 202 + (t - 106.48) * 1.1;
      [['ezra', 0, 0], ['mara', 2.0, 1], ['you', 3.6, 2]].forEach(([id, back, i]) => {
        const a = along(ROUTE, d0 - back); walker(P[id], t, a.x + (i === 1 ? 0.6 : i === 2 ? -0.45 : 0), a.z, a.yaw, { dist: d0 - back, ph: i * 1.3, pose: { pitch: -0.3 } });
        carry(P[id], S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t);
      });
      const c = along(ROUTE, d0 - 3.5), p = V(c.x - 2.5, 1.0, c.z + 5);
      camLook(cam, p, V(OCT.x, 9, OCT.z), 50); shadowAt(S, V(c.x, 0, c.z - 6), 14);
      return { ...G.night, focus: 12 };
    } },
  { t0: 111.5, t1: 115.79, set: 'ice', name: 'Ch3 · Letters under the frost',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const O = S.oct, m = S.people.mara;
      const rv = smooth(112.6, 115.4, t); S.board.U.uReveal.value = rv;
      // her glove wipes along the board, just off its face; she steps along under it
      const bz = lerp(2.3, -2.3, rv), st = SL(O, -15.33, 0, bz + 0.2); onIce(m, st.x, st.z, O.group.rotation.y + PI / 2);
      m.pose({ ...idle(t), expr: 'determined', look: [0, 0.2], pitch: -0.15, lean: 0.1 });
      m.group.updateMatrixWorld(true); const shY = O.group.worldToLocal(m.arms[1].getWorldPosition(V(0, 0, 0))).y; // the snow bank is uneven: wipe at a height she can reach
      const wipe = SL(O, -15.06 - 0.014, clamp(shY - 0.36, O.topY(0) - 0.82, O.topY(0) - 0.15) + 0.03 * Math.sin(t * 9), bz);
      grip1(m, wipe, 'mara-wipe', { point: 'palm', arm: 1 }); // the lantern is in her other hand
      carry(m, S.lanterns[0], 0, null, 1, t);
      const p = SL(O, -18.6, O.topY(0) - 0.6, 1.4);
      camLook(cam, p, SL(O, -15.1, O.topY(0) - 0.5, -0.3), 40); shadowAt(S, SL(O, -15.5, 0, 0), 5);
      S.key.intensity = 0.3; S.key.position.copy(SL(O, -22, 8, 3)); S.key.target.position.copy(SL(O, -15, 3, 0));
      return { ...G.lamp, focus: p.distanceTo(SL(O, -15.1, O.topY(0) - 0.5, 0)), aperture: 0.02 };
    } },
  { t0: 115.79, t1: 118.04, set: 'ice', name: 'Ch3 · Mara: Octavius... London',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const O = S.oct, m = S.people.mara;
      const st = SL(O, -15.95, 0, 0.0); onIce(m, st.x, st.z, O.group.rotation.y + PI / 2);
      m.pose({ ...idle(t), expr: 'awe', brow: 0.5, look: [0, 0.2], pitch: -0.15, mouth: lip('x_mara1', t), armR: [-0.3, 0.1], elbowR: 0.6 });
      carry(m, S.lanterns[0], 0, null, 1, t);
      const d = faceCam(cam, m, { dist: 1.35, side: -0.55, up: -0.05, fov: 32, aim: [0, 0.02, 0] }); shadowAt(S, headOf(m), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 118.04, t1: 122.6, set: 'ice', name: 'Ch3 · Ezra: My grandfather told me about her',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const O = S.oct, e = S.people.ezra;
      const st = SL(O, -17.2, 0, 1.6); onIce(e, st.x, st.z, O.group.rotation.y + PI / 2 - 0.4);
      e.pose({ ...idle(t), expr: 'sad', smile: 0.1, lid: 0.3, look: [0.25, 0.25], pitch: -0.2, yaw: 0.2, mouth: lip('x_ezra1', t) });
      carry(e, S.lanterns[1], 0, null, 1, t);
      const d = faceCam(cam, e, { dist: 1.25, side: 0.4, up: -0.06, fov: 32 }); shadowAt(S, headOf(e), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 122.6, t1: 127.28, set: 'ice', name: 'Ch3 · ...and she never came home',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); const O = S.oct, P = S.people;
      const put = (id, lx, lz, yw) => { const st = SL(O, lx, 0, lz); onIce(P[id], st.x, st.z, O.group.rotation.y + PI / 2 + yw); };
      put('ezra', -17.2, 1.6, -0.4); put('mara', -15.95, 0, 0.35); put('you', -17.0, -0.6, 0.1);
      P.ezra.pose({ ...idle(t), expr: 'sad', look: [0, 0.3], pitch: -0.35, mouth: lip('x_ezra1', t) });
      P.mara.pose({ ...idle(t, 1), expr: 'worried', yaw: -0.6, look: [-0.4, 0] });
      P.you.pose({ ...idle(t, 2), expr: 'worried', yaw: 0.5, look: [0.4, 0.1] });
      carry(P.ezra, S.lanterns[1], 0, null, 1, t); carry(P.mara, S.lanterns[0], 0, null, 1, t); carry(P.you, S.lanterns[2], 1, null, 1, t);
      const c = SL(O, -16.6, 0, 0.3); c.y = iceHeight(c.x, c.z) + 1.5;
      const p = SL(O, -21.5, 0, 2.6 - k * 0.8); p.y = c.y + 0.3;
      camLook(cam, p, c, 34); shadowAt(S, c, 5);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 127.28, t1: 133.62, set: 'ice', name: 'Ch3 · Two hundred years ago',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1 }); const O = S.oct;
      const p = SL(O, -7, 0, 9.5); p.y = iceHeight(p.x, p.z) + 0.6;
      camLook(cam, p, SL(O, -1, lerp(3, 20, easeIO(k)), 0), 52); shadowAt(S, SL(O, 0, 0, 0), 24);
      return { ...G.night, focus: 12, fade: smooth(132.9, 133.62, t) * 0.7 };
    } },

  // ================================================================ 4 · the frozen crew
  { t0: 133.62, t1: 136.08, set: 'ice', name: 'Ch4 · You climb aboard first',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, y = S.people.you;
      const rz = O.half((-1) / 30 + 0.5) * 0.985, ry = O.topY((-1) / 30 + 0.5) + 0.05;
      // up the ramp to the rail: from the ice outside, rising, until both hands are on the rail
      const e = easeIO(Math.min(1, k / 0.82)), lz = lerp(rz + 2.2, rz + 0.38, e);
      const w = SL(O, -1, 0, lz); const gy = Math.max(iceHeight(w.x, w.z), lerp(iceHeight(w.x, w.z), O.group.position.y + ry - 0.95, e));
      y.group.visible = true; y.group.position.set(w.x, gy, w.z); y.group.quaternion.setFromEuler(new THREE.Euler(0, O.group.rotation.y + PI, 0));
      y.walk(k * 5, 0.6 * (1 - e), { expr: 'determined', pitch: 0.15, blink: blink(t) });
      // (no hand on the rail: with her list the rail sits just out of reach from the ramp)
      carry(y, S.lanterns[2], 1, null, 1, t);
      const p = SL(O, -2.2, O.deckY + 1.2, rz - 2.6);
      camLook(cam, p, SL(O, -1, ry + 0.3, rz + 0.3), 44); shadowAt(S, SL(O, -1, O.deckY, rz), 5);
      return { ...G.lamp, focus: p.distanceTo(SL(O, -1, ry, rz)), aperture: 0.02 };
    } },
  { t0: 136.08, t1: 140.3, set: 'ice', name: 'Ch4 · The deck is white',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, y = S.people.you;
      onShip(O, y, -1.6, 2.4, PI * 0.15); y.pose({ ...idle(t), expr: 'scared', brow: 0.6, look: [0.3, 0.05] });
      carry(y, S.lanterns[2], 1, headOf(y).add(fwdOf(y).multiplyScalar(0.35)).add(V(0, -0.2, 0)), 1, t);
      const p = SL(O, lerp(-3.4, -3.0, k), O.deckY + 1.6, 3.2), a = lerp(0.2, 1.9, easeIO(k));
      camLook(cam, p, p.clone().add(V(Math.cos(O.group.rotation.y + a) * 5, -0.6, -Math.sin(O.group.rotation.y + a) * 5)), 46); shadowAt(S, SL(O, 0, O.deckY, 0), 10);
      return { ...G.lamp, focus: 5 };
    } },
  { t0: 140.3, t1: 144.4, set: 'ice', name: 'Ch4 · At the wheel stands the helmsman',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct;
      const a = lerp(-1.55, -1.05, easeIO(k)), c = SL(O, -11.6, O.deckY + 3.9, 0);
      const p = SL(O, -11.6 + Math.cos(a) * 3.6, O.deckY + 4.4, Math.sin(a) * 3.6);
      camLook(cam, p, c, 40); shadowAt(S, c, 5);
      S.lanterns[0].group.position.copy(SL(O, -8.0, O.deckY + 3.6, -1.4)); S.lanterns[0].set(0.8); // the lantern you set on the rail
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 144.4, t1: 147.55, set: 'ice', name: 'Ch4 · Eyes open. Frost in his beard',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, h = S.people.helm;
      S.lanterns[0].group.position.copy(headOf(h).add(V(0, 0.0, 0)).add(fwdOf(h).multiplyScalar(0.9)).add(V(0.4, -0.5, 0.5))); S.lanterns[0].set(0.9);
      const d = faceCam(cam, h, { dist: lerp(1.0, 0.85, k), side: 1.05, up: 0.0, fov: 30 }); shadowAt(S, headOf(h), 3);
      return { ...G.lamp, focus: d, aperture: 0.04 };
    } },
  { t0: 147.55, t1: 152.0, set: 'ice', name: 'Ch4 · Another man by the mast',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, y = S.people.you;
      onShip(O, y, lerp(-2.4, -0.6, k), 1.4, PI / 2 - 0.2); y.walk(k * 6, 0.5, { expr: 'scared', brow: 0.5, look: [-0.4, 0.05], blink: blink(t) });
      carry(y, S.lanterns[2], 1, null, 1, t);
      const c = SL(O, 1.4, O.deckY + 1.4, 0.3), p = SL(O, lerp(-1.6, -1.0, k), O.deckY + 1.5, 2.8);
      camLook(cam, p, c, 40); shadowAt(S, c, 5);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 152.0, t1: 156.01, set: 'ice', name: 'Ch4 · Two more at the rail',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, y = S.people.you;
      onShip(O, y, lerp(2.0, 3.6, k), 2.2, PI / 2 + 0.3); y.walk(k * 6, 0.4 * (1 - smooth(0.7, 1, k)), { expr: 'worried', look: [0.4, 0.0], blink: blink(t) });
      carry(y, S.lanterns[2], 1, null, 1, t);
      if (k > 0.75) { const c = S.people.oct3; QA('you-reach', 0); y.reach(0, headOf(c).add(V(0, -0.35, 0)).lerp(y.handPoint(0), 0.6)); } // reaching... (not touching)
      const c = SL(O, 4.6, O.deckY + 1.3, 3.2), p = SL(O, 7.6, O.deckY + 1.5, lerp(1.0, 1.4, k));
      camLook(cam, p, c, 40); shadowAt(S, c, 5);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 156.01, t1: 158.66, set: 'ice', name: "Ch4 · Ezra: Don't touch them, kid",
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, e = S.people.ezra;
      onShip(O, e, 2.4, 1.6, PI / 2 + 0.5);
      e.pose({ ...idle(t), expr: 'worried', brow: 0.3, browIn: 0.8, look: [0.1, 0.05], mouth: lip('x_ezra2', t), armR: [-0.7, 0.2], elbowR: 0.5, curlR: 0.2 });
      carry(e, S.lanterns[1], 0, null, 1, t);
      const d = faceCam(cam, e, { dist: 1.2, side: -0.35, up: -0.04, fov: 32 }); shadowAt(S, headOf(e), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 158.66, t1: 163.5, set: 'ice', name: "Ch4 · The captain's cabin, frozen shut",
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, P = S.people;
      const dx = O.castleDoorX;
      onShip(O, P.mara, lerp(dx + 3.2, dx + 0.75, easeIO(k)), 0.25, -PI / 2); P.mara.walk(k * 5, 0.6 * (1 - smooth(0.7, 1, k)), { expr: 'determined', blink: blink(t) });
      onShip(O, P.ezra, lerp(dx + 3.8, dx + 0.8, easeIO(k)), -0.35, -PI / 2); P.ezra.walk(k * 5 + 1, 0.6 * (1 - smooth(0.7, 1, k)), { expr: 'determined', blink: blink(t, 1) });
      carry(P.mara, S.lanterns[0], 1, null, 1, t); carry(P.ezra, S.lanterns[1], 0, null, 1, t);
      const p = SL(O, dx + 5.5, O.deckY + 1.6, 1.8);
      camLook(cam, p, SL(O, dx, O.deckY + 1.1, 0), 40); shadowAt(S, SL(O, dx, O.deckY, 0), 5);
      return { ...G.lamp, focus: p.distanceTo(SL(O, dx, O.deckY + 1, 0)), aperture: 0.02 };
    } },
  { t0: 163.5, t1: 167.62, set: 'ice', name: 'Ch4 · Forced open',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1 }); frozenCrew(S); const O = S.oct, P = S.people;
      const dx = O.castleDoorX, push = smooth(165.4, 165.75, t), open = push * (1 - Math.exp(-(t - 165.4) * 3)) * 1.35;
      S.door.rotation.y = -Math.max(0, open) - 0.02 * Math.sin(t * 40) * (1 - push) * smooth(164.0, 164.3, t);
      const lean = 0.25 + 0.15 * Math.sin(t * 6) * (1 - push);
      onShip(O, P.mara, dx + 0.52 - push * 0.3, 0.3, -PI / 2); P.mara.pose({ ...idle(t), expr: 'angry', lean, curl: 0.3 });
      onShip(O, P.ezra, dx + 0.55 - push * 0.3, -0.3, -PI / 2); P.ezra.pose({ ...idle(t, 1), expr: 'angry', lean, curl: 0.3 });
      // palms on the door while it's shut
      S.door.updateMatrixWorld(true);
      if (push < 0.5) { grip1(P.mara, S.door.localToWorld(V(0.04, 0.15, 0.85)), 'mara-door', { point: 'palm', arm: 1 }); grip1(P.ezra, S.door.localToWorld(V(0.04, 0.2, 0.3)), 'ezra-door', { point: 'palm', arm: 0 }); }
      carry(P.mara, S.lanterns[0], 0, null, 1, t); carry(P.ezra, S.lanterns[1], 1, null, 1, t);
      const p = SL(O, dx + 3.6, O.deckY + 1.5, -1.6);
      camLook(cam, p.add(shake(t, 0.01 * smooth(165.3, 165.5, t) * (1 - smooth(165.6, 166.4, t)), 3)), SL(O, dx, O.deckY + 1.0, 0.2), 42); shadowAt(S, SL(O, dx, O.deckY, 0), 5);
      return { ...G.lamp, focus: 3.6, aperture: 0.02 };
    } },
  { t0: 167.62, t1: 170.62, set: 'cabin', name: 'Ch4 · A lantern in the doorway',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const y = C.people.you;
      const z = lerp(CABIN.D / 2 + 0.6, CABIN.D / 2 - 0.2, easeIO(k));
      y.group.visible = true; y.group.position.set(1.4, 0, z); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.walk(k * 4, 0.5, { expr: 'scared', brow: 0.6, blink: blink(t) });
      carry(y, C.lanterns[0], 1, headOf(y).add(fwdOf(y).multiplyScalar(0.4)).add(V(0, -0.15, 0)), smooth(167.7, 168.4, t), t);
      const p = V(-1.6, 1.25, DZ - 0.3);
      camLook(cam, p, V(1.3, 1.2, CABIN.D / 2), 46);
      return { ...G.cabin, focus: p.distanceTo(V(1.4, 1.2, CABIN.D / 2)) };
    } },

  // ================================================================ 5 · the cabin
  { t0: 170.62, t1: 175.98, set: 'cabin', name: 'Ch5 · Your lantern is the only light',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const y = C.people.you;
      const z = lerp(1.6, 0.7, easeIO(k)), x = lerp(1.3, 0.55, easeIO(k));
      y.group.visible = true; y.group.position.set(x, 0, z); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI + 0.4 * (1 - k), 0));
      y.walk(k * 5, 0.45 * (1 - smooth(0.8, 1, k)), { expr: 'scared', brow: 0.7, look: [-0.3, 0], blink: blink(t) });
      carry(y, C.lanterns[0], 1, headOf(y).add(fwdOf(y).multiplyScalar(0.42)).add(V(0, -0.12, 0)), 1, t);
      const p = V(2.25, 1.75, 1.95);
      camLook(cam, p, V(lerp(1.0, 0.2, k), 1.0, lerp(0.8, -0.6, k)), 52);
      return { ...G.cabin, focus: 2.4 };
    } },
  { t0: 175.98, t1: 181.0, set: 'cabin', name: 'Ch5 · And there he is',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); const a = captain(C, t); const y = C.people.you;
      y.group.visible = true; y.group.position.set(0.55, 0, 0.7); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.pose({ ...idle(t), expr: 'scared' });
      carry(y, C.lanterns[0], 1, headOf(y).add(fwdOf(y).multiplyScalar(0.42)).add(V(0, -0.12, 0)), 1, t);
      const h = headOf(a), p = h.clone().add(V(lerp(0.35, 0.18, k), lerp(-0.1, -0.2, k), lerp(2.6, 1.6, easeIO(k))));
      camLook(cam, p, h.clone().add(V(0, -0.16, 0)), 34);
      return { ...G.cabin, focus: p.distanceTo(h), aperture: 0.025 };
    } },
  { t0: 181.0, t1: 186.74, set: 'cabin', name: 'Ch5 · A pen in his hand, the logbook open',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t);
      C.lanterns[0].group.position.set(0.55, 1.15, 0.1); C.lanterns[0].set(1);
      const tip = PEN_TIP(), p = tip.clone().add(V(lerp(0.42, 0.3, k), lerp(0.3, 0.22, k), lerp(0.32, 0.22, k)));
      camLook(cam, p, tip.clone().add(V(-0.06, 0.04, -0.02)), 34);
      return { ...G.cabin, focus: p.distanceTo(tip), aperture: 0.05 };
    } },
  { t0: 186.74, t1: 191.06, set: 'cabin', name: 'Ch5 · You lean in',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const y = C.people.you;
      y.group.visible = true; y.group.position.set(0.15, 0, 0.18); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.pose({ ...idle(t), expr: 'worried', brow: 0.5, lean: lerp(0.15, 0.55, easeIO(k)), pitch: 0.55, look: [0, -0.5] });
      carry(y, C.lanterns[0], 1, pageAt(-0.12, 0.16).add(V(0, 0.42, 0.05)), 1, t);
      QA('you-desk', y.reach(0, V(0.4, DH + 0.012, DZ + 0.36), { point: 'palm' }));
      const h = headOf(y), p = V(-0.9, 1.05, DZ + 0.1);
      camLook(cam, p, h.clone().add(V(0, -0.1, 0)), 38);
      return { ...G.cabin, focus: p.distanceTo(h), aperture: 0.025 };
    } },
  { t0: 191.06, t1: 197.0, set: 'cabin', name: 'Ch5 · The last entry',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t);
      C.lanterns[0].group.position.copy(pageAt(0.15, 0.1).add(V(0.12, 0.42, 0.2))); C.lanterns[0].set(1);
      const a = pagePx(lerp(120, 360, k), lerp(240, 470, k)), p = a.clone().add(V(0.0, 0.3, 0.17));
      camLook(cam, p, a.clone().add(V(0.05, 0, 0)), 34);
      return { ...G.cabin, focus: p.distanceTo(a), aperture: 0.06 };
    } },
  { t0: 197.0, t1: 202.91, set: 'cabin', name: 'Ch5 · ...until someone comes (his face)',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); const a = captain(C, t);
      C.lanterns[0].group.position.set(0.25, 1.2, DZ + 0.55); C.lanterns[0].set(0.9);
      const d = faceCam(cam, a, { dist: lerp(1.45, 1.2, k), side: 0.15, up: -0.1, fov: 30, aim: [0, -0.12, 0] });
      return { ...G.cabin, focus: d, aperture: 0.04 };
    } },
  { t0: 202.91, t1: 205.5, set: 'cabin', name: 'Ch5 · Until someone comes (you)',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const y = C.people.you;
      y.group.visible = true; y.group.position.set(0.15, 0, 0.18); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.pose({ ...idle(t), expr: 'worried', brow: 0.7, browIn: 1, lean: 0.4, pitch: 0.3, look: [0, -0.2] });
      carry(y, C.lanterns[0], 1, null, 1, t);
      QA('you-desk', y.reach(0, V(0.4, DH + 0.012, DZ + 0.36), { point: 'palm' }));
      const h = headOf(y), p = h.clone().add(V(-0.25, -0.35, -0.75));
      camLook(cam, p, h, 32);
      return { ...G.cabin, focus: p.distanceTo(h), aperture: 0.03 };
    } },
  { t0: 205.5, t1: 210.5, set: 'cabin', name: 'Ch5 · Mara lifts the lantern',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const m = C.people.mara, y = C.people.you;
      m.group.visible = true; m.group.position.set(0.95, 0, 0.45); m.group.quaternion.setFromEuler(new THREE.Euler(0, PI + 0.5, 0));
      m.pose({ ...idle(t), expr: 'worried', pitch: 0.4, look: [0, -0.4] });
      const up = easeIO(smooth(205.8, 208.2, t));
      carry(m, C.lanterns[1], 1, headOf(m).add(fwdOf(m).multiplyScalar(0.4)).add(V(0, lerp(-0.5, -0.02, up), 0)), 1, t);
      y.group.visible = true; y.group.position.set(0.15, 0, 0.18); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.pose({ ...idle(t), expr: 'worried', lean: 0.4, pitch: 0.4 });
      QA('you-desk', y.reach(0, V(0.4, DH + 0.012, DZ + 0.36), { point: 'palm' }));
      const p = V(-1.4, 1.5, 1.4);
      camLook(cam, p, V(0.4, 1.15, 0.0), 44);
      return { ...G.cabin, focus: 2.0 };
    } },
  { t0: 210.5, t1: 214.71, set: 'cabin', name: 'Ch5 · One more line, and the ink is still wet',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t);
      C.lanterns[1].group.position.copy(pagePx(420, 950).add(V(lerp(0.35, -0.1, k), 0.5, 0.3))); C.lanterns[1].set(1);
      const a = pagePx(lerp(330, 430, k), 940), p = a.clone().add(V(0.02, 0.26, 0.2));
      camLook(cam, p, a, 34);
      return { ...G.cabin, focus: p.distanceTo(a), aperture: 0.06 };
    } },
  { t0: 214.71, t1: 218.15, set: 'cabin', name: 'Ch5 · Eleventh of November, 1891',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t);
      C.lanterns[1].group.position.copy(pagePx(300, 900).add(V(0.15, 0.45, 0.25))); C.lanterns[1].set(1);
      const a = pagePx(lerp(200, 300, k), 885), p = a.clone().add(V(0.0, 0.17, 0.12));
      camLook(cam, p, a, 30);
      return { ...G.cabin, focus: p.distanceTo(a), aperture: 0.08 };
    } },
  { t0: 218.15, t1: 219.94, set: 'cabin', name: 'Ch5 · Today.',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3 }); captain(C, t); const y = C.people.you;
      y.group.visible = true; y.group.position.set(0.15, 0, 0.18); y.group.quaternion.setFromEuler(new THREE.Euler(0, PI, 0));
      y.pose({ ...idle(t), expr: 'scared', brow: 1, browIn: 0.9, lid: -0.5, open: 0.5, lean: 0.25, pitch: 0.05, look: [0, 0.05] });
      C.lanterns[0].group.position.set(0.5, 1.1, 0.0); C.lanterns[0].set(1);
      const d = faceCam(cam, y, { dist: lerp(1.0, 0.9, k), side: -0.8, up: 0.0, fov: 30 });
      return { ...G.cabin, focus: d, aperture: 0.03 };
    } },
  { t0: 219.94, t1: 222.11, set: 'cabin', name: 'Ch5 · Welcome aboard.',
    run(W, t, k, cam) {
      const c = smooth(220.1, 220.5, t);
      const C = cabin(W, t, { moon: 0.3, candle: c }); const a = captain(C, t, { look: [lerp(0, 0.3, smooth(220.6, 221.4, t)), lerp(0.05, 0.35, smooth(220.6, 221.4, t))], mouth: lip('x_ghost', t, 0.35) });
      C.lanterns[0].group.position.set(0.4, 1.1, DZ + 0.6); C.lanterns[0].set(0.6);
      const d = faceCam(cam, a, { dist: lerp(1.3, 1.1, k), side: -0.2, up: -0.1, fov: 30, aim: [0, -0.12, 0] });
      return { ...G.cabin, focus: d, aperture: 0.04, flash: 0.15 * smooth(220.1, 220.2, t) * (1 - smooth(220.2, 220.6, t)) };
    } },
  { t0: 222.11, t1: 225.7, set: 'cabin', name: "Ch5 · Mara: Okay. We're leaving. Right now.",
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.3, candle: 1 }); captain(C, t, { look: [0.3, 0.35] }); const m = C.people.mara;
      m.group.visible = true; m.group.position.set(0.95, 0, 0.45); m.group.quaternion.setFromEuler(new THREE.Euler(0, PI + 0.5, 0));
      m.pose({ ...idle(t), expr: 'scared', brow: 0.6, browIn: 0.9, look: [-0.3, 0.0], yaw: -0.25, mouth: lip('x_mara2', t) });
      carry(m, C.lanterns[1], 1, headOf(m).add(fwdOf(m).multiplyScalar(0.42)).add(V(0, -0.05, 0)), 1, t);
      const d = faceCam(cam, m, { dist: 1.1, side: 0.35, up: -0.03, fov: 32 });
      return { ...G.cabin, focus: d, aperture: 0.03 };
    } },

  // ================================================================ 6 · the escape
  { t0: 225.7, t1: 231.5, set: 'ice', name: 'Ch6 · One by one, the lanterns of the Octavius glow',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: smooth(226.0, 230.8, t) }); frozenCrew(S); const O = S.oct, P = S.people;
      S.door.rotation.y = -1.35;
      const run = (id, i, d0) => { const d = Math.max(0, (t - 226.4) * 3.2 - d0), a = along([[50.5, -252.5], [38, -200]], d); walker(P[id], t, a.x, a.z, a.yaw, { dist: d, stride: 2.0, amt: 1.3, ph: i, pose: { lean: 0.2, expr: 'scared' } }); carry(P[id], S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t); };
      run('ezra', 0, 0); run('mara', 1, 2); run('you', 2, 4);
      const p = V(72, 3.0, -214);
      camLook(cam, p, V(42, 5, -248), 36); shadowAt(S, V(46, 0, -240), 24);
      return { ...G.night, focus: 40 };
    } },
  { t0: 231.5, t1: 235.5, set: 'ice', name: 'Ch6 · You run',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1 }); frozenCrew(S); const P = S.people;
      const d = 120 + (t - 231.5) * 3.3;
      const R = [...ROUTE].reverse();
      [['ezra', 3.0, 0], ['mara', 1.6, 1], ['you', 0, 2]].forEach(([id, ahead, i]) => { const a = along(R, d + ahead); walker(P[id], t, a.x, a.z, a.yaw, { dist: d + ahead, stride: 2.0, amt: 1.35, ph: i * 1.7, pose: { lean: 0.22, expr: 'scared', open: 0.4 } }); carry(P[id], S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t); });
      const a = along(R, d - 1.5), f = V(Math.sin(a.yaw), 0, Math.cos(a.yaw));
      const c = V(a.x, iceHeight(a.x, a.z) + 1.0, a.z), p = c.clone().addScaledVector(f, -2.6).add(V(0.9, 0.3, 0));
      camLook(cam, p, c.clone().addScaledVector(f, 4), 46); shadowAt(S, c, 8);
      return { ...G.lamp, focus: 4 };
    } },
  { t0: 235.5, t1: 239.79, set: 'ice', name: 'Ch6 · The ice starts to crack',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: smooth(235.8, 238.4, t) }); const P = S.people;
      const d = Math.max(0, (t - 236.6) * 3.3);
      const R = [across(-26), across(0)];
      [['ezra', 2.6, 0], ['mara', 1.2, 1], ['you', -0.6, 2]].forEach(([id, ahead, i]) => { const a = along(R, d + ahead); walker(P[id], t, a.x, a.z, a.yaw, { dist: d + ahead, stride: 2.0, amt: 1.35, ph: i * 1.7, pose: { lean: 0.22, expr: 'scared' } }); carry(P[id], S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t); });
      const c = V(CROSS.x - 1.5, iceHeight(CROSS.x, CROSS.z), CROSS.z + 0.5), p = c.clone().add(V(-3.2, 0.55, 2.2));
      camLook(cam, p.add(shake(t, 0.006, 2)), c.clone().add(V(1.5, 0.1, -1)), 44); shadowAt(S, c, 8);
      return { ...G.night, focus: p.distanceTo(c), aperture: 0.03 };
    } },
  { t0: 239.79, t1: 244.5, set: 'ice', name: 'Ch6 · It opens like a mouth',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: smooth(239.9, 243.8, t) }); const P = S.people;
      [['ezra', -3.2, 0], ['mara', -4.0, 1], ['you', -5.2, 2]].forEach(([id, d, i]) => { const a = across(d); onIce(P[id], a.x + (i - 1) * 0.9, a.z, Math.atan2(NRM.x, NRM.z)); P[id].pose({ ...idle(t, i), expr: 'scared', brow: 1, lean: 0.1, look: [0, -0.2] }); carry(P[id], S.lanterns[i], id === 'ezra' ? 0 : 1, null, 1, t); });
      const c = V(CROSS.x, 0.4, CROSS.z), p = V(CROSS.x + 9, 4.5, CROSS.z - 9);
      camLook(cam, p, V(CROSS.x - 1, 0.5, CROSS.z + 6), 40); shadowAt(S, c, 10);
      return { ...G.night, focus: 12 };
    } },
  { t0: 244.5, t1: 249.21, set: 'ice', name: 'Ch6 · Ezra jumps. Mara jumps. You are last.',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const P = S.people;
      const jump = (p, t0, i, x) => {
        const u = clamp((t - t0) / 0.75), from = across(-2.7), to = across(2.8), yaw = Math.atan2(NRM.x, NRM.z);
        const x0 = lerp(from.x, to.x, u) + x, z0 = lerp(from.z, to.z, u);
        p.group.visible = true; p.group.position.set(x0, lerp(iceHeight(from.x, from.z), iceHeight(to.x, to.z), u) + 0.75 * Math.sin(PI * u), z0); p.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0));
        if (u <= 0) p.pose({ ...idle(t, i), expr: 'scared', lean: 0.25, kneeL: 0.5, kneeR: 0.5, legL: -0.2, legR: -0.2 });
        else if (u < 1) p.pose({ expr: 'shout', lean: 0.2, legL: -0.9, kneeL: 1.1, legR: 0.35, kneeR: 0.4, armL: [-1.2, 0.3], armR: [0.4, 0.3], elbowL: 0.3, elbowR: 0.3 });
        else p.pose({ ...idle(t, i), expr: 'scared', lean: 0.15, kneeL: 0.3, kneeR: 0.3 });
      };
      jump(P.ezra, 245.0, 0, 0.6); jump(P.mara, 246.7, 1, -0.4);
      const yu = across(-3.1); onIce(P.you, yu.x, yu.z, Math.atan2(NRM.x, NRM.z)); P.you.pose({ ...idle(t, 2), expr: 'scared', brow: 1, lean: 0.1, look: [0, -0.3] });
      carry(P.ezra, S.lanterns[0], 0, null, 1, t); carry(P.mara, S.lanterns[1], 1, null, 1, t); carry(P.you, S.lanterns[2], 1, null, 1, t);
      const c = V(CROSS.x, 1.0, CROSS.z), p = c.clone().add(V(7.5, 1.4, 3.5));
      camLook(cam, p, c.clone().add(V(0, -0.1, 0)), 42); shadowAt(S, c, 7);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.02 };
    } },
  { t0: 249.21, t1: 251.79, set: 'ice', name: 'Ch6 · You jump',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const P = S.people, y = P.you;
      const u = clamp((t - 249.4) / 1.9), from = across(-2.7), to = across(2.05), yaw = Math.atan2(NRM.x, NRM.z);
      y.group.visible = true; y.group.position.set(lerp(from.x, to.x, u), lerp(iceHeight(from.x, from.z), iceHeight(to.x, to.z), u) + 0.8 * Math.sin(PI * u), lerp(from.z, to.z, u)); y.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0));
      y.pose({ expr: 'shout', brow: 1, lean: 0.2, legL: -0.9, kneeL: 1.1, legR: 0.35, kneeR: 0.4, armL: [-1.3, 0.3], armR: [0.2, 0.5], elbowL: 0.3, elbowR: 0.4 });
      carry(y, S.lanterns[2], 1, null, 1, t);
      const c = V(CROSS.x, 0.1, CROSS.z), p = c.clone().add(V(-2.4, 0, 0.6)); p.y = iceHeight(p.x, p.z) + 0.3;
      camLook(cam, p, y.group.position.clone().add(V(0, 0.9, 0)), 50); shadowAt(S, c, 6);
      return { ...G.lamp, focus: p.distanceTo(y.group.position), aperture: 0.02 };
    } },
  { t0: 251.79, t1: 255.5, set: 'ice', name: 'Ch6 · Your boot slips on the far edge',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const P = S.people, y = P.you;
      const slip = smooth(252.2, 253.6, t), e = across(2.05 - 0.5 * slip), yaw = Math.atan2(NRM.x, NRM.z);
      y.group.visible = true; y.group.position.set(e.x, iceHeight(e.x, e.z) - 0.36 * slip, e.z); y.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0));
      y.pose({ expr: 'scared', brow: 1, open: 0.7, lean: lerp(0.15, -0.25, slip), legL: lerp(-0.2, 0.6, slip), kneeL: lerp(0.3, 0.9, slip), legR: -0.5, kneeR: 1.2, armR: [-2.2, 0.2], elbowR: 0.2, armL: [-1.0, 0.6] });
      carry(y, S.lanterns[2], 1, null, 0.6, t);
      const c = y.group.position.clone().add(V(0, 0.9, 0)), p = c.clone().add(V(2.6, 0.3, 1.0));
      camLook(cam, p, c, 40); shadowAt(S, c, 5);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.03 };
    } },
  { t0: 255.5, t1: 259.36, set: 'ice', name: 'Ch6 · A hand grabs your wrist',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const P = S.people, y = P.you, m = P.morrow;
      const yaw = Math.atan2(NRM.x, NRM.z), pull = smooth(256.5, 259.2, t);
      const e = across(1.55 + 0.4 * pull);
      y.group.visible = true; y.group.position.set(e.x, iceHeight(e.x, e.z) - 0.36 * (1 - pull), e.z); y.group.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0));
      y.pose({ expr: 'scared', brow: 1, open: 0.5, lean: lerp(-0.25, 0.2, pull), legL: 0.6 * (1 - pull), kneeL: 0.9, legR: -0.5 * (1 - pull), kneeR: 1.2 - 0.8 * pull, armL: [-1.0, 0.6] });
      const mp = across(2.5); onIce(m, mp.x, mp.z, yaw + PI);
      m.pose({ expr: 'determined', brow: -0.2, lean: lerp(0.68, 0.5, pull), kneeL: 0.9, kneeR: 0.9, legL: -0.55, legR: 0.1, curl: 1 });
      // your hand reaches up toward him; his hand closes round your wrist
      clasp(y, m, 0.45);
      carry(y, S.lanterns[2], 1, null, 0.5, t);
      S.lanterns[3].group.position.copy(across(3.6)).setY(iceHeight(across(3.6).x, across(3.6).z) + 0.33); S.lanterns[3].set(1); // Morrow's lantern on the ice
      const c = y.wrists[0].getWorldPosition(V(0, 0, 0)), p = c.clone().add(V(-0.9, 0.25, -0.8));
      camLook(cam, p, c, 36); shadowAt(S, c, 4);
      return { ...G.lamp, focus: p.distanceTo(c), aperture: 0.04 };
    } },
  { t0: 259.36, t1: 262.86, set: 'ice', name: "Ch6 · Morrow: I've got you, kid",
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const P = S.people, y = P.you, m = P.morrow;
      const yaw = Math.atan2(NRM.x, NRM.z);
      const e = across(1.95); onIce(y, e.x, e.z, yaw); y.pose({ ...idle(t), expr: 'scared', lean: 0.15, kneeL: 0.4, kneeR: 0.4 });
      const mp = across(2.6); onIce(m, mp.x, mp.z, yaw + PI);
      m.pose({ ...idle(t), expr: 'determined', brow: 0.2, browIn: 0.6, lean: 0.12, look: [0, -0.15], mouth: lip('x_morrow2', t), curl: 1 });
      clasp(y, m, 0.45);
      S.lanterns[3].group.position.copy(across(3.6)).setY(iceHeight(across(3.6).x, across(3.6).z) + 0.33); S.lanterns[3].set(1);
      const d = faceCam(cam, m, { dist: 1.15, side: 0.35, up: -0.08, fov: 32 }); shadowAt(S, headOf(m), 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 262.86, t1: 265.13, set: 'ice', name: 'Ch6 · But you do look back',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const y = S.people.you;
      // you turn round to face the Octavius (and the camera, which stands between you and her)
      const yaw = Math.atan2(NRM.x, NRM.z), e = across(2.05), back = Math.atan2(OCT.x - e.x, OCT.z - e.z);
      const tn = easeIO(smooth(263.0, 264.4, t)); let dy = back - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      onIce(y, e.x, e.z, yaw + dy * tn);
      y.pose({ ...idle(t), expr: 'scared', brow: 0.9, browIn: 0.8, open: 0.3 * tn, look: [0, 0.08] });
      carry(y, S.lanterns[2], 1, null, 0.5, t);
      const hd = headOf(y), dir = V(Math.sin(back), 0, Math.cos(back)), cp = hd.clone().addScaledVector(dir, 1.35).add(V(0, -0.05, 0)).addScaledVector(V(dir.z, 0, -dir.x), 0.25);
      camLook(cam, cp, hd.clone().add(V(0, -0.08, 0)), 32); const d = cp.distanceTo(hd); shadowAt(S, hd, 4);
      return { ...G.lamp, focus: d, aperture: 0.03 };
    } },
  { t0: 265.13, t1: 274.66, set: 'ice', name: 'Ch6 · The helmsman has turned his head',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dark, { aur: 1.1, octLights: 1, hair: 1, crack: 1 }); const turn = -smooth(267.4, 269.4, t) * 1.2;
      frozenCrew(S, { helmTurn: turn }); const h = S.people.helm;
      const c = headOf(h), p = V(CROSS.x + 1, 1.6, CROSS.z + 4);
      camLook(cam, p.add(shake(t, 0.003)), c.clone().add(V(0, -0.1, 0)), lerp(1.9, 1.0, easeIO(smooth(265.2, 268, t)))); shadowAt(S, c, 5);
      return { ...G.night, focus: p.distanceTo(c), vignette: 0.7, fade: smooth(271.5, 274.4, t) };
    } },

  // ================================================================ 7 · morning
  { t0: 274.66, t1: 284.33, set: 'ice', name: 'Ch7 · By morning, sailing south',
    run(W, t, k, cam) {
      const sx = 0, sz = 1700 + (t - 274.66) * 3.0;
      const S = ice(W, t, A.dawn, { aur: 0, stars: 0, starLights: 0.2, starSail: { x: sx, z: sz, h: -PI / 2 } });
      const p = V(lerp(-60, -48, k), lerp(26, 18, k), sz + lerp(-40, -20, k));
      camLook(cam, p, V(sx, 6, sz + 6), 44); shadowAt(S, V(sx, 0, sz), 22);
      return { ...G.dawn, focus: p.distanceTo(V(sx, 0, sz)), fade: 1 - smooth(274.66, 276.2, t) };
    } },
  { t0: 284.33, t1: 291.22, set: 'ice', name: 'Ch7 · Just a hole in the ice, and black water',
    run(W, t, k, cam) {
      const S = ice(W, t, A.dawn, { aur: 0, stars: 0, octOn: false, hole: 1, crack: 1 });
      const p = V(OCT.x + lerp(-40, -30, k), lerp(60, 52, k), OCT.z + 58);
      camLook(cam, p, V(OCT.x, 0, OCT.z), 40); shadowAt(S, V(OCT.x, 0, OCT.z), 40);
      return { ...G.dawn, focus: p.distanceTo(V(OCT.x, 0, OCT.z)) };
    } },
  { t0: 291.22, t1: 296.53, set: 'ice', name: 'Ch7 · Something fell out of the pocket',
    run(W, t, k, cam) {
      const sx = 0, sz = 1700 + (t - 274.66) * 3.0;
      const S = ice(W, t, A.dawn, { aur: 0, stars: 0, starLights: 0.2, starSail: { x: sx, z: sz, h: -PI / 2 } }); const N = S.star, y = S.people.you;
      onShip(N, y, -1.0, 0.6, 0.3); y.pose({ ...idle(t), expr: 'neutral', pitch: 0.5, look: [0, -0.4] });
      // the pen falls from the coat to the deck, bounces once and rolls still
      const f = clamp((t - 292.0) / 0.55), b = clamp((t - 292.55) / 0.4);
      const start = SL(N, -0.85, N.deckY + 0.95, 0.85), rest = SL(N, -0.55, N.deckY + 0.0058, 1.25);
      const pos = f < 1 ? start.clone().lerp(rest, f).setY(lerp(start.y, rest.y, f * f)) : rest.clone().add(V(0, 0.06 * Math.sin(PI * b), 0));
      S.pen.visible = true; S.pen.position.copy(pos);
      S.pen.quaternion.setFromEuler(new THREE.Euler(PI / 2 * Math.min(1, f + b), 0.4 + f * 1.2, 0)); // ends lying flat (axis horizontal)
      S.pen.updateMatrixWorld(true);
      const p = SL(N, -0.1, N.deckY + 0.35, 1.9);
      camLook(cam, p, SL(N, -0.6, N.deckY + 0.05, 1.2), 40); shadowAt(S, SL(N, -0.6, N.deckY, 1.2), 3);
      return { ...G.dawn, focus: p.distanceTo(SL(N, -0.6, N.deckY, 1.2)), aperture: 0.05 };
    } },
  { t0: 296.53, t1: 300.79, set: 'ice', name: 'Ch7 · A pen. Old. Silver. Cold as ice.',
    run(W, t, k, cam) {
      const sx = 0, sz = 1700 + (t - 274.66) * 3.0;
      const S = ice(W, t, A.dawn, { aur: 0, stars: 0, starLights: 0.2, starSail: { x: sx, z: sz, h: -PI / 2 } }); const N = S.star, y = S.people.you;
      onShip(N, y, -1.0, 0.6, 0.3); y.pose({ ...idle(t), expr: 'worried', pitch: 0.35, look: [0, -0.3], curlL: 1 });
      const h = headOf(y), at = h.clone().addScaledVector(fwdOf(y), 0.32).add(V(0, -0.28, 0));
      QA('you-pen', y.reach(0, at)); const hp = y.handPoint(0, 'hold');
      const q = y.wrists[0].getWorldQuaternion(new THREE.Quaternion());
      const ax = V(1, 0, 0).applyQuaternion(q).normalize(); // across the fist
      S.pen.visible = true; S.pen.position.copy(hp).addScaledVector(ax, -0.075); S.pen.quaternion.setFromUnitVectors(V(0, 1, 0), ax); // the fist closes round the middle of the pen
      const p = hp.clone().addScaledVector(fwdOf(y), 0.42).add(V(0.12, 0.06, 0));
      camLook(cam, p, hp, 32); shadowAt(S, hp, 3);
      return { ...G.dawn, focus: p.distanceTo(hp), aperture: 0.05 };
    } },
  { t0: 300.79, t1: 304.34, set: 'ice', name: 'Ch7 · You never remember taking it',
    run(W, t, k, cam) {
      const sx = 0, sz = 1700 + (t - 274.66) * 3.0;
      const S = ice(W, t, A.dawn, { aur: 0, stars: 0, starLights: 0.2, starSail: { x: sx, z: sz, h: -PI / 2 } }); const N = S.star, y = S.people.you;
      onShip(N, y, -1.0, 0.6, PI * 0.85); y.pose({ ...idle(t), expr: 'worried', brow: 0.5, look: [0.1, 0.05], yaw: 0.1 });
      const d = faceCam(cam, y, { dist: lerp(1.3, 1.05, k), side: 0.3, up: 0.0, fov: 30 }); shadowAt(S, headOf(y), 4);
      return { ...G.dawn, focus: d, aperture: 0.035 };
    } },
  { t0: 304.34, t1: 310.0, set: 'cabin', name: 'Ch7 · Her captain at his desk',
    run(W, t, k, cam) {
      const C = cabin(W, t, { moon: 0.45, candle: 0.6 }); const a = captain(C, t, { pen: false, look: [0.3, 0.35] });
      const h = headOf(a), p = V(lerp(1.3, 0.9, k), 1.35, lerp(1.6, 1.1, easeIO(k)));
      camLook(cam, p, h.clone().add(V(0, -0.25, 0.1)), 40);
      return { ...G.cabin, exposure: 1.6, focus: p.distanceTo(h), aperture: 0.02 };
    } },
  { t0: 310.0, t1: 315.17, set: 'ice', name: 'Ch7 · Waiting for someone to bring his pen back',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.1, octLights: 0.25 }); frozenCrew(S);
      const p = V(lerp(90, 80, k), 3.2, lerp(-180, -188, k));
      camLook(cam, p, V(46, 7, -262), 26); shadowAt(S, V(46, 0, -262), 30);
      return { ...G.night, focus: 100 };
    } },
  { t0: 315.17, t1: 326.73, set: 'ice', name: 'End · Would you have climbed aboard?',
    run(W, t, k, cam) {
      const S = ice(W, t, A.night, { aur: 1.15, octLights: 0.25 });
      const p = V(lerp(-20, -40, k), lerp(8, 16, k), lerp(-150, -140, k));
      camLook(cam, p, V(40, lerp(10, 30, k), -300), 48); shadowAt(S, V(20, 0, -200), 80);
      return { ...G.night, focus: 200, exposure: 1.45 * (1 - 0.6 * smooth(319.5, 321.5, t)) };
    } },
];
// sky, aurora and ocean follow the camera in every ice shot
export const SHOTS = SHOTS_RAW.map((s) => (s.set !== 'ice' ? s : { ...s, run(W, t, k, cam) { const r = s.run(W, t, k, cam); follow(W.ice, cam); return r; } }));

// ------------------------------------------------------------------ text
const ICEC = '#dff4ff', AUR = '#7dffb6', WARM = '#ffe2b0';
const fadeIO = (t, a, b, f = 0.5) => smooth(a, a + f, t) * (1 - smooth(b - f, b, t));
const NAMES = [[89.3, 91.7, 'MARA', 'first mate'], [92.2, 94.5, 'OLD EZRA', 'harpooner'], [94.9, 97.8, 'YOU', 'sixteen, the youngest aboard']];
export function overlay(t) {
  const L = [];
  // the title
  const ti = fadeIO(t, 27.2, 32.6, 0.8);
  if (ti > 0) {
    L.push({ text: 'LOST LEGENDS  ·  EPISODE 005', font: '26px "Caveat", cursive', y: 0.31, alpha: ti * 0.9, color: AUR, spacing: '4px' });
    L.push({ text: 'FROZEN', font: '150px "Anton", sans-serif', y: 0.47, alpha: ti, color: ICEC, spacing: '14px' });
    L.push({ text: 'what if you found a ship, lost in the ice for 200 years?', font: '44px "Caveat", cursive', y: 0.62, alpha: ti * smooth(28.0, 29.0, t), color: WARM });
  }
  const pl = fadeIO(t, 33.6, 38.8, 0.5);
  if (pl > 0) { L.push({ text: 'The Arctic', font: '48px "Anton", sans-serif', x: 0.06, y: 0.8, align: 'left', alpha: pl, color: ICEC, spacing: '3px' }); L.push({ text: 'November, 1891', font: '40px "Caveat", cursive', x: 0.062, y: 0.865, align: 'left', alpha: pl * smooth(34.0, 34.6, t), color: WARM }); }
  for (const [a, b, name, role] of NAMES) {
    const o = fadeIO(t, a, b, 0.35); if (o <= 0) continue;
    L.push({ text: name, font: '52px "Anton", sans-serif', x: 0.94, y: 0.8, align: 'right', alpha: o, color: ICEC, spacing: '3px' });
    L.push({ text: role, font: '36px "Caveat", cursive', x: 0.94, y: 0.865, align: 'right', alpha: o * smooth(a + 0.25, a + 0.7, t), color: WARM });
  }
  const yr = fadeIO(t, 127.6, 132.8, 0.5);
  if (yr > 0) { L.push({ text: '1691', font: '110px "Anton", sans-serif', x: 0.06, y: 0.78, align: 'left', alpha: yr, color: ICEC, spacing: '6px' }); L.push({ text: '200 years in the ice', font: '40px "Caveat", cursive', x: 0.062, y: 0.875, align: 'left', alpha: yr * smooth(128.3, 129.0, t), color: WARM }); }
  // the end
  const en = smooth(320.6, 321.8, t);
  if (en > 0) {
    L.push({ text: 'Would YOU have climbed aboard?', font: '72px "Anton", sans-serif', y: 0.42, alpha: en, color: ICEC, spacing: '2px' });
    L.push({ text: 'tell me in the comments', font: '48px "Caveat", cursive', y: 0.54, alpha: en * smooth(321.6, 322.6, t), color: WARM });
    L.push({ text: 'LOST LEGENDS', font: '28px "Caveat", cursive', y: 0.68, alpha: en * smooth(322.4, 323.4, t) * 0.85, color: AUR, spacing: '6px' });
  }
  return L;
}

export { CROSS, across };

// ------------------------------------------------------------------ thumbnails (plates + faces, composited in thumb.js)
export const T5 = { px: -16, pz: 8, turn: -1.5, head: -0.5, pitch: -0.15, ex: 0.9, ey: 0.25, cs: -0.65, cf: -0.45, cu: -0.1, wH: 0.9, fov: 58, lan: 0.4, exp: 1.45 };
export const T5S = [{ turn: -1.5 }, { turn: 0.3 }, { turn: -1.5, head: 0.1 }];
export function thumbShot(W, cam, v = 'plateIce') {
  if (v.startsWith('see')) { // one real frame (no cut-out): you, huge and shocked, lit by your lantern; the Octavius in the ice under the aurora
    const P = { ...T5, ...(T5S[+v.slice(3)] || {}) };
    const S = ice(W, 300, A.night, { aur: 1.6, octLights: 1 }); frozenCrew(S, { helmTurn: -0.9 });
    const O = S.oct, y = S.people.you, at = SL(O, P.px, 0, P.pz), tgt = SL(O, -7, 6, 0);
    const yawT = Math.atan2(tgt.x - at.x, tgt.z - at.z);
    onIce(y, at.x, at.z, yawT + P.turn);
    y.pose({ expr: 'scared', brow: 1, browIn: 0.9, lid: -0.55, open: 0.7, smile: -0.6, pitch: P.pitch, yaw: P.head, tilt: 0.0,
      armL: [-0.1, 0.1], armR: [-0.1, 0.1], elbowL: 0.3, elbowR: 0.3, curl: 0.6 });
    y.lookEyes(P.ex, P.ey); y.group.updateMatrixWorld(true);
    const hd = headOf(y), f = V(Math.sin(yawT), 0, Math.cos(yawT)), side = V(f.z, 0, -f.x);
    const cp = hd.clone().addScaledVector(side, P.cs).addScaledVector(f, P.cf).add(V(0, P.cu, 0));
    const dH = hd.clone().sub(cp).normalize(), dS = tgt.clone().sub(cp).normalize();
    camLook(cam, cp, cp.clone().add(dH.multiplyScalar(P.wH).add(dS).normalize()), P.fov);
    S.lanterns[0].group.position.copy(hd.clone().lerp(cp, 0.5).add(V(0, -0.75, 0)).addScaledVector(f, 0.25)); S.lanterns[0].set(P.lan);
    S.key.intensity = 0.8; S.key.position.copy(SL(O, -26, 10, 10)); S.key.target.position.copy(tgt);
    follow(S, cam);
    return { ...G.night, focus: cp.distanceTo(hd), aperture: 0, grain: 0.02, vignette: 0.35, sat: 1.3, contrast: 1.12, exposure: P.exp, bloom: 0.7, set: 'ice' };
  }
  if (v === 'plateIce') { // the Octavius in the ice under a blazing aurora, her windows lit, the helmsman at the wheel
    const S = ice(W, 300, A.night, { aur: 1.6, octLights: 1 }); frozenCrew(S, { helmTurn: -0.9 }); follow(S, cam);
    const O = S.oct, h = S.people.helm;
    const p = SL(O, -21, 0, 12.5); p.y = iceHeight(p.x, p.z) + 1.4;
    const q = SL(O, -7, 7.5, 0), f = q.clone().sub(p).normalize(), right = V(-f.z, 0, f.x).normalize();
    camLook(cam, p, q.addScaledVector(right, -7.5), 42); // the ship sits right of centre (your face covers the left) follow(S, cam); shadowAt(S, SL(O, -8, 0, 0), 22);
    S.key.intensity = 0.8; S.key.position.copy(SL(O, -26, 10, 10)); S.key.target.position.copy(headOf(h));
    return { ...G.night, focus: 22, aperture: 0, grain: 0, sat: 1.35, contrast: 1.12, exposure: 1.75, bloom: 0.8, set: 'ice' };
  }
  if (v === 'faceHelm') { // the frozen helmsman, eyes wide open and glowing ice-blue, staring right at you (wheel hidden; cut out)
    const S = ice(W, 300, A.night, { aur: 1.6, octLights: 1 }); frozenCrew(S);
    const O = S.oct, h = S.people.helm;
    if (O.wheel) O.wheel.visible = false;
    h.pose({ expr: 'neutral', lid: -0.35, brow: -0.5, browIn: -0.85, open: 0.0, smile: -0.35, look: [0, 0.4], pitch: 0.2, armL: [-0.1, 0.1], armR: [-0.1, 0.1], curl: 1 });
    h.lookEyes(0, 0.4); h.group.updateMatrixWorld(true);
    for (const b of h.eyes) { // dead, frozen eyes: pale glowing irises, pin-prick pupils
      const [, ir, pu] = b.children;
      ir.material.color.set(0xbdf2ff); if (ir.material.emissive) { ir.material.emissive.set(0x4fc8ff); ir.material.emissiveIntensity = 2.6; }
      pu.geometry = new THREE.SphereGeometry(0.0326, 40, 10, 0, PI * 2, 0, 0.12).rotateX(PI / 2);
    }
    const hd = headOf(h), f = fwdOf(h), l = V(f.z, 0, -f.x);
    S.key.intensity = 2.6; S.key.position.copy(hd.clone().add(V(0, 2.5, 0)).addScaledVector(f, 2.2).addScaledVector(l, -5)); S.key.target.position.copy(hd);
    S.hemi.intensity = 0.35;
    const d = faceCam(cam, h, { dist: 1.3, side: 0.22, up: 0.06, fov: 30, aim: [0, -0.1, 0] }); follow(S, cam);
    return { ...G.night, focus: d, aperture: 0, grain: 0, vignette: 0, sat: 1.15, contrast: 1.3, exposure: 1.1, bloom: 0.6, thresh: 0.85, set: 'ice', cut: h.group };
  }
  if (v === 'plateCabin') { // the captain at his desk by candlelight, looking straight at you
    const C = cabin(W, 300, { moon: 1.0, candle: 0.35 }); const a = captain(C, 300, { pen: true, look: [0.3, 0.42], turn: 0 });
    C.lanterns[0].group.position.set(0.9, 1.3, 0.6); C.lanterns[0].set(0.8);
    const h = headOf(a), p = h.clone().add(V(-0.32, -0.12, 1.7));
    camLook(cam, p, h.clone().add(V(-0.42, 0.22, 0)), 40);
    return { ...G.cabin, focus: p.distanceTo(h), aperture: 0, grain: 0, sat: 1.2, exposure: 1.5, vignette: 0.3, bloom: 0.25, thresh: 1.0, tint: [0.92, 0.97, 1.06], set: 'cabin' };
  }
  // faces: you, terrified, rendered on your own for the cutout
  const S = ice(W, 300, A.night, { aur: 1.2 }); const y = S.people.you;
  onIce(y, 0, 30, PI); y.group.position.y = 0.5;
  y.pose({ expr: 'scared', brow: 1, browIn: 0.95, lid: -0.6, open: 0.85, smile: -0.7, look: v === 'faceYouR' ? [-0.7, 0.05] : [0.75, 0.05], yaw: v === 'faceYouR' ? -0.3 : 0.35, tilt: -0.08, armL: [-0.1, 0.1], armR: [-0.1, 0.1] });
  y.group.updateMatrixWorld(true);
  S.lanterns[0].group.position.copy(headOf(y).add(V(0.45, -0.55, -0.55))); S.lanterns[0].set(1.6);
  S.key.intensity = 1.6; S.key.position.copy(headOf(y).add(V(-3, 4, -6))); S.key.target.position.copy(headOf(y));
  S.hemi.intensity = 1.4;
  const d = faceCam(cam, y, { dist: 1.6, side: v === 'faceYouR' ? 0.35 : -0.35, up: -0.05, fov: 34, aim: [0, -0.06, 0] }); follow(S, cam);
  return { ...G.night, focus: d, aperture: 0, grain: 0, vignette: 0, sat: 1.25, exposure: 1.6, set: 'ice', cut: y.group };
}
