// Rapier simulation of the doubling ball. The whole experiment is simulated
// once at start-up with a fixed substep and every substep is stored, so any
// video frame (slow motion, cuts, the flash-forward hook, motion-blur
// sub-frames) can be sampled deterministically.
import RAPIER from '@dimforge/rapier3d-compat';
import { mulberry32 } from './util.js';

export const PT = 0.6;          // platform top (m)
export const PLAT = 12;         // platform width (m)
export const R0 = 0.15;         // starting radius (m)
export const LEVELS = 6;        // 2^6 = 64x
export const G = 9.81;
export const H = 1 / 600;       // physics substep (s)
const DENSITY = 300;            // kg/m^3 (constant -> mass scales with r^3)
const GROW_TIME = 0.14;         // seconds of simulation for each doubling
// apex height after bounce k, in multiples of the new radius (stylised "super-restitution")
const APEX = [0, 4.0, 3.3, 2.5, 2.0, 1.6, 1.3];

const easeOutBack = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

export function propLayout() {
  const rng = mulberry32(42);
  const props = [];
  const colors = ['#ff5a5f', '#ffb400', '#00c2a8', '#4f7cff', '#b66dff', '#ff7ac6'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.2;
    const r = 3.4 + rng() * 1.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const kind = i % 3 === 0 ? 'cone' : i % 3 === 1 ? 'crate' : 'crate2';
    const color = colors[i % colors.length];
    if (kind === 'cone') props.push({ kind, size: [0.22, 0.6], pos: [x, PT + 0.3, z], color: '#ff7a1a' });
    else if (kind === 'crate') props.push({ kind: 'crate', size: [0.5, 0.5, 0.5], pos: [x, PT + 0.25, z], rotY: rng() * 1.5, color });
    else {
      props.push({ kind: 'crate', size: [0.5, 0.5, 0.5], pos: [x, PT + 0.25, z], rotY: rng(), color });
      props.push({ kind: 'crate', size: [0.42, 0.42, 0.42], pos: [x, PT + 0.5 + 0.21, z], rotY: rng(), color: colors[(i + 2) % colors.length] });
    }
  }
  // a little ball pyramid
  for (const [dx, dz] of [[0, 0], [0.32, 0], [0.16, 0.28]]) props.push({ kind: 'ball', size: [0.16], pos: [-1.9 + dx, PT + 0.16, 4.3 + dz], color: '#ffffff' });
  return props;
}

export async function simulate() {
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -G, z: 0 });
  world.timestep = H;
  world.numSolverIterations = 8;
  const queue = new R.EventQueue(true);
  const ground = new Set();
  const fixed = (hx, hy, hz, x, y, z) => {
    const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z));
    const c = world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.8).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), b);
    ground.add(c.handle);
  };
  fixed(500, 0.5, 500, 0, -0.5, 0);               // ground
  fixed(PLAT / 2, PT / 2, PLAT / 2, 0, PT / 2, 0);  // platform

  // ball
  const ballBody = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0, PT + 1.6 + R0, 0)
    .setCcdEnabled(true).setAngvel({ x: 2.2, y: 0.4, z: 1.2 }).setAngularDamping(0.05));
  const ballCol = world.createCollider(R.ColliderDesc.ball(R0).setDensity(DENSITY).setFriction(0.7).setRestitution(0)
    .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), ballBody);

  // props
  const layout = propLayout();
  const propHandles = new Map();
  const props = layout.map((p, i) => {
    const q = { x: 0, y: Math.sin((p.rotY || 0) / 2), z: 0, w: Math.cos((p.rotY || 0) / 2) };
    const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p.pos).setRotation(q).setCcdEnabled(true));
    let cd;
    if (p.kind === 'cone') cd = R.ColliderDesc.cone(p.size[1] / 2, p.size[0]);
    else if (p.kind === 'ball') cd = R.ColliderDesc.ball(p.size[0]).setRestitution(0.5);
    else cd = R.ColliderDesc.cuboid(p.size[0] / 2, p.size[1] / 2, p.size[2] / 2);
    cd.setDensity(p.kind === 'ball' ? 200 : 120).setFriction(0.6).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    const c = world.createCollider(cd, b);
    propHandles.set(c.handle, i);
    return b;
  });

  const nBodies = 1 + props.length;
  const frames = [];       // Float32Array per step: [x,y,z,qx,qy,qz,qw]*nBodies
  const radius = [];
  const impacts = [];      // ball ↔ ground
  const propHits = [];     // prop collisions (for sound)
  let level = 0, r = R0, grow = null, done = false, finalAt = null;
  const massLog = [ballBody.mass()];

  const record = () => {
    const a = new Float32Array(nBodies * 7);
    [ballBody, ...props].forEach((b, i) => {
      const t = b.translation(), q = b.rotation();
      a.set([t.x, t.y, t.z, q.x, q.y, q.z, q.w], i * 7);
    });
    frames.push(a); radius.push(r);
  };
  record();
  let step = 0;
  const MAX = 60 * 600;
  while (step < MAX) {
    const s = (step + 1) * H;
    // animated growth: radius eases to the new size, body lifted so the contact point stays put
    if (grow) {
      const k = Math.min(1, (s - grow.t0) / GROW_TIME);
      const nr = grow.r0 + (grow.r1 - grow.r0) * easeOutBack(k);
      const t = ballBody.translation();
      ballBody.setTranslation({ x: t.x, y: t.y + (nr - r), z: t.z }, true);
      r = nr;
      ballCol.setRadius(r);
      ballBody.recomputeMassPropertiesFromColliders();
      if (k >= 1) { grow = null; massLog.push(ballBody.mass()); }
    }
    const vPrev = ballBody.linvel();
    world.step(queue);
    step++;
    const hitsGround = [];
    queue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const isBall = h1 === ballCol.handle || h2 === ballCol.handle;
      const other = h1 === ballCol.handle ? h2 : h1;
      if (isBall && ground.has(other)) hitsGround.push(other);
      else {
        const pi = propHandles.has(h1) ? propHandles.get(h1) : propHandles.get(h2);
        if (pi !== undefined) {
          const v = props[pi].linvel();
          const sp = Math.hypot(v.x, v.y, v.z);
          if (sp > 1.2) propHits.push({ s, prop: pi, speed: sp, ball: isBall });
        }
      }
    });
    if (hitsGround.length && !grow && finalAt === null) {
      const t = ballBody.translation();
      const vin = Math.abs(vPrev.y);
      if (level < LEVELS) {
        level++;
        const r1 = R0 * Math.pow(2, level);
        impacts.push({ s, level, rOld: r, rNew: r1, pos: [t.x, PT, t.z], vin, final: false });
        grow = { t0: s, r0: r, r1 };
        const vy = Math.sqrt(2 * G * APEX[level] * r1);
        ballBody.setLinvel({ x: 0, y: vy, z: 0 }, true);
        // ground shock: nearby props hop
        props.forEach((b) => {
          const p = b.translation();
          const d = Math.hypot(p.x - t.x, p.z - t.z);
          const kick = Math.min(11, 0.9 * Math.sqrt(r1) * 3.4) * Math.exp(-d / (2.5 * r1 + 1));
          const out = level >= 4 ? 0.55 * kick : 0.1 * kick;
          if (kick > 0.15) b.applyImpulse({ x: ((p.x - t.x) / (d + 0.01)) * out * b.mass(), y: kick * b.mass(), z: ((p.z - t.z) / (d + 0.01)) * out * b.mass() }, true);
        });
      } else {
        finalAt = s;
        impacts.push({ s, level, rOld: r, rNew: r, pos: [t.x, PT, t.z], vin, final: true });
        props.forEach((b) => {
          const p = b.translation();
          const d = Math.hypot(p.x - t.x, p.z - t.z);
          const kick = 9 * Math.exp(-d / 30);
          b.applyImpulse({ x: (p.x - t.x) / (d + 1) * kick * b.mass() * 0.6, y: kick * b.mass(), z: (p.z - t.z) / (d + 1) * kick * b.mass() * 0.6 }, true);
        });
      }
    }
    record();
    if (finalAt !== null && s > finalAt + 1.2) { done = true; break; }
  }
  world.free(); queue.free();
  return { frames, radius, impacts, propHits, layout, nBodies, duration: step * H, massLog, done };
}

// Sample the stored simulation at an arbitrary time (linear / nlerp).
export function sample(sim, s) {
  const x = Math.max(0, Math.min(sim.frames.length - 1.001, s / H));
  const i = Math.floor(x), f = x - i;
  const a = sim.frames[i], b = sim.frames[i + 1];
  const out = new Float32Array(a.length);
  for (let k = 0; k < sim.nBodies; k++) {
    const o = k * 7;
    for (let j = 0; j < 3; j++) out[o + j] = a[o + j] + (b[o + j] - a[o + j]) * f;
    let dot = 0; for (let j = 3; j < 7; j++) dot += a[o + j] * b[o + j];
    const sg = dot < 0 ? -1 : 1;
    let n = 0;
    for (let j = 3; j < 7; j++) { out[o + j] = a[o + j] + (sg * b[o + j] - a[o + j]) * f; n += out[o + j] * out[o + j]; }
    n = Math.sqrt(n); for (let j = 3; j < 7; j++) out[o + j] /= n;
  }
  const r = sim.radius[i] + (sim.radius[i + 1] - sim.radius[i]) * f;
  return { bodies: out, r };
}
