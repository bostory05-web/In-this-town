// 2D compositing layer: HUD (gravity multiplier + gauge), captions, slow-mo
// indicator, hook / final titles, vignette, flashes and fades.
import { W, H, G0 } from './constants.js';
import { clamp, easeOutBack, easeOutCubic, smooth, lerp } from './util.js';

const FONT = '"InterX", sans-serif';
const MONO = '"JBMono", monospace';

function levelColor(g) {
  const stops = [[1, [255, 255, 255]], [2, [140, 230, 255]], [5, [255, 228, 92]], [10, [255, 176, 32]], [20, [255, 122, 26]], [50, [255, 70, 46]], [100, [255, 36, 78]]];
  const lg = Math.log10(Math.max(1, g));
  for (let i = 1; i < stops.length; i++) {
    const a = Math.log10(stops[i - 1][0]), b = Math.log10(stops[i][0]);
    if (lg <= b) {
      const t = (lg - a) / (b - a);
      const c = stops[i - 1][1].map((v, k) => Math.round(lerp(v, stops[i][1][k], t)));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    }
  }
  return 'rgb(255,36,78)';
}
export { levelColor };

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function spacedText(g, text, x, y, spacing, align = 'left') {
  let w = 0;
  for (const ch of text) w += g.measureText(ch).width + spacing;
  w -= spacing;
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const prev = g.textAlign; g.textAlign = 'left';
  for (const ch of text) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + spacing; }
  g.textAlign = prev;
}

function pill(g, text, cx, cy, font, bg, fg, scale = 1, alpha = 1, padX = 34, h = 76) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(cx, cy); g.scale(scale, scale);
  g.font = font;
  const w = g.measureText(text).width + padX * 2;
  g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 6;
  g.fillStyle = bg; roundRect(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 0, 3);
  g.restore();
}

function titleLines(g, lines, cy, size, t0, now, opts = {}) {
  // lines: [{text, color, bg}] — each pops in with a stagger
  const lh = size * 1.12;
  lines.forEach((ln, i) => {
    const age = now - (t0 + i * 0.12);
    if (age < 0) return;
    const s = easeOutBack(age / 0.32);
    const y = cy + i * lh;
    g.save();
    g.translate(W / 2, y); g.scale(s, s);
    g.globalAlpha = clamp(age / 0.12, 0, 1) * (opts.alpha ?? 1);
    g.font = `900 ${size}px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let w = g.measureText(ln.text).width;
    const maxW = W - 120 - (ln.bg ? 60 : 0);
    if (w > maxW) { const k = maxW / w; g.scale(k, k); }
    w = Math.min(w, g.measureText(ln.text).width);
    if (ln.bg) {
      g.fillStyle = ln.bg; g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = 30;
      roundRect(g, -w / 2 - 30, -size * 0.62, w + 60, size * 1.2, 22); g.fill();
      g.shadowColor = 'transparent';
    }
    g.lineJoin = 'round';
    g.lineWidth = size * 0.16; g.strokeStyle = 'rgba(10,14,20,0.92)';
    if (!ln.bg) { g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 26; g.strokeText(ln.text, 0, 0); g.shadowColor = 'transparent'; }
    g.fillStyle = ln.color || '#fff';
    g.fillText(ln.text, 0, 0);
    g.restore();
  });
}

export class Overlay {
  constructor() {
    this.pop = 0; this.lastInt = null; this.caption = null;
  }

  // st: { t, u, seg, gDisp, ts, captionText, captionAge, flash, fade }
  draw(g, st) {
    // vignette
    const vg = g.createRadialGradient(W / 2, H * 0.52, H * 0.25, W / 2, H * 0.52, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,12,20,0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);

    const seg = st.seg, u = st.u;
    // ---------- HUD ----------
    if (seg.hud && !(seg.finale && u > seg.freezeAt + 0.6)) {
      let hudA = seg.id === 'ones' ? smooth(u / 0.25) : 1;
      if (seg.finale && u > seg.freezeAt) hudA *= 1 - smooth((u - seg.freezeAt) / 0.5);
      const gd = st.gDisp;
      const gi = gd < 1.5 ? Math.round(gd * 10) / 10 : Math.round(gd);
      if (this.lastInt !== null && gi !== this.lastInt) this.pop = 1;
      this.lastInt = gi;
      const pop = this.pop; this.pop *= 0.72;
      g.save(); g.globalAlpha = hudA;
      const px = 100, py = 112, pw = W - 200, ph = 340;
      g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 40; g.shadowOffsetY = 10;
      g.fillStyle = 'rgba(12,16,24,0.78)'; roundRect(g, px, py, pw, ph, 38); g.fill();
      g.shadowColor = 'transparent';
      g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 2; roundRect(g, px + 1, py + 1, pw - 2, ph - 2, 37); g.stroke();
      // labels
      g.fillStyle = '#8fa4ba'; g.font = `800 34px ${FONT}`; g.textBaseline = 'alphabetic';
      spacedText(g, 'GRAVITY', px + 48, py + 70, 8);
      g.font = `700 38px ${MONO}`; g.textAlign = 'right'; g.fillStyle = '#c9d6e3';
      g.fillText(`${(Math.max(1, gd) * G0).toFixed(1)} m/s²`, px + pw - 48, py + 70);
      // big number
      const col = levelColor(gd);
      g.save();
      g.translate(W / 2, py + 210);
      const sc = 1 + pop * 0.18;
      g.scale(sc, sc);
      g.font = `900 176px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = col; g.shadowBlur = 20 + pop * 50;
      g.fillStyle = col;
      const label = (gi < 10 && gi % 1 !== 0 ? gi.toFixed(1) : String(gi)) + '×';
      g.fillText(label, 0, 6);
      g.restore();
      // gauge
      const gx = px + 48, gy = py + 288, gw = pw - 96, gh = 14;
      g.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(g, gx, gy, gw, gh, 7); g.fill();
      const f = clamp(Math.log10(Math.max(1, gd)) / 2, 0, 1);
      const grad = g.createLinearGradient(gx, 0, gx + gw, 0);
      grad.addColorStop(0, '#8ce6ff'); grad.addColorStop(0.35, '#ffe45c'); grad.addColorStop(0.65, '#ff7a1a'); grad.addColorStop(1, '#ff244e');
      g.fillStyle = grad; roundRect(g, gx, gy, Math.max(gh, gw * f), gh, 7); g.fill();
      g.font = `700 22px ${MONO}`; g.textAlign = 'center'; g.fillStyle = '#7f93a8';
      for (const v of [1, 2, 5, 10, 20, 50, 100]) {
        const x = gx + gw * (Math.log10(v) / 2);
        g.fillRect(x - 1, gy - 8, 2, 6);
        g.fillText(`${v}×`, clamp(x, gx + 18, gx + gw - 26), gy + 44);
      }
      g.restore();
      // stat line
      const stat = typeof seg.stat === 'function' ? seg.stat(u) : seg.stat;
      if (stat) pill(g, stat, W / 2, py + ph + 62, `800 36px ${FONT}`, 'rgba(255,255,255,0.92)', '#121820', 1, hudA * smooth((u - 0.2) / 0.3), 34, 72);
    }

    // event caption (e.g. "GLASS SHATTERS")
    if (st.caption) {
      const age = st.caption.age;
      if (age < 2.2) {
        const a = age < 1.9 ? 1 : 1 - (age - 1.9) / 0.3;
        pill(g, st.caption.text, W / 2, 660, `900 54px ${FONT}`, '#ff2d4a', '#fff', easeOutBack(age / 0.3), a, 44, 100);
      }
    }

    // slow-motion indicator
    if (st.ts < 0.92 && !(seg.finale && u >= seg.freezeAt)) {
      const a = smooth((0.92 - st.ts) / 0.25);
      const slower = Math.round(1 / Math.max(st.ts, 0.01));
      const txt = `● SLOW MOTION  ${slower}× SLOWER`;
      pill(g, txt, W / 2, 1585, `800 38px ${MONO}`, 'rgba(12,16,24,0.8)', '#ffffff', 1, a, 36, 80);
      // blinking rec dot recolour
    }
    if (seg.finale && u >= seg.freezeAt) {
      const a = smooth((u - seg.freezeAt) / 0.2) * (1 - smooth((u - seg.freezeAt - 4.6) / 0.6));
      pill(g, '❚❚  FROZEN AT IMPACT', W / 2, 1585, `800 38px ${MONO}`, 'rgba(12,16,24,0.8)', '#ffffff', 1, a, 36, 80);
    }

    // ---------- hook title ----------
    if (seg.id === 'hook') {
      const out = 1 - smooth((u - 2.65) / 0.3);
      titleLines(g, [
        { text: 'WHAT IF GRAVITY GOT', color: '#ffffff' },
        { text: '10× STRONGER', color: '#121820', bg: '#ffd21f' },
        { text: 'EVERY SECOND?', color: '#ffffff' },
      ], 300, 100, 0.12, u, { alpha: out });
    }

    // ---------- final title ----------
    if (seg.finale && u > seg.freezeAt + 0.45) {
      const t0 = seg.freezeAt + 0.45;
      titleLines(g, [
        { text: 'WOULD YOU', color: '#ffffff' },
        { text: 'SURVIVE', color: '#ffffff' },
        { text: '100× GRAVITY?', color: '#ffffff', bg: '#ff244e' },
      ], 250, 118, t0, u);
      if (u > t0 + 1.4) {
        const a = smooth((u - t0 - 1.4) / 0.4);
        pill(g, 'A 70 kg PERSON WOULD WEIGH 7 TONNES', W / 2, 1480, `800 40px ${FONT}`, 'rgba(255,255,255,0.94)', '#121820', easeOutCubic(a) * 0.1 + 0.9, a, 40, 86);
      }
    }

    // flash / fade
    if (st.flash > 0.002) { g.fillStyle = `rgba(255,255,255,${st.flash})`; g.fillRect(0, 0, W, H); }
    if (st.fade > 0.002) { g.fillStyle = `rgba(0,0,0,${st.fade})`; g.fillRect(0, 0, W, H); }
  }
}
