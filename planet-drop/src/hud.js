// Minimal captions: hook / question lines on top, per-lane planet labels,
// landing time + finishing place (round 1) or survived / broke (round 2).
import { clamp, easeOutBack, smooth } from './util.js';

const W = 1080, H = 1920;
const FONT = '"InterX", sans-serif', MONO = '"JBMono", monospace';
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function pill(g, text, cx, cy, font, bg, fg, alpha = 1, padX = 18, h = 46, scale = 1) {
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
  const w = g.measureText(text).width; const maxW = W - 110 - (bg ? 60 : 0);
  if (w > maxW) g.scale(maxW / w, maxW / w); // fit: box and text scale together
  if (bg) { g.fillStyle = bg; roundRect(g, -w / 2 - 28, -size * 0.6, w + 56, size * 1.18, 22); g.fill(); }
  else { g.lineJoin = 'round'; g.lineWidth = size * 0.14; g.strokeStyle = 'rgba(5,7,10,0.9)'; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 2); g.restore();
}
const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH'];
const RANKCOL = ['#ffd21f', '#d7dde6', '#e09a5b', '#8e99a8', '#8e99a8'];

export function drawHud(g, st) {
  const { t, sh, s, lanesScreen, planets, results } = st;
  const age = t - sh.v0;
  // vignette
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.4)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);

  // top lines
  const two = (a, b, accent, t0 = 0.04) => {
    bigText(g, a, W / 2, 118, 96, '#ffffff', { scale: easeOutBack((age - t0) / 0.28), alpha: age > t0 ? 1 : 0 });
    bigText(g, b, W / 2, 232, 96, '#121620', { bg: accent, scale: easeOutBack((age - t0 - 0.12) / 0.28), alpha: age > t0 + 0.12 ? 1 : 0 });
  };
  if (sh.hook) two('SAME BALL.', '5 PLANETS.', '#ffd21f', 0.0);
  else if (sh.id === 'setup1' || (sh.id === 'drop1' && age < 1.2)) { if (sh.id === 'setup1') two('WHICH ONE', 'HITS FIRST?', '#ffd21f', 0.3); else two('WHICH ONE', 'HITS FIRST?', '#ffd21f', -9); }
  else if (sh.id === 'setup2' || (sh.id === 'drop2' && age < 1.0)) { if (sh.id === 'setup2') two('NOW A', 'GLASS BALL', '#7fe3d5', 0.15); else two('NOW A', 'GLASS BALL', '#7fe3d5', -9); }
  else if (sh.end) two('WHICH PLANET', 'WOULD YOU SURVIVE?', '#ff4a5a', 0.1);

  // elapsed real time (simulation clock) during the drops
  if (sh.timer && !sh.hook) {
    const a = smooth(age / 0.3);
    pill(g, `t = ${s.toFixed(2)} s`, W / 2, 338, `800 38px ${MONO}`, 'rgba(10,13,18,0.75)', '#ffffff', a, 26, 66);
    pill(g, '0.5× SPEED', W - 110, 338, `800 24px ${MONO}`, 'rgba(10,13,18,0.6)', '#aab4c2', a, 14, 40);
  }
  if (sh.hook) pill(g, 'SLOW MOTION', W - 130, 338, `800 24px ${MONO}`, 'rgba(10,13,18,0.6)', '#aab4c2', 1, 14, 40);

  // lane labels (always) + results
  const labelA = sh.hook ? 0 : smooth((sh.id === 'setup1' ? age - 0.05 : 9) / 0.3);
  planets.forEach((pl, i) => {
    const L = lanesScreen[i];
    const pop = sh.id === 'setup1' ? clamp((age - 0.1 - i * 0.12) / 0.25, 0, 1) : 1;
    if (!sh.hook && pop > 0) {
      g.save(); g.globalAlpha = labelA * pop;
      g.font = `900 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 7; g.strokeStyle = 'rgba(5,7,10,0.9)'; g.strokeText(pl.name, L.x, L.labelY); g.fillStyle = pl.color; g.fillText(pl.name, L.x, L.labelY);
      g.font = `800 26px ${MONO}`; g.fillStyle = '#d8dee8'; g.strokeText(`${pl.g < 10 ? pl.g.toFixed(1) : Math.round(pl.g)} m/s²`, L.x, L.labelY + 40); g.fillText(`${pl.g < 10 ? pl.g.toFixed(1) : Math.round(pl.g)} m/s²`, L.x, L.labelY + 40);
      g.restore();
    }
    if (!sh.results) return;
    const r = results[i];
    if (r.landed === null || s < r.landed) return;
    const a2 = clamp((s - r.landed) / 0.06, 0, 1), sc = easeOutBack(clamp((s - r.landed) / 0.12, 0, 1));
    if (sh.round === 0) {
      pill(g, ORD[r.rank], L.x, L.resultY, `900 30px ${FONT}`, RANKCOL[r.rank], '#121620', a2, 16, 46, sc);
      pill(g, `${r.landed.toFixed(2)} s`, L.x, L.resultY + 54, `800 28px ${MONO}`, 'rgba(10,13,18,0.82)', '#ffffff', a2, 14, 44, sc);
    } else {
      pill(g, r.survived ? '✓' : '✗', L.x, L.resultY, `900 40px ${FONT}`, r.survived ? '#2fd06a' : '#ff3b4a', '#ffffff', a2, 16, 56, sc);
      pill(g, `${r.speed.toFixed(0)} m/s`, L.x, L.resultY + 58, `800 26px ${MONO}`, 'rgba(10,13,18,0.82)', '#ffffff', a2, 14, 42, sc);
    }
  });
  if (st.flash > 0.003) { g.fillStyle = `rgba(255,255,255,${st.flash})`; g.fillRect(0, 0, W, H); }
}
