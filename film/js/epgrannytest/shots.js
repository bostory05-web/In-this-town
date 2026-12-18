// Model check for the Granny Short: a turnaround of Granny in her chair, then a look at each set.
import * as THREE from 'three';
import { makeGranny } from '../epgranny/granny.js';
import { makeChair, makeKnitting, makeYarn, makeTea, makeUmbrella, makeCane } from '../epgranny/props.js';
import { buildCrater, buildOutside, buildSky, buildBeach } from '../epgranny/sets.js';
import { INK } from '../epgranny/toon3d.js';

export const DURATION = 20;
export const NEAR = { studio: 0.05, crater: 0.05, outside: 1, sky: 0.1, beach: 0.05 };
let G, C, K, Y, T;
export async function buildWorld() {
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x9fd4ff);
  studio.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.2));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.5); sun.position.set(3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 }); studio.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshToonMaterial({ color: 0xc8e6b0 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; studio.add(floor);
  G = makeGranny(); C = makeChair(); K = makeKnitting(); Y = makeYarn(); T = makeTea();
  C.seat.add(G.root); studio.add(C.group);
  G.root.add(K.needles[0], K.needles[1]); G.root.add(K.scarf);
  Y.position.set(0.45, 0.1, 0.35); studio.add(Y);
  const U = makeUmbrella(); U.group.position.set(-0.9, 0, 0.3); studio.add(U.group);
  const cane = makeCane(); cane.position.set(0.9, 0.95, 0); studio.add(cane);
  T.group.position.set(0.7, 0.6, 0.5); studio.add(T.group);
  return { studio: { scene: studio }, crater: buildCrater(), outside: buildOutside(), sky: buildSky(), beach: buildBeach() };
}
function knit(t) {
  const a = Math.sin(t * 8) * 0.03;
  G.pose({ hand: { [-1]: [-0.1, 0.2 + a, 0.33], [1]: [0.1, 0.2 - a, 0.33] }, head: [0.15, 0, 0] });
  const hl = G.arms[-1].hand.position, hr = G.arms[1].hand.position;
  K.needles[0].position.copy(hl); K.needles[0].rotation.set(-0.5, 0, -0.9);
  K.needles[1].position.copy(hr); K.needles[1].rotation.set(-0.5, 0, 0.9);
  K.scarf.position.set(0, (hl.y + hr.y) / 2 + 0.04, (hl.z + hr.z) / 2 + 0.03); K.setLength(0.3);
}
const turn = (a, d = 2.6, y = 0.9) => (w, t, k, cam) => {
  INK.uRes.value.set(1080, 1920); INK.uPx.value = +(new URLSearchParams(location.search).get('px') || 4.5);
  const ang = a + k * 0.3; cam.position.set(Math.sin(ang) * d, y, Math.cos(ang) * d); cam.lookAt(0, 0.75, 0);
  knit(t); G.setFace(['calm', 'angry', 'shock', 'happy', 'sip', 'smug'][Math.floor(t) % 6]);
  return { bars: 0, sat: 1.15, contrast: 1.05, vignette: 0.1, grain: 0.01, bloom: 0.2 };
};
export const SHOTS = [
  { t0: 0, t1: 1, name: 'front', set: 'studio', run: turn(0) },
  { t0: 1, t1: 2, name: 'three-q', set: 'studio', run: turn(0.7) },
  { t0: 2, t1: 3, name: 'side', set: 'studio', run: turn(1.57) },
  { t0: 3, t1: 4, name: 'back', set: 'studio', run: turn(3.14) },
  { t0: 4, t1: 5, name: 'face', set: 'studio', run: (w, t, k, cam) => { turn(0)(w, t, k, cam); cam.position.set(0.1, 1.45, 1.1); cam.lookAt(0, 1.38, 0); return { bars: 0, sat: 1.15, vignette: 0.1, grain: 0.01 }; } },
  { t0: 5, t1: 6, name: 'face-angry', set: 'studio', run: (w, t, k, cam) => { turn(0)(w, t, k, cam); cam.position.set(-0.3, 1.4, 1.0); cam.lookAt(0, 1.38, 0); return { bars: 0, sat: 1.15, vignette: 0.1, grain: 0.01 }; } },
  { t0: 6, t1: 8, name: 'crater', set: 'crater', run: (w, t, k, cam) => { w.crater.tick(t, 0.2); w.crater.scene.add(C.group); C.group.position.set(0, 0.42, 0); knit(t); cam.position.set(1.5, 1.6, 4.2); cam.lookAt(0, 0.9, 0); return { bars: 0, sat: 1.1, vignette: 0.2, grain: 0.01, bloom: 0.4 }; } },
  { t0: 8, t1: 9, name: 'crater-up', set: 'crater', run: (w, t, k, cam) => { w.crater.tick(t, 0.2); w.crater.scene.add(C.group); C.group.position.set(0, 0.42, 0); cam.position.set(0, 1.2, 9); cam.lookAt(0, 6, 0); return { bars: 0, sat: 1.1, vignette: 0.2, grain: 0.01, bloom: 0.4 }; } },
  { t0: 9, t1: 11, name: 'outside', set: 'outside', run: (w, t, k, cam) => { w.outside.tick(t, t > 10 ? (t - 10) * 2 : -1); cam.position.set(0, 30, 260); cam.lookAt(0, 40, 0); return { bars: 0, sat: 1.1, vignette: 0.15, grain: 0.01, bloom: 0.3 }; } },
  { t0: 11, t1: 12, name: 'sky', set: 'sky', run: (w, t, k, cam) => { w.sky.tick(t); w.sky.scene.add(C.group); C.group.position.set(0, 0, 0); knit(t); w.sky.gull.group.position.set(0.9, 1.4, 0.4); cam.position.set(0.5, 1.2, 3.4); cam.lookAt(0, 0.8, 0); return { bars: 0, sat: 1.1, vignette: 0.15, grain: 0.01 }; } },
  { t0: 12, t1: 13, name: 'beach', set: 'beach', run: (w, t, k, cam) => { w.beach.tick(t, 0.3, [0, 0, 0]); w.beach.scene.add(C.group); C.group.position.set(0, 0, 0); knit(t); cam.position.set(-0.8, 1.1, 3.6); cam.lookAt(0, 0.9, 0); return { bars: 0, sat: 1.1, vignette: 0.15, grain: 0.01 }; } },
  { t0: 13, t1: 20, name: 'end', set: 'studio', run: turn(0) },
];
export function overlay() { return []; }
