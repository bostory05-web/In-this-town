// Animation timeline: every scene's timing, gravity, slow-motion curve,
// objects, camera shots and captions. All times are video seconds.
import { PT } from './constants.js';
import { V, orbit } from './camera.js';
import { keyed, smooth, lerp, mulberry32 } from './util.js';

const C = V(0, PT, 0);
const PALETTE = ['#ff3b3b', '#ff8a1f', '#ffd21f', '#2fd06a', '#2f8cff', '#9b5cff', '#ff4fa8', '#20d3c2'];

// Place an object so that its *bottom* is `drop` metres above the platform.
function obj(o, x, drop, z) {
  const half = o.shape === 'ball' ? o.r : o.shape === 'cyl' ? o.h / 2 : o.size[1] / 2;
  return { ...o, pos: [x, PT + drop + half, z] };
}
const rubber = (r, color) => ({ shape: 'ball', r, mat: 'rubber', color });
const tennis = (r = 0.2) => ({ shape: 'ball', r, mat: 'tennis' });
const steel = (r = 0.18) => ({ shape: 'ball', r, mat: 'steel' });
const steelCyl = () => ({ shape: 'cyl', r: 0.17, h: 0.24, mat: 'steel' });
const box = (mat, s, rotY = 0.35) => ({ shape: 'box', size: Array.isArray(s) ? s : [s, s, s], mat, rot: [0, rotY, 0] });

function lineup() {
  return [
    obj({ ...rubber(0.22, '#ff3b3b'), id: 'rubber' }, -1.2, 2.0, 0),
    obj({ ...tennis(0.2), id: 'tennis' }, -0.6, 2.0, 0),
    obj({ ...box('wood', 0.38, 0.3), id: 'wood' }, 0, 2.0, 0),
    obj({ ...box('glass', 0.36, -0.25), id: 'glass' }, 0.6, 2.0, 0),
    obj({ ...steel(0.18), id: 'steel' }, 1.2, 2.0, 0),
  ].map((o) => ({ ...o, release: 0.6 }));
}

function grid3(list, drop = 2.0, spacing = 0.95, release = 0.7) {
  const out = [];
  let k = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const o = list[k++];
    out.push({ ...obj(o, i * spacing, drop, j * spacing), release });
  }
  return out;
}

function finaleObjects() {
  const rng = mulberry32(2024);
  const out = [];
  const N = 8, sp = 0.37;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i - (N - 1) / 2) * sp, z = (j - (N - 1) / 2) * sp;
    const r = rng();
    let o;
    if (r < 0.26) o = rubber(0.13 + rng() * 0.04, PALETTE[Math.floor(rng() * PALETTE.length)]);
    else if (r < 0.34) o = tennis(0.14);
    else if (r < 0.48) o = steel(0.11 + rng() * 0.03);
    else if (r < 0.66) o = box('wood', 0.27, rng() * 1.5);
    else if (r < 0.83) o = box('glass', 0.25, rng() * 1.5);
    else o = box('concrete', [0.28, 0.22, 0.28], rng() * 1.5);
    const drop = 2.0 + rng() * 2.7;
    out.push({ ...obj(o, x, drop, z), release: 2.4 });
  }
  return out;
}

// gravity display value: roll from previous value to new value at segment start
const roll = (from, to, dur = 0.55) => (u) => Math.exp(lerp(Math.log(from), Math.log(to), smooth(u / dur)));

export const SEGMENTS = [
  {
    id: 'hook', start: 0, end: 3, g: 1, seed: 1, hud: false,
    display: () => 1,
    timescale: [[0, 1], [1.3, 1], [1.45, 0.3], [2.25, 0.3], [2.6, 1]],
    objects: () => [{ ...obj(rubber(0.24, '#ff3b3b'), 0, 1.75, 0), id: 'ball', release: 1.0, bob: true }],
    shots: [
      { from: 0, id: 'hookA', fn: (u, cx) => {
        const b = cx.pos('ball');
        if (u < 1.0) return { pos: V(0.38, b.y + 0.12, 1.55 - 0.25 * u), target: b, fov: 40 };
        const s = smooth((u - 1.0) / 1.3);
        return { pos: V(0.38 + 0.9 * s, lerp(b.y + 0.12, PT + 1.25, s), 1.3 + 2.9 * s), target: V(b.x, Math.max(b.y, PT + 0.35) * 0.85 + (PT + 0.6) * 0.15, b.z), fov: lerp(40, 44, s), smooth: 0.06 };
      } },
    ],
  },
  {
    id: 'ones', start: 3, end: 8, g: 1, seed: 2, hud: true,
    display: () => 1,
    stat: 'NORMAL EARTH GRAVITY',
    timescale: [[0, 1], [0.95, 1], [1.1, 0.35], [2.4, 0.35], [2.7, 1]],
    objects: () => {
      const rng = mulberry32(5);
      return PALETTE.slice(0, 6).map((c, i) => {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        return { ...obj(rubber(0.16 + rng() * 0.08, c), Math.cos(a) * 0.8, 1.9 + rng() * 0.7, Math.sin(a) * 0.8), release: 0.4 + i * 0.06 };
      });
    },
    shots: [
      { from: 0, id: 'onesA', fn: (u) => ({ pos: orbit(C, 6.9 - u * 0.5, -14, PT + 2.5), target: V(0, PT + 1.4, 0), fov: 42 }) },
      { from: 0.95, id: 'onesB', fn: (u) => ({ pos: V(1.7 - 0.2 * (u - 0.95), PT + 0.32, 2.45), target: V(0.15, PT + 0.5, 0), fov: 40 }) },
      { from: 2.7, id: 'onesC', fn: (u) => ({ pos: orbit(C, 6.2, 18 + (u - 2.7) * 6, PT + 2.1), target: V(0, PT + 0.75, 0), fov: 42 }) },
    ],
  },
  {
    id: 'g2', start: 8, end: 11, g: 2, seed: 3, hud: true, display: roll(1, 2), stat: 'IMPACT SPEED ×1.4',
    timescale: [[0, 1], [0.95, 1], [1.05, 0.4], [1.8, 0.4], [2.1, 1]],
    objects: lineup,
    shots: [{ from: 0, id: 'g2A', fn: (u) => ({ pos: orbit(C, 6.7, -4 + u * 4, PT + 2.3), target: V(0, PT + 1.2, 0), fov: 42 }) }],
  },
  {
    id: 'g5', start: 11, end: 14, g: 5, seed: 4, hud: true, display: roll(2, 5), stat: 'IMPACT SPEED ×2.2',
    timescale: [[0, 1], [0.8, 1], [0.88, 0.3], [1.7, 0.3], [2.0, 1]],
    objects: lineup,
    shots: [{ from: 0, id: 'g5A', fn: (u) => ({ pos: orbit(C, 6.4, 32 - u * 5, PT + 1.7), target: V(0, PT + 1.05, 0), fov: 42 }) }],
  },
  {
    id: 'g10', start: 14, end: 17, g: 10, seed: 5, hud: true, display: roll(5, 10), stat: 'IMPACT SPEED ×3.2',
    breakCaptions: true,
    timescale: [[0, 1], [0.7, 1], [0.78, 0.15], [1.9, 0.15], [2.3, 1]],
    objects: lineup,
    shots: [{ from: 0, id: 'g10A', fn: (u) => ({ pos: orbit(V(0.2, PT, 0), 5.3 - u * 0.3, -22 + u * 4, PT + 0.6), target: V(0.25, PT + 0.95, 0), fov: 44 }) }],
  },
  {
    id: 'g20', start: 17, end: 21, g: 20, seed: 6, hud: true, display: roll(10, 20), stat: 'IMPACT SPEED ×4.5', breakCaptions: true,
    timescale: [[0, 1], [0.66, 1], [0.72, 0.12], [3.0, 0.12], [3.4, 1]],
    objects: () => grid3([
      box('wood', 0.42), box('glass', 0.36), steel(0.18),
      rubber(0.2, '#2f8cff'), box('concrete', [0.46, 0.32, 0.46]), box('wood', 0.42, -0.4),
      steel(0.2), box('glass', 0.36, 0.6), rubber(0.2, '#ffd21f'),
    ]),
    shots: [
      { from: 0, id: 'g20A', fn: (u) => ({ pos: V(0, PT + 4.4 - u * 0.4, 6.1), target: V(0, PT + 1.25, 0), fov: 45 }) },
      { from: 1.65, id: 'g20B', fn: (u) => ({ pos: orbit(C, 4.7 - (u - 1.65) * 0.2, 22, PT + 0.45), target: V(0, PT + 0.6, 0), fov: 48 }) },
    ],
  },
  {
    id: 'g50', start: 21, end: 25, g: 50, seed: 7, hud: true, display: roll(20, 50), stat: 'IMPACT SPEED ×7.1', breakCaptions: true,
    timescale: [[0, 1], [0.66, 1], [0.72, 0.07], [3.0, 0.07], [3.4, 1]],
    objects: () => grid3([
      box('concrete', [0.46, 0.32, 0.46]), steelCyl(), box('wood', 0.42),
      box('glass', 0.36), box('concrete', [0.5, 0.34, 0.5], 0.8), rubber(0.21, '#2fd06a'),
      box('wood', 0.42, -0.5), steel(0.2), box('concrete', [0.46, 0.32, 0.46], -0.3),
    ]),
    shots: [
      { from: 0, id: 'g50W', fn: (u) => ({ pos: orbit(C, 7.2, -30 + u * 3, PT + 3.0), target: V(0, PT + 1.6, 0), fov: 44 }) },
      { from: 1.55, id: 'g50A', fn: (u) => ({ pos: orbit(C, 5.0, -30 + (u - 1.55) * 7, PT + 0.8), target: V(0, PT + 0.75, 0), fov: 46 }) },
    ],
  },
  {
    id: 'g100', start: 25, end: 29, g: 100, seed: 8, hud: true, display: roll(50, 100), stat: 'IMPACT SPEED ×10', breakCaptions: true,
    timescale: [[0, 1], [0.66, 1], [0.72, 0.05], [3.0, 0.05], [3.4, 1]],
    objects: () => grid3([
      box('wood', 0.42), rubber(0.21, '#ff8a1f'), box('glass', 0.36),
      box('concrete', [0.46, 0.32, 0.46]), steel(0.3), box('concrete', [0.46, 0.32, 0.46], 0.7),
      box('glass', 0.36, 0.4), tennis(0.2), box('wood', 0.42, 0.9),
    ]),
    shots: [
      { from: 0, id: 'g100A', fn: (u) => ({ pos: V(0.4, PT + 2.6 - u * 0.3, 7.2), target: V(0, PT + 1.75, 0), fov: 45 }) },
      { from: 1.6, id: 'g100B', fn: (u) => ({ pos: orbit(C, 3.9 - (u - 1.6) * 0.15, -16, PT + 0.38), target: V(0, PT + 0.5, 0), fov: 52 }) },
    ],
  },
  {
    id: 'finale', start: 29, end: 40, g: 100, seed: 9, hud: true, freezeAt: 4.6, finale: true,
    display: (u) => {
      if (u < 0.6) return Math.exp(lerp(Math.log(100), 0, smooth(u / 0.35)));
      if (u < 2.1) return Math.exp(lerp(0, Math.log(100), Math.pow(smooth((u - 0.6) / 1.5), 1.25)));
      return 100;
    },
    stat: (u) => (u < 0.6 ? 'FIELD RESET' : u < 2.1 ? 'CHARGING FIELD…' : '64 OBJECTS · 100× GRAVITY'),
    timescale: [[0, 1], [2.36, 1], [2.42, 0.04], [4.6, 0.04]],
    objects: finaleObjects,
    shots: [
      { from: 0, id: 'finA', fn: (u) => ({ pos: orbit(C, 9.8 - u * 0.5, -6 + u * 3, PT + 3.3), target: V(0, PT + 2.5, 0), fov: 44 }) },
      { from: 2.42, id: 'finB', fn: (u) => { const s = smooth((u - 2.42) / 2.0); return { pos: orbit(C, 7.6 - s * 0.6, -20 + s * 4, PT + lerp(2.3, 1.3, s)), target: V(0, PT + lerp(2.2, 0.75, s), 0), fov: 46, smooth: 0.2 }; } },
      { from: 4.6, id: 'finC', fn: (u) => { const s = smooth((u - 4.6) / 6.0); return { pos: orbit(C, 7.0 - s * 0.6, -16 + s * 52, PT + 1.3 + s * 1.2), target: V(0, PT + 0.75 + s * 0.2, 0), fov: 46, smooth: 0.5 }; } },
    ],
  },
];

export function segmentAt(t) {
  for (const s of SEGMENTS) if (t >= s.start && t < s.end) return s;
  return SEGMENTS[SEGMENTS.length - 1];
}

export function timescaleAt(seg, u) {
  if (seg.freezeAt !== undefined && u >= seg.freezeAt) return 0;
  return keyed(seg.timescale, u);
}

export function shotAt(seg, u) {
  let s = seg.shots[0];
  for (const sh of seg.shots) if (u >= sh.from) s = sh;
  return s;
}
