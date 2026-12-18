// The edit + the ONE camera move.
//  * Hook: the finale (giant domino slams down), same camera angle as the end.
//  * Main: the whole chain once, with a smooth time-warp — small dominoes in slow
//    motion, big ones in real time (rate ~ sqrt(height)).
//  * Camera: fixed oblique side angle; a single continuous, smoothed pull-back
//    that keeps the active domino and the next (1.5x bigger) one in frame.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './util.js';

export const FOV = 38, AZ = 24, EL = 9; // degrees: fixed viewing direction for the entire video
const D2R = Math.PI / 180;

export function buildEdit(sim) {
  const { doms, events } = sim;
  const strikes = events.filter((e) => e.type === 'strike').map((e) => e.t);
  const slam = events.find((e) => e.type === 'slam').t;
  const N = doms.length;
  // continuous "active domino" index a(s): domino k is active from its strike to the next strike
  const startT = [0, ...strikes];                          // time domino k starts being pushed
  const aAt = (s) => {
    for (let k = 0; k < N - 1; k++) if (s < startT[k + 1]) return k + (s - startT[k]) / (startT[k + 1] - startT[k]);
    return N - 1 + clamp((s - startT[N - 1]) / (slam - startT[N - 1]), 0, 1);
  };
  const hAt = (a) => doms[0].h * Math.pow(1.5, a);
  const xAt = (a) => { const k = Math.min(N - 1, Math.floor(a)), f = a - k; const x0 = doms[k].x, x1 = k + 1 < N ? doms[k + 1].x : doms[k].x + doms[k].h * 0.6; return lerp(x0, x1, f); };
  // playback rate: slow motion for tiny dominoes, real time for big ones
  const rateAt = (s) => clamp(Math.sqrt(hAt(Math.min(aAt(s), N - 1)) / 3.0), 0.3, 1);

  const shots = [];
  const FPS = 30;
  // hook: real time around the slam
  const hook = { id: 'hook', s0: slam - 0.8, s1: slam + 0.55, v0: 0, v1: 1.35, hook: true };
  shots.push(hook);
  // main: integrate the time-warp
  const table = []; // [video t, sim s]
  let vt = hook.v1, s = 0;
  const sEnd = slam + 1.6;
  const dtv = 1 / 240;
  table.push([vt, s]);
  while (s < sEnd) { s += rateAt(s) * dtv; vt += dtv; table.push([vt, s]); }
  const main = { id: 'main', v0: hook.v1, v1: vt, table };
  shots.push(main);
  const hold = { id: 'end', s0: sEnd, s1: sEnd + 0.25, v0: vt, v1: vt + 2.4, end: true };
  shots.push(hold);
  const total = hold.v1;

  const shotAt = (t) => shots.find((sh) => t < sh.v1) || shots[shots.length - 1];
  const simAt = (t) => {
    const sh = shotAt(t);
    if (sh.table) { const i = clamp(Math.floor((t - sh.v0) / dtv), 0, sh.table.length - 2); const [t0, s0] = sh.table[i], [t1, s1] = sh.table[i + 1]; return s0 + (s1 - s0) * clamp((t - t0) / (t1 - t0), 0, 1); }
    return sh.s0 + (sh.s1 - sh.s0) * clamp((t - sh.v0) / (sh.v1 - sh.v0), 0, 1);
  };
  const rateVideo = (t) => { const sh = shotAt(t); return sh.table ? rateAt(simAt(t)) : (sh.s1 - sh.s0) / (sh.v1 - sh.v0); };

  // camera framing target (frame height F, look-at point) from the sim state
  const last = doms[N - 1];
  const finalF = 1.75 * last.h, finalX = last.x + last.h * 0.18;
  const revealF = 2.6 * last.h, revealX = last.x - last.h * 0.05;
  const frameFor = (s) => {
    const a = aAt(s);
    let F = 2.15 * hAt(Math.min(a + 1, N - 1) + Math.max(0, a + 1 - (N - 1)) * 0), x = xAt(a) + 0.45 * (xAt(Math.min(a + 1, N - 1 + 0.999)) - xAt(a));
    if (a >= N - 1) { const k = smooth(a - (N - 1)); F = lerp(2.15 * last.h, finalF, k); x = lerp(last.x + last.h * 0.15, finalX, k); }
    return { F: Math.min(F, finalF), x };
  };
  // smooth the move in video time (log-space for size) -> no jerks, one continuous pull-back
  const cam = [];
  let lf = Math.log(frameFor(0).F), cx = frameFor(0).x;
  const steps = Math.ceil(total * 120);
  let prevId = null;
  for (let k = 0; k <= steps; k++) {
    const t = k / 120, sh = shotAt(t);
    let F, x;
    if (sh.hook) { F = finalF; x = finalX; }
    else {
      // hard cut into the main shot: start the move from the tiny first domino
      if (sh.id === 'main' && prevId !== 'main') { const f0 = frameFor(simAt(t)); lf = Math.log(f0.F); cx = f0.x; }
      const tg = sh.end ? { F: revealF, x: revealX } : frameFor(simAt(t));
      const kk = 1 - Math.exp(-(1 / 120) / (sh.end ? 1.1 : 0.45));
      lf += (Math.log(tg.F) - lf) * kk; cx += (tg.x - cx) * kk;
      F = Math.exp(lf); x = cx;
    }
    prevId = sh.id;
    cam.push({ F, x });
  }
  // the end hold continues smoothly from the main shot's last framing
  const camAt = (t) => {
    const i = clamp(Math.floor(t * 120), 0, cam.length - 2), f = clamp(t * 120 - i, 0, 1);
    let F = Math.exp(lerp(Math.log(cam[i].F), Math.log(cam[i + 1].F), f)), x = lerp(cam[i].x, cam[i + 1].x, f);
    const fovR = FOV * D2R, d = F / (2 * Math.tan(fovR / 2));
    const target = new THREE.Vector3(x, 0.36 * F, 0);
    const pos = new THREE.Vector3(x + Math.sin(AZ * D2R) * Math.cos(EL * D2R) * d, 0.36 * F + Math.sin(EL * D2R) * d, Math.cos(AZ * D2R) * Math.cos(EL * D2R) * d);
    return { pos, target, F };
  };
  // the main shot's last framing equals the finale framing (pull-back converges there), so the hook and the end match
  return { shots, total, shotAt, simAt, rateVideo, camAt, aAt, hAt, slam, strikes };
}
