// Minimal captions: hook line, live domino counter (number, height, mass),
// slow-motion tag, and the closing question.
import { clamp, easeOutBack, smooth } from './util.js';

const W = 1080, H = 1920;
const FONT = '"InterX", sans-serif', MONO = '"JBMono", monospace';
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pill(g, text, cx, cy, font, bg, fg, alpha = 1, padX = 24, h = 60, scale = 1) {
  if (alpha <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(scale, scale); g.font = font;
  const w = g.measureText(text).width + padX * 2;
  g.fillStyle = bg; roundRect(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); g.restore();
}
function bigText(g, text, cx, cy, size, fill, { bg = null, scale = 1, alpha = 1 } = {}) {
  if (alpha <= 0.001 || scale <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(scale, scale);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width, maxW = W - 110 - (bg ? 60 : 0);
  if (w > maxW) g.scale(maxW / w, maxW / w);
  if (bg) { g.fillStyle = bg; roundRect(g, -w / 2 - 28, -size * 0.6, w + 56, size * 1.18, 22); g.fill(); }
  else { g.lineJoin = 'round'; g.lineWidth = size * 0.14; g.strokeStyle = 'rgba(10,12,16,0.92)'; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 2); g.restore();
}
const fmtH = (h) => (h < 1 ? `${Math.round(h * 100)} cm` : `${h.toFixed(1)} m`);
const fmtM = (m) => (m < 1 ? `${Math.round(m * 1000)} g` : m < 1000 ? `${m < 10 ? m.toFixed(1) : Math.round(m)} kg` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} TONNES`);

export function drawHud(g, st) {
  const { t, sh, doms, active, rate, flash } = st;
  const age = t - sh.v0;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.32, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);

  const two = (a, b, accent, t0, y0 = 170) => {
    bigText(g, a, W / 2, y0, 100, '#ffffff', { scale: easeOutBack((age - t0) / 0.28), alpha: age > t0 ? 1 : 0 });
    bigText(g, b, W / 2, y0 + 122, 100, '#121620', { bg: accent, scale: easeOutBack((age - t0 - 0.12) / 0.28), alpha: age > t0 + 0.12 ? 1 : 0 });
  };
  if (sh.hook) { two('EACH DOMINO IS', '1.5× BIGGER', '#ffd21f', 0.0); }
  else if (sh.end) {
    two('HOW MANY DOMINOES', 'TO TOPPLE A SKYSCRAPER?', '#ff4a5a', 0.15);
    const d = doms[doms.length - 1];
    pill(g, `#14 · ${fmtH(d.h)} · ${fmtM(d.mass)}`, W / 2, 1480, `800 40px ${MONO}`, 'rgba(14,17,23,0.85)', '#ffffff', 1, 28, 74);
  } else {
    // live counter
    const k = Math.min(doms.length - 1, Math.floor(active + 1e-6));
    const d = doms[k];
    const startA = smooth(age / 0.25);
    bigText(g, `#${k + 1}`, W / 2, 175, 150, '#ffffff', { alpha: startA });
    pill(g, `${fmtH(d.h)} · ${fmtM(d.mass)}`, W / 2, 300, `800 40px ${MONO}`, 'rgba(14,17,23,0.85)', '#ffffff', startA, 28, 72);
    if (age < 2.4) pill(g, 'IT STARTS WITH 5 CM', W / 2, 410, `900 44px ${FONT}`, '#ffd21f', '#121620', smooth(age / 0.2) * (1 - smooth((age - 2.0) / 0.4)), 30, 84);
    if (rate < 0.9) pill(g, '● SLOW MOTION', 150, 1700, `800 26px ${MONO}`, 'rgba(14,17,23,0.7)', '#ffffff', smooth((0.9 - rate) / 0.15), 20, 50);
  }
  if (flash > 0.003) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, W, H); }
}
