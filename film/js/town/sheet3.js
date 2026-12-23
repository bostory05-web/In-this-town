// Cast and set sheet for The Town That Forgets: 0 cast, 1 heads, 2 kitchen, 3 stairs, 4 room, 5 writing, 6 props
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import * as K from './forget.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c');
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([document.fonts.load('40px Anton'), new FontFace('Caveat', 'url(fonts/caveat700.woff2)').load().then((f) => document.fonts.add(f))].map((p) => p.catch((e) => console.error(e))));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 600);
const add = (s, id, x, z = 0, ry = 0, y = 0) => { const p = makePerson(id); p.root.position.set(x, y, z); p.root.rotation.y = ry; s.scene.add(p.root); return p; };
const base = (n) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, 5, [-3.6, 5.5, 5.4]); setInk(4, 5, 0.003); return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const put = (s, o, x, y, z, k = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.y = ry; s.scene.add(o); return o; };
const S = [
  () => { const s = base('noon'); ['sam', 'mum', 'teach', 'post', 'dent1', 'dent2'].forEach((n, i) => { const p = add(s, n, (i - 2.5) * 0.66); p.words(['SAM', 'NEW', 'A+', '✉', '☺', '☠'][i]); if (n === 'dent2') p.face('evil'); if (n === 'dent1') p.face('sayhi'); }); return see(s, [0, 1.0, 6.4], [0, 0.95, 0], 24); },
  () => { const s = base('noon'); ['sam', 'mum'].forEach((n, j) => [0, 0.8, 1.6, PI, -1.2].forEach((a, i) => add(s, n, (i - 2) * 0.72, 0, a, (1 - j) * 1.0 - [1.0, 1.45][j] + 1))); return see(s, [0, 1.2, 7], [0, 1.15, 0], 24); },
  () => { const s = base('room'); s.scene.add(K.buildKitchen()); put(s, K.makeTable(), -0.9, 0, 0.3); put(s, K.makeStack(5), -0.9, 0.65, 0.3); add(s, 'mum', 0.9, -1.1).words('NEW'); add(s, 'sam', 1.9, 0.9, -1.2); return see(s, [0, 1.6, 6.2], [0, 1.25, -1], 46); },
  () => { const s = base('room'); s.scene.add(K.buildStairs()); add(s, 'mum', 0, 1.6, PI); return see(s, [0.2, 1.7, 4.6], [0, 1.7, -1], 52); },
  () => { const s = base('attic'); s.scene.add(K.buildAttic()); s.scene.add(K.makeNames()); put(s, K.makeBed(), 0.1, 0, -1.4); add(s, 'sam', 0, 0.6); return see(s, [0, 1.6, 6], [0, 1.4, -1], 46); },
  () => { const s = base('attic'); s.scene.add(K.buildAttic()); const n = K.makeNames(); n.at(0.45, 0, 1); s.scene.add(n); const l = K.makeLines(); l.lines(3); l.one.visible = false; s.scene.add(l); put(s, K.makeBed(), 0.3, 0, 0.1, 1, 0.25); add(s, 'sam', -1.2, -0.9, PI); return see(s, [0, 1.6, 6], [0, 1.4, -1], 46); },
  () => { const s = base('room'); const L = [K.makePan(), K.makeStack(4), K.makeStack(3, { berries: 1 }), K.makeBowlB(), K.makeBear(), K.makeRing(), K.makeDrill(), K.makeBrush(), K.makeFlowers(), K.makeBook(), K.makeLetter(), K.makePencil(), K.makeNote(3), K.makeOrb('mum'), K.makeOrb('rosa')]; L.forEach((o, i) => put(s, o, (i % 5 - 2) * 0.5, 1.5 - (i / 5 | 0) * 0.5, 0)); put(s, K.makeArm(['There is a boy upstairs.', 'He is yours.', 'He likes pancakes.'], 0xf0b48c, 0xf0a030), 0, -0.2, 0, 1); return see(s, [0, 0.9, 5], [0, 0.75, 0], 32); },
]; const PI = Math.PI;
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
