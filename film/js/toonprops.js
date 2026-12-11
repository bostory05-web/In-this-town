// Lost Legends cartoon props: flat drawings in the toon style (ink outline, flat colours), used two ways:
// held by a toon (toon.js draws them in the hand) or standing in the world on their own camera-facing card
// (propCard). Every function draws in metres, y up, in whatever transform the caller set.
import * as THREE from 'three';

export const INK = '#1b1714';
const TAU = Math.PI * 2;
const lw = 0.01;
function outline(x, w = lw) { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); }
// text in a y-up drawing: flip back for the glyphs (dir = -1 when the drawing is mirrored)
export function text(x, s, px, py, size, { font = 'Caveat', color = INK, align = 'center', dir = 1, rot = 0 } = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(dir / 100, -1 / 100); x.font = `700 ${size * 100}px ${font}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(s, 0, 0); x.restore();
}

// Captain Crane's black tricorne (centred on the wearer's head; R = head radius)
export function tricorne(x, R, color = '#1c1816', trim = '#f2c230', plume = false) {
  if (plume) { // the best hat: a big white ostrich plume curling back over the crown
    const p = new Path2D(); p.moveTo(R * 0.3, R * 1.1); p.bezierCurveTo(R * 0.1, R * 1.9, -R * 0.9, R * 2.0, -R * 1.45, R * 1.25); p.bezierCurveTo(-R * 1.0, R * 1.55, -R * 0.2, R * 1.55, R * 0.1, R * 1.0); p.closePath();
    x.fillStyle = '#fbf8f2'; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p);
    x.strokeStyle = 'rgba(120,110,100,0.5)'; x.lineWidth = R * 0.03; for (let i = 0; i < 6; i++) { const u = i / 6; x.beginPath(); x.moveTo(R * (0.1 - u * 1.3), R * (1.2 + 0.35 * Math.sin(u * 3))); x.lineTo(R * (-0.1 - u * 1.3), R * (1.42 + 0.3 * Math.sin(u * 3))); x.stroke(); } }
  const p = new Path2D(); p.moveTo(-R * 1.35, R * 0.45); p.quadraticCurveTo(-R * 0.9, R * 0.75, -R * 0.6, R * 0.95); p.quadraticCurveTo(0, R * 1.55, R * 0.6, R * 0.95);
  p.quadraticCurveTo(R * 0.9, R * 0.75, R * 1.35, R * 0.45); p.quadraticCurveTo(0, R * 0.62, -R * 1.35, R * 0.45);
  x.fillStyle = color; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p);
  x.beginPath(); x.moveTo(-R * 1.2, R * 0.52); x.quadraticCurveTo(0, R * 0.7, R * 1.2, R * 0.52); x.strokeStyle = trim; x.lineWidth = R * 0.05; x.stroke();
}

// the hat used as a ballot box: turned over like a bowl (the black crown underneath, the gold-edged brim as its rim),
// full of folded votes (n showing). (cx, cy) = the bottom of the crown
export function hatBowl(x, cx, cy, R = 0.3, n = 0, t = 0) {
  x.save(); x.translate(cx, cy);
  const top = R * 0.62, w = R * 1.15;
  // the inside (dark), then the votes in it, then the crown's outside and the brim rim in front
  x.beginPath(); x.ellipse(0, top, w, R * 0.2, 0, 0, TAU); x.fillStyle = '#0c0a08'; x.fill();
  for (let i = 0; i < n; i++) { const u = (i * 0.37) % 1, v = (i * 0.61) % 1; x.save(); x.translate((u - 0.5) * w * 1.3, top + R * (0.02 + 0.16 * v)); x.rotate((u - 0.5) * 1.2); scrap(x, 0, 0, 0.9); x.restore(); }
  const b = new Path2D(); b.moveTo(-w, top); b.quadraticCurveTo(-w * 0.95, R * 0.05, -R * 0.45, 0); b.quadraticCurveTo(0, -R * 0.12, R * 0.45, 0); b.quadraticCurveTo(w * 0.95, R * 0.05, w, top);
  b.quadraticCurveTo(0, top - R * 0.22, -w, top); b.closePath(); x.fillStyle = '#1c1816'; x.fill(b); outline(x, 0.01); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(b);
  // the three corners of the brim stick up past the rim, the gold edge along the front of the rim
  x.fillStyle = '#1c1816'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * w * 0.78, top - R * 0.05); x.lineTo(s * (w + R * 0.2), top + R * 0.3); x.lineTo(s * w * 0.98, top - R * 0.12); x.closePath(); x.fill(); outline(x, 0.008); }
  x.beginPath(); x.moveTo(-w * 0.96, top - R * 0.02); x.quadraticCurveTo(0, top - R * 0.25, w * 0.96, top - R * 0.02); x.lineWidth = R * 0.06; x.strokeStyle = '#f2c230'; x.stroke();
  x.restore();
}

// a scrap of paper (a vote), folded once, a scribble on it
export function scrap(x, cx, cy, s = 1) {
  const w = 0.075 * s, h = 0.055 * s;
  x.beginPath(); x.rect(cx - w / 2, cy - h / 2, w, h); x.fillStyle = '#fbf6e8'; x.fill(); outline(x, 0.006);
  x.beginPath(); x.moveTo(cx - w * 0.3, cy); x.quadraticCurveTo(cx - w * 0.1, cy + h * 0.25, cx, cy); x.quadraticCurveTo(cx + w * 0.1, cy - h * 0.25, cx + w * 0.3, cy); x.lineWidth = 0.005; x.strokeStyle = '#3a4a7a'; x.stroke();
}

// a megalodon tooth held up in the fist (Ep11): a grey triangle with saw edges and a dark root, tip up, s tall
export function sharkTooth(x, cx, cy, s = 0.13, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot); const w = s * 0.42, n = 9; x.beginPath(); x.moveTo(-w, 0.02 * s);
  for (let i = 1; i <= n; i++) { const u = i / n; x.lineTo(-w * (1 - u) + (i % 2 ? 0.01 * s : 0), s * (0.18 + 0.82 * u)); }
  for (let i = n - 1; i >= 0; i--) { const u = i / n; x.lineTo(w * (1 - u) - (i % 2 ? 0.01 * s : 0), s * (0.18 + 0.82 * u)); }
  x.lineTo(w, 0.02 * s); x.closePath(); x.fillStyle = '#8a9296'; x.fill(); outline(x, 0.007);
  x.beginPath(); x.moveTo(-w * 1.05, 0); x.quadraticCurveTo(0, 0.28 * s, w * 1.05, 0); x.quadraticCurveTo(0, -0.08 * s, -w * 1.05, 0); x.fillStyle = '#4a3c30'; x.fill(); outline(x, 0.006);
  x.beginPath(); x.moveTo(-w * 0.3, 0.35 * s); x.lineTo(-w * 0.08, 0.85 * s); x.lineWidth = 0.006; x.strokeStyle = 'rgba(255,255,255,0.45)'; x.stroke(); x.restore();
}

// paper held up (the new rules before they're nailed up)
export function notice(x, cx, cy, w = 0.36, h = 0.46, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.fillStyle = '#f5ecd2'; x.fill(); outline(x, 0.008);
  x.strokeStyle = 'rgba(40,30,20,0.75)'; x.lineWidth = 0.012; x.beginPath(); x.moveTo(-w * 0.3, h * 0.33); x.lineTo(w * 0.3, h * 0.33); x.stroke();
  x.lineWidth = 0.007; for (let i = 0; i < 4; i++) { const y = h * (0.12 - 0.15 * i); x.beginPath(); x.moveTo(-w * 0.36, y); x.lineTo(w * (0.15 + 0.2 * ((i * 0.53) % 1)), y); x.stroke(); }
  x.restore();
}

export function hammer(x, h, a) { // held at h, the forearm at angle a (dv convention): the handle carries on past the fist
  const dx = Math.sin(a), dy = -Math.cos(a), L = 0.3, tip = [h[0] + dx * L, h[1] + dy * L];
  x.beginPath(); x.moveTo(h[0] - dx * 0.06, h[1] - dy * 0.06); x.lineTo(...tip); x.lineWidth = 0.034; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.02; x.strokeStyle = '#a06a34'; x.stroke();
  x.save(); x.translate(...tip); x.rotate(Math.atan2(dy, dx)); x.beginPath(); x.rect(-0.03, -0.085, 0.07, 0.15); x.fillStyle = '#4a4a50'; x.fill(); outline(x, 0.008); x.restore();
}

export function quill(x, h, a) { // a feather pen pointing up out of the fist
  const tip = [h[0] - 0.015, h[1] - 0.05], top = [h[0] + 0.06, h[1] + 0.2];
  x.beginPath(); x.moveTo(...tip); x.lineTo(...top); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(h[0] + 0.01, h[1] + 0.03); x.quadraticCurveTo(h[0] + 0.1, h[1] + 0.12, top[0] + 0.01, top[1] + 0.02); x.quadraticCurveTo(h[0] + 0.0, h[1] + 0.14, h[0] + 0.01, h[1] + 0.03);
  x.fillStyle = '#fbfbf6'; x.fill(); outline(x, 0.006);
}

export function brush(x, h) { // a scrubbing brush: a wooden back, stiff bristles
  x.beginPath(); x.rect(h[0] - 0.1, h[1] - 0.035, 0.2, 0.05); x.fillStyle = '#a8743e'; x.fill(); outline(x, 0.008);
  x.strokeStyle = '#e8d49a'; x.lineWidth = 0.008; for (let i = 0; i < 9; i++) { const px = h[0] - 0.09 + i * 0.0225; x.beginPath(); x.moveTo(px, h[1] - 0.035); x.lineTo(px, h[1] - 0.07); x.stroke(); }
}

// hardtack: a hard square ship's biscuit with docking holes; bugs = how many weevils are crawling out (0..)
export function biscuit(x, cx, cy, s = 0.12, bugs = 0, t = 0) {
  x.beginPath(); x.roundRect(cx - s / 2, cy - s / 2, s, s, s * 0.12); x.fillStyle = '#d6b072'; x.fill(); outline(x, 0.007);
  x.fillStyle = '#9a7440'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(cx + (i - 1) * s * 0.28, cy + (j - 1) * s * 0.28, s * 0.035, 0, TAU); x.fill(); }
  for (let i = 0; i < bugs; i++) { const u = ((t * 0.35 + i * 0.29) % 1), a = i * 2.4, r = s * (0.2 + u * 1.4);
    bug(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6 - u * s * 0.4, a, t * 9 + i); }
}
export function bug(x, px, py, a, ph) { // a weevil: a black bead with wiggling legs
  x.save(); x.translate(px, py); x.rotate(a);
  x.strokeStyle = INK; x.lineWidth = 0.003; for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(k * 0.006, 0); x.lineTo(k * 0.008 + 0.003 * Math.sin(ph + k), s * 0.011); x.stroke(); }
  x.beginPath(); x.ellipse(0, 0, 0.011, 0.007, 0, 0, TAU); x.fillStyle = '#2a1e16'; x.fill(); x.restore();
}

// a fiddle tucked under the chin: the neck in the left hand at h, the body at chin c; and its bow (in the right hand)
export function fiddle(x, h, c) {
  const a = Math.atan2(c[1] - h[1], c[0] - h[0]), L = Math.hypot(c[0] - h[0], c[1] - h[1]);
  x.save(); x.translate(...c); x.rotate(a);
  x.beginPath(); x.moveTo(-L - 0.03, 0); x.lineTo(-0.1, 0); x.lineWidth = 0.03; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.018; x.strokeStyle = '#2a1a10'; x.stroke(); // neck
  x.beginPath(); x.ellipse(-L - 0.04, 0, 0.035, 0.022, 0, 0, TAU); x.fillStyle = '#7a3a18'; x.fill(); outline(x, 0.006); // scroll
  const b = new Path2D(); b.ellipse(0.0, 0, 0.1, 0.075, 0, 0, TAU); b.ellipse(-0.13, 0, 0.075, 0.06, 0, 0, TAU);
  x.fillStyle = '#b8642a'; x.fill(b, 'nonzero'); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(b);
  x.beginPath(); x.rect(-0.12, -0.012, 0.1, 0.024); x.fillStyle = '#2a1a10'; x.fill();
  x.strokeStyle = '#f4ead0'; x.lineWidth = 0.003; for (const dy of [-0.008, 0.008]) { x.beginPath(); x.moveTo(-L, dy * 0.5); x.lineTo(0.05, dy); x.stroke(); }
  x.restore();
}
export function bow(x, h, a) { // a fiddle bow through the right fist, along angle a (dv convention)
  const dx = Math.sin(a), dy = -Math.cos(a);
  x.beginPath(); x.moveTo(h[0] - dx * 0.1, h[1] - dy * 0.1); x.lineTo(h[0] + dx * 0.55, h[1] + dy * 0.55); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.007; x.strokeStyle = '#6a3a18'; x.stroke();
  x.beginPath(); x.moveTo(h[0] - dx * 0.06 + dy * 0.02, h[1] - dy * 0.06 - dx * 0.02); x.lineTo(h[0] + dx * 0.53 + dy * 0.02, h[1] + dy * 0.53 - dx * 0.02); x.lineWidth = 0.004; x.strokeStyle = '#f4ead0'; x.stroke();
}

// the cake: two tiers, pink icing dripping, cherries and three lit candles. (cx, y0) = middle of its bottom edge
export function cake(x, cx, y0, w = 0.5, t = 0, eaten = 0) {
  const h1 = w * 0.42, w2 = w * 0.66, h2 = w * 0.3;
  x.save(); x.translate(cx, y0);
  if (eaten > 0) { x.beginPath(); x.rect(-w, -0.01, 2 * w, (h1 + h2 + 0.3) * (1 - eaten) + 0.01); x.clip(); }
  x.beginPath(); x.ellipse(0, 0, w * 0.62, w * 0.07, 0, 0, TAU); x.fillStyle = '#eef2f6'; x.fill(); outline(x, 0.008); // plate
  const tier = (y, ww, hh) => {
    x.beginPath(); x.rect(-ww / 2, y, ww, hh); x.fillStyle = '#f6d9a8'; x.fill(); outline(x, 0.009);
    x.fillStyle = '#c0643a'; x.fillRect(-ww / 2, y + hh * 0.42, ww, hh * 0.1); // jam
    const ic = new Path2D(); ic.moveTo(-ww / 2 - 0.006, y + hh + 0.012); ic.lineTo(ww / 2 + 0.006, y + hh + 0.012); ic.lineTo(ww / 2 + 0.006, y + hh * 0.72);
    const n = 6; for (let i = n; i >= 0; i--) { const px = -ww / 2 + ww * i / n, d = (i % 2 ? 0.32 : 0.12) * hh; ic.quadraticCurveTo(px + ww / n * 0.5, y + hh * 0.72 - d, px, y + hh * 0.72); }
    ic.closePath(); x.fillStyle = '#ff8fb5'; x.fill(ic); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(ic);
  };
  tier(0.012, w, h1); tier(0.012 + h1, w2, h2);
  const top = 0.012 + h1 + h2 + 0.012;
  for (const px of [-0.2, 0.2]) { x.beginPath(); x.arc(px * w2, top + 0.018, 0.022, 0, TAU); x.fillStyle = '#d8182c'; x.fill(); outline(x, 0.006); }
  for (const [i, px] of [[0, -0.28], [1, 0], [2, 0.28]]) {
    const cx2 = px * w2; x.beginPath(); x.rect(cx2 - 0.012, top, 0.024, 0.1); x.fillStyle = ['#7ec8ff', '#ffe066', '#9be08a'][i]; x.fill(); outline(x, 0.006);
    const f = 1 + 0.15 * Math.sin(t * 17 + i * 2); x.beginPath(); x.moveTo(cx2, top + 0.105); x.quadraticCurveTo(cx2 + 0.025 * f, top + 0.13, cx2, top + 0.105 + 0.07 * f); x.quadraticCurveTo(cx2 - 0.025 * f, top + 0.13, cx2, top + 0.105);
    x.fillStyle = '#ffb22e'; x.fill(); x.lineWidth = 0.004; x.strokeStyle = '#c0501a'; x.stroke(); }
  x.restore();
}

// the treasure map (centred on cx, cy; w wide). rot turns the drawing on the sheet (PI = upside down)
export function map(x, cx, cy, w = 0.46, rot = 0, dir = 1) {
  const h = w * 0.72; x.save(); x.translate(cx, cy);
  const p = new Path2D(); p.moveTo(-w / 2, -h / 2); for (let i = 1; i <= 6; i++) p.lineTo(-w / 2 + w * i / 6, -h / 2 + (i % 2 ? 0.008 : -0.004));
  p.lineTo(w / 2, h / 2); for (let i = 5; i >= 0; i--) p.lineTo(-w / 2 + w * i / 6, h / 2 + (i % 2 ? -0.006 : 0.006)); p.closePath();
  x.fillStyle = '#efd9a2'; x.fill(p); x.save(); x.clip(p); x.strokeStyle = 'rgba(150,100,40,0.5)'; x.lineWidth = 0.02; x.stroke(p); x.restore(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(p);
  x.save(); x.rotate(rot);
  // the island (top right), the dotted route from the ship (bottom left) to the X
  const ix = w * 0.16, iy = h * 0.14;
  x.beginPath(); x.ellipse(ix, iy, w * 0.17, h * 0.17, 0.3, 0, TAU); x.fillStyle = '#e8cf8a'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = '#8a6a3a'; x.stroke();
  x.beginPath(); x.ellipse(ix, iy + 0.004, w * 0.12, h * 0.11, 0.3, 0, TAU); x.fillStyle = '#7bb35a'; x.fill();
  x.strokeStyle = '#b02020'; x.lineWidth = 0.012; x.beginPath(); x.moveTo(ix - 0.018, iy - 0.018); x.lineTo(ix + 0.018, iy + 0.018); x.moveTo(ix + 0.018, iy - 0.018); x.lineTo(ix - 0.018, iy + 0.018); x.stroke();
  x.setLineDash([0.012, 0.01]); x.strokeStyle = '#5a3a1a'; x.lineWidth = 0.005; x.beginPath(); x.moveTo(-w * 0.36, -h * 0.3); x.bezierCurveTo(-w * 0.1, -h * 0.32, -w * 0.15, iy - 0.02, ix - 0.04, iy - 0.02); x.stroke(); x.setLineDash([]);
  // a little ship at the start
  x.fillStyle = '#5a3a1a'; x.beginPath(); x.moveTo(-w * 0.42, -h * 0.33); x.lineTo(-w * 0.3, -h * 0.33); x.lineTo(-w * 0.32, -h * 0.37); x.lineTo(-w * 0.4, -h * 0.37); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(-w * 0.36, -h * 0.33); x.lineTo(-w * 0.36, -h * 0.25); x.lineTo(-w * 0.32, -h * 0.31); x.closePath(); x.fillStyle = '#fbf6e8'; x.fill(); x.lineWidth = 0.003; x.stroke();
  // the compass: an arrow and a big N (top left)
  const kx = -w * 0.3, ky = h * 0.2; x.beginPath(); x.arc(kx, ky, w * 0.07, 0, TAU); x.lineWidth = 0.004; x.strokeStyle = '#5a3a1a'; x.stroke();
  x.beginPath(); x.moveTo(kx, ky + w * 0.075); x.lineTo(kx + 0.012, ky); x.lineTo(kx, ky - w * 0.075); x.lineTo(kx - 0.012, ky); x.closePath(); x.fillStyle = '#b02020'; x.fill();
  text(x, 'N', kx, ky + w * 0.12, 0.05, { font: 'Pirata', color: '#5a3a1a', dir });
  x.restore(); x.restore();
}

export function rod(x, h, a, len = 1.35, lineTo = null) { // a fishing rod held at h pointing along angle a; the line hangs from the tip
  const tip = [h[0] + Math.sin(a) * len, h[1] - Math.cos(a) * len];
  x.beginPath(); x.moveTo(h[0] - Math.sin(a) * 0.15, h[1] + Math.cos(a) * 0.15); x.lineTo(...tip); x.lineWidth = 0.016; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.009; x.strokeStyle = '#8a5a2a'; x.stroke();
  x.beginPath(); x.arc(h[0] + Math.sin(a) * 0.08, h[1] - Math.cos(a) * 0.08, 0.025, 0, TAU); x.fillStyle = '#6a6a70'; x.fill(); outline(x, 0.005);
  if (lineTo) { x.beginPath(); x.moveTo(...tip); x.lineTo(...lineTo); x.lineWidth = 0.003; x.strokeStyle = 'rgba(240,240,240,0.9)'; x.stroke(); }
  return tip;
}

export function fish(x, cx, cy, s = 1, a = 0, flap = 0, color = '#f08a3a') { // a cartoon fish (s = 1: 0.3 m long)
  x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, s);
  x.beginPath(); x.moveTo(0.11, 0); x.lineTo(0.17, 0.05 + 0.02 * flap); x.lineTo(0.17, -0.05 + 0.02 * flap); x.closePath(); x.fillStyle = color; x.fill(); outline(x, 0.006);
  x.beginPath(); x.ellipse(0, 0, 0.12, 0.055, 0, 0, TAU); x.fillStyle = color; x.fill(); outline(x, 0.007);
  x.beginPath(); x.arc(-0.07, 0.012, 0.012, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(-0.072, 0.012, 0.006, 0, TAU); x.fillStyle = INK; x.fill();
  x.beginPath(); x.moveTo(-0.02, 0.05); x.quadraticCurveTo(0.02, 0.09, 0.05, 0.05); x.fillStyle = color; x.fill(); outline(x, 0.005);
  x.restore();
}

export function plate(x, cx, cy, n = 3, t = 0) { // a plate of fried fish
  for (let i = 0; i < n; i++) fish(x, cx + (i - (n - 1) / 2) * 0.09, cy + 0.035 + (i % 2) * 0.015, 0.6, 0.15 * (i - 1), 0, '#d89a4a');
  x.beginPath(); x.ellipse(cx, cy, 0.2, 0.035, 0, 0, TAU); x.fillStyle = '#eef2f6'; x.fill(); outline(x, 0.007);
}

// a splash where something hit the water: u = 0..1 since the hit (a crown of water up, then rings)
export function splash(x, cx, cy, u, s = 1) {
  if (u <= 0 || u >= 1) return;
  x.save(); x.translate(cx, cy); x.scale(s, s);
  const up = Math.sin(Math.PI * Math.min(1, u * 1.6)), fade = 1 - u;
  x.globalAlpha = Math.min(1, fade * 1.5);
  // the crown
  const p = new Path2D(), n = 7, hh = 0.55 * up, ww = 0.3 + 0.25 * u;
  p.moveTo(-ww, 0); for (let i = 0; i <= n; i++) { const px = -ww + 2 * ww * i / n, py = hh * (0.55 + 0.45 * Math.sin(i * 2.3)) * (1 - Math.abs(i / n - 0.5) * 0.8); p.lineTo(px - ww / n * 0.4, py * 0.6); p.lineTo(px, py); }
  p.lineTo(ww, 0); p.closePath(); x.fillStyle = '#e8f8ff'; x.fill(p); x.lineWidth = 0.012; x.strokeStyle = '#3a8ac0'; x.stroke(p);
  // drops flying
  for (let i = 0; i < 9; i++) { const a = -1.1 + 2.2 * i / 8, v = 1.1 + 0.4 * ((i * 0.37) % 1), tt = u * 1.2;
    const px = Math.sin(a) * v * tt * 0.7, py = Math.cos(a) * v * tt * 1.4 - 2.2 * tt * tt; if (py < -0.02) continue;
    x.beginPath(); x.ellipse(px, py, 0.03, 0.04, 0, 0, TAU); x.fillStyle = '#e8f8ff'; x.fill(); x.lineWidth = 0.008; x.stroke(); }
  // the ring on the water
  x.beginPath(); x.ellipse(0, 0, 0.35 + u * 0.8, 0.06 + u * 0.12, 0, 0, TAU); x.lineWidth = 0.03 * fade; x.strokeStyle = '#f4fcff'; x.stroke();
  x.restore(); x.globalAlpha = 1;
}

export function ripple(x, cx, cy, w, t) { // water lapping round a swimmer (a ring at the waterline, front half over him)
  for (let k = 0; k < 2; k++) { const u = (t * 0.6 + k * 0.5) % 1; x.globalAlpha = 0.85 * (1 - u);
    x.beginPath(); x.ellipse(cx, cy, w * (0.75 + 0.6 * u), 0.05 + 0.05 * u, 0, Math.PI, TAU); x.lineWidth = 0.022; x.strokeStyle = '#f4fcff'; x.stroke(); }
  x.globalAlpha = 1;
}

// ------------------------------------------------------------------ a prop on its own camera-facing card
// draw(x, o) draws in metres, y up, x = 0 at the card's middle, y = 0 at its foot
export function propCard(w, h, res, draw) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * res); cv.height = Math.round(h * res); const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false }); mat.color.setScalar(1.12);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), mat); card.renderOrder = 2;
  const group = new THREE.Group(); group.add(card);
  const me = { group, card, mat,
    pose(o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(res, 0, 0, -res, cv.width / 2, cv.height); x.lineJoin = x.lineCap = 'round'; draw(x, o); tex.needsUpdate = true; return me; },
    face(cam) { group.updateMatrixWorld(true); const c = group.worldToLocal(cam.getWorldPosition(new THREE.Vector3())); card.rotation.set(0, Math.atan2(c.x, c.z), 0); return me; },
    tint(r, g, b) { mat.color.setRGB(1.12 * r, 1.12 * g, 1.12 * b); return me; },
  };
  return me;
}
