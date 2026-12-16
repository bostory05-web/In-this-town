// Lost Legends cartoon cast: flat stickmen (big round heads, drawn faces, stick arms and legs, clothes as
// flat shapes) drawn on a canvas every frame and shown on a card that always turns to face the camera.
// Units are metres, y up, x = 0 under the body; the ground is y = 0.
//
//   const c = toon('finn');  parent.add(c.group);  c.group.position.set(x, DECK, z);
//   c.pose({ view: 'side', dir: 1, lean: 0.8, armR: { reach: [0.4, 0.1] }, mouth: 0.5, brows: 'worried' });
//   c.face(camera)   // once the camera is placed: turn the card to it
import * as THREE from 'three';
import { tricorne, hatBowl, scrap, notice, hammer, quill, brush, biscuit, cake, map, rod, fish, plate, ripple, fiddle, bow, sharkTooth } from './toonprops.js';

const INK = '#1b1714', LIMB = '#221c18', SKIN = '#f7f2e9', SKIN_SH = '#d8d0c3';
const TAU = Math.PI * 2;

// the cast (looks are fixed: the same shapes and colours in every shot)
export const LOOKS = {
  finn: { // the youngest on the ship, 12: ginger hair, cream shirt, blue vest, brown shorts
    hip: 0.45, thigh: 0.235, shin: 0.215, neck: 0.81, shoulder: 0.135, hipW: 0.065, upper: 0.215, fore: 0.2, headR: 0.27, hand: 0.04,
    body: 'kid', shirt: '#f1e6cc', vest: '#2f6fb0', shorts: '#7a5232', hair: '#ef8a2c', hairDark: '#c4641c', box: [1.9, 1.5], line: 0.03,
  },
  bosun: { // Big Haldor: a huge belly in a striped shirt, red spotted bandana, eye patch, stubble
    hip: 0.6, thigh: 0.31, shin: 0.295, neck: 1.13, shoulder: 0.2, hipW: 0.1, upper: 0.29, fore: 0.27, headR: 0.3, hand: 0.05,
    body: 'belly', shirt: '#fbf7ee', stripe: '#24407a', belt: '#5a3a22', buckle: '#f2c230', hat: 'bandana', hatColor: '#d8312b', patch: true, stubble: true,
    box: [2.1, 1.95], line: 0.036,
  },
  captain: { // Captain Elias Crane: tall, navy long coat with gold trim, red waistcoat, black tricorne, full dark beard
    hip: 0.63, thigh: 0.325, shin: 0.305, neck: 1.17, shoulder: 0.18, hipW: 0.09, upper: 0.29, fore: 0.27, headR: 0.28, hand: 0.046,
    body: 'coat', coat: '#263667', vest: '#b42c2a', shirt: '#f1e8d4', trim: '#e6b440', coatLen: 0.34, hat: 'tricorne', hatColor: '#1c1816',
    beard: '#3b2719', sideHair: '#3b2719', box: [2.0, 2.1], line: 0.034,
  },
  ruth: { // First mate Ruth: brown coat, teal neckerchief, a big cloud of black curls, gold hoop earring
    hip: 0.58, thigh: 0.3, shin: 0.28, neck: 1.07, shoulder: 0.15, hipW: 0.08, upper: 0.27, fore: 0.25, headR: 0.27, hand: 0.042,
    body: 'coat', coat: '#7c5434', vest: '#f1e6cf', shirt: '#f1e6cf', trim: '#d9b25a', coatLen: 0.2, scarf: '#2b9c9a',
    puff: '#1d1612', puffDark: '#3d2e26', lashes: true, earring: '#f2c230', box: [1.9, 1.95], line: 0.032,
  },
  sailor: { // in the distance: green shirt, blue beanie
    hip: 0.58, thigh: 0.3, shin: 0.28, neck: 1.08, shoulder: 0.16, hipW: 0.085, upper: 0.27, fore: 0.25, headR: 0.27, hand: 0.045,
    body: 'plain', shirt: '#3f9a4a', hat: 'beanie', hatColor: '#2b4f9a', box: [1.9, 1.85], line: 0.033,
  },
  sailor2: { // a deckhand: orange shirt, red beanie, stubble (never speaks)
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.165, hipW: 0.085, upper: 0.28, fore: 0.26, headR: 0.27, hand: 0.045,
    body: 'plain', shirt: '#ea8a2e', hat: 'beanie', hatColor: '#b8322c', stubble: true, box: [1.9, 1.9], line: 0.033,
  },
  sailor3: { // a deckhand: sky-blue shirt, green spotted bandana, a brown beard (never speaks)
    hip: 0.57, thigh: 0.295, shin: 0.275, neck: 1.06, shoulder: 0.16, hipW: 0.085, upper: 0.27, fore: 0.25, headR: 0.28, hand: 0.045,
    body: 'plain', shirt: '#7cbbe0', hat: 'bandana', hatColor: '#3f8f3a', beard: '#6b4a2a', box: [1.9, 1.85], line: 0.033,
  },
  mum: { // Haldor's mum (Ep9), leader of the village riders: Haldor's build, the same red spotted headscarf, grey hair, green wool, a yellow shawl
    hip: 0.56, thigh: 0.29, shin: 0.27, neck: 1.05, shoulder: 0.18, hipW: 0.095, upper: 0.27, fore: 0.25, headR: 0.29, hand: 0.047,
    body: 'belly', shirt: '#3f7a5a', belt: '#5a3a22', buckle: '#c9a040', hat: 'bandana', hatColor: '#d8312b', sideHair: '#dcd6cc', scarf: '#f0c43a', lashes: true,
    box: [2.1, 1.9], line: 0.035,
  },
  rider1: { // a young villager: fur hat, green coat
    hip: 0.58, thigh: 0.3, shin: 0.28, neck: 1.08, shoulder: 0.16, hipW: 0.085, upper: 0.27, fore: 0.25, headR: 0.27, hand: 0.045,
    body: 'coat', coat: '#4a7a3a', vest: '#e8dcc0', shirt: '#e8dcc0', trim: '#c8a860', coatLen: 0.22, hat: 'fur', hatColor: '#7a5434', box: [1.9, 1.9], line: 0.033,
  },
  rider2: { // an old fisherman: grey beard, fur hat, blue coat
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.17, hipW: 0.09, upper: 0.28, fore: 0.26, headR: 0.28, hand: 0.046,
    body: 'coat', coat: '#2f5a8a', vest: '#d8c8a0', shirt: '#efe6d2', trim: '#d0b070', coatLen: 0.26, hat: 'fur', hatColor: '#5a3e2a', beard: '#cfc8bc', box: [1.95, 1.95], line: 0.034,
  },
  rider3: { // a village woman: brown coat, red scarf, a knitted cap
    hip: 0.57, thigh: 0.295, shin: 0.275, neck: 1.06, shoulder: 0.15, hipW: 0.08, upper: 0.27, fore: 0.25, headR: 0.27, hand: 0.042,
    body: 'coat', coat: '#8a5a34', vest: '#f1e6cf', shirt: '#f1e6cf', trim: '#d9b25a', coatLen: 0.2, scarf: '#c8302a', hat: 'beanie', hatColor: '#e8a03a', lashes: true, box: [1.9, 1.9], line: 0.032,
  },
  swede: { // a Swedish soldier, 1658 (old-picture cutaway): blue coat, yellow trim, a broad black hat
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.17, hipW: 0.09, upper: 0.28, fore: 0.26, headR: 0.27, hand: 0.046,
    body: 'coat', coat: '#2a4a8a', vest: '#e8c84a', shirt: '#efe6d2', trim: '#e8c84a', coatLen: 0.3, hat: 'tricorne', hatColor: '#1c1816', beard: '#6a4a2a', box: [1.95, 2.0], line: 0.034,
  },
  hussar: { // a French hussar, 1795: blue jacket with yellow braid, a tall red shako, a moustache
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.17, hipW: 0.09, upper: 0.28, fore: 0.26, headR: 0.27, hand: 0.046,
    body: 'coat', coat: '#2a3f8a', vest: '#e8c84a', shirt: '#efe6d2', trim: '#f0d050', coatLen: 0.14, hat: 'shako', hatColor: '#b8282a', stache: '#3a2418', box: [1.95, 2.2], line: 0.034,
  },
  fair1: { // a gentleman at the frost fair, 1814: a top hat, a long brown coat
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.16, hipW: 0.085, upper: 0.28, fore: 0.26, headR: 0.27, hand: 0.045,
    body: 'coat', coat: '#6a4a2a', vest: '#e8dcc0', shirt: '#f4eee0', trim: '#c8a860', coatLen: 0.34, hat: 'tophat', hatColor: '#221c18', sideHair: '#5a3a22', box: [1.9, 2.2], line: 0.033,
  },
  fair2: { // a lady at the frost fair, 1814: a red shawl, a bonnet over her curls
    hip: 0.56, thigh: 0.29, shin: 0.27, neck: 1.04, shoulder: 0.15, hipW: 0.08, upper: 0.26, fore: 0.24, headR: 0.27, hand: 0.042,
    body: 'coat', coat: '#5a6a8a', vest: '#f1e6cf', shirt: '#f1e6cf', trim: '#d9b25a', coatLen: 0.4, scarf: '#c8302a', puff: '#4a3020', puffDark: '#6a4a30', hat: 'bonnet', hatColor: '#e8dcc0', lashes: true, box: [1.9, 1.95], line: 0.032,
  },
  vane: { // Charles Vane, the real captain voted out in 1718 (a cutaway): red coat, grey hair, black tricorne
    hip: 0.62, thigh: 0.32, shin: 0.3, neck: 1.15, shoulder: 0.17, hipW: 0.09, upper: 0.29, fore: 0.27, headR: 0.28, hand: 0.046,
    body: 'coat', coat: '#9a2a26', vest: '#e9dcb8', shirt: '#f1e8d4', trim: '#d9b25a', coatLen: 0.3, hat: 'tricorne', hatColor: '#2a1c14',
    sideHair: '#cfc8bc', box: [2.0, 2.1], line: 0.034,
  },
  speed: { // IShowSpeed's cartoon (an unofficial fan parody): a red #7 football jersey with green trim (his Ronaldo
    // fandom), black shorts, tall twists on top with short sides, brown skin
    hip: 0.6, thigh: 0.31, shin: 0.29, neck: 1.1, shoulder: 0.165, hipW: 0.085, upper: 0.28, fore: 0.26, headR: 0.28, hand: 0.045,
    body: 'jersey', shirt: '#d8262a', trim: '#1f8a3e', number: '7', shorts: '#17130f', twists: '#17110d', skin: '#8f5b3c',
    box: [1.9, 1.95], line: 0.033,
  },
  beast: { // MrBeast's cartoon (an unofficial fan parody): a plain light-blue hoodie (no logo), short brown hair swept up at
    // the front, a short brown beard close to the jaw, a big grin
    hip: 0.62, thigh: 0.32, shin: 0.3, neck: 1.14, shoulder: 0.175, hipW: 0.09, upper: 0.29, fore: 0.27, headR: 0.28, hand: 0.046,
    body: 'hoodie', shirt: '#4ea9ea', trim: '#3a8fd0', quiff: '#6e4626', quiffDark: '#4f3119', beard: '#6e4626', beardK: 0.3,
    box: [1.95, 2.1], line: 0.034,
  },
  doom: { // the masked villain: a steel mask under a green hood, a long green cape, green tunic and belt, steel arms and legs
    hip: 0.66, thigh: 0.335, shin: 0.315, neck: 1.22, shoulder: 0.2, hipW: 0.1, upper: 0.3, fore: 0.28, headR: 0.29, hand: 0.058,
    body: 'tunic', shirt: '#246030', belt: '#5a3a22', buckle: '#b8c0c8', hood: '#1f5a2c', hoodDark: '#143d1e', cape: '#1c5230', capeIn: '#10331d',
    mask: '#949ea8', maskDark: '#5c6670', glove: '#8a949e', armour: '#7a848e', box: [2.4, 2.25], line: 0.04,
  },
};

const dv = (a) => [Math.sin(a), -Math.cos(a)];             // 0 = straight down, + turns toward +x
const add = (p, a, l) => { const [x, y] = dv(a); return [p[0] + x * l, p[1] + y * l]; };
const rot = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
// two-bone reach: from s to target t with lengths l1, l2; bend = +1 bends the joint toward +x side of the line
function reach(s, t, l1, l2, bend = 1) {
  let dx = t[0] - s[0], dy = t[1] - s[1], d = Math.hypot(dx, dy); const dm = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const base = Math.atan2(dx, -dy), cosA = (l1 * l1 + dm * dm - l2 * l2) / (2 * l1 * dm), A = Math.acos(Math.min(1, Math.max(-1, cosA)));
  const a1 = base + bend * A, j = add(s, a1, l1);
  const a2 = Math.atan2(t[0] - j[0], -(t[1] - j[1])); return [j, add(j, a2, l2), a1, a2];
}

export function toon(id, res = 760, opts = {}) {
  let L = LOOKS[id]; const [BW, BH] = opts.box || L.box, PAD = 0.04;
  let cv, x, tex;
  const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, fog: false });
  const make = (r) => { // the drawing canvas at r pixels a metre (close-ups need more)
    res = r; cv = document.createElement('canvas'); cv.width = Math.round(BW * res); cv.height = Math.round(BH * res); x = cv.getContext('2d');
    if (tex) tex.dispose(); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; mat.map = tex; mat.needsUpdate = true; if (me) me.canvas = cv; };
  let me = null; make(res);
  mat.color.setScalar(1.12);
  const card = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH).translate(0, BH / 2 - PAD, 0), mat);
  card.renderOrder = 2;
  const group = new THREE.Group(); group.add(card);
  // a soft round shadow on the deck under the feet
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; { const g = sc.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x0a1020, alphaMap: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; shadow.renderOrder = 1; group.add(shadow);
  me = { id, look: L, group, card, shadow, canvas: cv, P: {} };
  me.setRes = (r) => { if (r !== res) make(r); return me; };
  me.as = (nid) => { L = LOOKS[nid]; me.id = nid; me.look = L; return me; };  // a crowd card plays another look (its box stays)

  me.face = (cam) => { // turn the card to the camera (about the vertical only)
    group.updateMatrixWorld(true);
    const c = group.worldToLocal(cam.getWorldPosition(new THREE.Vector3()));
    card.rotation.set(0, Math.atan2(c.x, c.z), 0);
  };

  me.tint = (r = 1, g = 1, b = 1) => { mat.color.setRGB(1.12 * r, 1.12 * g, 1.12 * b); return me; };
  // a point of the drawing (metres, as the pose sees it, e.g. me.S.arms.R.h) in world space; call after face()
  me.pt = (p) => { card.updateMatrixWorld(true); const q = me.TF ? me.TF(p) : p; return card.localToWorld(new THREE.Vector3((me.P.dir || 1) * q[0], q[1], 0)); };
  me.pose = (o = {}) => { me.P = o; const r = draw(x, cv, res, L, o, PAD); me.S = r.S; me.TF = r.TF; tex.needsUpdate = true;
    const k = o.view === 'side' && o.kneel ? [0.62, 0.3] : [0.5 * (L.box[0] > 2 ? 1.2 : 1) * (L.body === 'belly' ? 1.15 : 0.85), 0.32 * (L.body === 'belly' ? 1.4 : 1)];
    shadow.scale.set(k[0], k[1], 1); shadow.position.x = (o.view === 'side' && o.kneel ? -0.05 * (o.dir || 1) : 0); };
  return me;
}

// ------------------------------------------------------------------ the drawing
function skeleton(L, o) {
  const side = o.view === 'side', bob = o.bob || 0, lean = o.lean || 0;
  const hip = [o.dx || 0, L.hip + bob];
  // legs: [thigh angle, knee bend]; in front view the left leg is the one at -x
  const legs = {}; for (const s of ['L', 'R']) {
    const sg = s === 'L' ? -1 : 1, def = side ? [0.02 * sg, 0] : [0.05 * sg, 0];
    const [a, b] = o['leg' + s] || def, h = side ? [hip[0] + 0.012 * sg, hip[1]] : [hip[0] + L.hipW * sg, hip[1]];
    const k = add(h, a, L.thigh), f = add(k, a + b, L.shin); legs[s] = { h, k, f, a: a + b };
  }
  // the torso turns about the hip (lean > 0 bends toward +x, the way he faces in side view)
  const T = (p) => rot([hip[0] + p[0], hip[1] + p[1]], hip, -lean);
  const neckH = L.neck - L.hip;
  const arms = {}; for (const s of ['L', 'R']) {
    const sg = s === 'L' ? -1 : 1, sh = side ? T([0.02 * sg, neckH - 0.06]) : T([L.shoulder * sg, neckH - 0.05]);
    const spec = o['arm' + s] || (side ? [0.08 * sg, -0.25] : [0.22 * sg, 0.12 * sg]);
    let e, hnd, a2;
    if (spec.reach) [e, hnd, , a2] = reach(sh, spec.reach, L.upper, L.fore, spec.bend ?? (side ? -1 : sg));
    else { const a1 = spec[0] + (side ? 0 : 0) - lean * 0; e = add(sh, a1 - lean, L.upper); a2 = a1 - lean + spec[1]; hnd = add(e, a2, L.fore); }
    arms[s] = { s: sh, e, h: hnd, a: a2, spec };
  }
  const head = T([(side ? 0.05 : 0) + (o.headX || 0), neckH + L.headR * 0.82 + (o.headY || 0)]);
  return { hip, legs, arms, head, T, side, lean };
}

function draw(x, cv, res, L, o, PAD) {
  const side = o.view === 'side', dir = o.dir || 1, t = o.t || 0;
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  x.setTransform(res * dir, 0, 0, -res, cv.width / 2, cv.height - PAD * res);
  x.lineJoin = x.lineCap = 'round';
  if (o.under) { x.save(); o.under(x); x.restore(); x.lineJoin = x.lineCap = 'round'; }  // e.g. the horse under a rider
  const S = skeleton(L, o), R = L.headR, lw = 0.011;
  // the whole figure can tip over (spin, about the hip) and leave the ground (lift): a slip, a jump, a dive
  const spin = o.spin || 0, lift = o.lift || 0, piv = [0, L.hip];
  const TF = (p) => { const q = rot(p, piv, spin); return [q[0], q[1] + lift]; };
  if (spin || lift) { x.translate(0, lift); x.translate(...piv); x.rotate(spin); x.translate(-piv[0], -piv[1]); }
  if (o.waterY != null) { x.save(); x.beginPath(); x.rect(-5, o.waterY, 10, 10); x.clip(); } // swimming: nothing below the water
  else if (o.clipY != null) { x.save(); x.beginPath(); x.rect(-5, o.clipY, 10, 10); x.clip(); } // inside a barrel: nothing below its rim
  const stroke = (w = lw, c = INK) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  const line = (pts, w, c) => { x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); stroke(w, c); };
  const circ = (p, r, fill, w = lw) => { x.beginPath(); x.arc(p[0], p[1], r, 0, TAU); x.fillStyle = fill; x.fill(); if (w) stroke(w); };
  const shoe = (lg, near) => { const f = lg.f; x.save(); x.translate(f[0], f[1]);
    const a = side ? (o.kneel ? lg.a + Math.PI / 2 : 0) : (f[0] < S.hip[0] ? Math.PI : 0); x.rotate(side && o.kneel ? a - Math.PI / 2 - Math.PI / 2 : (side ? 0 : 0));
    x.beginPath(); if (side) x.ellipse(o.kneel ? -0.04 : 0.035, 0.02, 0.07, 0.035, 0, 0, TAU); else x.ellipse((f[0] < S.hip[0] ? -1 : 1) * 0.03, 0.02, 0.06, 0.035, 0, 0, TAU);
    x.fillStyle = near ? '#2e2620' : '#3a3028'; x.fill(); stroke(0.008); x.restore(); };
  // stick limbs; steel ones (the masked villain) are a grey stroke inside an ink one
  const limb = (pts, w) => { if (L.armour) { line(pts, w + 0.022, INK); line(pts, w, L.armour); } else line(pts, w, LIMB); };
  const leg = (s, near = true) => { const g = S.legs[s]; limb([g.h, g.k, g.f], L.line); shoe(g, near); };
  const HAND = L.glove || L.skin || SKIN;
  const hand = (s) => { const a = S.arms[s]; if (a.spec.point) { const [dx, dy] = dv(a.a); x.save(); x.beginPath(); x.moveTo(a.h[0], a.h[1]); x.lineTo(a.h[0] + dx * 0.1, a.h[1] + dy * 0.1); stroke(0.034, INK); stroke(0.02, HAND); x.restore(); }
    circ(a.h, L.hand, HAND, 0.009); };
  const arm = (s) => { const a = S.arms[s]; prop(s, 'back'); limb([a.s, a.e, a.h], L.line * 0.95); hand(s); prop(s, 'front'); };
  const prop = (s, layer) => { const a = S.arms[s], p = a.spec.hold; if (!p) return;
    if (typeof p === 'function') { p(x, a.h, a.a, layer, t, s); return; }   // an episode's own held thing: draw(x, hand, forearm angle, layer, t, side)
    if (p === 'bucket' && layer === 'back') bucket(x, a.h, t + (s === 'L' ? 0 : 1.3));
    if (p === 'brick' && layer === 'back') brick(x, a.h);
    if (p === 'tooth' && layer === 'back') sharkTooth(x, a.h[0], a.h[1] - 0.015, o.toothS || 0.14, o.toothRot || 0);
    if (p === 'saw' && layer === 'back') iceSaw(x, a.h);
    if (p === 'stick' && layer === 'back') stick(x, a.h, a.spec.tip || [a.h[0] + 0.3, 0]);
    if (p === 'mop' && layer === 'back') mop(x, a.h, a.spec.tip || [a.h[0] + 0.9, a.h[1] + 0.5], t);
    if (p === 'oar' && layer === 'back') oar(x, a.h, a.spec.tip || [a.h[0] + 1.2, a.h[1] - 0.6]);
    if (p === 'crank' && layer === 'back') crank(x, a.h, a.spec.c || [a.h[0] - 0.15, a.h[1]]);
    if (p === 'lever' && layer === 'back') lever(x, a.h, a.spec.c || [a.h[0], a.h[1] - 0.5]);
    if (p === 'axe' && layer === 'front') axe(x, a.h, a.a);
    if (p === 'coil' && layer === 'front') coil(x, a.h);
    if (layer === 'back') { if (p === 'hammer') hammer(x, a.h, a.a); if (p === 'rod') rod(x, a.h, o.rodA ?? 2.2, o.rodLen ?? 1.35, o.rodLine);
      if (p === 'fish') fish(x, a.h[0] + 0.01, a.h[1] - 0.16, 1, Math.PI / 2, Math.sin(t * 14), '#f0a040'); return; }
    if (p === 'quill') quill(x, a.h, a.a); if (p === 'brush') brush(x, a.h); if (p === 'biscuit') biscuit(x, a.h[0], a.h[1] + 0.05, 0.12, o.bugs || 0, t);
    if (p === 'scrap') scrap(x, a.h[0], a.h[1] + 0.035); if (p === 'notice') notice(x, a.h[0] + (s === 'L' ? 0.12 : -0.12), a.h[1] + 0.12, 0.36, 0.46, 0.05);
    if (p === 'paper') notice(x, a.h[0] + (s === 'L' ? 0.07 : -0.07), a.h[1] + 0.08, 0.2, 0.15, 0);
    if (p === 'hat') { x.save(); x.translate(a.h[0], a.h[1] - 0.12); if (o.hatSpin) x.rotate(o.hatSpin); tricorne(x, 0.28, undefined, undefined, o.plume); x.restore(); }
    if (p === 'fiddle') fiddle(x, a.h, [S.head[0] - 0.1, S.head[1] - L.headR * 0.95]);
    if (p === 'bow') bow(x, a.h, o.bowA ?? -1.9); };

  if (L.cape) cape(x, L, o, S, side, t);  // a long cape behind everything
  // back limbs, body, front limbs (side view: far leg and arm are behind the body)
  if (side) { x.globalAlpha = 1; leg('L', false); arm('L'); leg('R'); }
  else { leg('L'); leg('R'); }
  body(x, L, o, S);
  headDraw(x, L, o, S, R, side, t);
  if (side) arm('R'); else { arm('L'); arm('R'); }
  if (o.both) { // something carried in both hands, the fingers over its edges
    const hL = S.arms.L.h, hR = S.arms.R.h, mx = (hL[0] + hR[0]) / 2, my = (hL[1] + hR[1]) / 2, w = Math.abs(hR[0] - hL[0]);
    if (o.both === 'map') map(x, mx, my, Math.max(0.3, w + 0.06), o.mapRot || 0, dir);
    if (o.both === 'cake') cake(x, mx, my - 0.04, o.cakeW || Math.max(0.42, w - 0.02), t, o.eaten || 0);
    if (o.both === 'hat') hatBowl(x, mx, my - 0.15, 0.29, o.votes ?? 6, t);
    if (o.both === 'plate') plate(x, mx, my + 0.01, 3, t);
    hand('L'); hand('R');
  }
  if (o.foam) foam(x, o.foam, t);
  if (o.waterY != null) { x.restore(); ripple(x, S.hip[0], o.waterY, L.body === 'belly' ? 0.45 : 0.3, t); }
  else if (o.clipY != null) x.restore();
  return { S, TF };
}

function body(x, L, o, S) {
  const side = o.view === 'side', top = L.neck - L.hip; x.save();
  x.translate(...S.hip); x.rotate(-S.lean);
  const path = new Path2D();
  if (L.body === 'belly') {
    if (side) { path.moveTo(-0.13, top); path.bezierCurveTo(0.1, top + 0.02, 0.42, top - 0.12, 0.4, 0.2); path.bezierCurveTo(0.38, 0.02, 0.2, -0.05, 0.05, -0.05); path.bezierCurveTo(-0.12, -0.05, -0.2, 0.05, -0.2, 0.22); path.bezierCurveTo(-0.2, 0.4, -0.18, top - 0.1, -0.13, top); }
    else { path.moveTo(-0.2, top); path.bezierCurveTo(-0.33, top - 0.08, -0.42, 0.34, -0.38, 0.2); path.bezierCurveTo(-0.35, 0.05, -0.28, -0.05, -0.15, -0.06); path.lineTo(0.15, -0.06); path.bezierCurveTo(0.28, -0.05, 0.35, 0.05, 0.38, 0.2); path.bezierCurveTo(0.42, 0.34, 0.33, top - 0.08, 0.2, top); path.quadraticCurveTo(0, top + 0.05, -0.2, top); }
  } else if (L.body === 'kid') {
    const w = 0.15; if (side) { path.moveTo(-0.08, top); path.quadraticCurveTo(0.06, top + 0.03, 0.1, top - 0.04); path.lineTo(0.12, -0.08); path.lineTo(-0.12, -0.08); path.bezierCurveTo(-0.17, 0.08, -0.16, top - 0.06, -0.08, top); path.closePath(); }
    else { path.moveTo(-w, top); path.quadraticCurveTo(0, top + 0.04, w, top); path.lineTo(w + 0.03, -0.08); path.lineTo(-w - 0.03, -0.08); path.closePath(); }
  } else if (L.body === 'coat' && !side) { // long coat open over a waistcoat, the tails split below the hip
    const w = L.shoulder + 0.025, lo = -L.coatLen;
    path.moveTo(-w, top); path.quadraticCurveTo(0, top + 0.05, w, top); path.lineTo(w + 0.065, lo); path.lineTo(0.035, lo); path.lineTo(0.0, 0.0); path.lineTo(-0.035, lo); path.lineTo(-w - 0.065, lo); path.closePath();
  } else if (L.body === 'tunic') { // a tunic to mid thigh, flared below the belt
    const w = L.shoulder + 0.02, lo = -0.27;
    if (side) { path.moveTo(-0.11, top); path.quadraticCurveTo(0.06, top + 0.03, 0.13, top - 0.05); path.lineTo(0.14, 0.05); path.lineTo(0.19, lo); path.lineTo(-0.18, lo); path.lineTo(-0.13, 0.05); path.closePath(); }
    else { path.moveTo(-w, top); path.quadraticCurveTo(0, top + 0.05, w, top); path.lineTo(w + 0.03, 0.05); path.lineTo(w + 0.1, lo); path.lineTo(-w - 0.1, lo); path.lineTo(-w - 0.03, 0.05); path.closePath(); }
  } else { // plain shirt / long coat (side)
    const w = L.shoulder + 0.02, lo = L.body === 'coat' ? -L.coatLen : L.body === 'hoodie' ? -0.11 : -0.06;
    if (side) { path.moveTo(-0.1, top); path.quadraticCurveTo(0.06, top + 0.03, 0.12, top - 0.05); path.lineTo(0.14, lo); path.lineTo(-0.14, lo); path.closePath(); }
    else { path.moveTo(-w, top); path.quadraticCurveTo(0, top + 0.05, w, top); path.lineTo(w + 0.05, lo); path.lineTo(-w - 0.05, lo); path.closePath(); }
  }
  if (L.body === 'kid') { // brown shorts under the shirt
    const sp = new Path2D(); const w = side ? 0.13 : 0.17; sp.moveTo(-w, 0.02); sp.lineTo(w, 0.02); sp.lineTo(w + 0.01, -0.13); sp.lineTo(side ? -w : 0.015, -0.13); if (!side) { sp.lineTo(0, -0.07); sp.lineTo(-0.015, -0.13); } sp.lineTo(-w - 0.01, -0.13); sp.closePath();
    x.fillStyle = L.shorts; x.fill(sp); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(sp); }
  if (L.shorts && L.body !== 'kid') { // shorts under a shirt (the jersey)
    const sp = new Path2D(); const w = side ? 0.15 : L.shoulder + 0.05; sp.moveTo(-w, 0.0); sp.lineTo(w, 0.0); sp.lineTo(w + 0.02, -0.2); sp.lineTo(side ? -w : 0.02, -0.2); if (!side) { sp.lineTo(0, -0.11); sp.lineTo(-0.02, -0.2); } sp.lineTo(-w - 0.02, -0.2); sp.closePath();
    x.fillStyle = L.shorts; x.fill(sp); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(sp); }
  x.fillStyle = L.body === 'coat' ? L.coat : L.shirt; x.fill(path);
  x.save(); x.clip(path);
  if (L.stripe) { x.fillStyle = L.stripe; for (let y = -0.04; y < top; y += 0.1) x.fillRect(-0.6, y, 1.2, 0.045); }
  if (L.body === 'belly') { // belt under the belly, a gold buckle
    x.fillStyle = L.belt; x.beginPath(); x.moveTo(-0.6, 0.0); x.quadraticCurveTo(0, -0.06, 0.6, 0.0); x.lineTo(0.6, 0.07); x.quadraticCurveTo(0, 0.01, -0.6, 0.07); x.fill();
    x.fillStyle = L.buckle; const bx = side ? 0.3 : 0; x.fillRect(bx - 0.045, -0.035, 0.09, 0.075); x.strokeStyle = '#8a6a10'; x.lineWidth = 0.012; x.strokeRect(bx - 0.03, -0.022, 0.06, 0.05);
  }
  if (L.body === 'tunic') { // a split skirt below a wide belt with a round steel buckle
    x.strokeStyle = INK; x.lineWidth = 0.01; if (!side) { x.beginPath(); x.moveTo(0, 0.0); x.lineTo(0, -0.3); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(-0.6, top - 0.16, 1.2, 0.04);
    x.fillStyle = L.belt; x.fillRect(-0.6, -0.025, 1.2, 0.075); x.beginPath(); x.moveTo(-0.6, -0.025); x.lineTo(0.6, -0.025); x.moveTo(-0.6, 0.05); x.lineTo(0.6, 0.05); x.stroke();
    const bx = side ? 0.1 : 0; x.beginPath(); x.arc(bx, 0.012, 0.05, 0, TAU); x.fillStyle = L.buckle; x.fill(); x.lineWidth = 0.011; x.stroke();
    x.beginPath(); x.arc(bx, 0.012, 0.027, 0, TAU); x.fillStyle = '#6c7680'; x.fill(); x.stroke();
  }
  if (L.body === 'kid') { // an open blue vest and brown shorts
    x.fillStyle = L.vest; if (side) x.fillRect(-0.2, 0.0, 0.16, top + 0.1); else { x.fillRect(-0.3, 0.0, 0.215, top + 0.1); x.fillRect(0.085, 0.0, 0.3, top + 0.1); }
  }
  if (L.body === 'coat' && !side) { // the waistcoat in the opening, a white collar, gold edges and buttons
    const vp = new Path2D(); vp.moveTo(-0.085, top + 0.02); vp.lineTo(0.085, top + 0.02); vp.lineTo(0.06, 0.0); vp.lineTo(-0.06, 0.0); vp.closePath();
    x.fillStyle = L.vest; x.fill(vp); x.fillStyle = L.shirt; x.beginPath(); x.moveTo(-0.07, top + 0.02); x.lineTo(0.07, top + 0.02); x.lineTo(0, top - 0.09); x.closePath(); x.fill();
    x.lineWidth = 0.018; x.strokeStyle = L.trim; x.beginPath(); x.moveTo(-0.085, top + 0.02); x.lineTo(-0.06, 0.0); x.lineTo(-0.035, -L.coatLen); x.moveTo(0.085, top + 0.02); x.lineTo(0.06, 0.0); x.lineTo(0.035, -L.coatLen); x.stroke();
    x.fillStyle = L.trim; for (let y = 0.05; y < top - 0.1; y += 0.085) { x.beginPath(); x.arc(0, y, 0.014, 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(-0.6, -0.01, 1.2, 0.03); }
  else if (L.body === 'coat') { x.fillStyle = L.trim; x.fillRect(-0.012, -0.3, 0.024, top + 0.3); }
  if (L.body === 'jersey') { // a football shirt: a green V collar, green side panels, the number on the chest
    x.fillStyle = L.trim; const w = L.shoulder + 0.02;
    if (!side) { x.beginPath(); x.moveTo(-0.085, top + 0.03); x.lineTo(0.085, top + 0.03); x.lineTo(0, top - 0.1); x.closePath(); x.fill();
      x.fillStyle = L.shirt; x.beginPath(); x.moveTo(-0.05, top + 0.03); x.lineTo(0.05, top + 0.03); x.lineTo(0, top - 0.06); x.closePath(); x.fill();
      x.fillStyle = L.trim; x.fillRect(-w - 0.06, -0.1, 0.07, top + 0.2); x.fillRect(w - 0.01, -0.1, 0.07, top + 0.2);
      if (L.number) { const cy = top * 0.5, k = 0.95; const seven = [[-0.075, 0.13], [0.08, 0.13], [0.08, 0.09], [-0.005, -0.12], [-0.06, -0.12], [0.022, 0.085], [-0.075, 0.085]];
        x.beginPath(); seven.forEach(([a, b], i) => (i ? x.lineTo : x.moveTo).call(x, a * k, cy + b * k)); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 0.008; x.strokeStyle = INK; x.stroke(); } }
    else { x.fillRect(-0.03, -0.1, 0.06, top + 0.2); }
  }
  if (L.body === 'hoodie') { // a ribbed hem, a front pocket, two drawstrings (the hood itself is drawn round the neck below)
    x.fillStyle = L.trim; x.fillRect(-0.6, -0.11, 1.2, 0.04);
    x.strokeStyle = INK; x.lineWidth = 0.009;
    if (!side) { const pk = new Path2D(); pk.moveTo(-0.115, 0.13); pk.lineTo(0.115, 0.13); pk.lineTo(0.15, -0.055); pk.lineTo(-0.15, -0.055); pk.closePath();
      x.fillStyle = L.trim; x.fill(pk); x.stroke(pk);
      x.beginPath(); x.moveTo(-0.115, 0.13); x.lineTo(-0.15, -0.055); x.moveTo(0.115, 0.13); x.lineTo(0.15, -0.055); x.stroke();
      for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(sg * 0.045, top - 0.02); x.lineTo(sg * 0.05, top - 0.17); x.lineWidth = 0.008; x.strokeStyle = '#f4f6f8'; x.stroke();
        x.beginPath(); x.arc(sg * 0.05, top - 0.175, 0.011, 0, TAU); x.fillStyle = '#f4f6f8'; x.fill(); x.lineWidth = 0.005; x.strokeStyle = INK; x.stroke(); } }
    else { x.fillStyle = L.trim; x.fillRect(0.02, -0.055, 0.1, 0.17); x.strokeRect(0.02, -0.055, 0.1, 0.17); }
  }
  // soft shade on the far side
  const g = x.createLinearGradient(-0.4, 0, 0.45, 0); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.55, 'rgba(0,0,0,0.0)'); g.addColorStop(1, 'rgba(20,10,40,0.22)');
  x.fillStyle = g; x.fillRect(-0.6, -0.3, 1.2, top + 0.4);
  x.restore();
  x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(path);
  if (L.body === 'hoodie') { // the hood lying round the back of the neck: a soft roll, its opening a darker band
    const hp = new Path2D(); if (side) hp.ellipse(-0.06, top - 0.02, 0.07, 0.05, 0.2, 0, TAU); else hp.ellipse(0, top - 0.01, L.shoulder * 0.82, 0.058, 0, 0, TAU);
    x.fillStyle = L.shirt; x.fill(hp); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(hp);
    if (!side) { x.beginPath(); x.ellipse(0, top + 0.0, L.shoulder * 0.55, 0.03, 0, 0, TAU); x.fillStyle = L.trim; x.fill(); x.lineWidth = 0.008; x.stroke(); } }
  if (L.scarf) { // a neckerchief knotted at the throat
    x.fillStyle = L.scarf; x.beginPath(); x.ellipse(0, top - 0.005, L.shoulder * 0.75, 0.035, 0, 0, TAU); x.fill(); x.lineWidth = 0.01; x.stroke();
    x.beginPath(); x.moveTo(-0.02, top - 0.02); x.lineTo(-0.05, top - 0.13); x.lineTo(0.0, top - 0.1); x.lineTo(0.045, top - 0.14); x.lineTo(0.025, top - 0.02); x.closePath(); x.fill(); x.stroke(); }
  if (L.body === 'kid' && !side) { x.beginPath(); x.moveTo(-0.085, 0.0); x.lineTo(-0.085, top); x.moveTo(0.085, 0.0); x.lineTo(0.085, top); x.lineWidth = 0.008; x.stroke(); }
  x.restore();
}

function headDraw(x, L, o, S, R, side, t) {
  const c = S.head, look = side ? 0.62 : (o.look || 0), nod = o.nod || 0;
  x.save(); x.translate(c[0], c[1]); x.rotate(-(o.tilt || 0) - (side ? S.lean * 0.25 : 0));
  const lx = look * R * 0.36, ly = nod * R * 0.18;
  if (L.mask) { maskHead(x, L, o, R, lx, ly, side); x.restore(); return; }
  // back of the hair / hat behind the head
  const head = new Path2D(); head.arc(0, 0, R, 0, TAU);
  if (L.puff) { const p = new Path2D(), n = 15, cy = R * 0.16, rr = R * 1.3; p.moveTo(rr, cy);
    for (let i = 1; i <= n; i++) { const am = TAU * (i - 0.5) / n, ae = TAU * i / n; p.quadraticCurveTo(Math.cos(am) * rr * 1.14, cy + Math.sin(am) * rr * 1.1, Math.cos(ae) * rr, cy + Math.sin(ae) * rr); }
    x.fillStyle = L.puff; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p);
    x.save(); x.clip(p); x.strokeStyle = L.puffDark; x.lineWidth = R * 0.04; for (const [a, b] of [[-0.9, 0.9], [0.95, 0.8], [-0.4, 1.25], [0.45, 1.2], [-1.15, 0.2], [1.15, 0.25]]) { x.beginPath(); x.arc(a * R, b * R, R * 0.13, 0.4, Math.PI * 1.6); x.stroke(); } x.restore(); }
  x.fillStyle = L.skin || SKIN; x.fill(head);
  x.save(); x.clip(head);
  const g = x.createRadialGradient(-R * 0.35, R * 0.4, R * 0.2, 0, 0, R * 1.05); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.75, 'rgba(0,0,0,0.0)'); g.addColorStop(1, 'rgba(60,40,70,0.22)');
  x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R);
  if (L.stubble) { x.fillStyle = 'rgba(70,58,52,0.2)'; x.beginPath(); x.ellipse(lx, -R * 0.62 + ly, R * 0.68, R * 0.42, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(50,40,36,0.45)';
    for (let i = 0; i < 60; i++) { const u = Math.sin(i * 12.9898) * 43758.5453 % 1, v = Math.sin(i * 78.233) * 12345.678 % 1; const px = lx + u * R * 0.62, py = -R * 0.66 + ly + v * R * 0.3; if (py < -R * 0.5 + ly && Math.abs(px - lx) > R * 0.05) { x.beginPath(); x.arc(px, py, R * 0.014, 0, TAU); x.fill(); } } }
  if (o.blush) { x.fillStyle = `rgba(240,110,110,${0.35 * o.blush})`; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(lx + s * R * 0.5, -R * 0.2 + ly, R * 0.14, R * 0.08, 0, 0, TAU); x.fill(); } }
  x.restore();
  x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(head);
  face(x, L, o, R, lx, ly, side, t);
  hair(x, L, o, R, lx, side);
  if (L.earring && !side) { x.beginPath(); x.arc(R * 0.97, -R * 0.38, R * 0.08, 0, TAU); x.lineWidth = R * 0.035; x.strokeStyle = L.earring; x.stroke(); }
  // sweat: a drop on the brow, and drops flying off when he works hard
  if (o.sweat) drop(x, [R * (side ? -0.55 : 0.78), R * 0.38 - (o.sweat > 1 ? ((t * 0.5) % 1) * R * 0.3 : 0)], R * 0.13);
  if (o.fly) for (let i = 0; i < 3; i++) { const u = ((t * 1.6 + i / 3) % 1), a = (side ? -1 : 1) * (0.5 + i * 0.35); drop(x, [Math.sin(a) * R * (1.05 + u * 0.9), R * 0.4 + Math.cos(a) * R * u * 0.9 - u * u * R * 0.9], R * 0.08 * (1 - u * 0.4)); }
  x.restore();
}

function face(x, L, o, R, lx, ly, side, t) {
  const lid = Math.min(1, Math.max(0, o.lid || 0)), brows = o.brows || 'neutral';
  const eyes = side ? [[R * 0.42, R * 0.1]] : [[lx - R * 0.33, R * 0.08 + ly], [lx + R * 0.33, R * 0.08 + ly]];
  eyes.forEach(([ex, ey], i) => {
    const patched = L.patch && !side && i === 0;
    if (patched) { // the patch, its strap across the head
      x.beginPath(); x.moveTo(ex, ey); x.lineTo(-R * 0.97, ey + R * 0.12); x.moveTo(ex, ey); x.quadraticCurveTo(ex + R * 0.5, ey + R * 0.5, R * 0.62, R * 0.78); x.lineWidth = R * 0.05; x.strokeStyle = INK; x.stroke();
      x.beginPath(); x.ellipse(ex, ey - R * 0.02, R * 0.17, R * 0.15, 0, 0, TAU); x.fillStyle = '#16120f'; x.fill(); return; }
    const ew = R * 0.085, eh = R * 0.12 * (o.wide ? 1.3 : 1);
    if (o.happyEyes) { x.beginPath(); x.moveTo(ex - ew * 1.35, ey - eh * 0.35); x.quadraticCurveTo(ex, ey + eh * 1.25, ex + ew * 1.35, ey - eh * 0.35); x.lineWidth = R * 0.05; x.strokeStyle = INK; x.stroke(); return; }
    if (lid > 0.92) { x.beginPath(); x.moveTo(ex - ew * 1.3, ey); x.quadraticCurveTo(ex, ey - eh * 0.8, ex + ew * 1.3, ey); x.lineWidth = R * 0.045; x.strokeStyle = INK; x.stroke(); return; }
    x.save(); if (lid > 0) { x.beginPath(); x.rect(ex - R * 0.3, ey - R * 0.5, R * 0.6, R * 0.5 + eh * (1 - 2 * lid)); x.clip(); }
    x.beginPath(); x.ellipse(ex + (o.eyeX || 0) * R * 0.05, ey + (o.eyeY || 0) * R * 0.04, ew, eh, 0, 0, TAU); x.fillStyle = INK; x.fill();
    x.beginPath(); x.arc(ex - ew * 0.3, ey + eh * 0.35, ew * 0.32, 0, TAU); x.fillStyle = '#fff'; x.fill(); x.restore();
    if (L.lashes && lid < 0.5) { const sg = side ? 1 : Math.sign(ex - lx) || 1; x.beginPath(); for (const k of [0, 1]) { x.moveTo(ex + sg * ew * (0.4 + 0.4 * k), ey + eh * (0.85 - 0.25 * k)); x.lineTo(ex + sg * ew * (1.1 + 0.5 * k), ey + eh * (1.25 - 0.3 * k)); } x.lineWidth = R * 0.03; x.strokeStyle = INK; x.stroke(); }
    if (lid > 0) { x.beginPath(); const yl = ey + eh * (1 - 2 * lid); x.moveTo(ex - ew * 1.5, yl); x.lineTo(ex + ew * 1.5, yl); x.lineWidth = R * 0.04; x.strokeStyle = INK; x.stroke(); }
  });
  // brows: angry slopes down to the middle, worried slopes up
  const bk = { neutral: 0, angry: -0.5, worried: 0.45, tired: 0.25, shock: 0.15 }[brows] ?? brows;
  const by = R * (o.browY ?? (brows === 'shock' ? 0.42 : 0.33)) + ly;
  for (const [ex] of eyes) { if (L.patch && !side && ex < lx) continue;
    const inner = side ? 1 : Math.sign(lx - ex) || 1, w = R * 0.16;
    x.beginPath(); x.moveTo(ex - inner * w, by + (side ? 0 : -bk * R * 0.02)); x.lineTo(ex + inner * w, by + bk * R * 0.18); x.lineWidth = R * 0.07; x.strokeStyle = INK; x.stroke(); }
  if (L.patch && !side) { const ex = eyes[0][0]; x.beginPath(); x.moveTo(ex - R * 0.16, by + R * 0.05 - bk * R * 0.02); x.lineTo(ex + R * 0.16, by + bk * R * 0.18); x.lineWidth = R * 0.07; x.strokeStyle = INK; x.stroke(); }
  // mouth (a full beard first, the mouth on it, the moustache over it)
  const m = Math.min(1, Math.max(0, o.mouth || 0)), mx = side ? R * 0.55 : lx, my = -R * 0.42 + ly, sm = o.smile || 0, rd = o.round || 0;
  if (L.beard && !side) { const bk = L.beardK ?? 1, dn = (1 - bk) * 0.3, b = new Path2D(); // beardK < 1: a short beard, lower on the cheeks, close to the jaw
    b.moveTo(-R * 0.97 * (1 - dn * 0.15), R * (0.05 - dn)); b.quadraticCurveTo(-R * 0.75, R * (-0.12 - dn * 1.1) + ly, -R * 0.42 + lx * 0.5, R * (-0.22 - dn * 0.45) + ly);
    b.quadraticCurveTo(lx, R * (-0.12 - dn * 0.6) + ly, R * 0.42 + lx * 0.5, R * (-0.22 - dn * 0.45) + ly); b.quadraticCurveTo(R * 0.75, R * (-0.12 - dn * 1.1) + ly, R * 0.97 * (1 - dn * 0.15), R * (0.05 - dn));
    const n = 7;
    for (let i = 1; i <= n; i++) { const am = -0.05 - (Math.PI - 0.1) * (i - 0.5) / n, ae = -0.05 - (Math.PI - 0.1) * i / n;
      b.quadraticCurveTo(Math.cos(am) * R * (1 + 0.18 * bk) + lx * 0.3, Math.sin(am) * R * (1 + 0.32 * bk), Math.cos(ae) * R * 0.99 + lx * 0.3, Math.sin(ae) * R * (1 + 0.12 * bk)); }
    b.closePath(); x.save(); if (bk < 1) { const cl = new Path2D(); cl.ellipse(0, -R * 0.05, R * 1.0, R * 1.13, 0, 0, TAU); x.clip(cl); } // a short beard stays on the face when he looks aside
    x.fillStyle = L.beard; x.fill(b); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(b); x.restore(); }
  if (L.beard && side) { // side view: the beard along the jaw from the ear to under the nose, round the chin
    const bk = L.beardK ?? 1, J = (v) => v < -0.8 ? -0.8 + (v + 0.8) * (0.5 + 0.5 * bk) : v; // a short beard keeps close to the jaw
    const b = new Path2D(); b.moveTo(-R * 0.18, R * 0.08); b.quadraticCurveTo(R * 0.15, -R * 0.12, R * 0.42, -R * 0.26 + ly); b.lineTo(R * 0.97, -R * 0.3 + ly);
    b.quadraticCurveTo(R * 1.08, -R * 0.75, R * 0.82, R * J(-1.0)); b.quadraticCurveTo(R * 0.62, R * J(-1.22), R * 0.3, R * J(-1.16)); b.quadraticCurveTo(R * 0.0, R * J(-1.2), -R * 0.28, R * J(-0.85));
    b.quadraticCurveTo(-R * 0.48, -R * 0.4, -R * 0.18, R * 0.08); b.closePath(); x.fillStyle = L.beard; x.fill(b); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(b); }
  if (m < 0.06) {
    const w = R * (o.mouthW || 0.17); x.beginPath(); x.moveTo(mx - w, my + sm * R * 0.04); x.quadraticCurveTo(mx, my - sm * R * 0.14, mx + w, my + sm * R * 0.04); x.lineWidth = R * 0.05; x.strokeStyle = INK; x.stroke();
  } else {
    const rx = R * (0.12 + 0.1 * m + (o.shout ? 0.06 : 0)) * (1 - 0.42 * rd), ry = R * (0.05 + 0.3 * m) * (1 + 0.2 * rd), cy = my - ry * 0.35;
    const grin = !o.shout && sm > 0.3; // a happy open mouth: a "D" with the corners up, not a round "o" (that reads as surprise)
    const mp = new Path2D(); if (o.shout) { mp.moveTo(mx - rx, cy + ry * 0.7); mp.quadraticCurveTo(mx, cy + ry * 0.95, mx + rx, cy + ry * 0.7); mp.quadraticCurveTo(mx + rx * 1.1, cy - ry, mx, cy - ry); mp.quadraticCurveTo(mx - rx * 1.1, cy - ry, mx - rx, cy + ry * 0.7); }
    else if (grin) { mp.moveTo(mx - rx * 1.35, cy + ry * 0.75); mp.quadraticCurveTo(mx, cy + ry * 0.4, mx + rx * 1.35, cy + ry * 0.75);
      mp.quadraticCurveTo(mx + rx * 1.2, cy - ry * 1.2, mx, cy - ry * 1.1); mp.quadraticCurveTo(mx - rx * 1.2, cy - ry * 1.2, mx - rx * 1.35, cy + ry * 0.75); }
    else mp.ellipse(mx, cy, rx, ry, 0, 0, TAU);
    x.fillStyle = '#4a1612'; x.fill(mp); x.save(); x.clip(mp);
    x.fillStyle = '#e8706a'; x.beginPath(); x.ellipse(mx + rx * 0.1, cy - ry * 0.95, rx * 0.75, ry * 0.55, 0, 0, TAU); x.fill();
    if (o.shout || o.teeth || grin) { x.fillStyle = '#fff'; x.fillRect(mx - rx * (grin ? 1.4 : 1), cy + ry * (grin ? 0.35 : 0.62), rx * (grin ? 2.8 : 2), ry * 0.4); }
    x.restore(); x.lineWidth = R * 0.04; x.strokeStyle = INK; x.stroke(mp);
  }
  if (L.beard && !side) { x.fillStyle = L.beard; x.lineWidth = 0.01; x.strokeStyle = INK;
    for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(mx, my + R * 0.06); x.quadraticCurveTo(mx + sg * R * 0.22, my + R * 0.2, mx + sg * R * 0.42, my - R * 0.02); x.quadraticCurveTo(mx + sg * R * 0.25, my + R * 0.05, mx, my + R * 0.06); x.fill(); x.stroke(); } }
}

function hair(x, L, o, R, lx, side) {
  x.lineWidth = 0.011; x.strokeStyle = INK;
  const hatOn = o.hatOff ? null : (o.hat || L.hat);
  if (L.hair) { // a full ginger mop: covers the whole top and back of the head, a ragged fringe over the brow
    const p = new Path2D(), fy = R * 0.38, f = side ? 0.45 : 0;
    if (side) { p.moveTo(R * 0.78, R * 0.5); curls(p, R, 0.5, Math.PI * 1.2 - 0.1, 10); p.lineTo(-R * 0.75, -R * 0.35);
      p.lineTo(-R * 0.5, -R * 0.05); p.lineTo(-R * 0.4, R * 0.12); p.lineTo(-R * 0.1, R * 0.2); p.lineTo(0.0, R * 0.42); p.lineTo(R * 0.25, R * 0.36); p.lineTo(R * 0.4, R * 0.55); p.closePath(); }
    else { const a0 = Math.PI * 1.04, a1 = -0.04; p.moveTo(Math.cos(a0) * R * 1.07, Math.sin(-a0) * R * 0 - R * 0.05); p.lineTo(-R * 1.07, R * 0.1);
      curls(p, R, Math.PI - 0.1, 0.1, 9); p.lineTo(R * 1.07, -R * 0.05); p.lineTo(R * 0.86, R * 0.2);
      const n = 6; for (let i = 0; i <= n; i++) { const u = 1 - i / n, px = lx * 0.6 + (u - 0.5) * R * 1.7, py = fy + (i % 2 ? -R * 0.12 : R * 0.04) * (i === 0 || i === n ? 0 : 1); p.lineTo(px, py); }
      p.lineTo(-R * 0.86, R * 0.2); p.closePath(); }
    x.fillStyle = L.hair; x.fill(p); x.save(); x.clip(p); x.fillStyle = L.hairDark; x.beginPath(); x.ellipse(R * 0.3, R * 0.2, R * 0.9, R * 0.5, -0.4, 0, Math.PI); x.fill(); x.restore(); x.stroke(p);
    // a few curl lines inside the mop
    x.save(); x.clip(p); x.lineWidth = R * 0.035; x.strokeStyle = L.hairDark;
    for (const [cx, cy] of side ? [[-0.35, 0.55], [0.05, 0.8], [-0.7, 0.2]] : [[-0.5, 0.62], [0.0, 0.85], [0.5, 0.62]]) { x.beginPath(); x.arc(cx * R, cy * R, R * 0.12, 0.3, Math.PI * 1.5); x.stroke(); }
    x.restore(); x.lineWidth = 0.011; x.strokeStyle = INK;
  }
  if (L.twists) { // a tall, full mass of twists on top (rope-like strands with round ends, sticking up and out, a bit
    // messy, highest in the middle), short tapered sides that hug the head, a soft line at the brow
    const rnd = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
    const cx = side ? -R * 0.16 : 0, cy = R * 0.62, rx = R * (side ? 0.88 : 0.96), ry = R * 0.56, lw = 0.011;
    const a0 = side ? 1.1 : Math.PI - 0.32, a1 = side ? Math.PI + 0.05 : 0.32, N = side ? 22 : 28;
    const strands = [];
    for (let i = 0; i < N; i++) { // three rows: back (short, upright), middle, front (longest, leaning out); drawn back to front
      const r = i % 3, u = (i + 0.5) / N, a = a0 + (a1 - a0) * u + (rnd(i) - 0.5) * 0.12, j = rnd(i + 31);
      const k0 = [0.35, 0.55, 0.72][r], sx = cx + Math.cos(a) * rx * k0, sy = cy + Math.sin(a) * ry * k0;
      const len = R * [0.5, 0.48, 0.42][r] * (0.8 + 0.4 * j) * (0.7 + 0.3 * Math.sin(a));
      const dir = a + (Math.PI / 2 - a) * [0.6, 0.45, 0.3][r];
      const ex = sx + Math.cos(dir) * len * 1.25, ey = sy + Math.sin(dir) * len;
      const w = R * 0.08 * (rnd(i + 5) - 0.5), mx = (sx + ex) / 2 - Math.sin(dir) * w, my = (sy + ey) / 2 + Math.cos(dir) * w;
      strands.push({ sx, sy, mx, my, ex, ey, r, wT: R * (r === 2 ? 0.15 : 0.17) });
    }
    const scalp = new Path2D(); // the short hair over the whole scalp: brow line, temples, sides down to the ears, over the top
    if (side) { scalp.moveTo(R * 0.36, R * 0.5); for (let i = 0; i <= 20; i++) { const a = 1.0 + (Math.PI + 0.45 - 1.0) * i / 20; scalp.lineTo(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03); }
      scalp.quadraticCurveTo(-R * 0.5, -R * 0.2, -R * 0.3, R * 0.04); scalp.lineTo(-R * 0.1, R * 0.08); scalp.lineTo(-R * 0.1, -R * 0.1); scalp.lineTo(R * 0.0, -R * 0.1); scalp.lineTo(R * 0.06, R * 0.44); scalp.lineTo(R * 0.3, R * 0.5); scalp.closePath(); }
    else { scalp.moveTo(R * 0.86, R * 0.02); scalp.lineTo(R * 0.79, R * 0.42); scalp.quadraticCurveTo(0, R * 0.52, -R * 0.79, R * 0.42); scalp.lineTo(-R * 0.86, R * 0.02);
      for (let i = 0; i <= 24; i++) { const a = Math.PI - 0.03 - (Math.PI - 0.06) * i / 24; scalp.lineTo(Math.cos(a) * R * 1.03, Math.sin(a) * R * 1.03); } scalp.closePath(); }
    const mass = new Path2D(); mass.ellipse(cx, cy + R * 0.12, rx * 0.92, ry * 0.95, 0, 0, TAU);   // the body of hair the strands grow from
    const pathOf = (t) => { const q = new Path2D(); q.moveTo(t.sx, t.sy); q.quadraticCurveTo(t.mx, t.my, t.ex, t.ey); return q; };
    const row = (r) => { for (const t of strands) if (t.r === r) { const q = pathOf(t); x.lineWidth = t.wT + 2 * lw; x.strokeStyle = INK; x.stroke(q); x.lineWidth = t.wT; x.strokeStyle = L.twists; x.stroke(q); } };
    x.lineCap = 'round';
    row(0);
    x.fillStyle = L.twists; x.lineWidth = lw; x.strokeStyle = INK; x.fill(mass); x.stroke(mass); x.fill(scalp); x.stroke(scalp); x.fill(mass);
    row(1); row(2);
    // the twist: two small slanted ticks on each strand, and a soft shine across the top
    x.lineWidth = R * 0.022; x.strokeStyle = 'rgba(110,84,64,0.85)';
    for (const t of strands) for (const v of [0.5, 0.78]) { const px = (1 - v) * (1 - v) * t.sx + 2 * v * (1 - v) * t.mx + v * v * t.ex, py = (1 - v) * (1 - v) * t.sy + 2 * v * (1 - v) * t.my + v * v * t.ey;
      const dx = t.ex - t.sx, dy = t.ey - t.sy, n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, h = t.wT * 0.3;
      x.beginPath(); x.moveTo(px - uy * h - ux * h * 0.5, py + ux * h - uy * h * 0.5); x.lineTo(px + uy * h + ux * h * 0.5, py - ux * h + uy * h * 0.5); x.stroke(); }
    x.lineCap = 'butt'; x.lineWidth = lw; x.strokeStyle = INK;
  }
  if (L.quiff) { // short hair over the whole scalp, the front swept up and back in a soft wave, short sides to the ears
    const p = new Path2D(), hx = lx * 0.4;
    if (side) { p.moveTo(R * 0.6, R * 0.72); p.quadraticCurveTo(R * 0.86, R * 1.04, R * 0.56, R * 1.33); p.quadraticCurveTo(R * 0.05, R * 1.44, -R * 0.48, R * 1.08);
      p.quadraticCurveTo(-R * 1.06, R * 0.66, -R * 1.02, R * 0.08); p.quadraticCurveTo(-R * 0.96, -R * 0.22, -R * 0.7, -R * 0.26); p.lineTo(-R * 0.45, -R * 0.02);
      p.quadraticCurveTo(-R * 0.3, R * 0.24, -R * 0.12, R * 0.16); p.lineTo(-R * 0.02, R * 0.5); p.quadraticCurveTo(R * 0.3, R * 0.68, R * 0.6, R * 0.72); p.closePath(); }
    else { p.moveTo(-R * 0.985, R * 0.18); p.quadraticCurveTo(-R * 1.06, R * 0.82, -R * 0.62, R * 1.1); p.quadraticCurveTo(-R * 0.35, R * 1.5, R * 0.1, R * 1.46);
      p.quadraticCurveTo(R * 0.62, R * 1.5, R * 0.8, R * 1.0); p.quadraticCurveTo(R * 1.05, R * 0.66, R * 0.985, R * 0.18); p.lineTo(R * 0.88, R * 0.5);
      p.quadraticCurveTo(R * 0.66, R * 0.8, hx + R * 0.26, R * 0.8); p.quadraticCurveTo(hx + R * 0.02, R * 0.7, hx - R * 0.24, R * 0.82); p.quadraticCurveTo(-R * 0.7, R * 0.8, -R * 0.88, R * 0.5); p.closePath(); }
    x.fillStyle = L.quiff; x.fill(p); x.save(); x.clip(p); x.lineCap = 'round'; x.strokeStyle = L.quiffDark; x.lineWidth = R * 0.045;
    for (const [a, b, c, d, e, f] of side ? [[0.5, 0.85, 0.55, 1.15, 0.15, 1.32], [0.2, 0.72, 0.15, 1.05, -0.35, 1.12], [-0.3, 0.55, -0.55, 0.75, -0.85, 0.55]]
      : [[-0.28, 0.84, -0.22, 1.12, 0.08, 1.36], [0.24, 0.82, 0.38, 1.08, 0.6, 1.2], [-0.68, 0.72, -0.72, 0.98, -0.5, 1.2]]) {
      x.beginPath(); x.moveTo(a * R, b * R); x.quadraticCurveTo(c * R, d * R, e * R, f * R); x.stroke(); }
    x.restore(); x.lineCap = 'butt'; x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p);
  }
  if (hatOn === 'bandana') {
    const p = new Path2D(); p.arc(0, 0, R * 1.04, Math.PI * 0.94, Math.PI * 0.06, true); p.quadraticCurveTo(0, R * 0.22, -R * 1.03, R * 0.18); p.closePath();
    x.fillStyle = L.hatColor; x.fill(p); x.save(); x.clip(p); x.fillStyle = '#fff4e8';
    for (const [dx, dy] of [[-0.6, 0.45], [-0.2, 0.75], [0.25, 0.5], [0.6, 0.72], [0.05, 0.95], [-0.5, 0.9], [0.75, 0.36]]) { x.beginPath(); x.arc(dx * R, dy * R, R * 0.07, 0, TAU); x.fill(); }
    x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(-R, R * 0.18, 2 * R, R * 0.12); x.restore(); x.stroke(p);
    // the knot and its tails at the side
    const kx = R * 0.98, ky = R * 0.3; x.fillStyle = L.hatColor;
    for (const [a, l] of [[-0.6, 0.42], [-1.1, 0.36]]) { x.beginPath(); x.moveTo(kx, ky); x.quadraticCurveTo(kx + R * 0.25, ky + Math.cos(a) * R * 0.1, kx + Math.sin(-a) * R * l, ky - Math.cos(a) * R * l); x.lineTo(kx + Math.sin(-a) * R * l - R * 0.1, ky - Math.cos(a) * R * l + R * 0.04); x.closePath(); x.fill(); x.stroke(); }
    x.beginPath(); x.ellipse(kx, ky, R * 0.12, R * 0.1, 0, 0, TAU); x.fill(); x.stroke();
  }
  if (L.puff) { // the curls over the top of the head down to a soft hairline (no bare scalp)
    const p = new Path2D(); p.moveTo(-R * 1.0, R * 0.05); curls(p, R, Math.PI + 0.05, -0.05, 10); p.lineTo(R * 1.0, R * 0.05);
    p.quadraticCurveTo(R * 0.75, R * 0.55, lx * 0.4 + R * 0.12, R * 0.56); p.quadraticCurveTo(lx * 0.4, R * 0.5, lx * 0.4 - R * 0.12, R * 0.58); p.quadraticCurveTo(-R * 0.75, R * 0.55, -R * 1.0, R * 0.05); p.closePath();
    x.fillStyle = L.puff; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p);
    x.save(); x.clip(p); x.strokeStyle = L.puffDark; x.lineWidth = R * 0.04; for (const [a, b] of [[-0.55, 0.78], [0.1, 0.92], [0.6, 0.72]]) { x.beginPath(); x.arc(a * R, b * R, R * 0.12, 0.4, Math.PI * 1.6); x.stroke(); } x.restore(); }
  if (L.sideHair && hatOn !== 'tricorne' && !side) { // bare head: his own hair over the whole top of the head
    const p = new Path2D(), a0 = Math.PI - 0.3, a1 = 0.3; p.moveTo(Math.cos(a0) * R * 1.0, Math.sin(a0) * R * 1.0); curls(p, R, a0, a1, 9, 1.03, 1.11);
    p.quadraticCurveTo(R * 0.8, R * 0.62, lx * 0.4 + R * 0.14, R * 0.64); p.quadraticCurveTo(lx * 0.4, R * 0.55, lx * 0.4 - R * 0.14, R * 0.64); p.quadraticCurveTo(-R * 0.8, R * 0.62, Math.cos(a0) * R * 1.0, Math.sin(a0) * R * 1.0); p.closePath();
    x.fillStyle = L.sideHair; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p); }
  if (L.sideHair && side) { // side view: hair over the top and back of the head down to the nape (the hat, if any, sits over it)
    const p = new Path2D(), a0 = 1.05, a1 = Math.PI + 0.8, P0 = [Math.cos(a0) * R, Math.sin(a0) * R]; p.moveTo(...P0); curls(p, R, a0, a1, 9, 1.03, 1.11);
    p.quadraticCurveTo(-R * 0.5, -R * 0.3, -R * 0.32, R * 0.08); p.quadraticCurveTo(-R * 0.05, R * 0.42, ...P0); p.closePath();
    x.fillStyle = L.sideHair; x.fill(p); x.lineWidth = 0.011; x.strokeStyle = INK; x.stroke(p); }
  if (L.sideHair && !side) { x.fillStyle = L.sideHair; for (const sg of [-1, 1]) { x.beginPath(); x.ellipse(sg * R * 0.9, R * 0.22, R * 0.17, R * 0.32, sg * 0.25, 0, TAU); x.fill(); x.stroke(); } }
  if (hatOn === 'tricorne') { // (hatScale: someone else's, too big; hatDrop 0..1 slides it down over the eyes)
    const sc = o.hatScale || 1, dr = o.hatDrop || 0; x.save(); x.translate(o.hatX || 0, R * 0.45 * (1 - sc) - dr * R * 0.68); x.rotate(o.hatTilt || 0); x.scale(sc, sc);
    tricorne(x, R, o.hatColor || L.hatColor || '#1c1816', undefined, o.plume); x.restore(); x.lineWidth = 0.011; x.strokeStyle = INK;
  }
  if (hatOn === 'fur') { // a round fur hat with ear flaps
    x.fillStyle = L.hatColor; for (const sg of [-1, 1]) { x.beginPath(); x.ellipse(sg * R * 0.92, R * 0.05, R * 0.2, R * 0.36, sg * 0.15, 0, TAU); x.fill(); x.stroke(); }
    const p = new Path2D(); p.moveTo(-R * 1.08, R * 0.3); curls(p, R, Math.PI * 0.95, Math.PI * 0.05, 11, 1.08, 1.2); p.lineTo(R * 1.08, R * 0.3); p.quadraticCurveTo(0, R * 0.42, -R * 1.08, R * 0.3); p.closePath();
    x.fill(p); x.stroke(p); x.save(); x.clip(p); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = R * 0.03; for (let i = 0; i < 9; i++) { const a = 0.3 + i * 0.32; x.beginPath(); x.moveTo(Math.cos(a) * R * 0.6, R * 0.4 + Math.sin(a) * R * 0.4); x.lineTo(Math.cos(a) * R * 0.95, R * 0.45 + Math.sin(a) * R * 0.6); x.stroke(); } x.restore(); x.strokeStyle = INK; x.lineWidth = 0.011;
  }
  if (hatOn === 'shako' || hatOn === 'tophat') { // a tall hat: the hussar's red shako with a plume, a gentleman's top hat
    const tall = hatOn === 'shako' ? 0.95 : 1.05, w0 = R * 0.78, w1 = R * (hatOn === 'shako' ? 0.9 : 0.74);
    if (hatOn === 'tophat') { x.beginPath(); x.ellipse(0, R * 0.55, R * 1.15, R * 0.14, 0, 0, TAU); x.fillStyle = L.hatColor; x.fill(); x.stroke(); }
    x.beginPath(); x.moveTo(-w0, R * 0.5); x.lineTo(-w1, R * (0.5 + tall)); x.lineTo(w1, R * (0.5 + tall)); x.lineTo(w0, R * 0.5); x.closePath(); x.fillStyle = L.hatColor; x.fill(); x.stroke();
    if (hatOn === 'shako') { x.fillStyle = '#f0d050'; x.fillRect(-w0, R * 0.5, 2 * w0, R * 0.1); x.beginPath(); x.ellipse(R * 0.1, R * (0.62 + tall), R * 0.12, R * 0.32, 0.1, 0, TAU); x.fillStyle = '#f4f0e6'; x.fill(); x.stroke();
      x.beginPath(); x.ellipse(0, R * 0.5, R * 0.95, R * 0.1, 0, 0, Math.PI); x.fillStyle = '#1c1816'; x.fill(); }
    else { x.fillStyle = '#6a2a2a'; x.fillRect(-w0 * 0.98, R * 0.62, 2 * w0 * 0.98, R * 0.12); }
  }
  if (hatOn === 'bonnet') { // a bonnet: a deep brim round the face, tied under the chin
    const p = new Path2D(); p.arc(0, R * 0.1, R * 1.12, Math.PI * 1.08, Math.PI * -0.08); p.quadraticCurveTo(0, R * 0.6, -R * 1.12 * Math.cos(Math.PI * 0.08), -R * 1.12 * Math.sin(Math.PI * 0.08) + R * 0.1); p.closePath();
    x.fillStyle = L.hatColor; x.fill(p); x.stroke(p); x.beginPath(); x.moveTo(-R * 0.9, -R * 0.3); x.quadraticCurveTo(0, -R * 1.25, R * 0.9, -R * 0.3); x.lineWidth = R * 0.05; x.strokeStyle = '#c8302a'; x.stroke(); x.lineWidth = 0.011; x.strokeStyle = INK;
  }
  if (L.stache && !side) { x.fillStyle = L.stache; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(lx, -R * 0.3); x.quadraticCurveTo(lx + sg * R * 0.3, -R * 0.2, lx + sg * R * 0.45, -R * 0.42); x.quadraticCurveTo(lx + sg * R * 0.25, -R * 0.38, lx, -R * 0.36); x.fill(); x.stroke(); } }
  if (hatOn === 'beanie') {
    const p = new Path2D(); p.arc(0, 0, R * 1.04, Math.PI * 0.95, Math.PI * 0.05, true); p.lineTo(R * 1.04, R * 0.28); p.lineTo(-R * 1.04, R * 0.28); p.closePath();
    x.fillStyle = L.hatColor; x.fill(p); x.stroke(p); x.beginPath(); x.rect(-R * 1.06, R * 0.18, R * 2.12, R * 0.2); x.fillStyle = '#e8e2d8'; x.fill(); x.stroke();
  }
}

// the masked villain's head: a green hood (its mantle over the shoulders) round a steel mask with a heavy brow,
// slit eyes that glint, a nose ridge, rivets, and a grilled mouth slot that opens when he talks (o.mouth)
function maskHead(x, L, o, R, lx, ly, side) {
  const DARK = '#15110e', m = Math.min(1, Math.max(0, o.mouth || 0)), lid = o.lid || 0;
  x.lineJoin = x.lineCap = 'round'; x.lineWidth = 0.012; x.strokeStyle = INK;
  const mantle = new Path2D();
  if (side) { mantle.moveTo(-R * 1.05, R * 0.2); mantle.quadraticCurveTo(-R * 1.3, -R * 0.6, -R * 1.25, -R * 1.15); mantle.quadraticCurveTo(-R * 0.3, -R * 1.35, R * 0.55, -R * 1.2); mantle.quadraticCurveTo(R * 0.9, -R * 0.6, R * 0.8, R * 0.2); mantle.closePath(); }
  else { mantle.moveTo(-R * 1.12, R * 0.1); mantle.quadraticCurveTo(-R * 1.24, -R * 0.55, -R * 1.34, -R * 1.02); mantle.quadraticCurveTo(-R * 0.7, -R * 1.24, 0, -R * 1.32);
    mantle.quadraticCurveTo(R * 0.7, -R * 1.24, R * 1.34, -R * 1.02); mantle.quadraticCurveTo(R * 1.24, -R * 0.55, R * 1.12, R * 0.1); mantle.closePath(); }
  x.fillStyle = L.hood; x.fill(mantle); x.save(); x.clip(mantle); x.strokeStyle = L.hoodDark; x.lineWidth = R * 0.05;
  for (const s of side ? [-1] : [-1, 1]) for (const k of [0.45, 0.85]) { x.beginPath(); x.moveTo(s * R * k, -R * 0.75); x.quadraticCurveTo(s * R * (k + 0.1), -R * 1.0, s * R * (k + 0.05), -R * 1.3); x.stroke(); }
  x.restore(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(mantle);
  const hood = new Path2D(); hood.ellipse(side ? -R * 0.08 : 0, R * 0.08, R * 1.13, R * 1.15, 0, 0, TAU);
  x.fillStyle = L.hood; x.fill(hood); x.save(); x.clip(hood);
  const g = x.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)'); x.fillStyle = g; x.fillRect(-1.3 * R, -1.3 * R, 2.6 * R, 2.6 * R);
  x.strokeStyle = L.hoodDark; x.lineWidth = R * 0.05; x.beginPath(); x.moveTo(-R * 0.2, R * 1.2); x.quadraticCurveTo(-R * 0.05, R * 1.0, R * 0.05, R * 0.95); x.stroke(); x.restore();
  x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(hood);
  const cx = side ? R * 0.5 : lx * 0.55, cy = ly;
  const open = new Path2D(); if (side) open.ellipse(R * 0.46, -R * 0.02 + cy, R * 0.58, R * 0.98, 0, 0, TAU); else open.ellipse(cx * 0.6, -R * 0.03 + cy, R * 0.88, R * 1.0, 0, 0, TAU);
  x.fillStyle = L.hoodDark; x.fill(open); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fill(open); x.stroke(open);
  // the steel mask
  const mk = new Path2D(); const hw = side ? R * 0.5 : R * 0.72;
  if (side) { mk.moveTo(R * 0.1, R * 0.62 + cy); mk.quadraticCurveTo(R * 0.6, R * 0.78 + cy, R * 0.98, R * 0.5 + cy); mk.lineTo(R * 1.04, -R * 0.15 + cy); mk.quadraticCurveTo(R * 1.0, -R * 0.75 + cy, R * 0.72, -R * 0.96 + cy); mk.lineTo(R * 0.18, -R * 0.9 + cy); mk.closePath(); }
  else { mk.moveTo(cx - hw, R * 0.55 + cy); mk.quadraticCurveTo(cx, R * 0.8 + cy, cx + hw, R * 0.55 + cy); mk.lineTo(cx + hw * 1.03, -R * 0.2 + cy); mk.quadraticCurveTo(cx + hw * 0.92, -R * 0.76 + cy, cx + R * 0.3, -R * 0.96 + cy);
    mk.lineTo(cx - R * 0.3, -R * 0.96 + cy); mk.quadraticCurveTo(cx - hw * 0.92, -R * 0.76 + cy, cx - hw * 1.03, -R * 0.2 + cy); mk.closePath(); }
  x.fillStyle = L.mask; x.fill(mk); x.save(); x.clip(mk);
  const sg = x.createLinearGradient(cx - R * 0.8, R * 0.6, cx + R * 0.8, -R * 0.8); sg.addColorStop(0, 'rgba(255,255,255,0.35)'); sg.addColorStop(0.45, 'rgba(255,255,255,0.0)'); sg.addColorStop(1, 'rgba(20,30,50,0.35)');
  x.fillStyle = sg; x.fillRect(cx - R * 1.2, -R * 1.2 + cy, R * 2.4, R * 2.4);
  x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.ellipse(cx - R * 0.42, R * 0.4 + cy, R * 0.08, R * 0.22, 0.5, 0, TAU); x.fill(); x.restore();
  x.lineWidth = 0.013; x.strokeStyle = INK; x.stroke(mk);
  const eyes = side ? [[R * 0.78, 1]] : [[cx - R * 0.34, -1], [cx + R * 0.34, 1]];
  for (const [ex, s] of eyes) { // the brow plate slopes down to the nose (always cross), the eye slit under it
    const inn = side ? -1 : -s, a = side ? R * 0.22 : R * 0.29, b = side ? R * 0.2 : R * 0.28;
    const bp = new Path2D(); bp.moveTo(ex + inn * a, R * 0.24 + cy); bp.lineTo(ex - inn * b, R * 0.46 + cy); bp.lineTo(ex - inn * b, R * 0.57 + cy); bp.lineTo(ex + inn * a, R * 0.36 + cy); bp.closePath();
    x.fillStyle = L.maskDark; x.fill(bp); x.lineWidth = 0.009; x.stroke(bp);
    const sl = new Path2D(); sl.moveTo(ex + inn * a * 0.85, R * 0.16 + cy); sl.lineTo(ex - inn * b * 0.95, R * 0.36 + cy); sl.lineTo(ex - inn * b * 0.85, R * 0.24 + cy); sl.lineTo(ex + inn * a * 0.7, R * 0.07 + cy); sl.closePath();
    x.fillStyle = DARK; x.fill(sl); x.stroke(sl);
    if (o.glow) { // glowing green eyes behind the slits (the thumbnail)
      x.save(); x.clip(sl); x.shadowColor = 'rgba(110,255,80,1)'; x.shadowBlur = 30 * o.glow; x.fillStyle = '#7dff52'; x.fill(sl);
      x.shadowBlur = 0; x.fillStyle = '#eaffd8'; x.beginPath(); x.ellipse(ex, R * 0.2 + cy, R * 0.09, R * 0.035, -inn * 0.5, 0, TAU); x.fill(); x.restore();
      x.save(); x.shadowColor = 'rgba(110,255,80,0.9)'; x.shadowBlur = 45 * o.glow; x.strokeStyle = 'rgba(140,255,100,0.9)'; x.lineWidth = 0.008; x.stroke(sl); x.restore();
    } else if (lid < 0.9) { const gx = ex + (o.eyeX || 0) * R * 0.04 + (side ? R * 0.02 : 0), gy = R * 0.2 + cy;
      x.save(); x.clip(sl); x.beginPath(); x.ellipse(gx, gy, R * 0.085, R * 0.06 * (1 - lid), 0, 0, TAU); x.fillStyle = '#f4f0e4'; x.fill();
      x.beginPath(); x.arc(gx + (side ? R * 0.03 : lx * 0.12), gy - R * 0.005, R * 0.04, 0, TAU); x.fillStyle = INK; x.fill(); x.restore(); }
  }
  x.lineWidth = 0.009; x.strokeStyle = INK;
  if (!side) { x.beginPath(); x.moveTo(cx, R * 0.26 + cy); x.lineTo(cx - R * 0.1, -R * 0.3 + cy); x.lineTo(cx + R * 0.1, -R * 0.3 + cy); x.closePath(); x.fillStyle = 'rgba(30,40,60,0.18)'; x.fill(); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * R * 0.6, R * 0.12 + cy); x.quadraticCurveTo(cx + s * R * 0.55, -R * 0.5 + cy, cx + s * R * 0.32, -R * 0.9 + cy); x.stroke(); } }
  else { x.beginPath(); x.moveTo(R * 0.98, R * 0.1 + cy); x.lineTo(R * 1.12, -R * 0.28 + cy); x.lineTo(R * 1.0, -R * 0.3 + cy); x.stroke(); }
  // the mouth slot, steel bars across it; it opens a little as he speaks
  const mw = side ? R * 0.18 : R * 0.25, mxc = side ? R * 0.86 : cx, myc = -R * 0.6 + cy, mh = R * (0.045 + 0.13 * m);
  x.beginPath(); x.rect(mxc - mw, myc - mh / 2, 2 * mw, mh); x.fillStyle = DARK; x.fill(); x.lineWidth = 0.01; x.stroke();
  x.strokeStyle = L.mask; x.lineWidth = R * 0.03; for (let i = -2; i <= 2; i++) { if (side && Math.abs(i) > 1) continue; x.beginPath(); x.moveTo(mxc + i * mw * 0.4, myc - mh / 2); x.lineTo(mxc + i * mw * 0.4, myc + mh / 2); x.stroke(); }
  x.fillStyle = L.maskDark; for (const [px, py] of side ? [[0.3, 0.3], [0.35, -0.45], [0.55, -0.85]] : [[-0.64, 0.05], [0.64, 0.05], [-0.56, -0.55], [0.56, -0.55], [-0.22, -0.86], [0.22, -0.86]]) {
    x.beginPath(); x.arc((side ? 0 : cx) + px * R, py * R + cy, R * 0.032, 0, TAU); x.fill(); }
}
function cape(x, L, o, S, side, t) { // hangs from the shoulders to just above the deck, swaying a little
  const hx = S.hip[0], top = S.hip[1] + (L.neck - L.hip) - 0.03, lo = 0.08, sw = 0.022 * Math.sin(t * 1.3), n = 6;
  const p = new Path2D(); let a, b;
  if (side) { a = hx - 0.52; b = hx + 0.06; p.moveTo(hx + 0.04, top); p.quadraticCurveTo(hx - 0.22, top - 0.25, a + sw, lo); }
  else { const w0 = L.shoulder + 0.04, w1 = L.shoulder + 0.36; a = hx - w1; b = hx + w1; p.moveTo(hx - w0, top); p.quadraticCurveTo(hx - w1 * 0.92, top * 0.55, a + sw, lo); }
  for (let i = 1; i <= n; i++) { const x0 = a + (b - a) * (i - 0.5) / n + sw, x1 = a + (b - a) * i / n + sw * (1 - i / n); p.quadraticCurveTo(x0, lo - 0.05, x1, lo + (i === n ? 0 : 0.012)); }
  if (side) p.quadraticCurveTo(hx + 0.1, top - 0.4, hx + 0.08, top); else { const w0 = L.shoulder + 0.04, w1 = L.shoulder + 0.36; p.quadraticCurveTo(hx + w1 * 0.92, top * 0.55, hx + w0, top); }
  p.closePath();
  const g = x.createLinearGradient(a, 0, b, 0); if (side) { g.addColorStop(0, L.cape); g.addColorStop(1, L.capeIn); } else { g.addColorStop(0, L.cape); g.addColorStop(0.3, L.capeIn); g.addColorStop(0.7, L.capeIn); g.addColorStop(1, L.cape); }
  x.fillStyle = g; x.fill(p); x.save(); x.clip(p); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 0.014;
  for (const u of side ? [0.3, 0.6] : [0.12, 0.25, 0.75, 0.88]) { const fx = a + (b - a) * u; x.beginPath(); x.moveTo(fx * 0.6 + hx * 0.4, top - 0.1); x.quadraticCurveTo(fx, top * 0.5, fx + sw, lo + 0.02); x.stroke(); }
  x.restore(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke(p);
}
function curls(p, R, a0, a1, n, r0 = 1.07, r1 = 1.24) { // a bumpy (curly) edge along the head from angle a0 to a1
  for (let i = 1; i <= n; i++) { const am = a0 + (a1 - a0) * (i - 0.5) / n, ae = a0 + (a1 - a0) * i / n;
    p.quadraticCurveTo(Math.cos(am) * R * r1, Math.sin(am) * R * r1, Math.cos(ae) * R * r0, Math.sin(ae) * R * r0); }
}
function drop(x, [px, py], s) {
  x.beginPath(); x.moveTo(px, py + s * 1.6); x.quadraticCurveTo(px + s * 1.05, py + s * 0.1, px, py - s * 0.9); x.quadraticCurveTo(px - s * 1.05, py + s * 0.1, px, py + s * 1.6);
  x.fillStyle = '#8fd8ff'; x.fill(); x.lineWidth = s * 0.25; x.strokeStyle = '#1d4a70'; x.stroke();
  x.beginPath(); x.arc(px - s * 0.3, py, s * 0.25, 0, TAU); x.fillStyle = '#fff'; x.fill();
}
function bucket(x, h, t) { // a wooden pail hanging from the hand by its handle
  const top = h[1] - 0.075, bot = top - 0.21, sw = Math.sin(t * 2.0) * 0.01;
  x.save(); x.translate(h[0], 0); x.rotate(sw);
  const p = new Path2D(); p.moveTo(-0.14, top); p.lineTo(0.14, top); p.lineTo(0.11, bot); p.lineTo(-0.11, bot); p.closePath();
  x.fillStyle = '#c0864a'; x.fill(p); x.fillStyle = '#5c4430'; x.fillRect(-0.15, top - 0.06, 0.3, 0.025); x.fillRect(-0.13, bot + 0.04, 0.26, 0.025);
  x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(p);
  x.beginPath(); x.ellipse(0, top, 0.14, 0.03, 0, 0, TAU); x.fillStyle = '#4aa8d8'; x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-0.14, top); x.quadraticCurveTo(-0.12, h[1] - 0.01, 0, h[1]); x.quadraticCurveTo(0.12, h[1] - 0.01, 0.14, top); x.lineWidth = 0.008; x.stroke();
  x.restore();
}
function iceSaw(x, h) { // a long ice saw, both hands on the cross handle, the blade down through the ice
  x.beginPath(); x.rect(h[0] - 0.045, -0.4, 0.09, h[1] + 0.35); x.fillStyle = '#c4cad0'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke();
  x.beginPath(); for (let y = -0.4; y < h[1] - 0.1; y += 0.05) { x.lineTo(h[0] + 0.045, y); x.lineTo(h[0] + 0.07, y + 0.025); } x.lineTo(h[0] + 0.045, h[1] - 0.08); x.fillStyle = '#9aa2aa'; x.fill(); x.stroke();
  x.beginPath(); x.rect(h[0] - 0.17, h[1] - 0.03, 0.34, 0.06); x.fillStyle = '#9a6a3a'; x.fill(); x.stroke();
}
function stick(x, h, tip) { // a long testing pole, through the fist down to the tip
  const dx = tip[0] - h[0], dy = tip[1] - h[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  x.beginPath(); x.moveTo(h[0] - ux * 0.35, h[1] - uy * 0.35); x.lineTo(tip[0], tip[1]); x.lineWidth = 0.04; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.026; x.strokeStyle = '#a8784a'; x.stroke();
}
function oar(x, h, tip) { // an oar: the shaft through the fist, the flat blade at the far end
  const dx = tip[0] - h[0], dy = tip[1] - h[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  x.beginPath(); x.moveTo(h[0] - ux * 0.3, h[1] - uy * 0.3); x.lineTo(tip[0] - ux * 0.25, tip[1] - uy * 0.25); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.034; x.strokeStyle = '#c09060'; x.stroke();
  x.save(); x.translate(tip[0] - ux * 0.12, tip[1] - uy * 0.12); x.rotate(Math.atan2(uy, ux)); x.beginPath(); x.ellipse(0, 0, 0.22, 0.075, 0, 0, Math.PI * 2); x.fillStyle = '#c09060'; x.fill(); x.lineWidth = 0.014; x.strokeStyle = INK; x.stroke(); x.restore();
}
function crank(x, h, c) { // a crank: the wheel at c, the arm out to the handle in the fist, the shaft up to the drill
  const r = Math.hypot(h[0] - c[0], h[1] - c[1]);
  x.beginPath(); x.rect(c[0] - 0.035, c[1], 0.07, 3); x.fillStyle = '#6a747e'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.arc(c[0], c[1], r + 0.04, 0, Math.PI * 2); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.03; x.strokeStyle = '#8a6a2a'; x.stroke();
  x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(h[0], h[1]); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.03; x.strokeStyle = '#9aa4ae'; x.stroke();
  x.beginPath(); x.arc(c[0], c[1], 0.05, 0, Math.PI * 2); x.fillStyle = '#c9a043'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
}
function lever(x, h, c) { // a big release lever from its base plate at c up through the fist, a red knob on top
  const dx = h[0] - c[0], dy = h[1] - c[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, e = [h[0] + ux * 0.12, h[1] + uy * 0.12];
  x.beginPath(); x.rect(c[0] - 0.14, c[1] - 0.06, 0.28, 0.08); x.fillStyle = '#4a545e'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
  x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(e[0], e[1]); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.032; x.strokeStyle = '#8a949e'; x.stroke();
  x.beginPath(); x.arc(e[0], e[1], 0.05, 0, Math.PI * 2); x.fillStyle = '#c0392b'; x.fill(); x.lineWidth = 0.012; x.strokeStyle = INK; x.stroke();
}
function mop(x, h, tip, t = 0) { // a deck mop: the long handle through the fist, the grey rope head at the far end
  stick(x, h, tip); const dx = tip[0] - h[0], dy = tip[1] - h[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.16, cs = Math.cos(a), sn = Math.sin(a), vx = ux * cs - uy * sn, vy = ux * sn + uy * cs, w = 0.02 * Math.sin(t * 7 + i);
    x.beginPath(); x.moveTo(tip[0], tip[1]); x.quadraticCurveTo(tip[0] + vx * 0.12 - vy * w, tip[1] + vy * 0.12 + vx * w, tip[0] + vx * 0.24, tip[1] + vy * 0.24 - 0.03); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.032; x.strokeStyle = '#d8d2c4'; x.stroke(); }
}
function axe(x, h, a) { // an axe: the handle on past the fist, the head at the end
  const [dx, dy] = [Math.sin(a), -Math.cos(a)], e = [h[0] + dx * 0.5, h[1] + dy * 0.5];
  x.beginPath(); x.moveTo(h[0] - dx * 0.12, h[1] - dy * 0.12); x.lineTo(...e); x.lineWidth = 0.04; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.026; x.strokeStyle = '#a8784a'; x.stroke();
  x.save(); x.translate(...e); x.rotate(Math.atan2(dy, dx)); x.beginPath(); x.moveTo(-0.06, 0.02); x.lineTo(0.03, 0.03); x.lineTo(0.05, 0.15); x.quadraticCurveTo(-0.04, 0.12, -0.08, 0.06); x.closePath();
  x.fillStyle = '#b8c0c8'; x.fill(); x.lineWidth = 0.01; x.strokeStyle = INK; x.stroke(); x.restore();
}
function coil(x, h) { // a coil of rope hung over the hand
  for (const [r, c] of [[0.16, '#b89860'], [0.13, '#d8b878']]) { x.beginPath(); x.ellipse(h[0], h[1] - 0.12, r, r * 1.15, 0, 0, TAU); x.lineWidth = 0.05; x.strokeStyle = INK; x.stroke(); x.lineWidth = 0.034; x.strokeStyle = c; x.stroke(); }
}
function brick(x, h) { // the holystone: a red brick under both hands
  const bx = h[0], y0 = 0.0, w = 0.22, hh = 0.075;
  x.beginPath(); x.rect(bx - w / 2, y0, w, hh); x.fillStyle = '#c8553a'; x.fill(); x.fillStyle = '#e07a5a'; x.fillRect(bx - w / 2, y0 + hh * 0.7, w, hh * 0.3);
  x.lineWidth = 0.01; x.strokeStyle = INK; x.strokeRect(bx - w / 2, y0, w, hh);
}
function foam(x, f, t) { // soap bubbles about the brick
  for (let i = 0; i < 9; i++) { const u = (t * 0.7 + i * 0.37) % 1, px = f[0] + Math.sin(i * 2.1) * 0.22 + (i % 3 - 1) * 0.04, py = 0.02 + u * 0.12 + (i % 2) * 0.02, r = 0.018 + (i % 3) * 0.01;
    x.globalAlpha = 1 - u * 0.6; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = '#f4fbff'; x.fill(); x.lineWidth = 0.004; x.strokeStyle = '#7ab8d8'; x.stroke(); }
  x.globalAlpha = 1;
}
