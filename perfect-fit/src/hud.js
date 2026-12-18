// Minimal captions: hook question, progress dots in each shape's colour, slow-mo
// tag on the final fit, closing question.
import { clamp, easeOutBack, smooth } from './util.js';

const W = 1080, H = 1920;
const FONT = '"InterX", sans-serif', MONO = '"JBMono", monospace';
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bigText(g, text, cx, cy, size, fill, { bg = null, scale = 1, alpha = 1 } = {}) {
  if (alpha <= 0.001 || scale <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(scale, scale);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, maxW = W - 110 - (bg ? 60 : 0);
  if (w > maxW) g.scale(maxW / w, maxW / w);
  if (bg) { g.fillStyle = bg; roundRect(g, -w / 2 - 28, -size * 0.6, w + 56, size * 1.18, 22); g.fill(); }
  else { g.lineJoin = 'round'; g.lineWidth = size * 0.14; g.strokeStyle = 'rgba(40,32,28,0.9)'; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 2); g.restore();
}
function pill(g, text, cx, cy, font, bg, fg, alpha = 1, padX = 20, h = 52) {
  if (alpha <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.font = font; const w = g.measureText(text).width + padX * 2;
  g.fillStyle = bg; roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, cx, cy + 2); g.restore();
}

export function drawHud(g, st) {
  const { t, sh, colors, passed, rate, flash } = st;
  const age = t - sh.v0;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.32, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,40,30,0.18)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const two = (a, b, accent, t0) => {
    bigText(g, a, W / 2, 175, 110, '#ffffff', { scale: easeOutBack((age - t0) / 0.28), alpha: age > t0 ? 1 : 0 });
    bigText(g, b, W / 2, 305, 110, '#2a211c', { bg: accent, scale: easeOutBack((age - t0 - 0.12) / 0.28), alpha: age > t0 + 0.12 ? 1 : 0 });
  };
  if (sh.hook) two('WILL IT', 'FIT?', '#ffd43b', 0.0);
  else if (sh.end) two('PERFECT FIT.', 'MOST SATISFYING?', '#9775fa', 0.1);
  else {
    // progress dots: one per shape, filled once it has passed through
    const n = colors.length, gap = 74, x0 = W / 2 - ((n - 1) * gap) / 2, y = 250;
    colors.forEach((c, i) => {
      const p = passed[i];
      g.save(); g.beginPath(); g.arc(x0 + i * gap, y, 22, 0, Math.PI * 2);
      g.lineWidth = 6; g.strokeStyle = c; g.stroke();
      if (p > 0) { g.globalAlpha = 1; g.beginPath(); g.arc(x0 + i * gap, y, 22 * Math.min(1, easeOutBack(p)), 0, Math.PI * 2); g.fillStyle = c; g.fill(); }
      g.restore();
    });
    if (sh.slow && rate < 0.4) pill(g, '● SLOW MOTION', 160, 1700, `800 26px ${MONO}`, 'rgba(40,32,28,0.7)', '#ffffff', smooth((0.45 - rate) / 0.1), 20, 50);
  }
  if (flash > 0.003) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); }
}
