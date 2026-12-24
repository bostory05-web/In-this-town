// The cartoon body (Ep19 on): one skeleton for everyone, in metres, y up, drawn facing RIGHT (dir -1 mirrors it).
// Torso, coats and belts live on a bendable spine; heads turn (features slide round the skull); real hands with fingers.
import { clamp, lerp, noise1, smooth } from '../util.js';
import { mix, mixHex, alpha, spline, cloud } from './pen.js';
import { CAST } from './cast.js';

export const HANDS = { // [index, middle, little: 0 straight .. 1 folded, spread, thumb out]
  rest: [0.38, 0.45, 0.55, 0.12, 0.25], open: [0.05, 0.05, 0.1, 0.42, 0.9], flat: [0.04, 0.04, 0.06, 0.06, 0.35], fist: [1, 1, 1, 0, 0.1], point: [0, 1, 1, 0.05, 0.15],
  grip: [0.86, 0.88, 0.9, 0, 0.5], claw: [0.45, 0.4, 0.45, 0.45, 0.8], pinch: [0.62, 0.75, 0.85, 0.05, 0.55], thumb: [1, 1, 1, 0, 1.3],
};
export const FACES = {
  neutral: { smile: 0.22, lid: 0.07 }, happy: { smile: 0.8, low: 0.22, bh: 0.25 }, grin: { smile: 1, open: 0.34, teeth: 1, low: 0.3, bh: 0.35, wide: 1.2 }, laugh: { lid: 1, arc: 1, smile: 1, open: 0.8, bh: 0.5, wide: 1.15 },
  shock: { bh: 1, lid: -0.3, pup: 0.55, open: 0.8, round: 0.8, wide: 0.75 }, scared: { bh: 0.6, ba: -0.8, pup: 0.55, smile: -0.7, teeth: 1, open: 0.24, lid: -0.2, wide: 1.15, sweat: 1 },
  angry: { ba: 0.95, bh: -0.55, lid: 0.22, smile: -0.7 }, sus: { ba: 0.35, bas: 0.75, lid: 0.38, smile: -0.25, skew: 0.5 }, sad: { ba: -0.85, bh: 0.1, smile: -0.7, lid: 0.25 },
  greedy: { pup: 1.3, bh: 0.6, smile: 1, open: 0.3, teeth: 0.8, gold: 1, wide: 1.2 }, proud: { lid: 0.32, bh: 0.35, smile: 0.55, skew: 0.35 }, sleep: { lid: 1, bh: 0.1, smile: 0.1 },
  set: { ba: 0.6, lid: 0.14, smile: 0.12 }, awe: { bh: 0.8, lid: -0.2, open: 0.3, round: 0.5, wide: 0.8, pup: 1.1 }, deadpan: { lid: 0.42, smile: -0.12 }, pain: { lid: 0.85, ba: -0.7, bh: -0.2, smile: -0.8, open: 0.2, teeth: 1, wide: 1.15 }, smirk: { smile: 0.55, skew: 0.8, lid: 0.3, bas: 0.5 },
};
const F0 = { bh: 0, ba: 0, bas: 0, lid: 0.05, low: 0, pup: 1, smile: 0.12, open: 0, wide: 1, round: 0, teeth: 0, skew: 0, arc: 0, gold: 0, sweat: 0 };
export const face = (n, k = 1, extra = {}) => { const o = { ...F0 }, f = FACES[n] || {}; for (const q in f) o[q] = lerp(F0[q], f[q], k); return { ...o, ...extra }; };
export const POSE = {
  x: 0, y: 0, rot: 0, sx: 1, sy: 1, turn: 0.55, hip: 0, hx: 0, lean: 0, bend: 0, breath: 0, yaw: 0.45, pitch: 0, roll: 0, neck: 0,
  nA: { a: -0.12, e: 0.22, w: 0, h: HANDS.rest, ik: 0, x: 0, y: 0, bs: -1, front: 1 }, fA: { a: 0.12, e: 0.25, w: 0, h: HANDS.rest, ik: 0, x: 0, y: 0, bs: -1, front: 0 },
  nF: { x: -0.1, y: 0, r: 0 }, fF: { x: 0.1, y: 0, r: 0 }, lx: 0, ly: 0, blink: 0, face: face('neutral'), mo: 0, mr: 0,
};

const dir = (a) => [Math.sin(a), -Math.cos(a)]; // 0 = hanging down, + = forward
function ik(ax, ay, tx, ty, l1, l2, s) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy) || 1e-5; const m = l1 + l2 - 0.002; if (d > m) { dx *= m / d; dy *= m / d; d = m; } d = Math.max(d, Math.abs(l1 - l2) + 0.004);
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), b = Math.atan2(dy, dx), a = b + s * Math.acos(c);
  return { jx: ax + Math.cos(a) * l1, jy: ay + Math.sin(a) * l1, ex: ax + dx, ey: ay + dy };
}

// where everything is, without drawing: used for drawing, for props in the hands and for the follow-through
export function solve(id, P) {
  const C = CAST[id], tn = P.turn, hipY = C.hip + P.hip, H = [P.hx, hipY];
  const L = C.torso * (1 + P.breath * 0.012), d = [Math.sin(P.lean), Math.cos(P.lean)], nrm = [d[1], -d[0]];
  const p2 = [H[0] + d[0] * L, H[1] + d[1] * L], p1 = [H[0] + d[0] * L * 0.5 + nrm[0] * P.bend * L * 0.3, H[1] + d[1] * L * 0.5 + nrm[1] * P.bend * L * 0.3];
  const pr = C.body, ws = (tab, v) => { const x = clamp(v) * 5, i = Math.min(4, Math.floor(x)), f = x - i, g = f * f * (3 - 2 * f); return lerp(tab[i], tab[i + 1], g); };
  const T = (u, v) => { // u -1 (back edge) .. 1 (front edge), v 0 hip .. 1 neck
    const q = 1 - v, x = q * q * H[0] + 2 * q * v * p1[0] + v * v * p2[0], y = q * q * H[1] + 2 * q * v * p1[1] + v * v * p2[1];
    let tx = 2 * q * (p1[0] - H[0]) + 2 * v * (p2[0] - p1[0]), ty = 2 * q * (p1[1] - H[1]) + 2 * v * (p2[1] - p1[1]); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const b = 1 + P.breath * 0.02 * smooth(0.2, 0.7, v), w = (u > 0 ? lerp(ws(pr.f, v), ws(pr.pf, v), tn) : lerp(ws(pr.f, v), ws(pr.pb, v), tn)) * b;
    return [x + ty * u * w, y - tx * u * w];
  };
  const nS = T(lerp(-0.84, -0.2, tn), C.shV ?? 0.87), fS = T(lerp(0.84, 0.42, tn), C.shV ?? 0.87);
  const N = T(0, 1), hr = C.headR, na = P.lean * 0.5 + P.neck, head = [N[0] + Math.sin(na) * (C.neck + hr * 0.82) + tn * hr * 0.12, N[1] + Math.cos(na) * (C.neck + hr * 0.82)];
  const arm = (A, S) => {
    const [d1x, d1y] = dir(A.a + P.lean * 0.6), ex = S[0] + d1x * C.armU, ey = S[1] + d1y * C.armU, [d2x, d2y] = dir(A.a + A.e + P.lean * 0.6);
    let r = { jx: ex, jy: ey, ex: ex + d2x * C.armL, ey: ey + d2y * C.armL };
    if (A.ik > 0.001) { const q = ik(S[0], S[1], A.x, A.y, C.armU, C.armL, A.bs); const k = A.ik; r = { jx: lerp(r.jx, q.jx, k), jy: lerp(r.jy, q.jy, k), ex: lerp(r.ex, q.ex, k), ey: lerp(r.ey, q.ey, k) }; }
    return { S, J: [r.jx, r.jy], W: [r.ex, r.ey], ang: Math.atan2(r.ey - r.jy, r.ex - r.jx) + A.w };
  };
  const nH = [H[0] + lerp(-C.hipW * 0.52, -0.03, tn), hipY + 0.01], fH = [H[0] + lerp(C.hipW * 0.52, 0.05, tn), hipY + 0.01];
  const leg = (F, h) => { const an = [F.x + P.hx * 0, F.y + C.ankle + Math.max(0, -Math.sin(F.r)) * 0.09]; const q = ik(h[0], h[1], an[0] - Math.sin(F.r) * 0.02, an[1], C.hip * 0.5, C.hip * 0.5 - C.ankle + 0.015, 1); return { H: h, J: [q.jx, q.jy], A: [q.ex, q.ey], r: F.r }; };
  return { C, H, T, N, head, nS, fS, nA: arm(P.nA, nS), fA: arm(P.fA, fS), nL: leg(P.nF, nH), fL: leg(P.fF, fH) };
}
export const handPoint = (q, k = 0.09) => [q.W[0] + Math.cos(q.ang) * k, q.W[1] + Math.sin(q.ang) * k];

export function hand(pen, C, q, h, near, scale = 1) {
  const s = (C.hand ?? 0.1) * scale, skin = C.skin, col = mix(skin, pen.ink, 0.8), sg = near ? 1 : 1;
  pen.push(q.W[0], q.W[1], q.ang, s, s * sg); const S0 = pen.S; pen.S *= s;
  const [c0, c1, c2, sp, th] = h, fold = (c0 + c1 + c2) / 3;
  const fin = (i, c, b, dy) => { // a finger: two bones that fold back over the palm
    const a = (1 - i) * sp * 0.75, k = 1 - 0.45 * c, x = 0.5, y = dy, l = [1, 1.08, 0.86][i], a1 = a + c * 0.35, x1 = x + Math.cos(a1) * 0.33 * k * l, y1 = y + Math.sin(a1) * 0.33 * k * l, a2 = a1 + c * 1.35, x2 = x1 + Math.cos(a2) * 0.28 * k * l, y2 = y1 + Math.sin(a2) * 0.28 * k * l;
    pen.tube([[x - 0.12, y], [x1, y1], [x2, y2]], [0.13, 0.128, 0.105], { fill: skin, col, w: 0.72, shade: 0.5, rim: 0.4, capS: 0 });
  };
  const thumb = () => { const a = 0.35 + th * 0.75, x1 = 0.16 + Math.cos(a) * 0.3, y1 = 0.2 + Math.sin(a) * 0.3, a2 = a - 0.45 + th * 0.12; pen.tube([[0.08, 0.1], [x1, y1], [x1 + Math.cos(a2) * 0.26, y1 + Math.sin(a2) * 0.26]], [0.14, 0.12, 0.095], { fill: skin, col, w: 0.72, shade: 0.4, rim: 0.4, capS: 0 }); };
  if (fold > 0.72) thumb();
  if (c2 < 0.7) fin(2, c2, 0, -0.17);
  if (c1 < 0.7) fin(1, c1, 0, 0.02);
  if (c0 < 0.7) fin(0, c0, 0, 0.2);
  const pal = fold > 0.72 ? [[-0.1, 0.17], [0.2, 0.31], [0.52, 0.33], [0.7, 0.2], [0.72, -0.05], [0.62, -0.27], [0.3, -0.3], [-0.1, -0.17]] : [[-0.1, 0.17], [0.2, 0.28], [0.5, 0.3], [0.6, 0.15], [0.6, -0.12], [0.5, -0.27], [0.2, -0.26], [-0.1, -0.17]];
  pen.shape(pal, { fill: skin, col, w: 0.8, shade: 0.5, rim: 0.4 });
  if (fold > 0.72) { for (const y of [0.12, -0.08]) pen.line([[0.68, y], [0.5, y + 0.01], [0.4, y - 0.02]], { w: 0.6, col }); if (c0 < 0.7) fin(0, c0, 0, 0.2); } else { const k = 0.5; pen.ctx.fillStyle = skin; pen.ctx.beginPath(); pen.ctx.ellipse(0.5, 0.01, 0.12, 0.25, 0, 0, 7); pen.ctx.fill(); }
  if (fold <= 0.72) thumb();
  else { const y = 0.3; pen.tube([[0.12, 0.2], [0.34, 0.33 + th * 0.12], [0.56, 0.26 + th * 0.3]], [0.13, 0.11, 0.09], { fill: skin, col, w: 0.72, shade: 0.4, rim: 0.4, capS: 0 }); }
  pen.S = S0; pen.pop();
}

function drawArm(pen, C, q, h, near, id) {
  const sl = C.sleeve, w = C.armW, k = near ? 1 : 0.96, fill = near ? sl : mixHex(sl, '#241a3a', 0.16);
  const mid = [q.J[0], q.J[1]], bare = C.bareArm;
  hand(pen, C, q, h, near);
  const c1 = [lerp(q.S[0], mid[0], 0.8), lerp(q.S[1], mid[1], 0.8)], c2 = [lerp(mid[0], q.W[0], 0.2), lerp(mid[1], q.W[1], 0.2)], cm = [(c1[0] + c2[0]) / 4 + mid[0] / 2, (c1[1] + c2[1]) / 4 + mid[1] / 2];
  const P = [q.S, [lerp(q.S[0], mid[0], 0.45), lerp(q.S[1], mid[1], 0.45)], c1, cm, c2, [lerp(mid[0], q.W[0], 0.6), lerp(mid[1], q.W[1], 0.6)], q.W];
  if (bare) { pen.tube(P, [w * 1.05, w, w * 0.92, w * 0.88, w * 0.9, w * 0.82, w * 0.55], { fill: near ? C.skin : mixHex(C.skin, '#241a3a', 0.12), open: true, capS: 1 }); if (C.sleeve !== C.skin) pen.tube([q.S, [lerp(q.S[0], mid[0], 0.35), lerp(q.S[1], mid[1], 0.35)], [lerp(q.S[0], mid[0], 0.72), lerp(q.S[1], mid[1], 0.72)]], [w * 1.12, w * 1.2, w * 1.32], { fill, open: true, capE: 0 }); }
  else pen.tube(P, [w * 1.12, w * 1.05, w * 0.96, w * 0.95, w * 0.95, w * 0.9, w * 0.82], { fill, open: true });
  // elbow crease
  const bend = Math.abs(Math.atan2(q.W[1] - mid[1], q.W[0] - mid[0]) - Math.atan2(mid[1] - q.S[1], mid[0] - q.S[0])); const b = bend > Math.PI ? 2 * Math.PI - bend : bend;
  if (b > 0.7) { const mx = (q.S[0] + q.W[0]) / 2 - mid[0], my = (q.S[1] + q.W[1]) / 2 - mid[1], l = Math.hypot(mx, my) || 1, x = mid[0] + mx / l * w * 0.75, y = mid[1] + my / l * w * 0.75; pen.line([[x, y], [mid[0] + mx / l * w * 0.1 + my / l * w * 0.35, mid[1] + my / l * w * 0.1 - mx / l * w * 0.35]], { w: 0.6, col: mix(bare ? C.skin : sl, pen.ink, 0.7) }); }
  if (C.cuff) { const dx = Math.cos(q.ang), dy = Math.sin(q.ang), x = q.W[0], y = q.W[1], c = C.cuff, cw = w * (c.w ?? 1.25), len = c.len ?? 0.06, A = Math.atan2(q.W[1] - mid[1], q.W[0] - mid[0]), ex = Math.cos(A), ey = Math.sin(A);
    if (c.lace) pen.tube([[x - ex * 0.01, y - ey * 0.01], [x + ex * 0.028, y + ey * 0.028]], [w * 0.8, w * 0.95], { fill: c.lace, w: 0.7, capS: 0, capE: 0 });
    pen.shape([[x - ex * len - ey * cw * 0.86, y - ey * len + ex * cw * 0.86, 1], [x + ex * 0.008 - ey * cw, y + ey * 0.008 + ex * cw, 1], [x + ex * 0.02, y + ey * 0.02], [x + ex * 0.008 + ey * cw, y + ey * 0.008 - ex * cw, 1], [x - ex * len + ey * cw * 0.86, y - ey * len - ex * cw * 0.86, 1]], { fill: near ? c.col : mixHex(c.col, '#241a3a', 0.16), w: 0.9 });
    if (c.trim) pen.line([[x - ex * (len - 0.012) - ey * cw * 0.86, y - ey * (len - 0.012) + ex * cw * 0.86], [x - ex * (len - 0.02), y - ey * (len - 0.02)], [x - ex * (len - 0.012) + ey * cw * 0.86, y - ey * (len - 0.012) - ex * cw * 0.86]], { w: 1.5, col: c.trim, ta: 0, tb: 0 });
  }
  if (C.wrist) pen.tube([[lerp(q.W[0], mid[0], 0.12), lerp(q.W[1], mid[1], 0.12)], [lerp(q.W[0], mid[0], 0.02), lerp(q.W[1], mid[1], 0.02)]], [w * 0.7, w * 0.66], { fill: C.wrist, w: 0.7, capS: 0, capE: 0 });
}

function drawLeg(pen, C, q, near, turn, dg) {
  const w = C.legW, dk = (c) => near ? c : mixHex(c, '#241a3a', 0.18), J = q.J, A = q.A, H = q.H;
  const at = (k) => k < 0.5 ? [lerp(H[0], J[0], k * 2), lerp(H[1], J[1], k * 2)] : [lerp(J[0], A[0], k * 2 - 1), lerp(J[1], A[1], k * 2 - 1)];
  const sgn = turn < 0.25 && near ? -1 : 1, fl = lerp(0.56, 1, smooth(0.05, 0.5, turn)) * C.foot, B = C.boot;
  const foot = () => { pen.push(A[0], A[1], q.r, sgn, 1); const an = C.ankle, t = B.toe ?? 0; const bx = -0.05 - (B.heel ? 0.004 : 0);
    if (C.bareFoot) pen.shape([[bx, 0.02], [-0.045, -an * 0.55], [-0.055, -an + 0.004], [fl * 0.35, -an + 0.002], [fl * 0.86, -an + 0.002], [fl * 0.9, -an + 0.026], [fl * 0.55, -an * 0.42], [0.052, 0.012]], { fill: dk(C.skin), w: 0.9 });
    else { pen.shape([[-0.052, 0.05], [-0.052, -an * 0.5], [-0.064, -an + 0.012, 1], [fl * 0.4, -an + 0.01], [fl * 0.92, -an + 0.01, 1], [fl * (1 + t), -an + 0.045 + t * 0.12], [fl * 0.78, -an * 0.32], [0.06, 0.03], [0.055, 0.05]], { fill: dk(B.col), w: 0.95 });
      pen.shape([[-0.066, -an + 0.016, 1], [-0.064, -an - 0.004, 1], [-0.02, -an - 0.004, 1], [-0.012, -an + 0.006, 1], [fl * 0.94, -an + 0.0, 1], [fl * 0.95, -an + 0.016, 1]], { fill: dk(mixHex(B.col, '#120a10', 0.5)), w: 0.6, shade: 0, rim: 0 });
      if (B.buckle) pen.shape([[fl * 0.42, -an * 0.36, 1], [fl * 0.6, -an * 0.42, 1], [fl * 0.64, -an * 0.62, 1], [fl * 0.44, -an * 0.56, 1]], { fill: '#e8b93c', w: 0.6 }); }
    pen.pop(); };
  const kH = [H[0], H[1] + 0.03];
  if (C.shorts) { foot(); pen.tube([at(0.38), at(0.5), at(0.75), A], [w * 0.62, w * 0.6, w * 0.66, w * 0.5], { fill: dk(C.skin), w: 0.95, open: true }); if (C.sock) pen.tube([at(0.78), at(0.88), A], [w * 0.72, w * 0.68, w * 0.62], { fill: dk(C.sock), w: 0.8 });
    pen.tube([kH, at(0.2), at(0.46)], [w * 1.05, w * 1.06, w * 1.12], { fill: dk(C.trousers), open: true, capE: 0 }); const k = at(0.46), k2 = at(0.42), dx = k[0] - k2[0], dy = k[1] - k2[1], l = Math.hypot(dx, dy) || 1; pen.line([[k[0] - dy / l * w * 1.1, k[1] + dx / l * w * 1.1], [k[0], k[1] - 0.008], [k[0] + dy / l * w * 1.1, k[1] - dx / l * w * 1.1]], { w: 1, col: mix(C.trousers, pen.ink, 0.84), ta: 0.05, tb: 0.05 }); return; }
  if (C.bareFoot) { foot(); pen.tube([kH, at(0.25), J, at(0.75), A], [w * 1.05, w, w * 0.8, w * 0.82, w * 0.5], { fill: dk(C.legSkin ?? C.skin), open: true }); return; }
  const top = B.top ?? 0.7; // where the boot's shaft starts (0.5 = the knee)
  foot();
  pen.tube([at(top + 0.02), at(lerp(top, 1, 0.5)), [A[0], A[1] - 0.012]], [w * 0.92, w * 0.84, w * 0.66], { fill: dk(B.col), w: 0.95, open: true });
  pen.tube([kH, at(0.25), J, at(Math.max(0.52, top * 0.94)), at(top + 0.04)], [w * 1.1, w * 1.04, w * 0.9, w * 0.9, w * 0.86], { fill: dk(C.trousers), open: true, capE: 0 });
  { const a = at(top - 0.045), b = at(top + 0.045), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], W = w * 1.24; // the folded boot top
    pen.shape([[a[0] + n[0] * W, a[1] + n[1] * W, 1], [a[0], a[1] + 0.006], [a[0] - n[0] * W, a[1] - n[1] * W, 1], [b[0] - n[0] * W * 0.88, b[1] - n[1] * W * 0.88, 1], [b[0], b[1] - 0.01], [b[0] + n[0] * W * 0.88, b[1] + n[1] * W * 0.88, 1]], { fill: dk(mixHex(B.col, '#c79a6a', B.fold ?? 0.18)), w: 0.9 }); }
}

// ---- clothes on the spine -----------------------------------------------------------------------------------------
function outline(T, v0 = 0, uw = 1) { const vs = [0, 0.2, 0.4, 0.6, 0.78, 0.9, 1], P = []; for (const v of vs) if (v >= v0) P.push(T(uw, v)); for (const v of [...vs].reverse()) if (v >= v0) P.push(T(-uw, v)); P[0][2] = 1; P[P.length - 1][2] = 1; return P; }
function skirt(C, k, P, D, cut) { // coat tails: back edge, hem, front edge, swinging with the drag and pushed by the legs
  const { T, nL, fL, H } = k, len = C.coat.len, b = T(-1.02, 0.02), f = T(1.02, 0.02), kn = Math.min(nL.J[0], fL.J[0], nL.A[0] * 0.5 + nL.J[0] * 0.5) - 0.05, kf = Math.max(nL.J[0], fL.J[0]) + 0.04, dx = -D.bx * 0.9, dy = -D.by * 0.5;
  const hy = H[1] - len + dy + Math.abs(dx) * 0.25, bx = Math.min(b[0] - 0.05, kn) + dx, fx = Math.max(f[0] + 0.03, Math.min(kf, f[0] + 0.12)) + dx * 0.7;
  return { b, f, B: [bx, hy], F: [fx, hy + 0.012], m: [(bx + fx) / 2 + dx * 0.1, hy - 0.012] };
}
function torso(pen, id, k, P, D) {
  const { C, T } = k, tn = P.turn, c0 = tn * 0.5, col = (c) => mix(c, pen.ink, 0.84);
  const strp = (u, v0, v1, w, c) => pen.line([T(u, v0), T(u, (v0 + v1) / 2), T(u, v1)], { w, col: c, ta: 0, tb: 0 });
  if (C.top === 'stripes') {
    pen.shape(outline(T), { fill: C.shirt, inside: (c) => { for (let i = 0; i < 9; i++) { const v = 0.03 + i * 0.115, q = []; for (let j = -5; j <= 5; j++) { const u = j / 5 * 1.1; q.push(T(u, v - 0.045 * (1 - (u - c0) * (u - c0)))); } for (let j = 5; j >= -5; j--) { const u = j / 5 * 1.1; q.push(T(u, v + 0.05 - 0.045 * (1 - (u - c0) * (u - c0)))); } pen.path(q); c.fillStyle = C.stripe; c.fill(); } } });
  } else if (C.top === 'poncho') { /* drawn later, over the arms */ pen.shape(outline(T), { fill: C.shirt }); }
  else if (C.top === 'bare') pen.shape(outline(T), { fill: C.skin });
  else {
    pen.shape(outline(T), { fill: C.shirt });
    if (C.vest) { // waistcoat: two panels with a V, buttons on the centre line
      const g = 0.16, V = [T(-1, 0.0), T(-1, 0.2), T(-1, 0.4), T(-1.0, 0.6), T(-0.98, 0.78), T(-0.8, 0.93), T(c0 - 0.42, 0.97), T(c0 - 0.2, 0.78), T(c0, 0.6), T(c0 + 0.2, 0.78), T(Math.min(0.95, c0 + 0.42), 0.97), T(0.9, 0.9), T(1, 0.78), T(1, 0.6), T(1, 0.4), T(1, 0.2), T(1, 0), T(c0, -0.03)];
      V[0][2] = V[6][2] = V[8][2] = V[10][2] = V[16][2] = 1; pen.shape(V, { fill: C.vest, w: 0.9 });
      strp(c0, 0.0, 0.58, 0.8, col(C.vest)); for (const v of [0.12, 0.27, 0.42, 0.55]) { const q = T(c0 + 0.06, v); pen.dot(q[0], q[1], 0.0085, C.buttons ?? '#e8b93c'); }
    }
  }
  if (C.belly) { const a = T(c0 + 0.12, 0.28); pen.line([[a[0] - 0.012, a[1]], [a[0], a[1] - 0.012], [a[0] + 0.012, a[1]]], { w: 0.7, col: alpha(C.stripe ?? pen.ink, 0.5) }); }
  if (C.sash) { const v = C.sash.v ?? 0.04, h = C.sash.h ?? 0.13; pen.shape([[...T(-1.04, v), 1], T(c0 * 0.6, v - 0.05), [...T(1.04, v), 1], [...T(1.04, v + h), 1], T(c0 * 0.6, v + h - 0.05), [...T(-1.04, v + h), 1]], { fill: C.sash.col, w: 0.9, shade: 0.7 });
    if (C.sash.buckle) { const a = T(c0 - 0.17, v - 0.02), b = T(c0 + 0.17, v - 0.02), d = T(c0 + 0.17, v + h - 0.03), e = T(c0 - 0.17, v + h - 0.03); pen.shape([[...a, 1], [...b, 1], [...d, 1], [...e, 1]], { fill: '#e8b93c', w: 0.8 }); const m = (p, q, s) => [lerp(p[0], q[0], s), lerp(p[1], q[1], s)]; pen.shape([[...m(a, d, 0.28), 1], [...m(b, e, 0.28), 1], [...m(d, a, 0.28), 1], [...m(e, b, 0.28), 1]], { fill: C.sash.col, w: 0.6, shade: 0, rim: 0 }); }
    if (C.sash.tail) { const a = T(c0 - 0.5, v + h * 0.5); pen.tube([a, [a[0] - D.bx * 0.4 - 0.01, a[1] - 0.09], [a[0] - D.bx * 0.9 - 0.02, a[1] - 0.2 - D.by * 0.3]], [0.022, 0.03, 0.04], { fill: C.sash.col, w: 0.8, capE: 0 }); } }
  if (C.armour) { pen.shape([T(-1.03, 0.1), T(-1.05, 0.45), T(-1.0, 0.8), T(-0.6, 0.97), T(c0, 0.93), T(0.75, 0.95), T(1.05, 0.75), T(1.08, 0.45), T(1.04, 0.1), T(c0, 0.02)], { fill: C.armour }); strp(c0, 0.03, 0.9, 0.7, col(C.armour)); pen.line([T(-1, 0.25), T(c0, 0.18), T(1, 0.25)], { w: 0.7, col: col(C.armour), ta: 0, tb: 0 }); }
}
function coatBack(pen, k, P, D) { const { C, T } = k; if (!C.coat) return; const s = skirt(C, k, P, D); pen.shape([[...T(-1.03, 0.25), 1], s.b, s.B, s.m, s.F, s.f, [...T(1.03, 0.25), 1]].map((p, i) => i === 2 || i === 4 ? [p[0], p[1], 1] : p), { fill: mixHex(C.coat.col, '#1a1030', 0.38), w: 0.9 }); }
function coatFront(pen, k, P, D) { // the two front panels, open down the middle, lapels, gold edge
  const { C, T } = k; if (!C.coat) return; const tn = P.turn, c0 = tn * 0.5, g = C.coat.gap ?? 0.34, s = skirt(C, k, P, D), cc = C.coat, tr = cc.trim;
  const panel = (e, side) => { // side -1 the back panel (seen on the left), 1 the far front panel
    const inner = clamp(c0 + side * g * lerp(1, 0.8, tn), -0.98, 0.98), hem = side < 0 ? s.B : s.F, wd = Math.abs(s.F[0] - s.B[0]), ih = [lerp(s.B[0], s.F[0], clamp((inner + 1) / 2)) + side * wd * 0.05, lerp(s.B[1], s.F[1], 0.5) - 0.006];
    const E = side * 1.05, O = [[...ih, 1], T(inner, 0.0), T(inner, 0.35), T(inner * 0.98, 0.62), [...T(c0 + side * g * 0.62, 0.97), 1], T(side * 0.42, 1.02), T(side * 0.8, 0.95), T(E, 0.8), T(E, 0.6), T(E, 0.4), T(E, 0.2), T(E, 0.02), [(side < 0 ? s.b : s.f)[0] * 0.5 + hem[0] * 0.5 + side * 0.012, ((side < 0 ? s.b : s.f)[1] + hem[1]) / 2], [hem[0], hem[1], 1], [(hem[0] + ih[0]) / 2, (hem[1] + ih[1]) / 2 - 0.01]];
    pen.shape(O, { fill: side > 0 && tn > 0.35 ? mixHex(cc.col, '#1a1030', 0.12) : cc.col });
    if (tr) { pen.line([ih, T(inner, 0.0), T(inner, 0.35), T(inner * 0.98, 0.62), T(c0 + side * g * 0.62, 0.97)].map((p) => [p[0] + side * 0.012, p[1]]), { w: 2.2, col: tr, ta: 0, tb: 0 }); pen.line([[hem[0], hem[1] + 0.014], [(hem[0] + ih[0]) / 2, (hem[1] + ih[1]) / 2 + 0.004], [ih[0], ih[1] + 0.014]], { w: 2, col: tr, ta: 0, tb: 0 }); }
    if (cc.buttons) for (const v of [0.16, 0.34, 0.52, 0.7]) { const q = T(clamp(inner + side * 0.2, -0.9, 0.9), v); pen.dot(q[0], q[1], 0.0095, cc.buttons); }
    { const u = clamp(inner + side * 0.42, -0.86, 0.9), a = T(u - 0.17, 0.05), b = T(u + 0.17, 0.05); pen.line([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.012], b], { w: tr ? 1.5 : 0.8, col: tr ?? mix(cc.col, pen.ink, 0.7), ta: 0, tb: 0 }); }
  };
  panel(k, 1); panel(k, -1);
}
function poncho(pen, k, P, D) { const { C, T, H } = k, tn = P.turn, l = C.poncho.len, dx = -D.bx * 0.6; const N = T(0, 1), nw = k.nA.W, fw = k.fA.W, lx = Math.min(T(-1, 0.4)[0] - 0.1, nw[0] - 0.02) + dx, rx = Math.max(T(1, 0.4)[0] + 0.07, Math.min(fw[0] + 0.02, T(1, 0.4)[0] + 0.24)) + dx, y = H[1] - l;
  const poly = [[N[0] - 0.045, N[1] + 0.02, 1], T(-0.95, 0.93), [Math.min(T(-1.1, 0.6)[0], lx + 0.03), T(-1, 0.55)[1]], [lx, y + 0.02, 1], [lerp(lx, rx, 0.25), y - 0.02], [lerp(lx, rx, 0.5), y + 0.004], [lerp(lx, rx, 0.75), y - 0.018], [rx, y + 0.025, 1], [Math.max(T(1.1, 0.6)[0], rx - 0.03), T(1, 0.55)[1]], T(0.95, 0.93), [N[0] + 0.05, N[1] + 0.02, 1]];
  pen.shape(poly, { fill: C.poncho.col, inside: (c) => { const band = (h, w, col2) => { c.beginPath(); c.moveTo(lx - 0.2, y + h); c.quadraticCurveTo((lx + rx) / 2, y + h - 0.045, rx + 0.2, y + h); c.lineTo(rx + 0.2, y + h + w); c.quadraticCurveTo((lx + rx) / 2, y + h + w - 0.045, lx - 0.2, y + h + w); c.closePath(); c.fillStyle = col2; c.fill(); }; for (const [h, w, col2] of C.poncho.bands) band(h, w, col2); } });
  pen.line([[N[0] + tn * 0.05, N[1] - 0.05], [lerp(lx, rx, 0.52), y + l * 0.5], [lerp(lx, rx, 0.55), y + 0.03]], { w: 0.6, col: mix(C.poncho.col, pen.ink, 0.5) }); pen.line([T(-0.7, 0.8), [lerp(lx, rx, 0.22), y + l * 0.4], [lerp(lx, rx, 0.24), y + 0.04]], { w: 0.5, col: mix(C.poncho.col, pen.ink, 0.5) }); }

// ---- the head -----------------------------------------------------------------------------------------------------
const SK_F = [[0, 1.02], [0.6, 0.86], [0.92, 0.42], [0.95, -0.06], [0.86, -0.5], [0.52, -0.9], [0, -1.04], [-0.52, -0.9], [-0.86, -0.5], [-0.95, -0.06], [-0.92, 0.42], [-0.6, 0.86]];
const SK_P = [[-0.08, 1.02], [0.52, 0.86], [0.84, 0.44], [0.85, 0.0], [0.84, -0.44], [0.68, -0.86], [0.2, -1.0], [-0.3, -0.78], [-0.7, -0.5], [-1.0, -0.08], [-1.05, 0.42], [-0.7, 0.86]];
export function headFrame(C, P) {
  const y = clamp(P.yaw, -1, 1), th = y * 1.08, ay = Math.abs(y), jw = C.jaw ?? 1, ch = C.chin ?? 0;
  const F = (a, b) => { const an = a * 1.4 + th, r = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(b) * 0.86, 2.2))); return { x: Math.sin(an) * r, y: b + P.pitch * 0.42 * Math.max(-0.2, Math.cos(an)), z: Math.cos(an) }; };
  const skull = SK_F.map((p, i) => { const q = y >= 0 ? SK_P[i] : [-SK_P[(12 - i) % 12][0], SK_P[(12 - i) % 12][1]]; let X = lerp(p[0], q[0], ay), Y = lerp(p[1], q[1], ay); if (Y < -0.3) { X *= jw; Y -= ch * smooth(-0.3, -1, Y); } return [X, Y + (Y < 0 ? P.pitch * 0.1 : 0)]; });
  return { F, th, y, ay, skull };
}
function eye(pen, C, F, a, fc, P, o) {
  const e = F(a, C.eyeY ?? 0.06); if (e.z < 0.12) return; const sq = clamp(e.z * 1.12, 0.2, 1), rx = (C.eyeW ?? 0.2) * sq, big = 1 + Math.max(0, -fc.lid) * 0.35, ry = (C.eyeH ?? 0.27) * big;
  const bl = Math.max(P.blink, 0), lid = clamp(Math.max(fc.lid, 0) + bl, 0, 1), x = e.x, y = e.y, col = pen.ink, near = a < 0;
  if (o.patch) { const c = pen; c.shape([[x - rx * 1.7, y + ry * 0.75], [x, y + ry * 1.0], [x + rx * 1.6, y + ry * 0.75], [x + rx * 1.45, y - ry * 0.5], [x, y - ry * 1.35], [x - rx * 1.5, y - ry * 0.5]], { fill: '#2a2028', rim: 0.5 }); return; }
  if (C.gl) { // a ghost: a dark hollow with a light in it; the lids and the brows still act
    const g = pen.ctx, gx = x + clamp(P.lx, -1, 1) * rx * 0.4 + (1 - sq) * rx * 0.2 * Math.sign(e.x), gy = y + clamp(P.ly, -1, 1) * ry * 0.35; pen.oval(x, y - 0.01, rx * 1.12, ry * 1.0, { fill: C.gl[0], w: 0.9, shade: 0, rim: 0.3 }); if (lid > 0.93) { pen.line([[x - rx * 0.8, y], [x, y - ry * 0.2], [x + rx * 0.8, y]], { w: 1.2, col: C.gl[1] }); return; }
    g.save(); g.beginPath(); g.ellipse(x, y - 0.01, rx * 1.1, ry * 0.98, 0, 0, 7); g.clip(); const r = 0.115 * clamp(fc.pup, 0.55, 1.4), G = g.createRadialGradient(gx, gy, r * 0.3, gx, gy, r * 2.9); G.addColorStop(0, C.gl[1]); G.addColorStop(0.35, alpha(C.gl[1], 0.45)); G.addColorStop(1, alpha(C.gl[1], 0)); g.fillStyle = G; g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2); g.beginPath(); g.ellipse(gx, gy, r * Math.max(0.6, sq), r, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    const T2 = fc.ba * 0.26 * (a > 0 ? 1 : -1), Y = y + ry - lid * ry * 1.9; if (lid > 0.02 || Math.abs(fc.ba) > 0.3) { g.beginPath(); g.moveTo(x - rx * 1.4, y + ry * 1.5); g.lineTo(x + rx * 1.4, y + ry * 1.5); g.lineTo(x + rx * 1.4, Y + T2 * rx * 1.4); g.lineTo(x - rx * 1.4, Y - T2 * rx * 1.4); g.closePath(); g.fillStyle = mixHex(C.skin, '#0a2a30', 0.25); g.fill(); } g.restore(); return; }
  if (lid > 0.93) { const up = fc.arc > 0.5 || fc.smile > 0.7 && fc.low > 0.2 ? 1 : -1; pen.line([[x - rx * 1.05, y - ry * 0.12 * up], [x, y + ry * (up > 0 ? 0.42 : -0.3)], [x + rx * 1.05, y - ry * 0.12 * up]], { w: 1.35, ta: 0.15, tb: 0.15 }); if (C.lashes) for (const s of [0.5, 0.95]) pen.line([[x + rx * s * (near ? -1 : 1), y - ry * 0.1], [x + rx * (s + 0.4) * (near ? -1 : 1), y - ry * 0.05 - 0.05]], { w: 0.9, ta: 0, tb: 0.8 }); return; }
  const c = pen.ctx, E = []; for (let i = 0; i < 22; i++) { const q = i / 22 * Math.PI * 2; E.push([x + Math.cos(q) * rx, y + Math.sin(q) * ry]); }
  pen.path(E); c.fillStyle = C.scl ?? '#fffaf0'; c.fill(); c.save(); pen.path(E); c.clip();
  const lx = clamp(P.lx, -1, 1), ly = clamp(P.ly, -1, 1), pr = 0.125 * clamp(fc.pup, 0.4, 1.4), ix = x + lx * rx * 0.52 + (1 - sq) * rx * 0.25 * Math.sign(e.x), iy = y + ly * ry * 0.45;
  c.fillStyle = 'rgba(70,50,110,0.18)'; c.beginPath(); c.rect(x - rx * 1.2, y - ry * 1.2, rx * 2.4, ry * 2.4); c.ellipse(x, y - ry * 0.3, rx * 1.22, ry * 1.06, 0, 0, 7); c.fill('evenodd'); // the lid's shadow on the eyeball, a crescent
  if (fc.gold > 0.4) { c.beginPath(); c.ellipse(ix, iy, pr * 1.55 * sq, pr * 1.7, 0, 0, 7); c.fillStyle = '#f7bf2c'; c.fill(); c.lineWidth = pr * 0.24; c.strokeStyle = '#a8641a'; c.stroke(); c.beginPath(); c.ellipse(ix, iy, pr * 0.95 * sq, pr * 1.1, 0, 0, 7); c.lineWidth = pr * 0.14; c.stroke(); pen.dot(ix - pr * 0.5, iy + pr * 0.7, pr * 0.34, '#fffbe0'); }
  else { c.beginPath(); c.ellipse(ix, iy, pr * 1.42 * Math.max(0.55, sq), pr * 1.55, 0, 0, 7); c.fillStyle = C.iris ?? '#5a3a22'; c.fill(); c.beginPath(); c.ellipse(ix, iy, pr * 0.95 * Math.max(0.55, sq), pr * 1.08, 0, 0, 7); c.fillStyle = '#1b1016'; c.fill(); pen.dot(ix - pr * 0.42 * pen.mir, iy + pr * 0.62, pr * 0.42, '#ffffff'); pen.dot(ix + pr * 0.5 * pen.mir, iy - pr * 0.55, pr * 0.18, 'rgba(255,255,255,0.7)'); }
  const sk = C.lidCol ?? mixHex(C.skin, '#7a3a4a', 0.14), tilt = fc.ba * 0.26 * (a > 0 ? 1 : -1) + (a < 0 ? 0 : 0), yl = y + ry - lid * ry * 1.9;
  if (lid > 0.02 || Math.abs(fc.ba) > 0.3) { c.beginPath(); c.moveTo(x - rx * 1.4, y + ry * 1.5); c.lineTo(x + rx * 1.4, y + ry * 1.5); c.lineTo(x + rx * 1.4, yl + tilt * rx * 1.4 * 1 - ry * 0.1); c.quadraticCurveTo(x, yl + ry * 0.16, x - rx * 1.4, yl - tilt * rx * 1.4 - ry * 0.1); c.closePath(); c.fillStyle = sk; c.fill(); }
  if (fc.low > 0.02) { const yb = y - ry + fc.low * ry * 1.3; c.beginPath(); c.moveTo(x - rx * 1.4, y - ry * 1.5); c.lineTo(x + rx * 1.4, y - ry * 1.5); c.lineTo(x + rx * 1.4, yb - ry * 0.2); c.quadraticCurveTo(x, yb + ry * 0.3, x - rx * 1.4, yb - ry * 0.2); c.closePath(); c.fillStyle = sk; c.fill(); }
  c.restore();
  pen.strip(E, true, 0.8, mix(C.skin, pen.ink, 0.9), (_, nx, ny) => 0.7);
  { const U = []; const k0 = lid > 0.02 || Math.abs(fc.ba) > 0.3; for (let i = 0; i <= 8; i++) { const s = i / 8 * 2 - 1, xx = x + s * rx * 1.04; const yE = y + ry * Math.sqrt(Math.max(0, 1 - s * s * 0.94)); const yy = k0 ? Math.min(yE, yl + tilt * s * rx + ry * 0.1 * (1 - s * s)) : yE; U.push([xx, Math.max(yy, y - ry * 0.9)]); } pen.line(U, { raw: true, w: C.lashes ? 1.9 : 1.55, ta: 0.2, tb: 0.2 }); // the heavy upper lid
    if (C.lashes) { const s = near && e.x < 0.4 || a < 0 ? 0 : 8, q = U[s], d = s ? 1 : -1; for (const [i, l] of [[0, 1], [1, 0.8]]) { const w = U[s ? 8 - i : i]; pen.line([w, [w[0] + d * 0.085 * l, w[1] + 0.05 * l + i * 0.03]], { w: 1.2, ta: 0, tb: 0.9 }); } } }
  if (C.bags) pen.line([[x - rx * 0.7, y - ry * 1.18], [x + rx * 0.2, y - ry * 1.34], [x + rx * 0.9, y - ry * 1.12]], { w: 0.6, col: mix(C.skin, pen.ink, 0.5) });
}
function brow(pen, C, F, a, fc) {
  const e = F(a, (C.eyeY ?? 0.06) + (C.browY ?? 0.38)); if (e.z < 0.05) return; const sq = clamp(e.z * 1.1, 0.3, 1), w = (C.browL ?? 0.24) * sq, s = a > 0 ? 1 : -1, h = fc.bh * 0.15 + (a < 0 ? fc.bas * 0.16 : -fc.bas * 0.05), an = fc.ba * 0.2 * s;
  const y = e.y + h, x = e.x, c = C.brow ?? C.hair;
  const P = [[x - w, y + -an * 1 - (s < 0 ? 0.03 : 0.0)], [x + w * 0.1 * s, y + 0.05 + Math.max(0, fc.bh) * 0.04], [x + w, y + an - (s > 0 ? 0.03 : 0)]];
  const S = spline(P, false, pen.S, 5), t = (C.browT ?? 0.05); pen.strip(S, false, t * pen.S / (pen.lw * pen.k) * 1.0, c, (q) => { const u = s > 0 ? q : 1 - q; return 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.25 + (1 - u) * 0.6)) - u * 0.3; });
}
function mouth(pen, C, F, fc, P) {
  const op = clamp(Math.max(fc.open, P.mo * 0.95) - 0.02, 0, 1), rd = clamp(Math.max(fc.round * (fc.open > 0.1 ? 1 : 0), P.mr), 0, 1), m = F(0.02, C.mouthY ?? -0.5), sq = clamp(0.42 + 0.58 * m.z, 0.4, 1), w = (C.mouthW ?? 0.34) * fc.wide * sq * lerp(1, 0.58, rd) * (1 + op * 0.06), x = m.x + 0.02, y = m.y, sm = fc.smile, sk = fc.skew * 0.09;
  if (C.mouthPatch) { const g = 0.05 + op * 0.03; pen.shape([[x - w - 0.03, y + 0.06], [x, y + 0.13], [x + w + 0.03, y + 0.06], [x + w * 0.8, y - 0.1 - op * 0.5], [x, y - 0.15 - op * 0.56 - g], [x - w * 0.8, y - 0.1 - op * 0.5]], { fill: C.skin, line: false, shade: 0, rim: 0 }); }
  const L = [x - w, y + sm * 0.12 - sk, 1], R = [x + w, y + sm * 0.12 + sk, 1], c = pen.ctx, ink = C.lip ?? pen.ink;
  if (op < 0.055) { pen.line([L.slice(0, 2), [x, y - sm * 0.1 + 0.01], R.slice(0, 2)], { w: 1.35, col: ink, ta: 0.18, tb: 0.18 }); if (Math.abs(sm) > 0.45) for (const q of [L, R]) { const d = q === L ? -1 : 1; pen.line([[q[0] + d * 0.02, q[1] + 0.05], [q[0] + d * 0.05, q[1]], [q[0] + d * 0.02, q[1] - 0.05]], { w: 0.8, col: ink }); } return; }
  const h = op * 0.52, up = y + 0.03 + op * 0.1 - sm * 0.05 + (rd > 0.4 ? 0.04 : 0), lo = y - h - Math.max(0, sm) * 0.06;
  const O = [L, [x - w * 0.45, up], [x + w * 0.45, up], R, [x + w * 0.62, lerp(y, lo, 0.82)], [x, lo], [x - w * 0.62, lerp(y, lo, 0.82)]];
  pen.shape(O, { fill: '#5a1420', w: 1.05, col: pen.ink, shade: 0, rim: 0, inside: () => { c.beginPath(); c.ellipse(x + 0.02, lo + h * 0.08, w * 0.62, h * 0.42, 0, 0, 7); c.fillStyle = '#e2606a'; c.fill();
    const t = Math.max(fc.teeth, op > 0.25 ? 0.55 : 0.2); c.fillStyle = '#fffaf0'; if (t > 0) { const d = fc.teeth > 0.7 && P.mo < 0.3 ? h * 0.92 : Math.min(0.13, h * 0.34) * (0.6 + t * 0.5); c.beginPath(); c.moveTo(x - w * 1.1, up + 0.2); c.lineTo(x + w * 1.1, up + 0.2); c.lineTo(x + w * 1.1, up - d + sm * 0.06); c.quadraticCurveTo(x, up - d - 0.03, x - w * 1.1, up - d + sm * 0.06); c.closePath(); c.fill(); if (fc.teeth > 0.7 && P.mo < 0.3) { for (let i = -3; i <= 3; i++) pen.line([[x + i * w * 0.27, up + 0.05], [x + i * w * 0.27, lo]], { w: 0.45, col: '#b9a58f', ta: 0, tb: 0 }); pen.line([[x - w, y - h * 0.4], [x, y - h * 0.46], [x + w, y - h * 0.4]], { w: 0.5, col: '#b9a58f', ta: 0, tb: 0 }); } } } });
}
function nose(pen, C, F, H) {
  const n = C.nose, col = mix(C.skin, pen.ink, 0.86), b = F(0, 0.12), t = F(0, n.y ?? -0.14), s = Math.sin(H.th), len = n.len, r = n.r, x = t.x + s * len * 0.8, y = t.y, sd = s >= 0 ? 1 : -1, f = Math.abs(s);
  const under = [t.x + s * 0.06, y - r * 0.9], P = [[b.x + s * 0.04, b.y - 0.02], [lerp(b.x, x, 0.6) + s * 0.05 * (n.hook ?? 0.4), lerp(b.y, y, 0.55) + 0.03], [x + sd * r * f, y + r * 0.35], [x + sd * r * 0.85 * f, y - r * 0.55 - (n.hook ?? 0) * 0.1], [x - sd * r * 0.1, y - r * 0.95 - (n.hook ?? 0) * 0.08], [under[0] - sd * r * 0.5, under[1] + r * 0.1]];
  const c = pen.ctx; pen.path(spline(P, true, pen.S)); c.fillStyle = n.col ?? C.skin; c.fill(); if (n.blush) { c.save(); c.clip(); pen.dot(x, y - r * 0.15, r * 0.85, alpha(n.blush, 0.45)); c.restore(); }
  if (f > 0.25) { pen.line(P, { w: 1.1, col, ta: 0.35, tb: 0.15 }); pen.line([[under[0] - sd * r * 0.2, under[1] + r * 0.3], [under[0] - sd * r * 0.62, under[1] + r * 0.55], [under[0] - sd * r * 0.45, under[1] + r * 1.0]], { w: 0.8, col }); }
  else pen.line([[x - r * 1.0, y + r * 0.1], [x - r * 0.8, y - r * 0.7], [x, y - r * 1.0], [x + r * 0.8, y - r * 0.7], [x + r * 1.0, y + r * 0.1]], { w: 1.1, col });
}
export function head(pen, id, k, P, D) {
  const { C } = k, R = C.headR, H = headFrame(C, P), { F, y: yw } = H, fc = P.face, S0 = pen.S, col = mix(C.skin, pen.ink, 0.86);
  // the neck
  if (!C.noNeck) { const a = k.T(0, 0.96), nx = k.head[0] - Math.sin(P.roll) * R * 0.5 - yw * R * 0.18, ny = k.head[1] - R * 0.62; pen.tube([a, [lerp(a[0], nx, 0.5), lerp(a[1], ny, 0.5)], [nx, ny]], [C.neckW ?? 0.05, (C.neckW ?? 0.05) * 0.9, (C.neckW ?? 0.05) * 0.95], { fill: mixHex(C.skin, '#5a2a4a', 0.12), w: 0.9, capS: 0, capE: 0, sw: 0.03 }); if (C.neckwear) C.neckwear(pen, k, P, D); }
  pen.push(k.head[0], k.head[1], -P.roll, R, R); pen.S = S0 * R;
  const X = { pen, F, H, P, D, C, fc, yw };
  if (C.hairBack) C.hairBack(X);
  const ear = (a) => { const e = F(a, -0.02), front = e.z > 0.12; return { a, e, front }; };
  const ears = [ear(-1.08), ear(1.08)], dEar = (q) => { const s = q.a < 0 ? -1 : 1, x = q.front ? q.e.x : s * 0.93 + yw * 0.1, y = q.e.y; pen.shape([[x - s * 0.06, y + 0.17], [x + s * 0.13, y + 0.2], [x + s * 0.2, y + 0.02], [x + s * 0.1, y - 0.17], [x - s * 0.05, y - 0.16]], { fill: C.skin, col, w: 0.9 }); pen.line([[x + s * 0.02, y + 0.1], [x + s * 0.11, y + 0.06], [x + s * 0.05, y - 0.05]], { w: 0.6, col }); if (C.earring && (q.front || Math.abs(yw) < 0.3)) { const g = pen.ctx, ey = y - 0.27 + D.hy * 0.06, ex = x + s * 0.06 - D.hx * 0.25; g.beginPath(); g.arc(ex, ey, C.earring, 0, 7); g.lineWidth = 0.05; g.strokeStyle = '#7a4a12'; g.stroke(); g.lineWidth = 0.032; g.strokeStyle = '#ffcf4a'; g.stroke(); } };
  if (!C.noEars) for (const q of ears) if (!q.front && q.e.z > -0.75) dEar(q);
  if (!C.noSkull) pen.shape(H.skull, { fill: C.skin, col, shade: 0.75, rim: 0.7, sw: 0.3, rw: 0.09, inside: (c) => { if (C.stubble) { const m = F(0, -0.8); c.save(); c.translate(m.x, m.y - 0.08); c.scale(1.05, 0.74); const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.98); g.addColorStop(0, alpha(C.stubble, 0.42)); g.addColorStop(0.62, alpha(C.stubble, 0.3)); g.addColorStop(1, alpha(C.stubble, 0)); c.fillStyle = g; c.fillRect(-1.4, -1.4, 2.8, 2.8); c.restore(); } // soft on every side: never a straight edge across the face
    if (C.cheek) for (const a of [-0.62, 0.62]) { const e = F(a, -0.3); if (e.z > 0.1) { const g = c.createRadialGradient(e.x, e.y, 0.02, e.x, e.y, 0.27); g.addColorStop(0, alpha(C.cheek, 0.55)); g.addColorStop(1, alpha(C.cheek, 0)); c.fillStyle = g; c.fillRect(e.x - 0.3, e.y - 0.3, 0.6, 0.6); } } } });
  if (C.stubble) for (let i = 0; i < 26; i++) { const a = noise1(i * 3.1 + 5) * 0.75, b = -0.62 - Math.abs(noise1(i * 7.7)) * 0.34, e = F(a, b); if (e.z > 0.2 && Math.abs(a) + 0 > 0.1) pen.line([[e.x, e.y], [e.x + 0.012, e.y - 0.035]], { w: 0.55, col: alpha(C.stubble, 0.9), ta: 0, tb: 0.5 }); }
  if (C.freckles) for (const s of [-1, 1]) for (const [a, b] of [[0.42, -0.24], [0.54, -0.3], [0.48, -0.36], [0.62, -0.2]]) { const e = F(a * s, b); if (e.z > 0.15) pen.dot(e.x, e.y, 0.021, alpha('#b0582a', 0.7)); }
  if (C.wrinkles) { for (const s of [-1, 1]) { const e = F(s * 0.78, -0.02); if (e.z > 0.15) for (const d of [0.08, 0, -0.08]) pen.line([[e.x, e.y + d], [e.x + s * 0.13, e.y + d * 1.8]], { w: 0.5, col: alpha(pen.ink, 0.5) }); const c2 = F(s * 0.42, -0.42); if (c2.z > 0.1) pen.line([[c2.x - s * 0.03, c2.y + 0.14], [c2.x + s * 0.07, c2.y], [c2.x + s * 0.04, c2.y - 0.16]], { w: 0.7, col: alpha(pen.ink, 0.6) }); } const f = F(0, 0.62); pen.line([[f.x - 0.3, f.y], [f.x, f.y + 0.03], [f.x + 0.3, f.y]], { w: 0.5, col: alpha(pen.ink, 0.45) }); }
  if (C.beard && !C.beardOver) C.beard(X);
  const pa = C.patch ? (pen.mir > 0 ? -(C.eyeA ?? 0.34) : C.eyeA ?? 0.34) : 9; // the patch stays on his own right eye when he faces the other way
  for (const a of [-(C.eyeA ?? 0.34), C.eyeA ?? 0.34]) { eye(pen, C, F, a, fc, P, { patch: a === pa }); if (a !== pa || true) brow(pen, C, F, a, fc); }
  mouth(pen, C, F, fc, P);
  if (C.beardOver) C.beardOver(X);
  nose(pen, C, F, H);
  if (C.moustache) C.moustache(X);
  if (C.hairFront) C.hairFront(X);
  if (!C.noEars) for (const q of ears) if (q.front) dEar(q);
  if (C.patch) { const g = Math.sign(pa), st = [[1.12, 0.3], [0.7, 0.36], [0.29, 0.38], [0.02, 0.44], [-0.3, 0.56]].map(([a, b]) => F(a * g, b)).filter((q) => q.z > 0.05).map((q) => [q.x, q.y]); if (st.length > 1) pen.line(st, { w: 1.5, col: '#2a2028', ta: 0, tb: 0 }); } // the strap runs up under the hat, clear of the good eye
  if (C.hat) C.hat(X);
  if (fc.sweat > 0.3) { const q = F(-0.8, 0.45), t = (pen.t * 0.9) % 1; pen.shape([[q.x - 0.1, q.y + 0.22 - t * 0.5, 1], [q.x - 0.03, q.y + 0.04 - t * 0.5], [q.x - 0.1, q.y - 0.04 - t * 0.5], [q.x - 0.17, q.y + 0.04 - t * 0.5]], { fill: '#bfe9ff', w: 0.6, shade: 0 }); }
  pen.S = S0; pen.pop();
}

// ---- the whole figure ---------------------------------------------------------------------------------------------
// D: follow-through (how far the head and the body have just moved, in head radii / metres). hooks: {behind, mid, front}(k): props.
export function figure(pen, id, P, D, dirX = 1, hooks = {}) {
  const k = solve(id, P), { C } = k; pen.push(P.x, P.y, 0, 1, 1); pen.push(0, 0, 0, dirX * P.sx, P.sy); pen.mir = dirX;
  if (P.rot) { pen.ctx.translate(k.H[0], k.H[1]); pen.ctx.rotate(P.rot); pen.ctx.translate(-k.H[0], -k.H[1]); }
  if (hooks.behind) hooks.behind(k);
  if (C.back) C.back(pen, k, P, D);
  coatBack(pen, k, P, D);
  const farBehind = P.turn > 0.22 && !(P.fA.front > 0.5);
  if (farBehind) { drawArm(pen, C, k.fA, P.fA.h, false, id); if (hooks.far) hooks.far(k); }
  if (!C.noLegs) { drawLeg(pen, C, k.fL, false, P.turn, D); drawLeg(pen, C, k.nL, true, P.turn, D); }
  if (C.skirtF) C.skirtF(pen, k, P, D);
  torso(pen, id, k, P, D); coatFront(pen, k, P, D);
  if (C.front) C.front(pen, k, P, D);
  if (hooks.mid) hooks.mid(k);
  const headFirst = P.nA.front > 1.5 || (P.nA.ik > 0.5 && P.nA.y > k.head[1] - C.headR);
  if (C.poncho) { if (!farBehind) drawArm(pen, C, k.fA, P.fA.h, true, id); drawArm(pen, C, k.nA, P.nA.h, true, id); poncho(pen, k, P, D); if (P.nA.ik > 0.5 || P.nA.a + P.nA.e > 1.2) { const C2 = C; hand(pen, C2, k.nA, P.nA.h, true); } head(pen, id, k, P, D); if (hooks.front) hooks.front(k); pen.pop(); pen.pop(); pen.mir = 1; k.dir = dirX; return k; }
  const fr = () => { if (!farBehind) { drawArm(pen, C, k.fA, P.fA.h, P.turn < 0.3, id); if (hooks.far) hooks.far(k); } };
  if (!farBehind && P.fA.front < 0.5) fr();
  if (!headFirst) { drawArm(pen, C, k.nA, P.nA.h, true, id); if (hooks.near) hooks.near(k); }
  head(pen, id, k, P, D);
  if (!farBehind && P.fA.front >= 0.5) fr();
  if (headFirst) { drawArm(pen, C, k.nA, P.nA.h, true, id); if (hooks.near) hooks.near(k); }
  if (hooks.front) hooks.front(k);
  pen.pop(); pen.pop(); pen.mir = 1; k.dir = dirX; return k;
}
