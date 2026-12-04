// Episode 004 sets. "sea" holds the island (which rises and sinks), the Marigold, the Black
// Gull, both longboats and everyone in one sunlit world so every shot agrees; "vault" is
// Vane's treasure chamber under the crown stone.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildShip, buildLantern, std, shadowed } from '../builders.js';
import { radialGlowTexture } from '../textures.js';
import { exterior } from '../sets.js';
import { buildLongboat } from '../ep2/props.js';
import { buildIsland, isleHeight, ISLE } from './island.js';
import { CAST4, castMember, buildMap, buildCoin, buildGold, buildChest, buildGoblet, buildCrown, buildSack, warmEnvironment } from './props.js';
import { stoneTexture } from './island.js';

export const CAST_IDS = Object.keys(CAST4);
export const SHIP_M = { x: -6, z: 112, h: 0.15 };   // the Marigold at anchor, south of the island
export const SHIP_G = { x: 95, z: 250, h: 2.6 };    // the Black Gull, further south-east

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

function heightTexture() {
  const N = 256, SX = ISLE.rx * 2.7, SZ = ISLE.rz * 2.9, data = new Uint16Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SX / 2 + (i + 0.5) / N * SX, z = -SZ / 2 + (j + 0.5) / N * SZ;
    data[j * N + i] = THREE.DataUtils.toHalfFloat(isleHeight(x, z));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, box: new THREE.Vector4(-SX / 2, -SZ / 2, SX, SZ) };
}

// ===================================================================== the sea + island
export function buildSea() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.bias = -0.00035; S.sun.shadow.normalBias = 0.035;
  const island = buildIsland(U); scene.add(island.group);
  const ht = heightTexture(); U.uIsleTex.value = ht.tex; U.uIsleBox.value.copy(ht.box); U.uIsleK.value = 1;
  const marigold = buildShip({ torn: false, seed: 51, name: 'MARIGOLD', hull: { band: [214, 168, 52], wood: [150, 112, 72], top: [70, 48, 30], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 1 });
  scene.add(marigold.group);
  const gull = buildShip({ torn: false, seed: 61, name: 'BLACK GULL', hull: { band: [24, 22, 22], wood: [44, 38, 34], top: [22, 20, 18], gunports: true }, flagKind: 'jolly', cannons: true, lanternLights: 0 });
  gull.sails.forEach((s) => { s.mesh.material = s.mesh.material.clone(); s.mesh.material.color.setRGB(0.16, 0.15, 0.15); });
  scene.add(gull.group);
  // oarlocks half a metre aft of each thwart, so a rower facing aft has the handle in front of him
  const boatM = buildLongboat(); scene.add(boatM.group);
  const boatG = buildLongboat(); scene.add(boatG.group);
  for (const B of [boatM, boatG]) {
    B.oars.forEach((o) => {
      o.piv.position.x -= 0.65;
      // a longer loom inboard (to 1.12 m from the oarlock) so broad rowers can hold it with hands a shoulder apart
      const shaft = o.piv.children.find((m) => m.geometry && m.geometry.type === 'CylinderGeometry');
      if (shaft) { shaft.geometry = new THREE.CylinderGeometry(0.03, 0.03, 3.92, 6); shaft.position.z = o.s * (2.8 - 1.96); }
    });
    // a tiller: from the stern post forward to the helmsman's side (she sits at x -3.6 on the stern bench)
    const a = new THREE.Vector3(-4.3, 0.74, 0), b = new THREE.Vector3(-3.42, 0.63, 0.42), d = b.clone().sub(a);
    const til = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, d.length(), 8), std({ color: 0x6a4a2a, roughness: 0.8 })));
    til.position.copy(a).add(b).multiplyScalar(0.5); til.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); B.group.add(til);
    B.tillerEnd = b.clone().add(new THREE.Vector3(0, 0, 0));
  }
  boatG.group.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.setRGB(0.38, 0.34, 0.32); } });
  const people = {};
  for (const id of CAST_IDS) { people[id] = castMember(id); scene.add(people[id].group); }
  // extra rowers for Crowe's boat (silhouettes at distance)
  const extras = [0, 1, 2, 3].map((k) => { const p = castMember(k % 2 ? 'gull2' : 'gull1'); scene.add(p.group); return p; });
  const map = buildMap(); scene.add(map);
  const coin = buildCoin(1.6); scene.add(coin);
  const sacks = [0, 1, 2].map(() => { const s = buildSack(); scene.add(s); return s; });
  const lantern = buildLantern({ intensity: 5, distance: 10 }); lantern.group.scale.setScalar(0.6); scene.add(lantern.group);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }));
  sunGlow.scale.setScalar(220); scene.add(sunGlow);
  const key = new THREE.PointLight(0xffb070, 0, 8, 1.5); scene.add(key);
  // the shining water poured off the rising island: a few white sheets (additive, no sorting)
  const spray = new THREE.Group(); scene.add(spray);
  const sprayMat = new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xe8fbff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  const sprays = []; const r = mulberry32(8);
  for (let k = 0; k < 60; k++) { const a = r() * 6.3, e = 0.95 + r() * 0.1; const s = new THREE.Sprite(sprayMat); s.position.set(Math.cos(a) * e * ISLE.rx, 0.4, Math.sin(a) * e * ISLE.rz); s.scale.set(6 + r() * 8, 1.2 + r(), 1); spray.add(s); sprays.push({ s, ph: r() * 6.3 }); }
  return Object.assign(S, { name: 'sea', island, marigold, gull, boatM, boatG, people, extras, map, coin, sacks, lantern, sunGlow, key, spray, sprays, sprayMat });
}

// ===================================================================== the vault
export const VAULT = { W: 12, D: 9, H: 4.6 };
export function buildVault() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0.02, 0.015, 0.01);
  scene.fog = new THREE.FogExp2(0x1a1208, 0.035);
  scene.environment = warmEnvironment();
  const { W, D, H } = VAULT;
  const wallTex = stoneTexture(31, [130, 118, 96]).clone(); wallTex.needsUpdate = true; wallTex.repeat.set(4, 2);
  const wallM = std({ map: wallTex, roughness: 0.95, envMapIntensity: 0.15 });
  const floorTex = stoneTexture(32, [110, 100, 84]).clone(); floorTex.needsUpdate = true; floorTex.repeat.set(5, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std({ map: floorTex, roughness: 0.9, envMapIntensity: 0.15 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // ceiling with the stairwell opening above the stairs (x W/2-3.7..W/2, z 3.2..D/2): long enough
  // that a 2 m man walking down never meets the ceiling edge
  const HOLE_X = W / 2 - 3.7;
  const ceilShape = new THREE.Shape(); ceilShape.moveTo(-W / 2, -D / 2); ceilShape.lineTo(W / 2, -D / 2); ceilShape.lineTo(W / 2, D / 2 - 1.3); ceilShape.lineTo(HOLE_X, D / 2 - 1.3); ceilShape.lineTo(HOLE_X, D / 2); ceilShape.lineTo(-W / 2, D / 2); ceilShape.closePath();
  const ceilG = new THREE.ShapeGeometry(ceilShape); ceilG.rotateX(Math.PI / 2); // shape y → +z
  const ceil = new THREE.Mesh(ceilG, wallM); ceil.position.y = H; scene.add(ceil);
  // the well above the opening: three walls up to the daylight
  for (const [x, z, ry, w] of [[(HOLE_X + W / 2) / 2, D / 2 - 1.3, 0, W / 2 - HOLE_X], [HOLE_X, D / 2 - 0.65, Math.PI / 2, 1.3]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.4), wallM); m.position.set(x, H + 1.2, z); m.rotation.y = ry; scene.add(m);
  }
  for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM); m.position.set(x, H / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
  }
  // pillars and arches along the long walls (stand 2 cm off the walls)
  const pm = std({ map: stoneTexture(33, [150, 136, 110]), roughness: 0.9, envMapIntensity: 0.2 });
  for (const x of [-4, 0, 4]) for (const s of [-1, 1]) { const p = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, H, 0.5), pm)); p.position.set(x, H / 2, s * (D / 2 - 0.27)); scene.add(p); }
  // the stairs come down along the east wall (+x) from the hole above
  const stairs = new THREE.Group(); scene.add(stairs);
  for (let k = 0; k < 14; k++) { const top = H - 0.02 - k * 0.33; const st = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.32, top, 1.28), pm)); st.position.set(W / 2 - 0.4 - k * 0.32, top / 2, D / 2 - 0.66); scene.add(st); } // solid flight: each step a block down to the floor, abutting (no overlap, no gaps)
  // the hole: daylight from above the stairs
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.8, H + 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  shaft.position.set(W / 2 - 1.0, H / 2, D / 2 - 0.66); shaft.rotation.z = 0.15; scene.add(shaft);
  // cracks: thin light beams from the ceiling
  const beams = [];
  for (const [x, z, a] of [[-3.2, -1.4, 0.2], [-0.4, 1.6, -0.15], [2.2, -2.0, 0.1], [-5, 1.0, 0.25]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.6, H, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    b.position.set(x, H / 2, z); b.rotation.set(a, 0, a * 0.6); scene.add(b); beams.push(b);
  }
  const sun = new THREE.SpotLight(0xffe0a8, 150, 30, 0.55, 0.6, 1.3); sun.position.set(W / 2 - 0.85, H + 3, D / 2 - 0.66); sun.target.position.set(0, 0, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
  const fill = new THREE.PointLight(0xffb050, 14, 14, 1.5); fill.position.set(-1, 2.2, -1); scene.add(fill);
  const bounce = new THREE.PointLight(0xffc060, 8, 9, 1.6); bounce.position.set(-2.5, 0.8, -2); scene.add(bounce);
  const hemi = new THREE.HemisphereLight(0xffe0b0, 0x2a1a0a, 0.28); scene.add(hemi);
  // the gold
  const gold = buildGold({ heaps: [[-2.8, -2.2, 1.6, 1.15], [-4.4, 1.4, 1.2, 0.8], [-0.4, -2.6, 1.1, 0.7], [1.2, 0.2, 0.9, 0.5], [-1.8, 2.4, 0.9, 0.55]], seed: 7, coinsPer: 2200 });
  scene.add(gold.group);
  const chests = [[-1.2, -0.6, 0.4], [-5.0, -1.6, 1.3], [0.9, -3.4, -0.3]].map(([x, z, ry]) => { const c = buildChest(true); c.group.position.set(x, 0.002, z); c.group.rotation.y = ry; scene.add(c.group); return c; });
  const crown = buildCrown(); crown.position.set(-2.8, 1.15 + 0.004, -2.2); crown.rotation.set(0.15, 0.4, 0.08); scene.add(crown);
  const crown2 = buildCrown(); crown2.position.set(1.0, 0.002, 1.4); crown2.rotation.set(0, 1, 0); scene.add(crown2);
  const goblets = [[-0.2, 1.0], [0.4, 1.6], [-3.6, -0.2], [2.0, -1.2], [-0.8, 0.4]].map(([x, z], i) => { const g = buildGoblet(); g.position.set(x, 0.002, z); if (i % 2) { g.rotation.set(Math.PI / 2, 0, i); g.position.y = 0.062; } scene.add(g); return g; });
  // the rising water: a sheet that fills the room (sits above the floor from the start)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.02, D - 0.02, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1a8a8a, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.78, envMapIntensity: 0.8 }));
  water.rotation.x = -Math.PI / 2; water.position.y = -1; scene.add(water);
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1, 1, 12), new THREE.MeshStandardMaterial({ color: 0xa8f0f0, emissive: 0x2a6a6a, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(stream);
  const people = {};
  for (const id of CAST_IDS) { people[id] = castMember(id); scene.add(people[id].group); }
  const sacks = [0, 1].map(() => { const s = buildSack(); scene.add(s); return s; });
  const coin = buildCoin(1.6); scene.add(coin);
  return { name: 'vault', scene, people, gold, chests, crown, goblets, water, stream, sun, fill, bounce, hemi, beams, shaft, sacks, coin };
}
