// Directing helpers: actors (keys + life + lip-sync + follow-through), the camera, sets that are built when first needed.
import { clamp, lerp, noise1, smooth } from '../util.js';
import { track, life, dragOf, gait, merge, mixP } from './act.js';
import { figure, solve } from './rig.js';
import { SW, SH } from './stage.js';

export const ez = { io: (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, out: (x) => 1 - Math.pow(1 - clamp(x), 3), in: (x) => Math.pow(clamp(x), 2.4), lin: (x) => clamp(x), soft: (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back: (x) => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); } };
export const span = (t, a, b, e = 'io') => ez[e]((t - a) / (b - a));

// an actor: keys on the timeline; opts: seed, walk: (t) => ({x, run, k}) distance walked, mod(P, t) last changes
export function actor(id, keys, { base = {}, seed = 1, walk, mod, calm, still, lip } = {}) {
  const tr = track(keys, base), fn = (t) => { let P = tr(t); if (walk) { const w = walk(t); P = gait(P, w.x, { ...w, id }); } const L = lip ? lip(id, t) : null; P = life(P, t, seed, { talk: L, emph: L ? L.e : 0, calm, still, walking: walk ? 1 : 0 }); return mod ? mod(P, t) : P; };
  return { id, fn, draw(pen, t, x = 0, y = 0, dir = 1, hooks) { const P = fn(t), D = dragOf(id, fn, t, dir); pen.push(x, y); const k = figure(pen, id, P, D, dir, hooks); pen.pop(); return k; } };
}
// the camera: p position, l look-at, f field of view (vertical degrees), r roll; shake in metres
const V = (a, b, k) => Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : lerp(a, b, k);
export function shoot(cam, a, b, k = 0, { t = 0, shake = 0, drift = 0.012 } = {}) { const q = b ? { p: V(a.p, b.p ?? a.p, k), l: V(a.l, b.l ?? a.l, k), f: V(a.f ?? 34, b.f ?? a.f ?? 34, k), r: V(a.r ?? 0, b.r ?? a.r ?? 0, k) } : { f: 34, r: 0, ...a }; const d = drift, s = shake;
  const ox = noise1(t * 0.31 + 4) * d + noise1(t * 9.1) * s, oy = noise1(t * 0.27 + 9) * d + noise1(t * 8.3 + 5) * s; cam.fov = q.f; cam.position.set(q.p[0] + ox, q.p[1] + oy, q.p[2]); cam.up.set(0, 1, 0); cam.lookAt(q.l[0] + ox * 0.4, q.l[1] + oy * 0.4, q.l[2]); if (q.r) cam.rotateZ(q.r); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return q; }
// sets built on first use; only the last few stay in memory
export function lazy(builders, keep = 3) { const live = new Map(); return new Proxy({}, { get(_, n) { if (typeof n !== 'string' || !(n in builders)) return undefined; let s = live.get(n); if (s) { live.delete(n); live.set(n, s); return s; } s = builders[n](); live.set(n, s); while (live.size > keep) { const [o, q] = live.entries().next().value; q.dispose(); live.delete(o); } return s; }, ownKeys: () => Object.keys(builders), getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }); }
export { solve, merge, mixP };
