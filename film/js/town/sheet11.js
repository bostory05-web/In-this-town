// Cast and set sheet for Count to Ten: 0 cast, 1 heads, 2 the giant close, 3 the giant whole with the house, 4 the cottage, 5 the street, 6 the hill, 7 the clock, 8 from above, 9 red shoes
import * as THREE from 'three';
import { setInk, INK } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import * as X from './ten.js';
import { perform } from './act.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c'), PI = Math.PI;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([new FontFace('Anton', 'url(fonts/anton.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Luckiest Guy', 'url(fonts/luckiest.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Caveat', 'url(fonts/caveat700.woff2)').load().then((f) => document.fonts.add(f))].map((p) => p.catch((e) => console.error(e))));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 1400);
const ctx = () => ({ u: 1, t: 1, ry: 0, toW: (x, y, z) => new THREE.Vector3(x, y, z), level: () => 0 });
const add = (s, id, x, z = 0, ry = 0, face = 'calm', k = {}, par = s.scene) => { const p = makePerson(id); par.add(p.root); perform(p, ctx(), x, z, [[-9, { ry, face, ...k }]]); return p; };
const base = (n, R = 5) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, R, [-3.6, 5.5, 5.4]); setInk(4, 5, 0.003); INK.uBig.value = 0; return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const set = (s, g, o) => { s.scene.add(g); g.at?.(o || {}); return g; };
const giant = (s, x, z, ry, face, k = {}, id = 'gia') => { const g = new THREE.Group(); g.scale.setScalar(X.KG); g.position.set(x, 0, z); s.scene.add(g); INK.uBig.value = 1; s.scene.fog && (s.scene.fog.near = 300, s.scene.fog.far = 1200); const p = makePerson(id); X.dress(p); p.hd = 1; g.add(p.root); perform(p, ctx(), 0, 0, [[-9, { ry, face, ...k }]]); return p; };
const S = [
  () => { const s = base('noon'); ['fox', 'gma', 'gma8', 'gpa', 'gia', 'gib', 'mayorT', 'copA', 'copB', 'cookT', 'teachT'].forEach((n, i) => add(s, n, (i - 5) * 0.72)); return see(s, [0, 1.25, 8], [0, 0.92, 0], 24); },
  () => { const s = base('noon'); ['fox', 'gma', 'gma8', 'gpa', 'gia'].forEach((n, i) => [0, 0.9, PI].forEach((a, j) => { const p = add(s, n, (i - 2) * 0.72, 0, a); p.root.position.y += 1.62 - j * 0.72 - p.P.H; })); return see(s, [0, 0.72, 6.4], [0, 0.72, 0], 18); },
  () => { const s = base('noon'); [['shock', -0.62], ['joy', 0], ['cry', 0.62]].forEach(([f, x]) => { const p = add(s, 'gia', x, 0, 0, f); X.dress(p); }); return see(s, [0, 1.0, 3.4], [0, 1.0, 0], 24); },
  () => { const s = base('tenday', 16); set(s, X.buildTen(), { hill: 0 }); giant(s, 0, -45, 0, 'happy'); return see(s, [0.6, 1.5, 13], [0, 8, -30], 62); },
  () => { const s = base('tenday', 5); const k = set(s, X.makeCottage(), { t: 3, door: 0 }); const q = X.makeRedShoes(); q.position.set(0.42, 0.115, 1.5); s.scene.add(q); return see(s, [3.6, 2.6, 9.6], [0, 1.9, 0], 40); },
  () => { const s = base('tenday', 14); set(s, X.buildTen()); add(s, 'fox', 0, 3, 0, 'sus'); return see(s, [0.3, 1.3, 7.4], [-0.3, 2.8, -20], 58); },
  () => { const s = base('tenday', 14); set(s, X.buildTen()); const k = set(s, X.makeCottage(), { t: 3 }); k.position.set(0, 9.2, -44); return see(s, [0, 4.2, -6], [0, 7.4, -44], 40); },
  () => { const s = base('tenday', 14); set(s, X.buildTen()); return see(s, [-4.2, 7.4, -15.6], [-5.3, 8.6, -25], 32); },
  () => { const s = base('tenday', 26); set(s, X.buildTen(), { crook: 1 }); return see(s, [16, 26, 24], [0, 1, -8], 52); },
  () => { const s = base('noon'); [0, 0.9, PI, -0.7].forEach((a, i) => { const p = add(s, 'fox', (i - 1.5) * 0.8, 0, a, ['calm', 'happy', 'calm', 'yell'][i]); }); return see(s, [0, 1.0, 5], [0, 0.6, 0], 26); },
  () => { const s = base('tenday', 2); const q = X.makeRedShoes(); s.scene.add(q); add(s, 'fox', 0.7, 0, -0.5, 'puzzled'); return see(s, [0.1, 0.6, 1.9], [0.3, 0.35, 0], 34); },
  () => { const s = base('noon', 6); [[-4.4, { c: 0.12 }, 0.6, 0.4], [0, { c: 0.05, t: [0, 0], s: 0.2 }, PI, 0], [4.4, { c: [0.1, 0.95, 1, 1], t: [0.9, 0.7] }, 0.7, 0.5]].forEach(([x, k, rx, ry]) => { const h = X.makeGHand(); h.at(k); h.position.set(x, 1.4, 0); h.rotation.set(rx, ry, 0); s.scene.add(h); }); return see(s, [0, 3.6, 12], [0, 1.4, 0], 40); },
  () => { const s = base('tenclass', 5); set(s, X.buildClass()); add(s, 'teachT', 0, -0.6, 0, 'scared', { hip: [0, -0.62, 0], hand: { 1: [0.1, 0.62, 0.3], [-1]: [-0.1, 0.62, 0.3] } }); add(s, 'fox', -0.9, 1.4, 2.7, 'calm'); return see(s, [0, 1.35, 4.6], [0, 1.2, -1], 48); },
  () => { const s = base('tennight', 5); set(s, X.buildBedT(), { lift: 0.5, tilt: 0.1 }); set(s, X.makeStars()); return see(s, [1.2, 2.6, 4.9], [0, 1.0, -1.4], 52); },
  () => { const s = base('tenday', 20); set(s, X.buildField()); set(s, X.makeTiny(), 0).position.set(0, 0, -2); giant(s, 0, -10, 0, 'joy', { hip: [0, -0.2, 0], foot: { 1: [0.16, 0.058, 0.1], [-1]: [-0.16, 0.058, 0.1] } }); add(s, 'fox', 1.4, 4, 2.9, 'happy'); return see(s, [1.5, 2.2, 14], [0, 8, -10], 62); },
  () => { const s = base('tengold', 20); set(s, X.buildField({ old: 1 })); const g = giant(s, 0, -10, 0, 'happy'); g.extra(0); ['gma8', 'sky1', 'kitT'].forEach((n, i) => add(s, n, (i - 1) * 1.2, 2.4, 0, 'joy')); return see(s, [0, 2.0, 12], [0, 7, -8], 62); },
  () => { const s = base('tenday', 20); const w = set(s, X.buildWoods(), 2); giant(s, 0, -9, 0, 'puzzled'); return see(s, [0, 3.2, 18], [0, 9, -8], 56); },
  () => { const s = base('noon', 4); const L = [['makeCan', -2.6, 0], ['makeBasket', -0.9, 0], ['makeTiny', 0.9, 0], ['makeTear', 2.2, 0.6], ['makeTin', -2.6, 1.8], ['makeLantern', -1.6, 1.6], ['makeLoaf', -0.6, 1.7]]; L.forEach(([k, x, y]) => { const o = X[k](); o.position.set(x, y, 0); if (y > 1.5) o.scale.setScalar(2.4); s.scene.add(o); }); const d = X.makeDinner(); d.position.set(3.9, 0, -1.4); d.scale.setScalar(0.8); s.scene.add(d); return see(s, [0.4, 1.7, 8], [0.4, 1.1, 0], 40); },
  () => { const s = base('tenday', 8); set(s, X.makeChalk()); add(s, 'fox', 2.9, 1.4, 3.6, 'puzzled'); const h = X.makeGHand(); h.at({ c: [0, 1, 1, 1], t: [0.9, 0.7] }); h.position.set(-3.4, 4.9, 2.3); h.rotation.set(0.5, 2.5, 0.2, 'YXZ'); s.scene.add(h); return see(s, [0.6, 2.9, 10], [0, 2.9, 0], 40); },
  () => { const s = base('tennight', 20); set(s, X.buildTen({ night: 1 }), { hill: 0 }); set(s, X.makeStars()); const p = giant(s, 6, -190, 0, 'calm', {}, 'gib'); p.root.parent.scale.setScalar(92); add(s, 'fox', 0.3, 4, 3, 'calm'); return see(s, [0, 1.5, 9], [0, 14, -40], 62); },
  () => { const s = base('tenday', 26); set(s, X.buildTen(), { hill: 0 }); const p = giant(s, 0, -12, PI, 'calm'); s.scene.updateMatrixWorld(true); const v = new THREE.Vector3(0, p.P.torso * 0.62, -p.P.w * 0.8).applyMatrix4(p.body.matrixWorld); const k = set(s, X.makeCottage(), { t: 3 }); k.position.set(v.x, v.y - 2.0, v.z + 2.1); return see(s, [8, 13, 14], [0, 12.4, -12], 60); },
];
const L = [], got = (i) => L[i] || (L[i] = S[i](), L[i]);
let cur = null; window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const i = Math.max(0, Math.min(S.length - 1, Math.round(t))); if (cur) { cur.scene.traverse((o) => { o.geometry?.dispose?.(); }); } cur = S[i](); cam.aspect = Wd / H; cam.updateProjectionMatrix(); r.setRenderTarget(null); r.toneMapping = 0; r.render(cur.scene, cam); } };
