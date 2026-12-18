// Domino amplification (Whitehead 1983): a falling domino can topple the next
// one even when it is 1.5x larger in every dimension. 14 wooden dominoes with
// real domino proportions, 5 cm -> 9.7 m, simulated with Rapier once and stored.
import RAPIER from '@dimforge/rapier3d-compat';

export const COUNT = 14, H0 = 0.05, K = 1.5;
export const RATIO = { w: 0.5, t: 0.10 };   // width and thickness relative to height (slim domino)
export const GAP = 0.55;                      // face-to-face gap, relative to the falling domino's height
export const DENSITY = 700;                   // wood, kg/m^3
const DT = 1 / 2000, REC = 4;
export const HZ = 1 / (DT * REC);

export function layout(gap = GAP, count = COUNT, h0 = H0, k = K) {
  const d = [];
  let x = 0;
  for (let i = 0; i < count; i++) {
    const h = h0 * Math.pow(k, i), w = h * RATIO.w, t = h * (layout.tRatio ?? RATIO.t);
    if (i > 0) x += d[i - 1].t / 2 + gap * d[i - 1].h + t / 2;
    d.push({ i, h, w, t, x, mass: DENSITY * h * w * t });
  }
  return d;
}

export async function simulate(opt = {}) {
  const gap = opt.gap ?? GAP, N = opt.count ?? COUNT, fr = opt.friction ?? 0.25, maxT = opt.maxT ?? 40;
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 10;
  const queue = new R.EventQueue(true);
  if (opt.lengthUnit) world.integrationParameters.lengthUnit = opt.lengthUnit;
  const fb = world.createRigidBody(R.RigidBodyDesc.fixed());
  const floorCol = world.createCollider(R.ColliderDesc.cuboid(200, 0.5, 50).setTranslation(60, -0.5, 0).setFriction(0.6).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), fb);
  const doms = layout(gap, N, opt.h0 ?? H0, opt.k ?? K);
  const bodies = doms.map((d) => {
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(d.x, d.h / 2, 0).setCanSleep(false));
    world.createCollider(R.ColliderDesc.cuboid(d.t / 2, d.h / 2, d.w / 2).setDensity(DENSITY).setFriction(fr).setRestitution(0.05)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b);
    return b;
  });
  // a slim kinematic pusher rod (like a fingertip) gently pushes domino #1 near its top
  const d0 = doms[0];
  const pusher = world.createRigidBody(R.RigidBodyDesc.kinematicVelocityBased().setTranslation(d0.x - d0.t / 2 - 0.012, d0.h * 0.9, 0)
    .setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }));
  world.createCollider(R.ColliderDesc.capsule(0.03, 0.004).setFriction(0.3), pusher);
  const marble = pusher; // kept as body 0 in the recording
  const handleOf = new Map();
  bodies.forEach((b, i) => handleOf.set(b.collider(0).handle, i));
  const marbleH = pusher.collider(0).handle;
  const all = [marble, ...bodies];
  const frames = [], events = [];
  const hitDone = new Set();
  const fallen = new Array(N).fill(null), groundT = new Array(N).fill(null), tipStart = new Array(N).fill(null);
  const record = () => {
    const a = new Float32Array(all.length * 7);
    all.forEach((b, i) => { const p = b.translation(), q = b.rotation(); a.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], i * 7); });
    frames.push(a);
  };
  record();
  let t = 0, step = 0;
  const MAXT = maxT;
  let slam = false;
  while (t < MAXT) {
    // pusher: forward 0.25 m/s for 0.12 s, then back
    pusher.setLinvel({ x: t < 0.12 ? 0.25 : t < 0.3 ? -0.2 : 0, y: 0, z: 0 }, true);
    const vPrev = all.map((b) => b.linvel());
    const wPrev = all.map((b) => b.angvel());
    world.step(queue);
    step++; t = step * DT;
    queue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const a = h1 === marbleH ? -1 : handleOf.get(h1), b = h2 === marbleH ? -1 : handleOf.get(h2);
      if (a !== undefined && b !== undefined && a !== -1 && b !== -1) {
        const lo = Math.min(a, b), hi = Math.max(a, b);
        const key = `${lo}-${hi}`;
        if (hi === lo + 1 && !hitDone.has(key)) {
          hitDone.add(key);
          const v = Math.abs(wPrev[lo + 1].z) * doms[lo].h; // tip speed of the striker
          events.push({ type: 'strike', t, from: lo, to: hi, speed: +v.toFixed(3), mass: doms[lo].mass });
        }
      }
      const other = h1 === floorCol.handle ? b : h2 === floorCol.handle ? a : undefined;
      if (other !== undefined && other >= 0) {
        // floor contact of a domino's top edge (after it toppled)
        const q = bodies[other].rotation();
        const tilt = 2 * Math.asin(Math.min(1, Math.abs(q.z)));
        if (tilt > 0.9 && groundT[other] === null) { groundT[other] = t; events.push({ type: 'land', t, i: other, speed: +(Math.abs(wPrev[other + 1].z) * doms[other].h).toFixed(2), mass: doms[other].mass, h: doms[other].h }); }
      }
    });
    bodies.forEach((b, i) => { const q = b.rotation(); const tilt = 2 * Math.asin(Math.min(1, Math.abs(q.z))); if (tipStart[i] === null && tilt > 0.02) { tipStart[i] = t; events.push({ type: 'tip', t, i }); } if (fallen[i] === null && tilt > 1.2) fallen[i] = t; });
    // the giant's top meets the floor
    { const q = bodies[N - 1].rotation(); const tilt = 2 * Math.asin(Math.min(1, Math.abs(q.z)));
      if (!slam && tilt > 1.45) { slam = true; const w = bodies[N - 1].angvel(); events.push({ type: 'slam', t, speed: +(Math.abs(w.z) * doms[N - 1].h).toFixed(2), mass: doms[N - 1].mass, h: doms[N - 1].h }); } }
    if (step % REC === 0) record();
    if (fallen[N - 1] !== null && t > fallen[N - 1] + 2.5) break;
  }
  world.free(); queue.free();
  return { doms, frames, events, tipStart, fallen, groundT, nBodies: all.length, duration: t };
}

export function sample(sim, s) {
  const x = Math.max(0, Math.min(sim.frames.length - 1.001, s * HZ));
  const i = Math.floor(x), f = x - i, a = sim.frames[i], b = sim.frames[i + 1];
  const out = new Float32Array(a.length);
  for (let k = 0; k < sim.nBodies; k++) {
    const o = k * 7;
    for (let j = 0; j < 3; j++) out[o + j] = a[o + j] + (b[o + j] - a[o + j]) * f;
    let dot = 0; for (let j = 3; j < 7; j++) dot += a[o + j] * b[o + j];
    const sg = dot < 0 ? -1 : 1; let n = 0;
    for (let j = 3; j < 7; j++) { out[o + j] = a[o + j] + (sg * b[o + j] - a[o + j]) * f; n += out[o + j] ** 2; }
    n = Math.sqrt(n); for (let j = 3; j < 7; j++) out[o + j] /= n;
  }
  return out;
}
