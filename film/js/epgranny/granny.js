// Granny: a round little grandma in the cel-shaded cartoon style. Big head with a drawn face (canvas texture,
// expressions swap textures), silver curls and a bun, round gold glasses, lavender cardigan over a pink floral
// dress, pearls, stockings and fluffy pink slippers. Limbs are placed by two-bone IK in her own frame
// (origin = the seat under her hips, +z forward), so hands can hold the needles, the cane, the cup.
import * as THREE from 'three';
import { toon, M, canvasTex, between, ik2, lathe } from './toon3d.js';

export const COL = { skin: 0xf6c7a4, hair: 0xdedfe9, cardi: 0xa88ae0, dress: 0xff86b0, stock: 0xd49a74, slip: 0xff6c9e, gold: 0xf0b62a, pearl: 0xfff4e2 };

// ---- textures -------------------------------------------------------------------------------------------
function flowers(ctx, w, h, base, n, seed = 3) {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = 7 + rnd() * 5;
    ctx.fillStyle = i % 3 ? '#fff6fb' : '#ffe27a';
    for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2 + i; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, r * 0.62, 0, 7); ctx.fill(); }
    ctx.fillStyle = i % 3 ? '#ffc93a' : '#ff5d8f'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, 7); ctx.fill();
  }
}
const dressTex = () => canvasTex(256, 256, (c, w, h) => flowers(c, w, h, '#ff86b0', 22), { repeat: [3, 2] });
const cardiTex = () => canvasTex(1024, 512, (c, w, h) => {
  c.fillStyle = '#a88ae0'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(70,40,120,0.18)'; c.lineWidth = 3; // knit ribs
  for (let x = 6; x < w; x += 14) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  c.fillStyle = '#9476cf'; c.fillRect(0, h - 46, w, 46); // ribbed hem
  // the open front: the pink dress shows in a V
  c.save(); c.beginPath(); c.moveTo(w * 0.5 - 40, h); c.lineTo(w * 0.5 - 26, h * 0.32); c.lineTo(w * 0.5 - 92, 0); c.lineTo(w * 0.5 + 92, 0); c.lineTo(w * 0.5 + 26, h * 0.32); c.lineTo(w * 0.5 + 40, h); c.closePath(); c.clip();
  flowers(c, w, h, '#ff86b0', 260, 7); c.restore();
  c.strokeStyle = '#7a5cb8'; c.lineWidth = 9; c.lineJoin = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w * 0.5 + s * 40, h); c.lineTo(w * 0.5 + s * 26, h * 0.32); c.lineTo(w * 0.5 + s * 92, 0); c.stroke(); }
  c.fillStyle = '#fff3d6'; c.strokeStyle = '#6a4ca8'; c.lineWidth = 3; // buttons
  for (let i = 0; i < 4; i++) { const y = h * 0.38 + i * 64; c.beginPath(); c.arc(w * 0.5 - 50, y, 11, 0, 7); c.fill(); c.stroke(); }
});

// The face: a 2048x1024 equirect over the head sphere, front at the centre. Angles in degrees: X right, Y up.
const FW = 2048, FH = 1024, PX = FW / 360;
const X = (a) => FW / 2 + a * PX, Y = (e) => FH / 2 - e * PX;
export const EYE = { a: 19, e: 7 }; // eye centres at ±19° across, 7° up
const INKC = '#2a1626';
function eye(c, side, ex) {
  const cx = X(side * EYE.a), cy = Y(EYE.e), rx = 8.5 * PX, ry = 10 * PX;
  if (ex.closed) { // happy ^ ^ or calm sleepy curves
    c.strokeStyle = INKC; c.lineWidth = 2.2 * PX; c.lineCap = 'round'; c.beginPath();
    if (ex.closed === 'happy') { c.moveTo(cx - rx, cy + 2 * PX); c.quadraticCurveTo(cx, cy - 9 * PX, cx + rx, cy + 2 * PX); }
    else { c.moveTo(cx - rx, cy); c.quadraticCurveTo(cx, cy + 6 * PX, cx + rx, cy); }
    c.stroke(); return;
  }
  const sc = ex.wide ? 1.12 : 1;
  c.save(); c.beginPath(); c.ellipse(cx, cy, rx * sc, ry * sc, 0, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.clip();
  const [lx, ly] = ex.look || [0, 0], pr = (ex.tiny ? 3.6 : 5.6) * PX;
  c.fillStyle = '#4a2e1c'; c.beginPath(); c.arc(cx + lx * PX, cy - ly * PX + 1 * PX, pr, 0, 7); c.fill();
  c.fillStyle = '#120a10'; c.beginPath(); c.arc(cx + lx * PX, cy - ly * PX + 1 * PX, pr * 0.58, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(cx + lx * PX + pr * 0.35, cy - ly * PX - pr * 0.25, pr * 0.3, 0, 7); c.fill();
  // the upper lid: skin above a line from the inner to the outer corner (slant > 0 = angry, < 0 = sad)
  const lid = ex.lid ?? 0, sl = (ex.slant || 0) * side;
  if (lid > 0) {
    const top = cy - ry * sc, yl = top + (2 * ry * sc) * lid;
    const yIn = yl + sl * 6 * PX, yOut = yl - sl * 6 * PX; // inner corner faces the nose (x toward 0)
    const xIn = cx - side * rx * 1.2, xOut = cx + side * rx * 1.2;
    c.fillStyle = '#e9b394'; c.beginPath(); c.moveTo(xIn, top - 20); c.lineTo(xOut, top - 20); c.lineTo(xOut, yOut); c.lineTo(xIn, yIn); c.closePath(); c.fill();
    c.restore(); c.save();
    c.strokeStyle = INKC; c.lineWidth = 2.4 * PX; c.lineCap = 'round';
    // the lid edge, clipped to the eye's width
    const ex0 = cx - rx * sc, ex1 = cx + rx * sc, f = (x) => yIn + (yOut - yIn) * ((x - xIn) / (xOut - xIn));
    c.beginPath(); c.moveTo(ex0, f(ex0)); c.lineTo(ex1, f(ex1)); c.stroke();
  }
  c.restore();
  c.strokeStyle = INKC; c.lineWidth = 1.6 * PX; c.beginPath(); c.ellipse(cx, cy, rx * sc, ry * sc, 0, 0, 7); c.stroke();
  if (!lid) { c.lineWidth = 2.4 * PX; c.beginPath(); c.ellipse(cx, cy, rx * sc, ry * sc, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
}
function brow(c, side, ex) {
  const b = ex.brow || 0, up = ex.browUp || 0; // b > 0 angry (inner end down), up raises both
  const xi = X(side * 9), xo = X(side * 29), yi = Y(EYE.e + 15 + up - b * 6), yo = Y(EYE.e + 16 + up + b * 3);
  c.strokeStyle = '#8d8a99'; c.lineWidth = 3.6 * PX; c.lineCap = 'round';
  c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo((xi + xo) / 2, Math.min(yi, yo) - 2 * PX, xo, yo); c.stroke();
}
function mouth(c, ex) {
  const cx = X(0), cy = Y(-21); c.strokeStyle = INKC; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 2.2 * PX;
  const m = ex.mouth || 'smile';
  if (m === 'smile' || m === 'big') {
    const w = (m === 'big' ? 11 : 8) * PX, d = (m === 'big' ? 6 : 3.5) * PX;
    c.beginPath(); c.moveTo(cx - w, cy - d * 0.3); c.quadraticCurveTo(cx, cy + d * 1.6, cx + w, cy - d * 0.3); c.stroke();
  } else if (m === 'smirk') {
    c.beginPath(); c.moveTo(cx - 7 * PX, cy + 1 * PX); c.quadraticCurveTo(cx + 2 * PX, cy + 3 * PX, cx + 8 * PX, cy - 3 * PX); c.stroke();
  } else if (m === 'flat') {
    c.beginPath(); c.moveTo(cx - 6 * PX, cy); c.lineTo(cx + 6 * PX, cy); c.stroke();
  } else if (m === 'o' || m === 'O') {
    const r = (m === 'O' ? 6.5 : 3.6) * PX;
    c.fillStyle = '#5a1226'; c.beginPath(); c.ellipse(cx, cy + 1 * PX, r * 0.8, r, 0, 0, 7); c.fill(); c.stroke();
    if (m === 'O') { c.fillStyle = '#e8687a'; c.beginPath(); c.ellipse(cx, cy + r * 0.55, r * 0.5, r * 0.3, 0, 0, 7); c.fill(); }
  } else if (m === 'grit') { // gritted teeth
    const w = 10 * PX, h = 6 * PX;
    c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(cx - w, cy - h / 2, 2 * w, h, 2.4 * PX); c.fill(); c.stroke();
    c.lineWidth = 1.2 * PX; c.beginPath(); c.moveTo(cx - w, cy); c.lineTo(cx + w, cy);
    for (const k of [-0.5, 0, 0.5]) { c.moveTo(cx + k * w, cy - h / 2); c.lineTo(cx + k * w, cy + h / 2); } c.stroke();
  } else if (m === 'grin') { // open happy D
    const w = 10 * PX, h = 8 * PX;
    c.fillStyle = '#5a1226'; c.beginPath(); c.moveTo(cx - w, cy - 1 * PX); c.quadraticCurveTo(cx, cy + h * 1.5, cx + w, cy - 1 * PX); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#e8687a'; c.beginPath(); c.ellipse(cx, cy + h * 0.5, w * 0.45, h * 0.28, 0, 0, 7); c.fill();
  }
}
function drawFace(c, ex) {
  c.fillStyle = '#f6c7a4'; c.fillRect(0, 0, FW, FH);
  c.fillStyle = 'rgba(255,120,130,0.30)'; // blush
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X(s * 30), Y(-9), 9 * PX, 6 * PX, 0, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(150,80,70,0.55)'; c.lineWidth = 1.1 * PX; c.lineCap = 'round'; // a few friendly wrinkles
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 31), Y(EYE.e + k * 2)); c.lineTo(X(s * 35), Y(EYE.e + k * 4.5)); c.stroke(); }
    c.beginPath(); c.moveTo(X(s * 13), Y(-12)); c.quadraticCurveTo(X(s * 17), Y(-19), X(s * 15), Y(-25)); c.stroke();
  }
  for (const s of [-1, 1]) { eye(c, s, ex); brow(c, s, ex); }
  mouth(c, ex);
}
export const FACES = {
  calm: { lid: 0.48, mouth: 'smile' },
  content: { closed: 'calm', mouth: 'smile' },
  happy: { closed: 'happy', mouth: 'big' },
  grin: { closed: 'happy', mouth: 'grin' },
  look: { lid: 0.42, mouth: 'flat' },
  smug: { lid: 0.5, mouth: 'smirk', browUp: 2 },
  angry: { lid: 0.42, slant: 1, brow: 1.4, mouth: 'grit', tiny: true },
  shock: { lid: 0, wide: true, tiny: true, browUp: 4, mouth: 'O' },
  huh: { lid: 0.15, browUp: 3, mouth: 'o' },
  sip: { closed: 'calm', mouth: 'o' },
};
const faceCache = new Map();
function faceTex(name, look) {
  const key = name + (look ? look.join(',') : '');
  if (!faceCache.has(key)) faceCache.set(key, canvasTex(FW, FH, (c) => drawFace(c, { ...FACES[name], ...(look ? { look } : {}) })));
  return faceCache.get(key);
}

// ---- the model -------------------------------------------------------------------------------------------
const L = { upper: 0.25, fore: 0.23, thigh: 0.33, shin: 0.3, armR: 0.072, R: 0.27 };
export function makeGranny() {
  const root = new THREE.Group(); root.name = 'granny';
  const skin = toon(COL.skin), hair = toon(COL.hair), cardi = toon(0xffffff, { map: cardiTex() }), sleeve = toon(COL.cardi);
  const dress = toon(0xffffff, { map: dressTex() }), stock = toon(COL.stock), slip = toon(COL.slip), white = toon(0xffffff), gold = toon(COL.gold);
  const torso = new THREE.Group(); torso.position.set(0, 0.04, -0.02); root.add(torso);
  M(lathe([[0.001, 0], [0.2, 0], [0.27, 0.08], [0.3, 0.2], [0.29, 0.31], [0.25, 0.41], [0.18, 0.49], [0.09, 0.545], [0.001, 0.56]]), cardi, { parent: torso });
  M(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 16), skin, { pos: [0, 0.57, 0.01], parent: torso, ink: 0.6 });
  // pearls
  const pg = new THREE.SphereGeometry(0.019, 10, 8), pm = toon(COL.pearl);
  for (let i = 0; i < 17; i++) { const a = (i / 16 - 0.5) * Math.PI * 1.25; M(pg, pm, { pos: [Math.sin(a) * 0.125, 0.53 - Math.cos(a) * 0.045 + 0.02, Math.cos(a) * 0.125 + 0.035], parent: torso, ink: 0, shadow: false }); }
  // head
  const neck = new THREE.Group(); neck.position.set(0, 0.6, 0.0); torso.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.23, 0.03); neck.add(head);
  const faceMat = toon(0xffffff, { map: faceTex('calm') });
  M(new THREE.SphereGeometry(L.R, 72, 48, -Math.PI / 2), faceMat, { parent: head, scale: [1, 0.96, 0.97] });
  M(new THREE.SphereGeometry(0.052, 20, 14), toon(0xf4b496), { pos: [0, -0.035, L.R * 0.97], scale: [1, 0.85, 0.9], parent: head, ink: 0.7 });
  for (const s of [-1, 1]) {
    M(new THREE.SphereGeometry(0.05, 16, 12), skin, { pos: [s * L.R * 0.95, -0.03, -0.01], scale: [0.6, 1, 0.8], parent: head, ink: 0.7 });
    M(new THREE.SphereGeometry(0.022, 10, 8), pm, { pos: [s * L.R * 0.99, -0.085, 0.0], parent: head, ink: 0 });
  }
  // hair: a cap over the top, the back down to the nape, a ring of curls and a bun
  M(new THREE.SphereGeometry(L.R * 1.045, 48, 24, 0, Math.PI * 2, 0, 1.02), hair, { parent: head, scale: [1, 0.96, 0.98], pos: [0, 0.006, -0.004] });
  M(new THREE.SphereGeometry(L.R * 1.035, 48, 24, Math.PI * 0.92, Math.PI * 1.16, 0.5, 1.4), hair, { parent: head, scale: [1, 0.96, 0.98] });
  const cg = new THREE.IcosahedronGeometry(0.062, 2);
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * 0.44 + (i / 14) * Math.PI * 0.88 + Math.PI; // around the sides and back
    const th = 1.12 + (i % 2) * 0.16;
    const d = new THREE.Vector3(Math.sin(a) * Math.sin(th), Math.cos(th), Math.cos(a) * Math.sin(th)).multiplyScalar(L.R * 1.03);
    M(cg, hair, { pos: d.toArray(), parent: head, ink: 0.8 });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // curls framing the forehead
    const a = s * (0.55 + i * 0.32), th = 0.98 + i * 0.12;
    const d = new THREE.Vector3(Math.sin(a) * Math.sin(th), Math.cos(th), Math.cos(a) * Math.sin(th)).multiplyScalar(L.R * 1.04);
    M(cg, hair, { pos: d.toArray(), parent: head, ink: 0.8, scale: 0.9 });
  }
  M(new THREE.SphereGeometry(0.12, 24, 16), hair, { pos: [0, L.R * 0.98, -L.R * 0.38], parent: head });
  M(new THREE.TorusGeometry(0.1, 0.018, 8, 24), toon(0xff5d8f), { pos: [0, L.R * 0.9, -L.R * 0.3], rot: [1.1, 0, 0], parent: head, ink: 0.6 });
  // glasses
  const gl = new THREE.Group(); head.add(gl);
  const ring = new THREE.TorusGeometry(0.058, 0.0085, 8, 32), eyes = [];
  for (const s of [-1, 1]) {
    const a = THREE.MathUtils.degToRad(s * EYE.a), e = THREE.MathUtils.degToRad(EYE.e);
    const v = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const r = M(ring, gold, { parent: gl, ink: 0.5, shadow: false });
    r.position.copy(v).multiplyScalar(L.R * 1.075); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v); eyes.push(r.position.clone());
    const arm = M(new THREE.CylinderGeometry(0.006, 0.006, 1, 6), gold, { parent: gl, ink: 0, shadow: false });
    between(arm, r.position.clone().add(new THREE.Vector3(s * 0.055, 0.0, -0.01)), new THREE.Vector3(s * L.R * 0.98, 0.0, -0.06));
  }
  const bridge = M(new THREE.CylinderGeometry(0.007, 0.007, 1, 6), gold, { parent: gl, ink: 0, shadow: false });
  between(bridge, eyes[0].clone().add(new THREE.Vector3(0.056, 0.008, 0)), eyes[1].clone().add(new THREE.Vector3(-0.056, 0.008, 0)));

  // arms: capsules of fixed length (IK keeps the lengths), joint spheres, round hands with a thumb
  const capU = new THREE.CapsuleGeometry(L.armR, L.upper, 6, 14), capF = new THREE.CapsuleGeometry(L.armR * 0.92, L.fore, 6, 14);
  const arms = {};
  for (const s of [-1, 1]) {
    const up = M(capU, sleeve, { parent: root }), fo = M(capF, sleeve, { parent: root });
    const hand = new THREE.Group(); root.add(hand);
    M(new THREE.SphereGeometry(0.062, 20, 14), skin, { parent: hand, scale: [1, 1.05, 0.9] });
    M(new THREE.SphereGeometry(0.028, 12, 10), skin, { pos: [-s * 0.05, 0.02, 0.03], parent: hand, ink: 0.6 });
    M(new THREE.TorusGeometry(0.06, 0.022, 8, 20), sleeve, { pos: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0], parent: hand, ink: 0.7 });
    arms[s] = { up, fo, hand };
  }
  // legs: dress-covered thighs, stockinged shins, slippers with a pompom
  const capT = new THREE.CapsuleGeometry(0.105, L.thigh, 6, 14), capS = new THREE.CapsuleGeometry(0.058, L.shin, 6, 12);
  const legs = {};
  for (const s of [-1, 1]) {
    const th = M(capT, dress, { parent: root }), sh = M(capS, stock, { parent: root });
    const foot = new THREE.Group(); root.add(foot);
    M(new THREE.SphereGeometry(0.075, 18, 12), slip, { pos: [0, -0.02, 0.04], scale: [1, 0.7, 1.55], parent: foot });
    M(new THREE.IcosahedronGeometry(0.04, 2), white, { pos: [0, 0.03, 0.12], parent: foot, ink: 0.6 });
    legs[s] = { th, sh, foot };
  }
  const hem = M(new THREE.CylinderGeometry(0.25, 0.29, 0.17, 32, 1, true, -Math.PI / 2 - 0.25, Math.PI + 0.5), toon(0xffffff, { map: dressTex(), side: THREE.DoubleSide }), { parent: root });
  const lap = M(new THREE.SphereGeometry(1, 32, 20), dress, { parent: root, scale: [0.27, 0.11, 0.25] });

  root.traverse((o) => { if (o.isMesh) o.receiveShadow = false; }); // no self-shadow blotches on a toon
  const G = { root, torso, neck, head, faceMat, arms, legs, hem, lap, face: 'calm' };
  G.setFace = (name, look) => { const t = faceTex(name, look); if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; } G.face = name; };
  G.pose = (p = {}) => pose(G, p);
  G.pose();
  return G;
}

// Pose in her own frame. p: lean (forward, rad), twist, tilt (sideways), head [pitch, yaw, roll],
// hand: {[-1]: [x,y,z], [1]: [x,y,z]} targets, foot: likewise, elbow pole [x,y,z] (default out and down).
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function pose(G, p) {
  const { torso, neck, arms, legs, root } = G;
  torso.rotation.set(p.lean || 0, p.twist || 0, p.tilt || 0, 'YXZ');
  const h = p.head || [0, 0, 0]; neck.rotation.set(h[0], h[1], h[2] || 0, 'YXZ');
  torso.updateMatrix(); root.updateMatrixWorld(true);
  const hand = p.hand || {}, foot = p.foot || {};
  for (const s of [-1, 1]) {
    const sh = root.worldToLocal(torso.localToWorld(new THREE.Vector3(s * 0.25, 0.44, 0)));
    const tg = new THREE.Vector3(...(hand[s] || [s * 0.2, 0.2, 0.22]));
    const pole = new THREE.Vector3(...(p.elbow?.[s] || [s * 0.8, -0.6, -0.2])).normalize();
    const { elbow, end } = ik2(sh, tg, L.upper + 0.0, L.fore + 0.0, pole);
    const A = arms[s];
    placeCap(A.up, sh, elbow); placeCap(A.fo, elbow, end);
    A.hand.position.copy(end);
    // the hand points along the forearm; `wrist` rolls it
    _w.subVectors(end, elbow).normalize(); A.hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), _w);
    if (p.wrist?.[s]) A.hand.rotateY(p.wrist[s]);
    const hip = new THREE.Vector3(s * 0.12, 0.1, 0.0);
    const ft = new THREE.Vector3(...(foot[s] || [s * 0.14, -0.24, 0.42]));
    const r = ik2(hip, ft, L.thigh + 0.0, L.shin, new THREE.Vector3(0, 0.3, 1).normalize());
    placeCap(legs[s].th, hip, r.elbow); placeCap(legs[s].sh, r.elbow, r.end);
    legs[s].foot.position.copy(r.end); legs[s].foot.rotation.set(p.toe?.[s] || 0, 0, 0);
    legs[s].knee = r.elbow;
  }
  // the lap drape follows the knees
  const kL = legs[-1].knee, kR = legs[1].knee, k = kL.clone().add(kR).multiplyScalar(0.5);
  G.lap.position.set(0, (0.1 + k.y) / 2 + 0.03, k.z * 0.5);
  G.hem.position.set(0, k.y - 0.05, k.z - 0.21); G.hem.scale.set(1, 1, 0.92);
}
const _a = new THREE.Vector3(0, 1, 0), _c = new THREE.Vector3();
function placeCap(m, a, b) {
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_a, _c.subVectors(b, a).normalize());
}
