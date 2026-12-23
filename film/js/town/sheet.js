// Cast sheet for The Rain Cloud: t=0 the cast, 1 the key picture, 2 faces, 3 head turnaround, 4 years later.
import * as THREE from 'three';
import { setInk } from '../epgranny/toon3d.js';
import { makePerson } from './people.js';
import { makeUmbrella, makeCloud, makeRain, makeStreet } from './props.js';
const Qs = new URLSearchParams(location.search), W = +Qs.get('w'), H = +Qs.get('h'), c = document.getElementById('c');
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H, false);
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const cam = new THREE.PerspectiveCamera(30, W / H, 0.2, 80), V = (...a) => new THREE.Vector3(...a);
function base(top, bot) {
  const s = new THREE.Scene(), k = document.createElement('canvas'); k.width = 8; k.height = 512; const x = k.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 8, 512);
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; s.background = t;
  s.add(new THREE.AmbientLight(0x8f86e0, 1.45)); // violet fill = violet shadows
  const d = new THREE.DirectionalLight(0xffe2b8, 2.5); d.position.set(-4, 5.5, 6); d.castShadow = true; d.shadow.mapSize.set(4096, 4096); d.shadow.camera.left = d.shadow.camera.bottom = -9; d.shadow.camera.right = d.shadow.camera.top = 9; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.02; s.add(d); return s;
}
const floor = (s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x4a3a8c, opacity: 0.45 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; s.add(m); };
const add = (s, id, x, z = 0, ry = 0) => { const p = makePerson(id); p.root.position.set(x, 0, z); p.root.rotation.y = ry; s.add(p.root); return p; };
function under(s, big, small, faces, coats) { // the big one holds the umbrella over the small one, and stands in the rain
  const a = add(s, big, -0.33, 0, 0.12), b = add(s, small, 0.36, 0.1, -0.12); a.face(...faces[0]); b.face(...faces[1]);
  const U = makeUmbrella(0.5); U.position.set(0.0, 1.13, 0.17); U.rotation.z = -0.33; s.add(U);
  const at = (P, x, y, z) => P.root.worldToLocal(V(x, y, z)).toArray(); a.root.updateMatrixWorld(); b.root.updateMatrixWorld();
  a.pose({ tilt: 0, head: [0.14, 0.32, -0.08], hand: { 1: at(a, -0.03, 1.17, 0.14) }, elbow: { 1: [0.5, -1, -0.2] }, grip: { 1: 1 }, wrist: { 1: 0.5 } });
  b.pose({ head: [-0.24, -0.3, 0.05] });
  const C = makeCloud(); C.position.set(0.02, 2.62, 0.05); C.scale.setScalar(1.15); s.add(C);
  const R = makeRain(170, 1.15, 0.6, 2.45); R.position.set(0.02, 0, 0.05); s.add(R);
  R.at(0.37, (x, z) => { const u = Math.hypot(x - 0.32, z - 0.16); if (u < 0.5) return 1.8; if (Math.hypot(x + 0.33, z) < 0.2) return 1.74; return 0; });
}
const S = [
  () => { const s = base('#ffd9c4', '#f7a8a0'); floor(s); setInk(3.6, 5); const a = add(s, 'theo', -0.62), b = add(s, 'dad', 0.0), e = add(s, 'theo32', 0.78), f = add(s, 'june', 1.36);
    a.face('happy'); a.pose({ hand: { 1: [0.34, 0.93, 0.05] }, elbow: { 1: [1, -0.4, 0] } }); b.face('calm'); e.face('calm'); f.face('fine'); cam.fov = 24; cam.position.set(0.37, 1.15, 6.6); cam.lookAt(0.37, 0.87, 0); return s; },
  () => { const s = base('#f59a86', '#ffe0a6'); s.add(makeStreet()); setInk(6, 4); under(s, 'dad', 'theo', [['love', [3, -4]], ['fine', [-3, 5]]]); cam.fov = 38; cam.position.set(0.1, 1.05, 4.9); cam.lookAt(0.02, 1.42, 0); return s; },
  () => { const s = base('#bfe3f5', '#ffe9c9'); setInk(3.6, 5); ['happy', 'flat', 'shock', 'fine', 'cry'].forEach((n, i) => { const p = add(s, 'theo', (i - 2) * 0.56); p.face(n); p.root.position.y = 0.95; }); ['happy', 'calm', 'shock', 'worry', 'love'].forEach((n, i) => { const p = add(s, 'dad', (i - 2) * 0.56, -0.3); p.face(n); p.root.position.y = -0.62; if (p.hat) p.hat.visible = true; p.root.scale.setScalar(1); }); cam.fov = 27; cam.position.set(0, 1.02, 6.2); cam.lookAt(0, 0.98, 0); return s; },
  () => { const s = base('#d8d0f5', '#ffe9c9'); setInk(3.6, 5); [0, 0.9, 1.9, Math.PI, -1.2].forEach((a, i) => { add(s, 'theo', (i - 2) * 0.6, 0, a).root.position.y = 0.95; add(s, 'theo32', (i - 2) * 0.6, -0.3, a).root.position.y = -0.62; }); cam.fov = 27; cam.position.set(0, 1.05, 6.2); cam.lookAt(0, 0.95, 0); return s; },
  () => { const s = base('#e98a90', '#ffd49a'); s.add(makeStreet()); setInk(6, 4); under(s, 'theo32', 'june', [['love', [3, -4]], ['fine', [-3, 5]]]); cam.fov = 38; cam.position.set(0.1, 1.05, 4.9); cam.lookAt(0.02, 1.42, 0); return s; },
];
window.FILM = { ready: true, SHOTS: [], renderAt: (t) => { const s = S[Math.round(t)](); cam.updateProjectionMatrix(); r.render(s, cam); } };
