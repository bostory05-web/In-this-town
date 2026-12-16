// Ep15 SHIP'S CAT ("What if a cat took over our pirate ship?"): flat drawings in the toon style (ink outline, flat
// colours). Prop cards (metres, y up, origin at the card's bottom middle): the biscuit sacks (chewed holes), the open
// fish barrel, a fish lying on the floor (the trap), the eleven rats in a row, the big wave, the far coast, rain.
// Pictures (whole frames, canvas pixels, y down): see PICS at the bottom.
import { INK, fish as fishDraw } from '../toonprops.js';
import { cat, catHead, rat, kitten } from './cat.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const E2 = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const out = (x, w) => { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function ptext(x, s, px, py, size, { color = '#fff', font = 'Caveat', align = 'center', weight = 700, outline = null, rot = 0 } = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); x.font = `${weight} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle';
  if (outline) { x.lineWidth = size * 0.14; x.strokeStyle = outline; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
  x.fillStyle = color; x.fillText(s, 0, 0); x.restore();
}
const lab = (x, s, px, py, size = 74) => ptext(x, s, px, py, size, { outline: INK });
const old = (x, s, px, py, size = 64, color = '#3a2414') => ptext(x, s, px, py, size, { color, font: 'FellSC', weight: 400 });
const title = (x, s, py = 110, size = 96) => ptext(x, s, 960, py, size, { color: '#fff', outline: INK });
// draw f in metres (y up) with its origin at canvas (px, py), s px a metre
function inPic(x, px, py, s, f, flip = 1) { x.save(); x.translate(px, py); x.scale(s * flip, -s); x.lineJoin = x.lineCap = 'round'; f(x); x.restore(); }
const catAt = (x, px, py, s, o = {}) => inPic(x, px, py, s, (g) => cat(g, o));
// ------------------------------------------------------------------ backgrounds
const W0 = 1920, H0 = 1080;
function sky(x, top, bot, h = H0) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W0, h); }
function seaBand(x, y, c1, c2, t = 0, lines = 'rgba(255,255,255,0.25)') {
  const g = x.createLinearGradient(0, y, 0, H0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, y, W0, H0 - y);
  x.strokeStyle = lines; x.lineWidth = 3; for (let r = 0; r < 8; r++) { const yy = y + 18 + r * r * 9; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 30, yy + 5 * Math.sin(i * 0.9 + r * 2 + t * 0.8)); x.stroke(); }
}
function paper(x, ttl, { font = 'Pirata', frame = true } = {}) {
  if (frame) { x.lineWidth = 26; x.strokeStyle = '#6a4a2a'; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68); }
  if (ttl) ptext(x, ttl, W0 / 2, 112, 104, { font, color: '#3a2414', weight: 400 });
}
function parchment(x) { sky(x, '#eadcbc', '#f2e8d0'); x.strokeStyle = 'rgba(90,60,30,0.12)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { x.beginPath(); x.moveTo(0, 15 + i * 15); x.lineTo(W0, 8 + i * 15); x.stroke(); } }
function planks(x, c1 = '#7a5638', c2 = '#6a4a2e') { x.fillStyle = c1; x.fillRect(0, 0, W0, H0); for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(0, i * 92, W0, 90); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, i * 92 + 88, W0, 4); } }
const arrow = (x, x0, y0, x1, y1, col = '#c0392b', w = 16) => { const a = Math.atan2(y1 - y0, x1 - x0); x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - Math.cos(a) * w * 1.5, y1 - Math.sin(a) * w * 1.5); x.lineWidth = w; x.strokeStyle = col; x.stroke();
  x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - Math.cos(a - 0.5) * w * 3, y1 - Math.sin(a - 0.5) * w * 3); x.lineTo(x1 - Math.cos(a + 0.5) * w * 3, y1 - Math.sin(a + 0.5) * w * 3); x.closePath(); x.fillStyle = col; x.fill(); };
const pop = (k, a, d = 0.08) => E2((k - a) / d);           // 0 -> 1 from k = a over d
function bubble(x, px, py, w, h, r = 30, fill = 'rgba(255,255,255,0.92)') { x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, r); x.fillStyle = fill; x.fill(); out(x, 5); }
// a person for the pictures (a little cartoon figure), feet at (px, py), s px a metre
function person(x, px, py, s, { arms = 'down', t = 0, hat = null, coat = '#3a5a8a', skin = '#f2cfa6', beard = null, dir = 1, walk = 0, legs = '#3a2a1a' } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s); x.lineCap = 'round'; x.lineJoin = 'round';
  const lw = 0.07, sw = walk ? Math.sin(t * 6) * 0.35 : 0;
  x.strokeStyle = INK; x.lineWidth = 0.16; x.beginPath(); x.moveTo(-0.1, -0.85); x.lineTo(-0.12 - sw * 0.5, 0); x.moveTo(0.1, -0.85); x.lineTo(0.12 + sw * 0.5, 0); x.stroke();
  x.strokeStyle = legs; x.lineWidth = 0.1; x.stroke();
  x.beginPath(); x.moveTo(-0.3, -0.8); x.lineTo(-0.26, -1.5); x.lineTo(0.26, -1.5); x.lineTo(0.3, -0.8); x.closePath(); x.fillStyle = coat; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
  x.lineWidth = 0.14; x.beginPath();
  if (arms === 'up') { x.moveTo(-0.24, -1.42); x.lineTo(-0.5, -1.95 + 0.06 * Math.sin(t * 9)); x.moveTo(0.24, -1.42); x.lineTo(0.5, -1.95); }
  else if (arms === 'front') { x.moveTo(-0.2, -1.4); x.lineTo(0.55, -1.25); x.moveTo(0.2, -1.4); x.lineTo(0.6, -1.15); }
  else if (arms === 'carry') { x.moveTo(-0.2, -1.4); x.lineTo(0.2, -1.95); x.moveTo(0.2, -1.4); x.lineTo(0.5, -1.95); }
  else if (arms === 'point') { x.moveTo(-0.2, -1.4); x.lineTo(-0.4, -0.9); x.moveTo(0.2, -1.4); x.lineTo(0.75, -1.6); }
  else { x.moveTo(-0.24, -1.42); x.lineTo(-0.36 - sw * 0.3, -0.85); x.moveTo(0.24, -1.42); x.lineTo(0.36 + sw * 0.3, -0.85); }
  x.strokeStyle = INK; x.lineWidth = 0.17; x.stroke(); x.strokeStyle = coat; x.lineWidth = 0.1; x.stroke();
  x.beginPath(); x.arc(0, -1.75, 0.26, 0, TAU); x.fillStyle = skin; x.fill(); x.lineWidth = lw; x.strokeStyle = INK; x.stroke();
  if (beard) { x.beginPath(); x.moveTo(-0.2, -1.62); x.quadraticCurveTo(-0.18, -1.36, 0, -1.33); x.quadraticCurveTo(0.18, -1.36, 0.2, -1.62); x.quadraticCurveTo(0, -1.56, -0.2, -1.62); x.fillStyle = beard; x.fill(); x.lineWidth = 0.04; x.stroke(); }
  x.beginPath(); x.arc(0.09, -1.8, 0.035, 0, TAU); x.fillStyle = INK; x.fill();
  if (hat === 'tricorne') { x.fillStyle = '#1c1816'; x.beginPath(); x.moveTo(-0.38, -1.9); x.quadraticCurveTo(0, -2.25, 0.38, -1.9); x.quadraticCurveTo(0, -2.0, -0.38, -1.9); x.fill(); }
  else if (hat === 'bowler') { x.fillStyle = '#2a2420'; x.beginPath(); x.ellipse(0, -1.97, 0.32, 0.06, 0, 0, TAU); x.fill(); x.beginPath(); x.arc(0, -1.98, 0.2, Math.PI, 0); x.fill(); }
  else if (hat) { x.fillStyle = hat; x.beginPath(); x.ellipse(0, -1.98, 0.3, 0.1, 0, 0, TAU); x.fill(); }
  x.restore();
}
// a sailing ship (side view, s px a unit, about 32 units long), bow to +x
function ship(x, px, py, s, { dir = 1, hull = '#6a4426', band = '#e2c070', sail = '#f4ecd8', masts = 2, flag = '#c0392b' } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(-15, -4.5); x.lineTo(13, -3.5); x.lineTo(17, -6); x.lineTo(15.5, -3); x.quadraticCurveTo(12, 3, 8, 3.2); x.lineTo(-11, 3.2); x.quadraticCurveTo(-15, 1.2, -15.5, -6); x.lineTo(-13.5, -5.6); x.closePath();
  x.fillStyle = hull; x.fill(); x.lineWidth = 0.3; x.strokeStyle = INK; x.stroke();
  x.fillStyle = band; x.fillRect(-14, -1.6, 28, 0.9);
  const M = masts === 3 ? [-8, 0.5, 9] : [-5, 6];
  for (const m of M) { x.beginPath(); x.moveTo(m, -3.5); x.lineTo(m, -28); x.lineWidth = 0.5; x.strokeStyle = INK; x.stroke();
    for (let k = 0; k < 3; k++) { const y0 = -26 + k * 7.2, w = 7 + k * 0.5; x.beginPath(); x.moveTo(m - w / 2, y0); x.quadraticCurveTo(m, y0 + 0.6, m + w / 2, y0); x.lineTo(m + w / 2 + 0.4, y0 + 6.2); x.quadraticCurveTo(m, y0 + 7.2, m - w / 2 - 0.4, y0 + 6.2); x.closePath(); x.fillStyle = sail; x.fill(); x.lineWidth = 0.25; x.stroke(); } }
  x.fillStyle = flag; x.fillRect(M[0] - 0.2, -31, 3.4, 2.2); x.beginPath(); x.moveTo(M[0], -28); x.lineTo(M[0], -31); x.lineWidth = 0.3; x.stroke();
  x.restore();
}
// a fish for the pictures (side view), centre (px, py), len px long; ghost: a dashed outline (gone)
function fishPic(x, px, py, len, { col = '#9ab8c8', ghost = false, rot = 0 } = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); const l = len / 2, h = len * 0.22;
  x.beginPath(); x.moveTo(l, 0); x.quadraticCurveTo(l * 0.4, -h * 1.3, -l * 0.6, -h * 0.2); x.lineTo(-l, -h * 0.9); x.lineTo(-l * 0.9, 0); x.lineTo(-l, h * 0.9); x.lineTo(-l * 0.6, h * 0.2); x.quadraticCurveTo(l * 0.4, h * 1.3, l, 0); x.closePath();
  if (ghost) { x.setLineDash([len * 0.06, len * 0.05]); x.lineWidth = len * 0.025; x.strokeStyle = 'rgba(58,36,20,0.6)'; x.stroke(); x.setLineDash([]); }
  else { x.fillStyle = col; x.fill(); out(x, len * 0.025); x.beginPath(); x.arc(l * 0.55, -h * 0.15, len * 0.03, 0, TAU); x.fillStyle = INK; x.fill(); }
  x.restore();
}
// a barrel (front), bottom middle (px, py), w px wide; label
function barrel(x, px, py, w, label, { col = '#9a6a3e', lab: lc = '#3a2414' } = {}) {
  const h = w * 1.3; x.save(); x.translate(px, py);
  x.beginPath(); x.moveTo(-w * 0.42, 0); x.quadraticCurveTo(-w * 0.56, -h / 2, -w * 0.42, -h); x.lineTo(w * 0.42, -h); x.quadraticCurveTo(w * 0.56, -h / 2, w * 0.42, 0); x.closePath(); x.fillStyle = col; x.fill(); out(x, w * 0.03);
  x.strokeStyle = '#3a3a3a'; x.lineWidth = w * 0.05; for (const k of [0.15, 0.85]) { x.beginPath(); x.moveTo(-w * 0.47, -h * k); x.lineTo(w * 0.47, -h * k); x.stroke(); }
  if (label) ptext(x, label, 0, -h * 0.5, w * 0.26, { color: lc, font: 'FellSC', weight: 400 });
  x.restore();
}
function sackPic(x, px, py, w, label, { hole = false } = {}) {
  const h = w * 1.1; x.save(); x.translate(px, py);
  x.beginPath(); x.moveTo(-w * 0.45, 0); x.quadraticCurveTo(-w * 0.6, -h * 0.6, -w * 0.25, -h * 0.85); x.lineTo(-w * 0.12, -h); x.lineTo(w * 0.12, -h); x.lineTo(w * 0.25, -h * 0.85); x.quadraticCurveTo(w * 0.6, -h * 0.6, w * 0.45, 0); x.closePath();
  x.fillStyle = '#d8c49a'; x.fill(); out(x, w * 0.03); x.beginPath(); x.moveTo(-w * 0.25, -h * 0.85); x.lineTo(w * 0.25, -h * 0.85); x.lineWidth = w * 0.05; x.strokeStyle = '#8a6a40'; x.stroke();
  if (label) ptext(x, label, 0, -h * 0.45, w * 0.22, { color: '#3a2414', font: 'FellSC', weight: 400 });
  if (hole) { x.beginPath(); x.ellipse(w * 0.2, -h * 0.18, w * 0.09, w * 0.07, 0.3, 0, TAU); x.fillStyle = '#2a1c10'; x.fill(); }
  x.restore();
}
function candle(x, px, py, h, t = 0) {
  x.fillStyle = '#f4eedc'; x.fillRect(px - 14, py - h, 28, h); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(px - 14, py - h, 28, h);
  const f = 1 + 0.08 * Math.sin(t * 9 + px); x.beginPath(); x.ellipse(px, py - h - 22 * f, 11, 22 * f, 0, 0, TAU); x.fillStyle = '#ffc23a'; x.fill(); x.beginPath(); x.ellipse(px, py - h - 16, 5, 11, 0, 0, TAU); x.fillStyle = '#fff4c0'; x.fill();
  const g = x.createRadialGradient(px, py - h - 20, 0, px, py - h - 20, 90); g.addColorStop(0, 'rgba(255,210,120,0.35)'); g.addColorStop(1, 'rgba(255,210,120,0)'); x.fillStyle = g; x.fillRect(px - 90, py - h - 110, 180, 180);
}
const TRIM = { orange: '#2e2725', black: '#2e2725' };                 // Trim: black, white paws and chest
const SIMON = { orange: '#2e2725', black: '#2e2725' };                // Simon: black and white

// ------------------------------------------------------------------ prop cards (metres, y up, origin bottom middle)
// biscuit sacks in a heap: o.holes (chewed holes, crumbs on the floor), o.dark (night)
export function sacks(x, o = {}) {
  const S = [[-0.32, 0, 0.5, -0.06], [0.22, 0, 0.55, 0.05], [-0.04, 0.34, 0.48, 0.02]];
  for (const [px, py, w, r] of S) {
    const h = w * 0.9; x.save(); x.translate(px, py); x.rotate(r);
    x.beginPath(); x.moveTo(-w * 0.45, 0); x.quadraticCurveTo(-w * 0.6, h * 0.6, -w * 0.22, h * 0.84); x.lineTo(-w * 0.1, h); x.lineTo(w * 0.1, h); x.lineTo(w * 0.22, h * 0.84); x.quadraticCurveTo(w * 0.6, h * 0.6, w * 0.45, 0); x.closePath();
    x.fillStyle = '#d8c49a'; x.fill(); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke();
    x.beginPath(); x.moveTo(-w * 0.22, h * 0.84); x.lineTo(w * 0.22, h * 0.84); x.lineWidth = 0.02; x.strokeStyle = '#8a6a40'; x.stroke();
    x.fillStyle = 'rgba(90,60,30,0.18)'; x.beginPath(); x.ellipse(w * 0.2, h * 0.35, w * 0.12, h * 0.25, 0, 0, TAU); x.fill();
    x.font = `${w * 0.17}px FellSC`; x.textAlign = 'center'; x.save(); x.scale(1, -1); x.fillStyle = '#5a3a1e'; x.fillText('BISCUIT', 0, -h * 0.45); x.restore();
    if (o.holes) for (const [hx, hy, hr] of [[w * 0.18, h * 0.16, 0.05], [-w * 0.22, h * 0.32, 0.035]]) { x.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, rr = hr * (1 + 0.25 * Math.sin(i * 3.1)); x.lineTo(hx + Math.cos(a) * rr, hy + Math.sin(a) * rr * 0.8); } x.fillStyle = '#2a1c10'; x.fill(); }
    x.restore();
  }
  if (o.holes) { x.fillStyle = '#c8a070'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(-0.5 + rnd(i) * 1.0, 0.008, 0.012 + 0.012 * rnd(i + 3), 0.008, 0, 0, TAU); x.fill(); } }
  if (o.dark) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(8,10,20,${o.dark})`; x.fillRect(-1, -0.1, 2, 1.2); x.globalCompositeOperation = 'source-over'; }
}
// the fish barrel: open, the lid leaning against it, fish tails sticking out (n), o.dark
export function fishBarrel(x, o = {}) {
  const w = 0.56, h = 0.74, n = o.n ?? 3;
  // the lid leaning on the right
  x.save(); x.translate(0.38, 0); x.rotate(-0.25); x.beginPath(); x.ellipse(0, 0.27, 0.07, 0.27, 0, 0, TAU); x.fillStyle = '#8a5a32'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(); x.restore();
  x.beginPath(); x.moveTo(-w * 0.42, 0); x.quadraticCurveTo(-w * 0.56, h / 2, -w * 0.45, h); x.lineTo(w * 0.45, h); x.quadraticCurveTo(w * 0.56, h / 2, w * 0.42, 0); x.closePath(); x.fillStyle = '#9a6a3e'; x.fill(); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke();
  for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * w * 0.18, 0.01); x.quadraticCurveTo(i * w * 0.22, h / 2, i * w * 0.18, h - 0.01); x.lineWidth = 0.006; x.strokeStyle = 'rgba(40,24,12,0.5)'; x.stroke(); }
  x.strokeStyle = '#3a3a3a'; x.lineWidth = 0.03; for (const k of [0.15, 0.85]) { x.beginPath(); x.moveTo(-w * 0.5, h * k); x.lineTo(w * 0.5, h * k); x.stroke(); }
  // the open top: dark inside, fish tails
  x.beginPath(); x.ellipse(0, h, w * 0.45, 0.07, 0, 0, TAU); x.fillStyle = '#2a1c12'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  for (let i = 0; i < n; i++) { x.save(); x.translate(-0.12 + i * 0.11, h + 0.02); x.rotate(-0.3 + i * 0.25); x.beginPath(); x.moveTo(0, 0); x.lineTo(-0.035, 0.08); x.lineTo(0, 0.06); x.lineTo(0.035, 0.08); x.closePath(); x.fillStyle = '#9ab8c8'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(); x.restore(); }
  if (o.dark) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(8,10,20,${o.dark})`; x.fillRect(-1, -0.1, 2, 1.2); x.globalCompositeOperation = 'source-over'; }
}
// a salted fish lying on the floor (the bait), tied to a string; o.dark
export function bait(x, o = {}) {
  fishDraw(x, 0, 0.05, 0.8, 0, 0, '#9ab8c8');
  if (o.dark) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(8,10,20,${o.dark})`; x.fillRect(-0.4, -0.1, 0.8, 0.4); x.globalCompositeOperation = 'source-over'; }
}
// the cat's catch, laid in a row on the deck: n rats on their sides
export function ratRow(x, o = {}) {
  const n = o.n || 11, w = o.w || 2.0;
  for (let i = 0; i < n; i++) { x.save(); x.translate(-w / 2 + (i + 0.5) * w / n, 0.0); x.rotate(0.05 * Math.sin(i * 2.3)); rat(x, { s: 0.75, ph: 0, col: i % 3 ? '#8c8078' : '#7a6e68' }); x.restore(); }
}
// a big wave over the side: u 0..1 (rises, curls over, crashes into foam)
export function wave(x, o = {}) {
  const u = clamp(o.u ?? 0.5), w = o.w || 5, t = o.t || 0, rise = E2(u / 0.45), curl = E2((u - 0.35) / 0.35), fall = E2((u - 0.65) / 0.35);
  if (fall >= 1) return;
  x.save(); x.globalAlpha = 1 - fall * 0.85; const H = 2.6 * rise * (1 - fall * 0.7), lean = curl * 1.2;
  x.beginPath(); x.moveTo(-w / 2, 0); x.bezierCurveTo(-w * 0.3, H * 0.3, -w * 0.15 + lean * 0.3, H * 0.9, lean * 0.6, H); x.bezierCurveTo(0.8 + lean, H * 1.02, 1.2 + lean * 1.1, H * 0.7, 0.8 + lean * 1.2, H * (0.55 - 0.2 * curl));
  x.bezierCurveTo(0.4 + lean, H * 0.5, 0.6, H * 0.2, w * 0.25, 0); x.lineTo(w / 2, 0); x.closePath();
  const g = x.createLinearGradient(0, 0, 0, H + 0.1); g.addColorStop(0, '#1a5a7a'); g.addColorStop(1, '#4aa8c8'); x.fillStyle = g; x.fill(); x.lineWidth = 0.035; x.strokeStyle = INK; x.stroke();
  // foam along the lip, and spray
  x.fillStyle = '#f4fbff'; for (let i = 0; i < 14; i++) { const k = i / 13, px = lerp(-0.2 + lean * 0.4, 0.8 + lean * 1.2, k), py = H * lerp(0.98, 0.55 - 0.2 * curl, k * k) + 0.05 * Math.sin(i * 2 + t * 8); x.beginPath(); x.arc(px, py, 0.1 + 0.08 * rnd(i), 0, TAU); x.fill(); }
  for (let i = 0; i < 18 * curl; i++) { const a = rnd(i + 30) * 2.6 - 0.3, r = (0.4 + rnd(i + 40)) * (0.5 + fall * 1.5); x.beginPath(); x.arc(0.8 + lean + Math.cos(a) * r, H * 0.8 + Math.sin(a) * r * 0.8 - fall * 0.8, 0.05 + 0.05 * rnd(i), 0, TAU); x.fill(); }
  x.restore();
}
// the next port, far off: green hills, a little town of white houses with red roofs, a lighthouse, masts in the harbour
export function coast(x, o = {}) {
  const w = o.w || 240, h = o.h || 40, hz = o.haze ?? 0.25;
  const hill = (y0, amp, col, seed) => { x.beginPath(); x.moveTo(-w / 2, 0); for (let i = 0; i <= 60; i++) { const px = -w / 2 + i * w / 60, e = Math.sin(i * 0.21 + seed) * 0.5 + Math.sin(i * 0.53 + seed * 2) * 0.3 + Math.sin(i * 0.11) * 0.6; x.lineTo(px, y0 + amp * (0.6 + 0.4 * e) * (1 - Math.abs(px) / (w * 0.6))); } x.lineTo(w / 2, 0); x.closePath(); x.fillStyle = col; x.fill(); };
  hill(0, h * 0.95, '#6f9a86', 1.3); hill(0, h * 0.6, '#5f9a62', 2.1);
  x.fillStyle = '#ecd9a8'; x.fillRect(-w * 0.35, 0, w * 0.7, h * 0.05);
  for (let i = 0; i < 22; i++) { const px = -w * 0.12 + i * w * 0.011 + rnd(i) * 1.5, hh = h * (0.08 + 0.05 * rnd(i + 5)), ww = w * 0.008;
    x.fillStyle = '#f4efe4'; x.fillRect(px, h * 0.05 + (i % 3) * h * 0.04, ww, hh); x.fillStyle = '#c4553a'; x.beginPath(); x.moveTo(px - ww * 0.15, h * 0.05 + (i % 3) * h * 0.04 + hh); x.lineTo(px + ww / 2, h * 0.05 + (i % 3) * h * 0.04 + hh * 1.5); x.lineTo(px + ww * 1.15, h * 0.05 + (i % 3) * h * 0.04 + hh); x.closePath(); x.fill(); }
  // the lighthouse on the point
  const lx = w * 0.17; x.fillStyle = '#f4efe4'; x.beginPath(); x.moveTo(lx - 1.2, h * 0.08); x.lineTo(lx - 0.7, h * 0.42); x.lineTo(lx + 0.7, h * 0.42); x.lineTo(lx + 1.2, h * 0.08); x.closePath(); x.fill();
  x.fillStyle = '#c4553a'; x.fillRect(lx - 0.95, h * 0.2, 1.9, h * 0.06); x.fillRect(lx - 0.8, h * 0.42, 1.6, h * 0.05);
  // masts in the harbour
  x.strokeStyle = '#4a3a2a'; x.lineWidth = 0.25; for (let i = 0; i < 6; i++) { const px = -w * 0.05 + i * 2.6; x.beginPath(); x.moveTo(px, h * 0.04); x.lineTo(px, h * 0.3); x.stroke(); }
  if (hz) { x.fillStyle = `rgba(200,225,240,${hz})`; x.fillRect(-w / 2, 0, w, h * 1.1); }
}

// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1)
// the food store, morning by morning: one fish gone, then three, then ...?
function missing(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), d = o.d ?? 3; parchment(x); paper(x, 'THE FOOD STORE');
  const P = [['MORNING 1', 1], ['MORNING 2', 3], ['MORNING 3', 0]];
  P.forEach(([n, m], i) => { const a = pop(d, i, 0.4); if (a <= 0) return; x.globalAlpha = a; const cx = 400 + i * 560;
    x.beginPath(); x.roundRect(cx - 240, 230, 480, 700, 30); x.fillStyle = 'rgba(255,250,240,0.7)'; x.fill(); out(x, 5);
    old(x, n, cx, 300, 64);
    barrel(x, cx, 720, 220, 'FISH');
    if (m) { for (let j = 0; j < m; j++) fishPic(x, cx - (m - 1) * 75 + j * 150, 805, m > 1 ? 140 : 200, { ghost: true }); ptext(x, `${m} GONE`, cx, 890, 64, { color: '#a02a1a', font: 'FellSC', weight: 400 }); }
    else ptext(x, '?', cx, 830, 150, { color: '#a02a1a', font: 'Pirata', weight: 400, rot: 0.05 * Math.sin(t * 3) });
    x.globalAlpha = 1; });
  void k;
}
// food at sea: what a ship carried, and nowhere to buy more
function food(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.62) {
    sky(x, '#bfe4f4', '#e4f4fa', 330); seaBand(x, 330, '#5ab4d0', '#1a5a7a', t);
    // the hull cut open: a big U of planks, the food stacked inside
    x.beginPath(); x.moveTo(160, 260); x.lineTo(1760, 260); x.quadraticCurveTo(1700, 900, 1200, 980); x.lineTo(720, 980); x.quadraticCurveTo(220, 900, 160, 260); x.closePath(); x.fillStyle = '#6a4426'; x.fill(); out(x, 8);
    x.beginPath(); x.moveTo(210, 290); x.lineTo(1710, 290); x.quadraticCurveTo(1650, 880, 1190, 945); x.lineTo(730, 945); x.quadraticCurveTo(270, 880, 210, 290); x.closePath(); x.fillStyle = '#3a2616'; x.fill();
    const items = [[420, 640, 'b', 'MEAT'], [620, 640, 'b', 'FISH'], [840, 640, 's', 'BISCUIT'], [1060, 640, 's', 'BISCUIT'], [1280, 640, 'w', 'WATER'], [1490, 640, 'w', 'WATER'],
      [620, 930, 'b', 'MEAT'], [830, 930, 'b', 'FISH'], [1050, 930, 's', 'BISCUIT'], [1270, 930, 'w', 'WATER']];
    items.forEach(([px, py, ty, l], i) => { const a = pop(k * 1.7, i * 0.06, 0.1); if (a <= 0) return; x.save(); x.translate(px, py); x.scale(a, a);
      if (ty === 's') sackPic(x, 0, 0, 200, l); else barrel(x, 0, 0, 180, l, { col: ty === 'w' ? '#7a8a9a' : '#9a6a3e' }); x.restore(); });
    title(x, 'FOOD FOR MONTHS AT SEA', 130, 92);
  } else {
    sky(x, '#9fd8f2', '#e4f4fa', 560); seaBand(x, 560, '#4aa8c8', '#0a4a72', t);
    ship(x, 960, 600 + 4 * Math.sin(t * 1.5), 6);
    lab(x, 'NO SHOPS FOR THOUSANDS OF MILES', 960, 900, 84);
  }
}
// six toes: one print, counted
function toes(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); planks(x);
  x.fillStyle = 'rgba(250,246,236,0.95)'; x.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 420 + 50 * Math.sin(i * 2.7) + 30 * Math.sin(i * 5.1); x.lineTo(960 + Math.cos(a) * r * 1.3, 560 + Math.sin(a) * r * 0.95); } x.fill();
  x.fillStyle = 'rgba(122,100,80,0.8)';
  x.beginPath(); x.moveTo(840, 700); x.quadraticCurveTo(820, 560, 960, 580); x.quadraticCurveTo(1100, 560, 1080, 700); x.quadraticCurveTo(960, 790, 840, 700); x.fill();
  const T6 = [[760, 470], [850, 380], [970, 350], [1090, 390], [1170, 490], [700, 600]];
  T6.forEach(([px, py], i) => { x.fillStyle = 'rgba(122,100,80,0.8)'; x.beginPath(); x.ellipse(px, py, 52, 64, (px - 960) / 900, 0, TAU); x.fill();
    const a = pop(k * 1.4, 0.1 + i * 0.12, 0.07); if (a > 0) { x.globalAlpha = a; x.beginPath(); x.arc(px, py - 4, 44, 0, TAU); x.fillStyle = '#f4c232'; x.fill(); out(x, 5); ptext(x, String(i + 1), px, py - 2, 70, { color: INK, font: 'Anton', weight: 400 }); x.globalAlpha = 1; } });
  if (k > 0.85) lab(x, 'SIX TOES', 960, 950, 100);
  void t;
}
// sailors' superstitions: no whistling (it calls up a storm), and ghosts
function whistle(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.62) {
    sky(x, '#bfe4f4', '#e4f4fa', 760); seaBand(x, 760, '#5ab4d0', '#1a5a7a', t);
    // the storm cloud the tune calls up
    const sc = pop(k, 0.12, 0.15); x.globalAlpha = sc; x.fillStyle = '#4a5260';
    for (const [cx, cy, r] of [[1350, 300, 150], [1520, 270, 170], [1680, 320, 130], [1440, 380, 140], [1610, 400, 120]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
    if (Math.sin(t * 5) > 0.6) { x.beginPath(); x.moveTo(1500, 480); x.lineTo(1450, 600); x.lineTo(1510, 600); x.lineTo(1440, 760); x.lineWidth = 14; x.strokeStyle = '#ffe84a'; x.stroke(); }
    x.globalAlpha = 1;
    person(x, 480, 900, 260, { coat: '#3a7a4a', t, hat: '#c0392b' });
    // the notes flying off toward the cloud
    for (let i = 0; i < 5; i++) { const u = (t * 0.35 + i / 5) % 1, px = 600 + u * 700, py = 420 - u * 120 + 30 * Math.sin(u * 9 + i); x.globalAlpha = Math.min(1, (1 - u) * 3); ptext(x, i % 2 ? '♪' : '♫', px, py, 90, { color: '#2a3a7a' }); }
    x.globalAlpha = 1;
    if (k > 0.3) { x.lineWidth = 34; x.strokeStyle = '#d0302a'; x.beginPath(); x.arc(900, 390, 230, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(740, 230); x.lineTo(1060, 550); x.stroke(); }
    title(x, 'NO WHISTLING ON DECK!');
  } else {
    sky(x, '#2a3a5a', '#5a7a9a', 700); seaBand(x, 700, '#3a6a8a', '#0a2a40', t);
    x.globalAlpha = 0.5; ship(x, 1200, 720, 7, { sail: '#dfe8f0', hull: '#4a5a6a', band: '#8a9aaa' }); x.globalAlpha = 1;
    const gy = 420 + 20 * Math.sin(t * 2); x.globalAlpha = 0.9; x.beginPath(); x.moveTo(520, gy + 260); x.quadraticCurveTo(470, gy, 600, gy - 60); x.quadraticCurveTo(730, gy, 680, gy + 260);
    for (let i = 0; i < 4; i++) x.quadraticCurveTo(660 - i * 40, gy + 230 + (i % 2) * 40, 640 - i * 40, gy + 260); x.closePath(); x.fillStyle = '#f4f8fc'; x.fill(); out(x, 6);
    for (const sg of [-1, 1]) { x.beginPath(); x.ellipse(600 + sg * 35, gy + 40, 16, 26, 0, 0, TAU); x.fillStyle = INK; x.fill(); } x.beginPath(); x.ellipse(600, gy + 110, 20, 28, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
    title(x, 'AND LOTS OF THEM BELIEVED IN GHOSTS', 110, 84);
  }
}
// eyeshine: the mirror at the back of the eye sends the light through a second time
function eyeshine(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#141a2a', '#202a40');
  const cx = 1080, cy = 560, R = 330;
  x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#f4f0e6'; x.fill(); out(x, 8);
  // the mirror layer round the back (the right side)
  x.beginPath(); x.arc(cx, cy, R - 26, -1.0, 1.0); x.lineWidth = 34; x.strokeStyle = '#9fe0b8'; x.stroke(); x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.arc(cx, cy, R - 44, -1.0, 1.0); x.stroke();
  // the lens and the iris at the front (the left)
  x.beginPath(); x.ellipse(cx - R + 70, cy, 60, 130, 0, 0, TAU); x.fillStyle = '#cfe8f4'; x.fill(); out(x, 6);
  x.lineWidth = 22; x.strokeStyle = '#a8d43a'; x.beginPath(); x.moveTo(cx - R + 20, cy - 190); x.lineTo(cx - R + 20, cy - 110); x.moveTo(cx - R + 20, cy + 110); x.lineTo(cx - R + 20, cy + 190); x.stroke();
  candle(x, 190, 640, 160, t); ptext(x, 'LIGHT', 190, 340, 70, { color: '#ffd870', outline: INK });
  // the ray: in to the mirror, back out
  const u = clamp(k * 1.6), A = [260, 470], Bp = [cx + R - 40, cy - 40], Cp = [260, 650];
  const seg = (p, q, v, col) => { if (v <= 0) return; x.beginPath(); x.moveTo(...p); x.lineTo(lerp(p[0], q[0], v), lerp(p[1], q[1], v)); x.lineWidth = 22; x.strokeStyle = col; x.stroke(); };
  seg(A, Bp, clamp(u * 2), '#ffd23a'); seg(Bp, Cp, clamp(u * 2 - 1), '#b8f0a0');
  if (u > 0.98) { const a = Math.atan2(Cp[1] - Bp[1], Cp[0] - Bp[0]); arrow(x, Cp[0] + 120 * Math.cos(a + Math.PI), Cp[1] + 120 * Math.sin(a + Math.PI), Cp[0], Cp[1], '#b8f0a0', 22); }
  if (k > 0.25) { lab(x, 'A MIRROR', cx + R - 30, cy - R - 40, 72); arrow(x, cx + R - 30, cy - R + 10, cx + R - 50, cy - R + 110, '#9fe0b8', 12); }
  if (k > 0.7) lab(x, 'THROUGH THE EYE A SECOND TIME', 960, 990, 70);
  ptext(x, 'WHY EYES GLOW', 960, 100, 92, { color: '#fff', outline: INK });
}
// six times less light: you need six candles to see what the cat sees by one
function sixth(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#0e1220', '#1a2236');
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(958, 180, 4, 820);
  ptext(x, 'YOU', 480, 230, 110, { color: '#fff', outline: INK }); ptext(x, 'CAT', 1440, 230, 110, { color: '#fff', outline: INK });
  person(x, 480, 900, 210, { coat: '#3a5a8a', t });
  for (let i = 0; i < 6; i++) { const a = pop(k * 1.5, i * 0.08, 0.08); if (a > 0) { x.globalAlpha = a; candle(x, 200 + i * 112, 980, 90 + (i % 2) * 30, t); x.globalAlpha = 1; } }
  catAt(x, 1440, 900, 950, { pose: 'sit', t, glow: 0.4 });
  if (k > 0.5) candle(x, 1700, 980, 110, t);
  if (k > 0.7) lab(x, 'SIX TIMES LESS LIGHT', 960, 110, 90);
}
// three days ago: the cat sneaking aboard behind the barrels at the port
function stowaway(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#a8dcf2', '#e8f6fa', 640); seaBand(x, 640, '#4aa8c8', '#0a4a72', t);
  // the quay with houses on the left
  x.fillStyle = '#b8a888'; x.fillRect(0, 600, 640, 480); out(x, 0);
  for (let i = 0; i < 5; i++) { x.fillStyle = ['#f0e6d0', '#e8c8a0', '#f4efe4'][i % 3]; x.fillRect(20 + i * 120, 330 - (i % 2) * 40, 110, 270 + (i % 2) * 40); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(20 + i * 120, 330 - (i % 2) * 40, 110, 270 + (i % 2) * 40);
    x.fillStyle = '#c4553a'; x.beginPath(); x.moveTo(10 + i * 120, 330 - (i % 2) * 40); x.lineTo(75 + i * 120, 260 - (i % 2) * 40); x.lineTo(140 + i * 120, 330 - (i % 2) * 40); x.closePath(); x.fill(); x.stroke(); }
  ship(x, 1400, 640, 18, { masts: 2 });
  // the gangplank from the quay up to the ship's side
  x.beginPath(); x.moveTo(560, 610); x.lineTo(1150, 520); x.lineTo(1150, 545); x.lineTo(560, 635); x.closePath(); x.fillStyle = '#9a6a3e'; x.fill(); out(x, 5);
  const p = (u) => [lerp(600, 1120, u), lerp(605, 525, u)];
  const [sx, sy] = p(0.25 + 0.6 * k); person(x, sx, sy, 150, { coat: '#8a3a2a', arms: 'carry', walk: 1, t }); barrel(x, sx + 40, sy - 290, 90, '');
  const [cx, cy] = p(Math.max(0, 0.25 + 0.6 * k - 0.16)); catAt(x, cx, cy, 300, { pose: 'side', gait: 'crouch', t, dir: 1, ears: 0.4 });
  title(x, 'THREE DAYS AGO ...');
}
// Marey, Paris 1894: a falling cat, filmed with one of the first movie cameras
function marey(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#e8dcc0', '#d4c4a0');
  x.fillStyle = '#1a1612'; x.fillRect(1040, 150, 700, 800);   // the black backdrop
  // the camera on its tripod
  x.lineWidth = 12; x.strokeStyle = '#3a2a1a'; for (const dx of [-90, 0, 90]) { x.beginPath(); x.moveTo(640, 560); x.lineTo(640 + dx, 920); x.stroke(); }
  x.beginPath(); x.roundRect(520, 410, 260, 170, 14); x.fillStyle = '#7a5434'; x.fill(); out(x, 6); x.beginPath(); x.roundRect(780, 450, 90, 90, 10); x.fillStyle = '#2a2420'; x.fill(); out(x, 5);
  x.beginPath(); x.arc(640, 400, 70, Math.PI, 0); x.fillStyle = '#5a3e26'; x.fill(); out(x, 5);
  person(x, 380, 930, 250, { coat: '#3a3a40', beard: '#8a8a88', hat: 'bowler', arms: 'front', t });
  // the cat falling in front of the backdrop: upside down, turning as k grows
  const u = clamp(k * 1.3), cyy = lerp(260, 760, u); x.save(); x.beginPath(); x.rect(1040, 150, 700, 800); x.clip();
  catAt(x, 1390, cyy + 80, 900, { pose: 'side', gait: u > 0.8 ? 'land' : 'leap', t, rot: lerp(Math.PI, 0, E2(u)), rotY: 0.15, dir: 1 }); x.restore();
  x.fillStyle = 'rgba(120,90,40,0.12)'; x.fillRect(0, 0, W0, H0);
  ptext(x, 'PARIS · 1894', 960, 90, 90, { color: '#3a2414', font: 'Pirata', weight: 400 });
  old(x, 'ÉTIENNE-JULES MAREY', 380, 1000, 52);
}
// the falling cat, picture by picture
function frames(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#2a2420', '#1a1612');
  x.fillStyle = '#0e0c0a'; x.fillRect(0, 260, W0, 560);
  for (let i = 0; i < 24; i++) { x.fillStyle = '#e8dcc0'; x.fillRect(20 + i * 80, 285, 40, 26); x.fillRect(20 + i * 80, 770, 40, 26); }
  const F = [[Math.PI, 'leap', -0.25], [Math.PI * 0.8, 'leap', -0.25], [Math.PI * 0.55, 'leap', -0.2], [Math.PI * 0.25, 'leap', -0.1], [0.05, 'leap', 0.1], [0, 'land', 0]];
  const L = ['UPSIDE DOWN', 'HEAD FIRST', 'FRONT LEGS', 'BACK LEGS', 'FEET DOWN', 'LANDED!'];
  F.forEach(([r, g, lr], i) => { const px = 170 + i * 316, a = pop(k * 1.25, i * 0.14, 0.08);
    x.fillStyle = '#e8dcc0'; x.fillRect(px - 140, 330, 280, 420);
    if (a > 0) { x.globalAlpha = a; x.save(); x.beginPath(); x.rect(px - 140, 330, 280, 420); x.clip(); catAt(x, px, i === 5 ? 700 : 600, 400, { pose: 'side', gait: g, lrot: lr, rot: r, rotY: 0.15, t: i, turn: i ? 0.55 : -0.3 }); x.restore();
      x.fillStyle = 'rgba(120,90,40,0.15)'; x.fillRect(px - 140, 330, 280, 420); ptext(x, L[i], px, 880, 44, { color: '#fff', outline: INK }); x.globalAlpha = 1; }
    x.lineWidth = 4; x.strokeStyle = '#000'; x.strokeRect(px - 140, 330, 280, 420); });
  ptext(x, 'PICTURE BY PICTURE', 960, 130, 92, { color: '#fff', outline: INK });
  void t;
}
// rats: they eat the food, chew the ropes and the sails, and one pair becomes hundreds in a year
function ratsMul(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, null);
  if (k < 0.45) {
    title(x, "A SHIP'S WORST ENEMY", 130, 92);
    const I = [['THE FOOD', 380], ['THE ROPES', 960], ['THE SAILS', 1540]];
    I.forEach(([n, px], i) => { const a = pop(k * 2.4, i * 0.3, 0.1); if (a <= 0) return; x.globalAlpha = a;
      x.beginPath(); x.roundRect(px - 250, 260, 500, 560, 30); x.fillStyle = 'rgba(255,250,240,0.8)'; x.fill(); out(x, 5);
      if (i === 0) sackPic(x, px - 40, 700, 260, 'BISCUIT', { hole: true });
      if (i === 1) { x.lineWidth = 46; x.strokeStyle = '#b89a62'; x.beginPath(); x.moveTo(px - 200, 420); x.quadraticCurveTo(px, 520, px + 200, 430); x.stroke(); x.lineWidth = 4; x.strokeStyle = INK; for (let j = 0; j < 9; j++) { x.beginPath(); x.moveTo(px - 180 + j * 45, 430 + 30 * Math.sin(j * 0.4)); x.lineTo(px - 160 + j * 45, 470 + 30 * Math.sin(j * 0.4)); x.stroke(); } x.clearRect(px - 10, 440, 30, 70); x.fillStyle = 'rgba(255,250,240,0.8)'; x.fillRect(px - 10, 440, 30, 70); }
      if (i === 2) { x.beginPath(); x.moveTo(px - 160, 340); x.quadraticCurveTo(px, 380, px + 160, 340); x.lineTo(px + 180, 640); x.quadraticCurveTo(px, 680, px - 180, 640); x.closePath(); x.fillStyle = '#f4ecd8'; x.fill(); out(x, 5); for (const [hx, hy] of [[px - 60, 450], [px + 70, 560], [px + 20, 420]]) { x.beginPath(); x.ellipse(hx, hy, 34, 26, 0.4, 0, TAU); x.fillStyle = '#3a2a1a'; x.fill(); } }
      inPic(x, px + 90, 790, 700, (g) => rat(g, { ph: t * 6 + i, dir: -1 }));
      lab(x, n, px, 900, 70); x.globalAlpha = 1; });
  } else {
    const u = clamp((k - 0.45) / 0.55);
    ptext(x, '1 PAIR', 300, 240, 90, { color: '#3a2414', font: 'Pirata', weight: 400 });
    inPic(x, 230, 560, 1100, (g) => rat(g, { ph: t * 3 })); inPic(x, 380, 600, 1100, (g) => rat(g, { ph: t * 3 + 1, dir: -1 }));
    arrow(x, 520, 520, 700, 520, '#a02a1a', 18);
    const N = Math.floor(120 * E2(u * 1.3)); for (let i = 0; i < N; i++) { const cx = 800 + (i % 12) * 88 + (Math.floor(i / 12) % 2) * 30, cy = 230 + Math.floor(i / 12) * 66; inPic(x, cx, cy + 30, 440, (g) => rat(g, { ph: t * 10 + i, dir: i % 2 ? 1 : -1 })); }
    ptext(x, 'IN ONE YEAR: HUNDREDS', 1300, 990, 80, { color: '#a02a1a', font: 'Pirata', weight: 400 });
  }
}
// ship's cats through history
function navyCats(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#a8dcf2', '#e8f6fa', 700); seaBand(x, 700, '#4aa8c8', '#0a4a72', t);
  title(x, "SHIP'S CATS", 110, 104);
  const P = [['ANCIENT EGYPT', 290], ['VIKINGS', 770], ['PIRATES', 1250], ['BRITISH NAVY', 1690]];
  P.forEach(([n, px], i) => { const a = pop(k * 1.4, i * 0.2, 0.1); if (a <= 0) return; x.globalAlpha = a; const by = 690 + 6 * Math.sin(t * 1.5 + i);
    if (i === 0) { x.beginPath(); x.moveTo(px - 200, by - 60); x.quadraticCurveTo(px, by + 30, px + 200, by - 60); x.quadraticCurveTo(px, by - 10, px - 200, by - 60); x.fillStyle = '#d8b860'; x.fill(); out(x, 5); x.lineWidth = 6; x.beginPath(); x.moveTo(px, by - 20); x.lineTo(px, by - 260); x.stroke(); x.fillStyle = '#f4ecd8'; x.fillRect(px - 90, by - 250, 180, 160); x.strokeRect(px - 90, by - 250, 180, 160); }
    if (i === 1) { x.beginPath(); x.moveTo(px - 210, by - 90); x.quadraticCurveTo(px - 180, by, px, by); x.quadraticCurveTo(px + 180, by, px + 210, by - 90); x.lineTo(px + 170, by - 40); x.lineTo(px - 170, by - 40); x.closePath(); x.fillStyle = '#7a5434'; x.fill(); out(x, 5); for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(px - 120 + j * 60, by - 40, 22, Math.PI, 0); x.fillStyle = ['#c0392b', '#f2c230', '#3a6aa0'][j % 3]; x.fill(); out(x, 3); } x.lineWidth = 6; x.beginPath(); x.moveTo(px, by - 40); x.lineTo(px, by - 270); x.stroke(); for (let j = 0; j < 5; j++) { x.fillStyle = j % 2 ? '#c0392b' : '#f4ecd8'; x.fillRect(px - 100 + j * 40, by - 260, 40, 170); } x.strokeRect(px - 100, by - 260, 200, 170); }
    if (i === 2) ship(x, px, by - 30, 6.5);
    if (i === 3) { x.beginPath(); x.moveTo(px - 220, by - 60); x.lineTo(px + 230, by - 60); x.lineTo(px + 190, by); x.lineTo(px - 200, by); x.closePath(); x.fillStyle = '#8a929a'; x.fill(); out(x, 5); x.fillStyle = '#a0a8b0'; x.fillRect(px - 90, by - 130, 150, 70); x.strokeRect(px - 90, by - 130, 150, 70); x.fillRect(px - 20, by - 190, 50, 60); x.strokeRect(px - 20, by - 190, 50, 60); x.lineWidth = 6; x.beginPath(); x.moveTo(px - 40, by - 130); x.lineTo(px - 40, by - 280); x.stroke(); }
    catAt(x, px + (i === 2 ? 90 : 120), by - (i === 2 ? 120 : 60), 330, { pose: 'sit', t: t + i, fur: i === 3 ? SIMON : i === 0 ? { orange: '#c89a5a', black: '#8a6a3a', white: '#e8d4a8' } : undefined });
    lab(x, n, px, 820, 58); if (i === 3) lab(x, 'UNTIL 1975', px, 900, 70); x.globalAlpha = 1; });
  if (k < 0.6) lab(x, 'FOR THOUSANDS OF YEARS', 960, 960, 70);
}
// "A frisky cat has a gale in its tail"
function gale(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, "AN OLD SAILORS' SAYING");
  old(x, 'A FRISKY CAT HAS', 640, 380, 92); old(x, 'A GALE IN ITS TAIL', 640, 520, 92);
  catAt(x, 1450, 900, 1300, { pose: 'sit', t, tail: 'puff', ears: 0.15, pupil: 1 });
  x.strokeStyle = '#4a6a8a'; x.lineWidth = 9; for (let i = 0; i < 4; i++) { const ph = t * 3 + i * 1.6, y0 = 420 + i * 70; x.beginPath(); for (let j = 0; j <= 20; j++) x.lineTo(1660 + j * 12, y0 + 22 * Math.sin(ph + j * 0.4) - j * 4); x.stroke(); }
  if (k > 0.45) lab(x, 'GET READY FOR A STORM', 640, 760, 76);
}
// the air changes before a storm: the barometer falls
function pressure(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#9fd2ee', '#d8eef8', 760); seaBand(x, 760, '#5ab4d0', '#1a5a7a', t);
  const sc = 0.4 + 0.6 * k; x.fillStyle = `rgba(70,80,96,${sc})`; for (const [cx, cy, r] of [[1700, 640, 90], [1800, 610, 110], [1880, 650, 80]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
  // the barometer
  const bx = 560, by = 500, R = 300; x.beginPath(); x.arc(bx, by, R + 40, 0, TAU); x.fillStyle = '#b8863a'; x.fill(); out(x, 8); x.beginPath(); x.arc(bx, by, R, 0, TAU); x.fillStyle = '#f4ecd8'; x.fill(); out(x, 6);
  const W = [['STORMY', -2.75], ['RAIN', -2.15], ['CHANGE', -1.57], ['FAIR', -1.0], ['VERY DRY', -0.4]];
  for (const [w, a] of W) { const aa = a; ptext(x, w, bx + Math.cos(aa) * R * 0.66, by + Math.sin(aa) * R * 0.66, 40, { color: '#3a2414', font: 'FellSC', weight: 400 }); }
  const na = lerp(-1.0, -2.75, E2(k * 1.2)); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(na) * R * 0.85, by + Math.sin(na) * R * 0.85); x.lineWidth = 12; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(bx, by, 22, 0, TAU); x.fillStyle = INK; x.fill();
  catAt(x, 1250, 960, 1100, { pose: 'sit', t, ears: 0, look: 0.6, turn: 0.4, pupil: 0.8, tail: 'up' });
  lab(x, 'HOURS BEFORE A STORM', 960, 110, 90);
}
// Trim: fell into the sea, swam back and climbed up a rope
function trimRope(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#a8dcf2', '#e8f6fa', 820); seaBand(x, 820, '#4aa8c8', '#0a4a72', t);
  x.beginPath(); x.moveTo(1150, 140); x.lineTo(1920, 140); x.lineTo(1920, 900); x.lineTo(1250, 900); x.quadraticCurveTo(1150, 600, 1150, 140); x.closePath(); x.fillStyle = '#6a4426'; x.fill(); out(x, 8);
  x.fillStyle = '#e2c070'; x.fillRect(1150, 300, 770, 34);
  x.beginPath(); x.moveTo(1160, 150); x.quadraticCurveTo(1100, 500, 1110, 860); x.lineWidth = 16; x.strokeStyle = '#c8a868'; x.stroke(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke();
  const u = clamp(k * 1.2), cy = lerp(840, 420, E2(u));
  if (u < 0.05) catAt(x, 1110, 845, 900, { pose: 'swim', t, fur: TRIM }); else catAt(x, 1110, cy, 900, { pose: 'side', gait: 'walk', t, ph: t * 7, rot: Math.PI / 2, rotY: 0.15, fur: TRIM });
  lab(x, 'TRIM', 600, 360, 150); lab(x, 'A REAL SHIP\'S CAT', 600, 520, 80);
}
// Australia: Flinders' voyage right round it, 1801-1803, and Trim's statue in Sydney
const AUS = [[142.5, -10.7], [145.3, -14.9], [146, -17], [146.9, -19.3], [149.2, -21.0], [150.8, -23], [153.0, -25.2], [153.6, -28.2], [153.0, -31], [151.3, -33.9], [150.1, -36.2], [149.9, -37.5], [147.5, -38], [146.3, -39.1], [144.9, -37.9], [143.5, -38.8], [141.0, -38.1], [139.7, -37.2], [138.5, -35.6], [138.1, -34.2], [137.5, -33], [136, -34.8], [135.6, -34.8], [134.2, -32.8], [131.1, -31.5], [128.9, -31.7], [126, -32.3], [123.6, -33.9], [120, -34], [117.9, -35.1], [115.0, -34.3], [115.7, -33.3], [115.8, -31.9], [115.0, -29.5], [113.6, -26.6], [113.5, -24.5], [113.9, -22.0], [116.7, -20.6], [119, -20], [121.5, -18.5], [122.2, -17.2], [123.6, -16.3], [125.2, -14.5], [127.0, -13.8], [128.2, -14.9], [129.6, -14.9], [130.2, -12.9], [131.0, -12.2], [132.6, -11.5], [133.9, -11.8], [135.9, -12.0], [136.9, -12.3], [136.0, -13.4], [135.5, -14.8], [136.9, -15.9], [139.2, -17.4], [140.8, -17.4], [141.6, -15.0], [141.6, -12.6]];
const TAS = [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [147.0, -43.6], [145.4, -42.5]];
const MP = ([lo, la], s = 1) => [960 + (lo - 133.5) * 26 * s, 570 + (-la - 26) * 26 * s];
function australia(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.6) {
    sky(x, '#5ab4d8', '#3a94c0');
    for (const P of [AUS, TAS]) { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...MP(p)) : x.moveTo(...MP(p)))); x.closePath(); x.fillStyle = '#e8c87a'; x.fill(); out(x, 6); }
    // the route: from Sydney north, round the top, down the west and back along the south (the outline, pushed out)
    const sy = 9, c = [133.5, -26], R = []; for (let i = 0; i <= AUS.length; i++) { const p = AUS[(sy - i + AUS.length * 2) % AUS.length]; R.push([c[0] + (p[0] - c[0]) * 1.1, c[1] + (p[1] - c[1]) * 1.12]); }
    const u = clamp(k / 0.55), n = Math.floor(u * (R.length - 1)); x.setLineDash([18, 14]); x.lineWidth = 9; x.strokeStyle = '#c0392b'; x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(...MP(R[i])); x.stroke(); x.setLineDash([]);
    const sp = MP(R[Math.min(n, R.length - 1)]); ship(x, sp[0], sp[1], 2.2);
    const S = MP([151.3, -33.9]); x.beginPath(); x.arc(S[0], S[1], 14, 0, TAU); x.fillStyle = INK; x.fill(); lab(x, 'SYDNEY', S[0] + 40, S[1] + 60, 50);
    title(x, 'ROUND AUSTRALIA · 1801-1803', 90, 84); lab(x, 'MATTHEW FLINDERS AND TRIM', 470, 1000, 60);
  } else {
    sky(x, '#c8dce8', '#eef4f6'); x.fillStyle = '#c8b898'; x.fillRect(0, 0, W0, H0); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { x.lineWidth = 4; x.strokeStyle = 'rgba(90,70,40,0.35)'; x.strokeRect((i + (j % 2) * 0.5) * 240 - 120, j * 160, 240, 160); }
    x.fillStyle = '#d8ccb0'; x.fillRect(560, 720, 800, 120); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(560, 720, 800, 120);
    catAt(x, 960, 725, 1400, { pose: 'sit', t: 0, fur: { white: '#8a6a3e', orange: '#6a4e2a', black: '#5a4222', pink: '#7a5a32', iris: '#6a4e2a', nose: '#5a4222' }, tail: 'wrap' });
    old(x, 'TRIM', 960, 780, 60, '#3a2414');
    lab(x, "TRIM'S STATUE · SYDNEY", 960, 960, 76);
  }
}
// Japan: a three-coloured cat on board for luck, and to keep away the ghosts of the sea
function japan(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#f4c890', '#f8e4c4', 700); seaBand(x, 700, '#2a7aa8', '#0a3a5a', t, 'rgba(255,255,255,0.4)');
  x.beginPath(); x.arc(1550, 330, 110, 0, TAU); x.fillStyle = '#e8503a'; x.fill();
  // the ship: a long curved hull, a high stern, one big square sail with dark stripes
  const by = 700 + 8 * Math.sin(t * 1.4); x.save(); x.translate(860, by);
  x.beginPath(); x.moveTo(-420, -110); x.quadraticCurveTo(-200, 40, 200, 30); x.quadraticCurveTo(400, 20, 470, -80); x.lineTo(430, -60); x.quadraticCurveTo(0, -40, -380, -80); x.closePath(); x.fillStyle = '#6a4426'; x.fill(); out(x, 6);
  x.lineWidth = 12; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, -50); x.lineTo(0, -560); x.stroke();
  x.fillStyle = '#f4ecd8'; x.fillRect(-230, -540, 460, 400); for (let i = 0; i < 4; i++) { x.fillStyle = '#2a2420'; x.fillRect(-230 + 70 + i * 110, -540, 18, 400); } x.lineWidth = 6; x.strokeRect(-230, -540, 460, 400);
  x.restore();
  catAt(x, 1250, by - 70, 520, { pose: 'sit', t, tail: 'up' });
  // the sea ghosts, fading away from her
  const fade = 1 - E2(k * 1.4); for (let i = 0; i < 4; i++) { const gx = 200 + i * 420 + 30 * Math.sin(t + i), gy = 860 + 20 * Math.sin(t * 1.3 + i); x.globalAlpha = 0.6 * fade; x.save(); x.translate(gx, gy); x.scale(2, 2); x.beginPath(); x.moveTo(-50, 60); x.quadraticCurveTo(-60, -70, 0, -90); x.quadraticCurveTo(60, -70, 50, 60); x.closePath(); x.fillStyle = '#e8f4ff'; x.fill(); x.fillStyle = '#2a3a5a'; x.beginPath(); x.arc(-16, -40, 8, 0, TAU); x.arc(16, -40, 8, 0, TAU); x.fill(); x.restore(); }
  x.globalAlpha = 1;
  title(x, 'JAPAN', 100, 104); if (k > 0.3) lab(x, 'THREE COLOURS = GOOD LUCK', 960, 1000, 76);
}
// calico: three colours (white, orange, black) almost always means a girl
function calico(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#fde8f0', '#f8d4e4');
  inPic(x, 620, 560, 2600, (g) => catHead(g, { t, smile: 0.4 }, 0.09, { white: '#fbf6ec', orange: '#ef8b32', black: '#2e2725', pink: '#f2a3a9', iris: '#a8d43a', nose: '#e8808a', shade: 'rgba(60,40,70,0.16)', ink: INK }));
  const C = [['WHITE', '#fbf6ec'], ['ORANGE', '#ef8b32'], ['BLACK', '#2e2725']];
  C.forEach(([n, c], i) => { const a = pop(k * 1.6, i * 0.14, 0.08); if (a <= 0) return; x.globalAlpha = a; x.beginPath(); x.arc(1240, 300 + i * 170, 60, 0, TAU); x.fillStyle = c; x.fill(); out(x, 6); ptext(x, n, 1480, 300 + i * 170, 72, { color: INK, font: 'Anton', weight: 400 }); x.globalAlpha = 1; });
  if (k > 0.55) { lab(x, 'ALMOST ALWAYS A GIRL', 960, 900, 96); }
  if (k > 0.75) ptext(x, "IT'S IN THEIR GENES", 960, 1010, 56, { color: '#7a2a5a', font: 'Anton', weight: 400 });
}
// mother and five kittens: eating for six
function six(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#fdf0d8', '#f8e0c0');
  catAt(x, 330, 860, 1500, { pose: 'sit', t, smile: 0.5, lid: 0.3 });
  for (let i = 0; i < 5; i++) { const px = 700 + i * 250; inPic(x, px, 800, 1900, (g) => kitten(g, 0, 0, i, { t, open: [1, 1, 1, 1, 1] })); }
  for (let i = 0; i < 6; i++) { const a = pop(k * 1.4, i * 0.1, 0.07); if (a <= 0) continue; const px = i ? 700 + (i - 1) * 250 : 560, py = i ? 600 : 200; x.globalAlpha = a; x.beginPath(); x.arc(px, py, 56, 0, TAU); x.fillStyle = '#f4c232'; x.fill(); out(x, 5); ptext(x, String(i + 1), px, py + 2, 76, { color: INK, font: 'Anton', weight: 400 }); x.globalAlpha = 1; }
  if (k > 0.7) lab(x, 'EATING FOR SIX', 960, 990, 96);
}
// Simon of HMS Amethyst, 1949: hurt under fire, kept catching rats, the only cat with the medal
function simon(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.42) {
    sky(x, '#c8d8e0', '#e4ecef', 560); x.fillStyle = '#7a8a5a'; x.fillRect(0, 470, W0, 100); seaBand(x, 560, '#8a9a7a', '#4a5a4a', t);
    const sx = 960, sy = 640; x.beginPath(); x.moveTo(sx - 520, sy - 80); x.lineTo(sx + 560, sy - 80); x.lineTo(sx + 470, sy); x.lineTo(sx - 480, sy); x.closePath(); x.fillStyle = '#8a929a'; x.fill(); out(x, 6);
    x.fillStyle = '#a0a8b0'; x.fillRect(sx - 200, sy - 200, 320, 120); x.strokeRect(sx - 200, sy - 200, 320, 120); x.fillRect(sx - 80, sy - 290, 120, 90); x.strokeRect(sx - 80, sy - 290, 120, 90);
    x.fillStyle = '#6a7078'; x.fillRect(sx + 180, sy - 260, 70, 180); x.strokeRect(sx + 180, sy - 260, 70, 180); x.lineWidth = 8; x.beginPath(); x.moveTo(sx - 20, sy - 290); x.lineTo(sx - 20, sy - 480); x.stroke();
    for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; x.globalAlpha = 0.7 * (1 - u); x.fillStyle = '#5a5a5a'; x.beginPath(); x.arc(sx + 120 + i * 140, sy - 180 - u * 200, 50 + u * 80, 0, TAU); x.fill(); }
    x.globalAlpha = 1; title(x, 'HMS AMETHYST · 1949'); lab(x, 'UNDER FIRE', 960, 960, 84);
  } else {
    sky(x, '#2a3a5a', '#1a2438');
    catAt(x, 760, 990, 1750, { pose: 'sit', t, fur: SIMON, smile: 0.3, lid: 0.25 });
    // the medal on its ribbon (green, brown, pale blue stripes), hanging on the chest
    const mx = 760, my = 640; x.fillStyle = '#3a7a3a'; x.fillRect(mx - 45, my - 110, 30, 90); x.fillStyle = '#5a3a1e'; x.fillRect(mx - 15, my - 110, 30, 90); x.fillStyle = '#8ab8e0'; x.fillRect(mx + 15, my - 110, 30, 90); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(mx - 45, my - 110, 90, 90);
    x.beginPath(); x.arc(mx, my + 50, 70, 0, TAU); x.fillStyle = '#c89a4a'; x.fill(); out(x, 6); x.beginPath(); x.arc(mx, my + 50, 52, 0, TAU); x.lineWidth = 5; x.strokeStyle = '#8a6a2a'; x.stroke();
    lab(x, 'SIMON', 1420, 360, 150); lab(x, 'A MEDAL FOR BRAVERY', 1420, 560, 74); if (k > 0.7) lab(x, 'THE ONLY CAT EVER', 1420, 720, 84);
  }
}
// six toes: a normal front paw has five, a ship's cat's paw six; why sailors liked them
function paws(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#e8f4f8', '#d0e8f0');
  const pawBig = (px, py, n, lab_) => { x.save(); x.translate(px, py); x.scale(1.7, 1.7); x.translate(-px, -py); x.beginPath(); x.ellipse(px, py + 60, 150, 120, 0, 0, TAU); x.fillStyle = '#fbf6ec'; x.fill(); out(x, 7);
    x.beginPath(); x.moveTo(px - 70, py + 110); x.quadraticCurveTo(px - 80, py + 30, px, py + 40); x.quadraticCurveTo(px + 80, py + 30, px + 70, py + 110); x.quadraticCurveTo(px, py + 150, px - 70, py + 110); x.fillStyle = '#f2a3a9'; x.fill(); out(x, 5);
    const T = n === 6 ? [[-105, -20], [-55, -70], [5, -85], [65, -70], [110, -20], [-150, 50]] : [[-95, -30], [-35, -75], [35, -75], [95, -30], [-150, 60]];
    T.forEach(([dx, dy]) => { x.beginPath(); x.ellipse(px + dx, py + dy, 30, 36, 0, 0, TAU); x.fillStyle = '#f2a3a9'; x.fill(); out(x, 5); });
    x.restore(); ptext(x, lab_, px, py + 420, 90, { color: INK, font: 'Anton', weight: 400 }); };
  if (k < 0.45) { pawBig(560, 480, 5, '5 TOES'); pawBig(1360, 480, 6, '6 TOES!'); title(x, 'EXTRA TOES'); }
  else {
    title(x, 'WHY SAILORS LOVED THEM');
    const R = [['LUCKY', 360], ['RAT CATCHERS', 960], ['GRIP', 1560]];
    R.forEach(([n, px], i) => { const a = pop((k - 0.45) * 2.2, i * 0.3, 0.1); if (a <= 0) return; x.globalAlpha = a; x.beginPath(); x.arc(px, 520, 230, 0, TAU); x.fillStyle = '#fff'; x.fill(); out(x, 6);
      if (i === 0) for (let j = 0; j < 4; j++) { const a2 = j * Math.PI / 2 + Math.PI / 4; x.beginPath(); x.ellipse(px + Math.cos(a2) * 70, 500 + Math.sin(a2) * 70, 75, 60, a2, 0, TAU); x.fillStyle = '#3a9a4a'; x.fill(); out(x, 5); }
      if (i === 1) inPic(x, px, 600, 1500, (g) => rat(g, { ph: t * 8 }));
      if (i === 2) { x.save(); x.translate(px, 600); x.rotate(0.25 * Math.sin(t * 1.5)); x.fillStyle = '#8a5a32'; x.fillRect(-190, 0, 380, 30); x.strokeRect(-190, 0, 380, 30); catAt(x, 0, 0, 620, { pose: 'side', gait: 'crouch', t }); x.restore(); }
      lab(x, n, px, 830, 72); x.globalAlpha = 1; });
  }
}
// six-toed cats spread from port to port; Hemingway's house in Key West, about sixty cats, about half with six toes
function hemingway(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0);
  if (k < 0.42) {
    sky(x, '#4a9ac8', '#2a7aa8');
    x.fillStyle = '#d8c48a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(560, 0); x.quadraticCurveTo(640, 120, 600, 220); x.quadraticCurveTo(520, 300, 470, 420); x.quadraticCurveTo(420, 560, 360, 640); x.quadraticCurveTo(330, 760, 380, 900); x.lineTo(300, 960); x.quadraticCurveTo(250, 800, 160, 760); x.lineTo(0, 760); x.closePath(); x.fill(); out(x, 6);
    x.beginPath(); x.moveTo(1700, 120); x.quadraticCurveTo(1780, 80, 1830, 160); x.quadraticCurveTo(1800, 300, 1760, 360); x.quadraticCurveTo(1700, 330, 1690, 260); x.closePath(); x.fill(); out(x, 6);
    const ports = [['BOSTON', 560, 230], ['HALIFAX', 640, 120], ['ENGLAND', 1760, 230], ['KEY WEST', 330, 920]];
    for (const [n, px, py] of ports) { x.beginPath(); x.arc(px, py, 14, 0, TAU); x.fillStyle = INK; x.fill(); lab(x, n, px + (px > 1000 ? -40 : 90), py - 40, 44); }
    const R = [[[1760, 230], [560, 230]], [[560, 230], [640, 120]], [[560, 230], [330, 920]]];
    R.forEach(([a, b], i) => { const u = clamp(k * 2.6 - i * 0.6); if (u <= 0) return; x.setLineDash([16, 12]); x.lineWidth = 7; x.strokeStyle = '#fff'; x.beginPath(); const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + 120; x.moveTo(...a); x.quadraticCurveTo(mx, my, b[0], b[1]); x.stroke(); x.setLineDash([]);
      const q = (s) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * mx + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * my + s * s * b[1]]; const [px, py] = q(u); ship(x, px, py, 2); });
    title(x, 'FROM PORT TO PORT', 1000, 90);
  } else {
    sky(x, '#8fd0f4', '#d8f0fa', 820); x.fillStyle = '#7ac06a'; x.fillRect(0, 820, W0, 260);
    // the house: two storeys, iron balconies all round, tall green shutters
    x.fillStyle = '#f0e6d0'; x.fillRect(560, 300, 800, 520); out(x, 0); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(560, 300, 800, 520);
    x.fillStyle = '#c45a3a'; x.beginPath(); x.moveTo(520, 300); x.lineTo(960, 235); x.lineTo(1400, 300); x.closePath(); x.fill(); x.stroke();
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 5; i++) { x.fillStyle = '#3a7a4a'; x.fillRect(610 + i * 150, 350 + r * 240, 80, 150); x.strokeRect(610 + i * 150, 350 + r * 240, 80, 150); }
      x.lineWidth = 4; x.beginPath(); x.moveTo(560, 520 + r * 240); x.lineTo(1360, 520 + r * 240); x.stroke(); for (let i = 0; i <= 32; i++) { x.beginPath(); x.moveTo(560 + i * 25, 520 + r * 240); x.lineTo(560 + i * 25, 470 + r * 240); x.stroke(); } x.lineWidth = 6; }
    for (const px of [300, 1650]) { x.lineWidth = 26; x.strokeStyle = '#8a6a3a'; x.beginPath(); x.moveTo(px, 840); x.quadraticCurveTo(px + 20, 500, px - 10, 300); x.stroke(); for (let j = 0; j < 6; j++) { const a = j * 1.05; x.beginPath(); x.moveTo(px - 10, 300); x.quadraticCurveTo(px - 10 + Math.cos(a) * 120, 260, px - 10 + Math.cos(a) * 200, 330 + Math.abs(Math.sin(a)) * 60); x.lineWidth = 22; x.strokeStyle = '#3a8a3a'; x.stroke(); } }
    const n = Math.floor(30 * E2((k - 0.42) * 2.5)); for (let i = 0; i < n; i++) { const px = 80 + (i % 15) * 125 + (Math.floor(i / 15) ? 60 : 0), py = 900 + Math.floor(i / 15) * 110;
      catAt(x, px, py, 330, { pose: 'sit', t: t + i, turn: (rnd(i) - 0.5) * 0.8, fur: [undefined, { orange: '#9a9894', black: '#6e6c6a' }, { orange: '#2e2725' }, { black: '#ef8b32' }][i % 4] }); }
    lab(x, 'ABOUT 60 CATS', 960, 75, 84); if (k > 0.75) lab(x, 'HALF HAVE SIX TOES', 960, 170, 66);
    old(x, "HEMINGWAY'S HOUSE · KEY WEST", 960, 1040, 44, '#fff');
  }
}
const PICS = { missing, food, toes, whistle, eyeshine, sixth, stowaway, marey, frames, ratsMul, navyCats, gale, pressure, trimRope, australia, japan, calico, six, simon, paws, hemingway };
export const PIC_NAMES = Object.keys(PICS);
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); PICS[name](x, o); }

// ------------------------------------------------------------------ held things (toon holds: draw(x, hand, forearm a, layer, t))
// a ship's lantern hanging from the fist by its ring, lit (o: glow 0..1)
export const lanternHeld = (glow = 1) => (x, h, a, layer, t = 0) => { if (layer !== 'front') return;
  const sw = 0.06 * Math.sin(t * 2.3), cx = h[0] + sw * 0.25, top = h[1] - 0.05;
  x.save(); x.translate(cx, top); x.rotate(sw);
  x.beginPath(); x.arc(0, 0.04, 0.035, 0, Math.PI * 2); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(-0.07, 0); x.lineTo(0, 0.05); x.lineTo(0.07, 0); x.closePath(); x.fillStyle = '#b08a3c'; x.fill(); x.lineWidth = 0.01; x.stroke();
  x.beginPath(); x.rect(-0.06, -0.2, 0.12, 0.2); x.fillStyle = glow ? '#ffe08a' : '#6a6050'; x.fill(); x.stroke();
  x.beginPath(); x.ellipse(0, -0.1, 0.02, 0.04, 0, 0, Math.PI * 2); x.fillStyle = glow ? '#fff6d0' : '#8a7a60'; x.fill();
  for (const dx of [-0.06, 0, 0.06]) { x.beginPath(); x.moveTo(dx, 0); x.lineTo(dx, -0.2); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(); }
  x.beginPath(); x.rect(-0.075, -0.235, 0.15, 0.035); x.fillStyle = '#b08a3c'; x.fill(); x.lineWidth = 0.01; x.stroke();
  x.restore(); };
// a rope's end held in the fist, trailing off to one side (the throw); dir: which way it goes off the card
export const ropeEnd = (dx = 0.6, dy = -0.5) => (x, h, a, layer) => { if (layer !== 'back') return;
  x.beginPath(); x.moveTo(h[0], h[1]); x.quadraticCurveTo(h[0] + dx * 0.5, h[1] + 0.05, h[0] + dx, h[1] + dy); x.lineWidth = 0.035; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.022; x.strokeStyle = '#c8a868'; x.stroke(); };
// a fish held out by the tail (for the cat)
export const fishHeld = () => (x, h, a, layer, t = 0) => { if (layer !== 'front') return; fishDraw(x, h[0] + 0.02, h[1] - 0.14, 0.75, Math.PI / 2 + 0.1 * Math.sin(t * 3), 0, '#9ab8c8'); };
