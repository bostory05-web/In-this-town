// Cast and set sheet for The Shared Dream: 0 cast, 1 heads, 2 pajamas, 3 dream, 4 beds + whale, 5 hen, 6 street, 7 street night, 8 breakfast, 9 ward night, 10 ward day, 11 inside, 12 props, 13 mini
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import { perform } from './act.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c'), PI = Math.PI;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([new FontFace('Anton', 'url(fonts/anton.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Luckiest Guy', 'url(fonts/luckiest.woff2)').load().then((f) => document.fonts.add(f)), new FontFace('Caveat', 'url(fonts/caveat700.woff2)').load().then((f) => document.fonts.add(f))].map((p) => p.catch((e) => console.error(e))));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 600);
const ctx = () => ({ u: 1, t: 1, ry: 0, toW: (x, y, z) => new THREE.Vector3(x, y, z), level: () => 0 });
const add = (s, id, x, z = 0, ry = 0, face = 'calm', k = {}) => { const p = makePerson(id); s.scene.add(p.root); perform(p, ctx(), x, z, [[-9, { ry, face, ...k }]]); return p; };
const base = (n, R = 5) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, R, [-3.6, 5.5, 5.4]); setInk(4, 5, 0.003); return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const put = (s, o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; s.scene.add(o); return o; };
const S = [
  () => { const s = base('sunny'); ['bo', 'boP', 'mam', 'mamP', 'lily', 'opa', 'nico', 'mayorU'].forEach((n, i) => add(s, n, (i - 3.5) * 0.72)); return see(s, [0, 1.2, 6.6], [0, 0.85, 0], 30); },
  () => { const s = base('sunny'); ['bo', 'mam', 'lily', 'opa', 'nico', 'mayorU'].forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 2.5) * 0.62, 0, a); p.root.position.y += 1.6 - j * 0.68 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 20); },
  () => { const s = base('dream'); ['teachP', 'cookP', 'postP', 'kitP', 'rosaP', 'beaP', 'grampsP', 'pennyP', 'paaP', 'maaP', 'wrenP', 'nanP', 'soupmanP'].forEach((n, i) => add(s, n, (i % 7 - 3) * 0.75 + (i > 6 ? 0.36 : 0), i > 6 ? -1.3 : 0)); return see(s, [0, 1.4, 7], [0, 0.9, -0.4], 32); },
  () => { const s = base('dream', 12); s.scene.add(D.buildDream()); s.scene.add(D.makeStars()); const d = put(s, D.makeDoorY(), 0.5, 0, -1.5); d.at(0, 0); add(s, 'lily', -0.45, -1.1); add(s, 'boP', -1.0, 1.2, 0.6); return see(s, [0, 1.7, 8], [0, 3.8, -6], 58); },
  () => { const s = base('dream', 9); s.scene.add(D.buildDream()); s.scene.add(D.makeStars()); for (let i = 0; i < 5; i++) put(s, D.makeBedD(i, [0xa86a44, 0x2a1a24]), (i - 2) * 1.3, 1 + 0.8 * (i % 2), -i * 0.8, 1, 0.3 * (i - 2)); put(s, D.makeWhale(), 0, 5, -8, 1, -0.5); return see(s, [0, 2.6, 7.5], [0, 2.6, -3], 55); },
  () => { const s = base('sunny'); const h = [0, 1, 2, 3].map((i) => put(s, D.makeHen(), (i - 1.5) * 0.62, 0, 0, 1, [0, 0.8, PI / 2, PI][i])); h[1].at({ lid: 0.45 }); h[2].at({ t: 0.1, run: 1, flap: 1 }); put(s, D.makeCoop(), 0, 0, -2); return see(s, [0, 0.8, 3.2], [0, 0.35, 0], 32); },
  () => { const s = base('sunny', 9); s.scene.add(D.buildStreetY()); const d = put(s, D.makeDoorY({ noStep: 1 }), D.YD.x, D.YD.y, D.YD.z + 0.12); put(s, D.makeBallR(), 0.6, 0.14, 0.2); add(s, 'bo', -0.95, 2.2, PI).root.position.y = 0.1; return see(s, [0.6, 1.8, 9], [0, 2.2, -2], 55); },
  () => { const s = base('nightst', 9); s.scene.add(D.buildStreetY({ night: 1 })); return see(s, [0.6, 1.8, 9], [0, 2.8, -2], 60); },
  () => { const s = base('brk', 5); s.scene.add(D.buildBreakfast()); ['mayor2', 'bo', 'teach', 'cook', 'rosa'].forEach((n, i) => { add(s, n, (i - 2) * 0.85, -0.25); put(s, D.makeCereal(), (i - 2) * 0.85, D.TBL.y, D.TBL.z - 0.1); }); return see(s, [0, 1.5, 4.8], [0, 1.4, 0], 46); },
  () => { const s = base('wardnight', 5); s.scene.add(D.buildWard({ night: 1 })); put(s, D.makeWardBed(), D.WB.x, 0, D.WB.z); put(s, D.makeBlanket(), D.WB.x, 0, D.WB.z); put(s, D.makeCurtains(), 0, 0, 0).at(1); add(s, 'bo', 1.0, 0.3, -1.2); return see(s, [0.5, 1.7, 4.3], [0, 1.3, -1], 55); },
  () => { const s = base('wardday', 5); s.scene.add(D.buildWard({})); put(s, D.makeWardBed(), D.WB.x, 0, D.WB.z); put(s, D.makeBlanket(), D.WB.x, 0, D.WB.z); put(s, D.makeCurtains(), 0, 0, 0).at(0.4); return see(s, [0.5, 1.7, 4.3], [0, 1.3, -1], 55); },
  () => { const s = base('hallin', 5); s.scene.add(D.buildInside()); put(s, D.makeDoorY({ noStep: 1 }), -0.2, 0, -1.7).at(0, 0); put(s, D.makeSteps(), -0.2, 0, 1.2); return see(s, [1.6, 1.8, 3.2], [-0.2, 0.9, -0.6], 58); },
  () => { const s = base('room'); [D.makeBallR(), D.makeChainM(), D.makeFeather(), D.makeSheet('girl', 0.5), D.makeSheet('door', 0.5), D.makePhotoF(), D.makeCereal()].forEach((o, i) => put(s, o, (i - 3) * 0.55, 1, 0, i < 3 ? 1.5 : 1.1)); return see(s, [0, 1, 3.6], [0, 1, 0], 34); },
  () => { const s = base('wardnight'); s.scene.add(D.buildWard({ night: 1 })); const m = put(s, D.makeMini(), 0, 1.5, 0, 0.5); m.at(1); return see(s, [0, 1.8, 3], [0, 1.8, 0], 40); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
