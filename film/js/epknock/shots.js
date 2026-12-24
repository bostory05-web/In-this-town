// "The Knock": In this town, if your mom knocks at night, you never open the door. Because Mom is already home.
// The clues are on screen the whole time: the Mom at the stove never blinks and never stops smiling, the dog stays out of the kitchen, one coat hook is empty,
// the 9 is circled on the calendar, and the Mom at the door hides a pink box behind her back.
import { T, WT, DURATION as DUR } from './timing.js';
import { kit, cm, fly, hand, shake, hit, lin, sm, act, idle, sit, huddle, kneel, crouch, walk, hop, V, MEMORY, clamp, lerp, smooth, ease, easeOut, easeIn, noise1, handW, headW } from './../town/kit.js';
import { buildHome, makeChair, makeTable, checks, makePlate, makeFork, makePot, makeSteam, makeCake, makeBowlFish, makeRain, cyl, paper } from './../town/rooms.js';
import { M, toon, canvasTex } from './../epgranny/toon3d.js';
import { mt } from './../epshadow/world.js';
import * as THREE from 'three';

const PI = Math.PI, K = kit({ T, WT, DURATION: DUR, hot: ['NEVER', 'HOME', 'KNOCKS', 'MOM', 'BEHIND', 'SMILED', 'COLD', 'LOCK', 'NOTHING', 'CAKE', 'BIRTHDAY', 'KNEW', 'BLINKED', 'WRONG', 'DOOR'] }), { S, E, Wd, shot, bg, use } = K, C = K.C;
export const NEAR = { home: 0.03 }, MSAA = 4;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export async function buildWorld() {
  const home = buildHome({ deco: ({ B, A, R }) => {
    M(new THREE.PlaneGeometry(0.5, 0.62), toon(0xffffff, { map: canvasTex(400, 500, (c, w, h) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2574a'; c.fillRect(0, 0, w, 105); c.fillStyle = '#fff'; c.font = '74px Luckiest'; c.textAlign = 'center'; c.fillText('MAY', w / 2, 80); c.fillStyle = '#2b1426'; c.font = '44px Luckiest'; for (let i = 0; i < 28; i++) c.fillText(i + 1, 48 + (i % 7) * 51, 170 + Math.floor(i / 7) * 82); c.strokeStyle = '#e2261c'; c.lineWidth = 13; c.beginPath(); c.ellipse(48 + 51, 155 + 82, 34, 40, 0.2, 0, 6.6); c.stroke(); }) }), { parent: B, pos: [-0.35, 1.36, 0.012], ink: 0, shadow: false }); // the 9th is circled
    { const g = new THREE.Group(); g.position.set(-1.98, 1.6, 0.14); A.add(g); M(new THREE.CapsuleGeometry(0.13, 0.36, 8, 20), mt(0x3f7fd0), { parent: g, pos: [0, -0.32, 0], scale: [1.1, 1, 0.55] }); for (const s of [-1, 1]) M(new THREE.CapsuleGeometry(0.045, 0.34, 6, 14), mt(0x3f7fd0), { parent: g, pos: [s * 0.16, -0.34, 0.01], rot: [0, 0, s * 0.12] }); M(new THREE.TorusGeometry(0.07, 0.025, 8, 18), mt(0xffd23a), { parent: g, pos: [0, -0.06, 0.06], rot: [1.2, 0, 0], ink: 0.7 }); } // only the boy's coat hangs there
    for (const x of [-1.95, -2.1]) M(new THREE.SphereGeometry(0.075, 18, 12), mt(0xe2574a), { parent: A, pos: [x, 0.05, 0.2], scale: [0.7, 0.75, 1.5] });
    M(new THREE.PlaneGeometry(0.46, 0.36), toon(0xffffff, { map: canvasTex(460, 360, (c, w, h) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h); c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = '#e2574a'; c.beginPath(); c.moveTo(60, 190); c.lineTo(140, 110); c.lineTo(220, 190); c.stroke(); c.strokeRect(75, 190, 130, 110); for (const [x, y, k, q] of [[290, 190, 1.25, '#f2c230'], [380, 235, 0.8, '#5a9ad8']]) { c.strokeStyle = q; c.beginPath(); c.arc(x, y, 26 * k, 0, 7); c.moveTo(x, y + 26 * k); c.lineTo(x, y + 80 * k); c.moveTo(x - 30 * k, y + 45 * k); c.lineTo(x + 30 * k, y + 45 * k); c.moveTo(x, y + 80 * k); c.lineTo(x - 22 * k, y + 110 * k); c.moveTo(x, y + 80 * k); c.lineTo(x + 22 * k, y + 110 * k); c.stroke(); } }) }), { parent: R, pos: [0.3, 1.5, 0.012], ink: 0, shadow: false }); // his drawing: Mom has the YELLOW coat
    for (const [x, y, c] of [[-0.6, 1.62, '#8ab8e8'], [-1.4, 1.5, '#f0a8b8']]) { M(box(0.5, 0.6, 0.03), mt(0xb87a48), { parent: R, pos: [x, y, 0.015], shadow: false }); M(new THREE.PlaneGeometry(0.42, 0.52), toon(0xffffff, { map: paper(c, 'flower', '#ffffff') }), { parent: R, pos: [x, y, 0.034], ink: 0, shadow: false }); }
  } });
  const w = K.world({ home }), t = makeTable(1.7, 1.0, checks('#ffffff', '#f2a0a0')); home.scene.add(t.root); t.root.position.set(0.35, 0, 0.75);
  for (const [x, z, r] of [[0.35, 1.42, PI], [-0.75, 0.75, PI / 2], [1.45, 0.75, -PI / 2]]) { const c = makeChair(); c.root.position.set(x, 0, z); c.root.rotation.y = r; home.scene.add(c.root); }
  const pot = makePot(0x3f7fd0); pot.root.position.set(2.42, 0.94, -2.86); home.scene.add(pot.root); const fish = makeBowlFish(); fish.root.position.set(3.75, 0.745, 1.6); home.scene.add(fish.root);
  const paperS = new THREE.Group(); home.scene.add(paperS); paperS.position.set(-0.32, 0.779, 0.78); paperS.rotation.y = 1.4; M(box(0.34, 0.004, 0.26), mt(0xfffdf4), { parent: paperS, ink: 0.6 }); for (const [x, z, c] of [[0.23, 0.05, 0xe2574a], [0.26, -0.05, 0x5ac8fa], [0.22, 0.12, 0x7ac07a]]) cyl(paperS, [x, 0.01, z], [x + 0.07, 0.01, z + 0.03], 0.008, mt(c), { ink: 0.4 });
  for (const [x, z] of [[0.35, 1.05], [1.0, 0.75]]) { const p = makePlate(); p.food.visible = false; p.root.position.set(x, 0.775, z); home.scene.add(p.root); }
  K.people({ boy: 'nine', mom: 'mumcoat', it: 'mum' });
  const gift = new THREE.Group(); M(box(0.3, 0.2, 0.3), mt(0xff9ac0), { parent: gift }); M(box(0.31, 0.21, 0.05), mt(0xffffff), { parent: gift, ink: 0 }); M(box(0.05, 0.21, 0.31), mt(0xffffff), { parent: gift, ink: 0 }); for (const s of [-1, 1]) M(new THREE.TorusGeometry(0.04, 0.014, 8, 16), mt(0xffffff), { parent: gift, pos: [s * 0.04, 0.12, 0], rot: [0, 0, s * 0.5], ink: 0.6 });
  const card = new THREE.Group(); M(box(0.2, 0.004, 0.14), toon(0xffffff, { map: canvasTex(300, 210, (c, w, h) => { c.fillStyle = '#fff3a8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e2574a'; c.font = '120px Luckiest'; c.textAlign = 'center'; c.fillText('9!', w / 2, 148); }) }), { parent: card, ink: 0.7 });
  const ladle = new THREE.Group(); cyl(ladle, [0, -0.02, 0], [0, 0.32, 0], 0.011, mt(0xc98a54)); M(new THREE.SphereGeometry(0.035, 14, 10), mt(0xc98a54), { parent: ladle, pos: [0, 0.34, 0], scale: [1, 1.2, 0.5], ink: 0.7 });
  K.cast({ rain: makeRain(460), cake: makeCake(9), gift: { root: gift }, card: { root: card }, steam: makeSteam(7, 1.1, 0.5), ladle: { root: ladle }, stool: makeChair(0xe8b84a), crayon: { root: (() => { const g = new THREE.Group(); cyl(g, [0, -0.05, 0], [0, 0.05, 0], 0.01, mt(0xf2c230), { ink: 0.5 }); return g; })() } });
  Object.assign(K, { fish }); return w;
}
// ---- light, weather, the two Moms ---------------------------------------------------------------------------------------------------------------
const bolt = (t) => { const L = [0.9, S('b5') + 0.66, S('c1') + 0.13, Wd('c3', 4) - 0.12]; return Math.max(...L.map((x) => (t < x ? 0 : Math.max(Math.exp(-(t - x) * 13), t - x > 0.13 ? 0.7 * Math.exp(-(t - x - 0.13) * 10) : 0)))); }; // lightning
const inN = (w, t, c = V(0, 0, 0), r = 4.6, o) => { const L = w.home.L, b = bolt(t); L.room('night', 'night', 0, o); L.sunAt(0.55, 50, c, r); L.hemi.intensity += b * 1.2; };
const outN = (w, t, c = V(-5, 0, 0.4), r = 4) => { const L = w.home.L, b = bolt(t); L.room('night'); L.sun.color.set(0xa8c0ff); L.sun.intensity = 1.0 + 3 * b; L.sunAt(-PI / 2 + 0.75, 42, c, r); L.hemi.color.set(0x6f86d8); L.hemi.intensity = 1.1 + 1.4 * b; L.pt2.position.set(-5.3, 2.0, 0.75); L.pt2.intensity = 1.5; L.pt.intensity = 5; };
const dawn = (w, c = V(-4.6, 0, 0.4), r = 3.4, k = 1, o) => { const L = w.home.L; L.room('night', 'dawn', k, o); L.sunAt(-PI / 2 - 0.35, 24, c, r); };
const rain = (w, t, c = [-7.6, 0, 0.4], a = 7, d = 9) => { K.also('home', C.rain); K.late = (cam) => { const q = cam.position; C.rain.fall(t, c, a, d, 6, -0.18, (x, y, z) => (x < -5.8 || (x < -4.1 && (z < -0.75 || z > 1.55))) && Math.hypot(x - q.x, z - q.z) > 1.0); }; };
const rainWin = (w, t) => { K.also('home', C.rain); C.rain.fall(t, [-1.5, 0, -4.6], 10, 2.2, 4, -0.18, (x, y, z) => z < -3.4); };
const door = (w, a = 0, l1 = 1, l2 = 0, rat = 0, t = 0) => { const h = w.home; h.door.rotation.y = -a + 0.0; h.door.position.x = -4 + 0.012 * rat * Math.sin(t * 90); h.locks[0].set(l1); h.locks[1].set(l2); h.knob.rotation.x = rat * 0.8 * Math.sin(t * 31); };
const talk = (id, t, base = 'soft') => { const W = WT[id]; for (let i = 0; i < W.length; i++) if (t >= W[i][1] && t < W[i][2]) return ['o', 'soft', 'smile', 'o'][(i + Math.floor((t - W[i][1]) / 0.13)) % 4]; return base; };
// the thing at the stove: always the same smile, never a blink
const IT = { mouth: 'smile', mk: 1.25, noblink: 1, big: 1.08, pupil: 0.72, browUp: 0.4 };
const cook = (w, t, o = {}) => { const a = t * 3.1, x = 2.42 + 0.06 * Math.cos(a), z = -2.86 + 0.05 * Math.sin(a), h = V(x, 1.34, z + 0.1); act(C.it, t, { at: [2.36, 0, -2.3], ry: PI + (o.ry || 0), still: 1, lean: 0.1, twist: o.twist || 0, world: { 1: h, [-1]: V(2.12, 1.02, -2.56) }, curl: { 1: 0.8, [-1]: 0.6 }, head: o.head || [0.22, 0, 0] }, { ...IT, look: o.look || [0, -0.4], ...(o.face || {}) }); K.put(K.also('home', C.ladle), [x - 0.005, 1.06, z], [0.32, 0, 0.12 * Math.cos(a)]); K.put(K.also('home', C.steam), [2.42, 1.1, -2.86]); C.steam.up(t, 1, 0.9); };
const pet = (t, at, ry, o) => K.LIFE.dog('home', t, at, ry, o), barks = (t, L) => Math.max(0, ...L.map((x) => (t < x ? 0 : Math.exp(-(t - x) * 11))));
const POUND = [0.12, 0.42, 0.72, 1.26, 1.5, 1.74], KNOCK = [0.89, 0.62, 0.35].map((x) => S('b3') - x), BANG = [-0.42, -0.2, 0.45, 1.04, 1.24, 1.44, 1.64].map((x) => S('c1') + x);
export const CUES = { POUND, KNOCK, BANG };
const beat = (t, L, d = 0.11) => Math.max(0, ...L.map((x) => (t < x - 0.07 || t > x + d * 2.4 ? 0 : t < x ? (t - x + 0.07) / 0.07 : Math.exp(-(t - x) / d * 1.6))));
const knockPose = (t, L) => { const b = beat(t, L); return { hand: { 1: [0.16, 1.5, lerp(0.3, 0.52, b)], [-1]: [-0.2, 1.42, 0.46] }, curl: { 1: 1, [-1]: 0.05 }, elbow: { 1: [0.8, -0.6, -0.3] }, lean: 0.08 + 0.07 * b }; };
const WET = { mouth: 'sad', brow: -0.9, wet: 1, worry: 0.6, big: 1.06 };

// ---- 1. the rule ---------------------------------------------------------------------------------------------------------------------------------
shot(0, 'home', 'she knocks in the rain', (w, t, k, cam, u) => {
  use('home', [C.mom, C.it]); outN(w, t); door(w, 0, 1, 0, 0.35 * beat(t, POUND), t); rain(w, t); cook(w, t);
  act(C.mom, t, { at: [-4.75, 0, 0.42], ry: PI / 2, ...knockPose(t, POUND), head: [-0.08, -0.85 * smooth(1.05, 0.7, t), 0], shiver: 0.8 }, { ...WET, mouth: beat(t, POUND, 0.2) > 0.4 ? 'O' : 'cry', tear: 0.5 });
  cm(cam, k, { tg: [-4.62, 1.45, 0.45], tg2: [-4.5, 1.2, 0.0], yaw: [-0.32, -1.0], pitch: [3, 8], dist: [1.9, 4.4], fov: 46, e: (x) => smooth(0.4, 1, x) }); hand(cam, t); shake(cam, t, 0.5 * beat(t, POUND)); return { vignette: 0.42, bloom: 0.45 };
});
shot(Wd('a1', 7) - 0.12, 'home', 'the handle', (w, t, k, cam, u) => {
  use('home', [C.boy]); inN(w, t, V(-3.5, 0, 0.6), 2.4); w.home.L.pt2.position.set(-2.6, 1.7, 1.5); w.home.L.pt2.intensity = 2.5; door(w, 0, 1, 0, 1, t); const q = smooth(0.15, 0.5, u), b = smooth(0.62, 0.78, u);
  act(C.boy, t, { at: [-3.5 + 0.1 * b, 0, -0.12], ry: -PI / 2, lean: 0.16 - 0.16 * b, world: { [-1]: V(lerp(-3.6, lerp(-3.82, -3.62, b), q), lerp(0.75, lerp(1.03, 0.95, b), q), 0.08) }, curl: { [-1]: lerp(0.1, 0.25, b) }, head: [-0.1, lerp(0.55, 0.95, b), 0.12] }, { mouth: b > 0.5 ? 'O' : 'o', big: 1.14, pupil: 0.72, brow: -0.8, look: [0.1, 0.25], noblink: 1 });
  cm(cam, k, { tg: [-3.58, 1.06, -0.05], yaw: [0.34, 0.2], pitch: [3, 0], dist: [2.1, 1.6], fov: 44, e: lin }); hand(cam, t, 1.4); shake(cam, t, 0.22); return { vignette: 0.45, ...K.focus(cam, C.boy, 0.35) };
});
shot(S('a2') - 0.08, 'home', 'Mom is already home', (w, t, k, cam, u) => {
  use('home', [C.boy, C.it]); inN(w, t, V(0.5, 0, -0.8), 4.2); door(w, 0, 1, 0, 0, t); rainWin(w, t); const q = smooth(0.15, 0.5, u), b = smooth(0.7, 1.15, u); cook(w, t, { head: [0.08, 1.25 * b, 0.05 * b], look: [0.35 * b, 0], twist: 0.4 * b });
  act(C.boy, t, { at: [-3.0, 0, 0.0], ry: -PI / 2 + 0.6, twist: 0.55 * q, head: [-0.05, 0.95 * q, 0] }, { mouth: 'o', big: 1.1, brow: -0.6, look: [0.8 * q, 0.1], noblink: 1 });
  fly(cam, k, { at: [-3.0, 1.12, 2.0], at2: [-0.75, 1.4, 0.35], tg: [-2.75, 1.02, 0.0], tg2: [2.3, 1.4, -2.35], fov: [44, 30], e: sm(0.14, 0.62) }); hand(cam, t); return { vignette: 0.42 };
});

// ---- 2. three knocks -------------------------------------------------------------------------------------------------------------------------------
const draw = (t, o = {}) => { const h = [-0.36 + 0.05 * Math.sin(t * 9), 0.85, 0.78 + 0.05 * Math.cos(t * 6.3)]; act(C.boy, t, { at: [-0.72, 0, 0.75], ry: PI / 2, ...sit(C.boy, t), lean: 0.24, world: { 1: o.stop ? V(-0.4, 0.84, 0.92) : V(...h), [-1]: V(-0.42, 0.83, 0.55) }, curl: { 1: 0.8, [-1]: 0.15 }, head: o.head || [0.38, 0, 0.06], twist: o.twist || 0 }, o.face || { mouth: 'smile', look: [0, -0.7] }); K.also('home', C.crayon); K.hold(C.crayon, C.boy, 1, [0, -0.07, 0.02], [0.5, 0, 0.3]); };
shot(S('b1') - 0.12, 'home', 'Mom was making dinner', (w, t, k, cam, u) => {
  use('home', [C.boy, C.it]); inN(w, t, V(0.6, 0, -0.4), 4.4); door(w, 0, 1, 0, 0, t); rainWin(w, t); cook(w, t); draw(t); pet(t, [-0.15, 0, 1.95], 2.5, { sit: 0.9, wag: 0.15, look: [-0.05, 0.1] });
  cm(cam, k, { tg: [0.15, 0.95, 0.1], tg2: [0.5, 0.98, -0.4], yaw: [-0.5, -0.3], pitch: [13, 7], dist: [4.9, 4.4], fov: 46 }); hand(cam, t); return { vignette: 0.32 };
});
shot(S('b2') - 0.08, 'home', 'three knocks', (w, t, k, cam, u) => {
  use('home', [C.boy, C.it]); inN(w, t, V(-1.8, 0, 0.5), 3.6); door(w, 0, 1, 0, 0.6 * beat(t, KNOCK), t); cook(w, t); const q = smooth(KNOCK[0] + 0.06, KNOCK[0] + 0.36, t), j = t - KNOCK[0] - 0.04; draw(t, { stop: j > 0, head: [lerp(0.38, -0.05, q), 1.3 * q, 0], twist: 0.55 * q, face: j > 0 ? { mouth: 'o', big: 1.1, look: [0.7, 0], browUp: 0.8, noblink: 1 } : undefined }); pet(t, [-1.75, 0, 0.0], -1.4, { wag: 0.1, bark: barks(t, [S('b3') - 0.47, S('b3') - 0.23]), hop: hop(t - S('b3') + 0.49, 0.06, 0.2), look: [0, 0] });
  fly(cam, k, { at: [1.15, 1.5, 1.35], at2: [0.45, 1.4, 1.2], tg: [-1.6, 0.92, 0.55], tg2: [-2.6, 0.98, 0.4], fov: 46, e: sm(0.3, 0.9) }); hand(cam, t); shake(cam, t, 0.5 * beat(t, KNOCK)); return { vignette: 0.36 };
});
shot(S('b3') - 0.1, 'home', 'through the peephole', (w, t, k, cam, u) => {
  use('home', [C.mom, C.gift, C.hole].filter(Boolean)); outN(w, t); door(w, 0, 1, 0, 0, t); w.home.door.position.x = 40; rain(w, t, [-8, 0, 0.4], 6, 9); const g = smooth(1.2, 1.6, u);
  act(C.mom, t, { at: [-5.02, 0, 0.42], ry: PI / 2 + 0.05, shiver: 1, hand: { 1: [0.3, 1.12, 0.12], [-1]: [-0.1, 1.22, 0.26] }, curl: { 1: 0.7, [-1]: 0.35 }, head: [0.02, 0.1 * Math.sin(t * 1.4), 0.07] }, { mouth: talk('b3', t, u < 1.2 ? 'smile' : 'sad'), brow: -0.8, wet: 1, big: 1.06, worry: 0.4, look: [0, 0.05] });
  K.put(C.gift, [-5.15, 1.0, 0.02], 0.4); fly(cam, k, { at: [-4.02, 1.52, 0.42], tg: [-5.0, 1.44, 0.42 - 0.0 * g], fov: [76, 68], e: lin }); hand(cam, t, 0.7); K.peep('home', cam, 0.36); return { vignette: 0.5, sat: 0.95 };
});
shot(S('b4') - 0.06, 'home', 'right behind me', (w, t, k, cam, u) => {
  use('home', [C.boy, C.it]); inN(w, t, V(-3.0, 0, 0.4), 2.6, { lI: 5 }); w.home.L.pt2.position.set(-3.7, 0.9, 1.3); w.home.L.pt2.intensity = 2.2; door(w, 0, 1, 0, 0, t); const a = Wd('b4', 4), q = smooth(a - 0.05, a + 0.85, t);
  act(C.boy, t, { at: [-3.18, 0, 0.42], ry: -PI / 2, lean: 0.02, head: [lerp(-0.1, -0.5, smooth(a + 0.4, a + 1.0, t)), 0, 0], hand: { 1: [0.12, 0.66, 0.14], [-1]: [-0.12, 0.64, 0.14] }, curl: { 1: 0.7, [-1]: 0.7 } }, { mouth: t > a + 0.3 ? 'wobble' : 'o', big: 1.12, pupil: 0.7, brow: -0.9, look: [0, t > a + 0.4 ? 0.7 : 0.1], noblink: 1 });
  act(C.it, t, { at: [-2.72, 0, 0.42], ry: -PI / 2, still: 1, lean: 0.12, head: [0.3 * q, 0, 0.12 * q], hand: { 1: [0.26, 0.86, 0.16], [-1]: [-0.24, 0.84, 0.16] }, curl: { 1: 0.8, [-1]: 0.8 } }, { ...IT, look: [0, -0.5] });
  fly(cam, q, { at: [-3.93, 0.98, 0.42], at2: [-3.9, 1.22, 0.5], tg: [-3.18, 0.98, 0.42], tg2: [-2.8, 1.5, 0.42], fov: 52, e: lin }); hand(cam, t); return { vignette: 0.5, ...K.focus(cam, q < 0.5 ? C.boy : C.it, 0.45) };
});
shot(S('b5') - 0.08, 'home', 'and she smiled', (w, t, k, cam, u) => {
  use('home', [C.it]); const fl = 1 - 0.5 * bolt(t) - 0.35 * (noise1(t * 13) > 0.35 ? 1 : 0); inN(w, t, V(-2.7, 1, 0.4), 1.8, { lI: 5 * fl, hI: 0.75, kI: 0.75 }); w.home.L.pt2.position.set(-3.5, 0.75, 0.9); w.home.L.pt2.color.set(0xffb070); w.home.L.pt2.intensity = 3.0; const a = Wd('b5', 5), q = smooth(a, a + 0.9, t);
  act(C.it, t, { at: [-2.72, 0, 0.42], ry: -PI / 2, still: 1, lean: 0.2 + 0.1 * q, head: [0.32, 0, 0.1 + 0.2 * q], hand: { 1: [0.26, 0.86, 0.16], [-1]: [-0.24, 0.84, 0.16] } }, { ...IT, mouth: q > 0.05 ? 'smile' : talk('b5', t, 'smile'), mk: 1.2 + 0.75 * q, pupil: 0.72 - 0.25 * q, big: 1.08 + 0.12 * q, look: [0, -0.35] });
  cm(cam, k, { tg: [-2.83, 1.5, 0.42], yaw: [-PI / 2 + 0.2, -PI / 2 + 0.02], pitch: [-24, -12], dist: [1.08, 0.9], fov: [52, 42], e: sm(0, 1) }); hand(cam, t); return { vignette: 0.62, sat: 0.92 };
});

// ---- 3. the night ------------------------------------------------------------------------------------------------------------------------------------
shot(S('c1') - 0.18, 'home', 'the knocking got louder', (w, t, k, cam, u) => {
  use('home', [C.boy]); inN(w, t, V(-3.4, 0, 0.6), 2.8); const b = beat(t, BANG); door(w, 0.035 * b, 1, 0, 1.6 * b + 0.3, t);
  act(C.boy, t, { at: [-3.5 + 0.09 * b, 0, 0.55], ry: -PI / 2, lean: 0.34 - 0.2 * b, foot: { [-1]: [-0.1, 0, 0.0, 0], 1: [0.1, 0, -0.3, 0.6] }, world: { [-1]: V(-3.93, 0.82, 0.36), 1: V(-3.93, 0.82, 0.76) }, curl: { [-1]: 0, 1: 0 }, head: [-0.1, 0.95, 0.1] }, { mouth: b > 0.45 ? 'O' : 'grit', big: 1.15, pupil: 0.65, brow: -0.9, wet: 1, noblink: 1 });
  pet(t, [-3.12, 0, -0.25], -1.25, { bark: barks(t, [1.1, 1.38, 1.66].map((x) => S('c1') + x)), hop: hop(Math.max(0, t - S('c1')) % 0.42, 0.06, 0.2), wag: 0 });
  cm(cam, k, { tg: [-3.62, 0.98, 0.42], yaw: [0.5, 0.22], pitch: [2, 10], dist: [2.9, 2.3], fov: 46, e: lin }); shake(cam, t, 0.95 * b + 0.12); return { vignette: 0.4 };
});
shot(Wd('c1', 4) - 0.14, 'home', "it's so cold", (w, t, k, cam, u) => {
  use('home', [C.mom]); outN(w, t, V(-4.8, 0, 0.6), 2.4); door(w, 0, 1, 0, 0, t); rain(w, t, [-7.4, 0, -1.6], 6, 8);
  act(C.mom, t, { at: [-4.62, 0, 0.42], ry: PI / 2, lean: 0.2, shiver: 1.2, world: { [-1]: V(-4.13, 1.28, 0.2), 1: V(-4.13, 1.52, 0.68) }, curl: { [-1]: 0.05, 1: 0.1 }, head: [0.16, -0.72, -0.08] }, { ...WET, mouth: talk('c1', t, 'wobble'), open: 0.72, tear: clamp(0.2 + u * 0.6), look: [0.2, -0.4] });
  cm(cam, k, { tg: [-4.42, 1.42, 0.5], yaw: [-0.18, -0.4], pitch: [2, 5], dist: [1.95, 1.5], fov: 40 }); hand(cam, t); return { vignette: 0.45, bloom: 0.45, ...K.focus(cam, C.mom, 0.4) };
});
shot(S('c2') - 0.1, 'home', 'the second lock', (w, t, k, cam, u) => {
  use('home', [C.boy, C.stool]); K.put(C.stool, [-3.52, 0, 0.24], -PI / 2 + 0.1); inN(w, t, V(-3.6, 0.6, 0.2), 1.8); w.home.L.pt2.position.set(-2.9, 2.0, -1.2); w.home.L.pt2.intensity = 0.8; const q = smooth(Wd('c2', 5) - 0.28, Wd('c2', 5) + 0.12, t); door(w, 0, 1, q, 0.5 * (1 - q), t); const h = V(-3.86 + 0.0, 1.6 + 0.035 * Math.cos(q * PI / 2), 0.02 + 0.035 * Math.sin(q * PI / 2));
  act(C.boy, t, { at: [-3.6, 0.475, 0.16], ry: -PI / 2, lean: 0.16, world: { [-1]: h }, hand: { 1: [0.2, 0.4, 0.06] }, curl: { [-1]: 0.75, 1: 0.5 }, head: [-0.05, -0.5, 0] }, { mouth: 'wobble', brow: -1, wet: 1, big: 1.1, look: [0, 0.6], tear: 0.4 * q });
  cm(cam, k, { tg: [-3.8, 1.56, 0.04], tg2: [-3.7, 1.5, 0.12], yaw: [PI - 0.5, PI - 0.3], pitch: [4, 0], dist: [1.1, 1.7], fov: 42, e: sm(0.4, 1) }); hand(cam, t); shake(cam, t, 0.35 * hit(t, Wd('c2', 5) + 0.02, 0.2)); return { vignette: 0.45 };
});
shot(S('c3') - 0.4, 'home', 'she cried all night', (w, t, k, cam, u) => { // the wall seen edge on: rain and Mom on the left, the boy on the right
  const cut = Wd('c3', 4) - 0.09, gone = t > cut, q = smooth(cut, cut + 0.9, t), L = w.home.L; w.home.open = false; use('home', [C.boy, C.it, ...(gone ? [] : [C.mom])]); L.room('night', 'dawn', q * 0.8); L.sunAt(-0.5, 40, V(-4, 0, 0.6), 3); L.hemi.intensity += bolt(t) * 1.6; L.pt2.position.set(-3.0, 1.5, 1.3); L.pt2.intensity = 2.2 * (1 - q); door(w, 0, 1, 1); if (!gone) { K.also('home', C.rain); C.rain.fall(t, [-6.3, 0, 0.6], 4.6, 5, 6, -0.18, (x, y, z) => x < -4.2 && (x < -5.75 || z < -0.75 || z > 1.55)); }
  if (!gone) act(C.mom, t, { at: [-4.42, 0, 0.62], ry: -PI / 2, ...huddle(C.mom), shiver: 1, head: [0.42, 0.75, 0.05] }, { ...WET, mouth: 'cry', tear: 0.8, open: 0.3 });
  act(C.boy, t, { at: [-3.68, 0, 0.62], ry: PI / 2, ...huddle(C.boy), head: [lerp(0.38, 0.1, q), -0.75, 0], shiver: 0.3 * (1 - q) }, { mouth: gone ? 'o' : 'wobble', brow: -1, wet: 1, tear: 0.5, open: 1, look: [-0.2, gone ? 0.2 : -0.4] }); pet(t, [-2.95, 0, 0.75], -1.25, { sit: 0.9, wag: 0.1, look: [0.15, 0] }); act(C.it, t, { at: [0.6, 0, -2.0], ry: -1.2, still: 1 }, IT);
  cm(cam, k, { tg: [-3.98, 0.82, 0.5], yaw: [0.012, 0.0], pitch: [5, 3], dist: [4.4, 3.8], fov: 42 }); hand(cam, t, 0.6); return { vignette: 0.4, flash: 0.25 * hit(t, cut - 0.03, 0.3) };
});

// ---- 4. the morning ------------------------------------------------------------------------------------------------------------------------------------
const CK = [-5.0, 0.005, 0.42];
shot(S('d1') - 0.12, 'home', 'a cake on the step', (w, t, k, cam, u) => {
  use('home', [C.boy, C.cake, C.card]); dawn(w); const q = easeOut(clamp((u - 0.12) / 0.7)); door(w, 1.75 * q, 0, 0); K.put(C.cake, CK, 0.3); C.cake.burn(t, 0); K.put(C.card, [-4.66, 0.004, 0.8], [0, -PI / 2 + 0.1, 0]);
  act(C.boy, t, { at: [-3.62 - 0.2 * smooth(0.5, 1.2, u), 0, 0.42], ry: -PI / 2, ...(u > 0.5 && u < 1.2 ? walk(C.boy, 0.2 * smooth(0.5, 1.2, u), 0.3) : {}), head: [lerp(-0.1, 0.48, smooth(0.75, 1.1, u)), 0, 0] }, { mouth: u > 0.95 ? 'o' : 'soft', look: [0, -0.8 * smooth(0.8, 1.1, u)], big: 1 + 0.12 * smooth(0.9, 1.1, u), brow: -0.4 });
  cm(cam, k, { tg: [-4.75, 0.32, 0.42], tg2: [-4.55, 0.62, 0.42], yaw: [-PI / 2 - 0.42, -PI / 2 + 0.1], pitch: [6, 13], dist: [1.55, 2.7], fov: 44, e: sm(0, 1) }); hand(cam, t); return { bloom: 0.5 };
});
shot(S('d2') - 0.1, 'home', 'it was my birthday', (w, t, k, cam, u) => {
  use('home', [C.boy, C.cake, C.card]); dawn(w, V(-4.8, 0, 0.4), 2); door(w, 1.75, 0, 0); K.put(C.cake, CK, 0.3); C.cake.burn(t, 0); const q = smooth(0.05, 0.7, u);
  act(C.boy, t, { at: [-4.28, 0, 0.42], ry: -PI / 2, ...kneel(C.boy, 1), lean: 0.35, world: { 1: V(lerp(-4.52, -4.62, q), lerp(0.26, 0.42, q), lerp(0.76, 0.66, q)), [-1]: V(-4.62, 0.2, 0.2) }, curl: { 1: 0.7 }, head: [0.42, 0, 0] }, { mouth: 'soft', brow: -0.8, wet: 1, look: [0, -0.9] }); const h = handW(C.boy, 1), a = 0.35 + 0.65 * q; C.card.root.rotation.order = 'YXZ'; K.put(C.card, [h.x - 0.085, h.y - 0.095 * a, h.z - 0.07], [a, -PI / 2 + 0.1, 0]);
  cm(cam, k, { tg: [-4.78, 0.42, 0.44], yaw: [-PI / 2 - 0.5, -PI / 2 + 0.1], pitch: [24, 11], dist: [2.3, 1.9], fov: 42 }); hand(cam, t); return { bloom: 0.5 };
});
shot(Wd('d2', 4) - 0.1, 'home', 'Mom had gone out to get it', (w, t, k, cam, u) => { // the evening before: she comes home, the box in her arms, and finds no key
  use('home', [C.mom, C.gift]); outN(w, t, V(-6.4, 0, 0.4), 3); w.home.L.pt2.intensity = 3; door(w, 0, 0, 0); rain(w, t, [-8.4, 0, 0.4], 6, 9); const x = -8.0 + Math.min(u, 1.0) * 1.7, z = 0.42, sp = u < 1.0;
  act(C.mom, t, { at: [x, -0.16 + 0.15 * smooth(-6.6, -6.2, x), z], ry: PI / 2, ...(sp ? walk(C.mom, u * 1.7, 0.75) : {}), hand: { [-1]: [-0.13, 1.04, 0.3], 1: [0.13, 1.04, 0.3] }, curl: { 1: 0.5, [-1]: 0.5 }, head: [0.1 * Math.sin(t * 5), 0, 0.05] }, { mouth: 'grin', open: u < 0.7 ? 0 : 1, shut: 'happy' }); const h = headW(C.mom); K.put(C.gift, [x + 0.36, h.y - 0.6, z], 0);
  fly(cam, k, { at: [-4.35, 1.25, 1.0], at2: [-4.5, 1.35, 0.85], tg: [-7.4, 1.05, 0.4], tg2: [-6.4, 1.25, 0.42], fov: 44, e: lin }); hand(cam, t); return { ...MEMORY, bloom: 0.55 };
});
shot(S('e1') - 0.1, 'home', 'the dog knew', (w, t, k, cam, u) => {
  use('home', [C.it]); const L = w.home.L; L.room('dark', 'dawn', 0.35); L.sunAt(-1.2, 30, V(1, 0, -1), 3); L.pt2.position.set(2.0, 1.2, -2.6); L.pt2.intensity = 2.0; door(w, 1.75, 0, 0); cook(w, t); const b = 0.45 * smooth(0.9, 2.0, u); K.LIFE.dog('home', t, [0.72 - b * 0.75, 0, -0.62 + b * 0.62], 2.28, { run: b > 0.01 && b < 0.44 ? 0.4 : 0, freq: 2.2, bark: barks(u, [0.42, 0.95]) * 0.8, wag: 0, look: [0.12, 0] });
  fly(cam, k, { at: [2.28, 0.34, -1.72], at2: [2.0, 0.4, -1.55], tg: [0.72, 0.38, -0.55], tg2: [0.3, 0.4, -0.2], fov: 46, e: lin }); hand(cam, t); return { vignette: 0.48, ...K.focus(cam, V(0.5, 0.4, -0.4), 0.3) };
});
shot(S('e2') - 0.1, 'home', 'it never blinked', (w, t, k, cam, u) => {
  use('home', [C.it]); const L = w.home.L; L.room('dark', 'night', 0.2, { lI: 0, hI: 0.8 }); L.sunAt(-1.35, 22, V(2.2, 1, -2.4), 1.6); L.pt2.position.set(2.25, 1.02, -2.72); L.pt2.color.set(0x7ab8ff); L.pt2.intensity = 1.6; const q = smooth(0.35, 1.5, u); cook(w, t, { head: [lerp(0.22, 0.0, q), 1.25 * q, 0.1 * q], look: [0.35 * q, 0], face: { mk: 1.25 + 0.35 * q, pupil: 0.6 } });
  cm(cam, k, { tg: [2.36, 1.46, -2.36], yaw: [-1.55, -1.72], pitch: [0, 3], dist: [1.7, 0.92], fov: 40, e: sm(0, 1) }); hand(cam, t); return { vignette: 0.62, sat: 0.9 };
});
shot(S('e3') - 0.1, 'home', 'the wrong one', (w, t, k, cam, u) => {
  use('home', [C.boy, C.cake, C.it]); dawn(w, V(-4.3, 0.5, 0.4), 2, 1, { hI: 1.0 }); door(w, 1.75, 0, 0); act(C.it, t, { at: [0.4, 0, -0.6], ry: -PI / 2 - 0.25, still: 1 }, IT); const q = smooth(0.3, 1.0, u);
  act(C.boy, t, { at: [-4.12, 0, 0.42], ry: -PI / 2, hand: { [-1]: [-0.2, 0.6, 0.3], 1: [0.2, 0.6, 0.3] }, curl: { 1: 0.3, [-1]: 0.3 }, head: [lerp(0.3, -0.06, q), 0, 0], shiver: 0.7 * q }, { mouth: q > 0.4 ? 'cry' : 'soft', brow: -1, wet: 1, tear: 0.8 * q, big: 1 + 0.18 * q, pupil: 1 - 0.4 * q, look: [0, lerp(-0.8, 0, q)], noblink: 1 }); K.put(C.cake, [-4.44, 0.6, 0.42], 0.3); C.cake.burn(t, 0);
  const d = lerp(2.6, 1.05, ease(k)); cm(cam, 0, { tg: [-4.2, 0.98, 0.42], yaw: -PI / 2, pitch: 4, dist: d, fov: 2 * 57.3 * Math.atan(0.72 / d) }); hand(cam, t); return { vignette: 0.5 }; // the room behind him stretches away
});

// ---- 5. close the door -----------------------------------------------------------------------------------------------------------------------------------
shot(S('f1') - 0.18, 'home', 'right behind me again', (w, t, k, cam, u) => {
  use('home', [C.boy, C.cake, C.it]); dawn(w, V(-4.3, 0.5, 0.4), 2, 1, { hI: 0.95 }); door(w, 1.75, 0, 0); const q = smooth(0.1, 1.55, u), x = lerp(-0.6, -3.42, q);
  act(C.boy, t, { at: [-4.12, 0, 0.42], ry: -PI / 2, hand: { [-1]: [-0.2, 0.6, 0.3], 1: [0.2, 0.6, 0.3] }, curl: { 1: 0.3, [-1]: 0.3 }, head: [-0.04, 0, 0], shiver: 0.6 }, { mouth: 'wobble', brow: -1, wet: 1, tear: 0.8, big: 1.16, pupil: 0.62, look: [0.75 * smooth(0.6, 0.9, u), 0], noblink: 1 }); K.put(C.cake, [-4.44, 0.6, 0.42], 0.3); C.cake.burn(t, 0);
  act(C.it, t, { at: [x, 0, 0.3], ry: -PI / 2, still: 1, ...walk(C.it, (x + 0.6) * -1, 0.5, { arms: 0.15 }), head: [0.12, 0, 0.12] }, IT);
  fly(cam, k, { at: [-5.35, 1.05, 0.62], at2: [-5.2, 1.22, 0.78], tg: [-4.1, 0.98, 0.42], tg2: [-3.9, 1.1, 0.36], fov: 46, e: lin }); hand(cam, t); return { vignette: 0.5, ...K.focus(cam, C.boy, 0.35 * (1 - q)) };
});
shot(S('f2') - 0.1, 'home', 'close the door, sweetie', (w, t, k, cam, u) => {
  use('home', [C.boy, C.cake, C.it]); dawn(w, V(-4.2, 0.8, 0.4), 1.7, 1, { hI: 0.95 }); door(w, 1.75, 0, 0); const q = smooth(0, 0.45, u);
  act(C.boy, t, { at: [-4.12, 0, 0.42], ry: -PI / 2, hand: { [-1]: [-0.2, 0.6, 0.3], 1: [0.2, 0.6, 0.3] }, head: [-0.02, 0, 0], shiver: 1, jolt: u - 0.3, hop: 0.02 }, { mouth: u > 0.3 ? 'cry' : 'wobble', brow: -1, wet: 1, tear: 0.95, big: 1.2, pupil: 0.55, look: [0.8, 0.2], noblink: 1 }); K.put(C.cake, [-4.44, 0.6, 0.42], 0.3); C.cake.burn(t, 0);
  act(C.it, t, { at: [-3.6, 0, 0.24], ry: -PI / 2, still: 1, lean: 0.62 * q, hipZ: -0.05, head: [-0.3 * q, 0.1, 0.14], world: { 1: V(-4.1, 0.8, 0.31).add(V(0.12 * (1 - q), 0.42 * (1 - q), -0.16 * Math.sin(PI * q))), [-1]: V(-4.06, lerp(1.25, 0.82, q), 0.54 + 0.16 * Math.sin(PI * q)) }, curl: { 1: 0.45, [-1]: 0.45 } }, { ...IT, mouth: talk('f2', t, 'smile'), mk: 1.6, look: [0, 0] });
  cm(cam, k, { tg: [-4.06, 1.06, 0.38], tg2: [-4.02, 1.08, 0.36], yaw: [-PI / 2 - 0.1, -PI / 2 + 0.06], pitch: [-1, 1], dist: [1.75, 1.36], fov: 42, e: lin }); hand(cam, t); return { vignette: 0.6 };
});
shot(Wd('f2', 3) - 0.12, 'home', 'the door shuts', (w, t, k, cam, u) => { // the last hit: the door closes by itself, both locks turn, and the dog is outside
  use('home', [C.boy, C.cake, C.it].filter((q) => q !== C.boy || u < 0.85)); dawn(w, V(-5, 0, 0.6), 3.2); const q = easeIn(clamp((u - 0.2) / 0.54)); door(w, 1.75 * (1 - q), smooth(0.95, 1.05, u), smooth(1.25, 1.35, u)); const f = clamp((u - 0.05) / 0.32);
  const bx = -4.12 + 1.45 * smooth(0.04, 0.72, u), up = smooth(0.02, 0.2, u), rz = lerp(lerp(0.3, 0.46, up), 0.2, smooth(0.34, 0.52, u)), rx = lerp(0.2, 0.09, smooth(0.34, 0.52, u)); // she pulls him in by the shoulders; the cake falls out of his hands
  if (u < 0.85) { act(C.boy, t, { at: [bx, 0, 0.42], ry: -PI / 2, lean: -0.22 * up, shiver: 1, hand: { [-1]: [-rx, lerp(0.6, 0.8, up), rz], 1: [rx, lerp(0.6, 0.8, up), rz] }, curl: { 1: 0, [-1]: 0 } }, { mouth: 'cry', wet: 1, tear: 0.95, big: 1.2, brow: -1, pupil: 0.55, noblink: 1 });
    act(C.it, t, { at: [bx + 0.52, 0, 0.24], ry: -PI / 2, still: 1, lean: 0.62, hipZ: -0.05, head: [-0.3, 0.1, 0.14], world: { 1: V(bx + 0.02, 0.8, 0.31), [-1]: V(bx + 0.06, 0.82, 0.54) }, curl: { 1: 0.45, [-1]: 0.45 } }, { ...IT, mouth: 'smile', mk: 1.6, look: [0, 0] }); } else { const v = smooth(1.55, 2.05, u); act(C.it, t, u < 1 ? { at: [-2.53, 0, 0.24], ry: -PI / 2, still: 1, head: [0.15, 0, 0] } : { at: [-3.62, 0, lerp(-0.7, -1.55, v)], ry: -PI / 2, still: 1, head: [0.05, 0.12, 0.1] }, { ...IT, mk: 1.6, look: [0, -0.2] }); } // she looks out of the window
  K.put(C.cake, [lerp(-4.44, -4.7, f), Math.max(0.03, 0.6 - 0.62 * f * f), 0.42], [0, 0.3, 0.5 * Math.sin(Math.min(1, f) * PI) + 0.07 * Math.min(1, f)]); { const sq = 0.32 * smooth(0.95, 1, f) * (1 + 0.25 * Math.sin(Math.max(0, u - 0.37) * 34) * Math.exp(-Math.max(0, u - 0.37) * 9)); C.cake.root.scale.set(1 + 0.45 * sq, 1 - sq, 1 + 0.45 * sq); } C.cake.burn(t, 0); const d = smooth(0.2, 0.7, u); pet(t, [lerp(-5.3, -5.55, d), 0, lerp(0.95, 0.75, d)], PI / 2 - 0.25, { bark: barks(u, [1.5, 1.75]), sit: 0.3, wag: 0, look: [-0.25, 0] });
  cm(cam, k, { tg: [-4.6, 0.95, 0.5], tg2: [-4.2, 1.02, -0.42], yaw: [-PI / 2 - 0.28, -PI / 2 - 0.02], pitch: [6, 5], dist: [2.9, 5.1], fov: 46, e: sm(0.12, 0.72) }); hand(cam, t); shake(cam, t, 0.6 * hit(u, 0.74, 0.25)); return { vignette: 0.42, fade: smooth(DUR - 0.3, DUR - 0.02, t) };
});

// ---- always something alive in the room --------------------------------------------------------------------------------------------------------------------
const always = (w, t) => K.fish.swim(t);
for (const n of ['the handle', 'three knocks', 'right behind me', 'the knocking got louder', 'the second lock']) bg(n, (w, t) => { always(w, t); });
bg('Mom was making dinner', (w, t) => always(w, t));
bg('a cake on the step', (w, t, u) => { K.LIFE.flock('home', u, [-22, 11, -22], 0.4, 6, 1.3); K.LIFE.butterflies('home', t, [[-5.6, 0.55, 1.35, 0.5]]); pet(t, [-3.3, 0, 0.95], -PI / 2, { wag: 1, look: [0.1, 0] }); });
bg('it was my birthday', (w, t) => K.LIFE.butterflies('home', t, [[-4.35, 0.62, 1.12, 0.5]]));
bg('the wrong one', (w, t) => K.LIFE.petals('home', t, [-4.9, 0, 0.4], { w: 2.4, d: 3, h: 2.6, gain: 0.4 }));
bg('the door shuts', (w, t, u) => { K.LIFE.flock('home', u, [-16, 13, -30], 0.2, 6, 1.4); K.LIFE.leaves('home', t, [-5.3, 0, -1.4], { w: 1.8, d: 3.4, h: 2.6, gain: 0.35 }); });

const COVER = { set: 'home', run: (w, t, k, cam) => { // both Moms in one picture
  const tt = 1.3; use('home', [C.boy, C.it]); door(w, 1.95, 0, 0); { const L = w.home.L; L.room('dark', 'night', 0.2, { lI: 0, hI: 0.75 }); L.sun.color.set(0x9fc0ff); L.sunAt(-PI / 2 + 0.7, 34, V(-3.0, 0, 0.4), 2.6); L.sun.intensity = 2.0; L.pt2.position.set(-3.7, 0.75, 0.75); L.pt2.color.set(0xffb070); L.pt2.intensity = 0.9; } act(C.boy, tt, { at: [-3.2, 0, 0.42], ry: -PI / 2, head: [-0.12, 0.1, 0], hand: { 1: [0.13, 0.72, 0.15], [-1]: [-0.13, 0.7, 0.15] }, curl: { 1: 0.7, [-1]: 0.7 } }, { mouth: 'wobble', big: 1.25, pupil: 0.55, brow: -1, wet: 1, look: [0.3, 0.7], noblink: 1 });
  act(C.it, tt, { at: [-2.75, 0, 0.42], ry: -PI / 2, still: 1, lean: 0.3, head: [0.15, 0, 0.14], world: { 1: V(-3.27, 0.755, 0.235), [-1]: V(-3.27, 0.755, 0.605) }, curl: { 1: 0.3, [-1]: 0.3 } }, { ...IT, mk: 1.9, big: 1.2, pupil: 0.5, look: [0, 0] });
  cm(cam, 0, { tg: [-3.05, 1.33, 0.42], yaw: -PI / 2 + 0.05, pitch: -2, dist: 1.8, fov: 46 }); return { vignette: 0.55, bloom: 0.15, sat: 1.15, contrast: 1.1 }; } };
export const SHOTS = K.film({ cover: COVER }), DURATION = K.duration(), overlay = K.overlay([["THAT'S NOT", 0.112, '#ffffff'], ['MOM.', 0.222, '#ffe600']]);
