// The Second Envelope: helpers the shot list uses (easing, cameras, walkers, close-up props, abstract mood backgrounds)
import { drawChar, prop, INK, LOOKS } from '../anime/chars.js';
import { SETS, W, rnd, TOD } from '../anime/sets.js';
export const S = 58;                     // pixels per character unit at zoom 1
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeOut = (u) => 1 - (1 - clamp(u)) ** 3;
export const easeIn = (u) => clamp(u) ** 3;
export const lerp = (a, b, u) => a + (b - a) * u;
export const seg = (lt, a, b) => clamp((lt - a) / (b - a));   // 0..1 across [a, b]
// camera between two framings (zoom moves in log space so a push-in feels even)
export function camAB(a, b, u) { return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), u)) }; }
// a framing on a character's face: x = where they stand, kid = a child's height
// eyes sit a little above the centre of the frame; dy = how far the figure is lowered (crouch * S)
export const face = (x, z = 3.2, dy = 0, kid = false) => ({ x, y: (kid ? -316 : -490) + 54 / z + dy, z });
export const chest = (x, z = 1.9, kid = false, dy = 0) => ({ x, y: (kid ? -4.9 : -7.3) * S + dy, z });
// a walker: from x0 at speed px/s (signed); returns x and the side-view pose
export function walker(x0, v, lt, run = 0, extra = {}) {
  const x = x0 + v * lt, step = (run ? 2.3 : 1.35) * S, ph = Math.abs(v * lt) / step;
  return { x, pose: { view: 'side', dir: v >= 0 ? 1 : -1, ...walkPose(ph, run), ...extra } };
}
export function walkPose(ph, run = 0) {
  const s = Math.sin(ph * Math.PI), c = Math.cos(ph * Math.PI), A = 0.42 + run * 0.35;
  return { legL: { a: -A * s, b: Math.max(0, c) * (0.5 + run * 0.9) + 0.1 }, legR: { a: A * s, b: Math.max(0, -c) * (0.5 + run * 0.9) + 0.1 },
    armL: { a: A * s * 0.9, b: 0.3 + run * 1.2 }, armR: { a: -A * s * 0.9, b: 0.3 + run * 1.2 }, bob: Math.abs(s) * (0.12 + run * 0.25), lean: 0.04 + run * 0.18 };
}
// world -> screen for the ground plane
export function scr(cam, x, y = 0) { return [W.w / 2 + (x - cam.x) * cam.z, W.h / 2 + (y - cam.y) * cam.z]; }

// abstract mood backgrounds for close-ups (soft gradient, bokeh, optional focus lines)
SETS.mood = (g, cam, { t = 0, c = ['#0d1530', '#2a1f4a'], bokeh = 0, lines = 0 } = {}) => {
  const gr = g.createRadialGradient(W.w / 2, W.h / 2, 100, W.w / 2, W.h / 2, 1200); gr.addColorStop(0, c[1]); gr.addColorStop(1, c[0]); g.fillStyle = gr; g.fillRect(0, 0, W.w, W.h);
  if (bokeh) { const r = rnd(8); for (let i = 0; i < 26; i++) { const x = r() * W.w + Math.sin(t * 0.3 + i) * 20, y = r() * W.h, rr = 20 + r() * 70; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fillStyle = `rgba(255,${180 + r() * 60},${100 + r() * 80},${0.06 + r() * 0.12 * bokeh})`; g.fill(); } }
  if (lines) focusLines(g, t, lines);
};
export function focusLines(g, t, k = 1, col = 'rgba(255,255,255,0.5)') { // anime focus lines towards the centre
  const r = rnd(Math.floor(t * 12)); g.fillStyle = col;
  for (let i = 0; i < 110 * k; i++) { const a = r() * TAU, w = 0.004 + r() * 0.01, r0 = 420 + r() * 260, r1 = 1500;
    g.beginPath(); g.moveTo(W.w / 2 + Math.cos(a) * r0, W.h / 2 + Math.sin(a) * r0); g.lineTo(W.w / 2 + Math.cos(a - w) * r1, W.h / 2 + Math.sin(a - w) * r1); g.lineTo(W.w / 2 + Math.cos(a + w) * r1, W.h / 2 + Math.sin(a + w) * r1); g.closePath(); g.fill(); }
}
// a lacquer table top for the envelope close-ups
SETS.tabletop = (g, cam, { t = 0, warm = 1 } = {}) => {
  const gr = g.createLinearGradient(0, 0, 0, W.h); gr.addColorStop(0, '#1a0806'); gr.addColorStop(1, '#3a120e'); g.fillStyle = gr; g.fillRect(0, 0, W.w, W.h);
  g.fillStyle = 'rgba(255,190,120,0.12)'; g.beginPath(); g.ellipse(W.w * 0.4, W.h * 0.35, 700, 160, -0.2, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 90 * i + 20); g.bezierCurveTo(600, 90 * i, 1200, 90 * i + 40, W.w, 90 * i + 10); g.stroke(); }
};
// the wet roof tiles seen up close (the blade falls here)
SETS.tiles = (g, cam, { t = 0 } = {}) => {
  g.fillStyle = '#141a28'; g.fillRect(0, 0, W.w, W.h);
  for (let r = 0; r < 9; r++) for (let c = -1; c < 12; c++) { const x = c * 190 + (r % 2) * 95, y = r * 130; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 95, y + 40, x + 190, y); g.lineTo(x + 190, y + 130); g.quadraticCurveTo(x + 95, y + 170, x, y + 130); g.closePath(); g.fillStyle = (r + c) % 2 ? '#222a3c' : '#1c2334'; g.fill(); g.strokeStyle = '#0a0d16'; g.lineWidth = 4; g.stroke(); g.fillStyle = 'rgba(160,190,255,0.12)'; g.fillRect(x + 20, y + 10, 150, 8); }
};

// big hands for the close-ups (adult or kid; sleeve colour; palm scar)
export function bigHand(g, x, y, s, rot, skin, sleeve, scar = false, mirror = 1) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * mirror, s);
  g.beginPath(); g.moveTo(-0.45, 1.6); g.lineTo(-0.38, 0.4); g.lineTo(0.38, 0.4); g.lineTo(0.45, 1.6); g.closePath(); g.fillStyle = sleeve; g.fill(); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.ellipse(0, -0.05, 0.42, 0.55, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.stroke();
  for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-0.27 + k * 0.18, -0.7 - (k === 1 || k === 2 ? 0.08 : 0), 0.085, 0.3, 0, 0, TAU); g.fillStyle = skin; g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(0.5, -0.05, 0.12, 0.32, -0.7, 0, TAU); g.fillStyle = skin; g.fill(); g.stroke();
  if (scar) { g.beginPath(); g.moveTo(-0.25, -0.15); g.lineTo(0.25, 0.12); g.lineWidth = 0.06; g.strokeStyle = '#b0564a'; g.stroke(); }
  g.restore();
}
// a fist closed round a grip (drawn over the handle of whatever it holds)
export function fist(g, x, y, s, rot, skin, sleeve) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth = 0.04; g.strokeStyle = INK;
  g.beginPath(); g.moveTo(-0.42, 1.5); g.lineTo(-0.36, 0.35); g.lineTo(0.36, 0.35); g.lineTo(0.42, 1.5); g.closePath(); g.fillStyle = sleeve; g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-0.42, -0.45, 0.84, 0.85, 0.22); g.fillStyle = skin; g.fill(); g.stroke();
  for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-0.3 + k * 0.2, -0.42, 0.11, 0.13, 0, Math.PI, TAU); g.fillStyle = skin; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.3 + k * 0.2 + 0.1, -0.42); g.lineTo(-0.3 + k * 0.2 + 0.1, -0.15); g.stroke(); }
  g.beginPath(); g.ellipse(0.38, 0.0, 0.13, 0.3, 0.5, 0, TAU); g.fillStyle = skin; g.fill(); g.stroke();
  g.restore();
}
// a cast-iron teapot (spout to the right)
export function teapot(g, x, y, s, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineWidth = 0.035; g.strokeStyle = INK;
  g.beginPath(); g.moveTo(0.55, -0.05); g.quadraticCurveTo(0.95, -0.15, 1.1, -0.55); g.lineTo(1.2, -0.5); g.quadraticCurveTo(1.05, 0.05, 0.6, 0.2); g.closePath(); g.fillStyle = '#2c2a2e'; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 0.66, 0.5, 0, 0, TAU); g.fillStyle = '#34323a'; g.fill(); g.stroke();
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { g.beginPath(); g.arc(i * 0.2, j * 0.18 + 0.05, 0.045, 0, TAU); g.fillStyle = '#4a4852'; g.fill(); }
  g.beginPath(); g.ellipse(0, -0.48, 0.34, 0.08, 0, 0, TAU); g.fillStyle = '#26242a'; g.fill(); g.stroke(); g.beginPath(); g.arc(0, -0.58, 0.07, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-0.45, -0.38); g.bezierCurveTo(-0.45, -1.1, 0.45, -1.1, 0.45, -0.38); g.lineWidth = 0.07; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(-0.25, -0.2, 0.18, 0.08, -0.5, 0, TAU); g.fill();
  g.restore();
}
// a photograph with someone's face in it
export function photoCard(g, x, y, sc, who, rot = 0, o = {}) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-sc * 0.42 + 10, -sc * 0.52 + 14, sc * 0.84, sc * 1.04);
  g.fillStyle = '#fbfbf4'; g.fillRect(-sc * 0.42, -sc * 0.52, sc * 0.84, sc * 1.04); g.lineWidth = 3; g.strokeStyle = INK; g.strokeRect(-sc * 0.42, -sc * 0.52, sc * 0.84, sc * 1.04);
  g.save(); g.beginPath(); g.rect(-sc * 0.36, -sc * 0.46, sc * 0.72, sc * 0.8); g.clip();
  const bg = g.createLinearGradient(0, -sc * 0.46, 0, sc * 0.34); bg.addColorStop(0, o.bg?.[0] || '#9fc4dc'); bg.addColorStop(1, o.bg?.[1] || '#e8d8b8'); g.fillStyle = bg; g.fillRect(-sc, -sc, sc * 2, sc * 2);
  drawChar(g, who, { x: 0, y: sc * 2.15, s: sc * 0.27, shadow: false, ...(o.pose || {}) });
  g.restore();
  if (o.mark) { g.beginPath(); g.arc(sc * 0.25, sc * 0.42, sc * 0.06, 0, TAU); g.fillStyle = '#a8161c'; g.fill(); }
  g.restore();
}
// anime speed lines: horizontal streaks racing across the frame (k = strength, dir = the way the action moves)
export function speedLines(g, t, k = 1, dir = 1) {
  if (k <= 0) return; const r = rnd(Math.floor(t * 24) % 997);
  for (let i = 0; i < 46 * k; i++) { const y = r() * W.h, len = 300 + r() * 900, x = ((r() * 3000 + t * 5200 * dir) % 3000 + 3000) % 3000 - 600, w = 2 + r() * 6;
    g.fillStyle = `rgba(255,255,255,${(0.18 + r() * 0.35) * Math.min(1, k)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y - w / 2); g.lineTo(x + len, y + w / 2); g.closePath(); g.fill(); }
}
// an impact frame: two frames of inverted black/white with radial lines, then a quick white fade (k = time since the hit)
export function impactFrame(g, k) {
  if (k < 0 || k > 0.3) return;
  if (k < 0.09) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W.w, W.h); g.globalCompositeOperation = 'source-over'; focusLines(g, 7, 1.6, 'rgba(0,0,0,0.75)'); }
  else { g.fillStyle = `rgba(255,255,255,${0.6 * (1 - (k - 0.09) / 0.21)})`; g.fillRect(0, 0, W.w, W.h); }
}
// a dust puff on the ground (u 0..1 over its life)
export function dust(g, cam, x, y, u, size = 1) {
  if (u <= 0 || u >= 1) return; const z = cam.z * size, sx = W.w / 2 + (x - cam.x) * cam.z, sy = W.h / 2 + (y - cam.y) * cam.z;
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.05 + 0.9 * i / 6), d = 140 * z * (0.3 + u); g.beginPath(); g.arc(sx + Math.cos(a) * d * (i % 2 ? 1 : 0.7) * (i < 3.5 ? -1 : 1), sy - Math.sin(a) * d * 0.35, (30 + 25 * u) * z, 0, TAU);
    g.fillStyle = `rgba(225,215,200,${0.7 * (1 - u)})`; g.fill(); }
}
export { drawChar, prop, SETS, W, TOD, rnd, INK, LOOKS };
export const KNEEL = 3.97 * S;  // how far a kneeling figure (kneel: true) sits lower than standing
