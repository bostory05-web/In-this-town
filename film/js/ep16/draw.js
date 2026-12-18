// Ep16 BERMUDA TRIANGLE: flat drawings in the toon style (ink outline, flat colours).
// Prop cards (metres, y up, origin at the card's bottom middle): the compass face (a flat card on its stand), the
// rogue wave, Bermuda's coast, a fog bank, the ghost ship's dinner table, its stopped clock and open logbook, things in
// a hand (the logbook, a candle).
// Pictures (whole frames, canvas pixels, y down; o.t time, o.k 0..1 through the line): see PICS at the bottom.
import { INK } from '../toonprops.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const E2 = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const out = (x, w) => { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const pop = (k, a, d = 0.08) => E2((k - a) / d);
function ptext(x, s, px, py, size, { color = '#fff', font = 'Caveat', align = 'center', weight = 700, outline = null, rot = 0, alpha = 1 } = {}) {
  if (alpha <= 0) return;
  x.save(); x.globalAlpha *= alpha; x.translate(px, py); x.rotate(rot); x.font = `${weight} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle';
  if (outline) { x.lineWidth = size * 0.14; x.strokeStyle = outline; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
  x.fillStyle = color; x.fillText(s, 0, 0); x.restore();
}
const lab = (x, s, px, py, size = 74, alpha = 1) => ptext(x, s, px, py, size, { outline: INK, alpha });
const title = (x, s, py = 110, size = 96, alpha = 1) => ptext(x, s, 960, py, size, { color: '#fff', outline: INK, alpha });
const W0 = 1920, H0 = 1080;
function grad(x, top, bot, y0 = 0, y1 = H0) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, y0, W0, y1 - y0); }
function parchment(x) { grad(x, '#eadcbc', '#f2e8d0'); x.strokeStyle = 'rgba(90,60,30,0.12)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { x.beginPath(); x.moveTo(0, 15 + i * 15); x.lineTo(W0, 8 + i * 15); x.stroke(); } }
function frame(x, col = '#6a4a2a') { x.lineWidth = 26; x.strokeStyle = col; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68); }
function night(x, t = 0, n = 160) { grad(x, '#060b1c', '#18284a'); for (let i = 0; i < n; i++) { const tw = 0.6 + 0.4 * Math.sin(t * 2 + i * 1.7); x.fillStyle = `rgba(235,240,255,${(0.3 + 0.6 * rnd(i + 3)) * tw})`; x.beginPath(); x.arc(rnd(i) * W0, rnd(i + 1) * H0 * 0.75, 1 + 2 * rnd(i + 2), 0, TAU); x.fill(); } }
function seaBand(x, y, c1, c2, t = 0, lines = 'rgba(255,255,255,0.22)') {
  const g = x.createLinearGradient(0, y, 0, H0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, y, W0, H0 - y);
  x.strokeStyle = lines; x.lineWidth = 3; for (let r = 0; r < 8; r++) { const yy = y + 18 + r * r * 9; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 30, yy + 5 * Math.sin(i * 0.9 + r * 2 + t * 0.8)); x.stroke(); }
}
const arrow = (x, x0, y0, x1, y1, col = '#e8231c', w = 16) => { const a = Math.atan2(y1 - y0, x1 - x0); x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - Math.cos(a) * w * 1.5, y1 - Math.sin(a) * w * 1.5); x.lineWidth = w; x.strokeStyle = col; x.stroke();
  x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - Math.cos(a - 0.5) * w * 3, y1 - Math.sin(a - 0.5) * w * 3); x.lineTo(x1 - Math.cos(a + 0.5) * w * 3, y1 - Math.sin(a + 0.5) * w * 3); x.closePath(); x.fillStyle = col; x.fill(); };
function blob(x, pts, fill, w = 5) { x.beginPath(); pts.forEach(([px, py], i) => { const q = pts[(i + 1) % pts.length]; const mx = (px + q[0]) / 2, my = (py + q[1]) / 2; if (i === 0) x.moveTo(mx, my); else x.quadraticCurveTo(px, py, mx, my); }); const p0 = pts[0], q0 = pts[1]; x.quadraticCurveTo(p0[0], p0[1], (p0[0] + q0[0]) / 2, (p0[1] + q0[1]) / 2); x.closePath(); x.fillStyle = fill; x.fill(); if (w) out(x, w); }
// a sailing ship (side view, s px a unit, about 32 units long), bow to +x
export function ship(x, px, py, s, { dir = 1, hull = '#6a4426', band = '#e2c070', sail = '#f4ecd8', masts = 2, flag = '#c0392b', torn = false } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(-15, -4.5); x.lineTo(13, -3.5); x.lineTo(17, -6); x.lineTo(15.5, -3); x.quadraticCurveTo(12, 3, 8, 3.2); x.lineTo(-11, 3.2); x.quadraticCurveTo(-15, 1.2, -15.5, -6); x.lineTo(-13.5, -5.6); x.closePath();
  x.fillStyle = hull; x.fill(); x.lineWidth = 0.3; x.strokeStyle = INK; x.stroke();
  x.fillStyle = band; x.fillRect(-14, -1.6, 28, 0.9);
  const M = masts === 3 ? [-8, 0.5, 9] : [-5, 6];
  for (const m of M) { x.beginPath(); x.moveTo(m, -3.5); x.lineTo(m, -28); x.lineWidth = 0.5; x.strokeStyle = INK; x.stroke();
    for (let k = 0; k < 3; k++) { const y0 = -26 + k * 7.2, w = 7 + k * 0.5; x.beginPath(); x.moveTo(m - w / 2, y0); x.quadraticCurveTo(m, y0 + 0.6, m + w / 2, y0);
      if (torn) { x.lineTo(m + w / 2 + 0.2, y0 + 3.5); x.lineTo(m + 1, y0 + 2.4); x.lineTo(m + 0.6, y0 + 5.6); x.lineTo(m - 1.2, y0 + 3.2); x.lineTo(m - w / 2 - 0.3, y0 + 5.0); }
      else { x.lineTo(m + w / 2 + 0.4, y0 + 6.2); x.quadraticCurveTo(m, y0 + 7.2, m - w / 2 - 0.4, y0 + 6.2); }
      x.closePath(); x.fillStyle = sail; x.fill(); x.lineWidth = 0.25; x.stroke(); } }
  if (flag) { x.fillStyle = flag; x.fillRect(M[0] - 0.2, -31, 3.4, 2.2); x.beginPath(); x.moveTo(M[0], -28); x.lineTo(M[0], -31); x.lineWidth = 0.3; x.stroke(); }
  x.restore();
}
// a WWII torpedo bomber seen from the side (Flight 19: a big single engine, a glass canopy, a tall tail), s px a metre
export function avenger(x, px, py, s, { col = '#5a6a7a', dir = 1, a = 1 } = {}) {
  x.save(); x.globalAlpha *= a; x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(6, 0); x.quadraticCurveTo(6.2, -0.9, 5.2, -1.0); x.lineTo(1.5, -1.25); x.quadraticCurveTo(0, -2.0, -1.6, -1.2); x.lineTo(-5.2, -0.6); x.lineTo(-6.2, -2.6); x.lineTo(-7.0, -2.6); x.lineTo(-6.6, -0.2); x.lineTo(-5.0, 0.4); x.quadraticCurveTo(0, 1.3, 5.2, 0.9); x.quadraticCurveTo(6.2, 0.7, 6, 0); x.closePath();
  x.fillStyle = col; x.fill(); x.lineWidth = 0.14; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(1.6, -1.25); x.quadraticCurveTo(0.1, -2.05, -1.5, -1.25); x.closePath(); x.fillStyle = '#bcd8ea'; x.fill(); x.stroke();
  x.beginPath(); x.ellipse(0.6, 0.2, 3.4, 0.35, 0.05, 0, TAU); x.fillStyle = '#4a5866'; x.fill(); x.stroke();     // the wing
  x.beginPath(); x.arc(6.1, 0, 0.25, 0, TAU); x.fillStyle = INK; x.fill(); x.lineWidth = 0.1; x.beginPath(); x.moveTo(6.2, -1.6); x.lineTo(6.2, 1.6); x.stroke();
  x.fillStyle = '#f4f2ec'; x.beginPath(); x.arc(-2.6, -0.2, 0.42, 0, TAU); x.fill(); x.fillStyle = '#2a4a8a'; x.beginPath(); x.arc(-2.6, -0.2, 0.22, 0, TAU); x.fill();
  x.restore();
}
// a little cartoon compass dial: needle at angle a (0 = up), cross: a red X over it
export function dial(x, px, py, r, a, { cross = false, face = '#f6efdc', label = true } = {}) {
  x.beginPath(); x.arc(px, py, r * 1.12, 0, TAU); x.fillStyle = '#c89a3c'; x.fill(); out(x, 5);
  x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = face; x.fill(); out(x, 3);
  for (let i = 0; i < 16; i++) { const b = i * TAU / 16, l = i % 4 ? 0.1 : 0.2; x.beginPath(); x.moveTo(px + Math.sin(b) * r * (1 - l), py - Math.cos(b) * r * (1 - l)); x.lineTo(px + Math.sin(b) * r * 0.97, py - Math.cos(b) * r * 0.97); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  if (label) ptext(x, 'N', px, py - r * 0.66, r * 0.36, { color: '#a02a1a', font: 'FellSC', weight: 400 });
  x.save(); x.translate(px, py); x.rotate(a);
  x.beginPath(); x.moveTo(0, -r * 0.78); x.lineTo(r * 0.09, 0); x.lineTo(-r * 0.09, 0); x.closePath(); x.fillStyle = '#d0281c'; x.fill(); out(x, 2.5);
  x.beginPath(); x.moveTo(0, r * 0.78); x.lineTo(r * 0.09, 0); x.lineTo(-r * 0.09, 0); x.closePath(); x.fillStyle = '#2a2a30'; x.fill(); out(x, 2.5);
  x.restore(); x.beginPath(); x.arc(px, py, r * 0.07, 0, TAU); x.fillStyle = '#c89a3c'; x.fill(); out(x, 2);
  if (cross) { x.lineWidth = r * 0.16; x.strokeStyle = '#e8231c'; x.beginPath(); x.moveTo(px - r * 0.8, py - r * 0.8); x.lineTo(px + r * 0.8, py + r * 0.8); x.moveTo(px + r * 0.8, py - r * 0.8); x.lineTo(px - r * 0.8, py + r * 0.8); x.stroke(); }
}
function card(x, px, py, w, h, fill = 'rgba(255,250,240,0.9)', r = 26) { x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, r); x.fillStyle = fill; x.fill(); out(x, 5); }

// ================================================================== prop cards (metres, y up)
// the compass in its bowl, seen from above (a flat card): o.ang needle (0 = north, up the card), o.rain drops on the
// glass, o.tap (Crane's finger tapping the glass), o.dark (night: the card dimmer), o.blue (Saint Elmo's light on it)
export function compassFace(x, o = {}) {
  const R = 0.17, a = o.ang || 0, t = o.t || 0;
  x.beginPath(); x.arc(0, 0, R * 1.22, 0, TAU); x.fillStyle = '#6a4a2a'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0, 0, R * 1.1, 0, TAU); x.fillStyle = '#c8962e'; x.fill(); x.stroke();
  x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fillStyle = '#f3ead2'; x.fill(); x.stroke();
  // the rose: 32 points, the four big ones
  for (let i = 0; i < 32; i++) { const b = i * TAU / 32, l = i % 8 === 0 ? 0.2 : i % 4 === 0 ? 0.13 : i % 2 === 0 ? 0.09 : 0.05; x.beginPath(); x.moveTo(Math.sin(b) * R * (0.98 - l), Math.cos(b) * R * (0.98 - l)); x.lineTo(Math.sin(b) * R * 0.98, Math.cos(b) * R * 0.98); x.lineWidth = 0.004; x.strokeStyle = INK; x.stroke(); }
  for (let i = 0; i < 4; i++) { const b = i * TAU / 4; x.beginPath(); x.moveTo(Math.sin(b) * R * 0.7, Math.cos(b) * R * 0.7); x.lineTo(Math.sin(b + 0.35) * R * 0.18, Math.cos(b + 0.35) * R * 0.18); x.lineTo(0, 0); x.lineTo(Math.sin(b - 0.35) * R * 0.18, Math.cos(b - 0.35) * R * 0.18); x.closePath(); x.fillStyle = i ? '#d8c8a0' : '#e6b440'; x.fill(); x.lineWidth = 0.003; x.stroke(); }
  for (const [s, b] of [['N', 0], ['E', TAU / 4], ['S', TAU / 2], ['W', -TAU / 4]]) { x.save(); x.translate(Math.sin(b) * R * 0.82, Math.cos(b) * R * 0.82); x.rotate(-b); x.scale(1, -1); x.font = `400 ${R * 0.22}px FellSC`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = s === 'N' ? '#a02a1a' : INK; x.fillText(s, 0, 0); x.restore(); }
  // the needle
  x.save(); x.rotate(-a);
  x.beginPath(); x.moveTo(0, R * 0.86); x.lineTo(R * 0.075, 0); x.lineTo(-R * 0.075, 0); x.closePath(); x.fillStyle = '#d0281c'; x.fill(); x.lineWidth = 0.004; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(0, -R * 0.86); x.lineTo(R * 0.075, 0); x.lineTo(-R * 0.075, 0); x.closePath(); x.fillStyle = '#2a2a30'; x.fill(); x.stroke();
  x.restore(); x.beginPath(); x.arc(0, 0, R * 0.06, 0, TAU); x.fillStyle = '#c8962e'; x.fill(); x.stroke();
  // the glass: a highlight, and rain drops (running)
  x.beginPath(); x.ellipse(-R * 0.35, R * 0.45, R * 0.35, R * 0.12, 0.6, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.22)'; x.fill();
  for (let i = 0; i < (o.rain || 0); i++) { const px = (rnd(i) - 0.5) * 1.7 * R, py = ((rnd(i + 5) - (t * 0.05 * (0.5 + rnd(i + 9))) % 1 + 1) % 1 - 0.5) * 1.7 * R;
    if (px * px + py * py > R * R) continue; x.beginPath(); x.ellipse(px, py, 0.006, 0.009, 0, 0, TAU); x.fillStyle = 'rgba(230,240,255,0.55)'; x.fill(); }
  if (o.dark) { x.beginPath(); x.arc(0, 0, R * 1.22, 0, TAU); x.fillStyle = `rgba(6,10,24,${o.dark})`; x.fill(); }
  if (o.blue) { x.beginPath(); x.arc(0, 0, R * 1.22, 0, TAU); x.fillStyle = `rgba(90,140,255,${0.25 * o.blue})`; x.fill(); }
  // a finger tapping the glass (from the bottom of the card)
  if (o.tap != null) { const d = 0.012 * Math.max(0, Math.sin(o.tap * TAU * 2.4)); x.save(); x.translate(R * 0.35, -R * 0.2 + d); x.rotate(0.5);
    x.beginPath(); x.roundRect(-0.025, -0.4, 0.05, 0.4, 0.025); x.fillStyle = '#f7f2e9'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke(); x.restore(); }
}
// the rogue wave: a wall of dark water taller than the mast, a ragged white crest blowing off the top; o.u 0..1 rising,
// o.flash (lightning on it)
export function rogue(x, o = {}) {
  const w = o.w || 120, h = o.h || 40, u = clamp(o.u ?? 1), t = o.t || 0, H = h * (0.12 + 0.88 * E2(u)), fl = o.flash || 0;
  const top = (px) => { const q = px / (w / 2); return H * (1 - 0.25 * q * q) + 0.8 * Math.sin(px * 0.31 + t * 1.5) + 0.5 * Math.sin(px * 0.9 - t * 2.2); };
  x.beginPath(); x.moveTo(-w / 2, 0); for (let i = 0; i <= 120; i++) { const px = -w / 2 + i * w / 120; x.lineTo(px, top(px)); } x.lineTo(w / 2, 0); x.closePath();
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03090f'); g.addColorStop(0.55, '#0c2430'); g.addColorStop(0.9, '#1d4a58'); g.addColorStop(1, '#3a7a86'); x.fillStyle = g; x.fill();
  // streaks running down its face
  x.strokeStyle = `rgba(160,200,215,${0.12 + 0.3 * fl})`; x.lineWidth = 0.18;
  for (let i = 0; i < 70; i++) { const px = (rnd(i) - 0.5) * w * 0.95, y0 = top(px) * (0.6 + 0.35 * rnd(i + 3)), l = h * (0.08 + 0.15 * rnd(i + 5)), dy = (t * 3 * (0.5 + rnd(i + 7))) % l;
    x.beginPath(); x.moveTo(px, y0 - dy); x.lineTo(px + 0.3, y0 - dy - l * 0.6); x.stroke(); }
  // the crest: white foam and spray blowing off it
  x.fillStyle = `rgba(235,245,250,${0.85})`;
  for (let i = 0; i < 160; i++) { const px = -w / 2 + rnd(i + 20) * w, y = top(px), r = 0.5 + 1.2 * rnd(i + 21); x.beginPath(); x.arc(px, y - r * 0.3, r, 0, TAU); x.fill(); }
  x.fillStyle = 'rgba(220,235,245,0.35)';
  for (let i = 0; i < 90; i++) { const px = -w / 2 + rnd(i + 60) * w, f = (t * 0.7 + rnd(i + 61)) % 1, y = top(px) + f * 6; x.beginPath(); x.arc(px - f * 5, y, 0.4 + 1.0 * rnd(i + 62) * (1 - f), 0, TAU); x.fill(); }
  if (fl) { x.globalCompositeOperation = 'lighter'; x.fillStyle = `rgba(120,150,190,${0.35 * fl})`; x.beginPath(); x.moveTo(-w / 2, 0); for (let i = 0; i <= 60; i++) { const px = -w / 2 + i * w / 60; x.lineTo(px, top(px)); } x.lineTo(w / 2, 0); x.closePath(); x.fill(); x.globalCompositeOperation = 'source-over'; }
}
// Bermuda from the sea at dawn: green hills, white-roofed houses in pastel colours, a lighthouse, pink beaches
export function bermuda(x, o = {}) {
  const w = o.w || 300, h = o.h || 40, hz = o.haze ?? 0.2;
  const hill = (amp, col, seed, x0 = -0.5, x1 = 0.5) => { x.beginPath(); x.moveTo(w * x0, 0); for (let i = 0; i <= 80; i++) { const k = i / 80, px = w * lerp(x0, x1, k), e = Math.sin(i * 0.23 + seed) * 0.5 + Math.sin(i * 0.61 + seed * 2) * 0.25 + Math.sin(i * 0.09 + seed) * 0.5, env = Math.sin(Math.PI * k) ** 0.6; x.lineTo(px, h * 0.06 + amp * env * (0.65 + 0.35 * e)); } x.lineTo(w * x1, 0); x.closePath(); x.fillStyle = col; x.fill(); };
  hill(h * 0.75, '#5f8a7a', 1.1, -0.48, 0.3); hill(h * 0.55, '#3f8a4a', 2.3, -0.42, 0.46); hill(h * 0.32, '#4c9a52', 0.4, -0.3, 0.2);
  // the pink beaches along the water, little coves
  for (let i = 0; i < 9; i++) { const cx = w * (-0.4 + i * 0.1 + 0.02 * rnd(i)), cw = w * (0.035 + 0.02 * rnd(i + 2)); x.beginPath(); x.ellipse(cx, h * 0.03, cw, h * 0.05, 0, 0, Math.PI); x.fillStyle = '#f4b8b0'; x.fill(); }
  x.fillStyle = '#f2c4b8'; x.fillRect(-w * 0.44, 0, w * 0.88, h * 0.035);
  // houses: pastel walls, white stepped roofs
  const pastel = ['#f4d36a', '#f2a6b8', '#9fd0ea', '#f6f2e8', '#b8e0b0', '#f2b27a'];
  for (let i = 0; i < 34; i++) { const px = w * (-0.36 + 0.7 * rnd(i + 40)), base = h * (0.07 + 0.22 * rnd(i + 41)) * Math.sin(Math.PI * clamp((px / w + 0.45) / 0.9)), hw = w * 0.006, hh = h * 0.045;
    x.fillStyle = pastel[i % 6]; x.fillRect(px - hw, base, hw * 2, hh); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(px - hw * 1.15, base + hh); x.lineTo(px, base + hh * 1.7); x.lineTo(px + hw * 1.15, base + hh); x.closePath(); x.fill(); }
  // the lighthouse on its hill (white, a black lantern room)
  const lx = w * 0.2, ly = h * 0.42; x.fillStyle = '#f8f6f0'; x.beginPath(); x.moveTo(lx - 1.4, ly); x.lineTo(lx - 0.8, ly + h * 0.42); x.lineTo(lx + 0.8, ly + h * 0.42); x.lineTo(lx + 1.4, ly); x.closePath(); x.fill();
  x.fillStyle = '#2a2a2e'; x.fillRect(lx - 1.0, ly + h * 0.42, 2.0, h * 0.06); x.beginPath(); x.moveTo(lx - 1.1, ly + h * 0.48); x.lineTo(lx, ly + h * 0.56); x.lineTo(lx + 1.1, ly + h * 0.48); x.closePath(); x.fill();
  if (o.beam) { const g = x.createRadialGradient(lx, ly + h * 0.45, 0, lx, ly + h * 0.45, 6); g.addColorStop(0, `rgba(255,240,190,${o.beam})`); g.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = g; x.fillRect(lx - 6, ly + h * 0.45 - 6, 12, 12); }
  if (hz) { x.fillStyle = `rgba(250,210,200,${hz})`; x.fillRect(-w / 2, 0, w, h * 1.1); }
}
// a bank of fog: soft white lumps (o.a how thick)
export function fogBank(x, o = {}) {
  const w = o.w || 60, h = o.h || 10, a = o.a ?? 0.5, t = o.t || 0;
  for (let i = 0; i < 40; i++) { const px = (rnd(i) - 0.5) * w * 0.9 + 1.5 * Math.sin(t * 0.05 + i), py = h * (0.15 + 0.45 * rnd(i + 1)), r = h * (0.25 + 0.3 * rnd(i + 2));
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${o.col || '214,222,230'},${a * 0.5})`); g.addColorStop(1, `rgba(${o.col || '214,222,230'},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
}
// the ghost ship's table, from above (a flat card on the table top, 1.2 x 1.9): plates with half a meal, cups, bread
export function dinner(x, o = {}) {
  const plate = (cx, cy, left = 0.5, k = 0) => {
    x.beginPath(); x.arc(cx, cy, 0.13, 0, TAU); x.fillStyle = '#e8e2d2'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.arc(cx, cy, 0.095, 0, TAU); x.strokeStyle = 'rgba(0,0,0,0.15)'; x.stroke();
    x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 0.08, k, k + TAU * left); x.closePath(); x.fillStyle = '#8a5a34'; x.fill(); x.lineWidth = 0.004; x.strokeStyle = INK; x.stroke();
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(cx + 0.04 * Math.cos(k + i), cy + 0.04 * Math.sin(k + i), 0.013, 0, TAU); x.fillStyle = '#6a8a3a'; x.fill(); }
    x.beginPath(); x.moveTo(cx + 0.16, cy - 0.08); x.lineTo(cx + 0.16, cy + 0.1); x.lineWidth = 0.012; x.strokeStyle = '#9a9a98'; x.stroke();   // a knife
  };
  const cup = (cx, cy, tip = 0) => { x.beginPath(); x.arc(cx, cy, 0.045, 0, TAU); x.fillStyle = '#7a7a80'; x.fill(); x.lineWidth = 0.005; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(cx, cy, 0.035, 0, TAU); x.fillStyle = tip ? '#3a2014' : '#5a3a24'; x.fill(); };
  plate(-0.3, 0.55, 0.55, 0.4); plate(0.3, 0.6, 0.35, 2.1); plate(-0.32, -0.15, 0.7, 4.0); plate(0.32, -0.2, 0.45, 1.0); plate(0.0, -0.72, 0.6, 3.0);
  cup(-0.12, 0.78); cup(0.14, 0.4); cup(-0.12, -0.4); cup(0.48, 0.1, 1);
  // the bread: half a loaf, crumbs
  x.save(); x.translate(0.02, 0.15); x.rotate(0.3); x.beginPath(); x.ellipse(0, 0, 0.16, 0.08, 0, 0, TAU); x.fillStyle = '#c8904a'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.ellipse(0.12, 0, 0.03, 0.075, 0, 0, TAU); x.fillStyle = '#f2dcae'; x.fill(); x.stroke(); x.restore();
  for (let i = 0; i < 20; i++) { x.beginPath(); x.arc((rnd(i) - 0.5) * 0.5, 0.15 + (rnd(i + 1) - 0.5) * 0.4, 0.006, 0, TAU); x.fillStyle = '#c8904a'; x.fill(); }
  // a candle burned right down, a spoon
  x.beginPath(); x.arc(0.0, 0.42, 0.05, 0, TAU); x.fillStyle = '#b89a5a'; x.fill(); x.lineWidth = 0.005; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(0, 0.42, 0.025, 0, TAU); x.fillStyle = '#efe6cc'; x.fill();
  if (o.dust) { x.fillStyle = `rgba(200,210,215,${o.dust})`; x.fillRect(-0.6, -0.95, 1.2, 1.9); }
}
// the clock on the cabin wall (stopped at 3:09): o.tick (the pendulum still)
export function clock(x, o = {}) {
  x.beginPath(); x.roundRect(-0.18, 0.0, 0.36, 0.6, 0.04); x.fillStyle = '#5a3a22'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0, 0.42, 0.14, 0, TAU); x.fillStyle = '#efe6cc'; x.fill(); x.lineWidth = 0.01; x.stroke();
  for (let i = 0; i < 12; i++) { const b = i * TAU / 12; x.save(); x.translate(Math.sin(b) * 0.115, 0.42 + Math.cos(b) * 0.115); x.scale(1, -1); x.font = `400 ${0.032}px FellSC`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText(['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], 0, 0); x.restore(); }
  const hand = (a, l, w) => { x.beginPath(); x.moveTo(0, 0.42); x.lineTo(Math.sin(a) * l, 0.42 + Math.cos(a) * l); x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
  hand((3 + 9 / 60) / 12 * TAU, 0.07, 0.012); hand(9 / 60 * TAU, 0.11, 0.008);
  x.beginPath(); x.arc(0, 0.42, 0.012, 0, TAU); x.fillStyle = INK; x.fill();
  x.beginPath(); x.rect(-0.1, 0.05, 0.2, 0.2); x.fillStyle = '#2a1a10'; x.fill(); x.beginPath(); x.moveTo(0, 0.25); x.lineTo(0, 0.1); x.lineWidth = 0.006; x.strokeStyle = '#c8962e'; x.stroke(); x.beginPath(); x.arc(0, 0.1, 0.03, 0, TAU); x.fillStyle = '#c8962e'; x.fill();
  if (o.dark) { x.beginPath(); x.roundRect(-0.18, 0.0, 0.36, 0.6, 0.04); x.fillStyle = `rgba(6,10,24,${o.dark})`; x.fill(); }
}
// the open logbook on the desk (a flat card): two pages of writing, the last page half empty
export function logbookOpen(x, o = {}) {
  x.beginPath(); x.roundRect(-0.27, -0.19, 0.54, 0.38, 0.012); x.fillStyle = '#3a2214'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke();
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -0.18); x.quadraticCurveTo(s * 0.12, -0.165, s * 0.255, -0.175); x.lineTo(s * 0.255, 0.175); x.quadraticCurveTo(s * 0.12, 0.185, 0, 0.17); x.closePath(); x.fillStyle = '#e8dab4'; x.fill(); x.lineWidth = 0.004; x.stroke();
    const n = s < 0 ? 13 : 6; for (let i = 0; i < n; i++) { const y = 0.14 - i * 0.022, l = 0.17 + 0.04 * rnd(i + s * 9); x.beginPath(); x.moveTo(s * 0.03, y); for (let j = 0; j <= 10; j++) x.lineTo(s * (0.03 + l * j / 10), y + 0.003 * Math.sin(j * 2.3 + i)); x.lineWidth = 0.0035; x.strokeStyle = 'rgba(40,30,30,0.75)'; x.stroke(); } }
  if (o.dark) { x.beginPath(); x.roundRect(-0.27, -0.19, 0.54, 0.38, 0.012); x.fillStyle = `rgba(6,10,24,${o.dark})`; x.fill(); }
}
// things in a hand (toon holds: draw(x, hand, forearm angle, layer, t))
export const bookHeld = (open = 0) => (x, h, a, layer) => { if (layer !== 'front') return;
  x.save(); x.translate(h[0], h[1] + 0.02);
  if (open) { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.16, 0.03); x.lineTo(s * 0.16, 0.24); x.lineTo(0, 0.21); x.closePath(); x.fillStyle = '#e8dab4'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke();
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(s * 0.03, 0.18 - i * 0.025); x.lineTo(s * 0.13, 0.19 - i * 0.025); x.lineWidth = 0.005; x.strokeStyle = 'rgba(40,30,30,0.7)'; x.stroke(); } } }
  else { x.beginPath(); x.roundRect(-0.09, -0.02, 0.18, 0.25, 0.01); x.fillStyle = '#4a2a18'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.rect(-0.07, 0.0, 0.03, 0.21); x.fillStyle = '#e8dab4'; x.fill(); }
  x.restore(); };
export const candleHeld = (lit = 1) => (x, h, a, layer, t = 0) => { if (layer !== 'front') return;
  x.save(); x.translate(h[0], h[1]);
  x.beginPath(); x.ellipse(0, -0.01, 0.07, 0.018, 0, 0, TAU); x.fillStyle = '#b08a3c'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.rect(-0.022, 0, 0.044, 0.12); x.fillStyle = '#f4eedc'; x.fill(); x.stroke();
  if (lit) { const f = 1 + 0.1 * Math.sin(t * 11); x.beginPath(); x.ellipse(0, 0.155 * f, 0.016, 0.034 * f, 0, 0, TAU); x.fillStyle = '#ffc23a'; x.fill(); x.beginPath(); x.ellipse(0, 0.148, 0.007, 0.016, 0, 0, TAU); x.fillStyle = '#fff6d0'; x.fill(); }
  x.restore(); };
// a hand cupped round the mouth, calling (no prop: the pose does it); a coat over the shoulders: none

// ================================================================== pictures
// Crane's chart: the islands, Bermuda far to the north-east, his straight red line right through the empty middle
function chart(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  grad(x, '#e8d6a8', '#d8c08a'); x.strokeStyle = 'rgba(90,60,30,0.18)'; x.lineWidth = 2; for (let i = 0; i < 24; i++) { x.beginPath(); x.moveTo(0, i * 48); x.lineTo(W0, i * 48 + 30); x.stroke(); }
  mapLand(x, '#b8a070', '#7a5a34', 1);
  x.setLineDash([2, 18]); x.lineWidth = 6; x.strokeStyle = 'rgba(90,60,30,0.5)'; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 240, 40); x.lineTo(i * 240, 1040); x.stroke(); } x.setLineDash([]);
  // the line, drawn with the finger
  const a = [520, 760], b = [1500, 200], u = E2(k * 1.6), e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  x.beginPath(); x.moveTo(...a); x.lineTo(...e); x.lineWidth = 12; x.strokeStyle = '#c0281c'; x.stroke();
  // whispers: "the Triangle" written very faintly in the middle
  ptext(x, 'here be . . . ?', 1080, 560, 70, { color: 'rgba(60,30,20,0.55)', font: 'Fell', weight: 400, rot: -0.2, alpha: pop(k, 0.6, 0.2) });
  // the finger
  x.save(); x.translate(e[0], e[1]); x.rotate(-0.5); x.beginPath(); x.roundRect(-22, 0, 44, 360, 22); x.fillStyle = '#f7f2e9'; x.fill(); out(x, 6);
  x.beginPath(); x.roundRect(-30, 200, 60, 260, 20); x.fillStyle = '#263667'; x.fill(); out(x, 6); x.fillStyle = '#e6b440'; x.fillRect(-30, 200, 60, 18); x.restore();
  frame(x); void t;
}
// the islands (map coordinates on a 1920 x 1080 sheet): the American coast and Florida, Cuba, the Bahamas,
// Hispaniola, Puerto Rico, Bermuda
export const MIAMI = [560, 520], BERMUDA = [1500, 200], PR = [1330, 860];
export function mapLand(x, land, ink, k = 1) {
  x.save(); x.globalAlpha *= k;
  blob(x, [[0, 0], [700, 0], [720, 90], [640, 170], [600, 260], [560, 320], [575, 420], [585, 500], [560, 560], [520, 540], [470, 430], [420, 330], [330, 300], [200, 330], [0, 360]], land, 4);   // the coast and Florida
  blob(x, [[250, 690], [420, 660], [600, 700], [760, 740], [900, 800], [860, 820], [700, 790], [520, 760], [380, 740], [250, 720]], land, 4);   // Cuba
  blob(x, [[960, 790], [1080, 770], [1210, 800], [1220, 850], [1100, 870], [990, 850]], land, 4);   // Hispaniola
  blob(x, [[1290, 850], [1360, 845], [1375, 868], [1295, 875]], land, 3);   // Puerto Rico
  for (let i = 0; i < 16; i++) { const px = 640 + 300 * rnd(i + 70) * (0.4 + 0.6 * rnd(i)), py = 520 + 220 * rnd(i + 71); x.beginPath(); x.ellipse(px, py, 8 + 14 * rnd(i + 72), 4 + 6 * rnd(i + 73), rnd(i) * 3, 0, TAU); x.fillStyle = land; x.fill(); x.lineWidth = 2; x.strokeStyle = ink; x.stroke(); }
  x.beginPath(); x.arc(BERMUDA[0], BERMUDA[1], 10, 0, TAU); x.fillStyle = land; x.fill(); x.lineWidth = 3; x.strokeStyle = ink; x.stroke();
  x.restore();
}
// the Triangle: Miami, Bermuda, Puerto Rico; then Texas beside it; then the ships and planes that went missing
function triangle(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  grad(x, '#1a5a8a', '#0c3a62'); for (let r = 0; r < 30; r++) { x.strokeStyle = 'rgba(255,255,255,0.05)'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 30, r * 38 + 6 * Math.sin(i * 0.7 + r + t * 0.4)); x.stroke(); }
  const k2 = clamp((k - 0.55) / 0.45), dim = 1 - 0.55 * pop(k2, 0, 0.1);
  mapLand(x, '#7ab060', '#2a3a20', dim);
  const seg = [[MIAMI, BERMUDA, 0.08, 0.2], [BERMUDA, PR, 0.24, 0.36], [PR, MIAMI, 0.38, 0.5]];
  const fill = pop(k, 0.48, 0.06);
  if (fill > 0) { x.beginPath(); x.moveTo(...MIAMI); x.lineTo(...BERMUDA); x.lineTo(...PR); x.closePath(); x.fillStyle = `rgba(160,20,20,${0.35 * fill * (0.85 + 0.15 * Math.sin(t * 3))})`; x.fill(); }
  for (const [a, b, s, e] of seg) { const u = E2((k - s) / (e - s)); if (u <= 0) continue; x.beginPath(); x.moveTo(...a); x.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u)); x.lineWidth = 10; x.strokeStyle = '#e8231c'; x.stroke(); }
  for (const [p, n, s, dx, dy] of [[MIAMI, 'MIAMI', 0.0, -150, 10], [BERMUDA, 'BERMUDA', 0.1, 0, -60], [PR, 'PUERTO RICO', 0.26, 40, 70]]) {
    const a = pop(k, s, 0.06); if (a <= 0) continue; x.beginPath(); x.arc(p[0], p[1], 16, 0, TAU); x.fillStyle = '#ffe600'; x.fill(); out(x, 5); lab(x, n, p[0] + dx, p[1] + dy, 58, a * dim + (1 - dim) * 0.4); }
  // Texas, to scale, slides in on the left
  if (k2 > 0) {
    const TX = [[0.35, 0], [0.52, 0], [0.52, 0.3], [0.7, 0.36], [0.95, 0.38], [0.98, 0.7], [0.86, 0.8], [0.72, 0.88], [0.62, 1.0], [0.5, 0.88], [0.4, 0.72], [0.3, 0.62], [0.22, 0.58], [0.12, 0.52], [0.0, 0.42], [0.35, 0.4]];
    const s = 520, ox = lerp(-560, 80, E2(k2 / 0.25)), oy = 420;
    x.beginPath(); TX.forEach(([u, v], i) => (i ? x.lineTo : x.moveTo).call(x, ox + u * s, oy + v * s)); x.closePath(); x.fillStyle = '#e8b04a'; x.fill(); out(x, 6);
    lab(x, 'TEXAS', ox + 0.6 * s, oy + 0.55 * s, 64);
    lab(x, 'ALMOST 2 x TEXAS', 1210, 520, 72, pop(k2, 0.22, 0.1));
    // the ships and planes that vanished: they fade out, one by one
    const icons = [[1000, 420, 'ship'], [1200, 640, 'plane'], [880, 640, 'ship'], [1340, 470, 'plane'], [1120, 330, 'ship'], [1000, 760, 'plane']];
    icons.forEach(([px, py, kind], i) => { const on = pop(k2, 0.45 + i * 0.03, 0.05), off = pop(k2, 0.68 + i * 0.05, 0.08); if (on <= 0) return; const a = on * (1 - off);
      x.save(); x.globalAlpha = a; if (kind === 'ship') ship(x, px, py, 2.2, { flag: null }); else avenger(x, px, py, 9, { col: '#9aa8b4' }); x.restore();
      if (off > 0) ptext(x, '?', px, py - 20, 90, { color: '#ffe600', outline: INK, alpha: off }); });
  }
}
// Columbus's log, 1492: the compass that pointed wrong, the flame that fell into the sea, the little candle light
function columbus(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); frame(x);
  ptext(x, 'THE LOG OF COLUMBUS', 960, 112, 84, { color: '#3a2414', font: 'Pirata', weight: 400 });
  ptext(x, '1492', 960, 190, 64, { color: '#a02a1a', font: 'Pirata', weight: 400 });
  const P = [[400, '13 SEPTEMBER', 0.0], [960, '15 SEPTEMBER', 0.36], [1520, '11 OCTOBER', 0.7]];
  P.forEach(([px, d, s], i) => { const a = pop(k, s, 0.06); if (a <= 0) return; x.save(); x.globalAlpha = a;
    x.beginPath(); x.roundRect(px - 250, 260, 500, 560, 24); x.fillStyle = i === 0 ? '#f6eedb' : '#0e1a34'; x.fill(); out(x, 5);
    if (i === 0) { dial(x, px, 520, 170, 0.32 + 0.04 * Math.sin(t * 2)); x.setLineDash([14, 12]); x.beginPath(); x.moveTo(px, 340); x.lineTo(px, 700); x.lineWidth = 5; x.strokeStyle = '#3a2414'; x.stroke(); x.setLineDash([]);
      ptext(x, 'POLE STAR', px - 90, 315, 40, { color: '#3a2414', font: 'FellSC', weight: 400 }); }
    if (i === 1) { for (let j = 0; j < 40; j++) { x.fillStyle = `rgba(255,255,255,${rnd(j) * 0.7})`; x.beginPath(); x.arc(px - 240 + 480 * rnd(j + 1), 270 + 380 * rnd(j + 2), 1.5 + 2 * rnd(j + 3), 0, TAU); x.fill(); }
      const u = ((t * 0.5) % 1), fx = px + 180 - 300 * u, fy = 300 + 380 * u;
      const g = x.createLinearGradient(fx + 200, fy - 250, fx, fy); g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(1, 'rgba(255,220,120,0.9)'); x.strokeStyle = g; x.lineWidth = 26; x.beginPath(); x.moveTo(fx + 200, fy - 250); x.lineTo(fx, fy); x.stroke();
      x.beginPath(); x.arc(fx, fy, 22, 0, TAU); x.fillStyle = '#fff2b0'; x.fill(); x.fillStyle = '#123a5a'; x.fillRect(px - 248, 700, 496, 118); }
    if (i === 2) { x.fillStyle = '#123a5a'; x.fillRect(px - 248, 640, 496, 178); ship(x, px + 110, 660, 3.2, { flag: null, sail: '#c8c0a8', hull: '#3a2a1a' });
      const by = 640 + 8 * Math.sin(t * 2.4); const g = x.createRadialGradient(px - 150, by, 0, px - 150, by, 60); g.addColorStop(0, 'rgba(255,230,150,1)'); g.addColorStop(0.2, 'rgba(255,190,90,0.6)'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(px - 210, by - 60, 120, 120); }
    x.restore(); lab(x, d, px, 880, 54, a);
    lab(x, ['THE COMPASS WAS WRONG', 'FIRE FROM THE SKY', 'A LITTLE CANDLE'][i], px, 950, 50, a); });
}
// the Sargasso Sea: the only sea with no coast, a golden raft of weed in the middle of the Atlantic
function sargasso(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  grad(x, '#1a5a8a', '#0c3a62');
  blob(x, [[0, 80], [380, 120], [520, 330], [430, 560], [300, 700], [120, 1000], [0, 1080]], '#7ab060', 5);    // the Americas
  blob(x, [[1920, 60], [1560, 120], [1500, 330], [1600, 520], [1640, 760], [1760, 1080], [1920, 1080]], '#c8a060', 5);  // Europe and Africa
  // the currents going round it
  for (let i = 0; i < 4; i++) { const a0 = t * 0.4 + i * TAU / 4; x.beginPath(); x.ellipse(960, 520, 470, 290, 0, a0, a0 + 1.0); x.lineWidth = 12; x.strokeStyle = 'rgba(255,255,255,0.5)'; x.stroke(); const ex = 960 + 470 * Math.cos(a0 + 1.0), ey = 520 + 290 * Math.sin(a0 + 1.0); x.beginPath(); x.arc(ex, ey, 12, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fill(); }
  // the golden sea
  const a = pop(k, 0.05, 0.12);
  x.save(); x.globalAlpha = a; x.beginPath(); x.ellipse(960, 520, 360, 200, 0, 0, TAU); x.fillStyle = 'rgba(232,180,58,0.55)'; x.fill(); x.setLineDash([18, 14]); out(x, 5); x.setLineDash([]);
  for (let i = 0; i < 160; i++) { const r = Math.sqrt(rnd(i)), b = rnd(i + 1) * TAU, px = 960 + 340 * r * Math.cos(b), py = 520 + 185 * r * Math.sin(b); x.beginPath(); x.ellipse(px, py, 8, 4, b, 0, TAU); x.fillStyle = ['#c8901e', '#e4b83a', '#a87418'][i % 3]; x.fill(); }
  x.restore();
  lab(x, 'THE SARGASSO SEA', 960, 520, 76, a);
  lab(x, 'NO COAST AT ALL', 960, 900, 72, pop(k, 0.25, 0.08));
  // a close-up: the weed and its little air floats
  const b = pop(k, 0.5, 0.1); if (b > 0) { x.save(); x.globalAlpha = b; x.beginPath(); x.arc(1580, 300, 210, 0, TAU); x.fillStyle = '#2a7aa8'; x.fill(); x.save(); x.clip();
    for (let i = 0; i < 14; i++) { const px = 1400 + 360 * rnd(i + 30), py = 120 + 360 * rnd(i + 31); x.beginPath(); x.ellipse(px, py, 46, 16, rnd(i) * 3, 0, TAU); x.fillStyle = '#c8901e'; x.fill(); out(x, 3); x.beginPath(); x.arc(px + 30, py - 18, 11, 0, TAU); x.fillStyle = '#f0c850'; x.fill(); out(x, 3); }
    x.restore(); x.beginPath(); x.arc(1580, 300, 210, 0, TAU); out(x, 8); x.restore(); }
}
// lightning is about five times hotter than the surface of the sun
function lightning(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); night(x, t, 80);
  // the bolt
  const fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 17)) * (Math.sin(t * 3) > 0.3 ? 1 : 0.4);
  const pts = [[520, 40]]; for (let i = 1; i <= 12; i++) pts.push([520 + (rnd(i + 3) - 0.5) * 160, 40 + i * 78]);
  for (const [w, c] of [[60, `rgba(120,150,255,${0.2 * fl})`], [26, `rgba(180,200,255,${0.6 * fl})`], [10, '#ffffff']]) { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.lineWidth = w; x.strokeStyle = c; x.lineJoin = 'round'; x.stroke(); }
  // the sun
  const g = x.createRadialGradient(1420, 470, 40, 1420, 470, 330); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.55, '#ffc23a'); g.addColorStop(0.75, 'rgba(255,150,40,0.6)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(1090, 140, 660, 660);
  x.beginPath(); x.arc(1420, 470, 230, 0, TAU); x.fillStyle = '#ffb21e'; x.fill(); out(x, 6);
  lab(x, 'LIGHTNING', 520, 950, 78); lab(x, 'THE SUN', 1420, 800, 70);
  lab(x, '30,000 °C', 520, 1030 - 980 + 120, 64, pop(k, 0.2, 0.1)); lab(x, '5,500 °C', 1420, 880, 60, pop(k, 0.3, 0.1));
  const a = pop(k, 0.45, 0.1); if (a > 0) { ptext(x, '5 x HOTTER', 960, 520, 130, { color: '#ffe600', outline: INK, alpha: a, rot: -0.08 }); }
}
// storms from nowhere: warm water + cold wind = a storm in under an hour
function storms(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#3a5a7a', '#8aa4b8', 0, 640); seaBand(x, 640, '#2a6a8a', '#0a3050', t);
  for (let i = 0; i < 6; i++) { const px = 260 + i * 120, y = 900 - ((t * 120 + i * 70) % 260); arrow(x, px, y + 60, px, y - 40, `rgba(255,120,40,${pop(k, 0.05, 0.1)})`, 14); }
  lab(x, 'WARM WATER', 560, 1000, 64, pop(k, 0.05, 0.1));
  for (let i = 0; i < 4; i++) { const y = 200 + i * 80, px = 1900 - ((t * 260 + i * 160) % 700); arrow(x, px, y, px - 220, y + 20, `rgba(120,190,255,${pop(k, 0.2, 0.1)})`, 14); }
  lab(x, 'COLD WIND', 1500, 120, 64, pop(k, 0.2, 0.1));
  const c = pop(k, 0.4, 0.3); if (c > 0) { x.save(); x.globalAlpha = c; const s = 0.4 + 0.6 * c; for (let i = 0; i < 18; i++) { const px = 960 + (rnd(i) - 0.5) * 700 * s, py = 380 - rnd(i + 1) * 260 * s, r = (80 + 90 * rnd(i + 2)) * s; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = i % 2 ? '#2a2e38' : '#3a404c'; x.fill(); } x.restore(); }
  const d = pop(k, 0.62, 0.1); if (d > 0) { card(x, 960, 800, 620, 150, `rgba(255,250,240,${0.9 * d})`); ptext(x, 'LESS THAN 1 HOUR', 960, 800, 84, { color: '#a02a1a', font: 'Pirata', weight: 400, alpha: d }); }
}
// Saint Elmo's fire: blue light round the tips of the masts in a thunderstorm; named after the sailors' saint
function elmo(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); night(x, t, 60); seaBand(x, 820, '#0e2440', '#050c18', t, 'rgba(160,190,255,0.12)');
  ship(x, 700, 820, 19, { hull: '#2a1c12', band: '#6a5a3a', sail: '#5a5a62', flag: null });
  const tips = [[605, 290], [814, 290], [505, 330], [705, 330], [715, 330], [915, 330]];
  for (const [px, py] of tips) { const f = 0.7 + 0.3 * Math.sin(t * 23 + px); const g = x.createRadialGradient(px, py, 0, px, py, 90 * f); g.addColorStop(0, 'rgba(240,248,255,1)'); g.addColorStop(0.15, 'rgba(140,190,255,0.85)'); g.addColorStop(1, 'rgba(60,90,255,0)'); x.fillStyle = g; x.fillRect(px - 100, py - 100, 200, 200);
    x.strokeStyle = 'rgba(200,230,255,0.8)'; x.lineWidth = 2; for (let j = 0; j < 6; j++) { const a = rnd(j + px + Math.floor(t * 12)) * TAU; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 30, py + Math.sin(a) * 30); x.stroke(); } }
  lab(x, "SAINT ELMO'S FIRE", 1380, 200, 84);
  const a = pop(k, 0.3, 0.1); if (a > 0) { card(x, 1420, 520, 760, 330, `rgba(14,26,52,${0.85 * a})`); ptext(x, 'ELECTRICITY', 1420, 440, 76, { color: '#9ac8ff', outline: INK, alpha: a }); ptext(x, 'IN THE AIR GLOWS', 1420, 530, 66, { color: '#fff', outline: INK, alpha: a }); ptext(x, 'round tall, pointed things', 1420, 620, 54, { color: '#c8d8f0', alpha: a }); }
  const b = pop(k, 0.7, 0.1); if (b > 0) lab(x, "NAMED AFTER THE SAILORS' SAINT", 1420, 900, 54, b);
}
// rogue waves: a sailors' story for centuries, until a platform in the North Sea measured one (1 January 1995)
function rogueFact(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.42) { parchment(x); frame(x); const u = k / 0.42;
    // an old drawing: a wave as tall as a church over a little ship
    x.save(); x.beginPath(); x.moveTo(200, 900); x.bezierCurveTo(500, 880, 700, 200, 1050, 180); x.bezierCurveTo(1250, 170, 1300, 300, 1200, 360); x.bezierCurveTo(1120, 420, 1080, 600, 1400, 900); x.closePath(); x.fillStyle = '#5a7a7a'; x.fill(); out(x, 6);
    x.strokeStyle = 'rgba(30,40,40,0.5)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(420 + i * 30, 880); x.quadraticCurveTo(700 + i * 18, 500, 960 + i * 8, 230 + i * 5); x.stroke(); } x.restore();
    ship(x, 1500, 900, 4.2, { flag: null, sail: '#e8dcc0' });
    ptext(x, "SAILORS' STORIES", 960, 112, 92, { color: '#3a2414', font: 'Pirata', weight: 400 });
    const s = pop(u, 0.55, 0.12); if (s > 0) { x.save(); x.translate(1450, 380); x.rotate(-0.18); x.globalAlpha = s; x.beginPath(); x.roundRect(-260, -80, 520, 160, 20); x.lineWidth = 14; x.strokeStyle = '#c0281c'; x.stroke(); ptext(x, 'MADE UP?', 0, 4, 110, { color: '#c0281c', font: 'Anton', weight: 400 }); x.restore(); }
    return; }
  const u = clamp((k - 0.42) / 0.58);
  grad(x, '#5a6a7a', '#9aa8b4', 0, 700); seaBand(x, 700, '#2a4a5a', '#0a2030', t);
  // the platform (steel legs, a deck) and its wave record
  x.fillStyle = '#c8c4b8'; x.strokeStyle = INK; for (const lx of [260, 420]) { x.fillRect(lx - 14, 380, 28, 560); x.lineWidth = 5; x.strokeRect(lx - 14, 380, 28, 560); }
  x.fillStyle = '#e8b040'; x.fillRect(200, 330, 290, 60); x.lineWidth = 5; x.strokeRect(200, 330, 290, 60); x.fillStyle = '#d8d4c8'; x.fillRect(240, 250, 120, 80); x.strokeRect(240, 250, 120, 80);
  lab(x, 'NORTH SEA', 345, 190, 56); lab(x, '1 JANUARY 1995', 345, 1010, 56);
  // the record: little waves, then one giant
  card(x, 1170, 440, 1100, 560, 'rgba(250,250,245,0.94)');
  x.beginPath(); for (let i = 0; i <= 200; i++) { const px = 640 + i * 5.2, sp = Math.exp(-(((i - 128) / 4) ** 2)), d = (rnd(i) - 0.5) * 50 + 30 * Math.sin(i * 0.5); const v = d + sp * (E2(u / 0.4) * 420); if (px > 640 + 1040 * E2(u / 0.45)) break; i ? x.lineTo(px, 560 - v) : x.moveTo(px, 560 - v); } x.lineWidth = 6; x.strokeStyle = '#2a4a8a'; x.stroke();
  const h = pop(u, 0.4, 0.1); if (h > 0) { lab(x, '25 METRES', 1300, 150, 70, h); }
  // an eight-storey building beside it, for size
  const b = pop(u, 0.6, 0.12); if (b > 0) { x.save(); x.globalAlpha = b; x.fillStyle = '#d8c8a8'; x.fillRect(1500, 160, 170, 400); x.lineWidth = 5; x.strokeStyle = INK; x.strokeRect(1500, 160, 170, 400); for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) { x.fillStyle = '#5a7a9a'; x.fillRect(1515 + c * 52, 175 + r * 48, 36, 30); } x.restore(); lab(x, '8 FLOORS', 1585, 640, 52, b); }
  const r = pop(u, 0.82, 0.1); if (r > 0) lab(x, 'ROGUE WAVES: REAL', 1170, 820, 80, r);
}
// the USS Cyclops, March 1918: 306 people on board; no call for help, no wreck, nothing
function cyclops(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#3a4654', '#7a8a98', 0, 640); seaBand(x, 640, '#2a4a5a', '#081c2a', t);
  const fade = 1 - pop(k, 0.62, 0.2);
  x.save(); x.globalAlpha = fade; const by = 650 + 6 * Math.sin(t);
  x.beginPath(); x.moveTo(280, by - 90); x.lineTo(1660, by - 100); x.lineTo(1700, by - 160); x.lineTo(1640, by + 20); x.lineTo(320, by + 30); x.lineTo(250, by - 120); x.closePath(); x.fillStyle = '#6a6e72'; x.fill(); out(x, 6);
  x.fillStyle = '#9a3a2a'; x.fillRect(300, by - 5, 1360, 26);
  for (let i = 0; i < 12; i++) { const px = 420 + i * 95; x.fillStyle = '#4a4e52'; x.fillRect(px - 8, by - 330, 16, 240); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(px - 8, by - 330, 16, 240); x.beginPath(); x.moveTo(px - 50, by - 300); x.lineTo(px + 50, by - 300); x.lineWidth = 8; x.stroke(); }
  x.fillStyle = '#d8d4c8'; x.fillRect(1450, by - 220, 130, 120); x.lineWidth = 5; x.strokeRect(1450, by - 220, 130, 120); x.fillStyle = '#3a3a3a'; x.fillRect(1490, by - 300, 40, 80); x.strokeRect(1490, by - 300, 40, 80);
  x.restore();
  lab(x, 'USS CYCLOPS', 960, 110, 96); lab(x, '1918', 960, 200, 70);
  lab(x, '306 PEOPLE ON BOARD', 960, 900, 76, pop(k, 0.25, 0.1));
  const q = pop(k, 0.75, 0.1); if (q > 0) { ptext(x, '?', 960, 560, 300, { color: '#ffe600', outline: INK, alpha: q }); lab(x, 'NEVER FOUND', 960, 1000, 80, q); }
}
// Flight 19, 5 December 1945: five navy planes; the leader's compasses stopped working; they flew the wrong way until
// the fuel ran out; the flying boat sent to find them was lost too
function flight19(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#5a8ab8', '#c8dcea', 0, 700); seaBand(x, 700, '#2a6a9a', '#0a3050', t);
  const ph2 = clamp((k - 0.5) / 0.5);
  const lost = pop(ph2, 0.45, 0.25);
  for (let i = 0; i < 5; i++) { const px = (k < 0.5 ? 520 + i * 160 + 40 * Math.sin(t * 0.8) : 420 + i * 160 - ph2 * 300) + (i % 2) * 40, py = 360 + (i % 2) * 90 + i * 12 + 6 * Math.sin(t * 1.5 + i);
    avenger(x, px, py, 11, { a: 1 - lost * (0.6 + 0.4 * (i / 4)) }); }
  lab(x, 'FLIGHT 19', 960, 110, 100); lab(x, '5 DECEMBER 1945', 960, 200, 62);
  if (k < 0.5) { const a = pop(k, 0.45, 0.1) * 0 + pop(k, 0.2, 0.1); if (a > 0) { x.save(); x.globalAlpha = a; card(x, 1450, 820, 760, 200); ptext(x, '"Both my compasses', 1450, 785, 62, { color: INK }); ptext(x, 'are out."', 1450, 855, 62, { color: INK }); x.restore(); dial(x, 520, 840, 110, t * 2.6, { cross: false }); } }
  else {
    // the fuel runs out; the rescue plane too
    const f = pop(ph2, 0.0, 0.1); if (f > 0) { x.save(); x.globalAlpha = f; x.beginPath(); x.arc(380, 880, 130, Math.PI, TAU); x.fillStyle = '#f6efdc'; x.fill(); out(x, 6); ptext(x, 'E', 270, 850, 50, { color: '#c0281c', font: 'Anton', weight: 400 }); ptext(x, 'F', 490, 850, 50, { color: INK, font: 'Anton', weight: 400 });
      const a = Math.PI + 0.25 + 0.6 * (1 - E2(ph2 / 0.4)); x.beginPath(); x.moveTo(380, 880); x.lineTo(380 + Math.cos(a) * 110, 880 + Math.sin(a) * 110); x.lineWidth = 10; x.strokeStyle = '#c0281c'; x.stroke(); x.restore(); lab(x, 'NO FUEL', 380, 960, 56, f); }
    arrow(x, 1420, 520, 1820, 600, `rgba(232,35,28,${pop(ph2, 0.1, 0.1)})`, 16); lab(x, 'THE WRONG WAY', 1560, 690, 56, pop(ph2, 0.1, 0.1));
    const r = pop(ph2, 0.7, 0.1); if (r > 0) { lab(x, 'AND THE RESCUE PLANE TOO', 1250, 880, 60, r); }
    if (lost > 0) ptext(x, '?', 1000, 420, 200, { color: '#ffe600', outline: INK, alpha: lost });
  }
}
// the North Star: every other star turns round it; it sits almost right above the North Pole
function polarisPic(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#03081a', '#0e1c3c');
  const cx = 960, cy = 380, sw = 0.35 + 1.6 * E2(k / 0.6);
  for (let i = 0; i < 140; i++) { const r = 40 + 900 * Math.sqrt(rnd(i)), a0 = rnd(i + 1) * TAU; x.beginPath(); x.arc(cx, cy, r, a0, a0 + sw * (0.5 + 0.5 * rnd(i + 2))); x.lineWidth = 2 + 2 * rnd(i + 3); x.strokeStyle = `rgba(${200 + 55 * rnd(i + 4)},${210 + 40 * rnd(i + 5)},255,${0.3 + 0.5 * rnd(i + 6)})`; x.stroke(); }
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, 70); g.addColorStop(0, '#ffffff'); g.addColorStop(0.2, 'rgba(220,235,255,0.9)'); g.addColorStop(1, 'rgba(160,200,255,0)'); x.fillStyle = g; x.fillRect(cx - 70, cy - 70, 140, 140);
  lab(x, 'THE NORTH STAR', cx, cy - 120, 80);
  const a = pop(k, 0.55, 0.12); if (a > 0) { x.save(); x.globalAlpha = a; x.beginPath(); x.arc(cx, 1240, 470, Math.PI, TAU); x.fillStyle = '#2a7ab8'; x.fill(); out(x, 6);
    blob(x, [[720, 860], [840, 800], [960, 790], [1080, 805], [1200, 850], [1100, 870], [960, 850], [820, 880]], '#f4f6f8', 4);
    x.setLineDash([16, 14]); x.beginPath(); x.moveTo(cx, 780); x.lineTo(cx, cy + 50); x.lineWidth = 6; x.strokeStyle = '#ffe600'; x.stroke(); x.setLineDash([]); x.restore(); lab(x, 'NORTH POLE', cx, 1000, 64, a); }
}
// Bermuda's pink sand: tiny red shells from little creatures on the reefs
function pinksand(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#8ad0ea', '#d8f0f6', 0, 430); seaBand(x, 430, '#3ab0c8', '#2a90b0', t, 'rgba(255,255,255,0.35)');
  x.fillStyle = '#f6c8c0'; x.beginPath(); x.moveTo(0, 620); x.quadraticCurveTo(960, 520, 1920, 640); x.lineTo(1920, 1080); x.lineTo(0, 1080); x.closePath(); x.fill();
  for (let i = 0; i < 900; i++) { x.fillStyle = ['#f2b0a8', '#fae0d8', '#e8948c', '#fff0ea'][i % 4]; x.fillRect(rnd(i) * 1920, 600 + rnd(i + 1) * 480, 4, 4); }
  const a = pop(k, 0.2, 0.12); if (a > 0) { x.save(); x.globalAlpha = a; x.beginPath(); x.arc(1300, 560, 300, 0, TAU); x.fillStyle = '#fbe6e0'; x.fill(); x.save(); x.clip();
    for (let i = 0; i < 26; i++) { const px = 1020 + 560 * rnd(i + 40), py = 280 + 560 * rnd(i + 41), r = 22 + 22 * rnd(i + 42); for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(px + Math.cos(j * 1.3) * r * 0.45 * j / 4, py + Math.sin(j * 1.3) * r * 0.45 * j / 4, r * (0.35 + 0.13 * j), 0, TAU); x.fillStyle = j % 2 ? '#d8483a' : '#e86a58'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#8a2a22'; x.stroke(); } }
    x.restore(); x.beginPath(); x.arc(1300, 560, 300, 0, TAU); out(x, 10); x.beginPath(); x.moveTo(1510, 770); x.lineTo(1680, 960); x.lineWidth = 40; x.strokeStyle = '#5a3a22'; x.stroke(); x.restore(); lab(x, 'TINY RED SHELLS', 1300, 930, 64, a); }
  lab(x, 'PINK BEACHES', 480, 280, 90);
}
// the name: a story in a magazine, 1964
function gaddis(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#2a2420', '#4a3a2e');
  x.save(); x.translate(960, 560); x.rotate(-0.04 + 0.01 * Math.sin(t * 0.5)); x.scale(lerp(0.92, 1.0, E2(k)), lerp(0.92, 1.0, E2(k)));
  x.fillStyle = '#e8dcc0'; x.fillRect(-420, -500, 840, 1000); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(-420, -500, 840, 1000);
  x.fillStyle = '#c0281c'; x.fillRect(-420, -500, 840, 150); ptext(x, 'FEBRUARY 1964', 0, -470 + 46, 44, { color: '#fff', font: 'Anton', weight: 400 });
  // the cover picture: a ship pulled down into a dark triangle
  x.fillStyle = '#0c2a40'; x.fillRect(-380, -320, 760, 560); x.beginPath(); x.moveTo(-300, 200); x.lineTo(0, -280); x.lineTo(300, 200); x.closePath(); x.fillStyle = '#04121e'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#e8b040'; x.stroke();
  for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(0, 40, 40 + i * 30, t * 2 + i, t * 2 + i + 2.2); x.lineWidth = 4; x.strokeStyle = 'rgba(160,200,220,0.5)'; x.stroke(); }
  x.save(); x.translate(20, 10); x.rotate(0.6); ship(x, 0, 0, 3.6, { flag: null, sail: '#c8c0a8', hull: '#3a2a1a' }); x.restore();
  ptext(x, 'THE DEADLY', 0, 300, 76, { color: INK, font: 'Anton', weight: 400 }); ptext(x, 'BERMUDA TRIANGLE', 0, 385, 76, { color: '#c0281c', font: 'Anton', weight: 400 });
  ptext(x, 'by Vincent Gaddis', 0, 455, 44, { color: INK, font: 'Fell', weight: 400 });
  x.restore();
}
// the people who count shipwrecks: no more losses here than anywhere else; one of the busiest seas in the world
function busy(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#1a5a8a', '#0c3a62'); mapLand(x, '#7ab060', '#2a3a20', 1);
  const R = [[[560, 520], [1900, 160]], [[560, 520], [1900, 420]], [[640, 300], [1900, 700]], [[900, 790], [1900, 300]], [[1330, 860], [1900, 900]], [[560, 520], [1400, 1080]], [[700, 40], [1330, 860]], [[0, 640], [1900, 560]], [[300, 700], [1900, 780]], [[1500, 200], [600, 1080]]];
  R.forEach(([a, b], i) => { const u = pop(k, i * 0.03, 0.15); if (u <= 0) return; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(...a); x.lineTo(lerp(a[0], b[0], u), lerp(a[1], b[1], u)); x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,0.6)'; x.stroke(); x.setLineDash([]);
    for (let j = 0; j < 3; j++) { const f = ((t * 0.04 + j / 3 + rnd(i)) % 1) * u; ship(x, lerp(a[0], b[0], f), lerp(a[1], b[1], f), 1.3, { flag: null }); } });
  const a = pop(k, 0.35, 0.1); if (a > 0) { card(x, 960, 940, 1200, 140, `rgba(255,250,240,${0.92 * a})`); ptext(x, 'ONE OF THE BUSIEST SEAS IN THE WORLD', 960, 940, 60, { color: INK, font: 'Anton', weight: 400, alpha: a }); }
  const b = pop(k, 0.6, 0.1); if (b > 0) { x.save(); x.translate(1500, 330); x.rotate(-0.15); x.globalAlpha = b; x.beginPath(); x.roundRect(-330, -110, 660, 220, 24); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fill(); x.lineWidth = 14; x.strokeStyle = '#2a8a3a'; x.stroke(); ptext(x, 'NO MORE LOSSES', 0, -30, 72, { color: '#2a8a3a', font: 'Anton', weight: 400 }); ptext(x, 'THAN ANYWHERE ELSE', 0, 50, 56, { color: '#2a8a3a', font: 'Anton', weight: 400 }); x.restore(); }
}
// the real dangers: sudden storms, rogue waves and the Gulf Stream, a fast river inside the ocean
function gulf(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#1a5a8a', '#0c3a62'); mapLand(x, '#7ab060', '#2a3a20', 1);
  const P = [[250, 1080], [420, 860], [620, 640], [660, 420], [760, 220], [1000, 90], [1400, 20], [1920, 0]];
  const u = pop(k, 0.28, 0.2);
  if (u > 0) { x.save(); x.globalAlpha = u; x.beginPath(); x.moveTo(...P[0]); for (let i = 1; i < P.length; i++) x.lineTo(...P[i]); x.lineWidth = 90; x.strokeStyle = 'rgba(255,120,60,0.45)'; x.lineJoin = 'round'; x.stroke();
    for (let j = 0; j < 9; j++) { const f = ((t * 0.12 + j / 9) % 1), seg = f * (P.length - 1), i = Math.floor(seg), w = seg - i, a = P[i], b = P[Math.min(i + 1, P.length - 1)], px = lerp(a[0], b[0], w), py = lerp(a[1], b[1], w); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); arrow(x, px - Math.cos(ang) * 40, py - Math.sin(ang) * 40, px + Math.cos(ang) * 40, py + Math.sin(ang) * 40, '#ffe0a0', 12); } x.restore();
    lab(x, 'THE GULF STREAM', 1180, 230, 76, u); lab(x, 'FASTER THAN YOU CAN WALK', 1180, 320, 54, pop(k, 0.55, 0.1)); }
  const I = [['SUDDEN STORMS', 0.0], ['ROGUE WAVES', 0.12]];
  I.forEach(([n, s], i) => { const a = pop(k, s, 0.08) * (1 - 0.25 * u); if (a <= 0) return; card(x, 1500, 600 + i * 230, 620, 180, `rgba(255,250,240,${0.95 * a})`); ptext(x, n, 1500, 600 + i * 230, 64, { color: INK, font: 'Anton', weight: 400, alpha: a }); });
}
// a compass points to the magnetic north pole, not the real one; sailors had to correct for the difference
function magnetic(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); grad(x, '#0c1a34', '#1c3460');
  const cx = 960, cy = 700, R = 520;
  x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#2a7ab8'; x.fill(); out(x, 8);
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
  blob(x, [[cx - 420, cy - 200], [cx - 200, cy - 420], [cx + 60, cy - 470], [cx + 120, cy - 330], [cx - 60, cy - 220], [cx - 160, cy - 60], [cx - 380, cy - 40]], '#7ab060', 5);
  blob(x, [[cx + 180, cy - 400], [cx + 380, cy - 360], [cx + 470, cy - 160], [cx + 300, cy - 120], [cx + 200, cy - 260]], '#7ab060', 5);
  blob(x, [[cx - 140, cy - 500], [cx + 120, cy - 520], [cx + 60, cy - 460], [cx - 100, cy - 470]], '#f4f6f8', 4);
  x.restore();
  const N = [cx + 10, cy - 505], M = [cx - 170, cy - 380];
  x.beginPath(); x.arc(...N, 18, 0, TAU); x.fillStyle = '#ffe600'; x.fill(); out(x, 5); lab(x, 'NORTH POLE', N[0] + 40, N[1] - 70, 56);
  const a = pop(k, 0.15, 0.1); if (a > 0) { x.save(); x.globalAlpha = a; x.beginPath(); x.arc(...M, 18, 0, TAU); x.fillStyle = '#e8231c'; x.fill(); out(x, 5); x.restore(); lab(x, 'MAGNETIC NORTH', M[0] - 250, M[1] - 10, 52, a); }
  // the compass on the ship, pointing at the magnetic pole
  const S = [cx + 120, cy + 120]; const ang = Math.atan2(M[0] - S[0], -(M[1] - S[1]));
  dial(x, S[0], S[1], 110, a > 0 ? ang : 0.2 * Math.sin(t));
  const b = pop(k, 0.45, 0.12); if (b > 0) { x.save(); x.globalAlpha = b; x.setLineDash([14, 12]); x.lineWidth = 6; x.strokeStyle = '#ffe600'; x.beginPath(); x.moveTo(...S); x.lineTo(...N); x.stroke(); x.strokeStyle = '#e8231c'; x.beginPath(); x.moveTo(...S); x.lineTo(...M); x.stroke(); x.setLineDash([]); x.restore(); lab(x, 'THE DIFFERENCE', S[0] + 360, S[1] - 160, 60, b); }
}
// Columbus's candle: maybe a fisherman's torch, or a campfire on an island
function torch(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); night(x, t, 120); seaBand(x, 640, '#0c2038', '#040a14', t, 'rgba(255,200,120,0.1)');
  blob(x, [[1200, 650], [1350, 560], [1500, 540], [1680, 600], [1800, 650]], '#0a1408', 0);
  const fire = (px, py, s) => { const f = 1 + 0.1 * Math.sin(t * 13 + px); const g = x.createRadialGradient(px, py, 0, px, py, 110 * s); g.addColorStop(0, 'rgba(255,230,150,1)'); g.addColorStop(0.2, 'rgba(255,170,70,0.7)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(px - 120 * s, py - 120 * s, 240 * s, 240 * s);
    x.beginPath(); x.ellipse(px, py - 10 * s * f, 12 * s, 26 * s * f, 0, 0, TAU); x.fillStyle = '#ffd060'; x.fill(); };
  const a = pop(k, 0.05, 0.1); const by = 720 + 8 * Math.sin(t * 2);
  x.save(); x.globalAlpha = a; x.beginPath(); x.moveTo(360, by); x.lineTo(640, by); x.lineTo(600, by + 40); x.lineTo(400, by + 40); x.closePath(); x.fillStyle = '#1a120c'; x.fill(); x.beginPath(); x.moveTo(560, by); x.lineTo(560, by - 110); x.lineWidth = 6; x.strokeStyle = '#3a2a1a'; x.stroke(); fire(560, by - 120, 1); x.restore();
  lab(x, "A FISHERMAN'S TORCH?", 520, 900, 62, a);
  const b = pop(k, 0.45, 0.1); x.save(); x.globalAlpha = b; fire(1500, 560, 1.3); x.restore(); lab(x, 'A CAMPFIRE?', 1500, 820, 62, b);
}
// THE LAST PAGE of the ghost ship's logbook: shaky handwriting, written as the narrator reads it (o.k), the date at the
// top (o.z: zoom to it, 0..1)
const LOGLINES = ['Fog. Compass gone mad.', 'Tonight a pirate ship passed us', 'in the dark. A black flag.', 'A big man with a lantern,', 'screaming. And a boy with', 'orange hair, holding a book.'];
function logpage(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), z = E2(o.z || 0), dark = o.dark ?? 0;
  x.save(); x.fillStyle = '#0a0806'; x.fillRect(0, 0, W0, H0);
  const sc = lerp(1, 2.0, z); x.translate(960, 540); x.scale(sc, sc); x.translate(-960 + lerp(0, 120, z), -540 + lerp(0, 290, z));  // the push-in ends on the whole date and the first line
  // the page: old, yellow, a stain, the ruled lines
  x.save(); x.translate(960, 560); x.rotate(-0.015); x.beginPath(); x.roundRect(-640, -520, 1280, 1040, 10); const g = x.createRadialGradient(0, 0, 200, 0, 0, 900); g.addColorStop(0, '#efe2bc'); g.addColorStop(1, '#c8b080'); x.fillStyle = g; x.fill();
  x.beginPath(); x.ellipse(420, 300, 150, 110, 0.4, 0, TAU); x.fillStyle = 'rgba(120,80,30,0.15)'; x.fill();
  x.strokeStyle = 'rgba(80,90,120,0.25)'; x.lineWidth = 2; for (let i = 0; i < 15; i++) { x.beginPath(); x.moveTo(-600, -330 + i * 62); x.lineTo(600, -330 + i * 62); x.stroke(); }
  x.restore();
  // the date at the top
  ptext(x, 'the 13th of June, 1721', 690, 120, 64, { color: '#3a2218', font: 'Caveat', align: 'left', rot: -0.02 });
  // the writing, letter by letter as it is read
  const total = LOGLINES.join('').length; let n = Math.floor(total * k);
  LOGLINES.forEach((s, i) => { if (n <= 0) return; const part = s.slice(0, n); n -= s.length;
    const jit = (j) => 2 * Math.sin(j * 3.1 + i);
    x.save(); x.translate(400, 300 + i * 124); x.rotate(-0.015 + 0.01 * Math.sin(i * 2)); x.font = `700 84px Caveat`; x.textBaseline = 'middle'; x.fillStyle = '#2a1810';
    let cx = 0; for (let j = 0; j < part.length; j++) { const ch = part[j]; x.fillText(ch, cx, jit(j)); cx += x.measureText(ch).width; } x.restore(); });
  x.restore();
  if (dark) { x.fillStyle = `rgba(0,0,0,${dark})`; x.fillRect(0, 0, W0, H0); }
  // candle light on the page, flickering
  const f = 0.9 + 0.1 * Math.sin(t * 9) * Math.sin(t * 5.3); const v = x.createRadialGradient(760, 560, 150, 960, 560, 1100); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${0.75 * f})`); x.fillStyle = v; x.fillRect(0, 0, W0, H0);
}
const PICS = { chart, triangle, columbus, sargasso, lightning, storms, elmo, rogueFact, cyclops, flight19, polarisPic, pinksand, gaddis, busy, gulf, magnetic, torch, logpage };
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); x.globalCompositeOperation = 'source-over'; PICS[name](x, o); }
