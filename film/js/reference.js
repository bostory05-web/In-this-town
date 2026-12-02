// Character & ship reference sheets (model turnarounds) for LOST LEGENDS Ep. 001.
import * as THREE from 'three';
import { CAST, cast } from './cast.js';
import { buildShip, buildBoat } from './builders.js';

const W = 1920, H = 1080;
async function fonts() {
  for (const [n, u] of [['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2'], ['Hand', 'fonts/hand.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
}
await fonts();
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true; r.setScissorTest(true);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xbfd0e8, 0x2a2018, 1.3));
const key = new THREE.DirectionalLight(0xffe2b8, 2.6); key.position.set(4, 6, 5); key.castShadow = true; scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb0d0, 1.6); rim.position.set(-5, 3, -5); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
const out = document.getElementById('out'), ctx = out.getContext('2d');

function panel(x, y, w, h, eye, target, fov = 30) {
  r.setViewport(x, H - y - h, w, h); r.setScissor(x, H - y - h, w, h);
  cam.aspect = w / h; cam.fov = fov; cam.position.copy(eye); cam.lookAt(target); cam.updateProjectionMatrix();
  r.setClearColor(0x161b22); r.render(scene, cam);
}
function header(title, sub) {
  ctx.fillStyle = '#d6b46a'; ctx.font = '54px "FellSC"'; ctx.textAlign = 'left'; ctx.fillText(title, 60, 80);
  ctx.fillStyle = '#c9bfa6'; ctx.font = 'italic 26px "Fell"'; ctx.fillText(sub, 62, 118);
  ctx.fillStyle = '#6a6455'; ctx.font = '20px "FellSC"'; ctx.textAlign = 'right'; ctx.fillText('LOST LEGENDS · EP. 001 · ABYSSAL STORYBOOK', W - 60, 80);
}
function label(text, x, y, size = 22, color = '#e9e1cf', align = 'center') { ctx.fillStyle = color; ctx.font = `${size}px "FellSC"`; ctx.textAlign = align; ctx.fillText(text, x, y); }
function compose() { ctx.drawImage(gl, 0, 0); }
const clearAll = () => { r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setClearColor(0x0c0f14); r.clear(); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let current = [];
const reset = () => { current.forEach((o) => scene.remove(o)); current = []; };
const add = (o) => { scene.add(o); current.push(o); o.traverse((m) => { if (m.isMesh) m.castShadow = true; }); return o; };

const SHEETS = {
  captain() {
    reset(); clearAll();
    const p = cast('captain'); add(p.group);
    const views = [['FRONT', 0], ['THREE-QUARTER', 0.7], ['SIDE', Math.PI / 2], ['BACK', Math.PI]];
    views.forEach(([n, a], i) => { p.group.rotation.y = -a; panel(60 + i * 360, 160, 340, 620, V(0, 1.1, 6.2), V(0, 1.05, 0), 24); });
    p.group.rotation.y = -0.35; p.pose({ mouth: 0.6, armR: [-1.4, 0.3] });
    panel(1520, 160, 340, 300, V(0.2, 1.95, 1.9), V(0, 1.95, 0), 22);
    p.pose();
    p.group.rotation.y = -0.4; panel(1520, 480, 340, 300, V(0, 1.95, 2.0), V(0, 1.95, 0), 22);
    compose(); header('THE CAPTAIN', CAST.captain.note);
    views.forEach(([n], i) => label(n, 230 + i * 360, 820));
    label('SHOUTING', 1690, 452, 18, '#c9bfa6'); label('NEUTRAL', 1690, 772, 18, '#c9bfa6');
    ctx.fillStyle = '#c9bfa6'; ctx.font = 'italic 24px "Fell"'; ctx.textAlign = 'left';
    ctx.fillText('Height ≈ 1.9 m (scale 1.08). Always seen with: brass telescope, quarterdeck or bow position.', 60, 900);
    ctx.fillText('Palette: deep navy coat · antique-gold trim · oxblood sash · black tricorne.', 60, 940);
  },
  crew() {
    reset(); clearAll();
    const ids = ['sailor1', 'sailor2', 'sailor3', 'sailor4', 'sailor5', 'sailor6', 'sailor7', 'sailor8', 'helmsman'];
    const ps = ids.map((id, i) => { const p = cast(id); p.group.position.x = (i - 4) * 1.05; p.group.rotation.y = -0.25; add(p.group); return p; });
    panel(40, 170, 1840, 640, V(0, 1.25, 8.6), V(0, 0.95, 0), 34);
    compose(); header('THE CREW', 'Eight sailors and the helmsman — identical in every shot');
    ids.forEach((id, i) => { label(CAST[id].name.toUpperCase(), 140 + i * 205, 850, 17); ctx.fillStyle = '#8f8778'; ctx.font = 'italic 17px "Fell"'; ctx.fillText(CAST[id].note, 140 + i * 205, 876); });
    void ps;
  },
  harbor() {
    reset(); clearAll();
    const ids = ['guard1', 'guard2', 'guard3', 'inspector', 'fisherman', 'worker1', 'worker2', 'worker3', 'worker4'];
    ids.forEach((id, i) => { const p = cast(id); p.group.position.x = (i - 4) * 1.05; p.group.rotation.y = -0.25; add(p.group); });
    panel(40, 170, 1840, 640, V(0, 1.25, 8.6), V(0, 0.95, 0), 34);
    compose(); header('THE HARBOUR', 'Guards, the investigator, dock workers and the old fisherman');
    ids.forEach((id, i) => { label(CAST[id].name.replace('Harbour guard', 'Guard').toUpperCase(), 140 + i * 205, 850, 15); ctx.fillStyle = '#8f8778'; ctx.font = 'italic 17px "Fell"'; ctx.fillText(CAST[id].note, 140 + i * 205, 876); });
  },
  ship() {
    reset(); clearAll();
    const s = buildShip({ torn: true, lanternLights: 0 }); s.update(1, 0.4, 0); s.lanterns.forEach((l) => l.set(0.6)); add(s.group); s.group.position.y = 2.0;
    floor.visible = false; r.setClearColor(0x161b22);
    panel(40, 160, 1100, 520, V(-10, 12, 62), V(2, 9, 0), 34);
    panel(1160, 160, 720, 520, V(-58, 9, 0.01), V(0, 9, 0), 30);
    panel(40, 700, 900, 330, V(-25, 6.2, 2.5), V(-15, 6.05, 0), 24);
    const b = buildBoat(); b.group.position.set(40, 2.2, 0); add(b.group);
    panel(960, 700, 920, 330, V(44, 4.5, 7), V(40, 2.6, 0), 30);
    floor.visible = true;
    compose(); header('THE BLACK REVENANT', 'Three-masted, torn sails, gold nameboard on the transom — plus the fisherman’s boat');
    label('BROADSIDE', 590, 700, 18); label('STERN', 1520, 700, 18); label('NAMEBOARD', 490, 1050, 18); label('FISHERMAN’S BOAT', 1420, 1050, 18);
  },
};
window.REF = { sheets: Object.keys(SHEETS), render(n) { ctx.fillStyle = '#0c0f14'; ctx.fillRect(0, 0, W, H); SHEETS[n](); return out.toDataURL('image/png'); }, ready: true };
