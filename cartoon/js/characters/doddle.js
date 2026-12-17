// MR. DODDLE — original character. A short, pear-shaped, very particular little man in green striped pyjamas,
// a long red nightcap and purple slippers. Ginger walrus moustache, round pink nose, huge eyes, bushy ginger brows.
//
// drawDoddle(ctx, pose) draws him with his feet at (pose.x, pose.y). Units: 1 = 1 px at s = 1 (he is ~560 px tall).
// Everything is a parameter so shots can animate it; see DEFAULT below and the EXPR face presets.
import { blob, oval, stroke, tube, paint, spline, ellPts, boil, lw, INK, glow } from '../core/ink.js';
import { clamp, lerp } from '../core/util.js';

export const COL = {
  skin: '#f8cba6', skinSh: '#e8a582', cheek: 'rgba(238,112,104,0.42)', nose: '#f39d8e', noseSh: '#d8776b',
  hair: '#e27a34', hairSh: '#b6561d', brow: '#c9621f',
  pj: '#8fd19b', pjSh: '#63ad75', pjStripe: '#5aa56d', cuff: '#f5efda', cuffSh: '#d8cfb0',
  cap: '#4566c2', capSh: '#2f4a99', capStripe: '#f3ead2', pom: '#f6c64a', pomSh: '#d39a22', band: '#f3ead2', bandSh: '#d4c7a4',
  slip: '#7d5ec0', slipSh: '#5c419a', fluff: '#f3ebff',
  white: '#fffdf7', pupil: '#1d1518', mouth: '#6e2129', tongue: '#e46670', teeth: '#fffdf5',
};

export const DEFAULT = {
  x: 0, y: 0, s: 1, flip: 1, rot: 0, squash: 1,
  lean: 0, crouch: 0, bob: 0, turn: 0, chest: 0, shadow: true,
  feet: { L: [-38, 0], R: [38, 0], liftL: 0, liftR: 0, tipL: 0, tipR: 0 },
  armL: { a: 0.42, b: -0.32, hand: 'mitt', ha: 0 },
  armR: { a: 0.42, b: -0.32, hand: 'mitt', ha: 0 },
  head: { tilt: 0, turn: 0, x: 0, y: 0, jaw: 0 },
  face: { lookX: 0, lookY: 0, blink: 0, blinkL: 0, blinkR: 0, eye: 1, pupil: 1, browL: 0, browR: 0, browAng: 0,
    mouth: 'smile', open: 0, puff: 0, squint: 0, twitch: 0, sleepLids: false, tash: 0, blush: 0 },
  cap: { on: true, swing: 0, droop: 0 },
  legsHidden: false,
};

export const EXPR = {
  calm: { mouth: 'smile', browAng: 0, browL: 0, browR: 0 },
  sleep: { mouth: 'smile', blink: 1, sleepLids: true, browL: -0.2, browR: -0.2 },
  shock: { mouth: 'o', open: 0.6, eye: 1.28, pupil: 0.55, browL: 1, browR: 1 },
  annoyed: { mouth: 'flat', browAng: 0.55, browL: -0.4, browR: -0.4, squint: 0.35 },
  grumpy: { mouth: 'frown', browAng: 0.7, browL: -0.6, browR: -0.6, squint: 0.25 },
  determined: { mouth: 'grit', browAng: 0.85, browL: -0.7, browR: -0.7, squint: 0.45 },
  sad: { mouth: 'frown', browAng: -0.7, browL: 0.25, browR: 0.25, squint: 0.1 },
  idea: { mouth: 'o', open: 0.25, eye: 1.18, pupil: 1.25, browL: 1.1, browR: 1.1 },
  happy: { mouth: 'grin', browL: 0.4, browR: 0.4, browAng: -0.15 },
  sly: { mouth: 'smirk', browAng: 0.3, browL: -0.2, browR: 0.5, squint: 0.3 },
  blow: { mouth: 'puff', puff: 1, eye: 1.05, browL: 0.5, browR: 0.5 },
  worry: { mouth: 'wavy', browAng: -0.6, browL: 0.5, browR: 0.5 },
};

function merge(a, b) {
  if (!b) return a;
  const o = Array.isArray(a) ? a.slice() : { ...a };
  for (const k in b) {
    const v = b[k];
    if (v === undefined) continue; // an unset key keeps the default
    o[k] = v && typeof v === 'object' && !Array.isArray(v) && typeof v !== 'function' && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], v) : v;
  }
  return o;
}
export const pose = (...over) => over.reduce((p, o) => merge(p, o), DEFAULT);

// ---------- geometry helpers ----------
const dir = (a, side) => [Math.sin(a) * side, Math.cos(a)];
function ik(from, to, l1, l2, bend) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  let d = Math.hypot(dx, dy); const dd = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const a = Math.atan2(dy, dx);
  const c = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1);
  const b = Math.acos(c) * bend;
  const mid = [from[0] + Math.cos(a + b) * l1, from[1] + Math.sin(a + b) * l1];
  const end = d > l1 + l2 ? [from[0] + Math.cos(a) * (l1 + l2), from[1] + Math.sin(a) * (l1 + l2)] : to;
  return [mid, end];
}
const rotP = ([x, y], a, [cx, cy] = [0, 0]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)];

// ---------- hands ----------
// Drawn in hand space: +x points away from the wrist. side ±1 mirrors the thumb.
export function hand(ctx, kind = 'open', side = 1, o = {}) {
  const S = COL.skin, sh = { shade: COL.skinSh, sh: [-3, -3], w: 5 };
  ctx.save();
  ctx.scale(1.32, 1.32);
  if (side < 0) ctx.scale(1, -1);
  if (kind === 'open') {
    // four fingers fanning out + thumb
    for (let i = 0; i < 4; i++) {
      const a = (-0.55 + i * 0.36);
      ctx.save(); ctx.rotate(a); oval(ctx, 26, 0, 13, 7.5, S, { ...sh, n: 8 }); ctx.restore();
    }
    oval(ctx, 8, -17, 11, 7, S, { ...sh, n: 8, rot: -0.9 });
    oval(ctx, 9, 0, 17, 16, S, { ...sh, n: 10 });
  } else if (kind === 'mitt') { // relaxed: fingers together, thumb out
    blob(ctx, [[-2, -12], [16, -15], [32, -10], [38, 0], [32, 10], [16, 14], [-2, 12]], S, { ...sh, tension: 0.9 });
    stroke(ctx, [[24, -6], [31, -1]], 2.6, { alpha: 0.55 }); stroke(ctx, [[24, 4], [31, 6]], 2.6, { alpha: 0.55 });
    oval(ctx, 8, -15, 10, 6.5, S, { ...sh, n: 8, rot: -0.8 });
  } else if (kind === 'point') {
    ctx.save(); ctx.rotate(-0.1); oval(ctx, 30, -6, 16, 7, S, { ...sh, n: 8 }); ctx.restore();
    oval(ctx, 10, 2, 17, 15, S, { ...sh, n: 10 });
    oval(ctx, 9, -15, 9, 6, S, { ...sh, n: 8, rot: -0.6 });
  } else { // fist / grip
    oval(ctx, 11, 0, 18, 16, S, { ...sh, n: 10 });
    stroke(ctx, [[17, -10], [23, -4], [24, 4]], 3.5, { alpha: 0.75 });
    oval(ctx, 7, -15, 10, 6, S, { ...sh, n: 8, rot: -0.5 });
  }
  ctx.restore();
}

// ---------- arms ----------
function arm(ctx, A, shoulder, side, out, key) {
  let elbow, wrist;
  const st = A.stretch || 1; // rubber-hose stretch for big cartoon reaches
  const l1 = 62 * st, l2 = 58 * st;
  if (A.to) {
    [elbow, wrist] = ik(shoulder, A.to, l1, l2, side * (A.bend ?? 1) * -1);
  } else {
    const d1 = dir(A.a, side); elbow = [shoulder[0] + d1[0] * l1, shoulder[1] + d1[1] * l1];
    const d2 = dir(A.a + A.b, side); wrist = [elbow[0] + d2[0] * l2, elbow[1] + d2[1] * l2];
  }
  const fa = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) + (A.ha || 0) * side;
  const cuffAt = [wrist[0] - Math.cos(fa) * 9, wrist[1] - Math.sin(fa) * 9];
  tube(ctx, [shoulder, elbow, cuffAt], 31, COL.pj, { w: 6 });
  tube(ctx, [[cuffAt[0] - Math.cos(fa) * 6, cuffAt[1] - Math.sin(fa) * 6], [cuffAt[0] + Math.cos(fa) * 3, cuffAt[1] + Math.sin(fa) * 3]], 35, COL.cuff, { w: 5, cap: 'butt' });
  ctx.save(); ctx.translate(wrist[0], wrist[1]); ctx.rotate(fa);
  if (A.hold) { ctx.save(); A.hold(ctx, side, fa); ctx.restore(); }
  hand(ctx, A.hand, side);
  if (A.holdFront) { ctx.save(); A.holdFront(ctx, side); ctx.restore(); }
  ctx.restore();
  out[key] = { wrist, elbow, ang: fa };
}

// ---------- head ----------
function headShape(jaw, puff) {
  const pts = ellPts(0, 0, 100, 112, 16);
  return pts.map(([x, y]) => {
    if (y > 0) { x *= 1.07 + 0.05 * puff; y *= 1 + jaw * 0.22; }
    return [x, y];
  });
}

function eye(ctx, cx, cy, rx, ry, F, which) {
  const blink = clamp(Math.max(F.blink, which < 0 ? F.blinkL : F.blinkR) + (which > 0 ? F.twitch : 0));
  if (blink > 0.97 && F.sleepLids) { // closed, content
    stroke(ctx, [[cx - rx * 0.85, cy + 2], [cx, cy + ry * 0.32], [cx + rx * 0.85, cy + 2]], 5);
    return;
  }
  const pts = ellPts(cx, cy, rx, ry, 12);
  const P = boil(ctx, pts);
  const build = (c) => spline(c, P, true);
  paint(ctx, build, COL.white, { line: false });
  ctx.save(); ctx.beginPath(); build(ctx); ctx.clip();
  // pupil
  const pr = 12.5 * F.pupil * Math.min(1, ry / 36);
  const px = cx + F.lookX * (rx - pr - 3) * 0.95, py = cy + F.lookY * (ry - pr - 4) * 0.9;
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fillStyle = COL.pupil; ctx.fill();
  ctx.beginPath(); ctx.arc(px - pr * 0.35, py - pr * 0.4, Math.max(2.5, pr * 0.3), 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  // lids (skin) from above and below
  const top = cy - ry - 2, lidY = top + (ry * 2 + 4) * blink;
  const low = cy + ry + 2 - (ry * 2) * F.squint * 0.42;
  ctx.fillStyle = COL.skin;
  if (blink > 0.01) {
    ctx.beginPath(); ctx.moveTo(cx - rx - 4, top - 4); ctx.lineTo(cx + rx + 4, top - 4); ctx.lineTo(cx + rx + 4, lidY - 6);
    ctx.quadraticCurveTo(cx, lidY + 8, cx - rx - 4, lidY - 6); ctx.closePath(); ctx.fill();
  }
  if (F.squint > 0.01) {
    ctx.beginPath(); ctx.moveTo(cx - rx - 4, cy + ry + 4); ctx.lineTo(cx + rx + 4, cy + ry + 4); ctx.lineTo(cx + rx + 4, low + 4);
    ctx.quadraticCurveTo(cx, low - 8, cx - rx - 4, low + 4); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // lid lines
  if (blink > 0.01) stroke(ctx, [[cx - rx * 0.97, lidY - 5], [cx, lidY + 1], [cx + rx * 0.97, lidY - 5]], 5);
  if (F.squint > 0.01) stroke(ctx, [[cx - rx * 0.9, low + 2], [cx, low - 3], [cx + rx * 0.9, low + 2]], 4, { alpha: 0.85 });
  paint(ctx, build, null, { w: 5.5 });
}

function brow(ctx, cx, cy, side, lift, ang) {
  // side: -1 left (screen) brow, +1 right. lift raises it; ang>0 = cross (inner end down), ang<0 = worried.
  const L = lift * 17;
  const inner = [cx - side * 27, cy - L + ang * 15];
  const mid = [cx + side * 2, cy - L * 1.15 - 12 + ang * 2];
  const outer = [cx + side * 33, cy - L * 0.85 - 2 - ang * 8];
  const pts = [inner, [mid[0], mid[1] + 4], outer, [outer[0] + side * 2, outer[1] - 9], [mid[0] + side * 4, mid[1] - 13], [inner[0] - side * 2, inner[1] - 11]];
  blob(ctx, pts, COL.brow, { w: 4.5, tension: 0.85 });
}

function mouth(ctx, F, mx, my, turn) {
  const o = F.open;
  const k = F.mouth;
  if (k === 'smile') {
    stroke(ctx, [[mx - 30, my - 4], [mx - 12, my + 8], [mx + 12, my + 8], [mx + 30, my - 4]], 5);
  } else if (k === 'smirk') {
    stroke(ctx, [[mx - 26, my + 4], [mx, my + 6], [mx + 22, my - 2], [mx + 32, my - 8]], 5);
  } else if (k === 'flat') {
    stroke(ctx, [[mx - 24, my + 4], [mx, my + 5], [mx + 24, my + 3]], 5);
  } else if (k === 'frown') {
    stroke(ctx, [[mx - 28, my + 12], [mx - 10, my + 3], [mx + 10, my + 3], [mx + 28, my + 12]], 5);
  } else if (k === 'wavy') {
    stroke(ctx, [[mx - 28, my + 6], [mx - 14, my], [mx, my + 7], [mx + 14, my], [mx + 28, my + 6]], 4.5);
  } else if (k === 'grit') { // teeth clenched
    const pts = [[mx - 32, my - 2], [mx, my - 4], [mx + 32, my - 2], [mx + 30, my + 16], [mx, my + 18], [mx - 30, my + 16]];
    blob(ctx, pts, COL.teeth, { w: 5, tension: 0.6 });
    stroke(ctx, [[mx - 30, my + 7], [mx + 30, my + 7]], 3); for (const d of [-15, 0, 15]) stroke(ctx, [[mx + d, my - 2], [mx + d, my + 16]], 3);
  } else if (k === 'grin') {
    const h = 26 + o * 14;
    const pts = [[mx - 40, my - 6], [mx, my - 2], [mx + 40, my - 6], [mx + 24, my + h * 0.7], [mx, my + h], [mx - 24, my + h * 0.7]];
    blob(ctx, pts, COL.mouth, { w: 5, tension: 0.8 });
    ctx.save(); ctx.beginPath(); spline(ctx, pts, true, 0.8); ctx.clip();
    ctx.fillStyle = COL.teeth; ctx.fillRect(mx - 44, my - 10, 88, 14);
    oval(ctx, mx, my + h * 0.95, 20, 12, COL.tongue, { line: false });
    ctx.restore();
  } else if (k === 'o' || k === 'yawn') {
    const rx = (k === 'yawn' ? 20 : 15) + o * 6, ry = (k === 'yawn' ? 26 : 15) + o * 24;
    oval(ctx, mx, my + ry * 0.45, rx, ry, COL.mouth, { w: 5, n: 10 });
    ctx.save(); ctx.beginPath(); ctx.ellipse(mx, my + ry * 0.45, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    oval(ctx, mx, my + ry * 1.2, rx * 0.8, ry * 0.55, COL.tongue, { line: false }); ctx.restore();
  } else if (k === 'puff') { // pursed lips blowing
    oval(ctx, mx + 4, my + 4, 11, 9, COL.noseSh, { w: 4.5, n: 8 });
    oval(ctx, mx + 4, my + 4, 4.5, 4, COL.mouth, { line: false, n: 6 });
  }
}

// moustache: two drooping ginger lobes. flap 0..1 flutters the ends (blowing).
function tash(ctx, cx, cy, turn, flap, t) {
  const f = flap * Math.sin(t * 60) * 10;
  const sideMul = (s) => 1 - 0.25 * turn * s;
  for (const s of [-1, 1]) {
    const m = sideMul(s);
    const pts = [[cx + s * 4, cy - 14], [cx + s * 34 * m, cy - 16], [cx + s * 66 * m, cy - 2 - f * 0.4], [cx + s * 80 * m, cy + 22 - f], [cx + s * 64 * m, cy + 18 - f * 0.5], [cx + s * 40 * m, cy + 20], [cx + s * 12, cy + 14], [cx + s * 2, cy + 6]];
    blob(ctx, pts, COL.hair, { shade: COL.hairSh, sh: [0, -6], w: 5, tension: 0.95 });
  }
  // a few hair strokes
  for (const s of [-1, 1]) stroke(ctx, [[cx + s * 22, cy - 4], [cx + s * 44, cy + 6], [cx + s * 58, cy + 14]], 2.5, { alpha: 0.5 });
}

function nightcap(ctx, C, t) {
  // A long, floppy, striped nightcap that flops over to his left and hangs down to the shoulder, with a tassel.
  const sw = C.swing, dr = C.droop;
  const sway = Math.sin(t * 1.3) * 3;
  const tip = [150 + sw * 50 + sway, 30 - dr * 10 - sw * 60];
  const pts = [[-104, -66], [-98, -122], [-60, -164], [0, -184], [60, -178], [108, -150], [142 + sw * 26, -100 - sw * 30], [158 + sw * 44, -30 - sw * 50 + sway * 0.5], [tip[0] + 10, tip[1] - 14], tip,
    [tip[0] - 14, tip[1] - 16], [128 + sw * 40, -40 - sw * 48], [114 + sw * 20, -98 - sw * 24], [96, -92]];
  const P = boil(ctx, pts);
  const build = (c) => spline(c, P, true, 0.9);
  paint(ctx, build, COL.cap, { line: false });
  ctx.save(); ctx.beginPath(); build(ctx); ctx.clip();
  ctx.strokeStyle = COL.capStripe; lw(ctx, 15);
  // stripes wrap round the cone: arcs centred on the tip
  for (let r = 40; r < 420; r += 52) { ctx.beginPath(); ctx.arc(tip[0] - 20, tip[1] + 10, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath(); build(ctx); ctx.translate(-14, -10); build(ctx); ctx.fillStyle = 'rgba(20,30,90,0.3)'; ctx.fill('evenodd');
  ctx.restore();
  paint(ctx, build, null, { w: 6 });
  // rolled cuff hugging the head
  tube(ctx, [[-106, -60], [-64, -96], [0, -110], [64, -96], [104, -60]], 22, COL.band, { w: 5.5, tension: 1 });
  // tassel
  oval(ctx, tip[0] - 2, tip[1] + 14, 17, 17, COL.pom, { shade: COL.pomSh, sh: [-4, -4], w: 5, n: 10 });
  for (const k of [-1, 0, 1]) stroke(ctx, [[tip[0] - 2 + k * 6, tip[1] + 26], [tip[0] - 2 + k * 9, tip[1] + 42]], 3, { color: COL.pomSh });
}

function drawHead(ctx, P, t, out) {
  const F = P.face, H = P.head;
  const turn = clamp(H.turn, -1, 1);
  const fx = turn * 48;
  const puff = F.puff;
  // ears (behind head)
  for (const s of [-1, 1]) {
    const ex = s * 99 - turn * 30, ew = 1 - Math.max(0, s * turn) * 0.5;
    oval(ctx, ex + s * 4, 18, 22 * ew, 30, COL.skin, { shade: COL.skinSh, sh: [s * 5, -3], w: 5.5, n: 10 });
    stroke(ctx, [[ex + s * 6, 4], [ex + s * 12 * ew, 18], [ex + s * 5, 32]], 3, { alpha: 0.6 });
  }
  // ginger side hair (behind the head outline at the back, poking out over the ears)
  for (const s of [-1, 1]) {
    const hx = s * 90 - turn * 26;
    const pts = [[hx - s * 12, -70], [hx + s * 22, -64], [hx + s * 30, -38], [hx + s * 22, -10], [hx + s * 6, -4], [hx + s * 2, -26], [hx - s * 8, -48]];
    blob(ctx, pts, COL.hair, { shade: COL.hairSh, sh: [-s * 4, -4], w: 5 });
  }
  const hp = headShape(H.jaw + (F.mouth === 'yawn' ? F.open * 0.6 : 0) + (F.mouth === 'o' ? F.open * 0.3 : 0), puff);
  blob(ctx, hp, COL.skin, { shade: COL.skinSh, sh: [-12 + turn * 8, -10], w: 6.5, n: 16 });
  // bald dome + tufts when the cap is off
  if (!P.cap.on) {
    for (const [x, a] of [[-18, -0.4], [4, 0.05], [24, 0.45]]) {
      ctx.save(); ctx.translate(x + fx * 0.3, -108); ctx.rotate(a);
      blob(ctx, [[-6, 4], [-8, -14], [-2, -30], [4, -22], [7, -6], [6, 4]], COL.hair, { w: 4.5 });
      ctx.restore();
    }
    oval(ctx, -38 + fx * 0.4, -70, 20, 10, 'rgba(255,255,255,0.35)', { line: false, rot: -0.4 });
  }
  // cheeks (puffed cheeks bulge out past the face)
  if (puff > 0.02) {
    for (const s of [-1, 1]) {
      const m = 1 - 0.25 * turn * s;
      oval(ctx, fx + s * 70 * m, 52, 36 * puff * m, 34 * puff, COL.skin, { shade: COL.skinSh, sh: [-6, -6], w: 5.5, n: 12 });
    }
  }
  for (const s of [-1, 1]) {
    const m = 1 - 0.25 * turn * s;
    ctx.save(); ctx.fillStyle = F.blush ? 'rgba(240,90,90,0.55)' : COL.cheek;
    ctx.beginPath(); ctx.ellipse(fx + s * 60 * m, 48, 22 + puff * 8, 14 + puff * 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // eyes
  const er = 31 * F.eye, eh = 38 * F.eye;
  for (const s of [-1, 1]) {
    const m = 1 - 0.28 * turn * s; // the eye on the side he turns towards is foreshortened
    eye(ctx, fx * 1.05 + s * 31 * (s * turn > 0 ? 0.88 : 1), -4, er * m, eh, F, s);
  }
  // nose
  oval(ctx, fx * 1.45, 32, 28, 25, COL.nose, { shade: COL.noseSh, sh: [-7, -6], hi: 'rgba(255,255,255,0.55)', hs: [5, 6], ha: 0.6, w: 6, n: 12 });
  // mouth, then moustache over it
  mouth(ctx, F, fx * 1.15, 88, turn);
  tash(ctx, fx * 1.25, 64, turn, F.tash, t);
  // brows
  for (const s of [-1, 1]) brow(ctx, fx * 1.05 + s * 33, -52, s, s < 0 ? F.browL : F.browR, F.browAng);
  if (P.cap.on) nightcap(ctx, P.cap, t);
  if (F.sweat) oval(ctx, -86 + fx, -40, 7, 11, '#bfe6ff', { w: 3.5 });
}

// ---------- torso ----------
function torso(ctx, P, t) {
  const ch = P.chest, tn = clamp(P.turn, -1, 1);
  const raw = [[0, 22], [62, 18], [100, -14], [110 + ch * 12, -62], [98 + ch * 14, -108], [74 + ch * 8, -150], [50, -176], [0, -188], [-50, -176], [-74 - ch * 8, -150], [-98 - ch * 14, -108], [-110 - ch * 12, -62], [-100, -14], [-62, 18]];
  const P2 = boil(ctx, raw);
  const build = (c) => spline(c, P2, true, 0.95);
  paint(ctx, build, COL.pj, { line: false });
  ctx.save(); ctx.beginPath(); build(ctx); ctx.clip();
  // stripes curve round the belly
  ctx.strokeStyle = COL.pjStripe; ctx.lineCap = 'round';
  for (let i = -5; i <= 5; i++) {
    const x0 = i * 22 + tn * 16;
    ctx.beginPath(); ctx.moveTo(x0 * 0.62, -190); ctx.quadraticCurveTo(x0 * (1.18 + ch * 0.12), -70, x0 * 0.85, 30);
    lw(ctx, 6.5); ctx.stroke();
  }
  // shading crescent on the right / under the belly
  ctx.beginPath(); build(ctx); ctx.translate(-16, -12); build(ctx);
  ctx.fillStyle = 'rgba(40,90,60,0.28)'; ctx.fill('evenodd');
  ctx.restore();
  paint(ctx, build, null, { w: 6.5 });
  // collar + buttons
  const bx = tn * 28;
  blob(ctx, [[bx - 44, -184], [bx - 4, -148], [bx - 22, -142], [bx - 52, -170]], COL.cuff, { w: 5 });
  blob(ctx, [[bx + 44, -184], [bx + 4, -148], [bx + 22, -142], [bx + 52, -170]], COL.cuff, { w: 5 });
  for (let i = 0; i < 3; i++) oval(ctx, bx + i * 2, -122 + i * 42, 7, 7, COL.cuff, { w: 3.5, n: 8 });
}

// ---------- legs + slippers ----------
function leg(ctx, hip, foot, side, lift, P) {
  const [knee, ankle] = ik(hip, [foot[0], foot[1] - 14 - lift], 62, 60, side);
  tube(ctx, [hip, knee, ankle], 48, COL.pj, { w: 6, shade: COL.pjSh, sh: [side * 11, 0] });
  tube(ctx, [[ankle[0], ankle[1] - 8], [ankle[0], ankle[1] + 2]], 52, COL.cuff, { w: 5, cap: 'butt' });
  // slipper (toe points the way he faces)
  const tn = clamp(P.turn, -1, 1);
  const sx = ankle[0] + tn * 14, sy = ankle[1] + 16;
  const tip = P.feet[side < 0 ? 'tipL' : 'tipR'] || 0;
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(tip * side * -0.5);
  oval(ctx, tn * 8, 0, 40 - Math.abs(tn) * 4, 20, COL.slip, { shade: COL.slipSh, sh: [-4, -6], w: 5.5, n: 12 });
  oval(ctx, 0, -12, 30, 10, COL.fluff, { w: 4.5, n: 12 });
  ctx.restore();
}

export function drawDoddle(ctx, P0, t = 0) {
  const P = P0.face && P0.feet ? P0 : pose(P0);
  const out = { };
  ctx.save();
  ctx.translate(P.x, P.y); ctx.scale(P.s * P.flip, P.s); ctx.rotate(P.rot);
  ctx.scale(1 / Math.sqrt(P.squash), P.squash);
  const part = P.part || 'all'; // 'all' | 'noarms' (body only) | 'arms' (just the arms, e.g. over a quilt)
  const body = part !== 'arms', arms = part !== 'noarms';
  if (P.shadow && body) { ctx.save(); ctx.fillStyle = 'rgba(20,20,50,0.22)'; ctx.beginPath(); ctx.ellipse(0, 6, 120, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  const hipY = -112 + P.crouch + P.bob;
  const H = [P.turn * 6, hipY];
  const hipPt = (s) => rotP([H[0] + s * 38, hipY - 10], P.lean, H);
  if (!P.legsHidden && body) {
    leg(ctx, hipPt(-1), P.feet.L, -1, P.feet.liftL, P);
    leg(ctx, hipPt(1), P.feet.R, 1, P.feet.liftR, P);
  }
  ctx.save(); ctx.translate(H[0], H[1]); ctx.rotate(P.lean);
  if (arms && P.armL.behind) arm(ctx, P.armL, [-60, -160], -1, out, 'L');
  if (arms && P.armR.behind) arm(ctx, P.armR, [60, -160], 1, out, 'R');
  if (body) {
    torso(ctx, P, t);
    ctx.save(); ctx.translate(P.head.x, -186 + P.head.y); ctx.rotate(P.head.tilt); ctx.translate(0, -100);
    drawHead(ctx, P, t, out);
    ctx.restore();
  }
  if (arms && !P.armL.behind) arm(ctx, P.armL, [-60, -160], -1, out, 'L');
  if (arms && !P.armR.behind) arm(ctx, P.armR, [60, -160], 1, out, 'R');
  ctx.restore();
  ctx.restore();
  return out;
}

// Walk cycle helper: phase in cycles; returns feet + bob for a waddling step in place (add x travel yourself).
export function walk(phase, stride = 26, lift = 22) {
  const a = phase * Math.PI * 2;
  return {
    feet: { L: [-38 + Math.sin(a) * stride, 0], R: [38 - Math.sin(a) * stride, 0], liftL: Math.max(0, Math.cos(a)) * lift, liftR: Math.max(0, -Math.cos(a)) * lift },
    bob: -Math.abs(Math.sin(a)) * 8, lean: Math.sin(a) * 0.04,
    armL: { a: 0.25 + Math.sin(a) * 0.35, b: -0.3 }, armR: { a: 0.25 - Math.sin(a) * 0.35, b: -0.3 },
  };
}

// World position of the head centre (and its scale) for a pose, for props that sit on the head.
export function headPos(P0) {
  const P = P0.face && P0.feet ? P0 : pose(P0);
  const hipY = -112 + P.crouch + P.bob;
  // neck in torso frame (0, -186 + head.y) + head.x; head centre 100 further along the tilted axis
  let [nx, ny] = rotP([P.turn * 6 + P.head.x, hipY - 186 + P.head.y], P.lean, [P.turn * 6, hipY]);
  const a = P.lean + P.head.tilt;
  let hx = nx + Math.sin(a) * 100, hy = ny - Math.cos(a) * 100;
  // squash / rot / flip / scale
  hx /= Math.sqrt(P.squash); hy *= P.squash;
  [hx, hy] = rotP([hx, hy], P.rot);
  return { x: P.x + hx * P.s * P.flip, y: P.y + hy * P.s, s: P.s, tilt: a + P.rot };
}
// Convert a world point to the torso frame of a pose (for arm IK targets such as a tub's handles).
export function toTorso(P0, wx, wy) {
  const P = P0.face && P0.feet ? P0 : pose(P0);
  let x = (wx - P.x) / (P.s * P.flip), y = (wy - P.y) / P.s;
  [x, y] = rotP([x, y], -P.rot);
  x *= Math.sqrt(P.squash); y /= P.squash;
  const H = [P.turn * 6, -112 + P.crouch + P.bob];
  return rotP([x - H[0], y - H[1]], -P.lean);
}
