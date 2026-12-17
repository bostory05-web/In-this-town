// Ep16 BERMUDA TRIANGLE sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean) and, new in this episode:
//   - the night sky's stars (they go out one by one when the storm comes) and the North Star over the starboard bow,
//     up at Bermuda's latitude (32 degrees)
//   - Saint Elmo's fire: blue, flickering, buzzing glows on the mast tips and the yardarms (ship space)
//   - lightning: a bolt drawn on a huge card in the sky, a new shape every strike (shots.js lights the world with it)
//   - the ghost ship: a grey, torn-sailed ship with no lights (builders.js buildShip), which the crew go aboard: her
//     wheel turns by itself and her bell rings once below
//   - the Sargasso Sea's golden weed floating round the ship, and the little candle light far out on the water
// 'in': the Ep7 inside: the ghost ship's cabin (the Ep7 captain's cabin by cold moonlight: dinner still on the table, a
// stopped clock, the open logbook) and the berth deck at night (Finn reads the logbook in his hammock by a candle).
import * as THREE from 'three';
import { buildSea, buildInside, BERTH, CABIN, LADDER, MESS } from '../ep7/sets.js';
import { buildShip } from '../builders.js';
import { flatCard } from '../ep11/sets.js';
import { MAINX, FOREX, DECK, TOPY } from '../ep7/ship.js';

export { flatCard, BERTH, CABIN, LADDER, MESS };
const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function glowTex(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, col] of stops) g.addColorStop(k, col); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sprite = (tex, s = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); return m; };

// the North Star's direction (world): over the starboard side (+z), 32 degrees up
export const POLARIS = new THREE.Vector3(0.18, Math.sin(32 * Math.PI / 180), Math.cos(32 * Math.PI / 180)).normalize();

export function buildBermudaSea() {
  const S = buildSea(), sh = S.ship;
  // ---------------- stars: a dome of points beyond everything (no fog), and Polaris
  const N = 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = rnd(i * 3 + 1), v = rnd(i * 3 + 2), y = 0.04 + 0.96 * Math.pow(u, 0.75), a = v * Math.PI * 2, r = Math.sqrt(1 - y * y);
    pos.set([900 * r * Math.cos(a), 900 * y, 900 * r * Math.sin(a)], i * 3);
    const b = 0.35 + 0.65 * Math.pow(rnd(i * 3 + 3), 3), w = rnd(i + 99);
    col.set([b * (0.85 + 0.15 * w), b * 0.92, b * (1.0 + 0.1 * (1 - w))], i * 3);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starM = new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const stars = new THREE.Points(sg, starM); stars.frustumCulled = false; stars.renderOrder = -1; S.scene.add(stars);
  // the order the stars go out in (the cloud comes from the west, -x): a per-star threshold, kept for the shader
  const gone = new Float32Array(N); for (let i = 0; i < N; i++) gone[i] = 0.5 - 0.5 * (pos[i * 3] / 900) + 0.08 * (rnd(i + 7) - 0.5);
  sg.setAttribute('gone', new THREE.BufferAttribute(gone, 1));
  const starU = { uCover: { value: 0 } };
  starM.onBeforeCompile = (s) => { s.uniforms.uCover = starU.uCover;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gone; varying float vGone; uniform float uCover;').replace('#include <color_vertex>', '#include <color_vertex>\nvGone = step(uCover, 1.0 - gone);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGone;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vGone;'); };
  const polaris = sprite(glowTex([[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(235,242,255,0.95)'], [0.25, 'rgba(170,200,255,0.35)'], [1, 'rgba(120,160,255,0)']]), 40);
  polaris.position.copy(POLARIS).multiplyScalar(880); S.scene.add(polaris); polaris.visible = false;
  // ---------------- Saint Elmo's fire (ship space): the main and fore mast tips and the yardarms of the main course
  const elmoTex = glowTex([[0, 'rgba(235,245,255,1)'], [0.12, 'rgba(150,200,255,0.9)'], [0.4, 'rgba(70,120,255,0.35)'], [1, 'rgba(40,60,255,0)']]);
  const ELMO = [[MAINX, DECK + 23.7, 0, 1.3], [FOREX, DECK + 19.7, 0, 1.1], [MAINX, DECK + 9.6, 7.4, 0.8], [MAINX, DECK + 9.6, -7.4, 0.8], [FOREX, DECK + 8.8, 6.4, 0.7], [FOREX, DECK + 8.8, -6.4, 0.7],
    [MAINX, TOPY + 6.2, 5.4, 0.7], [MAINX, TOPY + 6.2, -5.4, 0.7]];
  const elmo = ELMO.map(([x, y, z, s]) => { const g = new THREE.Group(); g.position.set(x, y, z); sh.group.add(g);
    const a = sprite(elmoTex, 2.4 * s), b = sprite(elmoTex, 1.0 * s); g.add(a, b); g.visible = false; return { g, a, b, s }; });
  const elmoLight = new THREE.PointLight(0x7aa6ff, 0, 30, 1.2); elmoLight.position.set(MAINX, DECK + 9, 0); sh.group.add(elmoLight);
  // ---------------- lightning: a bolt card far off, redrawn for every strike
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 1024; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const bolt = new THREE.Mesh(new THREE.PlaneGeometry(90, 180), new THREE.MeshBasicMaterial({ map: bt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  bolt.visible = false; S.scene.add(bolt);
  let boltSeed = -1;
  const drawBolt = (seed) => {
    if (seed === boltSeed) return; boltSeed = seed; const x = bc.getContext('2d'); x.clearRect(0, 0, 512, 1024);
    const r = (i) => rnd(seed * 31 + i);
    const path = (x0, y0, ang, len, w, depth, k0) => { let px = x0, py = y0; const pts = [[px, py]]; const n = 14;
      for (let i = 0; i < n; i++) { px += Math.sin(ang + (r(k0 + i) - 0.5) * 1.4) * len / n; py += len / n * (0.8 + 0.4 * r(k0 + i + 50)); pts.push([px, py]);
        if (depth < 2 && r(k0 + i + 90) < 0.16) path(px, py, ang + (r(k0 + i + 130) - 0.5) * 2.0, len * 0.45, w * 0.5, depth + 1, k0 + i * 17 + 200); }
      for (const [lw, c] of [[w * 7, 'rgba(120,150,255,0.18)'], [w * 3, 'rgba(180,200,255,0.55)'], [w, 'rgba(255,255,255,1)']]) {
        x.beginPath(); x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.lineWidth = lw; x.strokeStyle = c; x.lineJoin = x.lineCap = 'round'; x.stroke(); } };
    path(256 + (r(1) - 0.5) * 120, 0, (r(2) - 0.5) * 0.5, 1020, 6, 0, 10); bt.needsUpdate = true;
  };
  // ---------------- the ghost ship: grey hull, torn grey sails, no lights
  const ghost = buildShip({ torn: true, seed: 161, name: 'THE LADY GREY', hull: { band: [96, 104, 100], wood: [58, 62, 60], top: [36, 38, 37], gunports: false }, flagKind: 'ensign', cannons: false, lanterns: true, lanternLights: 0 });
  ghost.group.visible = false; S.scene.add(ghost.group);
  ghost.lanterns.forEach((l) => l.set(0));
  ghost.group.traverse((o) => { if (o.isMesh && o.material && o.material.color) { const m = o.material = o.material.clone();
    if (m.isMeshBasicMaterial && m.color.r > 1) m.color.setRGB(0.04, 0.05, 0.06);   // the stern windows: dark
    else { m.color.multiplyScalar(0.82); m.color.lerp(new THREE.Color(0.62, 0.68, 0.66), 0.25); } } });
  // ---------------- the Sargasso Sea's golden weed: flat drifts on the water round the ship
  const wc = document.createElement('canvas'); wc.width = wc.height = 1024; { const x = wc.getContext('2d');
    for (let i = 0; i < 70; i++) { const cx = rnd(i + 300) * 1024, cy = rnd(i + 400) * 1024, R = 30 + 70 * rnd(i + 500);
      for (let j = 0; j < 26; j++) { const a = rnd(i * 40 + j) * Math.PI * 2, d = R * Math.sqrt(rnd(i * 40 + j + 7)), px = cx + d * Math.cos(a), py = cy + d * Math.sin(a);
        x.beginPath(); x.ellipse(px, py, 7 + 9 * rnd(j + i), 3 + 3 * rnd(j * 3 + i), rnd(j + 2 * i) * 3, 0, Math.PI * 2); x.fillStyle = ['#c8901e', '#d8a42a', '#a87418', '#e4b83a'][j % 4]; x.fill();
        if (j % 3 === 0) { x.beginPath(); x.arc(px + 6, py - 3, 3.2, 0, Math.PI * 2); x.fillStyle = '#f0c850'; x.fill(); } } } }
  const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(3, 3); wt.anisotropy = 8;
  const weed = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: wt, transparent: true, alphaTest: 0.3, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  weed.rotation.x = -Math.PI / 2; weed.position.y = 0.1; weed.visible = false; weed.renderOrder = 1; S.scene.add(weed);
  // ---------------- the little candle light far out on the water (warm, bobbing)
  const candle = sprite(glowTex([[0, 'rgba(255,250,220,1)'], [0.1, 'rgba(255,214,140,0.9)'], [0.35, 'rgba(255,170,70,0.3)'], [1, 'rgba(255,140,40,0)']]), 3);
  candle.visible = false; S.scene.add(candle);
  return { ...S, stars, starM, starU, polaris, elmo, elmoLight, bolt, drawBolt, ghost, weed, candle };
}

export function buildBermudaInside() {
  const I = buildInside();
  // the lantern or candle someone carries (a warm point light where the hand is)
  const lamp = new THREE.PointLight(0xffc070, 0, 9, 1.4); I.scene.add(lamp);
  // cold moonlight through the ghost cabin's stern windows
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0); moon.position.set(CABIN.x - 8, 4, -1.0); moon.target.position.set(CABIN.x, 0.6, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.02;
  { const c = moon.shadow.camera; c.left = c.bottom = -4; c.right = c.top = 4; c.near = 1; c.far = 20; } I.scene.add(moon, moon.target);
  return { ...I, lamp, moon };
}
