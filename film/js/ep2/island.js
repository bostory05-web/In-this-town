// The island: terrain, beach, jungle, spring, stone circle, footprints, birds,
// fog and the blue lights. Everything lives in island-local coordinates inside
// one group, so the whole island can sink.
import * as THREE from 'three';
import { mulberry32, makeNoise2, smooth, lerp, clamp } from '../util.js';
import { std, shadowed } from '../builders.js';
import { canvas, toTex, cached, footprintTexture, radialGlowTexture } from '../textures.js';

export const ISLE = { rx: 95, rz: 68 };
export const CLEARING = { x: 16, z: -8, r: 9, h: 8.5 };
export const SPRING = { x: 9.5, z: -5.5, r: 2.4 };
// beach landing → jungle path → clearing (island-local x, z)
export const PATH = [[-8, 64], [-7, 54], [-4, 42], [1, 30], [6, 18], [11, 6], [15, -3]];
const nz = makeNoise2(1724);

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
export function pathPoint(s) { // 0..1 along the path → {x, z, dir}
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

export function shoreE(x, z) { return Math.hypot(x / ISLE.rx, z / ISLE.rz) + 0.07 * (nz.fbm(x * 0.03 + 11, z * 0.03, 3) - 0.5); }
export function isleHeight(x, z) {
  const e = shoreE(x, z);
  let h;
  if (e > 0.93) h = -Math.min(16, (e - 0.93) * 80);
  else if (e > 0.79) h = ((0.93 - e) / 0.14) * 1.5;
  else {
    const k = (0.79 - e) / 0.79;
    const hills = 24 * Math.pow(k, 1.1) * (0.45 + 0.75 * nz.fbm(x * 0.018 + 5, z * 0.018, 4)) + 2.2 * nz.fbm(x * 0.09, z * 0.09, 3);
    h = 1.5 + hills * smooth(0, 0.12, k) + 9 * smooth(10, -40, z) * k; // higher ridge on the far side
  }
  // the path: a gentle ramp from the beach up to the clearing
  const P = pathInfo(x, z);
  h = lerp(h, lerp(1.6, CLEARING.h, smooth(0.08, 1, P.s)), 1 - smooth(2.2, 6.5, P.d));
  // the clearing
  const dc = Math.hypot(x - CLEARING.x, z - CLEARING.z);
  h = lerp(h, CLEARING.h + 0.15 * nz(x * 0.4, z * 0.4), 1 - smooth(CLEARING.r, CLEARING.r + 7, dc));
  // the spring's basin
  const ds = Math.hypot(x - SPRING.x, z - SPRING.z);
  h -= 0.9 * (1 - smooth(SPRING.r * 0.5, SPRING.r * 1.35, ds));
  return h;
}

function sandTexture() {
  return cached('isle-ground', () => {
    const S = 256, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(8);
    ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) { const g = 150 + r() * 105; ctx.fillStyle = `rgb(${g},${g},${g})`; ctx.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
    const t = toTex(c, { srgb: false, repeat: true }); t.repeat.set(60, 60); return t;
  });
}
export function frondTexture() {
  return cached('frond', () => {
    const W = 128, H = 512, c = canvas(W, H), ctx = c.getContext('2d'), r = mulberry32(3);
    ctx.clearRect(0, 0, W, H);
    for (let y = 8; y < H - 4; y += 7) {
      const t = y / H, len = 58 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 6;
      for (const s of [-1, 1]) {
        ctx.strokeStyle = `rgb(${60 + r() * 30},${110 + r() * 40},${40 + r() * 20})`; ctx.lineWidth = 5 + r() * 2;
        ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.quadraticCurveTo(W / 2 + s * len * 0.6, y + 6, W / 2 + s * len, y + 22 + r() * 6); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#7a8a3a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
    return toTex(c);
  });
}
export function barkTexture() {
  return cached('palmbark', () => {
    const W = 64, H = 256, c = canvas(W, H), ctx = c.getContext('2d'), r = mulberry32(4);
    ctx.fillStyle = '#7a6448'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 9) { ctx.fillStyle = `rgba(40,28,18,${0.5 + r() * 0.3})`; ctx.fillRect(0, y, W, 3); ctx.fillStyle = 'rgba(170,150,120,0.25)'; ctx.fillRect(0, y + 3, W, 2); }
    const t = toTex(c, { repeat: true }); t.repeat.set(2, 5); return t;
  });
}
export function spiralTexture() {
  return cached('spiral-carve', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    const pts = []; for (let a = 0; a < Math.PI * 7; a += 0.05) { const rr = 14 + a * 10; pts.push([S / 2 + Math.cos(a) * rr, S / 2 + Math.sin(a) * rr]); }
    const path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    path(); ctx.strokeStyle = 'rgba(255,255,255,1)'; ctx.lineWidth = 26; ctx.stroke();
    return toTex(c);
  });
}

// Merge simple non-indexed/indexed geometries (position, normal, uv) into one.
export function merge(geos) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g0 of geos) {
    const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx); return m;
}

export function palmGeometry(H, lean, seed) {
  const r = mulberry32(seed);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.3, 0), new THREE.Vector3(lean * 0.2, H * 0.55, 0), new THREE.Vector3(lean, H, 0));
  // tapered trunk
  const rings = 14, rad = 7, tp = [], tn = [], tu = [], ti = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, c = curve.getPoint(t), tan = curve.getTangent(t), R = 0.3 * (1 - 0.4 * t) * (1 + 0.15 * Math.max(0, 0.1 - t) * 10);
    const nrm = new THREE.Vector3(1, 0, 0).sub(tan.clone().multiplyScalar(tan.x)).normalize(), bin = new THREE.Vector3().crossVectors(tan, nrm);
    for (let j = 0; j <= rad; j++) {
      const a = (j / rad) * Math.PI * 2, d = nrm.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
      tp.push(c.x + d.x * R, c.y + d.y * R, c.z + d.z * R); tn.push(d.x, d.y, d.z); tu.push(j / rad, t * H / 2);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; ti.push(a, b, a + 1, a + 1, b, b + 1); }
  const trunk = new THREE.BufferGeometry();
  trunk.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); trunk.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); trunk.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); trunk.setIndex(ti);
  const top = curve.getPoint(1);
  const nuts = [];
  for (let k = 0; k < 4; k++) { const g = new THREE.SphereGeometry(0.17, 8, 6); const a = k * 1.7 + r(); g.translate(top.x + Math.cos(a) * 0.28, top.y - 0.25, top.z + Math.sin(a) * 0.28); nuts.push(g); }
  // fronds: curved strips that rise then droop
  const fronds = [];
  const NF = 9;
  for (let f = 0; f < NF; f++) {
    const a = (f / NF) * Math.PI * 2 + r() * 0.4, L = 3.6 + r() * 1.2, rise = 0.5 + r() * 0.5, droop = 2.0 + r() * 1.2;
    const segs = 10, fp = [], fnn = [], fu = [], fi = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, d = t * L, y = rise * Math.sin(t * Math.PI * 0.8) - droop * t * t;
      const cx = top.x + Math.cos(a) * d, cz = top.z + Math.sin(a) * d, cy = top.y + y;
      const w = 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.04)), 0.6);
      const px = -Math.sin(a), pz = Math.cos(a);
      const tilt = 0.25; // leaflets fold up slightly (V shape)
      fp.push(cx - px * w, cy + tilt * w, cz - pz * w, cx + px * w, cy + tilt * w, cz + pz * w);
      fnn.push(0, 1, 0, 0, 1, 0); fu.push(0, t, 1, t);
      if (i) { const b = (i - 1) * 2; fi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(fnn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); g.setIndex(fi);
    g.computeVertexNormals(); fronds.push(g);
  }
  return { trunk: merge([trunk, ...nuts]), fronds: merge(fronds) };
}

// Gentle wind: bend proportional to height², same for trunk and fronds so they stay joined.
export function swayMaterial(mat, U, flutter = 0) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uWind = U.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.07;
      #else
        float ph = 0.0;
      #endif
      float bend = uWind * (0.5 + 0.5 * sin(uTime * 0.9 + ph)) * 0.006 * transformed.y * transformed.y;
      transformed.x += bend; transformed.z += bend * 0.4;
      transformed.y += ${flutter.toFixed(2)} * uWind * sin(uTime * 3.1 + ph + uv.y * 6.0) * uv.y * 0.18;`);
  };
  mat.customProgramCacheKey = () => 'sway' + flutter;
  return mat;
}

export function buildIsland(U) {
  const group = new THREE.Group();
  const rnd = mulberry32(61);
  U.uWind = U.uWind || { value: 0.3 };
  // ---------------------------------------------------------------- terrain
  const SX = ISLE.rx * 2.5, SZ = ISLE.rz * 2.5;
  const geo = new THREE.PlaneGeometry(SX, SZ, 300, 220); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = isleHeight(x, z); p.setY(i, h);
    const P = pathInfo(x, z), e = shoreE(x, z);
    const g = nz(x * 0.3, z * 0.3);
    let c;
    if (h < -0.2) c = [0.62, 0.6, 0.5].map((v) => v * (0.6 + 0.4 * clamp(1 + h / 8)));
    else if (h < 0.35) c = [0.66, 0.6, 0.46];
    else if (e > 0.765) c = [0.86, 0.8, 0.64];
    else c = [0.2 + 0.06 * g, 0.24 + 0.08 * g, 0.11];
    const dirt = Math.max(1 - smooth(1.6, 4.5, P.d), 1 - smooth(CLEARING.r - 1, CLEARING.r + 4, Math.hypot(x - CLEARING.x, z - CLEARING.z)));
    if (h > 0.5 && e < 0.8) c = c.map((v, k) => lerp(v, [0.42, 0.34, 0.22][k], dirt * 0.85));
    const sandMix = smooth(0.74, 0.79, e) * (h > 0 ? 1 : 0);
    if (sandMix > 0 && sandMix < 1) c = c.map((v, k) => lerp(v, [0.86, 0.8, 0.64][k], sandMix));
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const terrain = shadowed(new THREE.Mesh(geo, std({ vertexColors: true, map: sandTexture(), roughness: 0.97 })), false, true);
  group.add(terrain);

  // ---------------------------------------------------------------- placement helpers
  const taken = [];
  const okAt = (x, z, r) => taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > r + c);
  const nearPath = (x, z, m) => pathInfo(x, z).d < m;
  const inClearing = (x, z, m) => Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + m;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  // ---------------------------------------------------------------- palms
  const barkMat = swayMaterial(std({ map: barkTexture(), roughness: 0.9 }), U, 0);
  const frondMat = swayMaterial(std({ map: frondTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75 }), U, 1);
  const variants = [palmGeometry(8, 1.4, 1), palmGeometry(10, 2.4, 2), palmGeometry(12, 1.0, 3)];
  const palmSpots = [];
  for (let tries = 0; palmSpots.length < 170 && tries < 20000; tries++) {
    const a = rnd() * Math.PI * 2, e = 0.5 + rnd() * 0.33, x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz;
    const ee = shoreE(x, z); if (ee > 0.84 || ee < 0.25) continue;
    if (nearPath(x, z, 3.2) || inClearing(x, z, 2) || !okAt(x, z, 2.2)) continue;
    if (ee < 0.66 && rnd() < 0.55) continue; // denser along the shore
    taken.push([x, z, 1.6]); palmSpots.push([x, z, Math.floor(rnd() * 3), rnd() * Math.PI * 2, 0.85 + rnd() * 0.35]);
  }
  // a few hand-placed palms framing the landing and the path mouth
  [[-16, 56, 1, 2.6, 1.1], [3, 57, 0, 4.0, 1.0], [-1, 47, 2, 3.4, 1.05], [-13, 46, 1, 0.8, 0.95], [-24, 52, 0, 1.4, 1.0], [12, 52, 2, 3.0, 1.1]].forEach((s) => { taken.push([s[0], s[1], 1.6]); palmSpots.push(s); });
  const palms = variants.map((v, vi) => {
    const list = palmSpots.filter((s) => s[2] === vi);
    const T = shadowed(new THREE.InstancedMesh(v.trunk, barkMat, list.length)), F = shadowed(new THREE.InstancedMesh(v.fronds, frondMat, list.length));
    list.forEach(([x, z, , ry, s], i) => { q.setFromAxisAngle(up, ry); m4.compose(ps.set(x, isleHeight(x, z), z), q, sc.setScalar(s)); T.setMatrixAt(i, m4); F.setMatrixAt(i, m4); });
    group.add(T, F); return { T, F };
  });

  // ---------------------------------------------------------------- jungle: broadleaf trees + bushes
  const blob = (seed, r0, det = 1) => { const g = new THREE.IcosahedronGeometry(r0, det); const pp = g.attributes.position, n = makeNoise2(seed); for (let i = 0; i < pp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(pp, i); const k = 0.8 + 0.4 * n(v.x * 1.7 + 3, v.y * 1.7 + v.z); v.multiplyScalar(k); pp.setXYZ(i, v.x, v.y * 0.8, v.z); } g.computeVertexNormals(); return g; };
  const leafMats = [0x2f5a22, 0x3b6a28, 0x25481c, 0x4a7a2e].map((c) => std({ color: c, roughness: 0.85 }));
  const bushGeo = blob(5, 1);
  const bushes = leafMats.map((m) => shadowed(new THREE.InstancedMesh(bushGeo, m, 400)));
  const bc = [0, 0, 0, 0];
  const fruitSpots = [];
  for (let tries = 0; tries < 30000 && bc.reduce((a, b) => a + b) < 1500; tries++) {
    const x = (rnd() - 0.5) * ISLE.rx * 1.7, z = (rnd() - 0.5) * ISLE.rz * 1.7, ee = shoreE(x, z);
    if (ee > 0.77) continue;
    const dP = pathInfo(x, z).d; if (dP < 2.3 || inClearing(x, z, 0.5)) continue;
    const k = Math.floor(rnd() * 4); if (bc[k] >= 400) continue;
    const s = 0.7 + rnd() * 1.6 * (dP < 6 ? 0.7 : 1);
    if (dP < 2.6 + s * 1.45 || Math.hypot(x - CLEARING.x, z - CLEARING.z) < CLEARING.r + 0.5 + s * 1.45) continue; // keep the path and clearing open
    q.setFromAxisAngle(up, rnd() * 6.3); m4.compose(ps.set(x, isleHeight(x, z) + s * 0.35, z), q, sc.set(s * (1 + rnd() * 0.4), s, s * (1 + rnd() * 0.4)));
    bushes[k].setMatrixAt(bc[k]++, m4);
    if (dP < 9 && rnd() < 0.5) fruitSpots.push([x, isleHeight(x, z) + s * 0.8, z, s]);
  }
  bushes.forEach((b, k) => { b.count = bc[k]; group.add(b); });
  // broadleaf trees: trunk + clustered canopy
  const tTrunk = new THREE.CylinderGeometry(0.22, 0.42, 1, 7); tTrunk.translate(0, 0.5, 0);
  const canopy = merge([blob(11, 2.4), (() => { const g = blob(12, 2.0); g.translate(1.6, -0.4, 0.6); return g; })(), (() => { const g = blob(13, 1.9); g.translate(-1.3, -0.2, -1.1); return g; })(), (() => { const g = blob(14, 1.7); g.translate(0.2, 0.9, -1.2); return g; })()]);
  const trunks = shadowed(new THREE.InstancedMesh(tTrunk, std({ color: 0x5a4a38, roughness: 0.9 }), 140));
  const crowns = shadowed(new THREE.InstancedMesh(canopy, std({ color: 0x2c5520, roughness: 0.85 }), 140));
  let tc = 0;
  for (let tries = 0; tries < 20000 && tc < 140; tries++) {
    const x = (rnd() - 0.5) * ISLE.rx * 1.5, z = (rnd() - 0.5) * ISLE.rz * 1.5, ee = shoreE(x, z);
    if (ee > 0.66 || nearPath(x, z, 5) || inClearing(x, z, 3) || !okAt(x, z, 3)) continue;
    taken.push([x, z, 2.5]);
    const H = 7 + rnd() * 6, y = isleHeight(x, z), ry = rnd() * 6.3;
    q.setFromAxisAngle(up, ry); m4.compose(ps.set(x, y - 0.2, z), q, sc.set(1, H, 1)); trunks.setMatrixAt(tc, m4);
    const s = 1 + rnd() * 0.5; m4.compose(ps.set(x, y + H, z), q, sc.setScalar(s)); crowns.setMatrixAt(tc, m4);
    if (rnd() < 0.6) fruitSpots.push([x, y + H - 1.6 * s, z, 2.2 * s]);
    tc++;
  }
  trunks.count = crowns.count = tc; group.add(trunks, crowns);
  // fruit: the jungle is heavy with it
  const fruitCols = [0xd8641e, 0xe0a42a, 0xb8241a];
  const fruits = fruitCols.map((c) => new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), std({ color: c, roughness: 0.45 }), 500));
  const fc = [0, 0, 0];
  fruitSpots.forEach(([x, y, z, s]) => {
    const n = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < n; k++) {
      const f = Math.floor(rnd() * 3); if (fc[f] >= 500) continue;
      const a = rnd() * 6.3, rr = s * (0.6 + rnd() * 0.35);
      m4.compose(ps.set(x + Math.cos(a) * rr, y - rnd() * s * 0.4, z + Math.sin(a) * rr), q.identity(), sc.set(1, 1.25, 1).multiplyScalar(0.8 + rnd() * 0.5));
      fruits[f].setMatrixAt(fc[f]++, m4);
    }
  });
  fruits.forEach((f, k) => { f.count = fc[k]; f.castShadow = true; group.add(f); });

  // ---------------------------------------------------------------- rocks
  const rockGeo = blob(21, 1); const rocks = shadowed(new THREE.InstancedMesh(rockGeo, std({ color: 0x6a6660, roughness: 0.95 }), 90));
  let rc = 0;
  for (let tries = 0; tries < 6000 && rc < 90; tries++) {
    const a = rnd() * 6.3, e = 0.78 + rnd() * 0.2, x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz;
    if (nearPath(x, z, 10) || Math.hypot(x + 8, z - 66) < 16 || !okAt(x, z, 1.5)) continue;
    taken.push([x, z, 1.2]);
    const s = 0.6 + rnd() * 2.2; q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd() * 0.5));
    m4.compose(ps.set(x, isleHeight(x, z) + s * 0.1, z), q, sc.set(s * 1.3, s * 0.8, s)); rocks.setMatrixAt(rc++, m4);
  }
  rocks.count = rc; group.add(rocks);

  // ---------------------------------------------------------------- the spring
  const water = new THREE.Mesh(new THREE.CircleGeometry(SPRING.r * 1.25, 40), new THREE.MeshStandardMaterial({ color: 0x2f6f74, roughness: 0.04, metalness: 0.55 }));
  water.rotation.x = -Math.PI / 2; water.position.set(SPRING.x, CLEARING.h - 0.42, SPRING.z); group.add(water);
  const springLight = new THREE.PointLight(0x9fe8ff, 0, 6, 1.5); springLight.position.set(SPRING.x, CLEARING.h + 0.4, SPRING.z); group.add(springLight);

  // ---------------------------------------------------------------- the stone circle
  const stoneMat = std({ color: 0x77786e, roughness: 0.92 });
  const carveMat = new THREE.MeshStandardMaterial({ map: spiralTexture(), color: 0x2a2620, transparent: true, roughness: 1, emissive: new THREE.Color(0.2, 0.7, 1.6), emissiveMap: spiralTexture(), emissiveIntensity: 0 });
  const stones = [];
  const NS = 9, RS = 5.2;
  for (let k = 0; k < NS; k++) {
    const a = (k / NS) * Math.PI * 2 + 0.2, h = 2.4 + mulberry32(k + 40)() * 1.0;
    const g = new THREE.BoxGeometry(1.1, h, 0.55, 3, 6, 2); const pp = g.attributes.position, n = makeNoise2(k + 70);
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i) / h + 0.5; const taper = 1 - 0.28 * y; pp.setX(i, pp.getX(i) * taper * (0.92 + 0.16 * n(pp.getY(i) * 2, pp.getZ(i) * 3))); pp.setZ(i, pp.getZ(i) * (0.9 + 0.2 * n(pp.getX(i) * 3, pp.getY(i) * 2 + 9))); }
    g.computeVertexNormals(); g.translate(0, h / 2 - 0.25, 0);
    const s = shadowed(new THREE.Mesh(g, stoneMat));
    const x = CLEARING.x + Math.cos(a) * RS, z = CLEARING.z + Math.sin(a) * RS;
    s.position.set(x, isleHeight(x, z), z); s.rotation.y = Math.atan2(CLEARING.x - x, CLEARING.z - z); // carved face (+z) looks inward
    // carving sits 8 mm proud of the bumpiest point of the inward face (never coplanar)
    const carve = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), carveMat);
    carve.position.set(0, h * 0.62 - 0.25, 0.275 * 1.1 + 0.008); s.add(carve);
    group.add(s); stones.push({ mesh: s, carve, a, h });
  }

  // ---------------------------------------------------------------- footprints (revealed as the crew walks)
  const fpMat = new THREE.MeshStandardMaterial({ map: footprintTexture(), color: 0x6a5238, transparent: true, depthWrite: false, roughness: 1 });
  const FP = 260, footprints = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.38), fpMat, FP);
  const fpData = [];
  for (let i = 0; i < FP; i++) {
    const lane = i % 6, step = Math.floor(i / 6); const s = clamp(step / 46);
    const pp = pathPoint(s * 0.24); const side = (step % 2 ? 1 : -1) * 0.17, laneOff = (lane - 2.5) * 0.75;
    const x = pp.x + Math.cos(pp.dir) * (side + laneOff) + (rnd() - 0.5) * 0.1, z = pp.z - Math.sin(pp.dir) * (side + laneOff) + (rnd() - 0.5) * 0.1;
    const y = isleHeight(x, z) + 0.045; // above the sand (the terrain mesh is coarser than isleHeight)
    const nrm = new THREE.Vector3(isleHeight(x - 0.3, z) - isleHeight(x + 0.3, z), 0.6, isleHeight(x, z - 0.3) - isleHeight(x, z + 0.3)).normalize();
    const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), pp.dir + Math.PI));
    m4.compose(ps.set(x, y, z), qq, sc.setScalar(1)); footprints.setMatrixAt(i, m4); fpData.push(s);
  }
  footprints.count = 0; group.add(footprints);

  // ---------------------------------------------------------------- birds
  const birds = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1c, side: THREE.DoubleSide });
  for (let k = 0; k < 14; k++) {
    const b = new THREE.Group(), wings = [];
    for (const s of [-1, 1]) { const piv = new THREE.Group(); const w = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.15), new THREE.Vector3(s * 0.9, 0, 0.05), new THREE.Vector3(0, 0, 0.2)]), birdMat); piv.add(w); b.add(piv); wings.push({ piv, s }); }
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 5), birdMat); body.rotation.x = Math.PI / 2; b.add(body);
    group.add(b); const r2 = mulberry32(k + 300);
    birds.push({ b, wings, cx: (r2() - 0.5) * 60, cz: (r2() - 0.6) * 40, R: 10 + r2() * 18, y: 26 + r2() * 14, sp: 0.25 + r2() * 0.2, ph: r2() * 6.3, s: 0.8 + r2() * 0.6 });
  }

  // ---------------------------------------------------------------- the blue lights
  const NL = 320, lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.1, 3.2), fog: false }), NL);
  const lightData = [];
  for (let i = 0; i < NL; i++) {
    let x, z; do { x = (rnd() - 0.5) * ISLE.rx * 1.8; z = (rnd() - 0.5) * ISLE.rz * 1.8; } while (shoreE(x, z) > 0.9);
    lightData.push({ x, z, y: isleHeight(x, z) + 0.6 + rnd() * 2.5, t: Math.pow(rnd(), 0.7), ph: rnd() * 6.3 });
  }
  lights.frustumCulled = false; group.add(lights);
  const glowLights = [[-20, 20], [25, -5], [0, 40]].map(([x, z]) => { const L = new THREE.PointLight(0x3aa8ff, 0, 70, 1.3); L.position.set(x, isleHeight(x, z) + 8, z); group.add(L); return L; });

  // ---------------------------------------------------------------- fog banks
  const fogMat = new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xb8c4c8, transparent: true, depthWrite: false, opacity: 0 });
  const fogs = [];
  for (let k = 0; k < 70; k++) {
    const s = new THREE.Sprite(fogMat.clone()); const a = rnd() * 6.3, e = rnd() * 0.85;
    const x = Math.cos(a) * e * ISLE.rx, z = Math.sin(a) * e * ISLE.rz; s.position.set(x, Math.max(0.5, isleHeight(x, z)) + 1.5 + rnd() * 3, z);
    s.scale.setScalar(14 + rnd() * 14); group.add(s); fogs.push({ s, x, z, ph: rnd() * 6.3 });
  }

  // ---------------------------------------------------------------- the lantern on the beach (night)
  return {
    group, terrain, palms, bushes, trunks, crowns, stones, water, springLight, footprints, birds, lights, glowLights, fogs, carveMat,
    height: isleHeight,
    showFootprints(k) { footprints.count = fpData.filter((s) => s <= k).length; },
    setBirds(t, k) {
      birds.forEach((B) => {
        B.b.visible = k > 0.01; if (!B.b.visible) return;
        const a = B.ph + t * B.sp; B.b.position.set(B.cx + Math.cos(a) * B.R, B.y + Math.sin(t * 0.7 + B.ph) * 1.5, B.cz + Math.sin(a) * B.R);
        B.b.rotation.set(0, -a, Math.sin(t * 0.5 + B.ph) * 0.2); B.b.scale.setScalar(B.s * k);
        B.wings.forEach(({ piv, s }) => { piv.rotation.z = s * Math.sin(t * 7 + B.ph) * 0.6; });
      });
    },
    setLights(k, t) { // k 0..1: fraction of lights lit
      let n = 0;
      lightData.forEach((L) => {
        const on = smooth(L.t - 0.05, L.t, k);
        const p = 0.85 + 0.15 * Math.sin(t * 2.3 + L.ph);
        m4.compose(ps.set(L.x, L.y + Math.sin(t * 0.8 + L.ph) * 0.25, L.z), q.identity(), sc.setScalar(on * p)); lights.setMatrixAt(n++, m4);
      });
      lights.instanceMatrix.needsUpdate = true; lights.visible = k > 0;
      glowLights.forEach((L, i) => (L.intensity = 260 * smooth(0.1 + i * 0.25, 0.5 + i * 0.2, k)));
    },
    setFog(k, t) {
      fogs.forEach((F, i) => { F.s.material.opacity = 0.32 * k * (0.7 + 0.3 * Math.sin(t * 0.3 + F.ph)); F.s.visible = k > 0.005; F.s.position.x = F.x + Math.sin(t * 0.1 + F.ph) * 3; });
    },
  };
}
