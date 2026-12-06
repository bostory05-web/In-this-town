// Model builders: the pirate ship, puppet characters, small boat, the creature
// and assorted props. All geometry is procedural.
import * as THREE from 'three';
import { mulberry32, smooth, lerp } from './util.js';
import { buoyancy } from './env.js';
let SEQ = 1; const seqRand = () => { const r = mulberry32(SEQ++ * 7919); return r(); };
import { woodTexture, hullTexture, sailTexture, flagTexture, radialGlowTexture, nameboardTexture } from './textures.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
const shadowed = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };

// ===================================================================== hull
export function buildHull({ L = 30, B = 8, top = 3, depth = 3.2, castle = 1.5, fore = 0.9, mat }) {
  const NU = 48, NA = 22;
  const half = (u) => {
    const f = u < 0.6 ? 0.8 + 0.2 * Math.sin((Math.PI / 2) * (u / 0.6)) : Math.pow(Math.cos((Math.PI / 2) * (u - 0.6) / 0.4), 0.8);
    return (B / 2) * Math.max(f, 0.015);
  };
  const topY = (u) => top + castle * smooth(0.25, 0.0, u) + fore * smooth(0.78, 1.0, u);
  const botY = (u) => -depth + depth * 0.4 * smooth(0.72, 1.0, u) + depth * 0.18 * smooth(0.12, 0.0, u);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, x = (u - 0.5) * L, w = half(u), t = topY(u), b = botY(u);
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI;
      const c = Math.cos(a), s = Math.sin(a);
      const z = -w * Math.sign(c) * Math.pow(Math.abs(c), 0.7);
      const y = t - (t - b) * Math.pow(s, 1.4);
      pos.push(x, y, z); uv.push(u, j / NA);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b2 = a + NA + 1;
    idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const hull = shadowed(new THREE.Mesh(g, mat));

  // transom cap
  const cap = [], capIdx = [];
  const x0 = -L / 2, t0 = topY(0), b0 = botY(0);
  cap.push(x0, (t0 + b0) / 2, 0);
  for (let j = 0; j <= NA; j++) { const k = j * 3 + 3; cap.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); if (j) capIdx.push(0, j + 1, j); void k; }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', new THREE.Float32BufferAttribute(cap, 3)); cg.setIndex(capIdx); cg.computeVertexNormals();
  return { hull, cap: new THREE.Mesh(cg, mat), half, topY, botY, L, B };
}

// Floorboards inside an open hull at height y, following the hull's inside width at that height. Small boats
// had none: the sea plane runs through every hull, so from above an open boat showed the water inside it.
// Keep the floor above the waterline (where the boat is placed) so the sea never covers it.
export function hullFloor(H, y, mat, { NU = 48, inset = 0.985 } = {}) {
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, t = H.topY(u), b = H.botY(u), x = (u - 0.5) * H.L;
    let w = 0;
    if (y > b && y < t) { const s = Math.pow((t - y) / (t - b), 1 / 1.4), c = Math.sqrt(Math.max(0, 1 - s * s)); w = H.half(u) * Math.pow(c, 0.7) * inset; }
    p.push(x, y, -w, x, y, w); uv.push(u * H.L * 0.5, 0, u * H.L * 0.5, 1);
    if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  const m = shadowed(new THREE.Mesh(g, mat), false, true); m.name = 'floor'; return m;
}

// ===================================================================== sail
class Sail {
  constructor(w, h, tex, billow) {
    this.w = w; this.h = h; this.billow = billow;
    this.geo = new THREE.PlaneGeometry(w, h, 12, 8);
    this.geo.rotateY(Math.PI / 2); // face +x (forward)
    this.base = this.geo.attributes.position.array.slice();
    this.mesh = shadowed(new THREE.Mesh(this.geo, std({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95 })), true, false);
    this.phase = seqRand() * 10;
  }
  update(t, wind) {
    const p = this.geo.attributes.position.array, b = this.base;
    for (let i = 0; i < p.length; i += 3) {
      const z = b[i + 2] / (this.w / 2), y = b[i + 1] / (this.h / 2);
      const belly = (1 - z * z) * (1 - 0.6 * ((y - 0.2) ** 2));
      const flut = Math.sin(t * 3.1 + y * 2.5 + z * 3 + this.phase) * 0.12 + Math.sin(t * 5.3 + z * 6) * 0.05;
      p[i] = b[i] + this.billow * wind * belly + flut * wind * (1 - y) * 0.6;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

// ===================================================================== lantern
export function buildLantern({ intensity = 6, distance = 16, color = 0xffa040, light = true } = {}) {
  const g = new THREE.Group();
  const pivot = new THREE.Group(); g.add(pivot);
  const metal = std({ color: 0x1a1510, metalness: 0.6, roughness: 0.5 });
  const glassMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(4) });
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.08, 6), metal); frame.position.y = -0.15;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 6), metal); roof.position.y = -0.0;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.32, 6), glassMat); glass.position.y = -0.33;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 6), metal); base.position.y = -0.52;
  pivot.add(frame, roof, glass, base);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 }));
  halo.scale.setScalar(1.6); halo.position.y = -0.33; pivot.add(halo);
  let pl = null;
  if (light) { pl = new THREE.PointLight(color, intensity, distance, 1.6); pl.position.y = -0.33; pivot.add(pl); }
  const ref = { group: g, pivot, glassMat, halo, light: pl, base: intensity, color: new THREE.Color(color) };
  ref.set = (k) => { // k: 0..1 brightness
    if (pl) pl.intensity = intensity * k;
    glassMat.color.copy(ref.color).multiplyScalar(0.05 + 4 * k);
    halo.material.opacity = 0.5 * k;
  };
  return ref;
}

// ===================================================================== ship
export function buildShip({ torn = true, seed = 3, lanterns = true, lanternLights = 2, name = 'THE BLACK REVENANT', hull = {}, flagKind = 'jolly', cannons = true } = {}) {
  const ship = new THREE.Group();
  const rnd = mulberry32(seed);
  const hullMat = std({ map: hullTexture(hull), side: THREE.DoubleSide, roughness: 0.85 });
  const H = buildHull({ mat: hullMat });
  ship.add(H.hull, H.cap);
  const { L, half, topY } = H;
  const deckDrop = 1.0;
  const deckY = (u) => topY(u) - deckDrop;
  const xAt = (u) => (u - 0.5) * L;

  // deck
  const deckTex = woodTexture({ seed: 11, base: [120, 92, 62], planks: 10, dirt: 0.7 }).clone();
  deckTex.needsUpdate = true; deckTex.repeat.set(6, 1.5);
  const NU = 40, dp = [], duv = [], di = [];
  for (let i = 0; i <= NU; i++) {
    const u = 0.01 + (i / NU) * 0.97, w = half(u) * 0.97;
    const yy = u > 0.8 ? Math.max(deckY(0.5), deckY(u) - 0.25) : deckY(0.5);
    dp.push(xAt(u), yy, -w, xAt(u), yy, w); duv.push(u, 0, u, 1);
    if (i) { const a = (i - 1) * 2; di.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  dg.setAttribute('uv', new THREE.Float32BufferAttribute(duv, 2));
  dg.setIndex(di); dg.computeVertexNormals();
  const deck = shadowed(new THREE.Mesh(dg, std({ map: deckTex, roughness: 0.9, side: THREE.DoubleSide })), false, true);
  ship.add(deck);
  const mainDeckY = deckY(0.3);

  // stern castle (captain's quarters) with a door facing forward
  const woodDark = std({ map: woodTexture({ seed: 4, base: [80, 54, 34], planks: 6, vertical: true }), roughness: 0.85 });
  const cw = half(0.12) * 1.85, cx0 = xAt(0.0), cx1 = xAt(0.22);
  const castle = shadowed(new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0, 2.6, cw), woodDark));
  castle.position.set((cx0 + cx1) / 2, mainDeckY + 1.3, 0);
  ship.add(castle);
  const qdeck = shadowed(new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0 + 0.6, 0.15, cw + 0.4), std({ map: deckTex, roughness: 0.9 })));
  qdeck.position.set((cx0 + cx1) / 2 + 0.2, mainDeckY + 2.65, 0); ship.add(qdeck);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0), std({ color: 0x1b120b }));
  door.rotation.y = Math.PI / 2; door.position.set(cx1 + 0.01, mainDeckY + 1.0, 0); ship.add(door);
  // stern windows (warm candle glow)
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.55, 0.2).multiplyScalar(1.6) });
  for (let k = -2; k <= 2; k++) {
    const wq = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), winMat);
    wq.rotation.y = -Math.PI / 2; wq.position.set(xAt(0) - 0.03, topY(0) - 1.6, k * 1.0); ship.add(wq);
  }
  // forecastle
  const fc = shadowed(new THREE.Mesh(new THREE.BoxGeometry(L * 0.14, 1.2, half(0.84) * 1.7), woodDark));
  fc.position.set(xAt(0.85), mainDeckY + 0.4, 0); ship.add(fc);

  // rails
  const railMat = std({ color: 0x3b2716, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 30; i++) { const u = 0.005 + (i / 30) * 0.985; pts.push(new THREE.Vector3(xAt(u), topY(u) + 0.05, side * half(u) * 0.985)); }
    ship.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.09, 5), railMat)));
  }

  // masts, yards, sails
  const sails = [];
  const mastMat = std({ color: 0x4a3420, roughness: 0.75 });
  const rig = [];
  const masts = [[0.32, 21, 0.78], [0.56, 26, 1.0], [0.79, 22, 0.86]];
  const mastTops = [];
  masts.forEach(([u, h, sc], mi) => {
    const x = xAt(u), y0 = mainDeckY;
    const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, h, 8), mastMat));
    m.position.set(x, y0 + h / 2, 0); ship.add(m);
    const top = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.1 * sc, 0.9 * sc, 0.25, 10), mastMat));
    top.position.set(x, y0 + h * 0.62, 0); ship.add(top);
    mastTops.push(new THREE.Vector3(x, y0 + h, 0));
    const yardH = [0.36, 0.6, 0.83, 0.97];
    const yardW = [14, 12, 9.5, 6.5].map((v) => v * sc);
    yardH.forEach((f, k) => {
      const yd = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, yardW[k], 6), mastMat));
      yd.rotation.x = Math.PI / 2; yd.position.set(x + 0.3, y0 + h * f, 0); ship.add(yd);
      if (k < yardH.length - 1) {
        const sh = h * (yardH[k + 1] - f) * 0.96, sw = (yardW[k] + yardW[k + 1]) / 2 * 0.92;
        const s = new Sail(sw, sh, sailTexture(seed * 10 + mi * 4 + k, torn), 0.9 + 0.5 * sc);
        s.mesh.position.set(x + 0.5, y0 + h * f + sh / 2, 0);
        ship.add(s.mesh); sails.push(s);
      }
      // shrouds
      for (const side of [-1, 1]) rig.push(new THREE.Vector3(x + 0.3, y0 + h * f, side * yardW[k] / 2), new THREE.Vector3(x, y0 + h * Math.min(1, f + 0.12), 0));
    });
    for (const side of [-1, 1]) for (let k = -2; k <= 2; k++) {
      const uu = u + k * 0.012;
      rig.push(new THREE.Vector3(xAt(uu), topY(uu), side * half(uu)), new THREE.Vector3(x, y0 + h * 0.62, side * 0.9 * sc));
    }
    for (const side of [-1, 1]) rig.push(new THREE.Vector3(x, y0 + h * 0.62, side * 0.9 * sc), new THREE.Vector3(x, y0 + h * 0.95, 0));
  });
  // bowsprit and stays
  const bs = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.26, 12, 6), mastMat));
  bs.rotation.z = -Math.PI / 2 + 0.32; bs.position.set(L / 2 + 3.5, topY(1) + 1.6, 0); ship.add(bs);
  const bowTip = new THREE.Vector3(L / 2 + 9, topY(1) + 3.5, 0);
  rig.push(bowTip, mastTops[2].clone().multiplyScalar(1).setY(mastTops[2].y - 2));
  rig.push(mastTops[2], mastTops[1], mastTops[1], mastTops[0]);
  rig.push(mastTops[0], new THREE.Vector3(xAt(0), topY(0) + 0.5, 0));
  // jib
  const jibGeo = new THREE.BufferGeometry().setFromPoints([bowTip, mastTops[2].clone().setY(mastTops[2].y - 8), new THREE.Vector3(L / 2 - 0.5, topY(1) + 0.3, 0)]);
  jibGeo.setAttribute('uv', new THREE.Float32BufferAttribute([1, 1, 0, 1, 0.5, 0], 2)); jibGeo.computeVertexNormals();
  const jib = shadowed(new THREE.Mesh(jibGeo, std({ map: sailTexture(seed + 50, torn), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95 }))); jib.name = 'jib'; ship.add(jib);
  ship.add(ropeLines(rig, { color: 0x140f0a, width: 0.03, opacity: 0.8 }));

  // flag
  const flagGeo = new THREE.PlaneGeometry(3.2, 2, 10, 5); flagGeo.translate(1.6, 0, 0);
  const flagBase = flagGeo.attributes.position.array.slice();
  const flag = new THREE.Mesh(flagGeo, std({ map: flagTexture(flagKind), alphaTest: 0.4, side: THREE.DoubleSide }));
  flag.position.copy(mastTops[1]).add(new THREE.Vector3(0, -0.6, 0)); flag.rotation.y = Math.PI; ship.add(flag);

  // deck props
  const propWood = std({ map: woodTexture({ seed: 21, base: [110, 74, 44], planks: 5, vertical: true }), roughness: 0.85 });
  const iron = std({ color: 0x1d1d1f, metalness: 0.7, roughness: 0.45 });
  // Props never overlap: each claims a circle on the deck (cannons, hatch, masts, belfry reserved).
  const taken = [];
  const free = (x, z, r) => taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > r + tr + 0.08);
  const claim = (x, z, r) => taken.push([x, z, r]);
  if (cannons) for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const u = 0.32 + k * 0.11; claim(xAt(u), side * (half(u) - 1.3), 1.15); }
  claim(xAt(0.66), 0, 1.6); claim(xAt(0.72), 0, 0.8); [0.32, 0.56, 0.79].forEach((u) => claim(xAt(u), 0, 0.5));
  claim(xAt(0.43), half(0.43) - 2.2, 0.45);
  for (let k = 0; k < 4; k++) claim(xAt(0.35 + k * 0.12), (k % 2 ? -1 : 1) * (half(0.4) - 0.9), 0.45); // rope coils
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12);
  for (let k = 0, tries = 0; k < 7 && tries < 400; tries++) {
    const u = 0.3 + rnd() * 0.45, side = rnd() < 0.5 ? -1 : 1, z = side * (half(u) - 0.9 - rnd() * 0.6), x = xAt(u);
    const r = k === 6 ? 0.62 : 0.43;
    if (!free(x, z, r)) continue;
    claim(x, z, r); const b = shadowed(new THREE.Mesh(barrelGeo, propWood));
    b.position.set(x, mainDeckY + 0.5, z);
    if (k === 6) { b.rotation.z = Math.PI / 2; b.position.y = mainDeckY + 0.42; }
    ship.add(b); k++;
  }
  for (let k = 0; k < 4; k++) {
    let x = xAt(0.42 + k * 0.05), z = (k % 2 ? 1 : -1) * 1.6;
    for (let n = 0; n < 30 && !free(x, z, 0.72); n++) { x += 0.35; }
    if (!free(x, z, 0.72)) continue;
    claim(x, z, 0.72);
    const c = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1), propWood));
    c.position.set(x, mainDeckY + 0.4, z); c.rotation.y = rnd(); ship.add(c);
  }
  if (cannons) for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
    const u = 0.32 + k * 0.11;
    const cannon = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 10), iron));
    cannon.rotation.x = Math.PI / 2; cannon.position.set(xAt(u), mainDeckY + 0.55, side * (half(u) - 1.3)); ship.add(cannon);
    const carriage = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 1.2), propWood));
    carriage.position.set(xAt(u), mainDeckY + 0.2, side * (half(u) - 1.3)); ship.add(carriage);
  }
  const hatch = shadowed(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 2.2), propWood)); hatch.position.set(xAt(0.66), mainDeckY + 0.15, 0); ship.add(hatch);
  // ship's wheel on quarterdeck
  const wheel = new THREE.Group();
  wheel.add(shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 6, 20), propWood)));
  for (let k = 0; k < 8; k++) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 4), propWood); sp.rotation.z = (k / 8) * Math.PI; wheel.add(sp);
  }
  wheel.rotation.y = Math.PI / 2; wheel.position.set(xAt(0.12), mainDeckY + 3.7, 0); ship.add(wheel);
  // nameboard on the transom: THE BLACK REVENANT
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.8), std({ map: nameboardTexture(name), roughness: 0.5, metalness: 0.3 }));
  nb.rotation.y = -Math.PI / 2; nb.position.set(xAt(0) - 0.06, topY(0) - 0.45, 0); ship.add(nb);
  // ship's bell in a small belfry on the forecastle
  const bronze = std({ color: 0xa8823c, metalness: 0.9, roughness: 0.3 });
  const belfry = new THREE.Group(); belfry.position.set(xAt(0.72), mainDeckY, 0); ship.add(belfry);
  for (const s of [-1, 1]) { const post = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), propWood)); post.position.set(s * 0.45, 0.85, 0); belfry.add(post); }
  const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.18), propWood)); beam.position.y = 1.7; belfry.add(beam);
  const bellPivot = new THREE.Group(); bellPivot.position.y = 1.62; belfry.add(bellPivot);
  const bellPts = [[0.02, 0], [0.12, -0.02], [0.15, -0.1], [0.17, -0.25], [0.2, -0.36], [0.26, -0.42], [0.25, -0.44]].map(([r, y]) => new THREE.Vector2(r, y));
  const bellMesh = shadowed(new THREE.Mesh(new THREE.LatheGeometry(bellPts, 20), new THREE.MeshStandardMaterial({ color: 0xa8823c, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide })));
  bellPivot.add(bellMesh);
  const clapperPivot = new THREE.Group(); clapperPivot.position.y = -0.06; bellPivot.add(clapperPivot);
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bronze); clapper.position.y = -0.34; clapperPivot.add(clapper);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), std({ color: 0x8a7550 })); rope.position.y = -0.62; clapperPivot.add(rope);
  // rope ladder on the starboard side
  const ladder = new THREE.Group(); ship.add(ladder);
  const ropeMat = std({ color: 0x7a6440, roughness: 1 });
  const lx = xAt(0.46), lz = half(0.46) + 0.06, ly0 = topY(0.46), ly1 = 0.2;
  for (const dx of [-0.3, 0.3]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, ly0 - ly1, 5), ropeMat); r.position.set(lx + dx, (ly0 + ly1) / 2, lz + 0.05); ladder.add(r); }
  for (let y = ly1 + 0.2; y < ly0; y += 0.38) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 5), propWood); r.rotation.z = Math.PI / 2; r.position.set(lx, y, lz + 0.08); ladder.add(r); }
  // cannon balls
  if (cannons) for (let k = 0; k < 6; k++) { const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), iron)); b.position.set(xAt(0.43) + (k % 3) * 0.25 - 0.25, mainDeckY + 0.12 + (k > 2 ? 0.2 : 0), half(0.43) - 2.2 + (k > 2 ? 0.12 : 0)); ship.add(b); }
  // coiled ropes
  for (let k = 0; k < 4; k++) {
    const r = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.09, 6, 14), std({ color: 0x6b5a3e })));
    r.rotation.x = Math.PI / 2; r.position.set(xAt(0.35 + k * 0.12), mainDeckY + 0.08, (k % 2 ? -1 : 1) * (half(0.4) - 0.9)); ship.add(r);
  }

  // lanterns
  const lanternRefs = [];
  if (lanterns) {
    const spots = [[xAt(0) - 0.6, topY(0) + 0.9, 0], [xAt(0.56) + 0.5, mainDeckY + 3.2, 0], [xAt(0.32) + 0.5, mainDeckY + 3.0, 0], [xAt(0.79) + 0.5, mainDeckY + 3.0, 0], [cx1 + 0.3, mainDeckY + 2.4, 1.1]];
    spots.forEach((p, k) => {
      const lt = buildLantern({ light: k < lanternLights, intensity: 9, distance: 20 });
      lt.group.position.set(...p); ship.add(lt.group); lanternRefs.push(lt);
    });
  }

  const api = {
    group: ship, sails, lanterns: lanternRefs, deckY: mainDeckY, L, half, xAt, topY, castleDoorX: cx1, wheel, bellPivot, clapperPivot, ladder, hatch,
    ladderAt: { x: lx, z: lz, top: ly0 },
    deckFree: free, // (x, z, r) → true when no deck prop is within r
    update(t, wind = 1, sway = 1) {
      sails.forEach((s) => s.update(t, wind));
      const p = flagGeo.attributes.position.array;
      for (let i = 0; i < p.length; i += 3) {
        const x = flagBase[i];
        p[i + 2] = Math.sin(t * 6 + x * 1.7) * 0.25 * (x / 3.2) * wind;
        p[i + 1] = flagBase[i + 1] - x * x * 0.03 * (1.2 - wind);
      }
      flagGeo.attributes.position.needsUpdate = true; flagGeo.computeVertexNormals();
      lanternRefs.forEach((lt, k) => { lt.pivot.rotation.z = Math.sin(t * 1.3 + k) * 0.12 * sway; lt.pivot.rotation.x = Math.sin(t * 0.9 + k * 2) * 0.08 * sway; });
    },
  };
  return api;
}

// Place ship on waves; heading in radians (bow direction = (cos h, 0, -sin h)).
export function floatShip(ship, x, z, heading, t, amp, { draft = 1.4, roll = 1, pitch = 1, B, L } = {}) {
  const b = buoyancy(x, z, heading, t, amp, L ?? 30, B ?? 8);
  ship.group.position.set(x, b.y - draft + 1.0, z);
  ship.group.rotation.set(-b.roll * roll, heading, b.pitch * pitch, 'YZX');
  return b;
}

// ===================================================================== small boat
export function buildBoat({ pole = true, rod = true, oars = false } = {}) {
  const g = new THREE.Group();
  const mat = std({ map: woodTexture({ seed: 31, base: [96, 74, 52], planks: 12, vertical: false }), side: THREE.DoubleSide, roughness: 0.85 });
  const H = buildHull({ L: 5.2, B: 1.9, top: 0.55, depth: 0.55, castle: 0.1, fore: 0.25, mat });
  g.add(H.hull, H.cap, hullFloor(H, 0.02, mat));
  for (const x of [-0.8, 0.6]) {
    const seat = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 1.6), mat)); seat.position.set(x, 0.25, 0); g.add(seat);
  }
  let lantern = { set() {}, pivot: new THREE.Group(), light: null };
  if (pole) {
    const p = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.2, 5), std({ color: 0x3a2a1a })));
    p.position.set(1.6, 1.1, 0); g.add(p);
    lantern = buildLantern({ intensity: 5, distance: 12 });
    lantern.group.position.set(1.6, 2.2, 0); g.add(lantern.group);
  }
  if (rod) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.025, 3.2, 4), std({ color: 0x2a2015 }));
    r.rotation.z = -1.0; r.rotation.x = 0.4; r.position.set(-0.2, 1.0, 1.1); g.add(r);
  }
  const oarPivots = [];
  if (oars) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(-0.3, 0.6, s * 0.85); g.add(piv);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.6, 5), std({ color: 0x8a6a40 })); shaft.rotation.x = Math.PI / 2; shaft.position.z = s * 0.7; piv.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.5), std({ color: 0x8a6a40 })); blade.position.z = s * 1.85; piv.add(blade);
    oarPivots.push({ piv, s });
  }
  return {
    group: g, lantern, L: 5.2, B: 1.9, oarPivots,
    row(phase) { oarPivots.forEach(({ piv, s }) => { piv.rotation.y = s * 0.5 * Math.sin(phase); piv.rotation.x = -s * (0.32 + 0.14 * Math.cos(phase)); }); },
  };
}

// ===================================================================== puppet
export function buildPuppet({ coat = 0x7a1d18, trousers = 0x2a2520, skin = 0xc89470, hat = 'tricorne', beard = null, scale = 1, stripes = false, hatColor = 0x141210, trim = null, sash = null } = {}) {
  const root = new THREE.Group();
  const skinM = std({ color: skin, roughness: 0.6 });
  const coatM = stripes ? std({ map: stripeTex(coat) }) : std({ color: coat, roughness: 0.9 });
  const trouserM = std({ color: trousers, roughness: 0.9 });
  const bootM = std({ color: 0x15100c, roughness: 0.6 });
  const hatM = std({ color: hatColor, roughness: 0.85 });
  const hips = new THREE.Group(); hips.position.y = 0.86; root.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.12, 0, 0); hips.add(leg);
    const thigh = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.78, 8), trouserM)); thigh.position.y = -0.39; leg.add(thigh);
    const boot = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.3), bootM)); boot.position.set(0, -0.79, 0.06); leg.add(boot);
    legs.push(leg);
  }
  const torso = new THREE.Group(); hips.add(torso);
  const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, 0.78, 10), coatM)); body.position.y = 0.36; torso.add(body);
  const skirt = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.36, 0.35, 10, 1, true), coatM)); skirt.position.y = -0.12; torso.add(skirt);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.07, 10), std({ color: 0x1a120c })); belt.position.y = 0.05; torso.add(belt);
  const head = new THREE.Group(); head.position.y = 0.86; torso.add(head);
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), skinM)); skull.scale.set(1, 1.12, 1.02); head.add(skull);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skinM); nose.scale.set(0.9, 1, 1.7); nose.position.set(0, -0.01, 0.2); head.add(nose);
  const eyeW = std({ color: 0xf2ead8, roughness: 0.3 }), eyeB = std({ color: 0x0a0806, roughness: 0.2 });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), eyeW); e.position.set(s * 0.075, 0.045, 0.16); head.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeB); p.position.set(0, 0, 0.03); e.add(p);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.03), std({ color: beard ?? 0x2a1c12 })); brow.position.set(s * 0.075, 0.105, 0.17); brow.rotation.z = s * -0.15; head.add(brow);
    eyes.push(e);
  }
  if (beard !== null) {
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), std({ color: beard, roughness: 1 }));
    bd.position.set(0, -0.06, 0.04); bd.scale.set(1.05, 1.3, 1.1); head.add(bd);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 6), std({ color: 0x2a0d08, roughness: 0.9 }));
  mouth.position.set(0, -0.085, 0.165); mouth.scale.set(1, 0.15, 0.4); head.add(mouth);
  if (sash !== null) { const sh = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 16), std({ color: sash })); sh.rotation.x = Math.PI / 2; sh.position.y = 0.08; torso.add(sh); }
  if (hat === 'tricorne') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 3), hatM); brim.position.y = 0.17; brim.rotation.y = Math.PI; head.add(brim);
    if (trim !== null) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.338, 0.338, 0.05, 3, 1, true), std({ color: trim, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); tr.position.y = 0.17; tr.rotation.y = Math.PI; head.add(tr); }
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 12), hatM); crown.position.y = 0.25; head.add(crown);
  } else if (hat === 'cap') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hatM); c.position.y = 0.06; c.scale.set(1.05, 0.9, 1.05); head.add(c);
  } else if (hat === 'bandana') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), hatM); c.position.y = 0.04; head.add(c);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.29, 0.7, 0); torso.add(arm);
    const up = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.66, 8), coatM)); up.position.y = -0.33; arm.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), skinM); hand.position.y = -0.69; arm.add(hand);
    const grip = new THREE.Group(); grip.position.y = -0.72; arm.add(grip);
    arm.userData.grip = grip;
    arms.push(arm);
  }
  root.scale.setScalar(scale);
  const P = {
    group: root, hips, torso, head, arms, legs, eyes,
    pose({ armL = [0, 0], armR = [0, 0], legL = 0, legR = 0, lean = 0, yaw = 0, pitch = 0, bob = 0, twist = 0, mouth: mo = 0 } = {}) {
      mouth.scale.set(1 - 0.2 * mo, 0.15 + 0.85 * mo, 0.4);
      arms[0].rotation.set(armL[0], 0, -armL[1]); arms[1].rotation.set(armR[0], 0, armR[1]);
      legs[0].rotation.x = legL; legs[1].rotation.x = legR;
      torso.rotation.set(lean, twist, 0); head.rotation.set(pitch, yaw, 0);
      hips.position.y = 0.86 + bob;
    },
    walk(phase, amt = 1, extra = {}) {
      const s = Math.sin(phase) * 0.55 * amt;
      P.pose({ legL: s, legR: -s, armL: [-s * 0.8, 0.12], armR: [s * 0.8, 0.12], bob: Math.abs(Math.cos(phase)) * 0.04 * amt, ...extra });
    },
    lookEyes(x = 0, y = 0) { eyes.forEach((e) => { e.children[0].position.set(x * 0.02, y * 0.02, 0.03); }); },
  };
  P.pose();
  return P;
}

function stripeTex(color) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d'); const col = new THREE.Color(color);
  // soft-edged stripes (a smoothed square wave) so they don't strobe when the camera moves
  const base = new THREE.Color('#d8cfbb');
  for (let y = 0; y < 64; y++) {
    const w = 0.5 + 0.5 * Math.tanh(2.2 * Math.sin(((y + 0.5) / 16) * Math.PI * 2));
    ctx.fillStyle = '#' + base.clone().lerp(col, w).getHexString(); ctx.fillRect(0, y, 64, 1);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); t.anisotropy = 8;
  return t;
}

// ===================================================================== creature
export function buildCreature() {
  const g = new THREE.Group();
  const skin = std({ color: 0x05080a, roughness: 0.4, metalness: 0.1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16), skin); body.scale.set(34, 6.5, 8.5); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), skin); head.scale.set(9, 4.5, 6); head.position.set(30, 0.5, 0); g.add(head);
  const segs = [];
  for (let k = 0; k < 9; k++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), skin);
    const r = 6 * (1 - k / 10);
    s.scale.set(r * 1.4, r * 0.6, r * 0.8); s.position.set(-30 - k * 6, 0, 0); g.add(s); segs.push(s);
  }
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), skin); fin.scale.set(10, 0.6, 7); fin.position.set(8, -2, side * 11); fin.rotation.y = side * 0.5; g.add(fin);
  }
  // bioluminescent spots
  const spotGeo = new THREE.SphereGeometry(0.45, 6, 4);
  const spotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.8, 2.6).multiplyScalar(3) });
  const rnd = mulberry32(42), N = 160;
  const spots = new THREE.InstancedMesh(spotGeo, spotMat, N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const x = (rnd() - 0.5) * 2;
    const ang = (rnd() - 0.5) * Math.PI * 0.9;
    const px = x * 32, rr = Math.sqrt(Math.max(0, 1 - x * x));
    const py = Math.cos(ang) * 6.5 * rr, pz = Math.sin(ang) * 8.5 * rr;
    const sc = 0.5 + rnd() * 1.3;
    m4.makeScale(sc, sc, sc).setPosition(px, py * 1.02, pz * 1.02);
    spots.setMatrixAt(i, m4);
  }
  g.add(spots);
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.9, 2.5).multiplyScalar(6) });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), eyeMat); e.position.set(36, 1.6, s * 3.6); g.add(e); }
  return {
    group: g, spotMat, eyeMat,
    update(t, glow = 1) {
      segs.forEach((s, k) => { s.position.z = Math.sin(t * 0.8 - k * 0.6) * k * 0.9; });
      spotMat.color.setRGB(0.25, 0.8, 2.6).multiplyScalar(3 * glow * (0.8 + 0.2 * Math.sin(t * 2)));
      eyeMat.color.setRGB(0.4, 0.9, 2.5).multiplyScalar(6 * glow);
    },
  };
}

// ===================================================================== ropes
// Rigging as anti-aliased screen-space ribbons (not 1-px GL lines, which crawl when the camera moves):
// each segment is a quad widened in the vertex shader to its real thickness, but never thinner than
// ~1.5 px; when the real rope is thinner than that its opacity drops with its pixel coverage, so a
// distant rope fades smoothly instead of flickering on and off. Log-depth and fog aware.
const ROPE_RES = new THREE.Vector2(1280, 720);
export function ropeLines(pts, { color = 0x140f0a, width = 0.03, opacity = 0.8 } = {}) {
  const n = pts.length / 2, P = new Float32Array(n * 4 * 3), O = new Float32Array(n * 4 * 3), S = new Float32Array(n * 4), E = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) {
    const a = pts[2 * i], b = pts[2 * i + 1];
    [[a, b, -1], [a, b, 1], [b, a, 1], [b, a, -1]].forEach(([p, o, sd], k) => { const j = i * 4 + k; P.set([p.x, p.y, p.z], j * 3); O.set([o.x, o.y, o.z], j * 3); S[j] = sd; E[j] = k < 2 ? 0 : 1; });
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('other', new THREE.BufferAttribute(O, 3)); g.setAttribute('side', new THREE.BufferAttribute(S, 1)); g.setAttribute('end', new THREE.BufferAttribute(E, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uWidth: { value: width }, uRes: { value: ROPE_RES } }]),
    vertexShader: /* glsl */`
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      attribute vec3 other; attribute float side, end; uniform float uWidth; uniform vec2 uRes; varying float vS, vCov, vHalf;
      void main(){
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0), mo = modelViewMatrix * vec4(other, 1.0);
        if (mo.z > -0.01) mo = mix(mvPosition, mo, (mvPosition.z + 0.01) / (mvPosition.z - mo.z)); // keep the far end in front of the camera
        vec4 c0 = projectionMatrix * mvPosition, c1 = projectionMatrix * mo;
        vec2 s0 = c0.xy / c0.w * uRes * 0.5, s1 = c1.xy / c1.w * uRes * 0.5;
        vec2 d = normalize((end < 0.5 ? s1 - s0 : s0 - s1) + vec2(1e-6)), nrm = vec2(-d.y, d.x); // always along a→b, so both ends widen to the same side
        float px = uWidth * projectionMatrix[1][1] * uRes.y * 0.5 / max(-mvPosition.z, 1e-3); // the rope's real width in pixels
        float w = max(px, 1.5); vCov = min(1.0, px / 1.5); vHalf = w * 0.5; vS = side * (w * 0.5 + 0.75);
        c0.xy += nrm * side * (w * 0.5 + 0.75) / (uRes * 0.5) * c0.w;
        gl_Position = c0;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      uniform vec3 uColor; uniform float uOpacity; varying float vS, vCov, vHalf;
      void main(){
        #include <logdepthbuf_fragment>
        float aa = clamp((vHalf + 0.75 - abs(vS)) / 1.5, 0.0, 1.0); // soft 1.5 px edge
        gl_FragColor = vec4(uColor, uOpacity * vCov * aa);
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  mesh.onBeforeRender = (r) => { r.getDrawingBufferSize(ROPE_RES); };
  return mesh;
}

// ===================================================================== props
export function buildCandle(h = 0.25) {
  const g = new THREE.Group();
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, h, 10), std({ color: 0xe8dcc0, roughness: 0.5 }));
  wax.position.y = h / 2; g.add(wax);
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 12), std({ color: 0x6b5530, metalness: 0.7, roughness: 0.35 })); g.add(holder);
  const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.6, 0.2).multiplyScalar(6) });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), flameMat); flame.scale.set(1, 2.4, 1); flame.position.y = h + 0.045; g.add(flame);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffa040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 }));
  halo.scale.setScalar(0.45); halo.position.y = h + 0.05; g.add(halo);
  const seed = seqRand() * 100;
  return {
    group: g, flame, halo, flameMat, seed, top: h + 0.05,
    update(t, k = 1) {
      const f = 0.85 + 0.15 * Math.sin(t * 13 + seed) * Math.sin(t * 7.3 + seed * 2);
      flame.scale.set(k, 2.4 * f * k, k); flame.rotation.z = Math.sin(t * 3 + seed) * 0.15;
      flameMat.color.setRGB(1.0, 0.6, 0.2).multiplyScalar(6 * k);
      halo.material.opacity = 0.55 * f * k;
      return f;
    },
  };
}

export { std, shadowed, lerp };
