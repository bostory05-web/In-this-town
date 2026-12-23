// YouTube thumbnails for LOST LEGENDS Ep. 021 THE MINOTAUR'S MAZE: hand-drawn poster portraits (poster.js), a pale sticker edge.
//   pull  DON'T PULL!!   Finn holds the string; the other end is tied to the Minotaur's nose ring (main)
//   home  IT PULLED BACK!  the Minotaur alone, the string tight towards us (Test & Compare)
// Render: THUMBPAGE=thumb21.html EP=21 node render/render.mjs thumb pull home
import { minotaur, ringAt, knot, rope, finn, fist, fingers, mk } from './poster.js';
const W = 1920, H = 1080, out = document.getElementById('out'), g = out.getContext('2d');
{ const f = new FontFace('Luckiest', 'url(fonts/luckiest.woff2)'); await f.load(); document.fonts.add(f); }
function bg(x, y, stops, ray, a) { const q = g.createRadialGradient(x, y, 0, x, y, 1500); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; const r = g.createRadialGradient(x, y, 80, x, y, 1700); r.addColorStop(0, ray); r.addColorStop(1, ray + '00'); g.fillStyle = r; for (let i = 0; i < 15; i++) { const b = i / 15 * 6.283 + 0.12, w = 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * 2200, y + Math.sin(b - w) * 2200); g.lineTo(x + Math.cos(b + w) * 2200, y + Math.sin(b + w) * 2200); g.fill(); } g.restore(); }
function cut(fn, { edge = 11, edgeCol = '#fffbe6', shadow = 30 } = {}) { const [c, q] = mk(); fn(q); if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); const [e, ez] = mk(); for (let i = 0; i < 32; i++) ez.drawImage(m, Math.cos(i / 32 * 6.283) * edge, Math.sin(i / 32 * 6.283) * edge); g.save(); g.shadowColor = 'rgba(20,0,20,0.65)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = -0.03, stroke = 0.17 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#1a0a14'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f1efdf'], FIRE = [[0, '#fff08a'], [0.14, '#ffb42a'], [0.36, '#e2461e'], [0.66, '#6e1240'], [1, '#1c0a30']];
const V = {
  pull() { const X = 1362, Y = 606, k = 0.94, R = ringAt(X, Y, k), A = [820, 852]; bg(X, 520, FIRE, '#ffe07a', 0.3);
    cut((q) => minotaur(q, X, Y, k, { lx: -26, ly: 24 }), { edge: 12 });
    cut((q) => finn(q, 420, 800, 0.98), { edge: 11 });
    cut((q) => { fist(q, A[0] - 30, A[1] + 10, 1.0, -0.12); rope(q, [[A[0] - 130, A[1] + 70], [A[0], A[1]], [(A[0] + R[0]) / 2, (A[1] + R[1]) / 2 + 26], [R[0], R[1]]], 26); fingers(q, A[0] - 30, A[1] + 10, 1.0, -0.12); knot(q, R[0], R[1], 1.15); }, { edge: 7, shadow: 16 });
    words("DON'T", 54, 214, 224, WHT); words('PULL!!', 58, 420, 232, YEL); },
  home() { const X = 1378, Y = 636, k = 0.98, R = ringAt(X, Y, k); bg(X, 470, [[0, '#d8f0ff'], [0.16, '#6ab4ff'], [0.42, '#2a4ac0'], [0.72, '#2a1468'], [1, '#0e0628']], '#bfe0ff', 0.28);
    cut((q) => minotaur(q, X, Y, k, { lx: 0, ly: 16 }), { edge: 12 }); cut((q) => { rope(q, [[-60, 1030], [420, 1000], [R[0], R[1]]], 40); knot(q, R[0], R[1], 1.5); }, { edge: 7, shadow: 16 });
    words('IT PULLED', 48, 300, 176, WHT); words('BACK!!', 50, 548, 252, YEL); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
