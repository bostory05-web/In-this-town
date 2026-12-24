// "In this town..." people: chunky cel-shaded toys (script/town/STYLE.md). Origin on the ground between the feet, +z forward.
import * as THREE from 'three';
import { M, canvasTex, ik2, lathe, between } from '../epgranny/toon3d.js';
import { toon, bake } from './bake.js';

const V = (...a) => new THREE.Vector3(...a);
const css = (n) => '#' + n.toString(16).padStart(6, '0');
const INKC = '#24121f', FW = 2048, FH = 1024, PX = FW / 360, X = (a) => FW / 2 + a * PX, Y = (e) => FH / 2 - e * PX;

export const FACES = {
  sad: { sad: 1.1, mouth: 'wobble', lid: 0.1, look: [0, -3] }, brave: { angry: 1, mouth: 'smile' }, sleep: { closed: 'calm', mouth: 'smile', sad: 0.5 }, sob: { closed: 'calm', sad: 1.3, mouth: 'O', tears: true }, hush: { closed: 'calm', sad: 0.9, mouth: 'smile', tears: true },
  smug: { lid: 0.32, mouth: 'smile', browUp: 3 }, calm: { mouth: 'smile' }, warm: { mouth: 'grin', lid: 0.08, sad: 0.25 }, evil: { angry: 1.7, tiny: true, mouth: 'grin', lid: 0.22 }, puzzled: { mouth: 'flat', angry: 0.5, browUp: 2, look: [2, 2] }, wink: { closed: 'happy', mouth: 'smile', browUp: 3 }, yawn: { closed: 'calm', mouth: 'O', browUp: 2 }, beg: { sad: 0.9, mouth: 'grin', browUp: 3, look: [0, 4] }, talk: { mouth: 'O' }, sayhi: { mouth: 'grin', browUp: 3 }, mute: { mouth: 'O', sad: 0.9, browUp: 4 }, soft: { closed: 'calm', mouth: 'smile', sad: 0.4 }, joy: { closed: 'happy', mouth: 'grin', tears: true }, stern: { lid: 0.3, mouth: 'flat' }, happy: { closed: 'happy', mouth: 'grin' }, proud: { closed: 'happy', mouth: 'smile', browUp: 3 },
  flat: { lid: 0.42, mouth: 'flat' }, shock: { tiny: true, wide: 1.1, browUp: 6, mouth: 'O' }, worry: { sad: 1, mouth: 'wobble', look: [0, 3] },
  fine: { sad: 0.7, mouth: 'smile', wet: true }, cry: { sad: 1.2, mouth: 'wobble', wet: true, tears: true }, love: { sad: 0.5, lid: 0.12, mouth: 'smile', wet: true }, up: { mouth: 'o', look: [0, 6], browUp: 3 },
};
function eye(c, s, e, iris, skinD, fine) {
  const cx = X(s * 21), cy = Y(-1), w = e.wide || 1, rx = 10 * PX * w, ry = 14.5 * PX * w;
  c.lineCap = 'round'; c.strokeStyle = INKC;
  if (e.closed) { c.lineWidth = 2.6 * PX; c.beginPath(); c.moveTo(cx - rx, cy + 3 * PX); c.quadraticCurveTo(cx, cy + (e.closed === 'happy' ? -14 : 12) * PX, cx + rx, cy + 3 * PX); c.stroke(); return; }
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = '#fffdf8'; c.fill(); c.clip();
  const [lx, ly] = e.look || [0, 0], px = cx + lx * PX - s * 1.2 * PX, py = cy - ly * PX + PX, r = (e.tiny ? 4 : 7.4) * PX;
  c.fillStyle = iris; c.beginPath(); c.ellipse(px, py, r, r * 1.22, 0, 0, 7); c.fill();
  if (fine) { c.strokeStyle = 'rgba(255,240,190,0.38)'; c.lineWidth = 0.7 * PX; for (let i = 0; i < 14; i++) { const a = i * 0.449; c.beginPath(); c.moveTo(px + Math.cos(a) * r * 0.66, py + Math.sin(a) * r * 0.85); c.lineTo(px + Math.cos(a) * r * 0.92, py + Math.sin(a) * r * 1.12); c.stroke(); } c.strokeStyle = 'rgba(30,12,30,0.6)'; c.lineWidth = 0.9 * PX; c.beginPath(); c.ellipse(px, py, r, r * 1.22, 0, 0, 7); c.stroke(); const g = c.createLinearGradient(0, cy - ry, 0, cy); g.addColorStop(0, 'rgba(120,90,160,0.42)'); g.addColorStop(1, 'rgba(120,90,160,0)'); c.fillStyle = g; c.fillRect(cx - rx, cy - ry, rx * 2, ry); }
  c.fillStyle = '#150b14'; c.beginPath(); c.ellipse(px, py, r * 0.62, r * 0.8, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px + r * 0.36, py - r * 0.5, r * 0.32, 0, 7); c.arc(px - r * 0.35, py + r * 0.5, r * 0.15, 0, 7); c.fill();
  if (e.wet) { c.fillStyle = 'rgba(150,205,240,0.85)'; c.beginPath(); c.ellipse(cx, cy + ry * 1.02, rx, ry * 0.3, 0, 0, 7); c.fill(); }
  if (e.lid) { c.fillStyle = skinD; c.fillRect(cx - rx * 1.2, cy - ry * 1.1, rx * 2.4, ry * 2.2 * e.lid); c.fillStyle = INKC; c.fillRect(cx - rx * 1.2, cy - ry * 1.1 + ry * 2.2 * e.lid, rx * 2.4, 2.2 * PX); }
  c.restore();
  c.lineWidth = 1.7 * PX; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.stroke();
  c.lineWidth = 2.8 * PX; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  if (fine > 1 && !e.lid) { c.lineWidth = 1.9 * PX; for (const [a, l] of [[-0.95, 4.4], [-0.62, 4.6], [-0.3, 3.8]]) { const x = cx + s * Math.cos(a) * rx, y = cy + Math.sin(a) * ry; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * l * 0.6 * PX, y - l * 0.25 * PX, x + s * l * 0.8 * PX, y - l * 0.75 * PX); c.stroke(); } }
  if (e.tears) { c.strokeStyle = '#8fc6ea'; c.lineWidth = 3.6 * PX; c.beginPath(); c.moveTo(cx + s * 4 * PX, cy + ry); c.quadraticCurveTo(cx + s * 7 * PX, cy + ry + 9 * PX, cx + s * 5 * PX, cy + ry + 17 * PX); c.stroke(); }
}
function drawFace(c, e, P) {
  const skin = css(P.skin); c.fillStyle = skin; c.fillRect(0, 0, FW, FH);
  for (const s of [-1, 1]) { const g = c.createRadialGradient(X(s * 36), Y(-20), 0, X(s * 36), Y(-20), 11 * PX); g.addColorStop(0, P.blush || 'rgba(235,80,70,0.42)'); g.addColorStop(1, 'rgba(235,80,70,0)'); c.fillStyle = g; c.fillRect(X(s * 36) - 12 * PX, Y(-20) - 12 * PX, 24 * PX, 24 * PX); }
  for (const s of [-1, 1]) {
    eye(c, s, e, P.iris || '#5b3218', css(P.skinD), P.fine);
    c.strokeStyle = P.browC || '#38202a'; c.lineWidth = (P.brow || 3.6) * PX; c.lineCap = 'round';
    const b = 19 + (e.browUp || 0), sd = ((e.sad || 0) - (e.angry || 0)) * 5;
    c.beginPath(); c.moveTo(X(s * 13), Y(b + sd)); c.quadraticCurveTo(X(s * 21), Y(b + 4 + sd * 0.4), X(s * 30), Y(b - sd * 0.6)); c.stroke();
  }
  if (P.freckles) { c.fillStyle = 'rgba(150,70,40,0.55)'; for (const s of [-1, 1]) for (const [a, b, r] of [[29, -17, 1.1], [34, -21, 1.3], [39, -16.5, 1], [32, -25, 0.9], [42, -22, 1.1], [26, -22, 0.8]]) { c.beginPath(); c.arc(X(s * a), Y(b), r * PX, 0, 7); c.fill(); } }
  if (P.old) { c.strokeStyle = 'rgba(120,60,50,0.42)'; c.lineWidth = 1.2 * PX; for (const s of [-1, 1]) { for (const [a, b, k] of [[34, 6, 3], [35, 1, 0], [34, -4, -3]]) { c.beginPath(); c.moveTo(X(s * a), Y(b)); c.lineTo(X(s * (a + 6)), Y(b + k)); c.stroke(); } c.beginPath(); c.moveTo(X(s * 15), Y(-21)); c.quadraticCurveTo(X(s * 20), Y(-27), X(s * 17), Y(-35)); c.stroke(); } c.beginPath(); c.moveTo(X(-10), Y(36)); c.quadraticCurveTo(X(0), Y(38), X(10), Y(36)); c.stroke(); }
  if (P.beard) { c.fillStyle = 'rgba(60,34,50,0.20)'; c.beginPath(); c.ellipse(X(0), Y(-46), 44 * PX, 22 * PX, 0, 0, 7); c.fill(); }
  const cx = X(0), cy = Y(P.mouthY || -33); c.strokeStyle = INKC; c.fillStyle = '#5a1226'; c.lineWidth = 2.2 * PX; c.lineJoin = 'round'; c.beginPath();
  const m = e.mouth;
  if (m === 'smile') { c.moveTo(cx - 8 * PX, cy - PX); c.quadraticCurveTo(cx, cy + 6 * PX, cx + 8 * PX, cy - PX); c.stroke(); }
  else if (m === 'flat') { c.moveTo(cx - 6 * PX, cy); c.lineTo(cx + 6 * PX, cy); c.stroke(); }
  else if (m === 'wobble') { c.moveTo(cx - 8 * PX, cy + 3 * PX); c.bezierCurveTo(cx - 4 * PX, cy - 5 * PX, cx - 2 * PX, cy + 2 * PX, cx, cy - PX); c.bezierCurveTo(cx + 2 * PX, cy - 4 * PX, cx + 5 * PX, cy - 3 * PX, cx + 8 * PX, cy + 3 * PX); c.stroke(); }
  else if (m === 'o' || m === 'O') { const r = (m === 'O' ? 6 : 3.4) * PX; c.ellipse(cx, cy, r * 0.85, r, 0, 0, 7); c.fill(); c.stroke(); }
  else if (m === 'grin') { c.moveTo(cx - 11 * PX, cy - 3 * PX); c.quadraticCurveTo(cx, cy + 15 * PX, cx + 11 * PX, cy - 3 * PX); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ee7484'; c.beginPath(); c.ellipse(cx, cy + 3.5 * PX, 5 * PX, 2 * PX, 0, 0, 7); c.fill(); }
}

// The cast. Each one: a hair/hat SHAPE and 2-3 flat colours.
const SK = { skin: 0xd8935f, skinD: 0xc07c4c, hair: 0x54323a };
export const CAST = {
  theo: { ...SK, H: 1.06, R: 0.2, leg: 0.3, torso: 0.31, w: 0.125, arm: 0.28, limb: 0.05, hairDo: 'curls', curl: 0.066, coat: 0xe0453a, shirt: 0xfff0d2, pants: 0x3c5a9a, shoe: 0xffc62e, boots: true, brow: 3.2 },
  dad: { ...SK, H: 1.74, R: 0.205, leg: 0.68, torso: 0.52, w: 0.17, arm: 0.56, limb: 0.058, hairDo: 'curls', curl: 0.045, coat: 0x3f8f6b, shirt: 0xf7ead0, tie: 0xe39a2c, pants: 0x6b4a3c, shoe: 0x3a2430, glasses: 0x2a1a2a, stache: true, hat: 0x8a5a3a, brow: 4, mouthY: -39 },
  theo32: { ...SK, H: 1.74, R: 0.205, leg: 0.68, torso: 0.52, w: 0.175, arm: 0.56, limb: 0.06, hairDo: 'curls', curl: 0.05, coat: 0xe0453a, shirt: 0xfff0d2, pants: 0x34466f, shoe: 0x7a4526, hat: 0x8a5a3a, brow: 4 },
  man: { skin: 0xf0bd96, skinD: 0xdba27c, hair: 0x9a94a8, H: 1.7, R: 0.205, leg: 0.64, torso: 0.52, w: 0.19, arm: 0.54, limb: 0.06, hairDo: 'curls', curl: 0.045, coat: 0x4a6f9e, shirt: 0xf7ead0, pants: 0x4a3f55, shoe: 0x33222c, hat: 0x5a3f7a, band: 0xf7ead0, brow: 4, iris: '#3f6f8f' },
  mom: { ...SK, hair: 0x43262e, H: 1.62, R: 0.2, leg: 0.62, torso: 0.47, w: 0.145, arm: 0.5, limb: 0.05, hairDo: 'curls', curl: 0.085, coat: 0xffc62e, shirt: 0xfff0d2, pants: 0x2f8f92, shoe: 0xe0453a, brow: 3 },
  baker: { skin: 0xf3c7a6, skinD: 0xe0aa86, hair: 0x7a4a2c, H: 1.7, R: 0.215, leg: 0.55, torso: 0.56, w: 0.24, arm: 0.54, limb: 0.066, hairDo: 'curls', curl: 0.045, coat: 0xfff6ea, shirt: 0xff9db4, pants: 0x6b4a5c, shoe: 0x33222c, chef: true, hat: 0xffffff, stache: true, brow: 4, mouthY: -39 },
  tuba: { skin: 0xe9b08a, skinD: 0xd2946e, hair: 0x33222c, H: 1.7, R: 0.205, leg: 0.62, torso: 0.52, w: 0.21, arm: 0.54, limb: 0.06, hairDo: 'curls', curl: 0.045, coat: 0x3557b0, shirt: 0xffc62e, pants: 0xfff0dc, shoe: 0x33222c, shako: true, hat: 0x3557b0, brow: 4 },
  drum: { skin: 0x9a6242, skinD: 0x82502f, hair: 0x2c1a20, H: 1.62, R: 0.2, leg: 0.6, torso: 0.48, w: 0.16, arm: 0.5, limb: 0.054, hairDo: 'curls', curl: 0.045, coat: 0x3557b0, shirt: 0xffc62e, pants: 0xfff0dc, shoe: 0x33222c, shako: true, hat: 0x3557b0, brow: 3 },
  horn: { skin: 0xf6cda8, skinD: 0xe3b08a, hair: 0xc9682c, H: 1.66, R: 0.2, leg: 0.62, torso: 0.49, w: 0.155, arm: 0.52, limb: 0.054, hairDo: 'curls', curl: 0.05, coat: 0x3557b0, shirt: 0xffc62e, pants: 0xfff0dc, shoe: 0x33222c, shako: true, hat: 0x3557b0, brow: 3, iris: '#3c7a4a' },
  lady: { skin: 0xf0c3a4, skinD: 0xd9a586, hair: 0xd9d6e6, H: 1.52, R: 0.2, leg: 0.52, torso: 0.46, w: 0.17, arm: 0.48, limb: 0.054, hairDo: 'bun', curl: 0.06, coat: 0xe57f9a, shirt: 0xfff0d2, pants: 0x7a5aa0, shoe: 0x5a3a4a, brow: 3 },
  nora: { fine: 2, skin: 0xf2b893, skinD: 0xdc9a76, hair: 0xb8492a, H: 1.12, R: 0.2, leg: 0.34, torso: 0.33, w: 0.122, arm: 0.3, limb: 0.046, hairDo: 'braids', coat: 0x2f9c95, shirt: 0xfff0d2, stripes: 0xe86a5a, dungaree: 1, pants: 0xfff0d2, tights: 0xe86a5a, shoe: 0x7a3f34, brow: 3, browC: '#7a2f1e', iris: '#2f8a6a', freckles: 1, ribbon: 0xffd23f, skirt: 0.24, mouthY: -34 },
  gran: { fine: 2, old: 1, skin: 0xefb594, skinD: 0xd6967a, hair: 0xe6e2ee, H: 1.5, R: 0.2, leg: 0.52, torso: 0.45, w: 0.165, arm: 0.47, limb: 0.052, hairDo: 'granbun', coat: 0x8a4f9e, knit: 1, shirt: 0xfff0d2, pants: 0x55407a, shoe: 0x5a3a4a, brow: 3, browC: '#b9b2c6', iris: '#2f8a6a', glasses: 0xe0a83c, skirt: 0.44, apron: 0xfff4e2, ear: 0xffe9b0, mouthY: -36 },
  nora34: { fine: 2, skin: 0xf2b893, skinD: 0xdc9a76, hair: 0xb8492a, H: 1.62, R: 0.2, leg: 0.6, torso: 0.47, w: 0.145, arm: 0.5, limb: 0.05, hairDo: 'braid1', coat: 0x2f9c95, shirt: 0xfff0d2, stripes: 0xe86a5a, pants: 0x34507a, shoe: 0x7a3f34, brow: 3, browC: '#7a2f1e', iris: '#2f8a6a', freckles: 1, ribbon: 0xffd23f, ear: 0xffd23f, mouthY: -34 },
  soupman: { fine: 1, skin: 0xd99a6c, skinD: 0xc0804f, hair: 0x3a2430, H: 1.72, R: 0.205, leg: 0.65, torso: 0.52, w: 0.17, arm: 0.55, limb: 0.057, hairDo: 'curls', curl: 0.05, coat: 0x4a6fae, shirt: 0xfff6ea, tie: 0xe0453a, pants: 0x6b4a5c, shoe: 0x33222c, stache: true, brow: 4, mouthY: -39 },
  rosa: { fine: 2, skin: 0x9a6242, skinD: 0x82502f, hair: 0x33202a, H: 1.62, R: 0.198, leg: 0.6, torso: 0.47, w: 0.142, arm: 0.5, limb: 0.048, hairDo: 'curls', curl: 0.082, coat: 0xf07f9a, shirt: 0xfff0d2, pants: 0xf07f9a, tights: 0x9a6242, shoe: 0xe0453a, brow: 3, skirt: 0.4, ear: 0xffd23f },
  waiter: { fine: 1, skin: 0xf3c7a6, skinD: 0xe0aa86, hair: 0x7a4a2c, H: 1.7, R: 0.215, leg: 0.55, torso: 0.56, w: 0.235, arm: 0.54, limb: 0.064, hairDo: 'curls', curl: 0.045, coat: 0xfff6ea, shirt: 0xff9db4, pants: 0x4a3f55, shoe: 0x33222c, chef: true, hat: 0xffffff, stache: true, brow: 4, mouthY: -39 },
  walker: { fine: 1, skin: 0xf0c3a4, skinD: 0xd9a586, hair: 0xd9d6e6, H: 1.52, R: 0.2, leg: 0.52, torso: 0.46, w: 0.17, arm: 0.48, limb: 0.054, hairDo: 'bun', curl: 0.06, coat: 0xe57f9a, shirt: 0xfff0d2, pants: 0x7a5aa0, shoe: 0x5a3a4a, brow: 3, old: 1, skirt: 0.34 },
  post: { fine: 1, skin: 0x8a5a3c, skinD: 0x70452b, hair: 0x2c1a20, H: 1.7, R: 0.204, leg: 0.64, torso: 0.51, w: 0.165, arm: 0.54, limb: 0.056, hairDo: 'curls', curl: 0.045, coat: 0xe0803a, shirt: 0xfff0d2, tie: 0x34507a, pants: 0x34507a, shoe: 0x33222c, hat: 0x34507a, band: 0xffd23f, brow: 4 },
  boy: { fine: 1, skin: 0xe9b08a, skinD: 0xd2946e, hair: 0xe0b050, H: 1.1, R: 0.198, leg: 0.32, torso: 0.32, w: 0.125, arm: 0.29, limb: 0.048, hairDo: 'curls', curl: 0.06, coat: 0x5b7fd0, shirt: 0xfff0d2, stripes: 0x5b7fd0, pants: 0x7a5a3c, shoe: 0xe0453a, brow: 3, iris: '#3f6f8f', freckles: 1 },
  // The Town That Forgets
  sam: { fine: 1, skin: 0xf0b48c, skinD: 0xd9966e, hair: 0x4a2a2c, H: 1.12, R: 0.2, leg: 0.33, torso: 0.33, w: 0.122, arm: 0.3, limb: 0.047, hairDo: 'mop', coat: 0x4f86d9, shirt: 0xfff6e2, stripes: 0x4f86d9, pants: 0x4f86d9, shoe: 0xffb43a, brow: 3.4, browC: '#3a1f24', iris: '#4a7ac0', mouthY: -34 },
  mum: { fine: 2, skin: 0xf0b48c, skinD: 0xd9966e, hair: 0x4a2a2c, H: 1.62, R: 0.2, leg: 0.6, torso: 0.47, w: 0.145, arm: 0.5, limb: 0.05, hairDo: 'bob', coat: 0xf0a030, shirt: 0xfff6e2, pants: 0xd8493f, shoe: 0x7a3f34, brow: 2.8, browC: '#3a1f24', iris: '#4a7ac0', skirt: 0.42, apron: 0xfff4e2, ear: 0xffe9b0, band: 0xd8493f, mouthY: -34 },
  teach: { fine: 2, old: 1, skin: 0xb87a52, skinD: 0x9c6240, hair: 0xb9b2c6, H: 1.6, R: 0.2, leg: 0.58, torso: 0.46, w: 0.15, arm: 0.49, limb: 0.05, hairDo: 'granbun', coat: 0x3f8f6b, shirt: 0xfff0d2, pants: 0x2f5f6a, shoe: 0x3a2430, brow: 3, browC: '#8a8298', iris: '#5b3218', glasses: 0xd8493f, skirt: 0.42, mouthY: -36 },
  dent1: { fine: 1, skin: 0xf6cda8, skinD: 0xe3b08a, hair: 0xe0b050, H: 1.7, R: 0.205, leg: 0.64, torso: 0.51, w: 0.165, arm: 0.54, limb: 0.056, hairDo: 'curls', curl: 0.05, coat: 0xfaf8ff, shirt: 0x9fdcd2, tie: 0x2f9c95, pants: 0x2f9c95, shoe: 0xfaf8ff, brow: 3, iris: '#2f8a6a' },
  dent2: { fine: 1, skin: 0xe2c3a8, skinD: 0xc6a184, hair: 0x5a4a78, H: 1.72, R: 0.205, leg: 0.66, torso: 0.52, w: 0.15, arm: 0.56, limb: 0.054, hairDo: 'curls', curl: 0.075, coat: 0xcfc8dc, shirt: 0x5a4a78, tie: 0xe0342e, pants: 0x3a3450, shoe: 0x24121f, stache: true, brow: 6, iris: '#8a3a2a', mouthY: -40 },
  // The Town With No Lies: one family, sandy hair and big brows
  ollie: { fine: 1, skin: 0xf3bd94, skinD: 0xdc9f76, hair: 0xc98a3c, H: 1.2, R: 0.2, leg: 0.37, torso: 0.34, w: 0.122, arm: 0.33, limb: 0.046, hairDo: 'mop', coat: 0x3fa066, shirt: 0xfff6e2, stripes: 0x3fa066, pants: 0x3c5a9a, shoe: 0xe0453a, brow: 4, browC: '#8a5520', iris: '#4a8a5a', freckles: 1, mouthY: -34 },
  papa: { fine: 1, tired: 1, beard: 1, skin: 0xf3bd94, skinD: 0xdc9f76, hair: 0xb87a34, H: 1.76, R: 0.205, leg: 0.68, torso: 0.53, w: 0.165, arm: 0.57, limb: 0.056, hairDo: 'mop', coat: 0x3f5a8c, shirt: 0xfffaf0, tie: 0xf08a2c, pants: 0x3f5a8c, shoe: 0x4a2f28, brow: 5, browC: '#7a4a1c', iris: '#4a8a5a', mouthY: -36 },
  mama: { fine: 2, skin: 0xe9a67c, skinD: 0xcf8a62, hair: 0x7a2f3c, H: 1.64, R: 0.2, leg: 0.61, torso: 0.47, w: 0.145, arm: 0.51, limb: 0.049, hairDo: 'braid1', ribbon: 0xffd23f, coat: 0xe06a9a, shirt: 0xfff0d2, pants: 0xe06a9a, tights: 0xe9a67c, shoe: 0x7a3f64, brow: 3, browC: '#5a1f2c', iris: '#7a4a2a', skirt: 0.42, ear: 0xffd23f, mouthY: -34 },
  bea: { fine: 2, skin: 0xf0b48a, skinD: 0xd9966c, hair: 0xe0a848, H: 1.0, R: 0.195, leg: 0.28, torso: 0.3, w: 0.12, arm: 0.28, limb: 0.045, hairDo: 'puffs', curl: 0.052, coat: 0xffc62e, shirt: 0xfff0d2, pants: 0xff8f4a, tights: 0xfff0d2, shoe: 0x3fa7a0, brow: 3.2, browC: '#8a5a20', iris: '#4a8a5a', skirt: 0.2, mouthY: -34 },
  nan: { fine: 2, old: 1, skin: 0xefb594, skinD: 0xd6967a, hair: 0xd9c9f2, H: 1.46, R: 0.2, leg: 0.5, torso: 0.45, w: 0.17, arm: 0.47, limb: 0.052, hairDo: 'granbun', coat: 0x3fa7a0, knit: 1, shirt: 0xfff0d2, pants: 0x2f6f7a, shoe: 0xd63f6a, brow: 3.4, browC: '#a493c4', iris: '#4a8a5a', glasses: 0xd63f6a, skirt: 0.42, ear: 0xff8fb0, mouthY: -36 },
  mayor: { fine: 1, skin: 0xf0b898, skinD: 0xd99a78, hair: 0x5a4a52, H: 1.62, R: 0.215, leg: 0.5, torso: 0.6, w: 0.25, arm: 0.55, limb: 0.064, hairDo: 'curls', curl: 0.05, coat: 0x7a3f9a, shirt: 0xfff6ea, tie: 0xffc62e, pants: 0x3a3450, shoe: 0x24121f, stache: true, brow: 5, mouthY: -40, iris: '#3f6f8f' },
  boss: { fine: 1, skin: 0xe2c3a8, skinD: 0xc6a184, hair: 0x5a5470, H: 1.7, R: 0.205, leg: 0.62, torso: 0.54, w: 0.2, arm: 0.55, limb: 0.06, hairDo: 'curls', curl: 0.045, coat: 0x6b6474, shirt: 0xfff6ea, tie: 0x3a3450, pants: 0x4a4458, shoe: 0x24121f, brow: 5, iris: '#5b5a70', mouthY: -36 },
  // The Floor Is Lava: every head has its own shape (hs), so nobody looks like anybody else
  kit: { fine: 1, hs: [0.98, 1.03, 0.99], skin: 0xe6a878, skinD: 0xcc8c5e, hair: 0x2f3358, H: 1.16, R: 0.2, leg: 0.36, torso: 0.33, w: 0.12, arm: 0.33, limb: 0.045, hairDo: 'quiff', goggles: 0x8a4a2c, coat: 0xff7a2e, shirt: 0xfff6e2, stripes: 0x34507a, pants: 0x34507a, shoe: 0xf4f0ff, brow: 4.4, browC: '#23264a', iris: '#6a3f22', mouthY: -34 },
  wren: { fine: 2, hs: [1.05, 0.96, 1.02], skin: 0x935a3a, skinD: 0x7a4528, hair: 0x3a2028, H: 1.14, R: 0.2, leg: 0.35, torso: 0.33, w: 0.122, arm: 0.32, limb: 0.045, hairDo: 'afro', curl: 0.06, band: 0x3fd0b0, coat: 0xffc62e, shirt: 0xfff6e2, stripes: 0x3fb8a0, dungaree: 1, pants: 0xffc62e, shoe: 0xe0453a, brow: 3.4, browC: '#2a141a', iris: '#5b2f18', ear: 0x3fd0b0, mouthY: -34 },
  gramps: { fine: 1, old: 1, hs: [0.9, 1.13, 0.94], big: 1.7, skin: 0xf0b494, skinD: 0xd8967a, hair: 0xf4f0fa, H: 1.6, R: 0.2, leg: 0.56, torso: 0.48, w: 0.16, arm: 0.54, limb: 0.05, hairDo: 'tufts', coat: 0x4f8f4a, knit: 1, shirt: 0xfff0d2, tie: 0xe0453a, pants: 0x8a6a4a, shoe: 0x5a3a2a, brow: 7, browC: '#e4dcf0', iris: '#3f6f8f', mouthY: -37 },
  penny: { fine: 2, old: 1, hs: [1.07, 0.93, 1.02], skin: 0xf6c6aa, skinD: 0xdca888, hair: 0xffd3e2, H: 1.2, R: 0.2, leg: 0.36, torso: 0.38, w: 0.15, arm: 0.4, limb: 0.046, hairDo: 'granbun', coat: 0xe8557f, knit: 1, shirt: 0xfff0d2, pants: 0x8d5bd1, shoe: 0xffc62e, brow: 2.6, browC: '#d9a0b8', iris: '#3a8fc0', glasses: 0x3fb8c8, skirt: 0.3, ear: 0xffffff, mouthY: -36 },
  pen6: { fine: 2, hs: [1.07, 0.93, 1.02], skin: 0xf6c6aa, skinD: 0xdca888, hair: 0xd9743a, H: 0.96, R: 0.19, leg: 0.27, torso: 0.29, w: 0.115, arm: 0.27, limb: 0.043, hairDo: 'braids', ribbon: 0xe8557f, coat: 0xe8557f, shirt: 0xfff0d2, pants: 0xe8557f, tights: 0xfff0d2, shoe: 0xffc62e, brow: 2.8, browC: '#a04a20', iris: '#3a8fc0', skirt: 0.2, freckles: 1, mouthY: -34 },
  sis: { fine: 2, hs: [0.93, 1.07, 0.97], skin: 0xf6c6aa, skinD: 0xdca888, hair: 0x8a3f24, H: 1.3, R: 0.19, leg: 0.42, torso: 0.36, w: 0.12, arm: 0.36, limb: 0.044, hairDo: 'braid1', ribbon: 0x5b8fd0, coat: 0x5b8fd0, shirt: 0xfff0d2, pants: 0x5b8fd0, tights: 0xfff0d2, shoe: 0x3a2430, brow: 3.2, browC: '#6a2f1c', iris: '#4a8a5a', skirt: 0.3, mouthY: -34 },
  maa: { fine: 2, hs: [1.0, 1.02, 1.0], skin: 0xdc9a6a, skinD: 0xc27f52, hair: 0x2f3358, H: 1.6, R: 0.2, leg: 0.6, torso: 0.46, w: 0.142, arm: 0.5, limb: 0.048, hairDo: 'bun', curl: 0.07, coat: 0x3f9fd0, shirt: 0xfff0d2, pants: 0x3f9fd0, tights: 0xdc9a6a, shoe: 0xe0453a, brow: 3, browC: '#23264a', iris: '#6a3f22', skirt: 0.42, ear: 0xffd23f, mouthY: -34 },
  paa: { fine: 1, hs: [0.88, 1.15, 0.94], big: 1.35, skin: 0xf0b48c, skinD: 0xd9966e, hair: 0xb8562a, H: 1.84, R: 0.2, leg: 0.74, torso: 0.54, w: 0.14, arm: 0.6, limb: 0.05, hairDo: 'quiff', stache: true, coat: 0xe8b23a, shirt: 0xfffaf0, tie: 0x3f8f6b, pants: 0x5a4a7a, shoe: 0x4a2f28, brow: 4.6, browC: '#8a3a18', iris: '#4a8a5a', mouthY: -40 },
  priest: { fine: 1, hs: [1.14, 0.94, 1.02], skin: 0xf3c7a6, skinD: 0xe0aa86, hair: 0xcfc8dc, H: 1.56, R: 0.205, leg: 0.48, torso: 0.56, w: 0.23, arm: 0.5, limb: 0.06, hairDo: 'tufts', coat: 0x33304c, shirt: 0xfffaf0, pants: 0x33304c, shoe: 0x24121f, brow: 5, browC: '#a8a0bc', glasses: 0xe0a83c, mouthY: -36 },
  june: { ...SK, H: 0.98, R: 0.195, leg: 0.27, torso: 0.29, w: 0.12, arm: 0.26, limb: 0.047, hairDo: 'puffs', curl: 0.052, coat: 0x8d6bd1, shirt: 0xffd9e4, pants: 0x8d6bd1, shoe: 0xff8fb0, boots: true, brow: 3 },
};

CAST.bride = { ...CAST.maa, coat: 0xfffaf4, shirt: 0xffe4ee, pants: 0xfffaf4, tights: 0xfffaf4, shoe: 0xfffaf4, skirt: 0.52, ear: 0xffffff }; CAST.groom = { ...CAST.paa, coat: 0x3a3f7a, tie: 0xe8557f, pants: 0x3a3f7a };
CAST.mayor2 = { ...CAST.mayor, hs: [1.13, 0.95, 1.02], big: 1.5 }; CAST.cook = { ...CAST.waiter, hs: [1.1, 0.98, 1.03], big: 1.45, hair: 0x5a2f1c, stache: true };
// Tomorrow's Newspaper: the boy has his mother's hair and his father's glasses
Object.assign(CAST, {
  milo: { fine: 1, hs: [1.0, 1.01, 1.0], skin: 0xf6c49c, skinD: 0xdfa27a, hair: 0xe0682a, H: 1.18, R: 0.2, leg: 0.37, torso: 0.33, w: 0.12, arm: 0.335, limb: 0.045, hairDo: 'bowl', glasses: 0x2a2440, coat: 0x6a4fb8, shirt: 0xfff6e2, stripes: 0xffc62e, dungaree: 1, pants: 0x6a4fb8, shoe: 0xe0453a, brow: 4, browC: '#a8441a', iris: '#2f8f6a', freckles: 1, mouthY: -34 },
  milo30: { fine: 1, hs: [0.95, 1.06, 0.98], skin: 0xf6c49c, skinD: 0xdfa27a, hair: 0xe0682a, H: 1.76, R: 0.2, leg: 0.68, torso: 0.52, w: 0.155, arm: 0.57, limb: 0.054, hairDo: 'bowl', glasses: 0x2a2440, coat: 0x6a4fb8, shirt: 0xfff6e2, stripes: 0xffc62e, pants: 0x3f4a7a, shoe: 0xe0453a, brow: 4.4, browC: '#a8441a', iris: '#2f8f6a', freckles: 1, ink: 0x2a3a8a, mouthY: -35 },
  pops: { fine: 1, hs: [0.92, 1.09, 0.97], big: 1.3, skin: 0xe9b08a, skinD: 0xd0926c, hair: 0x2c2230, H: 1.76, R: 0.2, leg: 0.69, torso: 0.52, w: 0.15, arm: 0.57, limb: 0.052, hairDo: 'curls', curl: 0.056, glasses: 0x2a2440, coat: 0x3f8f7a, shirt: 0xfffaf0, tie: 0xe0453a, pants: 0x5a4a78, shoe: 0x4a2f28, brow: 4.4, browC: '#2c2230', iris: '#5b3218', mouthY: -36 },
  ivy: { fine: 2, hs: [1.02, 1.0, 1.0], skin: 0xf9cfae, skinD: 0xe2ac88, hair: 0xe0682a, H: 1.62, R: 0.2, leg: 0.6, torso: 0.47, w: 0.142, arm: 0.5, limb: 0.048, hairDo: 'bob', band: 0xfff4e2, coat: 0xffb82e, shirt: 0xfff6e2, pants: 0xffb82e, tights: 0xf9cfae, shoe: 0xe0453a, brow: 2.8, browC: '#a8441a', iris: '#2f8f6a', skirt: 0.44, ear: 0x3fb8a0, freckles: 1, mouthY: -34 },
  inky: { fine: 1, old: 1, tired: 1, hs: [0.88, 1.16, 0.95], big: 1.7, skin: 0xeebfa6, skinD: 0xd49c84, hair: 0xf2eefa, H: 1.74, R: 0.2, leg: 0.66, torso: 0.5, w: 0.15, arm: 0.57, limb: 0.048, hairDo: 'tufts', longbeard: 1, stache: true, coat: 0x4a5a8c, knit: 1, shirt: 0xfff0d2, pants: 0x5a4a5a, shoe: 0xb5503f, brow: 7, browC: '#e4dcf0', iris: '#3f6f9f', glasses: 0xe0a83c, ink: 0x2a3a8a, mouthY: -36 },
  bather: { fine: 1, hs: [1.14, 0.95, 1.03], big: 1.5, skin: 0xf3b894, skinD: 0xdb9874, hair: 0x5a3a2c, H: 1.62, R: 0.21, leg: 0.5, torso: 0.56, w: 0.22, arm: 0.52, limb: 0.062, hairDo: 'curls', curl: 0.045, stache: true, bare: 1, coat: 0xf3b894, shirt: 0xf3b894, pants: 0xf3b894, shoe: 0xf3b894, brow: 5, browC: '#5a3a2c', iris: '#5b3218', mouthY: -40 },
}); CAST.postswim = { ...CAST.post, hs: [0.96, 1.05, 1.0], swim: 1, coat: CAST.post.skin, shin: CAST.post.skin, tights: 0xfff6ea, pants: 0xe0453a, shoe: CAST.post.skin, tie: null };
const curlGeo = new THREE.IcosahedronGeometry(1, 3), hairline = (z) => -0.52 + (z + 1) / 2 * 1.2; // lowest hair at the nape, highest over the brow
function strand(head, P, mat, pts, r0, r1) { // one thick lock lying on the head, round at both ends
  const n = pts.length - 1, C = new THREE.CatmullRomCurve3(pts), seg = 18, rad = 10, g = new THREE.TubeGeometry(C, seg, 1, rad), p = g.attributes.position, nn = g.attributes.normal, c = V(), q = V();
  for (let i = 0; i <= seg; i++) { const k = i / seg, r = (r0 + (r1 - r0) * k) * Math.min(1, 0.35 + Math.sin(Math.PI * k) * 1.5); C.getPointAt(k, c); for (let j = 0; j <= rad; j++) { const a = i * (rad + 1) + j; q.fromBufferAttribute(nn, a); p.setXYZ(a, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); } }
  g.computeVertexNormals(); M(g, mat, { parent: head, ink: 0.55, inkBack: 3 }); for (const [k, r] of [[0, r0], [1, r1]]) M(new THREE.SphereGeometry(r * 0.36, 8, 6), mat, { parent: head, pos: C.getPointAt(k).toArray(), ink: 0 });
}
const slerp = (a, b, k) => { const w = Math.acos(Math.min(1, a.dot(b))), s = Math.sin(w) || 1; return a.clone().multiplyScalar(Math.sin((1 - k) * w) / s).addScaledVector(b, Math.sin(k * w) / s); };
const bow = (g, c, s = 1) => { for (const d of [-1, 1]) { M(new THREE.SphereGeometry(0.03 * s, 14, 10), toon(c), { parent: g, pos: [d * 0.034 * s, 0, 0.004], scale: [1.15, 0.8, 0.5], rot: [0, 0, d * 0.35], ink: 0.6 }); M(new THREE.CapsuleGeometry(0.009 * s, 0.04 * s, 4, 8), toon(c), { parent: g, pos: [d * 0.016 * s, -0.036 * s, 0], rot: [0, 0, d * 0.35], ink: 0.4 }); } M(new THREE.SphereGeometry(0.015 * s, 10, 8), toon(c), { parent: g, pos: [0, 0, 0.012], ink: 0.5 }); };
function braid(P, mat, n, r, tip) { const g = new THREE.Group(); g.userData.live = 1; let y = 0; for (let i = 0; i < n; i++) { const q = r * (1 - 0.38 * i / n); for (const s of [-1, 1]) M(new THREE.SphereGeometry(q, 14, 10), mat, { parent: g, pos: [s * q * 0.52, y - (s > 0 ? q * 0.62 : 0), s * 0.004], scale: [0.95, 0.98, 0.9], rot: [0, 0, s * 0.6], ink: 0.55, inkBack: 3 }); y -= q * 1.24; } const b = new THREE.Group(); b.position.set(0, y - 0.004, r * 0.55); g.add(b); bow(b, P.ribbon, 1.15); M(new THREE.ConeGeometry(r * 0.62, r * 2.1, 10), mat, { parent: g, pos: [0, y - r * 0.9, 0], rot: [Math.PI, 0, 0], ink: 0.5 }); return bake(g); }
function smoothHair(head, P, mat) {
  const R = P.R, low = (z) => hairline(z), lay = (a, b, r0, r1, lift = 1.03, side = 0) => { const pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6, d = slerp(a, b, k).normalize(); pts.push(d.multiplyScalar(R * (lift + 0.035 * Math.sin(Math.PI * k)))); } strand(head, P, mat, pts, R * r0, R * r1); };
  if (P.hairDo === 'mop') { // a boy's bed hair: thick locks from the crown, a few that stand up
    const top = V(0.12, 0.97, -0.2).normalize(); for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), k = (i * 7) % 5 / 5, y = z > 0.35 ? 0.43 + 0.1 * k : Math.max(-0.42, low(z) - 0.05 - 0.08 * k), q = Math.sqrt(1 - y * y), d = V(x * q, y, z * q); lay(slerp(top, d, 0.12).normalize(), d, 0.2, 0.11, 1.05 + 0.03 * (i % 3)); }
    for (const [a, l, x, z] of [[0.6, 0.6, 0.12, -0.1], [-0.4, 0.5, -0.08, -0.05], [0.1, 0.66, 0.03, -0.24], [1.0, 0.45, 0.3, -0.16], [-0.85, 0.42, -0.27, -0.16]]) M(new THREE.ConeGeometry(R * 0.17, R * l, 14), mat, { parent: head, pos: [x * R * 2, R * (1.12 - 0.5 * Math.abs(x)), z * R * 2], rot: [-0.25, 0, -a], ink: 0.6 }); return; }
  if (P.hairDo === 'bowl') { // cut round a soup bowl: one long shine of hair, straight over the brow
    const top = V(0.0, 0.97, -0.22).normalize(), n = 30; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), fr = Math.max(0, z - 0.15) / 0.85, y = (z > 0.15 ? -0.02 + 0.47 * Math.min(1, fr * 2.6) : -0.22) + 0.035 * ((i * 7) % 3), q = Math.sqrt(1 - y * y), d = V(x * q, y, z * q); lay(slerp(top, d, 0.1).normalize(), d, 0.2, 0.17, 1.07 + 0.015 * (i % 2)); }
    M(new THREE.SphereGeometry(R * 1.05, 30, 16, 0, 7, 0, Math.PI * 0.3), mat, { parent: head, pos: [0, 0, -R * 0.05], ink: 0 }); for (const [a, x] of [[0.5, 0.02], [-0.35, -0.03]]) M(new THREE.ConeGeometry(R * 0.1, R * 0.42, 10), mat, { parent: head, pos: [x, R * 1.2, -R * 0.24], rot: [-0.2, 0, -a], ink: 0.55 }); return; }
  if (P.hairDo === 'bob') { // Mom: a soft bob that turns out at the ends, and a red band with a bow
    M(new THREE.SphereGeometry(R, 40, 28), mat, { parent: head, pos: [0, -R * 0.12, -R * 0.33], scale: [1.16, 0.86, 0.86] });
    const top = V(-0.2, 0.96, 0.16).normalize(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 1.12 + i * 0.36, pts = []; for (let j = 0; j <= 6; j++) { const k = j / 6, e = slerp(top, V(s * Math.sin(a), -0.1, Math.cos(a)).normalize(), Math.min(1, k * 1.35)).normalize(), dn = Math.max(0, k - 0.72) / 0.28; pts.push(e.multiplyScalar(R * (1.06 + 0.07 * Math.sin(Math.PI * k))).add(V(s * R * 0.12 * dn * dn, -R * 0.62 * dn, 0))); } strand(head, P, mat, pts, R * 0.17, R * 0.15); }
    for (const [x, e, y] of [[-0.1, 0.72, 0.44], [-0.16, 0.42, 0.5], [-0.2, 0.1, 0.53], [-0.24, -0.22, 0.54], [-0.3, -0.52, 0.5], [-0.34, -0.76, 0.42]]) lay(V(x, 0.93, 0.42).normalize(), V(e, y, 0.8).normalize(), 0.16, 0.09, 1.05);
    const b = M(new THREE.TorusGeometry(R * 1.18, R * 0.08, 12, 60, Math.PI * 0.5), toon(P.band), { parent: head, pos: [0, -R * 0.02, R * 0.05], rot: [-0.42, 0, 0.25 * Math.PI], ink: 0.6 }); b.scale.z = 1.7; const w = new THREE.Group(); w.position.set(R * 0.62, R * 0.93, R * 0.42); w.rotation.set(-0.4, 0.4, -0.7); head.add(w); bow(w, P.band, 1.25); return; }
  if (P.hairDo === 'granbun') { const top = V(0, 0.93, -0.36).normalize(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), y = Math.max(-0.5, low(z) - 0.02), q = Math.sqrt(1 - y * y), d = V(x * q, y, z * q); lay(d, slerp(d, top, 0.93).normalize(), 0.15, 0.10, 1.02); }
    const b = V(0, 1.2, -0.42).multiplyScalar(R); M(new THREE.SphereGeometry(R * 0.4, 24, 16), mat, { parent: head, pos: b.toArray(), scale: [1.1, 0.82, 1.1] }); for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(R * (0.4 - 0.1 * i), R * 0.085, 10, 26), mat, { parent: head, pos: [b.x, b.y + R * (0.02 + 0.16 * i), b.z], rot: [Math.PI / 2 + 0.12, 0, 0], ink: 0.5 }); for (const s of [-1, 1]) { M(new THREE.CylinderGeometry(R * 0.02, R * 0.02, R * 1.35, 8), toon(0xe0a83c), { parent: head, pos: [b.x, b.y + 0.01, b.z], rot: [0, 0, s * 1.05], ink: 0.35 }); M(new THREE.SphereGeometry(R * 0.055, 10, 8), toon(0xe0453a), { parent: head, pos: [-s * R * 0.585, b.y + 0.01 + R * 0.335, b.z], ink: 0.4 }); }
    for (const s of [-1, 1]) lay(V(s * 0.34, 0.86, 0.72).normalize(), V(s * 0.98, 0.02, 0.24).normalize(), 0.12, 0.06, 1.07); return; }
  const one = P.hairDo === 'braid1', root = (s) => one ? V(s * 0.25, -0.5, -0.86).normalize() : V(s * 0.93, -0.3, -0.18).normalize();
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const f = i / 11, a = 0.78 + f * 2.25, d = V(s * 0.035, Math.sin(a), Math.cos(a)).normalize(), to = root(s); if (f > 0.96) continue; lay(d, slerp(to, d, 0.03 + 0.05 * (i % 3)).normalize(), 0.13, 0.12, 1.02 + 0.012 * (i % 2)); }
  for (const s of [-1, 1]) { lay(V(s * 0.12, 0.92, 0.44).normalize(), V(s * 0.99, one ? -0.42 : -0.12, 0.2).normalize(), 0.13, 0.09, 1.065); lay(V(s * 0.2, 0.9, 0.3).normalize(), V(s * 0.99, one ? -0.5 : -0.2, 0.0).normalize(), 0.13, 0.12, 1.05); }
  if (one) M(new THREE.SphereGeometry(R, 36, 24), mat, { parent: head, pos: [0, -R * 0.42, -R * 0.42], scale: [1.06, 0.92, 0.72] });
  for (const [s, x, e] of [[1, 0.1, 0.62], [-1, 0.05, 0.55], [1, 0.02, 0.3], [-1, 0.0, 0.26]]) lay(V(x, 0.93, 0.5).normalize(), V(s * e, 0.52, 0.8).normalize(), 0.12, 0.055, 1.06); // fringe
}
function addHair(head, P, mat) {
  const g = new THREE.SphereGeometry(P.R, 72, 48), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(P.R); const t = THREE.MathUtils.smoothstep(v.y - hairline(v.z), -0.12, 0.02); v.multiplyScalar(P.R * (0.93 + 0.13 * t)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); if (P.hairDo === 'tufts') { // bald on top, a white cloud over each ear
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = 1.25 + i * 0.2, y = -0.12 + 0.26 * (i % 3) / 2; M(curlGeo, mat, { parent: head, pos: [s * Math.sin(a) * P.R * 1.02, y * P.R, Math.cos(a) * P.R * 1.02], scale: P.R * (0.27 - 0.03 * (i % 2)), ink: 0.7, inkBack: 3 }); } for (const [x, a] of [[-0.02, 0.3], [0.03, -0.2], [0.0, 0.05]]) M(new THREE.CapsuleGeometry(P.R * 0.02, P.R * 0.3, 4, 8), mat, { parent: head, pos: [x, P.R * 1.08, -0.01], rot: [0.2, 0, a * 2], ink: 0.4 }); return; }
  M(g, mat, { parent: head });
  if (P.hairDo === 'quiff') { const L = (x, y, z, r, l, a, b) => M(new THREE.CapsuleGeometry(P.R * r, P.R * l, 8, 16), mat, { parent: head, pos: [x * P.R, y * P.R, z * P.R], rot: [b, 0, a], ink: 0.65, inkBack: 3 }); for (let i = 0; i < 5; i++) L((i - 2) * 0.24, 0.98 - 0.05 * Math.abs(i - 2), 0.42, 0.19, 0.42, 0.5 - (i - 2) * 0.12, 0.35); for (let i = 0; i < 4; i++) L((i - 1.5) * 0.3, 1.02, 0.05, 0.2, 0.34, 0.45 - (i - 1.5) * 0.2, 0.1); for (let i = 0; i < 4; i++) L((i - 1.5) * 0.3, 0.86, -0.45, 0.2, 0.3, 0.3 - (i - 1.5) * 0.25, -0.7); return; }
  if (P.hairDo === 'afro') { for (let i = 0; i < 150; i++) { const y = 1 - 2 * (i + 0.5) / 150, a = i * 2.39996, q = Math.sqrt(1 - y * y), x = Math.cos(a) * q, z = Math.sin(a) * q; if (y < -0.45 || (z > 0.25 && y < 0.42 + 0.1 * z) || (z > 0 && y < 0.1)) continue; M(curlGeo, mat, { parent: head, pos: [x * P.R * 1.42, P.R * (0.2 + y * 1.3), z * P.R * 1.34 - P.R * 0.12], scale: P.R * (0.3 + 0.05 * (i % 3)), ink: 0.7, inkBack: 3 }); } M(new THREE.SphereGeometry(P.R * 1.3, 24, 18), mat, { parent: head, pos: [0, P.R * 0.28, -P.R * 0.3], ink: 0 });
    const b = M(new THREE.TorusGeometry(P.R * 1.05, P.R * 0.09, 12, 60, Math.PI), toon(P.band), { parent: head, pos: [0, P.R * 0.12, P.R * 0.28], rot: [-0.16, 0, 0], ink: 0.6 }); b.scale.z = 1.9; return; }
  if (['braids', 'braid1', 'granbun', 'mop', 'bob', 'bowl'].includes(P.hairDo)) return smoothHair(head, P, mat);
  const n = Math.round(9.5 / (P.curl / P.R) ** 2), out = []; // even points on the sphere, kept where hair grows
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r);
    if (d.y < hairline(d.z) + 0.05) continue;
    if (P.hat && d.y > 0.42) continue; // under the hat
    out.push(d);
  }
  out.forEach((d, i) => M(curlGeo, mat, { parent: head, pos: d.clone().multiplyScalar(P.R * 1.05).toArray(), scale: P.curl * (0.92 + 0.16 * ((i * 7) % 5) / 4), ink: 0.75, inkBack: 3 }));
  if (P.hairDo === 'bun') for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - 2 * (i + 0.5) / 14, q = Math.sqrt(1 - y * y); M(curlGeo, mat, { parent: head, pos: [Math.cos(a) * q * 0.05, P.R * 1.22 + y * 0.05, Math.sin(a) * q * 0.05 - 0.05], scale: 0.045, ink: 0.7, inkBack: 3 }); }
  if (P.hairDo === 'puffs') for (const s of [-1, 1]) {
    const c = V(s * P.R * 0.98, P.R * 0.82, -0.02), k = new THREE.Group(); k.position.copy(c); head.add(k);
    M(curlGeo, mat, { parent: k, scale: 0.088 });
    for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996, r = Math.sqrt(1 - y * y); M(curlGeo, mat, { parent: k, pos: [Math.cos(a) * r * 0.082, y * 0.082, Math.sin(a) * r * 0.082], scale: 0.036, ink: 0.7, inkBack: 3 }); }
    M(new THREE.TorusGeometry(0.045, 0.017, 10, 24), toon(0xffc62e), { parent: head, pos: [s * P.R * 0.74, P.R * 0.68, -0.012], rot: [0, 0, 0], ink: 0.6 }).quaternion.setFromUnitVectors(V(0, 0, 1), V(s, 0.85, 0).normalize());
  }
}
const tall = (R, chef, color) => { const g = new THREE.Group();
  if (chef) { M(new THREE.CylinderGeometry(R * 0.98, R * 0.98, R * 0.62, 40), toon(0xfffaf0), { parent: g, pos: [0, R * 0.2, 0] }); for (let i = 0; i < 7; i++) M(new THREE.SphereGeometry(R * 0.55, 24, 16), toon(0xfffaf0), { parent: g, pos: i < 6 ? [Math.cos(i * 1.047) * R * 0.62, R * 0.85, Math.sin(i * 1.047) * R * 0.62] : [0, R * 1.05, 0] }); }
  else { M(new THREE.CylinderGeometry(R * 1.06, R * 1.02, R * 1.35, 40), toon(color), { parent: g, pos: [0, R * 0.55, 0] }); M(new THREE.CylinderGeometry(R * 1.09, R * 1.08, R * 0.2, 40), toon(0xffc62e), { parent: g, pos: [0, R * 0.02, 0], ink: 0.6 }); M(new THREE.CylinderGeometry(R * 1.12, R * 1.12, R * 0.07, 40), toon(0x24121f), { parent: g, pos: [0, R * -0.08, R * 0.24], ink: 0.5 }); M(new THREE.SphereGeometry(R * 0.26, 18, 12), toon(0xfff4e2), { parent: g, pos: [0, R * 1.42, R * 0.5], scale: [0.8, 1.5, 0.8] }); M(new THREE.SphereGeometry(R * 0.2, 18, 12), toon(0xffc62e), { parent: g, pos: [0, R * 0.7, R * 1.02], scale: [1, 1.1, 0.35], ink: 0.6 }); }
  return g; };
export function makeHat(color = 0x8a5a3a, R = 0.205, band = 0xffc62e) { // Dad's hat: a soft bucket hat with a yellow band. Later Theo wears it.
  const g = new THREE.Group(), m = toon(color, { side: THREE.DoubleSide });
  M(lathe([[0.001, R * 0.95], [R * 0.55, R * 0.92], [R * 0.86, R * 0.78], [R * 1.03, R * 0.32], [R * 1.1, 0], [R * 1.62, -R * 0.3], [R * 1.66, -R * 0.37], [R * 1.58, -R * 0.36], [R * 1.06, -R * 0.08]], 64), m, { parent: g });
  M(lathe([[R * 1.115, 0], [R * 1.13, R * 0.02], [R * 1.085, R * 0.24], [R * 1.05, R * 0.25]], 64), toon(band), { parent: g, ink: 0.4 });
  return g;
}

function coatFine(P) { return canvasTex(2048, 1024, (c, w, h) => { // stitched, buttoned, knitted: the detailed coat
  const x = w / 2, L = 'rgba(40,14,36,', coat = css(P.coat), st = (d, a, lw = 5) => { c.setLineDash(d || []); c.lineWidth = lw; c.strokeStyle = L + a + ')'; c.stroke(); c.setLineDash([]); };
  if (P.bare) { c.fillStyle = coat; c.fillRect(0, 0, w, h); c.beginPath(); c.arc(x, h * 0.72, 14, 0.2, 2.9); st(0, 0.5, 9); for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 190, h * 0.26, 80, 0.5, 2.6); st(0, 0.3, 8); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + (i - 1.5) * 34, h * 0.3); c.quadraticCurveTo(x + (i - 1.5) * 34 + 8, h * 0.33, x + (i - 1.5) * 34 - 4, h * 0.36); st(0, 0.45, 7); } } return; }
  if (P.swim) { c.fillStyle = coat; c.fillRect(0, 0, w, h); c.save(); c.beginPath(); c.rect(0, h * 0.3, w, h); for (const q of [x, 0, w]) for (const s of [-1, 1]) c.rect(q + s * 150 - 60, 0, 120, h * 0.4); c.clip(); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#fff6ea' : '#e0453a'; c.fillRect(0, i * h / 12, w, h / 12 + 1); } c.restore(); for (const q of [x, 0, w]) for (const s of [-1, 1]) { c.strokeStyle = L + '0.6)'; c.lineWidth = 8; c.strokeRect(q + s * 150 - 60, -30, 120, h * 0.33); } return; }
  if (P.stripes) { c.fillStyle = css(P.shirt); c.fillRect(0, 0, w, h); c.fillStyle = css(P.stripes); for (let i = 0; i < 9; i++) c.fillRect(0, i * h / 9 + 20, w, h / 18); } else { c.fillStyle = coat; c.fillRect(0, 0, w, h); }
  if (P.dungaree) { c.fillStyle = coat; c.fillRect(0, h * 0.6, w, h); for (const q of [x, 0, w]) { c.beginPath(); c.roundRect(q - 200, h * 0.26, 400, h, 26); c.fill(); st(0, 0.6, 9); c.beginPath(); c.roundRect(q - 182, h * 0.285, 364, h, 18); st([16, 11], 0.5); } c.beginPath(); c.moveTo(0, h * 0.6); c.lineTo(w, h * 0.6); st(0, 0.45, 8); c.fillStyle = coat; for (const q of [x, 0, w]) for (const s of [-1, 1]) { c.fillRect(q + s * 150 - 38, 0, 76, h * 0.34); c.strokeStyle = L + '0.55)'; c.lineWidth = 7; c.strokeRect(q + s * 150 - 38, -20, 76, h * 0.34 + 20); } for (const s of [-1, 1]) { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x + s * 150, h * 0.325, 27, 0, 7); c.fill(); st(0, 0.8, 7); } c.fillStyle = coat; c.beginPath(); c.roundRect(x - 105, h * 0.52, 210, 170, 24); c.fill(); st(0, 0.55, 7); c.beginPath(); c.roundRect(x - 91, h * 0.535, 182, 142, 18); st([14, 10], 0.5, 4); return; }
  if (P.knit) { c.strokeStyle = L + '0.20)'; c.lineWidth = 6; for (let r = 0; r < 26; r++) for (let i = 0; i < 52; i++) { const a = i * w / 52, b = r * h / 26; c.beginPath(); c.moveTo(a, b); c.lineTo(a + w / 104, b + h / 40); c.lineTo(a + w / 52, b); c.stroke(); } } else if (!P.stripes) for (let i = 0; i < 1300; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,0.07)' : L + '0.07)'; c.lineWidth = 4; const a = (i * 397) % w, b = (i * 211) % h; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 18, b + 18); c.stroke(); }
  if (P.stripes) { c.fillStyle = coat; c.fillRect(0, 0, x - 190, h); c.fillRect(x + 190, 0, w, h); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 190, 0); c.lineTo(x + s * 190, h); st(0, 0.7, 10); c.beginPath(); c.moveTo(x + s * 214, 0); c.lineTo(x + s * 214, h); st([18, 12], 0.5); } }
  else { c.beginPath(); c.moveTo(x - 60, h * 0.46); c.lineTo(x - 176, 0); c.lineTo(x + 176, 0); c.lineTo(x + 60, h * 0.46); c.closePath(); c.fillStyle = css(P.shirt); c.fill(); st(0, 0.6, 8); if (P.tie) { c.fillStyle = css(P.tie); c.beginPath(); c.moveTo(x - 36, 70); c.lineTo(x + 36, 70); c.lineTo(x + 52, h * 0.44); c.lineTo(x - 52, h * 0.44); c.closePath(); c.fill(); st(0, 0.7, 7); c.save(); c.clip(); c.strokeStyle = 'rgba(255,240,200,0.6)'; c.lineWidth = 14; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x - 80, 90 + i * 66); c.lineTo(x + 80, 40 + i * 66); c.stroke(); } c.restore(); }
    c.fillStyle = coat; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 176, 0); c.lineTo(x + s * 300, 0); c.lineTo(x + s * 262, h * 0.22); c.lineTo(x + s * 220, h * 0.24); c.lineTo(x + s * 60, h * 0.46); c.closePath(); c.fill(); st(0, 0.6, 8); } c.beginPath(); c.moveTo(x, h * 0.46); c.lineTo(x, h); st(0, 0.6, 9); for (let i = 0; i < 3; i++) { c.fillStyle = P.knit ? '#ffd9a0' : '#ffe9b0'; c.beginPath(); c.arc(x + 34, h * (0.53 + i * 0.15), 21, 0, 7); c.fill(); st(0, 0.75, 6); c.fillStyle = L + '0.7)'; for (const [a, b] of [[-6, -6], [6, 6], [-6, 6], [6, -6]]) { c.beginPath(); c.arc(x + 34 + a, h * (0.53 + i * 0.15) + b, 3.4, 0, 7); c.fill(); } } }
  for (const s of [-1, 1]) { c.fillStyle = coat; c.beginPath(); c.roundRect(x + s * 330 - 95, h * 0.62, 190, 170, 20); c.fill(); st(0, 0.5, 7); c.beginPath(); c.roundRect(x + s * 330 - 103, h * 0.6, 206, 62, 16); c.fill(); st(0, 0.65, 8); c.beginPath(); c.moveTo(x + s * 330 - 88, h * 0.6 + 48); c.lineTo(x + s * 330 + 88, h * 0.6 + 48); st([14, 10], 0.45, 4); }
  c.beginPath(); c.moveTo(0, h * 0.93); c.lineTo(w, h * 0.93); st([18, 12], 0.4); for (const q of [w * 0.25, w * 0.75]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, h); st(0, 0.25, 6); }
}); }
function skirtTex(P) { return canvasTex(2048, 512, (c, w, h) => { const L = 'rgba(40,14,36,'; c.fillStyle = css(P.dungaree || P.pants === P.coat ? P.coat : P.pants); c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { const g = c.createLinearGradient(i * w / 18, 0, (i + 1) * w / 18, 0); g.addColorStop(0, L + '0.22)'); g.addColorStop(0.35, L + '0)'); g.addColorStop(1, 'rgba(255,255,255,0.10)'); c.fillStyle = g; c.fillRect(i * w / 18, 0, w / 18, h); } if (P.old) { c.fillStyle = 'rgba(255,226,170,0.75)'; for (let i = 0; i < 120; i++) { const x = (i % 24) * w / 24 + (i / 24 | 0) % 2 * 42 + 20, y = (i / 24 | 0) * h / 5 + 40; for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(x + Math.cos(j * 1.257) * 8, y + Math.sin(j * 1.257) * 8, 5.5, 0, 7); c.fill(); } } }
  c.strokeStyle = 'rgba(255,240,210,0.8)'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, h * 0.87); c.lineTo(w, h * 0.87); c.stroke(); c.setLineDash([18, 12]); c.lineWidth = 5; c.beginPath(); c.moveTo(0, h * 0.81); c.lineTo(w, h * 0.81); c.stroke(); c.setLineDash([]);
  if (P.apron) { c.fillStyle = css(P.apron); c.beginPath(); c.roundRect(w / 2 - 330, -30, 660, h * 0.9, 60); c.fill(); c.strokeStyle = L + '0.55)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#e86a5a'; c.lineWidth = 7; c.setLineDash([20, 12]); c.beginPath(); c.roundRect(w / 2 - 300, -30, 600, h * 0.84, 46); c.stroke(); c.setLineDash([]); for (const s of [-1, 1]) { c.fillStyle = '#e86a5a'; c.beginPath(); c.ellipse(w / 2 + s * 150 - 26, h * 0.55, 30, 12, 0, 0, 7); c.ellipse(w / 2 + s * 150 + 26, h * 0.55, 30, 12, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(w / 2 + s * 150 - 54, h * 0.558); c.lineTo(w / 2 + s * 150, h * 0.64); c.lineTo(w / 2 + s * 150 + 54, h * 0.558); c.fill(); } }
}); }
const stripeM = new Map(), tights = (P) => { const k = P.pants + '|' + P.tights; if (!stripeM.has(k)) stripeM.set(k, toon(0xffffff, { map: canvasTex(16, 256, (c, w, h) => { c.fillStyle = css(P.pants); c.fillRect(0, 0, w, h); c.fillStyle = css(P.tights); for (let i = 0; i < 4; i++) c.fillRect(0, i * 64, w, 32); }) })); return stripeM.get(k); };
const badgeT = new Map();
export function badgeTex(n) { if (!badgeT.has(n)) badgeT.set(n, canvasTex(256, 256, (c) => { c.fillStyle = n ? '#fff3d0' : '#cfc4d8'; c.fillRect(0, 0, 256, 256); c.fillStyle = n ? '#7a2f1e' : '#e0342e'; c.font = `${typeof n === 'string' && n.length > 2 ? (n.length > 3 ? 92 : 112) : n > 99 ? 128 : 172}px Anton, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 128, 138); })); return badgeT.get(n); }
function coatTex(P) { return P.fine ? coatFine(P) : canvasTex(1024, 512, (c, w, h) => {
  c.fillStyle = css(P.coat); c.fillRect(0, 0, w, h); const x = w / 2;
  c.beginPath(); c.moveTo(x - 62, h); c.lineTo(x - 54, h * 0.3); c.lineTo(x - 84, 0); c.lineTo(x + 84, 0); c.lineTo(x + 54, h * 0.3); c.lineTo(x + 62, h); c.closePath(); c.fillStyle = css(P.shirt); c.fill();
  c.strokeStyle = 'rgba(40,14,36,0.75)'; c.lineWidth = 7; c.stroke();
  if (P.tie) { c.fillStyle = css(P.tie); c.beginPath(); c.moveTo(x - 17, 34); c.lineTo(x + 17, 34); c.lineTo(x + 27, h * 0.66); c.lineTo(x, h * 0.76); c.lineTo(x - 27, h * 0.66); c.closePath(); c.fill(); c.lineWidth = 5; c.stroke(); }
  c.lineWidth = 6; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 105, h * 0.66); c.lineTo(x + s * 185, h * 0.63); c.stroke(); } // pockets
}); }
function coatGeo(P) { const w = P.w, t = P.torso; return lathe([[0.001, -0.05], [w * 0.98, -0.05], [w * 1.12, -0.02], [w * 1.08, t * 0.3], [w * 1.02, t * 0.62], [w * 0.92, t * 0.84], [w * 0.62, t * 0.97], [0.055, t + 0.012], [0.001, t + 0.012]], 48); }

export function makePerson(id) {
  const P = CAST[id], root = new THREE.Group(); root.name = id;
  const skin = toon(P.skin), coat = toon(P.coat), pants = toon(P.pants), shoe = toon(P.shoe), hair = toon(P.hair);
  const body = new THREE.Group(); root.add(body);
  M(coatGeo(P), toon(0xffffff, { map: coatTex(P) }), { parent: body, scale: [1, 1, 0.82] });
  M(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 20), skin, { parent: body, pos: [0, P.torso + 0.03, 0], ink: 0.6 });
  M(new THREE.TorusGeometry(0.066, 0.024, 10, 28), coat, { parent: body, pos: [0, P.torso + 0.008, 0], rot: [Math.PI / 2, 0, 0], ink: 0.7 }); // collar
  const neck = new THREE.Group(); neck.position.set(0, P.torso + 0.05, 0); body.add(neck);
  const head = new THREE.Group(); head.position.set(0, P.R * 0.9, 0.012); neck.add(head);
  const faceMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toon(0xffffff).gradientMap }), cache = new Map();
  M(new THREE.SphereGeometry(P.R, 72, 48, -Math.PI / 2), faceMat, { parent: head, scale: [1.05, 0.97, 0.98] });
  M(new THREE.SphereGeometry(P.R * 0.13, 20, 14), toon(P.skinD), { parent: head, pos: [0, -P.R * 0.24, P.R * 0.97], scale: [1.15, 0.9, 0.9].map((v) => v * (P.big || 1)), ink: 0.55 });
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(P.R * 0.2 * (P.big ? 1.2 : 1), 18, 14), skin, { parent: head, pos: [s * P.R * 1.03, -P.R * 0.12, -0.005], scale: [0.6, 1, 0.75], ink: 0.7 });
  addHair(head, P, hair);
  let hat = null; if (P.hat) { hat = P.chef || P.shako ? tall(P.R, P.chef, P.hat) : makeHat(P.hat, P.R, P.band); hat.position.set(0, P.R * 0.53, -0.012); hat.rotation.x = -0.1; head.add(hat); }
  if (P.glasses) {
    const gm = toon(P.glasses), at = (a, e, k) => V(Math.sin(a) * Math.cos(e) * 1.05, Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(P.R * k), ro = V(0, 0, 1);
    for (const s of [-1, 1]) {
      const v = at(s * 0.367, -0.03, 1.09), r = M(new THREE.TorusGeometry(P.R * 0.31, P.R * 0.03, 10, 40), gm, { parent: head, ink: 0.2, shadow: false }); r.position.copy(v); r.quaternion.setFromUnitVectors(ro, V(s * 0.3, 0, 1).normalize());
      const t = M(new THREE.CylinderGeometry(P.R * 0.028, P.R * 0.028, 1, 8), gm, { parent: head, ink: 0, shadow: false }); between(t, v.clone().add(V(s * P.R * 0.29, 0, -P.R * 0.09)), V(s * P.R * 1.06, 0.004, 0.0));
    }
    const b = M(new THREE.CylinderGeometry(P.R * 0.028, P.R * 0.028, 1, 8), gm, { parent: head, ink: 0, shadow: false }); between(b, V(-P.R * 0.12, 0.004, P.R * 1.07), V(P.R * 0.12, 0.004, P.R * 1.07));
  }
  if (P.stache) for (const s of [-1, 1]) M(new THREE.SphereGeometry(1, 24, 16), hair, { parent: head, pos: [s * P.R * 0.17, -P.R * 0.44, P.R * 0.9], scale: [P.R * 0.23, P.R * 0.095, P.R * 0.1], rot: [0.25, s * 0.25, -s * 0.3], ink: 0.7 });
  if (P.longbeard) { const B = [[1.0, -0.36, 0.2, 0.17], [0.86, -0.62, 0.52, 0.2], [0.56, -0.82, 0.76, 0.22], [0.2, -0.92, 0.88, 0.24]]; for (const [bx, by, bz, br] of B) for (const s of [-1, 1]) M(curlGeo, hair, { parent: head, pos: [s * bx * P.R, by * P.R, bz * P.R], scale: P.R * br * 1.25, ink: 0.65, inkBack: 3 }); for (let r = 0; r < 5; r++) for (let i = 0; i <= 3 - Math.min(3, r >> 1); i++) { const m = 3 - Math.min(3, r >> 1), u = m ? i / m * 2 - 1 : 0; M(curlGeo, hair, { parent: head, pos: [u * P.R * (0.5 - r * 0.08), -P.R * (1.08 + r * 0.24), P.R * (0.86 + 0.02 * r)], scale: P.R * (0.3 - r * 0.026), ink: 0.65, inkBack: 3 }); } M(curlGeo, toon(0x6a7ac0), { parent: head, pos: [0, -P.R * 2.24, P.R * 0.94], scale: P.R * 0.13, ink: 0.5, inkBack: 3 }); }
  if (P.ear) for (const s of [-1, 1]) M(new THREE.SphereGeometry(P.R * 0.075, 12, 9), toon(P.ear), { parent: head, pos: [s * P.R * 1.1, -P.R * 0.36, 0.0], ink: 0.45 });
  const braids = []; if (P.hairDo === 'braids') for (const s of [-1, 1]) { const b = braid(P, hair, 6, 0.042); b.position.set(s * P.R * 1.0, -P.R * 0.34, -P.R * 0.16); head.add(b); braids.push([b, s]); }
  if (P.hairDo === 'braid1') { const b = braid(P, hair, 9, 0.042); b.position.set(0.105, P.torso * 1.0, 0.085); body.add(b); braids.push([b, 1]); }
  if (P.goggles) { const m = toon(P.goggles), gl = toon(0x9fe0f2); M(new THREE.TorusGeometry(P.R * 1.09, P.R * 0.07, 10, 56), m, { parent: head, pos: [0, P.R * 0.5, 0], rot: [Math.PI / 2 - 0.16, 0, 0], scale: [0.95, 0.95, 1.5], ink: 0.5 }); for (const s of [-1, 1]) { const c = V(s * 0.38, 0.62, 0.98).multiplyScalar(P.R), q = new THREE.Group(); q.position.copy(c); q.rotation.set(-0.42, s * 0.3, 0); head.add(q); M(new THREE.CylinderGeometry(P.R * 0.3, P.R * 0.3, P.R * 0.2, 28), toon(0xe0a83c), { parent: q, rot: [Math.PI / 2, 0, 0], ink: 0.7 }); M(new THREE.CircleGeometry(P.R * 0.24, 28), gl, { parent: q, pos: [0, 0, P.R * 0.11], ink: 0, shadow: false }); M(new THREE.CapsuleGeometry(P.R * 0.03, P.R * 0.14, 4, 8), toon(0xffffff), { parent: q, pos: [-P.R * 0.07, P.R * 0.06, P.R * 0.115], rot: [0, 0, -0.8], scale: [1, 1, 0.2], ink: 0, shadow: false }); } }
  if (P.hs) head.scale.set(...P.hs);
  if (hat) { bake(hat); hat.userData.live = 1; } bake(head); for (const o of [...body.children]) if (o !== neck) o.userData.k = 1;
  let badge = null;
  if (P.fine) {
    const bd = P.hairDo === 'braid1' ? -1 : 1, bg = new THREE.Group(); bg.position.set(P.w * (P.dungaree ? 0.0 : 0.5 * bd), P.torso * (P.dungaree ? 0.42 : 0.66), P.w * (P.dungaree ? 0.93 : 0.78)); bg.rotation.set(-0.1, P.dungaree ? 0 : 0.42 * bd, 0); body.add(bg); const r = 0.045;
    M(new THREE.CylinderGeometry(r * 1.22, r * 1.22, 0.014, 28), toon(0xe0a83c), { parent: bg, rot: [Math.PI / 2, 0, 0], ink: 0.55 }); badge = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ map: badgeTex(100) })); badge.position.z = 0.0085; bg.add(badge);
    if (P.skirt) { const a = P.w, l = P.skirt; M(lathe([[a * 1.56, -l * 0.985], [a * 1.62, -l], [a * 1.5, -l * 0.75], [a * 1.25, -l * 0.35], [a * 1.08, 0.0], [a * 0.9, 0.05]], 56), toon(0xffffff, { map: skirtTex(P), side: THREE.DoubleSide }), { parent: body, scale: [1, 1, 0.86] }).userData.k = 1; }
    if (P.knit) { const sh = toon(0xd98aa8); for (let i = 0; i < 13; i++) { const f = i / 12 * 2 - 1, an = f * 2.5; M(new THREE.SphereGeometry(0.05, 12, 9), sh, { parent: body, pos: [Math.sin(an) * P.w * 0.86, P.torso * (0.95 - 0.14 * Math.cos(an)), Math.cos(an) * P.w * 0.66 + 0.0], scale: [1, 0.75, 0.8], ink: 0.5 }); } }
  }
  // limbs: two tubes with a round joint, fixed lengths (IK keeps them)
  const LU = P.arm / 2, LT = P.leg / 2 - 0.002, tube = (r, l, m) => { const g = new THREE.Group(); M(new THREE.CapsuleGeometry(r, l, 8, 20), m, { parent: g }); root.add(g); return g; };
  const arms = {}, legs = {};
  for (const s of [-1, 1]) {
    const hand = new THREE.Group(); root.add(hand); const k = P.limb / 0.055; // local -y runs along the forearm
    M(new THREE.SphereGeometry(0.047 * k, 20, 14), skin, { parent: hand, scale: [1, 1.05, 0.72], pos: [0, -0.026, 0] });
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((i) => M(new THREE.CapsuleGeometry(0.0165 * k, 0.026 * k, 6, 12), P.ink ? toon(P.ink) : skin, { parent: hand, pos: [i * 0.0235 * k, -0.074 * k, 0.004], rot: [0, 0, i * 0.09], ink: 0.6 }));
    const thumb = M(new THREE.CapsuleGeometry(0.017 * k, 0.024 * k, 6, 12), P.ink ? toon(P.ink) : skin, { parent: hand, pos: [-s * 0.049 * k, -0.032 * k, 0.014], rot: [0, 0, -s * 0.75], ink: 0.6 });
    M(new THREE.TorusGeometry(P.limb * 0.92, P.limb * 0.3, 10, 24), coat, { parent: hand, pos: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], ink: 0.7 }); // cuff
    arms[s] = { up: tube(P.limb, LU, coat), fo: tube(P.limb * 0.94, LU, coat), hand, fingers, thumb };
    const foot = new THREE.Group(); root.add(foot);
    M(new THREE.SphereGeometry(1, 28, 18, 0, 7, 0, Math.PI * 0.62), shoe, { parent: foot, pos: [0, -0.012, 0.035], scale: [0.066, 0.06, 0.108] });
    M(new THREE.CylinderGeometry(1, 1, 0.022, 32), toon(P.boots ? 0xfff6e0 : 0xe9d6bd), { parent: foot, pos: [0, -0.046, 0.035], scale: [0.069, 1, 0.111], ink: 0.8 });
    if (P.boots) M(new THREE.CylinderGeometry(P.limb * 1.62, P.limb * 1.45, 0.11, 32), shoe, { parent: foot, pos: [0, 0.05, 0.004] });
    if (P.fine && !P.swim && !P.bare) { for (let i = 0; i < 3; i++) M(new THREE.CapsuleGeometry(0.0055, 0.045, 4, 8), toon(0xfff6e0), { parent: foot, pos: [0, 0.037 - i * 0.009, 0.045 + i * 0.022], rot: [0.35 + i * 0.12, 0, Math.PI / 2], ink: 0.25 }); if (!P.tights) M(new THREE.TorusGeometry(P.limb * 1.02, P.limb * 0.26, 8, 20), pants, { parent: foot, pos: [0, 0.075, 0], rot: [Math.PI / 2, 0, 0], ink: 0.5 }); }
    const lm = P.tights ? tights(P) : pants; legs[s] = { th: tube(P.limb * (P.tights ? 0.95 : 1.18), LT, lm), sh: tube(P.limb * (P.boots ? 0.95 : P.tights ? 0.9 : 1.1), LT, P.shin ? toon(P.shin) : lm), foot };
  }
  root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); // no blotchy self-shadow on a toy
  const place = (m, a, b) => { m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), V().subVectors(b, a).normalize()); };
  const Q = { id, P, badge, braids, faceMat, words: (n) => { if (badge) badge.material.map = badgeTex(n); }, root, body, neck, head, hat, arms, legs };
  Q.face = (name, look, blink) => { const k = name + (look || '') + (blink ? 'b' : ''); if (!cache.has(k)) { if (cache.size > 9) { const o = cache.keys().next().value; cache.get(o).dispose(); cache.delete(o); } cache.set(k, canvasTex(FW, FH, (c) => drawFace(c, { ...FACES[name], ...(look ? { look } : {}), ...(blink ? { closed: 'calm' } : {}) }, P))); } const m = cache.get(k); if (faceMat.map !== m) { const f = !faceMat.map; faceMat.map = m; if (f) faceMat.needsUpdate = true; } };
  // p: hip [x,y,z] offset, lean, twist, tilt, head [pitch,yaw,roll], hand {-1|1: [x,y,z]}, foot {..}, wrist {..}, grip {-1|1: 0..1}; -1 = screen left when facing us
  Q.pose = (p = {}) => {
    const hipY = P.leg + 0.075, h = p.hip || [0, 0, 0]; body.position.set(h[0], hipY + h[1], h[2]); body.rotation.set(p.lean || 0, p.twist || 0, p.tilt || 0, 'YXZ');
    const hd = p.head || [0, 0, 0]; neck.rotation.set(hd[0], hd[1], hd[2] || 0, 'YXZ'); body.updateMatrix();
    for (const s of [-1, 1]) {
      const sh = V(s * (P.w * 0.96), P.torso * 0.84, 0).applyMatrix4(body.matrix), t = V(...(p.hand?.[s] || [s * (P.w + 0.075), hipY + P.torso * 0.84 - P.arm * 0.97, 0.03]));
      const { elbow, end } = ik2(sh, t, LU, LU, V(...(p.elbow?.[s] || [s * 0.7, -0.3, -0.7])).normalize()), A = arms[s];
      place(A.up, sh, elbow); place(A.fo, elbow, end); A.hand.position.copy(end); A.hand.quaternion.setFromUnitVectors(V(0, -1, 0), V().subVectors(end, elbow).normalize()); A.hand.rotateY(p.wrist?.[s] ?? -s * 1.1);
      const g = p.grip?.[s] ?? 0.15; A.fingers.forEach((f) => { f.rotation.x = -g * 1.9; f.position.z = 0.004 + g * 0.03; f.position.y = -0.074 * P.limb / 0.055 + g * 0.02; });
      const hp = V(s * P.w * 0.5, 0, 0).applyMatrix4(body.matrix), f = V(...(p.foot?.[s] || [s * P.w * 0.62, 0.058, 0])), an = f.clone().add(V(0, 0.03, 0));
      const r = ik2(hp, an, LT, LT, V(0, 0.1, 1)), L = legs[s]; place(L.th, hp, r.elbow); place(L.sh, r.elbow, r.end); L.foot.position.copy(r.end).add(V(0, -0.03, 0)); L.foot.rotation.set(p.toe?.[s] || 0, s * 0.16, 0);
    }
  };
  Q.bare = (s, on = true, map) => { const A = arms[s], m = A.fo.children[0], cuff = A.hand.children[6]; if (!A.up0) A.up0 = m.material; m.material = on ? (map || skin) : A.up0; cuff.visible = !on; if (!A.roll) { A.roll = M(new THREE.TorusGeometry(P.limb * 1.02, P.limb * 0.42, 10, 24), coat, { parent: A.fo, pos: [0, -LU * 0.3, 0], rot: [Math.PI / 2, 0, 0], ink: 0.7 }); } A.roll.visible = on; }; // a rolled-up sleeve, with writing on the skin
  Q.face('calm'); Q.pose(); return Q;
}
