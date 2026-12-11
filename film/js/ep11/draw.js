// Ep11 MEGALODON: flat drawings in the toon style (ink outline, flat colours).
// Cards (propCard: metres, y up, origin at the card's bottom middle): the whale shark from the side, from the front
// (the mouth open) and from above (seen through the water), its dorsal fin and tail tip cutting the surface, the
// megalodon tooth, a school of little fish, the fish scraps, the swirl, bubbles, plankton.
// Pictures (whole frames, canvas pixels, y down): the map, tongue stones, lucky charms, Steno (1666), the tooth and the
// shark, BIG TOOTH, the size of it, older than trees, cartilage, teeth for life, the bite, whale bones, 1918, the
// Challenger (1875), plankton, the strainer, 3,000 tiny teeth, teeth on its eyes (2020), star patterns, Mexico (2009),
// gone, why it went, every tooth a fossil, before people, every summer.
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
// a card-space drawing (metres, y up) inside a picture at (px, py), s pixels a metre
function inPic(x, px, py, s, f, flip = 1) { x.save(); x.translate(px, py); x.scale(s * flip, -s); x.lineJoin = x.lineCap = 'round'; f(x); x.restore(); }

// ------------------------------------------------------------------ the whale shark, side view: head to +x, 12 m long,
// the body's middle line at y 0. o.t: time (tail swings), o.gape 0..1 (mouth open), o.dark: a silhouette in the gloom,
// o.lx: the eye's look, o.lw: line width
export const WS = { back: '#3f5a70', dark: '#2e4558', belly: '#e4ebee', spot: '#f4f8fa', ridge: 'rgba(210,228,236,0.55)' };
const WSPOTS = (() => { const s = []; let i = 0;
  for (let cx = -4.2; cx < 5.4; cx += 0.42) for (let r = 0; r < 6; r++) { i++; const y = -0.5 + r * 0.33 + (rnd(i) - 0.5) * 0.08; s.push([cx + (r % 2) * 0.21 + (rnd(i + 50) - 0.5) * 0.1, y, (cx > 3.4 ? 0.045 : 0.075) + rnd(i + 99) * 0.025]); }
  return s; })();
function wsTopY(xx) { // the top of the body at xx (the same curve the outline uses), for clipping spots to the back
  return xx > 3.6 ? lerp(0.95, 0.35, (xx - 3.6) / 2.4) : xx > 0.5 ? lerp(1.42, 0.95, (xx - 0.5) / 3.1) : xx > -1.5 ? 1.42 - 0.04 * (0.5 - xx) : lerp(1.34, 0.4, (-1.5 - xx) / 3.1);
}
export function whaleShark(x, o = {}) {
  const t = o.t || 0, lw = o.lw ?? 0.07, sw = Math.sin(t * 1.1) * (o.swim ?? 0.22), gape = clamp(o.gape || 0);
  const dark = !!o.dark, back = dark ? '#1e2a36' : WS.back, belly = dark ? '#2c3a48' : WS.belly;
  const ty = (xx) => (xx < -3 ? sw * ((-3 - xx) / 3) ** 2 : 0);
  // the tail (a tall crescent, the top lobe longer), swinging a little with the swim
  x.save(); x.translate(-4.6, ty(-4.6)); x.rotate(sw * 0.35);
  path(x, [[0.2, 0.4], [-0.9, 1.2, -1.9, 2.6], [-1.3, 1.5, -1.05, 0.1], [-1.4, -0.9, -1.45, -1.7], [-0.7, -0.8, 0.2, -0.32]]); x.fillStyle = back; x.fill(); out(x, lw);
  x.restore();
  // the pectoral fin on the far side (behind the body)
  path(x, [[2.9, -0.75], [2.0, -1.5, 1.3, -2.3], [1.9, -1.4, 1.7, -0.95]]); x.fillStyle = dark ? back : WS.dark; x.fill(); out(x, lw);
  // the first and second dorsal fins
  path(x, [[0.7, 1.38], [-0.2, 2.1, -0.95, 2.75], [-0.9, 2.0, -1.45, 1.3]]); x.fillStyle = back; x.fill(); out(x, lw);
  path(x, [[-2.9, 0.86], [-3.3, 1.15, -3.55, 1.32], [-3.45, 1.0, -3.65, 0.68]]); x.fillStyle = back; x.fill(); out(x, lw);
  // the body: a broad flat head at the front, the mouth right across it
  const top = [[6.0, 0.28], [5.4, 0.9, 3.6, 0.95], [1.8, 1.4, 0.5, 1.42], [-1.5, 1.34], [-3.4, 1.0 + ty(-3.4), -4.6, 0.4 + ty(-4.6)]];
  const bot = [[-4.6, -0.3 + ty(-4.6)], [-3.0, -0.6, -1.5, -0.95], [1.5, -1.25, 4.4, -0.95], [5.6, -0.6, 6.05, -0.12]];
  path(x, [...top, ...bot]); x.fillStyle = back; x.fill();
  x.save(); x.clip();
  // pale belly below the line of the lowest ridge
  x.fillStyle = belly; x.beginPath(); x.moveTo(6.2, -0.28); x.quadraticCurveTo(2, -0.5, -4.8, -0.2); x.lineTo(-4.8, -2); x.lineTo(6.2, -2); x.fill();
  if (!dark) {
    // the checkerboard: pale vertical stripes between rows of white spots, small dots all over the head
    x.strokeStyle = 'rgba(230,240,245,0.5)'; x.lineWidth = lw * 0.8;
    for (let cx = -4.0; cx < 3.4; cx += 0.42) { x.beginPath(); x.moveTo(cx + 0.21, -0.45); x.lineTo(cx + 0.21 + 0.05, wsTopY(cx)); x.stroke(); }
    x.fillStyle = WS.spot; for (const [sx, sy, r] of WSPOTS) { if (sy > wsTopY(sx) - 0.06 || sy < -0.48) continue; x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill(); }
    // three long ridges along the side
    x.strokeStyle = WS.ridge; x.lineWidth = lw * 0.9;
    for (const [y0, y1] of [[0.62, 0.42], [0.28, 0.12], [-0.08, -0.18]]) { x.beginPath(); x.moveTo(4.6, y0 + 0.1); x.quadraticCurveTo(0, y0 + 0.2, -4.4, y1 * 0.4); x.stroke(); }
    // gill slits
    x.strokeStyle = 'rgba(20,30,40,0.6)'; x.lineWidth = lw * 0.7; for (let i = 0; i < 5; i++) { const gx = 3.65 + i * 0.17; x.beginPath(); x.moveTo(gx, 0.55); x.quadraticCurveTo(gx - 0.08, -0.05, gx, -0.65); x.stroke(); }
  }
  x.restore();
  path(x, [...top, ...bot]); out(x, lw);
  // the mouth: a long line across the front, or open (the lower jaw drops)
  if (gape > 0) { path(x, [[6.05, 0.1], [5.6, -0.02], [5.2, -0.15 - 0.5 * gape], [5.8, -0.55 * gape - 0.1, 6.15, -0.1 - 0.55 * gape]]); x.fillStyle = '#5a2a34'; x.fill(); out(x, lw * 0.8);
    x.strokeStyle = 'rgba(240,200,200,0.5)'; x.lineWidth = lw * 0.4; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(5.35 + i * 0.12, -0.05); x.lineTo(5.3 + i * 0.12, -0.12 - 0.42 * gape); x.stroke(); } }
  else { x.beginPath(); x.moveTo(6.02, 0.02); x.quadraticCurveTo(5.7, -0.12, 5.25, -0.2); out(x, lw * 0.9); }
  // the small eye, just behind the corner of the mouth
  const ex = 5.15, ey = 0.12; x.beginPath(); x.ellipse(ex, ey, 0.11, 0.085, 0, 0, TAU); x.fillStyle = dark ? '#3a4652' : '#f4f2ea'; x.fill(); out(x, lw * 0.6);
  if (!dark) { x.beginPath(); x.arc(ex + 0.02 + (o.lx || 0) * 0.04, ey, 0.055, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(ex + 0.04, ey + 0.03, 0.017, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
  // the near pectoral fin
  path(x, [[3.3, -0.85], [2.6, -1.4, 1.6, -2.1], [2.3, -1.45, 2.2, -1.0]]); x.fillStyle = back; x.fill(); out(x, lw);
  if (!dark) { x.fillStyle = WS.spot; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(2.6 - i * 0.14, -1.2 - i * 0.1, 0.05, 0, TAU); x.fill(); } }
}
// the whale shark from the front: the wide flat head coming at you, the mouth open (gape 0..1) as wide as a door.
// Card origin at the bottom middle of the head; the head 3.4 m wide. o.suck: plankton streaming into the mouth.
export function wsFront(x, o = {}) {
  const t = o.t || 0, gape = clamp(o.gape ?? 1), lw = o.lw ?? 0.05, dark = !!o.dark, back = dark ? '#1e2a36' : WS.back;
  const cy = 1.3;
  // the pectoral fins out to both sides, low
  for (const s of [-1, 1]) { path(x, [[s * 1.2, cy - 0.55], [s * 2.6, cy - 0.9 + 0.05 * Math.sin(t * 1.4 + s), s * 3.2, cy - 1.25], [s * 2.3, cy - 1.0, s * 1.25, cy - 0.85]]); x.fillStyle = back; x.fill(); out(x, lw); }
  // the dorsal fin far behind, over the head
  path(x, [[-0.25, cy + 0.9], [0.0, cy + 1.9], [0.25, cy + 0.9]]); x.fillStyle = dark ? '#18222c' : WS.dark; x.fill(); out(x, lw);
  // the head: a wide flattened oval, pale underneath
  x.beginPath(); x.ellipse(0, cy, 1.75, 0.95, 0, 0, TAU); x.fillStyle = back; x.fill();
  x.save(); x.clip(); x.fillStyle = dark ? '#2a3846' : WS.belly; x.beginPath(); x.ellipse(0, cy - 0.85, 1.9, 0.62, 0, 0, TAU); x.fill();
  if (!dark) { x.fillStyle = WS.spot; for (let i = 0; i < 70; i++) { const a = rnd(i) * Math.PI, r = 0.35 + rnd(i + 7) * 1.35; const px = Math.cos(a) * r * 1.05, py = cy + 0.12 + Math.sin(a) * r * 0.55; x.beginPath(); x.arc(px, py, 0.03 + rnd(i + 3) * 0.035, 0, TAU); x.fill(); } }
  x.restore(); x.beginPath(); x.ellipse(0, cy, 1.75, 0.95, 0, 0, TAU); out(x, lw);
  // the mouth across the front: dark inside with the filter pads (pink-grey slats)
  const mh = 0.08 + 0.62 * gape, mw = 1.45, my = cy - 0.12;
  x.beginPath(); x.ellipse(0, my, mw, mh, 0, 0, TAU); x.fillStyle = '#2a1418'; x.fill(); out(x, lw * 1.1);
  if (gape > 0.15) { x.save(); x.beginPath(); x.ellipse(0, my, mw * 0.9, mh * 0.85, 0, 0, TAU); x.clip();
    x.fillStyle = '#7a4a52'; x.beginPath(); x.ellipse(0, my - mh * 0.15, mw * 0.55, mh * 0.55, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(220,170,175,0.55)'; x.lineWidth = lw * 0.6; for (let i = -9; i <= 9; i++) { x.beginPath(); x.moveTo(i * 0.08, my - mh * 0.7); x.lineTo(i * 0.09, my + mh * 0.2); x.stroke(); }
    x.restore();
    if (o.suck) { x.fillStyle = 'rgba(240,250,255,0.85)'; for (let i = 0; i < 40; i++) { const u = (t * 0.7 + rnd(i)) % 1, a = rnd(i + 20) * TAU, r = (1 - u) * 2.4 + 0.2; x.beginPath(); x.arc(Math.cos(a) * r * 1.2, my + Math.sin(a) * r * 0.7, 0.02 + 0.03 * rnd(i + 4), 0, TAU); x.fill(); } } }
  // the eyes, far out at the sides of the head
  for (const s of [-1, 1]) { const ex = s * 1.62, ey = cy + 0.05; x.beginPath(); x.ellipse(ex, ey, 0.09, 0.12, 0, 0, TAU); x.fillStyle = dark ? '#3a4652' : '#f4f2ea'; x.fill(); out(x, lw * 0.6);
    if (!dark) { x.beginPath(); x.arc(ex - s * 0.02, ey, 0.05, 0, TAU); x.fillStyle = INK; x.fill(); } }
}
// from above (a card laid on the sea, seen through the water): head to +x, 12 m long, 3 m wide at the head.
// o.depth 0..1: deeper = bluer and fainter; o.dark: only a shadow
export function wsTop(x, o = {}) {
  const t = o.t || 0, sw = Math.sin(t * 1.1 + (o.ph || 0)) * (o.swim ?? 0.3), dep = clamp(o.depth ?? 0.3), lw = 0.06;
  const bend = (xx) => (xx < 1 ? sw * ((1 - xx) / 7) ** 2 * 2.2 : 0);
  x.save(); x.globalAlpha = (o.alpha ?? 1) * lerp(0.95, 0.55, dep);
  const col = o.dark ? '#14222e' : WS.back;
  // pectoral fins
  for (const s of [-1, 1]) { path(x, [[3.0, s * 0.95], [2.2, s * 2.0, 1.2, s * 2.5], [1.8, s * 1.5, 1.6, s * 0.95]]); x.fillStyle = col; x.fill(); if (!o.dark) out(x, lw); }
  // the tail (seen edge on: a thin crescent from above)
  x.save(); x.translate(-5.0, bend(-5.0)); x.rotate(-sw * 0.5); path(x, [[0.3, 0.2], [-1.3, 0.38], [-1.7, 0], [-1.3, -0.34], [0.3, -0.18]]); x.fillStyle = col; x.fill(); if (!o.dark) out(x, lw); x.restore();
  // the body
  const N = 30, L = [], R = [];
  for (let i = 0; i <= N; i++) { const u = i / N, xx = lerp(6.0, -5.0, u), w = u < 0.08 ? lerp(1.2, 1.5, u / 0.08) : lerp(1.5, 0.16, Math.pow((u - 0.08) / 0.92, 1.3)); L.push([xx, bend(xx) + w]); R.push([xx, bend(xx) - w]); }
  x.beginPath(); x.moveTo(6.15, 0); x.quadraticCurveTo(6.15, 1.2, L[0][0], L[0][1]); R.reverse(); for (const p of L) x.lineTo(...p); for (const p of R) x.lineTo(...p); x.quadraticCurveTo(6.15, -1.2, 6.15, 0); x.closePath();
  x.fillStyle = col; x.fill();
  if (!o.dark) { x.save(); x.clip();
    x.strokeStyle = 'rgba(230,240,245,0.45)'; x.lineWidth = 0.07; for (let xx = -4.2; xx < 4.6; xx += 0.42) { x.beginPath(); x.moveTo(xx, bend(xx) - 1.6); x.lineTo(xx, bend(xx) + 1.6); x.stroke(); }
    x.fillStyle = WS.spot; for (let i = 0; i < 260; i++) { const xx = lerp(-4.6, 5.9, rnd(i)), yy = (rnd(i + 31) - 0.5) * 3.0; x.beginPath(); x.arc(xx, yy + bend(xx), xx > 3.8 ? 0.05 : 0.085, 0, TAU); x.fill(); }
    x.strokeStyle = WS.ridge; x.lineWidth = 0.08; for (const s of [-0.5, 0, 0.5]) { x.beginPath(); for (let xx = 4.6; xx > -4.4; xx -= 0.3) x.lineTo(xx, bend(xx) + s * (xx + 5) / 9.6); x.stroke(); }
    x.restore(); x.beginPath(); x.moveTo(6.15, 0); out(x, 0); }
  // the dorsal fin from above: a thin dark blade on the back
  x.beginPath(); x.ellipse(-0.5, bend(-0.5), 0.9, 0.09, 0, 0, TAU); x.fillStyle = o.dark ? col : WS.dark; x.fill();
  // the sea over it: a blue veil over the same silhouette, more with depth
  x.fillStyle = `rgba(20,130,150,${0.18 + 0.5 * dep})`;
  for (const s of [-1, 1]) { path(x, [[3.0, s * 0.95], [2.2, s * 2.0, 1.2, s * 2.5], [1.8, s * 1.5, 1.6, s * 0.95]]); x.fill(); }
  x.save(); x.translate(-5.0, bend(-5.0)); x.rotate(-sw * 0.5); path(x, [[0.3, 0.2], [-1.3, 0.38], [-1.7, 0], [-1.3, -0.34], [0.3, -0.18]]); x.fill(); x.restore();
  x.beginPath(); x.moveTo(6.15, 0); x.quadraticCurveTo(6.15, 1.2, L[0][0], L[0][1]); for (const p of L) x.lineTo(...p); for (const p of R) x.lineTo(...p); x.quadraticCurveTo(6.15, -1.2, 6.15, 0); x.closePath(); x.fill();
  x.restore();
}
// the dorsal fin out of the water (base at the waterline, y 0), seen from the side; foam where it cuts the sea.
// o.dark: a black fin against the light (before you know what it is); o.wake 0..1: moving
export function finCard(x, o = {}) {
  const t = o.t || 0, lw = 0.035, dir = o.dir || 1, wake = o.wake ?? 0.5;
  x.save(); x.scale(dir, 1);
  path(x, [[0.6, -0.1], [0.3, 0.55, -0.25, 1.3], [-0.32, 0.7, -0.7, -0.1]]); x.fillStyle = o.dark ? '#1c2630' : WS.back; x.fill();
  if (!o.dark) { x.save(); x.clip(); x.fillStyle = WS.spot; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(-0.45 + rnd(i) * 0.95, 0.05 + rnd(i + 9) * 0.9, 0.03 + 0.015 * rnd(i + 3), 0, TAU); x.fill(); } x.restore(); }
  path(x, [[0.6, -0.1], [0.3, 0.55, -0.25, 1.3], [-0.32, 0.7, -0.7, -0.1]], false); out(x, lw);
  x.restore();
  // the water round it: a wet line, a bow wave in front, foam behind
  x.fillStyle = 'rgba(255,255,255,0.9)';
  x.beginPath(); x.ellipse(0, 0.0, 0.85, 0.07, 0, 0, TAU); x.fill();
  if (wake > 0) for (let i = 0; i < 14; i++) { const u = (t * 1.6 + rnd(i)) % 1, px = dir * (0.55 + 0.1 * Math.sin(i)) - dir * u * 1.8, h = 0.18 * wake * (1 - u) * (0.6 + rnd(i + 4)); x.globalAlpha = (1 - u) * 0.85; x.beginPath(); x.arc(px, 0.02 + h * 0.5, 0.035 + 0.04 * u, 0, TAU); x.fill(); }
  x.globalAlpha = wake; x.beginPath(); x.moveTo(dir * 0.75, 0); x.quadraticCurveTo(dir * 0.95, 0.2 * wake + 0.03 * Math.sin(t * 9), dir * 0.6, 0.03); x.fill(); x.globalAlpha = 1;
}
// the top of the tail swishing above the water (seen from the side)
export function tailTip(x, o = {}) {
  const t = o.t || 0, s = Math.sin(t * 1.6 + (o.ph || 0)); x.save(); x.rotate(0.25 * s);
  path(x, [[0.12, -0.1], [-0.05, 0.5, -0.4, 1.05], [-0.15, 0.45, -0.18, -0.1]]); x.fillStyle = o.dark ? '#1c2630' : WS.back; x.fill(); out(x, 0.03); x.restore();
  x.fillStyle = 'rgba(255,255,255,0.85)'; x.beginPath(); x.ellipse(0, 0, 0.4, 0.05, 0, 0, TAU); x.fill();
}

// ------------------------------------------------------------------ the megalodon tooth (card: 1 unit tall, base at 0)
export function tooth(x, o = {}) {
  const lw = o.lw ?? 0.025, old = o.old ?? 1;
  // the root (dark band, the bourlette) and the blade, its edges finely serrated
  const blade = []; const n = 22;
  for (let i = 0; i <= n; i++) { const u = i / n; blade.push([lerp(-0.4, 0, u) + (i % 2 ? 0.012 : 0), lerp(0.22, 1.0, u) - 0.03 * Math.sin(u * Math.PI)]); }
  for (let i = 0; i <= n; i++) { const u = i / n; blade.push([lerp(0, 0.4, u) - (i % 2 ? 0.012 : 0), lerp(1.0, 0.22, u) - 0.03 * Math.sin(u * Math.PI)]); }
  x.beginPath(); x.moveTo(-0.46, 0.06); x.quadraticCurveTo(-0.5, 0.25, -0.4, 0.22); for (const p of blade) x.lineTo(...p); x.quadraticCurveTo(0.5, 0.25, 0.46, 0.06); x.quadraticCurveTo(0, -0.06, -0.46, 0.06); x.closePath();
  const g = x.createLinearGradient(-0.4, 0, 0.4, 1); g.addColorStop(0, old ? '#6f7478' : '#f4f2ea'); g.addColorStop(0.6, old ? '#8f979b' : '#ffffff'); g.addColorStop(1, old ? '#5c6266' : '#e8e4da');
  x.fillStyle = g; x.fill(); out(x, lw);
  x.fillStyle = old ? '#4a3c30' : '#d8c8b0'; x.beginPath(); x.moveTo(-0.46, 0.06); x.quadraticCurveTo(-0.5, 0.25, -0.4, 0.22); x.quadraticCurveTo(0, 0.3, 0.4, 0.22); x.quadraticCurveTo(0.5, 0.25, 0.46, 0.06); x.quadraticCurveTo(0, -0.06, -0.46, 0.06); x.fill(); out(x, lw * 0.8);
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = lw * 0.8; x.beginPath(); x.moveTo(-0.15, 0.35); x.lineTo(-0.03, 0.85); x.stroke();
}
// a school of little silver-yellow fish (card laid flat on the sea, seen through the water)
export function school(x, o = {}) {
  const t = o.t || 0, dep = o.depth ?? 0.6;
  for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, r = 0.4 + rnd(i + 5) * 1.6, ph = t * 0.6 + i;
    const px = Math.cos(a) * r + 0.6 * Math.sin(t * 0.4), py = Math.sin(a) * r * 0.6 + 0.2 * Math.sin(ph);
    x.save(); x.translate(px, py); x.rotate(0.15 * Math.sin(ph * 2)); x.globalAlpha = lerp(0.95, 0.5, dep);
    x.beginPath(); x.ellipse(0, 0, 0.16, 0.05, 0, 0, TAU); x.fillStyle = i % 3 ? '#e8d87a' : '#cfe6ee'; x.fill();
    x.beginPath(); x.moveTo(-0.14, 0); x.lineTo(-0.24, 0.05 * Math.sin(ph * 5) + 0.05); x.lineTo(-0.24, 0.05 * Math.sin(ph * 5) - 0.05); x.closePath(); x.fill(); x.restore(); }
  x.globalAlpha = 1;
}
// the fish scraps on the water and the swirl starting round them (card laid flat): sw 0..1
export function scraps(x, o = {}) {
  const t = o.t || 0, sw = clamp(o.swirl || 0);
  x.fillStyle = '#e8b0a0'; for (let i = 0; i < 9; i++) { const a = rnd(i) * TAU + sw * t * 1.5, r = 0.2 + rnd(i + 3) * 0.6 * (1 - 0.5 * sw); x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 0.09, 0.04, 0, 0, TAU); x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(); x.restore(); }
  if (sw > 0) { x.strokeStyle = `rgba(255,255,255,${0.7 * sw})`; x.lineWidth = 0.035;
    for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * 5 + k * 1.6 - t * 2.2, r = 0.15 + u * 1.2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); } }
}
// bubbles rising (card): n bubbles from the bottom middle
export function bubbles(x, o = {}) {
  const t = o.t || 0, n = o.n || 10, h = o.h || 1.6;
  x.strokeStyle = 'rgba(240,252,255,0.9)'; x.fillStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 0.012;
  for (let i = 0; i < n; i++) { const u = (t * (0.45 + 0.3 * rnd(i)) + rnd(i + 3)) % 1, px = 0.12 * Math.sin(u * 9 + i) + (rnd(i + 8) - 0.5) * 0.2, r = 0.02 + 0.035 * rnd(i + 1) + 0.02 * u;
    x.globalAlpha = Math.sin(u * Math.PI); x.beginPath(); x.arc(px, u * h, r, 0, TAU); x.fill(); x.stroke(); }
  x.globalAlpha = 1;
}
// drips running off Finn (card at his feet), u fading out
export function drips(x, o = {}) {
  const t = o.t || 0, a = 1 - clamp(o.fade || 0); x.fillStyle = `rgba(110,180,230,${0.8 * a})`;
  for (let i = 0; i < 22; i++) { const px = -0.32 + rnd(i) * 0.64, ph = (t * 1.3 + rnd(i + 7)) % 1, y = lerp(1.05, 0.02, ph); x.beginPath(); x.ellipse(px, y, 0.012, 0.022, 0, 0, TAU); x.fill(); }
  x.fillStyle = `rgba(120,190,235,${0.45 * a})`; x.beginPath(); x.ellipse(0, 0.01, 0.42, 0.05, 0, 0, TAU); x.fill();
}

// ------------------------------------------------------------------ a shark from the side (head to +x, about 11 units long):
// the megalodon (dark, huge jaws) or the great white (lighter). o.jaw 0..1, o.mean: the angry eye
export function shark(x, o = {}) {
  const t = o.t || 0, lw = o.lw ?? 0.07, sw = Math.sin(t * 1.4) * (o.swim ?? 0.2), jaw = clamp(o.jaw || 0);
  const back = o.color || '#5a6672', belly = o.belly || '#e8ecee';
  const ty = (xx) => (xx < -2 ? sw * ((-2 - xx) / 3.5) ** 2 : 0);
  x.save(); x.translate(-4.2, ty(-4.2)); x.rotate(sw * 0.3);
  path(x, [[0.2, 0.3], [-0.8, 1.2, -1.6, 2.4], [-1.1, 1.0, -1.0, 0.0], [-1.2, -0.8, -1.45, -1.6], [-0.5, -0.7, 0.2, -0.25]]); x.fillStyle = back; x.fill(); out(x, lw); x.restore();
  path(x, [[0.9, 1.35], [0.1, 2.3, -0.3, 3.1], [-0.4, 2.1, -1.1, 1.25]]); x.fillStyle = back; x.fill(); out(x, lw);    // the dorsal fin
  const top = [[5.9, 0.0], [5.6, 0.8, 4.0, 1.25], [1.5, 1.6, -1.0, 1.35], [-3.0, 0.9 + ty(-3), -4.2, 0.3 + ty(-4.2)]];
  const bot = [[-4.2, -0.25 + ty(-4.2)], [-2.5, -0.8, -0.5, -1.1], [2.0, -1.45, 4.2, -1.0], [5.3, -0.6, 5.9, 0.0]];
  path(x, [...top, ...bot]); x.fillStyle = back; x.fill();
  x.save(); x.clip(); x.fillStyle = belly; x.beginPath(); x.moveTo(6.2, -0.05); x.bezierCurveTo(4.5, -0.2, 3.0, -0.35, 1.5, -0.3); x.bezierCurveTo(-0.5, -0.3, -2.5, -0.2, -4.5, -0.05); x.lineTo(-4.5, -2); x.lineTo(6.2, -2); x.fill();
  x.strokeStyle = 'rgba(20,24,30,0.45)'; x.lineWidth = lw * 0.8; for (let i = 0; i < 5; i++) { const gx = 2.6 + i * 0.22; x.beginPath(); x.moveTo(gx, 0.55); x.quadraticCurveTo(gx - 0.1, 0, gx, -0.55); x.stroke(); }
  x.restore(); path(x, [...top, ...bot]); out(x, lw);
  // the jaws: open, rows of big triangle teeth
  const mx = 3.9, my = -0.55;
  path(x, [[mx + 1.5, my + 0.35], [mx + 0.7, my + 0.2 + 0.1 * jaw], [mx - 0.2, my + 0.05], [mx + 0.6, my - 0.5 * jaw - 0.1], [mx + 1.45, my - 0.7 * jaw + 0.05]]); x.fillStyle = jaw > 0.05 ? '#5a1e26' : back; x.fill(); out(x, lw);
  if (jaw > 0.05) { x.fillStyle = '#fbfaf2'; for (let i = 0; i < 6; i++) { const u = i / 5, px = lerp(mx + 0.05, mx + 1.35, u), py = lerp(my + 0.08, my + 0.3, u);
      x.beginPath(); x.moveTo(px - 0.1, py); x.lineTo(px, py - 0.22 - 0.05 * jaw); x.lineTo(px + 0.1, py); x.fill(); out(x, lw * 0.4);
      const qy = lerp(my - 0.08, my - 0.62 * jaw, u); x.beginPath(); x.moveTo(px - 0.1, qy); x.lineTo(px, qy + 0.2 + 0.05 * jaw); x.lineTo(px + 0.1, qy); x.fill(); out(x, lw * 0.4); } }
  else { x.beginPath(); x.moveTo(mx - 0.2, my + 0.05); x.quadraticCurveTo(mx + 0.6, my - 0.05, mx + 1.4, my + 0.3); out(x, lw * 0.9); }
  // the eye (round and black, a mean brow over it)
  x.beginPath(); x.arc(4.65, 0.22, 0.13, 0, TAU); x.fillStyle = INK; x.fill(); x.beginPath(); x.arc(4.69, 0.26, 0.035, 0, TAU); x.fillStyle = '#fff'; x.fill();
  if (o.mean) { x.beginPath(); x.moveTo(4.4, 0.48); x.lineTo(4.95, 0.33); out(x, lw * 1.4); }
  // the pectoral fin
  path(x, [[2.4, -0.7], [1.5, -1.4, 0.6, -2.1], [1.4, -1.3, 1.2, -0.85]]); x.fillStyle = back; x.fill(); out(x, lw);
}
// a person for scale in the pictures (a little stick sailor), feet at (px, py), s px a metre
function stickman(x, px, py, s, { arms = 'down', t = 0, hat = null, color = '#f6efe2' } = {}) {
  x.save(); x.translate(px, py); x.scale(s, s); x.strokeStyle = INK; x.lineWidth = 0.1; x.lineCap = 'round';
  x.beginPath(); x.moveTo(-0.22, 0); x.lineTo(0, -0.85); x.lineTo(0.22, 0); x.moveTo(0, -0.85); x.lineTo(0, -1.45); x.stroke();
  x.beginPath(); if (arms === 'up') { x.moveTo(0, -1.3); x.lineTo(-0.45, -1.85 + 0.08 * Math.sin(t * 9)); x.moveTo(0, -1.3); x.lineTo(0.45, -1.85); }
  else if (arms === 'pull') { x.moveTo(0, -1.3); x.lineTo(0.55, -1.15); x.moveTo(0, -1.3); x.lineTo(0.5, -1.0); }
  else { x.moveTo(0, -1.3); x.lineTo(-0.3, -0.8); x.moveTo(0, -1.3); x.lineTo(0.3, -0.8); } x.stroke();
  x.beginPath(); x.arc(0, -1.68, 0.24, 0, TAU); x.fillStyle = color; x.fill(); x.stroke();
  if (hat) { x.fillStyle = hat; x.beginPath(); x.ellipse(0, -1.9, 0.32, 0.09, 0, 0, TAU); x.fill(); }
  x.restore();
}

// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1 through the shot)
const W0 = 1920, H0 = 1080;
function sky(x, top, bot, h = H0) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W0, h); }
function seaBand(x, y, c1, c2, t = 0, lines = 'rgba(255,255,255,0.25)') {
  const g = x.createLinearGradient(0, y, 0, H0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(0, y, W0, H0 - y);
  x.strokeStyle = lines; x.lineWidth = 3; for (let r = 0; r < 8; r++) { const yy = y + 18 + r * r * 9; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 30, yy + 5 * Math.sin(i * 0.9 + r * 2 + t * 0.8)); x.stroke(); }
}
function blueWater(x, t = 0, top = '#3ec6dc', bot = '#0a4e86') { // under the sea, bright: light rays from the top
  const g = x.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
  x.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(150 + i * 290, 0); x.lineTo(270 + i * 290, 0); x.lineTo(100 + i * 290 + 160 * Math.sin(t * 0.4 + i), H0); x.lineTo(20 + i * 290, H0); x.fill(); }
}
function paper(x, title, { font = 'Pirata', frame = true } = {}) { // an old book plate: parchment and a wooden frame
  if (frame) { x.lineWidth = 26; x.strokeStyle = '#6a4a2a'; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68); }
  if (title) ptext(x, title, W0 / 2, 112, 104, { font, color: '#3a2414', weight: 400 });
}
function parchment(x) { sky(x, '#eadcbc', '#f2e8d0'); x.strokeStyle = 'rgba(90,60,30,0.12)'; x.lineWidth = 2; for (let i = 0; i < 70; i++) { x.beginPath(); x.moveTo(0, 15 + i * 15); x.lineTo(W0, 8 + i * 15); x.stroke(); } }
const toothAt = (x, px, py, s, rot = 0, o = {}) => inPic(x, px, py, s, (c) => { c.rotate(rot); tooth(c, o); });
const sailShip = (x, px, py, s, { dir = 1, hull = '#5a3a22', sail = '#efe6d0', steam = false } = {}) => {
  x.save(); x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(-14, -3); x.lineTo(13, -3); x.lineTo(16, -5.5); x.lineTo(15, -3); x.quadraticCurveTo(12, 2.5, 8, 2.6); x.lineTo(-11, 2.6); x.quadraticCurveTo(-14, 1, -14.5, -4.5); x.lineTo(-13, -4.4); x.closePath();
  x.fillStyle = hull; x.fill(); x.lineWidth = 0.35; x.strokeStyle = INK; x.stroke(); x.fillStyle = '#c9a24a'; x.fillRect(-13.5, -1.2, 27, 0.5);
  if (steam) { x.fillStyle = '#2a2a2a'; x.fillRect(-1.2, -12, 2.4, 9); x.strokeRect(-1.2, -12, 2.4, 9); }
  for (const m of [-8, 0.5, 8.5]) { if (steam && m === 0.5) continue; x.beginPath(); x.moveTo(m, -3); x.lineTo(m, -26); x.lineWidth = 0.45; x.stroke();
    for (let k = 0; k < 3; k++) { const y0 = -24 + k * 6.6, w = 6 + k * 0.3; x.beginPath(); x.moveTo(m - w / 2, y0); x.lineTo(m + w / 2, y0); x.lineTo(m + w / 2 + 0.4, y0 + 5.6); x.lineTo(m - w / 2 - 0.4, y0 + 5.6); x.closePath(); x.fillStyle = sail; x.fill(); x.lineWidth = 0.25; x.stroke(); } }
  x.restore();
};

// the Caribbean: Mexico's coast, the Yucatan, Cuba; the Kestrel's dotted course
function map(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#7fd6ea', '#3fb2d2');
  x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0, 90 * i); x.lineTo(W0, 90 * i); x.moveTo(160 * i, 0); x.lineTo(160 * i, H0); x.stroke(); }
  const land = (pts) => { path(x, pts); x.fillStyle = '#9ccc6a'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); };
  land([[0, 0], [980, 0], [1000, 160], [880, 260], [700, 330], [560, 420], [520, 560], [640, 520], [760, 430], [880, 400], [1010, 420], [1060, 560], [980, 700], [860, 760], [700, 760], [520, 840], [420, 1080], [0, 1080]]);   // Mexico and the Yucatan
  land([[1150, 330], [1350, 300], [1600, 350], [1800, 420], [1700, 450], [1500, 420], [1300, 400], [1180, 380]]);   // Cuba
  land([[1640, 640], [1760, 610], [1860, 650], [1780, 680]]);
  ptext(x, 'MEXICO', 300, 300, 84, { color: '#3a5a1e', font: 'FellSC', weight: 400 }); ptext(x, 'CARIBBEAN SEA', 1400, 760, 78, { color: '#fff', font: 'FellSC', weight: 400, outline: '#1e6a8a' });
  x.save(); x.setLineDash([22, 18]); x.strokeStyle = '#c0392b'; x.lineWidth = 9; x.beginPath(); const P = (u) => [lerp(1880, 1150, u), 620 - 180 * Math.sin(u * 2.4)]; x.moveTo(...P(0)); for (let i = 1; i <= 60 * k; i++) x.lineTo(...P(i / 60)); x.stroke(); x.restore();
  const [sx, sy] = P(k); x.save(); x.translate(sx, sy); x.rotate(0.03 * Math.sin(t * 2)); sailShip(x, 0, 0, 2.2, { dir: -1 }); x.restore();
}
// tongue stones (old book): stones like tongues, a dragon and a snake with their tongues out
function stones(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'TONGUE STONES');
  for (let i = 0; i < 7; i++) toothAt(x, 360 + i * 200, 520 + 40 * Math.sin(i * 1.7), 150 + 20 * rnd(i), -0.3 + 0.6 * rnd(i + 2));
  // the dragon (left) and the snake (right) with their forked tongues, each pointing at a stone
  x.save(); x.translate(300, 860); x.scale(1.1, 1.1);
  path(x, [[60, -100], [40, -190], [100, -110]]); x.fillStyle = '#c8b070'; x.fill(); out(x, 5); path(x, [[110, -100], [120, -180], [150, -100]]); x.fill(); out(x, 5);
  path(x, [[-200, 60], [-120, -40, 20, -60], [90, -120, 160, -95], [210, -80, 215, -30], [170, -20], [210, -10], [180, 20, 120, 10], [60, 30, 0, 60], [-80, 100, -200, 60]]); x.fillStyle = '#7a9a4a'; x.fill(); out(x, 6);
  x.beginPath(); x.arc(140, -70, 16, 0, TAU); x.fillStyle = '#fff3a0'; x.fill(); out(x, 4); x.beginPath(); x.arc(144, -70, 7, 0, TAU); x.fillStyle = INK; x.fill();
  x.fillStyle = '#fff'; for (const tx of [150, 175, 195]) { x.beginPath(); x.moveTo(tx, -25); x.lineTo(tx + 8, -10); x.lineTo(tx + 16, -25); x.fill(); }
  x.beginPath(); x.moveTo(205, -18); x.lineTo(290, -40 + 6 * Math.sin(t * 6)); x.lineTo(310, -60); x.moveTo(290, -40 + 6 * Math.sin(t * 6)); x.lineTo(312, -28); x.strokeStyle = '#d04050'; x.lineWidth = 8; x.stroke(); x.restore();
  x.save(); x.translate(1580, 880); x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(-220 + u * 300, 40 * Math.sin(u * 9 + t)); } x.lineWidth = 46; x.strokeStyle = INK; x.stroke(); x.lineWidth = 36; x.strokeStyle = '#a8742a'; x.stroke();
  x.beginPath(); x.ellipse(95, 5, 40, 28, 0, 0, TAU); x.fillStyle = '#a8742a'; x.fill(); out(x, 6); x.beginPath(); x.arc(105, -5, 6, 0, TAU); x.fillStyle = INK; x.fill();
  x.beginPath(); x.moveTo(132, 10); x.lineTo(200, -10 + 6 * Math.sin(t * 7)); x.lineTo(218, -26); x.moveTo(200, -10 + 6 * Math.sin(t * 7)); x.lineTo(222, 0); x.strokeStyle = '#d04050'; x.lineWidth = 7; x.stroke(); x.restore();
  if (k > 0.3) ptext(x, '?', W0 / 2, 330, 140, { color: '#8a2a1a', font: 'Pirata', weight: 400 });
}
// lucky charms: a tongue stone in a silver mount on a chain; a goblet it is dipped into, against poison
function charm(x, o) {
  const t = o.t || 0; parchment(x); paper(x, 'LUCKY CHARMS');
  x.strokeStyle = '#a8a8a8'; x.lineWidth = 7; x.beginPath(); x.moveTo(620, 230); x.quadraticCurveTo(700, 380 + 10 * Math.sin(t), 760, 480); x.moveTo(900, 230); x.quadraticCurveTo(820, 380 + 10 * Math.sin(t), 760, 480); x.stroke();
  x.save(); x.translate(760, 480); x.rotate(0.06 * Math.sin(t * 1.3)); toothAt(x, 0, 40, 330, Math.PI); x.fillStyle = '#d8d8d8'; x.beginPath(); x.roundRect(-160, -10, 320, 52, 16); x.fill(); out(x, 6); x.restore();
  // the goblet and a green drop of poison
  x.save(); x.translate(1360, 860); path(x, [[-150, -380], [150, -380], [120, -200, 20, -150], [20, -40], [110, 0], [-110, 0], [-20, -40], [-20, -150], [-120, -200, -150, -380]]); x.fillStyle = '#d8b24a'; x.fill(); out(x, 7);
  x.fillStyle = '#8bd04a'; x.beginPath(); x.ellipse(0, -370, 140, 20, 0, 0, TAU); x.fill(); x.restore();
  ptext(x, '☠', 1360, 400, 120, { color: '#2a6a1a', font: 'serif', weight: 400 });
}
// 1666: Italian fishermen bring in a giant shark; Steno with its head on the table, a tooth beside a tongue stone
function steno(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), cmp = clamp(o.cmp || 0); parchment(x); paper(x, '1666');
  // the table and the shark's head (Steno's own drawing: the open jaws full of teeth)
  x.fillStyle = '#8a5a32'; x.fillRect(220, 760, 1000, 40); x.fillRect(260, 800, 30, 200); x.fillRect(1150, 800, 30, 200); x.lineWidth = 5; x.strokeStyle = INK; x.strokeRect(220, 760, 1000, 40);
  x.save(); x.beginPath(); x.rect(500, 300, 800, 460); x.clip(); inPic(x, 380, 650, 95, (c) => shark(c, { jaw: 0.85, swim: 0, color: '#6a7884', lw: 0.06 })); x.restore();
  x.strokeStyle = '#8a3a3a'; x.lineWidth = 8; x.beginPath(); x.moveTo(500, 560); x.quadraticCurveTo(520, 660, 500, 760); x.stroke();
  // Steno: black robe, white collar, a magnifying glass
  x.save(); x.translate(1450, 820); x.fillStyle = '#1e1a22'; path(x, [[-90, 0], [-70, -330], [70, -330], [90, 0]]); x.fill(); out(x, 5);
  x.fillStyle = '#fff'; x.fillRect(-55, -345, 110, 22); x.beginPath(); x.arc(0, -400, 58, 0, TAU); x.fillStyle = '#f2d2b0'; x.fill(); out(x, 5);
  x.fillStyle = '#3a2a1a'; x.beginPath(); x.arc(0, -420, 60, Math.PI, TAU); x.fill(); x.beginPath(); x.arc(14, -402, 6, 0, TAU); x.fillStyle = INK; x.fill();
  x.strokeStyle = INK; x.lineWidth = 12; x.beginPath(); x.moveTo(-60, -280); x.lineTo(-170 - 40 * cmp, -330); x.stroke(); x.beginPath(); x.arc(-200 - 40 * cmp, -350, 45, 0, TAU); x.fillStyle = 'rgba(200,230,255,0.5)'; x.fill(); x.lineWidth = 8; x.stroke(); x.restore();
  ptext(x, 'NICOLAS STENO', 1450, 960, 64, { color: '#3a2414', font: 'FellSC', weight: 400 });
  if (cmp > 0) { x.globalAlpha = cmp; toothAt(x, 700, 440, 190, 0, { old: 0 }); toothAt(x, 1040, 440, 190, 0); ptext(x, '=', 870, 340, 160, { color: '#8a2a1a', font: 'Anton', weight: 400 }); ptext(x, 'SHARK', 700, 480, 50, { color: '#3a2414', font: 'FellSC', weight: 400 }); ptext(x, 'STONE', 1040, 480, 50, { color: '#3a2414', font: 'FellSC', weight: 400 }); x.globalAlpha = 1; }
}
// MEGALODON = BIG TOOTH: the tooth on a hand, a great white's tooth beside it
function bigTooth(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#ffd56a', '#ffb44a');
  // an open hand (palm up), the tooth lying across it
  x.save(); x.translate(820, 760); x.fillStyle = '#f2c8a0';
  for (const [fx, fl, a] of [[-150, 230, -0.12], [-50, 270, -0.03], [50, 265, 0.04], [145, 220, 0.13]]) { x.save(); x.translate(fx, -120); x.rotate(a); x.beginPath(); x.roundRect(-44, -fl, 88, fl + 40, 44); x.fill(); out(x, 8); x.restore(); }
  x.save(); x.translate(-220, 40); x.rotate(-0.9); x.beginPath(); x.roundRect(-48, -200, 96, 230, 48); x.fill(); out(x, 8); x.restore();
  x.beginPath(); x.roundRect(-210, -150, 420, 500, 120); x.fill(); out(x, 8); x.restore();
  toothAt(x, 820, 900, 380 * (0.92 + 0.08 * E2(k)), 0.04 * Math.sin(t));
  toothAt(x, 1480, 780, 110, 0, { old: 0 }); lab(x, 'GREAT WHITE', 1480, 840, 58); lab(x, 'MEGALODON', 820, 170, 96);
  if (k > 0.35) lab(x, '= "BIG TOOTH"', 1340, 380, 90);
}
// the size: a bus, a great white, megalodon (o.n: how many shown, 1..3)
function size(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), n = o.n ?? 3; blueWater(x, t, '#56cfe4', '#0d5c92');
  const bus = (px, py, L) => { x.save(); x.translate(px, py); x.fillStyle = '#ffc928'; x.beginPath(); x.roundRect(0, -170, L, 150, 18); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    x.fillStyle = '#bfe6f6'; for (let i = 0; i < 7; i++) { x.beginPath(); x.roundRect(30 + i * (L - 60) / 7, -150, (L - 60) / 7 - 16, 55, 8); x.fill(); x.stroke(); }
    for (const wx of [L * 0.18, L * 0.82]) { x.beginPath(); x.arc(wx, -20, 36, 0, TAU); x.fillStyle = '#2a2622'; x.fill(); x.stroke(); } x.restore(); };
  // 12 m bus, 5 m great white, 15+ m megalodon: 110 px a metre
  const s = 105; bus(170, 1000, 12 * s); lab(x, 'BUS', 170 + 6 * s, 790, 60);
  if (n >= 2) { inPic(x, 240 + 2.6 * s, 640, s * 0.45, (c) => shark(c, { t, color: '#7d8a94' })); lab(x, 'GREAT WHITE', 270 + 2.6 * s, 520, 60); }
  if (n >= 3) { const a = E2(k * 1.6); x.save(); x.translate(lerp(900, 0, a), 0); inPic(x, 140 + 8.2 * s, 330, s * 1.4, (c) => shark(c, { t, color: '#4a5560', jaw: 0.3, mean: true })); x.restore();
    if (k > 0.6) lab(x, 'MEGALODON', 420, 110, 92); }
}
// sharks are older than trees: a timeline, the first sharks, then trees, then dinosaurs, then today
function ancient(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfeaf6', '#e8f8fb');
  const y = 760, X = (mya) => lerp(1780, 140, mya / 450);
  x.lineWidth = 14; x.strokeStyle = INK; x.beginPath(); x.moveTo(X(450), y); x.lineTo(X(0), y); x.stroke();
  x.beginPath(); x.moveTo(X(0) + 40, y); x.lineTo(X(0), y - 25); x.lineTo(X(0), y + 25); x.closePath(); x.fillStyle = INK; x.fill();
  const mark = (mya, label, f, d, ly = 80, lx = 0) => { if (k < d) return; const a = clamp((k - d) * 5), px = X(mya); x.globalAlpha = a; x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.moveTo(px, y - 20); x.lineTo(px, y + 20); x.stroke(); ptext(x, label, px + lx, y + ly, 54, { color: INK }); f(px); x.globalAlpha = 1; };
  mark(420, 'FIRST SHARKS', (px) => inPic(x, px + 30, y + 220, 26, (c) => shark(c, { t, color: '#6a7884' })), 0, 90, 40);
  mark(385, 'FIRST TREES', (px) => { x.fillStyle = '#7a5232'; x.fillRect(px - 16, y - 240, 32, 230); x.beginPath(); x.arc(px, y - 300, 110, 0, TAU); x.fillStyle = '#5aa04a'; x.fill(); out(x, 6); }, 0.3, -470, 0);
  mark(230, 'DINOSAURS', (px) => { x.save(); x.translate(px, y - 30); x.fillStyle = '#7aa850'; path(x, [[-120, 0], [-150, -60], [-60, -120], [40, -130], [110, -250], [170, -250], [150, -200], [120, -120], [100, 0]]); x.fill(); out(x, 6); x.beginPath(); x.arc(150, -232, 8, 0, TAU); x.fillStyle = INK; x.fill(); x.restore(); }, 0.55);
  if (k > 0.2) lab(x, '400 MILLION YEARS', X(420) + 120, 200, 76);
  mark(0, 'TODAY', () => {}, 0.7);
}
// cartilage: a shark's skeleton made of bendy cartilage; your nose and ears are made of it too
function cartilage(x, o) {
  const t = o.t || 0, mode = o.mode || 'shark'; blueWater(x, t, '#4ec2da', '#0a4a80');
  x.save(); x.globalAlpha = 0.35; inPic(x, 820, 520, 95, (c) => shark(c, { t, swim: 0.1, color: '#5f6d7a' })); x.restore();
  // the skeleton: a bendy spine and a jaw, in pale blue (cartilage, not white bone)
  x.strokeStyle = '#b8e4f2'; x.lineWidth = 26; x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(lerp(1220, 420, u), 500 + 30 * Math.sin(u * 3 + t)); } x.stroke();
  x.strokeStyle = '#8acde4'; x.lineWidth = 10; for (let i = 0; i < 18; i++) { const px = lerp(1180, 460, i / 18); x.beginPath(); x.moveTo(px, 440 + 30 * Math.sin(i / 18 * 3 + t)); x.lineTo(px - 10, 560 + 30 * Math.sin(i / 18 * 3 + t)); x.stroke(); }
  x.lineWidth = 22; x.strokeStyle = '#b8e4f2'; x.beginPath(); x.arc(1270, 560, 90, 0.3, 2.2); x.stroke(); lab(x, 'CARTILAGE, NOT BONE', 960, 170, 84);
  if (mode === 'nose') { x.save(); x.translate(1520, 760); x.beginPath(); x.arc(0, 0, 200, 0, TAU); x.fillStyle = '#f6efe2'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.clip();
    x.fillStyle = '#f2c8a0'; x.beginPath(); x.arc(0, 40, 170, 0, TAU); x.fill(); out(x, 6);
    x.beginPath(); x.moveTo(-10, -40); x.quadraticCurveTo(50, 60, 0, 80); out(x, 8); x.beginPath(); x.ellipse(165, 40, 40, 70, 0, 0, TAU); x.fillStyle = '#f0b890'; x.fill(); out(x, 6);
    x.strokeStyle = '#7ac4e0'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(35, 50, 5, 70); x.stroke(); x.beginPath(); x.ellipse(165, 40, 22, 50, 0, 0, TAU); x.stroke(); x.restore(); lab(x, 'YOUR NOSE AND EARS TOO', 1520, 1010, 60); }
}
// teeth for life: a jaw with rows of teeth behind the front row, moving forward; then teeth all over the world
function teethRows(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#ffe6a8', '#ffcf7a');
  // a cut through the jaw: the gum, the front row standing up on top, the new rows folded down inside, moving up
  x.save(); x.translate(960, 620); x.fillStyle = '#d88a8a'; x.beginPath(); x.roundRect(-640, -40, 1280, 340, 60); x.fill(); out(x, 8);
  const sh = (t * 0.3) % 1;
  for (let r = 0; r < 4; r++) { const u = r - sh * (r ? 1 : 0), up = clamp(1 - u), rot = -lerp(0, 0.55, clamp(u)), py = lerp(-40, 220, clamp(u / 3)), sc = lerp(150, 90, clamp(u / 3));
    for (let i = 0; i < 7; i++) { const px = -540 + i * 180 + r * 30; x.save(); x.translate(px, py); x.rotate(rot); x.scale(sc, -sc); x.globalAlpha = r === 0 ? 1 : 0.95; tooth(x, { old: 0, lw: 0.03 }); x.restore(); } }
  x.strokeStyle = '#fff'; x.lineWidth = 10; x.beginPath(); x.moveTo(700, 240); x.lineTo(700, 20); x.stroke(); x.beginPath(); x.moveTo(670, 50); x.lineTo(700, 10); x.lineTo(730, 50); x.stroke();
  x.restore(); x.globalAlpha = 1; lab(x, 'NEW TEETH GROW IN BEHIND', 960, 140, 84); if (k > 0.4) lab(x, 'THOUSANDS IN ONE LIFE', 960, 1010, 84);
}
// megalodon teeth turn up all over the world
function world(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#64c6e6', '#3aa6d0');
  const land = (pts) => { path(x, pts); x.fillStyle = '#a8d070'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); };
  land([[150, 200], [520, 150], [640, 320], [520, 480], [600, 560], [700, 820], [620, 980], [520, 700], [380, 520], [250, 420]]);   // the Americas
  land([[860, 200], [1120, 160], [1180, 330], [1080, 380], [1160, 560], [1080, 820], [960, 640], [880, 420]]);                        // Europe and Africa
  land([[1180, 180], [1720, 170], [1800, 380], [1600, 520], [1400, 450], [1250, 380]]); land([[1520, 700], [1760, 680], [1780, 840], [1560, 860]]);
  const pins = [[420, 330], [560, 640], [980, 300], [1050, 560], [1460, 380], [1650, 760], [300, 260], [640, 880], [1300, 300], [880, 470]];
  pins.forEach(([px, py], i) => { const a = clamp(k * 12 - i); if (a <= 0) return; toothAt(x, px, py + 40 * (1 - a), 70, 0.1 * Math.sin(i)); });
  lab(x, 'MEGALODON TEETH, ALL OVER THE WORLD', 960, 1010, 72);
}
// the bite: bars, great white < lion < T-rex < megalodon
function bite(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#2a3a6a', '#4a2a5a');
  const rows = [['GREAT WHITE', 0.12], ['LION', 0.03], ['T-REX', 0.35], ['MEGALODON', 1.0]];
  rows.forEach(([name, v], i) => { const y = 260 + i * 190, a = E2(clamp(k * 4 - i * 0.7)), w = 1280 * v * a;
    ptext(x, name, 520, y, 70, { color: '#fff', align: 'right', outline: INK });
    x.fillStyle = i === 3 ? '#ff5a3a' : '#ffd23a'; x.beginPath(); x.roundRect(560, y - 50, Math.max(8, w), 100, 18); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
    if (i === 3 && a > 0.95) toothAt(x, 560 + w - 70, y + 45, 90, 0.2 * Math.sin(t * 6)); });
  lab(x, 'THE STRONGEST BITE', 960, 100, 90);
}
// it hunted whales: an old whale's bones with deep bite marks
function bones(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#e6d6b0', '#c8b088');
  x.fillStyle = '#b89a6a'; x.fillRect(0, 760, W0, 320);
  // the whale (as the megalodon chases it) fades to its bones
  if (k < 0.45) { const a = 1 - clamp((k - 0.25) * 5); x.save(); x.globalAlpha = a; blueWater(x, t); inPic(x, lerp(1300, 1120, k), 500, 60, (c) => { c.scale(-1, 1); whaleBody(c); }); inPic(x, lerp(300, 620, k), 540, 55, (c) => shark(c, { t, jaw: 0.8, color: '#4a5560', mean: true })); x.restore(); return; }
  // a big rib and two vertebrae, with tooth gashes (deep V cuts, the serrations scraped in)
  x.save(); x.translate(960, 700); x.lineCap = 'round';
  x.strokeStyle = INK; x.lineWidth = 92; x.beginPath(); x.arc(0, 600, 820, -2.2, -0.95); x.stroke(); x.strokeStyle = '#efe4c8'; x.lineWidth = 78; x.stroke();
  for (const [vx, vy] of [[-520, 120], [520, 140]]) { x.beginPath(); x.roundRect(vx - 110, vy - 80, 220, 160, 40); x.fillStyle = '#efe4c8'; x.fill(); out(x, 7); }
  x.strokeStyle = '#6a3a20'; x.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = -1.95 + i * 0.16, px = Math.cos(a) * 820, py = 600 + Math.sin(a) * 820; x.beginPath(); x.moveTo(px - 18, py - 36); x.lineTo(px + 4, py + 30); x.stroke(); }
  x.restore(); lab(x, 'MEGALODON BITE MARKS', 960, 160, 90);
}
function whaleBody(c) { // a simple whale for the bite picture (head to +x)
  path(c, [[6, 0.6], [6.4, 0, 5.8, -1.2], [2, -1.6], [-2, -1.2, -5, -0.3], [-6.5, 0.8], [-6.0, 0.0], [-6.6, -0.9], [-5, -0.1], [-3, 1.1, 0, 1.6], [4, 1.6, 6, 0.6]]); c.fillStyle = '#5a6a7a'; c.fill(); c.lineWidth = 0.08; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.arc(4.4, 0.1, 0.15, 0, TAU); c.fillStyle = INK; c.fill();
}
// 1918, Australia: lobster fishermen and a giant ghostly white shark taking their traps; then the boats tied up at home
function ghost(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x);
  if (o.home) { seaBand(x, 640, '#8a7a5e', '#4a3e2c', t, 'rgba(40,30,20,0.35)'); x.fillStyle = '#a08860'; x.fillRect(0, 600, 760, 60); x.strokeStyle = INK; x.lineWidth = 5; x.strokeRect(0, 600, 760, 60);
    for (let i = 0; i < 3; i++) { const bx = 900 + i * 300; x.fillStyle = '#6a4a2a'; path(x, [[bx - 110, 660], [bx + 110, 660], [bx + 80, 710], [bx - 80, 710]]); x.fill(); out(x, 5); x.beginPath(); x.moveTo(bx - 110, 660); x.lineTo(760, 630); x.lineWidth = 3; x.stroke(); }
    for (let i = 0; i < 4; i++) stickman(x, 160 + i * 140, 600, 70, { color: '#f6efe2', hat: '#5a4030' });
    ptext(x, 'NOT GOING BACK OUT!', 400, 330, 90, { color: '#8a2a1a', font: 'Pirata', weight: 400 }); paper(x, '1918, AUSTRALIA', { font: 'Pirata' }); return; }
  seaBand(x, 520, '#7a8a8a', '#3a4a4a', t, 'rgba(40,30,20,0.3)');
  // the giant pale shape under the boat, a trap on its rope going down with it
  x.save(); x.globalAlpha = 0.85; inPic(x, lerp(1400, 1000, k), 780, 70, (c) => shark(c, { t, color: '#e8ece6', belly: '#ffffff', swim: 0.3 }), -1); x.restore();
  x.fillStyle = 'rgba(122,138,138,0.35)'; x.fillRect(0, 560, W0, 520);
  x.strokeStyle = '#c8a870'; x.lineWidth = 6; x.beginPath(); x.moveTo(820, 520); x.quadraticCurveTo(880, 650, lerp(1000, 760, k), 760 + 80 * k); x.stroke();
  x.save(); x.translate(lerp(1000, 760, k), 760 + 80 * k); x.rotate(0.3 * k); x.strokeStyle = '#6a4a2a'; x.lineWidth = 6; x.strokeRect(-50, -30, 100, 60); x.beginPath(); for (let i = -40; i <= 40; i += 20) { x.moveTo(i, -30); x.lineTo(i, 30); } x.stroke(); x.restore();
  x.fillStyle = '#6a4a2a'; path(x, [[640, 520], [900, 520], [860, 580], [680, 580]]); x.fill(); out(x, 5);
  stickman(x, 700, 520, 70, { arms: 'up', t, hat: '#5a4030' }); stickman(x, 800, 520, 70, { arms: 'pull', hat: '#5a4030' });
  paper(x, '1918, AUSTRALIA', { font: 'Pirata' });
}
// 1875: the Challenger dredges up megalodon teeth from the deep Pacific floor
function challenger(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x);
  sky(x, '#dfe6e6', '#eae6da', 300); const g = x.createLinearGradient(0, 300, 0, H0); g.addColorStop(0, '#4a7a90'); g.addColorStop(1, '#0a1a2a'); x.fillStyle = g; x.fillRect(0, 300, W0, H0 - 300);
  sailShip(x, 560, 310, 4.6, { dir: 1, steam: true, hull: '#2a2622' });
  x.fillStyle = '#3a3228'; x.beginPath(); x.moveTo(0, 1000); for (let i = 0; i <= 20; i++) x.lineTo(i * 96, 990 + 12 * Math.sin(i * 1.7)); x.lineTo(W0, H0); x.lineTo(0, H0); x.fill();
  const dy = lerp(980, 420, E2(clamp(k * 1.3 - 0.2)));
  x.strokeStyle = '#c8b890'; x.lineWidth = 4; x.beginPath(); x.moveTo(640, 300); x.lineTo(1100, dy - 40); x.stroke();
  x.save(); x.translate(1100, dy); x.fillStyle = 'rgba(200,190,160,0.55)'; x.beginPath(); x.moveTo(-150, -80); x.lineTo(150, -80); x.lineTo(90, 110); x.lineTo(-90, 110); x.closePath(); x.fill(); x.strokeStyle = INK; x.lineWidth = 6; x.stroke();
  x.strokeStyle = 'rgba(30,30,30,0.4)'; x.lineWidth = 2; for (let i = -140; i <= 140; i += 28) { x.beginPath(); x.moveTo(i, -80); x.lineTo(i * 0.6, 110); x.stroke(); }
  for (let i = 0; i < 3; i++) toothAt(x, -70 + i * 70, 90, 90, 0.4 * (i - 1)); x.restore();
  ptext(x, '1875', 1600, 150, 110, { color: '#3a2414', font: 'Pirata', weight: 400 }); ptext(x, 'HMS CHALLENGER', 560, 380, 58, { color: '#fff', font: 'FellSC', weight: 400, outline: INK });
  ptext(x, 'PACIFIC OCEAN FLOOR', 1500, 1040, 58, { color: '#e8dcbc', font: 'FellSC', weight: 400 });
}
// plankton: a drop of seawater, magnified: tiny shrimp, fish eggs; a grain of rice for size
function plankton(x, o) {
  const t = o.t || 0; blueWater(x, t, '#4ad0e0', '#127aa8');
  x.save(); x.beginPath(); x.arc(960, 560, 420, 0, TAU); x.fillStyle = 'rgba(220,250,255,0.35)'; x.fill(); x.lineWidth = 14; x.strokeStyle = '#fff'; x.stroke(); x.clip();
  for (let i = 0; i < 16; i++) { const px = 620 + rnd(i) * 680 + 20 * Math.sin(t + i), py = 240 + rnd(i + 3) * 640 + 15 * Math.cos(t * 0.8 + i);
    if (i % 3 === 0) { x.beginPath(); x.arc(px, py, 16, 0, TAU); x.fillStyle = '#ffd86a'; x.fill(); out(x, 3); x.beginPath(); x.arc(px + 4, py - 3, 5, 0, TAU); x.fillStyle = INK; x.fill(); }
    else { x.save(); x.translate(px, py); x.rotate(rnd(i + 9) * TAU); x.beginPath(); x.ellipse(0, 0, 34, 12, 0, 0, TAU); x.fillStyle = '#ff9a8a'; x.fill(); out(x, 3);
      x.strokeStyle = INK; x.lineWidth = 2; for (let j = 0; j < 5; j++) { x.beginPath(); x.moveTo(-14 + j * 8, 8); x.lineTo(-18 + j * 8, 22 + 4 * Math.sin(t * 9 + j)); x.stroke(); } x.beginPath(); x.moveTo(34, -3); x.lineTo(70, -20); x.moveTo(34, 0); x.lineTo(68, 8); x.stroke(); x.restore(); } }
  x.restore(); x.save(); x.translate(1520, 860); x.rotate(-0.4); x.beginPath(); x.ellipse(0, 0, 60, 22, 0, 0, TAU); x.fillStyle = '#fbf8ee'; x.fill(); out(x, 5); x.restore();
  lab(x, 'A GRAIN OF RICE', 1520, 960, 56); lab(x, 'PLANKTON', 960, 90, 100);
}
// 18 m whale shark vs megalodon (and a whale-shark is gentle)
function compare(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); blueWater(x, t, '#56cfe4', '#0d5c92');
  inPic(x, 960, 330, 110, (c) => shark(c, { t, color: '#4a5560', jaw: 0.2, mean: true })); lab(x, 'MEGALODON', 960, 120, 76);
  inPic(x, 960, 800, 112, (c) => whaleShark(c, { t })); lab(x, 'WHALE SHARK, UP TO 18 METRES', 960, 1010, 76);
}
// the strainer: the mouth wide open, water in, the food caught on the filter, the water out of the gills
function strainer(x, o) {
  const t = o.t || 0; blueWater(x, t);
  inPic(x, 820, 640, 150, (c) => whaleShark(c, { t, gape: 1, swim: 0.1 }));
  x.strokeStyle = '#fff'; x.lineWidth = 10; x.setLineDash([26, 20]); x.lineDashOffset = -t * 60;
  for (const dy of [-40, 20, 80]) { x.beginPath(); x.moveTo(1900, 640 + dy); x.lineTo(1720, 650 + dy * 0.3); x.stroke(); }
  for (const dy of [-50, 0, 50]) { x.beginPath(); x.moveTo(1380, 600 + dy); x.lineTo(1440, 820 + dy); x.stroke(); }
  x.setLineDash([]); x.fillStyle = 'rgba(255,240,200,0.9)'; for (let i = 0; i < 30; i++) { const u = (t * 0.5 + rnd(i)) % 1; x.beginPath(); x.arc(lerp(1900, 1700, u), 600 + rnd(i + 2) * 120, 6, 0, TAU); x.fill(); }
  lab(x, 'WATER IN', 1720, 470, 64); lab(x, 'WATER OUT', 1430, 990, 64); lab(x, 'FOOD STAYS IN', 960, 140, 90);
}
// 3,000 tiny teeth (they do not chew with them)
function tinyTeeth(x, o) {
  const t = o.t || 0; blueWater(x, t, '#3ab6d6', '#0a3e70');
  inPic(x, 760, 540, 470, (c) => { c.translate(0, -1.3); wsFront(c, { t, gape: 0.9 }); });
  x.save(); x.translate(1420, 520); x.beginPath(); x.arc(0, 0, 300, 0, TAU); x.fillStyle = '#7a4a52'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke(); x.clip();
  for (let r = 0; r < 14; r++) for (let i = 0; i < 26; i++) { const px = -300 + i * 24 + (r % 2) * 12, py = -280 + r * 42; x.beginPath(); x.moveTo(px - 7, py); x.lineTo(px, py - 14); x.lineTo(px + 7, py); x.fillStyle = '#fbf6e8'; x.fill(); }
  x.restore(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(980, 520); x.lineTo(1130, 520); x.stroke();
  lab(x, '3,000 TINY TEETH', 1420, 900, 84);
}
// 2020: teeth on its eyeballs (a close-up of the eye, covered in tiny tooth-shaped scales)
function eyeTeeth(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); blueWater(x, t, '#3ab6d6', '#0a3e70');
  inPic(x, 260, 640, 150, (c) => whaleShark(c, { t, swim: 0.05 }));
  const ex = 260 + 5.15 * 150, ey = 640 - 0.12 * 150;
  x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(ex, ey, 34, 0, TAU); x.moveTo(ex + 26, ey - 22); x.lineTo(1340, 470); x.stroke();
  x.save(); x.translate(1560, 380); const R = 260 * E2(clamp(k * 3)); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fillStyle = '#e8eef0'; x.fill(); x.lineWidth = 12; x.strokeStyle = '#fff'; x.stroke(); x.clip();
  x.beginPath(); x.arc(30, 0, 130, 0, TAU); x.fillStyle = '#1a1a20'; x.fill();
  for (let r = 0; r < 12; r++) for (let i = 0; i < 12; i++) { const px = -260 + i * 46 + (r % 2) * 23, py = -260 + r * 46; x.save(); x.translate(px, py); x.beginPath(); x.moveTo(-14, 10); x.lineTo(0, -16); x.lineTo(14, 10); x.closePath(); x.fillStyle = 'rgba(255,252,240,0.85)'; x.fill(); x.lineWidth = 2; x.strokeStyle = 'rgba(30,30,40,0.6)'; x.stroke(); x.restore(); }
  x.restore(); lab(x, 'TEETH ON ITS EYES', 1560, 740, 84); ptext(x, '2020', 200, 120, 100, { color: '#fff', font: 'Anton', weight: 400, outline: INK });
}
// spots like a fingerprint: the spots behind the gills joined up like the stars of a constellation
function stars(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); x.fillStyle = '#0a1430'; x.fillRect(0, 0, W0, H0);
  x.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { x.globalAlpha = 0.3 + 0.7 * rnd(i + 5) * (0.7 + 0.3 * Math.sin(t * 2 + i)); x.beginPath(); x.arc(rnd(i) * W0, rnd(i + 2) * H0, 1 + 2 * rnd(i + 9), 0, TAU); x.fill(); } x.globalAlpha = 1;
  const a = E2(clamp(k * 2)), S = 150, cx = 900, cy = 600;
  x.save(); x.globalAlpha = 1 - 0.3 * a; inPic(x, cx, cy, S, (c) => whaleShark(c, { t, swim: 0.05 })); x.restore();
  // the pattern: the spots just behind the gills, joined up like a constellation
  const P = [[2.2, 0.55], [2.6, 0.9], [3.05, 0.6], [2.75, 0.2], [3.35, 0.95], [3.4, 0.25], [2.4, -0.1]].map(([u, v]) => [cx + u * S, cy - v * S]);
  x.strokeStyle = `rgba(120,220,255,${a})`; x.lineWidth = 7; x.beginPath(); for (const p of P) x.lineTo(...p); x.stroke();
  for (const [px, py] of P) { x.beginPath(); x.arc(px, py, 15, 0, TAU); x.fillStyle = `rgba(255,255,200,${a})`; x.fill(); }
  lab(x, 'EVERY PATTERN IS DIFFERENT', 960, 120, 84); if (k > 0.55) lab(x, 'FOUND WITH A STAR-FINDING PROGRAM', 960, 980, 68);
}
// 2009, off Mexico: more than 400 whale sharks feeding together (from the air)
function mexico(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); const g = x.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#2ab6c8'); g.addColorStop(1, '#1890b0'); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
  const n = Math.round(lerp(40, 140, E2(k)));
  for (let i = 0; i < n; i++) { const px = rnd(i) * 2100 - 90, py = rnd(i + 7) * 1180 - 50, a = rnd(i + 3) * TAU, s = 9 + 5 * rnd(i + 1); inPic(x, px + 10 * Math.sin(t * 0.3 + i), py, s, (c) => { c.rotate(a); wsTop(c, { t, ph: i, depth: 0.2 + 0.6 * rnd(i + 4) }); }); }
  x.save(); x.translate(980, 520); x.rotate(-0.3); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 60, 22, 0, 0, TAU); x.fill(); out(x, 4); x.restore();
  ptext(x, '2009', 220, 120, 110, { color: '#fff', font: 'Anton', weight: 400, outline: INK }); lab(x, 'MORE THAN 400 WHALE SHARKS', 960, 980, 84);
}
// gone: the megalodon fading away, 3.5 million years ago
function gone(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); blueWater(x, t, '#2a7aa8', '#06223e');
  x.save(); x.globalAlpha = 1 - 0.85 * E2(k); inPic(x, 960, 560, 120, (c) => shark(c, { t, color: '#4a5560', mean: true })); x.restore();
  lab(x, 'GONE', 960, 160, 130); lab(x, '3.5 MILLION YEARS AGO', 960, 960, 84);
}
// why it went: the sea got colder; the whales moved to cold water; the great white took its food (o.n: 1..3 shown)
function causes(x, o) {
  const t = o.t || 0, n = o.n ?? 3; sky(x, '#dff4fa', '#bfe6f2');
  const panel = (i, title, f) => { if (i >= n) return; const px = 60 + i * 610; x.save(); x.beginPath(); x.roundRect(px, 200, 580, 640, 30); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.clip(); f(px + 290, 520); x.restore(); lab(x, title, px + 290, 920, 60); };
  panel(0, 'COLDER SEAS', (cx, cy) => { const g = x.createLinearGradient(0, 200, 0, 840); g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#5a9ad8'); x.fillStyle = g; x.fillRect(cx - 300, 200, 600, 640);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(cx - 40, cy - 220, 80, 380, 40); x.fill(); out(x, 6); x.beginPath(); x.arc(cx, cy + 190, 70, 0, TAU); x.fillStyle = '#e83a3a'; x.fill(); out(x, 6);
    const lv = 0.5 + 0.35 * Math.cos(t * 0.8); x.fillStyle = '#e83a3a'; x.fillRect(cx - 18, cy + 150 - 340 * lv, 36, 340 * lv); x.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(cx - 200 + rnd(i) * 400, 220 + ((t * 40 + rnd(i + 2) * 600) % 620), 8, 0, TAU); x.fill(); } });
  panel(1, 'WHALES MOVED AWAY', (cx, cy) => { x.fillStyle = '#7ad0e8'; x.fillRect(cx - 300, 200, 600, 640); x.fillStyle = '#e8f6fb'; x.fillRect(cx - 300, 200, 600, 170);
    inPic(x, cx - 20 + 60 * Math.sin(t * 0.5), cy - 70, 26, (c) => { c.rotate(0.5); whaleBody(c); }); x.strokeStyle = INK; x.lineWidth = 10; x.beginPath(); x.moveTo(cx + 120, cy + 190); x.lineTo(cx + 120, cy - 100); x.stroke(); x.beginPath(); x.moveTo(cx + 90, cy - 80); x.lineTo(cx + 120, cy - 130); x.lineTo(cx + 150, cy - 80); x.stroke();
    inPic(x, cx - 60, cy + 210, 17, (c) => shark(c, { t, color: '#4a5560' })); });
  panel(2, 'THE GREAT WHITE', (cx, cy) => { x.fillStyle = '#4ec2da'; x.fillRect(cx - 300, 200, 600, 640);
    inPic(x, cx, cy - 60, 40, (c) => shark(c, { t, color: '#8a98a2', jaw: 0.3 })); inPic(x, cx + 60, cy + 170, 12, (c) => { c.scale(-1, 1); fishy(c); }); });
}
function fishy(c) { path(c, [[3, 0], [1, 1.2, -2, 0.6], [-3.4, 1.2], [-3.4, -1.2], [-2, -0.6, 1, -1.2]]); c.fillStyle = '#f0a040'; c.fill(); c.lineWidth = 0.15; c.strokeStyle = INK; c.stroke(); }
// a shark that big could not hide: every tooth ever found is a fossil (grey stone teeth on a beach; no white fresh one)
function fossils(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#8ed6f8', '#dcf2fb', 420); seaBand(x, 400, '#3cb4d2', '#1e86b2', t);
  x.fillStyle = '#f0d9a0'; x.beginPath(); x.moveTo(0, 620); for (let i = 0; i <= 24; i++) x.lineTo(i * 80, 600 + 14 * Math.sin(i + t * 0.6)); x.lineTo(W0, H0); x.lineTo(0, H0); x.fill();
  for (let i = 0; i < 9; i++) toothAt(x, 150 + i * 205, 840 + 90 * rnd(i), 130 + 50 * rnd(i + 3), rnd(i + 5) - 0.5);
  if (k > 0.3) lab(x, 'EVERY ONE IS A FOSSIL', 960, 200, 96); if (k > 0.6) lab(x, 'NOT ONE FRESH TOOTH', 960, 320, 72);
}
// the twist: megalodon was gone before there were any people (a timeline, million years ago)
function people(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#ffe6a8', '#ffd07a');
  const y = 640, X = (mya) => lerp(1780, 160, mya / 5);
  x.lineWidth = 14; x.strokeStyle = INK; x.beginPath(); x.moveTo(X(5), y); x.lineTo(X(0), y); x.stroke();
  for (let m = 0; m <= 5; m++) { x.lineWidth = 6; x.beginPath(); x.moveTo(X(m), y - 18); x.lineTo(X(m), y + 18); x.stroke(); ptext(x, m ? `${m} MILLION` : 'TODAY', X(m), y + 70, 44, { color: INK }); }
  // megalodon's bar ends at 3.5; the first people start about 2.8 million years ago (the first stone tools, later)
  x.fillStyle = '#4a5560'; x.beginPath(); x.roundRect(X(5), y - 220, X(3.5) - X(5), 90, 20); x.fill(); x.lineWidth = 6; x.stroke();
  inPic(x, (X(5) + X(3.5)) / 2, y - 270, 22, (c) => shark(c, { t, color: '#4a5560' }));
  const a = E2(clamp(k * 2.2 - 0.3)); x.globalAlpha = a; x.fillStyle = '#e8a05a'; x.beginPath(); x.roundRect(X(2.8), y - 220, X(0) - X(2.8), 90, 20); x.fill(); x.stroke();
  for (const m of [2.4, 0.6]) stickman(x, X(m), y - 230, 52, { color: '#f2c8a0' }); x.globalAlpha = 1;
  ptext(x, 'MEGALODON', (X(5) + X(3.5)) / 2, y - 175, 48, { color: '#fff' }); if (a > 0.5) ptext(x, 'PEOPLE', (X(2.8) + X(0)) / 2, y - 175, 48, { color: INK });
  if (k > 0.55) { x.strokeStyle = '#e8302a'; x.lineWidth = 8; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(X(3.5), y - 260); x.lineTo(X(3.5), y - 60); x.moveTo(X(2.8), y - 260); x.lineTo(X(2.8), y - 60); x.stroke(); x.setLineDash([]); lab(x, 'NOBODY EVER SAW ONE ALIVE', 960, 150, 84); }
}
// every summer they come back: the sea with a circle of arrows, the sun going round
function every(x, o) {
  const t = o.t || 0; sky(x, '#ffb46a', '#ffd89a', 520); seaBand(x, 500, '#2aa6c8', '#106a9a', t);
  x.save(); x.translate(960, 760); x.strokeStyle = '#fff'; x.lineWidth = 16; x.beginPath(); x.arc(0, 0, 230, 0.4 + t * 0.3, 0.4 + t * 0.3 + 5.4); x.stroke();
  const a = 0.4 + t * 0.3 + 5.4; x.save(); x.rotate(a); x.translate(230, 0); x.beginPath(); x.moveTo(-30, -10); x.lineTo(0, 30); x.lineTo(30, -10); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.restore();
  inPic(x, 0, 0, 22, (c) => { c.rotate(t * 0.3); wsTop(c, { t, depth: 0.1 }); }); x.restore();
  lab(x, 'BACK EVERY YEAR', 960, 200, 96);
}
// Haldor's idea of a megalodon (the tall tale): the huge jaws coming up under a little ship
function imagine(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#8ed6f8', '#dcf2fb', 420); const g = x.createLinearGradient(0, 420, 0, H0); g.addColorStop(0, '#2c9ad0'); g.addColorStop(1, '#06223e'); x.fillStyle = g; x.fillRect(0, 420, W0, H0 - 420);
  x.save(); x.beginPath(); x.rect(0, 430, W0, H0); x.clip(); inPic(x, 960, lerp(2300, 1520, E2(k)), 165, (c) => { c.rotate(Math.PI / 2); shark(c, { t, color: '#3a4450', jaw: 0.4 + 0.6 * E2(k), mean: true, swim: 0.05 }); });
  x.fillStyle = 'rgba(20,110,170,0.28)'; x.fillRect(0, 430, W0, H0); x.restore();
  sailShip(x, 960, 430, 4.2, { dir: 1 }); stickman(x, 1010, 418, 34, { arms: 'up', t, hat: '#c0392b' });
  x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i * 48, 422 + 6 * Math.sin(i + t * 1.5)); x.stroke();
}
const PICS = { map, stones, charm, steno, bigTooth, size, ancient, cartilage, teethRows, world, bite, bones, ghost, challenger, plankton, compare, strainer, tinyTeeth, eyeTeeth, stars, mexico, gone, causes, fossils, people, every, imagine };
export const PIC_NAMES = Object.keys(PICS);
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); PICS[name](x, o); }

// ------------------------------------------------------------------ the thumbnail monster: a megalodon bursting up out
// of the sea, head up and turned to the left, the jaws wide open (rows of teeth), a big angry eye. Card space: metres,
// y up, the waterline at y 0, about 13 m wide (x -6.5..6.5) and 16 m tall. o.look: the pupil's offset (-1..1, -1..1)
export function megaJaws(x, o = {}) {
  const lw = o.lw ?? 0.13, grey = '#5b6f80', greyD = '#435564', belly = '#f1f3f2', gum = '#9c2d3a', throat = '#3a0d16';
  const [lx, ly] = o.look || [-0.9, -0.45];
  // the dorsal fin (behind the back, on the right) and the far pectoral fin
  path(x, [[2.6, 4.6], [5.2, 6.9, 6.9, 6.2, 6.6, 4.4], [5.0, 4.2, 3.3, 3.2]]); x.fillStyle = greyD; x.fill(); out(x, lw);
  // the body: belly on the left, back on the right, up to the snout; the mouth is cut out below
  const body = [[-2.7, -0.3], [-3.3, 3.0, -4.3, 6.2], [-5.6, 8.9],          // the belly and the chin
    [-5.9, 9.4], [0.3, 10.2],                                                  // the lower jaw, back to the gape's corner
    [-3.4, 14.6],                                                              // the upper jaw, out to the snout tip
    [-3.9, 15.4, -2.6, 15.9, -1.2, 15.2],                                       // the snout's round tip
    [1.0, 14.3, 3.0, 11.6, 3.6, 7.6], [4.1, 4.0, 4.3, 1.8, 4.3, -0.3]];
  path(x, body); x.fillStyle = grey; x.fill();
  // the white underside: the chin and the belly (a soft wavy edge)
  x.save(); path(x, body); x.clip();
  path(x, [[-7, -1], [-7, 9.6], [-5.9, 9.4], [-2.4, 9.85], [-1.2, 8.2, -1.0, 6.0, -1.6, 4.2], [-2.0, 2.4, -1.4, 0.8, -1.2, -1]]); x.fillStyle = belly; x.fill();
  // a darker top along the back
  path(x, [[1.2, 15.5], [2.4, 12.0, 3.0, 8.0, 2.9, -1], [6, -1], [6, 16]]); x.fillStyle = 'rgba(40,55,68,0.35)'; x.fill();
  x.restore();
  path(x, body); out(x, lw);
  // the mouth: wide open, dark red inside, the throat in the middle
  const mouth = [[-5.75, 9.45], [0.2, 10.25], [-3.35, 14.5], [-4.6, 12.6, -5.75, 9.45]];
  path(x, mouth); x.fillStyle = gum; x.fill();
  x.save(); path(x, mouth); x.clip();
  path(x, [[-1.4, 10.4], [-0.6, 11.8, -1.6, 12.6, -2.4, 11.9], [-2.9, 11.3, -2.4, 10.4, -1.4, 10.4]]); x.fillStyle = throat; x.fill();
  path(x, [[-5.6, 9.5], [-3.0, 10.6, -1.6, 10.8, 0.0, 10.3], [-1.6, 10.2, -3.6, 9.9, -5.6, 9.5]]); x.fillStyle = '#c24b5a'; x.fill();   // the tongue
  x.restore();
  path(x, mouth); out(x, lw * 0.9);
  // the teeth: big white triangles along both jaws, pointing into the mouth (a second, smaller row behind)
  const teeth = (a, b, n, len, dir, row = 1) => {
    for (let i = 0; i < n; i++) {
      const u0 = (i + 0.08) / n, u1 = (i + 0.92) / n, um = (u0 + u1) / 2;
      const p0 = [lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)], p1 = [lerp(a[0], b[0], u1), lerp(a[1], b[1], u1)];
      const L = len * (1 - 0.55 * Math.abs(um - 0.3)) * row;
      const pm = [lerp(a[0], b[0], um) + dir[0] * L, lerp(a[1], b[1], um) + dir[1] * L];
      path(x, [p0, pm, p1]); x.fillStyle = row < 1 ? '#e8e2d2' : '#fffdf6'; x.fill(); out(x, lw * 0.55);
    }
  };
  teeth([-3.45, 14.25], [-0.2, 10.45], 7, 1.05, [-0.76, -0.65], 0.72);   // the upper back row, then the front row
  teeth([-5.45, 9.65], [-0.4, 10.3], 8, 0.85, [0.1, 0.99], 0.72);
  teeth([-3.55, 14.45], [-0.1, 10.35], 7, 1.1, [-0.76, -0.65]);
  teeth([-5.7, 9.45], [-0.3, 10.22], 8, 0.9, [0.06, 1.0]);
  // the nostril, the gills
  path(x, [[-2.4, 15.0], [-2.0, 15.2, -1.7, 14.95]], false); out(x, lw * 0.8);
  for (let i = 0; i < 5; i++) { const gx = 0.9 + i * 0.55, gy = 8.4 - i * 0.25; path(x, [[gx, gy], [gx + 0.5, gy - 1.2, gx + 0.25, gy - 2.6]], false); out(x, lw * 0.8); }
  // the near pectoral fin, out to the left
  path(x, [[-2.0, 5.6], [-4.0, 5.0, -6.0, 3.6, -6.6, 2.4], [-4.6, 2.9, -3.2, 3.4, -1.8, 4.2]]); x.fillStyle = grey; x.fill(); out(x, lw);
  // the eye: big and angry, white with a black pupil looking down at the ship, a heavy brow slanting to the snout
  const ex = 0.35, ey = 12.0, er = 0.95;
  x.beginPath(); x.arc(ex, ey, er, 0, TAU); x.fillStyle = '#fff6e8'; x.fill();
  x.save(); x.beginPath(); x.arc(ex, ey, er, 0, TAU); x.clip();
  x.beginPath(); x.arc(ex, ey, er, 0, TAU); x.lineWidth = er * 0.35; x.strokeStyle = 'rgba(220,60,50,0.45)'; x.stroke();   // red-rimmed
  x.beginPath(); x.arc(ex + lx * er * 0.36, ey + ly * er * 0.36, er * 0.5, 0, TAU); x.fillStyle = '#111'; x.fill();
  x.beginPath(); x.arc(ex + lx * er * 0.36 - 0.14, ey + ly * er * 0.36 + 0.16, er * 0.14, 0, TAU); x.fillStyle = '#fff'; x.fill();
  // the angry lid: grey skin over the top of the eye, its edge slanting down toward the snout
  path(x, [[ex - er * 1.2, ey + er * 0.12], [ex + er * 1.2, ey + er * 0.95], [ex + er * 1.2, ey + er * 1.3], [ex - er * 1.2, ey + er * 1.3]]);
  x.fillStyle = greyD; x.fill(); x.restore();
  x.beginPath(); x.arc(ex, ey, er, 0, TAU); out(x, lw);
  path(x, [[ex - er * 1.4, ey + er * 0.08], [ex + er * 1.15, ey + er * 0.95]], false); x.lineWidth = lw * 2.2; x.strokeStyle = INK; x.stroke();
  // the sea bursting round it: white foam and spray at the waterline
  for (let i = 0; i < 26; i++) {
    const u = i / 25, px = lerp(-6.2, 6.0, u) + (rnd(i) - 0.5) * 0.6, r = 0.45 + 0.6 * rnd(i + 9), py = 0.15 + 0.5 * rnd(i + 4) * Math.sin(u * Math.PI);
    x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.lineWidth = lw * 0.6; x.strokeStyle = 'rgba(27,23,20,0.55)'; x.stroke();
  }
  for (let i = 0; i < 18; i++) {   // spray flying out to both sides (never over the body)
    const side = i % 2 ? 1 : -1, d = rnd(i + 41), px = side > 0 ? 4.8 + 2.2 * d : -3.6 - 3.2 * d, py = 0.9 + 4.5 * rnd(i + 30) * (1 - 0.5 * d), r = 0.12 + 0.2 * rnd(i + 52);
    x.beginPath(); x.ellipse(px, py, r, r * 1.4, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = lw * 0.5; x.strokeStyle = 'rgba(27,23,20,0.5)'; x.stroke();
  }
}
