// Episode 007: the Black Kestrel, built for close work on deck in daylight.
// Ship space: bow toward +x, stern at -x, port -z / starboard +z, y up. The main deck is at DECK,
// the quarterdeck (over the captain's cabin) at QDECK. Everything people stand on is a solid, closed
// surface: the deck reaches the inner lining of the bulwarks on both sides (no slit of hull or sea to
// see through from above), and the berth deck under the hatch sits above the waterline so the sea plane
// that runs through every hull never shows inside her.
// No-z-fight rules kept here: every part that touches another overlaps it by a few cm or stands clear
// of it by >= 1 cm; no two faces share a plane (the deck runs under the lining, the lining runs under the
// cap rail, props stand on the deck with their own base).
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { buildHull, buildLantern, std, shadowed } from '../builders.js';
import { woodTexture, hullTexture, sailTexture, flagTexture } from '../textures.js';

export const SHIP = { L: 30, B: 8, top: 3, depth: 3.2, castle: 2.2, fore: 0.9 };
export const DECK = 2.0;           // main deck (ship space)
export const QDECK = 3.95;         // quarterdeck (a full-height cabin under it)
export const QX = -9.0;            // front wall of the stern cabin / quarterdeck edge
export const MAINX = 0.6;          // mainmast
export const FOREX = 7.8;          // foremast
export const HATCHX = -3.6;        // main hatch (ladder down to the berth deck)
export const TOPY = DECK + 12.5;   // the main top (lookout's platform), top surface
export const BERTH = 0.75;         // berth deck under the hatch (above the waterline at 0.4)
export const WATERLINE = 0.4;
export const LAMP = { x: -13.2, z: 0 };   // the stern lantern's post on the quarterdeck (glass at x + 0.36, QDECK + ~1.5)      // ship-space height of the calm sea surface (group sits at y = -WATERLINE)

const u2x = (u) => (u - 0.5) * SHIP.L;
const x2u = (x) => x / SHIP.L + 0.5;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function halfB(u) {
  const f = u < 0.6 ? 0.8 + 0.2 * Math.sin((Math.PI / 2) * (u / 0.6)) : Math.pow(Math.cos((Math.PI / 2) * (u - 0.6) / 0.4), 0.8);
  return (SHIP.B / 2) * Math.max(f, 0.015);
}
export const topY = (u) => SHIP.top + SHIP.castle * sm(0.25, 0.0, u) + SHIP.fore * sm(0.78, 1.0, u);
const botY = (u) => -SHIP.depth + SHIP.depth * 0.4 * sm(0.72, 1.0, u) + SHIP.depth * 0.18 * sm(0.12, 0.0, u);
// inside half-width of the hull at height y (same shape as buildHull)
export function wIn(u, y) {
  const t = topY(u), b = botY(u); if (y <= b) return 0; if (y >= t) return halfB(u);
  const s = Math.pow((t - y) / (t - b), 1 / 1.4), c = Math.sqrt(Math.max(0, 1 - s * s));
  return halfB(u) * Math.pow(c, 0.7);
}
export const widthAt = (x, y = DECK) => wIn(x2u(x), y);

function strip(u0, u1, N, fn) { // a surface from rows of points: fn(u) -> [ [x,y,z], ... ] (same count per row)
  const P = [], UV = [], I = []; let n = 0;
  for (let i = 0; i <= N; i++) {
    const u = u0 + (u1 - u0) * i / N, row = fn(u); n = row.length;
    row.forEach(([x, y, z], j) => { P.push(x, y, z); UV.push(x / 6, j / (n - 1)); });
    if (i) for (let j = 0; j < n - 1; j++) { const a = (i - 1) * n + j, b = i * n + j; I.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I); g.computeVertexNormals(); return g;
}
function planar(g, s = 6) { // deck-style uv: planks along x
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / s; uv[i * 2 + 1] = p.getZ(i) / s; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
function deckSurface(u0, u1, y, inset = 0.99) {
  const N = 60, P = [], I = [];
  for (let i = 0; i <= N; i++) { const u = u0 + (u1 - u0) * i / N, w = wIn(u, y) * inset; for (let j = 0; j <= 8; j++) P.push(u2x(u), y, -w + 2 * w * j / 8); }
  for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j, b = a + 9; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return planar(g);
}
function tube(pts, r, seg = 8) { const c = new THREE.CatmullRomCurve3(pts); return new THREE.TubeGeometry(c, Math.max(8, pts.length * 3), r, seg, false); }
function cyl(a, b, r0, r1 = r0, seg = 12, mat) { // a cylinder from point a to point b (always give it a material)
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, false);
  const m = new THREE.Mesh(g, mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m;
}

export function buildKestrel({ name = 'BLACK KESTREL', seed = 7, sailTint = 0xf2ead8 } = {}) {
  const ship = new THREE.Group(); ship.name = 'kestrel';
  const rnd = mulberry32(seed);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (m, parent = ship) => { parent.add(m); return m; };
  const S = (m) => shadowed(m);

  // ---------------- materials
  const deckTex = woodTexture({ seed: 7, base: [176, 136, 94], planks: 12, dirt: 0.25 }).clone(); deckTex.needsUpdate = true;
  deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
  const deckM = std({ map: deckTex, roughness: 0.85 });
  const liningTex = woodTexture({ seed: 21, base: [130, 92, 58], planks: 6 }).clone(); liningTex.needsUpdate = true; liningTex.wrapS = liningTex.wrapT = THREE.RepeatWrapping;
  const liningM = std({ map: liningTex, roughness: 0.8, side: THREE.DoubleSide });
  const woodM = std({ map: woodTexture({ seed: 5, base: [120, 82, 52], planks: 4 }), roughness: 0.75 });
  const darkM = std({ map: woodTexture({ seed: 4, base: [84, 56, 36], planks: 6, vertical: true }), roughness: 0.8 });
  const railM = std({ color: 0x3a2618, roughness: 0.6 });
  const mastM = std({ map: woodTexture({ seed: 9, base: [150, 108, 66], planks: 3, vertical: true }), roughness: 0.7 });
  const ropeM = std({ color: 0x3a2c1c, roughness: 0.9 });
  const ironM = std({ color: 0x1e1e20, metalness: 0.6, roughness: 0.45 });
  const brassM = std({ color: 0xb08a3c, metalness: 0.85, roughness: 0.3 });

  // ---------------- hull (outside: black and ochre, the Kestrel's colours)
  const hullMat = std({ map: hullTexture({ band: [178, 124, 40], wood: [38, 30, 26], top: [26, 20, 16], gunports: true }), side: THREE.DoubleSide, roughness: 0.75 });
  const H = buildHull({ ...SHIP, mat: hullMat });
  S(H.hull); add(H.hull); add(H.cap);
  // inside of the hull below the berth deck is never seen; above it, the bulwark lining covers it
  // ---------------- decks
  const deck = S(new THREE.Mesh(deckSurface(0.005, 0.975, DECK), deckM)); deck.name = 'deck'; add(deck);
  // a thick edge under the deck (a beam shelf) so a grazing view from above never sees under it
  const shelf = new THREE.Mesh(deckSurface(0.005, 0.975, DECK - 0.18, 0.995), std({ color: 0x2a1c12, roughness: 1, side: THREE.DoubleSide })); add(shelf);
  const qd = S(new THREE.Mesh(deckSurface(0.003, x2u(QX), QDECK), deckM)); qd.name = 'qdeck'; add(qd);
  const berth = new THREE.Mesh(deckSurface(0.08, 0.9, BERTH), std({ map: deckTex, roughness: 0.95, color: 0x6a5a4a })); add(berth);
  // bulwark lining: wood planks from below the deck up to just under the cap rail, 1.5% inside the hull
  const lining = (s, u0, u1, y0) => S(new THREE.Mesh(strip(u0, u1, 80, (u) => {
    const t = topY(u) - 0.02, rows = [];
    for (let k = 0; k <= 6; k++) { const y = y0 + (t - y0) * k / 6; rows.push([u2x(u), y, s * wIn(u, y) * 0.988]); }
    return rows;
  }), liningM));
  for (const s of [-1, 1]) { add(lining(s, 0.004, 0.985, DECK - 0.05)); }
  // transom inside (stern wall) above the quarterdeck
  { const w = wIn(0.004, QDECK) * 0.99, t = topY(0.004); const g = new THREE.PlaneGeometry(2 * w, t - QDECK + 0.05); const m = S(new THREE.Mesh(g, liningM)); m.position.set(u2x(0.004) + 0.02, (t + QDECK) / 2 - 0.02, 0); m.rotation.y = Math.PI / 2; add(m); }
  // cap rail along the top edge of both sides
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= 40; i++) { const u = 0.004 + 0.976 * i / 40; pts.push(V(u2x(u), topY(u) + 0.02, s * halfB(u) * 0.985)); }
    add(S(new THREE.Mesh(tube(pts, 0.075, 10), railM)));
  }
  // ---------------- stern cabin front wall (under the quarterdeck), door + two windows, a rail above
  const cw = widthAt(QX, DECK) * 0.988;
  const wallH = QDECK - DECK;
  const wallG = new THREE.Shape(); wallG.moveTo(-cw, 0); wallG.lineTo(cw, 0); wallG.lineTo(cw, wallH + 0.06); wallG.lineTo(-cw, wallH + 0.06); wallG.lineTo(-cw, 0);
  const door = new THREE.Path(); door.moveTo(-0.45, 0); door.lineTo(0.45, 0); door.lineTo(0.45, 1.75); door.lineTo(-0.45, 1.75); door.lineTo(-0.45, 0); wallG.holes.push(door);
  for (const s of [-1, 1]) { const w = new THREE.Path(); w.moveTo(s * 1.5 - 0.34, 0.85); w.lineTo(s * 1.5 + 0.34, 0.85); w.lineTo(s * 1.5 + 0.34, 1.45); w.lineTo(s * 1.5 - 0.34, 1.45); w.lineTo(s * 1.5 - 0.34, 0.85); wallG.holes.push(w); }
  const wallGeo = new THREE.ExtrudeGeometry(wallG, { depth: 0.12, bevelEnabled: false }); wallGeo.rotateY(Math.PI / 2);
  const wall = S(new THREE.Mesh(wallGeo, darkM)); wall.position.set(QX + 0.06, DECK - 0.01, 0); add(wall);
  // behind the openings: the dim cabin (a dark box so the windows and door read as a room, not a hole)
  const inside = new THREE.Mesh(new THREE.BoxGeometry(2.4, wallH - 0.05, 2 * cw - 0.2), std({ color: 0x1a120c, roughness: 1, side: THREE.BackSide }));
  inside.position.set(QX - 1.3, DECK + 0.012 + (wallH - 0.05) / 2, 0); // 1 cm above the deck (its floor face would z-fight it) add(inside);
  const glassM = std({ color: 0x2a3a40, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.55 });
  for (const s of [-1, 1]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.6), glassM); gl.position.set(QX, DECK + 1.14, s * 1.5); gl.rotation.y = Math.PI / 2; add(gl); }
  // the door leaf, hinged at its port edge; open() swings it
  const doorPiv = new THREE.Group(); doorPiv.position.set(QX + 0.02, DECK, -0.44); add(doorPiv);
  const leaf = S(new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.73, 0.87), std({ map: woodTexture({ seed: 12, base: [92, 60, 38], planks: 4, vertical: true }), roughness: 0.75 })));
  leaf.position.set(0, 0.875, 0.435); doorPiv.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), brassM); knob.position.set(0.05, 0.9, 0.78); doorPiv.add(knob);
  // quarterdeck front rail with turned balusters
  const rail = S(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 2 * widthAt(QX, QDECK) * 0.97), railM)); rail.position.set(QX + 0.1, QDECK + 0.95, 0); add(rail);
  for (let k = -9; k <= 9; k++) { if (Math.abs(k) <= 1) continue; const b = S(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.92, 10), woodM)); b.position.set(QX + 0.1, QDECK + 0.47, k * 0.36); add(b); }
  // two ladders up to the quarterdeck (port and starboard of the door)
  for (const s of [-1, 1]) {
    const z = s * 2.35, x0 = QX + 1.45;
    for (const e of [-0.32, 0.32]) add(S(cyl(V(x0, DECK, z + e), V(QX + 0.05, QDECK + 0.05, z + e), 0.04, 0.04, 8, woodM)));
    for (let k = 1; k <= 6; k++) { const f = k / 7; const st = S(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.6), woodM)); st.position.set(x0 + (QX + 0.05 - x0) * f, DECK + (QDECK - DECK) * f, z); add(st); }
  }
  // ---------------- stern lantern: a tall lantern on a post at the taffrail (the episode's light)
  // (a post standing on the quarterdeck near the taffrail, the lamp at a boy's reach: glass ~1.5 m up)
  const lanPost = S(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.0, 12), railM));
  lanPost.position.set(LAMP.x, QDECK + 0.99, LAMP.z); add(lanPost);
  const arm = S(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), railM)); arm.position.set(LAMP.x + 0.19, QDECK + 1.96, LAMP.z); add(arm);
  const sternLantern = buildLantern({ intensity: 0, distance: 14 }); sternLantern.group.scale.setScalar(1.2);
  sternLantern.group.position.set(LAMP.x + 0.36, QDECK + 1.96, LAMP.z); add(sternLantern.group);
  // ---------------- wheel on the quarterdeck
  const wheel = new THREE.Group(); wheel.position.set(QX - 2.0, QDECK + 1.05, 0); wheel.rotation.y = Math.PI / 2; add(wheel);
  add(S(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 10, 40), woodM)), wheel);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const sp = S(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 8), woodM)); sp.rotation.z = a; add(sp, wheel); }
  add(S(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), brassM)), wheel).rotation.x = Math.PI / 2;
  const binn = S(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.05, 0.5), darkM)); binn.position.set(QX - 2.0, QDECK + 0.52, 0); add(binn);

  // ---------------- masts, tops, yards, sails, rigging
  const sailTex = sailTexture(seed + 20, false);
  const sailM = std({ map: sailTex, color: sailTint, roughness: 0.95, side: THREE.DoubleSide });
  const masts = [];
  const mast = (x, h, topAt, sc) => {
    const g = new THREE.Group(); g.position.set(x, DECK, 0); add(g);
    const m = S(new THREE.Mesh(new THREE.CylinderGeometry(0.17 * sc, 0.3 * sc, h, 24), mastM)); m.position.y = h / 2 - 0.4; g.add(m);
    const coat = S(new THREE.Mesh(new THREE.CylinderGeometry(0.42 * sc, 0.46 * sc, 0.3, 24), darkM)); coat.position.y = 0.1; g.add(coat); // mast coat on the deck
    // the top: a round platform with a low rail
    const top = S(new THREE.Mesh(new THREE.CylinderGeometry(1.25 * sc, 1.1 * sc, 0.16, 32), woodM)); top.position.y = topAt - 0.08; g.add(top);
    const ring = S(new THREE.Mesh(new THREE.TorusGeometry(1.2 * sc, 0.035, 8, 48), railM)); ring.rotation.x = Math.PI / 2; ring.position.y = topAt + 0.85; g.add(ring);
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) * Math.PI / 6; const p = S(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), railM)); p.position.set(Math.cos(a) * 1.2 * sc, topAt + 0.42, Math.sin(a) * 1.2 * sc); g.add(p); }
    masts.push({ g, x, h, topAt, sc }); return g;
  };
  const mainG = mast(MAINX, 24, TOPY - DECK, 1.0);
  // T. W. and the tally of years cut into the mainmast above the top, facing starboard (+z)
  const tallyTex = (n) => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); x.clearRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(40,24,12,0.92)'; x.lineCap = 'round'; x.lineWidth = 9; x.font = 'bold 120px Georgia'; x.fillStyle = 'rgba(40,24,12,0.92)'; x.fillText('T. W.', 120, 140);
    for (let k = 0; k < n; k++) { const g = Math.floor(k / 5), i = k % 5, gx = 40 + (g % 4) * 118, gy = 200 + Math.floor(g / 4) * 100;
      if (i < 4) { x.beginPath(); x.moveTo(gx + i * 20, gy); x.lineTo(gx + i * 20 + 4, gy + 70); x.stroke(); } else { x.beginPath(); x.moveTo(gx - 10, gy + 60); x.lineTo(gx + 76, gy + 8); x.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const TALLY_Y = TOPY - DECK + 1.35, TALLY_R = 0.3 - 0.13 * (TALLY_Y + 0.4) / 24 + 0.004;
  const tallyM = std({ map: tallyTex(55), transparent: true, alphaTest: 0.3, roughness: 0.9, depthWrite: false });
  const tally = new THREE.Mesh(new THREE.CylinderGeometry(TALLY_R, TALLY_R, 0.62, 24, 1, true, -0.75, 1.5), tallyM); tally.position.y = TALLY_Y; mainG.add(tally);
  const tally56 = tallyTex(56);
  const foreG = mast(FOREX, 20, TOPY - DECK - 1.6, 0.9);
  const yards = [];
  const sails = [];
  const yard = (g, y, w, sc) => { const yd = S(new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.1 * sc, w, 12), mastM)); yd.rotation.x = Math.PI / 2; yd.position.y = y; g.add(yd); yards.push(yd); return yd; };
  const sail = (g, y, w, h, belly) => {
    const geo = new THREE.PlaneGeometry(w, h, 24, 16), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), yy = (p.getY(i) + h / 2) / h; p.setZ(i, belly * (1 - x * x) * Math.sin(Math.PI * (0.15 + 0.85 * (1 - yy)))); p.setX(i, p.getX(i) * (1 - 0.08 * (1 - yy))); }
    geo.computeVertexNormals(); geo.rotateY(Math.PI / 2);
    const m = S(new THREE.Mesh(geo, sailM)); m.position.set(0.15, y - h / 2 - 0.12, 0); g.add(m); sails.push({ m, belly0: belly, w, h }); return m;
  };
  // main: course + topsail, fore: course + topsail (bellied toward the bow, +x)
  yard(mainG, 9.6, 15, 1); sail(mainG, 9.6, 14, 5.0, 1.4);
  yard(mainG, TOPY - DECK + 6.2, 11, 0.85); sail(mainG, TOPY - DECK + 6.2, 10, 5.0, 1.1);
  yard(foreG, 8.8, 13, 0.9); sail(foreG, 8.8, 12, 4.5, 1.3);
  yard(foreG, TOPY - DECK + 4.4, 9.5, 0.8); sail(foreG, TOPY - DECK + 4.4, 8.6, 4.4, 1.0);
  // bowsprit + jib
  const bs = S(cyl(V(u2x(0.93), topY(0.95) - 0.3, 0), V(u2x(0.93) + 9, topY(0.95) + 2.6, 0), 0.24, 0.1, 14, mastM)); add(bs);
  { const a = V(FOREX, DECK + 17, 0), b = V(u2x(0.93) + 8.5, topY(0.95) + 2.4, 0), c = V(u2x(0.94) + 1.5, topY(0.95) + 0.4, 0);
    const g = new THREE.BufferGeometry().setFromPoints([a, b, c]); g.setIndex([0, 1, 2]); g.computeVertexNormals();
    const uv = new Float32Array([0.5, 1, 1, 0, 0, 0]); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const jib = S(new THREE.Mesh(g, sailM)); jib.position.z = 0.0; add(jib);
    add(S(cyl(a, b, 0.02, 0.02, 6, ropeM))); }
  // rigging lines (one InstancedMesh of unit cylinders): shrouds + ratlines + stays
  const segs = [];
  const line = (a, b, r) => segs.push([a, b, r]);
  const shroudBase = (x, s) => V(x, topY(x2u(x)) + 0.1, s * (halfB(x2u(x)) + 0.28));
  const SHR = {}; // the climbing shrouds of the mainmast (for IK): per side a list of [bottom, top] points
  for (const { x, topAt, sc } of masts) for (const s of [-1, 1]) {
    const tops = [], bots = [];
    for (let k = 0; k < 4; k++) { const bx = x - 1.4 + k * 0.62; bots.push(shroudBase(bx, s)); tops.push(V(x - 0.55 + k * 0.32, DECK + topAt - 0.12, s * 1.05 * sc)); }
    for (let k = 0; k < 4; k++) line(bots[k], tops[k], 0.028);
    // ratlines every 38 cm, across the four shrouds
    const n = Math.floor((tops[0].y - bots[0].y) / 0.38);
    for (let r = 1; r < n; r++) { const f = r / n; const pts = bots.map((b, k) => b.clone().lerp(tops[k], f)); for (let k = 0; k < 3; k++) line(pts[k], pts[k + 1], 0.014); }
    // channel (a plank outboard the hull where the shrouds are fixed)
    const ch = S(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.36), darkM)); ch.position.set(x - 0.47, topY(x2u(x)) + 0.06 - 0.35, s * (halfB(x2u(x)) + 0.18)); add(ch);
    if (x === MAINX) SHR[s] = { bots, tops, n };
  }
  // stays
  line(V(MAINX, DECK + 22.5, 0), V(FOREX, DECK + 3.2, 0), 0.035);
  line(V(FOREX, DECK + 18.8, 0), V(u2x(0.93) + 6, topY(0.95) + 1.7, 0), 0.03);
  line(V(MAINX, DECK + 23, 0), V(u2x(0.02), topY(0.02) + 0.5, 0), 0.025);
  // flag halyard on the mainmast (the black flag runs up it in the chase)
  line(V(MAINX + 0.25, DECK + 1.2, 0.2), V(MAINX + 0.25, DECK + 23.4, 0.2), 0.008);
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const inst = new THREE.InstancedMesh(cylG, ropeM, segs.length); inst.castShadow = true;
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  segs.forEach(([a, b, r], i) => { const d = b.clone().sub(a), L = d.length(); q.setFromUnitVectors(up, d.normalize()); mtx.compose(a.clone().add(b).multiplyScalar(0.5), q, V(r, L, r)); inst.setMatrixAt(i, mtx); });
  add(inst);
  // the black flag (hoisted along the halyard: flag(k) 0 = in the locker, 1 = at the masthead)
  const flagGeo = new THREE.PlaneGeometry(2.2, 1.5, 16, 8);
  const flagM = std({ map: flagTexture('jolly'), side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.4 });
  const flagMesh = S(new THREE.Mesh(flagGeo, flagM)); const flagPiv = new THREE.Group(); add(flagPiv); flagPiv.add(flagMesh); flagMesh.position.set(1.15, -0.75, 0);
  const flag0 = flagGeo.attributes.position.array.slice();
  // ---------------- main hatch with a grating lid half open, ladder down to the berth deck
  const hw = 1.6, hl = 1.4;
  const coaming = (w, l, x) => { for (const [dx, dz, sx, sz] of [[0, -w / 2, l + 0.16, 0.08], [0, w / 2, l + 0.16, 0.08], [-l / 2, 0, 0.08, w], [l / 2, 0, 0.08, w]]) { const b = S(new THREE.Mesh(new THREE.BoxGeometry(sx, 0.22, sz), darkM)); b.position.set(x + dx, DECK + 0.1, dz); add(b); } };
  coaming(hw, hl, HATCHX);
  // the deck has a hole here: a black pit box hides the hull interior (the berth set is a separate interior scene)
  const pit = new THREE.Mesh(new THREE.BoxGeometry(hl - 0.02, DECK - BERTH, hw - 0.02), std({ color: 0x0c0806, roughness: 1, side: THREE.BackSide })); pit.position.set(HATCHX, (DECK + BERTH) / 2 + 0.005, 0); add(pit);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(hl - 0.04, hw - 0.04), std({ color: 0x050302, roughness: 1 })); hole.rotation.x = -Math.PI / 2; hole.position.set(HATCHX, DECK + 0.004, 0); add(hole);
  for (const e of [-0.25, 0.25]) add(S(cyl(V(HATCHX - 0.4, BERTH, e), V(HATCHX + 0.25, DECK + 0.25, e), 0.035, 0.035, 8, woodM)));
  // grating covers for a second (fore) hatch
  { const gx = 4.3; coaming(1.2, 1.2, gx); const gr = S(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 1.12), std({ map: woodTexture({ seed: 44, base: [110, 80, 50], planks: 8 }), roughness: 0.85 }))); gr.position.set(gx, DECK + 0.22, 0); add(gr); }
  // ---------------- guns: three a side on carriages, muzzles at the bulwark
  const guns = [];
  for (const s of [-1, 1]) for (const x of [-6.6, -1.2, 3.0]) {
    const w = widthAt(x, DECK + 0.5) * 0.988;
    const g = new THREE.Group(); g.position.set(x, DECK, s * (w - 1.05)); g.rotation.y = s > 0 ? 0 : Math.PI; add(g);
    const car = S(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 1.05), woodM)); car.position.set(0, 0.28, 0); g.add(car);
    for (const ex of [-0.33, 0.33]) for (const ez of [-0.38, 0.38]) { const wh = S(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 16), darkM)); wh.rotation.z = Math.PI / 2; wh.position.set(ex + Math.sign(ex) * 0.06, 0.15, ez); g.add(wh); }
    const bar = S(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 1.6, 20), ironM)); bar.rotation.x = Math.PI / 2; bar.position.set(0, 0.6, 0.38); g.add(bar);
    guns.push(g);
  }
  // ---------------- bell on a small frame by the mainmast, barrels, crates, coils
  const bell = new THREE.Group(); bell.position.set(MAINX + 1.3, DECK, -1.6); add(bell);
  for (const e of [-0.4, 0.4]) { const p = S(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), darkM)); p.position.set(0, 0.8, e); bell.add(p); }
  const bb = S(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.98), darkM)); bb.position.y = 1.62; bell.add(bb);
  const bellPiv = new THREE.Group(); bellPiv.position.y = 1.55; bell.add(bellPiv);
  const bellPts = [[0.001, 0], [0.06, -0.01], [0.09, -0.08], [0.1, -0.18], [0.14, -0.27], [0.15, -0.3]].map(([r, y]) => new THREE.Vector2(r, y));
  add(S(new THREE.Mesh(new THREE.LatheGeometry(bellPts, 24), std({ color: 0xa8823c, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }))), bellPiv);
  const props = [];
  const barrelG = new THREE.CylinderGeometry(0.3, 0.3, 0.82, 24, 4); { const p = barrelG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.41; const k = 1 + 0.1 * (1 - y * y); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } barrelG.computeVertexNormals(); }
  const hoopM = std({ color: 0x2a2420, metalness: 0.4, roughness: 0.6 });
  const barrel = (x, z, y = DECK) => { const b = new THREE.Group(); b.position.set(x, y + 0.41, z); add(b); b.add(S(new THREE.Mesh(barrelG, woodM))); for (const hy of [-0.28, 0.28]) { const h = S(new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 8, 32), hoopM)); h.rotation.x = Math.PI / 2; h.position.y = hy; b.add(h); } props.push(b); return b; };
  // the barrels at the back of the ship (where you hide at midnight), against the quarterdeck wall
  const sternBarrels = [barrel(QX + 0.75, 2.9), barrel(QX + 0.75, 2.2), barrel(QX + 1.45, 2.65)];
  barrel(MAINX - 1.7, 2.75); barrel(MAINX - 1.0, 3.0); barrel(FOREX + 1.6, -2.4);
  // barrels on the quarterdeck near the stern lantern (cover for the midnight shot)
  const qBarrels = [barrel(u2x(0.06) + 0.4, -1.5, QDECK), barrel(u2x(0.06) + 0.4, -2.15, QDECK)];
  const crate = (x, z, s = 0.8, ry = 0) => { const c = S(new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), woodM)); c.position.set(x, DECK + s * 0.4 + 0.002, z); c.rotation.y = ry; add(c); props.push(c); return c; };
  crate(FOREX - 1.6, 2.6, 0.9, 0.2); crate(FOREX - 1.5, 2.5 - 0.95, 0.7, -0.1);
  const coilM = std({ color: 0x9c8460, roughness: 0.95 });
  for (const [x, z] of [[MAINX - 0.3, -2.9], [FOREX + 0.2, 2.9], [-7.2, -2.9]]) { const c = S(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 10, 32), coilM)); c.rotation.x = -Math.PI / 2; c.position.set(x, DECK + 0.062, z); add(c); }
  // nameboard on the transom
  // (the hull texture's band carries the colour; the name sits on a board across the stern)
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const ctx = c.getContext('2d'); ctx.fillStyle = '#1a120c'; ctx.fillRect(0, 0, 1024, 128); ctx.font = 'bold 84px Georgia, serif'; ctx.fillStyle = '#d8b060'; ctx.textAlign = 'center'; ctx.fillText(name, 512, 96);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const nb = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.52), std({ map: t, roughness: 0.6 })); nb.position.set(u2x(0) - 0.32, topY(0) - 0.9, 0); nb.rotation.y = -Math.PI / 2; add(nb); }

  // ---------------- per-frame motion
  const api = {
    group: ship, deck, qd, sternLantern, tally, tallyM, tally56, TALLY_Y, doorPiv, flagPiv, flagMesh, bellPiv, sails, guns, sternBarrels, qBarrels, SHR, masts,
    // a point on the climbing shrouds: side s, height fraction f (0 bottom, 1 top), across a (0..1 over the four shrouds)
    shroud(s, f, a) { const { bots, tops } = SHR[s]; const k = Math.min(2.999, Math.max(0, a * 3)), i = Math.floor(k), w = k - i; const p0 = bots[i].clone().lerp(tops[i], f), p1 = bots[i + 1].clone().lerp(tops[i + 1], f); return p0.lerp(p1, w); },
    ratline(s, r, a) { const n = SHR[s].n; return api.shroud(s, r / n, a); }, // the r-th ratline (1..n-1)
    ratN: SHR[1].n,
    update(t, { wind = 1, flag = 0 } = {}) {
      sails.forEach(({ m, belly0 }, i) => { const k = 1 + 0.04 * Math.sin(t * 1.3 + i) * wind; m.scale.set(1, 1, 1); m.position.x = 0.15 + belly0 * 0.0 + 0.02 * Math.sin(t * 1.1 + i); m.scale.z = 1; m.scale.x = k; });
      // flag: up the halyard, rippling in the wind (it streams aft, toward -x)
      const y = DECK + 1.6 + (23.2 - 1.6) * flag; flagPiv.position.set(MAINX + 0.25, y, 0.2); flagPiv.rotation.y = Math.PI; flagPiv.visible = flag > 0.02;
      const p = flagGeo.attributes.position, a = p.array;
      for (let i = 0; i < p.count; i++) { const x0 = flag0[i * 3], y0 = flag0[i * 3 + 1], f = (x0 + 1.1) / 2.2; a[i * 3 + 2] = f * (0.18 * Math.sin(t * 6 - f * 5 + y0 * 0.8) + 0.06 * Math.sin(t * 11 - f * 9)); }
      p.needsUpdate = true; flagGeo.computeVertexNormals();
    },
  };
  return api;
}

// A merchant sloop seen from a distance (and alongside in the surrender shot): one mast, white sails.
export function buildMerchant() {
  const g = new THREE.Group();
  const hullMat = std({ map: hullTexture({ band: [200, 196, 180], wood: [120, 84, 54], top: [70, 48, 30], gunports: false }), roughness: 0.8 });
  const H = buildHull({ L: 20, B: 6, top: 2.4, depth: 2.6, castle: 1.0, fore: 0.7, mat: hullMat }); g.add(shadowed(H.hull), H.cap);
  const deckM = std({ map: woodTexture({ seed: 8, base: [160, 124, 86], planks: 10 }), roughness: 0.9 });
  const y = 1.5; const d = new THREE.Mesh(planar(new THREE.PlaneGeometry(19, 5.2).rotateX(-Math.PI / 2).translate(0, y, 0)), deckM); g.add(d);
  const mastM = std({ color: 0x9a7048, roughness: 0.7 });
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 18, 16), mastM)); m.position.set(1, y + 8.6, 0); g.add(m);
  const sailM = std({ map: sailTexture(91, false), roughness: 0.95, side: THREE.DoubleSide });
  for (const [sy, w, h] of [[y + 6.5, 9, 4.8], [y + 12, 7, 4.0]]) {
    const geo = new THREE.PlaneGeometry(w, h, 12, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2); p.setZ(i, 0.9 * (1 - x * x)); } geo.computeVertexNormals(); geo.rotateY(Math.PI / 2);
    const s = shadowed(new THREE.Mesh(geo, sailM)); s.position.set(1.15, sy, 0); g.add(s);
  }
  return { group: g, deckY: y, L: 20, B: 6, sails: g.children.filter((c) => c.material === sailM) };
}
