// Ep10 GIANT SQUID: flat drawings in the toon style (ink outline, flat colours).
// Cards (propCard: metres, y up, origin at the card's bottom middle): the sperm whale (side, upright asleep), its
// flukes, its spout, the squid's eye seen through the water, the spout's water pouring on Haldor.
// Pictures (whole frames, canvas pixels, y down): the Kraken (1750s), the Alecton (1861), Jules Verne's book, the deep-sea
// camera (2004, 2012), the squid as long as a bus, the squid's body (arms, suckers, beak, hearts), under the ship,
// a sperm whale's dive, the Essex (1820) and Moby Dick, the sleeping whales (2008), the Brunswick (1930s).
import { INK } from '../toonprops.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const out = (x, w) => { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); };
const path = (x, pts, close = true) => { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 4 ? x.quadraticCurveTo(...p) : x.lineTo(...p); if (close) x.closePath(); };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// pixel text (pictures)
function ptext(x, s, px, py, size, { color = '#fff', font = 'Caveat', align = 'center', weight = 700, outline = null, rot = 0 } = {}) {
  x.save(); x.translate(px, py); x.rotate(rot); x.font = `${weight} ${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle';
  if (outline) { x.lineWidth = size * 0.14; x.strokeStyle = outline; x.lineJoin = 'round'; x.strokeText(s, 0, 0); }
  x.fillStyle = color; x.fillText(s, 0, 0); x.restore();
}
// draw a card-space drawing (metres, y up) into a picture at (px, py), s pixels a metre
function inPic(x, px, py, s, f, flip = 1) { x.save(); x.translate(px, py); x.scale(s * flip, -s); x.lineJoin = x.lineCap = 'round'; f(x); x.restore(); }

// ------------------------------------------------------------------ the sperm whale (side view, head to +x, the body's middle line at y 0)
const WHALE = { body: '#5f6b78', dark: '#4b5561', belly: '#8a96a3', scar: '#dfe5ea', jaw: '#c9ced3', lip: '#f2f2ee' };
const SCARS = Array.from({ length: 30 }, (_, i) => [2.2 + rnd(i) * 4.4, -0.3 + rnd(i + 40) * 1.85, 0.05 + rnd(i + 80) * 0.11, rnd(i + 120) > 0.55]).filter(([sx, sy]) => Math.hypot(sx - 3.35, sy + 0.9) > 0.45);
export function whale(x, o = {}) {
  const t = o.t || 0, sw = Math.sin(t * 1.3) * (o.swim ?? 0.15), lw = o.lw ?? 0.07;
  // the body outline, the tail stock and flukes bending a little with the swim
  const ty = (xx) => (xx < -2 ? sw * ((-2 - xx) / 5) ** 2 * 1.4 : 0);
  const body = [[6.6, 1.55], [7.15, 1.1, 7.1, 0.2], [7.05, -0.95, 6.4, -1.45], [3.0, -1.62], [1.4, -1.35, -1.0, -0.95], [-4.8, -0.36 + ty(-4.8)], [-5.25, -0.24 + ty(-5.25)],
    [-7.1, -0.15 + ty(-7.1)], [-6.55, 0.02 + ty(-6.55)], [-7.15, 0.2 + ty(-7.1)], [-5.25, 0.26 + ty(-5.25)], [-4.6, 0.38 + ty(-4.6)], [-4.1, 0.52 + ty(-4.1)], [-3.75, 0.45 + ty(-3.75)],
    [-3.35, 0.6 + ty(-3.35)], [-3.0, 0.52], [-2.6, 0.7], [-1.9, 0.82], [-1.55, 1.08], [-1.15, 0.95], [0.6, 1.4, 2.6, 1.66], [5.6, 1.78], [6.3, 1.72, 6.6, 1.55]];
  path(x, body); x.fillStyle = WHALE.body; x.fill();
  x.save(); x.clip();
  x.fillStyle = WHALE.belly; x.beginPath(); x.moveTo(-6, -0.2); x.quadraticCurveTo(0, -0.55, 7.5, -0.85); x.lineTo(7.5, -3); x.lineTo(-6, -3); x.fill();
  x.fillStyle = WHALE.dark; x.beginPath(); x.moveTo(-7.5, 0.3); x.quadraticCurveTo(0, 1.05, 7.5, 1.45); x.lineTo(7.5, 3); x.lineTo(-7.5, 3); x.fill();
  // wrinkles along the body
  x.strokeStyle = 'rgba(40,48,58,0.55)'; x.lineWidth = lw * 0.5;
  for (let i = 0; i < 9; i++) { const y0 = -0.75 + i * 0.2; x.beginPath(); for (let k = 0; k <= 24; k++) { const xx = -3.4 + k * 0.23; x.lineTo(xx, y0 * (1 - Math.max(0, -xx - 1) * 0.12) + 0.035 * Math.sin(k * 1.9 + i)); } x.stroke(); }
  // round scars from squid suckers (fights in the deep)
  if (o.scars !== false) { x.strokeStyle = WHALE.scar; x.lineWidth = lw * 0.55; for (const [sx, sy, r, part] of SCARS) { x.beginPath(); x.arc(sx, sy, r, part ? 0.6 : 0, part ? 4.6 : TAU); x.stroke(); } }
  x.restore();
  out(x, lw);
  // the narrow lower jaw under the head (opens a little to click)
  x.save(); x.translate(2.7, -1.5); x.rotate(-(o.jaw || 0) * 0.25);
  path(x, [[0, 0], [3.4, -0.02], [3.55, -0.14], [3.2, -0.3], [0.2, -0.32]]); x.fillStyle = WHALE.jaw; x.fill(); out(x, lw * 0.8);
  x.fillStyle = WHALE.lip; x.fillRect(0.3, -0.06, 3.0, 0.05);
  if (o.jaw) for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0.45 + i * 0.25, -0.02); x.lineTo(0.53 + i * 0.25, 0.1); x.lineTo(0.61 + i * 0.25, -0.02); x.fillStyle = '#fbfbf4'; x.fill(); }
  x.restore();
  // the eye, low and far back by the corner of the mouth
  const ex = 3.35, ey = -0.9;
  if (o.shut) { x.beginPath(); x.arc(ex, ey + 0.08, 0.22, 3.6, 5.9); out(x, lw * 1.5); for (const a of [3.9, 4.7, 5.5]) { x.beginPath(); x.moveTo(ex + Math.cos(a) * 0.22, ey + 0.08 + Math.sin(a) * 0.22); x.lineTo(ex + Math.cos(a) * 0.33, ey + 0.08 + Math.sin(a) * 0.33); out(x, lw * 0.9); } }
  else {
    const wide = o.wide ? 1.35 : 1;
    x.beginPath(); x.ellipse(ex, ey, 0.21 * wide, 0.16 * wide, 0, 0, TAU); x.fillStyle = '#fbfbf6'; x.fill(); out(x, lw * 0.6);
    x.beginPath(); x.arc(ex + 0.06 + (o.lx || 0) * 0.07, ey - 0.01 + (o.ly || 0) * 0.05, 0.1, 0, TAU); x.fillStyle = INK; x.fill();
    x.beginPath(); x.arc(ex + 0.1, ey + 0.04, 0.03, 0, TAU); x.fillStyle = '#fff'; x.fill();
    if (o.lid) { x.save(); x.beginPath(); x.ellipse(ex, ey, 0.22 * wide, 0.17 * wide, 0, 0, TAU); x.clip(); x.fillStyle = WHALE.body; x.fillRect(ex - 0.3, ey + 0.17 - 0.34 * o.lid, 0.6, 0.4); x.restore(); }
  }
  // the blowhole: a slit at the front of the head, on the left
  x.beginPath(); x.ellipse(6.45, 1.66, 0.16, 0.05, -0.2, 0, TAU); x.fillStyle = '#2a2f36'; x.fill();
}
// the whale upright, asleep: head up out of the water (the card's middle at the whale's middle)
export function whaleUp(x, o = {}) { x.save(); x.rotate(Math.PI / 2 + (o.lean || 0)); whale(x, { ...o, swim: 0, shut: o.shut ?? true }); x.restore(); }

// the flukes rising out of the water, seen from behind (base at y 0), tilt waves goodbye, drip 0..1
export function flukes(x, o = {}) {
  const t = o.t || 0; x.save(); x.rotate(o.tilt || 0);
  path(x, [[-0.5, -0.2], [-0.42, 1.6], [-0.4, 2.2], [-1.3, 2.35, -2.9, 3.5], [-2.2, 3.05, -1.0, 2.95], [-0.3, 2.8, 0, 2.55], [0.3, 2.8, 1.0, 2.95], [2.2, 3.05, 2.9, 3.5], [1.3, 2.35, 0.4, 2.2], [0.42, 1.6], [0.5, -0.2]]);
  x.fillStyle = WHALE.body; x.fill(); x.save(); x.clip(); x.fillStyle = WHALE.belly; x.beginPath(); x.ellipse(0, 3.05, 2.6, 0.32, 0, 0, TAU); x.fill();
  x.fillStyle = WHALE.scar; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(-1.8 + i * 0.7, 3.0 + 0.08 * Math.sin(i * 2), 0.07, 0, TAU); x.fill(); } x.restore(); out(x, 0.06);
  x.restore();
  // water running off the trailing edge
  if (o.drip) { x.strokeStyle = `rgba(220,240,255,${0.85 * o.drip})`; x.lineWidth = 0.05;
    for (let i = 0; i < 16; i++) { const px = -2.6 + i * 0.35, top = 2.9 - 0.25 * Math.abs(px) * 0.2, ph = (t * 1.6 + rnd(i)) % 1; x.beginPath(); x.moveTo(px, top - ph * 2.4); x.lineTo(px, top - ph * 2.4 - 0.4); x.stroke(); } }
}

// the spout: a bushy cloud of mist from the blowhole, leaning forward (+x) and a little to the side; u: 0..1 risen, fade
export function spout(x, o = {}) {
  const u = clamp(o.u ?? 1), f = 1 - clamp(o.fade || 0), lean = o.lean ?? 0.55, h = 4.2 * u;
  for (let i = 0; i < 26; i++) {
    const k = i / 25, y = h * k, px = Math.sin(lean) * y * 0.9 + Math.sin(i * 2.3 + (o.t || 0) * 3) * 0.12 * k, r = 0.18 + 0.75 * k * k + 0.1 * rnd(i);
    x.beginPath(); x.arc(px, y, r, 0, TAU); x.fillStyle = `rgba(${236 - 20 * k},${244 - 12 * k},250,${f * (0.75 - 0.4 * k)})`; x.fill();
  }
}

// the squid's eye under the water (card laid flat on the sea): skin, a huge silver eye, the pupil looking up at you,
// the sea's blue over it, light ripples across it. lx/ly: look, lid 0..1, shake: trembling
export function eye(x, o = {}) {
  const t = o.t || 0, sh = (o.shake || 0) * 0.012, cx = sh * Math.sin(t * 37), cy = 0.7 + sh * Math.cos(t * 41), A = o.alpha ?? 1;
  x.save(); x.globalAlpha = A;
  const sk = x.createRadialGradient(cx, cy, 0.1, cx, cy, 0.68); sk.addColorStop(0, '#b23a48'); sk.addColorStop(0.7, '#8a2434'); sk.addColorStop(1, 'rgba(60,20,40,0)');
  x.fillStyle = sk; x.beginPath(); x.ellipse(cx, cy, 0.68, 0.56, 0, 0, TAU); x.fill();
  x.fillStyle = 'rgba(90,20,34,0.6)'; for (let i = 0; i < 26; i++) { const a = rnd(i) * TAU, r = 0.32 + rnd(i + 9) * 0.26; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 0.012 + rnd(i + 3) * 0.02, 0, TAU); x.fill(); }
  x.beginPath(); x.ellipse(cx, cy, 0.3, 0.24, 0, 0, TAU); x.fillStyle = '#e6ecf0'; x.fill(); x.lineWidth = 0.022; x.strokeStyle = '#3a1018'; x.stroke();
  const px = cx + (o.lx || 0) * 0.09, py = cy + (o.ly || 0) * 0.07;
  x.beginPath(); x.arc(px, py, 0.17, 0, TAU); x.fillStyle = '#c89a3a'; x.fill();
  x.beginPath(); x.arc(px, py, 0.14 * (o.pupil ?? 1), 0, TAU); x.fillStyle = '#0c0a10'; x.fill();
  x.beginPath(); x.arc(px - 0.05, py + 0.06, 0.04, 0, TAU); x.fillStyle = 'rgba(255,255,255,0.9)'; x.fill();
  if (o.lid) { x.save(); x.beginPath(); x.ellipse(cx, cy, 0.31, 0.25, 0, 0, TAU); x.clip(); x.fillStyle = '#9a2c3c'; x.fillRect(cx - 0.4, cy + 0.26 - 0.52 * clamp(o.lid), 0.8, 0.6); x.restore(); }
  // the sea over it: blue, fading out to the edges, sun ripples moving across
  const w = x.createRadialGradient(cx, cy, 0.15, cx, cy, 0.7); w.addColorStop(0, 'rgba(20,110,160,0.38)'); w.addColorStop(1, 'rgba(20,110,160,0.0)');
  x.fillStyle = w; x.beginPath(); x.ellipse(cx, cy, 0.7, 0.62, 0, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(230,250,255,0.5)'; x.lineWidth = 0.012;
  for (let i = 0; i < 7; i++) { const yy = 0.25 + i * 0.15 + 0.04 * Math.sin(t * 0.9 + i); x.beginPath(); for (let k = 0; k <= 20; k++) { const xx = -0.6 + k * 0.06; x.lineTo(xx, yy + 0.025 * Math.sin(xx * 9 + t * 2.2 + i * 1.7)); } x.globalAlpha = A * 0.6 * Math.max(0, 1 - Math.abs(yy - 0.7) * 1.6); x.stroke(); }
  x.restore();
}

// whale breath pouring onto someone (base at their feet): u 0..1 through the soaking
export function drench(x, o = {}) {
  const u = clamp(o.u || 0), t = o.t || 0, pour = Math.sin(Math.min(1, u * 1.6) * Math.PI), a = 0.85 * (1 - clamp((u - 0.7) / 0.3));
  if (u < 0.45) { const f = u / 0.45, y = 3.0 - f * 2.6; x.fillStyle = `rgba(90,170,225,${0.85 * Math.sin(f * Math.PI)})`; x.beginPath(); x.ellipse(0, y + 0.35, 0.75 + 0.2 * f, 0.55, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = 'rgba(240,250,255,0.8)'; x.lineWidth = 0.03; x.stroke(); }
  x.strokeStyle = `rgba(70,150,215,${a})`; x.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const px = -0.6 + rnd(i) * 1.2, ph = (t * 2.5 + rnd(i + 7)) % 1, y = 2.7 - ph * 2.9; x.lineWidth = 0.035 + 0.03 * rnd(i + 3); x.beginPath(); x.moveTo(px, y); x.lineTo(px + 0.03, y - 0.25 * pour - 0.05); x.globalAlpha = pour; x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = `rgba(80,160,220,${a * 0.9})`;
  for (let i = 0; i < 26; i++) { const px = -0.7 + rnd(i + 20) * 1.4, ph = (t * 1.8 + rnd(i + 30)) % 1, y = 2.4 - ph * 2.4; x.beginPath(); x.ellipse(px, y, 0.02, 0.035, 0, 0, TAU); x.fill(); }
  if (u > 0.2) { x.fillStyle = `rgba(170,215,240,${0.5 * a})`; x.beginPath(); x.ellipse(0, 0.02, 0.7 * clamp((u - 0.2) * 3), 0.07, 0, 0, TAU); x.fill(); }
}

// ------------------------------------------------------------------ the giant squid, side view (head to +x), about 13 units long
// mantle tail at x -2.1, head at 0..0.5, eight arms to about +1.6, two tentacles to about +4.6 with clubs. o.t waves them,
// o.curl bends the arms down, o.hearts / o.blood show the three hearts and blue blood, o.dark: in the deep (dim)
export function squid(x, o = {}) {
  const t = o.t || 0, SK = o.color || '#c94a58', SKD = '#9c2c3c', lw = o.lw ?? 0.035;
  const arm = (y0, len, amp, ph, w0, club = false) => {
    const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24, xx = 0.45 + u * len; pts.push([xx, y0 + (o.curl || 0) * -0.6 * u * u + amp * u * Math.sin(u * 5 + t * 2.4 + ph)]); }
    for (let k = 0; k < 24; k++) { const u = k / 24, w = w0 * (1 - 0.85 * u) * (club && u > 0.82 ? 2.2 : 1); x.beginPath(); x.moveTo(...pts[k]); x.lineTo(...pts[k + 1]); x.lineWidth = w + lw * 2; x.strokeStyle = INK; x.stroke(); }
    for (let k = 0; k < 24; k++) { const u = k / 24, w = w0 * (1 - 0.85 * u) * (club && u > 0.82 ? 2.2 : 1); x.beginPath(); x.moveTo(...pts[k]); x.lineTo(...pts[k + 1]); x.lineWidth = w; x.strokeStyle = SK; x.stroke(); }
    if (o.suckers !== false) { x.fillStyle = '#f6dccc'; for (let k = 3; k < 24; k += 2) { const u = k / 24, w = w0 * (1 - 0.85 * u) * (club && u > 0.82 ? 2.2 : 1); if (club && u < 0.8) continue; x.beginPath(); x.arc(pts[k][0], pts[k][1] - w * 0.25, w * 0.22, 0, TAU); x.fill(); } }
  };
  // the two long tentacles behind, then four arms on the far side
  arm(-0.06, o.tent ?? 4.1, 0.35, 0.3, 0.09, true); arm(0.02, (o.tent ?? 4.1) * 0.94, 0.3, 2.1, 0.09, true);
  for (let i = 0; i < 4; i++) arm(-0.14 + i * 0.09, 1.25 + 0.15 * (i % 2), 0.22, i * 1.1, 0.12);
  // the mantle (long, with the fins at the tail end) and the head
  path(x, [[-2.15, 0.0], [-1.9, 0.12], [-1.55, 0.42], [-1.62, 0.18], [-0.6, 0.34, 0.05, 0.25], [0.05, -0.25], [-0.6, -0.34, -1.62, -0.18], [-1.55, -0.42], [-1.9, -0.12]]);
  x.fillStyle = SK; x.fill(); x.save(); x.clip(); x.fillStyle = SKD; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(-2 + rnd(i) * 2, -0.3 + rnd(i + 5) * 0.6, 0.015 + rnd(i + 9) * 0.03, 0, TAU); x.fill(); }
  x.fillStyle = 'rgba(255,190,180,0.35)'; x.beginPath(); x.ellipse(-0.8, -0.2, 1.4, 0.1, 0, 0, TAU); x.fill(); x.restore(); out(x, lw);
  if (o.hearts) { // three hearts: two small gill hearts and the main one; blue blood running from them
    const p = 0.85 + 0.15 * Math.sin(t * 9);
    if (o.blood) { x.strokeStyle = '#3a7ae0'; x.lineWidth = 0.025; for (const [a, b] of [[[-0.7, 0], [-1.8, 0.05]], [[-0.7, 0], [0.3, 0.1]], [[-0.45, 0.1], [-1.2, -0.2]], [[-0.45, -0.1], [-1.4, 0.2]]]) { x.beginPath(); x.moveTo(...a); x.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.1, ...b); x.stroke(); } }
    for (const [hx, hy, s] of [[-0.7, 0, 1], [-0.45, 0.12, 0.6], [-0.45, -0.12, 0.6]]) { x.save(); x.translate(hx, hy); x.scale(s * p * 0.1, s * p * 0.1); x.beginPath(); x.moveTo(0, -0.9); x.bezierCurveTo(-1.6, 0.2, -0.6, 1.3, 0, 0.45); x.bezierCurveTo(0.6, 1.3, 1.6, 0.2, 0, -0.9); x.fillStyle = '#ff5a6e'; x.fill(); x.lineWidth = 0.15; x.strokeStyle = INK; x.stroke(); x.restore(); }
  }
  path(x, [[0.0, 0.26], [0.35, 0.28, 0.5, 0.16], [0.5, -0.16], [0.35, -0.28, 0.0, -0.26]]); x.fillStyle = SK; x.fill(); out(x, lw);
  // the huge eye
  x.beginPath(); x.arc(0.24, 0.04, 0.14, 0, TAU); x.fillStyle = '#e8eef2'; x.fill(); out(x, lw * 0.8);
  x.beginPath(); x.arc(0.26 + (o.lx || 0) * 0.03, 0.04, 0.085, 0, TAU); x.fillStyle = '#111'; x.fill(); x.beginPath(); x.arc(0.23, 0.08, 0.025, 0, TAU); x.fillStyle = '#fff'; x.fill();
  // the four near arms over the head
  for (let i = 0; i < 4; i++) arm(-0.1 + i * 0.08, 1.35 + 0.12 * (i % 2), 0.25, i * 1.3 + 0.6, 0.13);
}

// ------------------------------------------------------------------ the pictures (1920 x 1080; o.t time, o.k 0..1 through the shot)
const W0 = 1920, H0 = 1080;
function seaBand(x, y, col1, col2, t = 0, lines = 'rgba(255,255,255,0.25)') {
  const g = x.createLinearGradient(0, y, 0, H0); g.addColorStop(0, col1); g.addColorStop(1, col2); x.fillStyle = g; x.fillRect(0, y, W0, H0 - y);
  x.strokeStyle = lines; x.lineWidth = 3;
  for (let r = 0; r < 9; r++) { const yy = y + 18 + r * r * 9; x.beginPath(); for (let i = 0; i <= 64; i++) { const xx = i * 30; x.lineTo(xx, yy + 5 * Math.sin(i * 0.9 + r * 2 + t * 0.8)); } x.stroke(); }
}
function sky(x, top, bot, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W0, h); }
// an old sailing ship (side view, bow to +x) at (px, py) waterline, s px a metre
function sailShip(x, px, py, s, { dir = 1, masts = 3, hull = '#3a2a1e', sail = '#efe6d0', steam = false } = {}) {
  x.save(); x.translate(px, py); x.scale(s * dir, s);
  x.beginPath(); x.moveTo(-14, -3); x.lineTo(13, -3); x.lineTo(16, -5.5); x.lineTo(15, -3); x.quadraticCurveTo(12, 2.5, 8, 2.6); x.lineTo(-11, 2.6); x.quadraticCurveTo(-14, 1, -14.5, -4.5); x.lineTo(-13, -4.4); x.closePath();
  x.fillStyle = hull; x.fill(); x.lineWidth = 0.35; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#c9a24a'; x.fillRect(-13.5, -1.2, 27, 0.5);
  if (steam) { x.fillStyle = '#2a2a2a'; x.fillRect(-1.2, -11, 2.4, 8); x.strokeRect(-1.2, -11, 2.4, 8); }
  const mx = masts === 3 ? [-8, 0.5, 8.5] : [-5, 5];
  for (const m of mx) { if (steam && Math.abs(m - 0.5) < 1) continue; x.beginPath(); x.moveTo(m, -3); x.lineTo(m, -26); x.lineWidth = 0.45; x.stroke();
    for (let k = 0; k < 3; k++) { const y0 = -24 + k * 6.6, w = 6 - k * 0.6 + k * 0.9; x.beginPath(); x.moveTo(m - w / 2 + 0.4, y0); x.lineTo(m + w / 2 - 0.4, y0); x.quadraticCurveTo(m + w / 2 + 0.9, y0 + 2.8, m + w / 2, y0 + 5.6); x.lineTo(m - w / 2, y0 + 5.6); x.quadraticCurveTo(m - w / 2 + 0.5, y0 + 2.8, m - w / 2 + 0.4, y0); x.fillStyle = sail; x.fill(); x.lineWidth = 0.25; x.stroke(); } }
  x.restore();
}
function stickman(x, px, py, s, { pull = 0, arms = 'up', t = 0, hat = null } = {}) { // a little sailor in a picture (feet at py)
  x.save(); x.translate(px, py); x.scale(s, s); x.strokeStyle = INK; x.lineWidth = 0.12; x.lineCap = 'round';
  const lean = pull * 0.35; x.beginPath(); x.moveTo(-0.25, 0); x.lineTo(0, -0.9); x.lineTo(0.25, 0); x.moveTo(0, -0.9); x.lineTo(lean * 1.5, -1.9); x.stroke();
  const hx = lean * 1.7, hy = -2.25; x.beginPath(); x.arc(hx, hy, 0.32, 0, TAU); x.fillStyle = '#f6efe2'; x.fill(); x.stroke();
  x.beginPath(); if (arms === 'up') { x.moveTo(lean * 1.4, -1.6); x.lineTo(lean * 1.4 - 0.5, -2.4 + 0.1 * Math.sin(t * 9)); x.moveTo(lean * 1.4, -1.6); x.lineTo(lean * 1.4 + 0.5, -2.4); }
  else { x.moveTo(lean * 1.4, -1.6); x.lineTo(lean * 1.4 + 0.9, -1.5); x.moveTo(lean * 1.4, -1.6); x.lineTo(lean * 1.4 + 0.8, -1.3); } x.stroke();
  if (hat) { x.fillStyle = hat; x.beginPath(); x.ellipse(hx, hy - 0.28, 0.42, 0.12, 0, 0, TAU); x.fill(); }
  x.restore();
}

// 1750s: the Kraken in a bishop's book: a back so wide it looks like little islands; fishing boats round it
function kraken(x, o) {
  const t = o.t || 0, k = o.k || 0; sky(x, '#dfe9ee', '#f2efe2', 620); x.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [cx, cy, r] of [[300, 160, 70], [380, 150, 90], [1500, 120, 80], [1600, 140, 60]]) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
  seaBand(x, 600, '#5a8aa0', '#2e5a70', t);
  x.save(); x.translate(-k * 120, 0);
  // the humps of its back, rising out of the sea, with sea birds and boats round them
  for (const [cx, w, h] of [[520, 260, 90], [860, 340, 140], [1220, 300, 110], [1520, 220, 70]]) {
    x.beginPath(); x.moveTo(cx - w / 2, 620); x.quadraticCurveTo(cx - w * 0.2, 620 - h * 1.3, cx + w * 0.1, 620 - h); x.quadraticCurveTo(cx + w * 0.35, 620 - h * 0.7, cx + w / 2, 620); x.closePath();
    x.fillStyle = '#7a5a4a'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
    x.save(); x.clip(); x.fillStyle = 'rgba(40,30,25,0.35)'; for (let i = 0; i < 20; i++) { x.beginPath(); x.arc(cx - w / 2 + rnd(i + cx) * w, 620 - rnd(i + 3 + cx) * h, 6 + rnd(i) * 10, 0, TAU); x.fill(); } x.restore();
    x.fillStyle = '#5a7a3a'; x.beginPath(); x.ellipse(cx, 620 - h * 0.95, w * 0.18, 14, 0, 0, TAU); x.fill();
  }
  // two arms coming up like masts
  for (const [ax, h, ph] of [[1010, 330, 0], [700, 260, 1.7]]) { x.beginPath(); x.moveTo(ax - 22, 640); for (let i = 0; i <= 20; i++) { const u = i / 20; x.lineTo(ax + 60 * Math.sin(u * 3 + ph + t * 0.8) * u, 640 - h * u); } for (let i = 20; i >= 0; i--) { const u = i / 20; x.lineTo(ax + 60 * Math.sin(u * 3 + ph + t * 0.8) * u + 22 * (1 - u) + 4, 640 - h * u); } x.closePath(); x.fillStyle = '#8a5a4a'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); }
  for (const [bx, by] of [[380, 700], [1080, 740], [1390, 690]]) { x.beginPath(); x.moveTo(bx - 50, by); x.lineTo(bx + 50, by); x.lineTo(bx + 35, by + 22); x.lineTo(bx - 35, by + 22); x.closePath(); x.fillStyle = '#6a4a2a'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); stickman(x, bx - 15, by, 22, { arms: 'up', t }); stickman(x, bx + 20, by, 22, { arms: 'out' }); }
  sailShip(x, 1750, 650, 4.6, { dir: -1 });
  x.restore();
  // the frame of an old book plate
  x.lineWidth = 26; x.strokeStyle = '#6a4a2a'; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68);
  ptext(x, 'KRAKEN', W0 / 2, 110, 110, { font: 'Pirata', color: '#3a2414', weight: 400 });
}
// 1861: the French warship Alecton and a giant squid by the islands; the sailors' rope, and only a piece of the tail
function alecton(x, o) {
  const t = o.t || 0, k = o.k || 0, tear = clamp(o.tear || 0); sky(x, '#d8e4ea', '#f0ece0', 560); seaBand(x, 540, '#4f7f96', '#24485c', t);
  sailShip(x, 760, 560, 9.5, { dir: 1, masts: 3, hull: '#2a2622', steam: true });
  for (let i = 0; i < 5; i++) { const sx = 700 + i * 42; stickman(x, sx, 535, 26, { pull: 1, arms: 'out', t }); }
  // the rope from the deck down to the squid's tail; the squid alongside (slipping away when its body tears)
  const qx = 1230 + 260 * tear, qy = 640 + 140 * tear;
  x.beginPath(); x.moveTo(905, 500); x.quadraticCurveTo(1050, 520 + 40 * tear, 1180, 600 - 30 * tear); x.lineWidth = 6; x.strokeStyle = '#c8a870'; x.stroke();
  x.save(); x.globalAlpha = 1 - 0.55 * tear; inPic(x, qx + 40, qy, 85, (c) => squid(c, { t, curl: 0.3 })); x.restore();
  if (tear > 0) { x.save(); x.translate(1180, 600 - 30 * tear); x.rotate(0.6); x.beginPath(); x.moveTo(0, 0); x.lineTo(70, -30); x.lineTo(60, 25); x.closePath(); x.fillStyle = '#c94a58'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); x.restore(); }
  x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(1150 + rnd(i) * 300, 620 + rnd(i + 4) * 50, 6 + rnd(i + 8) * 10, 0, TAU); x.fill(); }
}
// Jules Verne's book: a leather cover with the gold title, a giant squid round the submarine in the picture on it
function verne(x, o) {
  const t = o.t || 0, k = o.k || 0; x.fillStyle = '#2a1a12'; x.fillRect(0, 0, W0, H0);
  x.save(); x.translate(W0 / 2, H0 / 2 + 20); x.rotate(-0.04 + 0.02 * k); x.scale(1 + 0.06 * k, 1 + 0.06 * k);
  x.fillStyle = '#7a2a1a'; x.fillRect(-470, -500, 940, 1000); x.lineWidth = 8; x.strokeStyle = '#d8b050'; x.strokeRect(-430, -460, 860, 920); x.lineWidth = 3; x.strokeRect(-410, -440, 820, 880);
  ptext(x, 'TWENTY THOUSAND', 0, -370, 70, { font: 'FellSC', color: '#f0cc64', weight: 400 }); ptext(x, 'LEAGUES UNDER THE SEA', 0, -295, 62, { font: 'FellSC', color: '#f0cc64', weight: 400 });
  // the picture: deep blue, the submarine, the squid's arms round it
  x.fillStyle = '#123a52'; x.fillRect(-350, -230, 700, 520); x.lineWidth = 6; x.strokeStyle = '#d8b050'; x.strokeRect(-350, -230, 700, 520);
  x.save(); x.beginPath(); x.rect(-350, -230, 700, 520); x.clip();
  x.fillStyle = '#5a6670'; x.beginPath(); x.ellipse(-40, 120, 260, 60, 0, 0, TAU); x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.fillRect(-80, 40, 90, 40); x.strokeRect(-80, 40, 90, 40);
  for (let i = 0; i < 5; i++) { x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(-170 + i * 70, 120, 13, 0, TAU); x.fill(); x.stroke(); }
  inPic(x, 220, -40, 70, (c) => squid(c, { t, curl: 1.4, lx: -1 }), -1);
  x.restore();
  ptext(x, 'JULES VERNE', 0, 380, 64, { font: 'FellSC', color: '#f0cc64', weight: 400 }); x.restore();
}
// the deep sea: dark water, drifting specks, the camera rig with its light, the flashing fake jellyfish, the squid coming in
function deep(x, o) {
  const t = o.t || 0, k = o.k || 0, g = x.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#03142a'); g.addColorStop(1, '#010610'); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
  x.fillStyle = 'rgba(200,220,255,0.35)'; for (let i = 0; i < 140; i++) { const px = (rnd(i) * W0 + t * 8) % W0, py = (rnd(i + 3) * H0 + t * 14 * (0.5 + rnd(i + 5))) % H0; x.beginPath(); x.arc(px, py, 1.5 + rnd(i + 9) * 2, 0, TAU); x.fill(); }
  // where they live: no camera, nearly black; the squid's huge eye; far off, the dim shape of its enemy coming
  if (o.dark || o.enemy != null) {
    const sx = 640; x.save(); x.globalAlpha = 0.8; inPic(x, sx, 600, 120, (c) => squid(c, { t, curl: 0.2, lx: 1, color: '#9a3444' })); x.restore();
    const gl = x.createRadialGradient(sx + 40, 590, 0, sx + 40, 590, 130); gl.addColorStop(0, 'rgba(160,210,255,0.35)'); gl.addColorStop(1, 'rgba(160,210,255,0)'); x.fillStyle = gl; x.fillRect(sx - 120, 440, 320, 320);
    const e = clamp(o.enemy || 0);
    if (e > 0) { x.save(); x.globalAlpha = 0.75 * e; x.filter = 'brightness(0.55)'; inPic(x, lerp(1750, 1480, e), 400, 46, (c) => whale(c, { t, swim: 0.3 }), -1); x.restore();
      x.save(); x.setLineDash([18, 16]); x.lineDashOffset = -t * 40; x.globalAlpha = clamp(e * 2 - 0.6); x.strokeStyle = 'rgba(180,220,255,0.8)'; x.lineWidth = 5; x.beginPath(); x.moveTo(sx + 60, 585); x.lineTo(1320, 420); x.stroke(); x.restore(); }
    return;
  }
  // the lure: a ring of blue lights flashing round and round (the "e-jelly")
  if (o.lure) { const cx = 760, cy = 560; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, on = (Math.floor(t * 10) % 10) === i || (Math.floor(t * 10 + 5) % 10) === i; x.beginPath(); x.arc(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, on ? 16 : 7, 0, TAU); x.fillStyle = on ? 'rgba(120,200,255,1)' : 'rgba(60,110,200,0.6)'; x.fill(); if (on) { const gl = x.createRadialGradient(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, 0, cx + Math.cos(a) * 70, cy + Math.sin(a) * 70, 70); gl.addColorStop(0, 'rgba(100,190,255,0.5)'); gl.addColorStop(1, 'rgba(100,190,255,0)'); x.fillStyle = gl; x.fillRect(cx - 200, cy - 200, 400, 400); } } }
  // the camera rig on the left with its beam of light
  const lit = x.createRadialGradient(330, 520, 20, 330, 520, 1100); lit.addColorStop(0, 'rgba(140,190,210,0.22)'); lit.addColorStop(1, 'rgba(140,190,210,0)'); x.fillStyle = lit; x.beginPath(); x.moveTo(330, 520); x.lineTo(1920, 120); x.lineTo(1920, 1000); x.closePath(); x.fill();
  x.fillStyle = '#e8b030'; x.fillRect(160, 460, 220, 130); x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(160, 460, 220, 130); x.beginPath(); x.arc(380, 525, 42, 0, TAU); x.fillStyle = '#20282e'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(270, 460); x.lineTo(270, 0); x.lineWidth = 8; x.strokeStyle = '#888'; x.stroke();
  // the squid sliding in from the dark
  const sx = lerp(2300, 1150, clamp(k * 1.3 + (o.k0 || 0))); x.save(); x.globalAlpha = 0.95; inPic(x, sx, 560, 105, (c) => squid(c, { t, curl: 0.2, lx: -1, color: '#b8404e' }), -1); x.restore();
  if (o.flash && t >= o.flash) { const f = clamp(1 - (t - o.flash) * 3); if (f > 0) { x.fillStyle = `rgba(255,255,255,${0.85 * f})`; x.fillRect(0, 0, W0, H0); } }   // only from the flash on (before it, the clamp read full white)
  if (o.rec) { x.beginPath(); x.arc(110, 90, 18, 0, TAU); x.fillStyle = Math.floor(t * 2) % 2 ? '#ff3030' : 'rgba(255,48,48,0.3)'; x.fill(); ptext(x, 'REC', 175, 92, 44, { font: 'Anton', weight: 400, align: 'left' }); }
}
// the squid as long as a bus
function bus(x, o) {
  const t = o.t || 0, k = clamp(o.k || 0); sky(x, '#7fd0f4', '#c8ecfa', H0); x.fillStyle = '#3d8fc0'; x.fillRect(0, 880, W0, 200);
  const L = 1500, x0 = 210;
  // the bus
  x.save(); x.translate(x0, 860); x.fillStyle = '#ffc928'; x.beginPath(); x.roundRect(0, -300, L, 270, 30); x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#bfe6f6'; for (let i = 0; i < 9; i++) { x.beginPath(); x.roundRect(60 + i * 150, -270, 115, 100, 10); x.fill(); x.stroke(); }
  x.fillStyle = '#1b1714'; x.fillRect(0, -110, L, 18); for (const wx of [260, 1220]) { x.beginPath(); x.arc(wx, -30, 70, 0, TAU); x.fillStyle = '#2a2622'; x.fill(); x.stroke(); x.beginPath(); x.arc(wx, -30, 28, 0, TAU); x.fillStyle = '#aaa'; x.fill(); }
  x.restore();
  // the squid above it, the same length, sliding in
  x.save(); x.translate(lerp(W0 + 200, 0, Math.min(1, k * 1.6)), 0); inPic(x, x0 + 0.33 * L, 330, L / 6.9, (c) => squid(c, { t, tent: 4.4, lx: 1 }), 1); x.restore();
  if (k > 0.6) { const a = clamp((k - 0.6) * 4); x.globalAlpha = a; x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(x0, 520); x.lineTo(x0 + L, 520); x.stroke();
    for (const e of [x0, x0 + L]) { x.beginPath(); x.moveTo(e, 495); x.lineTo(e, 545); x.stroke(); } ptext(x, '12 METRES', x0 + L / 2, 470, 80, { outline: INK }); x.globalAlpha = 1; }
}
// the squid's body up close: arms and tentacles, a sucker with its ring of teeth, the beak, three hearts and blue blood
function body(x, o) {
  const t = o.t || 0, mode = o.mode || 'arms', g = x.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#1c86b8'); g.addColorStop(1, '#0c4a74'); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
  x.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(200 + i * 330, 0); x.lineTo(360 + i * 330, 0); x.lineTo(160 + i * 330 + 200 * Math.sin(t * 0.3 + i), H0); x.lineTo(60 + i * 330, H0); x.fill(); }
  const hearts = mode === 'hearts' || mode === 'blood';
  inPic(x, 760, 560, hearts ? 270 : 230, (c) => squid(c, { t, hearts, blood: mode === 'blood', tent: 3.6, lx: 1 }), 1);
  const lab = (s, px, py) => ptext(x, s, px, py, 74, { outline: INK });
  if (mode === 'arms') { lab('8 ARMS', 1250, 330); lab('2 LONG TENTACLES', 1360, 860); }
  if (mode === 'suckers' || mode === 'beak') { // a round close-up in the corner
    const cx = 1480, cy = 330, R = 240; x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#f0e0d0'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#fff'; x.stroke(); x.clip();
    if (mode === 'suckers') { x.fillStyle = '#d4585e'; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.beginPath(); x.arc(cx, cy, 150, 0, TAU); x.fillStyle = '#f6dccc'; x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke();
      x.beginPath(); x.arc(cx, cy, 95, 0, TAU); x.fillStyle = '#8a3a40'; x.fill(); x.fillStyle = '#fffaf0'; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; x.save(); x.translate(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112); x.rotate(a + Math.PI / 2); x.beginPath(); x.moveTo(-10, 12); x.lineTo(0, -16); x.lineTo(10, 12); x.closePath(); x.fill(); x.lineWidth = 3; x.stroke(); x.restore(); } }
    else { x.fillStyle = '#d4585e'; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.save(); x.translate(cx, cy + 20); const bite = 0.15 + 0.15 * Math.sin(t * 6);
      for (const s of [1, -1]) { x.save(); x.rotate(s * bite); x.beginPath(); x.moveTo(-110, 0); x.quadraticCurveTo(-40, s * -120, 90, s * -10); x.quadraticCurveTo(20, s * -40, -110, s * 0.1); x.fillStyle = '#2a1a14'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.restore(); } x.restore(); }
    x.restore(); lab(mode === 'suckers' ? 'TINY SHARP TEETH' : 'A BEAK LIKE A PARROT', cx, cy + R + 70);
  }
  if (mode === 'hearts') lab('3 HEARTS', 1250, 260);
  if (mode === 'blood') { lab('3 HEARTS', 1250, 260); lab('BLUE BLOOD', 1250, 860); }
}
// a section of the sea: the Kestrel on top, how deep it goes, a sperm whale's dive (o.dive 0..1), its belly full of beaks
function depth(x, o) {
  const t = o.t || 0, g = x.createLinearGradient(0, 120, 0, H0); g.addColorStop(0, '#2ea0d8'); g.addColorStop(0.35, '#0a4a7c'); g.addColorStop(1, '#010a18'); sky(x, '#8fd8fa', '#d8f2fc', 120); x.fillStyle = g; x.fillRect(0, 120, W0, H0 - 120);
  sailShip(x, 960, 122, 2.2, { dir: 1, masts: 3 });
  const deepest = o.km || 3; x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 4; x.setLineDash([18, 14]); x.beginPath(); x.moveTo(170, 130); x.lineTo(170, 1040); x.stroke(); x.setLineDash([]);
  for (let km = 0; km <= deepest; km += 0.5) { const y = 130 + (km / deepest) * 900; x.beginPath(); x.moveTo(150, y); x.lineTo(190, y); x.stroke(); if (km % 1 === 0 && km > 0) ptext(x, `${km} KM`, 300, y, 54, { outline: INK }); }
  if (o.floor) { x.fillStyle = '#2a2a3a'; x.beginPath(); x.moveTo(0, 1040); for (let i = 0; i <= 20; i++) x.lineTo(i * 96, 1030 + 14 * Math.sin(i * 1.3)); x.lineTo(W0, H0); x.lineTo(0, H0); x.fill(); }
  if (o.dive != null) { const d = clamp(o.dive), y = lerp(200, 130 + (1.15 / deepest) * 900, d), xx = lerp(1300, 1100, d);
    inPic(x, xx, y, 34, (c) => { c.rotate(-1.2 * Math.min(1, d * 4) + (d > 0.9 ? 1.2 * (d - 0.9) * 10 : 0)); whale(c, { t, swim: 0.3 }); }, -1);
    if (d > 0.9) inPic(x, xx + 220, y + 20, 30, (c) => squid(c, { t, curl: 0.2, lx: 1 }), -1);
    if (o.clock) ptext(x, 'HOLDS ITS BREATH FOR OVER AN HOUR', W0 / 2 + 200, 1000, 60, { outline: INK }); }
  if (o.beaks) { // an x-ray of a sperm whale's stomach: thousands of squid beaks
    x.fillStyle = 'rgba(0,10,20,0.55)'; x.fillRect(0, 0, W0, H0); inPic(x, 960, 560, 110, (c) => whale(c, { t, swim: 0 }));
    x.save(); x.beginPath(); x.ellipse(860, 640, 260, 120, 0, 0, TAU); x.fillStyle = '#1a2a2a'; x.fill(); x.lineWidth = 8; x.strokeStyle = '#9ff'; x.stroke(); x.clip();
    for (let i = 0; i < 260; i++) { const px = 600 + rnd(i) * 520, py = 520 + rnd(i + 7) * 240; x.save(); x.translate(px, py); x.rotate(rnd(i + 3) * TAU); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(8, -12, 18, -4); x.quadraticCurveTo(8, -4, 0, 0); x.fillStyle = '#e8e2c8'; x.fill(); x.restore(); }
    x.restore(); ptext(x, 'THOUSANDS OF SQUID BEAKS', W0 / 2, 900, 80, { outline: INK });
  }
}
// under the Kestrel (bright, the cartoon sea): the hull above, the squid against it; a shape rising; whale clicks; sinking away
function under(x, o) {
  const t = o.t || 0, k = o.k || 0, mode = o.mode || 'hide';
  const g = x.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#46b4e6'); g.addColorStop(0.5, '#12609a'); g.addColorStop(1, '#03203e'); x.fillStyle = g; x.fillRect(0, 0, W0, H0);
  x.fillStyle = 'rgba(255,255,255,0.09)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(150 + i * 290, 0); x.lineTo(270 + i * 290, 0); x.lineTo(100 + i * 290 + 160 * Math.sin(t * 0.4 + i), H0); x.lineTo(20 + i * 290, H0); x.fill(); }
  // the surface from below, and the hull: a long dark curve with the keel
  x.fillStyle = 'rgba(200,240,255,0.55)'; x.fillRect(0, 0, W0, 70); x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i * 48, 70 + 6 * Math.sin(i + t * 1.5)); x.stroke();
  x.beginPath(); x.moveTo(260, 60); x.quadraticCurveTo(480, 330, 960, 340); x.quadraticCurveTo(1440, 330, 1660, 60); x.closePath(); x.fillStyle = '#3a2618'; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
  x.save(); x.clip(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(200, 80 + i * 32); x.quadraticCurveTo(960, 120 + i * 32 + 200, 1720, 80 + i * 32); x.stroke(); } x.restore();
  x.fillStyle = '#2a1a10'; x.fillRect(900, 330, 120, 26);
  // the hull's shadow below it
  const sh = x.createRadialGradient(960, 420, 60, 960, 420, 520); sh.addColorStop(0, 'rgba(0,20,40,0.5)'); sh.addColorStop(1, 'rgba(0,20,40,0)'); x.fillStyle = sh; x.fillRect(300, 300, 1320, 500);
  if (mode === 'rise') { // a huge dark shape coming up out of the deep
    const y = lerp(1300, 700, k); x.save(); x.globalAlpha = 0.85; inPic(x, 960, y, 150, (c) => { c.rotate(Math.PI / 2); squid(c, { t, curl: 0, color: '#1a1020', suckers: false }); }); x.restore();
  }
  if (mode === 'hide' || mode === 'whale') { // flat against the hull, arms trembling, the eye wide
    x.save(); x.translate(Math.sin(t * 30) * 2 * (o.shake || 0), 0); inPic(x, 820, 400, 150, (c) => { c.rotate(0.04); squid(c, { t: t * (1 + 5 * (o.shake || 0)), curl: -0.25, lx: mode === 'whale' ? -1 : 1 }); }, mode === 'whale' ? -1 : 1); x.restore();
    if (mode === 'whale') { x.save(); x.globalAlpha = 0.7; inPic(x, lerp(-300, 350, k), 820, 60, (c) => whale(c, { t, swim: 0.4 })); x.restore(); }
  }
  if (mode === 'sink') { const y = lerp(420, 1250, E2(k)); x.save(); x.globalAlpha = 1 - 0.6 * k; inPic(x, 960, y, 140, (c) => { c.rotate(-Math.PI / 2); squid(c, { t, curl: 0.4 }); }); x.restore(); }
  if (mode === 'click') { // the whale on the left sends clicks out; the rings spread under the empty hull and nothing comes back
    inPic(x, 260, 760, 52, (c) => whale(c, { t, swim: 0.1, jaw: 0.3 }));
    for (let i = 0; i < 5; i++) { const r = ((t * 420 + i * 260) % 1300), a = clamp(1 - r / 1300); x.beginPath(); x.arc(640, 690, r, -0.9, 0.5); x.lineWidth = 12; x.strokeStyle = `rgba(255,255,255,${0.75 * a})`; x.stroke(); }
  }
}
const E2 = (k) => k * k * (3 - 2 * k);
// 1820: a sperm whale rams the whaleship Essex; then the book it inspired
function essex(x, o) {
  const t = o.t || 0, k = o.k || 0;
  if (o.book) { x.fillStyle = '#1a1612'; x.fillRect(0, 0, W0, H0); x.save(); x.translate(W0 / 2, H0 / 2); x.rotate(0.03); x.scale(1 + 0.05 * k, 1 + 0.05 * k);
    x.fillStyle = '#1e3a5a'; x.fillRect(-420, -480, 840, 960); x.lineWidth = 8; x.strokeStyle = '#e0c070'; x.strokeRect(-380, -440, 760, 880);
    ptext(x, 'MOBY-DICK', 0, -300, 120, { font: 'FellSC', color: '#f0d080', weight: 400 }); ptext(x, 'or, THE WHALE', 0, -190, 56, { font: 'Fell', color: '#f0d080', weight: 400 });
    inPic(x, 0, 120, 42, (c) => whale(c, { t, swim: 0.2, scars: false, color: '#ddd' }), -1); ptext(x, 'HERMAN MELVILLE', 0, 380, 56, { font: 'FellSC', color: '#f0d080', weight: 400 }); x.restore(); return; }
  sky(x, '#d0dce2', '#ece8dc', 560); seaBand(x, 540, '#507a8e', '#243e4e', t);
  const hit = clamp((k - 0.45) * 4), shake = hit > 0 && hit < 1 ? Math.sin(t * 40) * 6 : 0;
  x.save(); x.translate(shake, 0); x.rotate(hit * 0.05); sailShip(x, 640, 570, 8.5, { dir: 1, masts: 3, hull: '#3a2a20' }); x.restore();
  inPic(x, lerp(1700, 1080, Math.min(1, k * 1.9)), 590, 45, (c) => whale(c, { t, swim: 0.35, wide: true }), -1);
  if (hit > 0) { x.fillStyle = `rgba(255,255,255,${0.8 * (1 - hit * 0.6)})`; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(860 + rnd(i) * 160, 560 - rnd(i + 3) * 220 * hit, 10 + rnd(i + 6) * 22, 0, TAU); x.fill(); } }
}
// 2008: a little boat drifting among sperm whales asleep, standing straight up under the surface
function naps(x, o) {
  const t = o.t || 0, k = o.k || 0; sky(x, '#8ed6f8', '#dcf2fb', 360);
  const g = x.createLinearGradient(0, 360, 0, H0); g.addColorStop(0, '#2c9ad0'); g.addColorStop(1, '#0a3a66'); x.fillStyle = g; x.fillRect(0, 360, W0, H0 - 360);
  for (const [wx, wy, s] of [[300, 700, 36], [640, 760, 40], [1280, 720, 38], [1620, 780, 34], [980, 820, 42]]) inPic(x, wx, wy + 6 * Math.sin(t * 0.5 + wx), s, (c) => whaleUp(c, { t }));
  x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i * 48, 362 + 5 * Math.sin(i + t)); x.stroke();
  const bx = lerp(820, 1040, k); x.save(); x.translate(bx, 360); x.beginPath(); x.moveTo(-110, -40); x.lineTo(120, -40); x.lineTo(90, 10); x.lineTo(-90, 10); x.closePath(); x.fillStyle = '#f2f2ee'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.fillStyle = '#e04a3a'; x.fillRect(-110, -40, 230, 12); x.restore();
  stickman(x, bx - 40, 320, 30, { arms: 'out' }); stickman(x, bx + 45, 320, 30, { arms: 'out' });
  if (k > 0.35) ptext(x, 'shh!', bx + 120, 200, 70, { color: '#fff', outline: INK });
  for (let i = 0; i < 3; i++) { const z = ((t * 0.6 + i * 0.33) % 1); ptext(x, 'z', 680 + z * 60, 610 - z * 120, 40 + z * 30, { color: `rgba(255,255,255,${1 - z})` }); }
}
// 1930s: a steel navy tanker, the Brunswick, and a giant squid on its side
function brunswick(x, o) {
  const t = o.t || 0, k = o.k || 0; sky(x, '#c8d4da', '#e8e6de', 560); seaBand(x, 540, '#4a6e80', '#203848', t);
  x.save(); x.translate(lerp(40, -40, k), 0);
  x.fillStyle = '#5a6066'; x.beginPath(); x.moveTo(160, 500); x.lineTo(1700, 500); x.lineTo(1780, 450); x.lineTo(1740, 610); x.lineTo(240, 610); x.lineTo(160, 560); x.closePath(); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  x.fillStyle = '#e8e4da'; x.fillRect(1180, 400, 200, 100); x.strokeRect(1180, 400, 200, 100); x.fillStyle = '#3a3a3a'; x.fillRect(360, 360, 70, 140); x.strokeRect(360, 360, 70, 140); x.fillRect(1260, 350, 30, 50);
  x.restore(); inPic(x, 1000, 600, 120, (c) => { c.rotate(-0.2); squid(c, { t, curl: 0.9, lx: -1 }); }, -1);
}
// sailors' tales (old engraving style): a ship in the grip of giant arms, tiny sailors with axes
function taper(x, f, w0, w1, { n = 48, fill = '#a85a4a', suck = '#f3dcc8', side = 1 } = {}) {
  const L = [], R = [], P = [];
  for (let i = 0; i <= n; i++) { const u = i / n, [px, py] = f(u), a = f(Math.max(0, u - 0.01)), b = f(Math.min(1, u + 0.01)), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l, w = lerp(w0, w1, u);
    L.push([px + nx * w, py + ny * w]); R.push([px - nx * w, py - ny * w]); P.push([px, py, nx, ny, w]); }
  x.beginPath(); x.moveTo(...L[0]); for (const p of L) x.lineTo(...p); for (const p of R.reverse()) x.lineTo(...p); x.closePath(); x.fillStyle = fill; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke();
  for (let i = 3; i < n - 2; i += 2) { const [px, py, nx, ny, w] = P[i]; x.beginPath(); x.arc(px + side * nx * w * 0.55, py + side * ny * w * 0.55, w * 0.3, 0, TAU); x.fillStyle = suck; x.fill(); x.lineWidth = 2.5; x.stroke(); }
}
const bez = (a, c, b) => (u) => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
function tales(x, o) {
  const t = o.t || 0, k = o.k || 0; sky(x, '#e8dcc0', '#f2e8d2', 640);
  x.strokeStyle = 'rgba(90,60,30,0.18)'; x.lineWidth = 2; for (let i = 0; i < 60; i++) { x.beginPath(); x.moveTo(0, 20 + i * 10); x.lineTo(W0, 10 + i * 10); x.stroke(); }
  seaBand(x, 640, '#8a7a5e', '#4a3e2c', t, 'rgba(40,30,20,0.35)');
  x.save(); x.translate(W0 / 2, 660); x.rotate(-0.06 + 0.02 * Math.sin(t * 0.8)); x.translate(-W0 / 2, -660);
  sailShip(x, 940, 660, 9, { dir: 1, masts: 3, hull: '#5a4028', sail: '#efe4c8' });
  for (const [sx, ar] of [[880, 'up'], [960, 'out'], [1030, 'up']]) stickman(x, sx, 632, 24, { arms: ar, t });
  x.restore();
  const w = Math.sin(t * 1.2) * 30;
  taper(x, bez([1420, 820], [1560, 180 + w], [1010, 330]), 46, 9, { side: -1 });
  taper(x, bez([400, 820], [250, 260 - w], [860, 380]), 42, 8);
  taper(x, bez([1650, 860], [1800, 420], [1540, 300 + w]), 34, 6, { side: -1 });
  x.lineWidth = 26; x.strokeStyle = '#6a4a2a'; x.strokeRect(13, 13, W0 - 26, H0 - 26); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(34, 34, W0 - 68, H0 - 68);
  ptext(x, "SAILORS' TALES", W0 / 2, 110, 100, { font: 'Pirata', color: '#3a2414', weight: 400 });
}
const PICS = { tales, kraken, alecton, verne, deep, bus, body, depth, under, essex, naps, brunswick };
export function picture(x, name, o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = x.lineCap = 'round'; x.globalAlpha = 1; PICS[name](x, o); }
