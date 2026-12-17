// Mr. Doddle's attic at night: plank walls under a sloping roof, a round window with the moon, a bare bulb on a
// cord, stacked boxes and a dusty old CRT on a low cabinet. World ~1600 × 2600, floor from y 1720.
// Layers: base() tinted → (characters/props, tinted) → lights() untinted. st = { L, power 0..1 (bulb on), swing }
import { blob, oval, stroke, tube, rrect, glow, paint } from '../core/ink.js';
import { drawSky, drawStars, drawMoon } from './sky.js';
import { hash, clamp } from '../core/util.js';

export const FLOOR = 1720;
export const BULB = { x: 760, y: 560 };
export const WINDOW = { x: 300, y: 880, r: 135 };

function planks(ctx) {
  ctx.fillStyle = '#c98f5a'; ctx.fillRect(-600, -600, 2800, FLOOR + 600);
  for (let x = -600, i = 0; x < 2200; x += 110, i++) {
    ctx.fillStyle = `rgba(120,70,30,${0.08 + hash(i) * 0.12})`; ctx.fillRect(x, -600, 110, FLOOR + 600);
    ctx.fillStyle = 'rgba(70,40,20,0.55)'; ctx.fillRect(x - 2, -600, 4, FLOOR + 600);
    for (let k = 0; k < 2; k++) { const ny = 200 + hash(i * 3 + k) * 1300; oval(ctx, x + 30 + hash(i + k) * 50, ny, 9, 5, 'rgba(110,60,25,0.6)', { w: 2.5, n: 8, line: false }); }
  }
}

export function base(ctx, st, t) {
  planks(ctx);
  // the round window: night sky + moon inside
  const W = WINDOW;
  ctx.save(); ctx.beginPath(); ctx.arc(W.x, W.y, W.r, 0, 7); ctx.clip();
  drawSky(ctx, W.x - W.r, W.y - W.r, W.r * 2, W.r * 2, { night: 1, dark: 0, dawn: 0 }, 0.9);
  drawStars(ctx, W.x - W.r, W.y - W.r, W.r * 2, W.r * 2, { night: 1 }, t, 14, 5);
  drawMoon(ctx, W.x + 40, W.y - 30, 42, 1, t);
  ctx.restore();
  oval(ctx, W.x, W.y, W.r + 14, W.r + 14, null, { w: 7, n: 18 });
  ctx.save(); ctx.lineWidth = 26; ctx.strokeStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(W.x, W.y, W.r + 2, 0, 7); ctx.stroke(); ctx.restore();
  oval(ctx, W.x, W.y, W.r - 10, W.r - 10, null, { w: 5, n: 18 });
  tube(ctx, [[W.x - W.r + 8, W.y], [W.x + W.r - 8, W.y]], 12, '#7a4a2a', { w: 4 });
  tube(ctx, [[W.x, W.y - W.r + 8], [W.x, W.y + W.r - 8]], 12, '#7a4a2a', { w: 4 });
  // sloping roof: rafters coming down from the top right and the top left
  blob(ctx, [[-700, -700], [2300, -700], [2300, 150], [1500, -120], [760, 200], [0, -100], [-700, 160]], '#7b4d2e', { tension: 0.1, w: 7, shade: '#5e381f', sh: [0, -30] });
  for (const [x0, y0, x1, y1] of [[-700, 260, 760, 200], [760, 200, 2300, 250], [-400, 330, 300, 120], [1200, 120, 2000, 330]]) tube(ctx, [[x0, y0], [x1, y1]], 46, '#8a5634', { w: 6, shade: '#6b3f24' });
  // cobweb in the top left
  ctx.save(); ctx.globalAlpha = 0.45;
  for (let i = 0; i < 6; i++) stroke(ctx, [[60, 330], [60 + Math.cos(i * 0.3) * 170, 330 + Math.sin(i * 0.3) * 170]], 2, { color: '#f4ecdd' });
  for (let r = 50; r < 180; r += 40) stroke(ctx, [0, 1, 2, 3, 4, 5].map((i) => [60 + Math.cos(i * 0.3) * r, 330 + Math.sin(i * 0.3) * r]), 2, { color: '#f4ecdd', tension: 0.4 });
  ctx.restore();
  // floorboards
  blob(ctx, [[-700, FLOOR], [2300, FLOOR], [2300, 2800], [-700, 2800]], '#a8683a', { tension: 0, w: 7 });
  for (let i = 0; i < 9; i++) { const y = FLOOR + 50 + i * i * 14; stroke(ctx, [[-700, y], [2300, y]], 3.5, { alpha: 0.45 }); }
  ctx.fillStyle = 'rgba(70,35,15,0.18)'; ctx.fillRect(-700, FLOOR, 3000, 40);
  // stacked boxes on the right + a sheet-covered something
  rrect(ctx, 1300, 1430, 300, 290, 8, '#d6a66a', { w: 6, shade: '#b8864c', sh: [-16, 0] });
  stroke(ctx, [[1300, 1480], [1600, 1480]], 4, { alpha: 0.5 });
  rrect(ctx, 1340, 1200, 240, 230, 8, '#e0b57a', { w: 6, shade: '#c0915a', sh: [-14, 0] });
  stroke(ctx, [[1460, 1200], [1460, 1430]], 5, { color: '#cfae7a' });
  blob(ctx, [[-260, FLOOR], [-250, 1420], [-160, 1300], [-20, 1290], [80, 1400], [110, FLOOR]], '#ece6da', { w: 6, shade: '#cfc6b6', sh: [-18, -6] });
  // bulb cord
  stroke(ctx, [[BULB.x, 150], [BULB.x + (st.swing || 0) * 30, BULB.y - 40]], 4, { tension: 0 });
}

// the bare bulb: warm pool of light when on
export function lights(ctx, st, t) {
  const p = st.power ?? 1, bx = BULB.x + (st.swing || 0) * 30;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  if (p > 0) glow(ctx, bx, BULB.y, 900, 'rgba(255,214,140,0.35)', p, 0.05);
  ctx.restore();
  rrect(ctx, bx - 22, BULB.y - 52, 44, 30, 4, '#8b8f99', { w: 5 });
  oval(ctx, bx, BULB.y, 40, 46, p > 0 ? '#fff4c8' : '#c9c9c0', { w: 5, n: 14 });
  if (p > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, bx, BULB.y, 150, 'rgba(255,240,190,0.9)', p, 0.2); ctx.restore(); }
}
