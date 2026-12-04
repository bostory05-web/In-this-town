// Episode 005 props: the crew of the Northern Star, the frozen men of the Octavius, frost,
// the captain's logbook, the silver pen, a lantern you can actually hold, and the cabin.
//
// No-z-fight rules used here:
//  · frost is a SHADER effect on the existing surfaces (never a second layer on top)
//  · every part that touches another is sunk into it by ≥ 2 mm (legs into floors, books into
//    desks, beams into ceilings), so no two faces ever lie in the same plane
//  · small things that sit on others (book on desk, inkwell, candle) are embedded, not flush
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { std, shadowed, buildCandle } from '../builders.js';
import { canvas, toTex, cached, parchment, woodTexture } from '../textures.js';
import { buildPerson } from '../people.js';
import { radialGlowTexture } from '../textures.js';

export const SCALE = 1.1;
const WIN = { coat: 0x1f2a3a };
export const CAST5 = {
  you: { name: 'You', opts: { skin: 0xe2b292, hair: 0x5a3a20, hairStyle: 'short', iris: 0x3a6a8a, nose: 'button', coat: 0x22344e, coatLen: 0.45, trim: 0x8a8a8e, shirt: 0xd8ccb0, trousers: 0x3a3a40, hat: 'beanie', hatColor: 0xb8302a, scarf: 0xe2c25a, gloves: 0x4a3426, build: 0.84, height: 0.84, sleeves: 'long' } },
  morrow: { name: 'Captain Morrow', opts: { skin: 0xd8a080, hair: 0x9a9690, hairStyle: 'short', beard: 0xa8a49c, beardStyle: 'full', iris: 0x4a5a6a, nose: 'bulb', coat: 0x1a1c22, coatLen: 0.75, trim: 0xc8a050, shirt: 0xe8e0d0, trousers: 0x2a2a2e, hat: 'fur', hatColor: 0x4a3828, scarf: 0x6a2a24, gloves: 0x2a2018, build: 1.12, belly: 0.25, height: 1.04, sleeves: 'long' } },
  mara: { name: 'Mara, the first mate', opts: { skin: 0xc89070, hair: 0x2a1a12, hairStyle: 'tied', iris: 0x3a2a1a, nose: 'button', coat: 0x2e4a3a, coatLen: 0.6, trim: 0x9a8a6a, shirt: 0xe8e0d0, trousers: 0x3a3228, hat: 'beanie', hatColor: 0x8a8a92, scarf: 0x9a3a2a, gloves: 0x3a2a1e, build: 0.88, height: 0.96, sleeves: 'long' } },
  ezra: { name: 'Old Ezra, the harpooner', opts: { skin: 0xc08a64, hair: 0xe8e4dc, hairStyle: 'bald', beard: 0xeae6de, beardStyle: 'full', iris: 0x5a4a3a, nose: 'bulb', coat: 0x5a4028, coatLen: 0.55, shirt: 0xd8c8a8, trousers: 0x3a3428, hat: 'beanie', hatColor: 0x2e3a4a, scarf: 0xc8b890, gloves: 0x5a4632, build: 1.22, belly: 0.5, height: 0.98, sleeves: 'long' } },
  jonas: { name: 'Jonas, the lookout', opts: { skin: 0xf0c4a0, hair: 0xc8a050, hairStyle: 'short', iris: 0x4a7a9a, nose: 'button', coat: 0x4a4e58, coatLen: 0.45, shirt: 0xe0d8c8, trousers: 0x3a3a3a, hat: 'beanie', hatColor: 0x2a5a3a, scarf: 0xd8d0c0, gloves: 0x3a3a3a, build: 0.92, height: 0.98, sleeves: 'long' } },
  // the Octavius, 1691: the captain, the helmsman and three of her men
  ashby: { name: 'Captain of the Octavius', opts: { skin: 0xd8b8a0, hair: 0xd8d4cc, hairStyle: 'long', beard: 0xd8d4cc, beardStyle: 'goatee', iris: 0x6a7a8a, nose: 'hook', coat: 0x3a1a20, coatLen: 0.8, trim: 0xc8a050, vest: 0x5a4a2a, shirt: 0xe8e0d0, trousers: 0x2a2224, hat: 'tricorne', hatColor: 0x16141a, build: 0.98, height: 1.0, sleeves: 'long' } },
  helm: { name: 'Helmsman', opts: { skin: 0xd0a888, hair: 0x3a2a1a, hairStyle: 'short', beard: 0x3a2a1a, beardStyle: 'full', iris: 0x4a5a6a, nose: 'bulb', coat: 0x3a3a46, coatLen: 0.55, shirt: 0xd8d0c0, trousers: 0x3a3428, hat: 'wide', hatColor: 0x2a2420, build: 1.08, height: 1.02, sleeves: 'long' } },
  oct1: { name: 'Sailor', opts: { skin: 0xc49070, hair: 0x1a1410, hairStyle: 'short', beard: 0x1a1410, beardStyle: 'mustache', iris: 0x2a1a0e, nose: 'hook', shirt: 0xb8b0a0, vest: 0x4a3a2a, trousers: 0x3a3a3a, hat: 'bandana', hatColor: 0x6a2a24, build: 1.0, height: 1.0, sleeves: 'long' } },
  oct2: { name: 'Sailor', opts: { skin: 0xdcb090, hair: 0x8a5a2a, hairStyle: 'tied', iris: 0x4a6a3a, nose: 'button', shirt: 0xd0c8b0, coat: 0x2a3a4a, coatLen: 0.45, trousers: 0x4a4234, hat: 'beanie', hatColor: 0x5a4a3a, build: 0.95, height: 0.97, sleeves: 'long' } },
  oct3: { name: 'Sailor', opts: { skin: 0xb07a58, hair: 0x2a1e14, hairStyle: 'bald', beard: 0x2a1e14, beardStyle: 'full', iris: 0x2a1a0e, nose: 'bulb', shirt: 0xc0b8a0, vest: 0x3a2e24, trousers: 0x2e2a26, build: 1.15, belly: 0.4, height: 1.03, sleeves: 'long' } },
};
export function castMember(id) {
  const p = buildPerson(CAST5[id].opts);
  p.h = (CAST5[id].opts.height || 1) * SCALE; p.group.scale.setScalar(p.h); p.id = id;
  return p;
}

// ------------------------------------------------------------------ frost (a shader effect, no extra layer)
// base: frost everywhere; top: extra frost on faces that look up (snow settles there).
// The amounts are uniforms, so a frozen man can thaw/freeze without recompiling.
export function frost(mat, base = 0.4, top = 0.6, tint = [0.86, 0.92, 1.0]) {
  if (!mat || mat.userData.noFrost || mat.isShaderMaterial || mat.isMeshBasicMaterial || mat.isSpriteMaterial || mat.isLineBasicMaterial || mat.userData.frost) return;
  const u = { uFrost: { value: new THREE.Vector2(base, top) }, uFrostCol: { value: new THREE.Color(...tint) } };
  mat.userData.frost = u;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = 'uniform vec2 uFrost; uniform vec3 uFrostCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */`
      { vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
        float f = clamp(uFrost.x + uFrost.y * max(wn.y, 0.0), 0.0, 1.0);
        float l = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, uFrostCol * (0.72 + 0.4 * l), f); }
      #include <emissivemap_fragment>`);
  };
  const key = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => '';
  mat.customProgramCacheKey = () => key() + '|frost';
  mat.needsUpdate = true;
}
export function frostAll(obj, base, top, tint) {
  const seen = new Set();
  obj.traverse((m) => { if (m.material) for (const mt of [].concat(m.material)) if (!seen.has(mt)) { seen.add(mt); frost(mt, base, top, tint); } });
}
export function setFrost(obj, base, top) {
  obj.traverse((m) => { if (m.material) for (const mt of [].concat(m.material)) if (mt.userData.frost) mt.userData.frost.uFrost.value.set(base, top); });
}

// ------------------------------------------------------------------ a lantern with a bail handle (hold point = top of the handle)
export function buildHandLantern({ intensity = 5, distance = 9, color = 0xffa040, light = true } = {}) {
  const g = new THREE.Group(); const pivot = new THREE.Group(); g.add(pivot);
  const metal = std({ color: 0x24201a, metalness: 0.6, roughness: 0.45 });
  const glassMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(4) });
  // all parts overlap the next by ≥ 5 mm (no flush faces)
  const add = (geo, mat, y) => { const m = shadowed(new THREE.Mesh(geo, mat)); m.position.y = y; pivot.add(m); return m; };
  add(new THREE.TorusGeometry(0.075, 0.009, 6, 20, Math.PI), metal, -0.09);                        // the bail handle: an arch whose feet sink into the roof
  add(new THREE.ConeGeometry(0.11, 0.09, 8), metal, -0.075);                                      // roof
  add(new THREE.CylinderGeometry(0.08, 0.09, 0.17, 8), glassMat, -0.215);                         // glass (clear of the roof)
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; const b = add(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), metal, -0.2); b.position.x = Math.cos(a) * 0.098; b.position.z = Math.sin(a) * 0.098; }
  add(new THREE.CylinderGeometry(0.105, 0.11, 0.035, 8), metal, -0.31);                           // base
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.3 }));
  halo.scale.setScalar(0.6); halo.position.y = -0.2; pivot.add(halo);
  let pl = null; if (light) { pl = new THREE.PointLight(color, intensity, distance, 1.7); pl.position.y = -0.2; pl.castShadow = false; pivot.add(pl); }
  const ref = { group: g, pivot, light: pl, glassMat, halo, color: new THREE.Color(color), grip: new THREE.Vector3(0, -0.015, 0) };
  ref.set = (k) => { if (pl) pl.intensity = intensity * k; glassMat.color.copy(ref.color).multiplyScalar(0.05 + 2.6 * k); halo.material.opacity = 0.3 * k; };
  return ref;
}

// ------------------------------------------------------------------ the silver pen (tip at the origin, body along +y)
export function buildPen() {
  const g = new THREE.Group();
  const silver = std({ color: 0xd8dce4, metalness: 0.95, roughness: 0.22 });
  const nib = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.022, 10), std({ color: 0x9aa0a8, metalness: 0.9, roughness: 0.3 })));
  nib.rotation.x = Math.PI; nib.position.y = 0.011; g.add(nib);
  const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0048, 0.13, 12), silver)); body.position.y = 0.017 + 0.065; g.add(body); // overlaps the nib by 5 mm
  for (let k = 0; k < 3; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0056, 0.0012, 6, 16), silver); r.rotation.x = Math.PI / 2; r.position.y = 0.05 + k * 0.035; g.add(r); }
  const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.0058, 10, 8), silver)); cap.position.y = 0.147; g.add(cap);
  g.userData.len = 0.15;
  return g;
}

// ------------------------------------------------------------------ the logbook
const INK = 'rgba(28,20,14,0.93)';
function hand(ctx, text, x, y, size, rot = 0, color = INK) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "Caveat"`; ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore(); }
export const LOG_LINES_L = [
  ['3rd Nov. 1691', 'Wind N.N.E. Ice all about.'], ['5th Nov.', 'No open water to be seen from the masthead.'],
  ['8th Nov.', 'Burned the last of the spare yards.'], ['10th Nov.', 'Thos. Hale has not woken.'],
];
export function logTexture(side) {
  return cached('log5-' + side, () => {
    const W = 1024, H = 1400, c = canvas(W, H), ctx = c.getContext('2d');
    parchment(c, side === 'L' ? 51 : 52, 0.35);
    const r = mulberry32(side === 'L' ? 3 : 4);
    for (let y = 150; y < H - 80; y += 62) { ctx.fillStyle = 'rgba(80,90,120,0.12)'; ctx.fillRect(60, y, W - 120, 2); }
    if (side === 'L') {
      hand(ctx, 'OCTAVIUS  —  Log', 90, 110, 70);
      let y = 230;
      for (const [d, t] of LOG_LINES_L) { hand(ctx, d, 90, y, 50, -0.01); y += 62; hand(ctx, t, 130, y, 50, (r() - 0.5) * 0.01); y += 110; }
    } else {
      hand(ctx, '11th Nov. 1691', 80, 170, 56, -0.01);
      const L = ['Seventeen days in the ice.', 'The fire is out, and the men', 'are tired. My hands are cold...', 'but I shall keep writing,', 'until someone comes.'];
      L.forEach((t, i) => hand(ctx, t, 100, 260 + i * 70, 54, (r() - 0.5) * 0.012));
      hand(ctx, '— T. Ashby, Master', 420, 640, 48, -0.01);
      // the line that is still wet: lower on the page, glossier ink (see the roughness map)
      hand(ctx, '11th Nov. 1891', 80, 900, 60, -0.012, 'rgba(18,10,6,0.98)');
      hand(ctx, 'Welcome aboard.', 160, 990, 72, -0.012, 'rgba(18,10,6,0.98)');
    }
    return toTex(c);
  });
}
function wetMap() { // roughness: paper 0.85, the wet line 0.15 (catches the lantern)
  return cached('log5-wet', () => {
    const W = 1024, H = 1400, c = canvas(W, H), ctx = c.getContext('2d');
    ctx.fillStyle = 'rgb(225,225,225)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgb(30,30,30)';
    ctx.font = '60px "Caveat"'; ctx.save(); ctx.translate(80, 900); ctx.rotate(-0.012); ctx.fillText('11th Nov. 1891', 0, 0); ctx.restore();
    ctx.font = '72px "Caveat"'; ctx.save(); ctx.translate(160, 990); ctx.rotate(-0.012); ctx.fillText('Welcome aboard.', 0, 0); ctx.restore();
    return toTex(c, { srgb: false });
  });
}
// an open book lying flat: x across (left page −x), z down the page, y up. Pages are curved shells
// lifted off the cover; the two pages meet 1 cm apart at the gutter (no overlap).
export const BOOK = { w: 0.27, d: 0.37, cover: 0.022 };
export function buildLogbook() {
  const g = new THREE.Group();
  const cover = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BOOK.w * 2 + 0.04, BOOK.cover, BOOK.d + 0.03), std({ color: 0x3a2214, roughness: 0.7 })));
  cover.position.y = BOOK.cover / 2; g.add(cover);
  const pageGeo = (s) => {
    const gg = new THREE.PlaneGeometry(BOOK.w, BOOK.d, 24, 2); gg.rotateX(-Math.PI / 2);
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + BOOK.w / 2; // 0 at the gutter .. w at the edge
      const u = x / BOOK.w; p.setXYZ(i, s * (x + 0.005), BOOK.cover + 0.012 + 0.03 * Math.pow(Math.max(0, 1 - u), 2.2) * (1 - u * 0.2) + 0.006 * Math.sin(u * Math.PI), p.getZ(i)); }
    if (s < 0) { const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); gg.index.array.reverse(); }
    gg.computeVertexNormals(); return gg;
  };
  const L = shadowed(new THREE.Mesh(pageGeo(-1), std({ map: logTexture('L'), roughness: 0.85 })));
  const R = shadowed(new THREE.Mesh(pageGeo(1), std({ map: logTexture('R'), roughness: 1, roughnessMap: wetMap() })));
  // the page block under each page (a slab whose top stays 6 mm below the page everywhere)
  const block = std({ color: 0xe8dcc0, roughness: 0.9 });
  for (const s of [-1, 1]) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BOOK.w - 0.01, 0.008, BOOK.d - 0.01), block)); b.position.set(s * (BOOK.w / 2 + 0.006), BOOK.cover + 0.002, 0); g.add(b); }
  g.add(L, R);
  g.traverse((m) => { if (m.material) m.material.userData.noFrost = true; }); // the pages stay readable
  g.userData.pageY = (x) => { const u = Math.abs(x) / BOOK.w; return BOOK.cover + 0.012 + 0.03 * Math.pow(Math.max(0, 1 - u), 2.2) * (1 - u * 0.2) + 0.006 * Math.sin(Math.min(1, u) * Math.PI); };
  return g;
}

// ------------------------------------------------------------------ the captain's cabin of the Octavius
// Room: x across (−W/2..W/2), z from the stern windows (−D/2) to the door (+D/2), floor at y = 0.
export const CABIN = { W: 5.2, D: 4.4, H: 2.35, deskZ: -0.55, deskH: 0.78 };
export function buildCabinSet() {
  const g = new THREE.Group();
  const { W, D, H } = CABIN;
  const plank = (seed, base, vertical = false, rep = [3, 1]) => { const t = woodTexture({ seed, base, planks: 8, vertical, dirt: 0.8 }).clone(); t.needsUpdate = true; t.repeat.set(...rep); return std({ map: t, roughness: 0.85 }); };
  const floorM = plank(31, [92, 66, 44], false, [3, 2]), wallM = plank(32, [86, 58, 38], true, [4, 1]), beamM = std({ color: 0x3a2818, roughness: 0.85 });
  const box = (w, h, d, m, x, y, z) => { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); g.add(b); return b; };
  box(W + 0.4, 0.1, D + 0.4, floorM, 0, -0.05, 0);                    // floor (top at 0)
  box(W + 0.4, 0.1, D + 0.4, wallM, 0, H + 0.05, 0);                  // ceiling (bottom at H)
  // walls: each runs 10 cm into the floor and ceiling and past the corners (no flush faces)
  box(0.12, H + 0.16, D + 0.3, wallM, -W / 2 - 0.06, H / 2, 0);
  box(0.12, H + 0.16, D + 0.3, wallM, W / 2 + 0.06, H / 2, 0);
  // the door wall (+z) with a doorway at x = 1.4 (1.0 × 1.95 m)
  const dx = 1.4, dw = 1.0, dh = 1.95;
  box((W / 2 + dx - dw / 2) + 0.2, H + 0.2, 0.12, wallM, (-W / 2 - 0.2 + dx - dw / 2) / 2, H / 2, D / 2 + 0.06);
  box((W / 2 - dx - dw / 2) + 0.2, H + 0.2, 0.12, wallM, (W / 2 + 0.2 + dx + dw / 2) / 2, H / 2, D / 2 + 0.06);
  box(dw + 0.04, H - dh + 0.1, 0.1, wallM, dx, dh + (H - dh) / 2 + 0.05, D / 2 + 0.06); // 1 cm thinner than the wall pieces it runs into
  // outside the doorway: the dark deck (a box far enough away that it can't fight with anything)
  box(2.6, 3, 0.1, new THREE.MeshBasicMaterial({ color: 0x05070c }), dx, 1, D / 2 + 1.6);
  // the stern wall (−z) with five windows: the wall is built in pieces around the openings
  const wy0 = 0.95, wy1 = 1.75, ww = 0.62, xs = [-1.6, -0.8, 0, 0.8, 1.6];
  box(W + 0.3, wy0 + 0.1, 0.12, wallM, 0, wy0 / 2 - 0.05, -D / 2 - 0.06);
  box(W + 0.3, H - wy1 + 0.1, 0.12, wallM, 0, wy1 + (H - wy1) / 2 + 0.05, -D / 2 - 0.06);
  const edges = [-W / 2 - 0.15, ...xs.flatMap((x) => [x - ww / 2, x + ww / 2]), W / 2 + 0.15];
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; box(b - a + 0.02, wy1 - wy0 + 0.04, 0.1, wallM, (a + b) / 2, (wy0 + wy1) / 2, -D / 2 - 0.06); } // thinner than the strips
  // frosted glass: a pale, faintly lit pane set 4 cm back inside each opening (moonlight through ice)
  const glass = new THREE.MeshStandardMaterial({ color: 0x9ab8d8, emissive: new THREE.Color(0.16, 0.24, 0.36), roughness: 0.3, metalness: 0 });
  const panes = xs.map((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.02, wy1 - wy0 + 0.02, 0.02), glass); p.position.set(x, (wy0 + wy1) / 2, -D / 2 - 0.08); g.add(p); return p; });
  // muntins: a cross in each window, 1 cm in front of the glass
  for (const x of xs) { box(0.03, wy1 - wy0 + 0.02, 0.03, beamM, x, (wy0 + wy1) / 2, -D / 2 - 0.055); box(ww + 0.02, 0.03, 0.03, beamM, x, (wy0 + wy1) / 2, -D / 2 - 0.055); }
  // ceiling beams (sunk 3 cm into the ceiling) and icicles hanging from them
  const ice = new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, roughness: 0.15, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1 });
  const r = mulberry32(9);
  for (let k = 0; k < 5; k++) {
    const z = -D / 2 + 0.5 + k * 0.85; box(W + 0.2, 0.16, 0.18, beamM, 0, H - 0.05, z);
    for (let i = 0; i < 9; i++) { const L = 0.05 + r() * 0.2, ic = new THREE.Mesh(new THREE.ConeGeometry(0.012 + r() * 0.012, L, 6), ice); ic.rotation.x = Math.PI; ic.position.set(-W / 2 + 0.4 + r() * (W - 0.8), H - 0.12 - L / 2, z + (r() - 0.5) * 0.1); g.add(ic); }
  }
  // the desk (top 4 cm thick; legs run 2 cm into the top and 1 cm into the floor)
  const deskM = plank(33, [110, 70, 40], false, [1, 1]);
  const DW = 1.5, DD = 0.8, DH = CABIN.deskH, dz = CABIN.deskZ;
  box(DW, 0.04, DD, deskM, 0, DH - 0.02, dz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.07, DH - 0.01, 0.07, deskM, sx * (DW / 2 - 0.08), (DH - 0.01) / 2 - 0.01, dz + sz * (DD / 2 - 0.08));
  // the chair (seat 46 cm) behind the desk, facing the door (+z)
  const cz = dz - 0.62, seatH = 0.46;
  box(0.5, 0.05, 0.46, deskM, 0, seatH - 0.025, cz);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.045, seatH - 0.03, 0.045, deskM, sx * 0.2, (seatH - 0.03) / 2 - 0.01, cz + sz * 0.18);
  box(0.46, 0.62, 0.05, deskM, 0, seatH + 0.29, cz - 0.21);
  // on the desk: the logbook (embedded 2 mm), an inkwell, a candle (unlit until the end), a pewter cup
  const book = buildLogbook(); book.position.set(0.05, DH - 0.002, dz + 0.04); g.add(book);
  const inkwell = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.06, 14), std({ color: 0x14181e, roughness: 0.25, metalness: 0.2 })));
  inkwell.position.set(0.52, DH + 0.028, dz + 0.1); g.add(inkwell);
  const candle = buildCandle(0.16); candle.group.position.set(-0.55, DH - 0.004, dz - 0.15); g.add(candle.group); candle.update(0, 0);
  const cup = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.1, 14), std({ color: 0x8a8a8e, metalness: 0.8, roughness: 0.4 })));
  cup.position.set(-0.4, DH + 0.048, dz + 0.22); g.add(cup);
  // a sea chest, a shelf of books and a hanging lamp (cold)
  box(0.9, 0.5, 0.5, plank(34, [70, 48, 30], false, [1, 1]), -2.0, 0.24, 0.6);
  box(1.2, 0.04, 0.3, deskM, -2.46, 1.5, -0.6).rotation.y = Math.PI / 2; // 1 cm into the wall
  const bookCols = [0x5a2a1a, 0x2a3a4a, 0x4a3a1a, 0x1a3a2a, 0x6a4a2a, 0x3a1a2a];
  for (let k = 0; k < 9; k++) { const h = 0.2 + r() * 0.08; box(0.16, h, 0.035, std({ color: bookCols[k % 6], roughness: 0.8 }), -2.36, 1.52 + h / 2 - 0.004, -1.1 + k * 0.045 + 0.02); }
  const lamp = buildHandLantern({ light: false }); lamp.set(0); lamp.group.position.set(0.0, H - 0.4, 0.35); g.add(lamp.group);
  box(0.012, 0.4, 0.012, std({ color: 0x24201a, metalness: 0.6, roughness: 0.5 }), 0.0, H - 0.4 + 0.18, 0.35); // the rod: from the handle up into the ceiling
  // everything in the room is frosted (walls lightly, tops heavily)
  frostAll(g, 0.22, 0.55);
  return { group: g, book, candle, inkwell, panes, lamp, door: { x: dx, w: dw, h: dh, z: D / 2 } };
}
