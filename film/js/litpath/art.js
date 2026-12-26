// Channel art of "The Lit Path" (motivation): YOU walk up steps that light up one at a time. Rendered with
// THUMBPAGE=litpath.html node render/render.mjs thumb profile banner safe   (safe = the banner with the phone-safe area drawn on it)
import * as D from '../eptrade/draw.js';
const { C, text, spot, man, width } = D;
await Promise.all(['800 40px Inter', '600 40px Inter', 'italic 400 40px Serif'].map((f) => document.fonts.load(f)));
const GOLD = '#ffcf4d';
let g;
/** one step: lit (gold, glowing) or still dark; k = brightness of a lit one */
function step(x, y, w, h, k) {
  g.save(); if (k > 0) { g.shadowColor = `rgba(255,190,60,${0.9 * k})`; g.shadowBlur = h * 2.6; } g.beginPath(); g.roundRect(x - w / 2, y, w, h, h * 0.28); g.fillStyle = k > 0 ? `rgba(238,164,34,${0.25 + 0.75 * k})` : '#1b1b1b'; g.fill(); g.shadowBlur = 0; g.strokeStyle = k > 0 ? `rgba(255,220,130,${k})` : '#3d3d3d'; g.lineWidth = Math.max(2, h * 0.08); g.stroke(); g.restore();
}
const lamp = (x, y, s, a) => { g.save(); g.translate(x, 0); g.scale(s, s); spot(0, a, y / s, 1.15); g.restore(); };
const PAGES = {
  profile: [800, 800, () => { // reads at 48 px: one figure, one lamp, three gold steps
    g.save(); lamp(400, 580, 1.75, 0.95); g.restore();
    step(262, 676, 150, 50, 0.6); step(400, 580, 250, 64, 1); step(640, 474, 190, 58, 0.95);
    man(400, 578, 1.62, { v: 252, rot: 0.03, R: [104, -124], L: [-66, -50] });
  }],
  banner: [2560, 1440, () => { banner(); }],
  safe: [2560, 1440, () => { banner(); g.strokeStyle = '#0ff'; g.lineWidth = 4; g.strokeRect(507, 508.5, 1546, 423); g.strokeRect(0, 508.5, 2560, 423); }],
};
function banner() {
  const px = 1660, base = 868, W = 176, rise = 37; // the path runs flat under the name, then climbs
  const X = (i) => px + i * (W + 26), Y = (i) => (i <= 0 ? base : base - i * rise * 1.9);
  lamp(px, base, 1.5, 0.95);
  for (let i = -9; i <= 5; i++) step(X(i), Y(i), W, 40, i < 0 ? Math.max(0.16, 0.62 + i * 0.075) : i === 0 ? 1 : i === 1 ? 0.95 : 0);
  man(px, base - 2, 1.12, { v: 252, rot: 0.03, R: [108, -128], L: [-66, -50] });
  text('THE LIT PATH', 528, 712, 142, C.white, { align: 'left', sp: -2 });
  text('You only need to see the next step.', 536, 798, 71, GOLD, { serif: 1, align: 'left' });
}
window.THUMB = { ready: true, variants: ['profile', 'banner', 'safe'], render(n) {
  const [w, h, f] = PAGES[n], c = document.createElement('canvas'); c.width = w; c.height = h; g = c.getContext('2d'); D.use(g); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); f();
  const s = document.createElement('canvas'); s.width = w >> 2; s.height = h >> 2; const q = s.getContext('2d'); q.filter = `blur(${w / 260}px)`; q.drawImage(c, 0, 0, s.width, s.height); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28; g.drawImage(s, 0, 0, w, h);
  return c.toDataURL('image/png');
} };
