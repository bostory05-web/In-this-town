// Cast and set sheet for Nobody Says Goodbye
import * as THREE from 'three';
import { setInk, INK } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import * as W from './world.js';
import './paper.js'; import './lies.js'; import './forget.js';
import * as D from './dream.js';
import * as X from './ten.js'; import * as Y from './bye.js'; import * as LS from './laststop.js';
import { perform } from './act.js'; import * as W2 from './world2.js';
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
  () => { const s = base('noon'); ['gus', 'gusM', 'gramp', 'tea', 'plum', 'busd', 'mayorO', 'post0', 'mail1', 'mail2'].forEach((n, i) => { const p = add(s, n, (i - 4.5) * 0.74); if (n.startsWith('gus')) Y.odd(p); }); return see(s, [0, 1.25, 8], [0, 0.92, 0], 24); },
  () => { const s = base('noon'); ['gus', 'gusM', 'gramp', 'tea', 'plum'].forEach((n, i) => [0, 0.9, PI].forEach((a, j) => { const p = add(s, n, (i - 2) * 0.72, 0, a); p.root.position.y += 1.62 - j * 0.72 - p.P.H; })); return see(s, [0, 0.72, 6.4], [0, 0.72, 0], 18); },
  () => { const s = base('byewait', 9); set(s, Y.buildWait(), { t: 1 }); add(s, 'tea', 1.7, 0.62, 0); return see(s, [0, 1.7, 5.0], [0, 1.5, -8], 62); },
  () => { const s = base('byeparty', 5); set(s, Y.buildParty()); add(s, 'mayorO', -0.9, -0.6, 0.3, 'flat'); return see(s, [0, 1.6, 4.4], [0, 1.5, -2], 58); },
  () => { const s = base('byeday', 12); const y = set(s, Y.buildYard(), { t: 1, wave: () => 1, face: 'open' }); add(s, 'gus', 0, 2, PI); return see(s, [0, 2.6, 8.6], [0, 2.6, -8], 62); },
  () => { const s = base('nightst', 7); set(s, Y.buildPorch({ night: 1 }), { ring: 0.4 }); const l = set(s, W2.makeLeaf(0x3f9f94), 1.4); l.at(1.4); add(s, 'gus', -0.95, 1.3, 0, 'sus').root.position.y = 0.21; return see(s, [0.6, 1.7, 7.4], [-0.5, 1.6, 0], 40); },
  () => { const s = base('byeday', 12); set(s, X.buildField()); const d = set(s, Y.makeDoorB(), 0); d.at(0.9, 1); add(s, 'gus', 0.9, 1.4, PI); return see(s, [2.4, 1.6, 7], [0, 1.3, 0], 44); },
  () => { const s = base('noon', 3); const a = add(s, 'gus', -1.3, 0, 0, 'flat'); a.head.add(Y.makeStrip()); const b = add(s, 'gus', -0.6, 0, 0, 'flat'), w = Y.makeWraps(b.P); b.head.add(w.h); b.body.add(w.b); [['makePlunger', 0, 1.2], ['makeWrench', 0.3, 1.3], ['makeCapM', 0.7, 1.2], ['makeCupT', 1.1, 1.2], ['makeNest', 0, 0.7], ['makeRollT', 0.4, 0.8], ['makeCabbage', 0.8, 0.7], ['makePhotoT', 1.2, 0.7], ['makePartyHat', 0, 0.3], ['makeWebP', 0.3, 0.6], ['makeIvy', 1.0, 0.1]].forEach(([k, x, y]) => { const o = Y[k](0.6); if (k === 'makePartyHat') o.scale.setScalar(1); o.position.set(x, y, 0); s.scene.add(o); }); const p = Y.makePoof(); p.at(0.12, 1.75, 0.8, 0, 0.6); s.scene.add(p); return see(s, [0.1, 0.9, 5], [0.1, 0.75, 0], 24); },
  () => { const s = base('byeday', 8); set(s, Y.buildPorch(), {}); const l = set(s, W2.makeLeaf(0x3f9f94), 1.4); l.at(1.5); const m = Y.makeMail(); m.position.set(-0.95, 0.2, 1.3); m.at(1.1); s.scene.add(m); return see(s, [0.4, 1.9, 9], [-0.6, 1.4, 0], 44); },
  () => { const s = base('byeday', 14); set(s, X.buildTen(), { hill: 0 }); const b = LS.makeNBus({ school: 1 }); b.position.set(-0.6, 0, 0); b.rotation.y = -PI / 2; b.at({ door: 1 }); s.scene.add(b); add(s, 'gus', -2.6, 3, 0); return see(s, [-1.4, 1.7, 9.4], [-0.6, 1.7, 0], 58); },
];
let cur = null; window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const i = Math.max(0, Math.min(S.length - 1, Math.round(t))); cur = S[i](); cam.aspect = Wd / H; cam.updateProjectionMatrix(); r.setRenderTarget(null); r.toneMapping = 0; r.render(cur.scene, cam); } };
