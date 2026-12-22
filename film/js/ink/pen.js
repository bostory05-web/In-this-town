// The ink pen of the new cartoon look (Ep19 on): thin tapered lines, filled shapes with a soft cel shadow on the dark
// side and a thin rim of light on the lit side. Everything is in metres, y UP; the pen knows the pixels per metre, so a
// line is the same thickness on the screen whatever the camera distance.
import { clamp, lerp, noise1 } from '../util.js';

const _hex = new Map();
export function rgb(c) {
  if (Array.isArray(c)) return c;
  let v = _hex.get(c);
  if (!v) { const n = parseInt(c.slice(1), 16); v = c.length === 4 ? [((n >> 8) & 15) * 17, ((n >> 4) & 15) * 17, (n & 15) * 17] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; _hex.set(c, v); }
  return v;
}
const _mix = new Map();
export function mix(a, b, k, alpha = 1) {
  const key = `${a}|${b}|${k.toFixed(2)}|${alpha}`; let v = _mix.get(key);
  if (!v) { const p = rgb(a), q = rgb(b); v = `rgba(${p.map((x, i) => Math.round(lerp(x, q[i], k))).join(',')},${alpha})`; _mix.set(key, v); }
  return v;
}
export const mixHex = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((x, i) => Math.round(clamp(lerp(x, q[i], k), 0, 255)).toString(16).padStart(2, '0')).join(''); };
export const alpha = (c, a) => { const p = rgb(c); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

// Smooth curve through points; a point [x, y, 1] is a sharp corner.
export function spline(P, closed = false, S = 200, gap = 6) {
  const n = P.length, out = [], at = (i) => closed ? P[(i + n) % n] : P[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1e-6, d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p3[0] - p2[0], p3[1] - p2[1]);
    let ax, ay, bx, by;
    if (p1[2] || d0 < 1e-6) { ax = p2[0] - p1[0]; ay = p2[1] - p1[1]; } else { const k = d / (d0 + d); ax = (p2[0] - p0[0]) * k; ay = (p2[1] - p0[1]) * k; }
    if (p2[2] || d2 < 1e-6) { bx = p2[0] - p1[0]; by = p2[1] - p1[1]; } else { const k = d / (d + d2); bx = (p3[0] - p1[0]) * k; by = (p3[1] - p1[1]) * k; }
    const m = clamp(Math.ceil(d * S / gap), 2, 14);
    for (let j = 0; j < m; j++) {
      const u = j / m, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2;
      out.push([h1 * p1[0] + h2 * ax + h3 * p2[0] + h4 * bx, h1 * p1[1] + h2 * ay + h3 * p2[1] + h4 * by]);
    }
  }
  if (!closed) out.push([P[n - 1][0], P[n - 1][1]]);
  return out;
}

export class Pen {
  constructor() {
    this.lw = 2.3; this.ink = '#2b1a1c'; this.boil = 0.32; this.t = 0; this.n = 0; this.mir = 1;
    this.light = { x: -0.5, y: 0.86, shade: 0.24, shadeCol: '#3b2a78', rim: 0.35, rimCol: '#fff3cf', rimW: 1 };
  }
  begin(ctx, S, t = 0, k = 1) { this.ctx = ctx; this.S = S; this.t = t; this.k = k; this.n = 0; this.mir = 1; this.step = Math.floor(t * 8); return this; }
  // local frames
  push(x = 0, y = 0, r = 0, sx = 1, sy = sx) { const c = this.ctx; c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); return this; }
  pop() { this.ctx.restore(); return this; }
  path(p, closed = true) { const c = this.ctx; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); if (closed) c.closePath(); }
  // an ink strip along sampled points; wf(i, nx, ny, s) = width factor
  strip(p, closed, w, col, wf) {
    const n = p.length; if (n < 2) return; const c = this.ctx, u = this.lw * this.k / this.S * w * 0.5, seed = (this.n++) * 7.13 + this.step * 31.7, b = this.boil * this.k / this.S;
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = p[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], d = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      let tx = d[0] - a[0], ty = d[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = ty, ny = -tx, f = wf(i / (closed ? n : n - 1), nx, ny) * u, o = b ? noise1(i * 0.33 + seed) * b : 0;
      L.push([p[i][0] + nx * (f + o), p[i][1] + ny * (f + o)]); R.push([p[i][0] - nx * (f - o), p[i][1] - ny * (f - o)]);
    }
    c.beginPath(); c.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]); if (closed) { c.closePath(); c.moveTo(R[n - 1][0], R[n - 1][1]); } else c.lineTo(R[n - 1][0], R[n - 1][1]);
    for (let i = n - 2; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); c.fillStyle = col; c.fill();
  }
  // a free line: tapered at both ends
  line(P, { w = 1, col = this.ink, ta = 0.25, tb = 0.35, raw = false, min = 0.12 } = {}) {
    const p = raw ? P : spline(P, false, this.S);
    this.strip(p, false, w, col, (s) => Math.max(min, Math.min(1, ta ? Math.sqrt(s / ta) : 1, tb ? Math.sqrt((1 - s) / tb) : 1)));
    return p;
  }
  // a filled shape: colour, cel shadow, rim of light, outline that is heavier on the shadow side
  shape(P, o = {}) {
    const c = this.ctx, p = o.raw ? P : spline(P, true, this.S), L = this.light, lx = L.x * this.mir, ly = L.y;
    if (o.fill) { this.path(p); c.fillStyle = o.fill; c.fill(); }
    const sh = L.shade * (o.shade ?? 1), rm = L.rim * (o.rim ?? 1);
    if (o.fill && (sh > 0.01 || rm > 0.01 || o.inside)) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
      const m = Math.min(x1 - x0, y1 - y0), cres = (dx, dy, col) => { c.beginPath(); c.rect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2); c.moveTo(p[0][0] + dx, p[0][1] + dy); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0] + dx, p[i][1] + dy); c.closePath(); c.fillStyle = col; c.fill('evenodd'); };
      c.save(); this.path(p); c.clip();
      if (o.inside) o.inside(c, { x0, x1, y0, y1 });
      if (sh > 0.01) { const d = o.sw ?? m * 0.24; cres(lx * d, ly * d, alpha(L.shadeCol, sh)); }
      if (rm > 0.01) { const d = (o.rw ?? Math.min(m * 0.1, 0.02)) * L.rimW; cres(-lx * d, -ly * d, alpha(L.rimCol, rm)); }
      c.restore();
    }
    if (o.line !== false) {
      let A = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; A += p[i][0] * q[1] - q[0] * p[i][1]; }
      const s = A > 0 ? 1 : -1, w = o.w ?? 1, col = o.col ?? (o.fill && o.fill[0] === '#' ? mix(o.fill, this.ink, 0.84) : this.ink);
      this.strip(p, true, w, col, (_, nx, ny) => 0.72 + 0.62 * Math.max(0, -s * (nx * lx + ny * ly)));
    }
    return p;
  }
  oval(x, y, rx, ry = rx, o = {}) { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, ca = Math.cos(a) * rx, sa = Math.sin(a) * ry, r = o.rot || 0; P.push([x + ca * Math.cos(r) - sa * Math.sin(r), y + ca * Math.sin(r) + sa * Math.cos(r)]); } return this.shape(P, o); }
  dot(x, y, r, col) { const c = this.ctx; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); }
  // a limb: a tube along a smooth centre line, widths given at its control points
  tube(P, W, o = {}) {
    const S = this.S, cl = spline(P, false, S, 7), n = cl.length, m = P.length - 1, L = [], R = [];
    const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(cl[i][0] - cl[i - 1][0], cl[i][1] - cl[i - 1][1])); const tot = cum[n - 1] || 1;
    const W_ = (s) => { const x = s * m, i = Math.min(m - 1, Math.floor(x)), f = x - i, g = f * f * (3 - 2 * f); return lerp(W[i], W[i + 1], g); };
    for (let i = 0; i < n; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const w = W_(cum[i] / tot); L.push([cl[i][0] - ty * w, cl[i][1] + tx * w]); R.push([cl[i][0] + ty * w, cl[i][1] - tx * w]); }
    const clean = (Q) => { const out = []; for (let i = 0; i < n; i++) { let ok = true; for (let j = 0; j < n && ok; j += 2) if (Math.abs(i - j) > 2 && Math.hypot(Q[i][0] - cl[j][0], Q[i][1] - cl[j][1]) < W_(cum[j] / tot) * 0.94) ok = false; if (ok) out.push(Q[i]); } return out.length > 1 ? out : Q; };
    if (m > 1 && !o.simple) { const l = clean(L), r = clean(R); L.length = 0; R.length = 0; L.push(...l); R.push(...r); }
    const cap = (c, a, w, k) => { const out = []; for (let j = 1; j < 9; j++) { const q = a - Math.PI * j / 9; out.push([c[0] + Math.cos(q) * w * k, c[1] + Math.sin(q) * w * k]); } return out; };
    const e = cl[n - 1], e0 = cl[n - 2], ae = Math.atan2(e[1] - e0[1], e[0] - e0[0]) + Math.PI / 2, s0 = cl[0], s1 = cl[1], as = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) - Math.PI / 2;
    const poly = [...L, ...(o.capE === 0 ? [] : cap(e, ae, W[m], 1)), ...R.reverse(), ...(o.capS === 0 ? [] : cap(s0, as, W[0], 1))];
    if (o.open) { // no outline across the start (it grows out of the body)
      const q = this.shape(poly, { ...o, raw: true, line: false }); const w = o.w ?? 1, col = o.col ?? mix(o.fill, this.ink, 0.84);
      const cs = o.capS === 0 ? [] : cap(s0, as, W[0], 1); const lineP = [...cs.slice(4), ...L, ...(o.capE === 0 ? [] : cap(e, ae, W[m], 1)), ...R, ...cs.slice(0, 4)]; this.line(lineP, { raw: true, w, col, ta: 0.06, tb: 0.06, min: 0.25 }); return q;
    }
    return this.shape(poly, { ...o, raw: true });
  }
}
// a bumpy cloud outline (curls, foam, smoke): n bumps round an ellipse
export function cloud(cx, cy, rx, ry, n, amp, seed = 1, from = 0, to = Math.PI * 2) {
  const P = [], full = Math.abs(to - from) > 6.2;
  for (let i = 0; i < n; i++) {
    const a0 = lerp(from, to, i / n), da = (to - from) / n, k = 0.75 + 0.5 * Math.abs(noise1(i * 3.7 + seed * 11.3));
    P.push([cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, 1]);
    for (const f of [0.22, 0.5, 0.78]) { const q = 1 + amp * k * (f === 0.5 ? 1 : 0.8); P.push([cx + Math.cos(a0 + da * f) * rx * q, cy + Math.sin(a0 + da * f) * ry * q]); }
  }
  if (!full) P.push([cx + Math.cos(to) * rx, cy + Math.sin(to) * ry, 1]);
  return P;
}
