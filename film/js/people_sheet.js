// "Crew photo" sheets for the second-generation characters (people.js).
import * as THREE from 'three';
import { buildPerson } from './people.js';
import { woodTexture } from './textures.js';

const W = 1920, H = 1080;
async function fonts() {
  for (const [n, u] of [['FellSC', 'fonts/fell-sc.woff2'], ['Fell', 'fonts/fell-italic.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
}
await fonts();
const gl = document.createElement('canvas'); gl.width = W; gl.height = H;
const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true);
const out = document.getElementById('out'), ctx = out.getContext('2d');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- golden-hour deck
const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#3b5578'); g.addColorStop(0.55, '#c99a72'); g.addColorStop(0.75, '#f0c088'); g.addColorStop(1, '#7a5a48');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.fog = new THREE.Fog(0xd8a77c, 30, 90);
scene.add(new THREE.HemisphereLight(0xb8c8e0, 0x4a3426, 1.15));
const sun = new THREE.DirectionalLight(0xffcf98, 3.4); sun.position.set(-6, 5, 7); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -3, near: 0.5, far: 30 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun);
const rim = new THREE.DirectionalLight(0x9cc0e8, 1.4); rim.position.set(5, 4, -6); scene.add(rim);
const wood = woodTexture({ seed: 3, base: [120, 84, 54], planks: 10 }); wood.repeat.set(4, 4);
const deck = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.85 }));
deck.rotation.x = -Math.PI / 2; deck.receiveShadow = true; scene.add(deck);
const woodM = new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 5, base: [96, 64, 40], planks: 4 }), roughness: 0.8 });
const rail = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 0.16), woodM); rail.position.set(0, 1.05, -2.2); rail.castShadow = rail.receiveShadow = true; scene.add(rail);
for (let k = -8; k <= 8; k += 1.1) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.0, 8), woodM); p.position.set(k, 0.5, -2.2); p.castShadow = true; scene.add(p); }
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 14, 16), woodM); mast.position.set(4.6, 7, -1.2); mast.castShadow = true; scene.add(mast);
for (let k = 0; k < 6; k++) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 9, 5), new THREE.MeshStandardMaterial({ color: 0x5a4a34 })); rope.position.set(5.6 + k * 0.25, 4.5, -2.1); rope.rotation.z = 0.32; scene.add(rope); }
const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 18), woodM); barrel.position.set(-4.3, 0.4, -1.4); barrel.castShadow = barrel.receiveShadow = true; scene.add(barrel);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshStandardMaterial({ color: 0x2a4a5e, roughness: 0.25, metalness: 0.3 }));
sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.6, -60); scene.add(sea);

// ---- props
const brass = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.85, roughness: 0.3 });
function telescope() { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.34, 14), brass); a.rotation.x = Math.PI / 2; a.position.z = 0.1; g.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.2, 14), brass); b.rotation.x = Math.PI / 2; b.position.z = 0.34; g.add(b); return g; }
function lantern() {
  const g = new THREE.Group(); const fr = new THREE.MeshStandardMaterial({ color: 0x1c1610, metalness: 0.6, roughness: 0.5 });
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 4), fr); top.position.y = -0.04; g.add(top);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.6) })); glass.position.y = -0.15; g.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 8), fr); base.position.y = -0.23; g.add(base);
  const l = new THREE.PointLight(0xffb060, 1.2, 3, 2); l.position.y = -0.15; g.add(l); return g;
}
function chart() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12), new THREE.MeshStandardMaterial({ color: 0xe6d6b0, roughness: 0.9 })); m.rotation.z = Math.PI / 2; return m; }
function mug() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), woodM); m.position.y = 0.02; return m; }

// ---- the crew
export const CREW = {
  captain: { name: 'Captain Elias Crane', note: 'Weathered, stern, always first to the rail',
    opts: { skin: 0xd8a07c, hair: 0x2a1c14, hairStyle: 'tied', beard: 0x2a1c14, beardStyle: 'full', iris: 0x3a5a6a, nose: 'hook', coat: 0x1a2440, coatLen: 0.75, trim: 0xd0a24a, vest: 0x6a1a18, shirt: 0xe8e0cc, trousers: 0x2a2420, hat: 'tricorne', hatColor: 0x18140f, sash: 0x7a1a16, build: 1.05, height: 1.03 } },
  mate: { name: 'First mate Ruth Okafor', note: 'Calm, sharp-eyed, keeps the crew in line',
    opts: { skin: 0x7a4e34, hair: 0x120c08, hairStyle: 'curly', iris: 0x2a1a0e, nose: 'button', coat: 0x4a3a2a, coatLen: 0.55, shirt: 0xe0d6be, trousers: 0x3a3428, scarf: 0x2a5a5a, build: 0.92, height: 0.97, earring: true } },
  bosun: { name: 'Bosun "Big" Haldor', note: 'Huge, loud, soft heart',
    opts: { skin: 0xe2ae8a, hair: 0xb8642a, hairStyle: 'bald', beard: 0xb8642a, beardStyle: 'full', iris: 0x4a6a3a, nose: 'bulb', stripes: 0x1e2a48, trousers: 0x5a4a38, scarf: 0x6a1a14, build: 1.3, belly: 0.6, height: 1.06 } },
  navigator: { name: 'Navigator Tobias Wren', note: 'Bookish, nervous, carries the charts',
    opts: { skin: 0xe8bc9a, hair: 0x6a4a2a, hairStyle: 'short', iris: 0x5a7a9a, nose: 'long', coat: 0x3a4a3a, coatLen: 0.45, shirt: 0xf0ead8, trousers: 0x4a4434, scarf: 0x8a6a2a, build: 0.85, height: 0.99, sleeves: 'long' } },
  lookout: { name: 'Lookout "One-eye" Marek', note: 'Sees things no one else does',
    opts: { skin: 0xc48a64, hair: 0x2a2420, hairStyle: 'short', beard: 0x2a2420, beardStyle: 'goatee', iris: 0x3a2a1a, nose: 'hook', shirt: 0xd8ccb0, trousers: 0x4a3a2c, hat: 'bandana', hatColor: 0x8a1a1a, build: 0.95, patch: true, earring: true } },
  cook: { name: 'Cook Abel Moss', note: 'Old salt, tells the stories',
    opts: { skin: 0xd09a78, hair: 0xd8d4cc, hairStyle: 'bald', beard: 0xd8d4cc, beardStyle: 'full', iris: 0x5a5a4a, nose: 'bulb', shirt: 0xcfc4a8, vest: 0x5a3a2a, trousers: 0x3a3a34, hat: 'beanie', hatColor: 0x3a4a5a, build: 1.05, belly: 0.7, height: 0.95 } },
  sailor: { name: 'Sailor Jonah Pike', note: 'Young, brave, a bit reckless',
    opts: { skin: 0xb07650, hair: 0x1a120c, hairStyle: 'short', iris: 0x2a1a0e, nose: 'button', stripes: 0x7a1a18, trousers: 0x6a604c, hat: 'beanie', hatColor: 0x6a2a1a, build: 0.95, height: 0.98 } },
  boy: { name: 'Cabin boy Finn', note: 'Twelve years old, sees the legend begin',
    opts: { skin: 0xf0c4a0, hair: 0xc88a3a, hairStyle: 'curly', iris: 0x3a6a8a, nose: 'button', shirt: 0xe8dcc0, vest: 0x2a4a6a, trousers: 0x5a4a3a, build: 0.82, height: 0.78 } },
};

let current = [];
const reset = () => { current.forEach((o) => scene.remove(o)); current = []; };
const add = (o) => { scene.add(o); current.push(o); return o; };
const person = (id) => { const p = buildPerson(CREW[id].opts); add(p.group); return p; };
function view(x, y, w, h, eye, target, fov) {
  r.setViewport(x, H - y - h, w, h); r.setScissor(x, H - y - h, w, h);
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.05, 300); cam.position.copy(eye); cam.lookAt(target);
  r.render(scene, cam); return cam;
}
const clearAll = () => { r.setViewport(0, 0, W, H); r.setScissor(0, 0, W, H); r.setClearColor(0x0c0f14); r.clear(); };
function title(t, sub, x = 60, y = 78) {
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#f3dca2'; ctx.font = '50px "FellSC"'; ctx.textAlign = 'left'; ctx.fillText(t, x, y);
  ctx.fillStyle = '#f0e6d2'; ctx.font = 'italic 25px "Fell"'; ctx.fillText(sub, x + 2, y + 36); ctx.shadowBlur = 0;
}
function label(t, sub, x, y) {
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10; ctx.textAlign = 'center';
  ctx.fillStyle = '#f3dca2'; ctx.font = '21px "FellSC"'; ctx.fillText(t, x, y);
  if (sub) { ctx.fillStyle = '#efe5d0'; ctx.font = 'italic 17px "Fell"'; ctx.fillText(sub, x, y + 22); } ctx.shadowBlur = 0;
}

const SHEETS = {
  crew_photo() {
    reset(); clearAll();
    const P = {}, place = (id, x, z, ry) => { const p = person(id); p.group.position.set(x * 0.9, 0, z); p.group.rotation.y = ry; P[id] = p; return p; };
    // left to right
    place('cook', -3.6, -0.6, 0.35).pose({ lean: 0.04, armL: [-0.5, 0.1, 0.4], elbowL: 1.5, armR: [0.1, 0.1], elbowR: 0.3, expr: 'happy', yaw: 0.25, look: [0.3, 0], curlL: 0.9 });
    P.cook.arms[0].userData.grip.add(mug());
    place('lookout', -2.45, 0.1, 0.2).pose({ armR: [-2.6, 0.25], elbowR: 0.1, armL: [-0.2, 0.2], elbowL: 0.4, expr: 'scared', pitch: -0.25, yaw: -0.3, look: [-0.2, 0.5], curlR: 0.25, lean: -0.05, legL: -0.15, kneeL: 0.2 });
    place('navigator', -1.25, -0.3, 0.15).pose({ armL: [-0.6, 0.0, 0.6], elbowL: 1.4, armR: [-0.6, 0.05, 0.6], elbowR: 1.4, expr: 'worried', pitch: 0.15, yaw: 0.2, look: [0.2, -0.3], curl: 0.8 });
    P.navigator.arms[1].userData.grip.add(chart());
    place('captain', 0.05, 0.55, -0.05).pose({ armR: [-0.95, -0.05], elbowR: 0.9, armL: [0.25, 0.55, 1.5], elbowL: 1.7, wristL: 0.3, expr: 'determined', yaw: -0.1, look: [-0.1, 0.05], curlR: 0.85, legL: -0.2, kneeL: 0.12, legR: 0.12 });
    const tel = telescope(); tel.rotation.x = -0.4; P.captain.arms[1].userData.grip.add(tel);
    place('mate', 1.25, 0.1, -0.25).pose({ armL: [-0.3, 0.15, 1.15], elbowL: 2.0, armR: [-0.4, 0.15, 1.05], elbowR: 2.0, expr: 'neutral', smile: 0.25, yaw: -0.35, look: [-0.4, 0], curl: 0.6, lean: -0.03, side: 0.04 });
    place('bosun', 2.45, -0.35, -0.35).pose({ armL: [0.2, 0.6, 1.5], elbowL: 1.6, armR: [0.2, 0.6, 1.5], elbowR: 1.6, expr: 'shout', yaw: -0.2, curl: 0.9, lean: -0.06, legL: -0.1, legR: 0.1 });
    place('sailor', 3.55, 0.2, -0.45).walk(0.9, 0.9, { expr: 'determined', yaw: 0.1 });
    P.sailor.arms[0].userData.grip.add(lantern());
    place('boy', 0.85, 1.35, -0.15).pose({ armL: [-0.3, 0.1], elbowL: 0.5, armR: [-1.4, 0.2], elbowR: 0.3, expr: 'awe', pitch: -0.35, yaw: -0.35, look: [-0.4, 0.6], curlR: 0.15, legL: -0.1 });
    const cam = view(0, 0, W, H, V(0.2, 1.3, 6.3), V(0.0, 0.92, 0), 40);
    ctx.drawImage(gl, 0, 0);
    title('THE NEW CREW', 'Lost Legends · new character style — jointed, expressive, every face different');
    // name each person under their feet (projected from 3D)
    for (const [id, p] of Object.entries(P)) {
      const v = p.group.position.clone(); v.y -= 0.02; v.project(cam);
      const n = CREW[id].name.split(' ').slice(-1)[0].replace(/"/g, '').toUpperCase();
      label(id === 'boy' ? 'FINN' : n, id === 'captain' ? 'captain' : id === 'boy' ? 'cabin boy' : id === 'mate' ? 'first mate' : id, (v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H + 40);
    }
  },
  faces() {
    reset(); clearAll();
    const ex = ['neutral', 'happy', 'scared', 'angry', 'shout', 'awe', 'worried', 'sad'];
    const ids = ['captain', 'mate', 'lookout', 'boy', 'bosun', 'navigator', 'cook', 'sailor'];
    ex.forEach((e, i) => {
      const p = person(ids[i]); p.group.position.set(i * 3, 0, 0);
      const look = e === 'scared' ? [0.35, 0.2] : e === 'sad' ? [0, -0.5] : e === 'awe' ? [0, 0.5] : [0, 0];
      p.pose({ expr: e, look, armL: [0, 0.1], armR: [0, 0.1], pitch: e === 'sad' ? 0.2 : e === 'awe' ? -0.15 : 0 });
      const h = new THREE.Vector3(); p.head.getWorldPosition(h); h.y += 0.13 * p.group.scale.y * 1.16;
      const col = i % 4, row = Math.floor(i / 4);
      view(40 + col * 465, 150 + row * 450, 445, 410, V(h.x + 0.4, h.y + 0.06, h.z + 1.15), h, 24);
    });
    ctx.drawImage(gl, 0, 0);
    title('FACES', 'Eyes look and blink, brows and mouth carry the emotion');
    ex.forEach((e, i) => label(e.toUpperCase(), CREW[ids[i]].name.split(' ').slice(-1)[0], 262 + (i % 4) * 465, 590 + Math.floor(i / 4) * 450));
  },
  walk() {
    reset(); clearAll();
    for (let k = 0; k < 8; k++) {
      const p = person('sailor'); p.group.position.set(k * 0.95 - 3.33, 0, 0); p.group.rotation.y = Math.PI / 2;
      p.walk((k / 8) * Math.PI * 2, 1, { expr: 'neutral' });
    }
    view(0, 140, W, 900, V(0, 0.95, 6.4), V(0, 0.78, 0), 34);
    const q = person('captain'); q.group.position.set(-30, 0, 0); q.group.rotation.y = 0.6;
    q.pose({ armR: [-1.5, 0.2], elbowR: 0.15, expr: 'shout', yaw: 0.3, curlR: 0.2 });
    ctx.drawImage(gl, 0, 0);
    title('THE WALK', 'Heel strike · bent knee on the swing · counter-swinging arms · bounce and twist');
  },
};
window.REF = { sheets: Object.keys(SHEETS), render(n) { ctx.fillStyle = '#0c0f14'; ctx.fillRect(0, 0, W, H); SHEETS[n](); return out.toDataURL('image/png'); }, ready: true };
