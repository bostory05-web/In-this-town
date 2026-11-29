// The laboratory environment: room, lighting, reinforced test platform,
// drop rig (electromagnets on a frame), height scale and a wall display.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PT, PLATFORM } from './constants.js';
import { canvasTex } from './materials.js';
import { mulberry32 } from './util.js';

export function buildLab(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe5ec);
  scene.fog = new THREE.Fog(0xdfe5ec, 16, 34);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xf2f6ff, 0x6b6257, 0.55);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-3.5, 9, 5.5);
  key.target.position.set(0, PT, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = -4.2; sc.right = 4.2; sc.top = 5; sc.bottom = -4.2; sc.near = 1; sc.far = 22;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key, key.target);

  const rimL = new THREE.SpotLight(0x5fb8ff, 40, 18, Math.PI / 5, 0.6, 1.6);
  rimL.position.set(-5, 5, -5); rimL.target.position.set(0, PT + 1, 0);
  const rimR = new THREE.SpotLight(0xffa860, 32, 18, Math.PI / 5, 0.6, 1.6);
  rimR.position.set(5, 4.5, -4.5); rimR.target.position.set(0, PT + 1, 0);
  scene.add(rimL, rimL.target, rimR, rimR.target);

  // ---------- room ----------
  const floorTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#5d6168'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 3;
    g.strokeRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
  }, 20);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  // Curved cyclorama wall behind the experiment.
  const wallTex = canvasTex(512, (g, s) => {
    g.fillStyle = '#e9edf2'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(80,95,115,0.18)'; g.lineWidth = 3; g.strokeRect(0, 0, s, s);
  }, 1);
  wallTex.repeat.set(18, 4);
  const cyc = new THREE.Mesh(
    new THREE.CylinderGeometry(13, 13, 14, 72, 1, true, Math.PI * 0.55, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, side: THREE.BackSide }));
  cyc.position.set(0, 7, 2); cyc.receiveShadow = false;
  scene.add(cyc);

  // Vertical light strips on the wall.
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff });
  for (let i = -4; i <= 4; i++) {
    const a = Math.PI + i * 0.16;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 6, 0.05), stripMat);
    strip.position.set(Math.sin(a) * 12.8, 4.6, 2 + Math.cos(a) * 12.8);
    strip.lookAt(0, 4.6, 2);
    if (Math.abs(i) !== 0 && Math.abs(i) !== 1) scene.add(strip);
  }
  // Ceiling ring light (seen in high shots / reflections).
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.06, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 9.5, 0);
  scene.add(ring);

  // ---------- reinforced platform ----------
  const steelPlate = canvasTex(1024, (g, s) => {
    const rng = mulberry32(3);
    g.fillStyle = '#8d949c'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) { g.strokeStyle = `rgba(255,255,255,${rng() * 0.06})`; const y = rng() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + rng() * 4 - 2); g.stroke(); }
    // panel seams
    g.strokeStyle = 'rgba(30,34,40,0.55)'; g.lineWidth = 5;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
    // bolts
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const x = i * s / 4, y = j * s / 4;
      for (const [dx, dy] of [[14, 14], [-14, 14], [14, -14], [-14, -14]]) {
        g.fillStyle = '#5b6168'; g.beginPath(); g.arc(x + dx, y + dy, 7, 0, 7); g.fill();
        g.fillStyle = '#c3c9cf'; g.beginPath(); g.arc(x + dx - 1.5, y + dy - 1.5, 3.5, 0, 7); g.fill();
      }
    }
    // centre target marking
    g.strokeStyle = 'rgba(255,200,40,0.85)'; g.lineWidth = 6;
    g.beginPath(); g.arc(s / 2, s / 2, s * 0.09, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(s / 2 - s * 0.13, s / 2); g.lineTo(s / 2 + s * 0.13, s / 2); g.moveTo(s / 2, s / 2 - s * 0.13); g.lineTo(s / 2, s / 2 + s * 0.13); g.stroke();
  });
  const hazard = canvasTex(512, (g, s) => {
    g.fillStyle = '#f5c518'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#16181c';
    for (let x = -s; x < 2 * s; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 32 + s, s); g.lineTo(x + s, s); g.fill(); }
  });
  hazard.repeat.set(6, 0.5);
  const thick = 0.3;
  const platMats = [
    new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ map: steelPlate, metalness: 0.75, roughness: 0.36, envMapIntensity: 0.9 }),
    new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ map: hazard, roughness: 0.55 }),
  ];
  const platform = new THREE.Mesh(new THREE.BoxGeometry(PLATFORM, thick, PLATFORM), platMats);
  platform.position.set(0, PT - thick / 2, 0);
  platform.receiveShadow = true; platform.castShadow = true;
  scene.add(platform);
  // Base + hydraulic pillars
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2c3035, metalness: 0.6, roughness: 0.4 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdde2e8, metalness: 1, roughness: 0.15 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(PLATFORM + 0.4, 0.14, PLATFORM + 0.4), darkSteel);
  base.position.y = 0.07; base.receiveShadow = true; base.castShadow = true; scene.add(base);
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3], [0, 0]]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 24), darkSteel);
    cyl.position.set(x, 0.32, z); cyl.castShadow = true; scene.add(cyl);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 20), chrome);
    rod.position.set(x, 0.62, z); scene.add(rod);
  }

  // Height scale (metres above the platform).
  const sc2 = document.createElement('canvas'); sc2.width = 128; sc2.height = 1024;
  {
    const g = sc2.getContext('2d');
    g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 128, 1024);
    g.fillStyle = '#1b1f24';
    for (let i = 0; i <= 50; i++) {
      const y = 1024 - (i / 50) * 1024;
      const w = i % 10 === 0 ? 70 : i % 5 === 0 ? 46 : 26;
      g.fillRect(0, y - 2, w, 4);
      if (i % 10 === 0 && i > 0 && i < 50) { g.font = 'bold 40px sans-serif'; g.fillText(`${i / 10}m`, 52, y + 14); }
    }
  }
  const scaleTex = new THREE.CanvasTexture(sc2); scaleTex.colorSpace = THREE.SRGBColorSpace;
  const scaleBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5, 0.04), [darkSteel, darkSteel, darkSteel, darkSteel, new THREE.MeshStandardMaterial({ map: scaleTex, roughness: 0.6 }), darkSteel]);
  scaleBar.position.set(-PLATFORM / 2 - 0.25, PT + 2.5, -PLATFORM / 2 + 0.1);
  scaleBar.castShadow = true;
  scene.add(scaleBar);

  // Wall display (diegetic gravity readout).
  const dispCanvas = document.createElement('canvas'); dispCanvas.width = 1024; dispCanvas.height = 384;
  const dispTex = new THREE.CanvasTexture(dispCanvas); dispTex.colorSpace = THREE.SRGBColorSpace;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.5), new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false }));
  disp.position.set(0, 6.6, -9.6);
  const dispFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.7, 0.1), darkSteel);
  dispFrame.position.set(0, 6.6, -9.66);
  let lastDisp = '';
  function updateDisplay(text, color) {
    const k = text + color;
    if (k === lastDisp) return;
    lastDisp = k;
    const g = dispCanvas.getContext('2d');
    g.fillStyle = '#0b1016'; g.fillRect(0, 0, 1024, 384);
    g.fillStyle = '#4f6a85'; g.font = '700 54px "JBMono", monospace'; g.textAlign = 'left';
    g.fillText('GRAVITY FIELD', 48, 86);
    g.fillStyle = color; g.font = '800 230px "JBMono", monospace'; g.textAlign = 'right';
    g.fillText(text, 990, 330);
    dispTex.needsUpdate = true;
  }

  // ---------- drop rig ----------
  const rigGroup = new THREE.Group(); scene.add(rigGroup);
  const rigMat = new THREE.MeshStandardMaterial({ color: 0x40464e, metalness: 0.7, roughness: 0.35 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.5 });
  const magnetBody = new THREE.MeshStandardMaterial({ color: 0x2a2d31, metalness: 0.8, roughness: 0.3 });
  const magnets = [];
  function buildRig(holds) {
    // holds: [{x, y(top of object), z}]
    for (const c of [...rigGroup.children]) { rigGroup.remove(c); c.geometry?.dispose(); }
    magnets.length = 0;
    if (!holds.length) return;
    const top = Math.max(...holds.map((h) => h.y)) + 0.55;
    const half = PLATFORM / 2 - 0.1;
    // 4 corner posts
    for (const [x, z] of [[-half, -half], [half, -half]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, top - PT, 0.08), rigMat);
      post.position.set(x, PT + (top - PT) / 2, z); post.castShadow = true; rigGroup.add(post);
    }
    for (const [x, z, w, d] of [[0, -half, half * 2, 0.08], [-half, 0, 0.08, half * 2], [half, 0, 0.08, half * 2]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), rigMat);
      b.position.set(x, top, z); b.castShadow = true; rigGroup.add(b);
    }
    // crossbars along x at each distinct z
    const zs = [...new Set(holds.map((h) => h.z.toFixed(3)))].map(Number);
    for (const z of zs) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.05, 0.05), rigMat);
      b.position.set(0, top, z); b.castShadow = true; rigGroup.add(b);
    }
    for (const h of holds) {
      const mh = 0.09;
      const cableLen = top - (h.y + mh);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, cableLen, 6), cableMat);
      cable.position.set(h.x, h.y + mh + cableLen / 2, h.z); rigGroup.add(cable);
      const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, mh, 20), magnetBody);
      mag.position.set(h.x, h.y + mh / 2, h.z); mag.castShadow = true; rigGroup.add(mag);
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.009, 6, 24), glowMat);
      glow.rotation.x = Math.PI / 2; glow.position.set(h.x, h.y + 0.012, h.z); rigGroup.add(glow);
      magnets.push(glowMat);
    }
  }
  function setMagnet(i, on) {
    const m = magnets[i];
    if (m) m.color.set(on ? 0xff3b30 : 0x3a3f45);
  }

  return { scene, keyLight: key, updateDisplay, buildRig, setMagnet };
}
