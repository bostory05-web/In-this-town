// Episode 006 props: the people of Skerra Rock, the keepers' kitchen (the set table, the stopped
// clock, three coat hooks and one coat), the keepers' log, the spiral stair, a hand lantern and a horn.
//
// No-z-fight rules used here:
//  · everything that rests on something is sunk into it by >= 2 mm (plates into the table, food into
//    the plates, the log into the desk, the clock into the wall); nothing lies flush
//  · the room's walls are separate boxes that overlap at the corners by their thickness (no shared faces)
import * as THREE from 'three';
import { mulberry32, makeNoise2, clamp, lerp } from '../util.js';
import { std, shadowed, buildCandle } from '../builders.js';
import { canvas, toTex, cached, woodTexture, parchment, radialGlowTexture } from '../textures.js';
import { buildPerson } from '../people.js';
import { buildHandLantern } from '../ep5/props.js';
import { limewashTexture } from './rock.js';
export { buildHandLantern };

export const SCALE = 1.1;
export const CAST6 = {
  // you: seventeen, a deckhand on the Kittiwake
  you: { name: 'You', opts: { skin: 0xe6b494, hair: 0x6a4424, hairStyle: 'short', iris: 0x4a6a7a, nose: 'button', coat: 0x2a3348, coatLen: 0.42, shirt: 0xcfc4ae, stripes: null, trousers: 0x3e3a36, hat: 'flat', hatColor: 0x5a5248, scarf: 0x8a2a24, build: 0.84, height: 0.88, sleeves: 'long' } },
  // Captain Reid of the Kittiwake: grey beard, navy pea coat, peaked cap
  reid: { name: 'Captain Reid', opts: { skin: 0xd49c7c, hair: 0x9a948c, hairStyle: 'short', beard: 0xb0aaa2, beardStyle: 'full', iris: 0x3a4a5a, nose: 'bulb', coat: 0x1a2030, coatLen: 0.62, trim: 0xb89040, shirt: 0xe0d8c8, trousers: 0x22242a, hat: 'peaked', hatColor: 0x161a26, badge: true, scarf: 0x3a3a40, build: 1.12, belly: 0.3, height: 1.02, sleeves: 'long' } },
  // Joseph, the relief keeper: thirties, dark hair and moustache, keeper's uniform
  joseph: { name: 'Joseph, the relief keeper', opts: { skin: 0xd8a888, hair: 0x2a1a12, hairStyle: 'short', beard: 0x2a1a12, beardStyle: 'mustache', iris: 0x3a2a1a, nose: 'hook', coat: 0x1c2236, coatLen: 0.55, trim: 0xc8a040, shirt: 0xe6e0d4, trousers: 0x1e2028, hat: 'peaked', hatColor: 0x1a2030, badge: true, build: 0.96, height: 1.0, sleeves: 'long' } },
  // the three keepers (seen in the photograph, and at the lamp)
  donald: { name: 'Old Donald, principal keeper', opts: { skin: 0xd0a080, hair: 0xe4e0d8, hairStyle: 'short', beard: 0xe8e4dc, beardStyle: 'full', iris: 0x5a6a7a, nose: 'bulb', shirt: 0xe6e0d0, vest: 0x2a2a30, trousers: 0x1e2028, build: 1.0, belly: 0.25, height: 0.98, sleeves: 'long' } },
  thomas: { name: 'Thomas', opts: { skin: 0xc89474, hair: 0x5a3a22, hairStyle: 'short', beard: 0x5a3a22, beardStyle: 'full', iris: 0x3a2a1a, nose: 'bulb', coat: 0x1a1e18, coatLen: 0.75, shirt: 0xd8d0c0, trousers: 0x22242a, hat: 'wide', hatColor: 0x1e2218, build: 1.08, height: 1.03, sleeves: 'long' } },
  james: { name: 'James', opts: { skin: 0xe0b090, hair: 0xb08040, hairStyle: 'short', iris: 0x4a6a4a, nose: 'button', coat: 0x1a1e18, coatLen: 0.75, shirt: 0xd8d0c0, trousers: 0x22242a, hat: 'wide', hatColor: 0x1e2218, build: 0.9, height: 0.97, sleeves: 'long' } },
};
export const KEEPERS = ['donald', 'thomas', 'james'];
export function castMember(id) {
  const p = buildPerson(CAST6[id].opts);
  p.h = (CAST6[id].opts.height || 1) * SCALE; p.group.scale.setScalar(p.h); p.id = id;
  return p;
}

// the drowned look: wet, pale, cold. A shader tint on every material (no extra layer), amount 0..1.
export function drown(obj, amt = 1) {
  const seen = new Set();
  obj.traverse((m) => {
    if (!m.material) return;
    for (const mt of [].concat(m.material)) {
      if (seen.has(mt) || mt.isShaderMaterial || mt.isMeshBasicMaterial || mt.isSpriteMaterial) continue; seen.add(mt);
      const u = { uDrown: { value: amt } }; mt.userData.drown = u;
      const prev = mt.onBeforeCompile;
      mt.onBeforeCompile = (sh, r) => {
        if (prev) prev(sh, r); Object.assign(sh.uniforms, u);
        sh.fragmentShader = 'uniform float uDrown;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
          { float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            vec3 cold = vec3(0.3, 0.4, 0.44) * (0.3 + 0.8 * l);
            diffuseColor.rgb = mix(diffuseColor.rgb, cold, 0.62 * uDrown); }
          #include <emissivemap_fragment>`);
      };
      const key = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : () => '';
      mt.customProgramCacheKey = () => key() + '|drown';
      if ('roughness' in mt) mt.roughness = Math.min(mt.roughness, 0.45); // wet
      mt.needsUpdate = true;
    }
  });
}
export function setDrown(obj, amt) { obj.traverse((m) => { if (m.material) for (const mt of [].concat(m.material)) if (mt.userData.drown) mt.userData.drown.uDrown.value = amt; }); }

// ------------------------------------------------------------------ the keepers' log
export const LOG_LINES = [
  ['12th Dec.', 'Wind NW, strong. Light lit 4.10 pm.'],
  ['13th Dec.', 'Gale. Sea very high. Light lit 4.05.'],
  ['14th Dec.', 'Storm. Thomas unwell. James quiet.'],
  ['15th Dec.', 'Storm. Never seen such seas.'],
  ['', 'Something in the water, below the landing.'],
  ['', 'Thomas says it is only the waves.'],
  ['', 'I do not think it is the waves.'],
];
export function logTexture(kept = false) {
  return cached('log6' + kept, () => {
    const W = 1024, H = 720, c = canvas(W, H), ctx = c.getContext('2d');
    parchment(c, 61, 0.35);
    ctx.fillStyle = 'rgba(140,40,30,0.55)'; ctx.fillRect(W / 2 - 2, 0, 4, H);
    // left page: the printed header and the ruled columns
    for (const [x0, x1] of [[40, W / 2 - 30], [W / 2 + 30, W - 40]]) {
      ctx.strokeStyle = 'rgba(60,70,110,0.35)'; ctx.lineWidth = 1.5;
      for (let y = 120; y < H - 30; y += 52) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(140,40,30,0.4)'; ctx.beginPath(); ctx.moveTo(x0 + 120, 70); ctx.lineTo(x0 + 120, H - 30); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(40,30,25,0.8)'; ctx.font = '26px FellSC'; ctx.textAlign = 'center';
    ctx.fillText('SKERRA ROCK  ·  KEEPERS’ LOG', W / 4, 52); ctx.fillText('DECEMBER 1900', W * 0.75, 52);
    ctx.textAlign = 'left';
    const ink = 'rgba(28,22,40,0.92)';
    // Donald's hand: neat and careful (left page: the first entries; right page: the 15th)
    const r = mulberry32(5);
    const hand = (txt, x, y, size, col, jit = 0.6) => { ctx.font = `${size}px Hand`; ctx.fillStyle = col; let xx = x; for (const ch of txt) { ctx.fillText(ch, xx, y + (r() - 0.5) * jit); xx += ctx.measureText(ch).width; } };
    LOG_LINES.slice(0, 3).forEach(([d, t], k) => { hand(d, 48, 112 + k * 104, 30, ink); hand(t, 48, 112 + k * 104 + 50, 30, ink); });
    LOG_LINES.slice(3).forEach(([d, t], k) => { if (d) hand(d, W / 2 + 40, 112 + k * 52, 30, ink); hand(t, W / 2 + (d ? 168 : 40), 112 + k * 52, 30, ink); });
    if (kept) { // a different hand, below: shaky, pressing hard
      ctx.save(); ctx.translate(W / 2 + 70, 112 + 6 * 52 + 70); ctx.rotate(-0.04);
      ctx.font = '58px Caveat'; ctx.fillStyle = 'rgba(15,12,20,0.95)';
      const s = 'Light kept.'; let xx = 0; for (const ch of s) { ctx.fillText(ch, xx, (r() - 0.5) * 6); xx += ctx.measureText(ch).width + 1; }
      ctx.restore();
    }
    const t = toTex(c); t.anisotropy = 8; return t;
  });
}
export const BOOK = { w: 0.5, d: 0.35 };
export function buildLog() { // an open ledger: two pages with a slight curl, on a dark cover; origin at the cover's underside
  const g = new THREE.Group();
  const cover = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BOOK.w + 0.03, 0.02, BOOK.d + 0.025), std({ color: 0x3a1a12, roughness: 0.7 }))); cover.position.y = 0.01; g.add(cover);
  const pg = new THREE.PlaneGeometry(BOOK.w, BOOK.d, 24, 2); pg.rotateX(-Math.PI / 2);
  const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / (BOOK.w / 2); pp.setY(i, 0.012 * (1 - Math.abs(x)) ** 0.5 * (Math.abs(x) > 0.02 ? 1 : 0.2) + 0.004 * Math.abs(x)); }
  pg.computeVertexNormals();
  const mat = std({ map: logTexture(false), roughness: 0.9 });
  const pages = shadowed(new THREE.Mesh(pg, mat), false, true); pages.position.y = 0.021; g.add(pages);
  const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BOOK.w - 0.01, 0.012, BOOK.d - 0.012), std({ color: 0xe4d8b8 }))); block.position.y = 0.022; g.add(block);
  g.userData.pages = pages; g.userData.setKept = (k) => { pages.material.map = logTexture(k); pages.material.needsUpdate = true; };
  return g;
}

// ------------------------------------------------------------------ kitchen furniture
function chair(wood) {
  const g = new THREE.Group();
  const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.42), wood)); seat.position.y = 0.46; g.add(seat);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.045), wood)); l.position.set(x, 0.23, z); g.add(l); }
  for (const x of [-0.19, 0.19]) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.5, 0.045), wood)); b.position.set(x, 0.72, -0.18); g.add(b); }
  for (const y of [0.66, 0.92]) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.03), wood)); b.position.set(0, y, -0.18); g.add(b); }
  return g;
}
function plate(food) { // a white plate sunk 2 mm into the table; food sunk into the plate
  const g = new THREE.Group();
  const china = std({ color: 0xf2efe8, roughness: 0.25 });
  const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.022, 32), china)); p.position.y = 0.009; g.add(p);
  const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.006, 6, 32), std({ color: 0x2a4a8a, roughness: 0.3 }))); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02; g.add(rim);
  if (food) {
    const meat = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), std({ color: 0x6a3a22, roughness: 0.6 }))); meat.scale.set(1.3, 0.45, 0.9); meat.position.set(-0.03, 0.03, 0.01); g.add(meat);
    const pot = std({ color: 0xd8c08a, roughness: 0.55 });
    for (const [x, z, s] of [[0.05, -0.04, 1], [0.065, 0.035, 0.85], [0.01, 0.06, 0.9]]) { const m = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.03 * s, 12, 10), pot)); m.scale.y = 0.8; m.position.set(x, 0.03, z); g.add(m); }
  }
  return g;
}
function wallClock() { // origin at the back, face toward +z
  const g = new THREE.Group();
  const caseM = std({ color: 0x4a2a16, roughness: 0.5 });
  const box = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.12), caseM)); box.position.set(0, -0.2, 0.06); g.add(box);
  const bezel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 40), std({ color: 0xa08040, metalness: 0.8, roughness: 0.3 }))); bezel.rotation.x = Math.PI / 2; bezel.position.set(0, 0.15, 0.13); g.add(bezel);
  const fc = canvas(256, 256), x = fc.getContext('2d');
  x.fillStyle = '#efe6d0'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.fillStyle = '#1a1410'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '26px Fell';
  for (let h = 1; h <= 12; h++) { const a = h / 12 * Math.PI * 2; x.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][h - 1], 128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); }
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), std({ map: toTex(fc), roughness: 0.6 })); face.position.set(0, 0.15, 0.158); g.add(face);
  // stopped at twenty past four (the hour the light should have been lit)
  const hand = (len, w, ang, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.004), std({ color: 0x0e0c0a })); m.geometry.translate(0, len / 2 - 0.015, 0); m.position.set(0, 0.15, z); m.rotation.z = -ang; g.add(m); return m; };
  hand(0.1, 0.012, (4 + 20 / 60) / 12 * Math.PI * 2, 0.163); hand(0.145, 0.008, 20 / 60 * Math.PI * 2, 0.167);
  const glassW = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshBasicMaterial({ color: 0x1a120c })); glassW.position.set(0, -0.38, 0.121); g.add(glassW);
  const pend = new THREE.Group(); pend.position.set(0, -0.2, 0.1); g.add(pend);
  const rod = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.3, 0.004), std({ color: 0x8a7030, metalness: 0.8 })); rod.position.y = -0.15; pend.add(rod);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.008, 24), std({ color: 0xb09040, metalness: 0.9, roughness: 0.25 })); bob.rotation.x = Math.PI / 2; bob.position.y = -0.3; pend.add(bob);
  g.userData.pend = pend;
  return g;
}
function oilskinCoat(color = 0x1a1e18) { // a long coat hanging from a hook (origin at the hook point)
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
  const pts = [[0.03, 0], [0.12, -0.06], [0.2, -0.18], [0.22, -0.5], [0.25, -0.9], [0.28, -1.15]].map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, 28); const pa = geo.attributes.position;
  for (let i = 0; i < pa.count; i++) { const z = pa.getZ(i); pa.setZ(i, z * 0.45 + (z < 0 ? 0 : 0)); const y = pa.getY(i), x = pa.getX(i); pa.setX(i, x + 0.015 * Math.sin(y * 9 + x * 20)); }
  geo.computeVertexNormals();
  const body = shadowed(new THREE.Mesh(geo, m)); g.add(body);
  for (const s of [-1, 1]) { const sl = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 10), m)); sl.position.set(s * 0.19, -0.48, 0.015); sl.rotation.z = s * 0.08; g.add(sl); }
  const hood = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), m)); hood.position.set(0, -0.05, -0.02); hood.rotation.x = Math.PI; hood.scale.z = 0.6; g.add(hood);
  return g;
}

// the kitchen: x across (door on the north wall at -z, window on the south wall), floor at y 0
export const KITCHEN = { W: 6.8, D: 4.8, H: 2.75 };
export function buildKitchen() {
  const K = KITCHEN, g = new THREE.Group();
  const plaster = std({ color: 0xf2efe6, map: limewashTexture(), roughness: 0.92 });
  const floorTex = woodTexture({ seed: 66, base: [110, 82, 56], planks: 9, dirt: 0.6 }).clone(); floorTex.needsUpdate = true; floorTex.repeat.set(2, 2);
  const floor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(K.W + 0.4, 0.1, K.D + 0.4), std({ map: floorTex, roughness: 0.85 })), false, true); floor.position.y = -0.05; g.add(floor);
  const ceil = shadowed(new THREE.Mesh(new THREE.BoxGeometry(K.W + 0.4, 0.1, K.D + 0.4), std({ color: 0xdcd6c8, roughness: 0.95 })), false, true); ceil.position.y = K.H + 0.05; g.add(ceil);
  for (let k = 0; k < 4; k++) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, K.D + 0.3), std({ color: 0x4a3420, roughness: 0.8 }))); b.position.set(-K.W / 2 + 1.0 + k * 1.6, K.H - 0.08, 0); g.add(b); }
  // walls (each a box; the long walls run past the short ones, so no faces are shared)
  const wall = (w, h, d, x, y, z) => { const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plaster)); m.position.set(x, y, z); g.add(m); return m; };
  const T = 0.25;
  // north wall (door at x = -0.45..0.5)
  wall(K.W / 2 - 0.47 + T, K.H, T, -K.W / 4 - 0.235 - T / 2, K.H / 2, -K.D / 2 - T / 2);
  wall(K.W / 2 - 0.52 + T, K.H, T, K.W / 4 + 0.26 + T / 2, K.H / 2, -K.D / 2 - T / 2);
  wall(0.99, K.H - 2.05, T, 0.025, 2.05 + (K.H - 2.05) / 2, -K.D / 2 - T / 2);
  // south wall with a window (x 0.6..1.5, y 1.0..2.1)
  wall(K.W / 2 + 0.6 + T, K.H, T + 0.02, -K.W / 4 + 0.3 - T / 2, K.H / 2, K.D / 2 + T / 2);
  wall(K.W / 2 - 1.5 + T, K.H, T + 0.02, (1.5 + K.W / 2 + T) / 2, K.H / 2, K.D / 2 + T / 2);
  wall(0.9, 1.0, T + 0.02, 1.05, 0.5, K.D / 2 + T / 2); wall(0.9, K.H - 2.1, T + 0.02, 1.05, 2.1 + (K.H - 2.1) / 2, K.D / 2 + T / 2);
  wall(T, K.H, K.D + 2 * T + 0.04, -K.W / 2 - T / 2, K.H / 2, 0); wall(T, K.H, K.D + 2 * T + 0.04, K.W / 2 + T / 2, K.H / 2, 0);
  // the window: night/day outside is an emissive plane a little beyond the glass
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), new THREE.MeshBasicMaterial({ color: 0x0a0e14 })); outside.position.set(1.05, 1.55, K.D / 2 + 0.6); outside.rotation.y = Math.PI; g.add(outside);
  const sill = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.36), std({ color: 0xe8e4d8 }))); sill.position.set(1.05, 1.02, K.D / 2 + 0.02); g.add(sill);
  const mull = std({ color: 0xe8e4d8 });
  for (const [w, h, x, y] of [[0.04, 1.1, 1.05, 1.55], [0.9, 0.04, 1.05, 1.55]]) { const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), mull)); m.position.set(x, y, K.D / 2 + 0.1); g.add(m); }
  // the door (closed), from inside
  const door = new THREE.Group(); door.position.set(-0.45, 0, -K.D / 2 - 0.02); g.add(door);
  const leaf = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.03, 0.05), std({ color: 0x2a4a5a, roughness: 0.7 }))); leaf.position.set(0.475, 1.015, 0); door.add(leaf);
  const latch = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), std({ color: 0x1a1a1a, metalness: 0.7 }))); latch.position.set(0.82, 1.0, 0.04); door.add(latch);
  // three coat hooks by the door (west of it); one coat (Donald's)
  const hooks = [];
  for (let k = 0; k < 3; k++) {
    const hx = -1.05 - k * 0.42, hy = 1.78, hz = -K.D / 2 + 0.005;
    const plate_ = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.02), std({ color: 0x1a1a1a, metalness: 0.6 }))); plate_.position.set(hx, hy, hz); g.add(plate_);
    const hk = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), std({ color: 0x1a1a1a, metalness: 0.7, roughness: 0.4 }))); hk.position.set(hx, hy - 0.02, hz + 0.035); hk.rotation.set(0, Math.PI / 2, Math.PI); g.add(hk);
    hooks.push(new THREE.Vector3(hx, hy - 0.05, hz + 0.06));
  }
  const rail = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.025), std({ color: 0x4a3420 }))); rail.position.set(-1.47, 1.78, -K.D / 2 + 0.0); g.add(rail);
  const coat = oilskinCoat(0x22261c); coat.position.copy(hooks[0]).add(new THREE.Vector3(0, 0.0, 0.1)); g.add(coat);
  // the table, set for three, and four chairs (one on its side)
  const woodT = woodTexture({ seed: 67, base: [128, 96, 64], planks: 5, dirt: 0.5 }).clone(); woodT.needsUpdate = true;
  const wood = std({ map: woodT, roughness: 0.7 });
  const table = new THREE.Group(); table.position.set(-0.2, 0, 0.35); g.add(table);
  const top = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.95), wood)); top.position.y = 0.76; table.add(top);
  for (const [x, z] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.4], [0.85, 0.4]]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.73, 0.07), wood)); l.position.set(x, 0.365, z); table.add(l); }
  const cloth_ = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.006, 0.98), std({ color: 0xe8e2d4, roughness: 0.9 })), false, true); cloth_.position.y = 0.792; table.add(cloth_);
  const TY = 0.795 - 0.002;
  const places = [[-0.6, -0.27], [0.6, -0.27], [0.0, 0.28]];
  const plates = places.map(([x, z]) => { const p = plate(true); p.position.set(x, TY, z); table.add(p); return p; });
  const bread = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), std({ color: 0xb07a3a, roughness: 0.75 }))); bread.scale.set(1.5, 0.6, 0.9); bread.position.set(0.05, TY + 0.045, -0.02); table.add(bread);
  const board = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.26), wood)); board.position.set(0.05, TY + 0.0105, -0.02); table.add(board);
  for (const [x, z] of [[-0.42, -0.3], [0.42, -0.3], [0.18, 0.32]]) { const cup = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.09, 16), std({ color: 0xe8e4dc, roughness: 0.3 }))); cup.position.set(x, TY + 0.043, z); table.add(cup); }
  const jug = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 18), std({ color: 0x8a6a3a, roughness: 0.4 }))); jug.position.set(-0.25, TY + 0.098, 0.05); table.add(jug);
  const chairs = [];
  for (const [x, z, ry] of [[-0.6, -0.78, 0], [0.6, -0.78, 0], [0.0, 1.05, Math.PI], [-1.35, 0.0, Math.PI / 2]]) { const c = chair(wood); c.position.set(x, 0, z); c.rotation.y = ry; table.add(c); chairs.push(c); }
  // the overturned chair: on its back, legs toward the door
  const fallen = chairs[1]; fallen.rotation.set(-Math.PI / 2 + 0.06, 0.35, 0); fallen.position.set(0.85, 0.215, -1.25);
  // the wall clock on the west wall
  const clock = wallClock(); clock.position.set(-K.W / 2 + 0.003, 1.95, -0.6); clock.rotation.y = Math.PI / 2; g.add(clock);
  // the range (black iron) on the east wall with a kettle; the dresser; the desk with the log and an oil lamp
  const ironM = std({ color: 0x18181a, metalness: 0.55, roughness: 0.45 });
  const range = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 1.3), ironM)); range.position.set(K.W / 2 - 0.36, 0.425, -0.9); g.add(range);
  const flue = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, K.H - 0.85, 12), ironM)); flue.position.set(K.W / 2 - 0.25, 0.85 + (K.H - 0.85) / 2, -0.9); g.add(flue);
  const kettle = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), std({ color: 0x5a4a3a, metalness: 0.7, roughness: 0.35 }))); kettle.scale.y = 0.8; kettle.position.set(K.W / 2 - 0.4, 0.85 + 0.09, -1.15); g.add(kettle);
  const dresser = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.9, 1.5), wood)); dresser.position.set(K.W / 2 - 0.24, 0.95, 1.2); g.add(dresser);
  for (let k = 0; k < 4; k++) { const p = plate(false); p.rotation.z = Math.PI / 2 - 0.12; p.position.set(K.W / 2 - 0.5, 1.4, 0.75 + k * 0.3); g.add(p); }
  const desk = new THREE.Group(); desk.position.set(-K.W / 2 + 0.45, 0, 1.3); g.add(desk);
  const dtop = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 1.3), wood)); dtop.position.y = 0.8; desk.add(dtop);
  const dbody = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.75, 0.5), wood)); dbody.position.set(0, 0.4, 0.38); desk.add(dbody);
  for (const z of [-0.6]) for (const x of [-0.37, 0.37]) { const l = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), wood)); l.position.set(x, 0.39, z); desk.add(l); }
  const log = buildLog(); log.position.set(0.04, 0.825 - 0.002, -0.08); log.rotation.y = Math.PI / 2; desk.add(log);
  const lampG = new THREE.Group(); lampG.position.set(-0.1, 0.825 - 0.002, 0.38); desk.add(lampG);
  const lbase = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 16), std({ color: 0x9a7a3a, metalness: 0.8, roughness: 0.3 }))); lbase.position.y = 0.07; lampG.add(lbase);
  const chimneyGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.22, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); chimneyGlass.position.y = 0.25; lampG.add(chimneyGlass);
  const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); lampHalo.scale.setScalar(0.8); lampHalo.position.y = 0.22; lampG.add(lampHalo);
  const lampLight = new THREE.PointLight(0xffa050, 0, 9, 1.5); lampLight.position.y = 0.25; lampG.add(lampLight);
  const setLamp = (k) => { lampLight.intensity = 4 * k; lampHalo.material.opacity = 0.55 * k; chimneyGlass.material.color.setRGB(1, 0.69, 0.38).multiplyScalar(0.15 + 1.3 * k); };
  setLamp(0);
  // a framed photograph of the keepers above the desk (texture filled in by the episode once rendered: a sepia print)
  const frame = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.44), std({ color: 0x2a1a10 }))); frame.position.set(-K.W / 2 + 0.02, 1.55, 1.3); g.add(frame);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.26), std({ color: 0x8a7a60, roughness: 0.8 })); photo.position.set(-K.W / 2 + 0.042, 1.55, 1.3); photo.rotation.y = Math.PI / 2; g.add(photo);
  return { group: g, door, coat, hooks, table, plates, chairs, fallen, clock, log, desk, setLamp, lampG, outside, range };
}

// ------------------------------------------------------------------ the spiral stair inside the tower
export const SPIRAL = { r: 2.45, steps: 76, rise: 0.2, perTurn: 16 };
export function buildSpiral() {
  const g = new THREE.Group(), S = SPIRAL;
  const plaster = std({ color: 0xe8e4da, map: limewashTexture(), roughness: 0.92, side: THREE.BackSide });
  const H = S.steps * S.rise + 2.6;
  const shell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(S.r, S.r, H, 48, 1, true), plaster), false, true); shell.position.y = H / 2 - 0.1; g.add(shell);
  const floor = shadowed(new THREE.Mesh(new THREE.CircleGeometry(S.r + 0.05, 40), std({ color: 0x4a4644, roughness: 0.9 })), false, true); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const stoneM = std({ color: 0x8a8682, roughness: 0.85 });
  // cast-iron treads cantilevered from the wall, an open well in the middle; each sunk 2 cm into the wall
  const tread = new THREE.BoxGeometry(1.25, 0.05, 0.5); tread.translate(-(1.25 / 2), 0, 0);
  const treads = shadowed(new THREE.InstancedMesh(tread, std({ color: 0x2a2a2c, metalness: 0.5, roughness: 0.5 }), S.steps));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const at = (n) => ({ a: n / S.perTurn * Math.PI * 2, y: S.rise * (n + 1) });
  for (let n = 0; n < S.steps; n++) {
    const { a, y } = at(n);
    q.setFromAxisAngle(up, -a); m4.compose(new THREE.Vector3(Math.cos(a) * (S.r + 0.02), y, Math.sin(a) * (S.r + 0.02)), q, new THREE.Vector3(1, 1, 1)); treads.setMatrixAt(n, m4);
  }
  g.add(treads);
  // the handrail: a brass tube on the inner edge
  const pts = []; for (let n = 0; n <= S.steps * 4; n++) { const k = n / 4, a = k / S.perTurn * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * (S.r - 1.22), S.rise * (k + 1) + 0.92, Math.sin(a) * (S.r - 1.22))); }
  const rail = shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), S.steps * 6, 0.022, 6), std({ color: 0xa08040, metalness: 0.8, roughness: 0.3 }))); g.add(rail);
  const balG = new THREE.CylinderGeometry(0.012, 0.012, 0.92, 5); balG.translate(0, 0.46, 0);
  const bal = shadowed(new THREE.InstancedMesh(balG, std({ color: 0x2a2a2c, metalness: 0.5 }), S.steps));
  for (let n = 0; n < S.steps; n++) { const { a, y } = at(n + 0.0); m4.compose(new THREE.Vector3(Math.cos(a + 0.2) * (S.r - 1.22), y + 0.02, Math.sin(a + 0.2) * (S.r - 1.22)), q.identity(), new THREE.Vector3(1, 1, 1)); bal.setMatrixAt(n, m4); }
  g.add(bal);
  // slit windows (dark blue night / grey day)
  const winMats = [];
  for (let k = 0; k < 4; k++) { const wm = new THREE.MeshBasicMaterial({ color: 0x0a1018 }); winMats.push(wm); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.8), wm); const a = 1.0 + k * 1.9; w.position.set(Math.cos(a) * (S.r - 0.02), 3 + k * 3.4, Math.sin(a) * (S.r - 0.02)); w.lookAt(0, w.position.y, 0); g.add(w); }
  // the hatch at the top: a square of light (the lantern room above)
  const hatchLight = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ color: 0x000000 })); hatchLight.rotation.x = Math.PI / 2; hatchLight.position.set(1.4, H - 0.12, 0.3); g.add(hatchLight);
  const ceil = shadowed(new THREE.Mesh(new THREE.CircleGeometry(S.r + 0.05, 40), std({ color: 0x2a2826, side: THREE.DoubleSide }))); ceil.rotation.x = Math.PI / 2; ceil.position.y = H - 0.1; g.add(ceil);
  void stoneM;
  return { group: g, treads, rail, winMats, hatchLight, H, at: (n) => { const { a, y } = at(n); return { a, y, x: Math.cos(a) * (S.r - 0.62), z: Math.sin(a) * (S.r - 0.62) }; } };
}

// ------------------------------------------------------------------ the captain's horn (a brass speaking trumpet)
export function buildHorn() {
  const g = new THREE.Group();
  const brass = std({ color: 0xb08a3a, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
  const cone = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.02, 0.5, 20, 1, true), brass)); cone.rotation.x = Math.PI / 2; cone.position.z = 0.25; g.add(cone);
  const mouth = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 20), brass)); mouth.position.z = 0.5; g.add(mouth);
  return g;
}
export function blanket(color = 0x6a4a3a) { // a grey-brown blanket round the shoulders: a cone shell
  const geo = new THREE.CylinderGeometry(0.16, 0.36, 0.62, 24, 1, true, Math.PI * 0.1, Math.PI * 1.8);
  return shadowed(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 1, sheen: 0.8, sheenColor: new THREE.Color(0xb09a8a), side: THREE.DoubleSide })));
}
export { buildCandle, makeNoise2, clamp, lerp };
