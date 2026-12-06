// (set test harness; replaced by the edit)
import * as THREE from 'three';
import { buildWorld as BW, fitShadow, CABIN, BERTH } from './sets.js';
import { DECK, QDECK, QX, MAINX, TOPY, HATCHX } from './ship.js';
export const NEAR = { sea: 0.05, inside: 0.02 };
export async function buildWorld() { return BW(); }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DAY = { zenith: [0.07, 0.25, 0.66], horizon: [0.62, 0.8, 0.94], fog: [0.62, 0.78, 0.9], fogDensity: 0.0011,
  sunDir: [0.45, 0.62, 0.55], sunColor: [2.6, 2.4, 2.1], sunSize: 1.2, cloud: [1.05, 1.05, 1.08], cloudCover: 0.22, horizonFog: 0.1,
  amp: 0.08, light: [1.3, 1.2, 1.04], lightIntensity: 3.3, sky: [0.5, 0.68, 0.98], ground: [0.58, 0.52, 0.4], hemi: 1.15, deep: [0.0, 0.07, 0.11], sss: [0.03, 0.24, 0.24] };
function sea(W, t, cam, pos, look, fov = 40) {
  const S = W.sea; S.atmosphere(DAY); S.U.uTime.value = t; S.U.uIsleK.value = 1; S.follow(0, 0);
  S.U.uHull.value[0].set(0, 0, 0, 1);
  S.ship.update(t, { flag: 1 });
  S.merchant.group.position.set(60, -0.4, -40);
  const P = S.P; const ids = Object.keys(P);
  ids.forEach((id, i) => { const p = P[id]; p.group.visible = true; p.group.position.set(-6 + i * 1.4, DECK, 1.2 * (i % 2 ? 1 : -1)); p.group.rotation.y = Math.PI / 2; p.pose({}); });
  fitShadow(S, V(0, 2, 0), 16);
  cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix();
  return { exposure: 1.0 };
}
function inside(W, t, cam, pos, look, fov = 50, cab = false) {
  const I = W.inside; I.update(t);
  I.lanterns.forEach((l) => l.set(1)); I.shaft.intensity = 40; I.shaftGlow.material.opacity = 0.06; I.winSun.intensity = cab ? 3 : 0; I.cabFill.intensity = cab ? 1.5 : 0; I.hemiB.intensity = 0.4;
  const P = I.P; P.boy.group.visible = true; P.boy.group.position.set(cab ? CABIN.x : 2.4, 0, 0.9); P.boy.pose({});
  P.tom.group.visible = true; P.tom.group.position.set(cab ? CABIN.x + 0.6 : 3.2, 0, 0.9); P.tom.pose({});
  cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix();
  return { exposure: 1.0 };
}
export const SHOTS = [
  { t0: 0, t1: 1, set: 'sea', name: 'ext 3/4', run: (W, t, k, c) => sea(W, t, c, V(34, 14, 30), V(0, 6, 0), 45) },
  { t0: 1, t1: 2, set: 'sea', name: 'overhead', run: (W, t, k, c) => sea(W, t, c, V(-2, 26, 6), V(0, 2, 0), 50) },
  { t0: 2, t1: 3, set: 'sea', name: 'deck aft', run: (W, t, k, c) => sea(W, t, c, V(9, 3.7, 2.5), V(-6, 2.8, 0), 50) },
  { t0: 3, t1: 4, set: 'sea', name: 'deck fwd', run: (W, t, k, c) => sea(W, t, c, V(-8.2, 5.2, -2), V(6, 3, 1), 50) },
  { t0: 4, t1: 5, set: 'sea', name: 'from top', run: (W, t, k, c) => sea(W, t, c, V(MAINX - 0.6, TOPY + 1.4, 1.6), V(-2, 2, 6), 60) },
  { t0: 5, t1: 6, set: 'sea', name: 'low side', run: (W, t, k, c) => sea(W, t, c, V(6, 1.0, 16), V(0, 4, 0), 50) },
  { t0: 6, t1: 7, set: 'inside', name: 'berth', run: (W, t, k, c) => inside(W, t, c, V(-4, 1.4, 1.2), V(4, 1.0, -0.4), 60) },
  { t0: 7, t1: 8, set: 'inside', name: 'cabin', run: (W, t, k, c) => inside(W, t, c, V(CABIN.x + 1.9, 1.6, 1.8), V(CABIN.x - 1.5, 1.0, -0.3), 60, true) },
];
export const DURATION = 8;
export function overlay() { return []; }
