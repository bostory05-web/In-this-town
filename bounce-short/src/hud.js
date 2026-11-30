// 2D overlay: hook title, size multiplier counter, final question, vignette, flashes.
import { clamp, easeOutBack, smooth } from './util.js';
import { LEVEL_COLORS } from './fx.js';
import { R0 } from './sim.js';

const W = 1080, H = 1920;
const FONT = '"InterX", sans-serif', MONO = '"JBMono", monospace';

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function pill(g, text, cx, cy, font, bg, fg, alpha = 1, padX = 30, h = 70) {
  g.save(); g.globalAlpha = alpha; g.font = font;
  const w = g.measureText(text).width + padX * 2;
  g.shadowColor = 'rgba(0,0,0,0.3)'; g.shadowBlur = 20; g.shadowOffsetY = 5;
  g.fillStyle = bg; roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cx, cy + 2); g.restore();
}
function bigText(g, text, cx, cy, size, fill, { bg = null, scale = 1, alpha = 1, stroke = true } = {}) {
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(scale, scale);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let w = g.measureText(text).width;
  const maxW = W - 110 - (bg ? 60 : 0);
  if (w > maxW) { g.scale(maxW / w, maxW / w); w = maxW; }
  if (bg) { g.fillStyle = bg; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 30; roundRect(g, -w / 2 - 30, -size * 0.6, w + 60, size * 1.18, 24); g.fill(); g.shadowColor = 'transparent'; }
  else if (stroke) { g.lineJoin = 'round'; g.lineWidth = size * 0.17; g.strokeStyle = 'rgba(14,18,28,0.95)'; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 24; g.strokeText(text, 0, 0); g.shadowColor = 'transparent'; }
  g.fillStyle = fill; g.fillText(text, 0, 2); g.restore();
}
const fmt = (n) => n.toLocaleString('en-US');

export function drawHud(g, st) {
  // st: { t, shot, level, popAge, flash, total }
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.28, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,20,40,0.32)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);

  const { shot, t } = st;
  const col = LEVEL_COLORS[st.level % 7];
  if (shot.hook) {
    const a = t - 0.08;
    if (a > 0) bigText(g, 'IT DOUBLES', W / 2, 300, 128, '#ffffff', { scale: easeOutBack(a / 0.28) });
    if (a > 0.12) bigText(g, 'EVERY BOUNCE!', W / 2, 450, 112, '#141a26', { bg: '#ffd21f', scale: easeOutBack((a - 0.12) / 0.28) });
  } else if (!shot.freeze) {
    // size counter
    const mult = Math.pow(2, st.level);
    const pop = st.popAge < 0.5 ? 1 + 0.45 * Math.exp(-st.popAge * 9) * Math.cos(st.popAge * 22) : 1;
    const enter = smooth((t - shot.v0) / 0.15 + (shot.id === 'drop' ? 0 : 1));
    bigText(g, `${mult}×`, W / 2, 270, 220, col, { scale: pop * (0.6 + 0.4 * enter), alpha: enter });
    const d = 2 * R0 * mult;
    pill(g, `Ø ${d < 10 ? d.toFixed(1) : Math.round(d)} m  ·  MASS ×${fmt(Math.pow(8, st.level))}`, W / 2, 425, `800 34px ${MONO}`, 'rgba(14,18,28,0.78)', '#ffffff', enter);
  } else {
    // freeze-frame: final multiplier + question
    const a = t - shot.v0;
    bigText(g, 'HOW MANY BOUNCES', W / 2, 270, 104, '#ffffff', { scale: easeOutBack((a - 0.05) / 0.3), alpha: a > 0.05 ? 1 : 0 });
    bigText(g, 'WOULD IT TAKE?', W / 2, 400, 104, '#141a26', { bg: '#ffd21f', scale: easeOutBack((a - 0.18) / 0.3), alpha: a > 0.18 ? 1 : 0 });
    bigText(g, '64×', W / 2, 1420, 230, LEVEL_COLORS[6], { scale: easeOutBack(a / 0.35) });
    pill(g, 'Ø 19 m  ·  MASS ×262,144', W / 2, 1565, `800 34px ${MONO}`, 'rgba(14,18,28,0.8)', '#ffffff', clamp(a / 0.2, 0, 1));
  }
  if (st.flash > 0.003) { g.fillStyle = `rgba(255,255,255,${st.flash})`; g.fillRect(0, 0, W, H); }
}
