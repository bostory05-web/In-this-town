// Water-100x simulator: one process per stage (run in parallel), each recording
// exactly the simulation states the edit needs (one per video frame).
//
//   node sim/simulate.mjs            -> runs all stages in parallel, writes build/sim/*
//   node sim/simulate.mjs --stage k  -> one stage (used internally)
import RAPIER from '@dimforge/rapier3d-compat';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import { Fluid } from './fluid.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'build/sim');
const FPS = 30;

// ---- the edit: video seconds -> simulation seconds (piecewise linear) ----
export const STAGES = [
  // brief real-time fall -> impact + splash in slow motion -> real-time aftermath
  { N: 1, dur: 4.2, keys: [[0, 0], [0.15, 0.15], [2.6, 0.885], [4.2, 2.485]] },
  { N: 10, dur: 4.6, keys: [[0, 0], [0.15, 0.15], [2.8, 0.9], [4.6, 2.7]] },
  { N: 50, dur: 5.2, keys: [[0, 0], [0.15, 0.15], [3.2, 0.95], [5.2, 2.95]] },
  { N: 100, dur: 7.0, keys: [[0, 0], [0.15, 0.15], [3.9, 1.0], [7.0, 4.1]] },
];
export function simTime(st, u) {
  const k = st.keys;
  for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return k[i - 1][1] + ((u - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}

// ---- props on the floor (identical for every stage) ----
export const PROPS = [
  { id: 'bin', shape: 'box', size: [0.5, 0.36, 0.38], mass: 3, pos: [-1.85, 0, -0.55], rotY: 0.25, look: 'bin' },
  { id: 'crate', shape: 'box', size: [0.5, 0.5, 0.5], mass: 25, pos: [-1.3, 0, 0.35], rotY: -0.2, look: 'crate' },
  { id: 'cone', shape: 'cyl', r: 0.12, h: 0.5, mass: 1.5, pos: [-0.95, 0, 1.25], look: 'cone' },
  { id: 'concrete', shape: 'box', size: [0.42, 0.32, 0.42], mass: 130, pos: [1.25, 0, 0.25], rotY: 0.35, look: 'concrete' },
  { id: 'steel', shape: 'cyl', r: 0.16, h: 0.32, mass: 200, pos: [1.85, 0, -0.45], look: 'steel' },
  { id: 'crate2a', shape: 'box', size: [0.36, 0.36, 0.36], mass: 9, pos: [0.95, 0, 1.2], rotY: 0.5, look: 'crate' },
  { id: 'crate2b', shape: 'box', size: [0.3, 0.3, 0.3], mass: 6, pos: [0.95, 0.36, 1.2], rotY: 0.2, look: 'crate' },
];
export const TILE = { n: 6, size: 0.6 };          // 6x6 ceramic test pad, 3.6 m square
const CRACK_P = 1.2e5, SHATTER_P = 3.0e5;          // Pa, tile-averaged load smoothed over ~6 ms (local peaks are far higher)
const MAX_BODIES = PROPS.length + 36 * 4;
const WET = { n: 200, half: 5 };

function quatRotate(q, v) {
  const [x, y, z] = v, qx = q.x, qy = q.y, qz = q.z, qw = q.w;
  const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
  return [ix * qw + iw * -qx + iy * -qz - iz * -qy, iy * qw + iw * -qy + iz * -qx - ix * -qz, iz * qw + iw * -qz + ix * -qy - iy * -qx];
}
const conj = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });

function makeBody(world, R, spec, extra = {}) {
  const half = spec.shape === 'box' ? spec.size[1] / 2 : spec.h / 2;
  const q = { x: 0, y: Math.sin((spec.rotY || 0) / 2), z: 0, w: Math.cos((spec.rotY || 0) / 2) };
  const desc = R.RigidBodyDesc.dynamic().setTranslation(spec.pos[0], spec.pos[1] + half + (extra.lift || 0), spec.pos[2]).setRotation(extra.rot || q).setCcdEnabled(!extra.noCcd)
    .setLinearDamping(0.05).setAngularDamping(0.3);
  if (extra.vel) desc.setLinvel(...extra.vel);
  if (extra.angvel) desc.setAngvel(extra.angvel);
  const body = world.createRigidBody(desc);
  const cd = spec.shape === 'box' ? R.ColliderDesc.cuboid(spec.size[0] / 2, spec.size[1] / 2, spec.size[2] / 2) : R.ColliderDesc.cylinder(spec.h / 2, spec.r);
  cd.setMass(spec.mass).setFriction(0.6).setRestitution(0.15).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);
  const col = world.createCollider(cd, body);
  const bound = { x: 0, y: 0, z: 0, r: spec.shape === 'box' ? Math.hypot(...spec.size) / 2 : Math.hypot(spec.r, spec.h / 2) };
  const b = {
    spec, body, col, bound, imp: [0, 0, 0], impT: 0, hitE: 0,
    refresh() { const t = body.translation(); bound.x = t.x; bound.y = t.y; bound.z = t.z; this.t = t; this.q = body.rotation(); this.lv = body.linvel(); this.av = body.angvel(); },
    sdf(x, y, z) {
      const t = this.t, q = this.q;
      const lp = quatRotate(conj(q), [x - t.x, y - t.y, z - t.z]);
      let n, d;
      if (spec.shape === 'box') {
        const hx = spec.size[0] / 2, hy = spec.size[1] / 2, hz = spec.size[2] / 2;
        const qx = Math.abs(lp[0]) - hx, qy = Math.abs(lp[1]) - hy, qz = Math.abs(lp[2]) - hz;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
        const out = Math.hypot(ox, oy, oz);
        if (out > 0) { d = out; n = [ox * Math.sign(lp[0]) / out, oy * Math.sign(lp[1]) / out, oz * Math.sign(lp[2]) / out]; }
        else { d = Math.max(qx, qy, qz); n = qx >= qy && qx >= qz ? [Math.sign(lp[0]), 0, 0] : qy >= qz ? [0, Math.sign(lp[1]), 0] : [0, 0, Math.sign(lp[2])]; }
      } else {
        const rr = Math.hypot(lp[0], lp[2]), dr = rr - spec.r, dy = Math.abs(lp[1]) - spec.h / 2;
        const rx = rr > 1e-9 ? lp[0] / rr : 1, rz = rr > 1e-9 ? lp[2] / rr : 0;
        if (dr > 0 && dy > 0) { d = Math.hypot(dr, dy); n = [rx * dr / d, Math.sign(lp[1]) * dy / d, rz * dr / d]; }
        else if (dr > dy) { d = dr; n = [rx, 0, rz]; }
        else { d = dy; n = [0, Math.sign(lp[1]), 0]; }
      }
      const wn = quatRotate(q, n);
      return { d, nx: wn[0], ny: wn[1], nz: wn[2] };
    },
    vel(x, y, z) { const t = this.t, w = this.av, l = this.lv; const rx = x - t.x, ry = y - t.y, rz = z - t.z; return { x: l.x + w.y * rz - w.z * ry, y: l.y + w.z * rx - w.x * rz, z: l.z + w.x * ry - w.y * rx }; },
    impulse(jx, jy, jz, px, py, pz) {
      this.imp[0] += jx; this.imp[1] += jy; this.imp[2] += jz;
      body.applyImpulseAtPoint({ x: jx, y: jy, z: jz }, { x: px, y: py, z: pz }, true);
    },
  };
  b.refresh();
  return b;
}

async function runStage(k) {
  const st = STAGES[k];
  await RAPIER.init();
  const R = RAPIER;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  const DT = 1 / 300;
  world.timestep = DT;
  const fb = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  world.createCollider(R.ColliderDesc.cuboid(30, 0.5, 30).setFriction(0.7), fb);
  const queue = new R.EventQueue(true);

  // ---- water column, already falling (bottom faster than top, slight turbulence) ----
  const s = 0.045, pts = [], vel = [];
  let seed = 99;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const Rc = 0.48, y0 = 1.5, Hc = 2.6;
  for (let y = y0; y < y0 + Hc; y += s) for (let x = -Rc; x <= Rc; x += s) for (let z = -Rc; z <= Rc; z += s) {
    const taper = 1 - 0.18 * ((y - y0) / Hc);
    if (x * x + z * z > (Rc * taper) ** 2) continue;
    const j = () => (rnd() - 0.5) * 0.004;
    pts.push([x + j(), y + j(), z + j()]);
    const hr = (y - y0) / Hc;
    vel.push([0.07 * Math.sin(y * 2.1 + z * 1.3), -(2.6 + 1.6 * (1 - hr)), 0.07 * Math.cos(y * 1.7 + x * 1.5)]);
  }
  const fluid = new Fluid({ N: st.N, s });
  fluid.init(pts, vel);
  const n = fluid.n;

  // ---- bodies ----
  const bodies = PROPS.map((p) => makeBody(world, R, p));
  const bodyByCol = new Map(bodies.map((b, i) => [b.col.handle, i]));

  // ---- tiles ----
  const T = TILE.n, TS = TILE.size, T0 = -(T * TS) / 2;
  const tileImp = new Float64Array(T * T), tileP = new Float64Array(T * T), tilePeak = new Float64Array(T * T);
  const tileState = new Uint8Array(T * T), tileT = new Float64Array(T * T).fill(-1);
  const tileOf = (x, z) => { const i = Math.floor((x - T0) / TS), j = Math.floor((z - T0) / TS); return i >= 0 && j >= 0 && i < T && j < T ? j * T + i : -1; };
  let floorImpulse = 0;
  // wet floor: first time each cell gets water
  const wet = new Float32Array(WET.n * WET.n).fill(-1);
  const floorHit = (x, z, J) => {
    floorImpulse += J;
    const t = tileOf(x, z);
    if (t >= 0) tileImp[t] += J;
  };

  // ---- spray (secondary droplets, ballistic + air drag ~ 1/N) ----
  const SMAX = 14000;
  const sp = new Float32Array(SMAX * 3), sv = new Float32Array(SMAX * 3), sage = new Float32Array(SMAX);
  let sn = 0;

  // ---- frames to record ----
  const nFrames = Math.round(st.dur * FPS);
  const need = Array.from({ length: nFrames }, (_, f) => simTime(st, f / FPS));
  const frameBytes = n * 6 + 4 + SMAX * 6 + MAX_BODIES * 32 + T * T;
  const outBuf = Buffer.alloc(frameBytes * nFrames);
  const events = [];
  const audio = []; // per-frame envelopes
  const fragments = []; // {tile, body index}
  const xPrev = new Float64Array(n * 3);
  let simT = 0, fi = 0, stepN = 0;
  let floorImpFrame = 0, fastHits = 0, firstImpact = null;
  const Q = 4096;

  function record(f, alpha) {
    let o = f * frameBytes;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        let val;
        if (!fluid.alive[i]) val = 32767;
        else { const a = xPrev[i * 3 + c], b = fluid.x[i * 3 + c]; val = Math.round((a + (b - a) * alpha) * Q); }
        outBuf.writeInt16LE(Math.max(-32768, Math.min(32767, val)), o); o += 2;
      }
    }
    outBuf.writeInt32LE(sn, o); o += 4;
    for (let i = 0; i < SMAX; i++) for (let c = 0; c < 3; c++) { outBuf.writeInt16LE(i < sn ? Math.max(-32768, Math.min(32767, Math.round(sp[i * 3 + c] * Q))) : 0, o); o += 2; }
    const all = [...bodies, ...fragments.map((fr) => fr.b)];
    for (let i = 0; i < MAX_BODIES; i++) {
      const b = all[i];
      if (b) { const t = b.body.translation(), q = b.body.rotation(); outBuf.writeFloatLE(1, o); [t.x, t.y, t.z, q.x, q.y, q.z, q.w].forEach((v, j) => outBuf.writeFloatLE(v, o + 4 + j * 4)); }
      o += 32;
    }
    for (let i = 0; i < T * T; i++) outBuf.writeUInt8(tileState[i], o++);
    audio.push({ f, floor: +floorImpFrame.toFixed(1), fast: fastHits, spray: sn });
    floorImpFrame = 0; fastHits = 0;
  }

  const t0 = Date.now();
  while (fi < nFrames) {
    while (fi < nFrames && need[fi] <= simT + 1e-9) { record(fi, 1 - (simT - need[fi]) / DT > 1 ? 1 : Math.max(0, 1 - (simT - need[fi]) / DT)); fi++; }
    if (fi >= nFrames) break;
    xPrev.set(fluid.x);
    const all = [...bodies, ...fragments.map((fr) => fr.b)];
    for (const b of all) { b.refresh(); b.imp = [0, 0, 0]; }
    floorImpulse = 0;
    tileImp.fill(0);
    const before = floorImpFrame;
    fluid.step(DT, 9.81, all, floorHit);
    floorImpFrame = before + floorImpulse;
    world.step(queue);
    // physical speed cap (keeps the coupled solver stable under 100x momentum)
    for (const b of all) {
      const lv = b.body.linvel(), sp = Math.hypot(lv.x, lv.y, lv.z);
      if (sp > 25) b.body.setLinvel({ x: lv.x * 25 / sp, y: lv.y * 25 / sp, z: lv.z * 25 / sp }, true);
      const av = b.body.angvel(), wa = Math.hypot(av.x, av.y, av.z);
      if (wa > 40) b.body.setAngvel({ x: av.x * 40 / wa, y: av.y * 40 / wa, z: av.z * 40 / wa }, true);
    }
    simT += DT; stepN++;
    // first impact
    if (firstImpact === null && floorImpulse > 0) { firstImpact = simT; events.push({ type: 'impact', t: simT }); }
    // tile pressure (smoothed ~6 ms) -> crack / shatter
    for (let t = 0; t < T * T; t++) {
      const P = tileImp[t] / (DT * TS * TS);
      tileP[t] += (P - tileP[t]) * 0.5;
      if (tileP[t] > tilePeak[t]) tilePeak[t] = tileP[t];
      if (tileState[t] < 1 && tileP[t] > CRACK_P) { tileState[t] = 1; tileT[t] = simT; events.push({ type: 'crack', t: simT, tile: t, p: Math.round(tileP[t]) }); }
      if (tileState[t] < 2 && tileP[t] > SHATTER_P) {
        tileState[t] = 2; events.push({ type: 'shatter', t: simT, tile: t, p: Math.round(tileP[t]) });
        // split the tile into 4 irregular shards (dynamic, coupled to the flow)
        const ti = t % T, tj = Math.floor(t / T), cx = T0 + (ti + 0.5) * TS, cz = T0 + (tj + 0.5) * TS;
        const fx = 0.35 + rnd() * 0.3, fz = 0.35 + rnd() * 0.3;
        const parts = [[-1, -1, fx, fz], [1, -1, 1 - fx, fz], [-1, 1, fx, 1 - fz], [1, 1, 1 - fx, 1 - fz]];
        for (const [sx, sz, wx, wz] of parts) {
          const w = wx * TS - 0.01, d = wz * TS - 0.01;
          const px = cx + (sx < 0 ? -TS / 2 + (wx * TS) / 2 : TS / 2 - (wx * TS) / 2), pz = cz + (sz < 0 ? -TS / 2 + (wz * TS) / 2 : TS / 2 - (wz * TS) / 2);
          const kick = Math.min(3, tileP[t] / SHATTER_P);
          const spec = { id: `shard${t}`, shape: 'box', size: [w, 0.025, d], mass: 2300 * w * d * 0.025, pos: [px, 0.0, pz], look: 'tile', tile: t };
          const b = makeBody(world, R, spec, { noCcd: true, lift: 0.004, vel: [(px - cx) * 2 * kick + (rnd() - 0.5), 0.6 * kick + rnd() * 0.8, (pz - cz) * 2 * kick + (rnd() - 0.5)], angvel: { x: (rnd() - 0.5) * 8, y: (rnd() - 0.5) * 4, z: (rnd() - 0.5) * 8 } });
          fragments.push({ tile: t, b, spec });
          bodyByCol.set(b.col.handle, bodies.length + fragments.length - 1);
        }
      }
    }
    // body impacts (sound): prop hit by water / props hitting floor or each other
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i], J = Math.hypot(...b.imp);
      const dv = J / b.spec.mass;
      if (dv > 0.35 && simT - b.impT > 0.25) { b.impT = simT; events.push({ type: 'hit', t: simT, prop: b.spec.id, dv: +dv.toFixed(2), J: Math.round(J) }); }
    }
    queue.drainCollisionEvents((h1, h2, started) => {
      if (!started) return;
      const a = bodyByCol.get(h1), b = bodyByCol.get(h2);
      const idx = a !== undefined ? a : b;
      if (idx === undefined) return;
      const bb = idx < bodies.length ? bodies[idx] : fragments[idx - bodies.length].b;
      const v = bb.body.linvel(), spd = Math.hypot(v.x, v.y, v.z);
      if (spd > 1.2) events.push({ type: 'thud', t: simT, prop: bb.spec.id, speed: +spd.toFixed(2), mass: bb.spec.mass });
    });
    // spray: spawn from fast isolated surface particles, advance ballistically
    if (stepN % 2 === 0) {
      for (let i = 0; i < n && sn < SMAX; i++) {
        if (!fluid.alive[i] || fluid.nCount[i] > 16) continue;
        const o = i * 3, vx = fluid.v[o], vy = fluid.v[o + 1], vz = fluid.v[o + 2];
        const spd = Math.hypot(vx, vy, vz);
        // only where the liquid is actually splashing: low, and moving sideways or upward
        if (spd < 2.5 || fluid.x[o + 1] > 1.3 || (Math.hypot(vx, vz) < 1.8 && vy < 0.5) || rnd() > 0.1) continue;
        sp.set([fluid.x[o] + (rnd() - 0.5) * 0.03, fluid.x[o + 1] + (rnd() - 0.5) * 0.03, fluid.x[o + 2] + (rnd() - 0.5) * 0.03], sn * 3);
        sv.set([vx * (0.85 + rnd() * 0.35) + (rnd() - 0.5) * 0.8, vy * (0.85 + rnd() * 0.35) + rnd() * 0.6, vz * (0.85 + rnd() * 0.35) + (rnd() - 0.5) * 0.8], sn * 3);
        sage[sn] = 0; sn++;
      }
    }
    const dK = 0.9 / st.N;
    for (let i = 0; i < sn; i++) {
      const o = i * 3;
      let vx = sv[o], vy = sv[o + 1] - 9.81 * DT, vz = sv[o + 2];
      const spd = Math.hypot(vx, vy, vz), kk = 1 / (1 + dK * spd * DT);
      vx *= kk; vy *= kk; vz *= kk;
      sv[o] = vx; sv[o + 1] = vy; sv[o + 2] = vz;
      sp[o] += vx * DT; sp[o + 1] += vy * DT; sp[o + 2] += vz * DT;
      sage[i] += DT;
      if (sp[o + 1] < 0.004 || sage[i] > 2.5) {
        if (sp[o + 1] < 0.004 && spd > 2) fastHits++;
        sn--; sp[o] = sp[sn * 3]; sp[o + 1] = sp[sn * 3 + 1]; sp[o + 2] = sp[sn * 3 + 2]; sv[o] = sv[sn * 3]; sv[o + 1] = sv[sn * 3 + 1]; sv[o + 2] = sv[sn * 3 + 2]; sage[i] = sage[sn]; i--;
      }
    }
    // wet floor
    if (stepN % 3 === 0) for (let i = 0; i < n; i++) {
      if (!fluid.alive[i] || fluid.x[i * 3 + 1] > 0.06) continue;
      const cx = Math.floor((fluid.x[i * 3] + WET.half) / (2 * WET.half) * WET.n), cz = Math.floor((fluid.x[i * 3 + 2] + WET.half) / (2 * WET.half) * WET.n);
      if (cx >= 0 && cz >= 0 && cx < WET.n && cz < WET.n && wet[cz * WET.n + cx] < 0) wet[cz * WET.n + cx] = simT;
    }
    if (stepN % 150 === 0) process.stdout.write(`[stage ${k}] sim ${simT.toFixed(2)}s  frame ${fi}/${nFrames}  ${((Date.now() - t0) / stepN).toFixed(0)}ms/step  spray ${sn}\n`);
  }
  fs.writeFileSync(path.join(OUT, `stage${k}.bin`), outBuf);
  fs.writeFileSync(path.join(OUT, `wet${k}.bin`), Buffer.from(wet.buffer));
  const summary = {
    N: st.N, particles: n, particleMass: fluid.mass, waterMass: Math.round(n * fluid.mass), firstImpact,
    tilePeakMPa: Math.max(...tilePeak) / 1e6, cracked: [...tileState].filter((v) => v >= 1).length, shattered: [...tileState].filter((v) => v === 2).length,
    propDisplacement: Object.fromEntries(bodies.map((b) => { const t = b.body.translation(); return [b.spec.id, +Math.hypot(t.x - b.spec.pos[0], t.z - b.spec.pos[2]).toFixed(2)]; })),
  };
  fs.writeFileSync(path.join(OUT, `stage${k}.json`), JSON.stringify({ stage: st, nFrames, frameBytes, n, SMAX, MAX_BODIES, Q, events, audio, fragments: fragments.map((f) => f.spec), summary }));
  console.log(`[stage ${k}] done in ${((Date.now() - t0) / 1000).toFixed(0)}s`, JSON.stringify(summary));
}

async function main() {
  const i = process.argv.indexOf('--stage');
  if (i >= 0) return runStage(+process.argv[i + 1]);
  fs.mkdirSync(OUT, { recursive: true });
  const only = process.argv.indexOf('--only');
  const list = only >= 0 ? process.argv[only + 1].split(',').map(Number) : STAGES.map((_, k) => k);
  await Promise.all(list.map((k) => new Promise((res, rej) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), '--stage', String(k)], { stdio: 'inherit' });
    p.on('exit', (c) => (c === 0 ? res() : rej(new Error(`stage ${k} failed`))));
  })));
  fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify({ STAGES, PROPS, TILE, WET, FPS }));
}
main();
