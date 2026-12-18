// Timeline. ONE fixed camera. Each station: plate slides in while the gripper
// lowers the piece, release, then the simulated fit (gentle slow motion; the final
// jigsaw gets extra slow motion right as it slips in).
export const CAMERA = { pos: [0, 1.18, 1.98], target: [0, 0.0, 0], fov: 30 };
export const TRANS = 0.45;

export function buildEdit(sim) {
  const S = sim.stations;
  const shots = [];
  let vt = 0;
  const jig = S.length - 1;
  // hook: the jigsaw fighting the chamfer
  shots.push({ id: 'hook', st: jig, keys: [[0, 0.32], [1.5, 0.95]], v0: 0, v1: 1.5, hook: true });
  vt = 1.5;
  S.forEach((st, i) => {
    const tr = { id: `in${i}`, st: i, trans: true, v0: vt, v1: vt + TRANS };
    shots.push(tr); vt += TRANS;
    const end = st.through + 0.32;
    let keys;
    if (i === jig) {
      const a = st.entered - 0.12, b = st.through + 0.05;
      keys = [[0, 0], [a / 0.5, a], [a / 0.5 + (b - a) / 0.22, b], [a / 0.5 + (b - a) / 0.22 + (end - b) / 0.5, end]];
    } else keys = [[0, 0], [end / 0.6, end]];
    const dur = keys[keys.length - 1][0];
    shots.push({ id: `fit${i}`, st: i, keys: keys.map(([u, s]) => [u, s]), v0: vt, v1: vt + dur, slow: i === jig });
    vt += dur;
  });
  shots.push({ id: 'end', st: jig, keys: [[0, S[jig].through + 0.32], [2.3, S[jig].through + 0.6]], v0: vt, v1: vt + 2.3, end: true });
  vt += 2.3;
  const total = vt;
  const shotAt = (t) => shots.find((s) => t < s.v1) || shots[shots.length - 1];
  const simAt = (t, sh = shotAt(t)) => {
    if (sh.trans) return 0;
    const u = t - sh.v0, k = sh.keys;
    for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return k[i - 1][1] + ((u - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
    return k[k.length - 1][1];
  };
  const rateAt = (t, sh = shotAt(t)) => { if (sh.trans) return 1; const u = t - sh.v0, k = sh.keys; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return (k[i][1] - k[i - 1][1]) / (k[i][0] - k[i - 1][0]); return 1; };
  const videoTimesOf = (stIdx, s) => shots.filter((sh) => sh.st === stIdx && !sh.trans).flatMap((sh) => { const k = sh.keys; for (let i = 1; i < k.length; i++) if (s >= k[i - 1][1] && s < k[i][1]) return [sh.v0 + k[i - 1][0] + ((s - k[i - 1][1]) / (k[i][1] - k[i - 1][1])) * (k[i][0] - k[i - 1][0])]; return []; });
  return { shots, total, shotAt, simAt, rateAt, videoTimesOf };
}
