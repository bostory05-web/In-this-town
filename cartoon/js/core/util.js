// Small maths kit: clamping, easing, keyframe tracks and seeded noise.
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, v) => clamp((v - a) / (b - a));
export const TAU = Math.PI * 2;

export const E = {
  lin: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  in3: (t) => t * t * t,
  out3: (t) => 1 - Math.pow(1 - t, 3),
  inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  backIn: (t) => { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; },
  elastic: (t) => (t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  bounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
  step: (t) => (t < 1 ? 0 : 1),
};

// Keyframe track. keys = [[time, value, easeName?], ...]; the ease belongs to the segment that ARRIVES at the key.
// Values may be numbers or arrays of numbers.
export function K(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = 'inOut'] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = (E[e] || E.inOut)(t1 === t0 ? 1 : (t - t0) / (t1 - t0));
      if (Array.isArray(v0)) return v0.map((a, j) => lerp(a, v1[j], u));
      return lerp(v0, v1, u);
    }
  }
  return keys[keys.length - 1][1];
}

// Step track: the value of the last key at or before t (for mouth shapes, hand shapes, flags).
export function S(t, keys) {
  let v = keys[0][1];
  for (const [kt, kv] of keys) if (t >= kt) v = kv;
  return v;
}

// 0..1 pulse that rises at a, holds, and falls at b (soft edges of width w).
export const win = (t, a, b, w = 0.1) => clamp(Math.min((t - a) / w + 1, (b - t) / w + 1));

export function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function hash2(a, b) { return hash(a * 57.31 + b * 113.97); }
// smooth 1D value noise in [-1, 1]
export function noise(x, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash(i + seed * 101.3), hash(i + 1 + seed * 101.3), u) * 2 - 1;
}

// Deterministic "natural" blinking: returns 0..1 lid closure. Blinks every ~2.5-4.5 s, each 0.16 s long.
export function autoBlink(t, seed = 0) {
  let k = Math.floor((t + seed * 1.7) / 3.3);
  for (let j = k - 1; j <= k; j++) {
    const at = j * 3.3 + hash(j + seed * 7) * 2.2 - seed * 1.7;
    const d = t - at;
    if (d >= 0 && d < 0.17) return Math.sin((d / 0.17) * Math.PI);
  }
  return 0;
}

export const mix3 = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
export const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
export function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const mixHex = (a, b, t) => rgb(mix3(hex(a), hex(b), clamp(t)));
