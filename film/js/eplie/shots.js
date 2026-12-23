// "One Lie": In this town, every time you lie, somebody forgets you.
// On screen the whole time: two crossed fingers behind his back in every lie, and the hospital band on HIS wrist: he is the one the doctor came out for.
import { T, WT, DURATION as DUR } from './timing.js';
import { kit, cm, fly, hand, shake, hit, lin, sm, act, idle, sit, huddle, kneel, crouch, walk, hop, lie, V, MEMORY, clamp, lerp, smooth, ease, easeOut, easeIn, noise1, handW, headW } from './../town/kit.js';
import { buildHome, buildBedroom, face2d, cyl, paper, makeFrame, makeSnow } from './../town/rooms.js';
import { buildClass, buildHospital } from './../town/places.js';
import { makeShade } from './../epshadow/kids.js';
import { M, toon, canvasTex } from './../epgranny/toon3d.js';
import { mt } from './../epshadow/world.js';
import { mulberry32 } from '../util.js';
import * as THREE from 'three';

const PI = Math.PI, K = kit({ T, WT, DURATION: DUR, hot: ['LIE', 'FORGETS', 'DOG', 'NAME', 'LOVED', 'AWAY', 'YEAR', 'NOBODY', 'FIVE', 'OKAY', 'LAST', 'FINE', 'WHO', 'EMPTY', 'MISS', 'HALF', 'WHY'] }), { S, E, Wd, shot, bg, use } = K, C = K.C;
export const NEAR = { home: 0.03, bed: 0.03, cls: 0.03, hosp: 0.03 }, MSAA = 4;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// ---- the family photograph: four people; he can fall out of it -----------------------------------------------------------------------------------
const SKIN = '#c98a62', HAIR = '#2b1b18', FW = 0.86, FH = 0.74, CW = 860, CH = 740;
const others = (c, w, h, a = '#bfe3f4', b = '#8fd08a') => { c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; c.fillRect(0, h * 0.74, w, h * 0.26); c.fillStyle = '#fff'; for (const [x, y] of [[0.16, 0.13], [0.86, 0.1]]) { c.beginPath(); c.ellipse(w * x, h * y, 74, 27, 0, 0, 7); c.fill(); } face2d(c, w * 0.31, h * 0.34, 92, { hair: HAIR, skin: '#b87a52', top: '#8a5ab8', long: 1 }); face2d(c, w * 0.67, h * 0.3, 96, { hair: HAIR, skin: SKIN, top: '#4a78a8' }); face2d(c, w * 0.33, h * 0.7, 78, { hair: HAIR, skin: SKIN, top: '#ff7a6a', tails: 1 }); };
const him = (c, w, h) => { face2d(c, w * 0.64, h * 0.64, 88, { hair: HAIR, skin: SKIN, top: '#3fae8a' }); };
const gap = (c, w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); him(x, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); c.drawImage(k, 0, 0); };
function makePhoto() { // fall(u): seconds since he began to come off
  const g = new THREE.Group(); g.add(makeFrame((c, w, h) => { others(c, w, h); gap(c, w, h); }, FW, FH, 0xb87a48)); const inn = g.children[0].children[1]; inn.material.map = canvasTex(CW, CH, (c, w, h) => { others(c, w, h); gap(c, w, h); });
  const m = toon(0xffffff, { map: canvasTex(CW, CH, him), transparent: true, side: THREE.DoubleSide }), nx = 9, ny = 8, P = [], r = mulberry32(5); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const cx = (i + 0.5) / nx, cy = (j + 0.5) / ny; if (cx < 0.44 || cx > 0.86 || cy > 0.52 + 0.13) continue; const q = new THREE.PlaneGeometry(FW / nx, FH / ny), uv = q.attributes.uv; for (let v = 0; v < 4; v++) uv.setXY(v, (i + uv.getX(v)) / nx, (j + uv.getY(v)) / ny); const o = new THREE.Mesh(q, m); g.add(o); P.push({ o, x: (cx - 0.5) * FW, y: (cy - 0.5) * FH, a: (1 - cy) * 0.3 + r() * 0.22, s: r() * 2 - 1, q: r() * 2 - 1 }); }
  return { root: g, fall(u) { for (const p of P) { const k = Math.max(0, u - p.a); p.o.position.set(p.x + p.s * 0.22 * k, p.y - 2.4 * k * k + 0.22 * k, 0.022 + 0.002 + 0.5 * k); p.o.rotation.set(p.q * 5 * k, p.s * 6 * k, p.s * 3 * k); p.o.visible = k < 0.9; } } };
}
function makeCookie() { // two halves with a broken edge; each half's flat side looks to -x / +x
  const J = [[0, 0.075], [0.006, 0.05], [-0.005, 0.028], [0.007, 0.004], [-0.006, -0.022], [0.005, -0.048], [0, -0.075]], half = (s) => { const sh = new THREE.Shape(); sh.moveTo(J[0][0], J[0][1]); if (s > 0) sh.absarc(0, 0, 0.075, PI / 2, -PI / 2, true); else sh.absarc(0, 0, 0.075, PI / 2, PI * 1.5, false); for (let i = J.length - 1; i >= 0; i--) sh.lineTo(J[i][0], J[i][1]); const e = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 20 }); e.translate(0, 0, -0.007); const g = new THREE.Group(); M(e, mt(0xd9964a), { parent: g, ink: 0.8 }); for (const [x, y] of [[0.028, 0.03], [0.045, -0.015], [0.02, -0.036], [0.05, 0.02]]) for (const z of [-0.013, 0.013]) M(new THREE.SphereGeometry(0.0095, 10, 8), mt(0x4a2a1c), { parent: g, pos: [s * x, y, z], ink: 0 }); return { root: g }; }; return [half(-1), half(1)];
}
const NOB = (c, w, h) => { others(c, w, h, '#ffe0b0', '#f2b56a'); gap(c, w, h); };
export async function buildWorld() {
  const home = buildHome({ wall: '#cfe6d8', pat: '#b5d8c4', wain: 0xf2c89a, door: 0x3f8f8a, door2: 0x55a5a0, cab: 0xe8a04a, cab2: 0xf2b566, cur: 0xf2c230, t2: '#f2b58a', deco: ({ R, B }) => {
    const pic = (z, y, w, h, fn, col, r = 0) => { const q = makeFrame(fn, w, h, col); q.position.set(z, y, 0.016); q.rotation.z = r; R.add(q); q.children[1].material.map = canvasTex(CW, Math.round(CW * h / w), fn); }; void pic;
    M(new THREE.PlaneGeometry(0.4, 0.5), toon(0xffffff, { map: paper('#ffe9b8', 'flower', '#f2a65a') }), { parent: B, pos: [-0.42, 1.4, 0.014], ink: 0.8, shadow: false });
  } }); home.hang.visible = false;
  const bed = buildBedroom({ wall: '#f4c6d4', pat: '#ffe6ee', cur: 0x8a6ad0, quilt: ['#ff9ac0', '#fff3dc', '#ffd23a', '#a8dcf0', '#c8a8f0', '#fff3dc'], deco: ({ g }) => { // his bed, across the room: a bare mattress, a folded blanket
    const b = mt(0xc98a54); M(box(0.08, 0.95, 1.05), b, { parent: g, pos: [-1.55, 0.475, 1.35] }); M(box(0.08, 0.62, 1.05), b, { parent: g, pos: [0.45, 0.31, 1.35] }); M(box(1.95, 0.2, 0.98), b, { parent: g, pos: [-0.55, 0.26, 1.35] }); M(box(1.9, 0.18, 0.92), toon(0xffffff, { map: paper('#eef0f6', 'stripe', '#c4cce0') }), { parent: g, pos: [-0.55, 0.44, 1.35] }); M(box(0.42, 0.1, 0.62), mt(0x3fae8a), { parent: g, pos: [0.12, 0.585, 1.35] }); M(box(0.4, 0.05, 0.6), mt(0x5ac8a4), { parent: g, pos: [0.12, 0.66, 1.35], ink: 0.7 });
  } });
  const cls = buildClass(), hosp = buildHospital(), w = K.world({ home, bed, cls, hosp });
  K.people({ boy: 'liar', sis: 'sis', sis2: 'sis2', teacher: 'teacher', pal: 'pal', kida: 'kida', kidb: 'kidb', doc: 'doctor', dad: 'dadlie', mum: 'mumlie' });
  const band = new THREE.Group(); M(new THREE.CylinderGeometry(0.0475, 0.0475, 0.03, 26, 1, true), toon(0xffffff, { side: THREE.DoubleSide }), { parent: band, ink: 0.7 }); M(new THREE.CylinderGeometry(0.0485, 0.0485, 0.009, 26, 1, true), mt(0x4a90e0), { parent: band, ink: 0 }); band.position.y = 0.03; C.boy.arms[1].hand.add(band); K.band = band;
  const [ca, cb] = makeCookie(), photo = makePhoto(), clip = new THREE.Group(); M(box(0.24, 0.32, 0.012), mt(0x8a5a3a), { parent: clip }); M(box(0.2, 0.26, 0.004), mt(0xffffff), { parent: clip, pos: [0, -0.01, 0.009], ink: 0 }); M(box(0.08, 0.03, 0.02), mt(0xb8c4d6), { parent: clip, pos: [0, 0.15, 0.01], ink: 0.7 });
  const paperS = new THREE.Group(); { const s = new THREE.Shape(); s.moveTo(-0.1, -0.13); s.lineTo(0.1, -0.13); s.lineTo(0.1, 0.03); s.quadraticCurveTo(0.075, 0.075, 0.045, 0.045); s.quadraticCurveTo(0.03, 0.1, -0.012, 0.062); s.quadraticCurveTo(-0.05, 0.11, -0.1, 0.09); s.closePath(); M(new THREE.ShapeGeometry(s, 10), toon(0xffffff, { side: THREE.DoubleSide }), { parent: paperS, ink: 0.7 }); for (let i = 0; i < 4; i++) for (const z of [-0.002, 0.002]) M(box(0.14, 0.006, 0.001), mt(0x7a9ad8), { parent: paperS, pos: [0, -0.1 + i * 0.03, z], ink: 0 }); }
  const mess = new THREE.Group(); { M(new THREE.CircleGeometry(0.42, 30).rotateX(-PI / 2), toon(0x9fd0f0, { transparent: true, opacity: 0.7 }), { parent: mess, pos: [0.05, 0.007, 0], scale: [1.2, 1, 0.8], ink: 0, shadow: false }); const r = mulberry32(3); for (let i = 0; i < 9; i++) { const a = i * 0.72, d = 0.12 + 0.2 * r(), q = M(new THREE.SphereGeometry(0.12, 10, 8, 0, 1.1, 0.8, 0.8), toon(i % 2 ? 0x4a90e0 : 0xffffff, { side: THREE.DoubleSide }), { parent: mess, pos: [d * Math.cos(a), 0.01 + 0.02 * r(), d * Math.sin(a) * 0.7], ink: 0.7 }); q.rotation.set(r() * 3, r() * 6, r() * 3); } for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.3; cyl(mess, [0.1 * i - 0.1, 0.02, 0], [0.1 * i - 0.1 + 0.3 * Math.cos(a), 0.03, 0.3 * Math.sin(a)], 0.008, mt(0x4aa05a), { ink: 0.5 }); M(new THREE.SphereGeometry(0.05, 14, 10), mt([0xff6a8a, 0xffd23a, 0xff9a4a, 0xff6a8a][i]), { parent: mess, pos: [0.1 * i - 0.1 + 0.3 * Math.cos(a), 0.05, 0.3 * Math.sin(a)], scale: [1, 0.7, 1], ink: 0.7 }); } }
  const wallPics = new THREE.Group(); { const put = (fn, wd, ht, z, y, col, rz) => { const q = makeFrame((c) => c, wd, ht, col); q.children[1].material = toon(0xffffff, { map: canvasTex(CW, Math.round(CW * ht / wd), fn) }); q.position.set(3.975, y, z); q.rotation.set(0, -PI / 2, 0); q.rotateZ(rz || 0); wallPics.add(q); }; put(NOB, 0.8, 0.69, -1.05, 1.62, 0x3f8f8a, 0.01);
    put((c, w, h) => { c.fillStyle = '#cfe8ff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe0a0'; c.fillRect(0, h * 0.7, w, h * 0.3); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.8, h * 0.18, 70, 0, 7); c.fill(); face2d(c, w * 0.3, h * 0.42, 150, { hair: HAIR, skin: SKIN, top: '#ffd23a', tails: 1 }); const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); face2d(x, w * 0.71, h * 0.36, 165, { hair: HAIR, skin: SKIN, top: '#3fae8a' }); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); c.drawImage(k, 0, 0); }, 0.58, 0.58, -0.1, 1.55, 0xb87a48, -0.012);
    put((c, w, h) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); c.lineWidth = 15; c.lineCap = 'round'; const P = (x, y, k, q, girl) => { c.strokeStyle = q; c.beginPath(); c.arc(x, y, 58 * k, 0, 7); c.moveTo(x, y + 58 * k); c.lineTo(x, y + 190 * k); c.moveTo(x - 78 * k, y + 130 * k); c.lineTo(x + 78 * k, y + 130 * k); c.moveTo(x - 45 * k, y + 280 * k); c.lineTo(x, y + 190 * k); c.lineTo(x + 45 * k, y + 280 * k); c.moveTo(x + 24 * k, y + 14); c.arc(x, y + 8, 25 * k, 0.2, 2.9); if (girl) { c.moveTo(x - 60 * k, y - 20); c.lineTo(x - 100 * k, y + 25); c.moveTo(x + 60 * k, y - 20); c.lineTo(x + 100 * k, y + 25); } c.stroke(); }; P(140, 210, 1.15, '#8a5ab8'); P(330, 190, 1.25, '#4a78a8'); P(505, 330, 0.85, '#ff5a5a', 1); c.setLineDash([26, 26]); c.lineWidth = 11; P(700, 280, 1.0, '#c9c4d2'); c.setLineDash([]); c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(90, 70, 46, 0, 7); c.fill(); }, 0.72, 0.5, 0.86, 1.55, 0xe2574a, 0.02); }
  K.cast({ ca, cb, photo, clip: { root: clip }, paperS: { root: paperS }, mess: { root: mess }, pics: { root: wallPics }, snow: makeSnow(200) }); { const s = makeShade('liar'); s.root.name = 'shade'; K.cast({ shade: s }); } return w;
}
// ---- light -------------------------------------------------------------------------------------------------------------------------------------------
const day = (w, c = V(0, 0, 0), r = 4, o) => { w.cls.L.room('day', 'day', 0, o); w.cls.L.sunAt(-1.0, 44, c, r); }, ward = (w, c = V(-0.8, 0, -1), r = 3.4, o) => { C.boy.head.visible = true; w.hosp.L.room('white', 'white', 0, o); w.hosp.L.sunAt(0.95, 52, c, r); };
const talk = (id, t, base = 'soft') => { const W = WT[id]; for (let i = 0; i < W.length; i++) if (t >= W[i][1] && t < W[i][2]) return ['o', 'soft', 'smile', 'o'][(i + Math.floor((t - W[i][1]) / 0.13)) % 4]; return base; };
const back = (P, at, ry, y, z = -0.2, x = 0.03) => ({ [1]: V(at[0] + Math.sin(ry) * z + Math.cos(ry) * x, y, at[2] + Math.cos(ry) * z - Math.sin(ry) * x) }); // his right hand behind his back
const pet = (set, t, at, ry, o) => K.LIFE.dog(set, t, at, ry, o), kids = (t, ...L) => L.forEach(([P, x, z, o]) => act(P, t, { at: [x, 0, z], ry: PI, ...sit(P, t, 0.41), ...o }, { mouth: 'smile', ...(o?.face || {}) }));
const CR = { cross: { 1: 1 } }, WR = -1.2;

// ---- 1. the rule: a broken vase, two crossed fingers, a photograph --------------------------------------------------------------------------------------
shot(0, 'home', 'crossed fingers', (w, t, k, cam, u) => {
  use('home', [C.boy, C.mum, C.mess, C.pics]); K.band.visible = false; w.home.L.room('day'); w.home.L.sunAt(-0.9, 46, V(0, 0, 0.6), 3); K.put(C.mess, [-0.55, 0, 0.05], 0.4); const at = [0.1, 0, 0.7], ry = PI + 0.25;
  act(C.boy, t, { at, ry, world: back(C.boy, at, ry, 0.63, -0.19, -0.05), hand: { [-1]: [-0.24, 0.78, 0.22] }, curl: { [-1]: 0.1 }, wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.5, -0.5] }, ...CR, head: [-0.06, 0.1, 0.06 * Math.sin(t * 7)] }, { mouth: 'grin', brow: 0.6, look: [-0.4, 0.5] });
  act(C.mum, t, { at: [-0.35, 0, -1.05], ry: 0.25, hand: { 1: [0.24, 0.98, 0.06], [-1]: [-0.24, 0.98, 0.06] }, elbow: { 1: [1, 0, -0.3], [-1]: [-1, 0, -0.3] }, curl: { 1: 0.9, [-1]: 0.9 }, head: [0.22, -0.05, 0.08], lean: 0.1 }, { mouth: 'soft', brow: -0.2, look: [0.15, -0.5], browUp: 0.7 });
  fly(cam, k, { at: [0.42, 0.6, 1.5], at2: [0.95, 1.15, 1.9], tg: [0.2, 0.545, 0.85], tg2: [-0.05, 0.92, 0.2], fov: [40, 44], e: sm(0.18, 1) }); hand(cam, t); return { ...K.focus(cam, V(0.12, 0.62, 0.88), 0.5 * (1 - smooth(0.3, 0.7, k))) };
});
const OFF = Wd('a1', 4) + 0.22;
shot(OFF - 0.16, 'home', 'he falls out of the picture', (w, t, k, cam, u) => {
  use('home', [C.photo]); w.home.L.room('day'); w.home.L.sunAt(-1.0, 50, V(3.5, 1.4, 0.3), 1.6); K.put(C.photo, [3.97, 1.55, 0.3], [0, -PI / 2, 0]); const f = Math.max(0, t - OFF); C.photo.root.rotateZ(0.05 * Math.exp(-f * 4) * Math.sin(f * 24)); C.photo.fall(f);
  fly(cam, k, { at: [2.72, 1.5, 0.3], at2: [3.02, 1.5, 0.34], tg: [3.97, 1.53, 0.31], tg2: [3.97, 1.5, 0.37], fov: 44, e: lin }); hand(cam, t); shake(cam, t, 0.5 * hit(t, OFF, 0.25)); return { vignette: 0.36 };
});

// ---- 2. small lies -----------------------------------------------------------------------------------------------------------------------------------
const BT = [-0.95, 0, -1.05];
shot(S('a2') - 0.1, 'cls', 'the dog ate my homework', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.teacher, C.paperS, C.kida, C.kidb]); K.band.visible = false; day(w, V(-1, 0, -1.4), 3); const ry = PI + 0.12, q = smooth(0.5, 0.9, u);
  act(C.boy, t, { at: BT, ry, world: back(C.boy, BT, ry, 0.64, -0.2, -0.05), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.5, -0.5] }, ...CR, hand: { [-1]: [-0.2, 0.98, 0.26] }, curl: { [-1]: 0.7 }, head: [-0.12, 0.05, 0.05 * Math.sin(t * 6)] }, { mouth: talk('a2', t, 'grin'), look: [0.3, 0.4], brow: 0.5 }); K.hold(C.paperS, C.boy, -1, [0, -0.05, 0.0], [PI, 0, 0]); K.put(C.paperS, C.paperS.root.position.toArray(), [0, 1.2, 0.08 * Math.sin(t * 8)]); C.paperS.root.position.y += 0.12;
  act(C.teacher, t, { at: [-1.05, 0, -2.45], ry: 0.02, lean: 0.24, hand: { [-1]: [-0.24, 0.9, 0.36], 1: [0.24, 0.9, 0.36] }, curl: { [-1]: 0.1, 1: 0.1 }, head: [0.12, 0, 0.1 * q] }, { mouth: 'soft', browUp: 0.7, brow: 0.2, look: [0.05, -0.4] }); kids(t, [C.kida, 0.55, 0.78], [C.kidb, 1.15, 0.78]);
  pet('cls', t, [-3.92, 0.62, -1.62], PI / 2 + 0.35, { wag: 1, look: [0, 0.34 * Math.sin(u * 9) * smooth(1.0, 1.2, u)] });
  cm(cam, k, { tg: [-1.0, 1.0, -1.5], tg2: [-1.05, 1.05, -1.55], yaw: [1.02, 1.3], pitch: [6, 5], dist: [3.3, 3.0], fov: 46 }); hand(cam, t); return {};
});
shot(S('a3') - 0.1, 'cls', 'she asked my name', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.teacher, C.clip]); day(w, V(-1, 0, -1.4), 3); const q = smooth(0.5, 0.9, u);
  act(C.boy, t, { at: BT, ry: PI, hand: { [-1]: [-0.17, 0.72, 0.12], 1: [0.17, 0.72, 0.12] }, head: [-0.14, 0, 0] }, { mouth: 'smile' });
  act(C.teacher, t, { at: [-1.05, 0, -2.45], ry: 0.03, lean: 0.3, hand: { [-1]: [-0.12, 1.08, 0.36], 1: [0.14, lerp(1.12, 1.3, q), 0.34] }, curl: { [-1]: 0.8, 1: 0.6 }, head: [lerp(0.35, 0.08, q), 0.03, 0.24 * q] }, { mouth: t > Wd('a3', 3) ? talk('a3', t, 'smile') : 'soft', browUp: 0.9 * q, look: [0.03, lerp(-0.8, -0.35, q)] }); K.hold(C.clip, C.teacher, -1, [0.08, -0.02, 0.05]); C.clip.root.rotation.set(-0.95, 0, 0);
  fly(cam, k, { at: [-0.2, 1.28, -0.25], at2: [-0.42, 1.3, -0.62], tg: [-0.98, 1.34, -2.2], fov: [44, 38] }); hand(cam, t); return { ...K.focus(cam, C.teacher, 0.4) };
});
shot(Wd('a3', 4) - 0.02, 'cls', 'my name', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.kida, C.kidb, C.pal]); day(w, V(-0.9, 0.4, -0.6), 2.4); const q = smooth(0.22, 0.5, u);
  act(C.boy, t, { at: BT, ry: PI, hand: { [-1]: [-0.17, 0.7, 0.12], 1: [lerp(0.17, 0.05, q), lerp(0.7, 0.92, q), lerp(0.12, 0.2, q)] }, curl: { 1: 0.6 }, head: [-0.1, 0, -0.12 * q] }, { mouth: q > 0.4 ? 'o' : 'smile', big: 1 + 0.12 * q, brow: -0.7 * q, look: [0.02, 0.3] }); kids(t, [C.kida, 0.55, 0.78, { head: [0, 0.3, 0], face: { mouth: 'o', look: [-0.4, 0] } }], [C.kidb, 1.15, 0.78, { head: [0, 0.35, 0.05], face: { mouth: 'soft', look: [-0.4, 0] } }], [C.pal, -1.85, 0.78, { head: [0.1, -0.2, 0] }]);
  cm(cam, k, { tg: [-0.95, 1.08, -1.05], yaw: [PI - 0.22, PI - 0.1], pitch: [2, 0], dist: [1.7, 1.25], fov: 42, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.5) };
});
const seat = (cam, t, k, x = -1.3) => { cm(cam, k, { tg: [x, 0.98, 0.62], yaw: [PI - 0.3, PI - 0.18], pitch: [6, 4], dist: [2.75, 2.45], fov: 46, e: lin }); hand(cam, t); };
shot(S('a4') - 0.12, 'cls', 'I loved his haircut', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.pal, C.kidb]); day(w, V(-1.4, 0.4, 0.4), 2.6); const q = smooth(0.85, 1.05, u), n = Math.sin(u * 8);
  act(C.pal, t, { at: [-1.85, 0, 0.78], ry: PI, ...sit(C.pal, t, 0.41), twist: -0.25, head: [-0.05 + 0.03 * n, -0.55, 0.08 * n], hand: { [-1]: [-0.27, 1.02 + 0.03 * n, 0.12], 1: [0.12, 0.72, 0.28] }, curl: { [-1]: 0.15 } }, { mouth: 'grin', shut: 'happy', open: u > 1.2 ? 0 : 1, look: [-0.4, 0] });
  act(C.boy, t, { at: [-1.25, 0, 0.78], ry: PI, ...sit(C.boy, t, 0.41), twist: 0.3, head: [0, 0.5, -0.05], hand: { 1: [0.17, 0.92 + 0.05 * q, 0.26] }, curl: { 1: 0.1 }, world: { [-1]: V(-0.9, lerp(0.7, 0.92, q), 0.86) }, elbow: { [-1]: [-0.6, -1, -0.2] }, wrist: { [-1]: [0.2, 0, 0] }, ...(q > 0.3 ? { cross: { [-1]: 1 } } : {}) }, { mouth: u < 0.7 ? talk('a4', t, 'soft') : 'grin', brow: 0.5, look: [0.35, 0.35] }); kids(t, [C.kidb, -1.25, 2.18]); seat(cam, t, k); return {};
});
shot(S('a5') - 0.1, 'cls', 'he gave my seat away', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.pal, C.kida, C.kidb]); day(w, V(-1.4, 0.4, 0.6), 2.8); const n = Math.sin(u * 13), q = smooth(0.15, 0.6, u);
  act(C.pal, t, { at: [-1.85, 0, 0.78], ry: PI, ...sit(C.pal, t, 0.41), twist: -0.2, head: [-0.08 + 0.05 * n, -0.55, 0.05], hand: { [-1]: [-0.2, 0.74, 0.27], 1: [0.12, 0.74, 0.3] } }, { mouth: 'grin', open: 0, shut: 'happy' });
  act(C.kida, t, { at: [-1.25, 0, 0.78], ry: PI, ...sit(C.kida, t, 0.41), twist: 0.2, head: [-0.08 - 0.05 * n, 0.55, -0.05], hand: { [-1]: [-0.12, 0.74, 0.3], 1: [0.2, 0.74, 0.27] } }, { mouth: 'grin', open: 0, shut: 'happy' });
  act(C.boy, t, { at: [-0.66, 0, lerp(1.35, 1.0, q)], ry: PI + 0.4, ...(q < 1 && q > 0 ? walk(C.boy, 0.33 * q, 0.35) : {}), head: [0.12, 0.15, 0.06], hand: { 1: [0.13, 0.88, 0.08], [-1]: [-0.13, 0.86, 0.08] }, curl: { 1: 0.9, [-1]: 0.9 } }, { mouth: 'sad', brow: -0.9, wet: 0.7, look: [0.35, -0.4] }); kids(t, [C.kidb, -1.25, 2.18, { head: [0, 0, 0] }]); seat(cam, t, k * 0.6, -1.12); return { sat: 0.98 };
});

// ---- 3. one honest year on the window sill -------------------------------------------------------------------------------------------------------------
const SX = [0.28, 0.92], SZ = 2.9, SY = 0.955, sill = (P, i, t, o = {}) => ({ at: [SX[i], 0, SZ], ry: PI, ...sit(P, t, SY), ...o });
shot(S('b1') - 0.15, 'home', 'one whole year', (w, t, k, cam, u) => {
  use('home', [C.boy, C.sis, C.ca, C.cb]); K.band.visible = false; const Y = Wd('b1', 4) - 0.35, y = clamp((t - Y) / (S('b2') - 0.1 - Y)) * 3.0, L = w.home.L; if (y < 1) L.room('day', 'evening', smooth(0.3, 1, y)); else if (y < 2) L.room('evening', 'snow', smooth(1.2, 1.7, y)); else L.room('snow', 'day', smooth(2.3, 2.7, y)); L.sunAt(0.35 + 0.25 * y, 40 - 6 * y, V(0.6, 0.4, 2.2), 2.4);
  const br = smooth(0.4, 0.52, u), gv = smooth(0.62, 0.95, u), y0 = SY + 0.42; const mid = V(SX[0], y0, SZ - 0.3), gx = lerp(0, 0.34, gv);
  act(C.sis, t, sill(C.sis, 0, t, { head: [0.16 - 0.1 * gv, -0.55 * gv, 0.05 * Math.sin(t * 3)], world: { 1: V(mid.x - 0.045 - 0.04 * br, mid.y, mid.z), [-1]: V(mid.x + 0.045 + 0.04 * br + gx, mid.y + 0.02 * gv, mid.z + 0.03 * gv) }, curl: { 1: 0.7, [-1]: 0.7 } }), { mouth: gv > 0.5 ? 'grin' : 'smile', look: [-0.4 * gv, -0.5 * (1 - gv)], shut: 'happy', open: u > 1.5 && u < 1.9 ? 0 : 1 });
  act(C.boy, t, sill(C.boy, 1, t, { head: [0.1, 0.5, 0.06 * Math.sin(t * 2.6)], world: { 1: V(lerp(0.82, SX[0] + 0.45, smooth(0.6, 0.9, u)), lerp(1.12, y0 + 0.02, smooth(0.6, 0.9, u)), SZ - 0.28) }, curl: { 1: 0.7 }, hand: { [-1]: [-0.24, SY + 0.07, 0.05] } }), { mouth: 'smile', look: [0.4, -0.3], shut: 'happy', open: u > 1.65 && u < 2.05 ? 0 : 1 });
  K.put(C.ca, [mid.x - 0.008 - 0.04 * br, mid.y - 0.03, mid.z - 0.035], [0, 0, 0.35 * br]); K.put(C.cb, [mid.x + 0.008 + 0.04 * br + gx, mid.y - 0.03 + 0.02 * gv, mid.z - 0.035 + 0.03 * gv], [0, 0, -0.35 * br]);
  if (y > 0.35 && y < 1.6) K.LIFE.leaves('home', t * 1.5, [0.6, 0.4, 4.3], { w: 3.4, d: 1.4, h: 2.8, gain: 1 }); else if (y <= 0.35) K.LIFE.petals('home', t, [0.6, 0.4, 4.3], { w: 3.4, d: 1.4, h: 2.8, gain: 0.6 }); if (y >= 1.3 && y < 2.6) { K.also('home', C.snow); C.snow.fall(t * 1.6, [0.6, 0, 4.4], 3.6, 2.0, 3.2); }
  cm(cam, k, { tg: [0.6, 1.36, 2.85], yaw: [PI - 0.14, PI + 0.1], pitch: [3, 5], dist: [2.6, 2.95], fov: 42, e: lin }); hand(cam, t); return {};
});

// ---- 4. the hospital ---------------------------------------------------------------------------------------------------------------------------------------
const BX = -1.32, bench = (P, z, t, o = {}) => ({ at: [BX, 0, z], ry: PI / 2, ...sit(P, t, 0.455), ...o });
const waitB = (t, o = {}, f = {}) => act(C.boy, t, bench(C.boy, -0.6, t, { hand: { 1: [0.13, 0.62, 0.3], [-1]: [-0.13, 0.6, 0.28] }, curl: { 1: 0.5, [-1]: 0.5 }, ...o }), { mouth: 'soft', brow: -0.6, ...f });
shot(S('b2') - 0.12, 'hosp', 'the doctor came out', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis, C.mum, C.dad, C.doc, C.clip]); K.band.visible = true; ward(w); w.hosp.swing(1.25 * smooth(0.25, 0.55, u) * (1 - 0.8 * smooth(0.9, 1.5, u)) + 0.08 * Math.sin(u * 9) * smooth(1.3, 1.5, u) * Math.exp(-u)); const z = -7.6 + 1.75 * u, q = smooth(0.35, 0.6, u);
  waitB(t, { head: [0.1 - 0.1 * q, 1.1 * q, 0] }, { look: [0.4 * q, 0] }); act(C.sis, t, bench(C.sis, -0.1, t, { head: [0, 1.15 * q, 0.05], hand: { 1: [0.1, 0.66, 0.2] } }), { mouth: 'o', look: [0.4 * q, 0.1] }); act(C.mum, t, { at: [-0.95, 0, -2.0], ry: lerp(0.6, PI - 0.1, q), hand: { 1: [0.08, 1.22, 0.24], [-1]: [-0.08, 1.2, 0.24] }, curl: { 1: 0.8, [-1]: 0.8 } }, { mouth: 'sad', brow: -0.8 }); act(C.dad, t, { at: [0.95, 0, -1.7], ry: lerp(-1.2, PI + 0.35, q), head: [0, 0, 0], hand: { 1: [0.2, 1.12, 0.22], [-1]: [-0.14, 1.06, 0.26] }, curl: { 1: 0.4, [-1]: 0.6 } }, { mouth: 'soft' });
  act(C.doc, t, { at: [0.25, 0, z], ry: 0.02, ...walk(C.doc, 1.75 * u, 0.62), hand: { 1: [0.13, 1.12, 0.26] }, curl: { 1: 0.8 }, head: [0.16, 0, 0] }, { mouth: 'sad', brow: -0.7, look: [0, -0.4] }); K.hold(C.clip, C.doc, 1, [-0.09, 0.02, 0.03]); C.clip.root.rotation.set(-0.5, 0, 0);
  fly(cam, k, { at: [0.3, 1.08, 1.75], at2: [0.12, 1.16, 0.75], tg: [-0.45, 0.98, -2.2], tg2: [-0.12, 1.1, -4.0], fov: [56, 48], e: lin }); hand(cam, t); return { ...K.focus(cam, V(-0.6, 1, -2.2), 0.15) };
});
shot(Wd('b2', 5) - 0.12, 'hosp', 'nobody was smiling', (w, t, k, cam, u) => {
  use('hosp', [C.mum, C.dad, C.doc, C.clip]); ward(w, V(-0.4, 0, -2.6), 2.4, { hI: 1.5 }); const q = smooth(0.25, 0.7, u);
  act(C.doc, t, { at: [0.05, 0, -3.55], ry: 0.0, hand: { 1: [0.13, 1.1, 0.24], [-1]: [-0.24, 0.98, 0.1] }, curl: { 1: 0.8 }, head: [0.2 * (1 - q) + 0.05, 0.12 * Math.sin(u * 5) * (1 - q), 0.05], lean: 0.05 }, { mouth: 'sad', brow: -1, look: [0.05, -0.1], open: 0.75 }); K.hold(C.clip, C.doc, 1, [-0.09, 0.02, 0.03]); C.clip.root.rotation.set(-0.3, 0, 0);
  act(C.mum, t, { at: [-0.62, 0, -2.5], ry: PI - 0.15, lean: 0.05 + 0.12 * q, hand: { 1: [0.045, lerp(1.2, 1.46, q), 0.22], [-1]: [-0.045, lerp(1.2, 1.44, q), 0.22] }, curl: { 1: 0.3, [-1]: 0.3 }, head: [0.12 * q, 0, 0], shiver: 0.7 * q }, { mouth: 'cry' }); act(C.dad, t, { at: [0.0 - 0.05, 0, -2.25], ry: PI + 0.22, world: { [-1]: V(-0.42, 1.32, -2.36) }, head: [0.25 * q, 0.2, 0] }, { mouth: 'sad' });
  cm(cam, k, { tg: [-0.1, 1.46, -3.2], tg2: [-0.05, 1.5, -3.3], yaw: [0.42, 0.3], pitch: [2, 0], dist: [2.5, 1.95], fov: 40, e: lin }); hand(cam, t); return { ...K.focus(cam, C.doc, 0.3) };
});
const SI = [-0.86, 0, -0.16], SIR = -2.36; // she stands in front of him, a little to his left
shot(S('b3') - 0.12, 'hosp', 'she held my sleeve', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-1.1, 0.3, -0.4), 1.8); const g = smooth(0.1, 0.4, u); waitB(t, { hand: { 1: [0.14, 0.62, 0.3], [-1]: [-0.13, 0.6, 0.28] }, head: [0.2, -0.3 * smooth(0.5, 0.9, u), 0] }, { look: [-0.2, -0.5], mouth: 'sad' }); const h = handW(C.boy, 1);
  act(C.sis, t, { at: [-0.86, 0, -0.98], ry: -0.95, world: { 1: V(h.x + 0.02, h.y + 0.055 + 0.03 * (1 - g) + 0.012 * Math.sin(t * 6), h.z - 0.03 - 0.12 * (1 - g)) }, curl: { 1: 0.75 }, head: [-0.2, 0.1, 0.05] }, { mouth: 'wobble', brow: -0.9, wet: 1, big: 1.06, look: [-0.1, 0.5] });
  fly(cam, k, { at: [-0.32, 0.86, -0.32], at2: [-0.22, 0.98, -0.18], tg: [-1.0, 0.62, -0.72], tg2: [-1.02, 0.88, -0.86], fov: [36, 44], e: sm(0.35, 0.85) }); hand(cam, t); return { ...K.focus(cam, V(h.x, h.y, h.z), 0.3) };
});
shot(S('b4') - 0.12, 'hosp', 'are you going to be okay', (w, t, k, cam, u) => {
  use('hosp', [C.sis, C.boy]); ward(w, V(-0.9, 0.3, -0.7), 1.6); C.boy.head.visible = false; /* through his eyes */ waitB(t, { head: [0.2, 0.3, 0] }); const h = handW(C.boy, 1);
  act(C.sis, t, { at: [-0.86, 0, -0.98], ry: -0.75, world: { 1: V(h.x + 0.02, h.y + 0.055, h.z - 0.03) }, curl: { 1: 0.75 }, hand: { [-1]: [-0.14, 0.45, 0.12] }, head: [-0.26, 0.02, 0.1 * Math.sin(u * 2.2)] }, { mouth: t > Wd('b4', 2) - 0.05 ? talk('b4', t, 'wobble') : 'wobble', brow: -1, wet: 1, big: 1.14, tear: 0.5 * smooth(0.5, 1.5, u), look: [0, 0.35] });
  fly(cam, k, { at: [-1.36, 1.2, -0.56], at2: [-1.27, 1.1, -0.64], tg: [-0.88, 0.79, -0.96], fov: 50, e: lin }); hand(cam, t); return { ...K.focus(cam, C.sis, 0.5) };
});

// ---- 5. one last lie -------------------------------------------------------------------------------------------------------------------------------------------
const KB = [-0.32, 0, -1.9], KS = [-1.06, 0, -1.9]; // he kneels, she stands before him against the wall
shot(S('c1') - 0.2, 'hosp', 'one last lie', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.mum, C.dad]); ward(w, V(-0.9, 0.4, -1.0), 2.6); const q = smooth(0.75, 1.15, u); act(C.mum, t, { at: [-0.75, 0, -2.55], ry: PI - 0.6, lean: 0.16, hand: { 1: [0.05, 1.46, 0.2], [-1]: [-0.05, 1.44, 0.2] }, head: [0.35, 0, 0], shiver: 1 }, { mouth: 'cry' }); act(C.dad, t, { at: [-0.3, 0, -2.75], ry: -1.0, world: { 1: V(-0.6, 1.35, -2.55) }, head: [0.35, 0, 0] }, { mouth: 'sad', open: 0, shut: 'calm' });
  waitB(t, { twist: 0.08 * (1 - q), head: [0.12 * q, lerp(0.42, -0.3, q), 0.04] }, { mouth: u > 1.0 ? 'smile' : 'wobble', brow: -1 + 0.4 * q, wet: 1, tear: 0.0, look: [lerp(0.35, -0.15, q), -0.3 * q], open: u > 0.62 && u < 0.8 ? 0 : 1 });
  fly(cam, k, { at: [-0.08, 1.18, 0.2], at2: [-0.2, 1.14, 0.0], tg: [-1.2, 1.06, -0.72], tg2: [-1.28, 1.06, -0.6], fov: 42, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.45) };
});
shot(Wd('c1', 5) - 0.1, 'hosp', 'fingers crossed', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7); const q = smooth(0.12, 0.42, u), ry = -PI / 2; act(C.sis, t, { at: KS, ry: PI / 2, head: [-0.02, 0, 0.05], hand: { 1: [0.1, 0.42, 0.14], [-1]: [-0.1, 0.42, 0.14] } }, { mouth: 'wobble', brow: -0.9, wet: 1, big: 1.08 });
  act(C.boy, t, { at: KB, ry, ...kneel(C.boy, 1), hand: { [-1]: [-0.2, 0.42, 0.2] }, world: back(C.boy, KB, ry, lerp(0.35, 0.52, q), -0.2, -0.05 * q), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.4, -0.5] }, ...(q > 0.75 ? CR : { curl: { 1: 0.4 } }), head: [-0.02, 0, 0] }, { mouth: 'smile' });
  fly(cam, k, { at: [0.86, 0.66, -1.1], at2: [0.7, 0.62, -1.18], tg: [-0.4, 0.62, -1.93], fov: 44, e: lin }); hand(cam, t); return { ...K.focus(cam, V(-0.12, 0.52, -1.9), 0.3) };
});
shot(S('c2') - 0.1, 'hosp', "I'm going to be fine", (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7); const n = smooth(1.0, 1.2, u); act(C.sis, t, { at: KS, ry: PI / 2, head: [0.02, 0, 0.04], hand: { 1: [0.1, 0.42, 0.14], [-1]: [-0.12, 0.45, 0.24] } }, { mouth: 'wobble', wet: 1 });
  act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), hand: { [-1]: [-0.17, 0.5, 0.3] }, world: back(C.boy, KB, -PI / 2, 0.52, -0.2, -0.05), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.4, -0.5] }, ...CR, head: [0.03 * Math.sin(u * 6) + 0.05, 0.02, 0.08 * n] }, { mouth: talk('c2', t, 'smile'), brow: -0.4, wet: 1, look: [0, 0], shut: 'happy', open: n > 0.5 && u < 1.6 ? 0 : 1 });
  fly(cam, k, { at: [-1.28, 1.0, -1.2], at2: [-1.12, 0.97, -1.26], tg: [-0.38, 0.86, -1.9], fov: 40, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.5) };
});
const WHO = Wd('c3', 2) + 0.1;
shot(S('c3') - 0.12, 'hosp', 'she smiled', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7, { hI: lerp(1.75, 1.3, smooth(WHO, WHO + 0.8, t)) }); const q = smooth(WHO, WHO + 0.35, t), up = smooth(Wd('c3', 4), Wd('c3', 6), t), tl = smooth(Wd('c3', 10) - 0.1, Wd('c3', 10) + 0.2, t); act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), hand: { [-1]: [-0.15, 0.5, 0.3] }, world: { 1: V(-0.5, 0.42, -2.08) }, head: [0.02, 0, 0] }, { mouth: 'smile' });
  act(C.sis, t, { at: [KS[0] - 0.07 * tl, 0, KS[2]], ry: PI / 2, head: [lerp(0.02, lerp(0.32, -0.04, up), q), 0.02, 0.26 * tl + 0.05 * Math.sin(t * 2) * (1 - q)], hand: { 1: [0.1, lerp(0.45, 0.33, q), lerp(0.2, 0.05, q)], [-1]: [-0.12, lerp(0.45, 0.33, q), lerp(0.24, 0.05, q)] } }, q < 0.5 ? { mouth: 'grin', wet: 0.8, open: u > 0.5 && u < 0.8 ? 0 : 1, shut: 'happy' } : { mouth: t > Wd('c3', 9) ? talk('c3', t, 'soft') : 'soft', pupil: lerp(1, 0.8, up), look: [0, lerp(-0.8, 0.02, up)], browUp: 0.8 * tl, noblink: 1 });
  fly(cam, k, { at: [0.02, 1.02, -1.3], at2: [-0.26, 0.9, -1.5], tg: [-1.05, 0.76, -1.84], fov: [42, 40], e: lin }); hand(cam, t, 0.7); return { sat: lerp(1.06, 0.72, q), vignette: 0.3 + 0.25 * q, ...K.focus(cam, C.sis, 0.5) };
});
shot(E('c3', 0.04), 'hosp', 'nobody knows him', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis, C.mum]); ward(w, V(-0.8, 0.2, -1.2), 3); const x = lerp(-1.0, -0.8, k), z = -2.05 - 1.1 * u; act(C.sis, t, { at: [x, 0, z], ry: PI, ...walk(C.sis, 1.1 * u, 0.34) }, { mouth: 'soft' }); act(C.mum, t, { at: [-0.78, 0, -3.75], ry: 0.0, lean: 0.35, hand: { 1: [0.18, 0.86, 0.38], [-1]: [-0.18, 0.86, 0.38] }, head: [0.1, 0, 0] }, { mouth: 'sad', brow: -0.7, wet: 1, look: [0, -0.5] });
  act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), twist: 0.6, head: [0.05, 0.85, 0], world: { 1: V(-0.62, 0.62, -2.25) }, curl: { 1: 0.1 } }, { mouth: 'cry', brow: -1, wet: 1, tear: 1, big: 1.1 }); cm(cam, k, { tg: [-0.62, 0.82, -2.3], yaw: [0.6, 0.45], pitch: [8, 13], dist: [2.7, 3.4], fov: 44 }); hand(cam, t); return { sat: 0.72, vignette: 0.55 };
});

// ---- 6. she is fine -----------------------------------------------------------------------------------------------------------------------------------------------
shot(S('d1') - 0.12, 'bed', "she doesn't miss me", (w, t, k, cam, u) => {
  use('bed', [C.sis2]); const L = w.bed.L; L.room('dark', 'dark', 0, { hI: 1.15 }); L.sunAt(-0.25, 44, V(-0.5, 0.3, 0), 2.6); L.pt2.position.set(0.62, 0.78, -1.62); L.pt2.intensity = 1.5; w.bed.lay(t, 1); act(C.sis2, t, { ...lie(C.sis2, [-0.98, 0.56, -1.5]), head: [0.12, 0.35, 0], hand: { 1: [0.17, 0.34, 0.02], [-1]: [-0.17, 0.34, 0.02] } }, { mouth: 'smile', open: 0, shut: 'calm' });
  fly(cam, k, { at: [-0.95, 1.4, -0.35], at2: [-0.2, 2.0, 3.3], tg: [-1.38, 0.68, -1.5], tg2: [-0.55, 0.42, 0.3], fov: [40, 44], e: sm(0.2, 1) }); hand(cam, t); return { vignette: 0.45 };
});
shot(S('d2') - 0.1, 'home', 'an empty space', (w, t, k, cam, u) => {
  use('home', [C.pics]); w.home.L.room('day'); w.home.L.sunAt(-1.0, 46, V(3.4, 1.4, 0), 1.9); fly(cam, k, { at: [2.5, 1.5, 0.98], at2: [2.72, 1.55, -0.98], tg: [3.97, 1.52, 0.84], tg2: [3.97, 1.56, -0.98], fov: 44, e: (x) => smooth(0, 1, x) }); hand(cam, t); return { vignette: 0.36 };
});
const CB = Wd('d3', 4), SETD = CB + 0.75, onSill = (w, t, u, o = {}, f = {}) => { const br = smooth(CB, CB + 0.1, t), dn = smooth(CB + 0.35, SETD, t), m = V(SX[0], SY + 0.42, SZ - 0.3), p = V(SX[1] - 0.12, SY + 0.06, SZ - 0.12), h = V(lerp(m.x + 0.045 + 0.04 * br, p.x, dn), lerp(m.y, p.y + 0.02, dn), lerp(m.z, p.z, dn)), bk = smooth(SETD + 0.1, SETD + 0.45, t); act(C.sis, t, sill(C.sis, 0, t, { head: [0.18, -0.5 * dn, 0.05], world: { 1: V(m.x - 0.045 - 0.04 * br, m.y - 0.1 * dn, m.z), ...(bk < 1 ? { [-1]: h.clone().lerp(V(SX[0] + 0.16, SY + 0.12, SZ - 0.2), bk) } : { [-1]: V(SX[0] + 0.16, SY + 0.12, SZ - 0.2) }) }, curl: { 1: 0.7, [-1]: lerp(0.7, 0.2, bk) }, ...o }), { mouth: 'soft', look: [-0.5 * dn, -0.5], ...f }); K.put(C.ca, [m.x - 0.008 - 0.04 * br, m.y - 0.03 - 0.1 * dn, m.z - 0.035], [0, 0, 0.35 * br]); K.put(C.cb, [lerp(m.x + 0.008 + 0.04 * br, p.x, dn), lerp(m.y - 0.03, SY + 0.025, dn), lerp(m.z - 0.035, p.z - 0.02, dn)], [-PI / 2 * dn, 0, -0.35 * br * (1 - dn)]); };
shot(S('d3') - 0.12, 'home', 'she breaks her cookie in half', (w, t, k, cam, u) => {
  use('home', [C.sis, C.ca, C.cb]); w.home.L.room('evening', 'day', 0.4); w.home.L.sunAt(0.3, 34, V(0.6, 0.3, 1.8), 2.4); onSill(w, t, u);
  cm(cam, k, { tg: [0.45, 1.36, 2.85], tg2: [0.62, 1.25, 2.85], yaw: [PI + 0.1, PI - 0.1], pitch: [4, 10], dist: [1.9, 2.3], fov: 42, e: sm(0.2, 1) }); hand(cam, t); return {};
});
const EVE = (w) => { w.home.L.room('evening', 'day', 0.25, { kI: 2.6, hI: 1.05 }); w.home.L.sunAt(0.0, 34, V(0.6, 0.3, 1.6), 2.5); };
shot(S('d4') - 0.14, 'home', "she doesn't know why", (w, t, k, cam, u) => {
  use('home', [C.sis, C.ca, C.cb]); EVE(w); const q = smooth(0.5, 0.9, u); onSill(w, t, u, { head: [0.1, lerp(-0.5, -0.42, q), lerp(0.05, -0.12, q)] }, { mouth: 'soft', browUp: 0.7 * q, brow: -0.6 * q, look: [-0.5, -0.45] });
  cm(cam, k, { tg: [0.47, 1.28, 2.85], yaw: [PI - 0.12, PI - 0.3], pitch: [6, 3], dist: [1.95, 1.7], fov: 42, e: lin }); hand(cam, t); return {};
});
shot(E('d4', 0.1), 'home', 'two shadows', (w, t, k, cam, u) => { // the last hit: from behind her, the low sun lays two shadows on the floor
  use('home', [C.sis, C.ca, C.cb, C.shade]); EVE(w); const a = smooth(0.35, 0.8, u), ln = smooth(0.95, 1.5, u); onSill(w, t, u, { head: [0.1, lerp(-0.42, -0.2, ln), -0.24 * ln], tilt: -0.08 * ln }, { mouth: 'smile' });
  act(C.shade, t, sill(C.shade, 1, t, { head: [0.05, 0.1, 0.26 * ln + 0.03 * Math.sin(t * 2)], tilt: 0.1 * ln, hand: { [-1]: [-0.27 - 0.05 * Math.sin(t * 7) * a, SY + 0.12 + 0.62 * a, 0.02], 1: [0.24, SY + 0.07, 0.05] }, curl: { [-1]: 0.05 } }));
  pet('home', t, [-0.55, 0, 1.0], 1.15, { sit: 0.9, wag: 1, look: [0.1, 0.1] });
  fly(cam, k, { at: [0.74, 1.8, 3.0], at2: [0.62, 2.2, 3.0], tg: [0.7, 0.3, 1.8], tg2: [0.62, 0.0, 1.35], fov: [58, 66], e: sm(0, 0.8) }); hand(cam, t, 0.6); return { vignette: 0.38, fade: smooth(DUR - 0.35, DUR - 0.03, t) };
});

bg('crossed fingers', (w, t) => { pet('home', t, [0.95, 0, -0.55], -0.9, { sit: 0.7, wag: 0, look: [0.1, 0.15] }); });
bg('one whole year', (w, t) => { pet('home', t, [1.7, 0, 1.9], -2.4, { sit: 0.9, wag: 1, look: [-0.1, 0.2] }); });
bg('she breaks her cookie in half', (w, t) => { K.LIFE.petals('home', t, [0.6, 0.4, 4.3], { w: 3.4, d: 1.4, h: 2.8, gain: 0.5 }); pet('home', t, [1.6, 0, 2.2], -2.2, { sit: 0.9, wag: 1, look: [0.05, 0.3] }); });
for (const n of ['the dog ate my homework', 'she asked my name', 'my name', 'I loved his haircut', 'he gave my seat away']) bg(n, (w, t) => K.LIFE.petals('cls', t, [-5.2, 0.3, 0], { w: 2, d: 7, h: 3, gain: 0.5 }));
const COVER = { set: 'hosp', run: (w, t, k, cam) => { use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7, { hI: 1.3 }); act(C.boy, 1.2, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), head: [0, 0.75, 0], twist: 0.5 }, { mouth: 'cry', brow: -1, wet: 1, tear: 1, big: 1.2 }); act(C.sis, 1.2, { at: [-0.98, 0, -1.8], ry: PI / 2 - 0.6, head: [0, 0.1, 0.24] }, { mouth: 'o', big: 1.12, browUp: 1, noblink: 1, look: [0.3, 0] }); cm(cam, 0, { tg: [-0.66, 0.78, -1.85], yaw: 0.1, pitch: 3, dist: 1.75, fov: 46 }); return { vignette: 0.45, sat: 1.12 }; } };
export const SHOTS = K.film({ cover: COVER }), DURATION = K.duration(), overlay = K.overlay([['WHO', 0.112, '#ffffff'], ['ARE YOU?', 0.222, '#ffe600']]);
