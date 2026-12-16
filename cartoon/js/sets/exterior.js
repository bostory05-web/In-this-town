// Outside Mr. Doddle's cottage at night: a row of little houses, hills and trees beyond, the moon up left.
// World 1400 × 2600. Layers: sky(ctx) untinted → base(ctx) (tinted by the light) → lights(ctx) (glows, lit windows).
// Points the story uses: DORMER (window he climbs out of), RIDGE (y and x range of his roof's ridge), CHIMNEY.
import { blob, oval, stroke, tube, rrect, glow, paint, spline, boil, lw } from '../core/ink.js';
import { drawSky, drawStars, drawMoon, drawSun, drawHills, drawCloud } from './sky.js';
import { hash, lerp, clamp } from '../core/util.js';

export const DORMER = { x: 610, y: 1735, w: 170, h: 140 };
export const RIDGE = { y: 1560, x0: 440, x1: 960 };
export const MOON = { x: 400, y: 640, r: 110 };

export function sky(ctx, st, t) {
  drawSky(ctx, -200, -200, 1800, 3000, st.L, 0.72);
  drawStars(ctx, 0, 0, 1400, 1500, st.L, t, 120, 5);
  drawMoon(ctx, MOON.x, MOON.y, MOON.r, 1 - (st.L.dark || 0), t);
}

function slate(ctx, pts, rows, col, colSh) {
  // a roof face (polygon pts) covered in rows of scalloped slates
  const P = boil(ctx, pts);
  paint(ctx, (c) => { P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, col, { w: 6 });
  ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]);
  const y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const dy = (y1 - y0) / rows;
  ctx.strokeStyle = colSh; lw(ctx, 3.2);
  for (let r = 0; r < rows; r++) {
    const y = y0 + (r + 1) * dy; const sw = 44 + r * 2;
    ctx.beginPath();
    for (let x = x0 - (r % 2) * sw / 2; x < x1 + sw; x += sw) { ctx.moveTo(x, y - dy * 0.2); ctx.quadraticCurveTo(x + sw / 2, y + dy * 0.25, x + sw, y - dy * 0.2); }
    ctx.stroke();
  }
  ctx.restore();
}

function house(ctx, x0, x1, eave, ridge, wall, roof, roofSh, o = {}) {
  // facade
  rrect(ctx, x0, eave - 10, x1 - x0, 2700 - eave, 4, wall, { w: 6, shade: o.wallSh || 'rgba(0,0,0,0.12)', sh: [-16, 0] });
  if (o.bricks) {
    ctx.save(); ctx.strokeStyle = 'rgba(80,40,30,0.35)'; lw(ctx, 2.5);
    for (let y = eave + 30, r = 0; y < 2700; y += 34, r++) for (let x = x0 + (r % 2) * 30; x < x1; x += 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 46, y); ctx.stroke(); }
    ctx.restore();
  }
  // roof (trapezoid)
  const ov = 40, inset = (x1 - x0) * 0.16;
  slate(ctx, [[x0 - ov, eave], [x0 + inset, ridge], [x1 - inset, ridge], [x1 + ov, eave]], 7, roof, roofSh);
  tube(ctx, [[x0 + inset - 6, ridge], [x1 - inset + 6, ridge]], 16, roofSh, { w: 5 });
  tube(ctx, [[x0 - ov - 10, eave + 6], [x1 + ov + 10, eave + 6]], 18, '#e9e2cf', { w: 5, cap: 'butt' }); // gutter
}
function win(ctx, x, y, w, h, frame = '#f2ead4', glass = '#2b3870') {
  rrect(ctx, x - 12, y - 12, w + 24, h + 24, 6, frame, { w: 5 });
  rrect(ctx, x, y, w, h, 3, glass, { w: 4.5 });
  stroke(ctx, [[x + w / 2, y], [x + w / 2, y + h]], 5, { color: frame }); stroke(ctx, [[x, y + h * 0.45], [x + w, y + h * 0.45]], 5, { color: frame });
}

export const LIT = []; // windows that glow at night [x, y, w, h]
export function far(ctx, st, t) {
  // drifting clouds
  drawCloud(ctx, 1080 + Math.sin(t * 0.05) * 20 + t * 4, 520, 1.1, '#c4cdf2', 0.55);
  drawCloud(ctx, 160 + t * 3, 1080, 0.8, '#c4cdf2', 0.4);
  // far hills + trees, then a second nearer ridge
  drawHills(ctx, -100, 1500, 1640, 160, '#5f8fc4', '#4e7bb0', 2, 7, '#3c6a8f');
  drawHills(ctx, -100, 1500, 1720, 110, '#6aa38a', '#578f77', 7, 5, '#3f7a60');
  // town silhouettes behind
  for (let i = 0; i < 8; i++) {
    const x = -60 + i * 190 + hash(i) * 40, w = 150 + hash(i + 9) * 40, top = 1700 + hash(i * 3) * 60;
    blob(ctx, [[x, 1900], [x, top], [x + w / 2, top - 70 - hash(i * 5) * 30], [x + w, top], [x + w, 1900]], '#7a83b8', { tension: 0.2, w: 4.5 });
    rrect(ctx, x + w * 0.7, top - 100, 24, 60, 3, '#7a83b8', { w: 4 });
  }
}
export function farLights(ctx, st, t) {
  for (let i = 0; i < 14; i++) {
    const x = hash(i * 4.1) * 1400, y = 1780 + hash(i * 2.3) * 80;
    ctx.fillStyle = `rgba(255,214,120,${0.55 + 0.35 * Math.sin(t * 0.7 + i)})`; ctx.fillRect(x, y, 12, 16);
  }
}
export function near(ctx, st, t) {
  // neighbours
  house(ctx, 40, 400, 1880, 1640, '#d98a6e', '#7d8fc0', '#5c6da0', { bricks: true, wallSh: 'rgba(120,40,30,0.2)' });
  win(ctx, 140, 2010, 120, 140);
  house(ctx, 1000, 1380, 1840, 1600, '#a9c6d8', '#8e7fb4', '#6f6098');
  win(ctx, 1060, 1960, 120, 140);
  // Doddle's cottage
  house(ctx, 380, 1020, 1880, RIDGE.y, '#f2dca0', '#6b80c0', '#4f63a2', { wallSh: 'rgba(150,110,40,0.22)' });
  // chimney
  rrect(ctx, 820, 1380, 90, 220, 4, '#c8705a', { w: 6, shade: '#9e5040', sh: [-14, 0] });
  rrect(ctx, 806, 1368, 118, 28, 4, '#b5604c', { w: 5 });
  for (const px of [842, 888]) rrect(ctx, px - 14, 1326, 28, 46, 5, '#d98a5e', { w: 4.5 });
  // dormer (his bedroom window) — opens outwards
  const D = DORMER, open = clamp(st.dormerOpen || 0);
  blob(ctx, [[D.x - D.w / 2 - 14, D.y - D.h / 2 + 6], [D.x, D.y - D.h / 2 - 70], [D.x + D.w / 2 + 14, D.y - D.h / 2 + 6]], '#4f63a2', { tension: 0.1, w: 5.5 });
  rrect(ctx, D.x - D.w / 2, D.y - D.h / 2, D.w, D.h + 40, 4, '#f2dca0', { w: 5.5 });
  rrect(ctx, D.x - D.w / 2 + 22, D.y - D.h / 2 + 22, D.w - 44, D.h - 20, 3, '#263064', { w: 4.5 });
  if (open < 0.5) {
    stroke(ctx, [[D.x, D.y - D.h / 2 + 22], [D.x, D.y + D.h / 2]], 5, { color: '#f2ead4' });
  }
  // open casements swing out to the sides
  for (const s of [-1, 1]) {
    const w = (D.w - 44) / 2 * (1 - open * 0.75);
    const hx = D.x + s * (D.w / 2 - 22);
    const px = open > 0 ? hx - s * w : D.x - s * 0;
    if (open > 0) rrect(ctx, Math.min(hx, hx - s * w), D.y - D.h / 2 + 22, w, D.h - 20, 3, '#f2ead4', { w: 4.5 });
  }
  // the cottage's upstairs window (dark) + a flower box
  win(ctx, 560, 2030, 150, 160);
  rrect(ctx, 540, 2210, 190, 36, 5, '#8c5a3a', { w: 5 });
  for (let i = 0; i < 5; i++) oval(ctx, 560 + i * 38, 2206, 14, 12, ['#ff8aa0', '#ffd166', '#ff8aa0', '#b8a1ff', '#ffd166'][i], { w: 3.5, n: 8 });
  // front garden: a round tree and a hedge
  tube(ctx, [[1340, 2700], [1330, 2240]], 30, '#7a5235', { w: 5 });
  oval(ctx, 1330, 2160, 130, 120, '#5aa35e', { w: 6, shade: '#3f8048', sh: [-24, -20], n: 16 });
  blob(ctx, [[-40, 2700], [-40, 2400], [120, 2370], [300, 2400], [480, 2380], [700, 2410], [900, 2380], [1100, 2410], [1440, 2390], [1440, 2700]], '#4f9a58', { w: 6, shade: '#3b7d45', sh: [0, -20] });
}

export function lights(ctx, st, t) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const m = 1 - (st.L.dark || 0);
  if (m > 0) glow(ctx, MOON.x, MOON.y, MOON.r * 4, 'rgba(120,150,255,0.25)', m, 0.25);
  // neighbours' lit windows (warm), flicker on with st.neighbourLight
  const warm = 'rgba(255,200,110,';
  ctx.globalCompositeOperation = 'source-over';
  for (const [x, y, w, h, k] of [[140, 2010, 120, 140, 'litL'], [1060, 1960, 120, 140, 'litR']]) {
    const a = st[k] ?? 1;
    if (a <= 0) continue;
    ctx.globalAlpha = a; ctx.fillStyle = '#ffd27a'; ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = '#f2ead4'; ctx.fillRect(x + w / 2 - 3, y, 6, h); ctx.fillRect(x, y + h * 0.45 - 3, w, 6);
    ctx.globalCompositeOperation = 'screen'; glow(ctx, x + w / 2, y + h / 2, 160, warm + '0.45)', 1, 0.2); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
