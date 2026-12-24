// Cast and set sheet for Don't Look Up: 0 cast, 1 heads, 2 town, 3 door open, 4 eye, 5 giant, 6 tower top, 7 room, 8 parlour, 9 props, 10 box town from above
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import * as B from './box.js';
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
const PJ = Math.PI, town = (s, o = {}) => { const t = B.buildTown(o); s.scene.add(t); return t; };
const S = [
  () => { const s = base('boxday'); ['pim', 'pimma', 'dot', 'dotma', 'mayor2', 'cook'].forEach((n, i) => add(s, n, (i - 2.5) * 0.8)); return see(s, [0, 1.2, 6.2], [0, 0.85, 0], 30); },
  () => { const s = base('boxday'); ['pim', 'pimma', 'dot', 'dotma'].forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 1.5) * 0.75, 0, a); p.root.position.y += 1.6 - j * 0.72 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 20); },
  () => { const s = base('boxday', 13); town(s).at({ ray: 1 }); add(s, 'pim', 0, 4); return see(s, [0.6, 2.4, 12], [0, 5, -10], 62); },
  () => { const s = base('boxday', 6); town(s); const l = B.makeLeaf(0xe0453a); l.position.set(-7.6, 0, 2.65); l.rotation.y = PI / 2; s.scene.add(l); l.at(1.45); add(s, 'pim', -6.3, 3.6, PI / 2).root.position.y = 0.21; return see(s, [-1.4, 1.7, 4.6], [-6.4, 1.6, 3.2], 42); },
  () => { const s = base('boxday', 10); const t = town(s); t.at({ eye: 1 }); return see(s, [0, 1, -1], [0, 14, -8.5], 60); },
  () => { const s = base('boxopen', 13); const t = town(s); t.at({ open: 1.7 }); const r = B.buildRoom(); r.scale.setScalar(B.K); r.position.set(0, -0.3, -9.5); s.scene.add(r); s.scene.fog.near = 400; s.scene.fog.far = 900; const G = new THREE.Group(); G.scale.setScalar(B.K); G.position.set(0, 0, -62); s.scene.add(G); const p = makePerson('dot'); G.add(p.root); perform(p, ctx(), 0, 0, [[-9, { y: -0.12, face: 'happy', head: [0.35, 0, 0] }]]); return see(s, [0, 1.4, 11], [0, 17, -20], 62); },
  () => { const s = base('boxday', 6); town(s); const p = add(s, 'pim', 0.1, B.TW.z - 0.2); p.root.position.y = B.TW.top + 0.95; return see(s, [1.6, B.TW.top + 1.5, B.TW.z + 4], [0, B.TW.top + 1.6, B.TW.z], 50); },
  () => { const s = base('bedday', 4); s.scene.add(B.buildRoom()); const m = put(s, B.makeMini(), 0, 0, 0); m.at({ open: 1.9 }); const d = put(s, B.makeRoomDoor(), B.RD.x, 0, -2.5); d.at(-1.2); add(s, 'dot', 0.1, -0.85, 0.0); return see(s, [1.3, 1.5, 2.6], [-0.2, 0.6, -0.7], 62); },
  () => { const s = base('parl', 4); s.scene.add(B.buildParlour()); put(s, D.makeCurtains(), 0, 0, 0).at(1); add(s, 'pim', -0.5, 0.2); add(s, 'pimma', 0.5, -0.6); return see(s, [0, 1.5, 4.4], [0, 1.4, 0], 50); },
  () => { const s = base('boxday', 4); put(s, B.makeBalloonR(), -1.4, 1, 0); put(s, B.makeShade(), -0.7, 0.9, 0); [0, 1, 2, 3].forEach((h) => put(s, B.makeBirdW([0x8f9fd0, 0xe58a7a, 0x7fc0b4, 0xf0c060][h], h), -0.1 + h * 0.45, 0.6, 0, 1, 0.5).at(h)); put(s, B.makeToothbrush(), 2.2, 0, -1, 0.12, 0.8); put(s, B.makePancakeG(), 0, 1.7, -1, 0.16); put(s, B.makeKey(), 1.9, 1.6, 0, 1.5, 2.5); return see(s, [0, 1.3, 5], [0.2, 1.1, 0], 38); },
  () => { const s = base('boxday', 13); town(s).at({ lid: null }); return see(s, [20, 34, 26], [0, 3, -10], 50); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
