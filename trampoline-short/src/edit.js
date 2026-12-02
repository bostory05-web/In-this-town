// The edit: shots map video time onto an experiment's simulation time, with a
// small set of clean, controlled camera set-ups (main wide, slightly closer,
// side view) and only subtle zooms. Times come from the simulation events.
import * as THREE from 'three';
import { lerp, smooth, clamp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// camera set-ups (position, target, fov) — zoom = dolly fraction toward target
const CAMS = {
  main: { pos: V(0, 3.1, 13.4), tgt: V(0, 2.05, 0), fov: 38 },
  hold: { pos: V(0, 3.0, 11.0), tgt: V(0, 2.35, 0), fov: 38 },
  close: { pos: V(2.5, 1.62, 6.9), tgt: V(0, 0.95, 0), fov: 40 },
  side: { pos: V(13.2, 2.7, 0.0), tgt: V(0, 2.15, 0), fov: 38 },
  high: { pos: V(2.3, 3.4, 6.2), tgt: V(0, 0.95, 0), fov: 40 },
};
const cam = (name, z0 = 0, z1 = 0) => (p) => {
  const c = CAMS[name], z = lerp(z0, z1, smooth(p));
  return { pos: c.pos.clone().lerp(c.tgt, z), target: c.tgt.clone(), fov: c.fov };
};

export function buildEdit(meta) {
  const ex = meta.experiments;
  const ev = (k, type) => ex[k].events.filter((e) => e.type === type);
  const tc = ev(0, 'contact')[0].t; // first contact time (same drop height for all)
  const shots = [];
  let vt = 0;
  const add = (o) => { const dur = o.dur ?? (o.s1 - o.s0); shots.push({ ...o, dur, v0: vt, v1: vt + dur }); vt += dur; };
  const LIFT = (k, dur, zoom = [0, 0.05], fade = true) => add({ id: `lift${k}`, exp: k, s0: 0, s1: 0, dur, lift: true, cam: cam('main', ...zoom), xfade: fade, label: true });
  const DROP = (k) => add({ id: `drop${k}`, exp: k, s0: 0, s1: tc - 0.02, cam: cam('main', 0.05, 0.1), label: true });

  // ---- HOOK ----
  add({ id: 'hookHold', exp: 3, s0: 0, s1: 0, dur: 0.6, cam: cam('hold', 0, 0.06), hook: true });
  add({ id: 'hookSmash', exp: 2, s0: tc - 0.03, s1: ex[2].summary.minBallT + 0.12, dur: 1.4, cam: cam('close', 0.02, 0.08), hook: true });

  // ---- 100 kg: lift, drop, slow-mo impact, bounce (side view) ----
  LIFT(0, 1.1);
  DROP(0);
  const leave0 = ev(0, 'leave').find((e) => e.t > tc + 0.1).t;
  add({ id: 'imp0', exp: 0, s0: tc - 0.02, s1: leave0 + 0.06, dur: 1.6, cam: cam('close', 0, 0.06), label: true, slow: true, stat: 'sag' });
  const c2_0 = ev(0, 'contact').find((e) => e.t > leave0 + 0.3).t;
  add({ id: 'side0', exp: 0, s0: leave0 + 0.06, s1: c2_0 + 0.05, cam: cam('side', 0, 0.05), question: true, apexLine: true, label: true });
  add({ id: 'main0', exp: 0, s0: c2_0 + 0.05, s1: c2_0 + 0.95, cam: cam('main', 0.1, 0.12), label: true, stat: 'bounce' });

  // ---- 250 kg ----
  LIFT(1, 0.85, [0.02, 0.06]);
  DROP(1);
  const leave1 = ev(1, 'leave').find((e) => e.t > tc + 0.1).t;
  add({ id: 'imp1', exp: 1, s0: tc - 0.02, s1: leave1 + 0.03, dur: 1.65, cam: cam('close', 0.02, 0.08), label: true, slow: true, stat: 'sag' });
  add({ id: 'up1', exp: 1, s0: leave1 + 0.03, s1: leave1 + 0.93, cam: cam('main', 0.06, 0.1), label: true, stat: 'bounce' });

  // ---- 500 kg ----
  LIFT(2, 0.85, [0.04, 0.08]);
  DROP(2);
  const leave2 = ev(2, 'leave').find((e) => e.t > tc + 0.1).t;
  add({ id: 'imp2', exp: 2, s0: tc - 0.02, s1: leave2 + 0.03, dur: 1.8, cam: cam('close', 0.03, 0.1), label: true, slow: true, stat: 'limit' });
  add({ id: 'up2', exp: 2, s0: leave2 + 0.03, s1: leave2 + 0.93, cam: cam('main', 0.06, 0.1), label: true, stat: 'bounce' });

  // ---- 1000 kg: final ----
  LIFT(3, 1.05, [0.0, 0.08]);
  DROP(3);
  const snaps = ev(3, 'snap');
  const sFirst = snaps[0].t, sLast = snaps[snaps.length - 1].t;
  const floorT = ev(3, 'floor')[0].t;
  add({ id: 'imp3a', exp: 3, s0: tc - 0.02, s1: sFirst - 0.004, dur: 1.2, cam: cam('close', 0, 0.05), label: true, slow: true });
  add({ id: 'imp3b', exp: 3, s0: sFirst - 0.004, s1: floorT + 0.012, dur: 1.75, cam: cam('high', 0.0, 0.05), label: true, slow: true, stat: 'fail' });
  add({ id: 'after3', exp: 3, s0: floorT + 0.012, s1: floorT + 0.6, dur: 1.3, cam: cam('main', 0.06, 0.1), stat: 'fail' });
  add({ id: 'final', exp: 3, s0: floorT + 0.6, s1: floorT + 1.75, dur: 2.0, cam: cam('main', 0.1, 0.17), final: true });

  const total = vt;
  const shotAt = (t) => { for (const s of shots) if (t < s.v1) return s; return shots[shots.length - 1]; };
  const simAt = (t, sh = shotAt(t)) => sh.s0 + (sh.s1 - sh.s0) * clamp((t - sh.v0) / sh.dur, 0, 1);
  const videoTimesOf = (k, s) => shots.filter((sh) => sh.exp === k && !sh.lift && s >= sh.s0 && s < sh.s1).map((sh) => sh.v0 + ((s - sh.s0) / (sh.s1 - sh.s0)) * sh.dur);
  return { shots, total, shotAt, simAt, videoTimesOf, tc };
}
