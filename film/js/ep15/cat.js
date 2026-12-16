// LOST LEGENDS — Ep15 SHIP'S CAT: the cat, drawn flat in the toon style (ink outline, flat colours).
// A calico (white with big orange and black patches; three colours, so almost certainly a girl, though the crew call
// her "he" until the twist) with six toes on each front paw. Green eyes that glow in the dark.
// Also: the rats, the kittens, the captain's hat she nests in, and the clues on the food-store floor.
// Every function draws in metres, y up, x = 0 at the middle, y = 0 on the floor (a card's foot).
import { fish as fishDraw, tricorne } from '../toonprops.js';

export const INK = '#1b1714';
const TAU = Math.PI * 2;
const FUR = { white: '#fbf6ec', orange: '#ef8b32', black: '#2e2725', pink: '#f2a3a9', iris: '#a8d43a', nose: '#e8808a', shade: 'rgba(60,40,70,0.16)' };

// ------------------------------------------------------------------ colour helpers
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
// o.fur: other colours (another cat: Trim, Simon); o.dark (0..1): the cat in the dark (the colours sink toward night blue-black); o.wet darkens the fur a little
function palette(o) {
  const d = Math.min(1, o.dark || 0), w = o.wet ? 0.12 : 0, night = [12, 13, 20];
  const mix = (c) => { const a = hex(c), k = Math.min(1, d * 0.93 + w); return `rgb(${a.map((v, i) => Math.round(v + (night[i] - v) * k)).join(',')})`; };
  const out = {}; for (const [k, v] of Object.entries({ ...FUR, ...(o.fur || {}) })) out[k] = v.startsWith('#') ? mix(v) : v; out.ink = d > 0.6 ? '#050507' : INK; return out;
}
const ink = (x, w, C) => { x.lineWidth = w; x.strokeStyle = C ? C.ink : INK; x.stroke(); };
// a thick soft limb (a leg, the tail): the ink line under a fur-coloured line
function limb(x, pts, w, fill, C, curve = false) {
  x.beginPath(); x.moveTo(...pts[0]);
  if (curve && pts.length === 4) x.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]);
  else if (curve && pts.length === 3) x.quadraticCurveTo(...pts[1], ...pts[2]);
  else for (const p of pts.slice(1)) x.lineTo(...p);
  x.lineWidth = w + 0.013; x.strokeStyle = C.ink; x.stroke(); x.lineWidth = w; x.strokeStyle = fill; x.stroke();
}

// ------------------------------------------------------------------ the head (always drawn facing us, turned a little)
// R: head radius. o: turn (-1..1), look (pupils, -1..1), lid (0..1), shut ('sleep' | 'happy'), pupil (0 slit .. 1 round),
// glow (0..1, eyes shining green), ears (0 up .. 1 flat), mouth (0..1, a meow), hiss, lick, mood ('cross' | 'worried'),
// smile, tilt
export function catHead(x, o, R, C) {
  const turn = o.turn || 0, lx = turn * R * 0.3, ef = Math.min(1, o.ears || 0);
  x.save(); x.rotate(-(o.tilt || 0));
  // ears behind the head: left orange, right black, pink inside
  for (const s of [-1, 1]) {
    const bi = [s * R * 0.18 + lx * 0.4, R * 0.72], bo = [s * R * 0.92, R * 0.38];
    const tip = [s * R * (0.86 + 0.55 * ef) + lx * 0.2, R * (1.48 - 0.75 * ef)];
    x.beginPath(); x.moveTo(...bi); x.quadraticCurveTo(tip[0] - s * R * 0.12, tip[1] - R * 0.05, ...tip); x.quadraticCurveTo(bo[0] + s * R * 0.05, (bo[1] + tip[1]) / 2, ...bo); x.closePath();
    x.fillStyle = s < 0 ? C.orange : C.black; x.fill(); ink(x, 0.011, C);
    const m = [(bi[0] + bo[0]) / 2, (bi[1] + bo[1]) / 2], k = 0.55, pin = (p) => [m[0] + (p[0] - m[0]) * k, m[1] + (p[1] - m[1]) * k + R * 0.06];
    x.beginPath(); x.moveTo(...pin(bi)); x.lineTo(...pin(tip)); x.lineTo(...pin(bo)); x.closePath(); x.fillStyle = C.pink; x.fill();
  }
  // the head: wider than tall, fluffy cheeks (one closed outline for the fill and the clip)
  const head = new Path2D();
  head.moveTo(0, R * 0.92); head.bezierCurveTo(R * 0.7, R * 0.95, R * 1.12, R * 0.55, R * 1.1, R * 0.05);
  head.lineTo(R * 1.24, -R * 0.22); head.lineTo(R * 1.04, -R * 0.3); head.lineTo(R * 1.13, -R * 0.52); head.lineTo(R * 0.86, -R * 0.6);
  head.bezierCurveTo(R * 0.65, -R * 0.86, R * 0.3, -R * 0.9, 0, -R * 0.88);
  head.bezierCurveTo(-R * 0.3, -R * 0.9, -R * 0.65, -R * 0.86, -R * 0.86, -R * 0.6);
  head.lineTo(-R * 1.13, -R * 0.52); head.lineTo(-R * 1.04, -R * 0.3); head.lineTo(-R * 1.24, -R * 0.22); head.lineTo(-R * 1.1, R * 0.05);
  head.bezierCurveTo(-R * 1.12, R * 0.55, -R * 0.7, R * 0.95, 0, R * 0.92); head.closePath();
  x.fillStyle = C.white; x.fill(head);
  x.save(); x.clip(head);
  // the calico patches: orange over the left of the head, black over the right eye; a white blaze down the middle
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(-R * 0.78 + lx * 0.3, R * 0.5, R * 0.78, R * 0.72, 0.3, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(R * 0.82 + lx * 0.3, R * 0.62, R * 0.62, R * 0.55, -0.4, 0, TAU); x.fill();
  x.fillStyle = C.white; x.beginPath(); x.ellipse(lx, -R * 0.3, R * 0.36, R * 0.62, 0, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(lx - R * 0.12, R * 0.95); x.lineTo(lx + R * 0.12, R * 0.95); x.lineTo(lx + R * 0.2, 0); x.lineTo(lx - R * 0.2, 0); x.closePath(); x.fill();
  x.fillStyle = C.shade; x.beginPath(); x.ellipse(R * 0.5, -R * 0.55, R * 0.9, R * 0.45, -0.3, 0, TAU); x.fill();
  x.restore();
  x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(head);
  if (o.wet) { // flattened, dripping fur: wet points hanging off the cheeks
    for (const [a, sg] of [[-0.95, -1], [-0.7, -1], [0.7, 1], [0.95, 1]]) { x.beginPath(); x.moveTo(R * (a - 0.1), -R * 0.55); x.lineTo(R * (a + sg * 0.04), -R * 0.82); x.lineTo(R * (a + 0.1), -R * 0.55); x.fillStyle = a < 0 ? C.orange : C.black; x.fill(); ink(x, 0.007, C); }
  }
  // eyes
  const ex = [lx - R * 0.4, lx + R * 0.4], ey = R * 0.1, erx = R * 0.25, ery = R * 0.29, glow = o.glow || 0, lid = Math.min(1, o.lid || 0);
  const pupil = o.pupil ?? (glow ? 0.8 : 0.25), look = (o.look || 0) + turn * 0.4;
  if (glow > 0) { // the eyeshine: a soft green light round each eye
    x.save(); x.globalCompositeOperation = 'lighter';
    for (const cx of ex) { const g = x.createRadialGradient(cx, ey, R * 0.2, cx, ey, R * 0.5); g.addColorStop(0, `rgba(170,255,90,${0.55 * glow})`); g.addColorStop(1, 'rgba(60,160,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, ey, R * 0.5, 0, TAU); x.fill(); }
    x.restore();
  }
  ex.forEach((cx, i) => {
    const s = i ? 1 : -1;
    if (lid >= 0.92 || o.shut) { // shut: asleep (a soft curve down) or happy (an arch up)
      x.beginPath(); if (o.shut === 'happy') { x.moveTo(cx - erx, ey - ery * 0.3); x.quadraticCurveTo(cx, ey + ery * 0.9, cx + erx, ey - ery * 0.3); }
      else { x.moveTo(cx - erx, ey); x.quadraticCurveTo(cx, ey - ery * 0.75, cx + erx, ey); }
      x.lineWidth = R * 0.07; x.strokeStyle = C.ink; x.stroke(); return;
    }
    const e = new Path2D(); e.ellipse(cx, ey, erx, ery, 0, 0, TAU);
    x.fillStyle = glow > 0 ? `rgb(${Math.round(168 + 60 * glow)},${Math.round(212 + 43 * glow)},${Math.round(58 + 50 * glow)})` : C.iris; x.fill(e);
    x.save(); x.clip(e);
    x.fillStyle = glow > 0.5 ? '#0a1a04' : C.ink; x.beginPath(); x.ellipse(cx + look * R * 0.09, ey - R * 0.02, R * (0.05 + 0.13 * pupil), ery * 0.86, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(cx - erx * 0.32, ey + ery * 0.38, R * 0.065, 0, TAU); x.fill();
    // lids (sleepy, cross, worried) in the fur colour round that eye
    const furAt = i ? C.black : C.orange;
    if (lid > 0) { x.fillStyle = furAt; x.fillRect(cx - erx * 1.2, ey + ery - 2 * ery * lid, erx * 2.4, ery * 2.2); }
    if (o.mood === 'cross') { x.fillStyle = furAt; x.beginPath(); x.moveTo(cx - s * erx * 1.2, ey + ery * 1.3); x.lineTo(cx - s * erx * 1.2, ey + ery * 0.05); x.lineTo(cx + s * erx * 1.3, ey + ery * 0.95); x.lineTo(cx + s * erx * 1.3, ey + ery * 1.3); x.closePath(); x.fill(); }
    if (o.mood === 'worried') { x.fillStyle = furAt; x.beginPath(); x.moveTo(cx + s * erx * 1.2, ey + ery * 1.3); x.lineTo(cx + s * erx * 1.2, ey + ery * 0.2); x.lineTo(cx - s * erx * 1.3, ey + ery * 0.9); x.lineTo(cx - s * erx * 1.3, ey + ery * 1.3); x.closePath(); x.fill(); }
    x.restore();
    x.lineWidth = R * 0.05; x.strokeStyle = C.ink; x.stroke(e);
    if (lid > 0 && lid < 0.92) { x.beginPath(); const yl = ey + ery - 2 * ery * lid; x.moveTo(cx - erx * 0.95, yl); x.lineTo(cx + erx * 0.95, yl); x.lineWidth = R * 0.05; x.stroke(); }
    if (o.mood === 'cross') { x.beginPath(); x.moveTo(cx - s * erx * 1.05, ey + ery * 0.12); x.lineTo(cx + s * erx * 1.0, ey + ery * 0.9); x.lineWidth = R * 0.06; x.stroke(); }
    if (o.mood === 'worried') { x.beginPath(); x.moveTo(cx + s * erx * 1.05, ey + ery * 0.25); x.lineTo(cx - s * erx * 1.0, ey + ery * 0.85); x.lineWidth = R * 0.06; x.stroke(); }
  });
  // nose, mouth, whiskers
  const ny = -R * 0.2, m = Math.min(1, o.mouth || 0) + (o.hiss ? 0.75 : 0);
  if (m > 0.04) { // an open mouth: a meow (round) or a hiss (wide, fangs)
    const mw = R * (o.hiss ? 0.3 : 0.13 + 0.07 * m), mh = R * (0.08 + 0.22 * Math.min(1, m)), my = ny - R * 0.12 - mh;
    const mp = new Path2D(); mp.moveTo(lx - mw, ny - R * 0.12); mp.quadraticCurveTo(lx, ny - R * 0.18, lx + mw, ny - R * 0.12); mp.quadraticCurveTo(lx + mw * 0.9, my - mh * 0.5, lx, my - mh * 0.35); mp.quadraticCurveTo(lx - mw * 0.9, my - mh * 0.5, lx - mw, ny - R * 0.12); mp.closePath();
    x.fillStyle = '#5a1418'; x.fill(mp); x.save(); x.clip(mp); x.fillStyle = '#ec7f86'; x.beginPath(); x.ellipse(lx, my - mh * 0.15, mw * 0.7, mh * 0.45, 0, 0, TAU); x.fill(); x.restore();
    if (o.hiss || m > 0.55) { x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(lx + s * mw * 0.75, ny - R * 0.13); x.lineTo(lx + s * mw * 0.55, ny - R * 0.13 - R * 0.13); x.lineTo(lx + s * mw * 0.35, ny - R * 0.14); x.closePath(); x.fill(); } }
    x.lineWidth = R * 0.045; x.strokeStyle = C.ink; x.stroke(mp);
  } else {
    const sm = o.smile || 0;
    x.beginPath(); x.moveTo(lx, ny - R * 0.07); x.lineTo(lx, ny - R * 0.16);
    for (const s of [-1, 1]) { x.moveTo(lx, ny - R * 0.16); x.quadraticCurveTo(lx + s * R * 0.08, ny - R * (0.27 + 0.03 * sm), lx + s * R * 0.19, ny - R * (0.15 - 0.06 * sm)); }
    x.lineWidth = R * 0.045; x.strokeStyle = C.ink; x.stroke();
    if (o.lick) { x.beginPath(); x.ellipse(lx + R * 0.03, ny - R * 0.27, R * 0.07, R * 0.1 * o.lick, 0, 0, TAU); x.fillStyle = '#ec7f86'; x.fill(); x.lineWidth = R * 0.03; x.stroke(); }
  }
  x.beginPath(); x.moveTo(lx - R * 0.11, ny + R * 0.04); x.lineTo(lx + R * 0.11, ny + R * 0.04); x.lineTo(lx, ny - R * 0.08); x.closePath(); x.fillStyle = C.nose; x.fill(); x.lineWidth = R * 0.03; x.strokeStyle = C.ink; x.stroke();
  x.beginPath();
  for (const s of [-1, 1]) for (const [a, b] of [[0.0, -0.08], [-0.16, -0.2], [-0.32, -0.38]]) { x.moveTo(lx + s * R * 0.32, ny - R * 0.1 + R * a * 0.3); x.quadraticCurveTo(lx + s * R * 1.0, ny + R * (a + 0.02), lx + s * R * 1.55, ny + R * (b + 0.02)); }
  x.lineWidth = R * 0.022; x.strokeStyle = o.dark > 0.6 ? 'rgba(220,230,255,0.25)' : 'rgba(27,23,20,0.85)'; x.stroke();
  x.restore();
}

// ------------------------------------------------------------------ paws (six toes on the front ones)
function paw(x, px, py, C, { six = false, inner = 1, s = 1 } = {}) {
  x.beginPath(); x.ellipse(px, py, 0.034 * s, 0.021 * s, 0, 0, TAU); x.fillStyle = C.white; x.fill(); ink(x, 0.009, C);
  if (six) { x.beginPath(); x.arc(px + inner * 0.031 * s, py + 0.009 * s, 0.013 * s, 0, TAU); x.fillStyle = C.white; x.fill(); ink(x, 0.008, C);
    x.beginPath(); x.ellipse(px, py, 0.033 * s, 0.02 * s, 0, 0, TAU); x.fillStyle = C.white; x.fill(); }
  x.beginPath(); for (const d of [-0.011, 0.0, 0.011]) { x.moveTo(px + d * s, py - 0.018 * s); x.lineTo(px + d * s, py - 0.006 * s); }
  x.lineWidth = 0.006; x.strokeStyle = C.ink; x.stroke();
  x.beginPath(); x.ellipse(px, py, 0.034 * s, 0.021 * s, 0, Math.PI, TAU); ink(x, 0.009, C);
}

// ------------------------------------------------------------------ the tail
// style: 'wrap' (round the front paws), 'up' (raised, the tip curled), 'down', 'puff' (big and fluffy: a storm coming)
function tail(x, o, C, base, style) {
  const t = o.t || 0, sw = Math.sin(t * 2.3) * 0.03, puff = style === 'puff' ? 1 : (o.puff || 0), w = 0.04 + 0.035 * puff - (o.wet ? 0.014 : 0);
  let pts;
  if (style === 'wrap') pts = [base, [base[0] + 0.1, base[1] - 0.06], [base[0] - 0.12, base[1] - 0.06], [base[0] - 0.27, base[1] - 0.01]];
  else if (style === 'down') pts = [base, [base[0] + 0.12, base[1] - 0.02], [base[0] + 0.2, base[1] - 0.05], [base[0] + 0.3 + sw, base[1] - 0.03]];
  else pts = [base, [base[0] + 0.15, base[1] + 0.02], [base[0] + 0.1 + sw, base[1] + 0.2], [base[0] + 0.18 + sw, base[1] + 0.3]];
  if (puff > 0) { // a bottle-brush tail: ragged tufts all along it
    for (let i = 0; i <= 14; i++) { const u = i / 14, p = bez(pts, u); x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + i, r = w * (0.62 + 0.18 * Math.sin(k * 2.1 + i)); x.lineTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); } x.closePath(); x.fillStyle = u > 0.78 ? C.orange : C.black; x.fill(); x.lineWidth = 0.009; x.strokeStyle = C.ink; x.stroke(); }
    for (let i = 0; i <= 14; i++) { const u = i / 14, p = bez(pts, u); x.beginPath(); x.arc(p[0], p[1], w * 0.5, 0, TAU); x.fillStyle = u > 0.78 ? C.orange : C.black; x.fill(); }
    return;
  }
  limb(x, pts, w, C.black, C, true);
  // the orange tip
  x.save(); x.beginPath(); const tip = bez(pts, 0.8); x.arc(tip[0], tip[1], w * 0.62, 0, TAU); const end = pts[3]; x.moveTo(end[0], end[1]); x.arc(end[0], end[1], w * 0.5, 0, TAU); x.restore();
  x.beginPath(); x.moveTo(...bez(pts, 0.8)); for (let i = 1; i <= 6; i++) x.lineTo(...bez(pts, 0.8 + 0.2 * i / 6)); x.lineWidth = w; x.strokeStyle = C.orange; x.lineCap = 'round'; x.stroke();
}
function bez(p, u) { const v = 1 - u; return [0, 1].map((i) => v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i]); }

// ------------------------------------------------------------------ the cat
// pose: 'sit' (front, the head on top; wash: a paw up at the ear), 'loaf' (lying down, paws tucked), 'curl' (asleep in a
// ring), 'held' (hanging from a pair of hands under the front legs), 'swim' (head and paws at the water line), 'side'
// (walk / run / stand / crouch / leap / climb, with o.gait and o.ph). dir: 1 faces +x (side poses). s: scale.
// hold: 'fish' | 'rat' in the mouth. tail: 'wrap' | 'up' | 'down' | 'puff'.
export function cat(x, o = {}) {
  const C = palette(o), pose = o.pose || 'sit', s = o.s || 1;
  x.save(); x.translate(o.x || 0, o.y || 0); x.scale(s * (o.dir || 1), s); x.lineJoin = x.lineCap = 'round';
  if (o.rot) { const py = o.rotY ?? 0.2; x.translate(0, py); x.rotate(o.rot); x.translate(0, -py); }
  if (pose === 'side') side(x, o, C);
  else if (pose === 'loaf') loaf(x, o, C);
  else if (pose === 'curl') curl(x, o, C);
  else if (pose === 'held') held(x, o, C);
  else if (pose === 'swim') swim(x, o, C);
  else sit(x, o, C);
  if (o.wet) drips(x, o, pose);
  x.restore();
}

function drips(x, o, pose) {
  const t = o.t || 0; x.fillStyle = '#9fd4f2'; x.strokeStyle = 'rgba(30,70,110,0.8)'; x.lineWidth = 0.005;
  const xs = pose === 'side' ? [-0.12, 0.02, 0.14] : [-0.12, -0.02, 0.1, 0.17];
  xs.forEach((dx, i) => { const u = (t * 1.6 + i * 0.37) % 1, y = 0.06 - u * 0.12 + (pose === 'held' ? -0.4 : 0); if (y < -0.4 && pose !== 'held') return;
    x.globalAlpha = 1 - u; x.beginPath(); x.moveTo(dx, y + 0.02); x.quadraticCurveTo(dx + 0.012, y, dx, y - 0.008); x.quadraticCurveTo(dx - 0.012, y, dx, y + 0.02); x.fill(); x.stroke(); });
  x.globalAlpha = 1;
}

function sit(x, o, C) {
  const R = 0.09, t = o.t || 0, slim = o.wet ? 0.82 : 1, breath = 1 + 0.008 * Math.sin(t * 2.2);
  // the tail behind (up / puff) is drawn first; wrapped round the paws, last
  const ts = o.tail || 'wrap';
  if (ts !== 'wrap') tail(x, o, C, [0.12 * slim, 0.05], ts);
  // haunches (the back legs folded under), each with its back paw showing in front
  for (const sg of [-1, 1]) { x.beginPath(); x.ellipse(sg * 0.112 * slim, 0.07, 0.072 * slim, 0.068, sg * 0.25, 0, TAU); x.fillStyle = sg < 0 ? C.orange : C.black; x.fill(); ink(x, 0.011, C); }
  for (const sg of [-1, 1]) paw(x, sg * 0.15 * slim, 0.016, C, { s: 0.9 });
  // the body: a soft pear, the white bib down the chest
  const top = 0.31 * breath, bp = new Path2D();
  bp.moveTo(-0.072 * slim, top); bp.bezierCurveTo(-0.13 * slim, top - 0.05, -0.165 * slim, 0.15, -0.15 * slim, 0.06); bp.quadraticCurveTo(-0.13 * slim, 0.0, -0.08, 0.0);
  bp.lineTo(0.08, 0.0); bp.quadraticCurveTo(0.13 * slim, 0.0, 0.15 * slim, 0.06); bp.bezierCurveTo(0.165 * slim, 0.15, 0.13 * slim, top - 0.05, 0.072 * slim, top); bp.closePath();
  x.fillStyle = C.white; x.fill(bp); x.save(); x.clip(bp);
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(-0.14, 0.2, 0.085, 0.13, 0.2, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(0.15, 0.13, 0.08, 0.13, -0.2, 0, TAU); x.fill();
  x.fillStyle = C.shade; x.fillRect(0.06, 0, 0.2, 0.4);
  x.restore(); x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(bp);
  // front legs (one may be up: washing behind the ear, or a paw raised)
  const legX = 0.036;
  for (const sg of [-1, 1]) {
    if (sg > 0 ? o.pawR : o.pawL) continue;
    const lp = new Path2D(); lp.roundRect(sg * legX - 0.021, 0.014, 0.042, 0.19, 0.02); x.fillStyle = C.white; x.fill(lp); x.lineWidth = 0.011; x.strokeStyle = C.ink; x.stroke(lp);
    paw(x, sg * (legX + 0.004), 0.018, C, { six: true, inner: -sg });
  }
  if (ts === 'wrap') tail(x, o, C, [0.14 * slim, 0.045], 'wrap');
  // the head
  x.save(); x.translate(0, top + R * 0.55 + (o.headY || 0)); catHead(x, o, R, C); mouthItem(x, o, R, C);
  if (o.hat) { x.save(); x.translate(0, R * 0.62); x.rotate(o.hatTilt || -0.08); tricorne(x, R * 1.35); x.restore(); }
  x.restore();
  for (const sg of [-1, 1]) { const up = sg > 0 ? o.pawR : o.pawL; if (!up) continue;
    limb(x, [[sg * legX, 0.22], [(sg * legX + up[0]) / 2 + sg * 0.04, (0.22 + up[1]) / 2], up], 0.042, C.white, C, true); paw(x, up[0], up[1], C, { six: true, inner: -sg, s: 0.9 }); }
}

function loaf(x, o, C) { // lying down like a loaf of bread, paws tucked in, the tail along one side
  const R = 0.09, t = o.t || 0, br = 1 + 0.01 * Math.sin(t * 2);
  limb(x, [[0.15, 0.04], [0.25, 0.02], [0.27, 0.07]], 0.038, C.black, C, true);
  const bp = new Path2D(); bp.ellipse(0, 0.08, 0.2, 0.08 * br, 0, 0, TAU);
  x.fillStyle = C.white; x.fill(bp); x.save(); x.clip(bp);
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(-0.15, 0.13, 0.12, 0.08, 0.2, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(0.16, 0.12, 0.1, 0.09, -0.2, 0, TAU); x.fill();
  x.fillStyle = C.shade; x.fillRect(-0.3, 0, 0.6, 0.04); x.restore(); x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(bp);
  for (const sg of [-1, 1]) paw(x, sg * 0.035, 0.012, C, { six: true, inner: -sg, s: 0.85 });
  x.save(); x.translate(0, 0.15 + (o.headY || 0)); catHead(x, o, R, C); mouthItem(x, o, R, C); x.restore();
}

function curl(x, o, C) { // asleep in a ring: the back toward us, the head tucked on the paws at the left, the tail round the front
  const R = 0.08, t = o.t || 0, br = 1 + 0.015 * Math.sin(t * 1.8);
  const bp = new Path2D(); bp.ellipse(0.02, 0.085, 0.17, 0.085 * br, 0, 0, TAU);
  x.fillStyle = C.white; x.fill(bp); x.save(); x.clip(bp);
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(0.05, 0.16, 0.13, 0.07, 0.1, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(0.16, 0.08, 0.08, 0.1, 0, 0, TAU); x.fill();
  x.fillStyle = C.shade; x.fillRect(-0.3, 0, 0.6, 0.035); x.restore(); x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(bp);
  x.save(); x.translate(-0.1, 0.075); catHead(x, { ...o, lid: o.lid ?? 1, shut: o.shut ?? 'sleep', tilt: 0.35 }, R, C); x.restore();
  limb(x, [[0.17, 0.05], [0.12, -0.01], [-0.06, -0.01], [-0.17, 0.02]], 0.04, C.black, C, true);
  x.beginPath(); x.moveTo(-0.13, 0.0); x.lineTo(-0.17, 0.02); x.lineWidth = 0.04; x.strokeStyle = C.orange; x.stroke();
}

function held(x, o, C) { // hanging from two hands under the front legs (y = 0 at the hands): a long, cross cat
  const R = 0.09, t = o.t || 0, sw = 0.03 * Math.sin(t * 2.4);
  // back legs and the tail hanging
  x.save(); x.rotate(sw * 0.5);
  limb(x, [[0.05, -0.33], [0.07, -0.42]], 0.04, C.black, C); paw(x, 0.07, -0.43, C, { s: 0.85 });
  limb(x, [[-0.05, -0.33], [-0.07, -0.42]], 0.04, C.orange, C); paw(x, -0.07, -0.43, C, { s: 0.85 });
  limb(x, [[0.0, -0.34], [0.03, -0.45], [-0.02, -0.55], [0.01 + sw, -0.62]], 0.036, C.black, C, true);
  const bp = new Path2D(); bp.moveTo(-0.06, 0.02); bp.bezierCurveTo(-0.11, -0.1, -0.1, -0.3, -0.07, -0.36); bp.quadraticCurveTo(0, -0.4, 0.07, -0.36); bp.bezierCurveTo(0.1, -0.3, 0.11, -0.1, 0.06, 0.02); bp.closePath();
  x.fillStyle = C.white; x.fill(bp); x.save(); x.clip(bp);
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(-0.08, -0.12, 0.06, 0.12, 0, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(0.08, -0.25, 0.06, 0.1, 0, 0, TAU); x.fill(); x.restore();
  x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(bp);
  x.restore();
  // front legs sticking out past the hands
  for (const sg of [-1, 1]) { limb(x, [[sg * 0.055, 0.0], [sg * 0.12, -0.05]], 0.038, C.white, C); paw(x, sg * 0.13, -0.06, C, { six: true, inner: -sg, s: 0.85 }); }
  x.save(); x.translate(0, 0.08); catHead(x, { lid: 0.45, mood: 'cross', ...o }, R, C); x.restore();
}

function swim(x, o, C) { // just the head (ears flat, fur flat) and the front paws paddling at the water line (y = 0)
  const R = 0.09, t = o.t || 0;
  for (const sg of [-1, 1]) { const ph = Math.sin(t * 9 + (sg > 0 ? 0 : Math.PI)); paw(x, sg * 0.1 + 0.02 * ph, 0.005 + 0.015 * Math.max(0, ph), C, { six: true, inner: -sg, s: 0.85 }); }
  x.save(); x.translate(0, 0.055 + 0.01 * Math.sin(t * 4.5)); catHead(x, { ears: 0.85, wet: true, mood: 'worried', pupil: 0.9, ...o }, R, C); x.restore();
  for (let k = 0; k < 2; k++) { const u = (t * 0.7 + k * 0.5) % 1; x.globalAlpha = 0.85 * (1 - u); x.beginPath(); x.ellipse(0, 0.0, 0.16 + 0.15 * u, 0.025 + 0.02 * u, 0, Math.PI, TAU); x.lineWidth = 0.014; x.strokeStyle = '#f4fcff'; x.stroke(); }
  x.globalAlpha = 1;
}

// side view: the body along x (facing +x), four legs, the head (facing us, turned toward +x) at the front.
// gait: 'stand' | 'walk' | 'run' | 'crouch' | 'leap'; ph: the stride phase; wiggle: the rump before a pounce
function side(x, o, C) {
  const t = o.t || 0, gait = o.gait || 'stand', ph = o.ph ?? t * 8, R = 0.088;
  let by = 0.165, rot = 0, len = 1, legs, headUp = 0.1, headFwd = 0.2;
  const sn = Math.sin(ph), cs = Math.cos(ph);
  const L = (a, k) => ({ a, k });
  if (gait === 'walk') { by = 0.165 - 0.006 * Math.abs(sn); legs = { fN: L(0.35 * sn, -0.6 * Math.max(0, cs)), fF: L(-0.35 * sn, -0.6 * Math.max(0, -cs)), bN: L(-0.35 * sn, -0.6 * Math.max(0, -cs)), bF: L(0.35 * sn, -0.6 * Math.max(0, cs)) }; }
  else if (gait === 'run') { by = 0.155 + 0.025 * Math.sin(2 * ph); len = 1.08 + 0.08 * sn; rot = -0.06 * cs;
    legs = { fN: L(0.85 * sn + 0.1, -0.6 * Math.max(0, -sn)), fF: L(0.85 * Math.sin(ph - 0.35) + 0.1, -0.6 * Math.max(0, -Math.sin(ph - 0.35))), bN: L(-0.85 * sn - 0.1, -0.7 * Math.max(0, sn)), bF: L(-0.85 * Math.sin(ph - 0.35) - 0.1, -0.7 * Math.max(0, Math.sin(ph - 0.35))) }; headUp = 0.07; headFwd = 0.22; }
  else if (gait === 'crouch') { const wg = o.wiggle ? Math.sin(t * 16) * 0.05 : 0; by = 0.095; rot = 0.1 + wg; legs = { fN: L(-0.55, 1.5), fF: L(-0.45, 1.4), bN: L(1.0, -2.0), bF: L(0.9, -1.9) }; headUp = 0.02; headFwd = 0.24; }
  else if (gait === 'leap') { by = o.by ?? 0.22; rot = o.lrot ?? -0.25; len = 1.15; legs = { fN: L(1.25, -0.2), fF: L(1.1, -0.3), bN: L(-1.35, 0.3), bF: L(-1.2, 0.4) }; headUp = 0.07; headFwd = 0.23; }
  else if (gait === 'land') { by = 0.13; legs = { fN: L(0.25, 0), fF: L(0.15, 0), bN: L(0.7, -1.4), bF: L(0.6, -1.3) }; }
  else { legs = { fN: L(0.04, 0), fF: L(-0.02, 0), bN: L(-0.04, 0.0), bF: L(0.03, 0.0) }; }
  if (o.legs) legs = { ...legs, ...o.legs };
  const bl = 0.165 * len, U1 = 0.085, U2 = 0.08;
  x.save(); x.translate(0, by); x.rotate(-rot);
  const leg = (key, ax, near) => { const g = legs[key], s0 = [ax, -0.01], k = [s0[0] + U1 * Math.sin(g.a), s0[1] - U1 * Math.cos(g.a)], f = [k[0] + U2 * Math.sin(g.a + g.k), k[1] - U2 * Math.cos(g.a + g.k)];
    const col = near ? (key[0] === 'b' ? C.black : C.white) : (key[0] === 'b' ? C.black : C.white);
    limb(x, [s0, k, f], 0.046, col, C); if (!near) { x.beginPath(); x.moveTo(...s0); x.lineTo(...k); x.lineTo(...f); x.lineWidth = 0.046; x.strokeStyle = 'rgba(20,16,30,0.22)'; x.stroke(); }
    x.save(); x.translate(...f); x.rotate(-(g.a + g.k) * 0.6); paw(x, 0.012, 0, C, { six: key[0] === 'f', inner: 1, s: 0.85 }); x.restore(); };
  // far legs, then the tail, then the body, then the near legs, then the head
  leg('fF', bl * 0.72, false); leg('bF', -bl * 0.75, false);
  x.save(); x.translate(-bl * 0.95, 0.03);
  const ts = o.tail || (gait === 'crouch' ? 'down' : 'up');
  if (ts === 'down') { const tw = o.wiggle ? 0.04 * Math.sin(t * 9) : 0; limb(x, [[0, 0], [-0.12, -0.03], [-0.22, -0.04 + tw], [-0.32, -0.02 + tw]], 0.04, C.black, C, true); }
  else { x.scale(-0.85, 0.85); tail(x, o, C, [0, 0], ts === 'wrap' ? 'up' : ts); }
  x.restore();
  const bp = new Path2D(); bp.moveTo(bl, 0.07); bp.bezierCurveTo(bl + 0.08, 0.02, bl + 0.04, -0.08, bl * 0.55, -0.075); bp.bezierCurveTo(bl * 0.1, -0.07, -bl * 0.6, -0.08, -bl * 0.95, -0.05);
  bp.bezierCurveTo(-bl * 1.22, -0.02, -bl * 1.2, 0.09, -bl * 0.9, 0.095); bp.bezierCurveTo(-bl * 0.4, 0.105, bl * 0.3, 0.085, bl, 0.07); bp.closePath();
  x.fillStyle = C.white; x.fill(bp); x.save(); x.clip(bp);
  x.fillStyle = C.orange; x.beginPath(); x.ellipse(bl * 0.1, 0.07, bl * 0.75, 0.06, 0, 0, TAU); x.fill();
  x.fillStyle = C.black; x.beginPath(); x.ellipse(-bl * 0.8, 0.04, bl * 0.42, 0.075, 0.3, 0, TAU); x.fill();
  x.fillStyle = C.shade; x.fillRect(-0.4, -0.1, 0.8, 0.045); x.restore();
  x.lineWidth = 0.012; x.strokeStyle = C.ink; x.stroke(bp);
  if (o.wet) for (const [a, b] of [[-0.1, 0.085], [0.05, 0.08], [0.12, 0.07]]) { x.beginPath(); x.moveTo(a - 0.02, b - 0.01); x.lineTo(a, b + 0.025); x.lineTo(a + 0.02, b - 0.01); x.fillStyle = C.orange; x.fill(); ink(x, 0.008, C); }
  leg('fN', bl * 0.62, true); leg('bN', -bl * 0.82, true);
  x.save(); x.translate(bl * 0.5 + headFwd * 0.45, 0.05 + headUp + (o.headY || 0)); catHead(x, { turn: 0.55, ...o }, R, C); mouthItem(x, o, R, C); x.restore();
  x.restore();
}

// something carried in the mouth
function mouthItem(x, o, R, C) {
  if (o.hold === 'fish') fishDraw(x, (o.turn || 0) * R * 0.3 + R * 0.25, -R * 0.62, 0.55, 0.08 * Math.sin((o.t || 0) * 3), Math.sin((o.t || 0) * 12) * 0.3, '#9ab8c8');
  if (o.hold === 'rat') { x.save(); x.translate((o.turn || 0) * R * 0.3, -R * 0.42); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(0.03, -0.05, 0.01, -0.09); x.lineWidth = 0.008; x.strokeStyle = '#d98d92'; x.stroke(); x.translate(0.01, -0.09); x.rotate(-Math.PI / 2 + 0.25 * Math.sin((o.t || 0) * 7)); rat(x, { x: 0.2, s: 0.85, ph: (o.t || 0) * 18 }); x.restore(); }
}

// ------------------------------------------------------------------ rats
// a rat in side view facing +x (about 0.25 m with its tail); ph: the scurry phase
export function rat(x, o = {}) {
  const ph = o.ph || 0, s = o.s || 1, col = o.col || '#8c8078', dk = o.dark ? 0.7 : 0;
  x.save(); x.translate(o.x || 0, o.y || 0); x.scale(s * (o.dir || 1), s);
  const C = { ink: INK }, bob = 0.004 * Math.sin(ph * 2);
  // tail
  x.beginPath(); x.moveTo(-0.06, 0.03); x.bezierCurveTo(-0.13, 0.0, -0.16, 0.06 + 0.02 * Math.sin(ph), -0.23, 0.035 + 0.02 * Math.sin(ph + 1)); x.lineWidth = 0.008; x.strokeStyle = '#d38a8f'; x.stroke();
  // legs
  x.lineWidth = 0.008; x.strokeStyle = '#d38a8f';
  for (const [lx, p] of [[0.04, 0], [-0.04, Math.PI]]) { const a = 0.6 * Math.sin(ph + p); x.beginPath(); x.moveTo(lx, 0.02); x.lineTo(lx + 0.02 * Math.sin(a), 0.002); x.stroke(); }
  // body and head
  const b = new Path2D(); b.moveTo(-0.07, 0.03 + bob); b.bezierCurveTo(-0.07, 0.075 + bob, 0.02, 0.08 + bob, 0.06, 0.055 + bob); b.quadraticCurveTo(0.09, 0.05 + bob, 0.115, 0.03 + bob); b.quadraticCurveTo(0.08, 0.012 + bob, 0.04, 0.012 + bob); b.lineTo(-0.05, 0.012 + bob); b.quadraticCurveTo(-0.075, 0.015 + bob, -0.07, 0.03 + bob); b.closePath();
  x.fillStyle = col; x.fill(b); x.lineWidth = 0.007; x.strokeStyle = INK; x.stroke(b);
  if (dk) { x.fillStyle = `rgba(10,10,18,${dk})`; x.fill(b); }
  x.beginPath(); x.arc(0.055, 0.065 + bob, 0.017, 0, TAU); x.fillStyle = '#e8a4aa'; x.fill(); x.lineWidth = 0.006; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(0.085, 0.04 + bob, 0.006, 0, TAU); x.fillStyle = INK; x.fill();
  x.beginPath(); x.arc(0.115, 0.03 + bob, 0.006, 0, TAU); x.fillStyle = '#e07c86'; x.fill();
  x.beginPath(); for (const d of [-0.01, 0.005]) { x.moveTo(0.11, 0.03 + bob); x.lineTo(0.15, 0.035 + d + bob); } x.lineWidth = 0.003; x.strokeStyle = INK; x.stroke();
  x.restore(); void C;
}
// n rats scurrying along the floor, left to right across w, from time t (u: 0..1 how far across)
export function rats(x, o = {}) {
  const n = o.n || 5, t = o.t || 0, w = o.w || 2;
  for (let i = 0; i < n; i++) { const sp = 0.8 + 0.4 * ((i * 0.37) % 1), u = ((t * 0.35 * sp + i * 0.21) % 1);
    rat(x, { x: -w / 2 + u * w, y: 0.0 + 0.02 * ((i * 0.53) % 1), ph: t * 22 * sp + i, dir: o.dir || 1, s: 0.9 + 0.2 * ((i * 0.71) % 1), dark: o.dark }); }
}

// ------------------------------------------------------------------ kittens and the hat
const KIT = [['#ef8b32', '#ef8b32', '#fbf6ec'], ['#2e2725', '#2e2725', '#fbf6ec'], ['#fbf6ec', '#ef8b32', '#2e2725'], ['#9a9894', '#6e6c6a', '#fbf6ec'], ['#fbf6ec', '#2e2725', '#ef8b32']];
// one kitten's head and shoulders (i: which kitten, its colours), eyes shut or open
export function kitten(x, px, py, i = 0, o = {}) {
  const [a, b, c] = KIT[i % KIT.length], R = 0.05, t = o.t || 0;
  x.save(); x.translate(px, py); x.rotate(o.tilt ?? 0.15 * Math.sin(i * 2.1 + t * 0.9));
  x.beginPath(); x.ellipse(0, -0.045, 0.06, 0.045, 0, 0, TAU); x.fillStyle = a; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke();
  for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(sg * R * 0.25, R * 0.7); x.lineTo(sg * R * 0.95, R * 1.45); x.lineTo(sg * R * 0.95, R * 0.35); x.closePath(); x.fillStyle = sg < 0 ? b : a; x.fill(); x.lineWidth = 0.007; x.strokeStyle = INK; x.stroke(); }
  const h = new Path2D(); h.ellipse(0, 0, R * 1.08, R * 0.92, 0, 0, TAU); x.fillStyle = a; x.fill(h); x.save(); x.clip(h);
  x.fillStyle = b; x.beginPath(); x.ellipse(-R * 0.75, R * 0.5, R * 0.7, R * 0.6, 0.3, 0, TAU); x.fill();
  x.fillStyle = c; x.beginPath(); x.ellipse(0, -R * 0.45, R * 0.5, R * 0.5, 0, 0, TAU); x.fill(); x.restore();
  x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(h);
  const open = o.open?.[i % 5];
  for (const sg of [-1, 1]) { x.beginPath(); if (open) { x.ellipse(sg * R * 0.4, R * 0.08, R * 0.2, R * 0.24, 0, 0, TAU); x.fillStyle = '#7fb8e8'; x.fill(); x.lineWidth = 0.005; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(sg * R * 0.4 - R * 0.06, R * 0.14, R * 0.06, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
    else { x.moveTo(sg * R * 0.4 - R * 0.2, R * 0.08); x.quadraticCurveTo(sg * R * 0.4, -R * 0.08, sg * R * 0.4 + R * 0.2, R * 0.08); x.lineWidth = R * 0.08; x.strokeStyle = INK; x.stroke(); } }
  x.beginPath(); x.moveTo(-R * 0.1, -R * 0.15); x.lineTo(R * 0.1, -R * 0.15); x.lineTo(0, -R * 0.27); x.closePath(); x.fillStyle = '#e8808a'; x.fill();
  x.restore();
}
// Captain Crane's tricorne lying crown-down, the cat curled up in it, five kittens round her. (0, 0) = the hat's bottom.
export function hatNest(x, o = {}) {
  const t = o.t || 0, Rh = 0.3, w = Rh * 1.25, top = Rh * 0.55, n = o.kits ?? 5;
  x.save(); x.translate(o.x || 0, o.y || 0); x.scale(o.s || 1, o.s || 1); x.lineJoin = x.lineCap = 'round';
  // the inside of the hat (dark), then her, then the kittens, then the front of the crown and the brim
  x.beginPath(); x.ellipse(0, top, w, Rh * 0.24, 0, 0, TAU); x.fillStyle = '#100c0a'; x.fill();
  x.save(); x.translate(0.02, top - 0.075); cat(x, { pose: 'curl', t, s: 1.0, lid: o.lid ?? 1, shut: o.lid != null && o.lid < 0.9 ? null : 'sleep' }); x.restore();
  const KP = [[-0.21, top + 0.04], [0.23, top + 0.05], [-0.08, top + 0.11], [0.1, top + 0.12], [0.31, top + 0.0]];
  for (let i = 0; i < n; i++) kitten(x, KP[i][0], KP[i][1] + 0.006 * Math.sin(t * 2 + i), i, o);
  const b = new Path2D(); b.moveTo(-w, top); b.quadraticCurveTo(-w * 0.95, Rh * 0.05, -Rh * 0.45, 0); b.quadraticCurveTo(0, -Rh * 0.1, Rh * 0.45, 0); b.quadraticCurveTo(w * 0.95, Rh * 0.05, w, top);
  b.quadraticCurveTo(0, top - Rh * 0.24, -w, top); b.closePath(); x.fillStyle = '#1c1816'; x.fill(b); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(b);
  x.fillStyle = '#1c1816'; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(sg * w * 0.78, top - Rh * 0.06); x.lineTo(sg * (w + Rh * 0.22), top + Rh * 0.32); x.lineTo(sg * w * 0.98, top - Rh * 0.13); x.closePath(); x.fill(); x.lineWidth = 0.009; x.strokeStyle = INK; x.stroke(); }
  x.beginPath(); x.moveTo(-w * 0.96, top - Rh * 0.03); x.quadraticCurveTo(0, top - Rh * 0.27, w * 0.96, top - Rh * 0.03); x.lineWidth = Rh * 0.06; x.strokeStyle = '#f2c230'; x.stroke();
  x.restore();
}

// ------------------------------------------------------------------ the clues on the floor (flat, seen from above: y is "away")
// spilled flour with a trail of six-toed paw prints across it; u: 0..1 how many prints show
export function flour(x, o = {}) {
  const t = o.t || 0; x.save(); x.lineJoin = x.lineCap = 'round';
  const p = new Path2D(), n = 16; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 0.42 + 0.07 * Math.sin(i * 2.7) + 0.05 * Math.sin(i * 5.1); const px = Math.cos(a) * r * 1.25, py = Math.sin(a) * r * 0.75; i ? p.lineTo(px, py) : p.moveTo(px, py); } p.closePath();
  x.fillStyle = 'rgba(250,246,236,0.95)'; x.fill(p);
  x.fillStyle = 'rgba(250,246,236,0.8)'; for (let i = 0; i < 40; i++) { const a = i * 2.39, r = 0.45 + 0.25 * ((i * 0.618) % 1); x.beginPath(); x.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.75, 0.01 + 0.012 * ((i * 0.37) % 1), 0, TAU); x.fill(); }
  // the prints, walking from lower left to upper right
  const k = o.u ?? 1, N = 6;
  for (let i = 0; i < N; i++) { if (i / N > k) break; const px = -0.45 + i * 0.17, py = -0.18 + i * 0.07 + (i % 2 ? 0.07 : -0.03); print(x, px, py, 0.4, i % 2 === 0); }
  x.restore(); void t;
}
function print(x, px, py, a, front) { // one paw print: the big pad and the toes (six on a front paw)
  x.save(); x.translate(px, py); x.rotate(a - Math.PI / 2); x.fillStyle = 'rgba(122,100,80,0.75)';
  x.beginPath(); x.moveTo(-0.025, -0.005); x.quadraticCurveTo(-0.03, -0.035, 0, -0.03); x.quadraticCurveTo(0.03, -0.035, 0.025, -0.005); x.quadraticCurveTo(0.0, 0.02, -0.025, -0.005); x.fill();
  const toes = front ? [[-0.032, 0.012], [-0.016, 0.03], [0.004, 0.036], [0.023, 0.027], [0.036, 0.009], [-0.042, -0.01]] : [[-0.022, 0.022], [-0.007, 0.034], [0.01, 0.033], [0.024, 0.02]];
  for (const [tx, ty] of toes) { x.beginPath(); x.ellipse(tx, ty, 0.008, 0.01, 0, 0, TAU); x.fill(); }
  x.restore();
}
// fish bones scattered on the planks
export function bones(x, o = {}) {
  const B = o.at || [[-0.25, 0.05, 0.4], [0.15, -0.08, -0.6], [0.4, 0.12, 2.6]];
  x.save(); x.lineJoin = x.lineCap = 'round';
  for (const [px, py, a] of B) {
    x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = '#f1ead8'; x.lineWidth = 0.012;
    x.beginPath(); x.moveTo(-0.1, 0); x.lineTo(0.08, 0); x.stroke();
    for (let i = 0; i < 6; i++) { const bx = -0.07 + i * 0.026, l = 0.035 * (1 - Math.abs(i - 2.5) / 4); x.beginPath(); x.moveTo(bx, -l); x.quadraticCurveTo(bx + 0.01, 0, bx, l); x.lineWidth = 0.007; x.stroke(); }
    x.beginPath(); x.moveTo(-0.1, 0); x.lineTo(-0.14, 0.03); x.lineTo(-0.14, -0.03); x.closePath(); x.lineWidth = 0.008; x.stroke();
    x.beginPath(); x.ellipse(0.11, 0, 0.035, 0.028, 0, 0, TAU); x.lineWidth = 0.009; x.stroke(); x.beginPath(); x.arc(0.115, 0.006, 0.007, 0, TAU); x.fillStyle = '#2a2420'; x.fill();
    x.restore();
  }
  x.restore();
}

// ------------------------------------------------------------------ held by a toon (the hold function for armL)
// the cat hanging from both hands under the front legs; dx: from the left hand to the middle of the two hands
export const catHeld = (o = {}) => (x, h, a, layer, t) => { if (layer !== 'back') return; x.save(); x.translate(h[0] + (o.dx ?? 0.12), h[1] + 0.01); cat(x, { pose: 'held', t, ...o, dir: 1 }); x.restore(); };
// a fish dangling on its string from a finger (the trap)
export const fishOnString = (len = 0.3) => (x, h, a, layer, t) => { if (layer !== 'back') return; x.beginPath(); x.moveTo(h[0], h[1]); x.lineTo(h[0] + 0.02 * Math.sin(t * 2), h[1] - len); x.lineWidth = 0.005; x.strokeStyle = '#efe6cf'; x.stroke(); fishDraw(x, h[0] + 0.02 * Math.sin(t * 2), h[1] - len - 0.1, 0.7, Math.PI / 2, 0, '#9ab8c8'); };
