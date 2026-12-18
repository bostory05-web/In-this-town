// Ep17's new worlds, in the Granny Short's cel-shaded look (toon ramp + ink outlines, bright cartoon colours):
//   peak    the top of Mount Everest: a snow summit with a flat rock and prayer flags, far peaks, clouds below,
//           blowing snow, a slope to sled down and an avalanche of snow puffs
//   deep    the bottom of the Mariana Trench: dark blue, a rocky floor between trench walls, marine snow, bubbles,
//           an anglerfish with a glowing lure, a yellow submarine
//   desert  Death Valley: cracked salt-pan ground, orange dunes, purple mountains, a white sun, a mirage lake,
//           a frying egg on a rock and a dust storm wall
//   storm   the Bermuda Triangle: open sea with moving waves, a storm that rolls in (dark sky, rain, lightning)
//           and a whirlpool
import * as THREE from 'three';
import { toon, M, canvasTex } from '../epgranny/toon3d.js';
import { skyTex, cloud, lights, rockGeo, dot } from '../epgranny/sets.js';
import { mulberry32 } from '../util.js';

const V = (...a) => new THREE.Vector3(...a);
function points(n, rnd, box, size, color, opacity = 1) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { seed[i * 3 + j] = rnd(); p[i * 3 + j] = box[j][0] + seed[i * 3 + j] * (box[j][1] - box[j][0]); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ color, size, map: dot(), transparent: true, opacity, depthWrite: false, sizeAttenuation: true });
  const o = new THREE.Points(g, m); o.userData = { seed, box }; o.frustumCulled = false; return o;
}
function movePoints(o, fn) { const p = o.geometry.attributes.position, s = o.userData.seed, b = o.userData.box; for (let i = 0; i < p.count; i++) { const r = fn(s[i * 3], s[i * 3 + 1], s[i * 3 + 2], i); p.setXYZ(i, b[0][0] + r[0] * (b[0][1] - b[0][0]), b[1][0] + r[1] * (b[1][1] - b[1][0]), b[2][0] + r[2] * (b[2][1] - b[2][0])); } p.needsUpdate = true; }
const fr = (x) => x - Math.floor(x);

// ---- Everest ------------------------------------------------------------------------------------------------
export const SLOPE = { dir: V(0.55, 0, 0.835).normalize(), grade: 0.72 }; // the sled run: down and toward +z
export function slopeAt(s) { return V(SLOPE.dir.x * s, -SLOPE.grade * s, SLOPE.dir.z * s); } // s metres down the run from the summit
export function buildPeak() {
  const scene = new THREE.Scene(); scene.background = skyTex('#1556d0', '#5aa6ff', '#e4f3ff');
  scene.fog = new THREE.Fog(0xe4f3ff, 60, 520);
  const L = lights(scene, { sky: 0xffffff, ground: 0x7fa6e8, hemi: 1.15, sun: 0xfff2dc, sunI: 2.6, sunPos: [6, 10, 5], shadow: 4 });
  const rnd = mulberry32(17);
  const snow = toon(0xf6fbff), rockM = toon(0x5b5f70);
  const summit = M(new THREE.CylinderGeometry(2.2, 62, 45, 48, 6), snow, { pos: [0, -22.5, 0], parent: scene, ink: 0.6 }); summit.receiveShadow = true;
  { const p = summit.geometry.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < 22) { const a = Math.atan2(v.z, v.x); const n = 1 + 0.06 * Math.sin(a * 7) + 0.04 * Math.sin(a * 13 + v.y); v.x *= n; v.z *= n; } p.setXYZ(i, v.x, v.y, v.z); } summit.geometry.computeVertexNormals(); }
  const slab = M(rockGeo(0.9, 2, 3, 0.35), rockM, { pos: [-0.2, -0.05, -0.15], parent: scene }); slab.scale.set(1.3, 1, 1.1);
  for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, d = 2.5 + rnd() * 6; M(rockGeo(0.4 + rnd() * 0.8, 2, i, 0.6), rockM, { pos: [Math.cos(a) * d, -d * 0.7 + 0.1, Math.sin(a) * d], parent: scene }); }
  // prayer flags from a pole to a rock
  const pole = M(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), toon(0x7a5a3a), { pos: [-1.6, 0.6, -1.1], parent: scene });
  void pole;
  const flags = [], cols = [0x2f7bff, 0xffffff, 0xe8263a, 0x2fbf4a, 0xffd21a];
  const a0 = V(-1.6, 1.45, -1.1), a1 = V(1.9, -0.6, -1.8);
  for (let i = 0; i < 14; i++) { const k = (i + 0.5) / 14, p = a0.clone().lerp(a1, k); p.y -= Math.sin(k * Math.PI) * 0.35;
    const f = M(new THREE.PlaneGeometry(0.16, 0.2), toon(cols[i % 5], { side: THREE.DoubleSide }), { pos: [p.x, p.y - 0.1, p.z], parent: scene, ink: 0.4 }); f.userData.p = p; flags.push(f); }
  // far peaks and the clouds below
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + rnd() * 0.3, d = 140 + rnd() * 180, h = 50 + rnd() * 60;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * d, -70, Math.sin(a) * d); scene.add(g);
    M(new THREE.ConeGeometry(h * 0.7, h, 7), toon(0x7d8aa8), { parent: g, pos: [0, h / 2, 0], ink: 0.3, shadow: false });
    M(new THREE.ConeGeometry(h * 0.31, h * 0.45, 7), snow, { parent: g, pos: [0, h * 0.78, 0], ink: 0.3, shadow: false }); }
  for (let i = 0; i < 26; i++) { const c = cloud(rnd, 6 + rnd() * 10); const a = rnd() * Math.PI * 2, d = 40 + rnd() * 200; c.position.set(Math.cos(a) * d, -34 - rnd() * 20, Math.sin(a) * d); scene.add(c); }
  const blow = points(900, rnd, [[-14, 14], [-6, 8], [-14, 14]], 0.09, 0xffffff, 0.9); scene.add(blow);
  // the avalanche: a wall of snow puffs that rolls down the run behind the sled
  const aval = []; for (let i = 0; i < 34; i++) { const s = M(new THREE.IcosahedronGeometry(1, 2), snow, { parent: scene, ink: 0.8, shadow: false }); s.visible = false; s.userData = { x: (rnd() - 0.5) * 3.6, r: 0.5 + rnd() * 0.9, ph: rnd() }; aval.push(s); }
  const crack = M(new THREE.PlaneGeometry(3.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x3a5a9a, transparent: true, opacity: 0 }), { rot: [-Math.PI / 2, 0, 0.4], pos: [0.4, 0.02, 1.4], parent: scene, ink: 0, shadow: false, receive: false });
  const W = { scene, flags, blow, aval, crack, summit, slab, sun: L.sun, hemi: L.hemi };
  W.tick = (t, wind = 1, av = -1, sledS = 0, path = slopeAt) => { // av: avalanche progress (seconds since it starts; < 0 none); sledS: where the sled is on path(s)
    flags.forEach((f, i) => { f.rotation.set(Math.sin(t * 7 + i) * 0.35 * wind, 0.4 + Math.sin(t * 5 + i * 2) * 0.3 * wind, 0); });
    movePoints(blow, (a, b, c) => [fr(a + t * 0.09 * wind), fr(b - t * 0.015), fr(c + t * 0.02 * wind + Math.sin(t + a * 9) * 0.01)]);
    const c0 = path(sledS); blow.position.set(c0.x, c0.y, c0.z);
    crack.material.opacity = av >= -0.6 ? Math.min(1, (av + 0.6) * 3) : 0;
    aval.forEach((s, i) => { const u = s.userData; s.visible = av > 0; if (!s.visible) return;
      const front = (sledS - 2.2 - u.ph * 2.5 + Math.sin(t * 3 + i) * 0.3), p = path(front);
      const side = V(-SLOPE.dir.z, 0, SLOPE.dir.x).multiplyScalar(u.x);
      s.position.set(p.x + side.x, p.y + u.r * 0.6 + Math.abs(Math.sin(t * 4 + i)) * 0.3, p.z + side.z); s.scale.setScalar(u.r * Math.min(1, av * 2)); s.rotation.set(t * 2 + i, t, 0); });
  };
  W.tick(0);
  return W;
}

// ---- the bottom of the ocean ------------------------------------------------------------------------------------
export function buildDeep() {
  const scene = new THREE.Scene(); scene.background = skyTex('#06315f', '#041d3d', '#020b1c');
  scene.fog = new THREE.Fog(0x052448, 5, 34);
  const hemi = new THREE.HemisphereLight(0x5aa6ff, 0x0b1830, 1.0); scene.add(hemi);
  const key = new THREE.DirectionalLight(0x9fd0ff, 1.3); key.position.set(-3, 8, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 40 }); scene.add(key);
  const rnd = mulberry32(29);
  const floorTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#3b4a6a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(20,30,55,0.5)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc((i * 89) % w, (i * 47) % h, 3 + (i % 4), 0, 7); c.fill(); } }, { repeat: [24, 24] });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), toon(0xffffff, { map: floorTex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rockM = toon(0x2c3858);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -26 + i * 6.5 + rnd() * 2; M(rockGeo(4 + rnd() * 3, 2, i * s, 1.6), rockM, { pos: [s * (7 + rnd() * 3), 3 + rnd() * 4, z], parent: scene, ink: 0.6 }); }
  for (let i = 0; i < 14; i++) { const a = rnd() * Math.PI * 2, d = 2.2 + rnd() * 5; M(rockGeo(0.2 + rnd() * 0.5, 1, i, 0.6), rockM, { pos: [Math.cos(a) * d, 0.05, Math.sin(a) * d - 1], parent: scene }); }
  // little glowing sea things on the floor
  for (let i = 0; i < 10; i++) { const a = rnd() * Math.PI * 2, d = 3 + rnd() * 6; M(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.6, 1.8) }), { pos: [Math.cos(a) * d, 0.06, Math.sin(a) * d], parent: scene, ink: 0, shadow: false }); }
  const snowP = points(700, rnd, [[-8, 8], [0, 7], [-8, 6]], 0.05, 0xcfe6ff, 0.7); scene.add(snowP);
  const bubbles = []; for (let i = 0; i < 16; i++) { const b = M(new THREE.SphereGeometry(0.03 + rnd() * 0.03, 10, 8), toon(0xd8f4ff, { transparent: true, opacity: 0.7 }), { parent: scene, ink: 0.5, shadow: false }); b.userData = { ph: rnd(), x: (rnd() - 0.5) * 0.3 }; bubbles.push(b); }
  // the anglerfish
  const fish = new THREE.Group(); scene.add(fish);
  const fishM = toon(0x4a3a62), finM = toon(0x6b5590);
  const fbody = M(new THREE.SphereGeometry(0.55, 28, 20), fishM, { parent: fish, scale: [1, 0.9, 1.1] });
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.35); fish.add(jaw);
  M(new THREE.SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), fishM, { parent: jaw, scale: [1.1, 0.8, 1] });
  M(new THREE.CircleGeometry(0.4, 24), toon(0x2a0814, { side: THREE.DoubleSide }), { parent: jaw, rot: [-Math.PI / 2, 0, 0], ink: 0, pos: [0, 0.005, 0], scale: [1.08, 1, 1] });
  for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275; M(new THREE.ConeGeometry(0.035, 0.16, 5), toon(0xfdfbea), { parent: jaw, pos: [Math.sin(a) * 0.4, 0.06, Math.cos(a) * 0.36], ink: 0.5 }); }
  for (let i = 0; i < 8; i++) { const a = -1.0 + i * 0.29; M(new THREE.ConeGeometry(0.03, 0.13, 5), toon(0xfdfbea), { parent: fbody, pos: [Math.sin(a) * 0.5, -0.12, Math.cos(a) * 0.46], rot: [Math.PI, 0, 0], ink: 0.5 }); }
  for (const s of [-1, 1]) { M(new THREE.SphereGeometry(0.11, 14, 10), toon(0xfff6c8), { parent: fbody, pos: [s * 0.27, 0.22, 0.36] }); M(new THREE.SphereGeometry(0.05, 10, 8), toon(0x111111), { parent: fbody, pos: [s * 0.29, 0.23, 0.45], ink: 0 });
    M(new THREE.ConeGeometry(0.16, 0.34, 4), finM, { parent: fish, pos: [s * 0.55, -0.05, -0.05], rot: [0, 0, s * -1.9], scale: [1, 1, 0.3] }); }
  const tailF = M(new THREE.ConeGeometry(0.3, 0.45, 4), finM, { parent: fish, pos: [0, 0, -0.75], rot: [-Math.PI / 2, 0, 0], scale: [0.3, 1, 1] });
  const stalkCurve = new THREE.QuadraticBezierCurve3(V(0, 0.42, 0.1), V(0, 1.05, 0.25), V(0, 0.92, 0.82));
  M(new THREE.TubeGeometry(stalkCurve, 16, 0.018, 6), fishM, { parent: fish });
  const lure = M(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 0.9) }), { parent: fish, pos: [0, 0.88, 0.85], ink: 0.6, shadow: false });
  const lureLight = new THREE.PointLight(0xfff1a0, 0, 6, 1.6); lure.add(lureLight);
  // the submarine
  const sub = new THREE.Group(); scene.add(sub);
  const yel = toon(0xffcc1a);
  M(new THREE.CapsuleGeometry(0.7, 2.2, 8, 20), yel, { parent: sub, rot: [0, 0, Math.PI / 2] });
  M(new THREE.CylinderGeometry(0.32, 0.4, 0.6, 16), yel, { parent: sub, pos: [0.1, 0.85, 0] });
  for (let i = 0; i < 3; i++) M(new THREE.CircleGeometry(0.17, 20), toon(0x9fe8ff), { parent: sub, pos: [-0.7 + i * 0.6, 0.1, 0.69], ink: 0.8 });
  const prop = M(new THREE.BoxGeometry(0.06, 0.8, 0.18), toon(0x8a8a90), { parent: sub, pos: [-1.95, 0, 0] });
  const subLight = new THREE.SpotLight(0xfff4c8, 0, 18, 0.5, 0.5); subLight.position.set(1.8, 0, 0); sub.add(subLight); subLight.target.position.set(6, -3, 0); sub.add(subLight.target);
  sub.visible = false;
  const W = { scene, fish, jaw, lure, lureLight, tailF, sub, prop, subLight, bubbles, snowP, hemi, key };
  W.tick = (t) => {
    movePoints(snowP, (a, b, c) => [fr(a + Math.sin(t * 0.3 + b * 9) * 0.004), fr(b - t * 0.012), c]);
    tailF.rotation.y = Math.sin(t * 6) * 0.4; prop.rotation.x = t * 14;
    lure.material.color.setRGB(2.2 + Math.sin(t * 5) * 0.3, 2.0 + Math.sin(t * 5) * 0.3, 0.9);
  };
  W.bubbleUp = (t, at, amt = 1) => bubbles.forEach((b, i) => { const k = fr(t * 0.6 + b.userData.ph); b.visible = amt > 0; b.position.set(at.x + b.userData.x + Math.sin(k * 9 + i) * 0.04, at.y + k * 2.2, at.z + (i % 3 - 1) * 0.05); b.scale.setScalar(0.6 + k); });
  W.tick(0);
  return W;
}

// ---- Death Valley -------------------------------------------------------------------------------------------------
export function buildDesert() {
  const scene = new THREE.Scene(); scene.background = skyTex('#3f95ee', '#9ccff5', '#ffe7bf');
  scene.fog = new THREE.Fog(0xffe2b4, 60, 420);
  const L = lights(scene, { sky: 0xfff8ea, ground: 0xf0b070, hemi: 1.15, sun: 0xffffff, sunI: 3.0, sunPos: [3, 12, 4], shadow: 4 });
  const rnd = mulberry32(41);
  const pan = canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#efe1c4'; c.fillRect(0, 0, w, h); const r2 = mulberry32(3); c.strokeStyle = '#b89a6c'; c.lineWidth = 3;
    for (let i = 0; i < 160; i++) { const x = r2() * w, y = r2() * h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) c.lineTo(x + (r2() - 0.5) * 140, y + (r2() - 0.5) * 140); c.stroke(); } }, { repeat: [10, 10] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), toon(0xffffff, { map: pan })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const duneM = toon(0xf0a85a);
  for (let i = 0; i < 18; i++) { const a = rnd() * Math.PI * 2, d = 26 + rnd() * 50; const s = 6 + rnd() * 9; M(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), duneM, { pos: [Math.cos(a) * d, -0.2, Math.sin(a) * d], scale: [s * 1.6, s * 0.45, s], rot: [0, a, 0], parent: scene, ink: 0.4, shadow: false }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, d = 160 + rnd() * 60, h = 25 + rnd() * 30; M(new THREE.ConeGeometry(h * 1.4, h, 6), toon(0x9a6a8a), { pos: [Math.cos(a) * d, h / 2 - 2, Math.sin(a) * d], parent: scene, ink: 0.3, shadow: false }); }
  const rockM = toon(0xa87a52);
  const eggRock = M(rockGeo(0.45, 2, 5, 0.45), rockM, { pos: [1.05, 0.12, 0.55], parent: scene });
  for (let i = 0; i < 7; i++) { const a = rnd() * Math.PI * 2, d = 3 + rnd() * 6; M(rockGeo(0.2 + rnd() * 0.4, 1, i, 0.6), rockM, { pos: [Math.cos(a) * d, 0.05, Math.sin(a) * d], parent: scene }); }
  const sunDisc = M(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.4), fog: false }), { pos: [60, 120, -220], parent: scene, ink: 0, shadow: false });
  const mirage = M(new THREE.PlaneGeometry(70, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(120,190,255,0)'); g.addColorStop(0.5, 'rgba(110,185,255,0.95)'); g.addColorStop(1, 'rgba(120,190,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false }), { rot: [0, 0, 0], pos: [0, 0.7, -16], parent: scene, ink: 0, shadow: false, receive: false });
  // the egg: white, a yolk, and little fry bubbles
  const egg = new THREE.Group(); egg.position.set(1.05, 0.33, 0.6); scene.add(egg);
  const white = M(new THREE.CircleGeometry(0.13, 24), toon(0xffffff), { parent: egg, rot: [-Math.PI / 2, 0, 0], ink: 0.6 });
  const yolk = M(new THREE.SphereGeometry(0.05, 16, 10), toon(0xffb81a), { parent: egg, pos: [0.01, 0.01, 0], scale: [1, 0.55, 1], ink: 0.6 });
  egg.visible = false; void white; void yolk;
  const shell = M(new THREE.SphereGeometry(0.06, 14, 10), toon(0xfff2dc), { parent: scene, scale: [1, 1.3, 1], ink: 0.7 }); shell.visible = false;
  // the park sign
  const sign = new THREE.Group(); sign.position.set(-2.2, 0, -1.2); sign.rotation.y = 0.5; scene.add(sign);
  M(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), toon(0x7a5232), { parent: sign, pos: [0, 0.6, -0.07] });
  M(new THREE.BoxGeometry(0.9, 0.42, 0.05), toon(0xffffff, { map: canvasTex(512, 240, (c, w, h) => { c.fillStyle = '#7a4a22'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f2e2b8'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = '#f2e2b8'; c.textAlign = 'center'; c.font = 'bold 54px Anton, sans-serif'; c.fillText('PLEASE', w / 2, 90); c.fillText('DON\'T FRY EGGS', w / 2, 170); }) }), { parent: sign, pos: [0, 1.15, 0] });
  // the dust storm: a wall of tan puffs coming from far away
  const dust = []; const dustM = toon(0xd9a26a);
  for (let i = 0; i < 40; i++) { const s = M(new THREE.IcosahedronGeometry(1, 2), dustM, { parent: scene, ink: 0.5, shadow: false }); s.visible = false; s.userData = { x: (rnd() - 0.5) * 90, y: rnd(), r: 5 + rnd() * 7, ph: rnd() }; dust.push(s); }
  const haze = points(500, rnd, [[-10, 10], [0, 4], [-10, 10]], 0.12, 0xffd9a0, 0.5); scene.add(haze);
  const W = { scene, egg, shell, sign, eggRock, mirage, sunDisc, dust, haze, sun: L.sun, hemi: L.hemi };
  W.tick = (t, storm = -1, mir = 0) => { // storm: seconds since the wall appears (< 0: none); mir: mirage strength
    mirage.material.opacity = mir * (0.75 + 0.25 * Math.sin(t * 7)); mirage.position.z = -16 - mir * 2; mirage.visible = mir > 0.01;
    movePoints(haze, (a, b, c) => [fr(a + t * 0.02), fr(b + t * 0.01), c]);
    dust.forEach((s, i) => { const u = s.userData; s.visible = storm >= 0; if (!s.visible) return;
      const z = -90 + storm * 22 + u.ph * 6; s.position.set(u.x, u.r * 0.7 + u.y * 14, z); s.scale.setScalar(u.r * (1 + 0.1 * Math.sin(t * 2 + i))); s.rotation.set(t * 0.4 + i, t * 0.3, 0); });
  };
  W.tick(0);
  return W;
}

// ---- the Bermuda Triangle: open sea, storm, whirlpool ---------------------------------------------------------------
export function buildStorm() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x7cc6ff);
  scene.fog = new THREE.Fog(0xbfe6ff, 40, 420);
  const L = lights(scene, { sky: 0xeaf6ff, ground: 0x2a6fa8, hemi: 1.2, sun: 0xfff2d8, sunI: 2.5, sunPos: [5, 9, 6], shadow: 4 });
  const rnd = mulberry32(61);
  const seaGeo = new THREE.PlaneGeometry(160, 160, 90, 90); seaGeo.rotateX(-Math.PI / 2);
  const seaM = toon(0x1f9be0), sea = new THREE.Mesh(seaGeo, seaM); sea.receiveShadow = true; scene.add(sea);
  const far = new THREE.Mesh(new THREE.CircleGeometry(3000, 48), toon(0x1f9be0)); far.rotation.x = -Math.PI / 2; far.position.y = -0.3; scene.add(far);
  const base = Float32Array.from(seaGeo.attributes.position.array);
  const clouds = []; for (let i = 0; i < 18; i++) { const c = cloud(rnd, 8 + rnd() * 10, 0xffffff); const a = rnd() * Math.PI * 2, d = 90 + rnd() * 200; c.position.set(Math.cos(a) * d, 30 + rnd() * 40, Math.sin(a) * d); scene.add(c); clouds.push(c); }
  // whirlpool: a spiral disc and a funnel
  const spiral = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#156fb0'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); c.strokeStyle = '#bfe9ff'; c.lineCap = 'round';
    for (let arm = 0; arm < 5; arm++) { c.lineWidth = 9; c.beginPath(); for (let a = 0; a < 9; a += 0.05) { const r = a * 27; c.lineTo(Math.cos(a + arm * 1.256) * r, Math.sin(a + arm * 1.256) * r); } c.stroke(); } });
  const whirl = M(new THREE.CircleGeometry(9, 64), toon(0xffffff, { map: spiral, transparent: true }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.06, 0], parent: scene, ink: 0, shadow: false });
  const funnel = M(new THREE.ConeGeometry(2.4, 3.5, 40, 1, true), toon(0xffffff, { map: spiral, side: THREE.DoubleSide }), { rot: [Math.PI, 0, 0], pos: [0, -1.7, 0], parent: scene, ink: 0, shadow: false });
  whirl.visible = funnel.visible = false;
  // lightning bolt
  const bolt = new THREE.Group(); scene.add(bolt);
  { let p = V(0, 40, 0); const r2 = mulberry32(9); const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 1.6) });
    for (let i = 0; i < 12; i++) { const q = p.clone().add(V((r2() - 0.5) * 6, -40 / 12, (r2() - 0.5) * 2)); const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 6), boltM); const d = q.clone().sub(p); seg.position.copy(p).addScaledVector(d, 0.5); seg.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); seg.scale.y = d.length(); bolt.add(seg); p = q; } bolt.userData.end = p.clone(); }
  bolt.visible = false;
  const flashL = new THREE.PointLight(0xdfe8ff, 0, 60, 1.2); scene.add(flashL);
  const rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.55 }));
  { const n = 1400, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * 30, y = rnd() * 16, z = (rnd() - 0.5) * 30; p.set([x, y, z, x - 0.05, y - 0.5, z], i * 6); } rain.geometry.setAttribute('position', new THREE.BufferAttribute(p, 3)); rain.userData.base = p.slice(); }
  rain.frustumCulled = false; scene.add(rain);
  const calmSky = new THREE.Color(0x7cc6ff), darkSky = new THREE.Color(0x2b3442), calmFog = new THREE.Color(0xbfe6ff), darkFog = new THREE.Color(0x3a4656);
  const calmSea = new THREE.Color(0x1f9be0), darkSea = new THREE.Color(0x1c4a6a), white = new THREE.Color(0xffffff), grey = new THREE.Color(0x5d6676);
  const W = { scene, sea, whirl, funnel, bolt, flashL, rain, sun: L.sun, hemi: L.hemi };
  W.waveH = (x, z, t, storm) => (0.06 + storm * 0.35) * Math.sin(x * 0.5 + t * 1.3) + (0.04 + storm * 0.25) * Math.sin(z * 0.6 - t * 1.1 + x * 0.2);
  W.tick = (t, storm = 0, wh = 0, flash = 0, center = V()) => {
    scene.background.copy(calmSky).lerp(darkSky, storm); scene.fog.color.copy(calmFog).lerp(darkFog, storm);
    seaM.color.copy(calmSea).lerp(darkSea, storm); far.material.color.copy(seaM.color);
    clouds.forEach((c) => c.children.forEach((m) => m.material.color.copy(white).lerp(grey, storm)));
    L.sun.intensity = 2.5 * (1 - 0.75 * storm) + flash * 6; L.hemi.intensity = 1.2 * (1 - 0.4 * storm) + flash * 2;
    const p = seaGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3] + center.x, z = base[i * 3 + 2] + center.z; const r = Math.hypot(x, z);
      const dip = wh * 1.4 * Math.exp(-r * r / 30); p.setY(i, W.waveH(x, z, t, storm) * (1 - wh * Math.exp(-r * r / 60)) - dip); }
    p.needsUpdate = true; seaGeo.computeVertexNormals(); sea.position.set(center.x, 0, center.z);
    whirl.visible = funnel.visible = wh > 0.02; whirl.material.opacity = Math.min(1, wh * 1.5); whirl.rotation.z = t * 1.6; funnel.rotation.y = -t * 2.2; whirl.scale.setScalar(0.4 + wh * 0.6); funnel.scale.set(wh, wh, wh);
    rain.visible = storm > 0.25; rain.material.opacity = 0.55 * storm;
    if (rain.visible) { const b = rain.userData.base, q = rain.geometry.attributes.position.array; for (let i = 0; i < b.length; i += 3) { const j = i - (i % 6); const y0 = ((b[j + 1] - t * 14) % 16 + 16) % 16; q[i] = b[i] + center.x; q[i + 1] = y0 + (b[i + 1] - b[j + 1]); q[i + 2] = b[i + 2] + center.z; } rain.geometry.attributes.position.needsUpdate = true; }
    flashL.intensity = flash * 40;
  };
  W.tick(0);
  return W;
}
