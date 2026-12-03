// Episode 003 sets. "sea" holds the Margaret Hale, her crew, the ghosts and the
// rescuing schooner in one fog-bound world; "cabin" is Captain Crane's cabin and,
// across the room, the fo'c'sle where the crew eat and sleep.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildShip, buildLantern, buildCandle, std, shadowed } from '../builders.js';
import { woodTexture, radialGlowTexture } from '../textures.js';
import { exterior } from '../sets.js';
import { crewMember, buildGhost, buildWisps, buildLashing, buildPistol, buildLogbook, buildClosedBook, buildKey, buildCameo, buildBandana } from './props.js';

export const CREW_IDS = ['captain', 'mate', 'bosun', 'navigator', 'lookout', 'cook', 'sailor', 'boy'];

// Fit the sun's shadow map tightly around what the shot is about, snapped to texels.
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

// ===================================================================== the sea
export function buildSea() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(2048, 2048); S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.03;
  U.uIsleK.value = 0;
  const ship = buildShip({ torn: false, seed: 31, name: 'MARGARET HALE', hull: { band: [52, 60, 58], wood: [92, 74, 56], top: [38, 34, 30], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 2 });
  scene.add(ship.group);
  const people = {};
  for (const id of CREW_IDS) { people[id] = crewMember(id); scene.add(people[id].group); }
  // ghosts: the mother (one), the crowd (many), the child
  const ghosts = Array.from({ length: 16 }, (_, i) => { const g = buildGhost(i % 3 ? 0xd8e2ec : 0xe8eef4); scene.add(g.group); return g; });
  const child = buildGhost(0xe8eef4); child.group.scale.setScalar(0.62); scene.add(child.group);
  const ghostGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xbfd4ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: true }));
  scene.add(ghostGlow);
  const wisps = buildWisps(); scene.add(wisps.group);
  // Pike's lantern, hung on the rail; a hand lantern for the watch
  const railLantern = buildLantern({ intensity: 5, distance: 11 }); railLantern.group.scale.setScalar(0.62); scene.add(railLantern.group);
  const handLantern = buildLantern({ intensity: 4, distance: 9 }); handLantern.group.scale.setScalar(0.55); scene.add(handLantern.group);
  // Haldor's lashing around the mainmast (mast frame: origin at the mast foot)
  const lashing = buildLashing(); scene.add(lashing);
  const pistol = buildPistol(); scene.add(pistol);
  const book = buildClosedBook(); scene.add(book);
  const bandana = buildBandana(0x9a1a16); bandana.scale.setScalar(1.6); scene.add(bandana);
  const scarf = buildBandana(0xa07a2a); scarf.scale.setScalar(1.8); scene.add(scarf);
  // a crate by the hatch for Okafor's watch
  const crate = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.5), std({ map: woodTexture({ seed: 33, base: [110, 80, 50], planks: 3, vertical: true }), roughness: 0.85 })));
  scene.add(crate);
  // the schooner that finds her
  const schooner = buildShip({ torn: false, seed: 44, name: 'PROVIDENCE', hull: { band: [120, 110, 90], wood: [70, 60, 50], top: [40, 34, 28], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 0 });
  schooner.group.scale.setScalar(0.8); scene.add(schooner.group);
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0x9fc0ff, transparent: true, depthWrite: false, opacity: 0, fog: false }));
  moonGlow.scale.setScalar(140); scene.add(moonGlow);
  // the lantern hook: an iron post on the rail with an arm reaching outboard (-z)
  const iron = std({ color: 0x1e1c1a, metalness: 0.6, roughness: 0.5 });
  const hook = new THREE.Group();
  const post = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.82, 8), iron)); post.position.y = 0.41; hook.add(post);
  const arm = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), iron)); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0.8, -0.14); hook.add(arm);
  scene.add(hook);
  const key = new THREE.PointLight(0xffb070, 0, 7, 1.5); scene.add(key);
  return Object.assign(S, { name: 'sea', hook, key, ship, people, ghosts, child, ghostGlow, wisps, railLantern, handLantern, lashing, pistol, book, bandana, scarf, crate, schooner, moonGlow });
}

// ===================================================================== cabin + fo'c'sle
export function buildCabin() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0, 0, 0);
  scene.fog = new THREE.FogExp2(0x0a0806, 0.03);
  const rnd = mulberry32(77);
  const wallMat = std({ map: woodTexture({ seed: 71, base: [96, 70, 48], planks: 9, dirt: 0.6 }), roughness: 0.85 });
  const floorTex = woodTexture({ seed: 72, base: [88, 64, 44], planks: 8, dirt: 0.8 }).clone(); floorTex.needsUpdate = true; floorTex.repeat.set(2, 2);
  const floorMat = std({ map: floorTex, roughness: 0.9 });
  const beamMat = std({ color: 0x2a1c10, roughness: 0.9 });
  const deskMat = std({ map: woodTexture({ seed: 73, base: [84, 54, 30], planks: 4 }), roughness: 0.55 });
  const hemi = new THREE.HemisphereLight(0x8a8a9a, 0x1a1208, 0.2); scene.add(hemi);

  // ---------------- the captain's cabin: x -3..3, z -3.2..3.2. Stern windows at z = -3.2, door at z = +3.2
  const cabin = new THREE.Group(); scene.add(cabin);
  const H = 2.5, T = 0.12;
  const box = (w, h, d, x, y, z, m = wallMat, parent = cabin) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); parent.add(b); return b; };
  box(6.4, 0.1, 6.4, 0, -0.05, 0, floorMat); box(6.4, 0.1, 6.4, 0, H + 0.05, 0);
  box(T, H, 6.4, -3.2 + T / 2, H / 2, 0); box(T, H, 6.4, 3.2 - T / 2, H / 2, 0);
  for (let z = -2.6; z <= 2.8; z += 1.1) box(6.2, 0.16, 0.2, 0, H - 0.08, z, beamMat);
  // front wall with a door opening (x -0.5..0.5, y 0..2.0)
  const frontZ = 3.2 - T / 2;
  box(2.7, H, T, -1.85, H / 2, frontZ); box(2.7, H, T, 1.85, H / 2, frontZ); box(1.0, H - 2.0, T, 0, 2.0 + (H - 2.0) / 2, frontZ);
  const door = box(0.98, 1.98, 0.06, 0, 0.995, frontZ, std({ map: woodTexture({ seed: 74, base: [70, 46, 28], planks: 4, vertical: true }), roughness: 0.8 }));
  const brass = std({ color: 0xb08a3a, metalness: 0.85, roughness: 0.3 });
  const lockPlate = box(0.1, 0.16, 0.02, 0.34, 1.0, frontZ - 0.03 - 0.01, brass); // on the inner face, 1 cm proud
  const keyhole = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), new THREE.MeshBasicMaterial({ color: 0x050403 })); keyhole.rotation.y = Math.PI; keyhole.position.set(0.34, 0.98, frontZ - 0.03 - 0.0215); cabin.add(keyhole);
  const key = buildKey(); cabin.add(key);
  // stern windows: frame around four openings; the second from the left is a casement that swings out
  const backZ = -3.2 + T / 2;
  box(6.4, 0.95, T, 0, 0.475, backZ); box(6.4, 0.45, T, 0, H - 0.225, backZ);
  for (let k = 0; k < 5; k++) box(0.22, 1.1, T, -2.4 + k * 1.2, 1.5, backZ);
  const paneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.24, 0.3), fog: false });
  const glassMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.3, 0.38), transparent: true, opacity: 0.55, fog: false });
  const mull = std({ color: 0x3a2818, roughness: 0.8 });
  for (let k = 0; k < 4; k++) {
    if (k === 1) continue;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.1), paneMat); p.position.set(-1.8 + k * 1.2, 1.5, backZ - 0.03); cabin.add(p);
    box(0.03, 1.1, 0.03, -1.8 + k * 1.2, 1.5, backZ - 0.01, mull); box(0.98, 0.03, 0.03, -1.8 + k * 1.2, 1.5, backZ - 0.012, mull);
  }
  // the casement: hinged on its left edge (x = -1.09), swings outward (toward -z)
  const casement = new THREE.Group(); casement.position.set(-1.09, 1.5, backZ - 0.07); cabin.add(casement);
  const cf = (w, h, x, y) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), mull)); b.position.set(x, y, 0); casement.add(b); };
  cf(0.04, 1.08, 0.02, 0); cf(0.04, 1.08, 0.94, 0); cf(0.96, 0.04, 0.48, 0.52); cf(0.96, 0.04, 0.48, -0.52); cf(0.03, 1.0, 0.48, 0); cf(0.88, 0.03, 0.48, 0.0);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.0), glassMat); glass.position.set(0.48, 0, -0.005); glass.renderOrder = 2; casement.add(glass);
  // outside: fog, lit by the moon (night) or the morning
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.33, 0.38), fog: false })); outside.renderOrder = -1; outside.position.set(0, 1.6, -7); cabin.add(outside);
  const winLight = new THREE.SpotLight(0xc8d4e8, 12, 14, 0.85, 0.7, 1.4); winLight.position.set(0, 1.9, -4.6); winLight.target.position.set(0, 0.6, 0.5); winLight.castShadow = true; winLight.shadow.mapSize.set(1024, 1024); winLight.shadow.bias = -0.0005; cabin.add(winLight, winLight.target);
  const fogIn = buildWisps(10, 12, 2.2); fogIn.mat.opacity = 0; cabin.add(fogIn.group);
  // the table, two chairs
  const DY = 0.8;
  const table = new THREE.Group(); table.position.set(0, 0, -0.9); cabin.add(table);
  box(1.7, 0.06, 1.0, 0, DY - 0.03, 0, deskMat, table);
  for (const x of [-0.78, 0.78]) for (const z of [-0.42, 0.42]) box(0.07, DY - 0.06, 0.07, x, (DY - 0.06) / 2, z, deskMat, table);
  const logbook = buildLogbook(); table.add(logbook);
  const candle = buildCandle(0.2); candle.group.position.set(-0.6, DY + 0.015, -0.25); table.add(candle.group);
  const candleLight = new THREE.PointLight(0xffa050, 2.2, 6, 1.5); candleLight.position.set(-0.6, DY + 0.4, -0.25); candleLight.castShadow = true; candleLight.shadow.mapSize.set(512, 512); candleLight.shadow.bias = -0.002; table.add(candleLight);
  const inkwell = box(0.08, 0.07, 0.08, 0.66, DY + 0.035, -0.3, std({ color: 0x101010, roughness: 0.1 }), table);
  const quill = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.32, 4), std({ color: 0xe8e0d0 })); quill.rotation.set(0.5, 0, -0.9); quill.position.set(0.7, DY + 0.12, -0.3); table.add(quill);
  const cameo = buildCameo(); table.add(cameo);
  const chair = (arms) => {
    const c = new THREE.Group();
    box(0.52, 0.05, 0.48, 0, 0.5, 0, deskMat, c);
    for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) box(0.05, 0.475, 0.05, x, 0.2375, z, deskMat, c);
    box(0.52, 0.66, 0.05, 0, 0.86, -0.235, deskMat, c);
    if (arms) for (const x of [-0.25, 0.25]) { box(0.05, 0.04, 0.44, x, 0.75, 0, deskMat, c); box(0.04, 0.22, 0.04, x, 0.63, 0.19, deskMat, c); }
    return c;
  };
  const capChair = chair(true); capChair.position.set(0, 0, -1.72); cabin.add(capChair); // faces +z
  const boyChair = chair(false); boyChair.position.set(0, 0, -0.08); boyChair.rotation.y = Math.PI; cabin.add(boyChair); // faces -z
  // Finn's bunk on the starboard wall, a sea chest, a hanging lantern
  box(0.8, 0.4, 2.0, 2.65, 0.2, 1.4, deskMat); box(0.74, 0.12, 1.94, 2.65, 0.46, 1.4, std({ color: 0x5a5040, roughness: 1 }));
  box(0.9, 0.5, 0.55, -2.55, 0.25, 1.9, std({ map: woodTexture({ seed: 75, base: [70, 44, 26], planks: 3 }), roughness: 0.7 }));
  const hang = buildLantern({ intensity: 2.2, distance: 7 }); hang.group.position.set(1.3, H - 0.2, 0.3); hang.group.scale.setScalar(0.8); cabin.add(hang.group);

  // ---------------- the fo'c'sle (x = 40): low beams, a long table, hammocks
  const fx = new THREE.Group(); fx.position.set(40, 0, 0); scene.add(fx);
  const FH = 2.15;
  box(7, 0.1, 6, 0, -0.05, 0, floorMat, fx); box(7, 0.1, 6, 0, FH + 0.05, 0, wallMat, fx);
  box(T, FH, 6, -3.5, FH / 2, 0, wallMat, fx); box(T, FH, 6, 3.5, FH / 2, 0, wallMat, fx); box(7, FH, T, 0, FH / 2, -3, wallMat, fx);
  for (let x = -3; x <= 3; x += 1.0) box(0.2, 0.16, 5.9, x, FH - 0.08, 0, beamMat, fx);
  const ftable = new THREE.Group(); ftable.position.set(0, 0, -0.4); fx.add(ftable);
  box(2.6, 0.06, 0.9, 0, 0.74, 0, deskMat, ftable);
  for (const x of [-1.2, 1.2]) box(0.08, 0.71, 0.7, x, 0.355, 0, deskMat, ftable);
  for (const z of [-0.78, 0.78]) { box(2.6, 0.05, 0.3, 0, 0.47, z, deskMat, ftable); for (const x of [-1.1, 1.1]) box(0.06, 0.445, 0.26, x, 0.2225, z, deskMat, ftable); }
  const mugs = []; const mugMat = std({ color: 0x5a3c24, roughness: 0.5 });
  for (let k = 0; k < 6; k++) { const m = box(0.09, 0.12, 0.09, -1.0 + k * 0.4 + (rnd() - 0.5) * 0.1, 0.77 + 0.06, (k % 2 ? 0.22 : -0.22), mugMat, ftable); mugs.push(m); }
  const fLantern = buildLantern({ intensity: 3.2, distance: 8 }); fLantern.group.position.set(0, FH - 0.18, -0.4); fLantern.group.scale.setScalar(0.75); fx.add(fLantern.group);
  // hammocks: shallow canvas troughs slung between the beams
  const canvasM = std({ color: 0xa89878, roughness: 1, side: THREE.DoubleSide });
  const hammocks = [];
  for (let k = 0; k < 5; k++) {
    const geo = new THREE.CylinderGeometry(0.32, 0.32, 1.9, 12, 6, true, Math.PI * 0.5, Math.PI); geo.rotateZ(Math.PI / 2);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - (1 - (x / 0.95) ** 2) * 0.22); }
    geo.computeVertexNormals();
    const h = shadowed(new THREE.Mesh(geo, canvasM)); h.position.set(-2.4 + k * 1.2, 1.62, -2.1); h.rotation.y = Math.PI / 2; fx.add(h); hammocks.push(h);
  }
  const pot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.26, 14), std({ color: 0x222224, metalness: 0.6, roughness: 0.5 }))); pot.position.set(2.6, 0.13, -2.2); fx.add(pot);
  const beanie = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0x3a4a5a, roughness: 1 }))); beanie.scale.y = 0.75; beanie.position.set(0.5, 0.77 + 0.003, -0.4 - 0.1); fx.add(beanie);

  const people = {};
  for (const id of CREW_IDS) { people[id] = crewMember(id); scene.add(people[id].group); }
  return {
    name: 'cabin', scene, hemi, cabin, door, key, lockPlate, casement, outside, winLight, paneMat, glassMat, fogIn, table, DY, logbook, candle, candleLight, quill, cameo, capChair, boyChair, hang,
    fx, ftable, fLantern, hammocks, beanie, mugs, people,
    update(t) {
      candle.update(t); candleLight.intensity = 2.2 * (0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 7.7));
      hang.pivot.rotation.z = Math.sin(t * 0.8) * 0.06; fLantern.pivot.rotation.z = Math.sin(t * 0.7 + 1) * 0.08;
      hammocks.forEach((h, k) => { h.rotation.z = Math.sin(t * 0.6 + k) * 0.05; });
    },
  };
}
