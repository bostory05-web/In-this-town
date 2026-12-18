// Planet drop: one Rapier world per lane (real surface gravity), identical ball,
// identical 5 m drop inside an evacuated glass tube (no air drag). Brittle parts
// (glass ball, landing plate) shatter into Voronoi shards above an impact speed.
// Everything is simulated once and stored, so any frame can be sampled.
import RAPIER from '@dimforge/rapier3d-compat';
import { mulberry32 } from './util.js';

export const PLANETS = [
  { name: 'MOON', g: 1.62, color: '#b9bcc2' },
  { name: 'MARS', g: 3.71, color: '#e0673a' },
  { name: 'EARTH', g: 9.81, color: '#3d8bff' },
  { name: 'JUPITER', g: 24.79, color: '#d9a066' },
  { name: 'SUN', g: 274.0, color: '#ffb21f' },
];
export const LANE_DX = 1.05;
export const laneX = (i) => (i - 2) * LANE_DX;
export const PLATE_Y = 0.6;      // top of the landing plate
export const PLATE_R = 0.31, PLATE_T = 0.05;
export const BALL_R = 0.17;
export const DROP = 4.0;         // ball bottom above the plate at release
export const TUBE_R = 0.36, TUBE_H = 5.2;
export const ROUNDS = [
  { id: 'steel', mat: 'steel', density: 7850, e: 0.62, breakV: Infinity, dur: 3.3 },
  { id: 'glass', mat: 'glass', density: 2500, e: 0.55, breakV: 7.0, dur: 3.3 },
];
const PLATE_BREAK_V = 30;        // m/s impact speed the steel landing plate survives
const DT = 1 / 2400, REC = 4;    // physics step, record every 4th step (600 Hz)
export const HZ = 1 / (DT * REC);

// ---- Voronoi shards: sample a solid, assign samples to the nearest seed, hull each cell ----
export function voronoiShards(samples, seeds) {
  const cells = seeds.map(() => []);
  for (const p of samples) {
    let best = 0, bd = Infinity;
    seeds.forEach((s, i) => { const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2; if (d < bd) { bd = d; best = i; } });
    cells[best].push(p);
  }
  return cells.filter((c) => c.length >= 8).map((c) => {
    const cx = c.reduce((a, p) => a + p[0], 0) / c.length, cy = c.reduce((a, p) => a + p[1], 0) / c.length, cz = c.reduce((a, p) => a + p[2], 0) / c.length;
    return { center: [cx, cy, cz], pts: c.map((p) => [p[0] - cx, p[1] - cy, p[2] - cz]) };
  });
}
function sphereShards(r, k, rng) {
  const samples = [];
  const st = r / 5;
  for (let x = -r; x <= r; x += st) for (let y = -r; y <= r; y += st) for (let z = -r; z <= r; z += st) if (x * x + y * y + z * z <= r * r) samples.push([x, y, z]);
  for (let i = 0; i < 500; i++) { const yy = 1 - (2 * (i + 0.5)) / 500, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996; samples.push([Math.cos(a) * rr * r, yy * r, Math.sin(a) * rr * r]); }
  const seeds = Array.from({ length: k }, () => { let p; do p = [rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1]; while (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 > 1); return p.map((v) => v * r * 0.9); });
  return voronoiShards(samples, seeds);
}
function discShards(R, T, k, rng) {
  const samples = [];
  const st = R / 9;
  for (let x = -R; x <= R; x += st) for (let z = -R; z <= R; z += st) if (x * x + z * z <= R * R) for (const y of [-T / 2, 0, T / 2]) samples.push([x, y, z]);
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; for (const y of [-T / 2, T / 2]) samples.push([Math.cos(a) * R, y, Math.sin(a) * R]); }
  const seeds = Array.from({ length: k }, (_, i) => { const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * R * (i < 4 ? 0.35 : 0.95); return [Math.cos(a) * rr, 0, Math.sin(a) * rr]; });
  return voronoiShards(samples, seeds);
}

export async function simulateAll() {
  await RAPIER.init();
  const R = RAPIER;
  const runs = [];
  for (let ri = 0; ri < ROUNDS.length; ri++) {
    const lanes = [];
    for (let li = 0; li < PLANETS.length; li++) lanes.push(runLane(R, ROUNDS[ri], PLANETS[li], li, ri));
    runs.push(lanes);
  }
  return runs;
}

function runLane(R, round, planet, li, ri) {
  const rng = mulberry32(1000 + li * 31 + ri * 7);
  const world = new R.World({ x: 0, y: -planet.g, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 8;
  const queue = new R.EventQueue(true);
  const fixed = world.createRigidBody(R.RigidBodyDesc.fixed());
  // lane floor + evacuated glass tube wall (ring of thin boxes)
  const floorCol = world.createCollider(R.ColliderDesc.cuboid(0.6, 0.05, 0.6).setTranslation(0, -0.05, 0).setFriction(0.6), fixed);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    world.createCollider(R.ColliderDesc.cuboid(0.02, TUBE_H / 2, TUBE_R * Math.tan(Math.PI / 20) + 0.01)
      .setTranslation(Math.cos(a) * (TUBE_R + 0.02), TUBE_H / 2, Math.sin(a) * (TUBE_R + 0.02)).setRotation({ x: 0, y: Math.sin(-a / 2), z: 0, w: Math.cos(-a / 2) }).setFriction(0.3), fixed);
  }
  // landing plate (steel disc) on a stand
  let plateBody = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, PLATE_Y - PLATE_T / 2, 0));
  let plateCol = world.createCollider(R.ColliderDesc.cylinder(PLATE_T / 2, PLATE_R).setFriction(0.5).setRestitution(1).setRestitutionCombineRule(R.CoefficientCombineRule.Min)
    .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), plateBody);
  world.createCollider(R.ColliderDesc.cylinder((PLATE_Y - PLATE_T) / 2, 0.06).setTranslation(0, (PLATE_Y - PLATE_T) / 2, 0), fixed); // stand
  // ball
  const ballBody = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, PLATE_Y + DROP + BALL_R, 0).setCcdEnabled(true).setAngvel({ x: 0.8, y: 0.3, z: -0.5 }));
  const ballCol = world.createCollider(R.ColliderDesc.ball(BALL_R).setDensity(round.density).setFriction(0.4).setRestitution(round.e)
    .setRestitutionCombineRule(R.CoefficientCombineRule.Min).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), ballBody);

  // tracked bodies: 0 = ball, 1 = plate, then shards
  const tracks = [{ kind: 'ball', body: ballBody, born: 0, died: null }, { kind: 'plate', body: plateBody, born: 0, died: null }];
  const shardDefs = [];
  const events = [];
  const frames = [];
  let t = 0, step = 0, prevV = { x: 0, y: 0, z: 0 }, landed = null, ballAlive = true, plateAlive = true;

  const spawnShards = (defs, origin, quat, baseV, speed, kind, outward) => {
    for (const d of defs) {
      const pts = new Float32Array(d.pts.flat());
      const cd = R.ColliderDesc.convexHull(pts);
      if (!cd) continue;
      const off = d.center;
      const dir = Math.hypot(...off) > 1e-6 ? off.map((v) => v / Math.hypot(...off)) : [0, 1, 0];
      const k = outward * (0.6 + rng() * 0.8);
      const v = { x: baseV.x + dir[0] * k + (rng() - 0.5) * k * 0.4, y: baseV.y + Math.abs(dir[1]) * k * 0.6 + k * 0.25, z: baseV.z + dir[2] * k + (rng() - 0.5) * k * 0.4 };
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(origin.x + off[0], origin.y + off[1], origin.z + off[2])
        .setLinvel(v.x, v.y, v.z).setAngvel({ x: (rng() - 0.5) * 40, y: (rng() - 0.5) * 40, z: (rng() - 0.5) * 40 }).setCcdEnabled(true).setLinearDamping(0.0));
      world.createCollider(cd.setDensity(kind === 'glass' ? 2500 : 7850).setFriction(0.6).setRestitution(0.25), body);
      shardDefs.push({ kind, pts: d.pts, track: tracks.length });
      tracks.push({ kind, body, born: t, died: null, shard: shardDefs.length - 1 });
    }
  };

  const record = () => {
    const a = new Float32Array(tracks.length * 7);
    tracks.forEach((tr, i) => {
      if (tr.died !== null) return;
      const p = tr.body.translation(), q = tr.body.rotation();
      a.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7);
    });
    frames.push(a);
  };
  record();
  const N = Math.ceil(round.dur / DT);
  while (step < N) {
    if (ballAlive) prevV = ballBody.linvel();
    world.step(queue);
    step++; t = step * DT;
    const hits = [];
    queue.drainCollisionEvents((h1, h2, started) => { if (started && ballAlive && (h1 === ballCol.handle || h2 === ballCol.handle)) hits.push(h1 === ballCol.handle ? h2 : h1); });
    for (const other of hits) {
      if (!ballAlive) break;
      const speed = Math.hypot(prevV.x, prevV.y, prevV.z);
      if (speed < 0.4) continue;
      const onPlate = plateAlive && other === plateCol.handle;
      const p = ballBody.translation();
      events.push({ type: 'hit', t, speed: +speed.toFixed(2), on: onPlate ? 'plate' : other === floorCol.handle ? 'floor' : 'other', first: landed === null });
      if (landed === null) { landed = t; events.push({ type: 'land', t, speed: +speed.toFixed(2) }); }
      // the landing plate fails at extreme impact speed
      if (onPlate && speed > PLATE_BREAK_V) {
        const pp = plateBody.translation();
        world.removeRigidBody(plateBody); plateAlive = false; tracks[1].died = t;
        spawnShards(discShards(PLATE_R, PLATE_T, 14, rng), pp, null, { x: 0, y: -speed * 0.12, z: 0 }, speed * 0.05, 'plate', speed * 0.05);
        events.push({ type: 'plateBreak', t, speed: +speed.toFixed(2) });
        ballBody.setLinvel({ x: prevV.x, y: prevV.y * 0.6, z: prevV.z }, true); // punches through, losing some speed
      }
      // brittle ball shatters
      if (speed > round.breakV) {
        world.removeRigidBody(ballBody); ballAlive = false; tracks[0].died = t;
        const vOut = { x: 0, y: Math.min(0, prevV.y) * 0.15, z: 0 };
        spawnShards(sphereShards(BALL_R, 26, rng), p, null, vOut, speed, 'glass', Math.min(9, speed * 0.32));
        events.push({ type: 'shatter', t, speed: +speed.toFixed(2) });
      }
    }
    if (step % REC === 0) record();
  }
  world.free(); queue.free();
  const impactSpeed = Math.sqrt(2 * planet.g * DROP);
  return { frames, tracks: tracks.map((tr) => ({ kind: tr.kind, born: tr.born, died: tr.died, shard: tr.shard })), shardDefs, events, landed, impactSpeed, survived: round.breakV === Infinity || !events.some((e) => e.type === 'shatter') };
}

// pose of track k at time s (nearest-lower record, linear position blend)
export function pose(lane, k, s) {
  const x = Math.max(0, Math.min(lane.frames.length - 1.001, s * HZ));
  const i = Math.floor(x), f = x - i;
  const a = lane.frames[i], b = lane.frames[i + 1] || a;
  if (k * 7 >= a.length || a[k * 7 + 6] === 0 && a[k * 7 + 3] === 0 && a[k * 7 + 4] === 0 && a[k * 7 + 5] === 0) return null;
  const o = k * 7;
  const hasB = o < b.length && !(b[o + 6] === 0 && b[o + 3] === 0 && b[o + 4] === 0 && b[o + 5] === 0);
  const B = hasB ? b : a;
  return { p: [a[o] + (B[o] - a[o]) * f, a[o + 1] + (B[o + 1] - a[o + 1]) * f, a[o + 2] + (B[o + 2] - a[o + 2]) * f], q: [a[o + 3], a[o + 4], a[o + 5], a[o + 6]] };
}
