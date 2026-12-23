// Cast and town sheet for The Last Words: 0 the cast, 1 head turnaround, 2 the detailed street, 3 faces.
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import { buildStreet2 } from './world2.js';
const Qs = new URLSearchParams(location.search), Wd = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c');
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(Wd, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
await Promise.all([document.fonts.load('40px "Luckiest Guy"'), document.fonts.load('40px Anton')].map((p) => p.catch(() => 0)));
const cam = new THREE.PerspectiveCamera(30, Wd / H, 0.12, 600);
const add = (s, id, x, z = 0, ry = 0, y = 0) => { const p = makePerson(id); p.root.position.set(x, y, z); p.root.rotation.y = ry; s.scene.add(p.root); return p; };
const base = (n) => { const s = W.makeStage(); s.mood(n); s.sun(0, 0.8, 0, 6); setInk(4, 5); return s; };
const see = (s, p, t, f) => { cam.fov = f; cam.position.set(...p); cam.lookAt(...t); return s; };
const S = [
  () => { const s = base('noon'); ['nora', 'gran', 'nora34', 'soupman', 'rosa', 'waiter', 'post', 'boy', 'walker'].forEach((n, i) => { const p = add(s, n, (i - 4) * 0.62); if (i === 1) p.words(0); }); return see(s, [0, 1.1, 7.6], [0, 0.95, 0], 25); },
  () => { const s = base('noon'); ['nora', 'gran', 'nora34'].forEach((n, j) => [0, 0.8, 1.6, Math.PI, -1.2].forEach((a, i) => add(s, n, (i - 2) * 0.72, 0, a, (1 - j) * 1.0 - [1.0, 1.35, 1.45][j] + 1))); return see(s, [0, 1, 7], [0, 0.95, 0], 27); },
  () => { const s = base('noon'); s.scene.add(buildStreet2()); add(s, 'nora', 0.35, 0.5); const g = add(s, 'gran', -0.35, 0.4); g.words(0); return see(s, [0.2, 1.7, 6.5], [0, 1.9, -2], 48); },
  () => { const s = base('noon'); ['calm', 'talk', 'mute', 'fine', 'joy'].forEach((n, i) => { add(s, 'nora', (i - 2) * 0.62, 0, 0, 1).face(n); add(s, 'gran', (i - 2) * 0.62, 0, 0, -0.55).face(['soft', 'stern', 'love', 'happy', 'flat'][i]); }); return see(s, [0, 1.15, 6.2], [0, 1.15, 0], 24); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
