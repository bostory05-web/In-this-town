// Episode 007 sets. "sea": the Black Kestrel sailing a clear, shallow summer sea (the whole crew rides
// in ship space, so they move with her), the merchant sloop, sharks' shadows on the sand. "inside":
// the berth deck under the hatch (hammocks, the mess table, the powder room) at the origin and the
// captain's cabin at x = 40.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildLantern, buildShip, std, shadowed } from '../builders.js';
import { woodTexture, radialGlowTexture, parchment, canvas, toTex } from '../textures.js';
import { exterior } from '../sets.js';
import { buildPerson } from '../people.js';
import { CREW } from '../crew.js';
import { buildKestrel, buildMerchant, WATERLINE } from './ship.js';

export const CAST = ['captain', 'mate', 'bosun', 'navigator', 'lookout', 'cook', 'sailor', 'boy', 'tom'];
// silent extra hands (the "forty pirates"): variations, never close to camera, never speaking
const EXTRA = [
  { skin: 0xc89070, hair: 0x2a2018, hairStyle: 'short', beard: 0x2a2018, beardStyle: 'full', shirt: 0xcfc2a4, trousers: 0x4a3e30, hat: 'bandana', hatColor: 0x2a3a5a, build: 1.0 },
  { skin: 0x8a5a3c, hair: 0x100c08, hairStyle: 'bald', shirt: 0xbfb49a, vest: 0x4a2a1a, trousers: 0x3a3430, build: 1.1, belly: 0.3 },
  { skin: 0xe0b090, hair: 0x8a5a2a, hairStyle: 'tied', beard: 0x8a5a2a, beardStyle: 'goatee', stripes: 0x2a4a2a, trousers: 0x5a5040, build: 0.95 },
  { skin: 0xa8704c, hair: 0x1a120c, hairStyle: 'short', shirt: 0xd8ccb0, trousers: 0x4a4a3a, hat: 'beanie', hatColor: 0x5a4a2a, build: 1.0, scarf: 0x2a5a3a },
  { skin: 0xd8a888, hair: 0xd0c8b8, hairStyle: 'bald', beard: 0xd0c8b8, beardStyle: 'mustache', shirt: 0xb8a888, trousers: 0x3a3028, hat: 'tricorne', hatColor: 0x3a2a1a, build: 0.95 },
  { skin: 0x6a4430, hair: 0x0c0806, hairStyle: 'curly', stripes: 0x5a1a1a, trousers: 0x3a342c, build: 1.0 },
];
function makePeople(parent) {
  const P = {};
  for (const id of CAST) { P[id] = buildPerson(CREW[id].opts); P[id].id = id; P[id].h = CREW[id].opts.height || 1; P[id].group.visible = false; parent.add(P[id].group); }
  const extras = EXTRA.map((o, i) => { const p = buildPerson(o); p.id = 'x' + i; p.h = 1; p.group.visible = false; parent.add(p.group); return p; });
  return { P, extras };
}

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

// the sand under the clear water: a gently rippled floor about 5 m down, with darker weed patches
function sandTexture() {
  const N = 128, data = new Uint16Array(N * N), r = mulberry32(5);
  const blobs = Array.from({ length: 30 }, () => [r() * N, r() * N, 4 + r() * 12]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let h = -6.4 + 0.35 * Math.sin(i * 0.31 + Math.sin(j * 0.07) * 2) + 0.25 * Math.sin(j * 0.23 + i * 0.05);
    for (const [bx, by, br] of blobs) { const d = Math.hypot(i - bx, j - by); if (d < br) h -= 2.4 * (1 - d / br); }
    data[j * N + i] = THREE.DataUtils.toHalfFloat(h);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function buildSea() {
  const S = exterior({ shadow: true });
  const { scene, U } = S;
  S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.bias = -0.0003; S.sun.shadow.normalBias = 0.03;
  const ship = buildKestrel(); ship.group.position.y = -WATERLINE; scene.add(ship.group);
  const merchant = buildMerchant(); scene.add(merchant.group);
  // merchant sailors (on her deck, in her space)
  const msail = [EXTRA[1], EXTRA[3], EXTRA[5]].map((o) => { const p = buildPerson({ ...o, hat: null }); p.group.visible = false; merchant.group.add(p.group); return p; });
  // Sandy Bay (seen once, in the dawn haze): a low green island with a pale beach and three navy ships at anchor
  const bay = new THREE.Group(); bay.visible = false; scene.add(bay);
  const isle = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), std({ color: 0x4a6a3a, roughness: 1 })); isle.scale.set(260, 26, 90); isle.position.set(0, -14, -70); bay.add(isle);
  const beach = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16), std({ color: 0xd8c8a0, roughness: 1 })); beach.scale.set(275, 4, 100); beach.position.set(0, -2.6, -62); bay.add(beach);
  const navy = [0, 1, 2].map((k) => { const sh = buildShip({ torn: false, seed: 101 + k, name: 'HMS', hull: { band: [200, 170, 60], wood: [40, 36, 34], top: [28, 24, 20], gunports: true }, flagKind: 'ensign', cannons: true, lanterns: false, lanternLights: 0 });
    sh.group.position.set(-70 + k * 62, -1.2, 10 + (k % 2) * 18); sh.group.rotation.y = 0.3 - k * 0.25; bay.add(sh.group); return sh; });
  const { P, extras } = makePeople(ship.group);
  U.uIsleTex.value = sandTexture(); U.uIsleK.value = 0; U.uIsleY.value = 0;
  // small props that travel with the ship (ship space): bucket, holystone, powder cartridge, the cook's pot and ladle
  const propM = std({ map: woodTexture({ seed: 61, base: [120, 86, 54], planks: 6, vertical: true }), roughness: 0.8 });
  const bucket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.26, 20, 1, true), std({ map: propM.map, side: THREE.DoubleSide, roughness: 0.8 })); b.position.y = 0.13; b.castShadow = true; bucket.add(b);
    const bb = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), propM); bb.rotation.x = -Math.PI / 2; bb.position.y = 0.006; bucket.add(bb);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), std({ color: 0x3a7a8a, roughness: 0.1, metalness: 0.2 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.2; water.name = 'water'; bucket.add(water);
    const hb = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.006, 6, 24, Math.PI), std({ color: 0x2a2420, metalness: 0.5, roughness: 0.5 })); hb.position.y = 0.26; bucket.add(hb); }
  bucket.visible = false; ship.group.add(bucket);
  const stone = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.16), std({ color: 0xbab0a0, roughness: 1 })); stone.castShadow = true; stone.visible = false; ship.group.add(stone);
  const stone2 = stone.clone(); ship.group.add(stone2);
  const cart = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 16), std({ color: 0xd8ccae, roughness: 1 })); cart.castShadow = true; cart.visible = false; ship.group.add(cart);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.22, 20), std({ color: 0x222224, metalness: 0.6, roughness: 0.45 })); pot.castShadow = true; pot.visible = false; ship.group.add(pot);
  const ladle = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8), std({ color: 0x6a4a2a })); h.position.y = 0.18; ladle.add(h); const c = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std({ color: 0x8a8a88, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })); ladle.add(c); }
  ladle.visible = false; ship.group.add(ladle);
  const props = { bucket, stone, stone2, cart, pot, ladle };
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }));
  scene.add(sunGlow);
  // the lantern's warm pool on the quarterdeck at midnight (a spot so it lights Tom's face and the deck)
  const lampKey = new THREE.PointLight(0xffa050, 0, 9, 1.6); ship.group.add(lampKey);
  const moonKey = new THREE.DirectionalLight(0x9ab0ff, 0); scene.add(moonKey, moonKey.target);
  const ocean = S.ocean;
  return {
    ...S, ship, merchant, msail, bay, navy, P, extras, props, sunGlow, lampKey, moonKey,
    // keep the 700 m ocean mesh under the ship (snapped to its vertex spacing so the waves don't swim)
    follow(x, z) { const st = 700 / 320; ocean.position.set(Math.round(x / st) * st, 0, Math.round(z / st) * st); U.uIsleBox.value.set(Math.round(x / 64) * 64 - 160, Math.round(z / 64) * 64 - 160, 320, 320); },
  };
}

// ===================================================================== inside
export const BERTH = { L: 14, W: 6.2, H: 1.95 };   // the berth deck room (origin at the floor centre; ladder at +x end)
export const LADDER = { x: 5.2, z: 0 };            // foot of the ladder up to the hatch
export const MESS = { x: 1.6, z: 0.0 };            // mess table (long, along x)
export const POWDER = { x: -5.6, z: 0 };           // the powder room at the -x end
export const CABIN = { x: 40, z: 0, W: 5.0, D: 4.6, H: 2.15 }; // stern windows at -x (aft), door at +x
export function buildInside() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const rnd = mulberry32(17);
  const plank = woodTexture({ seed: 33, base: [118, 86, 58], planks: 10 }).clone(); plank.needsUpdate = true; plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 1);
  const floorM = std({ map: plank, roughness: 0.9 });
  const wallM = std({ map: woodTexture({ seed: 34, base: [96, 66, 42], planks: 8 }), roughness: 0.85 });
  const beamM = std({ map: woodTexture({ seed: 35, base: [70, 48, 30], planks: 3 }), roughness: 0.8 });
  const canvasM = std({ color: 0xb4a482, roughness: 1, side: THREE.DoubleSide });
  const blanketM = [0x5a4a3a, 0x6a3a2a, 0x3a4a5a, 0x5a5a4a].map((c) => std({ color: c, roughness: 1 }));
  const box = (w, h, d, x, y, z, m, parent = scene, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; parent.add(b); return b; };

  // ---------------- berth deck: floor, curving hull sides, a low beamed ceiling with the hatch
  const B = new THREE.Group(); scene.add(B);
  const { L, W, H } = BERTH;
  box(L, 0.1, W, 0, -0.05, 0, floorM, B);
  // ceiling in two parts around the hatch opening (x 4.6..6.0, z -0.8..0.8)
  const hx0 = 4.6, hx1 = 6.0, hz = 0.8;
  box(hx0 + L / 2, 0.1, W, (-L / 2 + hx0) / 2, H + 0.05, 0, beamM, B);
  box(L / 2 - hx1, 0.1, W, (hx1 + L / 2) / 2, H + 0.05, 0, beamM, B);
  for (const s of [-1, 1]) box(hx1 - hx0, 0.1, W / 2 - hz, (hx0 + hx1) / 2, H + 0.05, s * (hz + (W / 2 - hz) / 2), beamM, B);
  // the hatch shaft: four short walls and a bright sky above
  for (const s of [-1, 1]) { box(hx1 - hx0, 0.6, 0.06, (hx0 + hx1) / 2, H + 0.4, s * (hz + 0.03), beamM, B); box(0.06, 0.6, 2 * hz, s > 0 ? hx1 + 0.03 : hx0 - 0.03, H + 0.4, 0, beamM, B); }
  const skyM = new THREE.MeshBasicMaterial({ color: 0xfff2d8 }); const skyQ = new THREE.Mesh(new THREE.PlaneGeometry(hx1 - hx0, 2 * hz), skyM); skyQ.rotation.x = Math.PI / 2; skyQ.position.set((hx0 + hx1) / 2, H + 0.68, 0); B.add(skyQ);
  // deck beams across, hanging knees at the sides
  for (let x = -L / 2 + 0.6; x < L / 2; x += 1.1) { if (x > hx0 - 0.1 && x < hx1 + 0.1) continue; box(0.16, 0.18, W, x, H - 0.09, 0, beamM, B); }
  // the sides lean in toward the floor (the hull), planked
  for (const s of [-1, 1]) { const w = box(L, H + 0.3, 0.12, 0, H / 2, s * (W / 2 + 0.06), wallM, B); w.rotation.x = s * 0.1; }
  box(0.12, H + 0.2, W, -L / 2 - 0.06, H / 2, 0, wallM, B); box(0.12, H + 0.2, W, L / 2 + 0.06, H / 2, 0, wallM, B);
  // knees and a few hull ribs
  for (let x = -L / 2 + 0.6; x < L / 2; x += 2.2) for (const s of [-1, 1]) box(0.14, H, 0.14, x, H / 2, s * (W / 2 - 0.12), beamM, B);
  // ladder up to the hatch
  const lad = new THREE.Group(); lad.position.set(LADDER.x, 0, LADDER.z); B.add(lad);
  for (const e of [-0.28, 0.28]) { const r = box(0.07, 2.9, 0.07, 0.35, 1.3, e, beamM, lad); r.rotation.z = 0.38; }
  for (let k = 1; k <= 7; k++) { const y = k * 0.3; box(0.22, 0.04, 0.6, 0.35 + Math.tan(0.38) * (1.3 - y) * -1 + 0.0, y, 0, beamM, lad); }
  // hammocks: two rows slung between the beams, most with a sleeper; hammock[0] is yours (low, by the table)
  const hammocks = [];
  const hamGeo = (() => { const g = new THREE.CylinderGeometry(0.34, 0.34, 1.9, 16, 8, true, Math.PI * 0.5, Math.PI); g.rotateZ(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, p.getY(i) - (1 - (x / 0.95) ** 2) * 0.22); } g.computeVertexNormals(); return g; })();
  const slots = [];
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) slots.push([-5.2 + k * 1.15, s * 1.75]);
  slots.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 1.32 + (i % 3 === 0 ? -0.08 : 0.05 * (i % 2)), z); g.rotation.y = Math.PI / 2; B.add(g);
    const piv = new THREE.Group(); g.add(piv);
    const hm = new THREE.Mesh(hamGeo, canvasM); hm.castShadow = hm.receiveShadow = true; piv.add(hm);
    // ropes to the beam
    for (const e of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.75, 5), beamM); r.position.set(e * 1.12, 0.3, 0); r.rotation.z = e * 0.9; piv.add(r); }
    // a sleeper: a long blanketed lump and a head (most of them)
    if (i > 1 && rnd() < 0.8) { const lump = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.15, 6, 16), blanketM[i % 4]); lump.rotation.z = Math.PI / 2; lump.scale.set(1, 1, 0.8); lump.position.set(-0.05, -0.1, 0); lump.castShadow = true; piv.add(lump);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), std({ color: [0xc89070, 0x8a5a3c, 0xe0b090, 0x6a4430][i % 4], roughness: 0.7 })); hd.position.set(0.76, -0.02, 0); piv.add(hd); }
    hammocks.push({ g, piv, ph: rnd() * 6 });
  });
  // mess table + benches (the table runs along x, benches each side)
  const mess = new THREE.Group(); mess.position.set(MESS.x, 0, MESS.z); B.add(mess);
  box(3.2, 0.07, 0.9, 0, 0.74, 0, beamM, mess);
  for (const ex of [-1.4, 1.4]) for (const ez of [-0.35, 0.35]) box(0.08, 0.72, 0.08, ex, 0.36, ez, beamM, mess);
  for (const s of [-1, 1]) { box(3.0, 0.06, 0.32, 0, 0.44, s * 0.78, beamM, mess); for (const ex of [-1.3, 1.3]) box(0.07, 0.42, 0.25, ex, 0.21, s * 0.78, beamM, mess); }
  // biscuits, mugs on the table
  const biscuitM = std({ color: 0xc8a070, roughness: 0.95 }), mugM = std({ color: 0x5a3c24, roughness: 0.5 });
  const biscuits = [];
  for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 20), biscuitM); b.position.set(-1.2 + k * 0.48, 0.775 + 0.011 + 0.002, (k % 2 ? 0.25 : -0.25)); b.castShadow = true; mess.add(b); biscuits.push(b); }
  for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.12, 16), mugM); m.position.set(-1.0 + k * 0.5, 0.775 + 0.06 + 0.002, (k % 2 ? -0.18 : 0.18)); m.castShadow = true; mess.add(m); }
  // the biscuit in your hand + weevils (tiny dark specks that fall when you knock it)
  const myBiscuit = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 20), biscuitM); myBiscuit.castShadow = true; scene.add(myBiscuit);
  const weevilM = std({ color: 0x140c08, roughness: 0.6 });
  const weevils = Array.from({ length: 6 }, () => { const w = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.008, 3, 6), weevilM); scene.add(w); return w; });
  // the powder room: kegs stacked behind a canvas screen at the -x end, one lantern behind glass
  const kegG = new THREE.CylinderGeometry(0.2, 0.2, 0.42, 20);
  const kegs = [];
  for (let k = 0; k < 10; k++) { const kk = new THREE.Mesh(kegG, beamM); kk.position.set(POWDER.x - 0.9 + (k % 4) * 0.45, 0.21 + Math.floor(k / 4) * 0.42 + 0.001 * Math.floor(k / 4), -1.6 + (k % 2) * 0.1); kk.castShadow = kk.receiveShadow = true; B.add(kk); kegs.push(kk); }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.7, 8, 6), canvasM); screen.position.set(POWDER.x + 1.0, 0.92, 1.2); screen.rotation.y = Math.PI / 2 - 0.3; B.add(screen);
  const cartridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 16), std({ color: 0xd8ccae, roughness: 1 })); cartridge.castShadow = true; scene.add(cartridge);
  // lights: lanterns on the beams, the hatch's sun shaft, a little fill
  const lanterns = [[-3.5, -0.4], [1.6, 0.4], [-6.0, 0.6]].map(([x, z]) => { const l = buildLantern({ intensity: 3, distance: 7 }); l.group.position.set(x, H - 0.12, z); l.group.scale.setScalar(0.7); B.add(l.group); return l; });
  const hemiB = new THREE.HemisphereLight(0x8a7a6a, 0x1a120c, 0.25); scene.add(hemiB);
  const shaft = new THREE.SpotLight(0xfff0d0, 0, 12, 0.35, 0.5, 1.0); shaft.position.set((hx0 + hx1) / 2 + 0.6, H + 4, 0.2); shaft.target.position.set((hx0 + hx1) / 2 - 0.4, 0, 0); shaft.castShadow = true; shaft.shadow.mapSize.set(1024, 1024); shaft.shadow.bias = -0.0005; scene.add(shaft, shaft.target);
  const shaftGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, H + 0.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  shaftGlow.position.set((hx0 + hx1) / 2 - 0.2, H / 2 + 0.1, 0); shaftGlow.rotation.z = 0.12; B.add(shaftGlow);

  // ---------------- the captain's cabin at x = 40: stern windows (aft = -x), table, books, door at +x
  const C = new THREE.Group(); C.position.set(CABIN.x, 0, CABIN.z); scene.add(C);
  const cw = CABIN.W, cd = CABIN.D, ch = CABIN.H;
  box(cd, 0.1, cw, 0, -0.05, 0, floorM, C); box(cd, 0.1, cw, 0, ch + 0.05, 0, beamM, C);
  for (let x = -cd / 2 + 0.5; x < cd / 2; x += 0.9) box(0.14, 0.14, cw, x, ch - 0.07, 0, beamM, C);
  for (const s of [-1, 1]) box(cd, ch, 0.12, 0, ch / 2, s * (cw / 2 + 0.06), wallM, C);
  // the stern wall with a row of five windows; the bright day behind them
  const sw = new THREE.Shape(); sw.moveTo(-cw / 2, 0); sw.lineTo(cw / 2, 0); sw.lineTo(cw / 2, ch); sw.lineTo(-cw / 2, ch); sw.lineTo(-cw / 2, 0);
  for (let k = 0; k < 5; k++) { const z = -cw / 2 + 0.55 + k * (cw - 1.1) / 4, h = new THREE.Path(); h.moveTo(z - 0.36, 0.9); h.lineTo(z + 0.36, 0.9); h.lineTo(z + 0.36, 1.75); h.lineTo(z - 0.36, 1.75); h.lineTo(z - 0.36, 0.9); sw.holes.push(h); }
  const swG = new THREE.ExtrudeGeometry(sw, { depth: 0.14, bevelEnabled: false }); swG.rotateY(Math.PI / 2);
  const stern = new THREE.Mesh(swG, wallM); stern.position.set(-cd / 2 - 0.14, 0, 0); stern.castShadow = stern.receiveShadow = true; C.add(stern);
  // window bars (muntins)
  for (let k = 0; k < 5; k++) { const z = -cw / 2 + 0.55 + k * (cw - 1.1) / 4; box(0.03, 0.85, 0.03, -cd / 2 - 0.07, 1.325, z, beamM, C); box(0.03, 0.03, 0.72, -cd / 2 - 0.07, 1.325, z, beamM, C); }
  const outsideM = new THREE.MeshBasicMaterial({ color: 0xcfe6f6 });
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(cw + 2, 3), outsideM); outside.position.set(-cd / 2 - 1.2, 1.3, 0); outside.rotation.y = Math.PI / 2; C.add(outside);
  // the front wall with the door (door leaf hinged on its -z edge)
  const fw = new THREE.Shape(); fw.moveTo(-cw / 2, 0); fw.lineTo(cw / 2, 0); fw.lineTo(cw / 2, ch); fw.lineTo(-cw / 2, ch); fw.lineTo(-cw / 2, 0);
  const dh = new THREE.Path(); dh.moveTo(-0.45, 0); dh.lineTo(0.45, 0); dh.lineTo(0.45, 1.75); dh.lineTo(-0.45, 1.75); dh.lineTo(-0.45, 0); fw.holes.push(dh);
  const fwG = new THREE.ExtrudeGeometry(fw, { depth: 0.12, bevelEnabled: false }); fwG.rotateY(Math.PI / 2);
  const front = new THREE.Mesh(fwG, wallM); front.position.set(cd / 2, 0, 0); front.castShadow = front.receiveShadow = true; C.add(front);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), new THREE.MeshBasicMaterial({ color: 0xf6e8c8 })); beyond.position.set(cd / 2 + 0.6, 1.0, 0); beyond.rotation.y = -Math.PI / 2; C.add(beyond); // daylight on deck beyond the door
  const doorPiv = new THREE.Group(); doorPiv.position.set(cd / 2 + 0.02, 0, 0.44); C.add(doorPiv);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.73, 0.87), std({ map: woodTexture({ seed: 12, base: [92, 60, 38], planks: 4, vertical: true }), roughness: 0.75 })); leaf.position.set(0, 0.875, -0.435); leaf.castShadow = true; doorPiv.add(leaf);
  // table, chair, maps, telescope, rum, the logbook and the old crew list
  const table = new THREE.Group(); table.position.set(-0.5, 0, 0); C.add(table);
  box(1.3, 0.07, 2.0, 0, 0.78, 0, beamM, table);
  for (const ex of [-0.55, 0.55]) for (const ez of [-0.88, 0.88]) box(0.08, 0.76, 0.08, ex, 0.38, ez, beamM, table);
  const TOP = 0.815;
  const mapTex = (() => { const c = canvas(1024, 768); parchment(c, 71, 0.4); const ctx = c.getContext('2d'); ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(120, 600); ctx.bezierCurveTo(300, 420, 420, 520, 560, 380); ctx.bezierCurveTo(700, 240, 820, 300, 900, 160); ctx.stroke(); ctx.font = '64px Georgia'; ctx.fillStyle = 'rgba(40,24,12,0.85)'; ctx.fillText('Sandy Bay', 600, 460); ctx.beginPath(); ctx.arc(640, 500, 40, 0, 7); ctx.stroke(); return toTex(c); })();
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.75), std({ map: mapTex, roughness: 0.95 })); map.rotation.x = -Math.PI / 2; map.rotation.z = 0.15; map.position.set(-0.1, TOP + 0.002, -0.4); map.receiveShadow = true; table.add(map);
  const brass = std({ color: 0xb08a3c, metalness: 0.85, roughness: 0.3 });
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.8, 20), brass); scope.rotation.z = Math.PI / 2; scope.rotation.y = 0.5; scope.position.set(0.25, TOP + 0.05, 0.55); scope.castShadow = true; table.add(scope);
  const rum = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.26, 20), std({ color: 0x2a3a1a, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })); rum.position.set(-0.4, TOP + 0.13, 0.7); table.add(rum);
  const book = (w, d, h, color, map) => { const g = new THREE.Group(); const cov = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(map ? { map, roughness: 0.85 } : { color, roughness: 0.8 })); cov.position.y = h / 2; cov.castShadow = true; g.add(cov); const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.012, h - 0.008, d - 0.01), std({ color: 0xe8dcc0, roughness: 1 })); pages.position.set(0.004, h / 2, 0); g.add(pages); return g; };
  const logbook = book(0.24, 0.32, 0.045, 0x4a2a18); logbook.position.set(0.2, TOP + 0.001, 0.05); table.add(logbook);
  const oldCover = (() => { const c = canvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#3c3024'; x.fillRect(0, 0, 512, 512);
    let sd = 17; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '20,14,8' : '90,74,56'},${0.05 + 0.08 * r()})`; x.beginPath(); x.arc(r() * 512, r() * 512, 2 + 14 * r(), 0, 7); x.fill(); }
    for (let i = 0; i < 4; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(200,190,170,0)'); g.addColorStop(0.8, 'rgba(200,190,170,0.05)'); g.addColorStop(0.95, 'rgba(200,190,170,0.14)'); g.addColorStop(1, 'rgba(200,190,170,0)'); x.save(); x.translate(r() * 512, r() * 512); const rr = 50 + 110 * r(); x.scale(rr, rr * (0.7 + 0.3 * r())); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); } // soft salt tide-marks
    x.strokeStyle = 'rgba(150,120,90,0.35)'; x.lineWidth = 2; for (let i = 0; i < 7; i++) { let px = r() * 512, py = r() * 512; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (r() - 0.5) * 60; py += (r() - 0.5) * 60; x.lineTo(px, py); } x.stroke(); } // cracks
    return toTex(c); })();
  const oldBook = book(0.26, 0.34, 0.06, 0x3a3226, oldCover); oldBook.position.set(0.21, TOP + 0.001, 0.04); table.add(oldBook); // under the logbook (logbook lifted onto it in the shots)
  // the open crew list (pages with names; the last legible line is Thomas Wick's)
  const listTex = (() => { const c = canvas(1024, 720); parchment(c, 81, 0.7); const ctx = c.getContext('2d'); ctx.fillStyle = 'rgba(30,18,10,0.9)';
    ctx.font = 'italic 54px Georgia'; ctx.fillText('Black Kestrel. Her Company. 1705', 60, 90);
    const rows = [['Jn. Hale, gunner', 'Paid off'], ['Wm. Pratt', 'Fever'], ['Ed. Cole', 'Hanged, Nassau'], ['Sam. Dyer', 'Paid off'], ['Rich. Oakes', 'Fever']];
    ctx.font = '40px Georgia'; rows.forEach(([a, b], i) => { ctx.fillText(a, 70, 180 + i * 64); ctx.fillText(b, 640, 180 + i * 64); });
    ctx.font = 'bold 46px Georgia'; ctx.fillText('Thos. Wick, ship\'s boy, 12', 70, 530); ctx.font = 'italic 40px Georgia'; ctx.fillText('Lost from the mainmast', 70, 600); ctx.fillText('Midsummer night', 70, 660);
    return toTex(c); })();
  const openList = new THREE.Group(); openList.visible = false; table.add(openList);
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.35), std({ map: listTex, roughness: 0.95 })); pg.rotation.x = -Math.PI / 2; pg.position.y = 0.022; openList.add(pg);
  const pgBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.02, 0.36), std({ color: 0x3a3226, roughness: 0.8 })); pgBase.position.y = 0.01; openList.add(pgBase);
  openList.position.set(0.15, TOP + 0.001, -0.05); openList.rotation.y = Math.PI / 2;
  const chair = new THREE.Group(); chair.position.set(-1.25, 0, 0); C.add(chair);
  box(0.45, 0.06, 0.45, 0, 0.46, 0, beamM, chair); box(0.06, 0.6, 0.45, -0.2, 0.76, 0, beamM, chair);
  for (const ex of [-0.18, 0.18]) for (const ez of [-0.18, 0.18]) box(0.05, 0.44, 0.05, ex, 0.22, ez, beamM, chair);
  // cabin light: the sun through the stern windows (casting the window grid onto the floor), warm fill
  const winSun = new THREE.DirectionalLight(0xfff0d8, 0); winSun.position.set(CABIN.x - 8, 5, 1.5); winSun.target.position.set(CABIN.x, 0.6, 0);
  winSun.castShadow = true; winSun.shadow.mapSize.set(2048, 2048); winSun.shadow.bias = -0.0004; winSun.shadow.normalBias = 0.02;
  const wc = winSun.shadow.camera; wc.left = wc.bottom = -4; wc.right = wc.top = 4; wc.near = 1; wc.far = 20; scene.add(winSun, winSun.target);
  const cabFill = new THREE.PointLight(0xffd8a8, 0, 8, 1.5); cabFill.position.set(CABIN.x + 0.8, 1.9, 0); scene.add(cabFill);
  const dust = new THREE.Mesh(new THREE.BoxGeometry(cd, 0.8, 0.6), new THREE.MeshBasicMaterial({ color: 0xffe8c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); dust.position.set(CABIN.x - 0.4, 1.2, 0.3); dust.rotation.z = -0.5; scene.add(dust);

  const { P, extras } = makePeople(scene);
  return {
    scene, B, C, hammocks, mess, biscuits, myBiscuit, weevils, kegs, cartridge, lanterns, hemiB, shaft, shaftGlow, skyM,
    doorPiv, table, map, logbook, oldBook, openList, winSun, cabFill, dust, outsideM, P, extras, TOP,
    update(t, { sway = 1 } = {}) {
      hammocks.forEach(({ piv, ph }) => { piv.rotation.x = Math.sin(t * 0.7 + ph) * 0.06 * sway; });
      lanterns.forEach((l, k) => { l.pivot.rotation.z = Math.sin(t * 0.8 + k) * 0.07 * sway; });
    },
  };
}

export async function buildWorld() { return { sea: buildSea(), inside: buildInside() }; }
