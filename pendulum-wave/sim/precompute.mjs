// Solve + calibrate pendulum lengths against the Rapier simulation, then record
// the final run. Writes build/sim.json.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { simulate, measure, solveLength, targetT, N, CYCLE, BASE, HZ, AMP } from '../src/sim.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let L = Array.from({ length: N }, (_, i) => solveLength(targetT(i)));
for (let it = 0; it < 4; it++) {
  const fr = await simulate(L, 12);
  const T = measure(fr);
  const err = T.map((t, i) => t / targetT(i) - 1);
  console.log(`iter ${it}: max period error ${(Math.max(...err.map(Math.abs)) * 100).toFixed(4)}%`);
  L = L.map((l, i) => l * Math.pow(targetT(i) / T[i], 2)); // T ~ sqrt(L)
}
const frames = await simulate(L, CYCLE + 3);
// loop check: angles at t and t+CYCLE should match
const k0 = Math.round(1.6 * HZ), k1 = Math.round((1.6 + CYCLE) * HZ);
const loopErr = Math.max(...frames[k0].map((a, i) => Math.abs(a - frames[k1][i]))) * 180 / Math.PI;
console.log('lengths (cm):', L.map((l) => (l * 100).toFixed(1)).join(' '));
console.log(`loop mismatch after ${CYCLE}s: ${loopErr.toFixed(3)} deg (amplitude ${(AMP * 180 / Math.PI).toFixed(0)} deg)`);
fs.writeFileSync(path.join(ROOT, 'build/sim.json'), JSON.stringify({ HZ, N, CYCLE, BASE, AMP, lengths: L, frames: frames.map((f) => Array.from(f, (v) => +v.toFixed(5))) }));
