// Ep12 DOCTOR DOOM'S SUBMARINE: flat drawings in the toon style (ink outline, flat colours).
// Cards (propCard: metres, y up, origin at the card's bottom middle): Doom's iron submarine from the side (riveted iron,
// a painted monster mouth full of teeth, one glass "eye" dome on top that opens as the hatch, a drill screw on the roof,
// a propeller at the tail, little portholes glowing with foxfire), the hatch's brass rim (in front of Doom), the ticking
// bomb barrel, the rowing boat, the tower of water, raining fish, the leak through the floor, the bubble trail.
// The inside of the submarine (a backdrop, Doom's toon card stands in front of it).
// Pictures (whole frames, canvas pixels, y down): see PICS at the bottom.
import { INK, fish } from '../toonprops.js';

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

// ------------------------------------------------------------------ Doom's submarine, side view, nose to +x, about 7.4 m
// long; the hull's middle line at y 2.0, the hatch rim at HATCH. o.t time, o.open 0..1 (the glass dome swung back),
// o.look -1..1 (the lens inside the dome looking back..forward), o.lookY, o.prop (propeller angle), o.spin (drill turns),
// o.glow 0..1 (portholes), o.wet 0..1 (water pouring off it), o.lw line width
export const SUB = { iron: '#5d6a76', ironHi: '#7d8b98', ironLo: '#2f3943', green: '#2d6a3a', greenHi: '#3f8a4c', brass: '#c9a043', glass: '#bfe8f2' };
export const HATCH = [0.5, 3.52];      // the rim of the hatch (card coords), Doom's waist
export const DRILL = [2.05, 4.55];     // the drill's tip
function hullPath(x) {
  x.beginPath(); x.moveTo(3.62, 1.95);
  x.bezierCurveTo(3.5, 3.0, 2.1, 3.46, 0.3, 3.46); x.bezierCurveTo(-1.6, 3.46, -3.0, 2.95, -3.62, 2.15);
  x.bezierCurveTo(-3.85, 1.75, -3.2, 0.95, -1.6, 0.68); x.bezierCurveTo(0, 0.45, 2.4, 0.6, 3.3, 1.2);
  x.bezierCurveTo(3.55, 1.45, 3.64, 1.7, 3.62, 1.95); x.closePath();
}
function rivet(x, px, py, r = 0.035) { x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = '#9aa6b2'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(); }
export function doomSub(x, o = {}) {
  const t = o.t || 0, lw = o.lw ?? 0.05, open = clamp(o.open || 0), look = o.look ?? 0.6, lookY = o.lookY ?? 0, glow = o.glow ?? 0.8, wet = clamp(o.wet || 0);
  // the rudder and the tail fin behind the propeller
  path(x, [[-3.3, 2.5], [-3.9, 3.35], [-4.25, 3.3], [-3.95, 2.3]]); x.fillStyle = SUB.ironLo; x.fill(); out(x, lw);
  path(x, [[-3.3, 1.5], [-3.9, 0.75], [-4.2, 0.85], [-3.9, 1.7]]); x.fillStyle = SUB.ironLo; x.fill(); out(x, lw);
  // the propeller (three blades turning, seen edge on): the hub at the tail
  const pa = o.prop ?? t * 3;
  x.save(); x.translate(-3.95, 2.0);
  for (let i = 0; i < 3; i++) { const a = pa + i * TAU / 3, c = Math.cos(a), s = Math.sin(a); x.beginPath(); x.ellipse(-0.05, s * 0.36, 0.09 + 0.06 * Math.abs(c), 0.34 * Math.abs(s) + 0.05, 0, 0, TAU); x.fillStyle = c > 0 ? '#b8923a' : '#8a6a2a'; x.fill(); out(x, lw * 0.6); }
  x.beginPath(); x.arc(0, 0, 0.11, 0, TAU); x.fillStyle = SUB.brass; x.fill(); out(x, lw * 0.7); x.restore();
  x.beginPath(); x.rect(-3.9, 1.93, 0.3, 0.14); x.fillStyle = SUB.ironLo; x.fill(); out(x, lw * 0.6);
  if (!o.noDrill) { // o.noDrill: left off (the thumbnail)
  // the drill on the roof: a housing, the long iron screw (threads turning), its point
  const dx = DRILL[0], spin = o.spin ?? 0, tip = lerp(3.78, DRILL[1], clamp(o.drill ?? 0.3));
  x.beginPath(); x.rect(dx - 0.07, 3.45, 0.14, tip - 3.75); x.fillStyle = '#7a848e'; x.fill(); out(x, lw * 0.8);
  x.save(); x.beginPath(); x.rect(dx - 0.2, 3.45, 0.4, tip - 3.75); x.clip(); x.strokeStyle = INK; x.lineWidth = lw * 0.6;
  for (let y = 3.3 + ((spin * 0.2) % 0.16); y < tip; y += 0.16) { x.beginPath(); x.moveTo(dx - 0.13, y); x.lineTo(dx + 0.13, y + 0.07); x.stroke(); }
  x.restore();
  path(x, [[dx - 0.1, tip - 0.32], [dx, tip], [dx + 0.1, tip - 0.32]]); x.fillStyle = '#9aa4ae'; x.fill(); out(x, lw * 0.7);
  x.beginPath(); x.roundRect(dx - 0.28, 3.05, 0.56, 0.42, 0.06); x.fillStyle = SUB.ironLo; x.fill(); out(x, lw);
  }
  // the hull: iron plates, darker underneath
  hullPath(x); const g = x.createLinearGradient(0, 3.5, 0, 0.5); g.addColorStop(0, SUB.ironHi); g.addColorStop(0.45, SUB.iron); g.addColorStop(1, SUB.ironLo); x.fillStyle = g; x.fill();
  x.save(); hullPath(x); x.clip();
  // the green band (Doom's colour) along the side, and a dark belly
  x.beginPath(); x.moveTo(-4, 2.72); x.bezierCurveTo(-1, 3.02, 1.5, 3.0, 4, 2.6); x.lineTo(4, 2.3); x.bezierCurveTo(1.5, 2.7, -1, 2.72, -4, 2.42); x.closePath(); x.fillStyle = SUB.green; x.fill(); out(x, lw * 0.6);
  x.fillStyle = 'rgba(20,26,32,0.35)'; x.beginPath(); x.ellipse(0, 0.5, 4, 0.55, 0, 0, TAU); x.fill();
  // plate seams with rivets, rust streaks under some rivets
  x.strokeStyle = 'rgba(25,30,36,0.7)'; x.lineWidth = lw * 0.55;
  for (let i = 0; i < 7; i++) { const px = -2.9 + i * 0.95; x.beginPath(); x.moveTo(px + 0.15, 3.6); x.quadraticCurveTo(px - 0.12, 2.0, px + 0.15, 0.4); x.stroke();
    for (let k = 0; k < 9; k++) { const u = k / 8, ry = lerp(3.4, 0.6, u), rx = px + 0.15 - 0.27 * Math.sin(u * Math.PI) * 0.95; rivet(x, rx + 0.07, ry, 0.03); if (rnd(i * 9 + k) > 0.82) { x.fillStyle = 'rgba(140,80,40,0.35)'; x.fillRect(rx + 0.05, ry - 0.45, 0.04, 0.42); } } }
  x.beginPath(); x.moveTo(-4, 1.55); x.bezierCurveTo(-1, 1.35, 1.5, 1.35, 4, 1.6); x.stroke();
  // portholes glowing green (the foxfire inside)
  for (const [px, py] of [[-2.35, 2.0], [-1.35, 1.95], [-0.35, 1.95]]) {
    x.beginPath(); x.arc(px, py, 0.2, 0, TAU); x.fillStyle = SUB.brass; x.fill(); out(x, lw * 0.7);
    const gg = x.createRadialGradient(px, py, 0, px, py, 0.15); gg.addColorStop(0, `rgba(${lerp(40, 190, glow)},${lerp(60, 255, glow)},${lerp(50, 150, glow)},1)`); gg.addColorStop(1, `rgba(20,${lerp(40, 120, glow)},40,1)`);
    x.beginPath(); x.arc(px, py, 0.14, 0, TAU); x.fillStyle = gg; x.fill(); out(x, lw * 0.5);
    x.beginPath(); x.arc(px - 0.05, py + 0.05, 0.035, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fill(); }
  // the painted monster mouth at the nose: red, a row of white teeth top and bottom
  const M = (u, up) => { const px = lerp(1.25, 3.5, u), base = 1.62 + 0.38 * u * u; return [px, base + (up ? 0.34 : -0.34) * Math.sin(Math.PI * (0.15 + 0.85 * u)) * (1 - 0.55 * u)]; };
  x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(...M(i / 20, true)); for (let i = 20; i >= 0; i--) x.lineTo(...M(i / 20, false)); x.closePath();
  x.fillStyle = '#8a1e22'; x.fill(); x.lineWidth = lw * 1.2; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#fbf6e8';
  for (let i = 0; i < 9; i++) { const u0 = 0.04 + i * 0.105, u1 = u0 + 0.105; const [ax, ay] = M(u0, true), [bx, by] = M(u1, true), [cx] = M((u0 + u1) / 2, true);
    x.beginPath(); x.moveTo(ax, ay); x.lineTo(cx, (ay + by) / 2 - 0.2 * (1 - 0.5 * u0)); x.lineTo(bx, by); x.fill(); out(x, lw * 0.4);
    const [qx, qy] = M(u0, false), [rx, ry] = M(u1, false), [mx] = M((u0 + u1) / 2, false);
    x.beginPath(); x.moveTo(qx, qy); x.lineTo(mx, (qy + ry) / 2 + 0.18 * (1 - 0.5 * u0)); x.lineTo(rx, ry); x.fill(); out(x, lw * 0.4); }
  // water running off the iron as it comes up
  if (wet > 0) { x.strokeStyle = `rgba(225,248,255,${0.45 * wet})`; x.lineWidth = 0.03;
    for (let i = 0; i < 16; i++) { const px = -3.2 + i * 0.43, y0 = 3.4 - 0.5 * Math.abs(px) / 3.6, ph = (t * 1.6 + rnd(i)) % 1; x.beginPath(); x.moveTo(px, y0); x.lineTo(px + 0.02, y0 - 0.2 - 0.7 * ph * wet); x.stroke(); } }
  x.restore();
  hullPath(x); out(x, lw * 1.2);
  // the hatch: a brass collar on top, the glass dome ("the eye") on it; open: the dome swung back on its hinge
  const [hx, hy] = HATCH;
  if (open > 0.02) { x.beginPath(); x.ellipse(hx, hy, 0.55, 0.12, 0, 0, TAU); x.fillStyle = '#0e1410'; x.fill(); }
  if (!o.noLid) { // o.noLid: the open dome left out (the thumbnail, where it only cluttered the frame)
    x.save(); x.translate(hx - 0.58, hy); x.rotate(open * 1.75); x.translate(-(hx - 0.58), -hy);
    dome(x, hx, hy, { look, lookY, lw, t, closed: open < 0.5 });
    x.restore(); }
  collar(x, hx, hy, lw);
}
// the glass dome, like a big glass eyeball: pale shiny glass with a dark green lens in it that turns like a pupil
function dome(x, hx, hy, { look = 0, lookY = 0, lw = 0.05, closed = true } = {}) {
  const R = 0.56;
  x.beginPath(); x.arc(hx, hy, R, 0, Math.PI); x.closePath();
  const g = x.createRadialGradient(hx - 0.18, hy + 0.34, 0.04, hx, hy + 0.12, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#d6f2f8'); g.addColorStop(1, '#7fb6c8'); x.fillStyle = g; x.fill();
  if (closed) { // the lens: an iris and a pupil, like an eye
    const lx = hx + 0.2 * look, ly = hy + 0.25 + 0.07 * lookY;
    x.save(); x.beginPath(); x.arc(hx, hy, R - 0.03, 0, Math.PI); x.closePath(); x.clip();
    x.beginPath(); x.arc(lx, ly, 0.2, 0, TAU); x.fillStyle = '#2f7a3c'; x.fill(); out(x, lw * 0.6);
    x.beginPath(); x.arc(lx, ly, 0.105, 0, TAU); x.fillStyle = '#0a0d0a'; x.fill(); x.restore(); }
  x.beginPath(); x.ellipse(hx - 0.22, hy + 0.36, 0.09, 0.05, -0.5, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.95)'; x.fill();
  x.beginPath(); x.arc(hx, hy, R, 0, Math.PI); out(x, lw * 1.1);
}
function collar(x, hx, hy, lw = 0.05) {
  x.beginPath(); x.roundRect(hx - 0.7, hy - 0.2, 1.4, 0.24, 0.07); x.fillStyle = SUB.brass; x.fill(); out(x, lw);
  for (let i = 0; i < 6; i++) rivet(x, hx - 0.56 + i * 0.224, hy - 0.08, 0.028);
}
// the front of the hatch rim alone (a card just in front of Doom, so he stands IN the hatch)
export function rimFront(x, o = {}) { x.save(); x.translate(0, -HATCH[1] + 0.2); collar(x, HATCH[0] - HATCH[0], HATCH[1], o.lw ?? 0.05); x.restore(); }

// ------------------------------------------------------------------ the bomb: a little barrel of gunpowder with a clock in
// its side (card about 0.7 x 0.9 m). o.t: time (the hand ticks once a second), o.lw
export function bomb(x, o = {}) {
  const t = o.t || 0, lw = o.lw ?? 0.02;
  const bw = 0.3, top = 0.82;
  x.beginPath(); x.moveTo(-bw, 0.04); x.bezierCurveTo(-bw - 0.07, 0.3, -bw - 0.07, 0.56, -bw, top); x.lineTo(bw, top); x.bezierCurveTo(bw + 0.07, 0.56, bw + 0.07, 0.3, bw, 0.04); x.closePath();
  x.fillStyle = '#8a5a30'; x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(40,24,12,0.55)'; x.lineWidth = lw * 0.6; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 0.09, 0); x.quadraticCurveTo(i * 0.11, 0.43, i * 0.09, 0.9); x.stroke(); }
  for (const hy of [0.14, 0.7]) { x.fillStyle = '#3a3e44'; x.fillRect(-0.5, hy - 0.035, 1, 0.07); } x.restore();
  x.beginPath(); x.moveTo(-bw, 0.04); x.bezierCurveTo(-bw - 0.07, 0.3, -bw - 0.07, 0.56, -bw, top); x.lineTo(bw, top); x.bezierCurveTo(bw + 0.07, 0.56, bw + 0.07, 0.3, bw, 0.04); x.closePath(); out(x, lw * 1.2);
  x.beginPath(); x.ellipse(0, top, bw, 0.06, 0, 0, TAU); x.fillStyle = '#6a4424'; x.fill(); out(x, lw);
  // the clock face, its hand jumping once a second
  const cy = 0.42; x.beginPath(); x.arc(0, cy, 0.17, 0, TAU); x.fillStyle = SUB.brass; x.fill(); out(x, lw);
  x.beginPath(); x.arc(0, cy, 0.13, 0, TAU); x.fillStyle = '#fbf6e6'; x.fill(); out(x, lw * 0.6);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(Math.sin(a) * 0.1, cy + Math.cos(a) * 0.1); x.lineTo(Math.sin(a) * 0.125, cy + Math.cos(a) * 0.125); out(x, lw * 0.4); }
  const ha = Math.floor(t) * (TAU / 12) + 0.3; x.beginPath(); x.moveTo(0, cy); x.lineTo(Math.sin(ha) * 0.1, cy + Math.cos(ha) * 0.1); x.lineWidth = lw * 0.9; x.strokeStyle = '#a02020'; x.stroke();
  x.beginPath(); x.arc(0, cy, 0.015, 0, TAU); x.fillStyle = INK; x.fill();
}

// ------------------------------------------------------------------ the little rowing boat, side view, bow to +x
// (card 3.4 x 1.0 m; the gunwale at y 0.72)
export const BOAT_GW = 0.72;
export function rowboat(x, o = {}) {
  const lw = o.lw ?? 0.03;
  const hull = () => { x.beginPath(); x.moveTo(-1.55, 0.78); x.lineTo(1.4, 0.74); x.quadraticCurveTo(1.66, 0.8, 1.7, 0.92); x.quadraticCurveTo(1.55, 0.3, 0.9, 0.1); x.lineTo(-1.2, 0.12); x.quadraticCurveTo(-1.5, 0.2, -1.55, 0.78); x.closePath(); };
  // the far gunwale and the inside, then the near side
  x.beginPath(); x.moveTo(-1.5, 0.8); x.lineTo(1.4, 0.77); x.lineTo(1.4, 0.68); x.lineTo(-1.5, 0.7); x.closePath(); x.fillStyle = '#5a3a20'; x.fill();
  hull(); x.fillStyle = '#9a6a3c'; x.fill();
  x.save(); hull(); x.clip(); x.strokeStyle = 'rgba(50,30,14,0.55)'; x.lineWidth = lw * 0.6; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(-1.6, 0.12 + i * 0.14); x.quadraticCurveTo(0, 0.05 + i * 0.14, 1.7, 0.2 + i * 0.15); x.stroke(); }
  x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(-1.6, 0.66); x.lineTo(1.7, 0.62); x.lineTo(1.7, 0.7); x.lineTo(-1.6, 0.74); x.fill(); x.restore();
  hull(); out(x, lw * 1.2);
  for (const px of [-0.35, 0.55]) { x.beginPath(); x.rect(px - 0.04, 0.76, 0.08, 0.08); x.fillStyle = '#3a3e44'; x.fill(); out(x, lw * 0.5); }
}

// ------------------------------------------------------------------ the tower of water (card 8 x 26 m): o.u 0..1 since
// the bang: it shoots up (0..0.2), hangs, and falls back as spray (0.45..1)
export function waterTower(x, o = {}) {
  const u = clamp(o.u || 0), t = o.t || 0; if (u <= 0 || u >= 1) return;
  const up = E2(u / 0.2), fall = E2((u - 0.45) / 0.55), h = 24 * up * (1 - 0.55 * fall), w = 1.6 + 2.2 * fall;
  x.globalAlpha = 1 - 0.85 * fall;
  // the column: white water with blue-grey shading
  const g = x.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#9fc4d6'); g.addColorStop(0.4, '#ffffff'); g.addColorStop(1, '#b6d4e2'); x.fillStyle = g;
  x.beginPath(); x.moveTo(-w * 1.2, 0);
  for (let i = 0; i <= 12; i++) { const k = i / 12; x.lineTo(-w * (1.2 - 0.6 * k) - 0.3 * Math.sin(k * 9 + t * 3), h * k); }
  for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; x.lineTo(Math.cos(a) * w * 1.3 + 0.2 * Math.sin(i * 2.1 + t * 4), h + Math.sin(a) * 2.2 * up + 0.4 * Math.sin(i * 3.3)); }
  for (let i = 12; i >= 0; i--) { const k = i / 12; x.lineTo(w * (1.2 - 0.6 * k) + 0.3 * Math.sin(k * 8 + 1 + t * 3), h * k); }
  x.closePath(); x.fill(); x.lineWidth = 0.09; x.strokeStyle = '#3a7a9a'; x.stroke();
  // drops flying off the top
  x.fillStyle = '#f2fbff'; for (let i = 0; i < 40; i++) { const a = rnd(i) * Math.PI, v = 3 + 6 * rnd(i + 2), tt = clamp((u - 0.1) * 2.2), px = Math.cos(a) * v * tt * 1.4, py = h * 0.9 + Math.sin(a) * v * tt * 1.6 - 14 * tt * tt;
    if (tt <= 0 || py < 0) continue; x.beginPath(); x.ellipse(px, py, 0.14, 0.2, 0, 0, TAU); x.fill(); x.lineWidth = 0.03; x.stroke(); }
  // the ring of foam at its foot
  x.beginPath(); x.ellipse(0, 0.1, w * 2 + 3 * u, 0.6, 0, 0, TAU); x.fillStyle = 'rgba(240,250,255,0.9)'; x.fill();
  x.globalAlpha = 1;
}
// fish falling out of the sky (card w x h): o.u 0..1 through the shower, o.n fish, o.seed
export function fishRain(x, o = {}) {
  const u = o.u || 0, t = o.t || 0, n = o.n || 18, w = o.w || 12, h = o.h || 12, sd = o.seed || 0;
  for (let i = 0; i < n; i++) { const d = rnd(i + sd) * 0.6, k = u * 1.6 - d; if (k <= 0 || k >= 1) continue;
    const px = (rnd(i * 3 + sd + 1) - 0.5) * w * 0.9, py = h * (1 - k), cols = ['#f08a3a', '#f2d050', '#8fd0e8', '#c0c8d0'];
    fish(x, px, py, 2.2 + rnd(i + 7) * 1.4, rnd(i + 5) * TAU + t * (1 + rnd(i)), Math.sin(t * 16 + i) * 0.6, cols[i % 4]); }
}
// water squirting up through a crack in the floor, a puddle spreading (card 1.0 x 1.0): o.u how much
export function leak(x, o = {}) {
  const t = o.t || 0, u = clamp(o.u ?? 1);
  x.beginPath(); x.ellipse(0, 0.01, 0.12 + 0.34 * u, 0.03 + 0.07 * u, 0, 0, TAU); x.fillStyle = 'rgba(90,170,225,0.85)'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = 'rgba(220,245,255,0.9)'; x.stroke();
  x.strokeStyle = INK; x.lineWidth = 0.018; x.beginPath(); x.moveTo(-0.2, 0.012); x.lineTo(0.2, 0.012); x.stroke();
  if (u > 0.05) { const hgt = 0.14 + 0.36 * u * (0.85 + 0.15 * Math.sin(t * 13));
    x.beginPath(); x.moveTo(-0.012, 0.01); x.quadraticCurveTo(-0.02, hgt * 0.7, 0.005 + 0.01 * Math.sin(t * 9), hgt); x.quadraticCurveTo(0.03, hgt * 0.7, 0.014, 0.01); x.closePath(); x.fillStyle = 'rgba(200,236,255,0.95)'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = '#3a8ac0'; x.stroke();
    x.fillStyle = 'rgba(180,225,250,0.95)'; for (let i = 0; i < 8; i++) { const ph = (t * 1.8 + rnd(i)) % 1, a = (rnd(i + 2) - 0.5) * 2.2; x.beginPath(); x.arc(Math.sin(a) * 0.3 * ph, hgt * (1 - ph * ph) * 0.95, 0.016, 0, TAU); x.fill(); } }
}
// a line of bubbles and foam on the sea (flat card, w x 2.4, the head at +x): o.t, o.len 0..1 of the trail shown, o.fade
export function trail(x, o = {}) {
  const t = o.t || 0, len = clamp(o.len ?? 1), w = o.w || 14, a = 1 - clamp(o.fade || 0);
  // a soft streak of foam along the line (so it reads from the deck), the bubbles on it
  const g = x.createLinearGradient(w / 2, 0, w / 2 - w * len, 0); g.addColorStop(0, `rgba(255,255,255,${0.55 * a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.beginPath(); x.moveTo(w / 2 + 0.3, 0); x.quadraticCurveTo(w / 2, 0.35, w / 2 - w * len, 0.6); x.lineTo(w / 2 - w * len, -0.6); x.quadraticCurveTo(w / 2, -0.35, w / 2 + 0.3, 0); x.fillStyle = g; x.fill();
  for (let i = 0; i < 70; i++) { const u = i / 70; if (u > len) continue; const px = w / 2 - u * w, spread = 0.2 + 0.9 * u, py = (rnd(i) - 0.5) * spread, ph = (t * (0.8 + rnd(i + 4)) + rnd(i + 9)) % 1, r = 0.06 + 0.12 * rnd(i + 2) * (1 - 0.5 * u);
    x.globalAlpha = a * (1 - u * 0.85) * (0.4 + 0.5 * Math.sin(ph * Math.PI)); x.beginPath(); x.arc(px, py, r * 0.6 * (0.6 + 0.6 * ph), 0, TAU); x.fillStyle = 'rgba(255,255,255,0.3)'; x.fill(); x.lineWidth = 0.02; x.strokeStyle = 'rgba(255,255,255,0.85)'; x.stroke(); }
  x.globalAlpha = 1;
}
// bubbles rising (card): n bubbles from the bottom middle
export function bubbles(x, o = {}) {
  const t = o.t || 0, n = o.n || 10, h = o.h || 1.6, sp = o.spread || 0.2;
  x.strokeStyle = 'rgba(240,252,255,0.9)'; x.fillStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 0.012 * (o.s || 1);
  for (let i = 0; i < n; i++) { const u = (t * (0.45 + 0.3 * rnd(i)) + rnd(i + 3)) % 1, px = 0.12 * Math.sin(u * 9 + i) * (sp / 0.2) + (rnd(i + 8) - 0.5) * sp, r = (0.02 + 0.035 * rnd(i + 1) + 0.02 * u) * (o.s || 1);
    x.globalAlpha = Math.sin(u * Math.PI); x.beginPath(); x.arc(px, u * h, r, 0, TAU); x.fill(); x.stroke(); }
  x.globalAlpha = 1;
}
// a cartoon swearing bubble: #@$%! (the captain's answer we can't put in the video)
export function grawlix(x, o = {}) {
  const t = o.t || 0, s = o.s || 1;
  x.save(); x.scale(s, s);
  x.beginPath(); x.ellipse(0, 0.55, 0.62, 0.36, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); out(x, 0.025);
  x.beginPath(); x.moveTo(-0.22, 0.25); x.lineTo(-0.42, 0.02); x.lineTo(-0.05, 0.22); x.fillStyle = '#ffffff'; x.fill(); out(x, 0.025);
  x.beginPath(); x.ellipse(0, 0.55, 0.6, 0.34, 0, 0, TAU); x.fill();
  const syms = ['#', '@', '$', '%', '!'], cols = ['#c0392b', '#2a6ad0', '#2a8a3a', '#a040c0', '#c0392b'];
  x.scale(1, -1); x.font = '700 0.3px Anton'; x.textAlign = 'center'; x.textBaseline = 'middle';
  syms.forEach((c, i) => { const j = Math.floor(t * 8 + i * 3) % 5; x.fillStyle = cols[j]; x.save(); x.translate(-0.4 + i * 0.2, -0.55 + 0.03 * Math.sin(t * 20 + i)); x.rotate(0.15 * Math.sin(i * 2 + t * 10)); x.fillText(syms[(i + j) % 5], 0, 0); x.restore(); });
  x.restore();
}

// ------------------------------------------------------------------ inside the submarine (a backdrop, 8 x 4.5 m, centred):
// curved iron walls in the dark, rivets, pipes, three dials glowing green with foxfire, a round porthole on the sea,
// the floor grate. o.t, o.glow 0..1, o.water: water level rising (0) in the porthole's view, o.shake
export function subInside(x, o = {}) {
  const t = o.t || 0, glow = o.glow ?? 1, W = 8, H = 4.5;
  // the dark iron room
  const g = x.createRadialGradient(0, 2.3, 0.3, 0, 2.3, 5); g.addColorStop(0, '#2c3a34'); g.addColorStop(0.6, '#18211d'); g.addColorStop(1, '#090d0b'); x.fillStyle = g; x.fillRect(-W / 2, 0, W, H);
  // the curved ribs of the hull
  const rib = (px, w) => { x.beginPath(); x.moveTo(px * 0.8, 0); x.quadraticCurveTo(px * 1.12, 2.25, px * 0.8, 4.5); x.lineWidth = w; x.stroke(); };
  for (const px of [-3.4, -1.7, 1.7, 3.4]) { x.strokeStyle = '#0a0e0c'; rib(px, 0.16); x.strokeStyle = '#3a4a42'; rib(px + 0.05, 0.05);
    for (let k = 0; k < 9; k++) { const u = k / 8, ry = u * 4.5, rx = px * 0.8 + px * 0.32 * 4 * u * (1 - u) * 0.95 + 0.14; x.beginPath(); x.arc(rx, ry, 0.03, 0, TAU); x.fillStyle = '#4a5a52'; x.fill(); } }
  // pipes along the ceiling, a valve wheel
  x.lineWidth = 0.12; x.strokeStyle = '#5a4a2a'; x.beginPath(); x.moveTo(-4, 4.0); x.bezierCurveTo(-1, 4.25, 1, 4.25, 4, 3.95); x.stroke(); x.lineWidth = 0.03; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(-2.4, 3.5, 0.26, 0, TAU); x.lineWidth = 0.06; x.strokeStyle = '#a03030'; x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; x.beginPath(); x.moveTo(-2.4, 3.5); x.lineTo(-2.4 + Math.cos(a) * 0.26, 3.5 + Math.sin(a) * 0.26); x.stroke(); }
  // the porthole on the sea (right)
  const px = 2.45, py = 2.55; x.beginPath(); x.arc(px, py, 0.62, 0, TAU); x.fillStyle = SUB.brass; x.fill(); out(x, 0.04);
  x.save(); x.beginPath(); x.arc(px, py, 0.5, 0, TAU); x.clip(); const wg = x.createLinearGradient(0, py + 0.5, 0, py - 0.5); wg.addColorStop(0, '#3aa0b0'); wg.addColorStop(1, '#0a4a5a'); x.fillStyle = wg; x.fillRect(px - 0.6, py - 0.6, 1.2, 1.2);
  x.strokeStyle = 'rgba(230,250,255,0.8)'; x.lineWidth = 0.015; for (let i = 0; i < 7; i++) { const u = (t * 0.5 + rnd(i)) % 1; x.beginPath(); x.arc(px - 0.3 + 0.6 * rnd(i + 3), py - 0.5 + u, 0.02 + 0.02 * rnd(i), 0, TAU); x.stroke(); }
  x.restore(); x.beginPath(); x.arc(px, py, 0.5, 0, TAU); out(x, 0.03);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; x.beginPath(); x.arc(px + Math.cos(a) * 0.56, py + Math.sin(a) * 0.56, 0.03, 0, TAU); x.fillStyle = '#6a5020'; x.fill(); }
  // the three dials, glowing with foxfire
  for (const [dx, dy, r] of [[-2.0, 2.4, 0.3], [-1.25, 2.75, 0.24], [-2.05, 1.75, 0.22]]) {
    const gl = x.createRadialGradient(dx, dy, 0, dx, dy, r * 3); gl.addColorStop(0, `rgba(120,255,140,${0.35 * glow})`); gl.addColorStop(1, 'rgba(120,255,140,0)'); x.fillStyle = gl; x.fillRect(dx - r * 3, dy - r * 3, r * 6, r * 6);
    x.beginPath(); x.arc(dx, dy, r, 0, TAU); x.fillStyle = '#121a14'; x.fill(); x.lineWidth = 0.05; x.strokeStyle = SUB.brass; x.stroke();
    x.strokeStyle = `rgba(150,255,160,${0.4 + 0.6 * glow})`; x.lineWidth = 0.02; for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; x.beginPath(); x.moveTo(dx + Math.sin(a) * r * 0.7, dy + Math.cos(a) * r * 0.7); x.lineTo(dx + Math.sin(a) * r * 0.88, dy + Math.cos(a) * r * 0.88); x.stroke(); }
    const na = -1.6 + 1.2 * Math.sin(t * 0.7 + dx * 3); x.lineWidth = 0.03; x.beginPath(); x.moveTo(dx, dy); x.lineTo(dx + Math.sin(na) * r * 0.75, dy + Math.cos(na) * r * 0.75); x.stroke(); }
  // the floor: an iron grate and the tank under it
  x.fillStyle = '#121714'; x.fillRect(-W / 2, 0, W, 0.35); x.strokeStyle = '#2a3430'; x.lineWidth = 0.04; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(-4 + i * 0.32, 0); x.lineTo(-3.9 + i * 0.32, 0.35); x.stroke(); }
}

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
// top with little windows; the propeller in front, another on top, the screw, the rudder. o.cut: show the inside
function turtle(c, o = {}) {
  const t = o.t || 0, cut = o.cut || 0, lw = o.lw ?? 0.04, water = o.water ?? 0;
  const egg = () => { c.beginPath(); c.ellipse(0, 0, 0.95, 1.2, 0, 0, TAU); };
  // propellers: front (to +x) and top
  c.save(); c.translate(1.25, 0.25); const pa = t * (o.crank ? 8 : 1.5); for (let i = 0; i < 2; i++) { const s = Math.sin(pa + i * Math.PI); c.beginPath(); c.ellipse(0, s * 0.2, 0.06, 0.24 * Math.abs(s) + 0.04, 0, 0, TAU); c.fillStyle = '#8a8070'; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke(); } c.restore();
  c.beginPath(); c.moveTo(0.85, 0.25); c.lineTo(1.25, 0.25); c.lineWidth = lw * 1.5; c.strokeStyle = INK; c.stroke();
  // the rudder behind
  path(c, [[-0.9, 0.2], [-1.4, 0.4], [-1.4, -0.5], [-0.9, -0.35]]); c.fillStyle = '#8a6a3a'; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  // the screw on top (o.screw highlights it)
  c.beginPath(); c.rect(0.35, 1.02, 0.08, 0.55); c.fillStyle = o.screw ? '#d04030' : '#6a6a6a'; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke();
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0.31, 1.08 + i * 0.08); c.lineTo(0.47, 1.12 + i * 0.08); c.stroke(); }
  egg(); c.fillStyle = '#8a6438'; c.fill();
  c.save(); egg(); c.clip(); c.strokeStyle = 'rgba(40,24,10,0.55)'; c.lineWidth = lw * 0.6; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 0.22, -1.3); c.quadraticCurveTo(i * 0.28, 0, i * 0.22, 1.3); c.stroke(); }
  c.fillStyle = '#3a3e44'; for (const hy of [-0.75, 0, 0.75]) c.fillRect(-1, hy - 0.05, 2, 0.1);
  if (cut > 0) { // the cutaway: the inside, a seat, the tank at the bottom (water level), the pump, the crank, dials
    c.globalAlpha = cut; c.fillStyle = '#2a1e14'; c.beginPath(); c.ellipse(0, 0, 0.82, 1.07, 0, 0, TAU); c.fill();
    c.fillStyle = '#4a3a2a'; c.fillRect(-0.8, -1.1, 1.6, 0.45); c.fillStyle = '#3aa0c8'; c.fillRect(-0.8, -1.1, 1.6, 0.45 * clamp(water));
    if (o.hi === 'tank') { c.lineWidth = lw * 2; c.strokeStyle = '#ffd040'; c.strokeRect(-0.8, -1.1, 1.6, 0.45); }
    // the man inside: on a seat, hands on the crank, a foot on the valve
    c.save(); c.scale(1, -1); person(c, -0.1, 0.62, 0.62, { arms: o.crank ? 'crank' : 'front', t, coat: '#3a4a7a' }); c.restore();
    c.beginPath(); c.arc(0.55, 0.25, 0.09, 0, TAU); c.lineWidth = lw; c.strokeStyle = '#c8a040'; c.stroke();
    if (o.hi === 'pump') { c.fillStyle = '#c8c0b0'; c.fillRect(-0.62, -0.65, 0.08, 0.9); c.lineWidth = lw * 2; c.strokeStyle = '#ffd040'; c.strokeRect(-0.66, -0.68, 0.16, 0.96); }
    if (o.fox) for (const [dx, dy] of [[0.3, 0.75], [0.5, 0.6]]) { const g = c.createRadialGradient(dx, dy, 0, dx, dy, 0.2); g.addColorStop(0, 'rgba(140,255,150,0.95)'); g.addColorStop(1, 'rgba(140,255,150,0)'); c.fillStyle = g; c.fillRect(dx - 0.2, dy - 0.2, 0.4, 0.4); c.beginPath(); c.arc(dx, dy, 0.06, 0, TAU); c.fillStyle = '#b8ffc0'; c.fill(); }
    c.globalAlpha = 1; }
  c.restore();
  egg(); c.lineWidth = lw * 1.4; c.strokeStyle = INK; c.stroke();
  // the brass top with little windows
  c.beginPath(); c.ellipse(-0.05, 1.18, 0.4, 0.22, 0, Math.PI, 0, true); c.fillStyle = '#c9a043'; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  for (const wx of [-0.25, -0.05, 0.15]) { c.beginPath(); c.arc(wx, 1.24, 0.05, 0, TAU); c.fillStyle = '#bfe8f2'; c.fill(); c.lineWidth = lw * 0.5; c.stroke(); }
}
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

// the coast of North America in 1776: New York, the Kestrel's dotted course
function map1776(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#7fc8e2', '#4aa8cc');
  x.strokeStyle = 'rgba(255,255,255,0.16)'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0, 90 * i); x.lineTo(W0, 90 * i); x.moveTo(160 * i, 0); x.lineTo(160 * i, H0); x.stroke(); }
  path(x, [[0, 0], [1500, 0], [1380, 120], [1250, 200], [1150, 330], [1020, 420], [930, 470], [880, 560], [800, 640], [760, 760], [700, 880], [600, 1000], [560, 1080], [0, 1080]]); x.fillStyle = '#9ccc6a'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  path(x, [[960, 440], [1180, 400], [1240, 420], [1000, 470]]); x.fill(); x.stroke();   // Long Island
  x.beginPath(); x.arc(930, 455, 16, 0, TAU); x.fillStyle = '#c0392b'; x.fill(); x.lineWidth = 5; x.stroke();
  ptext(x, 'NEW YORK', 760, 400, 70, { color: '#2a4a1a', font: 'FellSC', weight: 400 }); ptext(x, 'NORTH AMERICA', 360, 300, 84, { color: '#3a5a1e', font: 'FellSC', weight: 400 });
  ptext(x, 'ATLANTIC OCEAN', 1500, 990, 70, { color: '#fff', font: 'FellSC', weight: 400, outline: '#1e6a8a' }); ptext(x, '1776', 1640, 190, 110, { color: '#fff', font: 'Pirata', weight: 400, outline: INK });
  x.save(); x.setLineDash([22, 18]); x.strokeStyle = '#c0392b'; x.lineWidth = 9; x.beginPath(); const P = (u) => [lerp(1000, 1080, u), lerp(1040, 560, u) + 40 * Math.sin(u * 3)]; x.moveTo(...P(0)); for (let i = 1; i <= 60 * k; i++) x.lineTo(...P(i / 60)); x.stroke(); x.restore();
  const [sx, sy] = P(k); x.save(); x.translate(sx, sy); x.rotate(0.03 * Math.sin(t * 2)); warship(x, 0, 0, 2.2, { hull: '#5a3a22' }); x.restore();
}
// boats under the water through the years: a timeline
function timeline(x, o) {
  const t = o.t || 0, k = clamp(o.k ?? 1); sky(x, '#bfeaf6', '#e8f8fb');
  const y = 640, X = (yr) => lerp(220, 1720, (yr - 1600) / 200);
  x.lineWidth = 14; x.strokeStyle = INK; x.beginPath(); x.moveTo(X(1600), y); x.lineTo(X(1800), y); x.stroke();
  const mark = (yr, label, d, f) => { if (k < d) return; x.globalAlpha = clamp((k - d) * 5); const px = X(yr); x.lineWidth = 7; x.beginPath(); x.moveTo(px, y - 24); x.lineTo(px, y + 24); x.strokeStyle = INK; x.stroke(); ptext(x, label, px, y + 90, 64, { color: INK }); f && f(px); x.globalAlpha = 1; };
  mark(1620, '1620', 0, (px) => { x.save(); x.translate(px, y - 170); x.fillStyle = '#7a5a3a'; x.beginPath(); x.ellipse(0, 0, 120, 40, 0, 0, TAU); x.fill(); out(x, 6); x.restore(); });
  mark(1775, '1775', 0.35, (px) => inPic(x, px, y - 200, 75, (c) => turtle(c, { t })));
  if (o.q) mark(1776, '', 0.6, (px) => ptext(x, '?', px + 110, y - 260, 200, { color: '#c0392b', font: 'Anton', weight: 400, outline: INK }));
  if (k > 0.2 && o.ago) lab(x, '400 YEARS AGO', X(1620) + 60, 200, 86);
}
// 1620: Drebbel's leather-covered rowing boat under the Thames; London on the bank; the king (o.king) or the king inside (o.ride)
function drebbel(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'THE RIVER THAMES · 1620');
  // the river: a cut through the water, the boat under it
  x.fillStyle = 'rgba(90,130,140,0.55)'; x.fillRect(60, 520, W0 - 120, 480); x.strokeStyle = 'rgba(60,90,100,0.8)'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(60 + i * 30, 520 + 6 * Math.sin(i * 0.8 + t)); x.stroke();
  // the bank and London: rooftops and a church spire
  x.fillStyle = '#b8a070'; x.fillRect(60, 430, W0 - 120, 90); for (let i = 0; i < 14; i++) { const bx = 100 + i * 125, bh = 80 + 60 * rnd(i); x.fillStyle = '#d8c8a0'; x.fillRect(bx, 430 - bh, 90, bh); x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(bx, 430 - bh, 90, bh); path(x, [[bx - 8, 430 - bh], [bx + 45, 380 - bh], [bx + 98, 430 - bh]]); x.fillStyle = '#9a5a3a'; x.fill(); x.stroke(); }
  path(x, [[1500, 430], [1500, 250], [1530, 120], [1560, 250], [1560, 430]]); x.fillStyle = '#d8c8a0'; x.fill(); out(x, 4);
  // the boat: a long wooden hull covered in leather, oars out through leather sleeves, rowing
  const bx = lerp(560, 1100, k), by = 760; x.save(); x.translate(bx, by);
  x.beginPath(); x.ellipse(0, 0, 330, 95, 0, 0, TAU); x.fillStyle = '#6a4424'; x.fill(); out(x, 6);
  x.strokeStyle = 'rgba(30,18,8,0.6)'; x.lineWidth = 3; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * 70, -90); x.quadraticCurveTo(i * 80, 0, i * 70, 90); x.stroke(); }
  for (let i = 0; i < 6; i++) { const ox = -220 + i * 90, a = 0.5 * Math.sin(t * 2.5 + i * 0.3); x.save(); x.translate(ox, 70); x.rotate(0.5 + a * 0.3); x.fillStyle = '#c8a070'; x.fillRect(-5, 0, 10, 170); x.beginPath(); x.ellipse(0, 175, 16, 40, 0, 0, TAU); x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(-5, 0, 10, 170); x.restore(); }
  if (o.ride) { x.save(); x.beginPath(); x.ellipse(0, -10, 140, 60, 0, 0, TAU); x.fillStyle = '#2a1e14'; x.fill(); x.clip(); person(x, -20, 110, 80, { crown: true, coat: '#7a2a8a', arms: 'down' }); person(x, 80, 120, 70, { coat: '#3a3a3a' }); x.restore(); x.beginPath(); x.ellipse(0, -10, 140, 60, 0, 0, TAU); out(x, 5); }
  x.restore();
  for (let i = 0; i < 8; i++) { const u = (t * 0.4 + rnd(i)) % 1; x.beginPath(); x.arc(bx - 200 + rnd(i + 3) * 400, lerp(650, 530, u), 6 + 6 * rnd(i), 0, TAU); x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.8)'; x.stroke(); }
  // people on the bank watching; the king with his crown (o.king)
  for (let i = 0; i < 5; i++) person(x, 300 + i * 120 + (i > 2 ? 600 : 0), 470, 34, { coat: ['#5a3a2a', '#3a4a6a', '#6a5a3a', '#4a3a5a', '#3a5a3a'][i], arms: i === 1 ? 'point' : 'down', hat: i % 2 ? '#2a2420' : null });
  if (o.king || o.ride) { person(x, 960, 470, 44, { crown: !o.ride, coat: '#7a2a8a', arms: o.ride ? 'down' : 'point', wig: true }); if (!o.ride) old(x, 'KING JAMES I', 960, 290, 54); }
  old(x, 'CORNELIS DREBBEL', 330, 960, 60);
}
// 1775: David Bushnell, a student at Yale, and his Turtle
function bushnell(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'THE TURTLE · 1775');
  inPic(x, 1150, 610, 270, (c) => turtle(c, { t }));
  person(x, 560, 900, 230, { coat: '#3a4a6a', arms: 'point', t, wig: true });
  x.save(); x.translate(560, 900); x.fillStyle = '#7a2a2a'; x.fillRect(-140, -330, 90, 110); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(-140, -330, 90, 110); x.restore();   // his books under his arm
  old(x, 'DAVID BUSHNELL', 560, 990, 62);
  if (o.plain) { x.lineWidth = 10; x.strokeStyle = '#c0392b'; for (const [cx, cy, r] of [[1150, 290, 80], [1450, 560, 90]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(cx - r * 0.7, cy - r * 0.7); x.lineTo(cx + r * 0.7, cy + r * 0.7); x.stroke(); }
    ptext(x, 'no eye', 1150, 180, 58, { color: '#c0392b' }); ptext(x, 'no teeth', 1450, 440, 58, { color: '#c0392b' }); }
}
// how the Turtle worked: a cutaway in the sea. o.mode: 'tank', 'dive', 'pump', 'crank', 'fox', 'screw'
function turtleCut(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), m = o.mode || 'tank';
  const dark = m === 'fox';
  sky(x, dark ? '#0a1a20' : '#cfeef8', dark ? '#06121a' : '#e8f8fb', 260); seaBand(x, 260, dark ? '#0c2a34' : '#5ac0d8', dark ? '#041018' : '#0a4e7a', t);
  const water = m === 'dive' ? E2(k) : m === 'pump' ? 1 - E2(k) : m === 'tank' ? 0.2 : 0.4;
  const y = m === 'dive' ? lerp(330, 640, E2(k)) : m === 'pump' ? lerp(640, 330, E2(k)) : 560, xx = m === 'crank' ? lerp(700, 1200, k) : 960;
  inPic(x, xx, y, 270, (c) => turtle(c, { t, cut: 1, water, hi: m === 'tank' || m === 'dive' ? 'tank' : m === 'pump' ? 'pump' : null, crank: m === 'crank', fox: m === 'fox', screw: m === 'screw' }));
  if (m === 'dive') { arrow(x, 1400, 380, 1400, 700, '#c0392b', 18); lab(x, 'WATER IN = DOWN', 960, 150, 84); }
  if (m === 'pump') { arrow(x, 1400, 700, 1400, 380, '#2a8a3a', 18); lab(x, 'PUMP IT OUT = UP', 960, 150, 84); }
  if (m === 'tank') lab(x, 'THE TANK', 960, 150, 90);
  if (m === 'crank') lab(x, 'A CRANK FOR AN ENGINE', 960, 150, 84);
  if (m === 'screw') lab(x, 'THE SCREW', 960, 150, 90);
  if (m === 'fox') ptext(x, 'FOXFIRE', 960, 150, 90, { color: '#b8ffc0', outline: INK });
}
// foxfire: glowing fungus on a rotten log in the dark woods
function foxfire(x, o) {
  const t = o.t || 0; sky(x, '#050a08', '#0c1a12');
  x.fillStyle = '#2a1e14'; x.beginPath(); x.ellipse(960, 760, 720, 150, -0.05, 0, TAU); x.fill(); out(x, 6);
  for (let i = 0; i < 40; i++) { const px = 340 + rnd(i) * 1240, py = 700 + rnd(i + 3) * 120, r = 14 + 26 * rnd(i + 5), p = 0.75 + 0.25 * Math.sin(t * 1.5 + i);
    const g = x.createRadialGradient(px, py, 0, px, py, r * 3); g.addColorStop(0, `rgba(140,255,150,${0.5 * p})`); g.addColorStop(1, 'rgba(140,255,150,0)'); x.fillStyle = g; x.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
    x.beginPath(); x.ellipse(px, py, r, r * 0.45, 0, Math.PI, 0); x.fillStyle = `rgba(190,255,190,${p})`; x.fill(); }
  ptext(x, 'FOXFIRE: A FUNGUS THAT GLOWS', 960, 200, 84, { color: '#b8ffc0', outline: INK });
}
// 30 minutes of air: a clock running down (o.k), the bubble of air shrinking
function air30(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#56cfe4', '#0d5c92');
  const cx = 960, cy = 560, R = 300; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#fbf6e6'; x.fill(); out(x, 14);
  x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R - 20, -Math.PI / 2, -Math.PI / 2 + TAU * (0.5 - 0.5 * k)); x.closePath(); x.fillStyle = k > 0.8 ? '#e05040' : '#7ad0f0'; x.fill();
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(cx + Math.sin(a) * (R - 40), cy - Math.cos(a) * (R - 40)); x.lineTo(cx + Math.sin(a) * (R - 10), cy - Math.cos(a) * (R - 10)); out(x, 8); }
  const ha = TAU * (0.5 - 0.5 * k); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(ha) * (R - 60), cy - Math.cos(ha) * (R - 60)); out(x, 16); x.beginPath(); x.arc(cx, cy, 20, 0, TAU); x.fillStyle = INK; x.fill();
  lab(x, '30 MINUTES OF AIR', 960, 140, 96);
}
// the plan: under an enemy ship, the screw in its bottom, the bomb hanging off it on a rope
function plan(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#cfeef8', '#e8f8fb', 300); seaBand(x, 300, '#5ac0d8', '#0a4e7a', t);
  warship(x, 960, 230, 22, {});
  inPic(x, 900, 690, 190, (c) => turtle(c, { t, screw: true }));
  if (k > 0.3) { x.strokeStyle = '#d8c8a0'; x.lineWidth = 6; x.beginPath(); x.moveTo(980, 380); x.quadraticCurveTo(1150, 470, 1240, 560); x.stroke();
    inPic(x, 1250, 650, 120, (c) => bomb(c, { t, lw: 0.03 })); }
  lab(x, 'SCREW IN. LEAVE THE BOMB.', 960, 1000, 80);
}
// the bomb: a barrel of gunpowder with a clock inside; at the end, boom
function bombCut(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#ffd56a', '#ffb44a');
  const boom = k > 0.85; if (boom) { sky(x, '#fff6c0', '#ffd070'); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; x.beginPath(); x.moveTo(960, 560); x.lineTo(960 + Math.cos(a) * 1200, 560 + Math.sin(a) * 1200); x.lineTo(960 + Math.cos(a + 0.12) * 1200, 560 + Math.sin(a + 0.12) * 1200); x.fillStyle = i % 2 ? '#ffb020' : '#ff6a20'; x.fill(); } lab(x, 'BOOM!', 960, 560, 260); return; }
  inPic(x, 960, 960, 900, (c) => bomb(c, { t, lw: 0.012 }));
  x.save(); x.beginPath(); x.rect(700, 720, 160, 200); x.fillStyle = '#2a2a2a'; x.fill(); for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(710 + rnd(i) * 140, 730 + rnd(i + 1) * 180, 6, 0, TAU); x.fillStyle = '#4a4a4a'; x.fill(); } x.restore();
  lab(x, 'GUNPOWDER', 600, 640, 70); lab(x, 'A CLOCK', 1360, 420, 70); arrow(x, 1280, 450, 1060, 540, INK, 12);
}
// Isaac Newton, 1687: every push comes with an equal push back
function newton(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); parchment(x); paper(x, 'ISAAC NEWTON · 1687');
  person(x, 460, 900, 260, { coat: '#3a2a3a', wig: true, arms: 'front', t });
  x.save(); x.translate(640, 560); x.rotate(-0.1); x.fillStyle = '#6a2a1a'; x.fillRect(0, 0, 200, 260); x.lineWidth = 5; x.strokeStyle = INK; x.strokeRect(0, 0, 200, 260); x.fillStyle = '#e8c040'; x.font = '400 30px FellSC'; x.textAlign = 'center'; x.fillText('PRINCIPIA', 100, 120); x.restore();
  // two boxes on ice pushing apart
  const d = 60 + 160 * E2(k); x.fillStyle = '#7ab0e0'; x.fillRect(1000, 640, 800, 30);
  x.fillStyle = '#d88a4a'; x.fillRect(1400 - d - 160, 480, 160, 160); x.fillStyle = '#4a9a5a'; x.fillRect(1400 + d, 480, 160, 160); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(1400 - d - 160, 480, 160, 160); x.strokeRect(1400 + d, 480, 160, 160);
  arrow(x, 1400 - d - 30, 450, 1400 - d - 200, 450, '#c0392b', 14); arrow(x, 1400 + d + 30, 450, 1400 + d + 200, 450, '#c0392b', 14);
  lab(x, 'PUSH = PUSH BACK', 1400, 320, 80);
}
// walking and swimming: you push back, it pushes you forward. o.mode 'walk' or 'swim'
function walkSwim(x, o) {
  const t = o.t || 0, m = o.mode || 'walk';
  if (m === 'walk') { sky(x, '#bfeaf6', '#e8f8fb'); x.fillStyle = '#9ccc6a'; x.fillRect(0, 800, W0, 280); x.lineWidth = 6; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, 800); x.lineTo(W0, 800); x.stroke();
    person(x, 900, 800, 260, { coat: '#3a6aa0', walk: 1, t, dir: 1 }); arrow(x, 880, 850, 620, 850, '#c0392b', 16); arrow(x, 1000, 560, 1300, 560, '#2a8a3a', 18);
    lab(x, 'YOU PUSH THE GROUND BACK', 760, 960, 62); lab(x, 'IT PUSHES YOU FORWARD', 1160, 460, 66); return; }
  sky(x, '#4ec2da', '#0a4a80'); const s = Math.sin(t * 4);
  x.save(); x.translate(960, 560); x.rotate(Math.PI / 2); person(x, 0, 200, 220, { coat: '#3a6aa0', arms: 'up', t }); x.restore();
  arrow(x, 700, 620 + 30 * s, 420, 620 + 30 * s, '#c0392b', 16); arrow(x, 1180, 500, 1480, 500, '#2a8a3a', 18);
  lab(x, 'YOU PUSH THE WATER BACK', 760, 820, 62); lab(x, 'IT PUSHES YOU ALONG', 1300, 400, 66);
}
// on land the ground holds you still; under the sea nothing holds the submarine. o.mode 'land' / 'sea'
function pushAway(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0), m = o.mode || 'sea';
  if (m === 'land') { sky(x, '#bfeaf6', '#e8f8fb'); x.fillStyle = '#9ccc6a'; x.fillRect(0, 860, W0, 220); x.fillStyle = '#7a5a3a'; x.fillRect(200, 220, 1520, 70); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(200, 220, 1520, 70);
    person(x, 960, 860, 300, { coat: '#3a6aa0', arms: 'up', t }); arrow(x, 1180, 600, 1180, 320, '#c0392b', 16); arrow(x, 1260, 330, 1260, 840, '#2a8a3a', 16);
    lab(x, 'THE GROUND HOLDS YOU', 960, 980, 70); return; }
  sky(x, '#4ec2da', '#0a4a80'); x.fillStyle = '#5a3a22'; x.beginPath(); x.ellipse(960, 120, 1100, 200, 0, 0, Math.PI); x.fill(); out(x, 6);
  const bob = 40 * Math.max(0, Math.sin(t * 2.4)), y = lerp(560, 720, E2(k)) + bob;
  inPic(x, 960, y + 260, 70, (c) => doomSub(c, { t, open: 0, glow: 1, spin: t * 6, drill: 1 }));
  arrow(x, 1120, y - 40, 1120, 330, '#c0392b', 16); arrow(x, 800, y - 60, 800, y + 220, '#2a8a3a', 16);
  lab(x, 'NOTHING TO HOLD ON TO', 960, 1000, 76);
}
// 3 miles an hour: as fast as you walk
function speed(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfeaf6', '#e8f8fb', 620); seaBand(x, 620, '#5ac0d8', '#0a4e7a', t);
  x.fillStyle = '#e8d8a8'; x.fillRect(0, 560, W0, 70); x.lineWidth = 5; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, 560); x.lineTo(W0, 560); x.stroke();
  const px = lerp(300, 1500, k); person(x, px, 600, 160, { coat: '#c0392b', walk: 1, t, dir: 1 });
  inPic(x, px - 40, 830, 110, (c) => turtle(c, { t, crank: true }));
  lab(x, '3 MILES AN HOUR', 960, 120, 96); ptext(x, '= WALKING', 960, 215, 64, { color: '#fff', outline: INK });
}
// New York Harbor, September 1776, at night: the warships with their lanterns, the Turtle and Ezra Lee climbing in
function harbor(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#0a1428', '#1e3050', 560); seaBand(x, 560, '#16304a', '#081424', t, 'rgba(180,200,255,0.15)');
  x.fillStyle = '#fff8e0'; for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(rnd(i) * W0, rnd(i + 1) * 480, 2 + 2 * rnd(i + 2), 0, TAU); x.fill(); }
  x.beginPath(); x.arc(1700, 300, 60, 0, TAU); x.fillStyle = '#f8f0d0'; x.fill();
  x.fillStyle = '#0c1820'; path(x, [[0, 560], [0, 470], [300, 450], [600, 480], [700, 540], [800, 560]]); x.fill();
  warship(x, 1250, 540, 13, { lights: true, furled: true, sail: '#3a4050', hull: '#14181e', band: '#3a3010' }); warship(x, 1700, 520, 8, { lights: true, furled: true, sail: '#3a4050', hull: '#14181e', band: '#3a3010' });
  inPic(x, 520, 650, 150, (c) => turtle(c, { t, lw: 0.05 }));
  person(x, 520, lerp(470, 560, E2(k)), 110, { coat: '#2a3a6a', arms: 'up', t, hat: 'tricorne' });
  ptext(x, 'NEW YORK HARBOR · SEPTEMBER 1776', 960, 120, 74, { color: '#f8f0d0', font: 'FellSC', weight: 400 });
}
// under HMS Eagle: the screw won't bite. o.why: 0 just pushing, 1 the iron plate, 2 pushing itself away
function eagle(x, o) {
  const t = o.t || 0, why = o.why || 0; sky(x, '#0a1428', '#16304a', 300); seaBand(x, 300, '#123048', '#040e18', t, 'rgba(180,200,255,0.12)');
  warship(x, 960, 230, 24, { hull: '#14181e', band: '#3a3010', furled: true, sail: '#2a3040' });
  if (why === 1) { x.fillStyle = '#7a7a80'; x.fillRect(820, 285, 260, 30); x.lineWidth = 8; x.strokeStyle = '#ffd040'; x.strokeRect(820, 285, 260, 30); ptext(x, 'IRON PLATE?', 950, 380, 66, { color: '#ffd040', outline: INK }); }
  const bob = why === 2 ? 50 * Math.max(0, Math.sin(t * 2.6)) : 10 * Math.sin(t * 3);
  inPic(x, 900, 640 + bob, 170, (c) => turtle(c, { t, screw: true, crank: true }));
  if (why === 2) { arrow(x, 1050, 500 + bob, 1050, 340, '#c0392b', 14); arrow(x, 760, 520 + bob, 760, 760 + bob, '#2a8a3a', 14); ptext(x, 'PUSHED AWAY?', 1350, 600, 66, { color: '#ffd040', outline: INK }); }
  ptext(x, 'HMS EAGLE', 960, 90, 70, { color: '#f8f0d0', font: 'FellSC', weight: 400 });
  if (!why) ptext(x, '?', 1080, 470, 160, { color: '#ffd040', font: 'Anton', weight: 400, outline: INK });
}
// dawn: British sailors row out, Lee lets the bomb go and cranks away
function dawn(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#f8b070', '#fbe0b0', 560); seaBand(x, 560, '#5a8aa8', '#1a3a5a', t);
  x.beginPath(); x.arc(1500, 560, 120, Math.PI, 0); x.fillStyle = '#ffe080'; x.fill();
  warship(x, 1350, 560, 10, { hull: '#2a1e18', furled: true });
  // the rowing boat with red-coated sailors coming
  x.save(); x.translate(lerp(1200, 1000, k), 700); x.fillStyle = '#6a4424'; x.beginPath(); x.moveTo(-160, -30); x.lineTo(170, -30); x.quadraticCurveTo(140, 30, 100, 35); x.lineTo(-120, 35); x.closePath(); x.fill(); out(x, 5);
  for (let i = 0; i < 4; i++) person(x, -110 + i * 75, -20, 40, { coat: '#c0392b', hat: 'tricorne', arms: 'front', t: t + i }); x.restore();
  inPic(x, lerp(520, 300, k), 760, 110, (c) => turtle(c, { t, crank: true }));
  inPic(x, 700, 740 + 6 * Math.sin(t * 2), 90, (c) => bomb(c, { t, lw: 0.03 }));
  ptext(x, 'DAWN', 960, 120, 80, { color: '#5a2a10', font: 'FellSC', weight: 400 });
}
// the East River: the bomb goes off, a tower of water; nobody hurt
function eastRiver(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#bfe0f0', '#f4e8d0', 600); seaBand(x, 600, '#5a8aa8', '#1a3a5a', t);
  x.fillStyle = '#8a9a70'; path(x, [[0, 600], [0, 500], [500, 480], [900, 520], [1000, 600]]); x.fill(); out(x, 4);
  inPic(x, 1100, 640, 26, (c) => waterTower(c, { u: 0.12 + 0.3 * k, t }));
  inPic(x, 380, 720, 90, (c) => turtle(c, { t, crank: true }));
  if (k > 0.5) lab(x, 'NOBODY HURT', 960, 980, 86);
  ptext(x, 'THE EAST RIVER · 1776', 960, 110, 72, { color: '#2a3a4a', font: 'FellSC', weight: 400 });
}
// George Washington's letter: an effort of genius
function washington(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#6a4a2a', '#4a3018');
  x.save(); x.translate(960, 560); x.rotate(-0.03); x.fillStyle = '#f2e6c8'; x.fillRect(-560, -380, 1120, 760); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(-560, -380, 1120, 760);
  x.strokeStyle = 'rgba(60,40,20,0.35)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-480, -300 + i * 60); x.lineTo(-480 + 900 * (0.6 + 0.4 * rnd(i)), -300 + i * 60); x.stroke(); }
  const n = Math.round(lerp(0, 22, clamp(k * 1.6))); ptext(x, '"an effort of genius"'.slice(0, n), 0, 60, 130, { color: '#1a1a3a', font: 'Fell' });
  ptext(x, 'G. Washington, 1785', 260, 320, 54, { color: '#1a1a3a', font: 'Fell' }); x.restore();
  x.save(); x.translate(1480, 820); x.rotate(-0.8); x.fillStyle = '#f2f2f2'; x.beginPath(); x.ellipse(0, -160, 40, 170, 0, 0, TAU); x.fill(); out(x, 4); x.restore();
}
// 1864: the H. L. Hunley, eight men turning one long crank; 88 years later
function hunley(x, o) {
  const t = o.t || 0; sky(x, '#cfe6f0', '#e8f4f8', 300); seaBand(x, 300, '#4a90a8', '#0a3a5a', t);
  x.save(); x.translate(960, 640); x.beginPath(); x.ellipse(0, 0, 700, 110, 0, 0, TAU); x.fillStyle = '#4a5058'; x.fill(); out(x, 7);
  x.save(); x.beginPath(); x.ellipse(0, 0, 660, 90, 0, 0, TAU); x.clip(); x.fillStyle = '#1e2228'; x.fillRect(-660, -90, 1320, 180);
  for (let i = 0; i < 8; i++) person(x, -480 + i * 120, 80, 70, { coat: '#5a5a6a', arms: 'crank', t: t + i * 0.2 });
  x.strokeStyle = '#a08040'; x.lineWidth = 6; x.beginPath(); x.moveTo(-560, 10); x.lineTo(560, 10); x.stroke(); x.restore();
  x.fillStyle = '#4a5058'; x.fillRect(-300, -150, 70, 50); x.fillRect(250, -150, 70, 50); x.restore();
  lab(x, 'H. L. HUNLEY · 1864', 960, 150, 86); ptext(x, '88 YEARS LATER', 960, 920, 76, { color: '#fff', outline: INK });
}
// a submarine today, under the sea for months
function today(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#2a8ab0', '#04203a');
  x.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(150 + i * 290, 0); x.lineTo(270 + i * 290, 0); x.lineTo(100 + i * 290, H0); x.lineTo(20 + i * 290, H0); x.fill(); }
  x.save(); x.translate(lerp(1100, 860, k), 600); x.beginPath(); x.moveTo(-760, 0); x.bezierCurveTo(-760, -90, -600, -110, -300, -110); x.lineTo(560, -110); x.bezierCurveTo(760, -110, 800, -20, 800, 0); x.bezierCurveTo(800, 40, 720, 110, 560, 110); x.lineTo(-300, 110); x.bezierCurveTo(-600, 110, -760, 90, -760, 0); x.closePath();
  x.fillStyle = '#1a1e24'; x.fill(); out(x, 6); x.beginPath(); x.roundRect(100, -250, 240, 150, 30); x.fillStyle = '#1a1e24'; x.fill(); out(x, 6);
  path(x, [[-760, 0], [-900, -120], [-900, 120]]); x.fill(); out(x, 6); x.restore();
  lab(x, 'TODAY: MONTHS UNDER WATER', 960, 150, 86);
}
const PICS = { map1776, timeline, drebbel, bushnell, turtleCut, foxfire, air30, plan, bombCut, newton, walkSwim, pushAway, speed, harbor, eagle, dawn, eastRiver, washington, hunley, today };
export const PIC_NAMES = Object.keys(PICS);
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; x.setLineDash([]); PICS[name](x, o); }
