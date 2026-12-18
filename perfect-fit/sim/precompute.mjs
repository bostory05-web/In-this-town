// Runs the Rapier simulation for every station once (Node) and writes build/sim.json,
// which the renderer bundles. node sim/precompute.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { simulateStation, STATIONS, HZ } from '../src/sim.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = { HZ, stations: [] };
for (const st of STATIONS) {
  const t0 = Date.now();
  // try the designed release first, then nearby settings (pieces at a 3 mm fit are sensitive)
  const tries = [{}];
  for (const dyaw of [0, 0.02, -0.02, 0.04]) for (const ddx of [0, 0.002, -0.002, 0.004]) for (const cl of [0, 0.0005]) if (dyaw || ddx || cl) tries.push({ yaw: st.yaw + dyaw, dx: st.dx + ddx, clearance: st.clearance + cl });
  let r = null, used = null;
  for (const t of tries) { const cand = { ...st, ...t }; r = await simulateStation(cand, st.id === 'jigsaw' ? 2.3 : 1.9); if (r.through !== null) { used = cand; break; } }
  if (!used) throw new Error(`${st.id} did not pass through`);
  Object.assign(st, used);
  out.stations.push({ id: st.id, color: st.color, clearance: st.clearance, through: r.through, entered: r.entered, events: r.events, hole: r.hole, outline: r.outline,
    frames: r.frames.map((f) => Array.from(f, (v) => +v.toFixed(5))) });
  console.log(`${st.id.padEnd(9)} entered ${r.entered.toFixed(3)} through ${r.through.toFixed(3)}  yaw ${st.yaw} dx ${st.dx} clearance ${st.clearance} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build/sim.json'), JSON.stringify(out));
