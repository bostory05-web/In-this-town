// Drawing kit of the spotlight-pictogram look: everything is plain canvas 2D in a 1080x1920 space (TikTok: nothing important above y 150, below 1530, or right of 960 in the lower half).
export const C = { white: '#fbfaf6', green: '#7ed58c', deep: '#2c7a43', red: '#ea4f52', gold: '#f5cb55', grey: '#8d8d8d', dim: '#5c5c5c' };
export const GY = 1380; // the ground
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const eo = (k) => 1 - (1 - k) ** 3;
export const ei = (k) => k ** 3;
export const eio = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const back = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
export const rnd = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
export const money = (v) => (v < 0 ? '−' : '') + '$' + Math.round(Math.abs(v)).toLocaleString('en-US');
let g; export const use = (ctx) => { g = ctx; };
export const at = (x, y, s, r, f) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (s !== 1) g.scale(s, s); f(); g.restore(); };
export const alpha = (a, f) => { if (a <= 0.004) return; g.save(); g.globalAlpha *= clamp(a); f(); g.restore(); };
export const line = (pts, col, w = 5, dash) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.strokeStyle = col; g.lineWidth = w; g.lineCap = dash ? 'butt' : 'round'; g.lineJoin = 'round'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
export const box = (x, y, w, h, r, fill, stroke, lw = 5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
export const disc = (x, y, r, fill, stroke, lw = 5) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
const font = (size, serif, w = 800) => (serif ? `italic 400 ${size}px Serif` : `${w} ${size}px Inter`);
export function text(s, x, y, size, col = C.white, o = {}) {
  g.font = font(size, o.serif, o.w); g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic';
  g.letterSpacing = (o.sp ?? (o.serif ? -0.5 : 0)) + 'px'; g.fillStyle = col; g.fillText(s, x, y); g.letterSpacing = '0px';
}
export const width = (s, size, serif) => { g.font = font(size, serif); g.letterSpacing = '0px'; return g.measureText(s).width; };
/** Words that arrive one by one with the voice: [[word, time, {serif, col}] ...], centred on x; leaves at `out`. */
export function words(t, list, x, y, size, out = 1e9) {
  const gap = size * 0.25, W = list.map(([w, , o]) => width(w, o?.serif ? size * 1.13 : size, o?.serif));
  let X = x - (W.reduce((a, b) => a + b, 0) + gap * (W.length - 1)) / 2; const q = seg(t, out, out + 0.22);
  list.forEach(([w, t0, o = {}], i) => { const k = eo(seg(t, t0 - 0.06, t0 + 0.26));
    if (k > 0 && q < 1) alpha(k * (1 - q), () => { const b = (1 - k) * 14 + q * 10; if (b > 0.6) g.filter = `blur(${b.toFixed(1)}px)`; at(X + W[i] / 2, y + (1 - k) * 34 - q * 24, lerp(0.92, 1, k), 0, () => text(w, 0, 0, o.serif ? size * 1.13 : size, o.col || C.white, { serif: o.serif })); g.filter = 'none'; });
    X += W[i] + gap; });
}
export function pill(s, x, y, size, k = 1, o = {}) {
  if (k <= 0) return; const w = width(s, size) + size * 1.5 + s.length * 1.5, h = size * 1.85;
  at(x, y, back(k), 0, () => alpha(k * 2, () => { box(-w / 2, -h / 2, w, h, h / 2, o.hollow ? '#000' : o.fill || C.white, o.hollow ? o.fill || C.white : null, 4); text(s, 0, size * 0.36, size, o.hollow ? o.fill || C.white : o.ink || '#0a0a0a', { sp: 1.5 }); }));
}
export function spot(x, a, y = GY, w = 1) { // the lamp, its cone and the pool of light on the floor
  if (a <= 0.01) return; g.save();
  g.globalAlpha *= clamp(0.35 + a); g.fillStyle = '#1d1d1d'; g.beginPath(); g.moveTo(x - 3, 0); g.lineTo(x + 3, 0); g.lineTo(x + 5, 14); g.quadraticCurveTo(x + 48, 20, x + 52, 40); g.lineTo(x - 52, 40); g.quadraticCurveTo(x - 48, 20, x - 5, 14); g.fill();
  g.fillStyle = `rgba(255,222,160,${0.25 + 0.75 * a})`; g.beginPath(); g.ellipse(x, 40, 48, 5, 0, 0, 7); g.fill(); g.globalAlpha = a;
  for (const [b, al] of [[170, 0.10], [135, 0.12], [98, 0.15]]) { const q = g.createLinearGradient(0, 40, 0, y); q.addColorStop(0, `rgba(255,236,200,${al * 2.4})`); q.addColorStop(0.55, `rgba(255,240,215,${al})`); q.addColorStop(1, `rgba(255,240,215,${al * 0.25})`); g.fillStyle = q; g.beginPath(); g.moveTo(x - 46, 41); g.lineTo(x + 46, 41); g.lineTo(x + b * w, y); g.lineTo(x - b * w, y); g.fill(); }
  g.translate(x, y + 2); g.scale(1, 0.085); const p = g.createRadialGradient(0, 0, 0, 0, 0, 250 * w); p.addColorStop(0, 'rgba(255,244,222,.75)'); p.addColorStop(1, 'rgba(255,244,222,0)'); g.fillStyle = p; g.beginPath(); g.arc(0, 0, 250 * w, 0, 7); g.fill(); g.restore();
}
const shade = (v) => `rgb(${v},${v},${(v * 0.985) | 0})`;
function arm(side, h, col) { const sx = side * 40, sy = -74, d = Math.hypot(h[0] - sx, h[1] - sy); if (d < 14) return;
  const mx = (sx + h[0]) / 2 + side * 26 * clamp(d / 70), my = (sy + h[1]) / 2 + 24 * clamp(d / 70);
  for (const [c, w] of [['#000', 33], [col, 23]]) { g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(mx, my, h[0], h[1]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); } }
export function phone(x, y, r, s = 1, lit = 1) { at(x, y, s, r, () => { box(-21, -36, 42, 72, 8, '#0b0b0b', C.white, 5); alpha(0.35 + 0.5 * lit, () => box(-13, -25, 26, 47, 3, '#cfd6d0')); }); }
/** the pictogram: x,y = feet, s size (1 = 200 px), v grey 0-255, L/R = hands [x,y] or null, ph = phone in the right hand, sq squash, rot */
export function man(x, y, s, o = {}) {
  const v = Math.round(o.v ?? 252), col = o.col || shade(v), q = o.sq || 0;
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s * (1 + q * 0.5), s * (1 - q));
  if (o.ph) phone(o.R[0] + 6, o.R[1] - 34, 0.16, 1.0 * o.ph, v / 255);
  const G = g.createLinearGradient(0, -112, 0, 0); G.addColorStop(0, col); G.addColorStop(0.45, col); G.addColorStop(1, o.col ? col : shade(Math.round(v * (v > 200 ? 0.9 : 0.5))));
  g.fillStyle = G; g.beginPath(); g.moveTo(-58, 0); g.lineTo(-58, -46); g.bezierCurveTo(-58, -100, -30, -114, 0, -114); g.bezierCurveTo(30, -114, 58, -100, 58, -46); g.lineTo(58, 0); g.fill();
  const hd = o.head || [0, 0]; disc(hd[0], -156 + hd[1], 47, '#000'); disc(hd[0], -156 + hd[1], 42, col);
  if (o.L) arm(-1, o.L, col); if (o.R) arm(1, o.R, col); g.restore();
}
export function bill(x, y, r, s = 1, f = 1, col = C.green) { at(x, y, s, r, () => { g.scale(1, f); box(-42, -21, 84, 42, 4, col); box(-36, -15, 72, 30, 2, null, col === C.green ? C.deep : 'rgba(0,0,0,.4)', 2.5); disc(0, 0, 10, null, col === C.green ? C.deep : 'rgba(0,0,0,.4)', 2.5); text('$', 0, 6, 16, col === C.green ? C.deep : 'rgba(0,0,0,.5)'); }); }
export function candle(x, w, o, c, hi, lo, col, k = 1) { if (k <= 0) return; const m = lerp(o, c, k), top = Math.min(o, m), bot = Math.max(o, m); line([[x, lerp(o, hi, k)], [x, top]], col, 4); line([[x, bot], [x, lerp(o, lo, k)]], col, 4); box(x - w / 2, top, w, Math.max(4, bot - top), 4, col); }
export function tick(x, y, s, col, k = 1) { if (k <= 0) return; const p = [[-24, 2], [-7, 19], [26, -20]], a = clamp(k * 2.4), b = clamp(k * 1.7 - 0.7); const P = [p[0], [lerp(p[0][0], p[1][0], a), lerp(p[0][1], p[1][1], a)]]; if (b > 0) P.push([lerp(p[1][0], p[2][0], b), lerp(p[1][1], p[2][1], b)]); at(x, y, s, 0, () => line(P, col, 10)); }
export function cross(x, y, s, col, k = 1) { if (k <= 0) return; at(x, y, s, 0, () => { const a = clamp(k * 2), b = clamp(k * 2 - 1); line([[-18, -18], [lerp(-18, 18, a), lerp(-18, 18, a)]], col, 10); if (b > 0) line([[18, -18], [lerp(18, -18, b), lerp(-18, 18, b)]], col, 10); }); }
export const part = (P, k) => { // the first share k of a polyline
  if (k >= 1) return P; const L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])); let n = L.reduce((a, b) => a + b, 0) * clamp(k); const o = [P[0]];
  for (let i = 0; i < L.length; i++) { if (n >= L[i]) { o.push(P[i + 1]); n -= L[i]; } else { const f = n / L[i]; o.push([lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]); break; } } return o; };
