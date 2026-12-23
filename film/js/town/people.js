// "In this town..." people: chunky cel-shaded toys (script/town/STYLE.md). Origin on the ground between the feet, +z forward.
import * as THREE from 'three';
import { M, canvasTex, ik2, lathe, between } from '../epgranny/toon3d.js';
import { toon, bake } from './bake.js';

const V = (...a) => new THREE.Vector3(...a);
const css = (n) => '#' + n.toString(16).padStart(6, '0');
const INKC = '#24121f', FW = 2048, FH = 1024, PX = FW / 360, X = (a) => FW / 2 + a * PX, Y = (e) => FH / 2 - e * PX;

export const FACES = {
  sad: { sad: 1.1, mouth: 'wobble', lid: 0.1, look: [0, -3] }, brave: { angry: 1, mouth: 'smile' }, sleep: { closed: 'calm', mouth: 'smile', sad: 0.5 }, sob: { closed: 'calm', sad: 1.3, mouth: 'O', tears: true }, hush: { closed: 'calm', sad: 0.9, mouth: 'smile', tears: true },
  calm: { mouth: 'smile' }, happy: { closed: 'happy', mouth: 'grin' }, proud: { closed: 'happy', mouth: 'smile', browUp: 3 },
  flat: { lid: 0.42, mouth: 'flat' }, shock: { tiny: true, wide: 1.1, browUp: 6, mouth: 'O' }, worry: { sad: 1, mouth: 'wobble', look: [0, 3] },
  fine: { sad: 0.7, mouth: 'smile', wet: true }, cry: { sad: 1.2, mouth: 'wobble', wet: true, tears: true }, love: { sad: 0.5, lid: 0.12, mouth: 'smile', wet: true }, up: { mouth: 'o', look: [0, 6], browUp: 3 },
};
function eye(c, s, e, iris, skinD) {
  const cx = X(s * 21), cy = Y(-1), w = e.wide || 1, rx = 10 * PX * w, ry = 14.5 * PX * w;
  c.lineCap = 'round'; c.strokeStyle = INKC;
  if (e.closed) { c.lineWidth = 2.6 * PX; c.beginPath(); c.moveTo(cx - rx, cy + 3 * PX); c.quadraticCurveTo(cx, cy + (e.closed === 'happy' ? -14 : 12) * PX, cx + rx, cy + 3 * PX); c.stroke(); return; }
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.fillStyle = '#fffdf8'; c.fill(); c.clip();
  const [lx, ly] = e.look || [0, 0], px = cx + lx * PX - s * 1.2 * PX, py = cy - ly * PX + PX, r = (e.tiny ? 4 : 7.4) * PX;
  c.fillStyle = iris; c.beginPath(); c.ellipse(px, py, r, r * 1.22, 0, 0, 7); c.fill();
  c.fillStyle = '#150b14'; c.beginPath(); c.ellipse(px, py, r * 0.62, r * 0.8, 0, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(px + r * 0.36, py - r * 0.5, r * 0.32, 0, 7); c.arc(px - r * 0.35, py + r * 0.5, r * 0.15, 0, 7); c.fill();
  if (e.wet) { c.fillStyle = 'rgba(150,205,240,0.85)'; c.beginPath(); c.ellipse(cx, cy + ry * 1.02, rx, ry * 0.3, 0, 0, 7); c.fill(); }
  if (e.lid) { c.fillStyle = skinD; c.fillRect(cx - rx * 1.2, cy - ry * 1.1, rx * 2.4, ry * 2.2 * e.lid); c.fillStyle = INKC; c.fillRect(cx - rx * 1.2, cy - ry * 1.1 + ry * 2.2 * e.lid, rx * 2.4, 2.2 * PX); }
  c.restore();
  c.lineWidth = 1.7 * PX; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, 7); c.stroke();
  c.lineWidth = 2.8 * PX; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
  if (e.tears) { c.strokeStyle = '#8fc6ea'; c.lineWidth = 3.6 * PX; c.beginPath(); c.moveTo(cx + s * 4 * PX, cy + ry); c.quadraticCurveTo(cx + s * 7 * PX, cy + ry + 9 * PX, cx + s * 5 * PX, cy + ry + 17 * PX); c.stroke(); }
}
function drawFace(c, e, P) {
  const skin = css(P.skin); c.fillStyle = skin; c.fillRect(0, 0, FW, FH);
  for (const s of [-1, 1]) { const g = c.createRadialGradient(X(s * 36), Y(-20), 0, X(s * 36), Y(-20), 11 * PX); g.addColorStop(0, P.blush || 'rgba(235,80,70,0.42)'); g.addColorStop(1, 'rgba(235,80,70,0)'); c.fillStyle = g; c.fillRect(X(s * 36) - 12 * PX, Y(-20) - 12 * PX, 24 * PX, 24 * PX); }
  for (const s of [-1, 1]) {
    eye(c, s, e, P.iris || '#5b3218', css(P.skinD));
    c.strokeStyle = '#38202a'; c.lineWidth = (P.brow || 3.6) * PX; c.lineCap = 'round';
    const b = 19 + (e.browUp || 0), sd = ((e.sad || 0) - (e.angry || 0)) * 5;
    c.beginPath(); c.moveTo(X(s * 13), Y(b + sd)); c.quadraticCurveTo(X(s * 21), Y(b + 4 + sd * 0.4), X(s * 30), Y(b - sd * 0.6)); c.stroke();
  }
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
  june: { ...SK, H: 0.98, R: 0.195, leg: 0.27, torso: 0.29, w: 0.12, arm: 0.26, limb: 0.047, hairDo: 'puffs', curl: 0.052, coat: 0x8d6bd1, shirt: 0xffd9e4, pants: 0x8d6bd1, shoe: 0xff8fb0, boots: true, brow: 3 },
};

const curlGeo = new THREE.IcosahedronGeometry(1, 3), hairline = (z) => -0.52 + (z + 1) / 2 * 1.2; // lowest hair at the nape, highest over the brow
function addHair(head, P, mat) {
  const g = new THREE.SphereGeometry(P.R, 72, 48), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(P.R); const t = THREE.MathUtils.smoothstep(v.y - hairline(v.z), -0.12, 0.02); v.multiplyScalar(P.R * (0.93 + 0.13 * t)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); M(g, mat, { parent: head });
  const n = Math.round(9.5 / (P.curl / P.R) ** 2), out = []; // even points on the sphere, kept where hair grows
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r);
    if (d.y < hairline(d.z) + 0.05) continue;
    if (P.hat && d.y > 0.42) continue; // under the hat
    out.push(d);
  }
  out.forEach((d, i) => M(curlGeo, mat, { parent: head, pos: d.clone().multiplyScalar(P.R * 1.05).toArray(), scale: P.curl * (0.92 + 0.16 * ((i * 7) % 5) / 4), ink: 0.75 }));
  if (P.hairDo === 'bun') for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - 2 * (i + 0.5) / 14, q = Math.sqrt(1 - y * y); M(curlGeo, mat, { parent: head, pos: [Math.cos(a) * q * 0.05, P.R * 1.22 + y * 0.05, Math.sin(a) * q * 0.05 - 0.05], scale: 0.045, ink: 0.7 }); }
  if (P.hairDo === 'puffs') for (const s of [-1, 1]) {
    const c = V(s * P.R * 0.98, P.R * 0.82, -0.02), k = new THREE.Group(); k.position.copy(c); head.add(k);
    M(curlGeo, mat, { parent: k, scale: 0.088 });
    for (let i = 0; i < 26; i++) { const y = 1 - 2 * (i + 0.5) / 26, a = i * 2.39996, r = Math.sqrt(1 - y * y); M(curlGeo, mat, { parent: k, pos: [Math.cos(a) * r * 0.082, y * 0.082, Math.sin(a) * r * 0.082], scale: 0.036, ink: 0.7 }); }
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

function coatTex(P) { return canvasTex(1024, 512, (c, w, h) => {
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
  M(new THREE.SphereGeometry(P.R * 0.13, 20, 14), toon(P.skinD), { parent: head, pos: [0, -P.R * 0.24, P.R * 0.97], scale: [1.15, 0.9, 0.9], ink: 0.55 });
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(P.R * 0.2, 18, 14), skin, { parent: head, pos: [s * P.R * 1.03, -P.R * 0.12, -0.005], scale: [0.6, 1, 0.75], ink: 0.7 });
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
  if (hat) { bake(hat); hat.userData.live = 1; } bake(head); for (const o of [...body.children]) if (o !== neck) o.userData.k = 1;
  // limbs: two tubes with a round joint, fixed lengths (IK keeps them)
  const LU = P.arm / 2, LT = P.leg / 2 - 0.002, tube = (r, l, m) => { const g = new THREE.Group(); M(new THREE.CapsuleGeometry(r, l, 8, 20), m, { parent: g }); root.add(g); return g; };
  const arms = {}, legs = {};
  for (const s of [-1, 1]) {
    const hand = new THREE.Group(); root.add(hand); const k = P.limb / 0.055; // local -y runs along the forearm
    M(new THREE.SphereGeometry(0.047 * k, 20, 14), skin, { parent: hand, scale: [1, 1.05, 0.72], pos: [0, -0.026, 0] });
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((i) => M(new THREE.CapsuleGeometry(0.0165 * k, 0.026 * k, 6, 12), skin, { parent: hand, pos: [i * 0.0235 * k, -0.074 * k, 0.004], rot: [0, 0, i * 0.09], ink: 0.6 }));
    const thumb = M(new THREE.CapsuleGeometry(0.017 * k, 0.024 * k, 6, 12), skin, { parent: hand, pos: [-s * 0.049 * k, -0.032 * k, 0.014], rot: [0, 0, -s * 0.75], ink: 0.6 });
    M(new THREE.TorusGeometry(P.limb * 0.92, P.limb * 0.3, 10, 24), coat, { parent: hand, pos: [0, 0.012, 0], rot: [Math.PI / 2, 0, 0], ink: 0.7 }); // cuff
    arms[s] = { up: tube(P.limb, LU, coat), fo: tube(P.limb * 0.94, LU, coat), hand, fingers, thumb };
    const foot = new THREE.Group(); root.add(foot);
    M(new THREE.SphereGeometry(1, 28, 18, 0, 7, 0, Math.PI * 0.62), shoe, { parent: foot, pos: [0, -0.012, 0.035], scale: [0.066, 0.06, 0.108] });
    M(new THREE.CylinderGeometry(1, 1, 0.022, 32), toon(P.boots ? 0xfff6e0 : 0xe9d6bd), { parent: foot, pos: [0, -0.046, 0.035], scale: [0.069, 1, 0.111], ink: 0.8 });
    if (P.boots) M(new THREE.CylinderGeometry(P.limb * 1.62, P.limb * 1.45, 0.11, 32), shoe, { parent: foot, pos: [0, 0.05, 0.004] });
    legs[s] = { th: tube(P.limb * 1.18, LT, pants), sh: tube(P.limb * (P.boots ? 0.95 : 1.1), LT, pants), foot };
  }
  root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); // no blotchy self-shadow on a toy
  const place = (m, a, b) => { m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), V().subVectors(b, a).normalize()); };
  const Q = { id, P, root, body, neck, head, hat, arms, legs };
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
  Q.face('calm'); Q.pose(); return Q;
}
