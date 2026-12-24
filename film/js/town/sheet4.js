// Cast and set sheet for The Town With No Lies: 0 cast, 1 heads, 2 the house 0-12 storeys, 3 street, 4 den, 5 hall, 6 park, 7 castle, 8 props, 9 faces, 10 office
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import * as L from './lies.js';
import { FP, setFace2, perform } from './act.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c'), PI = Math.PI;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([new FontFace('Anton', 'url(fonts/anton.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Caveat', 'url(fonts/caveat700.woff2)').load().then((f) => document.fonts.add(f))].map((p) => p.catch((e) => console.error(e))));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 600);
const ctx = (s, u = 1) => ({ u, t: u, ry: 0, toW: (x, y, z) => new THREE.Vector3(x, y, z), level: () => 0 });
const add = (s, id, x, z = 0, ry = 0, face = 'calm', k = {}) => { const p = makePerson(id); s.scene.add(p.root); perform(p, ctx(s), x, z, [[-9, { ry, face, ...k }]]); return p; };
const base = (n, R = 5) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, R, [-3.6, 5.5, 5.4]); setInk(4, 5, 0.003); return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const put = (s, o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; s.scene.add(o); return o; };
const FAM = ['ollie', 'papa', 'mama', 'bea', 'nan'];
const S = [
  () => { const s = base('noon'); [...FAM, 'mayor', 'boss'].forEach((n, i) => add(s, n, (i - 3) * 0.66)); put(s, L.makeDog(), 2.6, 0, 0.3, 1, -0.7); return see(s, [0, 1.0, 6.4], [0.2, 0.9, 0], 28); },
  () => { const s = base('noon'); FAM.forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 2) * 0.62, 0, a); p.root.position.y += 1.6 - j * 0.62 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 18); },
  () => { const s = base('noon', 18); [[0], [1, 1], [2, 1, 1], [4, 1, 1], [7, 1, 1], [12, 1, 1]].forEach(([n, a, b], i) => { const h = put(s, L.makeHouse(), (i - 2.5) * 5.6, 0, 0); h.at({ n, chim: a, slide: b, t: i, bend: i === 4 ? 0.5 : 0 }); }); add(s, 'ollie', -14, 3); return see(s, [0, 9, 42], [0, 11, 0], 42); },
  () => { const s = base('gold', 9); s.scene.add(L.buildLane()); const h = put(s, L.makeHouse(), L.LOT.x, L.LOT.y, L.LOT.z, 1, L.LOT.ry); h.at({ n: 0 }); return see(s, [5.6, 2.2, -3.5], [-6.6, 2.2, -5.3], 60); },
  () => { const s = base('room'); s.scene.add(L.buildDen()); put(s, L.makeSofa(), 0, 0, -1.4); const d = put(s, L.makeDoor(), 2.38, 0, 0.82); d.swing(0.5); put(s, L.makeDinner(), 0, 0, 0.7); const st = put(s, L.makeStrip(), 1.3, 0, -1.89); st.at(0.5); const cr = put(s, L.makeCrack(), 0, 0, -1.892); cr.at(0.8); add(s, 'mama', 1.3, -0.6, -0.4); add(s, 'ollie', -1, 0.2); return see(s, [0, 1.5, 5.4], [0, 1.15, -1], 48); },
  () => { const s = base('room'); const h = L.makeHall(); s.scene.add(h); h.at(9.5); add(s, 'bea', 0.3, -1.5, 0, 'shock'); return see(s, [0, 1.3, 3.0], [0, 1.15, -4], 55); },
  () => { const s = base('noon', 8); s.scene.add(L.buildPark()); add(s, 'papa', 0, -0.2); put(s, L.makeDuck(), 0.9, 0.02, 1.2, 1, -1); put(s, L.makeDuck(0x9a7a5a), 1.4, 0.02, 1.5, 1, -1); put(s, L.makeBushSuit(), -1.6, 0, 0.3); return see(s, [0, 1.7, 7], [0, 1.2, -1], 48); },
  () => { const s = base('noon', 10); s.scene.add(L.buildCastleHill()); s.scene.add(put(s, L.makeCastle(), 0, 0, -4)); put(s, L.makeLectern(), 0, 0, 3.4); const m = add(s, 'mayor', 0, 2.9, 0, 'smug'); const h = L.makeTopHat(); h.position.y = 0.2; m.head.add(h); return see(s, [0, 1.6, 9], [0, 3.6, -2], 62); },
  () => { const s = base('room'); [L.makePlate(), L.makePot(), L.makeSoup(), L.makeSpoon(), L.makeLens(), L.makeBigCake(), L.makeKnit(), L.makeRocker(), L.makeCase(), L.makeBox(), L.makeSausages(), L.makeDog(), L.makeBird(), L.makeDuck(), L.makeDogHouse(), L.makeBushSuit(), L.makeBalcony(), L.makeTopHat()].forEach((o, i) => { put(s, o, (i % 6 - 2.5) * 0.85, 2.3 - (i / 6 | 0) * 1.1, 0, [14, 15, 7].includes(i) ? 0.6 : i === 16 ? 0.3 : 1, 0.4); o.at && i === 14 && o.at(3); }); return see(s, [0, 1.7, 7.4], [0, 1.45, 0], 30); },
  () => { const s = base('noon'), N = Object.keys(FP); N.forEach((n, i) => { const p = add(s, FAM[i % 5], (i % 7 - 3) * 0.5, 0, 0, n); p.root.position.y = 2.6 - (i / 7 | 0) * 0.56 - p.P.H; }); return see(s, [0, 1.35, 7], [0, 1.35, 0], 26); },
  () => { const s = base('spring', 7); s.scene.add(L.buildPark({ blossom: 1 })); put(s, L.makeOffice(), 0, 0, -1); const d = put(s, L.makeLeaf2(), -0.68, 0.2, -0.9); d.swing(-0.9); const p = add(s, 'papa', 0, 0.8, 0, 'sad', { hand: { [-1]: [-0.2, 1.0, 0.3], 1: [0.2, 1.0, 0.3] } }); put(s, L.makeBox(), 0, 0.95, 1.12); return see(s, [0, 1.7, 7], [0, 1.7, -1], 40); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
