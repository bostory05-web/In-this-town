// Shared pieces for Episode 2 "Counting Sheep" (16:9): shot wrappers for each set, Mr. Doddle in bed,
// counting numbers, thought bubbles, the footstool hurdle, dizzy stars, Z's, feathers and sheep paths.
import { drawDoddle, pose, EXPR, walk, headPos, toTorso } from '../../characters/doddle.js';
import { drawMuffin } from '../../characters/muffin.js';
import { drawSheep, sheepMouth } from '../../characters/sheep.js';
import * as BR from '../../sets/bedroom.js';
import * as EX from '../../sets/exterior.js';
import * as RF from '../../sets/rooftop.js';
import { lightTint, drawSky, drawStars, drawMoon, drawCloud, drawHills } from '../../sets/sky.js';
import { camera, tinted, vignette, iris, flash, shake, wash } from '../../core/film.js';
import { K, S, E, clamp, lerp, autoBlink, noise, win, hash } from '../../core/util.js';
import { oval, stroke, blob, glow, rrect, tube, INK, lw } from '../../core/ink.js';

export { drawDoddle, pose, EXPR, walk, headPos, toTorso, drawMuffin, drawSheep, sheepMouth, BR, EX, RF, lightTint, drawSky, drawStars, drawMoon, drawCloud, drawHills,
  camera, tinted, vignette, iris, flash, shake, wash, K, S, E, clamp, lerp, autoBlink, noise, win, hash, oval, stroke, blob, glow, rrect, tube, INK };

// the cartoon lettering face (numbers only: the film has no words)
const buf = await (await fetch(new URL('../../../fonts/luckiest.woff2', import.meta.url))).arrayBuffer();
const FONT = new FontFace('Lucky', buf); await FONT.load(); document.fonts.add(FONT);

export const NIGHT = { night: 1, dark: 0, dawn: 0, day: 0.22 }; // a touch brighter than Ep1: it's a long watch
export const breathe = (t, a = 1) => Math.sin(t * 2.1) * a;
// keyframe a pose-ish object: every key in obj is a K() track
export const tw = (t, keys) => K(t, keys);

// ---------------- sets ----------------
export function bedroomShot(ctx, cam, st, t, chars, over, vig = 0.4) {
  tinted(ctx, lightTint(st.L), (c) => camera(c, cam, () => {
    BR.base(c, st, t);
    chars && chars(c);
    BR.quilt(c, st, t);
    over && over(c);
  }));
  camera(ctx, cam, () => BR.lights(ctx, st, t));
  if (st.top) camera(ctx, cam, () => st.top(ctx)); // untinted overlays (numbers, bubbles)
  vignette(ctx, vig);
}
export function outShot(ctx, SET, cam, st, t, chars, top, vig = 0.35) {
  const L = lightTint(st.L);
  camera(ctx, cam, () => SET.sky(ctx, st, t));
  if (st.skyExtra) camera(ctx, cam, () => st.skyExtra(ctx));
  tinted(ctx, L, (c) => camera(c, cam, () => SET.far(c, st, t)));
  camera(ctx, cam, () => SET.farLights(ctx, st, t));
  tinted(ctx, L, (c) => camera(c, cam, () => { SET.near(c, st, t); chars && chars(c); }));
  camera(ctx, cam, () => SET.lights(ctx, st, t));
  if (top) camera(ctx, cam, () => top(ctx));
  vignette(ctx, vig);
}

// Mr. Doddle lying in bed (seen from the foot of the bed): body under the quilt, hands resting on top.
export function bedDoddle(...o) {
  return pose({ x: 1000, y: 1652, s: 1, legsHidden: true, shadow: false,
    armL: { to: [-58, -78], hand: 'mitt', ha: 0.4 }, armR: { to: [58, -78], hand: 'mitt', ha: 0.4 } }, ...o);
}
export function drawBed(c, P, t, which) { drawDoddle(c, { ...P, part: which }, t); }

// ---------------- lettering ----------------
// A counting number that pops, floats up and fades. age in seconds since it appeared.
export function num(ctx, n, x, y, age, size = 96, col = '#FFE600') {
  if (age < 0 || age > 1.5) return;
  const sc = K(age, [[0, 0.2], [0.16, 1.3, 'out'], [0.32, 1, 'inOut']]);
  const a = 1 - clamp((age - 1.0) / 0.5);
  ctx.save(); ctx.translate(x, y - age * 50); ctx.scale(sc, sc); ctx.rotate(Math.sin(n * 2.3) * 0.12);
  ctx.globalAlpha *= a;
  ctx.font = `${size}px Lucky`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2; ctx.strokeStyle = INK; ctx.strokeText(String(n), 0, 0);
  ctx.fillStyle = col; ctx.fillText(String(n), 0, 0);
  ctx.restore();
}
// many numbers: list of [time, n]
export function nums(ctx, list, t, x, y, size) { for (const [t0, n, dx = 0, dy = 0] of list) num(ctx, n, x + dx, y + dy, t - t0, size); }
// floating Z's
export function zzz(ctx, x, y, t, a = 1, s = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.font = `${60 * s}px Lucky`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const u = ((t * 0.5 + i / 3) % 1);
    ctx.globalAlpha = a * Math.sin(u * Math.PI);
    const zx = x + u * 70 * s + Math.sin(u * 6 + i) * 10 * s, zy = y - u * 160 * s, sz = 0.6 + u * 0.7;
    ctx.save(); ctx.translate(zx, zy); ctx.scale(sz, sz); ctx.rotate(-0.2);
    ctx.lineWidth = 10 * s; ctx.strokeStyle = INK; ctx.strokeText('Z', 0, 0); ctx.fillStyle = '#dfe6ff'; ctx.fillText('Z', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}
// dizzy stars circling a head
export function dizzy(ctx, x, y, t, a = 1, r = 90) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  for (let i = 0; i < 4; i++) {
    const ang = t * 5 + i * Math.PI / 2, sx = x + Math.cos(ang) * r, sy = y + Math.sin(ang) * r * 0.3;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 4);
    const P = []; for (let k = 0; k < 10; k++) { const rr = k % 2 ? 9 : 22; P.push([Math.cos(k * Math.PI / 5) * rr, Math.sin(k * Math.PI / 5) * rr]); }
    blob(ctx, P, '#ffe14d', { tension: 0, w: 4 });
    ctx.restore();
  }
  ctx.restore();
}
// cartoon impact puff / dust
export function puff(ctx, x, y, age, s = 1, col = '#f4f0e6') {
  if (age < 0 || age > 0.7) return;
  const u = age / 0.7;
  ctx.save(); ctx.globalAlpha *= 1 - u;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3, d = (30 + 90 * E.out(u)) * s;
    oval(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.45, (26 - 10 * u) * s, (22 - 8 * u) * s, col, { w: 4, n: 9 });
  }
  ctx.restore();
}
// impact star lines
export function bang(ctx, x, y, age, s = 1) {
  if (age < 0 || age > 0.3) return;
  const u = age / 0.3;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, r0 = (40 + 40 * u) * s, r1 = (80 + 70 * u) * s;
    stroke(ctx, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], 6, { alpha: 1 - u });
  }
}
// feathers drifting down from a burst at (x, y)
export function feathers(ctx, x, y, age, n = 8, seed = 1) {
  if (age < 0 || age > 3.5) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i * 3.3 + seed) * Math.PI * 2, sp = 120 + hash(i * 5.1 + seed) * 160;
    const out = E.out(clamp(age / 0.5));
    const fx = x + Math.cos(a) * sp * out + Math.sin(age * 3 + i) * 30 * clamp(age - 0.4), fy = y + Math.sin(a) * sp * 0.6 * out + Math.max(0, age - 0.4) * 90;
    ctx.save(); ctx.globalAlpha *= 1 - clamp((age - 2.8) / 0.7); ctx.translate(fx, fy); ctx.rotate(Math.sin(age * 4 + i) * 0.8);
    blob(ctx, [[-22, 0], [-6, -8], [22, -3], [6, 7]], '#fffdf6', { w: 3.5, tension: 0.8 });
    stroke(ctx, [[-24, 1], [20, -2]], 2.2, { alpha: 0.6 });
    ctx.restore();
  }
}
// motion lines behind something moving (dir = angle of travel)
export function speedLines(ctx, x, y, ang, a = 1, len = 120) {
  if (a <= 0) return;
  for (let i = -2; i <= 2; i++) {
    const ox = -Math.cos(ang) * (60 + Math.abs(i) * 20), oy = -Math.sin(ang) * (60 + Math.abs(i) * 20);
    const px = -Math.sin(ang) * i * 34, py = Math.cos(ang) * i * 34;
    stroke(ctx, [[x + ox + px, y + oy + py], [x + ox + px - Math.cos(ang) * len, y + oy + py - Math.sin(ang) * len]], 5, { alpha: a * 0.7 });
  }
}
// the bright idea: a light bulb that pops on above a head
export function bulb(ctx, x, y, age, s = 1) {
  if (age < 0 || age > 1.6) return;
  const sc = K(age, [[0, 0], [0.15, 1.25, 'out'], [0.3, 1]]) * s, a = 1 - clamp((age - 1.3) / 0.3);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, 0, -10, 140, 'rgba(255,240,150,0.7)', 1, 0.2); ctx.restore();
  oval(ctx, 0, -14, 40, 44, '#fff27a', { w: 5, hi: 'rgba(255,255,255,0.9)', hs: [10, 10] });
  rrect(ctx, -18, 24, 36, 28, 6, '#b8bcc8', { w: 4.5 });
  for (let i = 0; i < 8; i++) { const a2 = -Math.PI / 2 + (i - 3.5) * 0.4; stroke(ctx, [[Math.cos(a2) * 58, -14 + Math.sin(a2) * 58], [Math.cos(a2) * 80, -14 + Math.sin(a2) * 80]], 5); }
  ctx.restore();
}

// ---------------- thought bubble ----------------
// a cloud-edged bubble centred (x, y) of size (w, h), scale a (0..1 grows in), tail circles toward (tx, ty);
// inner(ctx) draws the dream inside, clipped.
export function bubble(ctx, x, y, w, h, a, tx, ty, inner, t = 0) {
  if (a <= 0.01) return;
  ctx.save();
  // tail
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) / 4, r = (10 + i * 7) * a;
    const bx = lerp(tx, x - w * 0.25, u), by = lerp(ty, y + h * 0.42, u);
    if (a > u * 0.8) oval(ctx, bx, by, r, r * 0.85, '#ffffff', { w: 4.5, n: 10 });
  }
  ctx.translate(x, y); ctx.scale(a, a);
  const circ = [];
  const n = 14;
  for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; circ.push([Math.cos(an) * w * 0.46, Math.sin(an) * h * 0.44, Math.min(w, h) * (i % 2 ? 0.16 : 0.19)]); }
  ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = lw(ctx, 6) * 2;
  for (const [cx, cy, r] of circ) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.48, h * 0.46, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const [cx, cy, r] of circ) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.48, h * 0.46, 0, 0, 7); ctx.fill();
  ctx.restore();
  // dream inside
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, w * 0.45, h * 0.42, 0, 0, 7); ctx.clip();
  inner && inner(ctx);
  ctx.restore();
  ctx.restore();
}
// the classic dream: a green hill under a pastel sky, a little fence, things jumping it in a loop.
// jumps: [[t0, what, n]] — what: 'sheep'|'cat'|'doddle'|'stuck'; each jump lasts 1.2 s, crossing left to right.
export function dream(ctx, w0, h0, t, jumps, o = {}) {
  const k = h0 / 560; ctx.save(); ctx.scale(k, k); const w = w0 / k, h = h0 / k;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, o.sky0 || '#bfe3ff'); g.addColorStop(1, o.sky1 || '#fff3d6');
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  oval(ctx, -w * 0.3, -h * 0.25, 40, 40, '#fff6c8', { w: 4, n: 12 });
  drawCloud(ctx, w * 0.2, -h * 0.28, 0.5, '#ffffff', 1);
  blob(ctx, [[-w * 0.6, h * 0.6], [-w * 0.6, h * 0.12], [-w * 0.2, h * 0.04], [w * 0.2, h * 0.06], [w * 0.6, h * 0.14], [w * 0.6, h * 0.6]], '#8fd17e', { w: 5, shade: '#74b866', sh: [0, -14] });
  const gy = h * 0.2;
  // fence
  for (const fx of [-50, 50]) rrect(ctx, fx - 9, gy - 90, 18, 96, 4, '#c98d58', { w: 4.5 });
  for (const fy of [gy - 70, gy - 34]) rrect(ctx, -80, fy - 8, 160, 16, 4, '#d9a066', { w: 4.5 });
  const showN = o.nums !== false;
  for (const [t0, what, n, x0 = -w * 0.55, x1 = w * 0.55] of jumps) {
    const u = (t - t0) / 1.2;
    if (u < 0 || u > 1) continue;
    let x = lerp(x0, x1, u), y = gy - Math.sin(clamp((u - 0.25) / 0.5) * Math.PI) * 150, tuck = win(u, 0.25, 0.75, 0.08);
    if (what === 'stuck') { // hits the fence top and tumbles over it
      x = lerp(x0, 0, clamp(u / 0.45)) + (u > 0.45 ? (u - 0.45) * 380 : 0);
      y = gy - Math.sin(clamp((u - 0.25) / 0.4) * Math.PI * 0.62) * 120 + (u > 0.6 ? (u - 0.6) * 260 : 0);
    }
    const rot = what === 'stuck' ? K(u, [[0.45, 0], [0.8, 2.4]]) : (tuck ? Math.cos(clamp((u - 0.25) / 0.5) * Math.PI) * -0.3 : 0);
    if (what === 'cat') drawMuffin(ctx, { x, y, s: 0.7, mode: 'walk', phase: u * 4, eyes: 'half' }, t);
    else if (what === 'doddle') drawDoddle(ctx, pose({ x, y, s: 0.42, rot, ...(tuck ? { crouch: 20, armL: { a: 2.2, b: -0.4, hand: 'open' }, armR: { a: 2.2, b: -0.4, hand: 'open' } } : walk(u * 6, 22, 20)), face: { ...EXPR.happy }, shadow: false }), t);
    else drawSheep(ctx, { x, y, s: 0.75, mode: tuck ? 'jump' : 'walk', phase: u * 4, tuck: 1, rot, eyes: 1, mouth: what === 'stuck' ? 'o' : 'smile', shadow: false, seed: n }, t);
    if (showN && n != null) num(ctx, n, 0, -h * 0.25, (t - t0) - 0.6, 70);
  }
  ctx.restore();
}

// ---------------- props ----------------
// a wooden footstool: the hurdle. (x, y) = floor under its middle. tip: rotation when knocked.
export function stool(ctx, x, y, s = 1, tip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tip); ctx.scale(s, s);
  for (const lx of [-70, 70]) tube(ctx, [[lx, -70], [lx * 1.1, 0]], 18, '#a8713f', { w: 5 });
  blob(ctx, [[-100, -100], [100, -100], [104, -70], [-104, -70]], '#c98d58', { tension: 0.3, w: 5.5, shade: '#9c653c', sh: [0, -8] });
  blob(ctx, [[-88, -112], [88, -112], [96, -96], [-96, -96]], '#d65f6e', { tension: 0.6, w: 4.5 }); // cushion
  ctx.restore();
}

// ---------------- motion helpers ----------------
// a sheep path: list of segments [t, x, y, kind] where kind of the segment that *ends* at this key:
// 'walk' (trot), 'jump' (arc, height h), 'hop'. Returns {x, y, mode, phase, tuck, rot, flip}.
export function path(t, keys, o = {}) {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], mode: o.rest || 'stand', phase: 0, tuck: 0, flip: o.flip || 1 };
  for (let i = 1; i < keys.length; i++) {
    const [t0, x0, y0] = keys[i - 1], [t1, x1, y1, kind = 'walk', h = 300] = keys[i];
    if (t > t1) continue;
    const u = (t - t0) / (t1 - t0);
    const flip = x1 < x0 ? -1 : x1 > x0 ? 1 : (o.flip || 1);
    if (kind === 'jump' || kind === 'hop') {
      const x = lerp(x0, x1, u), y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * h;
      return { x, y, mode: 'jump', tuck: clamp(Math.sin(u * Math.PI) * 1.6), rot: (u - 0.5) * 0.5 * flip, phase: 0, flip };
    }
    if (kind === 'still') return { x: x0, y: y0, mode: o.rest || 'stand', phase: 0, tuck: 0, flip: o.flip || 1 };
    return { x: lerp(x0, x1, u), y: lerp(y0, y1, u), mode: 'walk', phase: (t - t0) * (o.cadence || 2.6), tuck: 0, flip };
  }
  const L = keys[keys.length - 1];
  return { x: L[1], y: L[2], mode: o.rest || 'stand', phase: 0, tuck: 0, flip: o.flip || 1 };
}
// landing squash: 1 normally, squashes briefly after time tl
export const land = (t, tl, amt = 0.25) => 1 - amt * Math.sin(clamp((t - tl) / 0.22) * Math.PI) * (t > tl ? 1 : 0);
// Doddle walking between x keys: [[t, x], ...] -> {x, w (walk pose bits), moving, flip}
export function stroll(t, keys, stride = 26, speed = 2.0) {
  const x = K(t, keys.map(([a, b]) => [a, b, 'lin']));
  let moving = false, dir = 1;
  for (let i = 1; i < keys.length; i++) if (t > keys[i - 1][0] && t < keys[i][0] && keys[i][1] !== keys[i - 1][1]) { moving = true; dir = Math.sign(keys[i][1] - keys[i - 1][1]); }
  const w = moving ? walk(t * speed, stride, 22) : { feet: {}, bob: 0, lean: 0 };
  return { x, w, moving, dir };
}
// tick-tock pupil dart: alternates left/right on each tick
export const tick = (t, period = 0.5) => (Math.floor(t / period) % 2 ? 1 : -1);

// ---------------- the flock's route through the bedroom ----------------
// One sheep's trip, keyed on t0 = the moment it leaps off the sill: rise outside the window → hop onto the sill →
// leap across the bed → land on the floor → trot off to the right. Returns sheep params plus where: 'out'|'in', or null.
export const SILL = [430, 1322], LAND = [1720, 1795];
export function trip(t, t0, o = {}) {
  const leap = o.leap ?? 1.3, h = o.h ?? 470, L = o.land || LAND, s = o.s ?? 0.92, sp = o.speed ?? 560;
  const u = t - t0, base = { s, seed: o.seed ?? Math.round(t0 * 7), lamb: o.lamb, eyes: o.eyes ?? 1, mouth: o.mouth || 'smile', wool: o.wool };
  if (u < -0.8) return null;
  if (u < -0.35) { const k = E.out(clamp((u + 0.8) / 0.4)); return { ...base, where: 'out', x: SILL[0] - 30, y: 1300 + 260 * (1 - k), mode: 'stand', look: [0.3, 0] }; }
  if (u < 0) { const k = (u + 0.35) / 0.35; return { ...base, where: 'in', x: lerp(SILL[0] - 30, SILL[0], k), y: lerp(1340, SILL[1], k) - Math.sin(k * Math.PI) * 60, mode: 'jump', tuck: 0.6 }; }
  if (u < leap) {
    const k = u / leap, sk = o.slow ? E.inOut(k) : k;
    return { ...base, where: 'in', x: lerp(SILL[0], L[0], sk), y: lerp(SILL[1], L[1], sk) - Math.sin(sk * Math.PI) * h, mode: 'jump', tuck: clamp(Math.sin(sk * Math.PI) * 1.8),
      rot: (o.spin ? sk * Math.PI * 2 : (sk - 0.5) * 0.45), eyes: o.eyes ?? 1.1, mouth: o.mouth || 'grin', peak: [lerp(SILL[0], L[0], 0.5), lerp(SILL[1], L[1], 0.5) - h] };
  }
  if (o.stay) return { ...base, where: 'in', x: L[0], y: L[1], mode: 'stand', squash: land(u, leap) };
  if (u < leap + 0.25) return { ...base, where: 'in', x: L[0], y: L[1], mode: 'stand', squash: land(u, leap) };
  const x = L[0] + (u - leap - 0.25) * sp;
  if (x > (o.exitX ?? 2700)) return null;
  return { ...base, where: 'in', x, y: L[1], mode: 'walk', phase: (u - leap) * 2.8 };
}
// draw a whole flock: starts = [t0 | {t0, ...opts}], layer 'out' (inside the window clip) or 'in'
export function flock(ctx, t, starts, layer, common = {}) {
  for (const st of starts) {
    const o = typeof st === 'number' ? { t0: st } : st;
    const p = trip(t, o.t0, { ...common, ...o });
    if (p && p.where === layer) drawSheep(ctx, p, t);
  }
}
// counting numbers for a flock: popped over the top of each leap
export function flockNums(ctx, t, starts, first, common = {}) {
  starts.forEach((st, i) => {
    const o = typeof st === 'number' ? { t0: st } : st;
    if (o.n === null) return;
    const leap = o.leap ?? common.leap ?? 1.3, h = o.h ?? common.h ?? 470, L = o.land || LAND;
    num(ctx, o.n ?? first + i, lerp(SILL[0], L[0], 0.5) + 40, lerp(SILL[1], L[1], 0.5) - h - 40, t - o.t0 - leap * 0.45, 120);
  });
}

// his nightcap on its own (stolen!): a floppy striped cone with a tassel. (x, y) = the rim's middle, ang = rotation.
export function drawCap(ctx, x, y, ang = 0, s = 1, t = 0, flop = 0.6) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  const sw = Math.sin(t * 9) * 0.15;
  const tip = [150 + flop * 40, 60 + sw * 60];
  const P = [[-70, 0], [-60, -70], [0, -110], [80, -80], [tip[0] - 20, tip[1] - 30], tip, [tip[0] - 40, tip[1] - 6], [60, -20], [70, 0]];
  blob(ctx, P, '#4566c2', { w: 5.5, shade: '#2f4a99', sh: [-10, -10], tension: 0.8 });
  ctx.save(); ctx.beginPath(); P.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = '#f3ead2'; ctx.lineWidth = 16; for (let k = -2; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-80 + k * 50, 10); ctx.lineTo(-20 + k * 50, -120); ctx.stroke(); }
  ctx.restore();
  tube(ctx, [[-72, 0], [72, 0]], 26, '#f3ead2', { w: 5 });
  oval(ctx, tip[0] + 6, tip[1] + 10, 18, 18, '#f6c64a', { w: 4.5, n: 10 });
  ctx.restore();
}
