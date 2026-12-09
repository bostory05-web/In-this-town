// Ep9 FROZEN SEA: flat drawings in the toon style (ink outline, flat colours), metres, y up, side view facing +x,
// the ground at y = 0. Used under a rider (toon.js `under`), on their own camera-facing cards (propCard), or as
// whole pictures (the Endurance on the sea floor).
//   horse(x, { coat: 'bay', gait: 'walk', ph, head, chew, hat, blanket, bridle, squash })
import { INK, tricorne, text } from '../toonprops.js';

const TAU = Math.PI * 2;
const dv = (a) => [Math.sin(a), -Math.cos(a)];
const add = (p, a, l) => { const [x, y] = dv(a); return [p[0] + x * l, p[1] + y * l]; };
const ln = (x, pts, w, c) => { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
const out = (x, w = 0.012) => { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };

export const COATS = {
  bay: { body: '#a2602f', far: '#7c4520', mane: '#2b1b12', muzzle: '#d2a27c', blaze: true },
  grey: { body: '#cfcbc4', far: '#a29d95', mane: '#f1ede4', muzzle: '#a39d95', dapple: '#b7b2aa' },
  chestnut: { body: '#c9692b', far: '#97481a', mane: '#f0cf92', muzzle: '#e2ab84', blaze: true, socks: true },
  black: { body: '#40362f', far: '#2a231e', mane: '#171210', muzzle: '#6a5a50', star: true },
  white: { body: '#f2ece1', far: '#cdc4b5', mane: '#ddd3c2', muzzle: '#e2cfc6' },
  dun: { body: '#d7b47a', far: '#b08a50', mane: '#3a2a1a', muzzle: '#8a6a4a', socks: true },
};
export const RIDE = { saddle: 1.27, hands: [0.36, 1.5] };   // where a rider sits, where the reins meet the hands

// the legs: [x of the top, hip height, phase offset, front?]. near legs drawn over the body, far ones under it
const LEGS = { fn: [0.4, 0.88, 0.5, 1], ff: [0.31, 0.9, 1.5, 1], hn: [-0.4, 0.9, 0, 0], hf: [-0.49, 0.92, 1, 0] };
function legPose(k, o) {
  const [, , off, front] = LEGS[k], g = o.gait || 'stand', ph = (o.ph || 0) + off * Math.PI;
  if (g === 'stand') return [front ? 0.04 : -0.05, 0];
  if (g === 'graze') return [front ? 0.12 : -0.08, 0];
  const trot = g === 'trot', p = trot ? (o.ph || 0) + ({ fn: 0, hf: 0, ff: 1, hn: 1 }[k]) * Math.PI : ph;
  const s = Math.sin(p), lift = Math.max(0, Math.cos(p)) ** 1.5, sw = trot ? 0.42 : 0.3, back = g === 'pull' ? (front ? -0.32 : -0.42) : 0;
  return [back + sw * s, (front ? -1 : 0.7) * lift * (trot ? 1.3 : 0.9)];
}
function leg(x, k, o, col, C) {
  const [lx, ly] = LEGS[k], [a, b] = legPose(k, o), top = [lx, ly], knee = add(top, a, 0.44), foot = add(knee, a + b, 0.41);
  ln(x, [top, knee, foot], 0.118, INK); ln(x, [top, knee, foot], 0.092, col);
  if (C.socks && k[1] === 'n') ln(x, [add(knee, a + b, 0.2), foot], 0.09, '#f4efe4');
  x.save(); x.translate(...foot); x.rotate(-(a + b) * 0.6); x.beginPath(); x.moveTo(-0.06, 0.025); x.lineTo(0.065, 0.025); x.lineTo(0.075, -0.04); x.lineTo(-0.07, -0.04); x.closePath();
  x.fillStyle = '#3a2e28'; x.fill(); out(x, 0.01); x.restore();
}

export function horse(x, o = {}) {
  const C = COATS[o.coat || 'bay'], t = o.t || 0, head = o.head || 0, chew = o.chew || 0;
  x.save(); if (o.squash && o.squash !== 1) x.scale(o.squash, 1);
  if (o.lean) { x.translate(0, 0.9); x.rotate(-o.lean); x.translate(0, -0.9); }
  const bob = o.gait === 'trot' ? 0.03 * Math.abs(Math.sin(o.ph || 0)) : o.gait === 'walk' || o.gait === 'pull' ? 0.012 * Math.sin(2 * (o.ph || 0)) : 0;
  if (o.sledge) { // a little sledge on runners behind, the traces to the collar, a mail sack or nets on it
    ln(x, [[0.55, 1.15], [-0.2, 0.75], [-1.0, 0.42]], 0.02, '#3a2216');
    x.beginPath(); x.moveTo(-2.3, 0.06); x.lineTo(-1.0, 0.06); x.quadraticCurveTo(-0.85, 0.06, -0.85, 0.2); x.lineWidth = 0.035; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.022; x.strokeStyle = '#8a6a44'; x.stroke();
    x.beginPath(); x.rect(-2.2, 0.16, 1.2, 0.2); x.fillStyle = '#a8784a'; x.fill(); out(x, 0.01); for (const px of [-2.1, -1.6, -1.12]) ln(x, [[px, 0.06], [px, 0.16]], 0.03, '#6a4a2a');
    if (o.sledge === 'mail') { x.beginPath(); x.ellipse(-1.6, 0.52, 0.42, 0.2, 0, 0, TAU); x.fillStyle = '#c8b48a'; x.fill(); out(x, 0.01); text(x, 'MAIL', -1.6, 0.52, 0.14, { font: 'Pirata', color: '#5a2a1a' }); }
    else { x.beginPath(); x.ellipse(-1.6, 0.46, 0.45, 0.13, 0, 0, TAU); x.fillStyle = '#6a7a6a'; x.fill(); out(x, 0.01); } }
  // far legs, the tail
  leg(x, 'ff', o, C.far, C); leg(x, 'hf', o, C.far, C);
  x.save(); x.translate(0, bob);
  const sw = 0.06 * Math.sin(t * 1.7) + (o.gait === 'trot' ? 0.08 : 0);
  const tail = new Path2D(); tail.moveTo(-0.6, 1.2); tail.bezierCurveTo(-0.82, 1.15, -0.86 + sw, 0.85, -0.8 + sw, 0.48); tail.lineTo(-0.7 + sw, 0.5);
  tail.bezierCurveTo(-0.72 + sw * 0.5, 0.8, -0.66, 1.0, -0.56, 1.06); tail.closePath(); x.fillStyle = C.mane; x.fill(tail); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(tail);
  // the body: withers, a soft dip, the round rump, the belly, the deep chest
  const body = new Path2D(); body.moveTo(0.34, 1.3); body.quadraticCurveTo(0.0, 1.22, -0.42, 1.33); body.quadraticCurveTo(-0.72, 1.32, -0.68, 1.04);
  body.quadraticCurveTo(-0.66, 0.78, -0.4, 0.76); body.quadraticCurveTo(0.0, 0.66, 0.42, 0.76); body.quadraticCurveTo(0.7, 0.82, 0.66, 1.06); body.quadraticCurveTo(0.62, 1.24, 0.34, 1.3); body.closePath();
  x.fillStyle = C.body; x.fill(body);
  x.save(); x.clip(body);
  x.fillStyle = 'rgba(30,10,0,0.13)'; x.beginPath(); x.ellipse(0, 0.7, 0.8, 0.16, 0, 0, TAU); x.fill();
  if (C.dapple) { x.fillStyle = C.dapple; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(-0.55 + ((i * 0.618) % 1) * 1.1, 0.85 + ((i * 0.37) % 1) * 0.4, 0.035, 0, TAU); x.fill(); } }
  if (o.blanket) { x.fillStyle = o.blanket; x.fillRect(-0.3, 0.84, 0.5, 0.6); x.fillStyle = 'rgba(255,240,200,0.85)'; x.fillRect(-0.3, 0.86, 0.5, 0.03); x.fillRect(-0.3, 0.84, 0.03, 0.6); x.fillRect(0.17, 0.84, 0.03, 0.6); }
  x.restore(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(body);
  if (o.saddle) { x.beginPath(); x.moveTo(-0.2, 1.3); x.quadraticCurveTo(-0.02, 1.22, 0.16, 1.3); x.lineTo(0.2, 1.36); x.quadraticCurveTo(-0.02, 1.27, -0.24, 1.38); x.closePath(); x.fillStyle = '#5a3420'; x.fill(); out(x, 0.01); }
  // neck and head turn down about the neck's root (grazing, pulling, biting)
  x.save(); x.translate(0.5, 1.12); x.rotate(-head * 0.95); x.translate(-0.5, -1.12);
  const neck = new Path2D(); neck.moveTo(0.3, 1.27); neck.quadraticCurveTo(0.5, 1.62, 0.74, 1.88); neck.lineTo(0.9, 1.62); neck.quadraticCurveTo(0.74, 1.3, 0.66, 1.04); neck.closePath();
  x.fillStyle = C.body; x.fill(neck); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(neck);
  // the mane down the back of the neck (bumpy), the forelock
  const mane = new Path2D(); mane.moveTo(0.78, 1.93); for (let i = 1; i <= 6; i++) { const u = i / 6, px = 0.78 - 0.48 * u, py = 1.93 - 0.64 * u; mane.quadraticCurveTo(px - 0.06 + 0.02 * Math.sin(t * 2 + i), py + 0.08, px, py); }
  mane.lineTo(0.38, 1.3); for (let i = 6; i >= 1; i--) { const u = (i - 1) / 6, px = 0.83 - 0.45 * u, py = 1.86 - 0.58 * u; mane.lineTo(px, py); } mane.closePath();
  x.fillStyle = C.mane; x.fill(mane); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(mane);
  // the head: brow, a long face down to the soft muzzle, the jaw
  const jaw = chew * 0.05 * (0.5 + 0.5 * Math.sin(t * 13));
  const hd = new Path2D(); hd.moveTo(0.72, 1.86); hd.quadraticCurveTo(0.84, 2.0, 0.98, 1.86); hd.quadraticCurveTo(1.1, 1.72, 1.19, 1.53); hd.quadraticCurveTo(1.24, 1.4, 1.12, 1.37 - jaw);
  hd.quadraticCurveTo(1.0, 1.36 - jaw, 0.92, 1.46); hd.quadraticCurveTo(0.8, 1.55, 0.74, 1.64); hd.closePath();
  x.fillStyle = C.body; x.fill(hd); x.save(); x.clip(hd);
  x.fillStyle = C.muzzle; x.beginPath(); x.ellipse(1.13, 1.45, 0.11, 0.1, -0.5, 0, TAU); x.fill();
  if (C.blaze) { x.fillStyle = '#f6f1e6'; x.beginPath(); x.moveTo(0.9, 1.92); x.quadraticCurveTo(1.02, 1.78, 1.12, 1.56); x.lineTo(1.16, 1.58); x.quadraticCurveTo(1.06, 1.8, 0.95, 1.95); x.closePath(); x.fill(); }
  if (C.star) { x.fillStyle = '#f6f1e6'; x.beginPath(); x.arc(0.95, 1.86, 0.03, 0, TAU); x.fill(); }
  x.restore(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(hd);
  x.beginPath(); x.ellipse(1.165, 1.49, 0.018, 0.012, -0.6, 0, TAU); x.fillStyle = '#2a1a14'; x.fill();             // nostril
  x.beginPath(); x.moveTo(1.15, 1.405 - jaw * 0.5); x.quadraticCurveTo(1.1, 1.42 - jaw * 0.3, 1.05, 1.41); x.lineWidth = 0.009; x.strokeStyle = INK; x.stroke(); // mouth
  // the ears (far one behind), the eye
  for (const [dx, c] of [[-0.05, C.far], [0, C.body]]) { x.beginPath(); x.moveTo(0.73 + dx, 1.9); x.quadraticCurveTo(0.74 + dx, 2.05, 0.77 + dx, 2.1); x.quadraticCurveTo(0.84 + dx, 2.0, 0.85 + dx, 1.93); x.closePath(); x.fillStyle = c; x.fill(); out(x, 0.01); }
  x.beginPath(); x.moveTo(0.78, 1.99); x.quadraticCurveTo(0.74, 1.93, 0.7, 1.84); x.quadraticCurveTo(0.8, 1.9, 0.86, 1.88); x.fillStyle = C.mane; x.fill(); out(x, 0.008); // forelock
  if (o.happy) { x.beginPath(); x.moveTo(0.87, 1.8); x.quadraticCurveTo(0.91, 1.84, 0.95, 1.8); x.lineWidth = 0.016; x.strokeStyle = INK; x.stroke(); }
  else { x.beginPath(); x.ellipse(0.91, 1.8, 0.03, 0.04, -0.2, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(0.9, 1.815, 0.011, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
  if (o.bridle) { x.lineWidth = 0.016; x.strokeStyle = '#3a2216'; x.beginPath(); x.moveTo(0.82, 1.93); x.lineTo(1.0, 1.5); x.moveTo(0.96, 1.6); x.quadraticCurveTo(1.1, 1.62, 1.2, 1.56); x.stroke(); }
  if (o.hat) { x.save(); x.translate(1.18, 1.35 - jaw); x.rotate(-0.5 + 0.08 * Math.sin(t * 6)); tricorne(x, 0.22, '#1c1816', undefined, o.plume); x.restore(); }  // in its teeth
  if (o.hatOn) { x.save(); x.translate(0.86, 1.96); x.rotate(-0.25); tricorne(x, 0.2, '#1c1816', undefined, o.plume); x.restore(); }                                 // worn, between the ears
  x.restore(); // head
  if (o.reins) { x.beginPath(); x.moveTo(0.98, 1.52); x.quadraticCurveTo(0.7, 1.35, o.reins[0], o.reins[1]); x.lineWidth = 0.012; x.strokeStyle = '#3a2216'; x.stroke(); }
  if (o.rope) { x.beginPath(); x.moveTo(0.4, 1.0); x.lineTo(-0.3, 1.05); x.lineTo(-1.6, 1.0); x.lineWidth = 0.025; x.strokeStyle = '#c8a870'; x.stroke(); } // a harness rope back to the ship
  x.restore(); // bob
  // near legs over the body
  leg(x, 'fn', o, C.body, C); leg(x, 'hn', o, C.body, C);
  x.restore();
}

// an elephant led across the frozen Thames (1814): big, grey, a fringed blanket
export function elephant(x, o = {}) {
  const t = o.t || 0, ph = o.ph || 0;
  const legAt = (lx, off, c) => { const s = Math.sin(ph + off), a = 0.18 * s, top = [lx, 1.05], f = add(top, a, 1.0);
    ln(x, [top, f], 0.27, INK); ln(x, [top, f], 0.24, c); x.beginPath(); x.ellipse(f[0], f[1] + 0.03, 0.13, 0.05, 0, 0, TAU); x.fillStyle = '#d8d0c0'; x.fill(); out(x, 0.01); };
  legAt(0.55, Math.PI, '#7c7c84'); legAt(-0.6, 0, '#7c7c84');
  x.beginPath(); x.moveTo(-1.08, 1.7); x.quadraticCurveTo(-1.3, 1.3 + 0.05 * Math.sin(t * 2), -1.25, 1.0); x.lineWidth = 0.03; x.strokeStyle = INK; x.stroke();  // tail
  const b = new Path2D(); b.ellipse(0, 1.62, 1.12, 0.72, 0, 0, TAU); x.fillStyle = '#9b9ca4'; x.fill(b); x.save(); x.clip(b);
  x.fillStyle = 'rgba(20,20,40,0.15)'; x.beginPath(); x.ellipse(0, 1.0, 1.3, 0.3, 0, 0, TAU); x.fill();
  x.fillStyle = '#b8282a'; x.fillRect(-0.55, 1.2, 1.0, 1.2); x.fillStyle = '#f2c230'; x.fillRect(-0.55, 1.2, 1.0, 0.06); x.fillRect(-0.55, 1.2, 0.06, 1.2); x.fillRect(0.39, 1.2, 0.06, 1.2);
  x.restore(); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke(b);
  for (let i = 0; i < 9; i++) { const px = -0.52 + i * 0.12; ln(x, [[px, 1.2], [px, 1.1]], 0.02, '#f2c230'); }
  legAt(0.75, 0, '#9b9ca4'); legAt(-0.4, Math.PI, '#9b9ca4');
  // head, the trunk curling forward, a tusk, the big ear, the eye
  const hx = 1.12, hy = 1.95, sw = 0.08 * Math.sin(t * 1.6);
  x.beginPath(); x.moveTo(hx + 0.25, hy - 0.2); x.bezierCurveTo(hx + 0.55, hy - 0.6, hx + 0.45 + sw, hy - 1.0, hx + 0.68 + sw, hy - 1.18); x.lineTo(hx + 0.6 + sw, hy - 1.22);
  x.bezierCurveTo(hx + 0.3 + sw, hy - 1.0, hx + 0.32, hy - 0.62, hx + 0.05, hy - 0.4); x.closePath(); x.fillStyle = '#9b9ca4'; x.fill(); out(x, 0.013);
  x.beginPath(); x.moveTo(hx + 0.18, hy - 0.38); x.quadraticCurveTo(hx + 0.4, hy - 0.55, hx + 0.48, hy - 0.42); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.034; x.strokeStyle = '#f4efe2'; x.stroke();
  x.beginPath(); x.arc(hx, hy, 0.42, 0, TAU); x.fillStyle = '#9b9ca4'; x.fill(); out(x, 0.013);
  x.beginPath(); x.ellipse(hx - 0.25, hy - 0.05, 0.3, 0.42, 0.15 + 0.05 * Math.sin(t * 2.2), 0, TAU); x.fillStyle = '#8a8b94'; x.fill(); out(x, 0.012);
  x.beginPath(); x.ellipse(hx + 0.18, hy + 0.08, 0.035, 0.05, 0, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(hx + 0.17, hy + 0.1, 0.012, 0, TAU); x.fillStyle = '#fff'; x.fill();
}

// a little field gun on its carriage (1658), muzzle to +x
export function cannon(x, o = {}) {
  x.beginPath(); x.moveTo(-0.9, 0.08); x.lineTo(0.1, 0.5); x.lineTo(0.3, 0.45); x.lineTo(-0.8, 0.0); x.closePath(); x.fillStyle = '#7a5434'; x.fill(); out(x);
  x.save(); x.translate(0.05, 0.6); x.rotate(0.08); x.beginPath(); x.moveTo(-0.55, -0.12); x.lineTo(0.75, -0.07); x.lineTo(0.75, 0.07); x.lineTo(-0.55, 0.12); x.arc(-0.55, 0, 0.12, Math.PI / 2, -Math.PI / 2); x.closePath();
  x.fillStyle = '#5a5248'; x.fill(); out(x); x.fillStyle = '#7a7266'; x.fillRect(0.6, -0.09, 0.08, 0.18); x.restore();
  for (const wx of [-0.05]) { x.beginPath(); x.arc(wx, 0.38, 0.38, 0, TAU); x.lineWidth = 0.06; x.strokeStyle = '#4a3220'; x.stroke(); x.lineWidth = 0.075; x.strokeStyle = INK; x.globalCompositeOperation = 'destination-over'; x.stroke(); x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + (o.roll || 0); ln(x, [[wx, 0.38], [wx + Math.cos(a) * 0.36, 0.38 + Math.sin(a) * 0.36]], 0.03, '#4a3220'); }
    x.beginPath(); x.arc(wx, 0.38, 0.06, 0, TAU); x.fillStyle = '#3a2a1a'; x.fill(); out(x, 0.01); }
}

// a flag on a pole: kind 'sweden' (a yellow cross on blue), 'france' (three stripes), 'fair' (a red pennant)
export function flag(x, o = {}) {
  const h = o.h || 2.6, t = o.t || 0, w = 0.75, fh = 0.5;
  ln(x, [[0, 0], [0, h]], 0.045, INK); ln(x, [[0, 0], [0, h]], 0.03, '#8a6a44');
  const wav = (u) => 0.05 * Math.sin(t * 5 - u * 6) * u;
  const P = (u, v) => [u * w, h - 0.05 - v * fh + wav(u)];
  const quad = (u0, u1, v0, v1, c) => { const p = new Path2D(); const N = 6; p.moveTo(...P(u0, v0)); for (let i = 1; i <= N; i++) p.lineTo(...P(u0 + (u1 - u0) * i / N, v0)); for (let i = N; i >= 0; i--) p.lineTo(...P(u0 + (u1 - u0) * i / N, v1)); p.closePath(); x.fillStyle = c; x.fill(p); };
  if (o.kind === 'fair') { const p = new Path2D(); p.moveTo(...P(0, 0.1)); for (let i = 1; i <= 8; i++) p.lineTo(...P(i / 8, 0.1 + 0.4 * (i / 8))); p.lineTo(...P(0, 0.7)); p.closePath(); x.fillStyle = '#d83a2a'; x.fill(p); out(x, 0.01); return; }
  if (o.kind === 'france') { quad(0, 0.34, 0, 1, '#2a4a9a'); quad(0.33, 0.67, 0, 1, '#f4f0e6'); quad(0.66, 1, 0, 1, '#c8302a'); }
  else { quad(0, 1, 0, 1, '#2a5aa8'); quad(0.3, 0.44, 0, 1, '#f2c230'); quad(0, 1, 0.42, 0.58, '#f2c230'); }
  const p = new Path2D(); p.moveTo(...P(0, 0)); for (let i = 1; i <= 6; i++) p.lineTo(...P(i / 6, 0)); for (let i = 6; i >= 0; i--) p.lineTo(...P(i / 6, 1)); p.closePath(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(p);
}

// a frost-fair booth: a striped canvas tent with a scalloped edge and a pennant on top
export function tent(x, o = {}) {
  const w = o.w || 2.6, h = o.h || 2.4, c = o.color || '#c8302a', t = o.t || 0;
  const p = new Path2D(); p.moveTo(-w / 2, 0); p.lineTo(-w / 2, h * 0.55); p.lineTo(0, h); p.lineTo(w / 2, h * 0.55); p.lineTo(w / 2, 0); p.closePath();
  x.fillStyle = '#f4ecd8'; x.fill(p); x.save(); x.clip(p); x.fillStyle = c; for (let i = -6; i < 6; i += 2) { x.beginPath(); x.moveTo(0, h); x.lineTo((i / 6) * w * 0.6, -0.1); x.lineTo(((i + 1) / 6) * w * 0.6, -0.1); x.closePath(); x.fill(); }
  x.fillStyle = '#3a2418'; x.fillRect(-w * 0.18, 0, w * 0.36, h * 0.42); x.restore(); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke(p);
  x.fillStyle = c; for (let i = 0; i < 7; i++) { const px = -w / 2 + (i + 0.5) * w / 7; x.beginPath(); x.arc(px, h * 0.55, w / 14, Math.PI, 0); x.fill(); out(x, 0.01); }
  if (o.sign) text(x, o.sign, 0, h * 0.47, 0.22, { font: 'Pirata', color: '#2a1a10' });
  x.save(); x.translate(0, h); flag(x, { kind: 'fair', h: 0.7, t }); x.restore();
}

// the skyline behind the frozen Thames: St Paul's dome, spires, roofs, the arches of Blackfriars Bridge
export function london(x, o = {}) {
  const w = o.w || 60;
  x.fillStyle = '#8a8478'; x.beginPath(); x.moveTo(-w / 2, 0);
  const roofs = [[-30, 3], [-26, 4.2], [-22, 3.4], [-19, 5], [-15, 3.8], [-12, 4.6], [-6, 4], [6, 4.4], [9, 3.6], [13, 5.2], [17, 3.8], [21, 4.6], [26, 3.5], [30, 4]];
  for (const [rx, ry] of roofs) { x.lineTo(rx, ry); x.lineTo(rx + 2.5, ry); } x.lineTo(w / 2, 0); x.closePath(); x.fill();
  // spires
  for (const [sx, sh] of [[-24, 9], [-14, 8], [15, 10], [24, 7.5]]) { x.beginPath(); x.moveTo(sx - 0.6, 3); x.lineTo(sx - 0.6, sh - 2.5); x.lineTo(sx, sh); x.lineTo(sx + 0.6, sh - 2.5); x.lineTo(sx + 0.6, 3); x.closePath(); x.fill(); }
  // St Paul's: drum, dome, lantern
  x.fillStyle = '#7a7468'; x.fillRect(-5.5, 0, 11, 6); x.fillRect(-3.4, 6, 6.8, 2.2);
  x.beginPath(); x.ellipse(0, 8.2, 3.6, 3.9, 0, Math.PI, 0, true); x.fill(); x.fillRect(-0.45, 11.9, 0.9, 1.6); x.beginPath(); x.arc(0, 13.8, 0.4, 0, TAU); x.fill();
  // the bridge in front
  x.fillStyle = '#9a9488'; x.fillRect(-w / 2, 1.6, w, 0.9);
  x.fillStyle = 'rgba(0,0,0,0)'; x.globalCompositeOperation = 'destination-out';
  for (let i = -4; i <= 4; i++) { x.beginPath(); x.ellipse(i * 6.4, 1.4, 2.6, 1.0, 0, Math.PI, 0, true); x.fill(); x.fillRect(i * 6.4 - 2.6, 0, 5.2, 1.4); }
  x.globalCompositeOperation = 'source-over';
}

// the Endurance on the sea floor, 3 km down (found in 2022): her stern in a pool of light, the name across it
export function wreck(x, W, H, o = {}) {
  const t = o.t || 0, g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#02060c'); g.addColorStop(1, '#0a1820');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const cx = W * 0.5 + (o.pan || 0) * W, cy = H * 0.52;
  const lg = x.createRadialGradient(cx, cy, 10, cx, cy, W * 0.42); lg.addColorStop(0, 'rgba(120,170,170,0.55)'); lg.addColorStop(1, 'rgba(120,170,170,0)'); x.fillStyle = lg; x.fillRect(0, 0, W, H);
  // the sea floor
  x.fillStyle = '#1c2a2a'; x.beginPath(); x.moveTo(0, H * 0.8); for (let i = 0; i <= 20; i++) x.lineTo(W * i / 20, H * (0.78 + 0.02 * Math.sin(i * 1.7))); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  // the stern: dark planks, a rail, the wheel
  x.save(); x.translate(cx, cy); const s = H / 1080;
  x.beginPath(); x.moveTo(-520 * s, -170 * s); x.lineTo(520 * s, -150 * s); x.quadraticCurveTo(470 * s, 220 * s, 300 * s, 300 * s); x.lineTo(-330 * s, 300 * s); x.quadraticCurveTo(-480 * s, 220 * s, -520 * s, -170 * s); x.closePath();
  x.fillStyle = '#3a3028'; x.fill(); x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 5 * s; for (let y = -150; y < 300; y += 42) { x.beginPath(); x.moveTo(-600 * s, y * s); x.lineTo(600 * s, (y + 10) * s); x.stroke(); }
  x.fillStyle = 'rgba(150,170,150,0.25)'; for (let i = 0; i < 80; i++) { x.beginPath(); x.arc(((i * 0.618) % 1 - 0.5) * 1000 * s, ((i * 0.377) % 1 - 0.3) * 450 * s, (3 + (i % 5) * 3) * s, 0, TAU); x.fill(); } x.restore();
  x.lineWidth = 6 * s; x.strokeStyle = '#120e0a'; x.stroke();
  x.fillStyle = '#c8a848'; x.font = `700 ${120 * s}px Anton`; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = `${18 * s}px`; x.fillText('ENDURANCE', 0, 0);
  x.letterSpacing = '0px';
  x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 26 : 62) * s; x.lineTo(Math.cos(a) * r, 140 * s + Math.sin(a) * r); } x.closePath(); x.fillStyle = '#c8a848'; x.fill();
  // the rail and the broken wheel on top
  x.strokeStyle = '#2a221c'; x.lineWidth = 14 * s; x.beginPath(); x.moveTo(-520 * s, -175 * s); x.lineTo(520 * s, -155 * s); x.stroke();
  for (let i = 0; i < 12; i++) { const px = -480 + i * 85; x.beginPath(); x.moveTo(px * s, -175 * s); x.lineTo(px * s, -250 * s); x.stroke(); }
  x.beginPath(); x.moveTo(-520 * s, -250 * s); x.lineTo(520 * s, -232 * s); x.stroke();
  x.restore();
  // drifting specks (marine snow)
  x.fillStyle = 'rgba(220,235,230,0.55)'; for (let i = 0; i < 70; i++) { const px = ((i * 0.618 + t * 0.01) % 1) * W, py = ((i * 0.377 + t * 0.03 * (1 + (i % 3))) % 1) * H; x.beginPath(); x.arc(px, py, 1.5 + (i % 3), 0, TAU); x.fill(); }
}
