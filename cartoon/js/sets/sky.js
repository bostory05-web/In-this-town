// Sky kit shared by every set: gradient, stars, moon, sun, clouds, far hills.
// Light state L = { night: 0..1, dark: 0..1 (the moon is gone), dawn: 0..1 }; colours blend between the three.
import { blob, oval, stroke, glow, spline, boil, paint } from '../core/ink.js';
import { hash, lerp, mix3, rgb, hex, clamp } from '../core/util.js';

const SKY = {
  night: [hex('#16245f'), hex('#2d4290'), hex('#5a70bd')],
  dark: [hex('#080c27'), hex('#111a45'), hex('#1f2c63')],
  dawn: [hex('#7488d6'), hex('#f3a3b4'), hex('#ffd889')],
};
export function skyCols(L) {
  return [0, 1, 2].map((i) => {
    let c = SKY.night[i];
    c = mix3(c, SKY.dark[i], clamp(L.dark || 0));
    c = mix3(c, SKY.dawn[i], clamp(L.dawn || 0));
    return c;
  });
}
export function drawSky(ctx, x, y, w, h, L, horizon = 0.8) {
  const [a, b, c] = skyCols(L);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, rgb(a)); g.addColorStop(horizon * 0.55, rgb(b)); g.addColorStop(horizon, rgb(c)); g.addColorStop(1, rgb(c));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
}
// stars: twinkle slowly; fade out at dawn
export function drawStars(ctx, x, y, w, h, L, t, n = 90, seed = 3) {
  const a = clamp(1 - (L.dawn || 0) * 1.4) * (0.75 + 0.35 * (L.dark || 0));
  if (a <= 0) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const sx = x + hash(i * 3.1 + seed) * w, sy = y + Math.pow(hash(i * 7.7 + seed), 1.6) * h;
    const tw = 0.6 + 0.4 * Math.sin(t * (1 + hash(i) * 2) + i);
    const r = (hash(i * 1.9) < 0.12 ? 3.4 : 1.8) * (0.7 + 0.3 * tw);
    ctx.globalAlpha = a * (0.5 + 0.5 * tw);
    ctx.fillStyle = '#fff8dc';
    if (r > 3) { // little cartoon sparkle
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 2.6); ctx.quadraticCurveTo(sx, sy, sx + r * 2.6, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + r * 2.6);
      ctx.quadraticCurveTo(sx, sy, sx - r * 2.6, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - r * 2.6); ctx.fill();
    } else { ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
// The full moon: a soft halo, a pale disc with a few craters, a thin ink outline (it is a cartoon moon).
export function drawMoon(ctx, x, y, r, a = 1, t = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, r * 3.4, 'rgba(150,180,255,0.45)', 1, 0.2);
  glow(ctx, x, y, r * 1.8, 'rgba(220,232,255,0.55)', 1, 0.5);
  ctx.globalCompositeOperation = 'source-over';
  oval(ctx, x, y, r, r, '#fbf7e4', { shade: '#e3dcc0', sh: [-r * 0.12, -r * 0.1], w: 4, n: 16 });
  for (const [dx, dy, cr] of [[-0.3, -0.25, 0.18], [0.28, 0.1, 0.13], [-0.05, 0.38, 0.1], [0.35, -0.38, 0.07]]) {
    ctx.fillStyle = 'rgba(205,196,160,0.75)'; ctx.beginPath(); ctx.ellipse(x + dx * r, y + dy * r, cr * r, cr * r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function drawSun(ctx, x, y, r, a = 1, t = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, r * 5, 'rgba(255,190,90,0.55)', 1, 0.1);
  glow(ctx, x, y, r * 2.2, 'rgba(255,236,160,0.8)', 1, 0.4);
  ctx.globalCompositeOperation = 'source-over';
  // rays
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.15);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    blob(ctx, [[r * 1.12, -r * 0.1], [r * 1.5, 0], [r * 1.12, r * 0.1]], '#ffd23f', { w: 3.5, tension: 0.4 });
  }
  ctx.restore();
  oval(ctx, x, y, r, r, '#ffdf55', { shade: '#f5b52e', sh: [-r * 0.1, -r * 0.1], hi: 'rgba(255,255,220,0.8)', hs: [r * 0.08, r * 0.08], w: 4.5, n: 16 });
  ctx.restore();
}
export function drawCloud(ctx, x, y, s, col = '#c9d2f2', a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  blob(ctx, [[-120, 20], [-110, -10], [-70, -30], [-40, -60], [10, -64], [50, -40], [90, -44], [124, -14], [120, 20]], col, { w: 4, shade: 'rgba(120,130,190,0.35)', sh: [0, -10] });
  ctx.restore();
}
// rolling hills: a wavy ridge across [x0, x1] at baseline y with height h; returns nothing
export function drawHills(ctx, x0, x1, y, h, col, colSh, seed = 1, trees = 0, treeCol = '#2f5d4a', yBottom = y + 2000) {
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); pts.push([x, y - h * (0.4 + 0.6 * hash(i * 2.3 + seed))]); }
  const P = boil(ctx, pts);
  const build = (c) => { spline(c, P, false, 1); c.lineTo(x1, yBottom); c.lineTo(x0, yBottom); c.closePath(); };
  paint(ctx, build, col, { shade: colSh, sh: [0, 18], w: 4.5 });
  for (let i = 0; i < trees; i++) {
    const tx = lerp(x0 + 40, x1 - 40, hash(i * 9.1 + seed * 3));
    // y on the ridge: sample spline roughly via linear interp of control points
    const f = (tx - x0) / (x1 - x0) * n, k = Math.floor(f);
    const ty = lerp(pts[k][1], pts[Math.min(n, k + 1)][1], f - k) + 8;
    const sc = 0.6 + hash(i * 4.4 + seed) * 0.6;
    stroke(ctx, [[tx, ty], [tx, ty - 34 * sc]], 5 * sc);
    oval(ctx, tx, ty - 50 * sc, 26 * sc, 30 * sc, treeCol, { w: 4, n: 9 });
  }
}

// The multiply colour that "lights" sets and characters for a light state.
export function lightTint(L) {
  let c = hex('#8a95d6');
  c = mix3(c, hex('#4b5390'), clamp(L.dark || 0));
  c = mix3(c, hex('#ffd2a6'), clamp(L.dawn || 0));
  if (L.day) c = mix3(c, [255, 255, 255], clamp(L.day));
  return rgb(c);
}
