// Ep14 MRBEAST CHEST ("What if MrBeast challenged our pirate crew?"): flat drawings in the toon style (ink outline, flat
// colours). Held things for the toon cards (a roast chicken on a plate, a brass telescope, a gold coin, a ship's
// biscuit); prop cards (metres, y up, origin at the card's bottom middle): rain, the squall's dark cloud, sparkles over
// the gold, a little 'thump' burst, the chest's sliding streaks.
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
// a treasure chest drawn flat (front view), centred at its bottom (px, py), w px wide; open 0..1, heaped with gold
function chestPic(x, px, py, w, { open = 1, gold = true } = {}) {
  const h = w * 0.5; x.save(); x.translate(px, py);
  if (open > 0 && gold) { x.beginPath(); x.ellipse(0, -h, w * 0.46, h * 0.36, 0, Math.PI, 0); x.fillStyle = '#f4c232'; x.fill(); out(x, w * 0.012);
    x.fillStyle = '#ffe680'; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse((rnd(i) - 0.5) * w * 0.8, -h - rnd(i + 9) * h * 0.3, w * 0.035, w * 0.02, 0, 0, TAU); x.fill(); } }
  if (open > 0) { x.save(); x.translate(0, -h); x.scale(1, -Math.cos(open * 1.9)); x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w / 2, h * 0.55); x.quadraticCurveTo(0, h * 0.9, w / 2, h * 0.55); x.lineTo(w / 2, 0); x.closePath(); x.fillStyle = '#6a4424'; x.fill(); out(x, w * 0.012); x.restore(); }
  x.beginPath(); x.rect(-w / 2, -h, w, h); x.fillStyle = '#9a6634'; x.fill(); out(x, w * 0.012);
  x.fillStyle = '#2a2420'; for (const s of [-0.3, 0.3]) x.fillRect(s * w - w * 0.03, -h, w * 0.06, h);
  x.beginPath(); x.rect(-w * 0.06, -h * 0.75, w * 0.12, h * 0.25); x.fillStyle = '#c9a24a'; x.fill(); out(x, w * 0.008);
  if (!open) { x.beginPath(); x.moveTo(-w / 2, -h); x.lineTo(-w / 2, -h * 1.45); x.quadraticCurveTo(0, -h * 1.8, w / 2, -h * 1.45); x.lineTo(w / 2, -h); x.closePath(); x.fillStyle = '#8a5a2e'; x.fill(); out(x, w * 0.012); }
  x.restore();
}
// a little car (side view, the 1990s hatchback kind), feet at (px, py), s px a metre
function car(x, px, py, s, col = '#3a7ac0') {
  x.save(); x.translate(px, py); x.scale(s, s);
  x.beginPath(); x.moveTo(-2, -0.25); x.lineTo(-2, -0.9); x.quadraticCurveTo(-1.9, -1.05, -1.4, -1.05); x.lineTo(-0.8, -1.55); x.lineTo(0.9, -1.55); x.lineTo(1.6, -1.0); x.quadraticCurveTo(2.05, -0.95, 2.05, -0.6); x.lineTo(2.05, -0.25); x.closePath();
  x.fillStyle = col; x.fill(); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#cfe8f4'; x.beginPath(); x.moveTo(-0.7, -1.45); x.lineTo(0.05, -1.45); x.lineTo(0.05, -1.05); x.lineTo(-1.15, -1.05); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(0.2, -1.45); x.lineTo(0.85, -1.45); x.lineTo(1.4, -1.05); x.lineTo(0.2, -1.05); x.closePath(); x.fill(); x.stroke();
  for (const wx of [-1.3, 1.3]) { x.beginPath(); x.arc(wx, -0.3, 0.32, 0, TAU); x.fillStyle = '#222'; x.fill(); x.stroke(); x.beginPath(); x.arc(wx, -0.3, 0.13, 0, TAU); x.fillStyle = '#bbb'; x.fill(); }
  x.restore();
}
// a balance beam: left pan and right pan, tilt > 0 = the right side down
function scale(x, px, py, w, tilt) {
  x.save(); x.translate(px, py); x.beginPath(); x.moveTo(-30, 0); x.lineTo(30, 0); x.lineTo(0, -260); x.closePath(); x.fillStyle = '#8a6a40'; x.fill(); out(x, 6);
  x.translate(0, -260); x.rotate(tilt); x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.lineWidth = 22; x.strokeStyle = '#6a4a2a'; x.stroke(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke();
  x.restore();
}
// a gold coin (front), centre (px, py), radius r; mark: a cross like a Spanish real
function coin(x, px, py, r, { silver = false, mark = true } = {}) {
  x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = silver ? '#d8dde2' : '#f4c232'; x.fill(); out(x, Math.max(3, r * 0.06));
  x.beginPath(); x.arc(px, py, r * 0.8, 0, TAU); x.lineWidth = Math.max(2, r * 0.04); x.strokeStyle = silver ? '#9aa2aa' : '#c8901a'; x.stroke();
  if (mark) { x.lineWidth = r * 0.12; x.beginPath(); x.moveTo(px - r * 0.45, py); x.lineTo(px + r * 0.45, py); x.moveTo(px, py - r * 0.45); x.lineTo(px, py + r * 0.45); x.stroke(); }
}

// ------------------------------------------------------------------ held things (toon holds: draw(x, hand, forearm a, layer))
// a roast chicken on a plate, held out flat on the hand
export const chicken = () => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1] + 0.02);
  x.beginPath(); x.ellipse(0, 0, 0.17, 0.035, 0, 0, TAU); x.fillStyle = '#f4f4f0'; x.fill(); x.lineWidth = 0.009; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.ellipse(0, 0.07, 0.12, 0.07, 0, 0, TAU); x.fillStyle = '#c87a34'; x.fill(); x.stroke();
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 0.08, 0.08); x.lineTo(s * 0.15, 0.13); x.lineWidth = 0.03; x.strokeStyle = '#b0682a'; x.stroke(); x.beginPath(); x.arc(s * 0.155, 0.135, 0.018, 0, TAU); x.fillStyle = '#f4f0e6'; x.fill(); x.lineWidth = 0.007; x.strokeStyle = INK; x.stroke(); }
  x.beginPath(); x.ellipse(-0.03, 0.1, 0.05, 0.018, 0.2, 0, TAU); x.fillStyle = 'rgba(255,230,180,0.6)'; x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 0.008; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-0.05 + i * 0.05, 0.17); x.quadraticCurveTo(-0.07 + i * 0.05, 0.22, -0.04 + i * 0.05, 0.27); x.stroke(); }
  x.restore(); };
// a brass telescope, held up to show off (along the forearm)
export const telescope = () => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1]); x.rotate(a + Math.PI / 2 + 0.9);
  const seg = [[0, 0.03], [0.16, 0.026], [0.3, 0.021]]; for (const [y0, r] of seg) { x.beginPath(); x.rect(-r, y0 - 0.05, 2 * r, 0.16); x.fillStyle = '#d8a83c'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(); }
  x.fillStyle = '#5a3a22'; x.fillRect(-0.031, 0.0, 0.062, 0.05); x.restore(); };
// a gold coin held up between finger and thumb
export const coinHeld = () => (x, h, a, layer) => { if (layer !== 'back') return;
  x.beginPath(); x.arc(h[0], h[1] + 0.06, 0.04, 0, TAU); x.fillStyle = '#f4c232'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(h[0], h[1] + 0.06, 0.028, 0, TAU); x.strokeStyle = '#c8901a'; x.stroke(); };
// a big soft pillow, w x h, origin at its bottom middle: puffy sides, corner tufts, a soft crease
function pillowShape(x, w, h) {
  const a = w / 2, r = 0.06 * w;
  x.beginPath(); x.moveTo(-a + r, 0); x.quadraticCurveTo(0, h * 0.1, a - r, 0);
  x.quadraticCurveTo(a + r * 0.9, h * 0.5, a - r, h); x.quadraticCurveTo(0, h * 0.9, -a + r, h);
  x.quadraticCurveTo(-a - r * 0.9, h * 0.5, -a + r, 0); x.closePath();
  const g = x.createRadialGradient(-a * 0.2, h * 0.65, h * 0.1, 0, h * 0.5, a * 1.05); g.addColorStop(0, '#d8ecff'); g.addColorStop(0.55, '#a9cdf2'); g.addColorStop(1, '#6f97c8'); x.fillStyle = g; x.fill();
  x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke();
  for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const px = sx * (a - r), py = sy * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + sx * r * 0.9, py + (sy ? 1 : -1) * r * 0.6); x.lineWidth = 0.012; x.stroke(); }
  for (const sx of [-1, 1]) { x.beginPath(); x.moveTo(sx * (a - r * 1.5), h * 0.12); x.quadraticCurveTo(sx * (a - r * 2.6), h * 0.5, sx * (a - r * 1.5), h * 0.88); x.lineWidth = 0.01; x.strokeStyle = 'rgba(40,70,120,0.45)'; x.stroke(); }
  x.beginPath(); x.arc(0, h * 0.5, 0.018, 0, TAU); x.fillStyle = '#4f78ad'; x.fill();
  x.beginPath(); x.ellipse(-a * 0.35, h * 0.74, a * 0.22, h * 0.08, -0.1, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.8)'; x.fill();
}
// the pillow held out in both hands (hung on the left hand, dx to the middle between the hands; drawn under both hands)
export const pillowHeld = (dx = 0.3) => (x, h, a, layer) => { if (layer !== 'back') return; x.save(); x.translate(h[0] + dx, h[1] - 0.16); pillowShape(x, 0.66, 0.42); x.restore(); };
// the pillow lying on the deck, seen side on (prop card)
export function pillow(x, o = {}) { pillowShape(x, o.w || 0.7, o.h || 0.3); }
// a ship's biscuit, knocked on a table (shaking the weevils out)
export const biscuit = () => (x, h, a, layer) => { if (layer !== 'back') return;
  x.save(); x.translate(h[0], h[1] + 0.03); x.beginPath(); x.roundRect(-0.06, -0.05, 0.12, 0.1, 0.02); x.fillStyle = '#e0c088'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#a0804a'; for (const [dx, dy] of [[-0.03, 0.02], [0.02, 0.02], [-0.01, -0.02], [0.03, -0.025]]) { x.beginPath(); x.arc(dx, dy, 0.007, 0, TAU); x.fill(); } x.restore(); };

// ------------------------------------------------------------------ prop cards (metres, y up, origin at the bottom middle)
// rain: slanting streaks over a w x h card, moving down
export function rain(x, o = {}) {
  const t = o.t || 0, w = o.w || 8, h = o.h || 8, a = o.a ?? 0.7, n = o.n || 140; x.lineCap = 'round';
  for (let i = 0; i < n; i++) { const px = (rnd(i) - 0.5) * w, sp = 9 + rnd(i + 3) * 5, y = h - ((t * sp + rnd(i + 7) * h) % h), l = 0.25 + rnd(i + 11) * 0.25;
    x.beginPath(); x.moveTo(px, y); x.lineTo(px - l * 0.25, y - l); x.lineWidth = 0.018; x.strokeStyle = `rgba(220,232,245,${a * (0.5 + 0.5 * rnd(i + 2))})`; x.stroke(); }
}
// the squall's cloud: a dark grey bank, its bottom ragged with rain hanging under it
export function squallCloud(x, o = {}) {
  const t = o.t || 0, w = o.w || 120, h = o.h || 30, base = h * 0.3;
  // rain curtains hanging from the cloud's flat base down to the sea (soft grey streaks, darker where the rain is heavy)
  for (let i = 0; i < 14; i++) { const cx = (rnd(i + 40) - 0.5) * w * 0.95, cw = w * (0.03 + 0.04 * rnd(i + 50)), sk = (rnd(i + 60) - 0.5) * w * 0.03;
    const g = x.createLinearGradient(0, base, 0, 0); g.addColorStop(0, 'rgba(70,80,92,0.3)'); g.addColorStop(1, 'rgba(70,80,92,0.03)'); x.fillStyle = g;
    for (let j = 1; j <= 3; j++) { const ww = cw * (1.6 - 0.4 * j); // three layers, narrower and denser inside: soft edges, no hard pillars
      x.beginPath(); x.moveTo(cx - ww, base); x.lineTo(cx + ww, base); x.lineTo(cx + ww + sk, 0); x.lineTo(cx - ww + sk, 0); x.closePath(); x.fill(); } }
  // one dark storm cloud: a flat dark base, a wall of billows above it and two tall towers, all one silhouette filled with
  // the same vertical gradient (darkest at the base, lighter and softer at the top), wider than any shot so no end shows
  const g = x.createLinearGradient(0, base, 0, h); g.addColorStop(0, 'rgba(30,36,44,1)'); g.addColorStop(0.45, 'rgba(52,60,70,0.98)'); g.addColorStop(1, 'rgba(96,104,114,0.7)');
  x.fillStyle = g; x.beginPath(); x.rect(-w / 2, base, w, h * 0.2);
  const bump = (cx, cy, r) => { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, Math.PI * 2); };
  for (let i = 0; i < 120; i++) { const u = (i + rnd(i + 70)) / 120, cx = (u - 0.5) * w, r = h * (0.07 + 0.08 * rnd(i + 90));
    const tower = Math.exp(-(((u - 0.38) / 0.07) ** 2)) * 0.32 + Math.exp(-(((u - 0.7) / 0.05) ** 2)) * 0.2;
    bump(cx, base + h * (0.2 + 0.1 * rnd(i + 110) + tower * rnd(i + 130)) + 0.2 * Math.sin(t * 0.2 + i), r * (1 + tower)); }
  x.fill();
}
// sparkles: little four-point stars twinkling over the gold
export function sparkles(x, o = {}) {
  const t = o.t || 0, w = o.w || 1.2, n = o.n || 7;
  for (let i = 0; i < n; i++) { const ph = (t * (0.9 + rnd(i) * 0.6) + rnd(i + 4)) % 1, s = Math.sin(ph * Math.PI) * (0.05 + 0.04 * rnd(i + 2)); if (s < 0.005) continue;
    const px = (rnd(i + 8) - 0.5) * w, py = 0.08 + rnd(i + 12) * 0.35; x.save(); x.translate(px, py); x.beginPath();
    for (let k = 0; k < 8; k++) { const r = k % 2 ? s * 0.25 : s, q = (k * Math.PI) / 4; x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.closePath(); x.fillStyle = '#fffbe0'; x.fill(); x.restore(); }
}
// a 'thump': short lines bursting out from the bottom of something heavy as it lands, u 0..1
export function thump(x, o = {}) {
  const u = clamp(o.u || 0), w = o.w || 1.6; if (u >= 1) return; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, q = 0.25 + (i % 3) * 0.35, r0 = w * (0.35 + 0.25 * u), r1 = r0 + 0.25;
    x.beginPath(); x.moveTo(s * Math.cos(q) * r0, 0.05 + Math.sin(q) * r0 * 0.4); x.lineTo(s * Math.cos(q) * r1, 0.05 + Math.sin(q) * r1 * 0.4); x.lineWidth = 0.04; x.strokeStyle = `rgba(40,30,20,${1 - u})`; x.stroke(); }
}
// streaks behind something sliding (to +x): water flung off the wet deck
export function slide(x, o = {}) {
  const t = o.t || 0; x.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const y = 0.06 + i * 0.09, l = 0.4 + 0.5 * rnd(i + Math.floor(t * 10)); x.beginPath(); x.moveTo(-0.1, y); x.lineTo(-0.1 - l, y); x.lineWidth = 0.03; x.strokeStyle = 'rgba(220,236,250,0.8)'; x.stroke(); }
}

// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1)
// gold is heavy: a chest of gold on a scale against a car
function weight(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'GOLD IS HEAVY');
  const tilt = -0.16 * E2(k * 1.6);
  scale(x, 960, 960, 1400, tilt);
  const lx = 960 - 640 * Math.cos(tilt), ly = 700 - 640 * Math.sin(tilt), rx = 960 + 600 * Math.cos(tilt), ry = 700 + 600 * Math.sin(tilt);
  chestPic(x, lx, ly - 8, 300, { open: 1 }); car(x, rx, ry - 8, 110, '#3a7ac0');
  ptext(x, 'GOLD: 19 × HEAVIER THAN WATER', 960, 1000, 64, { color: '#7a2a10', font: 'FellSC', weight: 400 });
  if (k > 0.45) { lab(x, '≈ 2 TONNES', lx, ly - 300, 80); lab(x, 'A CAR ≈ 1.5 TONNES', rx - 40, ry - 260, 58); }
}
// the block and tackle: one rope through pulleys, the load hanging under, a pirate pulling
function tackle(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'BLOCK AND TACKLE');
  const lift = 120 * E2(k), top = 220, by = 560 - lift;
  x.fillStyle = '#6a4a2a'; x.fillRect(560, top - 40, 640, 40); out(x, 5); x.beginPath(); x.moveTo(1000, top); x.lineTo(1000, top + 20); x.lineWidth = 10; x.strokeStyle = INK; x.stroke();
  const pul = (px, py, r = 58) => { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = '#b88a52'; x.fill(); out(x, 6); x.beginPath(); x.arc(px, py, 12, 0, TAU); x.fillStyle = INK; x.fill(); };
  // the rope: from the beam down round the lower block, up round the upper block, down to the puller
  x.lineWidth = 9; x.strokeStyle = '#8a7350'; x.beginPath(); x.moveTo(820, top); x.lineTo(820, by); x.moveTo(940, by); x.lineTo(940, top + 70); x.moveTo(1060, top + 70); x.lineTo(1060 + 300, 700); x.stroke();
  pul(1000, top + 70); pul(880, by); x.beginPath(); x.moveTo(880, by + 58); x.lineTo(880, by + 120); x.lineWidth = 8; x.strokeStyle = INK; x.stroke();
  chestPic(x, 880, by + 290, 280, { open: 0 });
  person(x, 1420, 900, 160, { coat: '#3a5a8a', arms: 'front', t });
  lab(x, 'PULL', 1450, 520, 70);
  if (k > 0.3) ptext(x, 'EVERY PULLEY MAKES THE PULL EASIER', 960, 990, 60, { color: '#3a2414', font: 'FellSC', weight: 400 });
}
// Captain Kidd, 1699: the one famous buried treasure, Gardiners Island off New York, dug up for his trial
function kidd(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#7fc8e2', '#bfe4f0'); x.fillStyle = '#3a90b8'; x.fillRect(0, 0, W0, H0);
  x.fillStyle = '#5aaad0'; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(rnd(i) * W0, rnd(i + 3) * H0, 40, 6, 0, 0, TAU); x.fill(); }
  x.fillStyle = '#e8d8a8'; path(x, [[0, 300], [400, 260], [700, 330], [760, 420], [600, 470], [300, 440], [0, 480]]); x.fill(); out(x, 6);
  x.fillStyle = '#9ac070'; path(x, [[0, 320], [380, 290], [640, 345], [600, 430], [300, 420], [0, 450]]); x.fill();
  ptext(x, 'LONG ISLAND', 300, 380, 54, { color: '#2a4a1a', font: 'FellSC', weight: 400 });
  x.save(); x.translate(1240, 620); x.fillStyle = '#e8d8a8'; x.beginPath(); x.ellipse(0, 0, 300, 170, 0.3, 0, TAU); x.fill(); out(x, 6);
  x.fillStyle = '#9ac070'; x.beginPath(); x.ellipse(-10, -5, 260, 140, 0.3, 0, TAU); x.fill();
  const dig = E2(k * 1.5); chestPic(x, 40, 40 - 60 * dig, 150, { open: dig > 0.9 ? 1 : 0 });
  if (k < 0.6) { x.lineWidth = 16; x.strokeStyle = '#c0392b'; x.beginPath(); x.moveTo(-60, -60); x.lineTo(140, 80); x.moveTo(140, -60); x.lineTo(-60, 80); x.globalAlpha = 1 - dig; x.stroke(); x.globalAlpha = 1; }
  x.restore(); ptext(x, 'GARDINERS ISLAND', 1240, 360, 66, { color: '#fff', outline: INK });
  ptext(x, 'CAPTAIN KIDD · 1699', 960, 110, 92, { color: '#fff', outline: INK });
  if (k > 0.55) lab(x, 'DUG UP: EVIDENCE AT HIS TRIAL', 960, 980, 70);
}
// the treasure map with the X, made famous by Treasure Island (1883)
function tisland(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); x.fillStyle = '#5a3a22'; x.fillRect(0, 0, W0, H0);
  x.save(); x.translate(560, 560); x.rotate(-0.06); x.fillStyle = '#7a2420'; x.fillRect(-300, -400, 600, 800); out(x, 8); x.fillStyle = '#5a1a16'; x.fillRect(-300, -400, 50, 800);
  ptext(x, 'TREASURE', 25, -200, 100, { color: '#e8c060', font: 'Pirata', weight: 400 }); ptext(x, 'ISLAND', 25, -80, 100, { color: '#e8c060', font: 'Pirata', weight: 400 });
  ptext(x, '1883', 25, 200, 90, { color: '#e8c060', font: 'FellSC', weight: 400 }); x.restore();
  x.save(); x.translate(1360, 560); x.rotate(0.05 - 0.05 * k); x.fillStyle = '#eadcbc'; x.fillRect(-420, -330, 840, 660); out(x, 6);
  x.fillStyle = '#b8d890'; path(x, [[-280, 40], [-200, -170], [20, -220], [230, -120], [280, 80], [120, 220], [-140, 200]]); x.fill(); out(x, 5);
  x.setLineDash([18, 14]); x.beginPath(); x.moveTo(-200, 160); x.bezierCurveTo(-120, 0, 0, 120, 90, -40); x.lineWidth = 8; x.strokeStyle = '#7a2a10'; x.stroke(); x.setLineDash([]);
  const s = 1 + 0.15 * Math.sin(t * 4) * (k > 0.3 ? 1 : 0); x.save(); x.translate(110, -60); x.scale(s, s); x.lineWidth = 22; x.strokeStyle = '#c0392b'; x.beginPath(); x.moveTo(-50, -50); x.lineTo(50, 50); x.moveTo(50, -50); x.lineTo(-50, 50); x.stroke(); x.restore();
  x.restore(); lab(x, 'X MARKS THE SPOT', 1360, 980, 84);
}
// ship's biscuit: hard as a rock; knock it on the table and the weevils fall out
function biscuitPic(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); x.fillStyle = '#7a5434'; x.fillRect(0, 0, W0, H0); x.fillStyle = '#8a6040'; for (let i = 0; i < 9; i++) x.fillRect(0, i * 120, W0, 6);
  const knock = Math.abs(Math.sin(t * 6)) * (k > 0.25 ? 1 : 0), by = 520 - 90 * knock;
  x.save(); x.translate(960, by); x.beginPath(); x.roundRect(-260, -200, 520, 400, 60); x.fillStyle = '#e8c890'; x.fill(); out(x, 8);
  x.fillStyle = '#b89060'; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(-200 + (i % 4) * 130, -140 + Math.floor(i / 4) * 95, 12, 0, TAU); x.fill(); } x.restore();
  if (k > 0.3) for (let i = 0; i < 6; i++) { const ph = (t * 0.7 + i / 6) % 1, px = 760 + rnd(i) * 400, py = 740 + ph * 220; x.save(); x.translate(px, py); x.rotate(rnd(i + 3) * 3);
    x.beginPath(); x.ellipse(0, 0, 22, 12, 0, 0, TAU); x.fillStyle = '#4a2a14'; x.fill(); for (const s of [-1, 1]) for (const d of [-10, 0, 10]) { x.beginPath(); x.moveTo(d, s * 8); x.lineTo(d + 4, s * 22); x.lineWidth = 3; x.strokeStyle = '#2a1a0a'; x.stroke(); } x.restore(); }
  ptext(x, "SHIP'S BISCUIT", 960, 120, 92, { color: '#fff', outline: INK });
  if (k > 0.3) lab(x, 'KNOCK OUT THE WEEVILS', 960, 980, 76);
}
// pirate articles: the injury pay list (Exquemelin, 1678), in pieces of eight
function articles(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'PIRATE ARTICLES · 1678');
  const rows = [['RIGHT ARM', '600'], ['LEFT ARM', '500'], ['RIGHT LEG', '500'], ['LEFT LEG', '400'], ['AN EYE', '100'], ['A FINGER', '100']];
  rows.forEach(([a, b], i) => { const vis = clamp(k * 7 - i * 0.9); if (vis <= 0) return; x.globalAlpha = vis; const py = 270 + i * 120;
    ptext(x, a, 640, py, 78, { color: '#3a2414', font: 'FellSC', weight: 400 }); ptext(x, b, 1220, py, 84, { color: '#7a2a10', font: 'FellSC', weight: 400 });
    coin(x, 1380, py, 34, { silver: true }); if (i === 4) { x.lineWidth = 6; x.strokeStyle = '#c0392b'; x.beginPath(); x.ellipse(920, py, 520, 60, 0, 0, TAU); x.stroke(); } x.globalAlpha = 1; });
  ptext(x, 'PIECES OF EIGHT', 1260, 990, 56, { color: '#3a2414', font: 'FellSC', weight: 400 });
}
// a piece of eight: the Spanish silver dollar, cut into eight bits
function eight(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#2a4a6a', '#1a3048');
  const sp = 70 * E2(k * 1.4), r = 300;
  for (let i = 0; i < 8; i++) { const a0 = (i * Math.PI) / 4, am = a0 + Math.PI / 8; x.save(); x.translate(960 + Math.cos(am) * sp, 560 + Math.sin(am) * sp);
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, a0, a0 + Math.PI / 4); x.closePath(); x.fillStyle = '#d8dde2'; x.fill(); out(x, 6);
    x.beginPath(); x.arc(0, 0, r * 0.82, a0, a0 + Math.PI / 4); x.lineWidth = 8; x.strokeStyle = '#9aa2aa'; x.stroke(); x.restore(); }
  if (k < 0.2) { x.lineWidth = 30; x.strokeStyle = '#9aa2aa'; x.beginPath(); x.moveTo(820, 560); x.lineTo(1100, 560); x.moveTo(960, 420); x.lineTo(960, 700); x.stroke(); }
  ptext(x, 'A PIECE OF EIGHT', 960, 110, 96, { color: '#fff', outline: INK });
  lab(x, k > 0.4 ? 'CUT INTO 8 BITS FOR SMALL THINGS' : 'A SPANISH SILVER DOLLAR', 960, 990, 70);
}
// Charles Vane, 1718: voted out by his crew, left with a little boat
function vane(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfeaf6', '#e8f8fb', 600); seaBand(x, 600, '#5ac0d8', '#0a4e7a', t);
  if (k < 0.45) { // the vote: hands up
    x.fillStyle = 'rgba(234,220,188,0.96)'; x.fillRect(0, 0, W0, H0);
    for (let i = 0; i < 9; i++) person(x, 230 + i * 180, 900, 170, { coat: ['#3a5a8a', '#8a3a2a', '#3a7a4a', '#6a5a3a'][i % 4], arms: i === 4 ? 'down' : 'up', t: t + i, hat: i === 4 ? 'tricorne' : null });
    ptext(x, 'THE CREW VOTES', 960, 160, 96, { color: '#3a2414', font: 'Pirata', weight: 400 }); lab(x, 'CAPTAIN VANE · 1718', 960, 300, 70);
  } else {
    warship(x, lerp(1300, 1600, (k - 0.45) * 2), 640, 14, { flag: '#1c1c1c' });
    x.save(); x.translate(560, 680 + 8 * Math.sin(t * 2)); x.beginPath(); x.moveTo(-120, 0); x.lineTo(120, 0); x.lineTo(90, 50); x.lineTo(-90, 50); x.closePath(); x.fillStyle = '#8a5a2e'; x.fill(); out(x, 5); x.restore();
    person(x, 560, 690 + 8 * Math.sin(t * 2), 110, { coat: '#6a2a2a', hat: 'tricorne', t });
    lab(x, 'VOTED OUT', 560, 450, 90); ptext(x, 'CAPTAIN VANE · 1718', 960, 110, 84, { color: '#fff', outline: INK });
  }
}
// shares: one for a sailor, one and a half for the bosun, two for the captain
function shares(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, o.roberts ? "BARTHOLOMEW ROBERTS' RULES" : 'THE PIRATE CODE: SHARES');
  const C = [['SAILOR', 1, '#3a7a4a', null], ['SAILOR', 1, '#6a5a3a', null], ['BOSUN', 1.5, '#3a5a8a', '#c0392b'], ['CAPTAIN', 2, '#2a3a7a', 'tricorne'], ['SAILOR', 1, '#8a3a2a', null]];
  C.forEach(([n, s, col, hat], i) => { const px = 260 + i * 350; person(x, px, 900, 150, { coat: col, hat, t: t + i });
    const coins = Math.round(s * 4), vis = Math.floor(clamp(k * 1.3) * coins + 0.001); for (let j = 0; j < vis; j++) { x.beginPath(); x.ellipse(px, 560 - j * 26, 70, 18, 0, 0, TAU); x.fillStyle = '#f4c232'; x.fill(); out(x, 4); }
    ptext(x, n, px, 970, 50, { color: '#3a2414', font: 'FellSC', weight: 400 }); ptext(x, s === 1.5 ? '1½' : String(s), px, 300, 90, { color: '#7a2a10', font: 'FellSC', weight: 400 }); });
}
// Blackbeard at Charleston, 1718: ships across the harbour mouth, and all he asked for was a chest of medicine
function charleston(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfeaf6', '#e8f8fb', 560); seaBand(x, 560, '#5ac0d8', '#0a4e7a', t);
  x.fillStyle = '#d8c8a0'; x.fillRect(0, 470, 620, 100); for (let i = 0; i < 8; i++) { x.fillStyle = ['#e8d4b0', '#d89a7a', '#f0e6d0'][i % 3]; x.fillRect(30 + i * 72, 380 - (i % 3) * 30, 60, 100 + (i % 3) * 30); x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(30 + i * 72, 380 - (i % 3) * 30, 60, 100 + (i % 3) * 30); }
  ptext(x, 'CHARLESTON', 310, 300, 56, { color: '#3a2414', font: 'FellSC', weight: 400 });
  for (const [px, s] of [[900, 6], [1220, 8], [1560, 6]]) warship(x, px, 640, s, { flag: '#1c1c1c', dir: -1 });
  if (k > 0.35) { x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.roundRect(480, 700, 960, 330, 30); x.fill(); out(x, 5);
    chestPic(x, 620, 990, 200, { open: 0, gold: false });
    x.fillStyle = '#c0392b'; x.fillRect(605, 870, 30, 70); x.fillRect(585, 890, 70, 30); ptext(x, 'A CHEST OF MEDICINE', 1110, 865, 56, { color: '#7a2a10', font: 'FellSC', weight: 400 }); }
  if (o.free) { // he got it, and let the hostages go: a little boat rowing them back to the town
    const u = clamp(o.free), bx = lerp(840, 700, u), by = 600 + 4 * Math.sin(t * 2);
    x.beginPath(); x.moveTo(bx - 95, by - 30); x.lineTo(bx + 95, by - 30); x.lineTo(bx + 70, by + 8); x.lineTo(bx - 75, by + 8); x.closePath(); x.fillStyle = '#8a5a32'; x.fill(); out(x, 4);
    for (let i = 0; i < 3; i++) person(x, bx - 55 + i * 55, by - 30, 42, { coat: ['#3a5a8a', '#8a3a2a', '#3a7a4a'][i], t: t + i, arms: i === 1 ? 'up' : 'down' });
    ptext(x, 'HOSTAGES SET FREE', 1110, 975, 50, { color: '#2a6a3a', font: 'FellSC', weight: 400 });
  }
  ptext(x, 'BLACKBEARD · 1718', 960, 110, 92, { color: '#fff', outline: INK });
}
const PICS = { weight, tackle, kidd, tisland, biscuit: biscuitPic, articles, eight, vane, shares, charleston };
export const PIC_NAMES = Object.keys(PICS);
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); PICS[name](x, o); }
