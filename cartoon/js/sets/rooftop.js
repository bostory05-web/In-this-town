// On the roof: the ridge across the frame, a brick chimney with pots and a TV aerial on the right, the town
// and the hills beyond, the moon up left (or the sun rising at dawn). World 1400 × 2600.
// Layers: sky() untinted → base() tinted → (characters/props, tinted) → lights().
import { blob, oval, stroke, tube, rrect, glow, paint, boil, lw } from '../core/ink.js';
import { drawSky, drawStars, drawMoon, drawSun, drawHills, drawCloud } from './sky.js';
import { hash, lerp, clamp } from '../core/util.js';

export const RIDGE_Y = 1720;
export const CHIM = { x0: 980, x1: 1220, top: 1270 };
export const PAIL = { x: 860, y: 1722, s: 0.55 };
export const MOON = { x: 450, y: 760, r: 140 };
export const SUN = { x: 300, y: 1470, r: 120 };

export function sky(ctx, st, t) {
  drawSky(ctx, -600, -600, 3400, 3600, st.L, 0.62);
  drawStars(ctx, -400, -300, 3000, 1750, st.L, t, 110, 9);
  drawMoon(ctx, MOON.x, MOON.y, MOON.r, (1 - (st.L.dark || 0)) * (1 - (st.L.dawn || 0)), t);
  if (st.L.dawn > 0) drawSun(ctx, SUN.x, SUN.y - (st.sunRise || 0) * 120, SUN.r, st.L.dawn, t);
}

export function far(ctx, st, t) {
  const dawn = st.L.dawn || 0;
  drawCloud(ctx, 1050 + t * 5, 480, 1.2, dawn ? '#ffd0d8' : '#c4cdf2', 0.6);
  drawCloud(ctx, 760 - t * 3, 900, 0.7, dawn ? '#ffe0c8' : '#c4cdf2', 0.45);
  // hills (green countryside) and the town
  drawHills(ctx, -400, 2600, 1520, 140, '#79a8d6', '#6896c6', 13, 6, '#4f80a8');
  drawHills(ctx, -400, 2600, 1590, 100, '#7fbf86', '#69a872', 17, 7, '#4b8a5a');
  for (let i = 0; i < 18; i++) {
    const x = -400 + i * 170 + hash(i * 7) * 30, w = 140 + hash(i + 3) * 40, top = 1600 + hash(i * 3.3) * 50;
    blob(ctx, [[x, 1760], [x, top], [x + w / 2, top - 60 - hash(i * 5.5) * 30], [x + w, top], [x + w, 1760]], '#8790c4', { tension: 0.2, w: 4 });
    if (hash(i * 9) > 0.4) rrect(ctx, x + w * 0.2, top - 84, 22, 50, 3, '#8790c4', { w: 3.5 });
  }
  // church spire
  blob(ctx, [[1130, 1640], [1130, 1460], [1160, 1330], [1190, 1460], [1190, 1640]], '#9aa2d0', { tension: 0.1, w: 4 });
}

// town windows twinkling (drawn between far() and near(), untinted)
export function farLights(ctx, st, t) {
  const night = 1 - (st.L.dawn || 0);
  if (night <= 0) return;
  for (let i = 0; i < 30; i++) {
    const x = -300 + hash(i * 4.7) * 2800, y = 1650 + hash(i * 2.9) * 70;
    ctx.fillStyle = `rgba(255,214,120,${night * (0.55 + 0.35 * Math.sin(t * 0.6 + i))})`; ctx.fillRect(x, y, 11, 14);
  }
}

export function near(ctx, st, t) {
  // the roof slope (foreground) with slates
  const P = boil(ctx, [[-400, RIDGE_Y + 4], [2600, RIDGE_Y - 4], [2600, 2700], [-400, 2700]]);
  paint(ctx, (c) => { P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); }, '#6a7fc0', { w: 6 });
  ctx.save(); ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = '#4e62a2'; lw(ctx, 3.5);
  let y = RIDGE_Y + 30;
  for (let r = 0; y < 2700; r++) {
    const dy = 46 + r * 14, sw = 70 + r * 14;
    y += dy;
    ctx.beginPath();
    for (let x = -440 - (r % 2) * sw / 2; x < 2640; x += sw) { ctx.moveTo(x, y - dy * 0.25); ctx.quadraticCurveTo(x + sw / 2, y + dy * 0.22, x + sw, y - dy * 0.25); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,50,110,0.12)'; ctx.fillRect(-440, y - dy * 0.25, 3100, dy * 0.3);
  }
  // a little moss
  ctx.fillStyle = 'rgba(110,170,90,0.6)';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(hash(i * 5) * 1400, RIDGE_Y + 140 + hash(i * 8) * 500, 30, 10, 0, 0, 7); ctx.fill(); }
  ctx.restore();
  // ridge capping tiles
  tube(ctx, [[-400, RIDGE_Y], [2600, RIDGE_Y]], 34, '#c4705c', { w: 6, shade: '#9e5442', sh: [0, 8] });
  for (let x = -380; x < 2600; x += 90) stroke(ctx, [[x, RIDGE_Y - 16], [x + 6, RIDGE_Y + 16]], 3.5, { alpha: 0.6 });
  // aerial on the chimney (thin silhouette)
  stroke(ctx, [[1190, CHIM.top], [1190, 860]], 7, { color: '#5d6478' });
  for (const [yy, w] of [[900, 150], [960, 120], [1020, 90]]) stroke(ctx, [[1190 - w / 2, yy], [1190 + w / 2, yy + 6]], 6, { color: '#5d6478' });
  // chimney
  rrect(ctx, CHIM.x0, CHIM.top, CHIM.x1 - CHIM.x0, RIDGE_Y + 40 - CHIM.top, 4, '#cf7a5e', { w: 6, shade: '#a35842', sh: [-22, 0] });
  ctx.save(); ctx.strokeStyle = 'rgba(110,40,30,0.45)'; lw(ctx, 3);
  for (let yy = CHIM.top + 50, r = 0; yy < RIDGE_Y + 30; yy += 42, r++) {
    ctx.beginPath(); ctx.moveTo(CHIM.x0 + 4, yy); ctx.lineTo(CHIM.x1 - 4, yy); ctx.stroke();
    for (let x = CHIM.x0 + 40 + (r % 2) * 40; x < CHIM.x1 - 10; x += 80) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 42); ctx.stroke(); }
  }
  ctx.restore();
  rrect(ctx, CHIM.x0 - 22, CHIM.top - 30, CHIM.x1 - CHIM.x0 + 44, 44, 5, '#b8654d', { w: 6, shade: '#934a38', sh: [0, -8] });
  for (const px of [1045, 1155]) {
    blob(ctx, [[px - 30, CHIM.top - 28], [px - 24, CHIM.top - 120], [px + 24, CHIM.top - 120], [px + 30, CHIM.top - 28]], '#e09162', { tension: 0.3, w: 5, shade: '#b86d45', sh: [-10, 0] });
    oval(ctx, px, CHIM.top - 120, 28, 9, '#6e3d2a', { w: 4.5 });
  }
  // a pot of red geraniums at the chimney's foot (why there is a watering pail up here)
  rrect(ctx, 1250, RIDGE_Y - 76, 80, 72, 8, '#d47a4c', { w: 5, shade: '#a95a35', sh: [-10, 0] });
  for (let i = 0; i < 5; i++) oval(ctx, 1262 + i * 14, RIDGE_Y - 100 - (i % 2) * 18, 20, 18, i % 2 ? '#e8475b' : '#5ea65a', { w: 4, n: 8 });
}

export function lights(ctx, st, t) {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const m = (1 - (st.L.dark || 0)) * (1 - (st.L.dawn || 0));
  if (m > 0) glow(ctx, MOON.x, MOON.y, MOON.r * 3.6, 'rgba(120,150,255,0.28)', m, 0.3);
  if (st.L.dawn > 0) glow(ctx, SUN.x, SUN.y - (st.sunRise || 0) * 120, 900, 'rgba(255,170,90,0.35)', st.L.dawn, 0.1);
  ctx.restore();
}
