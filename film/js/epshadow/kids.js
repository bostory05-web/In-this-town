// The people of the town: cel-shaded 3D cartoon figures that really act (two-bone limbs, hands with fingers, drawn faces).
//   makePerson(LOOK) -> P: P.root (origin on the ground between the feet, +z forward), P.pose({...}), P.face({...})
//   P.shade(false)   the figure casts no shadow (the whole story hangs on this)
//   makeShade(LOOK)  the same figure drawn only as a shadow on the ground and the walls: never seen itself, posed alone
import * as THREE from 'three';
import { M, canvasTex, ik2, lathe } from './../epgranny/toon3d.js';
import { figure } from './look.js';
const toon = (c, o) => figure(c, o); // cloth, hair, shoes; skin and faces use figure(c, o, true)

const V = (...a) => new THREE.Vector3(...a);
const INKC = '#24131f';

// ---- looks -------------------------------------------------------------------------------------------------
// hip: leg length, tor: torso height, sh: shoulder half width, R: head radius, arm: upper and fore arm length
export const LOOKS = {
  big: { hip: 0.62, tor: 0.4, sh: 0.155, R: 0.225, arm: [0.2, 0.19], leg: 0.062, armR: 0.05, skin: '#f3bd93', hair: 0x4a2a1c, hairStyle: 'cap', cap: 0xe23b34, top: 'jacket', topC: 0x2f8f9d, pants: 0x34406e, shoe: 0xf4f1ea, sole: 0xe23b34, iris: '#5b3a22', browC: '#3a2016', freckles: 0 },
  milo: { hip: 0.4, tor: 0.31, sh: 0.125, R: 0.222, arm: [0.145, 0.14], leg: 0.056, armR: 0.045, skin: '#ffcfa6', hair: 0xe08a2e, hairStyle: 'tuft', top: 'hoodie', topC: 0xffc928, pants: 0x4a78c8, shorts: true, shoe: 0xe6402f, sole: 0xffffff, velcro: true, iris: '#2f7a4d', browC: '#a8591a', freckles: 1 },
  man: { hip: 0.92, tor: 0.56, sh: 0.215, R: 0.205, arm: [0.3, 0.28], leg: 0.075, armR: 0.06, skin: '#f0b98e', hair: 0x4a2a1c, hairStyle: 'cap', cap: 0xc9352f, top: 'jacket', topC: 0x27707c, pants: 0x3a3a55, shoe: 0x6b4226, sole: 0x2b1a14, iris: '#5b3a22', browC: '#3a2016', beard: true, freckles: 0 },
  old: { hip: 0.74, tor: 0.52, sh: 0.2, R: 0.215, arm: [0.27, 0.25], leg: 0.07, armR: 0.058, skin: '#eab48f', hair: 0xe9e6ee, hairStyle: 'old', top: 'coat', topC: 0x8a5a3c, pants: 0x4d4a58, shoe: 0x3b2720, sole: 0x1d1310, iris: '#4a5a78', browC: '#d9d5df', mustache: true, freckles: 0 },
  lady: { hip: 0.86, tor: 0.5, sh: 0.17, R: 0.205, arm: [0.27, 0.25], leg: 0.06, armR: 0.048, skin: '#9a6242', hair: 0x2a1a22, hairStyle: 'bun', top: 'coat', topC: 0xd9487d, pants: 0x3b2a4a, shoe: 0x2a1a22, sole: 0x2a1a22, iris: '#3a2216', browC: '#2a1a22', freckles: 0 },
  post: { hip: 0.88, tor: 0.54, sh: 0.2, R: 0.205, arm: [0.29, 0.27], leg: 0.07, armR: 0.056, skin: '#f0b98e', hair: 0x8a4a2a, hairStyle: 'cap', cap: 0x3f5fa8, top: 'jacket', topC: 0x4a72b8, pants: 0x2f3a5a, shoe: 0x2b2438, sole: 0x1d1310, iris: '#3a5a78', browC: '#6a3418', mustache: true, freckles: 0 },
  gran: { hip: 0.62, tor: 0.48, sh: 0.18, R: 0.215, arm: [0.25, 0.23], leg: 0.062, armR: 0.052, skin: '#f3c7a0', hair: 0xd9d4e4, hairStyle: 'bun', top: 'coat', topC: 0x8a7ad0, pants: 0x5a4a7a, shoe: 0x6b4226, sole: 0x2b1a14, iris: '#4a7a5a', browC: '#b9b4c8', belly: 1.12, freckles: 0 },
  girl: { hip: 0.46, tor: 0.34, sh: 0.13, R: 0.215, arm: [0.16, 0.155], leg: 0.055, armR: 0.044, skin: '#c98a62', hair: 0x3a2230, hairStyle: 'bun', top: 'hoodie', topC: 0xff7ab0, pants: 0x6a5ab8, shoe: 0xffffff, sole: 0xff7ab0, iris: '#4a2a1a', browC: '#2a1a22', freckles: 0 },
  boy: { hip: 0.5, tor: 0.36, sh: 0.135, R: 0.215, arm: [0.17, 0.165], leg: 0.056, armR: 0.045, skin: '#f0b98e', hair: 0x2b1b18, hairStyle: 'cap', cap: 0x4fae3f, top: 'hoodie', topC: 0x6aa8f0, pants: 0x3a4a5e, shorts: true, shoe: 0xffffff, sole: 0x4fae3f, iris: '#3a2216', browC: '#2b1b18', freckles: 0 },
  baker: { hip: 0.82, tor: 0.56, sh: 0.22, R: 0.215, arm: [0.28, 0.25], leg: 0.075, armR: 0.065, skin: '#c98a62', hair: 0x2b1b18, hairStyle: 'chef', top: 'coat', topC: 0xf7f3ec, pants: 0x57627a, shoe: 0x3b2720, sole: 0x1d1310, iris: '#3a2216', browC: '#2b1b18', mustache: true, belly: 1.25, freckles: 0 },
};

// ---- the face: drawn on a canvas that wraps the head ball (front at u = 0.5) --------------------------------
const FW = 2048, FH = 1024, PX = FW / 360; // pixels a degree
const X = (a) => FW / 2 + a * PX, Y = (e) => FH / 2 - e * PX;
function drawEye(c, s, f, L) {
  const cx = X(s * 21), cy = Y(-3), open = f.open ?? 1, big = f.big ?? 1;
  const rx = 11.5 * PX * (0.94 + 0.06 * big), ry = 16 * PX * big;
  c.lineCap = 'round';
  if (open < 0.12) { // shut: a soft arc (happy = arched up, else down)
    c.strokeStyle = INKC; c.lineWidth = 2.6 * PX; c.beginPath();
    if (f.shut === 'happy') { c.moveTo(cx - rx, cy + 3 * PX); c.quadraticCurveTo(cx, cy - 13 * PX, cx + rx, cy + 3 * PX); }
    else { c.moveTo(cx - rx, cy + 1 * PX); c.quadraticCurveTo(cx, cy + 9 * PX, cx + rx, cy + 1 * PX); }
    c.stroke(); return;
  }
  c.save();
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.clip();
  const [lx, ly] = f.look || [0, 0], pr = (f.pupil ?? 1);
  const ix = cx + lx * 5.2 * PX, iy = cy - ly * 7.5 * PX;
  const g = c.createLinearGradient(0, iy - 9 * PX, 0, iy + 9 * PX); g.addColorStop(0, '#1d1016'); g.addColorStop(0.42, L.iris); g.addColorStop(1, L.iris);
  c.fillStyle = g; c.beginPath(); c.ellipse(ix, iy, 8 * PX * pr, 10 * PX * pr, 0, 0, 7); c.fill();
  c.fillStyle = '#170c12'; c.beginPath(); c.ellipse(ix, iy, 4.6 * PX * pr, 6 * PX * pr, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ix - 3 * PX, iy - 4.4 * PX, 2.7 * PX, 3.2 * PX, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(ix + 3.2 * PX, iy + 4.6 * PX, 1.4 * PX, 1.6 * PX, 0, 0, 7); c.fill();
  if (f.wet) { c.fillStyle = 'rgba(150,215,255,0.85)'; c.beginPath(); c.ellipse(cx, cy + ry * 0.98, rx * 0.95, ry * 0.3, 0, 0, 7); c.fill(); }
  // the lid comes down from the top; a worried lid slopes to the outside
  const lid = 1 - open, sl = (f.worry || 0) * 4 * PX;
  const yl = cy - ry + 2 * ry * lid;
  c.fillStyle = shadeHex(L.skin, 0.9); c.beginPath(); c.moveTo(cx - s * rx * 1.3, cy - ry * 1.4); c.lineTo(cx + s * rx * 1.3, cy - ry * 1.4);
  c.lineTo(cx + s * rx * 1.3, yl + sl); c.lineTo(cx - s * rx * 1.3, yl - sl); c.closePath(); if (lid > 0.02 || f.worry) c.fill();
  c.restore();
  c.strokeStyle = INKC; c.lineWidth = 1.3 * PX; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.stroke();
  c.lineWidth = 3 * PX; // the top lash line
  if (lid > 0.1) { const h = Math.sqrt(Math.max(0, 1 - ((yl - cy) / ry) ** 2)) * rx; c.beginPath(); c.moveTo(cx - s * h, yl - sl * 0.7); c.lineTo(cx + s * h, yl + sl * 0.7); c.stroke(); }
  else { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); }
}
function drawBrow(c, s, f, L) {
  const up = (f.browUp || 0) * 6 + ((f.big ?? 1) - 1) * 20, a = f.brow || 0; // a > 0 angry, a < 0 worried
  const xi = X(s * 11), xo = X(s * 33), yi = Y(19 + up - a * 6), yo = Y(18 + up + a * 4);
  c.strokeStyle = L.browC; c.lineWidth = 4.2 * PX; c.lineCap = 'round';
  c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo((xi + xo) / 2, Math.min(yi, yo) - 2.5 * PX, xo, yo); c.stroke();
}
function drawMouth(c, f) {
  const cx = X(f.mx || 0), cy = Y(-31), m = f.mouth || 'smile', k = f.mk ?? 1; c.strokeStyle = INKC; c.lineWidth = 2.3 * PX; c.lineCap = c.lineJoin = 'round';
  const open = (w, h, flat) => { // an open mouth: dark inside, teeth on top, a tongue
    c.beginPath(); c.moveTo(cx - w, cy - (flat ? 0 : 2 * PX)); c.quadraticCurveTo(cx, cy + (flat ? -h * 0.3 : 1.5 * PX), cx + w, cy - (flat ? 0 : 2 * PX));
    c.bezierCurveTo(cx + w * 0.9, cy + h * 1.15, cx - w * 0.9, cy + h * 1.15, cx - w, cy - (flat ? 0 : 2 * PX)); c.closePath();
    c.fillStyle = '#5b1424'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(cx - w, cy - 6 * PX, 2 * w, 8 * PX);
    c.fillStyle = '#f07a86'; c.beginPath(); c.ellipse(cx, cy + h * 0.9, w * 0.6, h * 0.38, 0, 0, 7); c.fill(); c.restore(); c.stroke();
  };
  if (m === 'smile') { const w = 9 * PX * k; c.beginPath(); c.moveTo(cx - w, cy - 1.5 * PX); c.quadraticCurveTo(cx, cy + 6 * PX * k, cx + w, cy - 1.5 * PX); c.stroke(); }
  else if (m === 'soft') { const w = 6 * PX; c.beginPath(); c.moveTo(cx - w, cy); c.quadraticCurveTo(cx, cy + 2.6 * PX, cx + w, cy); c.stroke(); }
  else if (m === 'flat') { c.beginPath(); c.moveTo(cx - 6 * PX, cy); c.lineTo(cx + 6 * PX, cy); c.stroke(); }
  else if (m === 'sad') { const w = 8 * PX * k; c.beginPath(); c.moveTo(cx - w, cy + 3 * PX); c.quadraticCurveTo(cx, cy - 5 * PX, cx + w, cy + 3 * PX); c.stroke(); }
  else if (m === 'wobble') { const w = 9 * PX; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; c[i ? 'lineTo' : 'moveTo'](cx - w + 2 * w * u, cy + 2 * PX - Math.sin(u * Math.PI) * 4 * PX + Math.sin(u * 19) * 1.1 * PX); } c.stroke(); }
  else if (m === 'cry') { const w = 9 * PX; c.beginPath(); c.moveTo(cx - w, cy + 5 * PX); c.quadraticCurveTo(cx, cy - 9 * PX, cx + w, cy + 5 * PX); c.quadraticCurveTo(cx, cy + 9 * PX, cx - w, cy + 5 * PX); c.fillStyle = '#5b1424'; c.fill(); c.stroke(); } // smiling through tears uses 'grin'
  else if (m === 'grin') open(12 * PX * k, 13 * PX * k);
  else if (m === 'o') { c.fillStyle = '#5b1424'; c.beginPath(); c.ellipse(cx, cy + 1 * PX, 4 * PX * k, 5 * PX * k, 0, 0, 7); c.fill(); c.stroke(); }
  else if (m === 'O') { c.fillStyle = '#5b1424'; c.beginPath(); c.ellipse(cx, cy - 3 * PX, 8 * PX * k, 12 * PX * k, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#f07a86'; c.beginPath(); c.ellipse(cx, cy + 4 * PX * k, 5 * PX * k, 3.6 * PX * k, 0, 0, 7); c.fill(); }
  else if (m === 'yell') { const w = 13 * PX, h = 17 * PX; c.beginPath(); c.roundRect(cx - w, cy - 6 * PX, 2 * w, h, 7 * PX); c.fillStyle = '#5b1424'; c.fill(); c.save(); c.clip(); c.fillStyle = '#fff'; c.fillRect(cx - w, cy - 7 * PX, 2 * w, 5 * PX); c.fillStyle = '#f07a86'; c.beginPath(); c.ellipse(cx, cy + 10 * PX, 8 * PX, 5 * PX, 0, 0, 7); c.fill(); c.restore(); c.stroke(); }
  else if (m === 'grit') { const w = 11 * PX, h = 7 * PX; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(cx - w, cy - h / 2, 2 * w, h, 3 * PX); c.fill(); c.stroke(); c.lineWidth = 1.2 * PX; c.beginPath(); c.moveTo(cx - w, cy); c.lineTo(cx + w, cy); for (const q of [-0.5, 0, 0.5]) { c.moveTo(cx + q * w, cy - h / 2); c.lineTo(cx + q * w, cy + h / 2); } c.stroke(); }
}
function shadeHex(h, k) { const c = new THREE.Color(h).convertLinearToSRGB(); return `rgb(${[c.r, c.g, c.b].map((v) => Math.round(Math.min(1, v * k) * 255)).join(',')})`; }
function drawFace(c, f, L) {
  c.fillStyle = L.skin; c.fillRect(0, 0, FW, FH);
  for (const s of [-1, 1]) { // rosy cheeks
    const g = c.createRadialGradient(X(s * 34), Y(-20), 0, X(s * 34), Y(-20), 13 * PX); g.addColorStop(0, 'rgba(255,95,95,0.42)'); g.addColorStop(1, 'rgba(255,95,95,0)');
    c.fillStyle = g; c.fillRect(X(s * 34) - 14 * PX, Y(-20) - 14 * PX, 28 * PX, 28 * PX);
    if (L.freckles) { c.fillStyle = 'rgba(190,95,45,0.55)'; for (const [a, e] of [[27, -17], [33, -21], [39, -16], [31, -25]]) { c.beginPath(); c.ellipse(X(s * a), Y(e), 1.2 * PX, 1.2 * PX, 0, 0, 7); c.fill(); } }
  }
  if (L.beard) { c.fillStyle = 'rgba(74,42,28,0.92)'; c.beginPath(); c.moveTo(X(-88), Y(4)); c.quadraticCurveTo(X(-60), Y(-22), X(-30), Y(-20)); c.quadraticCurveTo(X(0), Y(-24), X(30), Y(-20)); c.quadraticCurveTo(X(60), Y(-22), X(88), Y(4)); c.lineTo(X(88), Y(-90)); c.lineTo(X(-88), Y(-90)); c.closePath(); c.fill(); c.fillStyle = L.skin; c.beginPath(); c.ellipse(X(0), Y(-31), 14 * PX, 7 * PX, 0, 0, 7); c.fill(); }
  { // shade: under the hair or hat, under the nose, under the chin; and the line that holds the nose
    let g = c.createLinearGradient(0, Y(40), 0, Y(17)); g.addColorStop(0, 'rgba(120,40,70,0.34)'); g.addColorStop(1, 'rgba(120,40,70,0)'); c.fillStyle = g; c.fillRect(0, Y(90), FW, Y(17) - Y(90));
    g = c.createLinearGradient(0, Y(-44), 0, Y(-70)); g.addColorStop(0, 'rgba(120,40,70,0)'); g.addColorStop(1, 'rgba(120,40,70,0.3)'); c.fillStyle = g; c.fillRect(0, Y(-44), FW, FH - Y(-44));
    c.fillStyle = 'rgba(150,50,60,0.28)'; c.beginPath(); c.ellipse(X(0), Y(-20.5), 7.5 * PX, 3.6 * PX, 0, 0, 7); c.fill();
    c.strokeStyle = INKC; c.lineWidth = 1.5 * PX; c.lineCap = 'round'; c.beginPath(); c.ellipse(X(0), Y(-14.5), 9.0 * PX, 7.6 * PX, 0, Math.PI * 0.12, Math.PI * 0.88); c.stroke(); }
  for (const s of [-1, 1]) { drawEye(c, s, f, L); drawBrow(c, s, f, L); }
  drawMouth(c, f);
  if (f.tear) for (const s of [-1, 1]) { // tears that run down the cheeks (tear 0..1)
    const x = X(s * 25), y0 = Y(-19), y1 = Y(-19 - 34 * f.tear);
    c.strokeStyle = 'rgba(150,220,255,0.9)'; c.lineWidth = 4.4 * PX; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + s * 3 * PX, (y0 + y1) / 2, x + s * 1 * PX, y1); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.4 * PX; c.beginPath(); c.moveTo(x - 1 * PX, y0 + 2 * PX); c.lineTo(x, y1 - 3 * PX); c.stroke();
  }
}
const faceCache = new Map();
function faceTex(id, f, L) {
  const q = { ...f }; if (q.look) q.look = q.look.map((v) => Math.round(v * 10) / 10); if (q.tear) q.tear = Math.round(q.tear * 16) / 16; if (q.open !== undefined) q.open = Math.round(q.open * 12) / 12;
  for (const k of ['brow', 'browUp', 'mk', 'big', 'worry', 'pupil']) if (q[k] !== undefined) q[k] = Math.round(q[k] * 10) / 10;
  const key = id + JSON.stringify(q);
  if (!faceCache.has(key)) {
    if (faceCache.size > 40) { const [k0, t0] = faceCache.entries().next().value; t0.dispose(); faceCache.delete(k0); }
    faceCache.set(key, canvasTex(FW, FH, (c) => drawFace(c, q, L)));
  }
  const t = faceCache.get(key); faceCache.delete(key); faceCache.set(key, t); return t; // most recent last
}

// ---- clothes ----------------------------------------------------------------------------------------------
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
function topTex(L) {
  return canvasTex(1024, 512, (c, w, h) => {
    c.fillStyle = hex(L.topC); c.fillRect(0, 0, w, h);
    const dk = 'rgba(20,10,40,0.22)', mid = w / 2;
    if (L.top === 'hoodie') {
      c.fillStyle = 'rgba(255,255,255,0.9)'; for (const y of [0.42, 0.56]) c.fillRect(0, h * y, w, h * 0.055); // two stripes
      c.fillStyle = dk; c.beginPath(); c.moveTo(mid - 110, h * 0.94); c.lineTo(mid - 82, h * 0.68); c.lineTo(mid + 82, h * 0.68); c.lineTo(mid + 110, h * 0.94); c.closePath(); c.fill(); // the pouch
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid + s * 22, 30); c.lineTo(mid + s * 27, 150); c.stroke(); }
    } else if (L.top === 'jacket') {
      c.fillStyle = '#fff3dc'; c.beginPath(); c.moveTo(mid - 74, 0); c.lineTo(mid + 74, 0); c.lineTo(mid + 34, h); c.lineTo(mid - 34, h); c.closePath(); c.fill(); // the open front: a cream tee
      c.strokeStyle = 'rgba(20,10,40,0.6)'; c.lineWidth = 7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid + s * 74, 0); c.lineTo(mid + s * 34, h); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(0, h * 0.86, mid - 42, 16); c.fillRect(mid + 42, h * 0.86, w, 16);
      c.strokeStyle = dk; c.lineWidth = 7; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid + s * 150, h * 0.62); c.lineTo(mid + s * 105, h * 0.76); c.stroke(); }
    } else if (L.top === 'pj') { // striped pyjamas with buttons
      c.fillStyle = L.stripe || 'rgba(255,255,255,0.75)'; for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 24, h); c.strokeStyle = 'rgba(20,10,40,0.55)'; c.lineWidth = 6; c.beginPath(); c.moveTo(mid, 0); c.lineTo(mid, h); c.stroke(); c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(mid + 20, h * (0.2 + i * 0.22), 11, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); }
    } else if (L.top === 'dress') { c.fillStyle = 'rgba(255,255,255,0.85)'; const r = [[-150, .3], [-60, .5], [70, .28], [160, .5], [0, .75], [-210, .72], [220, .8], [-330, .4], [330, .4], [-400, .7], [420, .7]]; for (const [x, y] of r) { c.beginPath(); c.arc(mid + x, h * y, 15, 0, 7); c.fill(); } c.beginPath(); c.moveTo(mid - 90, 0); c.lineTo(mid + 90, 0); c.lineTo(mid + 40, 70); c.lineTo(mid - 40, 70); c.closePath(); c.fill();
    } else if (L.top === 'sweater') { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 13; for (const y of [0.4, 0.52]) { c.beginPath(); for (let x = 0; x <= w; x += 32) c[x ? 'lineTo' : 'moveTo'](x, h * y + ((x / 32) % 2 ? 22 : -22)); c.stroke(); } c.fillStyle = dk; c.fillRect(0, 0, w, 26);
    } else { // coat
      c.strokeStyle = 'rgba(20,10,40,0.6)'; c.lineWidth = 7; c.beginPath(); c.moveTo(mid, 0); c.lineTo(mid, h); c.stroke();
      c.fillStyle = 'rgba(20,10,40,0.75)'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(mid + 26, h * (0.2 + i * 0.22), 11, 0, 7); c.fill(); }
      c.fillStyle = dk; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid, h * 0.3); c.lineTo(mid + s * 80, 0); c.lineTo(mid, 0); c.closePath(); c.fill(); }
    }
    if (L.apron) { c.fillStyle = L.apron; c.beginPath(); c.moveTo(mid - 70, h * 0.2); c.lineTo(mid + 70, h * 0.2); c.lineTo(mid + 170, h * 0.55); c.lineTo(mid + 190, h); c.lineTo(mid - 190, h); c.lineTo(mid - 170, h * 0.55); c.closePath(); c.fill(); c.strokeStyle = 'rgba(20,10,40,0.6)'; c.lineWidth = 7; c.stroke(); c.lineWidth = 12; c.strokeStyle = L.apron; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(mid + s * 62, h * 0.22); c.lineTo(mid + s * 80, 0); c.stroke(); } c.fillStyle = 'rgba(20,10,40,0.18)'; c.fillRect(mid - 70, h * 0.62, 140, h * 0.2); }
    c.fillStyle = dk; c.fillRect(0, h * 0.95, w, h * 0.05);
  });
}

// ---- the model ----------------------------------------------------------------------------------------------
function buildHand(skin, s, k) { // palm, four fingers that can curl, a thumb; fingers point along -y
  const g = new THREE.Group(), F = [];
  M(new THREE.SphereGeometry(0.042 * k, 28, 20), skin, { parent: g, pos: [0, -0.012 * k, 0], scale: [0.95, 1.05, 0.62], ink: 0.8 });
  const fg = new THREE.CapsuleGeometry(0.0132 * k, 0.03 * k, 6, 16);
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Group(); p.position.set((i - 1.5) * 0.0205 * k, -0.045 * k, 0); g.add(p);
    M(fg, skin, { parent: p, pos: [0, -0.02 * k, 0], ink: 0.8 }); F.push(p);
  }
  const th = new THREE.Group(); th.position.set(s * 0.036 * k, -0.012 * k, 0.008 * k); g.add(th); M(fg, skin, { parent: th, pos: [0, -0.018 * k, 0], ink: 0.8 });
  g.curl = (c, spread = 0.12) => { F.forEach((p, i) => { p.rotation.set(-c * 1.9, 0, (i - 1.5) * spread); p.scale.setScalar(1); p.position.z = 0; }); th.rotation.set(-c * 0.8, 0, s * (0.75 - c * 0.5)); };
  g.cross = (k2 = 1) => { g.curl(0.95); const a = s > 0 ? 3 : 0, b = s > 0 ? 2 : 1, m = (x, y) => x + (y - x) * k2; for (const [f, z, r] of [[a, 1, -0.44], [b, -1, 0.26]]) { F[f].rotation.set(m(-1.8, 0.06), 0, s * r * k2); F[f].scale.set(m(1, 1.12), m(1, 1.62), m(1, 1.12)); F[f].position.z = z * 0.0115 * k * k2; } th.rotation.set(m(-0.76, -0.6), 0, s * m(0.27, -0.9)); }; // two fingers crossed: a lie (0 = a fist)
  g.point = (k2 = 1) => { g.curl(0.98); const f = F[s > 0 ? 3 : 0], m = (x, y) => x + (y - x) * k2; f.rotation.set(m(-1.86, 0.02), 0, s * -0.05 * k2); f.scale.set(m(1, 1.06), m(1, 1.5), m(1, 1.06)); th.rotation.set(m(-0.78, -0.95), 0, s * m(0.26, -0.55)); }; // one finger up, the others in the fist
  g.curl(0.35); return g;
}
function addHair(L, head, hair, P) {
  const R = L.R, sh = new THREE.SphereGeometry(R * 1.05, 40, 24, 0, Math.PI * 2, 0, 1.1), back = new THREE.SphereGeometry(R * 1.045, 40, 24, Math.PI * 0.94, Math.PI * 1.12, 0.4, 1.86);
  const clump = (a, th, r, len, tip = 0.35, bend = 0) => { // a pointed lock lying on the scalp
    const g = new THREE.ConeGeometry(r, len, 18, 6); g.translate(0, len * 0.32, 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / len; p.setZ(i, p.getZ(i) + bend * y * y * len); } g.computeVertexNormals();
    const d = V(Math.sin(a) * Math.sin(th), Math.cos(th), Math.cos(a) * Math.sin(th));
    const m = M(g, hair, { parent: head, ink: 0.8 }); m.position.copy(d).multiplyScalar(R * 1.0);
    const down = V(Math.sin(a) * Math.cos(th), -Math.sin(th), Math.cos(a) * Math.cos(th)).lerp(d, tip).normalize(); m.quaternion.setFromUnitVectors(V(0, 1, 0), down); return m;
  };
  if (L.hairStyle === 'cap') {
    M(back, hair, { parent: head });
    for (const s of [-1, 1]) { M(new THREE.SphereGeometry(R * 0.3, 14, 10), hair, { parent: head, pos: [s * R * 0.93, R * 0.12, R * 0.12], scale: [0.45, 1.15, 0.75], ink: 0.7 }); }
    const capM = toon(L.cap), capG = new THREE.Group(); head.add(capG); capG.rotation.x = -0.12; P.cap = capG;
    M(new THREE.SphereGeometry(R * 1.13, 40, 24, 0, Math.PI * 2, 0, 1.2), capM, { parent: capG, pos: [0, R * 0.04, 0] });
    M(new THREE.TorusGeometry(R * 1.055, R * 0.05, 8, 40), toon(0xffffff), { parent: capG, pos: [0, R * 0.44, 0], rot: [Math.PI / 2, 0, 0], ink: 0.6 });
    M(new THREE.SphereGeometry(R * 0.11, 12, 8), toon(0xffffff), { parent: capG, pos: [0, R * 1.18, 0], ink: 0.6 });
    // worn backwards: the brim sticks out behind
    const br = new THREE.CylinderGeometry(R * 0.86, R * 0.92, R * 0.07, 30, 1, false, Math.PI * 0.5, Math.PI); M(br, capM, { parent: capG, pos: [0, R * 0.42, -R * 0.72], rot: [-0.18, 0, 0], scale: [1, 1, 1.05] });
    for (const [a, l] of [[-0.42, 0.42], [-0.12, 0.5], [0.2, 0.44], [0.46, 0.36]]) clump(a, 0.98, R * 0.17, R * l, 0.3); // the fringe under the cap
  } else if (L.hairStyle === 'tuft') { // Milo: a full mop, and one big tuft that never lies down (the clue in the shadow)
    M(sh, hair, { parent: head }); M(back, hair, { parent: head });
    for (let i = 0; i < 9; i++) clump(-1.15 + i * 0.29, 0.92 + (i % 2) * 0.1, R * 0.2, R * (0.55 + 0.12 * (i % 3)), 0.22);
    for (let i = 0; i < 9; i++) clump(Math.PI - 1.5 + i * 0.375, 1.5 + (i % 2) * 0.12, R * 0.22, R * 0.55, 0.25);
    for (let i = 0; i < 6; i++) clump(Math.PI - 0.95 + i * 0.38, 1.98 + (i % 2) * 0.1, R * 0.19, R * 0.44, 0.2); // down to the neck
    for (let i = 0; i < 6; i++) clump(i * 1.05 + 0.4, 0.55, R * 0.24, R * 0.55, 0.45);
    const tuft = new THREE.Group(); tuft.position.set(0, R * 0.98, -R * 0.1); head.add(tuft); P.tuft = tuft;
    for (const [rz, rx, len, r] of [[0.0, -0.1, 1.05, 0.2], [0.55, 0.05, 0.8, 0.17], [-0.55, 0.1, 0.72, 0.16]]) {
      const g = new THREE.ConeGeometry(R * r, R * len, 20, 10); g.translate(0, R * len * 0.42, 0);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / (R * len); p.setX(i, p.getX(i) + Math.sin(y * 2.2) * R * 0.16 * (rz < 0 ? 1 : -1) * (rz ? 1 : 0.8)); } g.computeVertexNormals();
      M(g, hair, { parent: tuft, rot: [rx, 0, rz], ink: 0.9 });
    }
  } else if (L.hairStyle === 'old') {
    M(back, hair, { parent: head });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) M(new THREE.IcosahedronGeometry(R * 0.25, 2), hair, { parent: head, pos: [s * R * (0.92 - i * 0.05), R * (0.1 + i * 0.2), -R * (0.05 + i * 0.25)], ink: 0.8 });
    const hm = toon(0x5d4a66), hat = new THREE.Group(); hat.position.set(0, R * 0.52, -R * 0.04); hat.rotation.x = -0.08; head.add(hat); P.hat = hat;
    M(new THREE.CylinderGeometry(R * 1.5, R * 1.5, R * 0.07, 40), hm, { parent: hat }); M(lathe([[R * 1.08, 0], [R * 1.05, R * 0.42], [R * 0.93, R * 0.72], [R * 0.54, R * 0.84], [0.001, R * 0.8]]), hm, { parent: hat });
    M(new THREE.CylinderGeometry(R * 1.095, R * 1.105, R * 0.16, 40, 1, true), toon(0xe8b84a), { parent: hat, pos: [0, R * 0.14, 0], ink: 0 });
  } else if (L.hairStyle === 'bun') {
    M(sh, hair, { parent: head }); M(back, hair, { parent: head }); M(new THREE.SphereGeometry(R * 0.48, 20, 14), hair, { parent: head, pos: [0, R * 1.02, -R * 0.42] });
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(R * 0.5, 18, 12), hair, { parent: head, pos: [s * R * 0.5, R * 0.62, R * 0.42], scale: [1.1, 0.7, 0.8], ink: 0.8 });
  } else if (L.hairStyle === 'short' || L.hairStyle === 'neat') { // a boy's or a man's hair: full on top, a fringe, short at the neck
    M(sh, hair, { parent: head }); M(new THREE.SphereGeometry(R * 1.045, 40, 24, Math.PI * 1.035, Math.PI * 0.93, 0.4, 1.8), hair, { parent: head }); const m = L.hairStyle === 'short';
    for (let i = 0; i < 8; i++) clump(-1.05 + i * 0.3, 0.86 + (i % 2) * 0.08, R * 0.2, R * (m ? 0.5 + 0.12 * (i % 3) : 0.4), 0.2);
    for (let i = 0; i < 9; i++) clump(Math.PI - 1.5 + i * 0.375, 1.5 + (i % 2) * 0.12, R * 0.22, R * 0.5, 0.2);
    for (let i = 0; i < 6; i++) clump(Math.PI - 0.95 + i * 0.38, 1.98, R * 0.19, R * 0.4, 0.15);
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(R * 1.035, 16, 10, Math.PI / 2 + (s > 0 ? 1.1 : -2.4), 1.3, 0.8, 0.62), hair, { parent: head, ink: 0 }); // (hair under the locks: no skin between them)
    for (const s of [-1, 1]) for (const [a, th, r, l] of [[1.2, 1.0, 0.24, 0.62], [1.5, 1.12, 0.24, 0.66], [1.85, 1.3, 0.24, 0.6]]) clump(s * a, th, R * r, R * l, 0.12); // the temples: no straight edge from the side
    for (let i = 0; i < 7; i++) clump(i * 0.9 + 0.3, 0.5, R * 0.25, R * (m ? 0.62 : 0.4), m ? 0.6 : 0.35);
  } else if (L.hairStyle === 'bob' || L.hairStyle === 'long' || L.hairStyle === 'tails') { // women and girls: a round cap of hair, a fringe to one side
    M(sh, hair, { parent: head }); M(back, hair, { parent: head });
    for (const s of [-1, 1]) M(new THREE.SphereGeometry(R * 0.5, 20, 14), hair, { parent: head, pos: [s * R * 0.5, R * 0.62, R * 0.42], scale: [1.1, 0.7, 0.8], ink: 0.8 });
    if (L.hairStyle !== 'tails') { const dn = L.hairStyle === 'long' ? 1.5 : 0.95;
      for (const s of [-1, 1]) M(new THREE.CapsuleGeometry(R * 0.3, R * dn, 8, 20), hair, { parent: head, pos: [s * R * 0.92, R * (0.12 - dn * 0.42), -R * 0.1], rot: [0.06, 0, s * 0.1], scale: [0.8, 1, 1.15], ink: 0.9 });
      M(new THREE.SphereGeometry(R * 1.02, 28, 20), hair, { parent: head, pos: [0, -R * (dn * 0.36), -R * 0.3], scale: [0.98, 0.55 + dn * 0.45, 0.72] });
    } else for (const s of [-1, 1]) { M(new THREE.SphereGeometry(R * 0.15, 14, 10), toon(L.bow || 0xff5d8f), { parent: head, pos: [s * R * 1.02, R * 0.42, -R * 0.2], ink: 0.7 }); const q = M(new THREE.ConeGeometry(R * 0.3, R * 1.05, 20, 6), hair, { parent: head, pos: [s * R * 1.32, R * 0.02, -R * 0.22], rot: [0, 0, s * 2.75 + Math.PI], ink: 0.9 }); q.scale.set(1, -1, 1); q.scale.y = 1; q.rotation.z = s * 0.42 + Math.PI; M(new THREE.SphereGeometry(R * 0.29, 16, 12), hair, { parent: head, pos: [s * R * 1.14, R * 0.36, -R * 0.22], ink: 0.9 }); }
  } else if (L.hairStyle === 'chef') {
    M(back, hair, { parent: head }); const wm = toon(0xffffff), hat = new THREE.Group(); hat.position.set(0, R * 0.5, 0); head.add(hat); P.hat = hat;
    M(new THREE.CylinderGeometry(R * 1.0, R * 0.98, R * 0.6, 30), wm, { parent: hat, pos: [0, R * 0.25, 0] });
    for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(R * 0.5, 16, 12), wm, { parent: hat, pos: [Math.cos(i * 1.047) * R * 0.55, R * 0.78, Math.sin(i * 1.047) * R * 0.55] }); M(new THREE.SphereGeometry(R * 0.7, 16, 12), wm, { parent: hat, pos: [0, R * 0.95, 0] });
  }
}
let nid = 0;
export function makePerson(id, over = {}) {
  const L = { ...LOOKS[id], ...over }, root = new THREE.Group(), P = { L, root, id: id + (over.skin || '') + nid++ };
  const mats = {}, mat = (c) => (mats[c] ||= toon(c));
  const skin = figure(new THREE.Color(L.skin).getHex(), {}, true), hair = mat(L.hair), sleeve = mat(L.topC), pants = mat(L.pants), T = L.tor, sw = L.sh, B = L.belly || 1;
  const hips = new THREE.Group(); root.add(hips); P.hips = hips;
  const torso = new THREE.Group(); hips.add(torso); P.torso = torso;
  const body = toon(0xffffff, { map: topTex(L) });
  M(lathe([[0.001, -0.02], [sw * 0.86, -0.02], [sw * 1.02 * B, T * 0.1], [sw * 1.0 * B, T * 0.35], [sw * 0.96, T * 0.62], [sw * 0.84, T * 0.82], [sw * 0.55, T * 0.95], [0.001, T * 0.98]], 40), body, { parent: torso, scale: [1, 1, 0.78] });
  M(new THREE.SphereGeometry(sw * 0.84, 24, 14), pants, { parent: hips, pos: [0, -0.01, 0], scale: [1, 0.62, 0.8] });
  if (L.top === 'dress') M(lathe((L.gown ? [[0.001, -L.hip * 0.5], [sw * 1.62, -L.hip * 0.71], [sw * 1.68, -L.hip * 0.7], [sw * 1.3, -L.hip * 0.3], [sw * 1.05, 0], [sw * 0.9, T * 0.16]] : [[0.001, -L.hip * 0.3], [sw * 1.36, -L.hip * 0.43], [sw * 1.42, -L.hip * 0.42], [sw * 1.05, 0], [sw * 0.9, T * 0.16]]), 40), sleeve, { parent: hips, scale: [1, 1, 0.82] });
  if (L.top === 'hoodie') M(new THREE.TorusGeometry(sw * 0.62, sw * 0.26, 10, 24), sleeve, { parent: torso, pos: [0, T * 0.93, -sw * 0.12], rot: [Math.PI / 2 - 0.35, 0, 0], ink: 0.8 });
  if (L.top === 'jacket' || L.top === 'coat') M(new THREE.TorusGeometry(sw * 0.5, sw * 0.16, 8, 24), sleeve, { parent: torso, pos: [0, T * 0.93, 0], rot: [Math.PI / 2 - 0.2, 0, 0], ink: 0.8 });
  M(new THREE.CylinderGeometry(L.R * 0.3, L.R * 0.34, 0.1, 14), skin, { parent: torso, pos: [0, T + 0.01, 0], ink: 0.6 });
  // head
  const neck = new THREE.Group(); neck.position.set(0, T + 0.02, 0); torso.add(neck); P.neck = neck;
  const head = new THREE.Group(); head.position.set(0, L.R * 0.94, L.R * 0.06); neck.add(head); P.head = head;
  const faceMat = figure(0xffffff, { map: faceTex(P.id, { mouth: 'smile' }, L) }, true); P.faceMat = faceMat;
  M(new THREE.SphereGeometry(L.R, 64, 44, -Math.PI / 2), faceMat, { parent: head, scale: [1.02, 0.97, 0.97] });
  M(new THREE.SphereGeometry(L.R * 0.15, 28, 20), figure(new THREE.Color(L.skin).multiplyScalar(0.95).offsetHSL(-0.012, 0.08, 0), {}, true), { parent: head, pos: [0, -L.R * 0.24, L.R * 0.965], scale: [1, 0.82, 0.8], ink: 0 }); // (its line is drawn on the face)
  if (L.hairStyle !== 'long') for (const s of [-1, 1]) M(new THREE.SphereGeometry(L.R * 0.21, 16, 12), skin, { parent: head, pos: [s * L.R * 1.0, -L.R * 0.1, 0], scale: [0.55, 1, 0.8], ink: 0.8 }); // (long hair lies over the ears: there they came through it as a jagged spot)
  if (L.mustache) for (const s of [-1, 1]) M(new THREE.SphereGeometry(L.R * 0.24, 14, 10), hair, { parent: head, pos: [s * L.R * 0.17, -L.R * 0.39, L.R * 0.92], scale: [1.15, 0.5, 0.5], rot: [0, 0, -s * 0.35], ink: 0.7 });
  addHair(L, head, hair, P);
  // arms and legs
  P.arms = {}; P.legs = {};
  const [ua, fa] = L.arm, th = L.hip * 0.5, sn = L.hip * 0.5;
  for (const s of [-1, 1]) {
    const up = M(new THREE.CapsuleGeometry(L.armR, ua, 8, 24), sleeve, { parent: root }), fo = M(new THREE.CapsuleGeometry(L.armR * 0.95, fa * 0.82, 8, 24), sleeve, { parent: root });
    const hk = L.R / 0.2 * 1.18, hand = buildHand(skin, s, hk); root.add(hand);
    const cuff = new THREE.Group(); hand.add(cuff); M(new THREE.TorusGeometry(L.armR * 0.82, L.armR * 0.3, 8, 18), sleeve, { parent: cuff, pos: [0, 0.045 * hk, 0], rot: [Math.PI / 2, 0, 0], ink: 0.7 }); hand.cuff = cuff;
    P.arms[s] = { up, fo, hand }; if (L.bandage) for (const f of hand.children) if (f.isGroup && f.children[0]?.geometry?.type === 'CapsuleGeometry') (P.bands ||= []).push(M(new THREE.CylinderGeometry(0.0162 * hk, 0.0162 * hk, 0.026 * hk, 14), mat(0xfffaf0), { parent: f, pos: [0, -0.022 * hk, 0], ink: 0.6 }));
    const thg = M(new THREE.CapsuleGeometry(L.leg * 1.12, th, 8, 24), pants, { parent: root }), shn = M(new THREE.CapsuleGeometry(L.leg * (L.shorts ? 0.78 : 0.98), sn * 0.86, 8, 24), L.shorts ? skin : pants, { parent: root });
    const foot = new THREE.Group(); root.add(foot); const fk = L.leg / 0.06;
    if (L.shorts) M(new THREE.CylinderGeometry(L.leg * 0.86, L.leg * 0.86, 0.05, 14), mat(0xffffff), { parent: foot, pos: [0, 0.085 * fk, -0.005], ink: 0.6 });
    M(new THREE.SphereGeometry(0.078 * fk, 32, 20), mat(L.shoe), { parent: foot, pos: [0, 0.045 * fk, 0.035 * fk], scale: [0.88, 0.78, 1.5] });
    M(new THREE.CylinderGeometry(0.07 * fk, 0.072 * fk, 0.028 * fk, 36), mat(L.sole), { parent: foot, pos: [0, 0.014 * fk, 0.035 * fk], scale: [1.03, 1, 1.68], ink: 0.8 });
    if (L.velcro) for (const z of [0.03, 0.075]) { // two wide velcro straps: no laces (the clue)
      const st = M(new THREE.TorusGeometry(0.066 * fk, 0.015 * fk, 12, 32, Math.PI), mat(0xffd23a), { parent: foot, pos: [0, 0.046 * fk, z * fk], scale: [1.05, z > 0.05 ? 0.86 : 1.0, 1.5], ink: 0.6 }); st.userData.strap = 1;
    }
    P.legs[s] = { th: thg, sh: shn, foot };
  }
  root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; });
  P.lens = { ua: ua + 0.02, fa: fa + 0.02, th: th * 1.0, sn: sn * 1.0 - 0.0 };
  P.face = (f) => { const t = faceTex(P.id, f, L); if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; } };
  const casters = []; root.traverse((o) => { if (o.isMesh && o.castShadow) casters.push(o); });
  P.shade = (on) => { for (const o of casters) o.castShadow = on; };
  P.pose = (p) => pose(P, p || {});
  P.pose({});
  return P;
}
export function makeShade(id, over) { // a shadow with nobody in it
  const P = makePerson(id, over), inv = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  P.root.traverse((o) => { if (o.isMesh) { if (o.castShadow) o.material = inv; else o.visible = false; } }); P.face = () => {}; P.isShade = true;
  if (P.cap) { const q = new THREE.Mesh(new THREE.SphereGeometry(P.L.R * 1.12, 32, 20), inv); q.position.y = P.L.R * 0.2; q.scale.y = 0.85; q.castShadow = true; q.frustumCulled = false; P.cap.add(q); } // no slits of light between head and cap
  return P;
}

// p: at [x,y,z], ry, hipY (drop of the hips, m), sway, lean, twist, tilt, head [pitch, yaw, roll], hand {-1|1: [x,y,z] in the
// figure's own frame, from the ground}, world {-1|1: Vector3} (a hand target in the world), foot {-1|1: [x,y,z,pitch]}, curl, elbow
const AX = V(0, 1, 0), _c = V(), _w = V();
const cap = (m, a, b) => { m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(AX, _c.subVectors(b, a).normalize()); };
// Arms without a blind spot. A fixed pole for the elbow has a direction where the elbow swings round (hand up and forward: the face!), and the shortest turn from
// "fingers down" to the forearm spins the hand when the forearm points straight up. Here both are turned from a pose in front of the body instead, so the only blind spot
// is behind the shoulder blade, where no hand ever goes; everything else is an extra turn round the arm by smooth amounts.
const _hq = new THREE.Quaternion(), D0 = V(0, -0.6, 0.8), F0 = V(0, -0.35, 0.9367).normalize(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), DOWN = V(0, -1, 0), QF0 = new THREE.Quaternion().setFromUnitVectors(DOWN, F0), sstep = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function elbowDir(d, s) { const e = V(s * 0.5, -0.8, -0.6).applyQuaternion(_q.setFromUnitVectors(D0, d)); e.addScaledVector(d, -e.dot(d)).normalize(); const a = 0.95 * sstep(-0.1, 0.85, d.y) * s; return e.clone().multiplyScalar(Math.cos(a)).add(V().crossVectors(d, e).multiplyScalar(Math.sin(a))); }
function handTurn(q, f, s, set = 0) { q.setFromUnitVectors(F0, f).multiply(QF0); return q.premultiply(_r.setFromAxisAngle(f, set * -0.8 * s * sstep(0.35, 0.95, -f.x * s) * (1 - sstep(0.3, 0.8, f.y)) + (1 - set) * s * (0.3 + 1.05 * (1 - sstep(0.1, 0.75, f.y))))); } // (a hanging or a stretched arm: the palm faces the body, the thumb is in front or on top; a raised hand: the palm faces the face. Shots that turn the wrist themselves (set, 0..1) count from the plain hand; the two are mixed, never switched)
// a hand that would sink into the head or the chest stays on its surface
function outside(P, tg, s) { const { L, root, torso, head } = P, w = root.localToWorld(tg.clone()), h = head.worldToLocal(w.clone()), R = L.R * 1.0 + L.armR * 0.55, n = h.length(); let hit = 0;
  if (n < R) { const b = (R - n) * 1.6; h.x += b * 0.5 * s; h.y -= b * 0.25; h.z += b; h.setLength(R - (R - n) * 0.12); // (from deep inside it always comes out at the front: a hand passing by goes round the face)
     w.copy(head.localToWorld(h)); hit = 1; }
  const u = torso.worldToLocal(w.clone()); if (u.y > -0.04 && u.y < L.tor * 0.96) { const rr = L.sh * (L.belly || 1) * (u.y < L.tor * 0.62 ? 1 : 1 - 0.3 * (u.y / L.tor - 0.62) / 0.34) + L.armR * 0.75, x = u.x, z = u.z / 0.8, m = Math.hypot(x, z); if (m < rr) { const k = rr - (rr - m) * 0.12, b = (rr - m) * 1.6, a = Math.atan2(x + b * 0.7 * s, z + b); u.x = Math.sin(a) * k; u.z = Math.cos(a) * k * 0.8; w.copy(torso.localToWorld(u)); hit = 1; } }
  return hit ? root.worldToLocal(w) : tg; }
// pose = what the shot asks for, worked out in numbers (resolve), then put on the figure. Between the two a film may smooth it over a few frames (POSETAP, town/kit.js).
function pose(P, p) {
  const { L, root, hips, torso, neck, lens } = P;
  if (p.at) root.position.set(...p.at); if (p.ry !== undefined) root.rotation.set(p.rx || 0, p.ry, p.rz || 0, 'YXZ');
  const h = p.head || [0, 0, 0], sq = p.squash ?? 1, r = { hip: [p.sway || 0, L.hip - (p.hipY || 0) + 0.03, p.hipZ || 0], hr: [p.hipTwist || 0], tor: [p.lean || 0, p.twist || 0, p.tilt || 0], neck: [h[0], h[1], h[2] || 0], tuft: [p.tuft?.[0] || 0, p.tuft?.[1] || 0] };
  const body = (q) => { hips.position.set(q.hip[0] + (p.jit || 0), q.hip[1], q.hip[2]); hips.rotation.set(0, q.hr[0], 0); torso.rotation.set(q.tor[0], q.tor[1], q.tor[2], 'YXZ'); neck.rotation.set(q.neck[0], q.neck[1] + (p.jitH || 0), q.neck[2], 'YXZ'); torso.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); if (P.tuft) P.tuft.rotation.set(q.tuft[0], 0, q.tuft[1]); root.updateMatrixWorld(true); };
  body(r); const tq = () => hips.quaternion.clone().multiply(torso.quaternion); // (arms belong to the chest: when it turns or bends, elbows and palms turn with it)
  const shoulder = (s) => root.worldToLocal(torso.localToWorld(V(s * L.sh * 0.98, L.tor * 0.8, 0)));
  for (const s of [-1, 1]) {
    const sh = shoulder(s); let tg = p.world?.[s] ? root.worldToLocal(p.world[s].clone()) : p.hand?.[s] ? V(...p.hand[s]) : V(s * (L.sh + 0.075), sh.y - (lens.ua + lens.fa) * 0.95, 0.05);
    { const v = V().subVectors(tg, sh), A = (lens.ua + lens.fa) * 0.999, n = v.length(); P.far = P.far || {}; P.far[s] = p.world?.[s] ? Math.max(0, n - A) : 0; if (n > A) tg = sh.clone().addScaledVector(v, A / n); } // (a thing out of reach: the arm points at it; without this the hand would be there in one frame)
    const pole = p.elbow?.[s] ? V(...p.elbow[s]).normalize() : elbowDir(V().subVectors(tg, sh).normalize().applyQuaternion(tq().invert()), s).applyQuaternion(tq()), wr = p.wrist?.[s] || [0, 0, 0];
    r['h' + s] = tg.toArray(); r['e' + s] = pole.toArray(); r['w' + s] = [wr[0] || 0, wr[1] || 0, wr[2] || 0]; r['c' + s] = [p.curl?.[s] ?? 0.35, p.spread?.[s] ?? 0.12];
    const f = p.foot?.[s] || [s * L.sh * 0.55, 0, 0, 0]; r['f' + s] = [f[0], f[1] || 0, f[2] || 0, f[3] || 0, f[4] ?? s * 0.12, p.foot?.[s] ? 1 : (L.hip + 0.01 - L.leg * 1.35) / L.hip / 0.992]; r['k' + s] = V(...(p.knee?.[s] || [s * 0.12, 0.1, 1])).normalize().toArray();
  }
  const q = globalThis.POSETAP ? globalThis.POSETAP(P, r) : r; if (q !== r) body(q);
  const hy = q.hip[1];
  for (const s of [-1, 1]) {
    const sh = shoulder(s); let tg = V(...q['h' + s]); if (!p.inside) tg = outside(P, tg, s);
    const pole = V(...q['e' + s]).normalize(), { elbow, end } = ik2(sh, tg, lens.ua, lens.fa, pole), A = P.arms[s];
    cap(A.up, sh, elbow); cap(A.fo, elbow, end); A.hand.position.copy(end);
    if (globalThis.ARMQA) (P.qa ||= {})[s] = { sh: sh.clone(), el: elbow.clone(), end: end.clone(), tg: tg.clone(), world: !!p.world?.[s], far: P.far[s] };
    _w.subVectors(end, elbow).normalize(); handTurn(A.hand.quaternion, _w.applyQuaternion(tq().invert()), s, sstep(0, 0.5, Math.hypot(...q['w' + s]))); A.hand.quaternion.premultiply(tq());
    const wr = q['w' + s]; if (wr[0] || wr[1] || wr[2]) { _hq.copy(A.hand.quaternion); A.hand.rotateY(wr[0]); A.hand.rotateX(wr[1]); A.hand.rotateZ(wr[2]); A.hand.cuff.quaternion.copy(A.hand.quaternion).invert().multiply(_hq); } else A.hand.cuff.quaternion.identity(); // (the cuff stays on the arm)
    if (p.cross?.[s]) A.hand.cross(p.cross[s]); else if (p.point?.[s]) A.hand.point(p.point[s]); else A.hand.curl(...q['c' + s]);
    const hip = V(q.hip[0] + s * L.sh * 0.48, hy - 0.02, q.hip[2]), f = q['f' + s], legs = P.legs;
    const ank = V(f[0], f[1] + L.leg * 1.35, f[2]), m = f[5], g = ik2(hip, ank, lens.th * m, lens.sn * m, V(...q['k' + s]).normalize());
    cap(legs[s].th, hip, g.elbow); cap(legs[s].sh, g.elbow, g.end);
    legs[s].foot.position.set(g.end.x, g.end.y - L.leg * 1.35 + 0.005, g.end.z); legs[s].foot.rotation.set(f[3], f[4], 0, 'YXZ');
  }
  root.updateMatrixWorld(true); if (globalThis.ARMQA) globalThis.ARMQA.add(P);
}
export const handW = (P, s) => P.arms[s].hand.getWorldPosition(V());
export const headW = (P) => P.head.getWorldPosition(V());

// ---- moves: pose parts as pure functions of time -------------------------------------------------------------
// walk/run cycle. ph: phase in steps (1 = two steps), amp: stride length in m, up: how high the feet lift
export function gait(P, ph, { stride = 0.5, lift = 0.09, run = 0, arms = 1, lean } = {}) {
  const L = P.L, foot = {}, hand = {}, w = ph * Math.PI * 2;
  for (const s of [-1, 1]) {
    const a = w + (s > 0 ? 0 : Math.PI), u = ((a / (Math.PI * 2)) % 1 + 1) % 1, st = run ? 0.42 : 0.58; // stance share
    let z, y, r;
    if (u < st) { const k = u / st; z = stride * (0.5 - k); y = 0; r = k > 0.75 ? (k - 0.75) * 2.4 : k < 0.12 ? -(0.12 - k) * 3 : 0; }
    else { const k = (u - st) / (1 - st), e = k * k * (3 - 2 * k); z = stride * (-0.5 + e); y = Math.sin(k * Math.PI) * lift * (run ? 2.1 : 1); r = 0.6 * (1 - k) - 0.35 * k * k + (run ? 0.5 * Math.sin(k * Math.PI) : 0); }
    foot[s] = [s * L.sh * 0.42, y, z, r, 0];
    const sw = -Math.sin(a - 0.4) * Math.min(stride * 0.5 * arms, (L.arm[0] + L.arm[1]) * 0.68); // (never further than the arm is long)
    // arms swing against the legs
    hand[s] = run ? [s * (L.sh + 0.05), L.hip + L.tor * 0.42 - sw * 0.35, 0.1 - sw * 0.85] : [s * (L.sh + 0.07), L.hip + 0.03 + L.tor * 0.8 - (L.arm[0] + L.arm[1] + 0.04) * 0.93 + Math.abs(sw) * 0.16, 0.05 - sw * 0.9];
  }
  const bob = Math.abs(Math.sin(w + (run ? 0.9 : 0.5)));
  return { foot, hand, hipY: (run ? 0.07 : 0.028) * L.hip / 0.6 - bob * (run ? 0.06 : 0.02), lean: lean ?? (run ? 0.24 : 0.04), twist: Math.sin(w) * (run ? 0.2 : 0.09), hipTwist: -Math.sin(w) * 0.08, tuft: [Math.sin(w * 2 - 0.9) * (run ? 0.35 : 0.12), Math.sin(w) * 0.12], curl: run ? { [-1]: 0.9, 1: 0.9 } : undefined };
}
