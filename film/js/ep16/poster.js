// LOST LEGENDS Ep16 thumbnails in the POSTER style (Ep15): a bold two-tone ray burst, ONE huge face with a white sticker
// outline and a drop shadow, a comic speech bubble (1-2 words, the ?! in red), a fat red arrow at the thing to look at.
// Drawn flat in 2D from the film's own drawings (toon.js, ep16/draw.js), so it stays crisp. Three ideas for YouTube's
// Test & Compare: the mystery (the ghost ship in the lightning), the title (the compass that won't point north in the
// Triangle), the twist (the hundred-year-old logbook page that describes Finn).
//   EP=16 THUMBPAGE=poster16.html W=1920 H=1080 node render/render.mjs thumb [variants]   -> build/thumb/<v>.png
import { toon } from '../toon.js';
import { lanternHeld } from '../ep15/draw.js';
import { ship, dial, candleHeld } from './draw.js';

const W = 1920, H = 1080, TAU = Math.PI * 2;
for (const [n, u] of [['Luckiest', 'fonts/luckiest.woff2'], ['Bangers', 'fonts/bangers.woff2'], ['Anton', 'fonts/anton.woff2'], ['Caveat', 'fonts/caveat700.woff2'], ['FellSC', 'fonts/fell-sc.woff2']]) {
  try { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); } catch (e) { /* fall back */ }
}
const out = document.getElementById('out'), ctx = out.getContext('2d');
const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const layer = (f) => { const c = mk(), g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; f(g); return c; };

// ------------------------------------------------------------------ pieces
// the background: two-tone rays from one point (the subject's head), a soft glow there, darker corners
function burst(cx, cy, c1, c2, { n = 20, glow = 'rgba(255,255,255,0.65)', gr = 620, vig = 0.3 } = {}) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c2;
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU + 0.1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 3200, a0, a0 + TAU / n / 2); ctx.closePath(); ctx.fill(); }
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${vig})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// a full-frame layer with a thick outline round everything drawn on it (a sticker), then onto the picture with a shadow
function sticker(src, r = 16, col = '#fff') {
  const c = mk(), g = c.getContext('2d');
  for (const k of [1, 0.66, 0.33]) for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.drawImage(src, k * r * Math.cos(a), k * r * Math.sin(a)); }
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.drawImage(src, 0, 0); return c;
}
function put(img, { shadow = 0.45, blur = 40, dx = 14, dy = 20 } = {}) {
  ctx.save(); ctx.shadowColor = `rgba(0,0,0,${shadow})`; ctx.shadowBlur = blur; ctx.shadowOffsetX = dx; ctx.shadowOffsetY = dy; ctx.drawImage(img, 0, 0); ctx.restore();
}
// a toon drawn so its head centre lands at (hx, hy), r pixels a metre; returns the layer and where the head is
function toonAt(id, pose, hx, hy, r) {
  const t = toon(id, r); t.pose(pose);
  const L = t.look, dir = pose.dir || 1, hd = t.S.head, PAD = 0.04;
  const px = t.canvas.width / 2 + dir * hd[0] * r, py = t.canvas.height - PAD * r - hd[1] * r;
  const img = layer((g) => g.drawImage(t.canvas, hx - px, hy - py));
  return { img, R: L.headR * r };
}
// chunky cartoon words: a dark block shadow straight down, a thick dark edge, the fill
function word(s, x, y, { size = 200, fill = '#fff', edge = '#141010', ew = 0.17, depth = 0.07, rot = 0, font = 'Luckiest', align = 'center', grad } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * ew; ctx.strokeStyle = edge; ctx.fillStyle = edge;
  for (let i = Math.round(size * depth); i > 0; i -= 2) { ctx.strokeText(s, 0, i); ctx.fillText(s, 0, i); }
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.strokeText(s, 0, 0); ctx.restore();
  if (grad) { const m = ctx.measureText(s), g = ctx.createLinearGradient(0, -size * 0.4, 0, size * 0.4); g.addColorStop(0, grad[0]); g.addColorStop(1, grad[1]); ctx.fillStyle = g; } else ctx.fillStyle = fill;
  ctx.fillText(s, 0, 0);
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
// a comic speech bubble (an oval with a pointed tail to the speaker) with the words in it
function bubble(cx, cy, w, h, tip, text, { size = 150, fill = '#fff', ink = '#141010', col = '#141010', hi, rot = -0.04 } = {}) {
  ctx.save(); ctx.font = `${size}px "Luckiest"`; w = Math.max(w, ctx.measureText(text).width + size * 1.1); ctx.restore();  // the oval fits the words
  const ang = Math.atan2(tip[1] - cy, tip[0] - cx), sp = 0.24;
  const on = (a) => [cx + (w / 2) * 0.82 * Math.cos(a), cy + (h / 2) * 0.82 * Math.sin(a)];
  const tail = new Path2D(); tail.moveTo(...on(ang - sp)); tail.quadraticCurveTo((on(ang - sp)[0] + tip[0]) / 2, (on(ang - sp)[1] + tip[1]) / 2 - 10, ...tip); tail.lineTo(...on(ang + sp)); tail.closePath();
  const oval = new Path2D(); oval.ellipse(cx, cy, w / 2, h / 2, rot, 0, TAU);
  ctx.save(); ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 34; ctx.shadowOffsetX = 10; ctx.shadowOffsetY = 16;
  ctx.lineWidth = 16; ctx.strokeStyle = ink; ctx.stroke(tail); ctx.stroke(oval);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = fill; ctx.fill(tail); ctx.fill(oval);
  ctx.restore();
  // the words: dark, the last mark (?! or !!) in red
  ctx.save(); ctx.translate(cx, cy + size * 0.06); ctx.rotate(rot); ctx.font = `${size}px "Luckiest"`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const m = text.match(/^(.*?)([?!]+)$/), a = m ? m[1] : text, b = m ? m[2] : '';
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, x0 = -(wa + wb) / 2;
  ctx.fillStyle = col; ctx.fillText(a, x0, 0); ctx.fillStyle = hi || '#e8231c'; ctx.fillText(b, x0 + wa, 0);
  ctx.restore();
}
// a fat red arrow (white edge, soft shadow) along a curve from a to b, bending through c
function arrow(a, c, b, { w = 36, col = '#ff2a1f', edge = '#fff' } = {}) {
  const ang = Math.atan2(b[1] - c[1], b[0] - c[0]), hl = w * 2.7, base = [b[0] - Math.cos(ang) * hl * 0.7, b[1] - Math.sin(ang) * hl * 0.7];
  const head = () => { ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(b[0] - Math.cos(ang - 0.52) * hl, b[1] - Math.sin(ang - 0.52) * hl); ctx.lineTo(b[0] - Math.cos(ang + 0.52) * hl, b[1] - Math.sin(ang + 0.52) * hl); ctx.closePath(); };
  for (const [cl, e] of [[edge, 22], [col, 0]]) {
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    if (e) { ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; }
    ctx.beginPath(); ctx.moveTo(...a); ctx.quadraticCurveTo(...c, ...base); ctx.lineWidth = w + e; ctx.strokeStyle = cl; ctx.stroke();
    head(); ctx.fillStyle = cl; ctx.fill(); if (e) { ctx.lineWidth = e; ctx.strokeStyle = cl; ctx.stroke(); }
    ctx.restore();
  }
}
function glow(x, y, r, col, op = 'lighter') {
  ctx.save(); ctx.globalCompositeOperation = op; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}

// ------------------------------------------------------------------ extra pieces
// a lightning bolt: a jagged white line with a blue glow, branching once
function bolt(x0, y0, x1, y1, seed = 1, w = 14) {
  const r = (i) => { const s = Math.sin((i + seed * 31) * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const path = (ax, ay, bx, by, n, k0) => { const p = [[ax, ay]]; for (let i = 1; i < n; i++) { const u = i / n; p.push([ax + (bx - ax) * u + (r(k0 + i) - 0.5) * 110, ay + (by - ay) * u + (r(k0 + i + 40) - 0.5) * 30]); } p.push([bx, by]); return p; };
  const main = path(x0, y0, x1, y1, 12, 1), br = path(...main[5], main[5][0] + 260, main[5][1] + 300, 7, 90);
  for (const [lw, c] of [[w * 6, 'rgba(120,170,255,0.22)'], [w * 2.6, 'rgba(190,215,255,0.6)'], [w, '#ffffff']])
    for (const [p, s] of [[main, 1], [br, 0.6]]) { ctx.beginPath(); ctx.moveTo(...p[0]); for (const q of p.slice(1)) ctx.lineTo(...q); ctx.lineWidth = lw * s; ctx.strokeStyle = c; ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); }
}
// rain: thin light streaks, slanted
function rainStreaks(n = 260, a = 0.35) {
  ctx.save(); ctx.strokeStyle = `rgba(210,225,255,${a})`; ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) { const s = Math.sin(i * 91.7) * 43758.5; const u = s - Math.floor(s), v = (Math.sin(i * 47.3) * 9173.1) % 1; const x = u * W * 1.1, y = Math.abs(v) * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 18, y + 60); ctx.stroke(); }
  ctx.restore();
}
// fog lying on the water: soft white bands
function fogBands(y, a = 0.5) {
  const g = ctx.createLinearGradient(0, y - 220, 0, H); g.addColorStop(0, 'rgba(200,215,225,0)'); g.addColorStop(0.45, `rgba(200,215,225,${a})`); g.addColorStop(1, `rgba(220,230,236,${a * 1.2})`);
  ctx.fillStyle = g; ctx.fillRect(0, y - 220, W, H - y + 220);
}

// ------------------------------------------------------------------ the three pictures
const yell = { brows: 'worried', wide: 1, mouth: 1, shout: true, sweat: 1 };
const gasp = { brows: 'worried', wide: 1, mouth: 1, round: 1, sweat: 1 };
const V = {};

// 1. THE GHOST SHIP (the mystery): a grey ship with torn sails coming out of the fog in a lightning flash; Haldor
// huge, lit by his lantern, screaming: "GHOST SHIP?!"
V.ghost = (words = 'GHOST SHIP?!') => {
  const cx = 1330, cy = 420;
  burst(cx, cy, '#061626', '#0b2438', { n: 22, glow: 'rgba(150,200,255,0.55)', gr: 720, vig: 0.6 });
  bolt(1640, -20, 1520, 560, 3, 13); bolt(980, -20, 1080, 330, 7, 8);
  const gs = layer((g) => { g.translate(1350, 640); g.rotate(-0.08); ship(g, 0, 250, 24, { dir: -1, torn: true, masts: 3, hull: '#1c2226', band: '#4a565e', sail: '#9fb0b8', flag: '#0c0c10' }); });
  put(sticker(gs, 8, 'rgba(200,225,255,0.9)'), { shadow: 0.5, blur: 50 });   // the lightning's cold rim round her
  glow(1330, 700, 520, 'rgba(150,200,255,0.18)');
  fogBands(1010, 0.42);
  rainStreaks(220, 0.25);
  const hl = toonAt('bosun', { brows: 'shock', wide: 1, mouth: 1, round: 0.7, sweat: 1, look: 0.55, eyeY: 0.15, armL: [-2.5, 0.4], armR: { reach: [0.62, 0.95], hold: lanternHeld(1) }, mute: true }, 400, 620, 860);
  glow(430, 660, 560, 'rgba(255,150,40,0.45)');
  put(sticker(hl.img, 15));
  glow(948, 1000, 200, 'rgba(255,220,120,0.65)');
  if (words) bubble(470, 160, 640, 250, [440, 300], words, { size: 140 });
  arrow([1060, 960], [1010, 760], [1140, 600]);
};
// 2. THE COMPASS (the title): a huge compass, its needle spinning, the red Triangle drawn over the sea behind it;
// Captain Crane gasping: "NO NORTH?!"
V.compass = (words = 'NO NORTH?!') => {
  const cx = 1290, cy = 560;
  burst(cx, cy, '#ff8a00', '#ffb020', { n: 20, glow: 'rgba(255,245,210,0.8)', gr: 700, vig: 0.35 });
  // the Triangle: a fat red outline behind the compass
  ctx.save(); ctx.beginPath(); ctx.moveTo(cx - 520, cy + 420); ctx.lineTo(cx + 40, cy - 520); ctx.lineTo(cx + 600, cy + 420); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 46; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 30; ctx.strokeStyle = '#e8231c'; ctx.stroke(); ctx.restore();
  const R = 330, cp = layer((g) => { g.lineJoin = g.lineCap = 'round'; dial(g, cx, cy, R, 2.3, { label: true });
    // motion arcs: the needle is spinning
    g.save(); g.translate(cx, cy); g.lineCap = 'round'; for (const [a0, a1, rr, al] of [[1.2, 2.1, 0.72, 0.5], [4.4, 5.3, 0.72, 0.5], [1.5, 2.15, 0.55, 0.35], [4.7, 5.35, 0.55, 0.35]]) { g.beginPath(); g.arc(0, 0, R * rr, a0 - Math.PI / 2, a1 - Math.PI / 2); g.lineWidth = 12; g.strokeStyle = `rgba(200,40,28,${al})`; g.stroke(); } g.restore(); });
  put(sticker(cp, 18));
  const cr = toonAt('captain', { ...gasp, look: 0.5, eyeY: -0.1, armL: [-2.45, 0.35], armR: [2.45, -0.35], mute: true }, 400, 640, 860);
  put(sticker(cr.img, 16));
  if (words) bubble(470, 160, 620, 250, [430, 300], words, { size: 150 });
  arrow([1780, 980], [1800, 760], [cx + 150, cy + 120]);
};
// 3. THE PAGE (the twist): the hundred-year-old logbook page that describes Finn, the line circled; Finn huge,
// shocked, holding the candle: "THAT'S ME?!"
V.page = (words = "THAT'S ME?!") => {
  const cx = 1300, cy = 540;
  burst(cx, cy, '#0d6e8a', '#1690ae', { n: 20, glow: 'rgba(255,240,200,0.6)', gr: 700, vig: 0.45 });
  const pg = layer((g) => { g.save(); g.translate(cx, cy); g.rotate(0.05);
    const w = 900, h = 880; g.fillStyle = '#efe2c0'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 18); g.fill(); g.lineWidth = 10; g.strokeStyle = '#141010'; g.stroke();
    g.fillStyle = 'rgba(120,80,40,0.10)'; g.beginPath(); g.arc(250, 300, 120, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2414'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '64px "Caveat"'; g.fillText('the 13th of June, 1721', -340, -340);
    g.font = '60px "Caveat"';
    const L = ['Fog. Compass gone mad.', 'Tonight a pirate ship', 'passed us in the dark.', 'A big man with a lantern,', 'screaming. And a boy with', 'orange hair, holding a book.'];
    L.forEach((s, i) => g.fillText(s, -380, -210 + i * 92));
    // the date and the boy circled in red
    g.lineWidth = 9; g.strokeStyle = '#e8231c'; g.beginPath(); g.ellipse(-60, -342, 330, 58, -0.02, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(-90, 250, 330, 62, 0.01, 0, Math.PI * 2); g.stroke();
    g.restore(); });
  put(sticker(pg, 14));
  const fi = toonAt('finn', { ...gasp, sweat: 0, look: 0.55, eyeY: 0.05, armL: [-2.45, 0.35], armR: { reach: [0.55, 0.95], hold: candleHeld(1) }, mute: true }, 380, 640, 900);
  glow(420, 700, 520, 'rgba(255,170,60,0.4)');
  put(sticker(fi.img, 15));
  if (words) bubble(470, 150, 620, 240, [430, 290], words, { size: 140 });
  arrow([1820, 1020], [1880, 860], [1560, 800]);
};

const VARIANTS = {
  ghost: () => V.ghost(), ghost_lost: () => V.ghost('WE\'RE LOST?!'),
  compass: () => V.compass(), compass_tri: () => V.compass('THE TRIANGLE?!'),
  page: () => V.page(), page_1721: () => V.page('1721?!'),
};
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
