// Episode 005 sets. "ice": the pack ice, the Northern Star and the Octavius, the aurora and every
// person in one world, so every shot agrees. "cabin": the captain's cabin of the Octavius.
import * as THREE from 'three';
import { buildShip, std, shadowed } from '../builders.js';
import { exterior } from '../sets.js';
import { buildIceField, buildAurora, STAR, OCT } from './ice.js';
import { CAST5, castMember, frostAll, buildHandLantern, buildPen, buildCabinSet } from './props.js';

export const CAST_IDS = Object.keys(CAST5);
export const FROZEN = ['helm', 'oct1', 'oct2', 'oct3'];

export function fitShadow(S, center, radius = 14, dist = 120) {
  const sun = S.sun, c = sun.shadow.camera, size = sun.shadow.mapSize.x;
  c.left = c.bottom = -radius; c.right = c.top = radius; c.near = 1; c.far = dist * 2; c.updateProjectionMatrix();
  const dir = S.U.uSunDir.value.clone().normalize();
  const texel = (2 * radius) / size;
  const lookM = new THREE.Matrix4().lookAt(new THREE.Vector3(), dir.clone().negate(), new THREE.Vector3(0, 1, 0));
  const inv = lookM.clone().invert();
  const lc = center.clone().applyMatrix4(inv);
  lc.x = Math.round(lc.x / texel) * texel; lc.y = Math.round(lc.y / texel) * texel;
  const snapped = lc.applyMatrix4(lookM);
  sun.target.position.copy(snapped); sun.position.copy(snapped).addScaledVector(dir, dist);
  sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
}
// a ship frozen in place: no bobbing, a fixed list (roll about her keel)
export function lockShip(sh, P) { sh.group.position.set(P.x, P.y, P.z); sh.group.rotation.set(-P.list, P.h, 0, 'YZX'); sh.group.updateMatrixWorld(true); }

// the nameboard: frost covers the letters except where Mara's glove has wiped it (uReveal, 0..1 along the board)
function frostedNameboard(mesh) {
  const U = { uReveal: { value: 0 } };
  const m = mesh.material; m.userData.noFrost = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform float uReveal;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      { float x = vMapUv.x, y = vMapUv.y;
        float edge = uReveal + 0.03 * sin(y * 18.0 + x * 7.0);
        float wiped = 1.0 - smoothstep(edge - 0.04, edge, x);
        float f = mix(0.9, 0.12, wiped);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.9, 0.98), f); }
      #include <emissivemap_fragment>`);
  };
  m.customProgramCacheKey = () => 'nameboard5'; m.needsUpdate = true;
  return U;
}

// ===================================================================== the ice
export function buildIce() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.04;
  const ice = buildIceField(U); scene.add(ice.mesh);
  const aur = buildAurora(); scene.add(aur.mesh);
  // the Northern Star: a black Dundee whaler with a white band; sails furled (hidden), snow on her decks
  const star = buildShip({ torn: false, seed: 71, name: 'NORTHERN STAR', hull: { band: [226, 222, 210], wood: [34, 34, 36], top: [22, 22, 24], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 2 });
  star.sails.forEach((s) => { s.mesh.visible = false; }); star.jib = star.group.getObjectByName('jib'); star.jib.visible = false;
  lockShip(star, STAR); scene.add(star.group); frostAll(star.group, 0.05, 0.6);
  // the Octavius: old, dark, sails torn and white with frost, gunports, listing
  const oct = buildShip({ torn: true, seed: 81, name: 'OCTAVIUS · LONDON', hull: { band: [96, 34, 28], wood: [64, 46, 34], top: [32, 26, 22], gunports: true }, flagKind: 'ensign', cannons: true, lanternLights: 3 });
  lockShip(oct, OCT); scene.add(oct.group);
  let board = null, oldDoor = null;
  oct.group.traverse((m) => {
    if (m.isMesh && m.geometry.parameters && m.geometry.parameters.width === 5.2) board = m;
    if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.width === 1.1 && m.geometry.parameters.height === 2.0) oldDoor = m;
  });
  const reveal = frostedNameboard(board);
  // a real door (hinged, 5 cm thick) in front of a dark doorway inset; the old flat door is removed
  oldDoor.parent.remove(oldDoor);
  const cx1 = oct.castleDoorX, dY = oct.deckY + 1.0;
  const opening = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.9, 1.0), new THREE.MeshBasicMaterial({ color: 0x020305 }));
  opening.position.set(cx1 - 0.004, dY - 0.02, 0); oct.group.add(opening);
  const hinge = new THREE.Group(); hinge.position.set(cx1 + 0.045, dY, -0.56); oct.group.add(hinge);
  const doorM = std({ color: 0x2a1a10, roughness: 0.85 });
  const door = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 1.1), doorM)); door.position.set(0, 0, 0.55); hinge.add(door);
  const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 16), std({ color: 0x2a2a2a, metalness: 0.7, roughness: 0.5 })));
  ring.rotation.y = Math.PI / 2; ring.position.set(0.035, -0.05, 0.95); hinge.add(ring);
  frostAll(oct.group, 0.42, 0.5);
  oct.lanterns.forEach((l) => l.set(0));
  // her stern windows are dark (each its own material, so they can light one by one in ch6)
  const octWin = [];
  oct.group.traverse((m) => {
    if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.width === 0.7 && m.geometry.parameters.height === 0.9) {
      m.material = m.material.clone(); m.material.color.setRGB(0.02, 0.011, 0.004); octWin.push(m.material);
    }
  });
  // floes in the open water south of the pack (ch7), flat slabs of old ice
  const floeGeo = new THREE.CylinderGeometry(1, 1.06, 0.55, 7, 1);
  const floes = new THREE.InstancedMesh(floeGeo, std({ color: 0xe6f0f8, roughness: 0.75 }), 160);
  { const r = (() => { let s = 91; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); let n = 0;
    while (n < 160) {
      const x = (r() - 0.5) * 520, z = 1560 + r() * 520; if (Math.abs(x) < 22) continue; // a clear lane for the ship
      const s = 1.5 + r() * r() * 9;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.05, r() * 6.28, (r() - 0.5) * 0.05));
      m4.compose(new THREE.Vector3(x, 0.05, z), q, new THREE.Vector3(s, 1, s * (0.6 + r() * 0.5))); floes.setMatrixAt(n++, m4);
    }
    floes.instanceMatrix.needsUpdate = true; floes.castShadow = floes.receiveShadow = true; floes.visible = false; floes.frustumCulled = false; scene.add(floes); }
  // everyone
  const people = {};
  for (const id of CAST_IDS) { people[id] = castMember(id); scene.add(people[id].group); }
  for (const id of FROZEN.concat('ashby')) frostAll(people[id].group, 0.5, 0.45);
  // hand lanterns (always in the scene so the light count never changes; parked when unused)
  const lanterns = [0, 1, 2, 3].map(() => { const l = buildHandLantern({ intensity: 1.8, distance: 12 }); scene.add(l.group); return l; });
  const pen = buildPen(); scene.add(pen);
  // moonlight: a low blue key for faces in close-ups
  const key = new THREE.DirectionalLight(0xaac4ff, 0); key.position.set(0, 10, 0); scene.add(key, key.target);
  return Object.assign(S, { ice, aur, star, oct, octWin, floes, board: { mesh: board, U: reveal }, door: hinge, people, lanterns, pen, key });
}

// ===================================================================== the cabin
export function buildCabin() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const set = buildCabinSet(); scene.add(set.group);
  const hemi = new THREE.HemisphereLight(0x5a78a8, 0x0a0a10, 0.12); scene.add(hemi);
  // moonlight through the stern windows (from −z, slightly above)
  const moon = new THREE.DirectionalLight(0x9ab8ff, 0.35); moon.position.set(1.5, 3.0, -6); moon.target.position.set(0, 0.6, 0.5);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02;
  const mc = moon.shadow.camera; mc.left = mc.bottom = -3.5; mc.right = mc.top = 3.5; mc.near = 0.5; mc.far = 14; scene.add(moon, moon.target);
  const candleLight = new THREE.PointLight(0xffa040, 0, 6, 1.7); candleLight.position.copy(set.candle.group.position).add(new THREE.Vector3(0, 0.25, 0)); scene.add(candleLight);
  const people = {};
  for (const id of ['you', 'mara', 'ezra', 'ashby']) { people[id] = castMember(id); scene.add(people[id].group); }
  frostAll(people.ashby.group, 0.5, 0.45);
  const lanterns = [0, 1].map(() => { const l = buildHandLantern({ intensity: 0.9, distance: 8 }); scene.add(l.group); return l; });
  const pen = buildPen(); scene.add(pen);
  return { scene, set, hemi, moon, candleLight, people, lanterns, pen, book: set.book, candle: set.candle };
}
