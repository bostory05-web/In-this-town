// Ep15 SHIP'S CAT sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean). The far coast of the next port, the big wave and the rain
// are cards (shots.js).
// 'in': the Ep7 berth deck below, its -x end made into the food store (the kegs are the barrels; the biscuit sacks, the
// open fish barrel, the flour and the bones are cards), with a lantern Haldor carries (a point light) and a dim blue
// night through the hatch; and the captain's cabin (x = 40) with a box bed along its +z wall, the space under it open
// for the hat.
import * as THREE from 'three';
import { buildSea, buildInside, BERTH, POWDER, CABIN, LADDER, MESS } from '../ep7/sets.js';
import { flatCard } from '../ep11/sets.js';
import { woodTexture } from '../textures.js';

export { flatCard, BERTH, POWDER, CABIN, LADDER, MESS };
export const STORE = { x: POWDER.x + 0.2, z: -1.2 };   // the middle of the food store's floor
export const BED = { x: 1.1, z: 1.95, L: 2.0, D: 0.9, top: 0.72 };   // cabin-local: the bed's middle, along x, the +z wall

export function buildCatSea() { return buildSea(); }

export function buildCatInside() {
  const I = buildInside();
  // the powder room's canvas screen goes (this end is the food store now)
  I.B.traverse((o) => { if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.x - (POWDER.x + 1.0)) < 0.01 && Math.abs(o.position.z - 1.2) < 0.01) o.visible = false; });
  // the lantern Haldor brings down (a warm point light that goes where his hand is)
  const lamp = new THREE.PointLight(0xffc070, 0, 9, 1.4); lamp.castShadow = false; I.scene.add(lamp);
  // the captain's bed: a box bunk on legs along the +z wall of the cabin, a red blanket, a pillow; open underneath
  const beamM = new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 52, base: [92, 60, 38], planks: 3 }), roughness: 0.8 });
  const bed = new THREE.Group(); bed.position.set(CABIN.x + BED.x, 0, BED.z); I.scene.add(bed);
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; bed.add(b); return b; };
  const { L, D, top } = BED;
  for (const ex of [-L / 2 + 0.05, L / 2 - 0.05]) for (const ez of [-D / 2 + 0.05, D / 2 - 0.05]) box(0.08, top, 0.08, ex, top / 2, ez, beamM);
  box(L, 0.06, D, 0, top - 0.1, 0, beamM);                                          // the bed board
  box(L, 0.2, 0.05, 0, top + 0.0, -D / 2 + 0.025, beamM);                           // the front rail
  for (const ex of [-L / 2, L / 2]) box(0.06, 0.55, D, ex, top + 0.12, 0, beamM);  // the head and foot boards
  box(L - 0.1, 0.12, D - 0.1, 0, top - 0.01, 0, new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 1 }));            // the mattress
  const blanket = box(L * 0.62, 0.05, D - 0.06, L * 0.17, top + 0.06, 0, new THREE.MeshStandardMaterial({ color: 0xa8302a, roughness: 1 }));
  box(0.4, 0.1, 0.5, -L / 2 + 0.3, top + 0.09, 0.05, new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 1 }));         // the pillow
  return { ...I, lamp, bed, blanket };
}
