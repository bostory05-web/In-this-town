// Rapier simulation for every station: a fixed plate (exact triangle mesh with a
// chamfered hole) and a dynamic piece (compound of convex prisms) dropped slightly
// misaligned. The chamfer guides it into the hole — a real self-aligning fit.
import RAPIER from '@dimforge/rapier3d-compat';
import { SHAPES, plateMesh, pieceParts, offset, ccw } from './shapes.js';

export const PLATE = { half: 0.34, T: 0.07, chamfer: 0.014 };
export const DROP = 0.2;       // piece bottom above the plate at release (m)
export const PIECE_H = 0.1;
const DT = 1 / 1200, REC = 5;
export const HZ = 1 / (DT * REC);
// per-shape clearance (gap between piece and hole) and release misalignment
export const STATIONS = SHAPES.map((s) => ({
  ...s,
  clearance: s.id === 'jigsaw' ? 0.0018 : s.id === 'circle' ? 0.005 : 0.003,
  yaw: { circle: 0.0, square: 0.09, triangle: 0.05, star: 0.09, heart: 0.03, gear: 0.05, jigsaw: 0.09 }[s.id],
  dx: { circle: 0.004, square: 0.006, triangle: 0.006, star: 0.014, heart: 0.003, gear: 0.014, jigsaw: 0.014 }[s.id],
  tilt: { circle: 0.0, square: 0.025, triangle: 0.025, star: 0.0, heart: 0.0, gear: 0.0, jigsaw: 0.05 }[s.id],
}));

const qMul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const qAxis = (x, y, z, a) => ({ x: x * Math.sin(a / 2), y: y * Math.sin(a / 2), z: z * Math.sin(a / 2), w: Math.cos(a / 2) });

export async function simulateStation(st, dur = 2.6, opts = {}) {
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 12;
  const queue = new R.EventQueue(true);
  const hole = ccw(st.poly());
  const pm = plateMesh(hole, PLATE);
  const fb = world.createRigidBody(R.RigidBodyDesc.fixed());
  const plateCol = world.createCollider(R.ColliderDesc.trimesh(pm.positions, pm.indices).setFriction(0.25).setRestitution(0.05).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), fb);
  const tray = world.createCollider(R.ColliderDesc.cuboid(1, 0.05, 1).setTranslation(0, -1.05, 0).setFriction(0.6).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), fb);

  const outline = offset(hole, -st.clearance);
  const parts = pieceParts(outline, PIECE_H);
  const rot = qMul(qAxis(0, 1, 0, st.yaw), qAxis(1, 0, 0, st.tilt));
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(st.dx, DROP + PIECE_H / 2, st.dx * -0.6).setRotation(rot).setCcdEnabled(false).setAngularDamping(0.2));
  let made = 0;
  for (const pr of parts.prisms) { const cd = R.ColliderDesc.convexHull(pr); if (cd) { world.createCollider(cd.setDensity(1150).setFriction(0.22).setRestitution(0.08).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), body); made++; } }
  const handles = new Set(); for (let i = 0; i < body.numColliders(); i++) handles.add(body.collider(i).handle);

  const frames = [], events = [];
  let t = 0, step = 0, through = null, entered = null, lastHitT = -1;
  const rec = () => { const p = body.translation(), q = body.rotation(); frames.push(new Float32Array([p.x, p.y, p.z, q.x, q.y, q.z, q.w])); };
  rec();
  const N = Math.round(dur / DT);
  while (step < N) {
    const v0 = body.linvel(), w0 = body.angvel();
    world.step(queue);
    step++; t = step * DT;
    queue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const other = handles.has(h1) ? h2 : handles.has(h2) ? h1 : null;
      if (other === null) return;
      const sp = Math.hypot(v0.x, v0.y, v0.z) + 0.05 * Math.hypot(w0.x, w0.y, w0.z);
      if (t - lastHitT > 0.03 && sp > 0.08) { events.push({ type: other === tray.handle ? 'tray' : 'contact', t, speed: +sp.toFixed(3) }); lastHitT = t; }
    });
    const p = body.translation();
    if (entered === null && p.y + PIECE_H / 2 < -0.004) { entered = t; events.push({ type: 'enter', t }); }
    if (through === null && p.y + PIECE_H / 2 < -PLATE.T - 0.002) { through = t; events.push({ type: 'through', t, speed: +Math.abs(body.linvel().y).toFixed(3) }); }
    if (step % REC === 0) rec();
  }
  const fp = body.translation();
  world.free(); queue.free();
  return { id: st.id, frames, events, through, entered, final: [fp.x, fp.y, fp.z], hole, outline, parts: { tris: parts.tris, P: parts.P }, colliders: made };
}

export async function simulateAll() {
  const out = [];
  for (const st of STATIONS) out.push(await simulateStation(st));
  return out;
}

export function sample(run, s) {
  const x = Math.max(0, Math.min(run.frames.length - 1.001, s * HZ));
  const i = Math.floor(x), f = x - i, a = run.frames[i], b = run.frames[i + 1];
  const o = new Float32Array(7);
  for (let j = 0; j < 3; j++) o[j] = a[j] + (b[j] - a[j]) * f;
  let dot = 0; for (let j = 3; j < 7; j++) dot += a[j] * b[j];
  const sg = dot < 0 ? -1 : 1; let n = 0;
  for (let j = 3; j < 7; j++) { o[j] = a[j] + (sg * b[j] - a[j]) * f; n += o[j] ** 2; }
  n = Math.sqrt(n); for (let j = 3; j < 7; j++) o[j] /= n;
  return o;
}
