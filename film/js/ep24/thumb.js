// YouTube thumbnails for LOST LEGENDS Ep. 024 IF HALDOR STOPS TALKING, WE DIE: hand-drawn poster portraits (poster.js), a pale sticker edge.
//   keep   KEEP TALKING!      the genie, burning, listens; Haldor talks for his life (main)
//   open   HE OPENED IT!      the jar says NEVER OPEN, the genie comes out, Finn sees it (Test & Compare)
// Render: THUMBPAGE=thumb24.html EP=24 node render/render.mjs thumb keep open
import { genie, jarP, lidP, smoke, sparks, finn, haldor, mk } from './poster.js';
const W = 1920, H = 1080, out = document.getElementById('out'), g = out.getContext('2d');
for (const [n, f] of [['Luckiest', 'luckiest'], ['Caveat', 'caveat700']]) { try { const q = new FontFace(n, `url(fonts/${f}.woff2)`); await q.load(); document.fonts.add(q); } catch (e) { console.log('font', n, String(e)); } }
function bg(x, y, stops, ray, a) { const q = g.createRadialGradient(x, y, 0, x, y, 1500); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; const r = g.createRadialGradient(x, y, 80, x, y, 1700); r.addColorStop(0, ray); r.addColorStop(1, ray + '00'); g.fillStyle = r; for (let i = 0; i < 15; i++) { const b = i / 15 * 6.283 + 0.12, w = 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * 2200, y + Math.sin(b - w) * 2200); g.lineTo(x + Math.cos(b + w) * 2200, y + Math.sin(b + w) * 2200); g.fill(); } g.restore(); }
function cut(fn, { edge = 11, edgeCol = '#fff8ea', shadow = 30 } = {}) { const [c, q] = mk(); fn(q); if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); const [e, ez] = mk(); for (let i = 0; i < 32; i++) ez.drawImage(m, Math.cos(i / 32 * 6.283) * edge, Math.sin(i / 32 * 6.283) * edge); g.save(); g.shadowColor = 'rgba(20,0,30,0.75)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = -0.03, stroke = 0.17 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#1a0b1c'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f1efdf'];
const V = {
  keep() { bg(620, 420, [[0, '#fff2a0'], [0.2, '#ffc23a'], [0.42, '#f0642a'], [0.72, '#8a2060'], [1, '#2c1250']], '#fff2b0', 0.4);
    cut((q) => genie(q, 590, 556, 0.87, { lx: 34, ly: 8 }), { edge: 13, shadow: 44 });
    cut((q) => { q.translate(236, -30); q.scale(0.91, 0.91); q.translate(60, -10); haldor(q, { ix: 1424, iy: 590, spark: '#ff8a2a' }); }, { edge: 13, shadow: 44 });
    words('KEEP', 40, 1030, 214, WHT, { rot: -0.02 }); words('TALKING!', 568, 1024, 232, YEL, { rot: -0.02 }); },
  open() { bg(880, 420, [[0, '#fff2a0'], [0.2, '#ffae3a'], [0.45, '#e04a50'], [0.75, '#5a1c78'], [1, '#1a0e44']], '#fff0b0', 0.36);
    cut((q) => jarP(q, 760, 836, 0.92), { edge: 13, shadow: 44 }); cut((q) => { smoke(q, [[760, 566], [742, 520], [776, 470], [960, 500], [1016, 420], [1006, 330]], 8, 104); genie(q, 1000, 268, 0.58, { lx: 38, ly: 30, body: 0 }); }, { edge: 12, shadow: 40 }); cut((q) => lidP(q, 270, 640, 0.8, -0.5), { edge: 11 });
    cut((q) => { q.translate(1920, 0); q.scale(-1, 1); finn(q, 356, 656, 1.08); }, { edge: 13, shadow: 44 }); cut((q) => sparks(q, [[470, 500, 0.7], [1120, 620, 0.6], [372, 800, 0.5]]), { edge: 5 });
    words('HE OPENED', 44, 172, 150, WHT); words('IT!', 48, 400, 246, YEL); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
