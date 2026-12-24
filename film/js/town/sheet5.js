// Cast and set sheet for The Floor Is Lava: 0 cast, 1 heads, 2 square, 3 square lava, 4 home, 5 vault, 6 road + bus, 7 props, 8 street from the front low
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import * as L from './lies.js';
import * as Z from './lava.js';
import * as K from './forget.js';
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
const S = [
  () => { const s = base('noon'); ['kit', 'wren', 'gramps', 'penny', 'pen6', 'sis', 'maa', 'paa', 'priest', 'bride', 'groom', 'mayor2', 'cook'].forEach((n, i) => add(s, n, (i % 7 - 3) * 0.62 + (i > 6 ? 0.3 : 0), i > 6 ? -1.2 : 0)); const h = L.makeTopHat(); return see(s, [0, 1.3, 6.4], [0, 0.85, -0.4], 32); },
  () => { const s = base('noon'); ['kit', 'wren', 'gramps', 'penny', 'paa', 'mayor2', 'cook'].forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 3) * 0.6, 0, a); p.root.position.y += 1.6 - j * 0.68 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 20); },
  () => { const s = base('noonday', 14); s.scene.add(Z.buildSquare()); const t = put(s, Z.makeTower(), 0, 0, Z.TZ); t.set(-1); return see(s, [0.6, 2.2, 9.5], [0, 3.6, -10], 58); },
  () => { const s = base('lava', 14); s.scene.add(Z.buildSquare()); const t = put(s, Z.makeTower(), 0, 0, Z.TZ), l = Z.makeLava(12.4, 40); l.position.set(0, 0, -5); s.scene.add(l); l.at({ t: 3, holes: [[0, -4.2, 0.9]] }); const b = Z.makeLavaBubbles(); s.scene.add(b); b.at(3, 0, 0, 6, 12); add(s, 'wren', 0, -4.2); return see(s, [0.6, 3.2, 7.5], [0, 1.6, -8], 58); },
  () => { const s = base('lavaroom', 5); s.scene.add(Z.buildHomeL()); const l = Z.makeLava(6.4, 7, 60, 60); l.position.set(0, 0, 1.4); s.scene.add(l); l.at({ t: 2, y: 0.1 }); const c = put(s, Z.makeChandelier(), 0.2, 3.3, 0); return see(s, [0, 1.7, 5.2], [0, 1.5, -1], 52); },
  () => { const s = base('vault', 5); s.scene.add(Z.buildVault()); const b = put(s, Z.makeGoldBox(), 0, 0.85, -1); b.open(0.8); add(s, 'mayor2', -1, 0); add(s, 'kit', 0.8, 0); return see(s, [0, 1.6, 4.6], [0, 1.5, -1.5], 55); },
  () => { const s = base('noonday', 9); s.scene.add(Z.buildRoad()); const b = put(s, Z.makeBus(), 0, 0, 0); b.roll(0.3); put(s, Z.makeSignPost(), 5, 0, 0); add(s, 'bride', 0.35, 0, -0.5).root.position.y = Z.BUS; add(s, 'groom', -0.35, 0, 0.5).root.position.y = Z.BUS; return see(s, [1.5, 2.6, 9.5], [0, 2.2, 0], 48); },
  () => { const s = base('room'); const bk = Z.makeRuleBook(), b2 = Z.makeRuleBook(), b3 = Z.makeRuleBook(); b2.turn(0.35); b3.shut(true); const pg2 = Z.makeRuleBook(); pg2.turn(1); [Z.makeSandwich(), Z.makeSandwich(1), Z.makeTeeth(), Z.makeLadder(), Z.makeChair(), Z.makeBareFoot(), bk, b2, b3, pg2, Z.makeGoldBox(), Z.makeTeapot(), Z.makeCup(), Z.makeMoveBox(1), Z.makeBell()].forEach((o, i) => { put(s, o, (i % 5 - 2) * 0.95, 2.1 - (i / 5 | 0) * 0.85, 0, [2, 2, 2, 0.35, 0.8, 1, 1.5, 1.5, 1.5, 1.5, 1, 1.6, 2, 1, 0.45][i], 0.2); if (i > 5 && i < 10) o.rotation.x = 1.1; }); return see(s, [0, 1.6, 7.4], [0, 1.45, 0], 30); },
  () => { const s = base('noonday', 12); s.scene.add(Z.buildSquare()); put(s, Z.makeTower(), 0, 0, Z.TZ); const v = put(s, Z.makeVan(), 3.9, 0, -4.2, 1, 0.1); add(s, 'penny', Z.PENNY.x, Z.PENNY.z, Z.PENNY.ry); return see(s, [-4.5, 1.8, 2.5], [4.5, 1.6, -4], 58); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
