// Episode 006 sets. "rock": the sea, Skerra Rock with its lighthouse, the Kittiwake, the harbour
// quay on the mainland (far to the south) and everyone, in one world so every shot agrees.
// "inside": the keepers' kitchen, and the spiral stair of the tower (beside it, at x = 40).
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildShip, std, shadowed } from '../builders.js';
import { radialGlowTexture } from '../textures.js';
import { exterior } from '../sets.js';
import { buildRock, heightTexture, TOP } from './rock.js';
import { CAST6, castMember, drown, buildHandLantern, buildHorn, blanket, buildKitchen, buildSpiral, KITCHEN } from './props.js';

export const CAST_IDS = Object.keys(CAST6);
export const BOAT_S = 0.62;                       // the Kittiwake is a small boat: a scaled ship
export const QUAY = { x: 30, z: 900 };           // the harbour quay, on the mainland, looking north to the rock (inside the camera's far plane)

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

function quay() { // a stone quay end with a lamp post and two bollards; origin at the top of its end, quay runs to +z
  const g = new THREE.Group();
  const stone = std({ color: 0x6a6662, roughness: 0.92 });
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(7, 6, 40), stone)); body.position.set(0, -3, 20); g.add(body);
  for (const x of [-2.8, 2.8]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.55, 10), std({ color: 0x1a1a1a, metalness: 0.5 }))); b.position.set(x, 0.27, 1.2); g.add(b); }
  const post = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8), std({ color: 0x1a1c1e, metalness: 0.5 }))); post.position.set(2.6, 1.8, 6); g.add(post);
  const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.35, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.7, 0.35).multiplyScalar(2.5) })); lampGlass.position.set(2.6, 3.75, 6); g.add(lampGlass);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffb060, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 })); halo.scale.setScalar(2.4); halo.position.set(2.6, 3.75, 6); g.add(halo);
  const light = new THREE.PointLight(0xffa050, 6, 16, 1.6); light.position.set(2.6, 3.6, 6); g.add(light);
  return g;
}

// the thing in the water: three dark wet humps (only ever glimpsed) + the ocean shader's shadow (uBeast)
function humps() {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: 0x040607, roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const parts = [[0, 0, 2.6, 1.0], [5.5, 0.4, 2.1, 0.8], [10, 0.9, 1.6, 0.6]].map(([x, z, r, h]) => {
    const s = shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 16), m)); s.scale.set(1.5, h, 1); s.position.set(x, 0, z); g.add(s); return s;
  });
  g.userData.parts = parts;
  return g;
}

// ===================================================================== the rock world
export function buildRockWorld() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.bias = -0.0004; S.sun.shadow.normalBias = 0.04;
  const rock = buildRock(U); scene.add(rock.group);
  const ht = heightTexture(); U.uIsleTex.value = ht.tex; U.uIsleBox.value.copy(ht.box); U.uIsleK.value = 1;
  const boat = buildShip({ torn: false, seed: 91, name: 'KITTIWAKE', hull: { band: [214, 210, 196], wood: [36, 44, 52], top: [26, 28, 30], gunports: false }, flagKind: 'ensign', cannons: false, lanternLights: 1 });
  boat.group.scale.setScalar(BOAT_S); scene.add(boat.group);
  const q = quay(); q.position.set(QUAY.x, 1.6, QUAY.z); scene.add(q);
  const people = {};
  for (const id of CAST_IDS) { people[id] = castMember(id); scene.add(people[id].group); }
  // the keepers at the lamp are drowned men; a fourth figure for the last shot is you
  const ghosts = {};
  for (const id of ['donald', 'thomas', 'james', 'you']) { const p = castMember(id); drown(p.group, 1); ghosts[id] = p; scene.add(p.group); }
  const lantern = buildHandLantern({ intensity: 2.2, distance: 12 }); scene.add(lantern.group);
  const horn = buildHorn(); scene.add(horn);
  const blankets = [blanket(0x5a4a40), blanket(0x4a4a52)]; blankets.forEach((b) => scene.add(b));
  const beast = humps(); beast.visible = false; scene.add(beast);
  // rain (lines around the camera)
  const N = 2400, rp = new Float32Array(N * 6), rnd = mulberry32(19);
  const seeds = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), 0.6 + rnd() * 0.8]);
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(0.55, 0.62, 0.72), transparent: true, opacity: 0.0 }));
  rain.frustumCulled = false; scene.add(rain);
  // a cold blue key for faces (night) and a warm one (lamp side); both parked at 0
  const key = new THREE.DirectionalLight(0xaac4ff, 0); key.position.set(0, 10, 0); scene.add(key, key.target);
  const warm = new THREE.PointLight(0xffc080, 0, 8, 1.6); scene.add(warm);
  return Object.assign(S, {
    name: 'rock', rock, boat, quay: q, people, ghosts, lantern, horn, blankets, beast, rain, key, warm,
    updateRain(cam, t, amt = 0, wind = 0.5) {
      rain.material.opacity = 0.32 * amt; rain.visible = amt > 0.01; if (!rain.visible) return;
      const p = rainGeo.attributes.position.array, c = cam.position;
      for (let i = 0; i < N; i++) {
        const [a, b, d, sp] = seeds[i];
        const y = c.y + 14 - ((b * 28 + t * 20 * sp) % 28);
        const x = c.x + (a - 0.5) * 36 + (y - c.y) * wind, z = c.z + (d - 0.5) * 36;
        p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x - wind * 1.2; p[i * 6 + 4] = y - 1.2; p[i * 6 + 5] = z;
      }
      rainGeo.attributes.position.needsUpdate = true;
    },
  });
}

// ===================================================================== inside: the kitchen and the stair
export const SPIRAL_X = 40;
export function buildInside() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const k = buildKitchen(); scene.add(k.group);
  const sp = buildSpiral(); sp.group.position.x = SPIRAL_X; scene.add(sp.group);
  const hemi = new THREE.HemisphereLight(0x8aa0c0, 0x2a2018, 0.2); scene.add(hemi);
  // daylight / moonlight through the kitchen window (from +z)
  const win = new THREE.DirectionalLight(0xc8d4e8, 0.0); win.position.set(1.6, 3.2, 6); win.target.position.set(-0.6, 0.4, -0.8);
  win.castShadow = true; win.shadow.mapSize.set(2048, 2048); win.shadow.bias = -0.0004; win.shadow.normalBias = 0.02;
  { const c = win.shadow.camera; c.left = c.bottom = -4.5; c.right = c.top = 4.5; c.near = 0.5; c.far = 16; }
  scene.add(win, win.target);
  // the lighthouse beam sweeping past the window at night (a spot outside, turning)
  const beam = new THREE.SpotLight(0xffe2b0, 0, 20, 0.22, 0.6, 1.0); beam.position.set(1.05, 2.2, KITCHEN.D / 2 + 3.5); beam.target.position.set(1.05, 1.0, 0); scene.add(beam, beam.target);
  // the stair's own lights: a cold fill from the slits, and the warm glow from the hatch at the top
  const stairFill = new THREE.PointLight(0x7a90b0, 0, 14, 1.4); stairFill.position.set(SPIRAL_X, 8, 0); scene.add(stairFill);
  const hatchGlow = new THREE.PointLight(0xffd090, 0, 12, 1.5); hatchGlow.position.set(SPIRAL_X + 1.4, sp.H - 0.6, 0.3); scene.add(hatchGlow);
  const people = { you: castMember('you'), joseph: castMember('joseph') };
  for (const p of Object.values(people)) scene.add(p.group);
  const lantern = buildHandLantern({ intensity: 1.6, distance: 9 }); scene.add(lantern.group);
  // a soft fill that rides with the camera (faces and props stay readable in the dark rooms)
  const fill = new THREE.PointLight(0xffffff, 0, 6, 1.5); scene.add(fill);
  return { scene, k, sp, hemi, win, beam, stairFill, hatchGlow, people, lantern, fill };
}
export { TOP };
