// Episode 004 props: the new crew of the Marigold and Crowe's men (people.js), Vane's map,
// the coin, the gold, a sack. Flat things lie a few millimetres proud of what they rest on.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { std, shadowed } from '../builders.js';
import { canvas, toTex, cached, parchment } from '../textures.js';
import { buildPerson } from '../people.js';

export const SCALE = 1.1;
export const CAST4 = {
  reyes: { name: 'Captain Isabel Reyes', opts: { skin: 0xc48a64, hair: 0x1e140e, hairStyle: 'long', iris: 0x3a2a1a, nose: 'button', coat: 0x1d5a5c, coatLen: 0.55, trim: 0xd8aa4a, shirt: 0xf2ead8, trousers: 0x3a3226, hat: 'tricorne', hatColor: 0x1a2a2c, sash: 0xb02a1e, build: 0.9, height: 0.97, earring: true } },
  tom: { name: 'Old Tom Bly', opts: { skin: 0xdca684, hair: 0xe8e4dc, hairStyle: 'bald', beard: 0xe8e4dc, beardStyle: 'full', iris: 0x5a6a7a, nose: 'bulb', shirt: 0xeadcc0, vest: 0x7a5434, trousers: 0x4a4234, hat: 'wide', hatColor: 0xd6b874, build: 1.05, belly: 0.55, height: 0.95 } },
  kofi: { name: 'Kofi', opts: { skin: 0x5a3a26, hair: 0x120c08, hairStyle: 'bald', iris: 0x2a1a0e, nose: 'bulb', shirt: 0xe0d2b0, trousers: 0x3a4a5a, sash: 0xd8a420, build: 1.3, belly: 0.2, height: 1.07, earring: true } },
  nell: { name: 'Nell, the navigator', opts: { skin: 0xf0c6a2, hair: 0xa8461c, hairStyle: 'tied', iris: 0x3a7a4a, nose: 'button', shirt: 0xf4eee0, vest: 0x2a6a40, trousers: 0x5a4a38, scarf: 0xe8b43a, build: 0.84, height: 0.93, sleeves: 'long' } },
  pip: { name: 'Pip, the cabin boy', opts: { skin: 0x9a6442, hair: 0x1a120c, hairStyle: 'curly', iris: 0x2a1a0e, nose: 'button', shirt: 0xf4ecd8, vest: 0xd0502a, trousers: 0x5a4a3a, build: 0.82, height: 0.78 } },
  crowe: { name: 'Captain Silas Crowe', opts: { skin: 0xe4b896, hair: 0x0e0c0c, hairStyle: 'tied', beard: 0x0e0c0c, beardStyle: 'goatee', iris: 0x8a9aa4, nose: 'hook', coat: 0xa8161a, coatLen: 0.8, trim: 0xe0b450, vest: 0x161414, shirt: 0xece4d0, trousers: 0x1e1a18, hat: 'tricorne', hatColor: 0x0e0c0c, sash: 0x161414, build: 1.0, height: 1.05 } },
  gull1: { name: "Crowe's man", opts: { skin: 0xa87048, hair: 0x1a1410, hairStyle: 'short', beard: 0x1a1410, beardStyle: 'mustache', iris: 0x2a1a0e, nose: 'hook', shirt: 0x8a8678, vest: 0x2e241c, trousers: 0x2a2a2a, hat: 'bandana', hatColor: 0x26262a, build: 1.18, height: 1.02 } },
  gull2: { name: "Crowe's man", opts: { skin: 0xd8a07e, hair: 0x8a3a1a, hairStyle: 'short', beard: 0x8a3a1a, beardStyle: 'full', iris: 0x4a5a3a, nose: 'bulb', shirt: 0x5a5a4c, trousers: 0x3a3028, build: 1.05, belly: 0.3, height: 1.0 } },
};
export function castMember(id) {
  const p = buildPerson(CAST4[id].opts);
  p.h = (CAST4[id].opts.height || 1) * SCALE; p.group.scale.setScalar(p.h); p.id = id;
  return p;
}

// ------------------------------------------------------------------ Vane's map (front: the island; back: the three lines)
const INK = 'rgba(40,22,10,0.94)';
function write(ctx, text, x, y, size, { font = 'Caveat', color = INK, rot = 0, align = 'left' } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "${font}"`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(text, 0, 0); ctx.restore();
}
export function mapTexture(side = 'front') {
  return cached('vanemap-' + side, () => {
    const W = 1400, H = 1000, c = canvas(W, H), ctx = c.getContext('2d');
    parchment(c, side === 'front' ? 41 : 42, 0.7);
    if (side === 'front') {
      // the island, drawn from above: coast, reef dashes, jungle hatching, path, turtle, tower, crown
      ctx.save(); ctx.translate(W / 2, H / 2 + 20);
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const r = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11); const x = Math.cos(a) * 470 * r, y = Math.sin(a) * 330 * r; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      ctx.setLineDash([14, 18]); ctx.lineWidth = 4; ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const x = Math.cos(a) * 560, y = Math.sin(a) * 410; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      const r = mulberry32(5); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,60,20,0.6)';
      for (let k = 0; k < 120; k++) { const a = r() * 6.3, d = Math.sqrt(r()) * 0.7; const x = Math.cos(a) * 470 * d, y = Math.sin(a) * 330 * d; ctx.beginPath(); ctx.arc(x, y, 12, Math.PI, 0); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(150,30,20,0.9)'; ctx.lineWidth = 7; ctx.setLineDash([18, 14]); ctx.beginPath(); ctx.moveTo(10, 290); ctx.bezierCurveTo(30, 180, 60, 80, 70, -40); ctx.stroke(); ctx.setLineDash([]);
      // turtle
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(10, 300, 34, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(10, 268, 11, 0, Math.PI * 2); ctx.fill();
      // tower
      ctx.fillRect(-40, -120, 30, 60); ctx.beginPath(); ctx.moveTo(-46, -120); ctx.lineTo(-25, -148); ctx.lineTo(-4, -120); ctx.fill();
      // crown
      ctx.strokeStyle = 'rgba(150,30,20,0.95)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(60, -40); ctx.lineTo(55, -80); ctx.lineTo(75, -62); ctx.lineTo(90, -90); ctx.lineTo(105, -62); ctx.lineTo(125, -80); ctx.lineTo(120, -40); ctx.closePath(); ctx.stroke();
      ctx.restore();
      write(ctx, 'Isla de la Marea', W / 2, 110, 84, { align: 'center', font: 'Pirata' });
      write(ctx, 'B. Vane  ·  1627', W - 90, H - 70, 48, { align: 'right' });
      // compass
      ctx.save(); ctx.translate(150, H - 160); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, L = k % 2 ? 40 : 80; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(a) * L, -Math.cos(a) * L); ctx.stroke(); } write(ctx, 'N', 0, -95, 40, { align: 'center' }); ctx.restore();
    } else {
      write(ctx, 'Follow the turtle to the bells.', 130, 300, 86, { rot: -0.02 });
      write(ctx, 'Ring them as the sea once rang for me.', 110, 470, 80, { rot: -0.015 });
      write(ctx, 'Then wait for noon, and the shadow', 130, 640, 80, { rot: -0.02 });
      write(ctx, 'will show you the door.', 160, 760, 80, { rot: -0.02 });
      write(ctx, '— B. V.', W - 160, H - 90, 64, { align: 'right' });
    }
    const t = toTex(c); t.anisotropy = 8; return t;
  });
}
export function buildMap() { // a sheet ~0.56 x 0.4 m, front up (+y), with a slight curl; back face shows the lines
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(0.56, 0.4, 24, 4); const pp = geo.attributes.position;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i); pp.setZ(i, 0.025 * Math.pow(Math.abs(x) / 0.28, 3)); }
  geo.computeVertexNormals(); geo.rotateX(-Math.PI / 2);
  const front = shadowed(new THREE.Mesh(geo, std({ map: (() => { const t = mapTexture('front').clone(); t.center.set(0.5, 0.5); t.rotation = Math.PI; t.needsUpdate = true; return t; })(), roughness: 0.9, side: THREE.FrontSide })));
  const back = shadowed(new THREE.Mesh(geo.clone(), std({ map: mapTexture('back'), roughness: 0.9, side: THREE.BackSide })));
  { const uv = back.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  g.add(front, back);
  return g;
}

// ------------------------------------------------------------------ the coin
export function coinTexture(side) {
  return cached('coin-' + side, () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(S * 0.42, S * 0.4, 20, S / 2, S / 2, S / 2); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.6, '#e8b840'); g.addColorStop(1, '#9a6a18');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(90,60,10,0.9)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.44, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.36, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(80,50,8,0.95)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (side === 'face') {
      // profile of a bearded man with a crown, facing left
      ctx.save(); ctx.translate(S / 2 + 10, S / 2 + 10); ctx.fillStyle = 'rgba(110,70,10,0.95)';
      ctx.beginPath(); ctx.moveTo(-60, -40); ctx.quadraticCurveTo(-75, -10, -88, 0); ctx.lineTo(-70, 10); ctx.quadraticCurveTo(-72, 30, -60, 45); ctx.quadraticCurveTo(-40, 95, 10, 100); ctx.quadraticCurveTo(60, 90, 70, 40); ctx.quadraticCurveTo(85, -30, 40, -70); ctx.quadraticCurveTo(-20, -90, -60, -40); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-50, -70); ctx.lineTo(-45, -120); ctx.lineTo(-20, -90); ctx.lineTo(0, -130); ctx.lineTo(20, -92); ctx.lineTo(48, -118); ctx.lineTo(50, -70); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8d870'; ctx.beginPath(); ctx.arc(-38, -22, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.font = 'bold 44px "Pirata"'; const txt = 'BARTHOLOMEW · VANE · REX · '; for (let k = 0; k < txt.length; k++) { const a = -Math.PI / 2 + (k / txt.length) * Math.PI * 2; ctx.save(); ctx.translate(S / 2 + Math.cos(a) * S * 0.4, S / 2 + Math.sin(a) * S * 0.4); ctx.rotate(a + Math.PI / 2); ctx.fillText(txt[k], 0, 0); ctx.restore(); }
    } else {
      ctx.font = 'bold 150px "Pirata"'; ctx.fillText('1827', S / 2, S / 2 + 6);
      ctx.font = 'bold 40px "Pirata"'; ctx.fillText('MAREA', S / 2, S / 2 - 110); ctx.fillText('✦  ✦  ✦', S / 2, S / 2 + 115);
    }
    return toTex(c);
  });
}
export function buildCoin(scale = 1) { // a 4 cm gold coin lying flat (face up, +y), origin at its centre
  const g = new THREE.Group();
  const gold = std({ color: 0xe8b84a, metalness: 0.9, roughness: 0.28 });
  const rim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.003, 48), gold)); g.add(rim);
  for (const [side, y, rx] of [['face', 0.00152, -Math.PI / 2], ['year', -0.00152, Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0196, 48), std({ map: coinTexture(side), metalness: 0.75, roughness: 0.3, bumpMap: coinTexture(side), bumpScale: 0.6 }));
    m.rotation.x = rx; m.position.y = y + Math.sign(y) * 0.0004; g.add(m); // 0.4 mm proud of the rim faces
  }
  g.scale.setScalar(scale); return g;
}

// ------------------------------------------------------------------ the treasure
export function warmEnvironment() { // a simple equirect "room" so metals have something warm to reflect
  return cached('warm-env', () => {
    const W = 512, H = 256, c = canvas(W, H), ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fff4d0'); g.addColorStop(0.35, '#d8a050'); g.addColorStop(0.5, '#6a4a2a'); g.addColorStop(1, '#2a1c10');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.fillRect(40 + k * 80, 30, 18, 60); }
    const t = toTex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
  });
}
// a pile of overlapping coins, drawn: the dome under the loose coins reads as more gold, not as a blob
function coinPileTexture() {
  return cached('coin-pile', () => {
    const S = 1024, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(77);
    ctx.fillStyle = '#7a5214'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const x = r() * S, y = r() * S, rad = 16 + r() * 6, sq = 0.45 + r() * 0.55, a = r() * Math.PI;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, sq);
      const g = ctx.createRadialGradient(-rad * 0.3, -rad * 0.3, 1, 0, 0, rad);
      const b = 0.75 + r() * 0.35;
      g.addColorStop(0, `rgb(${255 * b | 0},${236 * b | 0},${150 * b | 0})`); g.addColorStop(0.7, `rgb(${226 * b | 0},${170 * b | 0},${60 * b | 0})`); g.addColorStop(1, `rgb(${150 * b | 0},${100 * b | 0},${30 * b | 0})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,10,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(120,80,20,0.45)'; ctx.stroke();
      ctx.restore();
    }
    const t = toTex(c, { repeat: true }); t.repeat.set(5, 2); t.anisotropy = 8; return t;
  });
}
export function buildGold({ heaps = [[0, 0, 1.2, 0.8]], seed = 1, coinsPer = 900 } = {}) {
  const g = new THREE.Group(), r = mulberry32(seed);
  const gold = std({ color: 0xf0c050, metalness: 1.0, roughness: 0.22 });
  const coinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.004, 14);
  const n = heaps.length * coinsPer; const inst = shadowed(new THREE.InstancedMesh(coinGeo, gold, n));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), ps = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  let k = 0;
  const mound = [];
  const coreMat = std({ map: coinPileTexture(), bumpMap: coinPileTexture(), bumpScale: 0.45, color: 0xffffff, metalness: 0.8, roughness: 0.42 });
  for (const [x, z, R, Hh] of heaps) {
    // solid core (so gaps between coins show gold, not floor)
    const coreG = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); coreG.scale(R * 0.98, Hh * 0.97, R * 0.98);
    const core = shadowed(new THREE.Mesh(coreG, coreMat)); core.position.set(x, 0, z); g.add(core); mound.push({ x, z, R, Hh });
    for (let i = 0; i < coinsPer; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 1.02; const hh = Hh * Math.sqrt(Math.max(0, 1 - (d / R) ** 2));
      // lie on the dome, tilted to its slope with some scatter (each coin's centre 1–3 mm above the dome)
      const nx = Math.cos(a) * d / (R * R), nz = Math.sin(a) * d / (R * R), ny = hh / (Hh * Hh) || 1;
      const nrm = new THREE.Vector3(nx, ny, nz).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm).multiply(new THREE.Quaternion().setFromEuler(e.set((r() - 0.5) * 0.6, r() * 6.3, (r() - 0.5) * 0.6)));
      ps.set(x + Math.cos(a) * d, Math.max(0.003, hh) + 0.002 + r() * 0.012, z + Math.sin(a) * d);
      m4.compose(ps, q, sc); inst.setMatrixAt(k++, m4);
    }
  }
  inst.count = k; g.add(inst);
  return { group: g, mound, gold };
}
export function buildChest(open = true) { // origin at the base centre; lid hinges at the back (-z)
  const g = new THREE.Group();
  const wood = std({ color: 0x6a4424, roughness: 0.8 }), iron = std({ color: 0x2a2420, metalness: 0.6, roughness: 0.5 });
  const W = 0.9, D = 0.55, H = 0.45;
  const box = new THREE.Group(); g.add(box);
  const parts = [[W, 0.04, D, 0, 0.02, 0], [W, H, 0.04, 0, H / 2, D / 2 - 0.02], [W, H, 0.04, 0, H / 2, -D / 2 + 0.02], [0.04, H, D - 0.08, W / 2 - 0.02, H / 2, 0], [0.04, H, D - 0.08, -W / 2 + 0.02, H / 2, 0]];
  parts.forEach(([w, h, d, x, y, z]) => { const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood)); m.position.set(x, y, z); box.add(m); });
  for (const x of [-0.3, 0.3]) { const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, H + 0.01, D + 0.012), iron)); b.position.set(x, H / 2, 0); box.add(b); }
  const lid = new THREE.Group(); lid.position.set(0, H, -D / 2); g.add(lid);
  const lg = new THREE.CylinderGeometry(D / 2, D / 2, W, 20, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.translate(0, 0, D / 2);
  const lm = shadowed(new THREE.Mesh(lg, wood)); lm.material.side = THREE.DoubleSide; lid.add(lm);
  lid.rotation.x = open ? -1.9 : 0;
  const fill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0xf0c050, metalness: 1, roughness: 0.25 }));
  fill.scale.set(W / 2 - 0.05, 0.14, D / 2 - 0.05); fill.position.y = H - 0.04; g.add(fill);
  return { group: g, lid };
}
export function buildGoblet() {
  const pts = [[0.001, 0], [0.06, 0], [0.06, 0.012], [0.012, 0.03], [0.012, 0.1], [0.05, 0.13], [0.06, 0.2], [0.055, 0.2], [0.045, 0.14], [0.001, 0.13]].map(([r, y]) => new THREE.Vector2(r, y));
  return shadowed(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), std({ color: 0xf0c050, metalness: 1, roughness: 0.2 })));
}
export function buildCrown() {
  const g = new THREE.Group(), gold = std({ color: 0xf0c050, metalness: 1, roughness: 0.2 });
  const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 32, 1, true), gold)); band.material.side = THREE.DoubleSide; band.position.y = 0.035; g.add(band);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; const s = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), gold)); s.position.set(Math.cos(a) * 0.12, 0.11, Math.sin(a) * 0.12); g.add(s); const j = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), std({ color: k % 2 ? 0xc01020 : 0x1040c0, roughness: 0.15, metalness: 0.2 })); j.position.set(Math.cos(a) * 0.123, 0.035, Math.sin(a) * 0.123); g.add(j); }
  return g;
}
export function buildSack(color = 0xb09a70) { // a filled sack, origin at its bottom
  const pts = [[0.001, 0], [0.16, 0.02], [0.22, 0.12], [0.2, 0.3], [0.1, 0.42], [0.05, 0.45], [0.07, 0.52], [0.001, 0.53]].map(([r, y]) => new THREE.Vector2(r, y));
  return shadowed(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), std({ color, roughness: 0.95 })));
}
