// Episode 004: the Tide Island. A bright tropical island that rises out of the sea for one
// day. Everything lives in island-local coordinates inside one group, so the island can rise
// at dawn and sink at sunset (group.position.y), and the ocean shader's shallow-water tint
// follows it through uIsleY.
//
// No-shimmer rules used here: paving, slab, carving and pool water all sit >= 2 cm above
// what they rest on; the stairwell's ragged terrain edge is hidden under a stone curb;
// seaweed and fish are small solid meshes (no alpha-tested cards near the camera).
import * as THREE from 'three';
import { mulberry32, makeNoise2, smooth, lerp, clamp } from '../util.js';
import { std, shadowed, buildHull } from '../builders.js';
import { canvas, toTex, cached, woodTexture } from '../textures.js';
import { palmGeometry, swayMaterial, merge } from '../ep2/island.js';

export const ISLE = { rx: 62, rz: 46 };
export const LANDING = { x: 1, z: 47 };            // where the longboats ground
export const TURTLE = { x: 3, z: 37.5, yaw: Math.PI }; // head toward -z (into the jungle)
export const PLAZA = { x: 8, z: -6, r: 10, h: 4.6 };  // the ruins
export const TOWER = { x: 0.5, z: -12.5 };           // bell tower, NW side of the plaza
export const PILLAR = { x: 11, z: -4.5 };            // the noon gnomon
export const SLAB = { x: 11, z: -6.6, s: 1.3 };      // the crown stone (north of the pillar)
export const WRECK = { x: -44, z: 31 };
// beach → jungle path → plaza (island-local x, z)
export const PATH = [[3, 35], [4.5, 27], [6.5, 17], [7.5, 8], [8, 1]];
const nz = makeNoise2(4401);

function pathInfo(x, z) {
  let best = 1e9, s = 0, acc = 0, total = 0;
  for (let i = 0; i < PATH.length - 1; i++) total += Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1]);
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    const k = clamp(((x - ax) * dx + (z - az) * dz) / (L * L));
    const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best) { best = d; s = (acc + k * L) / total; }
    acc += L;
  }
  return { d: best, s };
}
export function pathPoint(s) {
  const seg = []; let total = 0;
  for (let i = 0; i < PATH.length - 1; i++) { const L = Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1]); seg.push(L); total += L; }
  let d = clamp(s) * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = clamp(d / seg[i]); const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
      return { x: lerp(ax, bx, k), z: lerp(az, bz, k), dir: Math.atan2(bx - ax, bz - az) };
    }
    d -= seg[i];
  }
}
export const POOLS = [[-9, 36.5, 1.3], [-14, 33.5, 1.0], [12, 35.5, 1.2], [17, 33, 0.9], [-4, 33.2, 0.8], [22, 30.5, 1.1]];
export function shoreE(x, z) { return Math.hypot(x / ISLE.rx, z / ISLE.rz) + 0.06 * (nz.fbm(x * 0.035 + 7, z * 0.035, 3) - 0.5); }
export function isleHeight(x, z) {
  const e = shoreE(x, z);
  let h;
  if (e > 1.0) {
    h = -Math.min(13, (e - 1.0) * 55);
    const reef = 1 - smooth(0.02, 0.08, Math.abs(e - 1.2)); // the reef ring, just under the surface
    if (reef > 0) h = Math.max(h, lerp(h, -0.55 + 0.3 * nz(x * 0.3, z * 0.3), reef));
  } else if (e > 0.8) h = ((1.0 - e) / 0.2) * 1.3 + 0.08 * nz(x * 0.5, z * 0.5) * (1 - e) * 5;
  else {
    const k = (0.8 - e) / 0.8;
    const hills = 15 * Math.pow(k, 1.15) * (0.5 + 0.7 * nz.fbm(x * 0.022 + 3, z * 0.022, 4)) + 1.4 * nz.fbm(x * 0.1, z * 0.1, 3);
    h = 1.3 + hills * smooth(0, 0.15, k);
  }
  // the path: a gentle ramp from the beach up to the plaza
  const P = pathInfo(x, z);
  h = lerp(h, lerp(1.25, PLAZA.h, smooth(0.15, 1, P.s)), 1 - smooth(1.8, 5.5, P.d));
  // the plaza (flat exactly — the paving rests 3 cm above it)
  const dc = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  h = lerp(h, PLAZA.h, 1 - smooth(PLAZA.r + 0.5, PLAZA.r + 6, dc));
  // tide pools among the palms
  for (const [px, pz, pr] of POOLS) { const d = Math.hypot(x - px, z - pz); h -= 0.32 * (1 - smooth(pr * 0.55, pr * 1.15, d)); }
  // the stairwell under the crown stone
  if (Math.abs(x - SLAB.x) < SLAB.s * 0.5 + 0.6 && Math.abs(z - SLAB.z) < SLAB.s * 0.5 + 0.6) h = PLAZA.h - 3.2; // (the slope hides under the paving)
  return h;
}

// ------------------------------------------------------------------ textures
function sandTexture() {
  return cached('tide-sand', () => {
    const S = 256, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(14);
    ctx.fillStyle = '#d0d0d0'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 7000; i++) { const g = 175 + r() * 80; ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 1.5, 1 + r() * 1.5); }
    const t = toTex(c, { srgb: false, repeat: true }); t.repeat.set(70, 70); t.anisotropy = 8; return t;
  });
}
export function stoneTexture(seed = 3, base = [150, 146, 132]) {
  return cached('tide-stone' + seed, () => {
    const S = 256, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(seed); const n = makeNoise2(seed);
    const img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const v = 0.75 + 0.35 * n.fbm(i * 0.05, j * 0.05, 4) + (r() - 0.5) * 0.08;
      const moss = smooth(0.62, 0.8, n.fbm(i * 0.02 + 9, j * 0.02, 3));
      const k = (j * S + i) * 4;
      img.data[k] = lerp(base[0] * v, 70, moss * 0.6); img.data[k + 1] = lerp(base[1] * v, 110, moss * 0.6); img.data[k + 2] = lerp(base[2] * v, 60, moss * 0.6); img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = toTex(c, { repeat: true }); t.anisotropy = 8; return t;
  });
}
function pavingTexture() {
  return cached('tide-paving', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(21);
    ctx.drawImage(stoneTexture(5).image, 0, 0, S, S);
    ctx.strokeStyle = 'rgba(40,36,28,0.75)'; ctx.lineWidth = 5;
    for (let y = 0; y < S; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); const off = (y / 64) % 2 ? 48 : 0; for (let x = off; x < S; x += 96) { ctx.beginPath(); ctx.moveTo(x + (r() - 0.5) * 6, y); ctx.lineTo(x + (r() - 0.5) * 6, y + 64); ctx.stroke(); } }
    const t = toTex(c, { repeat: true }); t.repeat.set(5, 5); t.anisotropy = 8; return t;
  });
}
export function crownTexture() {
  return cached('crown-carve', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S); ctx.strokeStyle = 'rgba(30,24,16,0.95)'; ctx.fillStyle = 'rgba(30,24,16,0.95)'; ctx.lineWidth = 22; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(110, 360); ctx.lineTo(90, 170); ctx.lineTo(180, 260); ctx.lineTo(256, 130); ctx.lineTo(332, 260); ctx.lineTo(422, 170); ctx.lineTo(402, 360); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(110, 410); ctx.lineTo(402, 410); ctx.stroke();
    for (const [x, y] of [[90, 150], [256, 108], [422, 150]]) { ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(256, 300, 26, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeRect(30, 30, S - 60, S - 60);
    return toTex(c);
  });
}

// ------------------------------------------------------------------ small builders
const blob = (seed, r0, det = 1, squash = 0.8) => { const g = new THREE.IcosahedronGeometry(r0, det); const pp = g.attributes.position, n = makeNoise2(seed); for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i); const k = 0.8 + 0.4 * n(v.x * 1.7 + 3, v.y * 1.7 + v.z); v.multiplyScalar(k); pp.setXYZ(i, v.x, v.y * squash, v.z); } g.computeVertexNormals(); return g; };

export function buildTurtle() { // origin at its belly on the ground, head toward +z
  const g = new THREE.Group();
  const mat = std({ map: stoneTexture(7, [128, 136, 120]), roughness: 0.95 });
  const shellG = new THREE.SphereGeometry(1.6, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5); shellG.scale(1, 0.55, 1.25);
  const pp = shellG.attributes.position; // carved hexagon plates: shallow grooves
  for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i); const a = Math.atan2(v.x, v.z), el = Math.atan2(v.y, Math.hypot(v.x, v.z)); const groove = Math.pow(Math.abs(Math.sin(a * 3)), 12) + Math.pow(Math.abs(Math.sin(el * 5)), 14); v.multiplyScalar(1 - 0.018 * groove); pp.setXYZ(i, v.x, v.y, v.z); }
  shellG.computeVertexNormals();
  const shell = shadowed(new THREE.Mesh(shellG, mat)); shell.position.y = 0.15; g.add(shell);
  const rim = shadowed(new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.16, 8, 40), mat)); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.25, 1); rim.position.y = 0.17; g.add(rim);
  const head = new THREE.Group(); head.position.set(0, 0.35, 1.95); g.add(head);
  const neck = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.5, 6, 12), mat)); neck.rotation.x = Math.PI / 2 - 0.35; head.add(neck);
  const skull = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), mat)); skull.scale.set(0.9, 0.8, 1.2); skull.position.set(0, 0.25, 0.5); head.add(skull);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), std({ color: 0x1a1a14, roughness: 0.4 })); eye.position.set(s * 0.26, 0.38, 0.72); head.add(eye);
    for (const fz of [1.2, -1.15]) { const leg = shadowed(new THREE.Mesh(blob(40 + s, 0.45, 1, 0.5), mat)); leg.scale.set(1.3, 0.6, 0.9); leg.position.set(s * 1.45, 0.12, fz); leg.rotation.y = s * fz * 0.5; g.add(leg); }
  }
  return g;
}
export function buildBell(scale = 1) { // hangs from its origin (the crown); mouth down
  const g = new THREE.Group();
  const pts = [[0.001, 0], [0.12, -0.02], [0.16, -0.1], [0.18, -0.25], [0.22, -0.38], [0.3, -0.48], [0.31, -0.52], [0.27, -0.5], [0.001, -0.5]].map(([r, y]) => new THREE.Vector2(r, y));
  const bronze = std({ color: 0x5c8a6a, metalness: 0.55, roughness: 0.45 });
  const body = shadowed(new THREE.Mesh(new THREE.LatheGeometry(pts, 32), bronze)); body.material.side = THREE.DoubleSide; g.add(body);
  const lip = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 32), std({ color: 0x8a7a40, metalness: 0.7, roughness: 0.35 }))); lip.rotation.x = Math.PI / 2; lip.position.y = -0.505; g.add(lip);
  const clap = new THREE.Group(); g.add(clap);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), std({ color: 0x3a3a34, metalness: 0.6 })); rod.position.y = -0.2; clap.add(rod);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std({ color: 0x3a3a34, metalness: 0.6 })); ball.position.y = -0.39; clap.add(ball);
  g.scale.setScalar(scale);
  return { group: g, clap };
}

// ------------------------------------------------------------------ the island
export function buildIsland(U) {
  const group = new THREE.Group();
  const rnd = mulberry32(404);
  U.uWind = U.uWind || { value: 0.4 };
  const SX = ISLE.rx * 2.7, SZ = ISLE.rz * 2.9;
  const geo = new THREE.PlaneGeometry(SX, SZ, 340, 270); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const SAND = [0.9, 0.83, 0.66], WET = [0.78, 0.7, 0.54], SEABED = [0.82, 0.78, 0.62], GRASS = [0.32, 0.52, 0.16], DIRT = [0.62, 0.5, 0.32];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = isleHeight(x, z); p.setY(i, h);
    const e = shoreE(x, z), P = pathInfo(x, z), g = nz(x * 0.25, z * 0.25);
    let c;
    if (h < 0.05) c = SEABED.map((v) => v * (0.7 + 0.3 * clamp(1 + h / 6)));
    else if (h < 0.45) c = WET;
    else if (e > 0.78) c = SAND;
    else c = GRASS.map((v, k) => v * (0.85 + 0.3 * g) + (k === 0 ? 0.04 * g : 0));
    const sandMix = smooth(0.72, 0.8, e) * (h >= 0.45 ? 1 : 0);
    if (sandMix > 0 && sandMix < 1) c = c.map((v, k) => lerp(v, SAND[k], sandMix));
    const dirt = Math.max(1 - smooth(1.3, 3.4, P.d), 1 - smooth(PLAZA.r - 1, PLAZA.r + 3, Math.hypot(x - PLAZA.x, z - PLAZA.z)));
    if (e < 0.8 && h > 0.45) c = c.map((v, k) => lerp(v, (e > 0.74 ? SAND : DIRT)[k], dirt * 0.9));
    for (const [px, pz, pr] of POOLS) { const d = Math.hypot(x - px, z - pz); if (d < pr * 1.4) c = c.map((v, k) => lerp(v, WET[k], 1 - smooth(pr * 0.9, pr * 1.4, d))); }
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const terrain = shadowed(new THREE.Mesh(geo, std({ vertexColors: true, map: sandTexture(), roughness: 0.96 })), false, true);
  group.add(terrain);

  const taken = [];
  const okAt = (x, z, r) => taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > r + c);
  const nearPath = (x, z, m) => pathInfo(x, z).d < m;
  const inPlaza = (x, z, m) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + m;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  taken.push([TURTLE.x, TURTLE.z, 3.2], [LANDING.x, LANDING.z - 2, 5], [WRECK.x, WRECK.z, 9], [TOWER.x, TOWER.z, 3]);
  POOLS.forEach(([x, z, r]) => taken.push([x, z, r * 1.1]));

  // ---------------------------------------------------------------- palms (brighter, greener than Ep 2)
  const barkMat = swayMaterial(std({ map: cached('tide-bark', () => { const W = 64, H = 256, c = canvas(W, H), ctx = c.getContext('2d'), r = mulberry32(9); ctx.fillStyle = '#9a8262'; ctx.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 9) { ctx.fillStyle = `rgba(60,44,28,${0.45 + r() * 0.3})`; ctx.fillRect(0, y, W, 3); ctx.fillStyle = 'rgba(210,190,160,0.3)'; ctx.fillRect(0, y + 3, W, 2); } const t = toTex(c, { repeat: true }); t.repeat.set(2, 5); return t; }), roughness: 0.9 }), U, 0);
  const frondTex = cached('tide-frond', () => {
    const W = 128, H = 512, c = canvas(W, H), ctx = c.getContext('2d'), r = mulberry32(5);
    ctx.clearRect(0, 0, W, H);
    for (let y = 8; y < H - 4; y += 7) {
      const t = y / H, len = 58 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 6;
      for (const s of [-1, 1]) { ctx.strokeStyle = `rgb(${70 + r() * 40},${150 + r() * 50},${40 + r() * 25})`; ctx.lineWidth = 5 + r() * 2; ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W / 2 + s * len * 0.6, y + 6, W / 2 + s * len, y + 22 + r() * 6); ctx.stroke(); }
    }
    ctx.strokeStyle = '#9aa84a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
    return toTex(c);
  });
  const frondMat = swayMaterial(std({ map: frondTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }), U, 1);
  const variants = [palmGeometry(8, 1.6, 11), palmGeometry(10, 2.6, 12), palmGeometry(12, 1.2, 13)];
  const palmSpots = [];
  for (let tries = 0; palmSpots.length < 150 && tries < 30000; tries++) {
    const a = rnd() * Math.PI * 2, e = 0.35 + rnd() * 0.5, x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz;
    const ee = shoreE(x, z); if (ee > 0.84 || ee < 0.3) continue;
    if (nearPath(x, z, 3.0) || inPlaza(x, z, 2) || !okAt(x, z, 2.3)) continue;
    if (ee < 0.66 && rnd() < 0.6) continue;
    taken.push([x, z, 1.5]); palmSpots.push([x, z, Math.floor(rnd() * 3), rnd() * Math.PI * 2, 0.85 + rnd() * 0.35]);
  }
  // framing the landing and the path mouth
  [[-7, 40, 1, 2.4, 1.1], [10, 41, 0, 4.0, 1.0], [-2.5, 33, 2, 3.4, 1.05], [9.5, 31, 1, 0.8, 0.95], [-16, 38, 0, 1.4, 1.0], [19, 36, 2, 3.0, 1.1], [-11, 31, 2, 5.2, 1.0], [14.5, 28, 0, 2.2, 1.05]].forEach((s) => { taken.push([s[0], s[1], 1.5]); palmSpots.push(s); });
  const palmTops = [];
  variants.forEach((v, vi) => {
    const list = palmSpots.filter((s) => s[2] === vi);
    const T = shadowed(new THREE.InstancedMesh(v.trunk, barkMat, list.length)), F = shadowed(new THREE.InstancedMesh(v.fronds, frondMat, list.length));
    const H = [8, 10, 12][vi], lean = [1.6, 2.6, 1.2][vi];
    list.forEach(([x, z, , ry, s], i) => {
      q.setFromAxisAngle(up, ry); m4.compose(ps.set(x, isleHeight(x, z), z), q, sc.setScalar(s)); T.setMatrixAt(i, m4); F.setMatrixAt(i, m4);
      palmTops.push(new THREE.Vector3(lean, H, 0).applyMatrix4(m4));
    });
    group.add(T, F);
  });
  // seaweed caught in the crowns: dark olive ribbons hanging under the fronds
  const weedGeo = new THREE.BoxGeometry(0.07, 1, 0.012, 1, 6, 1); weedGeo.translate(0, -0.5, 0);
  { const wp = weedGeo.attributes.position; for (let i = 0; i < wp.count; i++) { const y = wp.getY(i); wp.setX(i, wp.getX(i) * (1 + 0.6 * Math.sin(-y * 9)) + Math.sin(-y * 4) * 0.05); } weedGeo.computeVertexNormals(); }
  const weedMats = [0x4a5a1a, 0x3a4a22, 0x6a6a2a].map((c) => swayMaterial(std({ color: c, roughness: 0.6, side: THREE.DoubleSide }), U, 0));
  const weeds = weedMats.map((m) => shadowed(new THREE.InstancedMesh(weedGeo, m, 500)));
  const wc = [0, 0, 0];
  palmTops.forEach((top) => {
    const n = 4 + Math.floor(rnd() * 6);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.3, r0 = 0.18 + rnd() * 0.45, L = 0.7 + rnd() * 1.4, j = Math.floor(rnd() * 3); if (wc[j] >= 500) continue;
      q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.25, a, (rnd() - 0.5) * 0.25));
      m4.compose(ps.set(top.x + Math.cos(a) * r0, top.y - 0.1 - rnd() * 0.25, top.z + Math.sin(a) * r0), q, sc.set(0.8 + rnd() * 0.8, L, 1));
      weeds[j].setMatrixAt(wc[j]++, m4);
    }
  });
  weeds.forEach((w, j) => { w.count = wc[j]; group.add(w); });

  // ---------------------------------------------------------------- jungle: bright broadleaf + flowers
  const leafMats = [0x3f7f2a, 0x4f9a30, 0x2f6a24, 0x5aa83a].map((c) => std({ color: c, roughness: 0.8 }));
  const bushGeo = blob(5, 1);
  const bushes = leafMats.map((m) => shadowed(new THREE.InstancedMesh(bushGeo, m, 420)));
  const bc = [0, 0, 0, 0], flowerSpots = [];
  for (let tries = 0; tries < 40000 && bc.reduce((a, b) => a + b) < 1600; tries++) {
    const x = (rnd() - 0.5) * ISLE.rx * 1.7, z = (rnd() - 0.5) * ISLE.rz * 1.7, ee = shoreE(x, z);
    if (ee > 0.76) continue;
    const dP = pathInfo(x, z).d; if (dP < 2.2 || inPlaza(x, z, 0.5)) continue;
    const k = Math.floor(rnd() * 4); if (bc[k] >= 420) continue;
    const s = 0.6 + rnd() * 1.5 * (dP < 6 ? 0.7 : 1);
    if (dP < 2.4 + s * 1.4 || Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.5 + s * 1.4 || Math.hypot(x - TOWER.x, z - TOWER.z) < 3 + s) continue;
    q.setFromAxisAngle(up, rnd() * 6.3); m4.compose(ps.set(x, isleHeight(x, z) + s * 0.3, z), q, sc.set(s * (1 + rnd() * 0.4), s, s * (1 + rnd() * 0.4)));
    bushes[k].setMatrixAt(bc[k]++, m4);
    if (rnd() < 0.45) flowerSpots.push([x, isleHeight(x, z) + s * 0.55, z, s]);
  }
  bushes.forEach((b, k) => { b.count = bc[k]; group.add(b); });
  const tTrunk = new THREE.CylinderGeometry(0.2, 0.4, 1, 7); tTrunk.translate(0, 0.5, 0);
  const canopy = merge([blob(11, 2.4), (() => { const g = blob(12, 2.0); g.translate(1.6, -0.4, 0.6); return g; })(), (() => { const g = blob(13, 1.9); g.translate(-1.3, -0.2, -1.1); return g; })(), (() => { const g = blob(14, 1.7); g.translate(0.2, 0.9, -1.2); return g; })()]);
  const trunks = shadowed(new THREE.InstancedMesh(tTrunk, std({ color: 0x6a5640, roughness: 0.9 }), 120));
  const crowns = shadowed(new THREE.InstancedMesh(canopy, std({ color: 0x3a8a2a, roughness: 0.8 }), 120));
  let tc = 0;
  for (let tries = 0; tries < 20000 && tc < 120; tries++) {
    const x = (rnd() - 0.5) * ISLE.rx * 1.5, z = (rnd() - 0.5) * ISLE.rz * 1.5, ee = shoreE(x, z);
    if (ee > 0.62 || nearPath(x, z, 5.5) || inPlaza(x, z, 3.5) || Math.hypot(x - TOWER.x, z - TOWER.z) < 6 || !okAt(x, z, 3)) continue;
    taken.push([x, z, 2.5]);
    const H = 6 + rnd() * 6, y = isleHeight(x, z), ry = rnd() * 6.3;
    q.setFromAxisAngle(up, ry); m4.compose(ps.set(x, y - 0.2, z), q, sc.set(1, H, 1)); trunks.setMatrixAt(tc, m4);
    const s = 1 + rnd() * 0.5; m4.compose(ps.set(x, y + H, z), q, sc.setScalar(s)); crowns.setMatrixAt(tc, m4);
    if (rnd() < 0.5) flowerSpots.push([x, y + H - 1.4 * s, z, 2 * s]);
    tc++;
  }
  trunks.count = crowns.count = tc; group.add(trunks, crowns);
  const flowerCols = [0xf04a6a, 0xffb02a, 0xf0e0f0, 0xe0402a];
  const flowers = flowerCols.map((c) => new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), std({ color: c, roughness: 0.5 }), 700));
  const fc = [0, 0, 0, 0];
  flowerSpots.forEach(([x, y, z, s]) => {
    const n = 4 + Math.floor(rnd() * 7);
    for (let k = 0; k < n; k++) {
      const f = Math.floor(rnd() * 4); if (fc[f] >= 700) continue;
      const a = rnd() * 6.3, rr = s * (0.75 + rnd() * 0.3), el = (rnd() - 0.2) * 0.9;
      m4.compose(ps.set(x + Math.cos(a) * rr * Math.cos(el), y + Math.sin(el) * rr * 0.8, z + Math.sin(a) * rr * Math.cos(el)), q.identity(), sc.setScalar(0.8 + rnd() * 0.8));
      flowers[f].setMatrixAt(fc[f]++, m4);
    }
  });
  flowers.forEach((f, k) => { f.count = fc[k]; group.add(f); });

  // ---------------------------------------------------------------- rocks, coral, starfish, shells
  const rockGeo = blob(21, 1); const rocks = shadowed(new THREE.InstancedMesh(rockGeo, std({ color: 0x8a8478, roughness: 0.95 }), 90));
  let rc = 0;
  for (let tries = 0; tries < 8000 && rc < 90; tries++) {
    const a = rnd() * 6.3, e = 0.93 + rnd() * 0.32, x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz;
    if (Math.hypot(x - LANDING.x, z - LANDING.z) < 12 || !okAt(x, z, 1.4)) continue;
    taken.push([x, z, 1.1]);
    const s = 0.5 + rnd() * 1.8; q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd() * 0.5));
    m4.compose(ps.set(x, isleHeight(x, z) + s * 0.05, z), q, sc.set(s * 1.3, s * 0.7, s)); rocks.setMatrixAt(rc++, m4);
  }
  rocks.count = rc; group.add(rocks);
  const coralCols = [0xe86a8a, 0xb05ad0, 0xf09a3a, 0xe0d050];
  const coralGeo = (() => { const parts = []; for (let k = 0; k < 7; k++) { const g = new THREE.CapsuleGeometry(0.06, 0.35, 3, 6); const a = k * 0.9; g.rotateZ(Math.cos(a) * 0.5); g.rotateX(Math.sin(a) * 0.5); g.translate(Math.cos(a) * 0.1, 0.22, Math.sin(a) * 0.1); parts.push(g); } return merge(parts.map((g) => g.toNonIndexed ? g : g)); })();
  const corals = coralCols.map((c) => shadowed(new THREE.InstancedMesh(coralGeo, std({ color: c, roughness: 0.6 }), 60)));
  const cc = [0, 0, 0, 0];
  for (let tries = 0; tries < 6000 && cc.reduce((a, b) => a + b) < 200; tries++) {
    const a = rnd() * 6.3, e = 0.9 + rnd() * 0.1, x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz;
    const h = isleHeight(x, z); if (h < 0.08 || h > 0.5 || Math.hypot(x - LANDING.x, z - LANDING.z) < 4) continue;
    const k = Math.floor(rnd() * 4); if (cc[k] >= 60) continue;
    q.setFromAxisAngle(up, rnd() * 6.3); m4.compose(ps.set(x, h - 0.05, z), q, sc.setScalar(0.7 + rnd() * 1.2)); corals[k].setMatrixAt(cc[k]++, m4);
  }
  corals.forEach((c, k) => { c.count = cc[k]; group.add(c); });
  const star = (() => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.05 : 0.14; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); return g; })();
  const stars = shadowed(new THREE.InstancedMesh(star, std({ color: 0xf07a30, roughness: 0.7 }), 60), true, false);
  let sc2 = 0;
  for (let tries = 0; tries < 4000 && sc2 < 60; tries++) {
    const x = (rnd() - 0.5) * 70, z = 28 + rnd() * 20; const h = isleHeight(x, z); if (h < 0.1 || h > 1.2 || !okAt(x, z, 0.3)) continue;
    q.setFromAxisAngle(up, rnd() * 6.3); m4.compose(ps.set(x, h + 0.03, z), q, sc.setScalar(0.8 + rnd() * 0.7)); stars.setMatrixAt(sc2++, m4);
  }
  stars.count = sc2; group.add(stars);

  // ---------------------------------------------------------------- tide pools with fish
  const poolMat = new THREE.MeshStandardMaterial({ color: 0x2ab0b0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.82 });
  const fishGeo = (() => { const b = new THREE.SphereGeometry(0.07, 10, 8); b.scale(0.45, 0.75, 1.6); const tail = new THREE.ConeGeometry(0.06, 0.09, 4); tail.rotateX(-Math.PI / 2); tail.scale(0.3, 1, 1); tail.translate(0, 0, -0.14); return merge([b, tail]); })();
  const fishMats = [0xf08a20, 0xc8d4dc, 0xf0d040].map((c) => std({ color: c, roughness: 0.35, metalness: 0.2 }));
  const fish = [];
  POOLS.forEach(([x, z, r], i) => {
    const bottom = isleHeight(x, z);
    const w = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 32), poolMat); w.rotation.x = -Math.PI / 2; w.position.set(x, bottom + 0.2, z); w.receiveShadow = true; group.add(w);
    for (let k = 0; k < 3; k++) { const f = shadowed(new THREE.Mesh(fishGeo, fishMats[(i + k) % 3])); group.add(f); fish.push({ f, x, z, r: r * 0.5, y: bottom + 0.2, ph: rnd() * 6.3, flop: k === 0 && i % 2 === 0 }); }
  });

  // ---------------------------------------------------------------- the stone turtle
  const turtle = buildTurtle(); turtle.position.set(TURTLE.x, isleHeight(TURTLE.x, TURTLE.z) - 0.25, TURTLE.z); turtle.rotation.y = TURTLE.yaw; group.add(turtle);

  // ---------------------------------------------------------------- the wreck
  { const hm = std({ map: woodTexture({ seed: 61, base: [70, 56, 44], planks: 9, dirt: 0.9 }), side: THREE.DoubleSide, roughness: 0.95 });
    const H = buildHull({ L: 16, B: 5, top: 2.2, depth: 2.2, castle: 0.6, fore: 0.4, mat: hm });
    const w = new THREE.Group(); w.add(H.hull); w.position.set(WRECK.x, isleHeight(WRECK.x, WRECK.z) - 1.3, WRECK.z); w.rotation.set(0.32, 0.7, 0.18); group.add(w);
    const mast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 7, 8), hm)); mast.position.set(1, 3, 0); mast.rotation.z = -0.5; w.add(mast); }

  // ---------------------------------------------------------------- the ruins: paving, tower, bells, pillar, crown stone, stairwell
  const stoneMat = std({ map: stoneTexture(3), roughness: 0.92 });
  const paveShape = new THREE.Shape(); paveShape.absarc(0, 0, PLAZA.r - 0.6, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); { const hx = SLAB.x - PLAZA.x, hz = -(SLAB.z - PLAZA.z), s = SLAB.s * 0.5 + 0.02; hole.moveTo(hx - s, hz - s); hole.lineTo(hx + s, hz - s); hole.lineTo(hx + s, hz + s); hole.lineTo(hx - s, hz + s); hole.closePath(); }
  paveShape.holes.push(hole);
  const paveG = new THREE.ShapeGeometry(paveShape, 64); paveG.rotateX(-Math.PI / 2);
  { const uv = paveG.attributes.uv, pp = paveG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 4, pp.getZ(i) / 4); }
  const paving = new THREE.Mesh(paveG, std({ map: pavingTexture(), roughness: 0.9 })); paving.position.set(PLAZA.x, PLAZA.h + 0.035, PLAZA.z); paving.receiveShadow = true; group.add(paving);
  paving.material.map.repeat.set(1, 1);
  // curb around the stairwell (covers the ragged terrain edge), stairs going down to the north
  const curbM = std({ map: stoneTexture(8, [120, 116, 104]), roughness: 0.9 });
  const sw = SLAB.s, cy = PLAZA.h;
  for (const [dx, dz, w, d] of [[0, -sw / 2 - 0.15, sw + 0.6, 0.3], [0, sw / 2 + 0.15, sw + 0.6, 0.3], [-sw / 2 - 0.15, 0, 0.3, sw], [sw / 2 + 0.15, 0, 0.3, sw]]) {
    const c = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), curbM)); c.position.set(SLAB.x + dx, cy + 0.06 - 0.2, SLAB.z + dz); group.add(c); // top 2.5 cm above the paving
  }
  const wellM = std({ color: 0x3a362e, roughness: 0.95 });
  for (const [dx, dz, w, d] of [[0, -sw / 2 - 0.02, sw, 0.04], [0, sw / 2 + 0.02, sw, 0.04], [-sw / 2 - 0.02, 0, 0.04, sw], [sw / 2 + 0.02, 0, 0.04, sw]]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 3.4, d), wellM); c.position.set(SLAB.x + dx, cy - 1.7, SLAB.z + dz); group.add(c);
  }
  for (let k = 0; k < 9; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.06, 0.18, 0.3), std({ color: 0x5a5448, roughness: 0.9 })); st.position.set(SLAB.x, cy - 0.3 - k * 0.32, SLAB.z + sw / 2 - 0.15 - k * 0.14); group.add(st); }
  const dark = new THREE.Mesh(new THREE.BoxGeometry(sw - 0.05, 0.05, sw - 0.05), new THREE.MeshBasicMaterial({ color: 0x050403 })); dark.position.set(SLAB.x, cy - 3.0, SLAB.z); group.add(dark);
  // the crown stone (slides off toward +x): carving 4 mm proud of its top
  const slab = new THREE.Group(); slab.position.set(SLAB.x, cy + 0.065, SLAB.z); group.add(slab); // rests 5 mm over the curb
  const slabM = shadowed(new THREE.Mesh(new THREE.BoxGeometry(sw + 0.06, 0.16, sw + 0.06), std({ map: stoneTexture(12, [160, 154, 138]), roughness: 0.9 }))); slabM.position.y = 0.08; slab.add(slabM);
  const carve = new THREE.Mesh(new THREE.PlaneGeometry(sw * 0.85, sw * 0.85), new THREE.MeshStandardMaterial({ map: crownTexture(), transparent: true, roughness: 1, depthWrite: false })); carve.rotation.x = -Math.PI / 2; carve.position.y = 0.164; slab.add(carve);
  // the pillar (gnomon)
  const pillar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8), stoneMat)); pillar.position.set(PILLAR.x, cy + 1.6, PILLAR.z); group.add(pillar);
  const cap = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 8), stoneMat)); cap.position.set(PILLAR.x, cy + 3.45, PILLAR.z); group.add(cap);
  const plinth = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 1.1), stoneMat)); plinth.position.set(PILLAR.x, cy + 0.15 + 0.02, PILLAR.z); group.add(plinth);
  // broken columns and wall stubs round the plaza
  const colG = new THREE.CylinderGeometry(0.32, 0.36, 1, 10);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + 0.3, h = 1.2 + mulberry32(k + 9)() * 2.8; if (Math.abs(a - 4.0) < 0.5) continue;
    const c = shadowed(new THREE.Mesh(colG, stoneMat)); c.scale.set(1, h, 1); const x = PLAZA.x + Math.cos(a) * (PLAZA.r - 1.3), z = PLAZA.z + Math.sin(a) * (PLAZA.r - 1.3);
    c.position.set(x, cy + h / 2 - 0.05, z); group.add(c);
  }
  // the bell tower: square stone shaft with an open belfry; three bells on a beam; ropes down
  const tower = new THREE.Group(); tower.position.set(TOWER.x, isleHeight(TOWER.x, TOWER.z), TOWER.z); tower.rotation.y = 0.5; group.add(tower);
  const TW = 3.2, TH = 7.2;
  for (const [x, z, w, d] of [[0, -TW / 2, TW, 0.5], [-TW / 2, 0, 0.5, TW], [TW / 2, 0, 0.5, TW]]) { const wl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, TH, d), stoneMat)); wl.position.set(x, TH / 2 - 0.4, z); tower.add(wl); }
  for (const s of [-1, 1]) { const wl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.0, TH, 0.5), stoneMat)); wl.position.set(s * 1.1, TH / 2 - 0.4, TW / 2); tower.add(wl); } // doorway in front (+z)
  const lintel = shadowed(new THREE.Mesh(new THREE.BoxGeometry(TW, 1.6, 0.5), stoneMat)); lintel.position.set(0, TH - 1.2, TW / 2); tower.add(lintel);
  for (const [x, z] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) { const p2 = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.4, 0.5), stoneMat)); p2.position.set(x, TH + 0.8, z); tower.add(p2); }
  const roof = shadowed(new THREE.Mesh(new THREE.BoxGeometry(TW + 0.4, 0.45, TW + 0.4), stoneMat)); roof.position.y = TH + 2.2; tower.add(roof);
  const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(TW - 0.3, 0.22, 0.22), std({ map: woodTexture({ seed: 77, base: [80, 60, 40], planks: 2 }), roughness: 0.9 }))); beam.position.set(0, TH + 1.6, 0); tower.add(beam);
  const bells = [-0.95, 0, 0.95].map((x, i) => { const b = buildBell(i === 1 ? 1.3 : 1.05); b.group.position.set(x, TH + 1.49, 0); tower.add(b.group); b.group.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return b; });
  const ropeM = std({ color: 0x9a8058, roughness: 0.9 });
  const ropes = bells.map((b, i) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), ropeM); r.castShadow = true; tower.add(r); return { mesh: r, x: b.group.position.x, top: TH + 1.0 - (i === 1 ? 0.2 : 0) }; });
  const ropeLow = 1.05; // rope ends above the tower floor
  ropes.forEach((r) => { const L = r.top - ropeLow; r.mesh.scale.y = L; r.mesh.position.set(r.x, ropeLow + L / 2, 0.15); });

  // ---------------------------------------------------------------- gulls
  const birds = [], birdMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.6, side: THREE.DoubleSide });
  for (let k = 0; k < 12; k++) {
    const b = new THREE.Group(), wings = [];
    for (const s of [-1, 1]) { const piv = new THREE.Group(); const wg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.12), new THREE.Vector3(s * 0.75, 0, 0.0), new THREE.Vector3(0, 0, 0.16)]); wg.computeVertexNormals(); const w = new THREE.Mesh(wg, birdMat); piv.add(w); b.add(piv); wings.push({ piv, s }); }
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 6), birdMat); body.rotation.x = Math.PI / 2; b.add(body);
    group.add(b); const r2 = mulberry32(k + 900);
    birds.push({ b, wings, cx: (r2() - 0.5) * 50, cz: 10 + r2() * 30, R: 8 + r2() * 14, y: 14 + r2() * 12, sp: 0.25 + r2() * 0.2, ph: r2() * 6.3, s: 0.8 + r2() * 0.5 });
  }

  return {
    group, terrain, turtle, bells, ropes, slab, carve, pillar, fish, birds, tower,
    height: isleHeight,
    // world-space helpers (the group may be raised/lowered)
    ground(x, z) { return isleHeight(x, z) + group.position.y; },
    ropeEnd(i) { const r = ropes[i]; return tower.localToWorld(new THREE.Vector3(r.x, ropeLow + 0.04, 0.15)); },
    pullRope(i, k) { const r = ropes[i]; const L = r.top - ropeLow + k * 0.0; r.mesh.position.y = ropeLow + L / 2 - k * 0.35; },
    setBirds(t, k) {
      birds.forEach((B) => {
        B.b.visible = k > 0.01; if (!B.b.visible) return;
        const a = B.ph + t * B.sp; B.b.position.set(B.cx + Math.cos(a) * B.R, B.y + Math.sin(t * 0.7 + B.ph) * 1.5, B.cz + Math.sin(a) * B.R);
        B.b.rotation.set(0, -a, Math.sin(t * 0.5 + B.ph) * 0.25); B.b.scale.setScalar(B.s * k);
        B.wings.forEach(({ piv, s }) => { piv.rotation.z = s * (0.25 + Math.sin(t * 5 + B.ph) * 0.45); });
      });
    },
    setFish(t) {
      fish.forEach((F, i) => {
        const a = t * (0.9 + (i % 3) * 0.3) + F.ph;
        if (F.flop) { // one fish in some pools flips on the wet rim
          const hop = Math.max(0, Math.sin(t * 3.1 + F.ph)); F.f.position.set(F.x + Math.cos(F.ph) * F.r * 2.1, F.y - 0.08 + 0.05 + hop * 0.12, F.z + Math.sin(F.ph) * F.r * 2.1);
          F.f.rotation.set(0, F.ph, Math.PI / 2 + Math.sin(t * 14 + F.ph) * 0.5 * (0.4 + hop));
        } else { F.f.position.set(F.x + Math.cos(a) * F.r, F.y - 0.05, F.z + Math.sin(a) * F.r); F.f.rotation.set(0, -a + Math.sin(t * 9 + i) * 0.25, 0); }
      });
    },
  };
}
