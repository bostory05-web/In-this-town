// The edit: a list of shots, each mapping a video interval onto a simulation
// interval (speed ramps, slow motion, flash-forward hook, freeze) with its own
// camera move. Built from the simulated impact times so cuts land on the physics.
import * as THREE from 'three';
import { PT } from './sim.js';
import { smooth, easeOutCubic, lerp, clamp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;
function sph(center, azDeg, elDeg, d) {
  const az = azDeg * D2R, el = elDeg * D2R;
  return V(center.x + Math.sin(az) * Math.cos(el) * d, center.y + Math.sin(el) * d, center.z + Math.cos(az) * Math.cos(el) * d);
}
const keepAbove = (p, y = 0.12) => { if (p.y < y) p.y = y; return p; };

export function buildEdit(sim) {
  const I = sim.impacts;
  const shots = [];
  let vt = 0;
  const add = (id, s0, s1, dur, cam, extra = {}) => {
    dur = dur ?? (s1 - s0);
    shots.push({ id, s0, s1, v0: vt, v1: vt + dur, dur, cam, ...extra });
    vt += dur;
  };
  // Camera framing for an impact: fixed to the OLD radius first (so the ball
  // visibly doubles in frame), then a fast pull-back to fit the new size.
  const impactCam = (imp, az, el, dA, dB, fov, hA = 1.4, hB = 2.3, azDrift = 8) => (p, st) => {
    const ro = imp.rOld, g = V(imp.pos[0], PT, imp.pos[2]);
    const k = easeOutCubic(clamp((p - 0.28) / 0.55, 0, 1));
    const tgt = V(g.x, g.y + lerp(hA, hB, k) * ro, g.z);
    // follow the ball upward after the bounce
    if (st.ball.y > tgt.y) tgt.y = lerp(tgt.y, st.ball.y, 0.75 * k);
    return { pos: keepAbove(sph(tgt, az + azDrift * p, el, lerp(dA, dB, k) * ro)), target: tgt, fov };
  };
  const track = (az0, az1, el, dR, fov, lookMix = 1) => (p, st) => {
    const g = V(st.ball.x, PT, st.ball.z);
    const tgt = g.clone().lerp(st.ball, lookMix);
    return { pos: keepAbove(sph(tgt, lerp(az0, az1, p), el, dR * st.r)), target: tgt, fov };
  };

  const fin = I[6];
  // 0) HOOK — flash-forward to the final giant impact, then a fast zoom out
  add('hook', fin.s - 0.34, fin.s + 0.5, 1.15, (p, st) => {
    const R = st.r, g = V(0, PT, 0);
    const ip = 0.34 / 0.84; // impact moment within the shot
    const k = easeOutCubic(clamp((p - ip) / 0.5, 0, 1));
    const tgt = V(0, PT + lerp(1.05, 0.75, k) * R, 0);
    return { pos: keepAbove(sph(tgt, 28 - 10 * k, lerp(1.5, 16, k), lerp(2.35, 4.6, k) * R)), target: tgt, fov: lerp(58, 46, k) };
  }, { hook: true });

  // 1) tiny ball falls
  add('drop', 0.06, I[0].s - 0.05, null, (p, st) => {
    const tgt = st.ball.clone();
    return { pos: keepAbove(sph(tgt, -32 + 14 * p, 6 - 6 * p, 1.35 - 0.2 * p)), target: tgt, fov: 42 };
  });
  // 2) first bounce: 2×  (slow motion close-up)
  add('i1', I[0].s - 0.05, I[0].s + 0.24, 1.0, impactCam(I[0], 34, 3, 6.5, 11.5, 40));
  // 3) rising, quick tracking
  add('a1', I[0].s + 0.24, I[1].s - 0.08, null, track(-58, -36, 10, 6.5, 42, 0.85));
  // 4) second bounce: 4× (close-up of the size change)
  add('i2', I[1].s - 0.08, I[1].s + 0.26, 1.1, impactCam(I[1], -12, 5, 6.2, 11, 38, 1.3, 2.2));
  // 5) pull back while it flies
  add('a2', I[1].s + 0.26, I[2].s - 0.1, null, (p, st) => {
    const g = V(st.ball.x, PT, st.ball.z), tgt = g.clone().lerp(st.ball, 0.7);
    return { pos: keepAbove(sph(tgt, 42, 12, lerp(5, 9, easeOutCubic(p)) * st.r)), target: tgt, fov: 44 };
  });
  // 6) third bounce: 8×  (low angle)
  add('i3', I[2].s - 0.1, I[2].s + 0.28, 1.0, impactCam(I[2], 72, 2, 7, 11.5, 46, 1.5, 2.3, -10));
  // 7) rapid pull back to show scale
  add('a3', I[2].s + 0.28, I[3].s - 0.12, null, (p, st) => {
    const g = V(st.ball.x, PT, st.ball.z), tgt = g.clone().lerp(st.ball, 0.6);
    return { pos: keepAbove(sph(tgt, -30, lerp(8, 17, p), lerp(4.5, 13, easeOutCubic(p)) * st.r)), target: tgt, fov: 45 };
  });
  // 8) fourth bounce: 16×
  add('i4', I[3].s - 0.12, I[3].s + 0.3, 1.1, impactCam(I[3], -46, 3, 7, 11, 46, 1.4, 2.3));
  // 9) low angle looking up, then a wide
  const m4 = (I[3].s + 0.3 + I[4].s - 0.15) / 2;
  add('a4a', I[3].s + 0.3, m4, null, (p, st) => {
    const g = V(0, PT, 0);
    const pos = V(Math.sin(20 * D2R) * 4.6 * st.r, PT + 0.25, Math.cos(20 * D2R) * 4.6 * st.r);
    return { pos, target: st.ball.clone().lerp(g, 0.15), fov: 56 };
  });
  add('a4b', m4, I[4].s - 0.15, null, (p, st) => {
    const tgt = V(0, PT + st.r * 0.9 + (st.ball.y - PT) * 0.5, 0);
    return { pos: keepAbove(sph(tgt, -22 + 6 * p, 15, 10 * st.r)), target: tgt, fov: 45 };
  });
  // 10) fifth bounce: 32× — props get blasted; then a quick wide reaction
  add('i5', I[4].s - 0.15, I[4].s + 0.36, 1.3, impactCam(I[4], 14, 1.5, 6, 9.5, 50, 1.3, 2.2, 6));
  add('i5w', I[4].s + 0.36, I[4].s + 0.66, 0.6, (p, st) => {
    const tgt = V(0, PT + 0.9 * st.r, 0);
    return { pos: keepAbove(sph(tgt, 62 - 8 * p, 20, 6.2 * st.r)), target: tgt, fov: 46 };
  });
  // 11) rising giant, quick cuts
  const m5 = (I[4].s + 0.66 + I[5].s - 0.22) / 2;
  add('a5a', I[4].s + 0.66, m5, null, (p, st) => {
    const g = V(0, PT, 0);
    return { pos: keepAbove(sph(g, -52 + 10 * p, 6, 4.6 * st.r)), target: st.ball.clone().lerp(g, 0.2), fov: 52 };
  });
  add('a5b', m5, I[5].s - 0.22, null, (p, st) => {
    const g = V(0, PT, 0);
    return { pos: keepAbove(sph(g, 104 - 10 * p, 3, 4.4 * st.r)), target: st.ball.clone().lerp(g, 0.1), fov: 52 };
  });
  // 12) sixth bounce: 64×
  add('i6', I[5].s - 0.22, I[5].s + 0.46, 1.45, impactCam(I[5], -16, 3, 5.2, 8.8, 52, 1.2, 2.1, 7));
  // 13) dramatic pull back over the town, hero shot from below, then the fall
  const a6 = I[5].s + 0.46, z6 = fin.s - 0.3, L6 = z6 - a6;
  add('a6a', a6, a6 + L6 * 0.36, 0.95, (p, st) => {
    const tgt = st.ball.clone().lerp(V(0, PT, 0), 0.35);
    return { pos: keepAbove(sph(tgt, 30, lerp(10, 18, p), lerp(2.6, 6.2, easeOutCubic(p)) * st.r)), target: tgt, fov: 48 };
  });
  add('a6b', a6 + L6 * 0.36, a6 + L6 * 0.68, 0.85, (p, st) => {
    const pos = V(Math.sin(-70 * D2R) * 3.4 * st.r, 1.4, Math.cos(-70 * D2R) * 3.4 * st.r);
    return { pos, target: st.ball.clone(), fov: 62 };
  });
  add('a6c', a6 + L6 * 0.68, z6, 0.75, (p, st) => {
    const tgt = st.ball.clone().lerp(V(0, PT, 0), 0.4);
    return { pos: keepAbove(sph(tgt, 8, 10, 5.4 * st.r)), target: tgt, fov: 46 };
  });
  // 14) final impact (slow), then freeze-frame with the question — end.
  const finalCam = (p, st, push = 0) => {
    const R = 9.6, tgt = V(0, PT + 0.85 * R, 0);
    return { pos: keepAbove(sph(tgt, 24 - 5 * push, 5 + 2 * push, (5.0 - 0.45 * push) * R)), target: tgt, fov: 54 };
  };
  add('fin', fin.s - 0.3, fin.s + 0.1, 0.95, (p, st) => finalCam(p, st, 0));
  add('freeze', fin.s + 0.1, fin.s + 0.1, 1.75, (p, st) => finalCam(p, st, smooth(p)), { freeze: true });

  const total = vt;
  const shotAt = (t) => { for (const s of shots) if (t < s.v1) return s; return shots[shots.length - 1]; };
  const simAt = (t, shot = shotAt(t)) => {
    const p = clamp((t - shot.v0) / shot.dur, 0, 1);
    return shot.s0 + (shot.s1 - shot.s0) * p;
  };
  // every video time at which a simulation time is shown
  const videoTimesOf = (s) => shots.filter((sh) => !sh.freeze && s >= sh.s0 && s < sh.s1).map((sh) => sh.v0 + ((s - sh.s0) / (sh.s1 - sh.s0)) * sh.dur);
  // level shown on the counter at video time t
  const levelAt = (t) => {
    const sh = shotAt(t);
    const s = simAt(t, sh);
    let lv = 0;
    for (const im of I) if (s >= im.s) lv = im.level;
    return lv;
  };
  return { shots, total, shotAt, simAt, videoTimesOf, levelAt, impacts: I };
}
