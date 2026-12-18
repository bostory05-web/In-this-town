// Pendulum wave: 15 pendulums on Rapier revolute joints. Pendulum i must make
// exactly (16 + i) swings in CYCLE = 20 s, so all of them realign every 20 s
// (a seamless loop). Lengths are solved for a rigid-sphere (compound) pendulum
// at finite amplitude, then calibrated against the simulation itself.
import RAPIER from '@dimforge/rapier3d-compat';

export const N = 15, CYCLE = 20, BASE = 16;
export const AMP = 13 * Math.PI / 180;     // release angle
export const BOB_R = 0.017, SPACING = 0.046, BAR_Y = 0.62;
export const G = 9.81;
const DT = 1 / 2000, REC = 4;
export const HZ = 1 / (DT * REC);

// period of a compound pendulum (sphere radius r on a massless rod of length L) at amplitude a
export function period(L, a = AMP) {
  const k = 1 + a * a / 16 + (11 * a ** 4) / 3072;
  return 2 * Math.PI * Math.sqrt((L * L + 0.4 * BOB_R * BOB_R) / (G * L)) * k;
}
export function solveLength(T) {
  let lo = 0.02, hi = 2;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (period(m) < T) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const targetT = (i) => CYCLE / (BASE + i);

export async function simulate(lengths, dur = CYCLE + 3) {
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -G, z: 0 });
  world.timestep = DT;
  world.numSolverIterations = 8;
  world.integrationParameters.numInternalPgsIterations = 4;
  const bar = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, BAR_Y, 0));
  const bobs = lengths.map((L, i) => {
    const x = (i - (N - 1) / 2) * SPACING;
    // released from rest at +AMP (swinging in the y-z plane)
    const px = x, py = BAR_Y - L * Math.cos(AMP), pz = L * Math.sin(AMP);
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(px, py, pz)
      .setRotation({ x: Math.sin(AMP / 2), y: 0, z: 0, w: Math.cos(AMP / 2) }).setCanSleep(false).setLinearDamping(0).setAngularDamping(0));
    const c = world.createCollider(R.ColliderDesc.ball(BOB_R).setDensity(7800), b);
    c.setCollisionGroups(0x00010000 | (1 << (i % 16)) * 0); // no collisions between bobs
    const jp = R.JointData.revolute({ x, y: 0, z: 0 }, { x: 0, y: L, z: 0 }, { x: 1, y: 0, z: 0 });
    world.createImpulseJoint(jp, bar, b, true);
    return b;
  });
  const frames = [];
  const angle = (b) => { const p = b.translation(); return Math.atan2(p.z, BAR_Y - p.y); };
  const rec = () => frames.push(Float32Array.from(bobs.map(angle)));
  rec();
  const steps = Math.round(dur / DT);
  for (let s = 1; s <= steps; s++) { world.step(); if (s % REC === 0) rec(); }
  world.free();
  return frames;
}

// measure each pendulum's mean period from upward zero crossings
export function measure(frames) {
  const out = [];
  for (let i = 0; i < N; i++) {
    const cross = [];
    for (let k = 1; k < frames.length; k++) { const a = frames[k - 1][i], b = frames[k][i]; if (a < 0 && b >= 0) cross.push((k - 1 + a / (a - b)) / HZ); }
    out.push((cross[cross.length - 1] - cross[0]) / (cross.length - 1));
  }
  return out;
}
