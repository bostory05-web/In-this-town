// LOST LEGENDS — Episode 001: The Ship That Returned Without Its Crew.
// The edit: every shot with its timing, camera, action and grade. Times (s) line up
// with script/narration.json (narration "at" cues) and audio/build_audio.py.
import * as THREE from 'three';
import { clamp, lerp, smooth, ease, easeOut, fbm1 } from './util.js';
import { floatShip } from './builders.js';
import { waveHeight } from './env.js';
import { ATMO } from './sets.js';

export const DURATION = 243.8;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function shake(t, amt, speed = 1) {
  return V(fbm1(t * 0.9 * speed) * amt, fbm1(t * 0.8 * speed + 31) * amt * 0.7, fbm1(t * 0.7 * speed + 77) * amt);
}
function camLook(cam, pos, target, fov = 40, roll = 0) {
  cam.position.copy(pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(target);
  if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
const SL = (ship, x, y, z) => ship.group.localToWorld(V(x, y, z));
function onShip(ship, p, x, y, z, yaw) {
  p.group.visible = true;
  p.group.position.copy(SL(ship, x, y, z));
  p.group.quaternion.copy(ship.group.quaternion);
  p.group.rotateY(yaw);
}
const SIT = { legL: -1.45, legR: -1.35, bob: -0.42 };

const FLASH = { tint: [0.9, 0.97, 1.08], sat: 0.72, contrast: 1.12, grain: 0.07, vignette: 0.6, sepia: 0.08 };

// ------------------------------------------------------------------ lightning
const STRIKES = [146.2, 150.4, 153.9, 157.6, 161.0, 164.6];
export function lightning(t) {
  let f = 0;
  for (const s of STRIKES) {
    const d = t - s;
    if (d >= 0 && d < 0.6) f = Math.max(f, Math.exp(-d * 9) * (0.6 + 0.4 * Math.sin(d * 90)) + (d > 0.12 && d < 0.2 ? 0.6 : 0));
  }
  return clamp(f);
}

// ------------------------------------------------------------------ set helpers
// Ship course during the flashback: calm drift, a turn at the captain's order, then the night.
function flashCourse(t) {
  const h = 0.35 + 0.7 * smooth(131, 137, t);
  const d = 2.2 * (t - 105);
  return { x: Math.cos(0.35) * d, z: -Math.sin(0.35) * d, h };
}

function storm(W, t, { atmo = ATMO.storm, rain = false, wind = 1.2, sway = 2.5, lanterns = 0.9, flashes = false } = {}) {
  const S = W.storm;
  S.atmosphere(atmo);
  const fl = flashes ? lightning(t) : 0;
  S.U.uFlash.value = fl; S.flash.intensity = fl * 6;
  S.U.uTime.value = t;
  const c = flashCourse(t);
  floatShip(S.ship, c.x, c.z, c.h, t, S.U.uAmp.value, { roll: 1.2 });
  S.ship.update(t, wind, sway);
  S.ship.group.updateMatrixWorld(true);
  S.bolts.forEach((b, i) => { b.visible = flashes && fl > 0.35 && i === (Math.floor(t) % 3); b.position.set(c.x - 160 + i * 90, 0, c.z - 200 + i * 40); });
  S.U.uLamp.value[0].set(...SL(S.ship, S.ship.xAt(0) - 0.6, S.ship.topY(0) + 0.6, 0).toArray(), lanterns);
  S.U.uLamp.value[1].set(...SL(S.ship, S.ship.xAt(0.56) + 0.5, S.ship.deckY + 3, 0).toArray(), lanterns * 0.8);
  S.U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0));
  S.U.uBeast.value.set(0, 0, 0, 0);
  S.crew.forEach((p) => { p.group.visible = false; p.pose(); p.lookEyes(0, 0); });
  S.captain.group.visible = false; S.captain.pose(); S.helmsman.group.visible = false;
  S.beast.group.visible = false; S.blueLight.intensity = 0;
  S.ship.lanterns.forEach((l, k) => l.set(lanterns * (0.9 + 0.1 * Math.sin(t * 9 + k * 3))));
  S.ship.bellPivot.rotation.set(0, 0, 0); S.ship.clapperPivot.rotation.set(0, 0, 0);
  S.crash(t, -99, 0, 0);
  S.rain.visible = rain;
  // the helmsman always mans the wheel
  onShip(S.ship, S.helmsman, S.ship.xAt(0.12) - 0.9, S.ship.deckY + 2.72, 0, Math.PI / 2);
  S.helmsman.pose({ armL: [-1.2, -0.2], armR: [-1.2, -0.2] });
  S.ship.wheel.rotation.x = 1.8 * smooth(131, 135, t);
  return { S, sh: S.ship, fl, c };
}
const glowAt = (S, i, sh, lx, lz, r, k) => { const w = SL(sh, lx, 0, lz); S.U.uGlow.value[i].set(w.x, w.z, r, k); };

function harbor(W, t, atmo = ATMO.sunrise) {
  const H = W.harbor;
  H.atmosphere(atmo);
  H.U.uTime.value = t; H.U.uFlash.value = 0;
  H.U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); H.U.uBeast.value.set(0, 0, 0, 0);
  H.U.uLamp.value.forEach((l) => l.set(0, 0, 0, 0));
  H.ship.group.visible = true; H.plank.visible = false;
  H.ship.sails.forEach((s) => (s.mesh.visible = true));
  H.guards.forEach((g) => { g.group.visible = false; g.pose(); });
  H.inspector.group.visible = false; H.inspector.pose();
  H.workers.forEach((w) => (w.group.visible = false));
  H.rowboat.group.visible = false;
  H.mug.visible = false; H.drops.visible = false; H.splash.visible = false;
  H.guardLantern.set(0);
  H.boats.forEach(({ b, x, z, h }) => {
    const y = waveHeight(x, z, t, H.U.uAmp.value);
    b.group.position.set(x, y - 0.25, z); b.group.rotation.set(Math.sin(t * 0.9 + x) * 0.04, h, Math.sin(t * 0.7 + z) * 0.03);
  });
  return H;
}
const ANCHOR = { x: -38, z: -28, h: 0.15 };
function anchored(H, t) { floatShip(H.ship, ANCHOR.x, ANCHOR.z, ANCHOR.h, t, H.U.uAmp.value, { roll: 0.6, pitch: 0.5 }); H.ship.update(t, 0.35, 0.6); H.ship.group.updateMatrixWorld(true); }
function berth(H, t) { floatShip(H.ship, -4, -12, 0, t, H.U.uAmp.value, { roll: 0.6, pitch: 0.5 }); H.ship.update(t, 0.35, 0.4); H.ship.group.updateMatrixWorld(true); }
function placeRowboat(H, t, pos, heading) {
  const R = H.rowboat; R.group.visible = true;
  floatShip({ group: R.group }, pos.x, pos.z, heading, t, H.U.uAmp.value, { L: 5.2, B: 1.9, draft: 0.9 });
  R.group.updateMatrixWorld(true);
}
function seatRowers(H, phase) {
  const [a, b, c] = H.rowers;
  [[a, -0.8], [b, 0.4]].forEach(([p, x]) => {
    p.group.visible = true; p.group.position.set(x, 0.31, 0); p.group.rotation.set(0, -Math.PI / 2, 0);
    p.pose({ ...SIT, armL: [-1.1 - 0.45 * Math.cos(phase), 0.25], armR: [-1.1 - 0.45 * Math.cos(phase), 0.25], lean: 0.25 * Math.cos(phase), pitch: -0.1 });
  });
  c.group.visible = true; c.group.position.set(1.6, 0.31, 0); c.group.rotation.set(0, Math.PI / 2, 0);
  c.pose({ ...SIT, armR: [-0.4, 0.1], pitch: -0.2, yaw: Math.sin(phase * 0.2) * 0.2 });
  H.rowboat.row(phase);
}

function interior(W, t, { windowK = 1, candles = 1 } = {}) {
  const I = W.interior;
  I.update(t);
  I.guard.group.visible = false; I.guard.pose();
  I.guardLantern.set(0);
  I.doorPivot.rotation.y = 0;
  I.hang.pivot.rotation.z = Math.sin(t * 0.7) * 0.12; I.hang.pivot.rotation.x = Math.sin(t * 0.55) * 0.05;
  I.swingPivot.rotation.x = -0.11 * (1 + Math.sin(t * 1.9));
  I.needle.rotation.y = 0.3 + Math.sin(t * 0.5) * 0.05;
  I.paneMat.color.setRGB(1.2, 1.1, 0.95).multiplyScalar(1.4 * windowK);
  I.windowLight.intensity = 60 * windowK;
  I.shafts.forEach((s) => { s.visible = windowK > 0.05; s.material.opacity = Math.min(1, windowK); });
  I.turnPage(0); I.unfold(0); I.journal.visible = true; I.letter.visible = true;
  I.deskCandle.update(t, Math.max(candles, 0.001)); I.deskLight.intensity *= candles;
  return I;
}

function fog(W, t) {
  const F = W.fog;
  F.atmosphere(ATMO.fogNight);
  F.U.uTime.value = t; F.U.uFlash.value = 0;
  F.U.uGlow.value.forEach((g) => g.set(0, 0, 0, 0)); F.U.uBeast.value.set(0, 0, 0, 0);
  floatShip({ group: F.boat.group }, 0, 0, 0.3, t, F.U.uAmp.value, { L: 5.2, B: 1.9, draft: 0.9 });
  F.boat.lantern.set(1); F.boat.lantern.pivot.rotation.z = Math.sin(t * 1.1) * 0.1;
  F.fisher.group.position.set(-0.8, 0.31, 0); F.fisher.group.rotation.y = Math.PI / 2 - 0.3;
  F.fisher.pose({ ...SIT, armR: [-0.7, 0.05], armL: [-0.6, 0.1], pitch: 0.1, lean: 0.12 });
  F.boat.group.updateMatrixWorld(true);
  const lp = F.boat.group.localToWorld(V(1.6, 1.9, 0));
  F.U.uLamp.value[0].set(lp.x, lp.y, lp.z, 1.2);
  F.U.uLamp.value[1].set(0, 0, 0, 0);
  F.aimSun(V(0, 0, 0), 120);
  F.ghost.group.visible = false;
  return F;
}

// ------------------------------------------------------------------ the edit
export const SHOTS = [
  // ================= CHAPTER I — THE SHIP THAT SHOULD NOT EXIST
  { t0: 0, t1: 8.9, set: 'harbor', name: 'I · A ship emerges from the fog',
    run(W, t, k, cam) {
      const H = harbor(W, t);
      const sx = lerp(-175, -148, k);
      floatShip(H.ship, sx, -16, 0.08, t, H.U.uAmp.value, { roll: 0.5 }); H.ship.update(t, 0.45, 0.4);
      const p = V(lerp(-55, -59, ease(k)), lerp(2.4, 3.8, ease(k)), -5.5).add(shake(t, 0.04));
      camLook(cam, p, V(sx + 4, 9, -15), 30);
      H.aimSun(V(-60, 0, -10));
      return { focus: 100, aperture: 0.4, bloom: 0.5, fade: 1 - smooth(0, 2.0, t), vignette: 0.5 };
    } },
  { t0: 8.9, t1: 11.4, set: 'interior', name: 'I · Its treasure holds a fortune',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.4 });
      const c = I.chest.position, d = V(Math.sin(0.5), 0, Math.cos(0.5));
      const p = c.clone().addScaledVector(d, lerp(1.55, 1.15, ease(k))).add(V(0.15, lerp(1.15, 0.95, k), 0));
      camLook(cam, p, c.clone().add(V(0, 0.42, 0)), 40);
      return { focus: p.distanceTo(c) - 0.1, aperture: 1.8, bloom: 1.0, thresh: 0.8, exposure: 1.15, vignette: 0.6 };
    } },
  { t0: 11.4, t1: 13.5, set: 'harbor', name: 'I · Its cannons are loaded',
    run(W, t, k, cam) {
      const H = harbor(W, t); anchored(H, t);
      const sh = H.ship, x = sh.xAt(0.43), z = sh.half(0.43);
      const p = SL(sh, x - lerp(1.7, 1.4, ease(k)), sh.deckY + 1.35, z - 3.7).add(shake(t, 0.01));
      camLook(cam, p, SL(sh, x, sh.deckY + 0.5, z - 1.7), 42);
      H.aimSun(SL(sh, 0, 0, 0), 120);
      return { focus: 2.4, aperture: 1.0, bloom: 0.5 };
    } },
  { t0: 13.5, t1: 16.2, set: 'interior', name: "I · The captain's dinner is still warm",
    run(W, t, k, cam) {
      interior(W, t);
      const p = V(0.72, 1.08, lerp(6.6, 5.6, ease(k)));
      camLook(cam, p, V(-0.05, 0.95, lerp(5.6, 4.7, ease(k))), 36);
      return { focus: 1.0, aperture: 2.4, bloom: 0.7, exposure: 1.2, vignette: 0.55 };
    } },
  { t0: 16.2, t1: 20.6, set: 'harbor', name: 'I · Every single person has vanished',
    run(W, t, k, cam) {
      const H = harbor(W, t);
      const sx = lerp(-96, -86, k);
      floatShip(H.ship, sx, -16, 0.08, t, H.U.uAmp.value, { roll: 0.5 }); H.ship.update(t, 0.4, 0.4);
      const p = V(sx + lerp(26, 20, k), lerp(30, 26, k), lerp(16, 12, k));
      camLook(cam, p, V(sx + 2, 2, -16), 36);
      H.aimSun(V(sx, 0, -16), 120);
      return { focus: p.distanceTo(V(sx, 2, -16)), aperture: 0.35, tilt: 0.6, bloom: 0.45 };
    } },
  { t0: 20.6, t1: 26.4, set: 'harbor', name: 'I · The Black Revenant',
    run(W, t, k, cam) {
      const H = harbor(W, t);
      const sx = lerp(-66, -60, k);
      floatShip(H.ship, sx, -16, 0.05, t, H.U.uAmp.value, { roll: 0.4, pitch: 0.4 }); H.ship.update(t, 0.4, 0.4);
      H.ship.group.updateMatrixWorld(true);
      const nb = SL(H.ship, -15.1, H.ship.topY(0) - 0.45, 0);
      const p = V(nb.x - lerp(12, 8.2, ease(k)), lerp(1.4, 2.0, k), nb.z + lerp(4.5, 2.2, ease(k))).add(shake(t, 0.02));
      camLook(cam, p, nb.clone().add(V(0, lerp(1.6, 0.2, ease(k)), 0)), 30);
      H.aimSun(nb, 120);
      return { focus: p.distanceTo(nb), aperture: 0.9, bloom: 0.5 };
    } },
  { t0: 26.4, t1: 33.0, set: 'harbor', name: 'Title — LOST LEGENDS',
    run(W, t, k, cam) {
      const H = harbor(W, t, { ...ATMO.sunrise, fogDensity: 0.012 });
      floatShip(H.ship, -150, -20, 0.1, t, H.U.uAmp.value, { roll: 0.4 }); H.ship.update(t, 0.4, 0.4);
      const p = V(-62, lerp(4, 5, k), -5);
      camLook(cam, p, V(-150, 10, -18), 26);
      H.aimSun(V(-80, 0, -10));
      return { focus: 90, aperture: 0.3, exposure: 0.55, bloom: 0.5, vignette: 0.7 };
    } },

  // ================= CHAPTER II — THE ARRIVAL
  { t0: 33.0, t1: 43.4, set: 'harbor', name: 'II · A Caribbean harbour, 1718',
    run(W, t, k, cam) {
      const H = harbor(W, t);
      H.ship.group.visible = false;
      H.workers.forEach((w, i) => {
        const tt = (t - 33) / 10.4, dir = i % 2 ? 1 : -1;
        const x = -32 + i * 6 + dir * tt * 9;
        w.group.visible = true; w.group.position.set(x, 1.8, 0.6 + (i % 3) * 0.7); w.group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        w.walk(t * 5.5 + i * 1.3, 0.7, { armL: [-1.1, -0.05], armR: [-1.1, -0.05], lean: 0.12 });
      });
      H.boats.forEach(({ b, x }, i) => { if (i < 2) b.group.position.x = x - (t - 33) * 0.6 * (i ? 1 : -1); });
      const p = V(lerp(-6, -16, ease(k)), lerp(7.5, 5.2, ease(k)), -16).add(shake(t, 0.02));
      camLook(cam, p, V(lerp(-22, -26, k), 2.4, 6), 42);
      H.aimSun(V(-20, 0, 0), 120);
      return { focus: 20, aperture: 0.6, tilt: 0.45, bloom: 0.45 };
    } },
  { t0: 43.4, t1: 49.6, set: 'harbor', name: 'II · A guard notices — and calls the others',
    run(W, t, k, cam) {
      const H = harbor(W, t); anchored(H, t);
      const g = H.guards[0]; g.group.visible = true; H.mug.visible = true;
      g.group.position.set(10, 1.8, -1.2);
      const turn = ease(smooth(0.45, 0.62, k)), wave = smooth(0.58, 0.68, k);
      g.group.rotation.y = lerp(-2.08, 0.75, turn);
      g.pose({ armR: [lerp(-0.6, -2.75 + 0.25 * Math.sin(t * 9), wave), lerp(0.18, 0.4, wave)], armL: [0.05, 0.1], pitch: -0.06 - 0.1 * (1 - turn), mouth: wave * (0.6 + 0.4 * Math.sin(t * 7)), lean: -0.05 });
      g.lookEyes(0, 0.4 * (1 - turn));
      const look = ease(smooth(0.4, 0.65, k));
      const p = V(13.3, 3.45, -0.35).add(shake(t, 0.02));
      camLook(cam, p, V(lerp(-38, 9.6, look), lerp(6, 3.2, look), lerp(-28, -1.0, look)), 34);
      H.aimSun(V(10, 0, 0), 120);
      return { focus: lerp(55, 3.4, smooth(0.42, 0.6, k)), aperture: 1.3, bloom: 0.45 };
    } },
  { t0: 49.6, t1: 55.0, set: 'harbor', name: 'II · They row out to the ship',
    run(W, t, k, cam) {
      const H = harbor(W, t); anchored(H, t);
      const sh = H.ship, L = sh.ladderAt;
      const end = SL(sh, L.x, 0, L.z + 2.0); end.y = 0;
      const start = V(2, 0, -6);
      const pos = start.clone().lerp(end, lerp(0.45, 0.92, easeOut(k)));
      const d = end.clone().sub(start);
      placeRowboat(H, t, pos, Math.atan2(-d.z, d.x));
      seatRowers(H, t * 3.2);
      const side = V(-d.z, 0, d.x).normalize();
      const p = pos.clone().addScaledVector(side, 7.5).addScaledVector(d.clone().normalize(), -5).add(V(0, 2.0, 0)).add(shake(t, 0.05));
      camLook(cam, p, pos.clone().lerp(V(ANCHOR.x, 6, ANCHOR.z), 0.35), 40);
      H.aimSun(pos, 120);
      return { focus: p.distanceTo(pos), aperture: 0.6, bloom: 0.45 };
    } },
  { t0: 55.0, t1: 60.2, set: 'harbor', name: 'II · Climbing aboard',
    run(W, t, k, cam) {
      const H = harbor(W, t); anchored(H, t);
      const sh = H.ship, L = sh.ladderAt;
      const bp = SL(sh, L.x, 0, L.z + 1.25); placeRowboat(H, t, bp, ANCHOR.h); seatRowers(H, 0.5);
      H.rowers[0].group.visible = false;
      const climb = (g, t0) => {
        const a = clamp((t - t0) / 3.6);
        const y = lerp(0.6, L.top - 0.7, smooth(0, 0.75, a)) + 0.7 * smooth(0.75, 0.9, a);
        const z = L.z + 0.4 - 1.8 * smooth(0.78, 1, a);
        onShip(sh, g, L.x, y, z, Math.PI);
        const s = Math.sin(a * 22);
        g.pose({ armL: [-2.5 + 0.5 * s, 0.15], armR: [-2.5 - 0.5 * s, 0.15], legL: -0.6 * Math.max(0, s), legR: -0.6 * Math.max(0, -s), pitch: -0.4, lean: 0.1 });
      };
      climb(H.guards[0], 55.0); climb(H.guards[1], 56.6);
      const p = SL(sh, L.x + lerp(4.2, 3.6, k), 1.3, L.z + 4.6).add(shake(t, 0.03));
      camLook(cam, p, SL(sh, L.x, L.top - 0.6, L.z), 46);
      H.aimSun(SL(sh, 0, 0, 0), 120);
      return { focus: 6.5, aperture: 0.7, bloom: 0.45 };
    } },
  { t0: 60.2, t1: 62.8, set: 'harbor', name: 'II · Abandoned ropes, swinging lanterns',
    run(W, t, k, cam) {
      const H = harbor(W, t); anchored(H, t);
      const sh = H.ship; sh.update(t, 0.35, 3.0);
      const p = SL(sh, lerp(6.2, 5.4, k), sh.deckY + 0.75, -1.6).add(shake(t, 0.01));
      camLook(cam, p, SL(sh, 2.2, sh.deckY + 2.7, 0.1), 46);
      H.aimSun(SL(sh, 0, 0, 0), 120);
      return { focus: 4.2, aperture: 0.9, bloom: 0.45 };
    } },
  { t0: 62.8, t1: 65.2, set: 'interior', name: 'II · Untouched food',
    run(W, t, k, cam) {
      interior(W, t);
      const p = V(lerp(-1.0, -0.6, k), 1.25, lerp(7.2, 6.6, k));
      camLook(cam, p, V(0.1, 0.85, 4.6), 44);
      return { focus: 2.2, aperture: 1.3, bloom: 0.7, exposure: 1.15, vignette: 0.55 };
    } },
  { t0: 65.2, t1: 68.4, set: 'interior', name: 'II · Empty sleeping quarters',
    run(W, t, k, cam) {
      interior(W, t);
      const p = V(lerp(0.9, 0.4, ease(k)), 1.35, lerp(7.0, 7.4, ease(k)));
      camLook(cam, p, V(-3.0, 1.35, 7.55), 46);
      return { focus: 3.0, aperture: 1.0, bloom: 0.6, exposure: 1.2, vignette: 0.6 };
    } },

  // ================= CHAPTER III — THE CAPTAIN'S CABIN
  { t0: 68.4, t1: 74.0, set: 'interior', name: 'III · A guard enters the dark cabin',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.2 });
      I.doorPivot.rotation.y = 1.75 * ease(smooth(0.05, 0.35, k));
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1.1);
      const z = lerp(1.4, -1.6, smooth(0.25, 0.9, k));
      g.group.position.set(0.15, 0, z); g.group.rotation.y = Math.PI;
      g.walk(t * 4.2, smooth(0.25, 0.4, k) * (1 - smooth(0.85, 0.95, k)), { armR: [-0.6, 0.2], armL: [-0.9 * (1 - smooth(0.3, 0.5, k)), -0.1], yaw: Math.sin(t * 0.9) * 0.35, pitch: 0.05 });
      const p = V(-1.55, 1.5, lerp(-3.6, -3.3, k));
      camLook(cam, p, V(0.05, 1.15, z * 0.5), 44);
      return { focus: p.distanceTo(V(0.15, 1.2, z)), aperture: 1.0, bloom: 0.8, exposure: 1.2, vignette: 0.7 };
    } },
  { t0: 74.0, t1: 76.4, set: 'interior', name: 'III · Maps cover the walls',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.35 }); I.doorPivot.rotation.y = 1.75;
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1); g.group.position.set(-2.6, 0, -2.4); g.group.rotation.y = -Math.PI / 2; g.pose({ armR: [-0.9, 0.2] });
      const z = lerp(-2.6, -5.2, ease(k));
      camLook(cam, V(-2.35, 1.55, z + 0.3), V(-3.97, 1.45, z - 0.9), 42);
      return { focus: 2.0, aperture: 1.2, bloom: 0.7, exposure: 1.2, vignette: 0.55 };
    } },
  { t0: 76.4, t1: 78.6, set: 'interior', name: 'III · A compass spins slowly',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.35 }); I.doorPivot.rotation.y = 1.75;
      I.needle.rotation.y = (t - 76.4) * 1.1 + Math.sin(t * 2.3) * 0.15;
      const c = V(-0.6, 0.88, -5.35), ang = lerp(0.55, 0.85, k);
      const p = V(c.x + Math.sin(ang) * 0.36, c.y + 0.32, c.z + Math.cos(ang) * 0.36);
      camLook(cam, p, c, 36);
      return { focus: p.distanceTo(c), aperture: 3.5, bloom: 0.7, exposure: 1.2, vignette: 0.6 };
    } },
  { t0: 78.6, t1: 87.0, set: 'interior', name: 'III · The journal',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.3 }); I.doorPivot.rotation.y = 1.75;
      I.turnPage(ease(smooth(83.1, 84.5, t)));
      const j = V(0.05, 0.86, -5.35), e = ease(k);
      const p = V(lerp(0.4, 0.12, e), lerp(1.75, 1.33, e), lerp(-3.65, -4.75, e));
      camLook(cam, p, j, 42);
      return { focus: p.distanceTo(j), aperture: 1.4, bloom: 0.8, exposure: 1.25, vignette: 0.65 };
    } },
  { t0: 87.0, t1: 94.4, set: 'interior', name: 'III · The final entries',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.3 }); I.doorPivot.rotation.y = 1.75; I.turnPage(1);
      const x = lerp(-0.16, 0.2, k);
      const p = V(x, 1.16, -5.06);
      camLook(cam, p, V(x + 0.01, 0.87, -5.37), 40);
      return { focus: p.distanceTo(V(x, 0.87, -5.37)), aperture: 2.2, bloom: 0.8, exposure: 1.3, vignette: 0.65 };
    } },
  { t0: 94.4, t1: 100.0, set: 'interior', name: 'III · A folded letter',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.3 }); I.doorPivot.rotation.y = 1.75; I.turnPage(1);
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1); g.group.position.set(1.25, 0, -4.6); g.group.rotation.y = -2.2; g.pose({ armR: [-1.0, 0.2], pitch: 0.5, lean: 0.15 });
      I.unfold(ease(smooth(0.25, 0.75, k)));
      const c = V(0.5, 0.865, -5.28);
      const p = V(lerp(0.75, 0.6, k), lerp(1.55, 1.42, k), lerp(-4.7, -4.82, k));
      camLook(cam, p, c, 40);
      return { focus: p.distanceTo(c), aperture: 1.6, bloom: 0.8, exposure: 1.25, vignette: 0.65 };
    } },
  { t0: 100.0, t1: 105.6, set: 'interior', name: 'III · DO NOT FOLLOW THE LIGHTS',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.3 }); I.doorPivot.rotation.y = 1.75; I.turnPage(1); I.unfold(1);
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1); g.group.position.set(1.25, 0, -4.6); g.group.rotation.y = -2.2; g.pose({ armR: [-1.0, 0.2], pitch: 0.5 });
      const c = V(0.5, 0.865, -5.3), e = ease(clamp(k / 0.85));
      const p = V(lerp(0.52, 0.5, e), lerp(1.42, 1.13, e), lerp(-4.9, -5.12, e));
      camLook(cam, p, c, 40);
      const w = smooth(0.08, 0.3, k) * (1 - smooth(0.88, 1, k));
      return { focus: p.distanceTo(c), aperture: 1.6, bloom: 0.8, exposure: lerp(1.25, 1.05, w), vignette: 0.65 + 0.3 * w, tint: [1 - 0.15 * w, 1, 1 + 0.15 * w], sat: 1 - 0.3 * w, flash: 0.9 * smooth(105.1, 105.6, t) };
    } },

  // ================= CHAPTER IV — THREE NIGHTS EARLIER (flashback)
  { t0: 105.6, t1: 114.0, set: 'storm', name: 'IV · Unfamiliar waters',
    run(W, t, k, cam) {
      const { c } = storm(W, t, { atmo: ATMO.dusk, wind: 0.08, sway: 0.4, lanterns: 0.5 });
      const a = lerp(2.6, 2.2, k);
      const p = V(c.x + Math.cos(a) * 75, lerp(24, 18, ease(k)), c.z + Math.sin(a) * 75);
      camLook(cam, p, V(c.x, 6, c.z), 34);
      return { ...FLASH, focus: 75, aperture: 0.3, tilt: 0.4, bloom: 0.6, flash: 0.9 * (1 - smooth(105.6, 106.4, t)) };
    } },
  { t0: 114.0, t1: 121.6, set: 'storm', name: 'IV · The captain and his crew',
    run(W, t, k, cam) {
      const { S, sh } = storm(W, t, { atmo: { ...ATMO.dusk, lightIntensity: 1.0, sunColor: [1.2, 0.5, 0.22] }, wind: 0.08, sway: 0.4, lanterns: 0.8 });
      const C = S.crew, dY = sh.deckY;
      onShip(sh, C[0], -2.5, dY, 2.4, 2.6); C[0].pose({ ...SIT, armL: [-1.0 + 0.3 * Math.sin(t * 2), 0.3], armR: [-1.0 - 0.3 * Math.sin(t * 2), 0.3], pitch: 0.4, lean: 0.3 });
      onShip(sh, C[1], lerp(-1, 1.2, (t - 114) / 7.6), dY, 1.1, Math.PI / 2); C[1].walk(t * 2.5, 0.4, { armL: [-0.8, 0], armR: [-0.8, 0], lean: 0.3, pitch: 0.3 });
      onShip(sh, C[3], 4.2, dY, 2.6, 2.8); C[3].pose({ ...SIT, armL: [-0.4, 0.3], armR: [-0.6, 0.2], yaw: Math.sin(t * 0.5) * 0.4 });
      onShip(sh, C[4], 6.4, dY, 3.0, 0.2); C[4].pose({ lean: 0.1, armL: [-0.5, 0.3], armR: [-0.5, 0.3], yaw: 0.3 });
      onShip(sh, C[5], 1.0, dY, 1.2, -2.0); C[5].pose({ armL: [-0.7, -0.6], armR: [-0.7, -0.6], yaw: Math.sin(t * 0.7) * 0.3 });
      const cp = S.captain; onShip(sh, cp, 11.4, dY + 1.0, 0, Math.PI / 2); cp.pose({ armL: [0.35, -0.2], armR: [0.35, -0.2], pitch: -0.05, yaw: Math.sin(t * 0.3) * 0.2 });
      const p = SL(sh, lerp(-6.5, 1.5, ease(k)), dY + 2.3, -2.9).add(shake(t, 0.02));
      camLook(cam, p, SL(sh, 11.4, dY + 2.4, 0), 44);
      return { ...FLASH, focus: lerp(17, 11, k), aperture: 0.6, bloom: 0.7 };
    } },
  { t0: 121.6, t1: 126.2, set: 'storm', name: 'IV · A sailor notices something',
    run(W, t, k, cam) {
      const { S, sh } = storm(W, t, { atmo: ATMO.moonCalm, wind: 0.08, sway: 0.4, lanterns: 0.9 });
      const sp = S.crew[2];
      onShip(sh, sp, 3.0, sh.deckY, 3.1, 0.1);
      const lookDown = smooth(0.15, 0.45, k);
      sp.pose({ lean: 0.4 * lookDown, pitch: 0.6 * lookDown, armL: [-0.9, 0.2], armR: [-0.9, 0.2], yaw: lerp(-0.8, 0.1, smooth(0, 0.3, k)) });
      glowAt(S, 0, sh, lerp(-10, 9, k), 7.0, 3.0, 0.85 * smooth(0.2, 0.5, k));
      const p = SL(sh, 1.0, sh.deckY + 3.3, 0.4).add(shake(t, 0.015));
      camLook(cam, p, SL(sh, 4.2, -1.5, 8.5), 48);
      return { ...FLASH, focus: 3.5, aperture: 0.9, bloom: 1.0, thresh: 0.7 };
    } },
  { t0: 126.2, t1: 129.6, set: 'storm', name: 'IV · Blue lights beneath the ocean',
    run(W, t, k, cam) {
      const { S, sh } = storm(W, t, { atmo: ATMO.moonCalm, wind: 0.08, sway: 0.4, lanterns: 0.9 });
      [[-8, 9], [2, 12], [10, 8], [-2, 16], [14, 13]].forEach(([x, z], i) => glowAt(S, i, sh, x + Math.sin(t * 0.6 + i) * 2, z, 2.2 + (i % 2), 0.9 * Math.max(0, Math.sin(t * 0.9 + i * 1.3))));
      const p = SL(sh, lerp(-2, 1, k), 20, 13);
      camLook(cam, p, SL(sh, 2, -1, 11), 48);
      return { ...FLASH, focus: 20, aperture: 0.4, bloom: 1.1, thresh: 0.6 };
    } },
  { t0: 129.6, t1: 137.0, set: 'storm', name: 'IV · They returned farther ahead',
    run(W, t, k, cam) {
      const { S, sh } = storm(W, t, { atmo: ATMO.moonCalm, wind: 0.08, sway: 0.4, lanterns: 0.9 });
      [[45, -4], [60, 5], [75, -2]].forEach(([x, z], i) => glowAt(S, i, sh, x, z, 5, 1.1 * smooth(0.05 + i * 0.08, 0.3 + i * 0.08, k)));
      const cp = S.captain; onShip(sh, cp, 11.4, sh.deckY + 1.0, 0.3, Math.PI / 2);
      const point = smooth(0.1, 0.3, k), turn = smooth(0.45, 0.6, k);
      cp.pose({ armR: [-1.6 * point * (1 - turn) - 0.3 * turn, 0.1 + 0.9 * turn], armL: [0.2 - 1.2 * turn, 0.2], yaw: lerp(0, -1.3, turn), mouth: turn * (0.55 + 0.45 * Math.sin(t * 8)), lean: -0.05 });
      const p = SL(sh, lerp(7.6, 7.2, k), sh.deckY + 2.9, -1.6).add(shake(t, 0.015));
      camLook(cam, p, SL(sh, 40, 1, 2), 40);
      return { ...FLASH, focus: lerp(4.2, 40, smooth(0.0, 0.2, k) * (1 - turn)), aperture: 0.9, bloom: 1.0, thresh: 0.7 };
    } },

  // ================= CHAPTER V — THE NIGHT EVERYTHING CHANGED
  { t0: 137.0, t1: 139.4, set: 'storm', name: 'V · Clouds cover the moon',
    run(W, t, k, cam) {
      const { S, sh } = storm(W, t, { atmo: { ...ATMO.moonCalm, cloudCover: lerp(0.3, 0.95, k), sunDir: [0.3, 0.5, -0.8] }, wind: 0.1, sway: 0.4, lanterns: 0.9 });
      const dir = S.U.uSunDir.value.clone();
      const sp = sh.group.position;
      const p = sp.clone().addScaledVector(dir, -45).setY(3.2);
      camLook(cam, p, p.clone().addScaledVector(dir, 100).add(V(0, -20, 0)), 46);
      return { ...FLASH, focus: 60, aperture: 0.2, bloom: 1.0 };
    } },
  { t0: 139.4, t1: 144.0, set: 'storm', name: 'V · The bell rings by itself',
    run(W, t, k, cam) {
      const { sh } = storm(W, t, { atmo: { ...ATMO.moonCalm, cloudCover: 0.95 }, wind: 0.15, sway: 0.6, lanterns: 0.9 });
      const amp = 0.65 * smooth(139.5, 141, t), w = 2 * Math.PI * 0.9;
      sh.bellPivot.rotation.z = amp * Math.sin(w * (t - 139.5));
      sh.clapperPivot.rotation.z = amp * 1.5 * Math.sin(w * (t - 139.5) - 0.9);
      const b = SL(sh, sh.xAt(0.72), sh.deckY + 1.4, 0);
      const p = SL(sh, sh.xAt(0.72) + 0.4, sh.deckY + 1.55, lerp(2.5, 1.9, ease(k)));
      camLook(cam, p, b, 40);
      return { ...FLASH, focus: p.distanceTo(b), aperture: 1.4, bloom: 0.8 };
    } },
  { t0: 144.0, t1: 148.6, set: 'storm', name: 'V · The crew rushes onto the deck',
    run(W, t, k, cam) {
      const { S, sh, fl } = storm(W, t, { rain: true, flashes: true, sway: 4 });
      S.crew.slice(0, 7).forEach((c, i) => {
        const a = clamp((t - 144 - i * 0.3) / 2.6);
        onShip(sh, c, lerp(4.8, -5 + i * 2.6, a * 0.4), sh.deckY + 0.3 * (1 - smooth(0, 0.2, a)), lerp(0, 3.0, a), 0);
        c.walk(t * 10 + i, a < 1 ? 1.4 : 0.2, { lean: 0.2 });
      });
      const p = SL(sh, 9.2, sh.deckY + 1.9, -2.6).add(shake(t, 0.07, 2));
      camLook(cam, p, SL(sh, 1, sh.deckY + 1.2, 1.5), 48, 0.1);
      S.updateRain(cam, t, 0.45);
      return { ...FLASH, focus: 8, aperture: 0.7, bloom: 0.8, flash: fl * 0.12 };
    } },
  { t0: 148.6, t1: 152.0, set: 'under', name: 'V · Something enormous beneath them',
    run(W, t, k, cam) {
      const U = W.under;
      U.U.uTime.value = t; U.U.uFlash.value = lightning(t);
      floatShip(U.ship, 0, 0, 0.35, t, 1.7, { roll: 1.2 }); U.ship.update(t, 1.2, 0);
      U.beast.group.position.set(lerp(55, 10, k), -15 + Math.sin(t * 0.5) * 0.5, -4);
      U.beast.group.rotation.set(0, Math.PI + 0.12, 0.04);
      U.beast.update(t, 0.6 + 0.4 * smooth(0.3, 0.9, k));
      U.beastLight.intensity = 30 * smooth(0.2, 0.9, k);
      U.shafts.forEach((s, i) => { s.material.opacity = 0.6 + 0.3 * Math.sin(t * 0.7 + i); });
      const p = V(lerp(-20, -18, k), -8.5, 34).add(shake(t, 0.08, 0.6));
      camLook(cam, p, V(0, -7, 0), 62, 0.03);
      return { ...FLASH, focus: 30, aperture: 0.2, bloom: 1.1, thresh: 0.5, exposure: 1.3 };
    } },
  { t0: 152.0, t1: 155.4, set: 'storm', name: 'V · The water glows; a wave crashes over the deck',
    run(W, t, k, cam) {
      const { S, sh, fl } = storm(W, t, { rain: true, flashes: true, sway: 6 });
      const g = SL(sh, 2, 0, 13);
      S.U.uBeast.value.set(g.x, g.z, sh.group.rotation.y, 0.8 + 0.8 * k); S.U.uBeastSize.value.set(45, 10);
      S.crash(t, 152.7, 1.5, sh.deckY);
      const hitK = smooth(152.8, 153.1, t);
      S.crew.slice(0, 3).forEach((c, i) => { onShip(sh, c, -1 + i * 2.2, sh.deckY, 2.6 - i * 0.5, 0.2); c.pose({ lean: -0.3 * hitK, armL: [-2.2 * hitK, 0.3], armR: [-2.0 * hitK, 0.3] }); });
      const hit = t > 153.0 ? Math.exp(-(t - 153.0) * 3) : 0;
      const p = SL(sh, -2.6, sh.deckY + 1.8, -2.4).add(shake(t, 0.06 + 0.25 * hit, 2.5));
      camLook(cam, p, SL(sh, 2, sh.deckY + 0.8, 5), 50, 0.08);
      S.updateRain(cam, t, 0.45);
      return { ...FLASH, focus: 5.5, aperture: 0.6, bloom: 0.8, thresh: 0.8, flash: Math.max(fl * 0.1, 0.06 * hit) };
    } },
  { t0: 155.4, t1: 158.4, set: 'storm', name: 'V · The captain shouts his orders',
    run(W, t, k, cam) {
      const { S, sh, fl } = storm(W, t, { rain: true, flashes: true, sway: 5 });
      const cp = S.captain, qx = sh.xAt(0.12) + 1.6, qy = sh.deckY + 2.72;
      onShip(sh, cp, qx, qy, 0.8, Math.PI / 2 - 0.5);
      cp.pose({ armR: [-1.4 + 0.5 * Math.sin(t * 3), 0.6 + 0.3 * Math.sin(t * 3)], armL: [-0.4, 0.3], mouth: 0.55 + 0.45 * Math.abs(Math.sin(t * 6)), yaw: 0.3 * Math.sin(t * 1.5), lean: 0.12 });
      const head = SL(sh, qx, qy + 1.75, 0.8);
      const p = SL(sh, qx + 2.2, qy + 1.7, 2.4).add(shake(t, 0.05, 2));
      camLook(cam, p, head, 34, -0.06);
      S.updateRain(cam, t, 0.45);
      return { ...FLASH, focus: p.distanceTo(head), aperture: 1.2, bloom: 0.7, flash: fl * 0.15 };
    } },
  { t0: 158.4, t1: 163.2, set: 'storm', name: 'V · The crew refuses to move',
    run(W, t, k, cam) {
      const { S, sh, fl } = storm(W, t, { rain: true, flashes: true, sway: 3 });
      S.crew.slice(0, 6).forEach((c, i) => { onShip(sh, c, 5.5 + (i % 3) * 1.3, sh.deckY + (i % 3 === 2 ? 1.0 : 0), -2.2 + i * 0.9, Math.PI / 2 + (i - 2.5) * 0.06); c.pose({ pitch: -0.1, armL: [0.05, 0.1], armR: [0.05, 0.1] }); c.lookEyes(0, 0.3); });
      S.blueLight.position.copy(SL(sh, 22, 2, 0)); S.blueLight.intensity = 60 * smooth(158.4, 160, t);
      const p = SL(sh, lerp(11.6, 11.0, k), sh.deckY + 2.2, 0.3).add(shake(t, 0.03));
      camLook(cam, p, SL(sh, 6, sh.deckY + 1.7, 0), 42);
      S.updateRain(cam, t, 0.45);
      return { ...FLASH, focus: 5.2, aperture: 1.0, bloom: 0.9, flash: fl * 0.1 };
    } },
  { t0: 163.2, t1: 171.0, set: 'storm', name: 'V · Something beyond the bow',
    run(W, t, k, cam) {
      const { S, sh, fl } = storm(W, t, { atmo: { ...ATMO.storm, fogDensity: 0.011 }, rain: true, flashes: true, sway: 2 });
      S.crew.slice(0, 4).forEach((c, i) => { onShip(sh, c, 6 + (i % 2) * 1.4, sh.deckY, -1.8 + i * 1.2, Math.PI / 2); c.pose(); });
      const B = S.beast; B.group.visible = true;
      const rise = ease(smooth(163.5, 167.8, t));
      B.group.position.copy(SL(sh, 68, lerp(-45, -4, rise), 4)); B.group.scale.setScalar(1.25);
      B.group.quaternion.copy(sh.group.quaternion); B.group.rotateY(Math.PI); B.group.rotateZ(-1.1);
      B.update(t, 0.4 + 0.6 * rise);
      S.U.uBeast.value.set(B.group.position.x, B.group.position.z, sh.group.rotation.y, 1.0 * rise); S.U.uBeastSize.value.set(30, 14);
      const p = SL(sh, 3.4, sh.deckY + 2.1, 2.7).add(shake(t, 0.03));
      camLook(cam, p, SL(sh, 68, 16 * rise + 5, 0), 44);
      S.updateRain(cam, t, 0.45);
      return { ...FLASH, focus: 60, aperture: 0.3, bloom: 1.0, thresh: 0.6, flash: fl * 0.08, fade: t > 168.1 ? 1 : 0 };
    } },

  // ================= CHAPTER VI — THE INVESTIGATION
  { t0: 171.0, t1: 177.4, set: 'harbor', name: 'VI · Investigators search the vessel',
    run(W, t, k, cam) {
      const H = harbor(W, t, ATMO.morning); berth(H, t);
      const S = H.ship, dx = S.castleDoorX;
      const ins = H.inspector; onShip(S, ins, dx + 2.4, S.deckY, 0.6, -Math.PI / 2);
      const crouch = smooth(0.35, 0.65, k);
      ins.pose({ lean: 0.55 * crouch, pitch: 0.4 * crouch, bob: -0.25 * crouch, legL: -0.6 * crouch, legR: -0.2 * crouch, armR: [-0.7 * crouch, 0.1] });
      [1, 2].forEach((gi, j) => { const g = H.guards[gi]; onShip(S, g, dx + 4.4 + j * 1.3, S.deckY, -1.2 + j * 2.4, -Math.PI / 2 + (j ? 0.4 : -0.3)); g.pose({ armR: [-0.4, 0.15], pitch: 0.2, yaw: Math.sin(t * 0.8 + j) * 0.3 }); });
      H.guardLantern.set(0.5);
      const g0 = H.guards[0]; onShip(S, g0, S.xAt(0.66) + 0.5, S.deckY, 1.6, -0.6); g0.pose({ lean: 0.6, pitch: 0.6, armL: [-1.2, 0.2], armR: [-1.2, 0.2] });
      const p = SL(S, dx + lerp(10.5, 9.0, ease(k)), S.deckY + 1.7, 3.2).add(shake(t, 0.02));
      camLook(cam, p, SL(S, dx + 2.4, S.deckY + 0.9, 0), 40);
      H.aimSun(SL(S, 0, 0, 0), 120);
      return { focus: 7.5, aperture: 0.9, bloom: 0.4, fade: 1 - smooth(171, 172, t), sat: 0.9 };
    } },
  { t0: 177.4, t1: 181.6, set: 'interior', name: 'VI · Footprints cover the floor',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.6 }); I.doorPivot.rotation.y = 1.75;
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1);
      const z = lerp(0.6, -1.9, ease(k));
      g.group.position.set(0.55, 0, z + 1.1); g.group.rotation.y = Math.PI; g.walk(t * 5, 0.5, { armR: [-0.7, 0.2], pitch: 0.3 });
      const p = V(lerp(-0.35, -0.2, k), 0.42, z).add(shake(t, 0.006));
      camLook(cam, p, V(0.05, 0.0, z - 1.6), 44);
      return { focus: 1.4, aperture: 2.4, bloom: 0.6, exposure: 1.15, vignette: 0.6 };
    } },
  { t0: 181.6, t1: 186.6, set: 'interior', name: 'VI · They stop in the middle of the room',
    run(W, t, k, cam) {
      const I = interior(W, t, { windowK: 0.6 }); I.doorPivot.rotation.y = 1.75;
      const g = I.guard; g.group.visible = true; I.guardLantern.set(1.1);
      const crouch = smooth(0.2, 0.5, k);
      g.group.position.set(1.15, 0, -3.1); g.group.rotation.y = -2.0;
      g.pose({ armR: [-0.9 - 0.3 * crouch, 0.3], armL: [-0.8 * crouch, 0.2], pitch: 0.4 + 0.3 * crouch, lean: 0.55 * crouch, bob: -0.3 * crouch, legL: -0.7 * crouch, legR: -0.2 * crouch });
      const e = ease(k);
      const p = V(lerp(1.7, 2.5, e), lerp(1.3, 2.4, e), lerp(-0.7, -0.9, e));
      camLook(cam, p, V(0.2, 0, lerp(-2.2, -2.6, e)), 56);
      return { focus: p.distanceTo(V(0.3, 0, -2.6)), aperture: 0.8, bloom: 0.6, exposure: 1.15, vignette: 0.6 };
    } },
  { t0: 186.6, t1: 194.4, set: 'harbor', name: 'VI · Removed from service',
    run(W, t, k, cam) {
      const H = harbor(W, t, { ...ATMO.dawnBlue, sunDir: [0.8, 0.05, -0.4], sunColor: [0.9, 0.45, 0.3], fog: [0.2, 0.2, 0.25], horizon: [0.42, 0.3, 0.3] });
      berth(H, t); H.ship.sails.forEach((s) => (s.mesh.visible = false)); H.ship.lanterns.forEach((l) => l.set(0));
      const g = H.guards[1]; g.group.visible = true; H.guardLantern.set(1);
      g.group.position.set(lerp(-6, 4, k), 1.8, -1.2); g.group.rotation.y = Math.PI / 2; g.walk(t * 4.5, 0.6, { armR: [-0.5, 0.15] });
      const p = V(lerp(16, 13, ease(k)), 6.5, 9);
      camLook(cam, p, V(-6, 5, -10), 40);
      H.aimSun(V(-4, 0, -12), 120);
      return { focus: 25, aperture: 0.4, tilt: 0.4, bloom: 0.6, sat: 0.75, vignette: 0.6 };
    } },
  { t0: 194.4, t1: 201.0, set: 'interior', name: 'VI · The journal disappears',
    run(W, t, k, cam) {
      const out = smooth(196.6, 197.0, t), back = smooth(198.6, 199.6, t);
      const I = interior(W, t, { windowK: 0.25 * back, candles: 1 - out });
      I.doorPivot.rotation.y = 1.75; I.turnPage(1);
      I.journal.visible = t < 198.0; I.letter.visible = t < 198.0;
      const j = V(0.05, 0.86, -5.35);
      const p = V(0.25, lerp(1.5, 1.38, k), lerp(-4.3, -4.5, k));
      camLook(cam, p, j, 42);
      return { focus: p.distanceTo(j), aperture: 1.2, bloom: 0.8, exposure: 1.2 - 0.6 * out * (1 - back), vignette: 0.7 };
    } },

  // ================= CHAPTER VII — THE FINAL LEGEND
  { t0: 201.0, t1: 209.4, set: 'fog', name: 'VII · An old fisherman, alone',
    run(W, t, k, cam) {
      fog(W, t);
      const p = V(lerp(-16, -12.5, k), 2.4, lerp(11.5, 9.5, k)).add(shake(t, 0.03));
      camLook(cam, p, V(0, 1.1, 0), 36);
      return { focus: p.length(), aperture: 0.5, bloom: 0.8, vignette: 0.6, fade: 1 - smooth(201, 202, t) };
    } },
  { t0: 209.4, t1: 216.4, set: 'fog', name: 'VII · A ship appears through the fog',
    run(W, t, k, cam) {
      const F = fog(W, t);
      const turn = smooth(0.35, 0.8, k);
      F.fisher.pose({ ...SIT, yaw: lerp(0, -0.75, turn), pitch: -0.08, armR: [-0.6, 0.1], armL: [-0.5, 0.1], lean: 0.05, twist: -0.3 * turn });
      const gx = lerp(72, 63, k), gz = lerp(-50, -43, k);
      floatShip(F.ghost, gx, gz, 2.4, t, F.U.uAmp.value, { roll: 0.4 }); F.ghost.update(t, 0.25, 0.2);
      F.ghost.group.visible = true;
      F.scene.fog.density = F.U.uFogDensity.value = lerp(0.022, 0.0165, smooth(0, 0.6, k));
      F.U.uGlow.value[1].set(gx, gz, 14, 0.45 * smooth(0.3, 1, k));
      const p = F.boat.group.localToWorld(V(-2.6, 1.7, -0.9)).add(shake(t, 0.02));
      camLook(cam, p, V(gx, 9, gz), 36);
      return { focus: 70, aperture: 0.6, bloom: 0.8, vignette: 0.65 };
    } },
  { t0: 216.4, t1: 222.4, set: 'fog', name: 'VII · Blue light beneath his boat',
    run(W, t, k, cam) {
      const F = fog(W, t);
      F.fisher.pose({ ...SIT, lean: 0.45 * smooth(0.2, 0.6, k), pitch: 0.5 * smooth(0.2, 0.6, k), yaw: -0.2, armR: [-0.5, 0.1], armL: [-0.3, 0.3] });
      const bp = F.boat.group.position, g = smooth(0.05, 0.95, k);
      F.U.uGlow.value[0].set(bp.x + 0.5, bp.z + 1.2, lerp(1.0, 3.0, g), lerp(0.02, 0.13, g));
      F.U.uGlow.value[1].set(bp.x + 5, bp.z + 3, lerp(2, 5, g), 0.05 * g);
      F.boat.lantern.set(1 - 0.6 * smooth(0.7, 1, k) * (0.5 + 0.5 * Math.sin(t * 40)));
      const p = V(bp.x - 1.5 + 2 * k, lerp(13, 10.5, ease(k)), bp.z + 4.5);
      camLook(cam, p, V(bp.x + 0.3, 0, bp.z + 0.4), 42, 0.1);
      return { focus: p.distanceTo(bp), aperture: 0.6, bloom: 0.5, thresh: 1.0, exposure: 0.85, vignette: 0.7 };
    } },
  { t0: 222.4, t1: 230.4, set: 'fog', name: 'VII · The ship disappears into the fog',
    run(W, t, k, cam) {
      const F = fog(W, t);
      F.fisher.pose({ ...SIT, yaw: -0.75, twist: -0.3, pitch: -0.05, armR: [-0.6, 0.1], armL: [-0.5, 0.1] });
      const gx = lerp(60, 78, k), gz = lerp(-41, -55, k);
      floatShip(F.ghost, gx, gz, 2.5, t, F.U.uAmp.value, { roll: 0.4 }); F.ghost.update(t, 0.25, 0.2);
      F.ghost.group.visible = true;
      F.scene.fog.density = F.U.uFogDensity.value = lerp(0.0165, 0.034, smooth(0.15, 0.85, k));
      F.U.uGlow.value[1].set(gx, gz, 14, 0.45 * (1 - smooth(0.3, 0.8, k)));
      const p = F.boat.group.localToWorld(V(-3.4, 1.4, 1.6)).add(shake(t, 0.015));
      camLook(cam, p, V(gx * 0.6, 6, gz * 0.6), 40);
      return { focus: 8, aperture: 0.7, bloom: 0.8, vignette: 0.65 };
    } },
  { t0: 230.4, t1: 236.4, set: 'fog', name: 'VII · Some legends were never meant to be solved',
    run(W, t, k, cam) {
      const F = fog(W, t);
      F.U.uGlow.value[0].set(8, 6, 4, 0.06 * Math.sin(Math.PI * k));
      const p = V(lerp(2, 6, k), lerp(9, 3.5, ease(k)), lerp(14, 10, k));
      camLook(cam, p, V(8, 0, 6), 44);
      return { focus: p.distanceTo(V(8, 0, 6)), aperture: 0.5, bloom: 0.5, exposure: 0.7, vignette: 0.8, fade: smooth(235.2, 236.4, t) };
    } },
  { t0: 236.4, t1: DURATION, set: 'fog', name: 'LOST LEGENDS — end card',
    run(W, t, k, cam) {
      fog(W, t);
      camLook(cam, V(-30, 3, 30), V(40, 2, -40), 40);
      return { exposure: 0.35, vignette: 0.8, fade: 0.6 * (1 - smooth(236.4, 237.6, t)) + smooth(242.6, 243.7, t) * 0.4 + 0.6 * smooth(242.6, 243.7, t) };
    } },
];

// ------------------------------------------------------------------ titles
const GOLD = '#d6b46a', PALE = '#e9e1cf';
const CHAPTERS = [
  [0.8, 'CHAPTER I', 'THE SHIP THAT SHOULD NOT EXIST'],
  [33.3, 'CHAPTER II', 'THE ARRIVAL'],
  [68.6, 'CHAPTER III', "THE CAPTAIN'S CABIN"],
  [106.4, 'CHAPTER IV', 'THREE NIGHTS EARLIER'],
  [137.2, 'CHAPTER V', 'THE NIGHT EVERYTHING CHANGED'],
  [171.6, 'CHAPTER VI', 'THE INVESTIGATION'],
  [201.4, 'CHAPTER VII', 'THE FINAL LEGEND'],
];
export function overlay(t) {
  const lines = [];
  for (const [t0, a, b] of CHAPTERS) {
    const al = smooth(t0, t0 + 0.8, t) * (1 - smooth(t0 + 3.4, t0 + 4.2, t));
    if (al > 0) {
      lines.push({ text: a, font: '17px "FellSC", serif', x: 0.07, y: 0.77, align: 'left', alpha: al * 0.85, color: GOLD, spacing: '5px' });
      lines.push({ text: b, font: '30px "FellSC", serif', x: 0.07, y: 0.82, align: 'left', alpha: al, color: PALE, spacing: '3px' });
    }
  }
  const cap = smooth(37.0, 37.8, t) * (1 - smooth(41.6, 42.4, t));
  if (cap > 0) lines.push({ text: 'The Caribbean  ·  1718', font: 'italic 24px "Fell", serif', x: 0.93, y: 0.82, align: 'right', alpha: cap, color: PALE });
  const ti = smooth(27.0, 28.4, t) * (1 - smooth(32.0, 32.9, t));
  if (ti > 0) {
    lines.push({ text: 'LOST LEGENDS', font: '84px "FellSC", serif', y: 0.44, alpha: ti, color: GOLD, spacing: '14px' });
    lines.push({ text: 'THE SHIP THAT RETURNED WITHOUT ITS CREW', font: '26px "FellSC", serif', y: 0.56, alpha: ti * smooth(27.8, 29.0, t), color: PALE, spacing: '5px' });
  }
  const en = smooth(237.0, 238.4, t) * (1 - smooth(242.4, 243.5, t));
  if (en > 0) {
    lines.push({ text: 'LOST LEGENDS', font: '84px "FellSC", serif', y: 0.44, alpha: en, color: GOLD, spacing: '14px' });
    lines.push({ text: 'SOME SECRETS SHOULD REMAIN BURIED.', font: '28px "FellSC", serif', y: 0.56, alpha: en * smooth(238.4, 239.6, t), color: PALE, spacing: '5px' });
  }
  return lines;
}
