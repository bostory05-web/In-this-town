// Ep9 FROZEN SEA sets, added to the Ep7 sea world (the Kestrel, the sky, the ocean): the frozen bay (snowy sea ice
// to the horizon, open water beyond the bay mouth at x > EDGE), pressure ridges, the ice squeezing the hull, the
// channel the crew saws, the crack to the open water, the night freeze (grease ice, pancake ice), icicles and frost
// on the ship, the fishing village and the snowy hills round the bay. World space: the Kestrel stuck at the origin,
// her bow to +x; the village across the bay at -z. The old-picture cutaways (1814, 1915, 1658, 1795) are played on
// the same ice with the ship, village and hills hidden.
import * as THREE from 'three';
import { mulberry32 } from '../util.js';
import { std } from '../builders.js';
import { buildSea } from '../ep7/sets.js';
import { DECK, SHIP, halfB, topY, wIn } from '../ep7/ship.js';

export const ICE = 0.08;                       // the ice surface (world y)
export const EDGE = 150;                       // the bay mouth: open water beyond this x
export const VILLAGE = { x: -60, z: -235 };
const PI = Math.PI;
const u2x = (u) => (u - 0.5) * SHIP.L;

function canvasTex(N, draw, repeat = true) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); draw(x, N);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// draw something at p and at its wrapped copies (a seamless tile)
const wrap = (N, px, py, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(px + dx, py + dy); };

// snowy sea ice: blue-grey bare patches, white drifts along the wind, a few hairline cracks
function iceTexture(seed = 3) {
  return canvasTex(1024, (x, N) => {
    const r = mulberry32(seed);
    x.fillStyle = '#dbe9f1'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 30; i++) { const px = r() * N, py = r() * N, rr = 50 + r() * 170; wrap(N, px, py, (a, b) => { const g = x.createRadialGradient(a, b, rr * 0.15, a, b, rr); g.addColorStop(0, 'rgba(140,182,208,0.6)'); g.addColorStop(1, 'rgba(140,182,208,0)'); x.fillStyle = g; x.fillRect(a - rr, b - rr, 2 * rr, 2 * rr); }); }
    for (let i = 0; i < 70; i++) { const px = r() * N, py = r() * N, w = 60 + r() * 220, h = 10 + r() * 34; wrap(N, px, py, (a, b) => { x.save(); x.translate(a, b); x.rotate(0.35); const g = x.createRadialGradient(0, 0, 2, 0, 0, w); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.scale(1, h / w); x.beginPath(); x.arc(0, 0, w, 0, 7); x.fill(); x.restore(); }); }
    x.strokeStyle = 'rgba(110,150,178,0.55)'; x.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) { let px = r() * N, py = r() * N, a = r() * 7; const n = 6 + Math.floor(r() * 10);
      wrap(N, 0, 0, (ox, oy) => { let qx = px, qy = py, qa = a; const rr = mulberry32(seed * 100 + i); x.beginPath(); x.moveTo(qx + ox, qy + oy); for (let k = 0; k < n; k++) { qa += (rr() - 0.5) * 1.2; qx += Math.cos(qa) * 22; qy += Math.sin(qa) * 22; x.lineTo(qx + ox, qy + oy); } x.stroke(); }); }
    x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 900; i++) { x.fillRect(r() * N, r() * N, 1.5, 1.5); }  // sparkle grains
  });
}
function smooth2(seed) { const r = mulberry32(seed), K = Array.from({ length: 12 }, () => [r() * 6.28, r() * 6.28, 0.004 + r() * 0.02, r()]); return (x, z) => K.reduce((s, [a, b, f, w]) => s + w * Math.sin(x * f + a) * Math.cos(z * f * 1.3 + b), 0) / 3; }

function buildIceSheet() {
  const W = EDGE + 1400, D = 2800, g = new THREE.PlaneGeometry(W, D, 220, 200); g.rotateX(-PI / 2);
  const p = g.attributes.position, n = smooth2(9), col = new Float32Array(p.count * 3), r = mulberry32(4);
  const jag = (z) => 7 * Math.sin(z * 0.05) + 4 * Math.sin(z * 0.17 + 1) + 2.5 * Math.sin(z * 0.61);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (EDGE - W / 2), z = p.getZ(i);
    if (Math.abs(p.getX(i) - W / 2) < 1e-3) p.setX(i, p.getX(i) + jag(z));            // the ragged ice edge at the bay mouth
    const v = 0.93 + 0.09 * n(x, z) + 0.02 * (r() - 0.5); col[i * 3] = v * 0.985; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 1.02;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const tex = iceTexture(); tex.repeat.set(W / 14, D / 14);
  const m = new THREE.Mesh(g, std({ map: tex, vertexColors: true, roughness: 0.42, metalness: 0.0 }));
  m.position.set(EDGE - W / 2, ICE, 0); m.receiveShadow = true;
  // the ice edge itself: a low white wall at the bay mouth so the floe has some thickness against the water
  const eg = new THREE.PlaneGeometry(0.3, D, 1, 400); const ep = eg.attributes.position;
  for (let i = 0; i < ep.count; i++) { const z = ep.getY(i); ep.setXYZ(i, EDGE + jag(z), ep.getX(i) > 0 ? ICE + 0.01 : -0.25, z); }
  eg.computeVertexNormals(); const edge = new THREE.Mesh(eg, std({ color: 0xcfe6f2, roughness: 0.3, side: THREE.DoubleSide }));
  return { sheet: m, edge, home: m.position.clone() };
}

// pressure ridges: blocks of broken ice piled in long walls (instanced; i = slab, colour varies a little)
function slabs(n, seed, place) {
  const g = new THREE.BoxGeometry(1, 1, 1); const pos = g.attributes.position;  // bevel-ish: pull the top corners in a little
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) { pos.setX(i, pos.getX(i) * 0.9); pos.setZ(i, pos.getZ(i) * 0.9); }
  g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, std({ color: 0xffffff, roughness: 0.32, metalness: 0.0 }), n); m.castShadow = true; m.receiveShadow = true;
  const r = mulberry32(seed), d = new THREE.Object3D(), c = new THREE.Color(), base = [];
  for (let i = 0; i < n; i++) { const b = place(i, r); base.push(b); d.position.set(...b.p); d.rotation.set(...b.rot); d.scale.set(...b.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    const k = 0.86 + 0.14 * r(); c.setRGB(0.8 * k, 0.9 * k, 0.97 * k + 0.02); m.setColorAt(i, c); }
  m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.userData.base = base; return m;
}
function ridgeLines(lines, n, seed, big = 1) {
  const L = lines.map((pts) => { let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { pts, len }; });
  const total = L.reduce((s, l) => s + l.len, 0);
  return slabs(n, seed, (i, r) => {
    let u = r() * total, l = L[0]; for (const q of L) { if (u <= q.len) { l = q; break; } u -= q.len; }
    let a = l.pts[0], b = l.pts[1]; for (let k = 1; k < l.pts.length; k++) { a = l.pts[k - 1]; b = l.pts[k]; const s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (u <= s) { u /= s; break; } u -= s; }
    const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, hz = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const h = big * (0.5 + 1.3 * r() * r()), w = big * (0.7 + 1.1 * r()), th = big * (0.18 + 0.2 * r());
    return { p: [x + (r() - 0.5) * 2.2 * big, ICE + h * 0.35, z + (r() - 0.5) * 2.2 * big], rot: [(r() - 0.5) * 1.6, -hz + (r() - 0.5) * 0.8, (r() - 0.5) * 1.6], s: [w, th, h] };
  });
}

// the ice heaped up against the Kestrel's sides: slabs that tip up and stack as the squeeze grows (set each frame)
function hullIce() {
  const ring = [];
  for (let i = 0; i < 160; i++) {
    const side = i % 2 ? 1 : -1, u = 0.04 + 0.92 * ((i * 0.618) % 1), hw = wIn(u, 0.42) || 0.05;
    ring.push({ x: u2x(u), z: side * (hw + 0.2 + 0.9 * ((i * 0.377) % 1)), side, k: (i * 0.731) % 1 });
  }
  for (let i = 0; i < 16; i++) { const a = -0.9 + 1.8 * (i / 15); ring.push({ x: 15.3 + 0.8 * Math.cos(a) + 0.5 * ((i * 0.41) % 1), z: 1.6 * Math.sin(a), side: Math.sign(a) || 1, k: (i * 0.53) % 1, bow: 1 }); }
  const m = slabs(ring.length, 21, (i) => ({ p: [ring[i].x, ICE, ring[i].z], rot: [0, 0, 0], s: [0.9, 0.2, 0.8] }));
  const d = new THREE.Object3D();
  m.userData.set = (squeeze, shipX = 0, cut = 0) => {   // cut: the crew has sawn the ice away in front of the stem
    ring.forEach((b, i) => {
      if (cut && b.x > 14.8) { d.scale.set(0, 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); return; }
      const s = Math.max(0, squeeze * (0.4 + 0.8 * b.k)), tip = Math.min(1.25, s * (0.6 + 0.8 * b.k));
      d.position.set(b.x + shipX, ICE + 0.06 + s * 0.35 * b.k, b.z - b.side * s * 0.25);
      d.rotation.set(b.side * tip, (b.k - 0.5) * 0.9, (b.k - 0.5) * 0.4 * s);
      const w = 0.7 + 0.9 * ((i * 0.29) % 1); d.scale.set(w, 0.18 + 0.12 * b.k, 0.5 + 0.7 * b.k); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
  m.userData.set(0); return m;
}

// the night freeze: grease ice (a matte slick over the dark water) and pancake ice (round plates with raised rims)
function greaseIce() {
  const t = canvasTex(512, (x, N) => { const r = mulberry32(31); x.fillStyle = 'rgba(150,170,184,0.82)'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 220; i++) { const px = r() * N, py = r() * N, rr = 16 + r() * 60; wrap(N, px, py, (a, b) => { const g = x.createRadialGradient(a, b, 2, a, b, rr); g.addColorStop(0, `rgba(212,226,234,${0.5 + 0.45 * r()})`); g.addColorStop(1, 'rgba(212,226,234,0)'); x.fillStyle = g; x.fillRect(a - rr, b - rr, 2 * rr, 2 * rr); }); } });
  t.repeat.set(60, 60);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: t, emissive: 0x3a4652, emissiveMap: t, transparent: true, opacity: 1, roughness: 0.95, depthWrite: false }));
  m.rotation.x = -PI / 2; m.position.y = 0.09; m.renderOrder = 3; return m;   // above the (opaque, gently moving) ocean; only shown when the sheet ice is off
}
function pancakes(n = 1300) {
  const top = canvasTex(256, (x, N) => { const g = x.createRadialGradient(N / 2, N / 2, N * 0.1, N / 2, N / 2, N / 2); g.addColorStop(0, '#b9c8d0'); g.addColorStop(0.72, '#cfdce2'); g.addColorStop(0.86, '#f6fbfd'); g.addColorStop(1, '#e4eef2'); x.fillStyle = g; x.fillRect(0, 0, N, N); }, false);
  const g = new THREE.CylinderGeometry(1, 1, 0.1, 22, 1);
  const m = new THREE.InstancedMesh(g, std({ map: top, roughness: 0.6, emissive: 0x1c242c, emissiveMap: top }), n); m.receiveShadow = true;
  const r = mulberry32(77), base = [];
  for (let i = 0; i < n; i++) { let x, z; do { const a = r() * 6.283, d = 4.5 + Math.sqrt(r()) * 30; x = Math.cos(a) * d * 1.5; z = Math.sin(a) * d; } while (Math.abs(z) < 4.6 && Math.abs(x) < 16.5);
    base.push({ x, z, rad: 0.55 + 0.8 * r() * r() + 0.35 * r(), ph: r() * 6.28 }); }
  const d = new THREE.Object3D();
  m.userData.set = (t, grow = 1) => { base.forEach((b, i) => { d.position.set(b.x, 0.03 + 0.05 * ((i * 0.618) % 1) + 0.01 * Math.sin(t * 0.9 + b.ph), b.z); d.rotation.set(0.03 * Math.sin(t * 0.7 + b.ph), b.ph, 0.03 * Math.cos(t * 0.8 + b.ph)); const s = b.rad * (0.55 + 0.45 * grow); d.scale.set(s, 1, s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.userData.set(0); return m;
}

// open water cut into the ice: the channel the crew saws, the lane the crack opens (a strip of dark water with a
// white rim and a little slush), placed by set(x0, x1, width)
function waterStrip(seed) {
  const t = canvasTex(512, (x, N) => { const r = mulberry32(seed); x.fillStyle = '#16344a'; x.fillRect(0, 0, N, N);
    const g = x.createLinearGradient(0, 0, 0, N); g.addColorStop(0, 'rgba(240,250,255,1)'); g.addColorStop(0.05, 'rgba(170,200,215,0.8)'); g.addColorStop(0.12, 'rgba(22,52,74,0)'); g.addColorStop(0.88, 'rgba(22,52,74,0)'); g.addColorStop(0.95, 'rgba(170,200,215,0.8)'); g.addColorStop(1, 'rgba(240,250,255,1)');
    x.fillStyle = g; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 50; i++) { x.fillStyle = `rgba(215,232,240,${0.5 + 0.4 * r()})`; x.beginPath(); x.ellipse(r() * N, N * (0.18 + 0.64 * r()), 4 + r() * 14, 3 + r() * 8, r() * 3, 0, 7); x.fill(); } });
  t.wrapT = THREE.ClampToEdgeWrapping;
  const mat = std({ map: t, roughness: 0.12, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.rotation.x = -PI / 2; m.receiveShadow = true;
  m.userData.set = (x0, x1, w, z = 0) => { m.visible = x1 > x0 + 0.01 && w > 0.01; m.scale.set(x1 - x0, w, 1); m.position.set((x0 + x1) / 2, ICE + 0.006, z); t.repeat.set((x1 - x0) / 6, 1); };
  return m;
}
// the crack: a jagged dark line through the ice from the bow to the open water, drawn out to length L
function crackLine() {
  const N = 4096, cv = document.createElement('canvas'); cv.width = N; cv.height = 64; const x = cv.getContext('2d'); const r = mulberry32(5);
  x.strokeStyle = '#1a2c3a'; x.lineCap = x.lineJoin = 'round'; let y = 32; x.beginPath(); x.moveTo(0, y);
  for (let i = 1; i <= 220; i++) { y = Math.max(10, Math.min(54, y + (r() - 0.5) * 16)); x.lineTo(i * N / 220, y); } x.lineWidth = 7; x.stroke();
  x.strokeStyle = 'rgba(26,44,58,0.6)'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { const px = r() * N, py = 20 + r() * 24; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 50, py + (r() - 0.5) * 50); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.rotation.x = -PI / 2; const full = EDGE + 5 - 15.5;
  m.userData.set = (k, w = 1.2) => { m.visible = k > 0.001; const L = full * k; m.scale.set(L, w, 1); m.position.set(15.5 + L / 2, ICE + 0.008, 0); t.repeat.set(k, 1); t.offset.set(0, 0); };
  return m;
}

// frost on the Kestrel: icicles under the rails, snow along the deck edges and on the hatch
function frost(ship) {
  const g = new THREE.Group(), im = std({ color: 0xdff2ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.9 }), r = mulberry32(12);
  for (let i = 0; i < 130; i++) { const side = i % 2 ? 1 : -1, u = 0.06 + 0.88 * r(), hgt = 0.06 + 0.3 * r() * r();
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.02 + 0.015 * r(), hgt, 6), im); c.rotation.x = PI; c.position.set(u2x(u), topY(u) - 0.06 - hgt / 2, side * (halfB(u) + 0.035)); g.add(c); }
  const sm = std({ color: 0xf6fbff, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, u = 0.3 + 0.55 * r(), w = wIn(u, DECK) * 0.97, s = new THREE.Mesh(new THREE.CircleGeometry(1, 14), sm);
    s.rotation.x = -PI / 2; s.scale.set(0.3 + 0.6 * r(), 0.12 + 0.12 * r(), 1); s.position.set(u2x(u), DECK + 0.006, side * (w - 0.12 - 0.1 * r())); s.receiveShadow = true; g.add(s); }
  ship.group.add(g); return g;
}

// the fishing village across the bay, the snowy hills and dark pines round it
function village() {
  const g = new THREE.Group(), r = mulberry32(41), snow = std({ color: 0xf4f8fb, roughness: 0.9 });
  const walls = [0xa8322a, 0xc8902a, 0x3a5a8a, 0xe8e0d0, 0x3a6a4a, 0xb8502a].map((c) => std({ color: c, roughness: 0.85 })), roof = std({ color: 0x5a3a2a, roughness: 0.9 });
  const prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1); prism.rotateZ(PI / 2); prism.rotateX(PI / 2);
  for (let i = 0; i < 22; i++) {
    const x = VILLAGE.x + (r() - 0.5) * 110, z = VILLAGE.z - 6 - r() * 40, w = 4 + 3 * r(), h = 2.6 + 1.6 * r(), d = 4 + 2 * r(), y = 1.2 + (VILLAGE.z - z) * 0.08;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), walls[i % walls.length]); b.position.set(x, y + h / 2, z); b.rotation.y = (r() - 0.5) * 0.4; g.add(b);
    const rf = new THREE.Mesh(prism, snow); rf.scale.set(w * 0.62, d * 1.08, 1.2 + 0.8 * r()); rf.position.set(0, h / 2 + 0.55, 0); b.add(rf);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), roof); ch.position.set(w * 0.25, h / 2 + 0.9, 0); b.add(ch);
    for (const sx of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), std({ color: 0xffd890, emissive: 0x6a4a10, emissiveIntensity: 0.6 })); win.position.set(sx * w * 0.25, -0.1, d / 2 + 0.01); b.add(win); }
  }
  const church = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 9), walls[3]); church.position.set(VILLAGE.x + 20, 4.5, VILLAGE.z - 30); g.add(church);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 2.6), walls[3]); tower.position.set(VILLAGE.x + 20, 6.5, VILLAGE.z - 24); g.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 4), std({ color: 0xa8322a })); spire.position.set(VILLAGE.x + 20, 13.5, VILLAGE.z - 24); spire.rotation.y = PI / 4; g.add(spire);
  // the jetty out onto the ice, two little boats frozen in beside it
  const jm = std({ color: 0x6a4a30, roughness: 0.9 }); const jetty = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 30), jm); jetty.position.set(VILLAGE.x - 10, 0.9, VILLAGE.z + 12); g.add(jetty);
  for (const [dx, c] of [[-5, 0x3a6a9a], [4, 0xc84a2a]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, PI / 2, PI / 2), std({ color: c })); b.scale.set(1.0, 0.6, 2.6); b.rotation.x = PI; b.position.set(VILLAGE.x - 10 + dx, ICE + 0.5, VILLAGE.z + 18); g.add(b); }
  // the shore and hills: low white humps all round the bay, open only to the +x mouth
  const hill = (x, z, sx, sy, sz) => { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18, 0, PI * 2, 0, PI / 2), snow); h.scale.set(sx, sy, sz); h.position.set(x, -2, z); h.receiveShadow = true; g.add(h); };
  hill(VILLAGE.x, VILLAGE.z - 30, 260, 9, 40); hill(-220, -330, 260, 46, 90); hill(60, -360, 230, 38, 80); hill(-520, -60, 120, 44, 320);
  hill(-200, 380, 300, 40, 90); hill(80, 420, 200, 30, 70); hill(230, -330, 150, 26, 70); hill(260, 330, 120, 22, 60);
  const pine = new THREE.ConeGeometry(1, 1, 7), pm = new THREE.InstancedMesh(pine, std({ color: 0x24443a, roughness: 1 }), 700), d = new THREE.Object3D();
  for (let i = 0; i < 700; i++) { const a = r(); let x, z;
    if (a < 0.45) { x = VILLAGE.x + (r() - 0.5) * 380; z = VILLAGE.z - 55 - r() * 70; } else if (a < 0.75) { x = -200 + (r() - 0.5) * 420; z = 300 + r() * 90; } else { x = -470 - r() * 60; z = (r() - 0.5) * 520; }
    const h = 5 + 6 * r(); d.position.set(x, h / 2 + (a < 0.45 ? (VILLAGE.z - z) * 0.12 : 4), z); d.scale.set(h * 0.28, h, h * 0.28); d.updateMatrix(); pm.setMatrixAt(i, d.matrix); }
  g.add(pm);
  return g;
}

export function buildIceWorld() {
  const S = buildSea(), r = mulberry32(3);
  const ice = buildIceSheet(); S.scene.add(ice.sheet, ice.edge);
  // pressure ridges round the bay (clear of the ship and of the line to the bay mouth); the giant 1915 field
  const ridges = ridgeLines([[[-90, 38], [-40, 30], [10, 44], [70, 36]], [[-70, -25], [-62, -70], [-40, -110]], [[20, -40], [60, -55], [110, -48]], [[-130, 10], [-180, 60]]], 520, 11);
  const bigRidges = ridgeLines([[[-30, -14], [-12, -16], [8, -13], [26, -15]], [[-28, 14], [-6, 16], [14, 13], [30, 16]], [[-60, -40], [-20, -70]], [[30, 30], [70, 60]]], 420, 13, 2.4);
  bigRidges.visible = false; S.scene.add(ridges, bigRidges);
  const hull = hullIce(); S.scene.add(hull);
  const grease = greaseIce(), pan = pancakes(); S.scene.add(grease, pan);
  const channel = waterStrip(8), lane = waterStrip(9), crack = crackLine(); S.scene.add(channel, lane, crack);
  const fr = frost(S.ship);
  const vil = village(); S.scene.add(vil);
  // the navy ships of the Ep7 bay become the Endurance (1915) and the Dutch fleet (1795): out of the bay group
  const fleet = new THREE.Group(); S.scene.add(fleet); for (const n of S.navy) fleet.add(n.group); fleet.visible = false;
  return { ...S, ice, ridges, bigRidges, hullIce: hull, grease, pancakes: pan, channel, lane, crack, frost: fr, village: vil, fleet };
}
