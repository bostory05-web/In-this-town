// Rigid-body physics on Rapier: objects, adjustable gravity, velocity-dependent
// restitution, impact detection and fracture of brittle objects.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PT, PLATFORM, G0 } from './constants.js';
import { PHYS, restitution, renderMaterial } from './materials.js';
import { mulberry32 } from './util.js';

export async function initPhysics() {
  await RAPIER.init();
  return RAPIER;
}

const MIN_IMPACT = 0.7; // m/s — ignore gentle touches

function splitBox(size, depth, rng) {
  let boxes = [{ c: [0, 0, 0], s: [...size] }];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const b of boxes) {
      // split along the (randomly weighted) largest axis
      const w = b.s.map((v) => v * (0.75 + rng() * 0.5));
      const ax = w.indexOf(Math.max(...w));
      const f = 0.32 + rng() * 0.36;
      const a = b.s[ax] * f, bb = b.s[ax] - a;
      const c1 = [...b.c], c2 = [...b.c], s1 = [...b.s], s2 = [...b.s];
      s1[ax] = a; s2[ax] = bb;
      c1[ax] = b.c[ax] - b.s[ax] / 2 + a / 2;
      c2[ax] = b.c[ax] + b.s[ax] / 2 - bb / 2;
      next.push({ c: c1, s: s1 }, { c: c2, s: s2 });
    }
    boxes = next;
  }
  return boxes;
}

export class Sim {
  constructor(R, scene, seed = 1) {
    this.R = R;
    this.scene = scene;
    this.rng = mulberry32(seed * 977 + 13);
    this.world = new R.World({ x: 0, y: -G0, z: 0 });
    this.world.numSolverIterations = 8;
    this.queue = new R.EventQueue(true);
    this.objs = [];
    this.byCollider = new Map();
    this.gMul = 1;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.onImpact = null;
    this.onBreak = null;
    this.simTime = 0;
    this.stepIndexInFrame = 0;

    // Static colliders: floor, base, platform.
    const fixed = (hx, hy, hz, x, y, z) => {
      const body = this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z));
      const cd = R.ColliderDesc.cuboid(hx, hy, hz).setFriction(0.7).setRestitution(1.0)
        .setRestitutionCombineRule(R.CoefficientCombineRule.Min)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
      this.world.createCollider(cd, body);
    };
    fixed(30, 0.5, 30, 0, -0.5, 0);                         // floor
    fixed(PLATFORM / 2 + 0.2, 0.07, PLATFORM / 2 + 0.2, 0, 0.07, 0); // base
    fixed(PLATFORM / 2, 0.15, PLATFORM / 2, 0, PT - 0.15, 0); // reinforced platform
  }

  addRigPosts(top) {
    const R = this.R, half = PLATFORM / 2 - 0.1;
    for (const [x, z] of [[-half, -half], [half, -half]]) {
      const body = this.world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, PT + (top - PT) / 2, z));
      this.world.createCollider(R.ColliderDesc.cuboid(0.04, (top - PT) / 2, 0.04).setRestitution(0.3), body);
    }
  }

  setGravity(mul) {
    this.gMul = mul;
    this.world.gravity = { x: 0, y: -G0 * mul, z: 0 };
  }

  // Create the visual for an object; physics body is created on release.
  add(spec) {
    const mat = renderMaterial(spec.mat, spec.color);
    let geo;
    if (spec.shape === 'ball') geo = new THREE.SphereGeometry(spec.r, 48, 32);
    else if (spec.shape === 'cyl') geo = new THREE.CylinderGeometry(spec.r, spec.r, spec.h, 40);
    else geo = new THREE.BoxGeometry(...spec.size);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = spec.mat !== 'glass';
    const wrap = new THREE.Group();
    wrap.add(mesh);
    wrap.position.set(...spec.pos);
    if (spec.rot) mesh.rotation.set(...spec.rot);
    this.group.add(wrap);
    const o = { spec, mat: spec.mat, mesh, wrap, body: null, collider: null, alive: true, squash: 0, prevV: { x: 0, y: 0, z: 0 }, frag: !!spec.frag, mass: 0, impacts: 0 };
    this.objs.push(o);
    return o;
  }

  release(o, vel) {
    const R = this.R, s = o.spec, P = PHYS[o.mat];
    const q = o.mesh.quaternion;
    const p = o.wrap.position;
    const bd = R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setCcdEnabled(true).setAngularDamping(P.angDamp).setLinearDamping(0.0);
    if (vel) bd.setLinvel(vel.x, vel.y, vel.z);
    if (s.angvel) bd.setAngvel({ x: s.angvel[0], y: s.angvel[1], z: s.angvel[2] });
    const body = this.world.createRigidBody(bd);
    let cd;
    if (s.shape === 'ball') cd = R.ColliderDesc.ball(s.r);
    else if (s.shape === 'cyl') cd = R.ColliderDesc.cylinder(s.h / 2, s.r);
    else cd = R.ColliderDesc.cuboid(s.size[0] / 2, s.size[1] / 2, s.size[2] / 2);
    cd.setDensity(P.density).setFriction(P.friction).setRestitution(P.e0)
      .setRestitutionCombineRule(R.CoefficientCombineRule.Min)
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
    const col = this.world.createCollider(cd, body);
    o.body = body; o.collider = col; o.mass = body.mass();
    o.mesh.quaternion.identity(); o.mesh.rotation.set(0, 0, 0);
    this.byCollider.set(col.handle, o);
    if (s.mesh0Quat) o.mesh.quaternion.copy(s.mesh0Quat);
  }

  // One fixed substep.
  step(h, videoTime) {
    const g = G0 * this.gMul;
    for (const o of this.objs) {
      if (!o.body || !o.alive) continue;
      const v = o.body.linvel();
      o.prevV = v;
      const sp = Math.hypot(v.x, v.y, v.z);
      // Restitution model: viscoelastic softening; resting contacts are inelastic
      // so objects settle instead of micro-bouncing under extreme gravity.
      let e = sp < 2.5 * g * h + 0.25 ? 0 : restitution(o.mat, sp);
      if (o.frag) e *= 0.5;
      o.collider.setRestitution(e);
    }
    this.world.timestep = h;
    this.world.step(this.queue);
    this.simTime += h;

    const hits = [];
    this.queue.drainCollisionEvents((h1, h2, started) => { if (started) hits.push([h1, h2]); });
    const toBreak = new Map();
    for (const [h1, h2] of hits) {
      const a = this.byCollider.get(h1), b = this.byCollider.get(h2);
      if (!a && !b) continue;
      const va = a ? a.prevV : { x: 0, y: 0, z: 0 }, vb = b ? b.prevV : { x: 0, y: 0, z: 0 };
      const rx = va.x - vb.x, ry = va.y - vb.y, rz = va.z - vb.z;
      const speed = Math.hypot(rx, ry, rz);
      if (speed < MIN_IMPACT) continue;
      const ma = a ? a.mass : Infinity, mb = b ? b.mass : Infinity;
      const mu = !a ? mb : !b ? ma : (ma * mb) / (ma + mb);
      const energy = 0.5 * mu * speed * speed;
      // contact point
      let point = null;
      const c1 = this.world.getCollider(h1), c2 = this.world.getCollider(h2);
      try {
        this.world.contactPair(c1, c2, (m) => {
          if (!point && m.numSolverContacts() > 0) { const p = m.solverContactPoint(0); point = { x: p.x, y: p.y, z: p.z }; }
        });
      } catch (e) { /* ignore */ }
      const ref = a || b;
      if (!point) { const t = ref.body.translation(); point = { x: t.x, y: Math.max(PT, t.y - 0.15), z: t.z }; }
      const info = { a, b, speed, energy, point, videoTime, matA: a ? a.mat : 'static', matB: b ? b.mat : 'static' };
      for (const o of [a, b]) {
        if (!o) continue;
        o.impacts++;
        if ((o.mat === 'rubber' || o.mat === 'tennis') && o.spec.shape === 'ball') o.squash = Math.max(o.squash, Math.min(0.42, speed * 0.011));
        if (!o.frag && speed > PHYS[o.mat].breakV) toBreak.set(o, info);
      }
      this.onImpact && this.onImpact(info);
    }
    for (const [o, info] of toBreak) this.fracture(o, info);
    // decay squash in simulation time
    const k = Math.exp(-h / 0.025);
    for (const o of this.objs) if (o.squash > 0.001) o.squash *= k; else o.squash = 0;
  }

  fracture(o, info) {
    if (!o.alive) return;
    const R = this.R, P = PHYS[o.mat];
    const t = o.body.translation(), q = o.body.rotation(), v = o.body.linvel(), w = o.body.angvel();
    const quat = new THREE.Quaternion(q.x, q.y, q.z, q.w);
    const size = o.spec.size;
    const pieces = splitBox(size, P.frags, this.rng);
    this.world.removeRigidBody(o.body);
    this.byCollider.delete(o.collider.handle);
    o.alive = false; o.body = null;
    this.group.remove(o.wrap);
    const spread = info.speed;
    for (const pc of pieces) {
      const off = new THREE.Vector3(...pc.c).applyQuaternion(quat);
      const dir = off.clone().normalize();
      dir.y = Math.abs(dir.y) * 0.45 + 0.1;
      dir.normalize();
      const kick = (0.06 + this.rng() * 0.12) * spread;
      const vel = {
        x: v.x + (w.y * off.z - w.z * off.y) + dir.x * kick,
        y: v.y * 0.3 + (w.z * off.x - w.x * off.z) + dir.y * kick,
        z: v.z + (w.x * off.y - w.y * off.x) + dir.z * kick,
      };
      const spec = { shape: 'box', size: pc.s, mat: o.mat, color: o.spec.color, pos: [t.x + off.x, t.y + off.y, t.z + off.z], frag: true,
        angvel: [(this.rng() - 0.5) * 30, (this.rng() - 0.5) * 30, (this.rng() - 0.5) * 30] };
      const f = this.add(spec);
      f.mesh.quaternion.copy(quat);
      spec.mesh0Quat = null;
      // release with orientation of the parent
      const qq = f.mesh.quaternion.clone();
      this.release(f, vel);
      f.body.setRotation({ x: qq.x, y: qq.y, z: qq.z, w: qq.w }, true);
    }
    this.onBreak && this.onBreak({ obj: o, info, point: { x: t.x, y: t.y, z: t.z }, size: Math.max(...size) });
  }

  // Copy physics state to the visuals.
  sync() {
    for (const o of this.objs) {
      if (!o.alive || !o.body) continue;
      const t = o.body.translation(), q = o.body.rotation();
      const s = o.squash;
      if (s > 0) {
        const r = o.spec.r;
        o.wrap.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
        o.wrap.position.set(t.x, t.y - r * s * 0.5, t.z);
      } else {
        o.wrap.scale.set(1, 1, 1);
        o.wrap.position.set(t.x, t.y, t.z);
      }
      o.mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
  }

  // QC: count bodies that penetrated the platform (centre below top while inside footprint).
  penetrationCheck() {
    let bad = 0;
    for (const o of this.objs) {
      if (!o.alive || !o.body) continue;
      const t = o.body.translation();
      if (Math.abs(t.x) < PLATFORM / 2 - 0.05 && Math.abs(t.z) < PLATFORM / 2 - 0.05 && t.y < PT - 0.02 && t.y > 0.2) bad++;
      if (t.y < -0.05) bad++;
    }
    return bad;
  }

  position(o) {
    if (o.body && o.alive) { const t = o.body.translation(); return new THREE.Vector3(t.x, t.y, t.z); }
    return o.wrap.position.clone();
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((c) => { if (c.geometry) c.geometry.dispose(); });
    this.world.free();
    this.queue.free();
  }
}
