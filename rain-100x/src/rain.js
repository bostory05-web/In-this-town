// Rain physics model. Drops are 2 mm water spheres (m = 3.35e-5 kg) falling at
// 9 m/s × multiplier. Heavy-rain flux (≈ 83 drops/m²/s) sets the hit rate on each
// surface; every hit's kinetic energy ½mv² decides what it does:
//   1×   9 m/s   0.0014 J  splash
//   10×  90 m/s  0.14 J    violent splash (would sting)
//   50×  450 m/s 3.4 J     paint chips + dents, glass cracks, rind punctures
//   100× 900 m/s 13.6 J    (≈ a water-jet cutter) dents everywhere, glass fails, melon bursts
import { mulberry32 } from './util.js';

export const DROP_M = (4 / 3) * Math.PI * 0.002 ** 3 * 1000;
export const STAGES = [
  { mult: 1, v0: 1.6, v1: 5.0 },
  { mult: 10, v0: 5.0, v1: 8.6 },
  { mult: 50, v0: 8.6, v1: 13.0 },
  { mult: 100, v0: 13.0, v1: 18.6 },
];
export const HOOK = { v0: 0, v1: 1.6 };     // flash-forward: 100× windshield failure
export const END = { v0: 18.6, v1: 21.2 };
export const TOTAL = END.v1;
const FLUX = 83;            // drops per m² per second (heavy rain)
const SAMPLE = 0.35;        // fraction of hits we resolve individually (rest is visual rain)

export const E_CHIP = 0.5, E_DENT = 3.0, E_GLASS = 2.0, E_RIND = 1.5;

// surfaces: sample(rng) -> {p:[x,y,z], n:[x,y,z]}, area
export const SURFACES = {
  hood: { area: 1.0 * 1.7, sample: (r) => ({ p: [1.25 + r() * 0.95, 0.935, (r() - 0.5) * 1.62], n: [0.06, 1, 0] }) },
  roof: { area: 1.25 * 1.45, sample: (r) => ({ p: [-0.9 + r() * 1.25, 1.46, (r() - 0.5) * 1.42], n: [0, 1, 0] }) },
  trunk: { area: 0.7 * 1.7, sample: (r) => ({ p: [-2.2 + r() * 0.65, 0.95, (r() - 0.5) * 1.62], n: [0, 1, 0] }) },
  glass: { area: 0.98 * 1.46, sample: (r) => { const u = r(); return { p: [0.35 + u * 0.85, 1.45 - u * 0.5, (r() - 0.5) * 1.46], n: [0.5, 0.86, 0] }; } },
  melon: { area: Math.PI * 0.17 ** 2, sample: (r) => { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 0.16; return { p: [2.5 + Math.cos(a) * rr, 0.56 + Math.sqrt(Math.max(0, 0.17 ** 2 - rr * rr)), 1.75 + Math.sin(a) * rr], n: [0, 1, 0] }; } },
  ground: { area: 30, sample: (r) => ({ p: [-3 + r() * 7.5, 0.002, -2.5 + r() * 6], n: [0, 1, 0] }) },
};

export function speedAt(t) {
  if (t < HOOK.v1) return 900;
  for (const s of STAGES) if (t < s.v1) return 9 * s.mult;
  return 0; // the end: rain has stopped
}
export function multAt(t) { if (t < HOOK.v1) return 100; for (const s of STAGES) if (t < s.v1) return s.mult; return 100; }

// every resolved hit, with its effect
export function buildHits() {
  const rng = mulberry32(2027);
  const hits = [];
  for (const s of STAGES) {
    const v = 9 * s.mult, E = 0.5 * DROP_M * v * v;
    for (const [name, sf] of Object.entries(SURFACES)) {
      const n = Math.round(FLUX * sf.area * (s.v1 - s.v0) * SAMPLE * (name === 'ground' ? 0.25 : 1));
      for (let i = 0; i < n; i++) {
        const t = s.v0 + rng() * (s.v1 - s.v0), { p, n: nn } = sf.sample(rng);
        let effect = 'splash';
        if (name === 'glass' && E >= E_GLASS) effect = 'crack';
        else if (name === 'melon' && E >= E_RIND) effect = 'pierce';
        else if (['hood', 'roof', 'trunk'].includes(name)) effect = E >= E_DENT ? 'dent' : E >= E_CHIP ? 'chip' : 'splash';
        hits.push({ t, p, n: nn, surf: name, E, mult: s.mult, effect, size: rng() });
      }
    }
  }
  hits.sort((a, b) => a.t - b.t);
  // failures: the windshield gives way after enough cracks at 100×; the melon bursts
  const glassCracks = hits.filter((h) => h.effect === 'crack');
  const shatterT = (glassCracks.find((h, i) => h.mult === 100 && i > 0 && glassCracks.filter((g) => g.t <= h.t).length > 55) || { t: 13.9 }).t;
  const melonT = (hits.filter((h) => h.effect === 'pierce' && h.mult === 100)[6] || { t: 13.6 }).t;
  return { hits, shatterT, melonT };
}

// simple ballistic fragments with ground bounce (deterministic function of time)
export function fragmentPos(f, t) {
  let { p, v } = f, dt = t;
  const g = 9.81;
  let x = p[0] + v[0] * dt, z = p[2] + v[2] * dt, y = p[1] + v[1] * dt - 0.5 * g * dt * dt;
  // first ground contact -> bounce once with restitution, then slide to rest
  if (y < f.floor) {
    const a = 0.5 * g, b = -v[1], c = f.floor - p[1];
    const tc = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
    const vy = -(v[1] - g * tc) * 0.25, rem = dt - tc;
    const slide = 1 - Math.exp(-rem * 3);
    x = p[0] + v[0] * tc + v[0] * 0.35 * slide / 3; z = p[2] + v[2] * tc + v[2] * 0.35 * slide / 3;
    y = Math.max(f.floor, f.floor + vy * rem - 0.5 * g * rem * rem);
  }
  return [x, y, z];
}
