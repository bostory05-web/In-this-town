// Minimal captions: hook title, mass label, measured results, the bounce-height
// marker, live spring-failure counter and the closing question.
import * as THREE from 'three';
import { clamp, easeOutBack, smooth } from './util.js';

const W = 1080, H = 1920;
const FONT = '"InterX", sans-serif', MONO = '"JBMono", monospace';

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function pill(g, text, cx, cy, font, bg, fg, alpha = 1, padX = 32, h = 72) {
  if (alpha <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.font = font;
  const w = g.measureText(text).width + padX * 2;
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 22; g.shadowOffsetY = 5;
  g.fillStyle = bg; roundRect(g, cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent'; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cx, cy + 2); g.restore();
}
function bigText(g, text, cx, cy, size, fill, { bg = null, scale = 1, alpha = 1 } = {}) {
  if (alpha <= 0.001 || scale <= 0.001) return;
  g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(scale, scale);
  g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  let w = g.measureText(text).width;
  const maxW = W - 120 - (bg ? 60 : 0);
  if (w > maxW) { g.scale(maxW / w, maxW / w); w = maxW; }
  if (bg) { g.fillStyle = bg; g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 28; roundRect(g, -w / 2 - 30, -size * 0.6, w + 60, size * 1.18, 22); g.fill(); g.shadowColor = 'transparent'; }
  else { g.lineJoin = 'round'; g.lineWidth = size * 0.14; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.strokeText(text, 0, 0); }
  g.fillStyle = fill; g.fillText(text, 0, 2); g.restore();
}

export function drawHud(g, { t, sh, s, meta, edit, camera }) {
  // vignette
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);

  const ex = meta.experiments[sh.exp], sum = ex.summary, P = meta.P;
  const age = t - sh.v0;
  // experiment-level timing (label pops only on the first shot of each experiment)
  const first = edit.shots.find((x) => x.exp === sh.exp && !x.hook);
  const expAge = t - first.v0;

  if (sh.hook) {
    bigText(g, 'GIANT METAL BALL', W / 2, 270, 104, '#ffffff', { scale: easeOutBack((t - 0.05) / 0.28), alpha: t > 0.05 ? 1 : 0 });
    bigText(g, 'VS TRAMPOLINE', W / 2, 405, 104, '#141821', { bg: '#ffd21f', scale: easeOutBack((t - 0.18) / 0.28), alpha: t > 0.18 ? 1 : 0 });
    return;
  }
  if (sh.final) {
    bigText(g, 'WOULD YOU', W / 2, 270, 130, '#ffffff', { scale: easeOutBack((age - 0.1) / 0.3), alpha: age > 0.1 ? 1 : 0 });
    bigText(g, 'TRY THIS?', W / 2, 420, 130, '#141821', { bg: '#ffd21f', scale: easeOutBack((age - 0.25) / 0.3), alpha: age > 0.25 ? 1 : 0 });
    pill(g, `${sum.snaps} OF 64 SPRINGS SNAPPED`, W / 2, 1585, `800 36px ${MONO}`, '#ff3b4a', '#ffffff', 1);
    return;
  }
  if (sh.question) {
    bigText(g, 'HOW HIGH WILL', W / 2, 260, 100, '#ffffff', { scale: easeOutBack((age - 0.02) / 0.28) });
    bigText(g, 'IT BOUNCE?', W / 2, 385, 100, '#141821', { bg: '#ffd21f', scale: easeOutBack((age - 0.14) / 0.28) });
  } else if (sh.label) {
    const a = smooth(expAge / 0.2);
    bigText(g, `${ex.mass} KG`, W / 2, 255, 170, ex.mass >= 1000 ? '#ff4a4a' : '#ffffff', { scale: expAge < 0.4 ? easeOutBack(expAge / 0.3) : 1, alpha: a });
    pill(g, ex.mass >= 1000 ? 'FINAL TEST · HOLLOW STEEL · 41 mm WALL' : `HOLLOW STEEL BALL · Ø 1 m · ${ex.wall} mm WALL`, W / 2, 395, `800 30px ${MONO}`, ex.mass >= 1000 ? 'rgba(255,59,74,0.92)' : 'rgba(14,17,23,0.8)', '#ffffff', a, 28, 64);
  }

  // measured results
  const evs = ex.events;
  if (sh.stat === 'sag' && s >= sum.minBallT) pill(g, `MAX STRETCH  ${sum.maxSag.toFixed(2)} m`, W / 2, 1585, `800 38px ${MONO}`, 'rgba(255,255,255,0.94)', '#121620', smooth((s - sum.minBallT) / 0.04));
  if (sh.stat === 'limit' && s >= sum.minBallT) {
    const pct = Math.round((sum.maxSpringLen / P.springYield) * 100);
    pill(g, `SPRINGS AT ${Math.min(99, pct)}% OF LIMIT`, W / 2, 1585, `800 38px ${MONO}`, '#ff8a1f', '#121620', smooth((s - sum.minBallT) / 0.04));
  }
  if (sh.stat === 'bounce') {
    const ap = evs.find((e) => e.type === 'apex');
    if (ap && s >= ap.t) pill(g, `BOUNCED  ${ap.h.toFixed(2)} m`, W / 2, 1585, `800 38px ${MONO}`, 'rgba(255,255,255,0.94)', '#121620', smooth((s - ap.t) / 0.08));
  }
  if (sh.stat === 'fail') {
    const n = evs.filter((e) => e.type === 'snap' && e.t <= s).length;
    if (n > 0) pill(g, `SPRINGS FAILED  ${n} / 64`, W / 2, 1585, `800 40px ${MONO}`, '#ff3b4a', '#ffffff', 1);
  }
  if (sh.slow) pill(g, '● SLOW MOTION', 160, 1740, `800 26px ${MONO}`, 'rgba(14,17,23,0.7)', '#ffffff', smooth(age / 0.15), 22, 50);

  // bounce-height marker in the side view (projected from the 3D apex height)
  if (sh.apexLine) {
    const ap = evs.find((e) => e.type === 'apex');
    if (ap) {
      const yW = P.frameY + ap.h;
      const pr = new THREE.Vector3(0, yW, 0).project(camera);
      const y = (1 - pr.y) / 2 * H;
      const reached = s >= ap.t;
      const a = reached ? 1 : 0.0;
      if (a > 0) {
        g.save(); g.globalAlpha = a; g.setLineDash([18, 14]); g.strokeStyle = '#ffd21f'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(60, y); g.lineTo(W - 60, y); g.stroke(); g.restore();
        pill(g, `${ap.h.toFixed(2)} m`, W - 170, y - 50, `800 40px ${MONO}`, '#ffd21f', '#121620', a, 26, 66);
      }
      // mat level reference line
      const pr2 = new THREE.Vector3(0, P.frameY, 0).project(camera);
      const y2 = (1 - pr2.y) / 2 * H;
      g.save(); g.globalAlpha = 0.55; g.setLineDash([10, 12]); g.strokeStyle = '#ffffff'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(60, y2); g.lineTo(W - 60, y2); g.stroke(); g.restore();
    }
  }
}
