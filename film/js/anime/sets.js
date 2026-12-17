// The Second Envelope: painted anime backgrounds. Our own hidden mountain village, Kazamori ("the wind forest"):
// wooden houses with white plaster, dark beams and curved tiled roofs, red paper lanterns, cloth door curtains, stone
// steps, a waterfall off the cliffs, and the village's landmark: a giant ancient camphor tree on the cliff top with a
// red gate and a bell under it. Every set is drawn in layers with parallax; the ground plane (where people stand) is
// world y = 0 at parallax 1.
//
//   SETS[name](g, cam, { tod, t })   tod: 'day' | 'sunset' | 'dusk' | 'night' | 'dawn'
import { INK } from './chars.js';
const TAU = Math.PI * 2;
export const W = { w: 1920, h: 1080 };

export const TOD = {
  day: { sky: ['#4ea6e6', '#8fcdf2', '#e4f4fb'], far: '#a9c9df', mid: '#7fa6a0', near: '#4f7d5a', light: '#fff8e6', sun: '#fffbe8', win: null, tint: null, mist: 'rgba(235,245,255,0.5)', water: ['#5aa6d6', '#2f6f9e'] },
  sunset: { sky: ['#30437e', '#d9677a', '#ffc27a'], far: '#9a6f9a', mid: '#6e4f74', near: '#3f3250', light: '#ffd29a', sun: '#fff0b8', win: '#ffd27a', tint: ['rgba(255,140,70,0.16)', 'source-atop'], mist: 'rgba(255,190,160,0.4)', water: ['#e7946f', '#5a3f66'] },
  dusk: { sky: ['#1f2552', '#6a4f86', '#e08a76'], far: '#5a4f7a', mid: '#3c3760', near: '#26233f', light: '#ffb98a', sun: '#ffd7a0', win: '#ffcf6a', tint: ['rgba(80,60,140,0.25)', 'source-atop'], mist: 'rgba(160,140,200,0.35)', water: ['#6c5a8c', '#23203e'] },
  night: { sky: ['#04071a', '#0f1838', '#22305e'], far: '#18203f', mid: '#111830', near: '#0b1022', light: '#9fb6ff', sun: '#f2f4ff', win: '#ffc85a', tint: ['rgba(30,45,110,0.3)', 'source-atop'], mist: 'rgba(80,100,160,0.25)', water: ['#1c2a52', '#070b1c'] },
  dawn: { sky: ['#5875b4', '#e8a4a6', '#ffd9a8'], far: '#a48cae', mid: '#7a6e90', near: '#4a4a62', light: '#ffe0b0', sun: '#fff4d0', win: '#ffd890', tint: ['rgba(255,190,150,0.14)', 'source-atop'], mist: 'rgba(255,225,210,0.45)', water: ['#d8a6a8', '#5a5f86'] },
};

// ------------------------------------------------------------------ utilities
export function rnd(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function mix(a, b, k) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
function line(g, w, c = INK) { g.lineWidth = w; g.strokeStyle = c; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
// a parallax layer: p = 0 sticks to the screen, 1 moves with the ground plane
export function layer(g, cam, p, fn) {
  g.save(); const z = 1 + (cam.z - 1) * p; g.translate(W.w / 2, W.h / 2); g.scale(z, z); g.translate(-cam.x * p, -cam.y * p); fn(); g.restore();
}

// ------------------------------------------------------------------ sky, sun, clouds, stars
export function sky(g, T, t = 0, o = {}) {
  const gr = g.createLinearGradient(0, 0, 0, W.h * (o.low || 0.85)); T.sky.forEach((c, i) => gr.addColorStop(i / (T.sky.length - 1), c));
  g.fillStyle = gr; g.fillRect(0, 0, W.w, W.h);
  if (T === TOD.night) { const r = rnd(7); g.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { const x = r() * W.w, y = r() * W.h * 0.6, s = r() * 1.8 + 0.4; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + r()) + i)); g.fillRect(x, y, s, s); } g.globalAlpha = 1; }
  if (o.sun !== false) {
    const sx = o.sunX ?? W.w * 0.72, sy = o.sunY ?? (T === TOD.day ? 150 : T === TOD.night ? 160 : 560), r = T === TOD.night ? 60 : 90;
    const halo = g.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 6); halo.addColorStop(0, T.sun + 'cc'); halo.addColorStop(1, T.sun + '00');
    g.fillStyle = halo; g.fillRect(0, 0, W.w, W.h);
    g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fillStyle = T.sun; g.fill();
    if (T === TOD.night) { g.fillStyle = 'rgba(200,210,240,0.35)'; for (const [a, b, c] of [[-18, -10, 14], [15, 20, 10], [-5, 25, 7]]) { g.beginPath(); g.arc(sx + a, sy + b, c, 0, TAU); g.fill(); } }
  }
}
export function cloud(g, x, y, s, T, seed = 1) {
  const r = rnd(seed), puffs = [];
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; puffs.push([x + Math.cos(a) * -110 * s + (r() - 0.5) * 30 * s, y - Math.sin(a) * 50 * s - r() * 30 * s, (36 + r() * 34) * s]); }
  puffs.push([x - 60 * s, y - 70 * s, 55 * s], [x + 20 * s, y - 85 * s, 62 * s], [x + 70 * s, y - 50 * s, 45 * s]);
  const night = T === TOD.night, base = night ? '#2a3660' : T === TOD.sunset ? '#ffd9c0' : T === TOD.dusk ? '#9a86b8' : T === TOD.dawn ? '#ffe6d8' : '#ffffff';
  const shade = night ? '#18203f' : T === TOD.sunset ? '#c9799a' : T === TOD.dusk ? '#5a4f86' : T === TOD.dawn ? '#c89cb4' : '#b9d4ea';
  g.fillStyle = shade; for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(px, py + pr * 0.12, pr, 0, TAU); g.fill(); }
  g.fillStyle = base; for (const [px, py, pr] of puffs) { g.beginPath(); g.arc(px - pr * 0.12, py - pr * 0.1, pr * 0.9, 0, TAU); g.fill(); }
}
export function clouds(g, cam, T, t, p = 0.08, n = 6, y0 = 120, seed = 3) {
  layer(g, cam, p, () => { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = -1400 + i * 650 + r() * 200 + t * 6, y = y0 + r() * 220; cloud(g, ((x + 2000) % 4000) - 2000, y - W.h / 2, 0.8 + r() * 0.9, T, seed + i); } });
}

// a mountain ridge: noise from sines; fills to the bottom
function ridge(g, x0, x1, base, amp, seed, col, step = 12) {
  const r = rnd(seed), ph = [r() * 9, r() * 9, r() * 9, r() * 9];
  g.beginPath(); g.moveTo(x0, base + 2000);
  for (let x = x0; x <= x1; x += step) {
    const y = base - amp * (0.55 * Math.sin(x * 0.0021 + ph[0]) + 0.3 * Math.sin(x * 0.0057 + ph[1]) + 0.15 * Math.sin(x * 0.013 + ph[2]) + 0.06 * Math.sin(x * 0.041 + ph[3]) + 0.5);
    g.lineTo(x, y);
  }
  g.lineTo(x1, base + 2000); g.closePath(); g.fillStyle = col; g.fill();
}
export function mountains(g, cam, T, o = {}) {
  const sk = T.sky[T.sky.length - 1];
  layer(g, cam, 0.12, () => { ridge(g, -3000, 3000, (o.y ?? 60) - 40, 260, 11, mix(T.far, sk, 0.45)); });
  layer(g, cam, 0.22, () => { ridge(g, -3000, 3000, (o.y ?? 60) + 60, 220, 23, T.far); mist(g, -3000, (o.y ?? 60) + 40, 6000, 160, T); });
  if (o.mid !== false) layer(g, cam, 0.38, () => { ridge(g, -3000, 3000, (o.y ?? 60) + 170, 170, 37, T.mid); mist(g, -3000, (o.y ?? 60) + 150, 6000, 140, T); });
}
export function mist(g, x, y, w, h, T) { const gr = g.createLinearGradient(0, y - h, 0, y + h * 0.4); gr.addColorStop(0, T.mist.replace(/[\d.]+\)$/, '0)')); gr.addColorStop(0.7, T.mist); gr.addColorStop(1, T.mist.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x, y - h, w, h * 1.4); }

// ------------------------------------------------------------------ buildings
const ROOFS = ['#3d4b63', '#7a3628', '#45584a', '#5b4a6a', '#2f3a4e'];
export function roofShape(g, x, y, w, h, ov) { // curved eaves turning up at the tips
  g.beginPath(); g.moveTo(x - ov, y - h * 0.12); g.quadraticCurveTo(x - ov * 0.6, y + h * 0.05, x, y + h * 0.04); g.lineTo(x + w, y + h * 0.04);
  g.quadraticCurveTo(x + w + ov * 0.6, y + h * 0.05, x + w + ov, y - h * 0.12); g.quadraticCurveTo(x + w * 0.88, y - h * 0.35, x + w * 0.82, y - h); g.lineTo(x + w * 0.18, y - h);
  g.quadraticCurveTo(x + w * 0.12, y - h * 0.35, x - ov, y - h * 0.12); g.closePath();
}
export function lantern(g, x, y, s, T, t = 0, col = '#d8352c') {
  const lit = T.win; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.3 + x) * 0.04);
  g.beginPath(); g.moveTo(0, -18 * s); g.lineTo(0, -10 * s); line(g, 1.5 * s);
  if (lit) { const gl = g.createRadialGradient(0, 8 * s, 2, 0, 8 * s, 60 * s); gl.addColorStop(0, 'rgba(255,190,90,0.55)'); gl.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gl; g.fillRect(-60 * s, -52 * s, 120 * s, 120 * s); }
  g.beginPath(); g.ellipse(0, 8 * s, 11 * s, 15 * s, 0, 0, TAU); g.fillStyle = lit ? '#ff7a4a' : col; g.fill(); line(g, 1.4 * s);
  g.beginPath(); for (const k of [-0.5, 0, 0.5]) { g.moveTo(-11 * s * Math.cos(k * 1.2), 8 * s + k * 26 * s); g.lineTo(11 * s * Math.cos(k * 1.2), 8 * s + k * 26 * s); } line(g, 0.8 * s, 'rgba(60,10,10,0.5)');
  rect(g, -6 * s, -8 * s, 12 * s, 3 * s, '#2a1a12'); rect(g, -6 * s, 22 * s, 12 * s, 3 * s, '#2a1a12');
  g.restore();
}
// a house: x = left, y = ground, w, h (wall height), o: floors, roof, noren, lit, seed, lanterns, sign
export function house(g, x, y, w, h, T, o = {}) {
  const r = rnd(o.seed || 1), roof = o.roof || ROOFS[Math.floor(r() * ROOFS.length)], wall = T === TOD.night ? '#3a3a52' : T === TOD.dusk ? '#9a8aa8' : T === TOD.sunset ? '#f2cfae' : '#efe4cc';
  const wood = T === TOD.night ? '#1e1820' : '#5a3a26', lw = Math.max(1.2, w / 160);
  const floors = o.floors || 1, fh = h / floors;
  // stone footing
  rect(g, x - 4, y - h * 0.07, w + 8, h * 0.07, T === TOD.night ? '#2a2c3a' : '#8a8478');
  for (let f = 0; f < floors; f++) {
    const fy = y - h * 0.07 - f * fh, fw = w * (1 - f * 0.12), fx = x + (w - fw) / 2;
    rect(g, fx, fy - fh * 0.93, fw, fh * 0.93, wall);
    // beams and posts
    g.fillStyle = wood; g.fillRect(fx, fy - fh * 0.93, fw, fh * 0.07); g.fillRect(fx, fy - fh * 0.5, fw, fh * 0.05);
    const posts = Math.max(2, Math.round(fw / 70)); for (let i = 0; i <= posts; i++) g.fillRect(fx + (fw - fw * 0.04) * i / posts, fy - fh * 0.93, fw * 0.04, fh * 0.93);
    // windows (lattice), lit at night
    const nw = Math.max(1, posts - 1);
    for (let i = 0; i < nw; i++) {
      if (r() < 0.25 && f === 0 && o.noren !== undefined && i === Math.floor(nw / 2)) continue;
      const wx = fx + fw * (i + 0.5) / nw - fw * 0.12, wy = fy - fh * 0.8, ww = fw * 0.24 / Math.max(1, nw / 2.5), wh = fh * 0.26;
      const lit = T.win && r() < 0.75; if (lit) { const gl = g.createRadialGradient(wx + ww / 2, wy + wh / 2, 2, wx + ww / 2, wy + wh / 2, ww * 1.4); gl.addColorStop(0, 'rgba(255,200,100,0.45)'); gl.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gl; g.fillRect(wx - ww, wy - wh, ww * 3, wh * 3); }
      rect(g, wx, wy, ww, wh, lit ? T.win : (T === TOD.night ? '#151524' : '#e9dcc0'));
      g.beginPath(); for (let k = 1; k < 3; k++) { g.moveTo(wx + ww * k / 3, wy); g.lineTo(wx + ww * k / 3, wy + wh); g.moveTo(wx, wy + wh * k / 3); g.lineTo(wx + ww, wy + wh * k / 3); } line(g, lw * 0.6, wood);
      g.strokeStyle = wood; g.lineWidth = lw; g.strokeRect(wx, wy, ww, wh);
    }
    // a door with a cloth curtain on the ground floor
    if (f === 0 && o.noren !== undefined) {
      const dw = fw * 0.3, dx = fx + fw * 0.35, dy = fy - fh * 0.48;
      rect(g, dx, dy, dw, fh * 0.48, T === TOD.night ? '#ffb860' : '#2a1e18');
      g.fillStyle = o.noren || '#2b4a7a'; for (let k = 0; k < 4; k++) { g.fillRect(dx + k * dw / 4 + 1, dy, dw / 4 - 3, fh * 0.22); }
      if (o.sign) { g.fillStyle = '#f4ead2'; g.beginPath(); g.arc(dx + dw / 2, dy + fh * 0.11, fh * 0.06, 0, TAU); g.fill(); g.fillStyle = o.noren || '#2b4a7a'; g.beginPath(); g.arc(dx + dw / 2, dy + fh * 0.11, fh * 0.035, 0, Math.PI); g.fill(); }
    }
    // the eave's shadow on the wall
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(fx, fy - fh * 0.93, fw, fh * 0.12);
    // roof
    const rh = fh * (f === floors - 1 ? 0.55 : 0.28), ov = fw * 0.12;
    roofShape(g, fx, fy - fh * 0.93, fw, rh, ov); g.fillStyle = roof; g.fill(); line(g, lw);
    g.save(); roofShape(g, fx, fy - fh * 0.93, fw, rh, ov); g.clip();
    g.beginPath(); for (let i = -2; i < fw / 14 + 4; i++) { const tx = fx - ov + i * 14; g.moveTo(tx, fy - fh * 0.93 + rh * 0.1); g.lineTo(fx + fw / 2 + (tx - fx - fw / 2) * 0.7, fy - fh * 0.93 - rh); } line(g, lw * 0.7, 'rgba(0,0,0,0.25)');
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(fx - ov, fy - fh * 0.93 - rh, fw * 0.45, rh * 1.2); g.restore();
    rect(g, fx + fw * 0.15, fy - fh * 0.93 - rh - 5, fw * 0.7, 8, mix(roof, '#000000', 0.35));
    // ridge ornaments
    for (const ex of [fx + fw * 0.15, fx + fw * 0.85]) { g.beginPath(); g.arc(ex, fy - fh * 0.93 - rh - 1, 7, Math.PI, 0); g.fillStyle = mix(roof, '#000000', 0.35); g.fill(); }
  }
  if (o.lanterns) { const n = o.lanterns; for (let i = 0; i < n; i++) lantern(g, x + w * (i + 0.5) / n, y - h * 0.07 - fh * 0.93 + 22, Math.max(0.8, w / 260), T, o.t || 0); }
}

export function tree(g, x, y, s, T, kind = 'round', seed = 5, t = 0) {
  const r = rnd(seed), night = T === TOD.night;
  const leaf = kind === 'sakura' ? ['#f7b8cc', '#e08aa6', '#ffe0ea'] : kind === 'cedar' ? ['#3e6e4c', '#284a34', '#6a9a6a'] : ['#5f9a4a', '#3c6e34', '#9acb6a'];
  const L = leaf.map((c) => (night ? mix(c, '#101a3a', 0.65) : T === TOD.sunset ? mix(c, '#ff9a60', 0.2) : T === TOD.dusk ? mix(c, '#3a3060', 0.45) : c));
  const bark = night ? '#1a1418' : '#5a3a28';
  g.fillStyle = bark; g.beginPath(); g.moveTo(x - 14 * s, y); g.quadraticCurveTo(x - 6 * s, y - 120 * s, x - 4 * s, y - 220 * s); g.lineTo(x + 4 * s, y - 220 * s); g.quadraticCurveTo(x + 6 * s, y - 120 * s, x + 14 * s, y); g.closePath(); g.fill(); line(g, 2 * s);
  const sway = Math.sin(t * 0.8 + seed) * 4 * s;
  const clumps = kind === 'cedar' ? [[0, -330, 70], [-30, -260, 85], [30, -250, 85], [-45, -180, 95], [45, -175, 95], [0, -200, 90]] : [[0, -290, 95], [-80, -240, 80], [80, -240, 85], [-40, -200, 80], [50, -195, 75], [-110, -190, 60], [110, -195, 62], [0, -230, 90]];
  for (const [cx, cy, cr] of clumps) { g.beginPath(); g.arc(x + cx * s + sway, y + cy * s + cr * 0.15 * s, cr * s, 0, TAU); g.fillStyle = L[1]; g.fill(); }
  for (const [cx, cy, cr] of clumps) { g.beginPath(); g.arc(x + cx * s - cr * 0.12 * s + sway, y + cy * s - cr * 0.1 * s, cr * 0.82 * s, 0, TAU); g.fillStyle = L[0]; g.fill(); }
  for (const [cx, cy, cr] of clumps) { g.beginPath(); g.arc(x + cx * s - cr * 0.3 * s + sway, y + cy * s - cr * 0.38 * s, cr * 0.32 * s, 0, TAU); g.fillStyle = L[2]; g.globalAlpha = night ? 0.3 : 0.75; g.fill(); g.globalAlpha = 1; }
}

// the village landmark: a giant camphor tree on the cliff, a red gate and a bell under it
export function greatTree(g, x, y, s, T, t = 0) {
  const night = T === TOD.night, bark = night ? '#1c1418' : '#4a3020';
  g.fillStyle = bark; g.beginPath(); g.moveTo(x - 60 * s, y); g.bezierCurveTo(x - 30 * s, y - 150 * s, x - 70 * s, y - 260 * s, x - 150 * s, y - 330 * s); g.lineTo(x - 120 * s, y - 345 * s);
  g.bezierCurveTo(x - 30 * s, y - 280 * s, x - 10 * s, y - 300 * s, x + 10 * s, y - 380 * s); g.lineTo(x + 30 * s, y - 380 * s); g.bezierCurveTo(x + 40 * s, y - 300 * s, x + 60 * s, y - 280 * s, x + 160 * s, y - 330 * s);
  g.lineTo(x + 170 * s, y - 315 * s); g.bezierCurveTo(x + 70 * s, y - 250 * s, x + 30 * s, y - 150 * s, x + 60 * s, y); g.closePath(); g.fill(); line(g, 2.5 * s);
  const r = rnd(99), L = ['#4f8a44', '#335f30', '#8fc068'].map((c) => (night ? mix(c, '#101a3a', 0.65) : T === TOD.sunset ? mix(c, '#ff9a60', 0.22) : c));
  const cl = []; for (let i = 0; i < 26; i++) { const a = Math.PI * (1.05 + 0.9 * r()), d = 120 + r() * 170; cl.push([x + Math.cos(a) * d * 1.5 * s, y - 360 * s + Math.sin(a) * d * 0.7 * s, (60 + r() * 60) * s]); }
  const sw = Math.sin(t * 0.6) * 3 * s;
  for (const [cx, cy, cr] of cl) { g.beginPath(); g.arc(cx + sw, cy + cr * 0.15, cr, 0, TAU); g.fillStyle = L[1]; g.fill(); }
  for (const [cx, cy, cr] of cl) { g.beginPath(); g.arc(cx - cr * 0.12 + sw, cy - cr * 0.12, cr * 0.84, 0, TAU); g.fillStyle = L[0]; g.fill(); }
  for (const [cx, cy, cr] of cl) { g.beginPath(); g.arc(cx - cr * 0.3 + sw, cy - cr * 0.4, cr * 0.3, 0, TAU); g.fillStyle = L[2]; g.globalAlpha = night ? 0.25 : 0.7; g.fill(); g.globalAlpha = 1; }
  // the red gate
  const gc = night ? '#5a1a1a' : '#c8322a';
  rect(g, x - 95 * s, y - 120 * s, 12 * s, 120 * s, gc); rect(g, x + 83 * s, y - 120 * s, 12 * s, 120 * s, gc);
  g.beginPath(); g.moveTo(x - 125 * s, y - 128 * s); g.quadraticCurveTo(x, y - 118 * s, x + 125 * s, y - 128 * s); g.lineTo(x + 120 * s, y - 140 * s); g.quadraticCurveTo(x, y - 132 * s, x - 120 * s, y - 140 * s); g.closePath(); g.fillStyle = night ? '#2a1010' : '#2a1a18'; g.fill();
  rect(g, x - 105 * s, y - 108 * s, 210 * s, 10 * s, gc);
  // the bell
  g.beginPath(); g.moveTo(x - 14 * s, y - 70 * s); g.quadraticCurveTo(x - 16 * s, y - 98 * s, x, y - 98 * s); g.quadraticCurveTo(x + 16 * s, y - 98 * s, x + 14 * s, y - 70 * s); g.closePath(); g.fillStyle = night ? '#4a3a1a' : '#b08a3a'; g.fill(); line(g, 1.5 * s);
}

// ------------------------------------------------------------------ ground, water, rain
export function ground(g, cam, T, kind = 'street', o = {}) {
  layer(g, cam, 1, () => {
    const c = kind === 'street' ? (T === TOD.night ? ['#2a2a3a', '#1c1c2a'] : T === TOD.sunset ? ['#c9a07a', '#9a7460'] : ['#cdb48c', '#a88e6a'])
      : kind === 'grass' ? (T === TOD.night ? ['#1a2a2a', '#101a1c'] : T === TOD.sunset ? ['#8a8a4a', '#5a5a34'] : ['#7fb05a', '#5a8a44']) : ['#7a6a5a', '#5a4a3a'];
    const gr = g.createLinearGradient(0, 0, 0, 900); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(-4000, 0, 8000, 1400);
    const r = rnd(o.seed || 4);
    if (kind === 'street') { for (let i = 0; i < 260; i++) { const x = -3800 + r() * 7600, y = 10 + r() * 500, w = 30 + r() * 60; g.beginPath(); g.ellipse(x, y, w, w * 0.25, 0, 0, TAU); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.stroke(); } }
    if (kind === 'grass') { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2; for (let i = 0; i < 500; i++) { const x = -3800 + r() * 7600, y = 5 + r() * 500; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 12 - r() * 10); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-4000, 0, 8000, 6);
  });
}
export function water(g, x, y, w, h, T, t, o = {}) {
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, T.water[0]); gr.addColorStop(1, T.water[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
  const r = rnd(o.seed || 9); g.fillStyle = T === TOD.night ? 'rgba(200,210,255,0.35)' : 'rgba(255,255,255,0.55)';
  for (let i = 0; i < (o.n || 120); i++) { const yy = y + r() * h, ww = 20 + r() * 80 * (0.3 + (yy - y) / h), xx = x + ((r() * w + t * (20 + r() * 30) * (o.flow ?? 1)) % w); g.fillRect(xx, yy, ww, 2 + (yy - y) / h * 3); }
  if (o.sunX !== undefined) { const gl = g.createLinearGradient(o.sunX - 80, 0, o.sunX + 80, 0); gl.addColorStop(0, 'rgba(255,230,160,0)'); gl.addColorStop(0.5, 'rgba(255,230,160,0.5)'); gl.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = gl; g.fillRect(o.sunX - 80, y, 160, h); }
}
export function rain(g, t, k = 1, o = {}) {
  const r = rnd(12); g.strokeStyle = o.col || 'rgba(190,210,255,0.45)'; g.lineWidth = o.w || 2; g.beginPath();
  for (let i = 0; i < 420 * k; i++) { const sp = 1400 + r() * 600, x = ((r() * 2300 + t * 220) % 2300) - 200, y = ((r() * 1300 + t * sp) % 1300) - 120, l = 30 + r() * 40; g.moveTo(x, y); g.lineTo(x - l * 0.25, y + l); }
  g.stroke();
}
export function petals(g, t, n = 40, col = '#ffc4d6') {
  const r = rnd(44);
  for (let i = 0; i < n; i++) { const x = ((r() * 2200 + t * (60 + r() * 60)) % 2200) - 140, y = ((r() * 1200 + t * (50 + r() * 40)) % 1200) - 60, a = t * (1 + r()) + i;
    g.save(); g.translate(x + Math.sin(t + i) * 30, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 7, 4, 0, 0, TAU); g.fillStyle = col; g.fill(); g.restore(); }
}
export function leaves(g, t, n = 24) { petals(g, t, n, '#9cc46a'); }
export function birds(g, t, x0, y0, n = 5) {
  for (let i = 0; i < n; i++) { const x = x0 + t * 60 + i * 50, y = y0 + Math.sin(i * 2.1) * 30, f = Math.sin(t * 8 + i) * 6;
    g.beginPath(); g.moveTo(x - 12, y - f); g.quadraticCurveTo(x - 5, y - 4, x, y); g.quadraticCurveTo(x + 5, y - 4, x + 12, y - f); line(g, 2.2, '#2a2a3a'); }
}

// ------------------------------------------------------------------ the sets
function waterfall(g, x, y, w, h, T, t) {
  const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(200,230,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(180,215,245,0.8)');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(150,190,230,0.7)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 14; i++) { const xx = x + (i + 0.5) * w / 14, o = (t * 300 + i * 70) % 120; for (let yy = y - 120 + o; yy < y + h; yy += 120) { g.moveTo(xx, yy); g.lineTo(xx, yy + 50); } } g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(x + w / 2 + Math.sin(i * 2 + t * 2) * w * 0.8, y + h - 10 + Math.cos(i * 3 + t) * 10, 20 + (i % 3) * 8, 0, TAU); g.fill(); }
}
function cliff(g, x, y, w, h, T, seed) {
  const r = rnd(seed), c = T === TOD.night ? ['#1a1e30', '#11142a'] : T === TOD.sunset ? ['#8a5a60', '#5a3a4a'] : T === TOD.dusk ? ['#4a3e62', '#2e2a48'] : ['#8c8a86', '#5e5c5a'];
  g.beginPath(); g.moveTo(x, y + h); let px = x; g.lineTo(x + w * 0.05, y + h * 0.3);
  for (let i = 0; i <= 10; i++) { px = x + w * (0.05 + 0.9 * i / 10); g.lineTo(px, y + r() * h * 0.08); }
  g.lineTo(x + w, y + h); g.closePath(); g.fillStyle = c[0]; g.fill();
  g.strokeStyle = c[1]; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 18; i++) { const xx = x + w * (0.08 + r() * 0.84), yy = y + h * (0.1 + r() * 0.7); g.moveTo(xx, yy); g.lineTo(xx + (r() - 0.5) * 30, yy + 40 + r() * 60); } g.stroke();
}
// rows of houses on terraces (the valley view)
function terrace(g, x0, x1, y, s, T, seed, t) {
  const r = rnd(seed); let x = x0;
  while (x < x1) { const w = (90 + r() * 80) * s, h = (60 + r() * 50) * s; house(g, x, y - r() * 10 * s, w, h, T, { seed: seed + Math.floor(x), floors: r() < 0.3 ? 2 : 1, t }); x += w + (8 + r() * 30) * s; if (r() < 0.2) { tree(g, x, y, 0.35 * s, T, r() < 0.5 ? 'round' : 'cedar', seed + x, t); x += 40 * s; } }
}

export const SETS = {
  // the whole village from the hillside: mountains, waterfall, the great tree on the cliff, terraces of roofs
  valley(g, cam, { tod = 'day', t = 0 } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 1450 }); clouds(g, cam, T, t, 0.06, 7, 120, 5); mountains(g, cam, T, { y: 20 });
    layer(g, cam, 0.5, () => { cliff(g, 100, -40, 1000, 600, T, 3); waterfall(g, 430, -20, 80, 520, T, t); greatTree(g, 780, -38, 0.75, T, t); mist(g, -2000, 330, 5000, 160, T); });
    layer(g, cam, 0.62, () => { terrace(g, -1800, 1800, 140, 1.0, T, 21, t); });
    layer(g, cam, 0.78, () => { terrace(g, -2000, 2000, 300, 1.35, T, 33, t); mist(g, -3000, 320, 6000, 120, T); });
    layer(g, cam, 0.95, () => { terrace(g, -2200, 2200, 520, 1.9, T, 47, t); });
    birds(g, t, 300, 250, 6);
  },
  // a village street seen from the side: a back row of roofs, the shop fronts, lanterns strung across
  street(g, cam, { tod = 'day', t = 0, shop = true } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 1500, low: 0.7 }); clouds(g, cam, T, t, 0.05, 6, 80, 8); mountains(g, cam, T, { y: -120, mid: false });
    layer(g, cam, 0.35, () => { greatTree(g, 600, -380, 0.55, T, t); terrace(g, -2600, 2600, -260, 0.8, T, 61, t); });
    layer(g, cam, 0.7, () => { terrace(g, -3200, 3200, -120, 1.2, T, 71, t); mist(g, -4000, -120, 8000, 80, T); });
    ground(g, cam, T, 'street');
    layer(g, cam, 1, () => {
      const r = rnd(81); let x = -3600; const NOR = ['#2b4a7a', '#7a2b2b', '#2e5a3a', '#5a3a6a', '#8a5a1a'];
      while (x < 3600) { const w = 330 + r() * 160; house(g, x, -30, w, 420 + r() * 80, T, { seed: Math.floor(x + 4000), floors: 1, noren: NOR[Math.floor(r() * 5)], sign: r() < 0.5, lanterns: r() < 0.6 ? 2 : 0, t }); x += w + 40 + r() * 60; }
      // strings of lanterns across the street
      for (let k = -3; k <= 3; k++) { const x0 = k * 1100 - 300; g.beginPath(); g.moveTo(x0, -520); g.quadraticCurveTo(x0 + 400, -440, x0 + 800, -520); line(g, 2, '#2a1a12'); for (let i = 1; i < 8; i++) { const u = i / 8; lantern(g, x0 + 800 * u, -520 + 80 * 4 * u * (1 - u) * 0.9 + 6, 1.1, T, t, i % 2 ? '#d8352c' : '#f0e2c0'); } }
    });
  },
  // the ramen stand on the street: counter, stools, a steaming pot, curtain with a bowl drawn on it
  ramen(g, cam, { tod = 'day', t = 0 } = {}) {
    SETS.street(g, cam, { tod, t });
    const T = TOD[tod];
    layer(g, cam, 1, () => {
      const x = -420, y = 0, w = 840;
      rect(g, x - 30, -560, w + 60, 560, T === TOD.night ? '#2a1e1a' : '#6a4a30');
      // the counter's back wall with shelves, bowls, the pot
      rect(g, x, -520, w, 300, T === TOD.night ? '#3a2a22' : '#8a6a48'); rect(g, x, -400, w, 10, '#3a2618');
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + 60 + i * 85, -408, 26, 10, 0, 0, Math.PI); g.fillStyle = '#e8e0cc'; g.fill(); line(g, 1.5); }
      g.beginPath(); g.ellipse(x + 640, -300, 90, 26, 0, 0, TAU); g.fillStyle = '#6a6e76'; g.fill(); line(g, 2); rect(g, x + 550, -300, 180, 80, '#7a7e86');
      for (let i = 0; i < 5; i++) { const sx = x + 590 + i * 22, ph = t * 1.4 + i; g.beginPath(); g.moveTo(sx, -330); g.bezierCurveTo(sx + Math.sin(ph) * 25, -400, sx - Math.sin(ph) * 25, -470, sx + Math.sin(ph * 1.3) * 20, -540); line(g, 6, 'rgba(255,255,255,0.35)'); }
      // roof and curtain
      roofShape(g, x - 20, -560, w + 40, 120, 70); g.fillStyle = '#7a3628'; g.fill(); line(g, 3);
      g.fillStyle = '#b02a24'; for (let k = 0; k < 6; k++) g.fillRect(x + 10 + k * (w - 20) / 6 + 3, -560, (w - 20) / 6 - 6, 120);
      g.fillStyle = '#f6ead0'; g.beginPath(); g.arc(x + w / 2, -505, 36, 0, TAU); g.fill(); g.fillStyle = '#b02a24'; g.beginPath(); g.arc(x + w / 2, -500, 22, 0, Math.PI); g.fill(); g.fillRect(x + w / 2 - 3, -540, 4, 30); g.fillRect(x + w / 2 + 6, -540, 4, 30);
      lantern(g, x - 10, -440, 2.0, T, t); lantern(g, x + w + 10, -440, 2.0, T, t);
    });
  },
  // the front of the counter, drawn over the people standing behind it
  ramenFront(g, cam, { tod = 'day' } = {}) {
    layer(g, cam, 1, () => { const x = -440, w = 880; rect(g, x, -230, w, 230, '#7a5434'); rect(g, x - 10, -250, w + 20, 26, '#3a2618'); g.strokeStyle = '#5a3a24'; g.lineWidth = 3; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(x + i * w / 8, -224); g.lineTo(x + i * w / 8, 0); g.stroke(); } });
  },
  // the riverbank: sunset river, a red arched bridge, stones and long grass
  river(g, cam, { tod = 'sunset', t = 0, bridge = true } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 1300, sunY: tod === 'sunset' ? 520 : 160 }); clouds(g, cam, T, t, 0.05, 6, 140, 12); mountains(g, cam, T, { y: -60 });
    layer(g, cam, 0.5, () => { terrace(g, -2400, -200, -120, 0.7, T, 91, t); greatTree(g, -900, -300, 0.5, T, t); });
    layer(g, cam, 0.8, () => { water(g, -3000, -100, 6000, 300, T, t, { sunX: (1300 - W.w / 2) / 0.8, seed: 3, n: 160 });
      if (bridge) { const bx = 500, by = -100; g.beginPath(); g.moveTo(bx - 420, by + 10); g.quadraticCurveTo(bx, by - 260, bx + 420, by + 10); line(g, 26, T === TOD.night ? '#4a1a18' : '#c8322a'); line(g, 18, T === TOD.night ? '#5a2220' : '#e04a3a');
        g.beginPath(); g.moveTo(bx - 420, by - 30); g.quadraticCurveTo(bx, by - 300, bx + 420, by - 30); line(g, 6, '#7a1a14'); for (let i = 0; i <= 10; i++) { const u = i / 10, xx = bx - 420 + 840 * u, y1 = by + 10 - 270 * 4 * u * (1 - u) * 0.5 * 1.0, y2 = by - 30 - 270 * 4 * u * (1 - u) * 0.5; g.beginPath(); g.moveTo(xx, y1 - 10); g.lineTo(xx, y2); line(g, 5, '#7a1a14'); } } });
    ground(g, cam, T, 'grass');
    layer(g, cam, 1, () => { const r = rnd(5); for (let i = 0; i < 14; i++) { const x = -2200 + i * 330 + r() * 100; g.beginPath(); g.ellipse(x, 30, 70 + r() * 50, 30, 0, 0, TAU); g.fillStyle = T === TOD.night ? '#2a2c3a' : mix('#9a948a', T.sky[1], 0.2); g.fill(); line(g, 2); } });
  },
  // the boss's room: dark wood, paper screens lit from behind, a hanging scroll, a low lacquer table; the garden and koi
  // pond through the open screens
  office(g, cam, { tod = 'night', t = 0 } = {}) {
    const T = TOD[tod]; rect(g, 0, 0, W.w, W.h, '#120a08');
    layer(g, cam, 0.6, () => { // the garden outside
      const gr = g.createLinearGradient(0, -700, 0, 200); gr.addColorStop(0, '#0b1030'); gr.addColorStop(1, '#1d2a4a'); g.fillStyle = gr; g.fillRect(-300, -800, 1300, 1000);
      water(g, -300, -100, 1300, 180, TOD.night, t, { n: 50, flow: 0.2 });
      for (let i = 0; i < 4; i++) { const a = t * 0.3 + i * 1.6, x = 350 + Math.cos(a) * 280, y = -10 + Math.sin(a) * 40; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, 0, 26, 10, 0, 0, TAU); g.fillStyle = i % 2 ? '#ff8a3a' : '#f4f0e8'; g.fill(); g.restore(); }
      tree(g, 40, -100, 1.3, TOD.night, 'round', 8, t); lantern(g, 780, -200, 2.4, TOD.night, t);
    });
    layer(g, cam, 1, () => {
      const wood = '#3a2216', dark = '#1e100a';
      rect(g, -2000, -1200, 1400, 1200, '#5a3a26'); rect(g, 600, -1200, 1400, 1200, '#5a3a26'); rect(g, -600, -1200, 1200, 260, '#5a3a26');
      // shoji screens left and right of the opening, lit warm from behind
      for (const [x0, n] of [[-1500, 5], [600, 5]]) for (let i = 0; i < n; i++) { const x = x0 + i * 180; rect(g, x, -900, 170, 760, '#f6dca0'); const gl = g.createRadialGradient(x + 85, -500, 20, x + 85, -500, 380); gl.addColorStop(0, 'rgba(255,200,110,0.6)'); gl.addColorStop(1, 'rgba(255,200,110,0)'); g.fillStyle = gl; g.fillRect(x, -900, 170, 760);
        g.strokeStyle = wood; g.lineWidth = 4; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 42, -900); g.lineTo(x + k * 42, -140); g.stroke(); } for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x, -900 + k * 95); g.lineTo(x + 170, -900 + k * 95); g.stroke(); } g.lineWidth = 10; g.strokeRect(x, -900, 170, 760); }
      // the opening's frame
      g.fillStyle = dark; g.fillRect(-620, -950, 40, 820); g.fillRect(580, -950, 40, 820); g.fillRect(-2000, -1000, 4000, 100);
      // tatami
      const tg = g.createLinearGradient(0, -140, 0, 400); tg.addColorStop(0, '#a89a5a'); tg.addColorStop(1, '#6e643a'); g.fillStyle = tg; g.fillRect(-2000, -140, 4000, 1000);
      g.strokeStyle = '#2e2a18'; g.lineWidth = 8; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * 330, -140); g.lineTo(i * 330 * 1.6, 600); g.stroke(); } g.beginPath(); g.moveTo(-2000, 120); g.lineTo(2000, 120); g.stroke();
      // a scroll with a painted crane, on the left wall
      rect(g, -1960, -860, 300, 620, '#efe6cc'); rect(g, -1975, -880, 330, 24, wood); rect(g, -1975, -250, 330, 24, wood);
      g.beginPath(); g.moveTo(-1880, -420); g.quadraticCurveTo(-1800, -600, -1720, -560); g.quadraticCurveTo(-1780, -520, -1800, -440); line(g, 6, '#1a1a1a'); g.beginPath(); g.arc(-1735, -575, 10, 0, TAU); g.fillStyle = '#c8322a'; g.fill();
      g.beginPath(); g.moveTo(-1800, -440); g.lineTo(-1790, -330); g.moveTo(-1810, -440); g.lineTo(-1830, -330); line(g, 3, '#1a1a1a');
      // lamp glow and dark corners
      const lg = g.createRadialGradient(0, -300, 50, 0, -300, 1500); lg.addColorStop(0, 'rgba(255,180,90,0.18)'); lg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = lg; g.fillRect(-2000, -1200, 4000, 1800);
    });
  },
  // the low table, drawn in front of people kneeling behind it
  table(g, cam, { t = 0, cups = 1, pot = true } = {}) {
    layer(g, cam, 1, () => { g.beginPath(); g.moveTo(-520, -120); g.lineTo(520, -120); g.lineTo(560, -60); g.lineTo(-560, -60); g.closePath(); g.fillStyle = '#2a0e0c'; g.fill(); line(g, 3); rect(g, -560, -60, 1120, 40, '#1a0806'); g.fillStyle = 'rgba(14,6,5,0.88)'; g.fillRect(-520, -20, 1040, 24); rect(g, -520, -20, 40, 140, '#1a0806'); rect(g, 480, -20, 40, 140, '#1a0806');
      g.fillStyle = 'rgba(255,200,150,0.15)'; g.fillRect(-500, -118, 600, 8);
      if (pot) { g.beginPath(); g.ellipse(-300, -150, 60, 50, 0, 0, TAU); g.fillStyle = '#3a2a22'; g.fill(); line(g, 2); g.beginPath(); g.moveTo(-250, -160); g.lineTo(-205, -195); line(g, 10, '#3a2a22'); g.beginPath(); g.arc(-300, -210, 46, Math.PI, 0); line(g, 5, '#2a1a12'); }
      for (let i = 0; i < cups; i++) { const cx = 80 + i * 140; g.beginPath(); g.moveTo(cx - 28, -150); g.lineTo(cx - 22, -118); g.lineTo(cx + 22, -118); g.lineTo(cx + 28, -150); g.closePath(); g.fillStyle = '#e9e2cf'; g.fill(); line(g, 2); g.beginPath(); g.ellipse(cx, -150, 28, 7, 0, 0, TAU); g.fillStyle = '#6d8a3a'; g.fill(); line(g, 1.5);
        for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(cx - 6 + k * 12, -160); g.bezierCurveTo(cx + Math.sin(t * 2 + k) * 14, -200, cx - Math.sin(t * 2 + k) * 14, -230, cx + Math.sin(t + k) * 10, -270); line(g, 4, 'rgba(255,255,255,0.22)'); } } });
  },
  // a small train station in the valley
  station(g, cam, { tod = 'day', t = 0 } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 400 }); clouds(g, cam, T, t, 0.06, 6, 100, 21); mountains(g, cam, T, { y: -40 });
    layer(g, cam, 0.55, () => { terrace(g, -2400, 2400, -60, 0.85, T, 101, t); });
    layer(g, cam, 0.85, () => { rect(g, -4000, -40, 8000, 80, '#5a5048'); for (let i = -60; i < 60; i++) rect(g, i * 60, -30, 26, 60, '#3a2a1e'); rect(g, -4000, -22, 8000, 8, '#9aa0a8'); rect(g, -4000, 12, 8000, 8, '#9aa0a8'); });
    ground(g, cam, T, 'stone');
    layer(g, cam, 1, () => { rect(g, -4000, 0, 8000, 14, '#e8c84a'); // the platform's edge line
      for (let i = -3; i <= 3; i++) { rect(g, i * 700 - 14, -760, 28, 760, '#5a3a26'); }
      roofShape(g, -2400, -760, 4800, 170, 120); g.fillStyle = '#45584a'; g.fill(); line(g, 3);
      rect(g, -260, -720, 520, 90, '#f4ead2'); g.strokeStyle = '#2a1a12'; g.lineWidth = 6; g.strokeRect(-260, -720, 520, 90);
      g.fillStyle = '#2a1a12'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.fillText('KAZAMORI', 0, -655);
      for (const x of [-1000, 900]) { g.beginPath(); g.arc(x, -560, 60, 0, TAU); g.fillStyle = '#f4ead2'; g.fill(); line(g, 5); g.beginPath(); g.moveTo(x, -560); g.lineTo(x, -600); g.moveTo(x, -560); g.lineTo(x + 30, -560); line(g, 5); }
    });
  },
  // the old engine and its carriages (x = the front of the engine, moving)
  train(g, cam, { x = 0, y = 0, p = 0.85, tod = 'day', blur = 0, n = 5 } = {}) {
    const T = TOD[tod];
    layer(g, cam, p, () => { g.save(); g.translate(x, y);
      for (let i = 0; i < n; i++) { const cx = -620 - i * 640; rect(g, cx - 600, -330, 600, 290, i % 2 ? '#2e4a3a' : '#3a5a46'); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(cx - 600, -330, 600, 290); rect(g, cx - 610, -350, 620, 26, '#1e2a22');
        for (let k = 0; k < 5; k++) { rect(g, cx - 570 + k * 115, -290, 85, 110, T.win || '#cfe4f0'); g.strokeRect(cx - 570 + k * 115, -290, 85, 110); }
        for (const wx of [cx - 500, cx - 100]) { g.beginPath(); g.arc(wx, -30, 40, 0, TAU); g.fillStyle = '#1a1a1e'; g.fill(); } }
      rect(g, -620, -380, 620, 340, '#1e1e24'); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-620, -380, 620, 340); rect(g, -580, -560, 70, 180, '#1e1e24');
      rect(g, -260, -470, 260, 430, '#262630'); g.beginPath(); g.arc(-10, -200, 60, 0, TAU); g.fillStyle = '#ffe9a0'; g.fill(); line(g, 4);
      for (const wx of [-520, -320, -120]) { g.beginPath(); g.arc(wx, -40, 60, 0, TAU); g.fillStyle = '#b02a24'; g.fill(); line(g, 4); }
      if (blur) { g.fillStyle = `rgba(255,255,255,${0.25 * blur})`; for (let i = 0; i < 30; i++) g.fillRect(-4000, -560 + i * 18, 4000, 6); }
      g.restore(); });
  },
  // the lake harbour at dusk: wooden pier, boats, lantern posts, fog
  harbour(g, cam, { tod = 'dusk', t = 0 } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 1500, sunY: 600 }); clouds(g, cam, T, t, 0.05, 5, 160, 31); mountains(g, cam, T, { y: -20 });
    layer(g, cam, 0.7, () => { water(g, -3000, -60, 6000, 1400, T, t, { sunX: 600, flow: 0.3, n: 200 });
      for (const [bx, s] of [[-900, 1], [1100, 0.8]]) { g.save(); g.translate(bx, -40 + Math.sin(t + bx) * 4); g.scale(s, s); g.beginPath(); g.moveTo(-200, 0); g.lineTo(200, 0); g.lineTo(150, 50); g.lineTo(-160, 50); g.closePath(); g.fillStyle = '#3a2a22'; g.fill(); line(g, 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -260); line(g, 6, '#2a1a12'); g.beginPath(); g.moveTo(5, -250); g.lineTo(140, -40); g.lineTo(5, -40); g.closePath(); g.fillStyle = '#e8dcc0'; g.fill(); line(g, 3); g.restore(); } });
    layer(g, cam, 1, () => { const pc = '#6a4a32'; rect(g, -4000, -10, 8000, 60, pc); g.strokeStyle = '#3a2618'; g.lineWidth = 3; for (let i = -100; i < 100; i++) { g.beginPath(); g.moveTo(i * 40, -10); g.lineTo(i * 40, 50); g.stroke(); }
      for (let i = -6; i <= 6; i++) { rect(g, i * 500 - 10, -10, 20, 200, '#3a2618'); rect(g, i * 500 - 8, -330, 16, 320, '#2a1a12'); lantern(g, i * 500, -300, 1.8, T, t); }
      mist(g, -4000, 40, 8000, 200, T); });
  },
  // the rooftop at night: a tiled ridge in front, the village's lights far below, the moon behind clouds
  roof(g, cam, { tod = 'night', t = 0 } = {}) {
    const T = TOD[tod]; sky(g, T, t, { sunX: 1450, sunY: 190 }); clouds(g, cam, T, t, 0.05, 7, 160, 41); mountains(g, cam, T, { y: 120 });
    layer(g, cam, 0.4, () => { greatTree(g, -700, 60, 0.6, T, t); terrace(g, -2600, 2600, 260, 0.9, T, 111, t); });
    layer(g, cam, 0.6, () => { terrace(g, -3000, 3000, 420, 1.2, T, 121, t); mist(g, -4000, 420, 8000, 160, T); });
    layer(g, cam, 1, () => { // the roof we stand on: the ridge at y = 0, tiles sloping down towards us
      const gr = g.createLinearGradient(0, 0, 0, 700); gr.addColorStop(0, '#2a3246'); gr.addColorStop(1, '#10141e'); g.fillStyle = gr; g.fillRect(-4000, 0, 8000, 1400);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; for (let i = -120; i < 120; i++) { g.beginPath(); g.moveTo(i * 36, 10); g.lineTo(i * 46, 900); g.stroke(); }
      g.strokeStyle = 'rgba(160,190,255,0.25)'; g.lineWidth = 2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(-4000, k * 70 + k * k * 6); g.lineTo(4000, k * 70 + k * k * 6); g.stroke(); }
      rect(g, -4000, -14, 8000, 26, '#1a1e2a'); g.fillStyle = 'rgba(180,200,255,0.3)'; g.fillRect(-4000, -14, 8000, 4);
      for (const ex of [-1800, 1800]) { g.beginPath(); g.moveTo(ex - 60, -14); g.quadraticCurveTo(ex, -110, ex + 60, -14); g.closePath(); g.fillStyle = '#1a1e2a'; g.fill(); line(g, 3, '#0a0c14'); } });
  },
  // Kaito's small room: a basin and a mirror, one bulb, a window with the rain on it
  room(g, cam, { tod = 'night', t = 0 } = {}) {
    rect(g, 0, 0, W.w, W.h, '#0e0c12');
    layer(g, cam, 1, () => { rect(g, -2000, -1300, 4000, 1300, '#4a4250'); rect(g, -2000, 0, 4000, 800, '#2a2228');
      // the window
      const wx = 500, wy = -900; const sg = g.createLinearGradient(0, wy, 0, wy + 500); sg.addColorStop(0, '#0a1030'); sg.addColorStop(1, '#22305e'); g.fillStyle = sg; g.fillRect(wx, wy, 520, 500);
      g.save(); g.beginPath(); g.rect(wx, wy, 520, 500); g.clip(); for (let i = 0; i < 18; i++) { const r = rnd(i), x = wx + r() * 520, y = wy + ((r() * 500 + t * (40 + r() * 60)) % 540) - 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 30); line(g, 3, 'rgba(180,200,255,0.5)'); } g.restore();
      g.strokeStyle = '#1a1214'; g.lineWidth = 16; g.strokeRect(wx, wy, 520, 500); g.beginPath(); g.moveTo(wx + 260, wy); g.lineTo(wx + 260, wy + 500); g.stroke();
      // basin and mirror
      rect(g, -520, -360, 440, 40, '#c8ccd2'); g.beginPath(); g.ellipse(-300, -340, 180, 30, 0, 0, Math.PI); g.fillStyle = '#9aa0a8'; g.fill(); rect(g, -330, -320, 60, 320, '#8a8f96');
      rect(g, -460, -900, 320, 420, '#7a8a9a'); g.strokeStyle = '#2a2228'; g.lineWidth = 12; g.strokeRect(-460, -900, 320, 420);
      g.fillStyle = 'rgba(255,255,255,0.15)'; g.beginPath(); g.moveTo(-440, -880); g.lineTo(-360, -880); g.lineTo(-440, -760); g.closePath(); g.fill();
      // a bare bulb
      g.beginPath(); g.moveTo(-100, -1300); g.lineTo(-100, -1060); line(g, 3, '#111'); const bl = g.createRadialGradient(-100, -1030, 5, -100, -1030, 900); bl.addColorStop(0, 'rgba(255,220,150,0.55)'); bl.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = bl; g.fillRect(-2000, -1300, 4000, 2000);
      g.beginPath(); g.arc(-100, -1030, 26, 0, TAU); g.fillStyle = '#fff3c8'; g.fill(); });
  },
  // inside the train at dawn: a window with the valley going by, the seats, a little table
  traincar(g, cam, { tod = 'dawn', t = 0 } = {}) {
    const T = TOD[tod]; rect(g, 0, 0, W.w, W.h, '#2a1e1a');
    layer(g, cam, 1, () => {
      g.save(); g.beginPath(); g.rect(-900, -980, 1800, 640); g.clip();
      const sg = g.createLinearGradient(0, -980, 0, -340); T.sky.forEach((c, i) => sg.addColorStop(i / (T.sky.length - 1), c)); g.fillStyle = sg; g.fillRect(-900, -980, 1800, 640);
      const sun = g.createRadialGradient(500, -560, 10, 500, -560, 500); sun.addColorStop(0, T.sun); sun.addColorStop(0.1, T.sun + 'aa'); sun.addColorStop(1, T.sun + '00'); g.fillStyle = sun; g.fillRect(-900, -980, 1800, 640);
      g.save(); g.translate(-((t * 40) % 3000), 0); ridge(g, -1000, 5000, -520, 160, 23, T.far); g.restore();
      g.save(); g.translate(-((t * 120) % 3000), 0); ridge(g, -1000, 5000, -430, 90, 29, T.mid); g.restore();
      const off = (t * 520) % 400; for (let i = -1; i < 7; i++) tree(g, -900 + i * 400 - off, -300, 0.7, T, i % 2 ? 'cedar' : 'round', i + 3, t);
      g.restore();
      g.strokeStyle = '#4a3226'; g.lineWidth = 40; g.strokeRect(-900, -980, 1800, 640); g.beginPath(); g.moveTo(0, -980); g.lineTo(0, -340); g.stroke();
      rect(g, -2000, -1300, 4000, 300, '#5a4030'); rect(g, -2000, -340, 4000, 1400, '#3a2a22'); rect(g, -2000, -1000, 1080, 660, '#5a4030'); rect(g, 920, -1000, 1080, 660, '#5a4030');
      const sb = g.createLinearGradient(-900, -900, 400, 300); sb.addColorStop(0, 'rgba(255,220,170,0.3)'); sb.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = sb; g.beginPath(); g.moveTo(-900, -980); g.lineTo(900, -980); g.lineTo(1400, 400); g.lineTo(-300, 400); g.closePath(); g.fill();
    });
  },
  // the little table under the train window, in front of the people
  traintable(g, cam) { layer(g, cam, 1, () => { rect(g, -360, -260, 720, 36, '#7a5434'); rect(g, -340, -224, 680, 10, '#4a3022'); rect(g, -40, -224, 80, 300, '#4a3022'); }); },
  black(g) { rect(g, 0, 0, W.w, W.h, '#000'); },
};
