// Ep12 DOCTOR DOOM'S SUBMARINE sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean) on a calm 1776 summer morning off New York, plus flat cards
// laid on the water (the bubble trail). 'uw': Ep11's bright underwater world with the Kestrel's hull overhead (planked),
// for Doom drilling under the ship. 'sub': inside Doom's submarine, a dark iron room lit green by foxfire (a backdrop
// card; Doom's toon stands in front of it). 'in': the Ep7 berth deck below, where the scraping is loud.
import * as THREE from 'three';
import { buildSea, buildInside } from '../ep7/sets.js';
import { buildUnder, flatCard } from '../ep11/sets.js';
import { woodTexture } from '../textures.js';
import { subInside } from './draw.js';

export { flatCard };

export function buildDoomSea() { return buildSea(); }

// under the sea, with the Kestrel's hull right overhead (the keel along x at z 0)
export function buildUnderShip() {
  const U = buildUnder();
  const tex = woodTexture({ seed: 41, base: [92, 66, 44], planks: 14, vertical: false }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4, 1);
  U.hull.children[0].material = new THREE.MeshStandardMaterial({ map: tex, color: 0xa89480, emissive: 0x6a5a4a, emissiveMap: tex, roughness: 0.95, side: THREE.DoubleSide });   // lit from the water below, so the planks read
  U.hull.position.set(0, 0, 0); U.hull.visible = true;
  return U;
}

// inside the submarine: the backdrop (8 x 4.5 m) at z -0.6; the room's light is flat (the cards are unlit)
export function buildSubInside() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050806);
  const res = 220, cv = document.createElement('canvas'); cv.width = 8 * res; cv.height = Math.round(4.5 * res);
  const x = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.5).translate(0, 2.25, 0), new THREE.MeshBasicMaterial({ map: tex }));
  back.position.z = -0.6; scene.add(back);
  return {
    name: 'sub', scene, back,
    draw(o) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(res, 0, 0, -res, cv.width / 2, cv.height); x.lineJoin = x.lineCap = 'round'; subInside(x, o); tex.needsUpdate = true; },
  };
}

export { buildInside };
