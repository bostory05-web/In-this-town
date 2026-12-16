// Props: the watering pail (+ lid, water, a trapped moon), the butterfly net, the giant washtub,
// the curtain rail that comes down, and the curtain draped on his head.
import { blob, oval, stroke, tube, rrect, glow, paint, spline, boil, lw, ellPts } from '../core/ink.js';
import { clamp, lerp, hash } from '../core/util.js';

const MET = { body: '#a9b6c9', sh: '#7c8aa3', hi: 'rgba(255,255,255,0.7)', rim: '#c7d1df', dark: '#5d6a82' };

// Pail: origin at the bottom centre; s scale. o = { lid: 0..1 (0 off, 1 on; lidLift px above when 0<lid<1),
//   water: bool, moon: 0..1 reflection, ripple: 0..1, leak: 0..1 glow at the rim, handle: angle, t }
export function drawPail(ctx, x, y, s, o = {}) {
  const t = o.t || 0, ty = o.top || 1; // ty: how far we see into the top (close-ups look down into it)
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.fillStyle = 'rgba(20,20,50,0.25)'; ctx.beginPath(); ctx.ellipse(0, 4, 110, 16, 0, 0, 7); ctx.fill(); ctx.restore();
  // handle behind
  const ha = o.handle ?? -0.25;
  ctx.save(); ctx.rotate(0); stroke(ctx, [[-98, -150], [-70 + ha * 40, -240 + Math.abs(ha) * 60], [70 + ha * 40, -240 + Math.abs(ha) * 60], [98, -150]], 7, { color: MET.dark }); ctx.restore();
  // body (tapered)
  blob(ctx, [[-80, 0], [80, 0], [104, -168], [-104, -168]], MET.body, { tension: 0.25, w: 6, shade: MET.sh, sh: [-26, 0], hi: MET.hi, hs: [14, 0], ha: 0.5 });
  for (const yy of [-40, -120]) stroke(ctx, [[-84 - (yy / -168) * 20, yy], [0, yy + 8], [84 + (yy / -168) * 20, yy]], 4, { alpha: 0.6 });
  // top opening
  const lid = o.lid ?? 0;
  oval(ctx, 0, -168, 106, 26 * ty, MET.rim, { w: 6, n: 14 });
  if (o.water !== false) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -164, 96, 20 * ty, 0, 0, 7); ctx.clip();
    ctx.fillStyle = '#1e2c66'; ctx.fillRect(-110, -170 - 30 * ty, 220, 60 * ty);
    if (o.moon) {
      const m = o.moon, wob = Math.sin(t * 3) * 3 * (o.ripple ?? 1);
      ctx.globalCompositeOperation = 'screen';
      glow(ctx, 18 + wob, -166, 80, 'rgba(170,200,255,0.8)', m, 0.1);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(250,246,226,${m})`; ctx.beginPath(); ctx.ellipse(18 + wob, -166, 26, 9 * ty, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(220,235,255,${0.6 * m})`; lw(ctx, 2.5);
      for (const k of [1, 2]) { ctx.beginPath(); ctx.ellipse(18, -166, 26 + k * 18 + Math.sin(t * 2 + k) * 4, (9 + k * 5) * ty, 0, 0, 7); ctx.stroke(); }
    }
    ctx.restore();
  }
  // knot of light leaking from under a closed lid
  if (o.leak && lid >= 1) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = `rgba(210,228,255,${0.9 * o.leak})`; lw(ctx, 6);
    ctx.beginPath(); ctx.ellipse(0, -170, 108, 26 * ty, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = 0.25 + i * 0.4, flick = 0.6 + 0.4 * Math.sin(t * 5 + i * 2);
      ctx.strokeStyle = `rgba(210,228,255,${0.5 * o.leak * flick})`; lw(ctx, 4);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 108, -170 + Math.sin(a) * 26); ctx.lineTo(Math.cos(a) * 150, -150 + Math.sin(a) * 60); ctx.stroke();
    }
    ctx.restore();
  }
  if (lid > 0) drawLid(ctx, 0, -172 - (1 - lid) * (o.lidLift ?? 160), 1, o.lidTilt || 0, ty);
  ctx.restore();
}
export function drawLid(ctx, x, y, s, tilt = 0, ty = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(tilt); ctx.scale(1, Math.min(1.6, 0.6 + ty * 0.4));
  blob(ctx, [[-116, 0], [-110, -16], [0, -30], [110, -16], [116, 0], [100, 14], [0, 26], [-100, 14]], MET.rim, { w: 6, shade: MET.sh, sh: [0, -10], tension: 0.9 });
  stroke(ctx, [[-80, -6], [0, 6], [80, -6]], 3.5, { alpha: 0.5 });
  rrect(ctx, -22, -46, 44, 22, 8, MET.dark, { w: 5 });
  ctx.restore();
}

// Butterfly net, in its own space: grip at (0,0), pole along -y (up), length len. swing bends the bag back.
export function drawNet(ctx, len = 330, swing = 0, t = 0) {
  stroke(ctx, [[0, 40], [0, -len]], 13, { color: '#5b3a22' });
  stroke(ctx, [[0, 40], [0, -len]], 7, { color: '#c48a4f', boil: 0 });
  const hy = -len - 56;
  // bag hanging behind the hoop
  const b = clamp(swing, -1, 1);
  const bag = [[-56, hy + 6], [-40 + b * 30, hy + 70 + Math.abs(b) * -20], [b * 60, hy + 120 - Math.abs(b) * 40], [40 + b * 30, hy + 70], [56, hy + 6]];
  blob(ctx, bag, 'rgba(240,245,255,0.55)', { w: 4, tension: 0.9 });
  ctx.save(); ctx.globalAlpha = 0.4;
  for (let i = 1; i < 5; i++) stroke(ctx, [[-56 + i * 22, hy + 8], [b * 50 + (i - 2.5) * 10, hy + 110 - Math.abs(b) * 36]], 2);
  ctx.restore();
  // hoop
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, hy, 60, 60 * 0.9, 0, 0, 7);
  lw(ctx, 13); ctx.strokeStyle = '#21181b'; ctx.stroke(); lw(ctx, 6.5); ctx.strokeStyle = '#e8c35a'; ctx.stroke(); ctx.restore();
}

// Giant galvanised washtub, origin at the centre of its rim, seen from slightly above. s scale.
export function drawTub(ctx, x, y, s, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const sd of [-1, 1]) { ctx.save(); ctx.beginPath(); ctx.ellipse(sd * 250, 30, 30, 22, 0, 0, 7); lw(ctx, 22); ctx.strokeStyle = '#21181b'; ctx.stroke(); lw(ctx, 11); ctx.strokeStyle = MET.rim; ctx.stroke(); ctx.restore(); }
  blob(ctx, [[-240, 0], [240, 0], [200, 200], [-200, 200]], MET.body, { tension: 0.3, w: 6.5, shade: MET.sh, sh: [-40, 0], hi: MET.hi, hs: [20, 0], ha: 0.45 });
  for (const yy of [60, 130]) stroke(ctx, [[-230 + yy * 0.2, yy], [0, yy + 14], [230 - yy * 0.2, yy]], 4.5, { alpha: 0.55 });
  oval(ctx, 0, 0, 246, 50, MET.rim, { w: 6.5, n: 16 });
  oval(ctx, 0, 4, 222, 38, '#6f7c96', { line: false, n: 16 });
  ctx.restore();
}

// Curtain draped over a head like a hood (face left open). (x, y) = head centre, w = head width in world units.
export function drawVeil(ctx, x, y, w, t = 0, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  const s = w / 200; ctx.scale(s, s);
  const sway = Math.sin(t * 2) * 4;
  const outer = [[-160, 190 + sway], [-150, 40], [-132, -80], [-104, -170], [-40, -222], [40, -226], [124, -188], [176, -80], [190, 60], [178, 196 - sway]];
  const inner = [[130, 200], [122, 60], [112, -30], [76, -78], [0, -90], [-76, -78], [-112, -30], [-122, 60], [-128, 200]];
  const pts = [...outer, ...inner];
  blob(ctx, pts, '#e0596a', { w: 6, shade: '#b03b52', sh: [-16, -12], tension: 0.75 });
  ctx.save(); ctx.beginPath(); spline(ctx, boil(ctx, pts, 0), true, 0.75); ctx.clip();
  ctx.fillStyle = 'rgba(255,240,240,0.75)';
  for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(-160 + hash(i * 3.3) * 350, -220 + hash(i * 5.1) * 420, 8, 0, 7); ctx.fill(); }
  ctx.restore();
  for (const [fx, d] of [[-140, 1], [150, -1], [-60, 0], [60, 0]]) stroke(ctx, d ? [[fx, -60], [fx - d * 6, 60], [fx, 180]] : [[fx, -200], [fx * 1.15, -120]], 3, { alpha: 0.45 });
  ctx.restore();
}
