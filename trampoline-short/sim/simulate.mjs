// Trampoline experiment simulator (Node).
//
//  - Rapier rigid bodies: hollow steel ball, floor, frame ring + legs, snapped springs (debris).
//  - Custom explicit mass–spring soft body for the trampoline: triangulated fabric mesh
//    (stretch springs with damping, tear strain) attached to the frame by 64 pre-tensioned
//    coil springs (tension-only, damping, yield length -> snap).
//  - Two-way coupling every substep: penalty contact between ball and fabric nodes; the
//    reaction force is applied to the Rapier ball before it steps.
//
// Writes build/sim/meta.json and build/sim/exp<k>.bin (snapshots at 240 Hz).
import RAPIER from '@dimforge/rapier3d-compat';
import Delaunator from 'delaunator';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'build/sim');

// ---------------- parameters (SI units) ----------------
export const P = {
  frameY: 1.3,        // frame top height
  frameR: 2.2,        // frame ring radius
  matR: 1.94,         // fabric radius
  nSprings: 64,
  springK: 7000,      // N/m per coil spring
  springL0: 0.22,     // free length (m); installed length = frameR - matR = 0.26 -> pretension
  springC: 18,        // N·s/m damping per spring
  springYield: 0.47,  // length (m) at which the hook straightens / spring fails
  springMass: 0.45,   // kg
  fabricDensity: 0.9, // kg/m^2
  fabricEt: 3.2e5,    // in-plane stiffness (N/m) of the woven polypropylene mat
  fabricZeta: 0.04,   // link damping ratio
  tearStrain: 0.16,   // fabric tears above this strain
  ds: 0.105,          // mesh spacing (m)
  contactK: 4.0e5,    // ball-fabric penalty stiffness per node (N/m)
  contactC: 60,       // contact damping
  ballR: 0.5,
  dropH: 2.0,         // ball bottom height above the mat at release (m)
  dt: 5e-5,
  snapHz: 240,
};
export const EXPERIMENTS = [
  { mass: 100, wall: 4, dur: 4.2, finish: 'chrome' },
  { mass: 250, wall: 10, dur: 3.2, finish: 'brushed' },
  { mass: 500, wall: 20, dur: 3.2, finish: 'gunmetal' },
  { mass: 1000, wall: 41, dur: 3.6, finish: 'black' },
];

// ---------------- fabric mesh ----------------
function buildMesh() {
  const pts = [[0, 0]];
  const NR = Math.round(P.matR / P.ds);
  for (let j = 1; j <= NR; j++) {
    const r = (P.matR * j) / NR;
    const n = j === NR ? P.nSprings * 2 : Math.max(6, Math.round((2 * Math.PI * r) / P.ds));
    const off = (j % 2) * 0.5;
    for (let i = 0; i < n; i++) { const a = ((i + off) / n) * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  }
  const d = Delaunator.from(pts);
  const tris = Array.from(d.triangles);
  const edges = new Map();
  for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = tris[t + e], b = tris[t + ((e + 1) % 3)];
    const k = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (!edges.has(k)) edges.set(k, [Math.min(a, b), Math.max(a, b)]);
  }
  const links = [...edges.values()];
  const nOuter = P.nSprings * 2, outer0 = pts.length - nOuter;
  const attach = Array.from({ length: P.nSprings }, (_, i) => outer0 + i * 2); // every other edge node
  return { pts, tris, links, attach, outer0 };
}

export async function runExperiment(mesh, ex, log = false) {
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = P.dt;
  const queue = new R.EventQueue(true);
  // floor
  const fl = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  const floorCol = world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setRestitution(0.2).setFriction(0.6).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), fl);
  // frame ring (capsule segments) + legs
  const frameBody = world.createRigidBody(R.RigidBodyDesc.fixed());
  const frameCols = new Set();
  const NSEG = 48;
  for (let i = 0; i < NSEG; i++) {
    const a0 = (i / NSEG) * Math.PI * 2, a1 = ((i + 1) / NSEG) * Math.PI * 2, am = (a0 + a1) / 2;
    const half = P.frameR * Math.sin(Math.PI / NSEG);
    const c = R.ColliderDesc.capsule(half, 0.03).setTranslation(Math.cos(am) * P.frameR, P.frameY, Math.sin(am) * P.frameR)
      .setRotation(quatFromAxisAngle([0, 1, 0], -am)).setRotation(capsuleRot(am)).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    frameCols.add(world.createCollider(c, frameBody).handle);
  }
  // ball (hollow steel shell): mass set explicitly
  const ballBody = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, P.frameY + P.dropH + P.ballR, 0)
    .setCcdEnabled(true).setAngvel({ x: 0.4, y: 0.25, z: -0.3 }).setAngularDamping(0.05));
  const shellI = (2 / 3) * ex.mass * P.ballR * P.ballR;
  const ballCol = world.createCollider(R.ColliderDesc.ball(P.ballR).setMassProperties(ex.mass, { x: 0, y: 0, z: 0 }, { x: shellI, y: shellI, z: shellI }, { x: 0, y: 0, z: 0, w: 1 })
    .setRestitution(0.25).setFriction(0.5).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), ballBody);

  // ---- fabric state ----
  const N = mesh.pts.length;
  const x = new Float64Array(N * 3), v = new Float64Array(N * 3), f = new Float64Array(N * 3), m = new Float64Array(N);
  mesh.pts.forEach((p, i) => { x[i * 3] = p[0]; x[i * 3 + 1] = P.frameY; x[i * 3 + 2] = p[1]; });
  // node masses from triangle areas
  for (let t = 0; t < mesh.tris.length; t += 3) {
    const [a, b, c] = [mesh.tris[t], mesh.tris[t + 1], mesh.tris[t + 2]];
    const pa = mesh.pts[a], pb = mesh.pts[b], pc = mesh.pts[c];
    const area = Math.abs((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1])) / 2;
    for (const k of [a, b, c]) m[k] += (area * P.fabricDensity) / 3;
  }
  const L = mesh.links.length;
  const la = new Int32Array(L), lb = new Int32Array(L), rest = new Float64Array(L), kL = new Float64Array(L), cL = new Float64Array(L);
  const alive = new Uint8Array(L).fill(1);
  mesh.links.forEach(([a, b], i) => {
    la[i] = a; lb[i] = b;
    rest[i] = Math.hypot(mesh.pts[a][0] - mesh.pts[b][0], mesh.pts[a][1] - mesh.pts[b][1]);
    kL[i] = P.fabricEt * 0.95;
    cL[i] = P.fabricZeta * 2 * Math.sqrt(kL[i] * Math.min(m[a], m[b]));
  });
  // coil springs
  const S = P.nSprings;
  const anchor = new Float64Array(S * 3);
  const sAlive = new Uint8Array(S).fill(1);
  const sLen = new Float64Array(S);
  // manufacturing variance: each spring's yield length differs by up to ±3 % (seeded)
  const yieldL = new Float64Array(S);
  { let sd = 1234567; for (let i = 0; i < S; i++) { sd = (sd * 1664525 + 1013904223) >>> 0; yieldL[i] = P.springYield * (1 + 0.03 * ((sd / 4294967296) * 2 - 1)); } }
  for (let i = 0; i < S; i++) {
    const n = mesh.attach[i];
    const a = Math.atan2(mesh.pts[n][1], mesh.pts[n][0]);
    anchor[i * 3] = Math.cos(a) * (P.frameR - 0.035); anchor[i * 3 + 1] = P.frameY; anchor[i * 3 + 2] = Math.sin(a) * (P.frameR - 0.035);
  }
  const events = [];
  const debris = []; // {spring, body}

  const g = 9.81, dt = P.dt;
  let contactForceMax = 0, maxSag = 0, maxSpring = 0, maxStrain = 0;
  let wasTouching = false;
  const ballVel = () => ballBody.linvel();

  function stepFabric(withBall, ballPos, ballV) {
    f.fill(0);
    for (let i = 0; i < N; i++) f[i * 3 + 1] -= m[i] * g;
    // fabric links
    for (let i = 0; i < L; i++) {
      if (!alive[i]) continue;
      const a = la[i] * 3, b = lb[i] * 3;
      const dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const strain = (len - rest[i]) / rest[i];
      if (strain > maxStrain) maxStrain = strain;
      if (strain > P.tearStrain) { alive[i] = 0; events.push({ type: 'tear', t: simT, link: i }); continue; }
      const ux = dx / len, uy = dy / len, uz = dz / len;
      const rv = (v[b] - v[a]) * ux + (v[b + 1] - v[a + 1]) * uy + (v[b + 2] - v[a + 2]) * uz;
      // woven fabric: stiff in tension, buckles (near-zero) in compression
      const fs_ = (strain > 0 ? kL[i] * (len - rest[i]) : kL[i] * 0.02 * (len - rest[i])) + cL[i] * rv;
      f[a] += fs_ * ux; f[a + 1] += fs_ * uy; f[a + 2] += fs_ * uz;
      f[b] -= fs_ * ux; f[b + 1] -= fs_ * uy; f[b + 2] -= fs_ * uz;
    }
    // coil springs (tension only: a closed coil cannot compress)
    for (let i = 0; i < S; i++) {
      if (!sAlive[i]) continue;
      const n = mesh.attach[i] * 3, A = i * 3;
      const dx = anchor[A] - x[n], dy = anchor[A + 1] - x[n + 1], dz = anchor[A + 2] - x[n + 2];
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      sLen[i] = len;
      if (len > maxSpring) maxSpring = len;
      if (len > yieldL[i]) {
        sAlive[i] = 0;
        const ext = len - P.springL0;
        const E = 0.5 * P.springK * ext * ext;
        events.push({ type: 'snap', t: simT, spring: i, len: +len.toFixed(3), force: Math.round(P.springK * ext) });
        spawnDebris(i, dx / len, dy / len, dz / len, E, n);
        continue;
      }
      const ux = dx / len, uy = dy / len, uz = dz / len;
      const rv = -(v[n] * ux + v[n + 1] * uy + v[n + 2] * uz);
      const fs_ = Math.max(0, P.springK * (len - P.springL0) + P.springC * rv);
      f[n] += fs_ * ux; f[n + 1] += fs_ * uy; f[n + 2] += fs_ * uz;
    }
    // ball contact (penalty), reaction accumulated for the rigid body
    let Fbx = 0, Fby = 0, Fbz = 0, touching = false;
    if (withBall) {
      const rr = P.ballR + 0.015;
      for (let i = 0; i < N; i++) {
        const o = i * 3;
        const dx = x[o] - ballPos.x, dy = x[o + 1] - ballPos.y, dz = x[o + 2] - ballPos.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= rr * rr) continue;
        const d = Math.sqrt(d2), pen = rr - d;
        const nx = dx / d, ny = dy / d, nz = dz / d;
        const vn = (v[o] - ballV.x) * nx + (v[o + 1] - ballV.y) * ny + (v[o + 2] - ballV.z) * nz;
        const F = Math.max(0, P.contactK * pen - P.contactC * vn);
        f[o] += F * nx; f[o + 1] += F * ny; f[o + 2] += F * nz;
        Fbx -= F * nx; Fby -= F * ny; Fbz -= F * nz;
        touching = true;
      }
    }
    // integrate (semi-implicit Euler) + air drag + floor
    const drag = Math.exp(-1.5 * dt);
    for (let i = 0; i < N; i++) {
      const o = i * 3, im = dt / m[i];
      v[o] = (v[o] + f[o] * im) * drag; v[o + 1] = (v[o + 1] + f[o + 1] * im) * drag; v[o + 2] = (v[o + 2] + f[o + 2] * im) * drag;
      x[o] += v[o] * dt; x[o + 1] += v[o + 1] * dt; x[o + 2] += v[o + 2] * dt;
      if (x[o + 1] < 0.012) { x[o + 1] = 0.012; if (v[o + 1] < 0) v[o + 1] = 0; v[o] *= 0.98; v[o + 2] *= 0.98; }
    }
    return { Fbx, Fby, Fbz, touching };
  }

  function spawnDebris(i, ux, uy, uz, E, n) {
    // the failed spring recoils off the frame toward the mat with its stored elastic energy
    const sp = Math.min(9, Math.sqrt((2 * E) / P.springMass) * 0.22);
    const px = (anchor[i * 3] + x[n]) / 2, py = (anchor[i * 3 + 1] + x[n + 1]) / 2, pz = (anchor[i * 3 + 2] + x[n + 2]) / 2;
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(px, py, pz)
      .setLinvel(-ux * sp + v[n] * 0.5, -uy * sp + v[n + 1] * 0.5 + 1.2, -uz * sp + v[n + 2] * 0.5).setAngvel({ x: 30 * ux, y: 12, z: 30 * uz }).setCcdEnabled(true));
    world.createCollider(R.ColliderDesc.capsule(0.1, 0.018).setMass(P.springMass).setRestitution(0.4).setFriction(0.4), b);
    debris.push({ spring: i, body: b });
  }

  // ---- settle the fabric under its own weight (ball held above) ----
  let simT = -0.8;
  const held = { x: 0, y: P.frameY + P.dropH + P.ballR, z: 0 };
  while (simT < 0) { stepFabric(false, held, { x: 0, y: 0, z: 0 }); simT += dt; }
  for (let i = 0; i < N * 3; i++) v[i] = 0;
  simT = 0;
  const settledCenterY = x[1];
  const matRestY = P.frameY;

  // ---- record ----
  const SN = Math.round(ex.dur * P.snapHz) + 1;
  const DEB = S;
  const stride = N * 3 + 7 + DEB * 7 + S; // nodes, ball(pos+quat), debris poses, spring lengths
  const buf = new Float32Array(SN * stride);
  let snap = 0;
  const record = () => {
    const o = snap * stride;
    for (let i = 0; i < N * 3; i++) buf[o + i] = x[i];
    const bt = ballBody.translation(), bq = ballBody.rotation();
    buf.set([bt.x, bt.y, bt.z, bq.x, bq.y, bq.z, bq.w], o + N * 3);
    for (const d of debris) {
      const t = d.body.translation(), q = d.body.rotation();
      buf.set([t.x, t.y, t.z, q.x, q.y, q.z, q.w], o + N * 3 + 7 + d.spring * 7);
    }
    for (let i = 0; i < S; i++) buf[o + N * 3 + 7 + DEB * 7 + i] = sAlive[i] ? sLen[i] : 0;
    snap++;
  };
  // initial spring lengths
  for (let i = 0; i < S; i++) { const n = mesh.attach[i] * 3; sLen[i] = Math.hypot(anchor[i * 3] - x[n], anchor[i * 3 + 1] - x[n + 1], anchor[i * 3 + 2] - x[n + 2]); }
  record();
  const stepsPerSnap = Math.round(1 / P.snapHz / dt);
  let k = 0, apex = null, lastVy = 0, firstContact = null, minBallY = 1e9, minBallT = 0, phase = 'fall';
  let contactsN = 0;
  while (snap < SN) {
    const bp = ballBody.translation(), bv = ballVel();
    const { Fbx, Fby, Fbz, touching } = stepFabric(true, bp, bv);
    ballBody.resetForces(false);
    ballBody.addForce({ x: Fbx, y: Fby, z: Fbz }, true);
    world.step(queue);
    queue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const other = h1 === ballCol.handle ? h2 : h2 === ballCol.handle ? h1 : null;
      if (other === null) return;
      const vv = ballVel();
      if (other === floorCol.handle) events.push({ type: 'floor', t: simT, speed: +Math.hypot(bv.x, bv.y, bv.z).toFixed(2) });
      else if (frameCols.has(other)) events.push({ type: 'frame', t: simT, speed: +Math.hypot(bv.x, bv.y, bv.z).toFixed(2) });
    });
    const Fmag = Math.hypot(Fbx, Fby, Fbz);
    if (Fmag > contactForceMax) contactForceMax = Fmag;
    if (touching && !wasTouching) { contactsN++; events.push({ type: 'contact', t: simT, speed: +Math.abs(bv.y).toFixed(2), n: contactsN }); if (!firstContact) firstContact = simT; }
    if (!touching && wasTouching) events.push({ type: 'leave', t: simT, vy: +bv.y.toFixed(2), n: contactsN });
    wasTouching = touching;
    const by = ballBody.translation().y;
    if (by < minBallY) { minBallY = by; minBallT = simT; }
    const vy = ballVel().y;
    if (lastVy > 0 && vy <= 0 && contactsN > 0 && by > P.frameY) events.push({ type: 'apex', t: simT, h: +(by - P.ballR - matRestY).toFixed(3), n: contactsN });
    lastVy = vy;
    simT += dt; k++;
    if (k % stepsPerSnap === 0) record();
  }
  const sag = matRestY - (minBallY - P.ballR);
  const summary = { mass: ex.mass, firstContact, maxSag: +sag.toFixed(3), minBallT: +minBallT.toFixed(3), maxSpringLen: +maxSpring.toFixed(3), maxStrain: +maxStrain.toFixed(3),
    peakForce: Math.round(contactForceMax), snaps: events.filter((e) => e.type === 'snap').length, tears: events.filter((e) => e.type === 'tear').length,
    apexes: events.filter((e) => e.type === 'apex').map((e) => e.h), floor: events.filter((e) => e.type === 'floor').length, settledCenterY };
  if (log) console.log(JSON.stringify(summary));
  world.free(); queue.free();
  return { buf, stride, SN, events, summary, N, S };
}

function quatFromAxisAngle(ax, ang) { const s = Math.sin(ang / 2); return { x: ax[0] * s, y: ax[1] * s, z: ax[2] * s, w: Math.cos(ang / 2) }; }
// capsule axis is local Y; lay it horizontal, tangent to the ring at angle am
function capsuleRot(am) {
  // rotate Y-axis to tangent direction (-sin am, 0, cos am)
  const q1 = quatFromAxisAngle([0, 0, 1], Math.PI / 2);        // Y -> -X
  const q2 = quatFromAxisAngle([0, 1, 0], -am - Math.PI / 2);   // -X -> tangent
  return { x: q2.w * q1.x + q2.x * q1.w + q2.y * q1.z - q2.z * q1.y, y: q2.w * q1.y - q2.x * q1.z + q2.y * q1.w + q2.z * q1.x, z: q2.w * q1.z + q2.x * q1.y - q2.y * q1.x + q2.z * q1.w, w: q2.w * q1.w - q2.x * q1.x - q2.y * q1.y - q2.z * q1.z };
}

async function main() {
  const only = process.argv[2] !== undefined ? +process.argv[2] : null;
  fs.mkdirSync(OUT, { recursive: true });
  const mesh = buildMesh();
  console.log(`mesh: ${mesh.pts.length} nodes, ${mesh.links.length} links, ${mesh.tris.length / 3} triangles`);
  const meta = { P, mesh: { pts: mesh.pts, tris: mesh.tris, links: mesh.links, attach: mesh.attach }, experiments: [] };
  for (let i = 0; i < EXPERIMENTS.length; i++) {
    if (only !== null && i !== only) continue;
    const t0 = Date.now();
    const r = await runExperiment(mesh, EXPERIMENTS[i], true);
    console.log(`  exp ${i} simulated in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    fs.writeFileSync(path.join(OUT, `exp${i}.bin`), Buffer.from(r.buf.buffer));
    meta.experiments.push({ ...EXPERIMENTS[i], stride: r.stride, SN: r.SN, N: r.N, S: r.S, events: r.events, summary: r.summary });
  }
  if (only === null) fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(meta));
}
if (process.argv[1] && process.argv[1].endsWith('simulate.mjs')) main();
