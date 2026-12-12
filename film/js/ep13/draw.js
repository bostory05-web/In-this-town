// Ep13 SPEED ABOARD ("What if IShowSpeed joined our pirate crew?"): flat drawings in the toon style (ink outline, flat
// colours). Held things for the toon cards (the 28-second sandglass, the lime-juice cup, the sounding lead, a rope, the
// log reel); prop cards (metres, y up, origin at the card's bottom middle): the seagull, the log, black rocks with
// breakers, the fog bank, the harbour town, the bark's sound wave, speed lines, swab water.
// Pictures (whole frames, canvas pixels, y down): see PICS at the bottom.
import { INK } from '../toonprops.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const E2 = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const out = (x, w) => { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
const path = (x, pts, close = true) => { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 6 ? x.bezierCurveTo(...p) : p.length === 4 ? x.quadraticCurveTo(...p) : x.lineTo(...p); if (close) x.closePath(); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function ptext(x, s, px, py, size, { color = '#fff', font = 'Caveat', align = 'center', weight = 700, outline = null, rot = 0 } = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); x.font = `${weight} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle';
  if (outline) { x.lineWidth = size * 0.14; x.strokeStyle = outline; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
  x.fillStyle = color; x.fillText(s, 0, 0); x.restore();
}
const lab = (x, s, px, py, size = 74) => ptext(x, s, px, py, size, { outline: INK });
const old = (x, s, px, py, size = 64) => ptext(x, s, px, py, size, { color: '#3a2414', font: 'FellSC', weight: 400 });
function inPic(x, px, py, s, f, flip = 1) { x.save(); x.translate(px, py); x.scale(s * flip, -s); x.lineJoin = x.lineCap = 'round'; f(x); x.restore(); }
// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1)
const W0 = 1920, H0 = 1080;
function sky(x, top, bot, h = H0) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W0, h); }
function seaBand(x, y, c1, c2, t = 0, lines = 'rgba(255,255,255,0.25)') {
  const g = x.createLinearGradient(0, y, 0, H0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, y, W0, H0 - y);
  x.strokeStyle = lines; x.lineWidth = 3; for (let r = 0; r < 8; r++) { const yy = y + 18 + r * r * 9; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 30, yy + 5 * Math.sin(i * 0.9 + r * 2 + t * 0.8)); x.stroke(); }
}
function paper(x, title, { font = 'Pirata', frame = true } = {}) {
  if (frame) { x.lineWidth = 26; x.strokeStyle = '#6a4a2a'; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68); }
  if (title) ptext(x, title, W0 / 2, 112, 104, { font, color: '#3a2414', weight: 400 });
}
function parchment(x) { sky(x, '#eadcbc', '#f2e8d0'); x.strokeStyle = 'rgba(90,60,30,0.12)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { x.beginPath(); x.moveTo(0, 15 + i * 15); x.lineTo(W0, 8 + i * 15); x.stroke(); } }
const arrow = (x, x0, y0, x1, y1, col = '#c0392b', w = 16) => { const a = Math.atan2(y1 - y0, x1 - x0); x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - Math.cos(a) * w * 1.5, y1 - Math.sin(a) * w * 1.5); x.lineWidth = w; x.strokeStyle = col; x.stroke();
  x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - Math.cos(a - 0.5) * w * 3, y1 - Math.sin(a - 0.5) * w * 3); x.lineTo(x1 - Math.cos(a + 0.5) * w * 3, y1 - Math.sin(a + 0.5) * w * 3); x.closePath(); x.fillStyle = col; x.fill(); };
// a person for the pictures (a little cartoon figure), feet at (px, py), s px a metre
function person(x, px, py, s, { arms = 'down', t = 0, hat = null, coat = '#3a5a8a', skin = '#f2cfa6', crown = false, wig = false, dir = 1, walk = 0 } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s); x.lineCap = 'round'; x.lineJoin = 'round';
  const lw = 0.07, sw = walk ? Math.sin(t * 6) * 0.35 : 0;
  x.strokeStyle = INK; x.lineWidth = 0.16; x.beginPath(); x.moveTo(-0.1, -0.85); x.lineTo(-0.12 - sw * 0.5, 0); x.moveTo(0.1, -0.85); x.lineTo(0.12 + sw * 0.5, 0); x.stroke();
  x.strokeStyle = '#3a2a1a'; x.lineWidth = 0.1; x.stroke();
  path(x, [[-0.3, -0.8], [-0.26, -1.5], [0.26, -1.5], [0.3, -0.8]]); x.fillStyle = coat; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
  x.lineWidth = 0.14; x.beginPath();
  if (arms === 'up') { x.moveTo(-0.24, -1.42); x.lineTo(-0.5, -1.95 + 0.06 * Math.sin(t * 9)); x.moveTo(0.24, -1.42); x.lineTo(0.5, -1.95); }
  else if (arms === 'front') { x.moveTo(-0.2, -1.4); x.lineTo(0.55, -1.25); x.moveTo(0.2, -1.4); x.lineTo(0.6, -1.15); }
  else if (arms === 'crank') { const a = t * 5; x.moveTo(0.15, -1.4); x.lineTo(0.55 + 0.12 * Math.cos(a), -1.15 + 0.12 * Math.sin(a)); x.moveTo(-0.15, -1.4); x.lineTo(0.5 + 0.12 * Math.cos(a + 3), -1.2 + 0.12 * Math.sin(a + 3)); }
  else if (arms === 'point') { x.moveTo(-0.2, -1.4); x.lineTo(-0.4, -0.9); x.moveTo(0.2, -1.4); x.lineTo(0.75, -1.6); }
  else { x.moveTo(-0.24, -1.42); x.lineTo(-0.36 - sw * 0.3, -0.85); x.moveTo(0.24, -1.42); x.lineTo(0.36 + sw * 0.3, -0.85); }
  x.strokeStyle = INK; x.lineWidth = 0.17; x.stroke(); x.strokeStyle = coat; x.lineWidth = 0.1; x.stroke();
  x.beginPath(); x.arc(0, -1.75, 0.26, 0, TAU); x.fillStyle = skin; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0.09, -1.78, 0.035, 0, TAU); x.fillStyle = INK; x.fill();
  if (wig) { x.fillStyle = '#f2f0ea'; x.beginPath(); x.arc(-0.05, -1.88, 0.24, Math.PI * 0.9, Math.PI * 2.1); x.fill(); x.beginPath(); x.ellipse(-0.22, -1.65, 0.1, 0.16, 0, 0, TAU); x.fill(); x.lineWidth = 0.04; x.stroke(); }
  if (hat === 'tricorne') { x.fillStyle = '#1c1816'; x.beginPath(); x.moveTo(-0.38, -1.9); x.quadraticCurveTo(0, -2.25, 0.38, -1.9); x.quadraticCurveTo(0, -2.0, -0.38, -1.9); x.fill(); }
  else if (hat) { x.fillStyle = hat; x.beginPath(); x.ellipse(0, -1.98, 0.3, 0.1, 0, 0, TAU); x.fill(); }
  if (crown) { x.fillStyle = '#e8c040'; path(x, [[-0.22, -1.95], [-0.24, -2.25], [-0.12, -2.08], [0, -2.3], [0.12, -2.08], [0.24, -2.25], [0.22, -1.95]]); x.fill(); x.lineWidth = 0.04; x.strokeStyle = INK; x.stroke(); }
  x.restore();
}
// the real Turtle, side view, centred at (0, 0), about 2.4 units tall: an egg of oak staves bound with iron, a brass
// a big sailing warship (side view, in pixels: s px a unit, about 32 units long), bow to +x
function warship(x, px, py, s, { dir = 1, hull = '#3a2a1e', band = '#c9a24a', sail = '#efe6d0', lights = false, furled = false, flag = '#c0392b' } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(-15, -4.5); x.lineTo(13, -3.5); x.lineTo(17, -6); x.lineTo(15.5, -3); x.quadraticCurveTo(12, 3, 8, 3.2); x.lineTo(-11, 3.2); x.quadraticCurveTo(-15, 1.2, -15.5, -6); x.lineTo(-13.5, -5.6); x.closePath();
  x.fillStyle = hull; x.fill(); x.lineWidth = 0.3; x.strokeStyle = INK; x.stroke();
  x.fillStyle = band; x.fillRect(-14, -1.6, 28, 0.9); x.fillStyle = '#1a1410'; for (let i = 0; i < 12; i++) x.fillRect(-12 + i * 2.2, -1.45, 0.8, 0.6);
  if (lights) { x.fillStyle = '#ffd870'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(-12 + i * 5, -2.6, 0.35, 0, TAU); x.fill(); } }
  for (const m of [-8, 0.5, 9]) { x.beginPath(); x.moveTo(m, -3.5); x.lineTo(m, -30); x.lineWidth = 0.5; x.strokeStyle = INK; x.stroke();
    for (let k = 0; k < 3; k++) { const y0 = -28 + k * 7.6, w = 7 + k * 0.4; if (furled) { x.fillStyle = sail; x.fillRect(m - w / 2, y0, w, 0.8); x.lineWidth = 0.2; x.strokeRect(m - w / 2, y0, w, 0.8); continue; }
      x.beginPath(); x.moveTo(m - w / 2, y0); x.lineTo(m + w / 2, y0); x.lineTo(m + w / 2 + 0.4, y0 + 6.4); x.lineTo(m - w / 2 - 0.4, y0 + 6.4); x.closePath(); x.fillStyle = sail; x.fill(); x.lineWidth = 0.25; x.stroke(); } }
  x.fillStyle = flag; x.fillRect(-15, -12, 3.4, 2.2); x.beginPath(); x.moveTo(-15, -4.5); x.lineTo(-15, -12); x.lineWidth = 0.3; x.stroke();
  x.restore();
}
// ------------------------------------------------------------------ held things (toon holds: draw(x, hand, forearm a, layer, t, side))
// the 28-second sandglass, upright in the fist; o.flip 0..1 turns it over
export const sandglass = (flip = 0, run = 0.5) => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1] + 0.02); x.rotate(Math.PI * flip); const lw = 0.008;
  for (const yy of [-0.1, 0.1]) { x.beginPath(); x.roundRect(-0.07, yy - 0.015, 0.14, 0.03, 0.01); x.fillStyle = '#8a5a2e'; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke(); }
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.055, -0.085); x.lineTo(s * 0.055, 0.085); x.lineWidth = 0.01; x.strokeStyle = '#6a4424'; x.stroke(); }
  const bulb = new Path2D(); bulb.moveTo(-0.045, 0.085); bulb.quadraticCurveTo(-0.05, 0.02, -0.006, 0); bulb.quadraticCurveTo(-0.05, -0.02, -0.045, -0.085); bulb.lineTo(0.045, -0.085); bulb.quadraticCurveTo(0.05, -0.02, 0.006, 0); bulb.quadraticCurveTo(0.05, 0.02, 0.045, 0.085); bulb.closePath();
  x.fillStyle = 'rgba(210,240,250,0.85)'; x.fill(bulb); x.save(); x.clip(bulb); x.fillStyle = '#e8b84a';
  const top = 0.08 * (1 - run), bot = 0.08 * run; x.fillRect(-0.06, 0.005, 0.12, top); x.fillRect(-0.06, -0.085, 0.12, bot); if (run > 0.02 && run < 0.98) x.fillRect(-0.003, -0.085 + bot, 0.006, 0.09 - bot);
  x.restore(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke(bulb); x.restore(); };
// a tin cup of lime juice; tilt (radians) when drinking
export const cup = (tilt = 0) => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1] + 0.03); x.rotate(tilt);
  x.beginPath(); x.moveTo(-0.055, 0.06); x.lineTo(-0.045, -0.05); x.lineTo(0.045, -0.05); x.lineTo(0.055, 0.06); x.closePath(); x.fillStyle = '#b8bcc0'; x.fill(); x.lineWidth = 0.009; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.ellipse(0, 0.06, 0.055, 0.014, 0, 0, TAU); x.fillStyle = '#b6e04a'; x.fill(); x.stroke();
  x.beginPath(); x.arc(0.07, 0.01, 0.025, -1.4, 1.4); x.lineWidth = 0.012; x.stroke(); x.restore(); };
// the sounding lead hanging on its line under the fist; sw: the swing angle
export const leadLine = (sw = 0, len = 0.55) => (x, h, a, layer) => { if (layer !== 'back') return;
  const ex = h[0] + Math.sin(sw) * len, ey = h[1] - Math.cos(sw) * len;
  x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(ex, ey); x.lineWidth = 0.012; x.strokeStyle = '#8a7350'; x.stroke();
  for (let k = 1; k < 4; k++) { const u = k / 4; x.beginPath(); x.arc(h[0] + (ex - h[0]) * u, h[1] + (ey - h[1]) * u, 0.012, 0, TAU); x.fillStyle = k === 2 ? '#c0392b' : '#f2f2f2'; x.fill(); }
  x.save(); x.translate(ex, ey); x.rotate(sw); x.beginPath(); x.moveTo(-0.03, 0); x.lineTo(0.03, 0); x.lineTo(0.045, -0.16); x.lineTo(-0.045, -0.16); x.closePath(); x.fillStyle = '#6e7378'; x.fill(); x.lineWidth = 0.009; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#e8dcb8'; x.fillRect(-0.04, -0.175, 0.08, 0.02); x.restore(); };
// a rope from the fist to a point (card coords), sagging a little
export const ropeTo = (to, sag = 0.06) => (x, h, a, layer) => { if (layer !== 'back') return;
  x.beginPath(); x.moveTo(h[0], h[1]); x.quadraticCurveTo((h[0] + to[0]) / 2, (h[1] + to[1]) / 2 - sag, to[0], to[1]); x.lineWidth = 0.014; x.strokeStyle = '#8a7350'; x.stroke(); };
// the log reel: a wooden spool on a handle, the line wound on it; spin turns its spokes
export const reel = (spin = 0) => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1]); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 0.12); x.lineWidth = 0.025; x.strokeStyle = '#6a4424'; x.stroke();
  x.translate(0, 0.2); x.beginPath(); x.arc(0, 0, 0.11, 0, TAU); x.fillStyle = '#a07040'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0, 0, 0.075, 0, TAU); x.fillStyle = '#d8c090'; x.fill(); x.stroke();
  for (let k = 0; k < 4; k++) { const q = spin + k * Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(q) * 0.075, Math.sin(q) * 0.075); x.lineWidth = 0.008; x.stroke(); }
  x.beginPath(); x.arc(0, 0, 0.015, 0, TAU); x.fillStyle = INK; x.fill(); x.restore(); };

// ------------------------------------------------------------------ prop cards (metres, y up, origin at the bottom middle)
// a seagull side view, beak to +x; o.flap 0..1 the wing beat, o.sit standing on its feet, o.biscuit in the beak
export function gull(x, o = {}) {
  const t = o.t || 0, lw = 0.02, y0 = o.sit ? 0.12 : 0.3, w = o.sit ? 0 : Math.sin(t * 14);
  x.save(); x.translate(0, y0);
  if (o.sit) { x.strokeStyle = '#e8a040'; x.lineWidth = 0.02; x.beginPath(); x.moveTo(-0.02, 0); x.lineTo(-0.03, -0.12); x.moveTo(0.04, 0); x.lineTo(0.05, -0.12); x.stroke(); }
  const wing = (s) => { x.beginPath(); x.moveTo(-0.05, 0.03); x.quadraticCurveTo(-0.12, 0.12 + 0.22 * w * s, -0.34, 0.08 + 0.3 * w * s); x.quadraticCurveTo(-0.2, 0.02, 0.06, 0.02); x.closePath(); x.fillStyle = s > 0 ? '#c8ccd2' : '#dfe3e8'; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(-0.34, 0.08 + 0.3 * w * s); x.lineTo(-0.26, 0.07 + 0.24 * w * s); x.lineWidth = 0.035; x.strokeStyle = '#2a2a2e'; x.stroke(); };
  if (!o.sit) wing(-1);
  x.beginPath(); x.ellipse(0, 0.04, 0.17, 0.08, 0.1, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(-0.15, 0.04); x.lineTo(-0.26, 0.08); x.lineTo(-0.24, 0.0); x.closePath(); x.fillStyle = '#dfe3e8'; x.fill(); x.stroke();
  x.beginPath(); x.arc(0.15, 0.12, 0.065, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(0.2, 0.12); x.lineTo(0.3, 0.1); x.lineTo(0.2, 0.09); x.closePath(); x.fillStyle = '#f0b030'; x.fill(); x.lineWidth = 0.012; x.stroke();
  x.beginPath(); x.arc(0.165, 0.135, 0.013, 0, TAU); x.fillStyle = INK; x.fill();
  if (o.biscuit) { x.save(); x.translate(0.3, 0.08); x.rotate(0.3); x.beginPath(); x.roundRect(-0.045, -0.04, 0.09, 0.08, 0.015); x.fillStyle = '#e0c088'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(); x.restore(); }
  if (o.sit) { x.beginPath(); x.moveTo(-0.1, 0.06); x.quadraticCurveTo(0, 0.1, 0.08, 0.04); x.lineWidth = 0.015; x.strokeStyle = '#9aa0a8'; x.stroke(); }
  else wing(1);
  x.restore();
}
// the log: a flat wooden quarter circle, the lead along its curved edge, its bridle to the line; o.spin
export function logChip(x, o = {}) {
  x.save(); x.translate(0, 0.2); x.rotate(o.spin || 0);
  x.beginPath(); x.moveTo(0, 0.12); x.arc(0, 0.12, 0.24, -Math.PI * 0.75, -Math.PI * 0.25); x.closePath(); x.fillStyle = '#b88a52'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0, 0.12, 0.24, -Math.PI * 0.75, -Math.PI * 0.25); x.lineWidth = 0.035; x.strokeStyle = '#6e7378'; x.stroke();
  x.beginPath(); x.moveTo(0, 0.12); x.lineTo(0, 0.24); x.lineWidth = 0.012; x.strokeStyle = '#8a7350'; x.stroke(); x.restore();
}
// black rocks sticking up out of the sea, white water breaking round them
export function rocks(x, o = {}) {
  const t = o.t || 0, w = o.w || 6;
  const R = [[-0.38, 0.55, 0.16], [-0.15, 1.0, 0.2], [0.08, 0.7, 0.14], [0.3, 0.45, 0.12]];
  for (const [cx, hh, ww] of R) { x.beginPath(); x.moveTo((cx - ww) * w, 0.1); x.lineTo((cx - ww * 0.6) * w, hh * 0.7 * w * 0.3); x.lineTo((cx - ww * 0.1) * w, hh * w * 0.3); x.lineTo((cx + ww * 0.4) * w, hh * 0.8 * w * 0.3); x.lineTo((cx + ww) * w, 0.1); x.closePath();
    x.fillStyle = '#26282c'; x.fill(); x.lineWidth = 0.06; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo((cx - ww * 0.1) * w, hh * w * 0.3); x.lineTo((cx + ww * 0.2) * w, hh * 0.5 * w * 0.3); x.lineWidth = 0.08; x.strokeStyle = 'rgba(255,255,255,0.12)'; x.stroke(); }
  x.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 26; i++) { const u = i / 25, ph = t * 2.2 + i * 1.7, r = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(ph)); x.beginPath(); x.arc((u - 0.5) * w * 0.95, 0.15 + 0.08 * Math.sin(ph * 1.3), r, 0, TAU); x.fill(); }
}
// a bank of fog on the sea: a soft white wall, its top boiling slowly
export function fogBank(x, o = {}) {
  const t = o.t || 0, w = o.w || 120, h = o.h || 22, a = o.a ?? 1;
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(236,240,244,${a})`); g.addColorStop(0.75, `rgba(230,236,242,${0.9 * a})`); g.addColorStop(1, 'rgba(230,236,242,0)');
  x.beginPath(); x.moveTo(-w / 2, 0); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo((u - 0.5) * w, h * (0.78 + 0.1 * Math.sin(u * 17 + t * 0.4) + 0.06 * Math.sin(u * 41 - t * 0.7))); } x.lineTo(w / 2, 0); x.closePath(); x.fillStyle = g; x.fill();
}
// the harbour town behind the dock: houses, a church tower, a green hill (a flat backdrop, toon style)
export function town(x, o = {}) {
  const w = o.w || 60; x.fillStyle = '#7aa860'; x.beginPath(); x.moveTo(-w / 2, 0); x.quadraticCurveTo(-w * 0.2, 16, w * 0.1, 9); x.quadraticCurveTo(w * 0.35, 4, w / 2, 11); x.lineTo(w / 2, 0); x.closePath(); x.fill(); x.lineWidth = 0.15; x.strokeStyle = INK; x.stroke();
  const C = ['#e8d4b0', '#d89a7a', '#f0e6d0', '#c8b49a', '#e4c48a', '#b8c8d8'];
  for (let i = 0; i < 16; i++) { const px = -w / 2 + 2 + i * (w - 4) / 15 + (rnd(i) - 0.5) * 1.2, hw = 1.4 + rnd(i + 3) * 0.9, hh = 2.4 + rnd(i + 7) * 2.6;
    x.beginPath(); x.rect(px - hw, 0, hw * 2, hh); x.fillStyle = C[i % C.length]; x.fill(); x.lineWidth = 0.12; x.stroke();
    x.beginPath(); x.moveTo(px - hw - 0.25, hh); x.lineTo(px, hh + 1.6); x.lineTo(px + hw + 0.25, hh); x.closePath(); x.fillStyle = i % 3 ? '#9a4a3a' : '#5a5a66'; x.fill(); x.stroke();
    x.fillStyle = '#3a4a5a'; for (let r = 0; r < Math.floor(hh / 1.3); r++) { x.fillRect(px - hw * 0.55, 0.9 + r * 1.2, 0.5, 0.6); x.fillRect(px + hw * 0.55 - 0.5, 0.9 + r * 1.2, 0.5, 0.6); } }
  x.beginPath(); x.rect(w * 0.12 - 1, 0, 2, 9); x.fillStyle = '#e8e0d0'; x.fill(); x.lineWidth = 0.12; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(w * 0.12 - 1.2, 9); x.lineTo(w * 0.12, 13); x.lineTo(w * 0.12 + 1.2, 9); x.closePath(); x.fillStyle = '#5a5a66'; x.fill(); x.stroke();
}
// a sound wave going out from a bark: arcs to the right, u 0..1 how far it has gone
export function barkWave(x, o = {}) {
  const u = clamp(o.u || 0), back = o.back || 0, w = o.w || 3;
  for (let i = 0; i < 3; i++) { const r = (0.15 + u * 0.85 - i * 0.12) * w; if (r <= 0.05) continue; x.beginPath(); x.arc(back ? w : -w * 0.0, 0.6, r, back ? Math.PI - 0.6 : -0.6, back ? Math.PI + 0.6 : 0.6);
    x.lineWidth = 0.06; x.strokeStyle = `rgba(255,255,255,${(1 - u) * (1 - i * 0.25)})`; x.stroke(); }
}
// speed lines behind a runner (to -x)
export function zoom(x, o = {}) {
  const t = o.t || 0; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const y = 0.25 + i * 0.22, l = 0.5 + 0.6 * rnd(i + Math.floor(t * 8)); x.beginPath(); x.moveTo(-0.1, y); x.lineTo(-0.1 - l, y); x.lineWidth = 0.035; x.strokeStyle = 'rgba(255,255,255,0.85)'; x.stroke(); }
}
// a splash of swab water thrown across the deck (flat drops and a puddle)
export function swabWater(x, o = {}) {
  const u = clamp(o.u || 0), w = o.w || 2.4;
  x.fillStyle = 'rgba(120,190,230,0.75)'; x.beginPath(); x.ellipse(0, 0.04, w * 0.5 * (0.4 + 0.6 * u), 0.05, 0, 0, TAU); x.fill();
  for (let i = 0; i < 9; i++) { const a = rnd(i) * Math.PI, d = u * (0.3 + 0.7 * rnd(i + 4)) * w * 0.5, y = 0.1 + Math.sin(a) * d * 0.6 - u * u * 0.4; if (y < 0.03) continue; x.beginPath(); x.arc(Math.cos(a) * d, y, 0.04, 0, TAU); x.fill(); }
}

// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1)
// swabbing: dry planks with gaps (water drips through) and wet planks pressed tight
function swab(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'SEA WATER EVERY MORNING');
  const deckRow = (px, py, gap, wet) => { for (let i = 0; i < 6; i++) { const w = 100 - gap; x.beginPath(); x.rect(px + i * 100, py, w, 160); x.fillStyle = wet ? '#9a6a3e' : '#d0a86a'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    x.strokeStyle = 'rgba(60,30,10,0.25)'; x.lineWidth = 3; for (let g = 0; g < 3; g++) { x.beginPath(); x.moveTo(px + i * 100 + 20 + g * 25, py + 10); x.lineTo(px + i * 100 + 15 + g * 25, py + 150); x.stroke(); } } };
  deckRow(170, 360, 22, false); deckRow(1150, 360, 2, true);
  for (let i = 0; i < 5; i++) { const ph = (t * 1.2 + i * 0.37) % 1; x.beginPath(); x.ellipse(170 + 89 + i * 100, 540 + ph * 260, 9, 14, 0, 0, TAU); x.fillStyle = '#5ab0e0'; x.fill(); }
  ptext(x, 'DRY: GAPS, LEAKS', 470, 880, 70, { color: '#3a2414', font: 'FellSC', weight: 400 });
  ptext(x, 'WET: SWOLLEN TIGHT', 1450, 880, 70, { color: '#3a2414', font: 'FellSC', weight: 400 });
  arrow(x, 830, 440, 1110, 440, '#2a7ab0', 18);
}
// ship's time: the half-hour glass and the bell, one more ring each turn; eight bells = four hours
function bells(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, "SHIP'S TIME");
  inPic(x, 380, 640, 900, (c) => sandglass(0, (t * 0.4) % 1)(c, [0, 0], 0, 'back'));
  const n = Math.max(1, Math.round(lerp(1, 8, k)));
  for (let i = 0; i < 8; i++) { const px = 760 + (i % 4) * 280, py = 420 + Math.floor(i / 4) * 280, on = i < n;
    x.save(); x.translate(px, py); x.globalAlpha = on ? 1 : 0.25; x.beginPath(); x.moveTo(-60, 60); x.quadraticCurveTo(-55, -40, 0, -60); x.quadraticCurveTo(55, -40, 60, 60); x.closePath(); x.fillStyle = '#d8a83c'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.arc(0, 72, 14, 0, TAU); x.fillStyle = '#8a6420'; x.fill(); x.stroke(); x.restore(); }
  x.globalAlpha = 1; ptext(x, '30 MINUTES', 380, 940, 68, { color: '#3a2414', font: 'FellSC', weight: 400 });
  ptext(x, n === 8 ? '8 BELLS = 4 HOURS' : `${n} BELL${n > 1 ? 'S' : ''}`, 1180, 960, 78, { color: '#7a2a10', font: 'FellSC', weight: 400 });
}
// the head: a seat at the very front, the wind from behind carries the smell away
function head(x, o) {
  const t = o.t || 0; sky(x, '#bfeaf6', '#e8f8fb', 640); seaBand(x, 640, '#5ac0d8', '#0a4e7a', t);
  warship(x, 860, 650, 26, { sail: '#f4ecd8', flag: '#1c1c1c' });
  x.save(); x.translate(1300, 600); x.beginPath(); x.roundRect(-40, -18, 120, 36, 10); x.fillStyle = '#8a5a2e'; x.fill(); out(x, 5); x.beginPath(); x.ellipse(20, -18, 26, 10, 0, 0, TAU); x.fillStyle = '#1a1410'; x.fill(); x.restore();
  arrow(x, 120, 330, 560, 330, '#2a7ab0', 18); ptext(x, 'WIND', 330, 260, 64, { color: '#2a5a8a', outline: '#fff' });
  x.strokeStyle = 'rgba(110,140,40,0.85)'; x.lineWidth = 9; for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; x.beginPath(); for (let j = 0; j <= 20; j++) { const u = j / 20; x.lineTo(1330 + u * 260 + ph * 200, 560 - u * 120 - i * 30 + 14 * Math.sin(u * 12 + t * 4)); } x.globalAlpha = 1 - ph; x.stroke(); } x.globalAlpha = 1;
  lab(x, 'THE HEAD', 1330, 470, 72); ptext(x, 'THE SHIP’S TOILET', 960, 110, 84, { color: '#fff', outline: INK });
}
// the chip log: the board, the reel, the knotted line, the glass. o.k the line running out (counting knots)
function chiplog(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), run = o.run ? clamp(o.run) : 0; sky(x, '#bfeaf6', '#e8f8fb', 560); seaBand(x, 560, '#5ac0d8', '#0a4e7a', t);
  // the stern of a ship at the left, the reel on it; the log out on the sea to the right
  x.fillStyle = '#5a3a22'; x.beginPath(); x.moveTo(0, 360); x.lineTo(330, 360); x.lineTo(380, 620); x.lineTo(0, 700); x.closePath(); x.fill(); out(x, 6);
  inPic(x, 300, 330, 600, (c) => reel(t * 6 * (run > 0 && run < 1 ? 1 : 0))(c, [0, 0], 0, 'back'));
  const lx = lerp(560, 1600, o.run ? run : 1);
  x.beginPath(); x.moveTo(300, 210); x.quadraticCurveTo((300 + lx) / 2, 520, lx, 600); x.lineWidth = 6; x.strokeStyle = '#8a7350'; x.stroke();
  const n = o.run ? Math.floor(run * 6.99) : 6;
  for (let i = 1; i <= 6; i++) { const u = i / 7; if (u > (o.run ? run : 1) * 1.0) break; const px = lerp(300, lx, u), py = lerp(210, 600, u) + Math.sin(u * Math.PI) * 150; x.beginPath(); x.arc(px, py, 14, 0, TAU); x.fillStyle = '#c0392b'; x.fill(); out(x, 4); }
  inPic(x, lx + 30, 640, 500, (c) => logChip(c, {}));
  if (o.run) { ptext(x, String(n), 960, 300, 220, { color: '#ffe600', font: 'Anton', weight: 400, outline: INK }); inPic(x, 1650, 360, 900, (c) => sandglass(0, run)(c, [0, 0], 0, 'back')); }
  else { lab(x, 'A KNOT EVERY 14 METRES', 1000, 920, 76); lab(x, 'THE LOG', lx + 30, 740, 60); }
  ptext(x, 'MEASURING SPEED', 960, 100, 84, { color: '#fff', outline: INK });
}
// knots: one knot is a little faster than a mile an hour; the Kestrel's six knots = a jog
function knots(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfeaf6', '#e8f8fb', 700); x.fillStyle = '#c8e0a0'; x.fillRect(0, 700, W0, 380); x.lineWidth = 5; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, 700); x.lineTo(W0, 700); x.stroke();
  ptext(x, '1 KNOT = 1.15 MILES AN HOUR', 960, 150, 86, { color: '#fff', outline: INK });
  if (k <= 0.35) {
    x.beginPath(); x.moveTo(140, 250); x.bezierCurveTo(600, 340, 1300, 160, 1780, 260); x.lineWidth = 9; x.strokeStyle = '#8a7350'; x.stroke();
    for (let i = 1; i <= 6; i++) { const u = i / 7, px = (1 - u) ** 3 * 140 + 3 * (1 - u) ** 2 * u * 600 + 3 * (1 - u) * u * u * 1300 + u ** 3 * 1780, py = (1 - u) ** 3 * 250 + 3 * (1 - u) ** 2 * u * 340 + 3 * (1 - u) * u * u * 160 + u ** 3 * 260;
      x.beginPath(); x.arc(px, py, 20, 0, TAU); x.fillStyle = '#c0392b'; x.fill(); out(x, 5); }
    lab(x, 'KNOTS ON THE ROPE', 960, 400, 72);
    warship(x, 560, 690, 9, {});
    x.save(); x.translate(1380, 560 + 12 * Math.sin(t * 1.5)); x.fillStyle = '#f4f4f4'; x.beginPath(); x.ellipse(0, 0, 210, 34, 0, 0, TAU); x.fill(); out(x, 6);
    x.beginPath(); x.moveTo(-30, 0); x.lineTo(-110, 150); x.lineTo(-40, 150); x.lineTo(60, 0); x.closePath(); x.fill(); out(x, 6);
    x.beginPath(); x.moveTo(-170, -10); x.lineTo(-215, -95); x.lineTo(-165, -95); x.lineTo(-120, -10); x.closePath(); x.fill(); out(x, 6);
    for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(-60 + i * 45, -6, 9, 0, TAU); x.fillStyle = '#5a8ab0'; x.fill(); } x.restore();
    ptext(x, 'SHIPS AND PLANES STILL USE KNOTS', 960, 900, 78, { color: '#ffe600', outline: INK });
  }
  if (k > 0.35) { const px = lerp(200, 1700, (t * 0.12) % 1); person(x, px, 780, 190, { coat: '#3a8a5a', walk: 1, t: t * 1.6 }); ptext(x, '6 KNOTS ≈ 7 MPH = A JOG', 960, 330, 80, { color: '#ffe600', outline: INK }); }
}
// the deck race: 30 metres in 4 seconds = about 15 knots
function deckrun(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, null);
  x.save(); x.translate(960, 560); x.beginPath(); x.moveTo(-760, -130); x.lineTo(560, -130); x.quadraticCurveTo(800, -60, 820, 0); x.quadraticCurveTo(800, 60, 560, 130); x.lineTo(-760, 130); x.closePath(); x.fillStyle = '#c8955a'; x.fill(); out(x, 7);
  for (const mx of [-380, 60, 480]) { x.beginPath(); x.arc(mx, 0, 26, 0, TAU); x.fillStyle = '#6a4424'; x.fill(); out(x, 4); } x.restore();
  const u = clamp(k * 1.3); arrow(x, 240, 560, lerp(250, 1700, u), 560, '#c0392b', 22);
  ptext(x, '30 METRES', 960, 340, 90, { color: '#3a2414', font: 'FellSC', weight: 400 });
  ptext(x, `${(u * 4).toFixed(1)} SECONDS`, 960, 820, 96, { color: '#7a2a10', font: 'FellSC', weight: 400 });
  if (u >= 1) ptext(x, '≈ 15 KNOTS', 960, 960, 110, { color: '#ffe600', font: 'Anton', weight: 400, outline: INK });
}
// the fastest human ever measured against the ships
function bolt(x, o) {
  const t = o.t || 0; sky(x, '#bfeaf6', '#e8f8fb', 760); x.fillStyle = '#c0503a'; x.fillRect(0, 760, W0, 320); x.strokeStyle = '#fff'; x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, 800 + i * 70); x.lineTo(W0, 800 + i * 70); x.stroke(); }
  person(x, 700 + 120 * Math.sin(t * 0.7), 840, 230, { coat: '#f0c030', walk: 1, t: t * 2.4, skin: '#8f5b3c' });
  for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(520 - i * 30, 500 + i * 60); x.lineTo(300 - i * 60, 500 + i * 60); x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.stroke(); }
  ptext(x, 'FASTEST HUMAN EVER MEASURED', 960, 120, 80, { color: '#fff', outline: INK });
  ptext(x, '≈ 24 KNOTS', 1420, 420, 140, { color: '#ffe600', font: 'Anton', weight: 400, outline: INK });
  ptext(x, 'USAIN BOLT · 2009', 1420, 560, 64, { color: '#fff', outline: INK });
}
// one day: the ship never gets tired
function oneday(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#7fc8e2', '#4aa8cc');
  x.setLineDash([26, 20]); x.beginPath(); x.moveTo(160, 800); x.bezierCurveTo(600, 760, 1100, 420, lerp(160, 1720, k), lerp(800, 260, k)); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.setLineDash([]);
  warship(x, lerp(160, 1720, k), lerp(800, 260, k) - 10, 4, {});
  const n = Math.round(k * 24); ptext(x, `${n} HOURS`, 420, 200, 96, { color: '#ffe600', font: 'Anton', weight: 400, outline: INK });
  if (k > 0.95) ptext(x, '160+ MILES', 1300, 760, 120, { color: '#fff', font: 'Anton', weight: 400, outline: INK });
  ptext(x, 'SIX KNOTS, ALL DAY, ALL NIGHT', 960, 990, 70, { color: '#fff', outline: INK });
}
// scurvy: long voyages, no fresh food
function scurvy(x, o) {
  const t = o.t || 0; parchment(x); paper(x, 'SCURVY');
  person(x, 700, 900, 300, { coat: '#6a7a8a', t, arms: 'down' });
  x.fillStyle = '#c0392b'; x.beginPath(); x.ellipse(735, 393, 34, 12, 0, 0, TAU); x.fill();
  ptext(x, 'BLEEDING GUMS', 1300, 420, 74, { color: '#7a2a10', font: 'FellSC', weight: 400 }); ptext(x, 'LOSING TEETH', 1300, 560, 74, { color: '#7a2a10', font: 'FellSC', weight: 400 });
  ptext(x, 'NO FRESH FOOD FOR MONTHS', 1300, 760, 64, { color: '#3a2414', font: 'FellSC', weight: 400 });
}
// James Lind's test, 1747: twelve sick sailors, six cures, two of each; the oranges and lemons win
function lind(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'JAMES LIND · 1747');
  const cures = ['CIDER', 'VINEGAR', 'SEA WATER', 'ORANGES + LEMONS', 'ELIXIR', 'SPICE PASTE'];
  for (let i = 0; i < 6; i++) { const px = 240 + i * 290, win = i === 3, up = win ? E2(k * 1.4) : 0;
    for (const dx of [-45, 45]) person(x, px + dx, lerp(780, 760, up), 120, { coat: win ? '#3a8a5a' : '#8a8a92', arms: win && up > 0.5 ? 'up' : 'down', t: t + dx });
    if (win && k > 0.2) { for (const [cx, col] of [[-30, '#f39c12'], [30, '#f1d33b']]) { x.beginPath(); x.arc(px + cx, 860, 26, 0, TAU); x.fillStyle = col; x.fill(); out(x, 4); } }
    if (win) { ptext(x, 'ORANGES +', px, 925, 40, { color: '#1a6a2a', font: 'FellSC', weight: 400 }); ptext(x, 'LEMONS', px, 972, 40, { color: '#1a6a2a', font: 'FellSC', weight: 400 }); }
    else ptext(x, cures[i], px, 930, 36, { color: '#3a2414', font: 'FellSC', weight: 400 }); }
  if (k > 0.6) lab(x, 'BETTER, FAST', 960 + 0 * t, 300, 90);
}
// how fog is made: warm wet air over cold water
function fogform(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#cfe6f0', '#e8f4f8', 640); seaBand(x, 640, '#3a7a9a', '#0a3050', t);
  for (let i = 0; i < 3; i++) arrow(x, 120 + ((t * 120 + i * 300) % 600), 420 + i * 50, 420 + ((t * 120 + i * 300) % 600), 420 + i * 50, '#e05030', 16);
  ptext(x, 'WARM, WET AIR', 400, 280, 72, { color: '#c0392b', outline: '#fff' }); ptext(x, 'COLD WATER', 960, 900, 80, { color: '#fff', outline: INK });
  const g = x.createLinearGradient(1000, 0, 1800, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
  x.fillStyle = g; x.beginPath(); x.moveTo(900, 660); for (let i = 0; i <= 30; i++) { const u = i / 30; x.lineTo(900 + u * 1020, 660 - 280 * clamp(k * 1.4) * (0.7 + 0.3 * Math.sin(u * 9 + t))); } x.lineTo(1920, 660); x.closePath(); x.fill();
  ptext(x, 'HOW FOG IS MADE', 960, 110, 84, { color: '#fff', outline: INK }); if (k > 0.5) lab(x, 'FOG', 1500, 500, 100);
}
// Newfoundland: the warm Gulf Stream meets the cold Labrador Current
function newfoundland(x, o) {
  const t = o.t || 0; sky(x, '#7fc8e2', '#4aa8cc');
  x.fillStyle = '#8fbf6a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(700, 0); x.quadraticCurveTo(760, 300, 640, 520); x.quadraticCurveTo(560, 700, 300, 900); x.lineTo(0, 1080); x.closePath(); x.fill(); out(x, 6);
  x.beginPath(); x.moveTo(820, 260); x.quadraticCurveTo(960, 200, 1060, 300); x.quadraticCurveTo(1080, 420, 940, 450); x.quadraticCurveTo(820, 420, 820, 260); x.fill(); out(x, 6);
  ptext(x, 'NEWFOUNDLAND', 950, 160, 56, { color: '#fff', outline: INK });
  arrow(x, 1100, 1000, 1250, 640, '#e05030', 26); ptext(x, 'WARM', 1350, 920, 64, { color: '#e05030', outline: '#fff' });
  arrow(x, 1250, 80, 1180, 480, '#2a6ab0', 26); ptext(x, 'COLD', 1420, 160, 64, { color: '#2a6ab0', outline: '#fff' });
  x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(1150 + 130 * Math.cos(i * 0.7 + t * 0.2), 560 + 70 * Math.sin(i * 1.3 + t * 0.3), 90 + 20 * rnd(i), 0, TAU); x.fill(); }
  lab(x, 'FOG 100+ DAYS A YEAR', 1150, 990, 70);
}
// the fathom (a man's arms stretched wide) and the lead with tallow in its hollow base; o.find: 0 sand, 1 rock
function fathom(x, o) {
  const t = o.t || 0; parchment(x); paper(x, 'THE SOUNDING LEAD');
  person(x, 520, 900, 300, { coat: '#3a5a8a', t, arms: 'front' });
  x.save(); x.translate(520, 900 - 1.45 * 300); x.lineWidth = 10; x.strokeStyle = INK; x.beginPath(); x.moveTo(-270, 0); x.lineTo(270, 0); x.stroke(); x.restore();
  x.setLineDash([14, 12]); x.lineWidth = 4; x.strokeStyle = '#c0392b'; for (const ex of [250, 790]) { x.beginPath(); x.moveTo(ex, 300); x.lineTo(ex, 455); x.stroke(); } x.setLineDash([]);
  arrow(x, 250, 300, 790, 300, '#c0392b', 12); arrow(x, 790, 300, 250, 300, '#c0392b', 12); ptext(x, '1 FATHOM ≈ 1.8 m', 520, 240, 62, { color: '#7a2a10', font: 'FellSC', weight: 400 });
  inPic(x, 1350, 600, 1500, (c) => leadLine(0, 0.2)(c, [0, 0.2], 0, 'back'));
  x.save(); x.translate(1350, 800); x.beginPath(); x.ellipse(0, 0, 70, 22, 0, 0, TAU); x.fillStyle = '#e8dcb8'; x.fill(); out(x, 4);
  const rock = o.find === 1; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(-50 + 100 * rnd(i), -12 + 24 * rnd(i + 5), rock ? 9 : 5, 0, TAU); x.fillStyle = rock ? '#1e2024' : (i % 4 ? '#d8b870' : '#f4f0e8'); x.fill(); } x.restore();
  ptext(x, rock ? 'BLACK CHIPS OF ROCK' : 'TALLOW: SAND, MUD, SHELLS', 1350, 215, 60, { color: rock ? '#7a2a10' : '#3a2414', font: 'FellSC', weight: 400 });
}
// the echo: the bark goes out to the cliff and comes back. o.k 0..1 out, 1..2 back; o.nums shows the sums
function echo(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0, 0, 2); sky(x, '#c8d0d8', '#e8ecf0', 640); seaBand(x, 640, '#6a8898', '#2a4050', t, 'rgba(255,255,255,0.18)');
  x.fillStyle = '#3a3e44'; x.beginPath(); x.moveTo(1640, 1080); x.lineTo(1600, 400); x.lineTo(1700, 260); x.lineTo(1920, 200); x.lineTo(1920, 1080); x.closePath(); x.fill(); out(x, 6);
  warship(x, 380, 650, 9, { sail: '#e8e4dc' });
  const out1 = k <= 1, u = out1 ? k : 2 - k, px = lerp(560, 1580, u);
  for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(px - (out1 ? 1 : -1) * i * 40, 560, 90 - i * 18, out1 ? -0.7 : Math.PI - 0.7, out1 ? 0.7 : Math.PI + 0.7); x.lineWidth = 12; x.strokeStyle = out1 ? '#c0392b' : '#2a6ab0'; x.stroke(); }
  ptext(x, out1 ? 'WOOF!' : 'woof...', px, 420, out1 ? 90 : 70, { color: out1 ? '#c0392b' : '#2a6ab0', outline: '#fff' });
  if (o.nums) { lab(x, 'SOUND: 340 METRES A SECOND', 960, 120, 74); lab(x, '1 SECOND OF ECHO = 170 METRES', 960, 960, 74); }
  else ptext(x, 'ECHO', 960, 120, 90, { color: '#fff', outline: INK });
}
// the bark map from above: the Kestrel in the fog, cliffs to the left, rocks ahead, open sea to the right.
// o.step 1: left (2 s), 2: ahead (1 s), 3: right (nothing), 4: the turn
function echomap(x, o) {
  const t = o.t || 0, step = o.step || 1, k = clamp(o.k || 0); sky(x, '#8aa0b0', '#a8bccb');
  x.fillStyle = '#3a3e44'; x.beginPath(); x.moveTo(0, 0); x.lineTo(1920, 0); x.lineTo(1920, 120); x.quadraticCurveTo(1300, 200, 900, 160); x.quadraticCurveTo(400, 120, 0, 260); x.closePath(); x.fill(); out(x, 6);
  for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(1500 + i * 60 - 120, 520 + 30 * Math.sin(i), 34, 0, TAU); x.fillStyle = '#26282c'; x.fill(); out(x, 4); }
  const sx = 900, sy = 560; x.save(); x.translate(sx, sy); x.rotate(step === 4 ? -0.9 * k : 0); x.beginPath(); x.moveTo(120, 0); x.lineTo(40, -40); x.lineTo(-110, -40); x.lineTo(-110, 40); x.lineTo(40, 40); x.closePath(); x.fillStyle = '#6a4424'; x.fill(); out(x, 5); x.restore();
  const to = step === 1 ? [sx, 200] : step === 2 ? [1440, sy] : step === 3 ? [sx, 1040] : null;
  if (to) { const u = (t * 0.9) % 1.4; if (u < 1) { const px = lerp(sx, to[0], u), py = lerp(sy, to[1], u); x.beginPath(); x.arc(px, py, 26, 0, TAU); x.fillStyle = '#c0392b'; x.fill(); } x.setLineDash([20, 16]); x.beginPath(); x.moveTo(sx, sy); x.lineTo(to[0], to[1]); x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.stroke(); x.setLineDash([]); }
  const L = { 1: ['2 SECONDS = 340 m', 560, 330], 2: ['1 SECOND = 170 m!', 1200, 700], 3: ['NOTHING = OPEN SEA', 1300, 900], 4: ['TURN RIGHT!', 1300, 900] }[step];
  lab(x, L[0], L[1], L[2], 76);
  x.fillStyle = 'rgba(220,228,236,0.25)'; x.fillRect(0, 0, W0, H0);
}
// steamship captains in the foggy channels of Alaska and Canada: a short blast, listen for the echo off the cliffs
function whistle(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#b8c4cc', '#dfe6ea', 600); seaBand(x, 600, '#5a7888', '#1a3040', t, 'rgba(255,255,255,0.15)');
  x.fillStyle = '#4a5a4a'; x.beginPath(); x.moveTo(0, 600); x.lineTo(0, 200); x.lineTo(200, 120); x.lineTo(380, 260); x.lineTo(460, 600); x.closePath(); x.fill(); out(x, 5);
  x.beginPath(); x.moveTo(1920, 600); x.lineTo(1920, 160); x.lineTo(1700, 100); x.lineTo(1520, 280); x.lineTo(1460, 600); x.closePath(); x.fill(); out(x, 5);
  x.save(); x.translate(960, 640); x.beginPath(); x.moveTo(-260, -40); x.lineTo(240, -40); x.lineTo(280, -90); x.lineTo(260, 30); x.lineTo(-240, 30); x.closePath(); x.fillStyle = '#1e2228'; x.fill(); out(x, 5);
  x.fillStyle = '#e8e0d0'; x.fillRect(-150, -110, 260, 70); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(-150, -110, 260, 70); x.fillStyle = '#c0392b'; x.fillRect(-20, -200, 50, 90); x.strokeRect(-20, -200, 50, 90); x.restore();
  const u = (t * 0.7) % 1.6; if (u < 1) for (const s of [-1, 1]) { x.beginPath(); x.arc(960 + s * u * 480, 470, 60, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6); x.lineWidth = 10; x.strokeStyle = `rgba(255,255,255,${1 - u})`; x.stroke(); }
  x.fillStyle = 'rgba(235,240,244,0.45)'; x.fillRect(0, 0, W0, H0);
  ptext(x, 'ALASKA & CANADA: THE WHISTLE ECHO', 960, 110, 74, { color: '#fff', outline: INK });
  if (k > 0.5) lab(x, 'SHORT + SHARP WORKS BEST', 960, 980, 76);
}
// bats, dolphins and sonar
function bats(x, o) {
  const t = o.t || 0; x.fillStyle = '#1a2a4a'; x.fillRect(0, 0, W0, 540); x.fillStyle = '#0a4e7a'; x.fillRect(0, 540, W0, 540);
  x.save(); x.translate(500, 270); x.scale(1.6, 1.6); x.fillStyle = '#111'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-60, -50 * Math.sin(t * 9), -120, -10); x.quadraticCurveTo(-80, 10, -60, 30); x.quadraticCurveTo(-30, 10, 0, 20); x.quadraticCurveTo(30, 10, 60, 30); x.quadraticCurveTo(80, 10, 120, -10); x.quadraticCurveTo(60, -50 * Math.sin(t * 9), 0, 0); x.fill(); x.restore();
  x.save(); x.translate(560, 800); x.fillStyle = '#8aa0b4'; x.beginPath(); x.ellipse(0, 0, 170, 55, 0.1, 0, TAU); x.fill(); out(x, 5); x.beginPath(); x.moveTo(-160, 0); x.lineTo(-240, -50); x.lineTo(-230, 50); x.closePath(); x.fill(); out(x, 5); x.beginPath(); x.arc(110, -12, 7, 0, TAU); x.fillStyle = INK; x.fill(); x.restore();
  for (const [cx, cy] of [[700, 270], [760, 800]]) for (let i = 0; i < 3; i++) { const r = 40 + ((t * 120 + i * 60) % 180); x.beginPath(); x.arc(cx, cy, r, -0.6, 0.6); x.lineWidth = 8; x.strokeStyle = `rgba(255,255,255,${1 - r / 220})`; x.stroke(); }
  x.save(); x.translate(1450, 650); x.fillStyle = '#2a2e34'; x.beginPath(); x.ellipse(0, 0, 260, 50, 0, 0, TAU); x.fill(); out(x, 5); x.fillRect(-30, -100, 80, 60); x.restore();
  for (let i = 0; i < 3; i++) { const r = 30 + ((t * 120 + i * 60) % 180); x.beginPath(); x.arc(1450, 700, r, 0.9, Math.PI - 0.9); x.lineWidth = 8; x.strokeStyle = `rgba(255,255,255,${1 - r / 220})`; x.stroke(); }
  ptext(x, 'BATS', 500, 110, 70, { color: '#fff', outline: INK }); ptext(x, 'DOLPHINS', 560, 1000, 70, { color: '#fff', outline: INK }); ptext(x, 'SONAR', 1450, 470, 70, { color: '#fff', outline: INK });
  lab(x, 'ECHOLOCATION', 1380, 160, 100);
}
const PICS = { swab, bells, head, chiplog, knots, deckrun, bolt, oneday, scurvy, lind, fogform, newfoundland, fathom, echo, echomap, whistle, bats };
export const PIC_NAMES = Object.keys(PICS);
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); PICS[name](x, o); }
