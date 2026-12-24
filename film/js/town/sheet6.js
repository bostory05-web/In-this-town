// Cast and set sheet for Tomorrow's Newspaper: 0 cast, 1 heads, 2 plaza, 3 tower, 4 stop, 5 loft, 6 shaft, 7 school, 8 props, 9 pages, 10 plaza from above, 11 cat tree
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import * as L from './lies.js';
import * as Z from './lava.js';
import * as K from './forget.js';
import * as N from './paper.js';
import { FP, setFace2, perform } from './act.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c'), PI = Math.PI;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([new FontFace('Anton', 'url(fonts/anton.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Luckiest Guy', 'url(fonts/luckiest.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Caveat', 'url(fonts/caveat700.woff2)').load().then((f) => document.fonts.add(f))].map((p) => p.catch((e) => console.error(e))));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 600);
const ctx = (s, u = 1) => ({ u, t: u, ry: 0, toW: (x, y, z) => new THREE.Vector3(x, y, z), level: () => 0 });
const add = (s, id, x, z = 0, ry = 0, face = 'calm', k = {}) => { const p = makePerson(id); s.scene.add(p.root); perform(p, ctx(s), x, z, [[-9, { ry, face, ...k }]]); return p; };
const base = (n, R = 5) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, R, [-3.6, 5.5, 5.4]); setInk(4, 5, 0.003); return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const put = (s, o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; s.scene.add(o); return o; };
const S = [
  () => { const s = base('sunny'); ['milo', 'milo30', 'pops', 'ivy', 'inky', 'bather', 'postswim', 'post', 'cook', 'mayor2'].forEach((n, i) => add(s, n, (i % 5 - 2) * 0.72 + (i > 4 ? 0.36 : 0), i > 4 ? -1.2 : 0)); return see(s, [0, 1.3, 6.2], [0, 0.85, -0.4], 32); },
  () => { const s = base('sunny'); ['milo', 'milo30', 'pops', 'ivy', 'inky', 'bather', 'postswim'].forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 3) * 0.6, 0, a); p.root.position.y += 1.6 - j * 0.68 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 20); },
  () => { const s = base('sunny', 14); s.scene.add(N.buildPlaza()); const f = put(s, N.makeFntWater(), 0, 0, 0); f.at(2); add(s, 'inky', 0, N.TWR.z + 1.2).root.position.y = N.TWR.y; add(s, 'milo', -1.2, 3); return see(s, [0.6, 2.4, 10.5], [0, 4.6, -6], 62); },
  () => { const s = base('sunny', 8); s.scene.add(N.buildPlaza()); add(s, 'inky', 0, N.TWR.z + 1.2).root.position.y = N.TWR.y; return see(s, [2.5, 9.5, -3.5], [0, 10.8, N.TWR.z], 50); },
  () => { const s = base('sunny', 9); s.scene.add(N.buildStop()); const b = put(s, Z.makeBus({ plain: 1 }), 5.5, 0, 3.6); add(s, 'pops', -0.4, -0.3).root.position.y = 0.1; add(s, 'ivy', 0.9, 0.5).root.position.y = 0.1; return see(s, [0, 1.6, 7.5], [0, 1.4, 0], 50); },
  () => { const s = base('loft', 5); s.scene.add(N.buildLoft()); add(s, 'inky', -0.3, 0); add(s, 'milo', 0.7, 0.4); const p = put(s, N.makeDeskPage(), 0, N.DESK.y + 0.003, N.DESK.z + 0.06); put(s, N.makeCandle2(), -0.6, N.DESK.y, N.DESK.z); put(s, N.makeInkwell(), 0.45, N.DESK.y, N.DESK.z); put(s, N.makeKettle(), 1.9, 0, -1.8); return see(s, [0, 1.6, 4.6], [0, 1.4, -1.5], 55); },
  () => { const s = base('shaft', 5); s.scene.add(N.buildShaft()); const i = 12, a = i * N.SP.da; const q = add(s, 'milo', N.SP.r * Math.sin(a), N.SP.r * Math.cos(a), a + PI / 2); q.root.position.y = (i + 1) * N.SP.dy; return see(s, [0.2, 0.6, 0.2], [0, 9, 0.3], 70); },
  () => { const s = base('hall', 6); s.scene.add(N.buildSchool()); put(s, N.makeLever(), N.ALARM.x - 0.06, N.ALARM.y, N.ALARM.z, 1, -PI / 2); add(s, 'milo', 1.3, 1.6, PI / 2); const f = W.makeWater(3.8, 14, 2); s.scene.add(f); f.position.z = -2; f.at(1, 0.6); return see(s, [-0.6, 1.5, 5.0], [0.3, 1.3, -2], 58); },
  () => { const s = base('sunny'); const C = N.makeCow2(), kt = N.makeKitty(), k2 = N.makeKitty(); C.at({ sling: 1 }); k2.at({ mad: 1 }); const cp = N.makeCape(); cp.at(1); [C, kt, k2, N.makePotHat(), N.makeWSpoon(), cp, N.makeCart(), N.makeSuitcase(), N.makePin(), N.makePigeon(), N.makeUmb(), N.makeSnail(), N.makeGlobe(), N.makeKettle(), N.makeCandle2(), N.makeInkwell(), N.makeNightcap(), N.makePen(), N.makeLever(), N.makeFold('front')].forEach((o, i) => put(s, o, (i % 5 - 2) * 0.95, 2.3 - (i / 5 | 0) * 0.78, 0, [0.42, 1.2, 1.2, 0.9, 1.1, 0.8, 0.36, 1, 1.2, 1.5, 0.5, 1.8, 1, 0.6, 1.8, 2, 1.2, 2.4, 1.6, 1.3][i], [0.7, 0.2, 0.2, 0.3, 0.2, 0.4, 2.4][i] ?? 0.4)); return see(s, [0, 1.8, 7.4], [0, 1.35, 0], 30); },
  () => { const s = base('room'); ['front', 'swim', 'cow', 'love', 'dance', 'multi', 'blank', 'wet'].forEach((k, i) => put(s, N.makePaper(k), (i % 4 - 1.5) * 0.52, 1.7 - (i / 4 | 0) * 0.68, 0)); ['dad', 'gran', 'dog', 'fish', 'me'].forEach((k, i) => put(s, N.makeClip(k, i === 3), 1.3 + 0.48 * (i % 2), 2.0 - (i / 2 | 0) * 0.55, 0)); const p = put(s, N.makeDeskPage(), -1.5, 1.7, 0); p.rotation.x = PI / 2; return see(s, [0.1, 1.4, 4.4], [0.1, 1.36, 0], 32); },
  () => { const s = base('dawn', 14); s.scene.add(N.buildPlaza()); return see(s, [0, 11.4, N.TWR.z + 2.4], [0, 0, 1], 70); },
  () => { const s = base('spring', 8); s.scene.add(L.buildPark()); const t = put(s, N.makeCatTree(), 0, 0, -1.2); const k = put(s, N.makeKitty(), 1.05, 2.44, -1.05); add(s, 'milo', -0.9, 0.3); return see(s, [0, 1.8, 6.2], [0.2, 1.9, -1], 50); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
