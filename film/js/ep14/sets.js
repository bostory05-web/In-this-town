// Ep14 MRBEAST CHEST sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean) plus MrBeast's things: the little rowing boat he comes in
// (world space, alongside the Kestrel's starboard side), his treasure chest (ship space, on the deck, moved per shot),
// a second chest in the rowing boat for the arrival, and coins spilled on the deck for the share-out. The squall's
// cloud, the rain and the sparkles are cards (shots.js).
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';
import { buildBoat } from '../builders.js';
import { buildGoldChest, buildSpill } from './props.js';

export const BOAT = { x: 1.5, z: 6.4, y: -0.12 };     // the rowing boat (world), bow to +x, alongside to starboard

export function buildBeastSea() {
  const S = buildSea();
  const boat = buildBoat({ pole: false, rod: false, oars: true }); boat.group.visible = false; S.scene.add(boat.group);
  const chest = buildGoldChest(1.35, 7); chest.group.visible = false; S.ship.group.add(chest.group);
  const chestB = buildGoldChest(1.35, 7); chestB.group.visible = false; chestB.open(0); boat.group.add(chestB.group); chestB.group.position.set(0.9, 0.02, 0);
  const spill = buildSpill(60, 0.6, 5); spill.visible = false; S.ship.group.add(spill);
  return { ...S, boat, chest, chestB, spill };
}
