// The edit. ONE fixed camera for the entire video; shots only choose which
// round is shown and how video time maps to simulation time.
export const CAMERA = { pos: [0, 3.2, 12.56], target: [0, 3.2, 0], fov: 46 };

export function buildEdit() {
  const shots = [];
  let vt = 0;
  const add = (o) => { shots.push({ ...o, v0: vt, v1: vt + o.dur }); vt += o.dur; };
  // hook: flash-forward of the glass round — the Sun lane explodes at 0.19 s
  add({ id: 'hook', round: 1, s0: 0.0, s1: 0.28, dur: 1.3, hook: true });
  add({ id: 'setup1', round: 0, s0: 0, s1: 0, dur: 1.6, held: true, flashIn: true });
  add({ id: 'drop1', round: 0, s0: 0, s1: 3.2, dur: 6.4, results: true, timer: true });
  add({ id: 'setup2', round: 1, s0: 0, s1: 0, dur: 1.4, held: true, fadeIn: true });
  add({ id: 'drop2', round: 1, s0: 0, s1: 2.95, dur: 5.9, results: true, timer: true });
  add({ id: 'end', round: 1, s0: 2.95, s1: 3.25, dur: 3.4, results: true, end: true });
  const total = vt;
  const shotAt = (t) => { for (const s of shots) if (t < s.v1) return s; return shots[shots.length - 1]; };
  const simAt = (t, sh = shotAt(t)) => sh.s0 + (sh.s1 - sh.s0) * Math.min(1, Math.max(0, (t - sh.v0) / sh.dur));
  const videoTimesOf = (round, s) => shots.filter((sh) => sh.round === round && !sh.held && s >= sh.s0 && s < sh.s1).map((sh) => sh.v0 + ((s - sh.s0) / (sh.s1 - sh.s0)) * sh.dur);
  return { shots, total, shotAt, simAt, videoTimesOf };
}
