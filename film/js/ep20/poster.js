// Ep20 thumbnail portraits, drawn by hand in 1920x1080 pixels like Ep19's (opaque layers, soft shading inside one clean
// ink line): Haldor half turned to stone, Medusa staring straight at you, and big snakes.
import { path, oval, lin, rad, shape, soft, brush, seed, haldor } from '../ep19/poster.js';
const INK = '#10201c', W = 1920, H = 1080;
export const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.lineCap = x.lineJoin = 'round'; return [c, x]; };

// ------------------------------------------------------------------ Haldor, half stone
const EDGE = [[1420, 60], [1378, 170], [1408, 246], [1352, 336], [1376, 420], [1326, 506], [1350, 596], [1318, 676], [1372, 764], [1448, 792], [1492, 856], [1556, 838], [1606, 912], [1672, 884], [1722, 946], [1800, 906], [1960, 960]];
export function haldorStone(g) {
  const [c, q] = mk(W, 1240), [d, z] = mk(W, 1240); haldor(q, { ix: 1452, iy: 604, spark: '#9dff5a' });
  // the same drawing in stone: every pixel by its brightness, then grain, chips and cracks
  const I = q.getImageData(0, 0, W, 1240), A = I.data; for (let i = 0; i < A.length; i += 4) { if (!A[i + 3]) continue; const L = (0.34 * A[i] + 0.55 * A[i + 1] + 0.11 * A[i + 2]) / 255, u = Math.min(1, Math.max(0, (L - 0.07) / 0.84)), t = 0.35 * u + 0.65 * u * u * (3 - 2 * u); A[i] = 30 + 208 * t; A[i + 1] = 27 + 206 * t; A[i + 2] = 42 + 182 * t; } z.putImageData(I, 0, 0);
  z.save(); z.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 2600; i++) { const a = seed(i), b = seed(i + 7000), r = 1 + 3.4 * seed(i + 14000) ** 3; z.fillStyle = seed(i + 21000) < 0.55 ? `rgba(50,46,64,${0.16 + 0.3 * seed(i + 28000)})` : `rgba(255,253,244,${0.18 + 0.32 * seed(i + 35000)})`; z.fill(oval(1000 + a * 920, 80 + b * 1160, r * 1.5, r, a * 6)); }
  const CR = [[[1376, 420], [1310, 446], [1262, 420], [1204, 452], [1150, 436]], [[1262, 420], [1240, 360], [1256, 300], [1214, 250]], [[1350, 596], [1300, 622], [1290, 668]], [[1372, 764], [1410, 800], [1470, 880], [1462, 960], [1500, 1020]], [[1462, 960], [1420, 1030], [1440, 1080]], [[1606, 912], [1570, 960], [1590, 1020], [1540, 1060]], [[1100, 760], [1150, 800], [1140, 860], [1184, 910]], [[1150, 800], [1190, 790]], [[1352, 336], [1300, 330], [1270, 300]], [[1130, 1010], [1190, 1060], [1180, 1140]], [[1700, 960], [1680, 1040], [1720, 1100]]];
  for (const P of CR) { brush(z, P.map(([x, y]) => [x + 4, y + 5]), 9, { col: 'rgba(255,255,248,0.75)', ta: 0.7, tb: 0.05 }); brush(z, P, 10, { col: '#2c2838', ta: 0.9, tb: 0.05 }); }
  z.restore();
  // keep the stone only on its side of the broken edge
  z.save(); z.globalCompositeOperation = 'destination-out'; const live = new Path2D(); EDGE.forEach(([x, y], i) => i ? live.lineTo(x, y) : live.moveTo(x, y)); live.lineTo(1960, 0); live.lineTo(1420, 0); live.closePath(); z.fill(live); z.restore();
  // on the living side: a shadow under the lip of the stone, and a green light from the monster
  q.save(); q.globalCompositeOperation = 'source-atop'; soft(q, 14, () => { q.strokeStyle = 'rgba(70,20,40,0.7)'; q.lineWidth = 46; const p = new Path2D(); EDGE.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); q.stroke(p); }); q.restore();
  q.drawImage(d, 0, 0);
  q.save(); q.globalCompositeOperation = 'source-atop'; const line = (dx, dy, w, col) => { q.strokeStyle = col; q.lineWidth = w; q.lineJoin = 'miter'; q.beginPath(); EDGE.forEach(([x, y], i) => i ? q.lineTo(x + dx, y + dy) : q.moveTo(x + dx, y + dy)); q.stroke(); }; line(-7, 7, 12, '#fffdf2'); line(0, 0, 11, '#1f1a28');
  const G = rad(q, 880, 800, 420, [0, 'rgba(150,255,90,0.9)'], [0.5, 'rgba(120,240,90,0.3)'], [1, 'rgba(120,240,90,0)']); q.globalCompositeOperation = 'source-atop'; q.fillStyle = G; q.globalAlpha = 0.8; q.fillRect(900, 100, 700, 1140); q.restore();
  g.drawImage(c, 0, 0);
}
export function shards(g) { // chips of stone around his head
  for (const [x, y, s, r] of [[1330, 34, 26, 0.4], [1190, 70, 18, 1.2], [1052, 250, 24, 2.1], [1030, 420, 15, 0.2], [1012, 860, 17, 1.0], [1474, 40, 15, 2.2]]) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); const p = new Path2D(); [[-1, -0.5], [0.1, -0.9], [1, -0.2], [0.6, 0.8], [-0.6, 0.7]].forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#1f1a28'; g.lineWidth = 0.42; g.stroke(p); g.fillStyle = '#c9c4bc'; g.fill(p); const h = new Path2D(); [[-1, -0.5], [0.1, -0.9], [1, -0.2], [0, -0.1]].forEach((q, i) => i ? h.lineTo(...q) : h.moveTo(...q)); h.closePath(); g.fillStyle = '#f4f0e6'; g.fill(h); g.restore(); }
}

// ------------------------------------------------------------------ snakes
function ribbon(P, wf) { const S = [], n = P.length, at = (i) => P[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n - 1; i++) for (let j = 0; j < 22; j++) { const t = j / 22, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); S.push([f(0), f(1)]); } S.push(P[n - 1]);
  const N = S.map((s, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), w = S.map((s, i) => wf(i / (S.length - 1))), off = (k) => S.map((s, i) => [s[0] + N[i][0] * w[i] * k, s[1] + N[i][1] * w[i] * k]); return { S, N, w, off }; }
const poly = (P) => { const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); return p; };
const GR = { hi: '#a6ec5c', base: '#4fbf52', sh: '#1f7f50', deep: '#0f4a3c', belly: '#e9f2a0' };
// P: from the root to the head; w: half width; side: which side the belly is on (1 / -1); open: mouth; C: colours
export function snake(g, P, w, { side = 1, open = 0, C = GR, lw = 9, hs = 1.5, tongue = 1, eye = '#ffd21e' } = {}) {
  const R = ribbon(P, (u) => w * (1 - 0.24 * u)), a = R.off(1), b = R.off(-1), body = poly([...a, ...b.slice().reverse()]); body.closePath();
  shape(g, body, C.base, { lw, ink: INK, inside: () => {
    soft(g, w * 0.2, () => { g.lineWidth = w * 0.75; g.strokeStyle = C.sh; g.stroke(poly(R.off(side * 0.85))); g.strokeStyle = C.hi; g.lineWidth = w * 0.5; g.stroke(poly(R.off(-side * 0.55))); });
    g.fillStyle = C.belly; const e = R.off(side * 0.52), f = R.off(side * 1.3), bl = poly([...e, ...f.slice().reverse()]); bl.closePath(); g.fill(bl); g.strokeStyle = 'rgba(70,110,50,0.75)'; g.lineWidth = lw * 0.45; for (let i = 4; i < e.length; i += Math.max(3, Math.round(R.S.length * 0.028))) { g.beginPath(); g.moveTo(...e[i]); g.lineTo(...f[i]); g.stroke(); } g.strokeStyle = C.deep; g.lineWidth = lw * 0.5; g.stroke(poly(e));
    let d = 0; for (let i = 1; i < R.S.length - 3; i++) { d += Math.hypot(R.S[i][0] - R.S[i - 1][0], R.S[i][1] - R.S[i - 1][1]); if (d > w * 1.05) { d = 0; const [x, y] = [R.S[i][0] - R.N[i][0] * side * R.w[i] * 0.3, R.S[i][1] - R.N[i][1] * side * R.w[i] * 0.3]; g.fillStyle = C.sh; g.fill(oval(x, y, w * 0.3, w * 0.2, Math.atan2(-R.N[i][0], R.N[i][1]) + 0.5)); } } } });
  const T = R.S[R.S.length - 1], n = R.S[R.S.length - 7], an = Math.atan2(T[1] - n[1], T[0] - n[0]), fl = Math.cos(an) < 0 ? -1 : 1, s = w * hs; g.save(); g.translate(T[0], T[1]); g.rotate(an); g.scale(s, s * fl); const L = lw / s, sp = (q, o) => path(q);
  if (tongue && !open) { brush(g, [[1.2, 0.1], [1.65, 0.16], [2.0, 0.06]], 0.14, { col: '#e0304a', ta: 1, tb: 0.5 }); brush(g, [[1.98, 0.07], [2.2, -0.1]], 0.09, { col: '#e0304a', ta: 1 }); brush(g, [[1.98, 0.07], [2.24, 0.18]], 0.09, { col: '#e0304a', ta: 1 }); }
  const jaw = (r, fn) => { g.save(); g.translate(-0.05, 0.12); g.rotate(r); g.translate(0.05, -0.12); fn(); g.restore(); };
  if (open) { shape(g, sp([[-0.1, -0.1], [0.9, -0.5 * open], [1.1, 0], [0.9, 0.75 * open], [0.2, 0.6 * open]]), '#7a1026', { lw: L, ink: INK }); jaw(0.62 * open, () => { shape(g, sp([[-0.45, 0.2], [0.2, 0.14], [0.8, 0.12], [1.06, 0.2], [0.9, 0.38], [0.3, 0.52], [-0.3, 0.5]]), C.belly, { lw: L, ink: INK }); shape(g, sp([[0.74, 0.16, 1], [0.8, -0.1, 1], [0.92, 0.16, 1]]), '#ffffff', { lw: L * 0.7, ink: INK }); }); brush(g, [[0.2, 0.32], [0.9, 0.42], [1.4, 0.24], [1.72, 0.36]], 0.13, { col: '#ff4a62', ta: 1, tb: 0.4 }); }
  jaw(open ? -0.3 * open : 0, () => { const HD = open ? [[-0.62, -0.42], [-0.1, -0.64], [0.5, -0.56], [1.05, -0.28], [1.22, -0.02], [1.08, 0.12], [0.5, 0.16], [-0.1, 0.22], [-0.6, 0.42]] : [[-0.62, -0.42], [-0.1, -0.64], [0.5, -0.56], [1.05, -0.24], [1.22, 0.06], [1.02, 0.3], [0.45, 0.44], [-0.1, 0.5], [-0.6, 0.42]];
    if (open) for (const x of [0.62, 0.98]) shape(g, sp([[x - 0.1, 0.06, 1], [x + 0.02, 0.48, 1], [x + 0.1, 0.04, 1]]), '#ffffff', { lw: L * 0.7, ink: INK });
    shape(g, sp(HD), lin(g, 0, -0.6, 0, 0.45, [0, C.hi], [0.45, C.base], [1, C.sh]), { lw: L, ink: INK, inside: () => { g.fillStyle = 'rgba(255,255,220,0.35)'; g.fill(oval(0.35, -0.5, 0.5, 0.09, 0.2)); } });
    if (!open) brush(g, [[1.18, 0.1], [0.7, 0.2], [0.2, 0.12], [-0.05, 0.02]], L * 0.9, { col: INK, ta: 0.4, tb: 0.1 }); g.fillStyle = INK; g.fill(oval(1.0, -0.14, 0.055, 0.04, 0.4));
    shape(g, oval(0.34, -0.25, 0.25, 0.23), rad(g, 0.34, -0.2, 0.26, [0, '#fff79a'], [0.6, eye], [1, '#f08a12']), { lw: L * 0.9, ink: INK }); g.fillStyle = INK; g.fill(oval(0.38, -0.24, 0.055, 0.19)); g.fillStyle = '#ffffff'; g.fill(oval(0.28, -0.33, 0.055, 0.045)); brush(g, [[0.02, -0.46], [0.32, -0.46], [0.62, -0.28]], 0.15, { col: C.deep, ta: 0.4, tb: 0.3 }); });
  g.restore();
}

// ------------------------------------------------------------------ Medusa: face to face
export function medusa(g, X = 1330, Y = 610) {
  g.save(); g.translate(X, Y); g.scale(1.14, 1.14); const SK = { hi: '#c3f08a', base: '#7dcf6a', sh: '#3b9a58', deep: '#17614a' }, B = { hi: '#7fe08a', base: '#2c9f6a', sh: '#126a56', deep: '#093f3c', belly: '#cfe88a' };
  // the snakes at the back
  const S = [[[[-150, -200], [-300, -262], [-420, -190], [-560, -262]], 40, 1, 0, B], [[[150, -200], [300, -262], [410, -190], [520, -262]], 40, -1, 0, B], [[[-200, -60], [-340, -50], [-400, 60], [-500, 96]], 38, 1, 0, GR], [[[200, -60], [340, -50], [400, 60], [490, 70]], 38, -1, 1, GR], [[[-200, 60], [-320, 150], [-330, 290], [-440, 372]], 36, 1, 0, B], [[[200, 60], [320, 150], [330, 290], [430, 360]], 36, -1, 0, B], [[[-90, -260], [-150, -380], [-130, -480], [-230, -560]], 40, -1, 0, B], [[[90, -260], [160, -370], [140, -470], [230, -560]], 40, 1, 0, B]];
  for (const [P, w, side, open, C] of S) snake(g, P, w, { side, open, C, lw: 8 });
  shape(g, path([[-250, -120], [-190, -300], [0, -360], [190, -300], [250, -120], [240, 120], [0, 60], [-240, 120]]), '#0c4a40', { lw: 0 });
  // the neck and a gold collar
  shape(g, path([[-92, 240, 1], [-104, 420], [-190, 520, 1], [190, 520, 1], [104, 420], [92, 240, 1]]), lin(g, 0, 260, 0, 500, [0, SK.deep], [0.5, SK.sh], [1, SK.base]), { lw: 10, ink: INK }); shape(g, path([[-150, 440], [0, 480], [150, 440], [176, 480], [0, 530], [-176, 480]]), lin(g, -150, 440, 150, 520, [0, '#ffe98a'], [0.5, '#f2b428'], [1, '#b8741a']), { lw: 8, ink: INK });
  // the face
  const F = path([[-226, -110], [-214, 40], [-168, 180], [-84, 282], [0, 316], [84, 282], [168, 180], [214, 40], [226, -110], [160, -236], [0, -272], [-160, -236]]);
  shape(g, F, lin(g, 0, -260, 0, 310, [0, SK.hi], [0.42, SK.base], [1, '#5cb862']), { lw: 11, ink: INK, inside: () => {
    soft(g, 16, () => { g.fillStyle = 'rgba(24,96,70,0.75)'; g.fill(path([[-240, -140], [-198, 30], [-150, 170], [-60, 280], [0, 330], [-260, 330]])); g.fill(path([[240, -140], [198, 30], [150, 170], [60, 280], [0, 330], [260, 330]])); g.fillStyle = 'rgba(14,74,60,0.8)'; g.fill(path([[-240, -300], [240, -300], [230, -150], [120, -196], [0, -168], [-120, -196], [-230, -150]])); });
    soft(g, 14, () => { g.fillStyle = 'rgba(14,74,60,0.7)'; g.fill(oval(-104, -28, 104, 74, 0.12)); g.fill(oval(104, -28, 104, 74, -0.12)); }); for (const s of [-1, 1]) { g.fillStyle = rad(g, s * 130, 100, 74, [0, 'rgba(240,140,90,0.5)'], [1, 'rgba(240,140,90,0)']); g.fillRect(s * 130 - 80, 20, 160, 160); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(28,110,72,0.6)'; g.fill(oval(s * (150 + 34 * seed(i + 3)), -140 + 46 * i * 0.9 + 14 * seed(i), 11, 7, s * 0.6)); } } } });
  // the eyes: huge, burning, slit; they look right at you
  for (const s of [-1, 1]) { const E = path([[s * 26, 14], [s * 44, -44], [s * 104, -82], [s * 170, -70], [s * 200, -18, 1], [s * 164, 32], [s * 100, 46], [s * 46, 36]]);
    shape(g, E, rad(g, s * 106, -14, 112, [0, '#ffffd8'], [0.35, '#fff04a'], [0.75, '#ffb014'], [1, '#e8590c']), { lw: 13, ink: INK, inside: () => { g.strokeStyle = 'rgba(200,70,8,0.7)'; g.lineWidth = 4; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; g.beginPath(); g.moveTo(s * 106 + Math.cos(a) * 34, -16 + Math.sin(a) * 40); g.lineTo(s * 106 + Math.cos(a) * 58, -16 + Math.sin(a) * 58); g.stroke(); } g.fillStyle = '#1a0a08'; g.fill(oval(s * 106, -16, 15, 54)); g.fillStyle = '#ffffff'; g.fill(oval(s * 106 - 26, -44, 14, 12)); soft(g, 8, () => { g.strokeStyle = 'rgba(120,30,10,0.6)'; g.lineWidth = 30; g.stroke(path([[s * 20, 0], [s * 44, -52], [s * 104, -92], [s * 180, -78], [s * 214, -20]], false)); }); } });
    brush(g, [[s * 22, 8], [s * 44, -52], [s * 106, -92], [s * 178, -78], [s * 236, -46]], 24, { col: INK, ta: 0.5, tb: 0.1 }); shape(g, path([[s * 18, -74], [s * 60, -116], [s * 150, -150], [s * 222, -148, 1], [s * 160, -122], [s * 76, -84], [s * 26, -46]]), '#0c4a40', { lw: 8, ink: INK }); }
  // nose and a slow smile with two fangs
  brush(g, [[-20, 30], [-30, 84], [-34, 108], [-14, 116]], 10, { col: SK.deep, ta: 0.05, tb: 0.5 }); g.fillStyle = '#0f4a3c'; g.fill(oval(-18, 116, 11, 7, 0.3)); g.fill(oval(18, 116, 11, 7, -0.3)); g.fillStyle = 'rgba(240,255,210,0.75)'; g.fill(oval(8, 66, 8, 28, 0.05));
  const M = path([[-112, 158, 1], [-60, 176], [0, 170], [60, 176], [112, 158, 1], [78, 222], [0, 246], [-78, 222]]); shape(g, M, lin(g, 0, 160, 0, 246, [0, '#2a0612'], [1, '#7a1630']), { lw: 11, ink: INK, inside: () => { g.fillStyle = '#e0506a'; g.fill(oval(0, 250, 62, 28)); g.fillStyle = '#f6f8e6'; g.fill(path([[-84, 150], [84, 150], [70, 188], [0, 194], [-70, 188]])); g.strokeStyle = INK; g.lineWidth = 4; for (const x of [-34, -12, 12, 34]) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 194); g.stroke(); } } });
  for (const s of [-1, 1]) shape(g, path([[s * 44, 176, 1], [s * 60, 236, 1], [s * 76, 172, 1]]), '#ffffff', { lw: 7, ink: INK }); brush(g, [[-128, 146], [-112, 160], [-92, 168]], 11, { ta: 0.3 }); brush(g, [[128, 146], [112, 160], [92, 168]], 11, { ta: 0.3 });
  // the snakes over the forehead, and gold earrings
  for (const s of [-1, 1]) { g.lineWidth = 26; g.strokeStyle = INK; g.stroke(oval(s * 224, 96, 30, 36)); g.lineWidth = 13; g.strokeStyle = '#ffcf3a'; g.stroke(oval(s * 224, 96, 30, 36)); }
  const T = [[[[-30, -236], [-150, -250], [-238, -180], [-270, -60], [-330, 20]], 42, 1, 0, GR], [[[30, -236], [150, -250], [238, -180], [270, -60], [330, 20]], 42, -1, 0, GR], [[[10, -240], [-60, -330], [-200, -350], [-260, -440], [-380, -430]], 44, -1, 1, GR], [[[-10, -240], [70, -330], [210, -350], [270, -430], [400, -400]], 44, 1, 0, GR], [[[0, -220], [10, -330], [-24, -420], [30, -470]], 46, 1, 0, GR]];
  for (const [P, w, side, open, C] of T) snake(g, P, w, { side, open, C, lw: 9 });
  shape(g, path([[-172, -196], [-90, -238], [0, -250], [90, -238], [172, -196], [120, -186], [0, -206], [-120, -186]]), lin(g, -170, 0, 170, 0, [0, '#b8741a'], [0.4, '#ffe98a'], [1, '#d9921e']), { lw: 8, ink: INK }); shape(g, oval(0, -226, 24, 22), rad(g, -6, -234, 30, [0, '#ff9aa0'], [0.5, '#e0304a'], [1, '#8a1030']), { lw: 7, ink: INK });
  g.restore();
}
