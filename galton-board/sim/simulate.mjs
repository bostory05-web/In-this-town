// Galton board in Rapier: 1,800 beads between two glass panes (two bead layers),
// 12 rows of pegs, 13 bins. Records every bead position at 30 Hz + per-frame
// contact counts for the sound. Writes build/sim.bin + build/meta.json.
import RAPIER from '@dimforge/rapier3d-compat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const B = {
  r: 0.0035, n: +(process.env.GB_N || 1800), rows: 12, dx: 0.032, dy: 0.027, pegR: 0.004,
  gapZ: 0.0145,            // inner thickness between the glass panes (~2 bead diameters)
  binTop: 0.30, pegTop: 0.66, nozzleY: 0.695, rate: +(process.env.GB_RATE || 140), // beads per second
};
B.bins = B.rows + 1;
B.width = B.bins * B.dx;
const DT = 1 / 900, REC_HZ = 30, DUR = +(process.env.GB_DUR || 18);

await RAPIER.init();
const R = RAPIER;
const world = new R.World({ x: 0, y: -9.81, z: 0 });
world.timestep = DT;
world.numSolverIterations = 6;
const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
const pegHandles = new Set(), floorHandles = new Set();
const box = (hx, hy, hz, x, y, z, rotZ = 0, set = null) => {
  const c = world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: 0, y: 0, z: Math.sin(rotZ / 2), w: Math.cos(rotZ / 2) }).setFriction(0.3).setRestitution(0.1), fixed);
  if (set) set.add(c.handle);
  return c;
};
const half = B.width / 2, T = B.gapZ / 2;
// glass panes (front/back), side walls, floor
box(half + 0.02, 0.5, 0.004, 0, 0.45, -(T + 0.004));
box(half + 0.02, 0.5, 0.004, 0, 0.45, T + 0.004);
box(0.004, 0.5, T, -half - 0.004, 0.45, 0); box(0.004, 0.5, T, half + 0.004, 0.45, 0);
box(half + 0.02, 0.01, T, 0, -0.01, 0, 0, floorHandles);
// bin dividers
for (let k = 1; k < B.bins; k++) box(0.0012, B.binTop / 2, T, -half + k * B.dx, B.binTop / 2, 0, 0, floorHandles);
// pegs: full-width staggered rows (cylinders along z), like a real Galton board
const pegs = [];
for (let row = 0; row < B.rows; row++) {
  const y = B.pegTop - row * B.dy;
  const off = row % 2 === 0 ? 0 : 0.5;           // alternate rows shift by half a column
  for (let k = -1; k <= B.bins; k++) {
    const x = -half + (k + 0.5 + off) * B.dx - B.dx / 2 + B.dx / 2;
    const xx = row % 2 === 0 ? -half + (k + 0.5) * B.dx : -half + k * B.dx;
    if (xx < -half - 1e-6 || xx > half + 1e-6) continue; // pegs exactly at the walls act as half-pegs
    const c = world.createCollider(R.ColliderDesc.cylinder(T, B.pegR).setTranslation(xx, y, 0).setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }).setFriction(0.2).setRestitution(0.12).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), fixed);
    pegHandles.add(c.handle); pegs.push([xx, y]);
  }
}
// funnel (hopper) above the first peg row
const fy = B.nozzleY - 0.02;
box(0.07, 0.003, T, -0.072, fy + 0.03, 0, -0.55); box(0.07, 0.003, T, 0.072, fy + 0.03, 0, 0.55);

// beads spawn at the nozzle at a steady rate
let seed = 77; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const beads = [];
const recBuf = [];
const counts = [];
let pegHits = 0, landHits = 0;
const beadHandles = new Map();
const steps = Math.round(DUR / DT), recEvery = Math.round(1 / (REC_HZ * DT));
let spawned = 0;
const q = new R.EventQueue(true);
const t0 = Date.now();
for (let s = 0; s <= steps; s++) {
  const t = s * DT;
  while (spawned < B.n && spawned < t * B.rate) {
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((rnd() - 0.5) * 0.004, B.nozzleY, (rnd() - 0.5) * (B.gapZ - 2 * B.r) * 0.9).setLinvel(0, -0.1, 0).setLinearDamping(+(process.env.GB_DAMP || 6.5)).setCanSleep(true));
    const c = world.createCollider(R.ColliderDesc.ball(B.r).setDensity(2500).setFriction(0.2).setRestitution(0.1).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b);
    beadHandles.set(c.handle, spawned);
    beads.push(b); spawned++;
  }
  if (s > 0) {
    world.step(q);
    q.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      if (pegHandles.has(h1) || pegHandles.has(h2)) pegHits++;
      else if (floorHandles.has(h1) || floorHandles.has(h2) || (beadHandles.has(h1) && beadHandles.has(h2))) landHits++;
    });
  }
  if (s % recEvery === 0) {
    const a = new Float32Array(B.n * 3).fill(NaN);
    beads.forEach((b, i) => { const p = b.translation(); a[i * 3] = p.x; a[i * 3 + 1] = p.y; a[i * 3 + 2] = p.z; });
    recBuf.push(a);
    counts.push([pegHits, landHits]); pegHits = 0; landHits = 0;
    if (recBuf.length % 30 === 0) console.error(`t=${t.toFixed(1)}s spawned ${spawned} wall ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
}
// bin counts at the end
const hist = new Array(B.bins).fill(0);
const last = recBuf[recBuf.length - 1];
for (let i = 0; i < B.n; i++) { const x = last[i * 3], y = last[i * 3 + 1]; if (y < B.binTop) { const k = Math.floor((x + half) / B.dx); if (k >= 0 && k < B.bins) hist[k]++; } }
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
const out = Buffer.alloc(recBuf.length * B.n * 12);
recBuf.forEach((a, k) => Buffer.from(a.buffer).copy(out, k * B.n * 12));
if (!process.env.GB_TEST) fs.writeFileSync(path.join(ROOT, 'build/sim.bin'), out);
if (!process.env.GB_TEST) fs.writeFileSync(path.join(ROOT, 'build/meta.json'), JSON.stringify({ B, REC_HZ, frames: recBuf.length, pegs, counts, hist }));
console.log('bins:', hist.join(' '), ' total in bins', hist.reduce((a, b) => a + b, 0));
