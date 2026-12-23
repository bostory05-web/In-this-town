// "One Lie": In this town, every time you lie, somebody forgets you.
// On screen the whole time: two crossed fingers behind his back in every lie, and the hospital band on HIS wrist: he is the one the doctor came out for.
import { T, WT, DURATION as DUR } from './timing.js';
import { kit, cm, fly, hand, shake, hit, lin, sm, act, idle, sit, huddle, kneel, crouch, walk, hop, lie, V, MEMORY, clamp, lerp, smooth, ease, easeOut, easeIn, noise1, handW, headW } from './../town/kit.js';
import { buildHome, buildBedroom, face2d, cyl, paper, makeFrame, makeSnow } from './../town/rooms.js';
import { buildClass, buildHospital } from './../town/places.js';
import { makeBus, makeStop, makePuddle, makeCrack, makeBowl, makeBall } from './../town/street.js';
import { makeTable, makeChair, makeFork, makeSteam, makeRain, checks } from './../town/rooms.js';
import { makePuffs } from './../epshadow/props.js';
import { makeShade } from './../epshadow/kids.js';
import { M, toon, canvasTex } from './../epgranny/toon3d.js';
import { mt, buildTown } from './../epshadow/world.js';
import { mulberry32 } from '../util.js';
import * as THREE from 'three';

const PI = Math.PI, K = kit({ T, WT, DURATION: DUR, hot: ['LIE', 'FORGETS', 'DOG', 'NAME', 'LOVED', 'AWAY', 'YEAR', 'NOBODY', 'FIVE', 'OKAY', 'LAST', 'FINE', 'WHO', 'EMPTY', 'MISS', 'HALF', 'WHY'] }), { S, E, Wd, shot, bg, use } = K, C = K.C;
export const NEAR = { town: 0.08, home: 0.03, bed: 0.03, cls: 0.03, hosp: 0.03 }, MSAA = 4;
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
  const town = buildTown({}), cls = buildClass(), hosp = buildHospital(), w = K.world({ town, home, bed, cls, hosp });
  K.people({ boy: 'liar', sis: 'sis', sis2: 'sis2', teacher: 'teacher', pal: 'pal', kida: 'kida', kidb: 'kidb', doc: 'doctor', dad: 'dadlie', mum: 'mumlie', driver: 'busdriver', gran: 'gran', post: 'post', girl: 'girl', baker: 'baker' });
  { const tb = new THREE.Group(); tb.add(makeTable(1.5, 0.9, checks('#fff3dc', '#7ac0a8'))); K.cast({ table: { root: tb }, ch1: { root: makeChair() }, ch2: { root: makeChair() }, bus: makeBus(), stop: makeStop(), pud: makePuddle(), crack: makeCrack(), bowl: makeBowl(0xd8903a), bowl2: makeBowl(0xd8903a), ball: makeBall(0.12), spoon: { root: makeFork(1) }, steam: makeSteam(5, 0.7, 0.4), rain: makeRain(320), puff: makePuffs(36, 0xd8d0e0) }); }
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

shot(S('a2') - 0.08, 'home', 'not the lie, you', (w, t, k, cam, u) => { // he looks at the white shape that was him; then the camera jumps to his face
  use('home', [C.boy, C.photo]); K.band.visible = false; w.home.L.room('day'); w.home.L.sunAt(-1.0, 48, V(3.2, 0.9, 0.3), 2.0); K.put(C.photo, [3.97, 1.35, 0.3], [0, -PI / 2, 0]); C.photo.fall(9); const y = Wd('a2', 3) - 0.06, q = smooth(y, y + 0.16, t);
  act(C.boy, t, { at: [3.05, 0, 0.42], ry: PI / 2 - 0.1, twist: -1.0 * q, head: [-0.12 + 0.1 * q, -0.75 * q, 0], hand: { 1: [0.1, lerp(1.0, 0.9, q), lerp(0.42, 0.25, q)], [-1]: [-0.17, 0.62, 0.1] }, curl: { 1: 0.2 }, jolt: t - y }, { mouth: q > 0.5 ? 'O' : 'o', big: 1.1 + 0.15 * q, pupil: 1 - 0.3 * q, brow: -0.9, look: [0.2 * (1 - q), 0.2 * (1 - q)] });
  fly(cam, k, { at: [lerp(1.75, 2.35, q), 1.25, lerp(1.55, 1.5, q)], tg: [lerp(3.35, 3.02, q), lerp(1.18, 1.06, q), lerp(0.4, 0.46, q)], fov: lerp(46, 36, q), e: lin }); hand(cam, t); shake(cam, t, 0.7 * hit(t, y, 0.25)); return { vignette: 0.3 + 0.2 * q };
});

// ---- 2. small lies -----------------------------------------------------------------------------------------------------------------------------------
const BT = [-0.95, 0, -1.05];
shot(S('b1') - 0.1, 'cls', 'the dog ate my homework', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.teacher, C.paperS, C.kida, C.kidb]); K.band.visible = false; day(w, V(-1, 0, -1.4), 3); const ry = PI + 0.12, q = smooth(0.5, 0.9, u);
  act(C.boy, t, { at: BT, ry, world: back(C.boy, BT, ry, 0.64, -0.2, -0.05), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.5, -0.5] }, ...CR, hand: { [-1]: [-0.2, 0.98, 0.26] }, curl: { [-1]: 0.7 }, head: [-0.12, 0.05, 0.05 * Math.sin(t * 6)] }, { mouth: talk('b1', t, 'grin'), look: [0.3, 0.4], brow: 0.5 }); K.hold(C.paperS, C.boy, -1, [0, -0.05, 0.0], [PI, 0, 0]); K.put(C.paperS, C.paperS.root.position.toArray(), [0, 1.2, 0.08 * Math.sin(t * 8)]); C.paperS.root.position.y += 0.12;
  act(C.teacher, t, { at: [-1.05, 0, -2.45], ry: 0.02, lean: 0.24, hand: { [-1]: [-0.24, 0.9, 0.36], 1: [0.24, 0.9, 0.36] }, curl: { [-1]: 0.1, 1: 0.1 }, head: [0.12, 0, 0.1 * q] }, { mouth: 'soft', browUp: 0.7, brow: 0.2, look: [0.05, -0.4] }); kids(t, [C.kida, 0.55, 0.78], [C.kidb, 1.15, 0.78]);
  pet('cls', t, [-3.92, 0.62, -1.62], PI / 2 + 0.35, { wag: 1, look: [0, 0.34 * Math.sin(u * 9) * smooth(1.0, 1.2, u)] });
  cm(cam, k, { tg: [-1.0, 1.0, -1.5], tg2: [-1.05, 1.05, -1.55], yaw: [1.02, 1.3], pitch: [6, 5], dist: [3.3, 3.0], fov: 46 }); hand(cam, t); return {};
});
shot(S('b2') - 0.1, 'cls', 'she asked my name', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.teacher, C.clip]); day(w, V(-1, 0, -1.4), 3); const q = smooth(0.5, 0.9, u);
  act(C.boy, t, { at: BT, ry: PI, hand: { [-1]: [-0.17, 0.72, 0.12], 1: [0.17, 0.72, 0.12] }, head: [-0.14, 0, 0] }, { mouth: 'smile' });
  act(C.teacher, t, { at: [-1.05, 0, -2.45], ry: 0.03, lean: 0.3, hand: { [-1]: [-0.12, 1.08, 0.36], 1: [0.14, lerp(1.12, 1.3, q), 0.34] }, curl: { [-1]: 0.8, 1: 0.6 }, head: [lerp(0.35, 0.08, q), 0.03, 0.24 * q] }, { mouth: t > Wd('b2', 3) ? talk('b2', t, 'smile') : 'soft', browUp: 0.9 * q, look: [0.03, lerp(-0.8, -0.35, q)] }); K.hold(C.clip, C.teacher, -1, [0.08, -0.02, 0.05]); C.clip.root.rotation.set(-0.95, 0, 0);
  fly(cam, k, { at: [-0.2, 1.28, -0.25], at2: [-0.42, 1.3, -0.62], tg: [-0.98, 1.34, -2.2], fov: [44, 38] }); hand(cam, t); return { ...K.focus(cam, C.teacher, 0.4) };
});
shot(Wd('b2', 4) - 0.02, 'cls', 'my name', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.kida, C.kidb, C.pal]); day(w, V(-0.9, 0.4, -0.6), 2.4); const q = smooth(0.22, 0.5, u);
  act(C.boy, t, { at: BT, ry: PI, hand: { [-1]: [-0.17, 0.7, 0.12], 1: [lerp(0.17, 0.05, q), lerp(0.7, 0.92, q), lerp(0.12, 0.2, q)] }, curl: { 1: 0.6 }, head: [-0.1, 0, -0.12 * q] }, { mouth: q > 0.4 ? 'o' : 'smile', big: 1 + 0.12 * q, brow: -0.7 * q, look: [0.02, 0.3] }); kids(t, [C.kida, 0.55, 0.78, { head: [0, 0.3, 0], face: { mouth: 'o', look: [-0.4, 0] } }], [C.kidb, 1.15, 0.78, { head: [0, 0.35, 0.05], face: { mouth: 'soft', look: [-0.4, 0] } }], [C.pal, -1.85, 0.78, { head: [0.1, -0.2, 0] }]);
  cm(cam, k, { tg: [-0.95, 1.08, -1.05], yaw: [PI - 0.22, PI - 0.1], pitch: [2, 0], dist: [1.7, 1.25], fov: 42, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.5) };
});
// ---- the school bus: at the kerb on the right side of the street ---------------------------------------------------------------------------------------------------
const BZ = 13, BP = [4.35, 0.125, BZ];
const street = (w, m = 'day', c = V(3.4, 0, BZ), r = 5, az = -2.2) => { w.town.L.mood(m); w.town.L.sunAt(az, 44, c, r); };
shot(S('b3') - 0.12, 'town', 'I am only five', (w, t, k, cam, u) => {
  use('town', [C.boy, C.driver, C.bus, C.stop]); K.band.visible = false; street(w); const st = easeOut(clamp(u / 0.55)), z = BZ + 2.2 + 1.6 * (1 - st), q = smooth(0.6, 0.85, u); K.put(C.bus, [2.05, 0.02 + 0.012 * Math.sin(t * 38), z], PI); C.bus.roll(z); C.bus.open(smooth(0.4, 0.7, u)); K.put(C.stop, [4.0, 0.12, BZ + 1.5], -PI / 2);
  act(C.boy, t, { at: BP, ry: -PI / 2, world: back(C.boy, BP, -PI / 2, 0.78, -0.2, -0.05), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.5, -0.5] }, ...CR, hand: { [-1]: [-0.24, lerp(0.7, 1.02, q), 0.24] }, curl: { [-1]: 0 }, hipY: 0.09 * q, head: [-0.2, 0.05, 0.1 * Math.sin(t * 6) * q] }, { mouth: talk('b3', t, 'grin'), brow: 0.4, look: [0, 0.5], shut: 'happy' });
  act(C.driver, t, { at: [1.32, 0.42, z - 2.2], ry: PI / 2, lean: 0.24 * q, hand: { 1: [0.22, 1.18, 0.24], [-1]: [-0.26, 0.98, 0.12] }, curl: { 1: 0.6 }, head: [0.3, 0, 0.18 * q] }, { mouth: 'soft', browUp: 0.8 * q, brow: 0.3, look: [0, -0.5] });
  fly(cam, k, { at: [6.05, 1.3, BZ + 1.75], at2: [5.45, 1.1, BZ + 0.85], tg: [3.2, 1.15, BZ + 0.1], tg2: [3.2, 1.1, BZ - 0.05], fov: [50, 46], e: sm(0, 0.8) }); hand(cam, t); return {};
});
shot(S('b4') - 0.1, 'town', 'he never stopped again', (w, t, k, cam, u) => { // the bus wipes across the picture; the boy is left in its wind
  const P = 0.42, a = u - P; use('town', [C.boy, C.driver, C.bus, C.stop, C.pud, C.puff]); K.band.visible = false; street(w, 'day', V(3.4, 0, BZ), 4.5); const z = BZ + 2.4 - 15 * a; K.put(C.bus, [1.75, 0.03 + 0.03 * Math.abs(noise1(t * 9)), z], [0.01 * Math.sin(t * 30), PI, 0]); C.bus.roll(15 * a); C.bus.open(0); act(C.driver, t, { at: [2.2, 0.3, z - 1.9], ry: PI }, { mouth: 'soft' }); K.put(C.stop, [4.0, 0.12, BZ + 1.5], -PI / 2); K.put(C.pud, [3.0, 0.015, BZ + 0.1], 0);
  const q = smooth(0.02, 0.2, a), bl = q * Math.exp(-Math.max(0, a) * 1.7); act(C.boy, t, { at: [BP[0] + 0.12 * q, 0.125, BZ], ry: -PI / 2, jolt: a - 0.04, lean: 0.12 - 0.3 * bl, hand: { 1: [lerp(0.3, 0.26, q), lerp(1.45 + 0.08 * Math.sin(t * 16), 0.75, smooth(0.25, 0.7, a)), 0.12], [-1]: [-0.2, 0.66 + 0.25 * bl, 0.14 + 0.2 * bl] }, curl: { 1: 0 }, head: [-0.05 + 0.25 * smooth(0.6, 1, a), 0.9 * bl, 0.12 * bl], tuft: [0.6 * bl, 0.9 * bl] }, a < 0.02 ? { mouth: 'grin', look: [0.3, 0.2] } : { mouth: a < 0.7 ? 'O' : 'sad', big: 1 + 0.15 * bl, brow: -0.8, look: [-0.5 * q, 0], open: a < 0.12 ? 0 : 1 });
  K.LIFE.splash('town', 0, a - 0.02, [3.1, 0.05, BZ], 1.5); K.LIFE.splash('town', 1, a - 0.1, [3.2, 0.05, BZ - 0.5], 1.2);
  fly(cam, k, { at: [-1.7, 1.15, BZ + 0.7], at2: [0.9, 1.15, BZ + 0.35], tg: [4.2, 1.05, BZ], fov: [44, 40], e: sm(0.2, 1) }); hand(cam, t); shake(cam, t, 1.1 * hit(t, S('b4') - 0.1 + P, 0.5)); return {};
});

const seat = (cam, t, k, x = -1.42) => { cm(cam, k, { tg: [x, 0.86, 0.62], yaw: [PI - 0.3, PI - 0.18], pitch: [6, 4], dist: [2.6, 2.3], fov: 46, e: lin }); hand(cam, t); };
shot(S('b5') - 0.12, 'cls', 'I loved his haircut', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.pal, C.kidb]); day(w, V(-1.4, 0.4, 0.4), 2.6); const q = smooth(0.85, 1.05, u), n = Math.sin(u * 8);
  act(C.pal, t, { at: [-1.85, 0, 0.78], ry: PI, ...sit(C.pal, t, 0.41), twist: -0.25, head: [-0.05 + 0.03 * n, -0.55, 0.08 * n], hand: { [-1]: [-0.27, 1.02 + 0.03 * n, 0.12], 1: [0.12, 0.72, 0.28] }, curl: { [-1]: 0.15 } }, { mouth: 'grin', shut: 'happy', open: u > 1.2 ? 0 : 1, look: [-0.4, 0] });
  act(C.boy, t, { at: [-1.25, 0, 0.78], ry: PI, ...sit(C.boy, t, 0.41), twist: 0.3, head: [0, 0.5, -0.05], hand: { 1: [0.17, 0.92 + 0.05 * q, 0.26] }, curl: { 1: 0.1 }, world: { [-1]: V(-0.9, lerp(0.7, 0.92, q), 0.86) }, elbow: { [-1]: [-0.6, -1, -0.2] }, wrist: { [-1]: [0.2, 0, 0] }, ...(q > 0.3 ? { cross: { [-1]: 1 } } : {}) }, { mouth: u < 0.7 ? talk('b5', t, 'soft') : 'grin', brow: 0.5, look: [0.35, 0.35] }); kids(t, [C.kidb, -1.25, 2.18]); seat(cam, t, k); return {};
});
shot(S('b6') - 0.1, 'cls', 'he gave my seat away', (w, t, k, cam, u) => {
  use('cls', [C.boy, C.pal, C.kida, C.kidb]); day(w, V(-1.4, 0.4, 0.6), 2.8); const n = Math.sin(u * 13), q = smooth(0.15, 0.6, u);
  act(C.pal, t, { at: [-1.85, 0, 0.78], ry: PI, ...sit(C.pal, t, 0.41), twist: -0.2, head: [-0.08 + 0.05 * n, -0.55, 0.05], hand: { [-1]: [-0.2, 0.74, 0.27], 1: [0.12, 0.74, 0.3] } }, { mouth: 'grin', open: 0, shut: 'happy' });
  act(C.kida, t, { at: [-1.25, 0, 0.78], ry: PI, ...sit(C.kida, t, 0.41), twist: 0.2, head: [-0.08 - 0.05 * n, 0.55, -0.05], hand: { [-1]: [-0.12, 0.74, 0.3], 1: [0.2, 0.74, 0.27] } }, { mouth: 'grin', open: 0, shut: 'happy' });
  act(C.boy, t, { at: [-0.66, 0, lerp(1.35, 1.0, q)], ry: PI + 0.4, ...(q < 1 && q > 0 ? walk(C.boy, 0.33 * q, 0.35) : {}), head: [0.12, 0.15, 0.06], hand: { 1: [0.13, 0.88, 0.08], [-1]: [-0.13, 0.86, 0.08] }, curl: { 1: 0.9, [-1]: 0.9 } }, { mouth: 'sad', brow: -0.9, wet: 0.7, look: [0.35, -0.4] }); kids(t, [C.kidb, -1.25, 2.18, { head: [0, 0, 0] }]); seat(cam, t, k * 0.4, -1.12); return { sat: 0.98 };
});

// ---- 3. one honest year on the window sill -------------------------------------------------------------------------------------------------------------
const SX = [0.28, 0.92], SZ = 2.9, SY = 0.955, sill = (P, i, t, o = {}) => ({ at: [SX[i], 0, SZ], ry: PI, ...sit(P, t, SY), ...o });
const YR = [['day', 'day'], ['day', 'late'], ['late', 'snow'], ['snow', 'day']];
shot(S('c1') - 0.15, 'town', 'one whole year', (w, t, k, cam, u) => { // he marches through the four seasons
  use('town', [C.boy, C.pal]); K.band.visible = false; const D = S('c2') - 0.12 - S('c1') + 0.15, y = clamp(u / D) * 4, i = Math.min(3, Math.floor(y)), f = smooth(0.0, 0.35, y - i), z = -6 + 1.5 * u; w.town.L.mood(YR[i][0], YR[i][1], f); w.town.L.sunAt(-2.4 + 0.5 * (y % 1), 40 + 8 * Math.sin(y * PI), V(0, 0, z), 5);
  act(C.boy, t, { at: [0.1, 0, z], ry: 0, ...walk(C.boy, 1.5 * u, 0.44), hand: { 1: [0.24, 0.72 + 0.16 * Math.sin(u * 10.7), 0.12 + 0.16 * Math.cos(u * 10.7)], [-1]: [-0.24, 0.72 - 0.16 * Math.sin(u * 10.7), 0.12 - 0.16 * Math.cos(u * 10.7)] }, curl: { 1: 0.9, [-1]: 0.9 }, head: [-0.12, 0, 0.05 * Math.sin(u * 5.3)] }, { mouth: 'smile', brow: 0.5, look: [0, 0.1] }); C.pal.root.visible = false;
  if (y < 1 || y > 3.3) K.LIFE.petals('town', t, [0, 0, z + 0.6], { w: 5, d: 5, h: 3.4, gain: 0.7 }); if (y > 0.9 && y < 2.2) K.LIFE.leaves('town', t * 1.6, [0, 0, z + 0.8], { w: 5, d: 5, h: 3.4, gain: 1 }); if (y > 1.9 && y < 3.4) { K.also('town', C.snow); C.snow.fall(t * 1.5, [0, 0, z + 0.8], 4.5, 3.6, 5); }
  cm(cam, k, { tg: [0, 0.98, z], yaw: [0.42, -0.42], pitch: [3, 12], dist: [2.5, 3.3], fov: 44, e: lin }); hand(cam, t); return {};
});
const TB = [0.35, 0, 0.75], table = (t, o = 1) => { K.put(C.table, TB); K.put(C.ch1, [0.35, 0, 1.5], PI); if (o > 1) K.put(C.ch2, [-0.75, 0, 0.8], PI / 2); };
shot(S('c2') - 0.12, 'home', 'is my soup good', (w, t, k, cam, u) => {
  const NO = Wd('c2', 7) - 0.05, e = smooth(NO - 0.55, NO - 0.3, t), n = smooth(NO, NO + 0.12, t), d = smooth(NO + 0.25, NO + 0.6, t); use('home', [C.boy, C.mum, C.table, C.ch1, C.bowl, C.spoon, C.steam]); K.band.visible = false; w.home.L.room('evening', 'day', 0.5, { lI: 3 }); w.home.L.sunAt(2.6, 40, V(0.4, 0.4, 1.0), 2.4); table(t); K.put(C.bowl, [0.35, 0.752, 0.98]); K.put(C.steam, [0.35, 0.82, 0.98]); C.steam.up(t, 1, 0.5);
  const m = [0.35 - 0.03, lerp(0.86, 1.12, smooth(0.15, 0.5, u) * (1 - e)), lerp(1.02, 1.12, smooth(0.15, 0.5, u) * (1 - e))]; act(C.boy, t, { at: [0.35, 0, 1.45], ry: PI, ...sit(C.boy, t, 0.475), world: { 1: V(m[0] + 0.02, m[1] - 0.02, m[2]), [-1]: V(0.6, 0.79, 1.08) }, curl: { 1: 0.8 }, head: [0.05, 0.42 * Math.sin((t - NO) * 17) * n * (1 - smooth(NO + 0.55, NO + 0.7, t)), 0] }, { mouth: t > NO ? (t < NO + 0.4 ? 'o' : 'soft') : e > 0.5 ? 'wobble' : 'soft', open: e > 0.5 && t < NO ? 0.3 : 1, brow: e > 0.4 ? -0.6 : 0.2, look: [-0.35 * n, 0.4 * n] }); K.hold(C.spoon, C.boy, 1, [0, -0.04, 0.06], [0.2, 0, 0]);
  act(C.mum, t, { at: [1.12, 0, 1.3], ry: -PI / 2 - 0.35, lean: 0.18 - 0.1 * d, hand: { 1: [0.1, lerp(1.06, 0.9, d), 0.2], [-1]: [-0.1, lerp(1.06, 0.9, d), 0.2] }, curl: { 1: 0.7, [-1]: 0.7 }, head: [0.22 + 0.15 * d, 0, 0.12 - 0.25 * d] }, { mouth: d > 0.4 ? 'sad' : 'grin', brow: d > 0.4 ? -0.8 : 0.2, browUp: 0.6 * (1 - d), look: [0, -0.4], shut: 'happy' });
  cm(cam, k, { tg: [0.66, 1.18, 1.2], tg2: [0.7, 1.2, 1.2], yaw: [PI + 0.35, PI - 0.05], pitch: [6, 3], dist: [2.35, 1.95], fov: 46, e: lin }); hand(cam, t); return {};
});
shot(S('c3') - 0.12, 'home', 'who broke the window', (w, t, k, cam, u) => {
  const ME = Wd('c3', 8) - 0.25, q = smooth(ME, ME + 0.25, t); use('home', [C.boy, C.dad, C.sis, C.crack, C.ball]); K.band.visible = false; w.home.L.room('day'); w.home.L.sunAt(2.7, 44, V(0.5, 0.5, 1.8), 2.6); K.put(C.crack, [0.98, 1.62, 3.165], [0, PI, 0.3]);
  act(C.dad, t, { at: [-0.28, 0, 2.15], ry: 2.2, lean: 0.06, hand: { 1: [0.24, 1.12, 0.28], [-1]: [-0.12, lerp(1.35, 1.0, q), lerp(0.42, 0.2, q)] }, curl: { [-1]: 0.35, 1: 0.2 }, head: [0.18, lerp(0.5, 0.1, smooth(0.5, 0.8, u)), 0.06] }, { mouth: t < ME ? talk('c3', t, 'soft') : 'o', brow: 0.9 * (1 - q), browUp: 0.8 * q, look: [0.2, -0.45] }); K.hold(C.ball, C.dad, 1, [0, 0.1, 0.05]);
  act(C.boy, t, { at: [0.72, 0, 1.55], ry: PI + 0.45 + 0.5 * (1 - q), hand: { 1: [0.19, lerp(0.62, 1.42, q), 0.06], [-1]: [-0.17, 0.62, 0.08] }, curl: { 1: 0.15 }, hipY: -0.0, head: [lerp(0.3, -0.05, q), 0, 0] }, { mouth: q > 0.5 ? 'o' : 'wobble', brow: -0.7, look: [0.35, 0.35], shut: 'happy' });
  act(C.sis, t, { at: [1.35, 0, 1.75], ry: PI + 0.35, hand: { 1: [0.05, 0.62, 0.17], [-1]: [-0.05, 0.62, 0.17] }, curl: { 1: 0.3, [-1]: 0.3 }, head: [-0.1, 0.45, 0.05] }, { mouth: q > 0.5 ? 'grin' : 'O', big: 1.12, look: [0.4, 0.3], shut: 'happy', open: q > 0.9 ? 0 : 1 });
  cm(cam, k, { tg: [0.5, 1.12, 1.9], tg2: [0.6, 1.05, 1.8], yaw: [PI - 0.35, PI + 0.12], pitch: [5, 3], dist: [3.0, 2.45], fov: 46, e: lin }); hand(cam, t); return {};
});
shot(S('c4') - 0.12, 'home', 'grounded all summer', (w, t, k, cam, u) => {
  use('home', [C.boy, C.kida, C.kidb, C.ball]); K.band.visible = false; w.home.L.room('day', 'day', 0, { hI: 1.35, kI: 2.7 }); w.home.L.sunAt(0.5, 46, V(0.6, 0.5, 3.4), 3.0); act(C.boy, t, { at: [0.6, 0, 2.62], ry: 0, lean: 0.32, hand: { 1: [0.085, 1.02, 0.17], [-1]: [-0.085, 1.02, 0.17] }, curl: { 1: 0.4, [-1]: 0.4 }, head: [-0.12, -0.5 + 0.35 * Math.sin(u * 2.4), 0.12] }, { mouth: 'sad', brow: -0.5, look: [-0.3, 0.1] });
  const j = Math.abs(Math.sin(u * 5.2)); act(C.kida, t, { at: [-0.1, 0.0 + 0.16 * j, 5.3], ry: 1.35, hand: { 1: [0.24, 1.05 + 0.15 * j, 0.15], [-1]: [-0.24, 1.05 + 0.1 * j, 0.15] }, curl: { 1: 0, [-1]: 0 } }, { mouth: 'grin' }); act(C.kidb, t, { at: [1.55, 0.14 * (1 - j), 5.5], ry: -1.5, hand: { 1: [0.24, 1.0 + 0.2 * (1 - j), 0.15], [-1]: [-0.24, 1.0, 0.15] }, curl: { 1: 0, [-1]: 0 } }, { mouth: 'grin' }); const bx = 0.5 + 0.5 * Math.sin(u * 2.6); K.put(C.ball, [lerp(0.25, 1.25, bx), 1.05 + 0.7 * (1 - (2 * bx - 1) ** 2), 5.4], [u * 5, 0, u * 7]);
  K.LIFE.butterflies('home', t, [[0.9, 1.7, 3.7]]); cm(cam, k, { tg: [0.62, 1.3, 3.0], yaw: [PI + 0.55, PI + 0.22], pitch: [4, 6], dist: [2.3, 1.9], fov: 46, e: lin }); hand(cam, t); return {};
});
shot(Wd('c4', 5) - 0.12, 'town', 'everybody knew my name', (w, t, k, cam, u) => { // the whole street waves
  use('town', [C.boy]); K.band.visible = false; const z = -2 + 1.35 * u; street(w, 'day', V(0, 0, z), 6, -2.3); const n = Math.sin(u * 15), wv = (P, x, zz, ry, i, o = {}) => K.ext('town', P, t, { at: [x, 0.125, zz], ry, hand: { 1: [0.36, (P.L.hip + P.L.tor) * 1.28 + 0.06 * Math.sin(u * 14 + i), 0.1] }, curl: { 1: 0 }, jolt: ((u + i * 0.13) % 0.55), hop: 0.05, ...o }, { mouth: 'grin', shut: 'happy', open: Math.sin(u * 3 + i) > 0.8 ? 0 : 1 });
  act(C.boy, t, { at: [0, 0, z], ry: 0, ...walk(C.boy, 1.35 * u, 0.46), hand: { 1: [0.28, 1.36 + 0.05 * n, 0.08] }, curl: { 1: 0 }, head: [-0.05, 0.4 * Math.sin(u * 4), 0.06 * Math.sin(u * 5)] }, { mouth: 'grin', look: [0.3 * Math.sin(u * 4), 0.1], shut: 'happy' });
  wv(C.gran, -3.9, z - 1.0, 0.9, 0); wv(C.baker, 3.95, z - 1.6, -0.8, 1); wv(C.girl, 3.85, z + 0.35, -1.0, 2); wv(C.post, -4.3, z - 3.6, 0.7, 3); K.LIFE.dog('town', t, [0.75, 0, z - 0.35], 0, { run: 0.7, freq: 2.2, wag: 1, look: [-0.15, 0.2] }); K.LIFE.petals('town', t, [0, 0, z + 0.4], { w: 6, d: 5, h: 3.4, gain: 0.6 }); K.LIFE.balloon('town', u, [-9, 21, z - 46], 2.2);
  cm(cam, k, { tg: [0, 1.05, z - 0.2], yaw: [-0.35, 0.3], pitch: [2, 9], dist: [2.8, 4.0], fov: 48, e: lin }); hand(cam, t); return {};
});
const CB0 = Wd('c5', 6), GV0 = Wd('c5', 12);
shot(S('c5') - 0.15, 'home', 'the bigger piece', (w, t, k, cam, u) => {
  use('home', [C.boy, C.sis, C.ca, C.cb]); K.band.visible = false; w.home.L.room('day', 'evening', 0.35); w.home.L.sunAt(0.4, 36, V(0.6, 0.4, 2.2), 2.4); const br = smooth(CB0, CB0 + 0.1, t), gv = smooth(GV0 - 0.05, GV0 + 0.35, t), y0 = SY + 0.42, mid = V(SX[0], y0, SZ - 0.3), gx = lerp(0, 0.34, gv), eat = smooth(GV0 + 0.55, GV0 + 0.8, t);
  act(C.sis, t, sill(C.sis, 0, t, { head: [0.16 - 0.1 * gv, -0.55 * gv, 0.05 * Math.sin(t * 3)], world: { 1: V(mid.x - 0.045 - 0.04 * br, mid.y, mid.z), [-1]: V(mid.x + 0.045 + 0.04 * br + gx, mid.y + 0.02 * gv, mid.z + 0.03 * gv) }, curl: { 1: 0.7, [-1]: 0.7 }, jolt: t - CB0, hop: 0.015 }), { mouth: gv > 0.5 ? 'grin' : 'smile', look: [-0.4 * gv, -0.5 * (1 - gv)], shut: 'happy', open: eat > 0.5 ? 0 : 1 });
  act(C.boy, t, sill(C.boy, 1, t, { head: [0.1, 0.5, 0.06 * Math.sin(t * 2.6)], world: { 1: V(lerp(0.82, SX[0] + 0.45, gv), lerp(1.12, y0 + 0.02, gv), SZ - 0.28) }, curl: { 1: 0.7 }, hand: { [-1]: [-0.24, SY + 0.07, 0.05] } }), { mouth: gv > 0.6 ? 'grin' : 'smile', look: [0.4, -0.3], shut: 'happy', open: eat > 0.5 ? 0 : 1 });
  K.put(C.ca, [mid.x - 0.008 - 0.04 * br, mid.y - 0.03, mid.z - 0.035], [0, 0, 0.35 * br]); K.put(C.cb, [mid.x + 0.008 + 0.04 * br + gx, mid.y - 0.03 + 0.02 * gv, mid.z - 0.035 + 0.03 * gv], [0, 0, -0.35 * br], 1.12); K.LIFE.petals('home', t, [0.6, 0.4, 4.3], { w: 3.4, d: 1.4, h: 2.8, gain: 0.6 }); K.LIFE.flock('home', u, [6, 12, 40], PI, 5, 1.2);
  cm(cam, k, { tg: [0.55, 1.4, 2.85], tg2: [0.6, 1.36, 2.85], yaw: [PI + 0.2, PI - 0.16], pitch: [5, 3], dist: [1.95, 2.6], fov: 42, e: lin }); hand(cam, t); return {};
});

// ---- 4. the hospital ---------------------------------------------------------------------------------------------------------------------------------------
const BX = -1.32, bench = (P, z, t, o = {}) => ({ at: [BX, 0, z], ry: PI / 2, ...sit(P, t, 0.455), ...o });
const waitB = (t, o = {}, f = {}) => act(C.boy, t, bench(C.boy, -0.6, t, { hand: { 1: [0.13, 0.62, 0.3], [-1]: [-0.13, 0.6, 0.28] }, curl: { 1: 0.5, [-1]: 0.5 }, ...o }), { mouth: 'soft', brow: -0.6, ...f });
shot(S('d1') - 0.12, 'hosp', 'the doctor came out', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis, C.mum, C.dad, C.doc, C.clip]); K.band.visible = true; ward(w); w.hosp.swing(1.25 * smooth(0.25, 0.55, u) * (1 - 0.8 * smooth(0.9, 1.5, u)) + 0.08 * Math.sin(u * 9) * smooth(1.3, 1.5, u) * Math.exp(-u)); const z = -7.6 + 1.75 * u, q = smooth(0.35, 0.6, u);
  waitB(t, { head: [0.1 - 0.1 * q, 1.1 * q, 0] }, { look: [0.4 * q, 0] }); act(C.sis, t, bench(C.sis, -0.1, t, { head: [0, 1.15 * q, 0.05], hand: { 1: [0.1, 0.66, 0.2] } }), { mouth: 'o', look: [0.4 * q, 0.1] }); act(C.mum, t, { at: [-0.95, 0, -2.0], ry: lerp(0.6, PI - 0.1, q), hand: { 1: [0.08, 1.22, 0.24], [-1]: [-0.08, 1.2, 0.24] }, curl: { 1: 0.8, [-1]: 0.8 } }, { mouth: 'sad', brow: -0.8 }); act(C.dad, t, { at: [0.95, 0, -1.7], ry: lerp(-1.2, PI + 0.35, q), head: [0, 0, 0], hand: { 1: [0.2, 1.12, 0.22], [-1]: [-0.14, 1.06, 0.26] }, curl: { 1: 0.4, [-1]: 0.6 } }, { mouth: 'soft' });
  act(C.doc, t, { at: [0.25, 0, z], ry: 0.02, ...walk(C.doc, 1.75 * u, 0.62), hand: { 1: [0.13, 1.12, 0.26] }, curl: { 1: 0.8 }, head: [0.16, 0, 0] }, { mouth: 'sad', brow: -0.7, look: [0, -0.4] }); K.hold(C.clip, C.doc, 1, [-0.09, 0.02, 0.03]); C.clip.root.rotation.set(-0.5, 0, 0);
  fly(cam, k, { at: [0.3, 1.08, 1.75], at2: [0.12, 1.16, 0.75], tg: [-0.45, 0.98, -2.2], tg2: [-0.12, 1.1, -4.0], fov: [56, 48], e: lin }); hand(cam, t); return { ...K.focus(cam, V(-0.6, 1, -2.2), 0.15) };
});
shot(Wd('d1', 7) - 0.12, 'hosp', 'nobody was smiling', (w, t, k, cam, u) => {
  use('hosp', [C.mum, C.dad, C.doc, C.clip]); ward(w, V(-0.4, 0, -2.6), 2.4, { hI: 1.5 }); const q = smooth(0.25, 0.7, u);
  act(C.doc, t, { at: [0.05, 0, -3.55], ry: 0.0, hand: { 1: [0.13, 1.1, 0.24], [-1]: [-0.24, 0.98, 0.1] }, curl: { 1: 0.8 }, head: [0.2 * (1 - q) + 0.05, 0.12 * Math.sin(u * 5) * (1 - q), 0.05], lean: 0.05 }, { mouth: 'sad', brow: -1, look: [0.05, -0.1], open: 0.75 }); K.hold(C.clip, C.doc, 1, [-0.09, 0.02, 0.03]); C.clip.root.rotation.set(-0.3, 0, 0);
  act(C.mum, t, { at: [-0.62, 0, -2.5], ry: PI - 0.15, lean: 0.05 + 0.12 * q, hand: { 1: [0.045, lerp(1.2, 1.46, q), 0.22], [-1]: [-0.045, lerp(1.2, 1.44, q), 0.22] }, curl: { 1: 0.3, [-1]: 0.3 }, head: [0.12 * q, 0, 0], shiver: 0.7 * q }, { mouth: 'cry' }); act(C.dad, t, { at: [0.0 - 0.05, 0, -2.25], ry: PI + 0.22, world: { [-1]: V(-0.42, 1.32, -2.36) }, head: [0.25 * q, 0.2, 0] }, { mouth: 'sad' });
  cm(cam, k, { tg: [-0.1, 1.46, -3.2], tg2: [-0.05, 1.5, -3.3], yaw: [0.42, 0.3], pitch: [2, 0], dist: [2.5, 1.95], fov: 40, e: lin }); hand(cam, t); return { ...K.focus(cam, C.doc, 0.3) };
});
shot(S('d2') - 0.1, 'hosp', 'Mom and Dad', (w, t, k, cam, u) => { // from her face down along his arm to his
  use('hosp', [C.mum, C.dad, C.doc]); ward(w, V(-0.4, 0, -2.6), 2.4, { hI: 1.45 }); const d = Wd('d2', 4) - 0.15, q = smooth(d, d + 0.45, t), lk = smooth(Wd('d2', 5), Wd('d2', 5) + 0.35, t);
  act(C.mum, t, { at: [-0.62, 0, -2.35], ry: 0.25, squash: 1 + 0.02 * smooth(0.1, 0.5, u), hand: { 1: [0.045, 1.4, 0.21], [-1]: [-0.045, 1.38, 0.21] }, curl: { 1: 0.35, [-1]: 0.35 }, head: [0.02, 0.1, 0], shiver: 0.6 }, { mouth: 'wobble', brow: -1, wet: 1, big: 1.12, noblink: 1 }); act(C.dad, t, { at: [0.28, 0, -2.4], ry: -0.15, hand: { 1: [0.24, 0.92, 0.1], [-1]: [-0.2, 0.9, 0.12] }, curl: { 1: 0.95, [-1]: 0.6 }, head: [0.05 + 0.42 * lk, -0.15, -0.05], lean: 0.05 + 0.08 * lk }, { mouth: 'sad', brow: -0.9, wet: 0.8, look: [0, -0.7 * lk] }); act(C.doc, t, { at: [0.05, 0, -4.0], ry: 0 }, { mouth: 'sad', brow: -0.8 });
  fly(cam, q, { at: [-0.5, 1.5, -0.95], at2: [0.25, 1.42, -0.9], tg: [-0.6, 1.5, -2.35], tg2: [0.27, 1.44, -2.4], fov: [34, 36], e: ease }); cam.position.z -= 0.12 * k; hand(cam, t); return { sat: 0.92, vignette: 0.42, ...K.focus(cam, q < 0.5 ? C.mum : C.dad, 0.4) };
});
const SI = [-0.86, 0, -0.16], SIR = -2.36; // she stands in front of him, a little to his left
shot(S('d3') - 0.12, 'hosp', 'she held my sleeve', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-1.1, 0.3, -0.4), 1.8); const g = smooth(0.1, 0.4, u); waitB(t, { hand: { 1: [0.14, 0.62, 0.3], [-1]: [-0.13, 0.6, 0.28] }, head: [0.2, -0.3 * smooth(0.5, 0.9, u), 0] }, { look: [-0.2, -0.5], mouth: 'sad' }); const h = handW(C.boy, 1);
  act(C.sis, t, { at: [-0.86, 0, -0.98], ry: -0.95, world: { 1: V(h.x + 0.02, h.y + 0.055 + 0.03 * (1 - g) + 0.012 * Math.sin(t * 6), h.z - 0.03 - 0.12 * (1 - g)) }, curl: { 1: 0.75 }, head: [-0.2, 0.1, 0.05] }, { mouth: 'wobble', brow: -0.9, wet: 1, big: 1.06, look: [-0.1, 0.5] });
  fly(cam, k, { at: [-0.32, 0.86, -0.32], at2: [-0.22, 0.98, -0.18], tg: [-1.0, 0.62, -0.72], tg2: [-1.02, 0.88, -0.86], fov: [36, 44], e: sm(0.35, 0.85) }); hand(cam, t); return { ...K.focus(cam, V(h.x, h.y, h.z), 0.3) };
});
shot(S('d4') - 0.12, 'hosp', 'are you going to be okay', (w, t, k, cam, u) => {
  use('hosp', [C.sis, C.boy]); ward(w, V(-0.9, 0.3, -0.7), 1.6); C.boy.head.visible = false; /* through his eyes */ waitB(t, { head: [0.2, 0.3, 0] }); const h = handW(C.boy, 1);
  act(C.sis, t, { at: [-0.86, 0, -0.98], ry: -0.75, world: { 1: V(h.x + 0.02, h.y + 0.055, h.z - 0.03) }, curl: { 1: 0.75 }, hand: { [-1]: [-0.14, 0.45, 0.12] }, head: [-0.26, 0.02, 0.1 * Math.sin(u * 2.2)] }, { mouth: t > Wd('d4', 2) - 0.05 ? talk('d4', t, 'wobble') : 'wobble', brow: -1, wet: 1, big: 1.14, tear: 0.5 * smooth(0.5, 1.5, u), look: [0, 0.35] });
  fly(cam, k, { at: [-1.36, 1.2, -0.56], at2: [-1.27, 1.1, -0.64], tg: [-0.88, 0.79, -0.96], fov: 50, e: lin }); hand(cam, t); return { ...K.focus(cam, C.sis, 0.5) };
});

// ---- 5. one last lie -------------------------------------------------------------------------------------------------------------------------------------------
const KB = [-0.32, 0, -1.9], KS = [-1.06, 0, -1.9]; // he kneels, she stands before him against the wall
shot(S('e1') - 0.15, 'hosp', 'I knew what the truth would do', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-1.1, 0.4, -0.7), 1.8); const h = 0; void h; waitB(t, { head: [0.12 + 0.1 * smooth(0.4, 0.9, u), -0.35, 0.03] }, { mouth: 'wobble', brow: -1, wet: 1, look: [-0.25, -0.45] }); act(C.sis, t, { at: [-0.8, 0, -1.02], ry: -0.95, hand: { 1: [0.12, 0.6, 0.24], [-1]: [-0.12, 0.45, 0.1] }, head: [-0.22, 0, 0.05] }, { mouth: 'wobble', wet: 1, brow: -0.9, look: [0, 0.4] });
  cm(cam, k, { tg: [-1.2, 1.02, -0.68], yaw: [1.35, 0.95], pitch: [3, 7], dist: [1.95, 1.4], fov: 42, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.45) };
});
shot(S('e2') - 0.1, 'bed', 'she would cry every night', (w, t, k, cam, u) => { // what he sees in his mind
  use('bed', [C.sis2]); const L = w.bed.L; L.room('dark', 'dark', 0, { hI: 1.25 }); L.sunAt(-0.25, 44, V(-0.5, 0.3, 0), 2.6); L.pt2.position.set(0.62, 0.78, -1.62); L.pt2.intensity = 1.2; w.bed.lay(t, 0); const sb = Math.max(0, Math.sin(t * 9)) * Math.max(0, Math.sin(t * 2.6));
  act(C.sis2, t, { at: [-0.95, 0.55, -1.5], ry: 0.55, ...huddle(C.sis2), head: [0.18 + 0.12 * sb, 0, 0.06], squash: 1 - 0.02 * sb }, { mouth: 'cry', open: 0, shut: 'calm', tear: 1, brow: -1, wet: 1 }); fly(cam, k, { at: [0.55, 1.5, 0.3], at2: [-0.1, 1.25, -0.25], tg: [-0.95, 0.88, -1.5], fov: 40, e: lin }); hand(cam, t); return { ...MEMORY, sat: 0.6, vignette: 0.7 };
});
shot(Wd('e2', 5) - 0.12, 'home', 'she would wait forever', (w, t, k, cam, u) => {
  use('home', [C.sis, C.rain]); w.home.L.room('snow', 'night', 0.35, { hI: 1.2 }); w.home.L.sunAt(0.4, 40, V(0.6, 0.4, 2.2), 2.4); act(C.sis, t, sill(C.sis, 0, t, { ry: 0.75, twist: 0.2, head: [0.02, 0.35, 0.12], hand: { 1: [0.1, SY + 0.32, 0.27], [-1]: [-0.13, SY + 0.09, 0.1] }, curl: { 1: 0 } }), { mouth: 'sad', brow: -0.9, wet: 1, look: [0.2, 0] }); C.rain.fall(t, [0.6, 0, 5.2], 4.5, 3.4, 3.6);
  cm(cam, k, { tg: [0.5, 1.4, 2.95], yaw: [PI + 0.18, PI + 0.42], pitch: [4, 7], dist: [1.75, 2.9], fov: 42, e: lin }); hand(cam, t); return { ...MEMORY, sat: 0.6, vignette: 0.7 };
});
shot(S('e3') - 0.2, 'hosp', 'one last lie', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.mum, C.dad]); ward(w, V(-0.9, 0.4, -1.0), 2.6); const q = smooth(0.75, 1.15, u); act(C.mum, t, { at: [-0.75, 0, -2.55], ry: PI - 0.6, lean: 0.16, hand: { 1: [0.05, 1.46, 0.2], [-1]: [-0.05, 1.44, 0.2] }, head: [0.35, 0, 0], shiver: 1 }, { mouth: 'cry' }); act(C.dad, t, { at: [-0.3, 0, -2.75], ry: -1.0, world: { 1: V(-0.6, 1.35, -2.55) }, head: [0.35, 0, 0] }, { mouth: 'sad', open: 0, shut: 'calm' });
  waitB(t, { twist: 0.08 * (1 - q), head: [0.12 * q, lerp(0.42, -0.3, q), 0.04] }, { mouth: u > 1.0 ? 'smile' : 'wobble', brow: -1 + 0.4 * q, wet: 1, tear: 0.0, look: [lerp(0.35, -0.15, q), -0.3 * q], open: u > 0.62 && u < 0.8 ? 0 : 1 });
  fly(cam, k, { at: [-0.08, 1.18, 0.2], at2: [-0.2, 1.14, 0.0], tg: [-1.2, 1.06, -0.72], tg2: [-1.28, 1.06, -0.6], fov: 42, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.45) };
});
shot(Wd('e3', 5) - 0.1, 'hosp', 'fingers crossed', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7); const q = smooth(0.12, 0.42, u), ry = -PI / 2; act(C.sis, t, { at: KS, ry: PI / 2, head: [-0.02, 0, 0.05], hand: { 1: [0.1, 0.42, 0.14], [-1]: [-0.1, 0.42, 0.14] } }, { mouth: 'wobble', brow: -0.9, wet: 1, big: 1.08 });
  act(C.boy, t, { at: KB, ry, ...kneel(C.boy, 1), hand: { [-1]: [-0.2, 0.42, 0.2] }, world: back(C.boy, KB, ry, lerp(0.35, 0.52, q), -0.2, -0.05 * q), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.4, -0.5] }, ...(q > 0.75 ? CR : { curl: { 1: 0.4 } }), head: [-0.02, 0, 0] }, { mouth: 'smile' });
  fly(cam, k, { at: [0.86, 0.66, -1.1], at2: [0.7, 0.62, -1.18], tg: [-0.4, 0.62, -1.93], fov: 44, e: lin }); hand(cam, t); return { ...K.focus(cam, V(-0.12, 0.52, -1.9), 0.3) };
});
shot(S('e4') - 0.1, 'hosp', "I'm going to be fine", (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7); const n = smooth(1.0, 1.2, u); act(C.sis, t, { at: KS, ry: PI / 2, head: [0.02, 0, 0.04], hand: { 1: [0.1, 0.42, 0.14], [-1]: [-0.12, 0.45, 0.24] } }, { mouth: 'wobble', wet: 1 });
  act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), hand: { [-1]: [-0.17, 0.5, 0.3] }, world: back(C.boy, KB, -PI / 2, 0.52, -0.2, -0.05), wrist: { 1: [WR, 0, 0] }, elbow: { 1: [1, -0.4, -0.5] }, ...CR, head: [0.03 * Math.sin(u * 6) + 0.05, 0.02, 0.08 * n] }, { mouth: talk('e4', t, 'smile'), brow: -0.4, wet: 1, look: [0, 0], shut: 'happy', open: n > 0.5 && u < 1.6 ? 0 : 1 });
  fly(cam, k, { at: [-1.28, 1.0, -1.2], at2: [-1.12, 0.97, -1.26], tg: [-0.38, 0.86, -1.9], fov: 40, e: lin }); hand(cam, t); return { ...K.focus(cam, C.boy, 0.5) };
});
const WHO = Wd('e5', 2) + 0.1;
shot(S('e5') - 0.12, 'hosp', 'she smiled', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis]); ward(w, V(-0.7, 0.3, -1.9), 1.7, { hI: lerp(1.75, 1.3, smooth(WHO, WHO + 0.8, t)) }); const q = smooth(WHO, WHO + 0.35, t), up = smooth(Wd('e5', 4), Wd('e5', 6), t), tl = smooth(S('e6') - 0.1, S('e6') + 0.2, t); act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), hand: { [-1]: [-0.15, 0.5, 0.3] }, world: { 1: V(-0.5, 0.42, -2.08) }, head: [0.02, 0, 0] }, { mouth: 'smile' });
  act(C.sis, t, { at: [KS[0] - 0.07 * tl, 0, KS[2]], ry: PI / 2, head: [lerp(0.02, lerp(0.32, -0.04, up), q), 0.02, 0.26 * tl + 0.05 * Math.sin(t * 2) * (1 - q)], hand: { 1: [0.1, lerp(0.45, 0.33, q), lerp(0.2, 0.05, q)], [-1]: [-0.12, lerp(0.45, 0.33, q), lerp(0.24, 0.05, q)] } }, q < 0.5 ? { mouth: 'grin', wet: 0.8, open: u > 0.5 && u < 0.8 ? 0 : 1, shut: 'happy' } : { mouth: t > S('e6') - 0.05 ? talk('e6', t, 'soft') : 'soft', pupil: lerp(1, 0.8, up), look: [0, lerp(-0.8, 0.02, up)], browUp: 0.8 * tl, noblink: 1 });
  fly(cam, k, { at: [0.02, 1.02, -1.3], at2: [-0.26, 0.9, -1.5], tg: [-1.05, 0.76, -1.84], fov: [42, 40], e: lin }); hand(cam, t, 0.7); return { sat: lerp(1.06, 0.72, q), vignette: 0.3 + 0.25 * q, ...K.focus(cam, C.sis, 0.5) };
});
shot(E('e6', 0.04), 'hosp', 'nobody knows him', (w, t, k, cam, u) => {
  use('hosp', [C.boy, C.sis, C.mum]); ward(w, V(-0.8, 0.2, -1.2), 3); const x = lerp(-1.0, -0.8, k), z = -2.05 - 1.1 * u; act(C.sis, t, { at: [x, 0, z], ry: PI, ...walk(C.sis, 1.1 * u, 0.34) }, { mouth: 'soft' }); act(C.mum, t, { at: [-0.78, 0, -3.75], ry: 0.0, lean: 0.35, hand: { 1: [0.18, 0.86, 0.38], [-1]: [-0.18, 0.86, 0.38] }, head: [0.1, 0, 0] }, { mouth: 'sad', brow: -0.7, wet: 1, look: [0, -0.5] });
  act(C.boy, t, { at: KB, ry: -PI / 2, ...kneel(C.boy, 1), twist: 0.6, head: [0.05, 0.85, 0], world: { 1: V(-0.62, 0.62, -2.25) }, curl: { 1: 0.1 } }, { mouth: 'cry', brow: -1, wet: 1, tear: 1, big: 1.1 }); cm(cam, k, { tg: [-0.62, 0.82, -2.3], yaw: [0.6, 0.45], pitch: [8, 13], dist: [2.7, 3.4], fov: 44 }); hand(cam, t); return { sat: 0.72, vignette: 0.55 };
});

// ---- 6. she is fine -----------------------------------------------------------------------------------------------------------------------------------------------
shot(S('f1') - 0.12, 'bed', "she doesn't miss me", (w, t, k, cam, u) => {
  use('bed', [C.sis2]); const L = w.bed.L; L.room('dark', 'dark', 0, { hI: 1.15 }); L.sunAt(-0.25, 44, V(-0.5, 0.3, 0), 2.6); L.pt2.position.set(0.62, 0.78, -1.62); L.pt2.intensity = 1.5; w.bed.lay(t, 1); act(C.sis2, t, { ...lie(C.sis2, [-0.98, 0.56, -1.5]), head: [0.12, 0.35, 0], hand: { 1: [0.17, 0.34, 0.02], [-1]: [-0.17, 0.34, 0.02] } }, { mouth: 'smile', open: 0, shut: 'calm' });
  fly(cam, k, { at: [-0.95, 1.4, -0.35], at2: [-0.2, 2.0, 3.3], tg: [-1.38, 0.68, -1.5], tg2: [-0.55, 0.42, 0.3], fov: [40, 44], e: sm(0.2, 1) }); hand(cam, t); return { vignette: 0.45 };
});
shot(S('f2') - 0.1, 'home', 'an empty space', (w, t, k, cam, u) => {
  use('home', [C.pics]); w.home.L.room('day'); w.home.L.sunAt(-1.0, 46, V(3.4, 1.4, 0), 1.9); fly(cam, k, { at: [2.5, 1.5, 0.98], at2: [2.72, 1.55, -0.98], tg: [3.97, 1.52, 0.84], tg2: [3.97, 1.56, -0.98], fov: 44, e: (x) => smooth(0, 1, x) }); hand(cam, t); return { vignette: 0.36 };
});
const CB = Wd('f3', 5), SETD = Wd('f4', 1) + 0.45, onSill = (w, t, u, o = {}, f = {}) => { const br = smooth(CB, CB + 0.1, t), dn = smooth(SETD - 0.5, SETD, t), m = V(SX[0], SY + 0.42, SZ - 0.3), p = V(SX[1] - 0.12, SY + 0.06, SZ - 0.12), h = V(lerp(m.x + 0.045 + 0.04 * br, p.x, dn), lerp(m.y, p.y + 0.02, dn), lerp(m.z, p.z, dn)), bk = smooth(SETD + 0.1, SETD + 0.45, t); act(C.sis, t, sill(C.sis, 0, t, { head: [0.18, -0.5 * dn, 0.05], world: { 1: V(m.x - 0.045 - 0.04 * br, m.y - 0.1 * dn, m.z), ...(bk < 1 ? { [-1]: h.clone().lerp(V(SX[0] + 0.16, SY + 0.12, SZ - 0.2), bk) } : { [-1]: V(SX[0] + 0.16, SY + 0.12, SZ - 0.2) }) }, curl: { 1: 0.7, [-1]: lerp(0.7, 0.2, bk) }, ...o }), { mouth: 'soft', look: [-0.5 * dn, -0.5], ...f }); K.put(C.ca, [m.x - 0.008 - 0.04 * br, m.y - 0.03 - 0.1 * dn, m.z - 0.035], [0, 0, 0.35 * br]); K.put(C.cb, [lerp(m.x + 0.008 + 0.04 * br, p.x, dn), lerp(m.y - 0.03, SY + 0.025, dn), lerp(m.z - 0.035, p.z - 0.02, dn)], [-PI / 2 * dn, 0, -0.35 * br * (1 - dn)]); };
shot(S('f3') - 0.12, 'home', 'she breaks her cookie in half', (w, t, k, cam, u) => {
  use('home', [C.sis, C.ca, C.cb]); w.home.L.room('evening', 'day', 0.4); w.home.L.sunAt(0.3, 34, V(0.6, 0.3, 1.8), 2.4); onSill(w, t, u);
  cm(cam, k, { tg: [0.45, 1.36, 2.85], tg2: [0.62, 1.25, 2.85], yaw: [PI + 0.1, PI - 0.1], pitch: [4, 10], dist: [1.9, 2.3], fov: 42, e: sm(0.2, 1) }); hand(cam, t); return {};
});
const EVE = (w) => { w.home.L.room('evening', 'day', 0.25, { kI: 2.6, hI: 1.05 }); w.home.L.sunAt(0.0, 34, V(0.6, 0.3, 1.6), 2.5); };
shot(S('f4') - 0.1, 'home', 'the bigger piece next to her', (w, t, k, cam, u) => {
  use('home', [C.sis, C.ca, C.cb]); w.home.L.room('evening', 'day', 0.35); w.home.L.sunAt(0.2, 34, V(0.6, 0.3, 1.8), 2.4); onSill(w, t, u); fly(cam, k, { at: [1.05, 1.32, 1.75], at2: [1.5, 1.12, 2.2], tg: [0.55, 1.2, 2.9], tg2: [0.72, 1.02, 2.82], fov: [42, 40], e: sm(0, 0.9) }); hand(cam, t); return { ...K.focus(cam, V(SX[1] - 0.12, SY + 0.05, SZ - 0.12), 0.2) };
});
shot(S('f5') - 0.14, 'home', "she doesn't know why", (w, t, k, cam, u) => {
  use('home', [C.sis, C.ca, C.cb]); EVE(w); const q = smooth(0.5, 0.9, u); onSill(w, t, u, { head: [0.1, lerp(-0.5, -0.42, q), lerp(0.05, -0.12, q)] }, { mouth: 'soft', browUp: 0.7 * q, brow: -0.6 * q, look: [-0.5, -0.45] });
  cm(cam, k, { tg: [0.47, 1.28, 2.85], yaw: [PI - 0.12, PI - 0.3], pitch: [6, 3], dist: [1.95, 1.7], fov: 42, e: lin }); hand(cam, t); return {};
});
shot(E('f5', 0.12), 'home', 'two shadows', (w, t, k, cam, u) => { // the last hit: from behind her, the low sun lays two shadows on the floor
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
