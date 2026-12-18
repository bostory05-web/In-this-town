// Every hit, the hammer gets 2× heavier. Rapier simulation of the debris.
// The hammer always strikes at 7 m/s, so its energy E = ½·m·v² doubles every hit
// (24.5 J for 1 kg … 25 kJ for 1,024 kg). A target breaks when E exceeds its
// fracture energy; it then splits into Voronoi shards (convex hulls) that fly
// with part of the impact energy. Writes build/sim.bin + build/meta.json.
import RAPIER from '@dimforge/rapier3d-compat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const V_HIT = 7;
export const BENCH_Y = 0.85;
// fracture energies are order-of-magnitude values for each object
export const TARGETS = [
  { name: 'NAIL', kind: 'nail', size: [0.012, 0.16, 0.012], mass: 0.02, breakE: Infinity, drive: true },
  { name: 'WALNUT', kind: 'sphere', r: 0.025, mass: 0.012, breakE: 5, color: '#8b5a2b', pieces: 7 },
  { name: 'GLASS BOTTLE', kind: 'bottle', r: 0.04, h: 0.25, mass: 0.4, breakE: 12, color: '#3f8f5a', pieces: 16, glass: true },
  { name: 'BRICK', kind: 'box', size: [0.22, 0.07, 0.1], mass: 2.5, breakE: 120, color: '#b5532f', pieces: 10 },
  { name: 'PHONE', kind: 'box', size: [0.075, 0.009, 0.155], mass: 0.2, breakE: 30, color: '#16181d', pieces: 12, phone: true },
  { name: 'BOWLING BALL', kind: 'sphere', r: 0.108, mass: 7, breakE: 600, color: '#5b2a86', pieces: 12 },
  { name: 'CONCRETE BLOCK', kind: 'box', size: [0.4, 0.2, 0.2], mass: 18, breakE: 1200, color: '#9a9a96', pieces: 14 },
  { name: 'STEEL ANVIL', kind: 'anvil', size: [0.45, 0.3, 0.18], mass: 80, breakE: Infinity, survive: true },
  { name: 'STEEL ANVIL', kind: 'anvil', size: [0.45, 0.3, 0.18], mass: 80, breakE: Infinity, benchBreak: 4000 },
  { name: 'STEEL ANVIL', kind: 'anvil', size: [0.45, 0.3, 0.18], mass: 80, breakE: Infinity, floorCrack: 10000 },
  { name: 'STEEL ANVIL', kind: 'anvil', size: [0.45, 0.3, 0.18], mass: 80, breakE: Infinity, floorBreak: 20000 },
];
export const HITS = TARGETS.map((tg, k) => ({ k, mass: 2 ** k, E: 0.5 * 2 ** k * V_HIT * V_HIT }));
// hit times (simulation seconds): brisk at first, more room for the big ones
export const HIT_T = []; { let t = 1.0; for (let k = 0; k < TARGETS.length; k++) { HIT_T.push(+t.toFixed(3)); t += k < 3 ? 1.15 : k < 7 ? 1.35 : 1.7; } }
export const DUR = HIT_T[HIT_T.length - 1] + 2.4;
const DT = 1 / 600, REC_HZ = 120, MAXB = 520;

let seed = 4242; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---- solids as point clouds -> Voronoi convex pieces ----
function samples(tg) {
  const pts = [];
  if (tg.kind === 'sphere') { const r = tg.r, s = r / 4; for (let x = -r; x <= r; x += s) for (let y = -r; y <= r; y += s) for (let z = -r; z <= r; z += s) if (x * x + y * y + z * z <= r * r) pts.push([x, y, z]); for (let i = 0; i < 300; i++) { const yy = 1 - 2 * (i + 0.5) / 300, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996; pts.push([Math.cos(a) * rr * r, yy * r, Math.sin(a) * rr * r]); } }
  else if (tg.kind === 'bottle') { const r = tg.r, h = tg.h; for (let y = -h / 2; y <= h / 2; y += h / 14) { const rr = y < h * 0.15 ? r : r * (0.35 + 0.65 * Math.max(0, 1 - (y - h * 0.15) / (h * 0.25))); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; pts.push([Math.cos(a) * rr, y, Math.sin(a) * rr]); pts.push([Math.cos(a) * rr * 0.85, y, Math.sin(a) * rr * 0.85]); } } }
  else { const [a, b, c] = tg.size; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) for (let k = 0; k <= 6; k++) pts.push([(i / 8 - 0.5) * a, (j / 5 - 0.5) * b, (k / 6 - 0.5) * c]); }
  return pts;
}
function voronoi(pts, n) {
  const seeds = Array.from({ length: n }, () => pts[Math.floor(rnd() * pts.length)]);
  const cells = seeds.map(() => []);
  for (const p of pts) { let bi = 0, bd = 1e9; seeds.forEach((s, i) => { const d = (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2 + (s[2] - p[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); cells[bi].push(p); }
  return cells.filter((c) => c.length >= 6).map((c) => { const cx = c.reduce((a, p) => a + p[0], 0) / c.length, cy = c.reduce((a, p) => a + p[1], 0) / c.length, cz = c.reduce((a, p) => a + p[2], 0) / c.length; return { center: [cx, cy, cz], pts: c.map((p) => [p[0] - cx, p[1] - cy, p[2] - cz]) }; });
}

await RAPIER.init();
const R = RAPIER;
const world = new R.World({ x: 0, y: -9.81, z: 0 });
world.timestep = DT;
const fixedB = world.createRigidBody(R.RigidBodyDesc.fixed());
world.createCollider(R.ColliderDesc.cuboid(20, 0.05, 20).setTranslation(0, -0.75, 0).setFriction(0.8), fixedB); // sub-floor (pit bottom)
// floor tiles (0.5 m) — fixed until the final hit
const tiles = [];
for (let i = -6; i < 6; i++) for (let j = -6; j < 6; j++) {
  const x = (i + 0.5) * 0.5, z = (j + 0.5) * 0.5;
  const c = world.createCollider(R.ColliderDesc.cuboid(0.25, 0.04, 0.25).setTranslation(x, -0.04, z).setFriction(0.7), fixedB);
  tiles.push({ x, z, c, alive: true });
}
// workbench (fixed until it breaks)
const benchCols = [];
benchCols.push(world.createCollider(R.ColliderDesc.cuboid(0.65, 0.03, 0.38).setTranslation(0, BENCH_Y - 0.03, 0).setFriction(0.7), fixedB));
for (const [x, z] of [[-0.58, -0.32], [0.58, -0.32], [-0.58, 0.32], [0.58, 0.32]]) benchCols.push(world.createCollider(R.ColliderDesc.cuboid(0.04, (BENCH_Y - 0.06) / 2, 0.04).setTranslation(x, (BENCH_Y - 0.06) / 2, z), fixedB));

const slots = []; // {kind, key, hull?, size?, born, died}
const bodies = []; // rapier bodies by slot
function addSlot(info, body) { const id = slots.length; slots.push({ ...info, born: tNow, died: null }); bodies.push(body); return id; }
let tNow = 0;

// hammer head as a kinematic body (so debris collides with it)
const hammer = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(-3, 3, 0));
let hammerCol = null;

// target placement: dropped gently onto the current surface
let current = null; // {slot, body, tg}
function surfaceY(k) { return TARGETS[k].benchBreak || TARGETS[k].survive || k < 8 ? BENCH_Y : 0; }
function placeTarget(k) {
  const tg = TARGETS[k];
  if (k >= 8 && current && current.tg.kind === 'anvil') return; // the anvil stays in play
  const h = tg.kind === 'sphere' ? tg.r * 2 : tg.kind === 'bottle' ? tg.h : tg.size[1];
  const y = surfaceY(k) + h / 2 + 0.03;
  const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, y, 0).setCanSleep(true));
  let cd;
  if (tg.kind === 'sphere') cd = R.ColliderDesc.ball(tg.r);
  else if (tg.kind === 'bottle') cd = R.ColliderDesc.cylinder(tg.h / 2, tg.r);
  else if (tg.kind === 'nail') cd = R.ColliderDesc.cuboid(0.03, 0.002, 0.03).setTranslation(0, tg.size[1] / 2, 0); // the nail is driven, not simulated
  else cd = R.ColliderDesc.cuboid(tg.size[0] / 2, tg.size[1] / 2, tg.size[2] / 2);
  world.createCollider(cd.setMass(tg.mass).setFriction(0.6).setRestitution(0.1), b);
  if (tg.kind === 'nail') b.setBodyType(R.RigidBodyType.Fixed, true);
  const slot = addSlot({ kind: 'target', key: k, name: tg.name, h }, b);
  current = { slot, body: b, tg, k, h };
}

// hammer pose for time t (prescribed swing). Returns {x,y,z, angle, a(half-width of head), headH, L}
export function headSize(k) { const a = Math.cbrt((2 ** k) / 7850 / 2); return { a, len: 2 * a }; }
const poses = [];
function hammerPose(t) {
  // find the hit we are approaching
  let k = HIT_T.findIndex((T) => t < T + 0.55); if (k < 0) k = HIT_T.length - 1;
  const T = HIT_T[k], { a, len } = headSize(k), L = 0.55 + 3.2 * a;
  const tg = TARGETS[k];
  const topY = (k >= 9 ? 0 : BENCH_Y) + (tg.kind === 'anvil' ? 0.3 : tg.kind === 'sphere' ? tg.r * 2 : tg.kind === 'bottle' ? tg.h : tg.kind === 'nail' ? 0.16 : tg.size[1]);
  const yImp = topY + len / 2;           // head centre at impact
  const theta0 = 1.75, swing = (2 * theta0 * L) / V_HIT; // uniform angular accel -> impact speed V_HIT
  let theta;
  if (t < T - swing - 0.25) theta = theta0;                                   // raised, waiting
  else if (t < T - swing) theta = theta0;
  else if (t <= T) { const u = (t - (T - swing)) / swing; theta = theta0 * (1 - u * u); }
  else { // after impact: rest on the result briefly, then lift
    const after = t - T;
    const rebound = tg.survive ? 0.35 * Math.sin(Math.min(1, after / 0.25) * Math.PI) : 0;
    theta = after < 0.3 ? rebound : rebound + theta0 * Math.min(1, ((after - 0.3) / 0.25) ** 2);
  }
  const px = -L, py = yImp;
  return { k, x: px + Math.cos(theta) * L, y: py + Math.sin(theta) * L, angle: theta, a, len, L, pivot: [px, py] };
}

// ---- run ----
const frames = [], events = [];
const recEvery = Math.round(1 / (REC_HZ * DT));
let nextHit = 0;
placeTarget(0);
const steps = Math.round(DUR / DT);
for (let s = 0; s <= steps; s++) {
  tNow = s * DT;
  // place the next target shortly after each hit
  if (nextHit > 0 && nextHit < TARGETS.length && !TARGETS[nextHit].placed && tNow > HIT_T[nextHit - 1] + 0.5) { TARGETS[nextHit].placed = true; placeTarget(nextHit); }
  // hammer kinematics (+ resize collider per hit)
  const hp = hammerPose(tNow);
  if (!hammerCol || hammerCol.k !== hp.k) {
    if (hammerCol) world.removeCollider(hammerCol.c, true);
    hammerCol = { k: hp.k, c: world.createCollider(R.ColliderDesc.cuboid(hp.a, hp.len / 2, hp.a).setFriction(0.5), hammer) };
  }
  hammer.setNextKinematicTranslation({ x: hp.x, y: hp.y, z: 0 });
  hammer.setNextKinematicRotation({ x: 0, y: 0, z: Math.sin(hp.angle / 2), w: Math.cos(hp.angle / 2) });
  // impact
  if (nextHit < TARGETS.length && tNow >= HIT_T[nextHit]) {
    const k = nextHit, tg = TARGETS[k], E = HITS[k].E;
    const ev = { type: 'hit', t: HIT_T[k], k, mass: HITS[k].mass, E, target: tg.name, result: 'survived' };
    if (tg.drive) { ev.result = 'driven'; }
    else if (E > tg.breakE) {
      ev.result = 'broken';
      const p = current.body.translation();
      world.removeRigidBody(current.body); slots[current.slot].died = tNow;
      const share = Math.min(0.35 * E, 80 * (tg.mass + 1)); // energy given to fragments
      for (const pc of voronoi(samples(tg), tg.pieces)) {
        const cd = R.ColliderDesc.convexHull(new Float32Array(pc.pts.flat())); if (!cd) continue;
        const dir = [pc.center[0] + (rnd() - 0.5) * 0.02, Math.abs(pc.center[1]) * 0.3 + 0.01, pc.center[2] + (rnd() - 0.5) * 0.02];
        const dl = Math.hypot(...dir) || 1, sp = Math.min(9, Math.sqrt((2 * share) / tg.mass) * (0.4 + rnd() * 0.8));
        const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x + pc.center[0], p.y + pc.center[1], p.z + pc.center[2])
          .setLinvel((dir[0] / dl) * sp, (dir[1] / dl) * sp * 0.6 + 0.5, (dir[2] / dl) * sp).setAngvel({ x: (rnd() - 0.5) * 25, y: (rnd() - 0.5) * 25, z: (rnd() - 0.5) * 25 }));
        world.createCollider(cd.setDensity(tg.glass ? 2500 : 1500).setFriction(0.6).setRestitution(0.2), b);
        addSlot({ kind: 'shard', key: k, hull: pc.pts }, b);
      }
    } else if (tg.benchBreak && E > tg.benchBreak) {
      ev.result = 'bench';
      for (const c of benchCols) world.removeCollider(c, true);
      // bench top splits in two, legs kick out
      for (const [cx, w] of [[-0.33, 0.62], [0.33, 0.62]]) {
        const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(cx, BENCH_Y - 0.03, 0).setLinvel(cx * 4, -1, 0).setAngvel({ x: 0, y: 0, z: -cx * 8 }));
        world.createCollider(R.ColliderDesc.cuboid(w / 2, 0.03, 0.38).setDensity(700), b); addSlot({ kind: 'benchtop', size: [w, 0.06, 0.76] }, b);
      }
      for (const [x, z] of [[-0.58, -0.32], [0.58, -0.32], [-0.58, 0.32], [0.58, 0.32]]) {
        const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, (BENCH_Y - 0.06) / 2, z).setLinvel(x * 3, 0.5, z * 3).setAngvel({ x: z * 6, y: 0, z: -x * 6 }));
        world.createCollider(R.ColliderDesc.cuboid(0.04, (BENCH_Y - 0.06) / 2, 0.04).setDensity(700), b); addSlot({ kind: 'leg', size: [0.08, BENCH_Y - 0.06, 0.08] }, b);
      }
      current.body.wakeUp(); current.body.setLinvel({ x: 0, y: -3, z: 0 }, true);
    } else if (tg.floorCrack && E > tg.floorCrack) { ev.result = 'floorcrack'; current.body.applyImpulse({ x: 0, y: -60, z: 0 }, true); }
    else if (tg.floorBreak && E > tg.floorBreak) {
      ev.result = 'floorbreak';
      for (const tl of tiles) {
        const d = Math.hypot(tl.x, tl.z); if (d > 0.9) continue;
        world.removeCollider(tl.c, true); tl.alive = false;
        for (const pc of voronoi(samples({ kind: 'box', size: [0.5, 0.08, 0.5] }), 4)) {
          const cd = R.ColliderDesc.convexHull(new Float32Array(pc.pts.flat())); if (!cd) continue;
          const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(tl.x + pc.center[0], -0.04 + pc.center[1], tl.z + pc.center[2])
            .setLinvel(tl.x * 3 + (rnd() - 0.5), 2 + rnd() * 4 * (1 - d), tl.z * 3 + (rnd() - 0.5)).setAngvel({ x: (rnd() - 0.5) * 12, y: (rnd() - 0.5) * 12, z: (rnd() - 0.5) * 12 }));
          world.createCollider(cd.setDensity(2300).setFriction(0.7), b); addSlot({ kind: 'tile', hull: pc.pts, tile: [tl.x, tl.z] }, b);
        }
      }
      current.body.wakeUp(); current.body.setLinvel({ x: 0, y: -4, z: 0 }, true);
      ev.tilesBroken = tiles.filter((t) => !t.alive).map((t) => [t.x, t.z]);
    } else if (tg.survive) { current.body.wakeUp(); }
    events.push(ev);
    nextHit++;
  }
  world.step();
  if (s % recEvery === 0) {
    const a = new Float32Array(MAXB * 8 + 8);
    slots.forEach((sl, i) => { if (sl.died !== null) return; const b = bodies[i], p = b.translation(), q = b.rotation(); a.set([1, p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 8); });
    a.set([hp.x, hp.y, 0, hp.angle, hp.a, hp.len, hp.pivot[0], hp.pivot[1]], MAXB * 8);
    frames.push(a);
  }
}
if (slots.length > MAXB) throw new Error('too many bodies ' + slots.length);
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
const out = Buffer.alloc(frames.length * (MAXB * 8 + 8) * 4);
frames.forEach((a, k) => Buffer.from(a.buffer).copy(out, k * (MAXB * 8 + 8) * 4));
fs.writeFileSync(path.join(ROOT, 'build/sim.bin'), out);
fs.writeFileSync(path.join(ROOT, 'build/meta.json'), JSON.stringify({ REC_HZ, MAXB, frames: frames.length, DUR, HIT_T, HITS, TARGETS: TARGETS.map((t) => ({ ...t, breakE: Number.isFinite(t.breakE) ? t.breakE : null })), slots, events }));
console.log('bodies', slots.length, 'frames', frames.length);
for (const e of events) console.log(e.t.toFixed(2), `#${e.k + 1}`, e.target.padEnd(15), `${e.mass} kg`.padEnd(8), `${Math.round(e.E)} J`.padEnd(9), e.result);
