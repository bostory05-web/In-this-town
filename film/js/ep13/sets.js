// Ep13 SPEED ABOARD sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean), plus the harbour for the first and last scenes: a wooden
// pier along the Kestrel's starboard side (world z 5.6 .. 9.0, a 1.3 m gap of water to her hull, its top at world y 1.0)
// and the town behind it (a flat toon backdrop). The fog, the rocks and the cliffs are cards (shots.js).
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';
import { std } from '../builders.js';
import { woodTexture } from '../textures.js';
import { propCard } from '../toonprops.js';
import { town } from './draw.js';

export const PIER = { z0: 5.6, z1: 9.0, top: 1.0, x0: -22, x1: 20 };

export function buildSpeedSea() {
  const S = buildSea();
  const pier = new THREE.Group(); pier.visible = false; S.scene.add(pier);
  const tex = woodTexture({ seed: 77, base: [128, 96, 64], planks: 12, vertical: true }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 1);
  const L = PIER.x1 - PIER.x0, Wd = PIER.z1 - PIER.z0, cx = (PIER.x0 + PIER.x1) / 2, cz = (PIER.z0 + PIER.z1) / 2;
  const top = new THREE.Mesh(new THREE.BoxGeometry(L, 0.22, Wd), std({ map: tex, color: 0xd8c0a0, roughness: 0.95 }));
  top.position.set(cx, PIER.top - 0.11, cz); top.castShadow = top.receiveShadow = true; pier.add(top);
  const postM = std({ color: 0x5a4230, roughness: 1 });
  for (let x = PIER.x0 + 1; x < PIER.x1; x += 3) for (const z of [PIER.z0 + 0.12, PIER.z1 - 0.12]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 10), postM); p.position.set(x, PIER.top - 2.0, z); p.castShadow = true; pier.add(p);
  }
  // bollards on the edge by the ship, a rope from one to the Kestrel's side
  for (const x of [-9, 6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 12), std({ color: 0x2c2c30, roughness: 0.6 })); b.position.set(x, PIER.top + 0.25, PIER.z0 + 0.35); b.castShadow = true; pier.add(b); }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 0.9), std({ map: woodTexture({ seed: 12, base: [150, 110, 70], planks: 4 }), roughness: 0.9 }));
  crate.position.set(12, PIER.top + 0.4, PIER.z1 - 0.8); crate.castShadow = true; pier.add(crate);
  const crate2 = crate.clone(); crate2.position.set(-14, PIER.top + 0.4, PIER.z1 - 0.7); crate2.rotation.y = 0.4; pier.add(crate2);
  // the quay behind the pier and the town on its hill
  const quay = new THREE.Mesh(new THREE.BoxGeometry(160, 1.6, 40), std({ color: 0x9a8c78, roughness: 1 }));
  quay.position.set(0, 0.2, 9.0 + 6 + 20); quay.receiveShadow = true; pier.add(quay);
  const backdrop = propCard(90, 22, 18, (x, o) => town(x, { w: 90, ...o })); backdrop.group.position.set(0, 0.95, 30); pier.add(backdrop.group);
  return { ...S, pier, backdrop };
}
