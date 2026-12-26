// Cast and set sheet for The Last Stop: 0-1 cast, 2 heads, 3 bus outside, 4 bus cut open, 5 along the aisle, 6 our street by night, 7 by day, 8 window, 9-13 the five squares, 14 falling up, 15 drive, 16 clocks, 17 the room, 18 props, 19 posters
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import * as X from './mirror.js';
import * as N from './paper.js';
import { buildStreet2 } from './world2.js';
import * as X2 from './laststop.js';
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
const set = (s, g, o) => { s.scene.add(g); g.at?.(o || {}); return g; }, bus = (s, o, x = 0, z = 0, ry = 0, k) => { const b = set(s, X2.makeNBus(k), o); b.position.set(x, 0, z); b.rotation.y = ry; return b; };
const sq = (v, m) => () => { const s = base(m, 13); set(s, X2.buildSq({ v })); bus(s, { door: 1, glow: v === 'old' ? 3 : 0 }, X2.SQB.x, X2.SQB.z, X2.SQB.ry); add(s, 'max', 1.6, 3.6, 0.3); return see(s, [-3.4, 2.4, 9.4], [1.0, 2.6, -2], 60); };
const S = [
  () => { const s = base('noon'); ['max', 'leo', 'oldleo', 'clown', 'brief', 'lady2', 'husb'].forEach((n, i) => add(s, n, (i - 3) * 0.78)); return see(s, [0, 1.25, 7], [0, 0.92, 0], 22); },
  () => { const s = base('noon'); ['kmay', 'stgirl', 'cop1', 'cop2', 'mumm', 'max30', 'leo27', 'maxd', 'leod'].forEach((n, i) => add(s, n, (i - 4) * 0.7)); return see(s, [0, 1.25, 7], [0, 0.92, 0], 24); },
  () => { const s = base('noon'); ['max', 'leo', 'oldleo', 'clown', 'leo27'].forEach((n, i) => [0, 0.9, PI].forEach((a, j) => { const p = add(s, n, (i - 2) * 0.72, 0, a); if (n === 'oldleo' && j) p.capOn(0); p.root.position.y += 1.62 - j * 0.68 - p.P.H; })); return see(s, [0, 0.75, 6.4], [0, 0.78, 0], 18); },
  () => { const s = base('mid', 7); set(s, X2.buildHomeSt({ lit: 1 })); bus(s, { door: 1, glow: 4, beam: 1 }, 0.2 - 2.9, X2.HM.road); add(s, 'max', 0.4, -0.15, PI); const d = add(s, 'oldleo', 0, 0, 0); d.root.position.set(-0.05, 0.52, X2.HM.road - 0.55); d.root.rotation.y = PI / 2 - 0.9; return see(s, [2.6, 1.7, 3.2], [-0.7, 1.3, -2.4], 50); },
  () => { const s = base('busn', 5); set(s, X2.buildDrive(), { d: 3 }); bus(s, { hide: ['sideP', 'seatsP'], glow: 4 }); ['max', 'clown', 'brief', 'lady2'].forEach((n, i) => { const p = add(s, n, 0, 0, 0); p.root.position.set(X2.NB.xs[i] - 0.02, 0.55, -0.55); p.root.rotation.y = PI / 2; }); const d = add(s, 'oldleo', 0, 0, 0); d.root.position.set(X2.NB.dx, 0.4, X2.NB.dz); d.root.rotation.y = PI / 2; return see(s, [0.4, 1.9, 6.6], [0.1, 1.55, 0], 58); },
  () => { const s = base('busn', 5); set(s, X2.buildDrive(), { d: 3 }); bus(s, { glow: 4, hide: [] }); add(s, 'max', 0.1, 0.1, 1.2).root.position.y = 0.55; return see(s, [2.0, 2.05, 0.5], [-2, 1.4, -0.3], 72); },
  () => { const s = base('mid', 12); set(s, X2.buildHomeSt({ lit: 1 })); add(s, 'max', 0.1, 0.1, PI); return see(s, [-3.8, 1.9, -6.0], [0.8, 1.5, 1.5], 52); },
  () => { const s = base('wed', 12); set(s, X2.buildHomeSt({}), { candle: 0 }); add(s, 'max', 0.1, 0.1, -PI / 2); bus(s, {}, 14, X2.HM.road, 0, { school: 1 }); return see(s, [-7, 2.2, -1.2], [8, 2.6, -2.4], 48); },
  () => { const s = base('mid', 4); set(s, X2.buildWin(), { candle: 1 }); add(s, 'mumm', 0.1, -0.7, 0); const o = X2.buildWin({ old: 1 }); o.position.x = 0; return see(s, [0.5, 1.6, 3.6], [0, 1.6, 0], 40); },
  sq('smile', 'smiley'), sq('kids', 'kidsd'), sq('yest', 'yest'), sq('old', 'dead'), sq('now', 'mid'),
  () => { const s = base('upd', 16); set(s, X2.buildUp(), { t: 3 }); return see(s, [-4, 3.2, 16], [0, 6.4, -4], 58); },
  () => { const s = base('upd', 9); set(s, X2.buildDrive({ sky: 1 }), { d: 3 }); bus(s, { beam: 0 }); return see(s, [6, 3.2, 8], [0, 1.6, 0], 50); },
  () => { const s = base('clocks', 9); set(s, X2.buildClocks(), { d: 3, t: 1 }); bus(s, { beam: 1, glow: 4 }); return see(s, [9, 3.2, 5], [0, 1.6, 0], 60); },
  () => { const s = base('boysd', 5); set(s, X2.buildBoys()); add(s, 'maxd', -0.6, 0.2, 0.9); add(s, 'leod', 0.7, 0.2, -0.9); return see(s, [0, 1.6, 5.2], [0, 1.2, -1], 50); },
  () => { const s = base('noon', 4); const L = [['makeTicket', -2, 1.9, 3], ['makeTicket', -1, 1.9, 3], ['makePhotoL', 0, 1.9, 2.4], ['makeHorse', 1, 1.9, 2.2], ['makeBigBook', 2.2, 1.5, 1], ['makeTrain', -2, 0.9, 2], ['makeBriefc', -0.6, 0.9, 1.6], ['makeBucket', 0.7, 0.8, 1.6], ['makeTrike', 1.7, 0.6, 1.1], ['makeStick', 2.6, 0.8, 1.6], ['makeSockS', -2, 0.2, 3], ['makeCapB', -0.6, 0.2, 2]]; L.forEach(([k, x, y, sc]) => { const o = put(s, X2[k](), x, y, 0, sc, 0.3); o.at?.(k === 'makeBriefc' ? 1.8 : 0.2); }); return see(s, [0, 1.5, 7], [0, 1.1, 0], 32); },
  () => { const s = base('dead', 5); set(s, X2.buildSq({ v: 'old' })); return see(s, [3.8, 1.6, 7.0], [2.9, 1.5, 3.4], 40); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
