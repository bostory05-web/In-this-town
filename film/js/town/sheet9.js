// Cast and set sheet for The Late Mirror: 0 cast, 1 heads, 2 mirror, 3 closet, 4 shop, 5 canteen, 6 WC, 7 bus, 8 lake, 9 lake from above, 10 props, 11 reverse
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import * as X from './mirror.js';
import * as N from './paper.js';
import { buildStreet2 } from './world2.js';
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
const scarf = (p) => { const q = X.makeScarf(p.P); q.position.set(0, p.P.torso * 1.0, 0); p.body.add(q); return p; };
const mir = (s, id, x, z, k, a = 1, sc = [1, 1, -1]) => { const g = new THREE.Group(); g.scale.set(...sc); s.scene.add(g); const p = makePerson(id); g.add(p.root); if (!id.endsWith('P')) scarf(p); X.ghost(p); perform(p, { ...ctx(), par: g }, x, z, [[-9, k]]); p.fade(a); return p; };
const set = (s, g, o) => { s.scene.add(g); g.at?.(o || {}); return g; };
const wv = { ry: PI, face: 'happy', hand: { 1: [0.36, 1.12, 0.1] } };
const S = [
  () => { const s = base('frost'); ['remy', 'dadr', 'remy30', 'remyP', 'dadrP', 'driver', 'dad9'].forEach((n, i) => { const p = add(s, n, (i - 3) * 0.72); if (/^(remy|remy30|dad9)$/.test(n)) scarf(p); }); return see(s, [0, 1.2, 6.2], [0, 0.85, 0], 30); },
  () => { const s = base('frost'); ['remy', 'dadr', 'remy30', 'driver'].forEach((n, i) => [0, 0.8, PI].forEach((a, j) => { const p = add(s, n, (i - 1.5) * 0.75, 0, a); if (n[0] === 'r') scarf(p); p.root.position.y += 1.6 - j * 0.72 - p.P.H; })); return see(s, [0, 0.7, 6.4], [0, 0.72, 0], 20); },
  () => { const s = base('bathm', 4); set(s, X.buildBathM()); scarf(add(s, 'remy', 0.35, 1.0, PI, 'happy', wv)); mir(s, 'remy', 0.35, 1.0, wv); return see(s, [-0.9, 1.35, 3.6], [0.05, 1.05, 0], 46); },
  () => { const s = base('bathm', 4); set(s, X.buildBathM(), { closet: 1 }); add(s, 'remyP', 0.4, 1.0, PI); add(s, 'dadrP', -0.1, -0.55, 0, 'happy'); return see(s, [-1.0, 1.35, 3.9], [0.05, 1.05, 0], 50); },
  () => { const s = base('frost', 6); s.scene.add(buildStreet2({ snow: 1 })); const g = new THREE.Group(); g.position.set(-5.28, 0.1, -26.9); g.rotation.y = PI / 2; s.scene.add(g); g.add(X.makeBay()); const p = scarf(add(s, 'remy', -4.4, -26.9, -PI / 2)); p.root.position.y = 0.1; const m = new THREE.Group(); m.scale.set(1, 1, -0.22); g.add(m); const r = scarf(makePerson('remy')); m.add(r.root); X.ghost(r); perform(r, { ...ctx(), par: m }, 0, 0.9, [[-9, { ry: PI, face: 'scared' }]]); r.fade(0.9); return see(s, [-1.6, 1.4, -25.6], [-5.2, 1.1, -27], 52); },
  () => { const s = base('cant', 5); s.scene.add(X.buildCanteen()); const p = scarf(add(s, 'remy', 0.9, 1.3)); return see(s, [0, 1.7, 5.4], [0, 1.2, -1], 56); },
  () => { const s = base('hall', 4); s.scene.add(N.buildSchool()); const w = set(s, X.makeWC()); w.position.z = -2; w.at(0.5); add(s, 'kit', 0.4, -0.6); return see(s, [0, 1.5, 3.4], [0, 1.3, -2], 50); },
  () => { const s = base('busin', 4); set(s, X.buildBusIn(), { hole: 1 }); const d = add(s, 'driver', X.BI.dx, X.BI.dz, PI, 'calm', { y: -0.25 }); put(s, X.makePiano(), 0.72, 0.5, -0.1); return see(s, [0, 1.6, 3.0], [0, 1.15, -2], 62); },
  () => { const s = base('icy', 6); set(s, X.buildLakeM()); scarf(add(s, 'remy', 0, 0, 0, 'happy')); mir(s, 'remy', 0, 0, { ry: 0, face: 'scared' }, 0.85, [1, -1, 1]); return see(s, [1.4, 0.7, 4.4], [0, 0.05, 0], 50); },
  () => { const s = base('icy', 6); set(s, X.buildLakeM()); scarf(add(s, 'remy', 0, 0, 0, 'shock')); mir(s, 'remy', 0, 0, { ry: 0, face: 'yell' }, 0.7, [1, -1, 1]); const b = X.makeBreak(); b.position.set(0, 0, 1.5); s.scene.add(b); b.at(0.7); return see(s, [2.2, 3.6, 4.4], [0, 0, 0.8], 50); },
  () => { const s = base('frost', 4); put(s, X.makePiano(), -1.2, 0, 0); put(s, X.makeSpoonBig(), 0.1, 0.9, 0.5, 1.4); put(s, X.makeRoll(), 0.6, 0.5, 0.5); put(s, X.makeTray(), 1.0, 0.5, 0.4); put(s, X.makeBrush2(), 0.7, 0.9, 0.5); const b = put(s, X.makeBay(), 2.4, 0, -0.6); return see(s, [0, 1.3, 6], [0.4, 0.9, 0], 38); },
  () => { const s = base('bathm', 4); set(s, X.buildBathM(), { cut: 1, rev: 1 }); scarf(add(s, 'remy', 0, 1.0, 0, 'happy')); return see(s, [0.2, 1.3, -0.9], [0, 1.0, 2], 56); },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s.scene, cam); } };
