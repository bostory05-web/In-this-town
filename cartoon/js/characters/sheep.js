// THE FLOCK — round cream sheep made of cloud-like wool, with long peachy-pink faces, big white eyes, droopy ears and
// thin black legs. Seen in 3/4 side view, facing right (flip: -1 faces left). (x, y) is the ground under the feet.
// drawSheep(ctx, {x, y, s, flip, rot, mode: 'stand'|'walk'|'jump'|'lie'|'sit'|'float', phase (walk cycle),
//   tuck 0..1 (jump legs), bob, squash, lamb (bool: small, big head), wool (colour), tint,
//   head: {tilt, x, y}, eyes: 0 closed .. 0.5 bored .. 1 open .. 1.4 wide, look: [x, y], blink, brow (+ cross / - worried),
//   mouth: 'flat'|'chew'|'smile'|'smirk'|'baa'|'o'|'grin', chew (phase), ear (0 up .. 1 droop), blush, cap (draw fn on head)}, t)
import { blob, oval, stroke, tube, lw, INK } from '../core/ink.js';
import { clamp, hash } from '../core/util.js';

const C = { wool: '#fbf6e6', woolSh: '#dcd3c0', face: '#f1d3c2', faceSh: '#d8ad9b', leg: '#5a4652', hoof: '#2a1f26', ear: '#f1d3c2', earIn: '#e98f9e', eye: '#ffffff', pupil: '#1b1418', cheek: 'rgba(240,130,150,0.45)' };

// Cloud wool: a union of circles. Ink rim first (stroked), then shade fill, then lit fill offset up-left.
function wool(ctx, circles, col, colSh, t, seed = 0) {
  const fr = Math.floor(t * 12);
  const J = circles.map(([x, y, r], i) => [x + (hash(fr * 3.1 + i + seed) - 0.5) * 1.6, y + (hash(fr * 5.7 + i + seed) - 0.5) * 1.6, r]);
  ctx.save();
  ctx.strokeStyle = INK; const w = lw(ctx, 6) * 2;
  ctx.lineWidth = w;
  for (const [x, y, r] of J) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = colSh;
  for (const [x, y, r] of J) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = col;
  for (const [x, y, r] of J) { ctx.beginPath(); ctx.arc(x - r * 0.12, y - r * 0.14, r * 0.86, 0, Math.PI * 2); ctx.fill(); }
  // a few curl marks
  ctx.strokeStyle = 'rgba(160,140,110,0.5)'; lw(ctx, 2.6);
  J.forEach(([x, y, r], i) => { if (i % 3) return; ctx.beginPath(); ctx.arc(x + r * 0.1, y + r * 0.1, r * 0.35, 0.3, 2.2); ctx.stroke(); });
  ctx.restore();
}

function bodyCircles(rx, ry, cy) {
  const out = [];
  const n = 13;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.72, (i % 2 ? 0.36 : 0.42) * ry]);
  }
  out.push([0, cy, ry * 0.9], [-rx * 0.3, cy - ry * 0.1, ry * 0.7], [rx * 0.3, cy - ry * 0.1, ry * 0.7]);
  return out;
}

function leg(ctx, hip, ang, len, knee, col, t) {
  const kx = hip[0] + Math.sin(ang) * len * 0.5 + knee * 8, ky = hip[1] + Math.cos(ang) * len * 0.5;
  const ang2 = ang + knee * 0.9;
  const fx = kx + Math.sin(ang2) * len * 0.5, fy = ky + Math.cos(ang2) * len * 0.5;
  tube(ctx, [hip, [kx, ky], [fx, fy]], 13, col, { w: 4.5 });
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(-ang2);
  blob(ctx, [[-9, -4], [9, -4], [11, 6], [-9, 6]], C.hoof, { tension: 0.4, w: 4 });
  ctx.restore();
}

function face(ctx, o, t, hs) {
  const eyes = o.eyes ?? 1, bl = clamp(o.blink || 0), look = o.look || [0, 0];
  // ears (droopy, sideways)
  const ed = o.ear ?? 0.4;
  for (const [ex, side, sc] of [[-34, -1, 0.85], [26, 1, 1]]) {
    ctx.save(); ctx.translate(ex, -24); ctx.rotate(-side * (1.35 + ed * 0.45) + Math.sin(t * 2 + side) * 0.04);
    oval(ctx, 0, 26 * sc, 11 * sc, 26 * sc, C.ear, { w: 4.5, n: 10 });
    oval(ctx, 0, 28 * sc, 5 * sc, 16 * sc, C.earIn, { line: false, n: 8 });
    ctx.restore();
  }
  // long face, snout down
  blob(ctx, [[-34, -30], [-10, -50], [22, -46], [40, -20], [40, 18], [30, 52], [8, 66], [-16, 60], [-30, 34], [-38, 0]], C.face, { shade: C.faceSh, sh: [-8, -6], w: 5.5 });
  // muzzle: nostrils + mouth
  stroke(ctx, [[2, 42], [6, 46]], 3.2, { color: '#201a20' }); stroke(ctx, [[18, 40], [21, 45]], 3.2, { color: '#201a20' });
  const m = o.mouth || 'flat', chew = Math.sin((o.chew ?? t * 9)) * 6;
  ctx.save(); ctx.strokeStyle = '#1b1418';
  if (m === 'chew') stroke(ctx, [[-2 + chew, 56], [10 + chew, 58 + Math.abs(chew) * 0.3], [22 + chew, 55]], 3.6, { color: '#1b1418' });
  else if (m === 'smile' || m === 'grin') {
    blob(ctx, [[-4, 52], [12, 62], [26, 51], [12, 56]], m === 'grin' ? '#7a2632' : '#2b2128', { tension: 0.6, w: 3.5 });
  } else if (m === 'smirk') stroke(ctx, [[-2, 57], [12, 57], [24, 50]], 3.6, { color: '#1b1418' });
  else if (m === 'baa' || m === 'o') {
    const op = m === 'baa' ? 0.6 + 0.4 * Math.abs(Math.sin(t * 14)) : 0.7;
    oval(ctx, 11, 56, 10, 9 * op + 3, '#7a2632', { w: 4, n: 10 });
  } else stroke(ctx, [[0, 56], [22, 55]], 3.6, { color: '#1b1418' });
  ctx.restore();
  if (o.blush) for (const cx of [-22, 32]) { ctx.fillStyle = C.cheek; ctx.globalAlpha = o.blush; ctx.beginPath(); ctx.ellipse(cx, 26, 9, 6, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  // eyes (3/4: far eye smaller)
  for (const [ex, ey, r] of [[-14, -14, 13], [16, -14, 15]]) {
    const R = r * (eyes > 1 ? eyes : 1);
    if (eyes <= 0.05 || bl > 0.9) { stroke(ctx, [[ex - R * 0.8, ey + 2], [ex, ey + R * 0.45], [ex + R * 0.8, ey + 2]], 4); continue; }
    oval(ctx, ex, ey, R, R * 1.1, C.eye, { w: 4, n: 10 });
    ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, R, R * 1.1, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = C.pupil; ctx.beginPath(); ctx.arc(ex + look[0] * R * 0.45, ey + look[1] * R * 0.45 + 2, R * 0.48, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look[0] * R * 0.45 - R * 0.17, ey + look[1] * R * 0.45 - R * 0.15, R * 0.15, 0, 7); ctx.fill();
    // lids: bored sheep have heavy lids
    const open = Math.min(1, eyes) * (1 - bl);
    const lidY = ey - R * 1.1 + (1 - open) * R * 2.0;
    ctx.fillStyle = C.face; ctx.fillRect(ex - R - 2, ey - R * 1.2 - 2, R * 2 + 4, lidY - (ey - R * 1.2 - 2));
    ctx.restore();
    if (open < 0.97) stroke(ctx, [[ex - R, lidY], [ex + R, lidY]], 3.4, { color: '#1b1418' });
    // brows (wool-white, on a dark face they read well)
    const br = o.brow || 0;
    const side = ex < 0 ? -1 : 1;
    stroke(ctx, [[ex - R * 0.9, ey - R * 1.35 - side * br * 5], [ex + R * 0.9, ey - R * 1.35 + side * br * 5]], 4.2, { color: '#5a3b33' });
  }
  // wool fringe on top
  wool(ctx, [[-20, -48, 15], [0, -56, 17], [20, -50, 14]], C.wool, C.woolSh, t, 7);
}

export function drawSheep(ctx, o, t = 0) {
  const s = (o.s ?? 1) * (o.lamb ? 0.62 : 1), flip = o.flip || 1, mode = o.mode || 'stand';
  const hs = o.lamb ? 1.35 : 1;
  const woolC = o.wool || C.wool, woolSh = o.woolSh || C.woolSh;
  ctx.save(); ctx.translate(o.x || 0, o.y || 0);
  ctx.save(); ctx.fillStyle = 'rgba(20,20,50,0.18)'; ctx.beginPath(); ctx.ellipse(0, 2, 110 * s, 13 * s, 0, 0, 7); if (mode !== 'float' && mode !== 'jump' && o.shadow !== false) ctx.fill(); ctx.restore();
  ctx.scale(s * flip, s); if (o.rot) ctx.rotate(o.rot);
  const sq = o.squash || 1; ctx.scale(1 / Math.sqrt(sq), sq);
  const ph = o.phase ?? 0;
  const low = mode === 'lie' ? 58 : mode === 'sit' ? 44 : 0;
  const bob = (o.bob || 0) + (mode === 'walk' ? -Math.abs(Math.sin(ph * Math.PI)) * 7 : 0) + low + (mode === 'float' ? Math.sin(t * 1.6 + (o.seed || 0)) * 6 : 0);
  const legLen = o.lamb ? 82 : 66, bodyY = -legLen - 52 + bob;
  const tuck = mode === 'jump' ? clamp(o.tuck ?? 1) : 0;
  const breathe = Math.sin(t * 2.2 + (o.seed || 0)) * (mode === 'lie' ? 3 : 1.5);
  // legs: [x, swingSign]
  const legsOn = mode !== 'lie' && mode !== 'sit';
  const sw = (i) => mode === 'walk' ? Math.sin(ph * Math.PI * 2 + (i % 2 ? Math.PI : 0)) * 0.45 : mode === 'float' ? Math.sin(t * 2 + i) * 0.12 : 0;
  const hipY = bodyY + 34;
  const L = [[-54, 0], [-28, 1], [40, 2], [64, 3]];
  const legAng = (x, i) => (x < 0 ? 1 : -1) * tuck * 1.15 + sw(i);
  if (legsOn) for (const [x, i] of [L[1], L[3]]) leg(ctx, [x + 6, hipY - 4], legAng(x, i), legLen, tuck * (x < 0 ? -0.9 : 0.9), '#5a5060', t);
  // tail puff
  wool(ctx, [[-96, bodyY - 18 + Math.sin(t * 5 + (o.seed || 0)) * (o.wag || 0) * 6, 16]], woolC, woolSh, t, 3);
  // body
  ctx.save(); ctx.translate(0, bodyY); ctx.scale(1, 1 + breathe * 0.01);
  wool(ctx, bodyCircles(102, 70, 0), woolC, woolSh, t, o.seed || 0);
  ctx.restore();
  if (legsOn) for (const [x, i] of [L[0], L[2]]) leg(ctx, [x, hipY], legAng(x, i), legLen, tuck * (x < 0 ? -0.9 : 0.9), C.leg, t);
  if (!legsOn) for (const x of [-40, 56]) { ctx.save(); ctx.translate(x, bodyY + 64); blob(ctx, [[-14, -2], [14, -2], [16, 8], [-14, 8]], C.hoof, { tension: 0.4, w: 4 }); ctx.restore(); }
  // head
  const H = o.head || {};
  ctx.save(); ctx.translate(96 + (H.x || 0), bodyY - 46 + (H.y || 0) - (o.lamb ? 10 : 0)); ctx.rotate(H.tilt || 0); ctx.scale(hs, hs);
  face(ctx, o, t, hs);
  if (o.cap) o.cap(ctx, t);
  ctx.restore();
  if (o.after) o.after(ctx, bodyY);
  ctx.restore();
}

// where the head is (world), for props such as a nightcap held in the teeth
export function sheepMouth(o) {
  const s = (o.s ?? 1) * (o.lamb ? 0.62 : 1), flip = o.flip || 1, hs = o.lamb ? 1.35 : 1;
  const mode = o.mode || 'stand', low = mode === 'lie' ? 58 : mode === 'sit' ? 44 : 0;
  const legLen = o.lamb ? 82 : 66, bodyY = -legLen - 52 + low + (o.bob || 0);
  const H = o.head || {};
  const hx = 96 + (H.x || 0), hy = bodyY - 46 + (H.y || 0) - (o.lamb ? 10 : 0);
  const a = H.tilt || 0, mx = 11 * hs, my = 58 * hs;
  const px = hx + mx * Math.cos(a) - my * Math.sin(a), py = hy + mx * Math.sin(a) + my * Math.cos(a);
  return [(o.x || 0) + px * s * flip, (o.y || 0) + py * s];
}
