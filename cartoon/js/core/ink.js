// The "ink and paint" kit: every shape is a hand-placed curve with a bold outline, a flat fill and one soft
// shadow tone. Outlines "boil" slightly (12 drawings a second) so the picture feels hand drawn, not vector-perfect.
import { hash } from './util.js';

export const INK = '#21181b';
const ST = { frame: 0, n: 0, amp: 0.9 };

export function frameBegin(t) { ST.frame = Math.floor(t * 12); ST.n = 0; }
export function setBoil(a) { ST.amp = a; }
export function scaleOf(ctx) { const m = ctx.getTransform(); return Math.hypot(m.a, m.b) || 1; }
// Line weight that grows more slowly than the zoom, like an animator re-inking a close-up.
export function lw(ctx, w) { const s = scaleOf(ctx); ctx.lineWidth = w * Math.pow(s, -0.55); return ctx.lineWidth; }

// jitter a point list (in local units) by ~amp screen pixels; stable for 1/12 s.
export function boil(ctx, pts, amp = ST.amp, id) {
  const seed = id ?? ++ST.n;
  if (!amp) return pts;
  const a = amp / scaleOf(ctx);
  return pts.map(([x, y], i) => [
    x + (hash(seed * 31.7 + i * 7.13 + ST.frame * 3.31) - 0.5) * 2 * a,
    y + (hash(seed * 17.3 + i * 5.71 + ST.frame * 9.17 + 0.5) - 0.5) * 2 * a,
  ]);
}

// Catmull-Rom spline through pts as cubic beziers (closed or open).
export function spline(ctx, pts, closed = true, tension = 1) {
  const n = pts.length;
  if (n < 2) return;
  const P = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const k = tension / 6;
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

// Points round an ellipse (n of them), for wobbly hand-drawn circles.
export function ellPts(cx, cy, rx, ry, n = 12, rot = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}

// Fill + shadow + outline for a path built by build(ctx).
// o.shade: shadow colour; o.sh: [dx, dy] how far the lit copy is shifted (shadow appears on the opposite side)
// o.hi: highlight colour, o.hs: its offset; o.w: line width; o.line=false for no outline; o.alpha
export function paint(ctx, build, fill, o = {}) {
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); build(ctx);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (fill && (o.shade || o.hi)) {
    // crescent = shape minus a shifted copy of itself (even-odd inside a clip): shadow on one side, highlight on the other
    const cres = (color, dx, dy, a = 1) => {
      ctx.save(); ctx.beginPath(); build(ctx); ctx.clip();
      ctx.beginPath(); build(ctx); ctx.translate(dx, dy); build(ctx);
      ctx.globalAlpha *= a; ctx.fillStyle = color; ctx.fill('evenodd'); ctx.restore();
    };
    if (o.shade) { const [dx, dy] = o.sh || [-6, -6]; cres(o.shade, dx, dy); }
    if (o.hi) { const [dx, dy] = o.hs || [6, 6]; cres(o.hi, dx, dy, o.ha ?? 0.85); }
  }
  if (o.line !== false) {
    ctx.beginPath(); build(ctx);
    lw(ctx, o.w ?? 6); ctx.strokeStyle = o.ink || INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
}

// A closed wobbly blob through points.
export function blob(ctx, pts, fill, o = {}) {
  const p = boil(ctx, pts, o.boil);
  paint(ctx, (c) => spline(c, p, true, o.tension ?? 1), fill, o);
}
export function oval(ctx, cx, cy, rx, ry, fill, o = {}) {
  blob(ctx, ellPts(cx, cy, rx, ry, o.n || 12, o.rot || 0), fill, o);
}
// An open inked stroke through points (brows, creases, mouths).
export function stroke(ctx, pts, w = 6, o = {}) {
  const p = boil(ctx, pts, o.boil);
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.beginPath(); spline(ctx, p, false, o.tension ?? 1);
  lw(ctx, w); ctx.strokeStyle = o.color || INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
// Outlined tube along a polyline (limbs, sleeves, rails). width in local units.
export function tube(ctx, pts, width, fill, o = {}) {
  const p = boil(ctx, pts, o.boil);
  ctx.save();
  ctx.lineCap = o.cap || 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); spline(ctx, p, false, o.tension ?? 0.8);
  const ink = lw(ctx, o.w ?? 6);
  ctx.lineWidth = width + ink * 2; ctx.strokeStyle = o.ink || INK; ctx.stroke();
  ctx.lineWidth = width; ctx.strokeStyle = fill; ctx.stroke();
  if (o.shade) { // a darker strip down one side
    // a strip inside the tube, offset toward one side (offset + half width stays inside the tube)
    ctx.save(); ctx.translate(o.sh?.[0] ?? width * 0.27, o.sh?.[1] ?? width * 0.05);
    ctx.lineWidth = width * 0.36; ctx.strokeStyle = o.shade; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
// Soft radial glow (no outline), drawn with 'lighter'/'screen' by the caller if wanted.
export function glow(ctx, x, y, r, color, a = 1, inner = 0) {
  const g = ctx.createRadialGradient(x, y, r * inner, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, color.replace(/rgba?\(([^)]+?)(,\s*[\d.]+)?\)/, 'rgba($1,0)'));
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
export function roundRectPts(x, y, w, h, r, n = 3) {
  // corner points for a spline-rounded rectangle
  const pts = [];
  const corner = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  corner(x + w - r, y + r, -Math.PI / 2); corner(x + w - r, y + h - r, 0); corner(x + r, y + h - r, Math.PI / 2); corner(x + r, y + r, Math.PI);
  return pts;
}
export function rrect(ctx, x, y, w, h, r, fill, o = {}) { blob(ctx, roundRectPts(x, y, w, h, r, o.rn ?? 2), fill, { tension: 0.5, ...o }); }
