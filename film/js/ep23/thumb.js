// YouTube thumbnails for LOST LEGENDS Ep. 023 WE GOT A LETTER FROM ATLANTIS: hand-drawn poster portraits (poster.js), a pale sticker edge.
//   fine   THIS IS FINE!     the king of Atlantis grins while the whole ocean falls on his city (main)
//   mine   I DIDN'T WRITE IT!  Finn with the letter in his own handwriting, the hole in the sea behind him (Test & Compare)
// Render: THUMBPAGE=thumb23.html EP=23 node render/render.mjs thumb fine mine
import { king, fish, wave, water, drops, city, note, finn, mk } from './poster.js';
import { oval, lin, shape, path, brush } from '../ep19/poster.js';
import { fingers } from '../ep21/poster.js';
const W = 1920, H = 1080, out = document.getElementById('out'), g = out.getContext('2d');
for (const [n, f] of [['Luckiest', 'luckiest'], ['Caveat', 'caveat700']]) { try { const q = new FontFace(n, `url(fonts/${f}.woff2)`); await q.load(); document.fonts.add(q); } catch (e) { console.log('font', n, String(e)); } }
function bg(x, y, stops, ray, a) { const q = g.createRadialGradient(x, y, 0, x, y, 1500); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; const r = g.createRadialGradient(x, y, 80, x, y, 1700); r.addColorStop(0, ray); r.addColorStop(1, ray + '00'); g.fillStyle = r; for (let i = 0; i < 15; i++) { const b = i / 15 * 6.283 + 0.12, w = 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * 2200, y + Math.sin(b - w) * 2200); g.lineTo(x + Math.cos(b + w) * 2200, y + Math.sin(b + w) * 2200); g.fill(); } g.restore(); }
function cut(fn, { edge = 11, edgeCol = '#f2fff4', shadow = 30 } = {}) { const [c, q] = mk(); fn(q); if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); const [e, ez] = mk(); for (let i = 0; i < 32; i++) ez.drawImage(m, Math.cos(i / 32 * 6.283) * edge, Math.sin(i / 32 * 6.283) * edge); g.save(); g.shadowColor = 'rgba(0,10,30,0.7)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = -0.03, stroke = 0.17 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#0b1220'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f1efdf'];
void oval; void lin;
const V = {
  fine() { bg(620, 520, [[0, '#fff6b0'], [0.22, '#ffd04a'], [0.5, '#ff9a4a'], [0.8, '#e8506a'], [1, '#7a2a80']], '#fff8d0', 0.42);
    cut((q) => city(q, 470, 900, 1.02), { edge: 9 }); cut((q) => wave(q), { edge: 11, shadow: 40 });
    cut((q) => king(q, 1330, 598, 1.06, { lx: -16, ly: 12 }), { edge: 13, shadow: 40 }); cut((q) => { drops(q, [[966, 450, 1.0, 0.5], [930, 600, 0.7, 0.9], [1730, 420, 0.9, -0.6], [1776, 570, 0.65, -0.9]]); }, { edge: 6 });
    cut((q) => { water(q, 948); fish(q, 760, 850, 0.95, 0.5); }, { edge: 9 });
    words('THIS IS', 54, 214, 190, WHT); words('FINE!', 50, 470, 268, YEL); },
  mine() { bg(1300, 380, [[0, '#d8fff4'], [0.18, '#5ce0e0'], [0.42, '#1a86c8'], [0.72, '#1a3a94'], [1, '#14144e']], '#e0fff8', 0.34);
    cut((q) => finn(q, 1300, 560, 1.52), { edge: 13, shadow: 40 });
    cut((q) => { shape(q, path([[800, 790], [900, 740], [980, 800], [1090, 960], [1110, 1120, 1], [830, 1120, 1], [820, 940]]), lin(q, 820, 760, 1080, 1080, [0, '#fff6e2'], [1, '#c8bcd8']), { lw: 13, ink: '#0b1220', inside: () => { brush(q, [[930, 860], [960, 960], [950, 1090]], 11, { col: 'rgba(90,70,120,0.6)' }); } }); }, { edge: 11 });
    cut((q) => { note(q, 480, 800, 0.96, -0.07, [['Come to', 164, -210], ['Atlantis.', 158, -40, 0.02], ['HURRY!', 172, 150, -0.03]]); }, { edge: 11, shadow: 40 }); cut((q) => fingers(q, 842, 812, 1.6, 1.45), { edge: 0 });
    words('I DIDN\u2019T', 46, 190, 176, WHT); words('WRITE IT!', 48, 372, 176, YEL); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
