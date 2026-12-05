// Episode 006: Skerra Rock. A steep rock in the open sea with a lighthouse, the keepers' cottage,
// a walled yard, a landing with a crane, and 160 steps cut into the east cliff. Everything is in
// world space (the rock never moves); the ocean shader reads the height texture for shallows + surf.
//
// No-z-fight rules used here:
//  · the steps are solid blocks that sink 1.6 m into the ledge the terrain makes for them
//  · walls, tower and cottage sink 0.4 m into the ground; the paving of the yard is 3 cm above it
//  · glass of the lantern room is a single thin shell (no coplanar faces); the lens is inside it
import * as THREE from 'three';
import { mulberry32, makeNoise2, smooth, lerp, clamp } from '../util.js';
import { std, shadowed } from '../builders.js';
import { canvas, toTex, cached, radialGlowTexture, beamTexture } from '../textures.js';

export const RX = 30, RZ = 22, TOP = 21;
export const TOWER = { x: -3, z: -1, r0: 2.8, r1: 2.15, H: 19 };         // tower base on the plateau
export const LAMP_Y = TOP + TOWER.H + 0.25 + 1.65;                         // centre of the lens (world y)
export const GALLERY_Y = TOP + TOWER.H + 0.25;                             // floor of the gallery + lantern room
export const LROOM = { r: 2.35, h: 3.2 };                                  // the lantern room (glass)
export const COTTAGE = { x: 6.5, z: -1.5, w: 8.5, d: 5.2, h: 3.0 };       // door on the north wall (-z)
export const YARD = { x0: -9, x1: 13.5, z0: -9.5, z1: 6.5 };              // the white wall; gate at the north
export const GATE = { x: 6.5, z: -9.5 };
export const FLAG = { x: -7.5, z: -7.5 };
export const STEPS = 160;
const nz = makeNoise2(606);

// ------------------------------------------------------------------ the shape of the rock
export function shoreE(x, z) { return Math.hypot(x / RX, z / RZ) + 0.07 * (nz.fbm(x * 0.05 + 3, z * 0.05, 3) - 0.5); }
function naturalH(x, z) {
  const e = shoreE(x, z);
  if (e > 1.0) return -Math.min(14, (e - 1.0) * 70) + 1.6 * (nz.fbm(x * 0.12, z * 0.12, 3) - 0.5) * (1 - smooth(1.0, 1.3, e));
  const cliff = 1 - smooth(0.6, 0.97, e);                       // 1 on the plateau, 0 at the sea
  const steep = Math.pow(cliff, 0.4);                           // steep near the top, a skirt of boulders at the foot
  const mid = (1 - Math.abs(cliff - 0.5) * 2) ** 0.5, ang = Math.atan2(z / RZ, x / RX);
  // vertical buttresses and gullies (noise stretched up the face) + broken blocks
  const rough = (nz.fbm(ang * 9 + 9, e * 2.5, 4) - 0.5) * 7.5 * mid + (nz.fbm(x * 0.3 + 9, z * 0.3, 3) - 0.5) * 2.2 * mid
    - 2.5 * Math.max(0, nz.fbm(ang * 4 + 1, 3.0, 3) - 0.55) * mid * 4;
  const dome = 0.8 * (1 - smooth(0, 0.6, e)) + 0.35 * (nz.fbm(x * 0.08, z * 0.08, 3) - 0.5);
  return TOP * steep + rough * (cliff < 0.98 ? 1 : 0) + dome * smooth(0.5, 0.9, cliff) + 0.6 * (1 - smooth(0.92, 1.0, e));
}

// ------------------------------------------------------------------ the 160 steps
// They wind up the east face: the path angle runs from the landing (south-east) round to the north-east,
// and at each angle the step sits where the natural cliff is at the step's height (then the terrain is
// cut to a ledge under it). Built once, at import.
const RISE = 0.13, RUN = 0.31;
const TH0 = 1.25, TH1 = -1.05;                                       // radians, atan2(z/RZ, x/RX)
function solveE(th, y) { // the e (0.55..1.05) on this ray where the natural height is y
  const cx = Math.cos(th) * RX, cz = Math.sin(th) * RZ;
  let lo = 0.5, hi = 1.05;
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (naturalH(cx * m, cz * m) > y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const LANDING = (() => { const th = TH0 + 0.05, e = 1.0; return { x: Math.cos(th) * RX * e, z: Math.sin(th) * RZ * e, y: 1.8, th }; })();
export const STAIR = (() => {
  // sample a fine polyline, then walk it in RUN-long steps
  const P = [], M = 400, y0 = 1.8 + RISE, y1 = 1.8 + RISE * STEPS;
  for (let i = 0; i <= M; i++) {
    const s = i / M, th = lerp(TH0, TH1, s), y = lerp(y0, y1, s), e = Math.min(solveE(th, y + 0.6), 1.02) - 0.012;
    P.push(new THREE.Vector3(Math.cos(th) * RX * e, y, Math.sin(th) * RZ * e));
  }
  // even out the spacing: the steps are placed by horizontal arc length
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  const total = L[L.length - 1];
  const at = (d) => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return P[i - 1].clone().lerp(P[i], clamp(k)); };
  const steps = [];
  for (let n = 0; n < STEPS; n++) {
    const d = (n + 0.5) / STEPS * total, p = at(d), q = at(Math.min(total, d + 0.3)), r = at(Math.max(0, d - 0.3));
    p.y = 1.8 + RISE * (n + 1);
    steps.push({ p, dir: Math.atan2(q.x - r.x, q.z - r.z), n });
  }
  return { steps, total, at: (s) => { const d = clamp(s) * total; const p = at(d); p.y = 1.8 + RISE * STEPS * clamp(s); return p; } };
})();
export const STAIR_TOP = STAIR.steps[STEPS - 1].p.clone();
// a point on the path (0 = foot, 1 = top), with the walking direction
export function stairPoint(s) {
  const i = clamp(s) * (STEPS - 1), a = Math.floor(i), b = Math.min(STEPS - 1, a + 1), k = i - a;
  const A = STAIR.steps[a], B = STAIR.steps[b];
  const p = A.p.clone().lerp(B.p, k); p.y += 0.0;
  return { p, dir: lerp(A.dir, B.dir, k) };
}

// distance (horizontal) from the stair polyline, and the stair height there
function stairInfo(x, z) {
  let best = 1e9, y = 0;
  const S = STAIR.steps;
  for (let i = 0; i < S.length - 1; i += 2) {
    const a = S[i].p, b = S[Math.min(S.length - 1, i + 2)].p;
    const vx = b.x - a.x, vz = b.z - a.z, wx = x - a.x, wz = z - a.z, L2 = vx * vx + vz * vz || 1;
    const k = clamp((wx * vx + wz * vz) / L2), dx = wx - vx * k, dz = wz - vz * k, d = Math.hypot(dx, dz);
    if (d < best) { best = d; y = lerp(a.y, b.y, k); }
  }
  return { d: best, y };
}
export function rockHeight(x, z) {
  let h = naturalH(x, z);
  // the ledge for the steps: flat under them, blending into the cliff above and below
  const S = stairInfo(x, z);
  if (S.d < 4.5) h = lerp(h, S.y - 0.25, 1 - smooth(1.0, 4.0, S.d));
  // the landing: a shelf of rock at the foot of the steps
  const dl = Math.hypot(x - LANDING.x, z - LANDING.z);
  if (dl < 9) h = lerp(h, 1.45, 1 - smooth(3.5, 8, dl));
  // the yard is level
  const inYard = x > YARD.x0 - 2 && x < YARD.x1 + 2 && z > YARD.z0 - 2 && z < YARD.z1 + 2;
  if (inYard) { const k = Math.min(x - YARD.x0 + 2, YARD.x1 + 2 - x, z - YARD.z0 + 2, YARD.z1 + 2 - z); h = lerp(h, TOP, smooth(0, 2.5, k)); }
  return h;
}

// ------------------------------------------------------------------ textures
function rockTexture() {
  return cached('skerra-rock', () => {
    const S = 512, c = canvas(S, S), ctx = c.getContext('2d'), r = mulberry32(61), n = makeNoise2(62);
    const img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const v = 0.55 + 0.45 * n.fbm(i * 0.03, j * 0.03, 5) + 0.25 * (n.fbm(i * 0.2, j * 0.02, 2) - 0.5);
      const g = Math.floor(clamp(v, 0, 1.2) * 200), k = (j * S + i) * 4;
      img.data[k] = g; img.data[k + 1] = g; img.data[k + 2] = g; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    for (let i = 0; i < 900; i++) { ctx.strokeStyle = `rgba(30,30,30,${0.15 + r() * 0.3})`; ctx.lineWidth = 1 + r() * 2; ctx.beginPath(); const x = r() * S, y = r() * S; ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 40, y + r() * 30); ctx.stroke(); }
    const t = toTex(c, { srgb: false, repeat: true }); t.repeat.set(14, 14); t.anisotropy = 8; return t;
  });
}
export function limewashTexture() {
  return cached('limewash', () => {
    const S = 256, c = canvas(S, S), ctx = c.getContext('2d'), n = makeNoise2(71);
    const img = ctx.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const v = 225 + 28 * (n.fbm(i * 0.05, j * 0.05, 4) - 0.5) - 30 * Math.max(0, n.fbm(i * 0.02 + 5, j * 0.08, 3) - 0.6), k = (j * S + i) * 4;
      img.data[k] = v; img.data[k + 1] = v * 0.99; img.data[k + 2] = v * 0.96; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const t = toTex(c, { repeat: true }); t.anisotropy = 8; return t;
  });
}
export function slateTexture() {
  return cached('slate', () => {
    const W = 256, H = 256, c = canvas(W, H), ctx = c.getContext('2d'), r = mulberry32(73);
    ctx.fillStyle = '#3a3e44'; ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) for (let x = -(y / 16 % 2) * 16; x < W; x += 32) {
      const g = 48 + r() * 30; ctx.fillStyle = `rgb(${g},${g + 3},${g + 8})`; ctx.fillRect(x + 1, y + 1, 30, 14);
    }
    const t = toTex(c, { repeat: true }); t.anisotropy = 8; return t;
  });
}

// ------------------------------------------------------------------ the beam (two opposite, from the lens)
function beamTex() { // across: soft-edged; along: bright at the lens (canvas top = apex), fading out to sea
  return cached('beam6', () => {
    const W = 64, H = 512, c = canvas(W, H), ctx = c.getContext('2d'), img = ctx.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W, v = j / H, a = Math.exp(-Math.pow((u - 0.5) / 0.2, 2)) * Math.pow(1 - v, 1.6) * (0.35 + 0.65 * Math.exp(-v * 6)), k = (j * W + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(255 * a);
    }
    ctx.putImageData(img, 0, 0); return toTex(c, { srgb: false });
  });
}
function beamMesh() {
  const L = 340, geo = new THREE.ConeGeometry(16, L, 24, 1, true); geo.translate(0, -L / 2, 0); geo.rotateX(-Math.PI / 2); // apex at origin, opens along +z
  // UVs: v along the length (beamTexture fades in/out along v), u around
  const mat = new THREE.MeshBasicMaterial({ map: beamTex(), color: new THREE.Color(1.0, 0.88, 0.62), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 5;
  return m;
}

// ------------------------------------------------------------------ build
export function buildRock(U) {
  const group = new THREE.Group();
  // ---- terrain
  const SX = RX * 2.9, SZ = RZ * 3.1;
  const geo = new THREE.PlaneGeometry(SX, SZ, 400, 300); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const ROCK = [0.25, 0.24, 0.235], DARK = [0.12, 0.115, 0.11], GRASS = [0.26, 0.33, 0.17], WEED = [0.16, 0.14, 0.08], PATHC = [0.42, 0.4, 0.37];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = rockHeight(x, z); p.setY(i, h);
    const e = shoreE(x, z), g = nz(x * 0.3, z * 0.3);
    let c = ROCK.map((v) => v * (0.7 + 0.6 * g));
    const lich = nz.fbm(x * 0.12 + 40, z * 0.12, 3); if (lich > 0.58 && h > 3) c = c.map((v, k) => lerp(v, [0.42, 0.4, 0.26][k], 0.6 * smooth(0.58, 0.7, lich))); // lichen
    if (h < 2.2) c = c.map((v, k) => lerp(WEED[k], v, smooth(0.6, 2.2, h)));   // weed and wet rock at the waterline
    if (h > TOP - 0.6 && e < 0.7) c = GRASS.map((v) => v * (0.8 + 0.35 * g));
    if (h < -0.2) c = DARK;
    const S = stairInfo(x, z); if (S.d < 1.6) c = c.map((v, k) => lerp(PATHC[k], v, smooth(0.8, 1.6, S.d)));
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const terrain = shadowed(new THREE.Mesh(geo, std({ vertexColors: true, map: rockTexture(), roughness: 0.93 })), false, true);
  group.add(terrain);

  const stone = std({ color: 0x8a8580, roughness: 0.92, map: rockTexture() });
  const lime = std({ color: 0xffffff, map: limewashTexture(), roughness: 0.9 });
  const iron = std({ color: 0x1c1c1e, metalness: 0.6, roughness: 0.45 });
  const blackPaint = std({ color: 0x141618, roughness: 0.6, metalness: 0.2 });

  // ---- the steps (instanced blocks) + an iron rail on the outer side
  const stepGeo = new THREE.BoxGeometry(1.25, 1.8, RUN + 0.06); stepGeo.translate(0, -0.9, 0);
  const steps = shadowed(new THREE.InstancedMesh(stepGeo, stone, STEPS));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  STAIR.steps.forEach((s, i) => { q.setFromAxisAngle(up, s.dir); m4.compose(s.p.clone().add(new THREE.Vector3(0, 0.0, 0)), q, one); steps.setMatrixAt(i, m4); });
  group.add(steps);
  const postGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6); postGeo.translate(0, 0.5, 0);
  const posts = shadowed(new THREE.InstancedMesh(postGeo, iron, Math.ceil(STEPS / 6) + 1));
  const railPts = [];
  let np = 0;
  STAIR.steps.forEach((s, i) => {
    if (i % 6 && i !== STEPS - 1) return;
    const out = new THREE.Vector3(Math.cos(s.dir), 0, -Math.sin(s.dir)); // the step's +x side
    const c = s.p.clone(); const ox = c.x, oz = c.z;
    // pick the side away from the rock centre
    const sgn = (out.x * ox + out.z * oz) > 0 ? 1 : -1;
    const pp = c.addScaledVector(out, 0.58 * sgn); pp.y -= 0.05;
    m4.compose(pp, q.identity(), one); posts.setMatrixAt(np++, m4); railPts.push(pp.clone().add(new THREE.Vector3(0, 0.95, 0)));
  });
  posts.count = np; group.add(posts);
  const rail = shadowed(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 400, 0.022, 5), iron));
  group.add(rail);

  // ---- the landing: a stone pier, bollards and a crane
  const L = LANDING, pierDir = L.th;
  const pier = new THREE.Group(); pier.position.set(L.x, 0, L.z); pier.rotation.y = Math.atan2(Math.cos(pierDir) * RX, Math.sin(pierDir) * RZ); group.add(pier);
  const slab = shadowed(new THREE.Mesh(new THREE.BoxGeometry(6.5, 6, 8.5), stone)); slab.position.set(0, 1.8 - 3, 2.0); pier.add(slab);
  for (const x of [-2.6, 2.6]) { const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 10), iron)); b.position.set(x, 2.05, 5.4); pier.add(b); }
  const crane = new THREE.Group(); crane.position.set(-2.2, 1.8, 0.8); pier.add(crane);
  const mast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.2, 8), iron)); mast.position.y = 2.1; crane.add(mast);
  const jib = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6), iron)); jib.position.set(0, 3.0, 2.2); jib.rotation.x = 1.1; crane.add(jib);
  const hook = shadowed(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 12, 4.5), iron)); hook.position.set(0, 2.4, 4.45); crane.add(hook);
  const ropeC = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.95, 4), std({ color: 0x3a3226 })); ropeC.position.set(0, 3.45, 4.45); crane.add(ropeC);
  group.userData.pier = pier;

  // ---- the yard wall (white), with a gate on the north side
  const wallH = 1.35, wallT = 0.45;
  const wallSeg = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return;
    const w = shadowed(new THREE.Mesh(new THREE.BoxGeometry(len, wallH + 0.5, wallT), lime));
    w.position.set((x0 + x1) / 2, TOP + wallH / 2 - 0.25, (z0 + z1) / 2); w.rotation.y = -Math.atan2(z1 - z0, x1 - x0); group.add(w);
    const cap = shadowed(new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.1, wallT + 0.1), stone));
    cap.position.set(w.position.x, TOP + wallH + 0.05, w.position.z); cap.rotation.y = w.rotation.y; group.add(cap);
  };
  const Y = YARD, gw = 1.6;
  wallSeg(Y.x0, Y.z0, GATE.x - gw / 2 - 0.3, Y.z0); wallSeg(GATE.x + gw / 2 + 0.3, Y.z0, Y.x1, Y.z0);
  wallSeg(Y.x1, Y.z0, Y.x1, Y.z1); wallSeg(Y.x1, Y.z1, Y.x0, Y.z1); wallSeg(Y.x0, Y.z1, Y.x0, Y.z0);
  for (const s of [-1, 1]) { const pl = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.9, 0.6), lime)); pl.position.set(GATE.x + s * (gw / 2 + 0.3), TOP + 0.7, Y.z0); group.add(pl); }
  // the gate: two iron leaves on hinges
  const gate = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(GATE.x + s * (gw / 2), TOP + 0.05, Y.z0); group.add(hinge);
    const leaf = new THREE.Group(); hinge.add(leaf);
    for (let k = 0; k < 6; k++) { const bar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 5), iron)); bar.position.set(-s * (0.07 + k * 0.13), 0.68, 0); leaf.add(bar); }
    for (const yy of [0.15, 1.2]) { const bar = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.03), iron)); bar.position.set(-s * 0.4, yy, 0); leaf.add(bar); }
    gate.push({ hinge, s });
  }
  // flagstones from the gate to the cottage door
  const flagsG = new THREE.BoxGeometry(0.9, 0.06, 0.7);
  for (let k = 0; k < 7; k++) { const f = shadowed(new THREE.Mesh(flagsG, stone), false, true); f.position.set(GATE.x + (k % 2 ? 0.08 : -0.06), TOP + 0.03 + 0.005 * k, Y.z0 + 0.9 + k * 0.82); group.add(f); }

  // ---- the flagpole (empty)
  const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 9, 8), std({ color: 0xe8e4dc, roughness: 0.6 })));
  pole.position.set(FLAG.x, TOP + 4.4, FLAG.z); group.add(pole);
  const halyard = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 8.8, 3), std({ color: 0x2a2620 })); halyard.position.set(FLAG.x + 0.09, TOP + 4.4, FLAG.z); group.add(halyard);

  // ---- the cottage (limewashed, slate roof, chimney); door on the north wall
  const C = COTTAGE, cot = new THREE.Group(); cot.position.set(C.x, TOP, C.z); group.add(cot);
  const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(C.w, C.h + 0.4, C.d), lime)); body.position.y = C.h / 2 - 0.2; cot.add(body);
  const roofW = C.d / 2 + 0.35, pitch = 0.62, rl = roofW / Math.cos(pitch);
  for (const s of [-1, 1]) {
    const r = shadowed(new THREE.Mesh(new THREE.BoxGeometry(C.w + 0.5, 0.12, rl), std({ map: slateTexture(), roughness: 0.75, color: 0xaab0b8 })));
    r.position.set(0, C.h + Math.sin(pitch) * rl / 2 - 0.02, s * Math.cos(pitch) * rl / 2); r.rotation.x = s * pitch; cot.add(r);
  }
  const gableGeo = new THREE.BufferGeometry(); const gh = Math.tan(pitch) * C.d / 2;
  gableGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -C.d / 2, 0, 0, C.d / 2, 0, gh, 0], 3)); gableGeo.computeVertexNormals();
  for (const s of [-1, 1]) { const g = shadowed(new THREE.Mesh(gableGeo, std({ color: 0xf0eee8, map: limewashTexture(), side: THREE.DoubleSide }))); g.position.set(s * (C.w / 2 - 0.01), C.h + 0.19, 0); cot.add(g); }
  const chim = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), lime)); chim.position.set(C.w / 2 - 1.0, C.h + 1.2, 0.3); cot.add(chim);
  const door = new THREE.Group(); door.position.set(-0.45, 0.02, -C.d / 2 - 0.03); cot.add(door); // hinge at the left jamb
  const doorLeaf = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.0, 0.06), std({ color: 0x1e3a4a, roughness: 0.7 }))); doorLeaf.position.set(0.475, 1.0, 0); door.add(doorLeaf);
  const knob = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), std({ color: 0xb08a3a, metalness: 0.8, roughness: 0.3 }))); knob.position.set(0.82, 1.0, -0.05); door.add(knob);
  const doorDark = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.0), new THREE.MeshBasicMaterial({ color: 0x020202 })); doorDark.position.set(0.025, 1.02, -C.d / 2 - 0.005); doorDark.rotation.y = Math.PI; cot.add(doorDark); // just proud of the wall, inside the closed leaf
  const winMats = [];
  for (const [x, z, ry] of [[-2.6, -C.d / 2 - 0.005, Math.PI], [2.4, -C.d / 2 - 0.005, Math.PI], [-2.2, C.d / 2 + 0.005, 0], [2.2, C.d / 2 + 0.005, 0]]) {
    const wm = new THREE.MeshBasicMaterial({ color: 0x080a0c }); winMats.push(wm);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), wm); w.position.set(x, 1.55, z); w.rotation.y = ry; cot.add(w);
    const fr = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.26, 0.06), std({ color: 0xe8e8e0 }))); fr.position.set(x, 1.55, z + (z < 0 ? 0.02 : -0.02)); cot.add(fr);
    const xb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.03), std({ color: 0xe8e8e0 })); xb.position.set(x, 1.55, z + (z < 0 ? -0.012 : 0.012)); cot.add(xb);
    const yb = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.03), std({ color: 0xe8e8e0 })); yb.position.copy(xb.position); cot.add(yb);
  }
  // three coat hooks are inside; outside, a lamp bracket by the door (unlit)

  // ---- the tower
  const T = TOWER, tower = new THREE.Group(); tower.position.set(T.x, TOP, T.z); group.add(tower);
  const shaft = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(T.r1, T.r0, T.H + 0.4, 48, 1, false), lime)); shaft.position.y = T.H / 2 - 0.2; tower.add(shaft);
  const plinth = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(T.r0 + 0.3, T.r0 + 0.35, 0.9, 48), stone)); plinth.position.y = 0.2; tower.add(plinth);
  // windows up the tower (dark slits) and the door facing the cottage (east)
  for (let k = 0; k < 4; k++) {
    const y = 4 + k * 3.6, rr = lerp(T.r0, T.r1, y / T.H) + 0.01, a = k % 2 ? 2.2 : 0.4;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.9), new THREE.MeshBasicMaterial({ color: 0x0a0c0e })); w.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr); w.rotation.y = a; tower.add(w);
  }
  const tdoor = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 1.0), std({ color: 0x1e3a4a }))); tdoor.position.set(T.r0 - 0.02, 1.0, 0); tower.add(tdoor);
  // gallery (black), railing, lantern room (glass + astragals), dome, ventilator
  const top = new THREE.Group(); top.position.y = T.H; tower.add(top);
  const corbel = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(3.15, T.r1 + 0.02, 0.9, 48), blackPaint)); corbel.position.y = -0.35; top.add(corbel);
  const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.25, 48), blackPaint)); deck.position.y = 0.125 - 0.01; top.add(deck);
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 5), iron)); b.position.set(Math.cos(a) * 3.05, 0.74, Math.sin(a) * 3.05); top.add(b); }
  const railTop = shadowed(new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.03, 6, 96), iron)); railTop.rotation.x = Math.PI / 2; railTop.position.y = 1.24; top.add(railTop);
  const LR = LROOM;
  const parapet = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(LR.r, LR.r, 0.95, 16, 1, true), std({ color: 0x15171a, roughness: 0.6, side: THREE.DoubleSide }))); parapet.position.y = 0.25 + 0.475; top.add(parapet);
  const floorL = new THREE.Mesh(new THREE.CircleGeometry(LR.r - 0.02, 32), std({ color: 0x3a3a3c, roughness: 0.8 })); floorL.rotation.x = -Math.PI / 2; floorL.position.y = 0.255; floorL.receiveShadow = true; top.add(floorL);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x9ab0c0, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(LR.r - 0.03, LR.r - 0.03, LR.h - 0.95, 16, 1, true), glassMat); glass.position.y = 0.25 + 0.95 + (LR.h - 0.95) / 2; glass.renderOrder = 2; top.add(glass);
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.07, LR.h - 0.95, 0.07), blackPaint)); m.position.set(Math.cos(a) * (LR.r - 0.02), 0.25 + 0.95 + (LR.h - 0.95) / 2, Math.sin(a) * (LR.r - 0.02)); m.rotation.y = -a; top.add(m); }
  for (const yy of [0.25 + 0.95, 0.25 + 0.95 + (LR.h - 0.95) / 2, 0.25 + LR.h]) { const ring = shadowed(new THREE.Mesh(new THREE.TorusGeometry(LR.r - 0.02, 0.045, 6, 64), blackPaint)); ring.rotation.x = Math.PI / 2; ring.position.y = yy; top.add(ring); }
  const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(LR.r + 0.12, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0x15171a, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide })));
  dome.scale.y = 0.55; dome.position.y = 0.25 + LR.h; top.add(dome);
  const vent = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), blackPaint)); vent.position.y = 0.25 + LR.h + (LR.r + 0.12) * 0.55 + 0.2; top.add(vent);
  const vane = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5), iron)); vane.position.y = vent.position.y + 0.8; top.add(vane);
  // the hatch in the lantern-room floor (where the stair arrives)
  const hatch = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0x040404 })); hatch.rotation.x = -Math.PI / 2; hatch.position.set(-1.3, 0.262, 0.4); top.add(hatch);

  // ---- the lens: a tall beehive of glass rings round a lamp, with two bullseye panels that turn
  const lens = new THREE.Group(); lens.position.y = 0.25 + 1.65; top.add(lens);
  const ped = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.05, 16), std({ color: 0x5a4a30, metalness: 0.7, roughness: 0.35 }))); ped.position.y = -1.1; lens.add(ped);
  const rot = new THREE.Group(); lens.add(rot);
  const prism = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, metalness: 0.0, transmission: 0.0, transparent: true, opacity: 0.55, emissive: new THREE.Color(1.0, 0.8, 0.5), emissiveIntensity: 0.0, side: THREE.DoubleSide, depthWrite: false });
  for (let k = -5; k <= 5; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62 - Math.abs(k) * 0.035, 0.035, 6, 40), prism); ring.rotation.x = Math.PI / 2; ring.position.y = k * 0.1; rot.add(ring); }
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.15, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0x6a5a3a, metalness: 0.8, roughness: 0.35, wireframe: true })); rot.add(frame);
  const bulls = [];
  for (const s of [0, Math.PI]) {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.85, 0.6), transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    b.position.set(Math.sin(s) * 0.69, 0, Math.cos(s) * 0.69); b.rotation.y = s; rot.add(b); bulls.push(b);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.5) })); lens.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlowTexture(), color: 0xffd090, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  halo.scale.setScalar(5); lens.add(halo);
  const lampLight = new THREE.PointLight(0xffc880, 0, 30, 1.6); lens.add(lampLight);
  const beams = [0, Math.PI].map((s) => { const b = beamMesh(); b.rotation.y = s; rot.add(b); return b; });
  // a spot that sweeps with the beam (lights the yard / sea / anything in it)
  const sweep = new THREE.SpotLight(0xffe0b0, 0, 260, 0.11, 0.5, 1.0); sweep.position.set(0, 0, 0); rot.add(sweep);
  const sweepT = new THREE.Object3D(); sweepT.position.set(0, -0.12, 10); rot.add(sweepT); sweep.target = sweepT;

  const lampWorld = new THREE.Vector3(T.x, LAMP_Y, T.z);
  // turn the light: on 0..1, angle (radians), flicker 0..1
  // near: the camera is in the lantern room (the lens must not blow out the frame)
  function setLamp(on, ang, flick = 0, near = false) {
    rot.rotation.y = ang;
    const k = on * (1 - flick), v = near ? 0.07 : 1;
    prism.emissiveIntensity = 1.6 * k * v; core.material.color.setRGB(1, 0.8, 0.5).multiplyScalar(0.1 + 3.5 * k * v);
    bulls.forEach((b) => b.material.color.setRGB(1.0, 0.85, 0.6).multiplyScalar(0.05 + 2.6 * k * v));
    halo.material.opacity = 0.85 * k * v; halo.scale.setScalar(near ? 1.2 : 5); lampLight.intensity = (near ? 3.0 : 22) * k;
    beams.forEach((b) => { b.material.opacity = 0.5 * k; b.visible = k > 0.002 && !near; }); // in the room the cones only sort-flicker against the glass
    glassMat.roughness = near ? 0.6 : 0.22;
    sweep.intensity = (near ? 0 : 9000) * k; // (close to the lamp its hot spot on the glass and frame blooms into white discs)
  }
  setLamp(0, 0);

  return { group, terrain, steps, rail, pier, crane, gate, door, doorLeaf, tower, top, lens, rot, beams, sweep, halo, lampWorld, setLamp, winMats, glassMat, hatch };
}

// the height field for the ocean shader (shallows + surf at the true waterline)
export function heightTexture() {
  const N = 256, SX = RX * 2.9, SZ = RZ * 3.1, data = new Uint16Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -SX / 2 + (i + 0.5) / N * SX, z = -SZ / 2 + (j + 0.5) / N * SZ;
    data[j * N + i] = THREE.DataUtils.toHalfFloat(rockHeight(x, z));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { tex: t, box: new THREE.Vector4(-SX / 2, -SZ / 2, SX, SZ) };
}
