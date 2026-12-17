// LOST LEGENDS Ep15 thumbnails in the new POSTER style (the viewer, Dec 2026: "I want another style of thumbnail,
// these aren't giving me anything"). Not the old formula (yellow block words top left over a 3D deck with small
// characters): a flat bright burst background, ONE huge face with a thick white sticker outline and a drop shadow, a
// second character reacting, a comic speech bubble in a chunky round cartoon font, and a red arrow at the thing to
// look at. Everything is drawn flat in 2D from the film's own drawings (toon.js, cat.js), so it stays crisp.
//   EP=15 THUMBPAGE=poster15.html W=1920 H=1080 node render/render.mjs thumb [variants]   -> build/thumb/<v>.png
import { toon } from '../toon.js';
import { cat, hatNest } from './cat.js';
import { lanternHeld } from './draw.js';

const W = 1920, H = 1080, TAU = Math.PI * 2;
for (const [n, u] of [['Luckiest', 'fonts/luckiest.woff2'], ['Bangers', 'fonts/bangers.woff2'], ['Anton', 'fonts/anton.woff2']]) {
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
// the cat (sitting) drawn so its head centre lands at (hx, hy), PX pixels a metre (head centre is 0.36 m up)
const catAt = (o, hx, hy, PX) => layer((g) => { g.setTransform(PX, 0, 0, -PX, hx, hy + 0.3595 * PX); cat(g, { pose: 'sit', ...o }); });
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

// ------------------------------------------------------------------ the three pictures
const scared = { brows: 'worried', wide: 1, mouth: 1, round: 1, sweat: 1 };   // Crane: a gasp (an O, brows up in the middle)
const yell = { brows: 'worried', wide: 1, mouth: 1, shout: true, sweat: 1 };  // Haldor: a scared yell
const armsUp = { armL: [-2.45, 0.35], armR: [2.45, -0.35] };  // thrown up in shock, clear of the face
const V = {};

// 1. THE BOSS (the title): the calico huge in Captain Crane's tricorne, smug, looking at you; Crane hatless,
// hands on his head: "MY SHIP?!"
V.boss = (words = 'MY SHIP?!') => {
  const cx = 1270, cy = 670;
  burst(cx, cy - 120, '#ffb30f', '#ffcf2e', { glow: 'rgba(255,250,220,0.85)', gr: 640 });
  const crane = toonAt('captain', { hatOff: true, ...scared, ...armsUp, look: 0.45, eyeY: 0.1, mute: true }, 420, 650, 860);
  put(sticker(crane.img, 16));
  put(sticker(catAt({ hat: true, hatTilt: -0.16, lid: 0.38, smile: 0.9, pupil: 0.55, tail: 'wrap', look: -0.15 }, cx, cy, 2550), 18));
  if (words) bubble(440, 165, 700, 260, [450, 300], words, { size: 150 });
};
// a pun instead of the bubble: MEOWTINY! (a cat mutiny) across the top
V.bossPun = () => {
  V.boss(null);
  word('MEOWTINY!', 520, 150, { size: 190, fill: '#fff', rot: -0.06, grad: ['#ffffff', '#ffe27a'] });
};
// 2. THE EYES (the mystery, the cold open): two huge glowing green eyes in the dark food store; Haldor with the
// lantern, terrified: "GHOST?!"
V.eyes = (words = 'GHOST?!') => {
  const cx = 1270, cy = 470, PX = 3700;
  burst(cx, cy, '#120a2e', '#1b1142', { glow: 'rgba(110,70,200,0.55)', gr: 760, vig: 0.55 });
  const k = catAt({ dark: 1, glow: 1, pupil: 0.9, ears: 0.2, tail: 'puff' }, cx, cy, PX);
  put(k, { shadow: 0.0 });
  for (const s of [-1, 1]) glow(cx + s * 0.036 * PX, cy - 0.009 * PX, 300, 'rgba(150,255,80,0.55)');
  const hl = toonAt('bosun', { ...yell, look: 0.55, eyeY: 0.15, armL: [-2.5, 0.4], armR: { reach: [0.62, 0.95], hold: lanternHeld(1) }, mute: true }, 400, 620, 860);
  glow(430, 660, 560, 'rgba(255,150,40,0.45)');   // the lantern's warm light on Haldor
  put(sticker(hl.img, 15));
  glow(948, 1000, 200, 'rgba(255,220,120,0.65)');  // the lantern itself
  if (words) bubble(440, 160, 640, 250, [440, 300], words, { size: 155 });
  arrow([1700, 930], [1760, 700], [1520, 540]);
};
// 3. THE KITTENS (the twist): Captain Crane's tricorne full of kittens, all looking at you; Crane: "MY HAT?!"
V.kits = (words = 'MY HAT?!') => {
  burst(900, 640, '#19aee8', '#45c6f2', { glow: 'rgba(255,255,255,0.7)', gr: 700 });
  const crane = toonAt('captain', { hatOff: true, ...scared, ...armsUp, look: -0.5, eyeY: -0.25, mute: true }, 1530, 540, 820);
  put(sticker(crane.img, 16));
  const PX = 1600, nest = layer((g) => { g.setTransform(PX, 0, 0, -PX, 700, 1075); hatNest(g, { t: 0.4, lid: 0.35, open: [1, 1, 1, 1, 1] }); });
  put(sticker(nest, 18));
  if (words) bubble(1380, 140, 640, 240, [1470, 270], words, { size: 140 });
  arrow([250, 260], [230, 560], [420, 720]);
};

const VARIANTS = {
  boss: () => V.boss(), boss_pun: () => V.bossPun(), boss_now: () => V.boss('MY SHIP?!'),
  eyes: () => V.eyes(), eyes_what: () => V.eyes('WHAT IS IT?!'),
  kits: () => V.kits(), kits_five: () => V.kits('5 KITTENS?!'),
};
window.THUMB = { variants: Object.keys(VARIANTS), render(n) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); VARIANTS[n](); return out.toDataURL('image/png'); }, ready: true };
