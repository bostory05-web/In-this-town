// Episode 002 props: the longboat, Thomas Reed's hat, the cast, and the paper
// documents (chart, logbook, the impossible map). Lettering is drawn large and
// bold so it stays crisp on screen instead of shimmering.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildHull, buildPuppet, std, shadowed, hullFloor } from '../builders.js';
import { woodTexture, canvas, toTex, cached, parchment } from '../textures.js';

// ------------------------------------------------------------------ cast
const SAILOR_COATS = [0x3a4f6a, 0x6a3a2a, 0x4a5a3a, 0x5a4a32, 0x2e3a5a, 0x6a5a3a, 0x4a3a4a, 0x2e5a5a, 0x5a3a3a, 0x3a3a3a, 0x6a6048];
export const CAST2 = {
  captain: { name: 'Captain Elias Ward', note: 'Brown greatcoat, grey beard, plain black tricorne', opts: { coat: 0x3e2a1c, hat: 'tricorne', hatColor: 0x111014, beard: 0x8e8b84, skin: 0xd09a78, scale: 1.06, trousers: 0x2a2520, sash: 0x1d2a3a } },
  reed: { name: 'Thomas Reed', note: 'Navigator. Young, clean-shaven, green coat, brown tricorne with gold trim', opts: { coat: 0x2c4a36, hat: 'tricorne', hatColor: 0x4a3018, trim: 0xc9a050, skin: 0xe0b08e, trousers: 0x3a3226, scale: 1.0 } },
  ...Object.fromEntries(SAILOR_COATS.map((c, k) => [`hand${k + 1}`, {
    name: `Sailor ${k + 1}${k === 0 ? ' (lookout)' : ''}`, note: k % 2 ? 'Plain shirt' : 'Striped shirt',
    opts: { coat: c, stripes: k % 2 === 0, hat: ['cap', 'bandana', 'cap', 'bandana'][k % 4], hatColor: [0x2a3a5a, 0x7a2a1a, 0x1a1a1a, 0x5a5a2a][k % 4], beard: k % 3 === 1 ? 0x3a2a1a : null, skin: [0xc89470, 0x9a6a4a, 0xd8a888, 0x7a5236][k % 4], trousers: 0x6a604c },
  }])),
};
export const cast2 = (id) => buildPuppet(CAST2[id].opts);

// ------------------------------------------------------------------ Reed's hat (matches the puppet's tricorne)
export function buildHat() {
  const g = new THREE.Group(), o = CAST2.reed.opts;
  const hatM = std({ color: o.hatColor, roughness: 0.85 });
  const brim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.04, 3), hatM)); brim.rotation.y = Math.PI; g.add(brim);
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.338, 0.338, 0.05, 3, 1, true), std({ color: o.trim, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })); tr.rotation.y = Math.PI; g.add(tr);
  const crown = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 12), hatM)); crown.position.y = 0.08; g.add(crown);
  return g;
}

// ------------------------------------------------------------------ the longboat (13 men)
export function buildLongboat() {
  const g = new THREE.Group();
  const mat = std({ map: woodTexture({ seed: 33, base: [104, 80, 56], planks: 12 }), side: THREE.DoubleSide, roughness: 0.85 });
  const H = buildHull({ L: 8.6, B: 2.5, top: 0.72, depth: 0.7, castle: 0.12, fore: 0.3, mat });
  g.add(H.hull, H.cap, hullFloor(H, -0.01, mat)); // floorboards (feet rest at y 0); the waterline is ~0.25 below
  const thwarts = [-2.7, -1.45, -0.2, 1.05, 2.3];
  thwarts.forEach((x) => { const s = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, H.half(0.5 + x / 8.6) * 1.9), mat)); s.position.set(x, 0.32, 0); g.add(s); });
  const stern = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 1.4), mat)); stern.position.set(-3.6, 0.42, 0); g.add(stern);
  const oarMat = std({ color: 0x8a6a40, roughness: 0.8 });
  const oars = [];
  [-2.7, -1.45, -0.2, 1.05].forEach((x) => { for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x + 0.35, 0.78, s * H.half(0.5 + x / 8.6) * 0.98); g.add(piv);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 5), oarMat); shaft.rotation.x = Math.PI / 2; shaft.position.z = s * 1.0; piv.add(shaft);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.62), oarMat); blade.position.z = s * 2.65; piv.add(blade);
    oars.push({ piv, s });
  } });
  // seats: [x, z, facing(+1 = toward bow)] for 13 men
  const seats = [];
  [-2.7, -1.45, -0.2, 1.05].forEach((x) => { seats.push([x, -0.5, -1], [x, 0.5, -1]); }); // 8 rowers face aft
  seats.push([-3.6, 0, 1]); // captain at the tiller
  seats.push([2.3, -0.45, 1], [2.3, 0.45, 1], [-3.3, 0.55, 1], [-3.3, -0.55, 1]); // 4 more (Reed is one)
  return {
    group: g, L: 8.6, B: 2.5, seats, oars,
    row(phase, amt = 1) { oars.forEach(({ piv, s }) => { piv.rotation.y = s * 0.5 * Math.sin(phase) * amt; piv.rotation.x = -s * (0.3 + 0.14 * Math.cos(phase) * amt); }); },
    shipOars() { oars.forEach(({ piv, s }) => { piv.rotation.set(-s * 1.35, 0, 0); }); },
  };
}

// ------------------------------------------------------------------ documents
const INK = 'rgba(28,16,8,0.95)';
function bold(ctx, text, x, y, size, { font = 'Hand', align = 'left', color = INK, rot = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.strokeStyle = color; ctx.lineWidth = size * 0.045; ctx.strokeText(text, 0, 0); ctx.fillText(text, 0, 0); ctx.restore();
}
function rose(ctx, cx, cy, R) {
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = INK; ctx.lineWidth = 7;
  for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; ctx.globalAlpha = k % 4 ? 0.14 : 0.35; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * R * 6, Math.sin(a) * R * 6); ctx.stroke(); }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, L = k % 2 ? R * 0.55 : R; ctx.beginPath(); ctx.moveTo(Math.cos(a) * L, Math.sin(a) * L); ctx.lineTo(Math.cos(a + 0.4) * R * 0.18, Math.sin(a + 0.4) * R * 0.18); ctx.lineTo(Math.cos(a - 0.4) * R * 0.18, Math.sin(a - 0.4) * R * 0.18); ctx.closePath(); ctx.fillStyle = k % 2 ? '#7a5a30' : INK; ctx.fill(); }
  ctx.restore();
}
function grid(ctx, W, H, step, x0 = 0) {
  ctx.strokeStyle = 'rgba(60,40,20,0.3)'; ctx.lineWidth = 7;
  for (let x = x0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
// The navigator's working chart: open ocean, the ship's track day by day, nothing else.
export function chartTexture() {
  return cached('ep2-chart', () => {
    const W = 2048, H = 1366, c = canvas(W, H), ctx = c.getContext('2d'); parchment(c, 41, 0.6);
    grid(ctx, W, H, 170, 60);
    bold(ctx, 'The Western Ocean', 110, 150, 96, { font: 'FellSC' });
    bold(ctx, 'by T. Reed, Navr.', 120, 230, 60);
    // coast fragments at the far edges only
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(1880, 0);
    for (let y = 0; y <= 520; y += 20) ctx.lineTo(1880 + Math.sin(y * 0.05) * 28 + y * 0.12, y); ctx.stroke();
    rose(ctx, 1640, 1040, 150);
    // the track: a dotted line ending in a cross, days marked
    ctx.setLineDash([22, 18]); ctx.strokeStyle = 'rgba(130,20,14,0.95)'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(300, 1150); ctx.bezierCurveTo(600, 1020, 820, 900, 1080, 760); ctx.stroke(); ctx.setLineDash([]);
    [[300, 1150, 'I'], [520, 1060, 'II'], [700, 965, 'III'], [860, 880, 'IV'], [980, 815, 'V'], [1080, 760, 'VI']].forEach(([x, y, d]) => {
      ctx.fillStyle = 'rgba(130,20,14,0.95)'; ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.fill(); bold(ctx, d, x + 10, y + 62, 52, { font: 'FellSC', color: 'rgba(130,20,14,0.95)' });
    });
    bold(ctx, 'no land', 1150, 640, 88, { rot: -0.06 });
    return toTex(c);
  });
}
// The captain's log: the entry for the day they found it.
export function logbookTexture(kind = 'entry') {
  return cached('ep2-log-' + kind, () => {
    const W = 1024, H = 1366, c = canvas(W, H), ctx = c.getContext('2d'); parchment(c, kind === 'entry' ? 51 : 52, 0.4);
    ctx.strokeStyle = 'rgba(80,50,25,0.22)'; ctx.lineWidth = 6; for (let y = 230; y < H - 60; y += 96) { ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W - 60, y); ctx.stroke(); }
    const lines = kind === 'entry'
      ? ['June the 14th, 1724', 'Island sighted at dawn', 'where none is charted.', 'Thirteen went ashore.', 'Twelve returned.', 'Mr Reed not found.', 'Lat. 24° 10′ N', 'Long. 61° 40′ W']
      : ['June the 23rd, 1724', 'Nine days searched.', 'Open sea. No bottom', 'at 200 fathoms.', 'God keep Thos. Reed.', '', 'Bearing home.', ''];
    lines.forEach((l, k) => bold(ctx, l, 90, 210 + k * 96, k === 0 ? 70 : 62));
    return toTex(c);
  });
}
// The map found inside the logbook: the island, in Reed's hand, dated 1734.
export function islandMapTexture() {
  return cached('ep2-islandmap', () => {
    const W = 2048, H = 1536, c = canvas(W, H), ctx = c.getContext('2d'); parchment(c, 77, 1.0);
    grid(ctx, W, H, 256, 128);
    // the island outline (same ellipse-ish shape as the 3D island)
    const r = mulberry32(5), cx = 1000, cy = 760;
    const pts = []; for (let a = 0; a < Math.PI * 2; a += 0.05) { const rr = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7) + (r() - 0.5) * 0.02; pts.push([cx + Math.cos(a) * 520 * rr, cy + Math.sin(a) * 370 * rr]); }
    ctx.fillStyle = 'rgba(150,120,70,0.25)'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
    for (let k = 1; k < 4; k++) { ctx.lineWidth = 7; ctx.globalAlpha = 0.4 - k * 0.08; ctx.beginPath(); pts.forEach(([x, y], i) => { const X = cx + (x - cx) * (1 + k * 0.06), Y = cy + (y - cy) * (1 + k * 0.08); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // little palm symbols
    for (let k = 0; k < 40; k++) { const a = r() * 6.3, e = 0.25 + r() * 0.6, x = cx + Math.cos(a) * 520 * e, y = cy + Math.sin(a) * 370 * e; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(x, y); for (let f = 0; f < 5; f++) { const fa = -Math.PI / 2 + (f - 2) * 0.6; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(fa) * 14, y + Math.sin(fa) * 14 - 6, x + Math.cos(fa) * 26, y + Math.sin(fa) * 26 + 8); } ctx.stroke(); }
    // the stone circle with its spiral, at the island's heart
    ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx + 90, cy - 60, 62, 0, 7); ctx.stroke();
    ctx.beginPath(); for (let a = 0; a < Math.PI * 6; a += 0.1) { const rr = 4 + a * 2.6; const x = cx + 90 + Math.cos(a) * rr, y = cy - 60 + Math.sin(a) * rr; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    // the landing beach and the anchorage
    ctx.setLineDash([18, 14]); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 60, cy + 360); ctx.lineTo(cx - 40, cy + 560); ctx.stroke(); ctx.setLineDash([]);
    bold(ctx, '⚓', cx - 70, cy + 640, 90, { font: 'serif' });
    rose(ctx, 1760, 300, 130);
    bold(ctx, 'Lat. 24° 10′ N', 140, 1300, 72);
    bold(ctx, 'Long. 61° 40′ W', 140, 1390, 72);
    bold(ctx, 'Thos. Reed', 1360, 1300, 110, { rot: -0.04 });
    bold(ctx, 'Anno 1734', 1420, 1430, 96, { rot: -0.03, color: 'rgba(120,20,12,0.95)' });
    return toTex(c);
  });
}
