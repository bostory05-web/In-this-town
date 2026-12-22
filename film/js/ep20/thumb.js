// YouTube thumbnails for LOST LEGENDS Ep. 020 MEDUSA: hand-drawn poster portraits (poster.js), a pale sticker edge, few words.
//   look  DON'T LOOK!   Haldor, half stone, one eye still alive, snakes rising at him (main)
//   late  TOO LATE!     Medusa stares straight at you (Test & Compare)
// Render: THUMBPAGE=thumb20.html EP=20 node render/render.mjs thumb look late
import { haldorStone, shards, snake, medusa, mk } from './poster.js';
const W = 1920, H = 1080, out = document.getElementById('out'), g = out.getContext('2d');
{ const f = new FontFace('Luckiest', 'url(fonts/luckiest.woff2)'); await f.load(); document.fonts.add(f); }
function bg(x, y, stops, ray, a) { const q = g.createRadialGradient(x, y, 0, x, y, 1500); stops.forEach(([k, c]) => q.addColorStop(k, c)); g.fillStyle = q; g.fillRect(0, 0, W, H); g.save(); g.globalAlpha = a; const r = g.createRadialGradient(x, y, 80, x, y, 1700); r.addColorStop(0, ray); r.addColorStop(1, ray + '00'); g.fillStyle = r; for (let i = 0; i < 15; i++) { const b = i / 15 * 6.283 + 0.12, w = 0.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * 2200, y + Math.sin(b - w) * 2200); g.lineTo(x + Math.cos(b + w) * 2200, y + Math.sin(b + w) * 2200); g.fill(); } g.restore(); }
function cut(fn, { edge = 11, edgeCol = '#fffbe6', shadow = 30 } = {}) { const [c, q] = mk(); fn(q); if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); const [e, ez] = mk(); for (let i = 0; i < 32; i++) ez.drawImage(m, Math.cos(i / 32 * 6.283) * edge, Math.sin(i / 32 * 6.283) * edge); g.save(); g.shadowColor = 'rgba(0,20,24,0.6)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = -0.03, stroke = 0.17 } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#0c1a1c'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f1efdf'];
const V = {
  look() { bg(760, 760, [[0, '#f4ff9a'], [0.14, '#a8ec3e'], [0.4, '#179a5e'], [0.75, '#0a4f58'], [1, '#07263c']], '#eaff8a', 0.35);
    cut(haldorStone, { edge: 12 }); cut(shards, { edge: 5, shadow: 10 });
    cut((q) => { snake(q, [[60, 1200], [40, 960], [190, 800], [330, 830], [470, 760]], 62, { side: 1, open: 0, lw: 10 }); snake(q, [[960, 1240], [930, 1060], [806, 940], [684, 820], [712, 684], [880, 636]], 72, { side: 1, open: 1, lw: 11 }); snake(q, [[330, 1220], [370, 1090], [480, 1020], [560, 1012]], 50, { side: 1, open: 0, lw: 9 }); }, { edge: 10 });
    words("DON'T", 60, 262, 270, WHT); words('LOOK!', 66, 536, 290, YEL); },
  late() { bg(1330, 580, [[0, '#ffe95a'], [0.16, '#ff9a1e'], [0.38, '#c2285a'], [0.7, '#4a1468'], [1, '#160a38']], '#ffd84a', 0.35);
    cut((q) => medusa(q, 1352, 610), { edge: 12 }); words('TOO', 58, 400, 310, WHT); words('LATE!', 60, 690, 300, YEL); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
