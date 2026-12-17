// The Second Envelope v2: motion. Pose-to-pose keyframes with eased in-betweens (anime style: hold a pose, then move
// quickly into the next one with a little overshoot), plus the life every standing figure gets: breathing, a small
// sway, the scarf in the wind, and a hand gesture while talking.
import { armReach, LOOKS } from '../anime/chars.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const ARMS = ['armL', 'armR'], LEGS = ['legL', 'legR'];
// an ease that settles with a small overshoot (u 0..1)
export const snap = (u) => { u = clamp(u); const c = 1.6; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

// blend two poses of the same character: numbers lerp, arms through their hand positions, legs by angle,
// everything else (eyes, brows, view, hold...) switches half way
export function blend(id, A, B, u) {
  if (u <= 0) return A; if (u >= 1) return B;
  const out = { ...(u < 0.5 ? A : B) };
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k], b = B[k];
    if (ARMS.includes(k)) {
      if (!a && !b) continue;
      const view = A.view === B.view ? (A.view || 'front') : (u < 0.5 ? A.view : B.view) || 'front', dir = (u < 0.5 ? A.dir : B.dir) || 1, key = k === 'armL' ? 'L' : 'R';
      const ra = armReach(id, a, key, view, dir, A), rb = armReach(id, b, key, view, dir, B);
      out[k] = { reach: [lerp(ra[0], rb[0], u), lerp(ra[1], rb[1], u)], flip: (u < 0.5 ? a : b)?.flip };
    } else if (LEGS.includes(k)) {
      const pa = a || {}, pb = b || {}; out[k] = { a: lerp(pa.a ?? 0.05, pb.a ?? 0.05, u), b: lerp(pa.b ?? 0, pb.b ?? 0, u) };
    } else if (typeof a === 'number' || typeof b === 'number') {
      if (k === 'turn' && A.view !== B.view) continue;
      const def = k === 'alpha' ? 1 : 0; out[k] = lerp(typeof a === 'number' ? a : def, typeof b === 'number' ? b : def, u);
    } else if (typeof a === 'boolean' || typeof b === 'boolean') {
      // sit / kneel / sweat... : a soft switch for crouch-like flags happens in the shot; here they flip half way
    }
  }
  return out;
}
// keyframes: list = [[time, pose, ease?], ...]; each pose holds until the next key's time - tr, then moves into it
export function keys(id, lt, list, tr = 0.35) {
  if (lt <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    const [t1, p1, e1] = list[i], d = e1?.tr ?? tr;
    if (lt < t1 - d) return list[i - 1][1];
    if (lt < t1) { const u = (lt - (t1 - d)) / d; return blend(id, list[i - 1][1], p1, (e1?.ease || snap)(u)); }
  }
  return list[list.length - 1][1];
}

// idle life: breathing (bob), a slow sway, a head micro-tilt, the scarf in the wind; skipped for walkers and still poses
export function life(P, t, seed) {
  if (P.still) return P;
  const walking = P.legL && P.legR && P.view === 'side' && P.bob !== undefined;
  const o = { ...P };
  if (!walking) {
    o.bob = (P.bob || 0) + 0.045 * Math.sin(t * 2.3 + seed * 3);
    o.lean = (P.lean || 0) + 0.012 * Math.sin(t * 0.7 + seed);
    o.tilt = (P.tilt || 0) + 0.022 * Math.sin(t * 0.9 + seed * 2);
    if (P.look === undefined && P.view !== 'side') { const k = Math.floor((t + seed * 5) / 2.1); o.look = [0, 0.18, -0.12, 0.05, -0.2][k % 5]; }
  }
  if (P.scarfWave === undefined) o.scarfWave = 0.3 + 0.3 * Math.sin(t * 2.1 + seed) + 0.1 * Math.sin(t * 5.3);
  return o;
}

// talk gestures: while a line plays the free hand comes up and moves with the speech; the head nods on stresses
export function gesture(id, P, lt, line, LN) {
  if (!line || !LN || P.noGesture) return P;
  const [, at] = line, dur = LN.dur, k = lt - at;
  const w = smooth(clamp(k / 0.35)) * (1 - smooth(clamp((k - dur - 0.1) / 0.45)));
  if (w <= 0) return P;
  const m = LN.m || [], i = Math.floor(k * 24) + 1; let env = 0; for (let j = i - 4; j <= i + 4; j++) env += m[j] || 0; env /= 9;
  const o = { ...P }; o.tilt = (P.tilt || 0) + w * (0.05 * env * Math.sin(k * 5.5) - 0.02);
  const view = P.view || 'front', dir = P.dir || 1, kid = LOOKS[id].build === 'kid', sc = kid ? 0.65 : 1;
  const free = (key) => !P['arm' + key] && !(P.hold && P.hold[key]);
  const key = P.gestureArm || (free('R') ? 'R' : free('L') ? 'L' : null); if (!key) return o;
  const side = key === 'L' ? -1 : 1, ph = Math.sin(k * 3.1 + (key === 'L' ? 1 : 0)), up = clamp(env * 1.6);
  const target = view === 'side' ? [dir * (1.25 + 0.35 * up + 0.1 * ph) * sc, (1.75 - 0.55 * up - 0.12 * ph) * sc]
    : [side * (-0.25 - 0.35 * up - 0.1 * ph) * sc, (1.85 - 0.6 * up - 0.15 * ph) * sc];
  const rest = armReach(id, P['arm' + key], key, view, dir, P);
  o['arm' + key] = { reach: [lerp(rest[0], target[0], w), lerp(rest[1], target[1], w)] };
  if (w > 0.5) o.openHand = key;
  return o;
}
