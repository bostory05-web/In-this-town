// MUFFIN — Mr. Doddle's cat. A round white loaf with grey patches and permanently unimpressed half-closed eyes.
// drawMuffin(ctx, {x, y, s, flip, mode: 'curl'|'sit'|'loaf'|'walk', eyes: 'sleep'|'half'|'open', look, blink,
//   tail (swish 0..1 phase), paw (0..1 lift of the right front paw), ear (twitch 0..1), breathe, phase (walk)}, t)
import { blob, oval, stroke, tube } from '../core/ink.js';
import { clamp } from '../core/util.js';

const C = { fur: '#fbf8f2', furSh: '#d9d5e4', patch: '#8f8c9c', patchSh: '#6e6b7c', nose: '#f19aa6', ear: '#f6b8c2', eye: '#d9e86a', pupil: '#1d1518' };

function catFace(ctx, x, y, r, o, t) {
  const eyes = o.eyes || 'half';
  const look = o.look || 0, lookY = o.lookY || 0;
  // ears
  for (const s of [-1, 1]) {
    const tw = s > 0 ? (o.ear || 0) * 0.35 : 0;
    ctx.save(); ctx.translate(x + s * r * 0.55, y - r * 0.62); ctx.rotate(s * 0.25 + tw);
    blob(ctx, [[-r * 0.32, r * 0.2], [-r * 0.06, -r * 0.5], [r * 0.08, -r * 0.52], [r * 0.32, r * 0.16]], s < 0 ? C.patch : C.fur, { tension: 0.5, w: 5, shade: s < 0 ? C.patchSh : C.furSh, sh: [-4, -4] });
    blob(ctx, [[-r * 0.17, r * 0.12], [-r * 0.03, -r * 0.3], [r * 0.05, -r * 0.31], [r * 0.18, r * 0.1]], C.ear, { tension: 0.5, line: false });
    ctx.restore();
  }
  // head
  const hp = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; hp.push([x + Math.cos(a) * r * (1 + 0.12 * Math.max(0, Math.sin(a))), y + Math.sin(a) * r * 0.86]); }
  blob(ctx, hp, C.fur, { shade: C.furSh, sh: [-7, -7], w: 6 });
  // grey patch over the left eye
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.86, 0, 0, Math.PI * 2); ctx.clip();
  oval(ctx, x - r * 0.62, y - r * 0.42, r * 0.55, r * 0.45, C.patch, { line: false, rot: 0.4 });
  ctx.restore();
  const ex = r * 0.38, ey = y - r * 0.08;
  for (const s of [-1, 1]) {
    const cx = x + s * ex + look * r * 0.1, cy = ey + lookY * r * 0.06;
    if (eyes === 'sleep') { stroke(ctx, [[cx - r * 0.18, cy], [cx, cy + r * 0.1], [cx + r * 0.18, cy]], 4.5); continue; }
    const open = eyes === 'open' ? 1 : 0.5;
    const bl = clamp(o.blink || 0);
    oval(ctx, cx, cy, r * 0.2, r * 0.19, C.eye, { w: 4.5, n: 10 });
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.2, r * 0.19, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = C.pupil; ctx.beginPath(); ctx.ellipse(cx + look * r * 0.07, cy + lookY * r * 0.05, r * 0.055, r * 0.15, 0, 0, Math.PI * 2); ctx.fill();
    // heavy lid
    const lid = cy - r * 0.2 + r * 0.4 * (1 - open + bl * open);
    ctx.fillStyle = s < 0 ? C.patch : C.fur; ctx.fillRect(cx - r * 0.3, cy - r * 0.3, r * 0.6, lid - (cy - r * 0.3));
    ctx.restore();
    stroke(ctx, [[cx - r * 0.22, lid + 1], [cx + r * 0.22, lid + 1]], 4.5);
  }
  // nose + mouth
  blob(ctx, [[x - r * 0.1, y + r * 0.12], [x + r * 0.1, y + r * 0.12], [x, y + r * 0.24]], C.nose, { w: 3.5, tension: 0.4 });
  stroke(ctx, [[x - r * 0.18, y + r * 0.36], [x - r * 0.08, y + r * 0.4], [x, y + r * 0.27], [x + r * 0.08, y + r * 0.4], [x + r * 0.18, y + r * 0.36]], 3.5);
  // whiskers
  const wt = Math.sin(t * 2.3) * 0.03;
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) {
    const a = s * (0.0 + k * 0.14 + wt);
    stroke(ctx, [[x + s * r * 0.42, y + r * 0.28 + k * r * 0.07], [x + s * r * 1.05, y + r * 0.22 + k * r * 0.18 + a * r]], 2.2, { alpha: 0.8 });
  }
}

export function drawMuffin(ctx, o, t = 0) {
  const s = o.s ?? 1, mode = o.mode || 'sit';
  ctx.save(); ctx.translate(o.x || 0, o.y || 0); ctx.scale(s * (o.flip || 1), s);
  const br = 1 + Math.sin(t * 2.4 + 1) * 0.02 * (o.breathe ?? 1);
  ctx.save(); ctx.fillStyle = 'rgba(20,20,50,0.2)'; ctx.beginPath(); ctx.ellipse(0, 4, mode === 'curl' ? 130 : 90, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const tailSw = Math.sin((o.tail ?? t * 0.6) * Math.PI * 2) * 0.25;
  if (mode === 'sit') {
    // tail curling round the right side
    tube(ctx, [[50, -20], [92, -36], [104, -80 + tailSw * 30], [86 + tailSw * 20, -118]], 24, C.patch, { w: 5 });
    blob(ctx, [[0, 0], [60, -6], [78, -60], [58, -122], [0, -140], [-58, -122], [-78, -60], [-60, -6]], C.fur, { shade: C.furSh, sh: [-10, -8], w: 6 });
    oval(ctx, 30, -78, 26, 30, C.patch, { line: false, rot: 0.3 });
    // front paws
    const pl = clamp(o.paw || 0);
    oval(ctx, -26, -10, 20, 14, C.fur, { w: 5, n: 10 });
    if (pl > 0.01) tube(ctx, [[22, -60], [46 + pl * 30, -60 - pl * 10], [70 + pl * 46, -40 - pl * 6]], 26, C.fur, { w: 5 });
    else oval(ctx, 26, -10, 20, 14, C.fur, { w: 5, n: 10 });
    catFace(ctx, 0, -176 * br, 64, o, t);
  } else if (mode === 'loaf') {
    tube(ctx, [[70, -14], [110, -20], [124, -40]], 22, C.patch, { w: 5 });
    blob(ctx, [[-100, 0], [100, 0], [112, -60], [60, -100], [-60, -100], [-112, -60]], C.fur, { shade: C.furSh, sh: [-10, -8], w: 6 });
    oval(ctx, 40, -66, 34, 22, C.patch, { line: false });
    catFace(ctx, -40, -112 * br, 60, o, t);
  } else if (mode === 'curl') {
    blob(ctx, [[-130, 0], [0, 6], [130, 0], [140, -48 * br], [80, -88 * br], [-20, -92 * br], [-110, -70 * br]], C.fur, { shade: C.furSh, sh: [-10, -10], w: 6 });
    oval(ctx, 50, -58, 46, 26, C.patch, { line: false, rot: -0.2 });
    catFace(ctx, -70, -58 * br, 56, { ...o, eyes: o.eyes || 'sleep' }, t);
    tube(ctx, [[130, -10], [90, 8], [0, 10], [-60, 4]], 24, C.patch, { w: 5 });
  } else if (mode === 'walk') { // side view, facing right
    const ph = (o.phase || 0) * Math.PI * 2;
    tube(ctx, [[-90, -70], [-130, -110], [-122 + tailSw * 30, -160]], 22, C.patch, { w: 5 });
    for (const [lx, p] of [[-60, 0], [50, Math.PI], [-40, Math.PI], [70, 0]]) {
      const sw = Math.sin(ph + p) * 18, lift = Math.max(0, Math.cos(ph + p)) * 10;
      tube(ctx, [[lx, -60], [lx + sw, -8 - lift]], 26, C.fur, { w: 5 });
    }
    blob(ctx, [[-100, -50], [-80, -110], [40, -118], [100, -84], [96, -40], [20, -32], [-70, -30]], C.fur, { shade: C.furSh, sh: [-8, -8], w: 6 });
    oval(ctx, -20, -96, 40, 18, C.patch, { line: false });
    catFace(ctx, 110, -136, 56, { ...o, look: 0.8 }, t);
  }
  ctx.restore();
}
