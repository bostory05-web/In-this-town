// YouTube thumbnails for LOST LEGENDS Ep. 022 THE FLYING DUTCHMAN: hand-drawn poster portraits (poster.js), a pale sticker edge.
//   take   DON'T TAKE IT!   the dead captain holds out a letter, and it is addressed to YOU (main)
//   took   HE TOOK IT...    Finn, half ghost already, the sun about to come up (Test & Compare)
// Render: THUMBPAGE=thumb22.html EP=22 node render/render.mjs thumb take took
import { dutchman, letter, seal, bonesBack, bonesFront, finnGhost, mk } from './poster.js';
import { oval, lin } from '../ep19/poster.js';
const W = 1920, H = 1080, out = document.getElementById('out'), g = out.getContext('2d');
for (const [n, f] of [['Luckiest', 'luckiest'], ['Pirata', 'pirata'], ['Fell', 'fell-sc']]) { try { const q = new FontFace(n, `url(fonts/${f}.woff2)`); await q.load(); document.fonts.add(q); } catch (e) { console.log('font', n, String(e)); } }
function bg(x, y, stops, ray, a) { const q = g.createRadialGradient(x, y, 0, x, y, 1500); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; const r = g.createRadialGradient(x, y, 80, x, y, 1700); r.addColorStop(0, ray); r.addColorStop(1, ray + '00'); g.fillStyle = r; for (let i = 0; i < 15; i++) { const b = i / 15 * 6.283 + 0.12, w = 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * 2200, y + Math.sin(b - w) * 2200); g.lineTo(x + Math.cos(b + w) * 2200, y + Math.sin(b + w) * 2200); g.fill(); } g.restore(); }
function cut(fn, { edge = 11, edgeCol = '#f2fff4', shadow = 30 } = {}) { const [c, q] = mk(); fn(q); if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); const [e, ez] = mk(); for (let i = 0; i < 32; i++) ez.drawImage(m, Math.cos(i / 32 * 6.283) * edge, Math.sin(i / 32 * 6.283) * edge); g.save(); g.shadowColor = 'rgba(0,10,30,0.7)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = -0.03, stroke = 0.17 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#0b1220'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f1efdf'];
const moon = (x, y, r, c = ['#fffbe0', '#ffe9a8']) => { g.save(); g.shadowColor = c[1]; g.shadowBlur = 120; g.fillStyle = lin(g, x, y - r, x, y + r, [0, c[0]], [1, c[1]]); g.fill(oval(x, y, r, r)); g.restore(); g.fillStyle = 'rgba(200,160,90,0.25)'; for (const [a, b, q] of [[-0.5, -0.4, 0.16], [0.4, -0.55, 0.12], [-0.62, 0.24, 0.12], [0.6, 0.1, 0.17]]) g.fill(oval(x + a * r, y + b * r, q * r, q * r * 0.9)); };
const V = {
  take() { const X = 1376, Y = 588, k = 0.96; bg(X, 420, [[0, '#b8ffe0'], [0.2, '#2fb8a0'], [0.45, '#125a78'], [0.72, '#161c5c'], [1, '#0a0828']], '#c8ffe8', 0.26); moon(X, 400, 560);
    cut((q) => dutchman(q, X, Y, k, { lx: -20, ly: 14 }), { edge: 12 });
    cut((q) => { bonesBack(q, 1010, 770, 1.05, 0.1); letter(q, 560, 800, 1.02, -0.09, 'YOU'); bonesFront(q, 1010, 740, 1.05, 0.05); }, { edge: 11, shadow: 40 });
    words("DON'T", 54, 208, 214, WHT); words('TAKE IT!', 56, 424, 222, YEL); },
  took() { const X = 1290, Y = 520, k = 1.62; bg(X, 900, [[0, '#fff0a0'], [0.16, '#ffb040'], [0.4, '#d8486a'], [0.7, '#4a2080'], [1, '#120a38']], '#ffe6a0', 0.3);
    cut((q) => finnGhost(q, X, Y, k, (y) => 4 + 24 * Math.sin(y / 40) + 9 * Math.sin(y / 17 + 1)), { edge: 12 });
    cut((q) => { letter(q, 500, 850, 0.92, -0.1, 'FINN'); bonesFront(q, 920, 800, 1.0, 0.08); }, { edge: 11, shadow: 40 });
    words('HE', 54, 236, 236, WHT); words('TOOK IT!', 56, 470, 216, YEL); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
