// Studio set for the domino chain: bright neutral floor, tape measure + metre
// markings (scale at every zoom), classic black dominoes with pips, a pusher rod
// and everyday reference objects that grow along the line.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mulberry32 } from './util.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const PIPS = { 0: [], 1: [[0.5, 0.5]], 2: [[0.25, 0.25], [0.75, 0.75]], 3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]], 4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]], 5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]], 6: [[0.25, 0.2], [0.75, 0.2], [0.25, 0.5], [0.75, 0.5], [0.25, 0.8], [0.75, 0.8]] };

export function buildWorld(renderer, doms) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9ebee);
  scene.fog = new THREE.Fog(0xe9ebee, 60, 160);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9590, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(-0.35, 1, 0.6).normalize();
  function fitShadow(center, half) {
    sun.position.copy(center).addScaledVector(sunDir, half * 4 + 2);
    sun.target.position.copy(center);
    const c = sun.shadow.camera; c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = half * 0.1; c.far = half * 10 + 5; c.updateProjectionMatrix();
  }

  // floor: polished light concrete, 1 m tiles
  const floorTex = canvasTex(1024, 1024, (g, w) => {
    const r = mulberry32(2); g.fillStyle = '#d6d3cd'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 26000; i++) { const v = 190 + r() * 40; g.fillStyle = `rgba(${v},${v - 2},${v - 6},0.25)`; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(120,115,108,0.35)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(200, 200);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.x = 20; floor.receiveShadow = true; scene.add(floor);

  // tape measure along the first metre (2.5 cm wide, cm marks)
  const tapeTex = canvasTex(4096, 128, (g, w, h) => {
    g.fillStyle = '#f2c61f'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a';
    for (let mm = 0; mm <= 1000; mm += 5) { const x = (mm / 1000) * w; const L = mm % 100 === 0 ? 0.7 : mm % 10 === 0 ? 0.45 : 0.25; g.fillRect(x - 1.5, 0, 3, h * L); if (mm % 100 === 0 && mm > 0 && mm < 1000) { g.font = 'bold 44px sans-serif'; g.fillText(`${mm / 10}`, x + 6, h * 0.92); } }
  });
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.025), new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.4 }));
  tape.rotation.x = -Math.PI / 2; tape.position.set(0.45, 0.0006, 0.045); tape.receiveShadow = true; scene.add(tape);
  // painted metre marks + numbers on the floor beside the line
  const markMat = new THREE.MeshBasicMaterial({ color: 0x2b2f36 });
  for (let m = 1; m <= 30; m++) {
    const L = new THREE.Mesh(new THREE.PlaneGeometry(0.03, m % 5 === 0 ? 0.9 : 0.5), markMat);
    L.rotation.x = -Math.PI / 2; L.position.set(m, 0.0008, (m % 5 === 0 ? 0.45 : 0.25) + 3.2); scene.add(L);
    if (m % 5 === 0 || m <= 3) {
      const tx = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#2b2f36'; g.font = '900 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${m} m`, w / 2, h / 2); });
      const s = m <= 3 ? 0.35 : 1.2;
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(s * 2, s), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
      lab.rotation.x = -Math.PI / 2; lab.position.set(m, 0.001, 3.2 + (m % 5 === 0 ? 1.4 : 0.85) + s * 0.5); scene.add(lab);
    }
  }

  // dominoes: classic black with white pips on both faces (camera sees the +z face)
  const rng = mulberry32(7);
  const dominoMeshes = doms.map((d, i) => {
    const a = Math.floor(rng() * 7), b = Math.floor(rng() * 7);
    const face = canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#121316'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8e6df'; g.fillRect(w * 0.12, h * 0.495, w * 0.76, h * 0.012);
      g.beginPath(); g.arc(w / 2, h / 2, w * 0.035, 0, 7); g.fill();
      for (const [half, n] of [[0, a], [1, b]]) for (const [px, py] of PIPS[n]) { g.beginPath(); g.arc(w * (0.15 + 0.7 * px), h * (half * 0.5 + 0.06 + 0.38 * py), w * 0.075, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, w, h * 0.02);
    });
    const black = new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
    const faceMat = new THREE.MeshPhysicalMaterial({ map: face, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
    // box faces order: +x, -x, +y, -y, +z, -z  (x = thickness, z = width)
    const m = new THREE.Mesh(new THREE.BoxGeometry(d.t, d.h, d.w), [black, black, black, black, faceMat, faceMat]);
    m.castShadow = true; m.receiveShadow = true; scene.add(m);
    return m;
  });

  // pusher rod (fingertip-like, brushed steel)
  const pusher = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.06, 6, 16), new THREE.MeshStandardMaterial({ color: 0xb9c0c8, metalness: 1, roughness: 0.3 }));
  pusher.castShadow = true; scene.add(pusher);
  const pusherArm = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x40454d, metalness: 0.8, roughness: 0.4 }));
  scene.add(pusherArm);

  // reference objects (behind the line, out of the fall path)
  const refs = new THREE.Group(); scene.add(refs);
  const zBehind = (d) => -(d.w / 2 + 0.02);
  { // pencil + coin next to dominoes 1-2
    const pencil = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0037, 0.0037, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.5 }));
    body.rotation.z = Math.PI / 2; pencil.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0037, 0.018, 6), new THREE.MeshStandardMaterial({ color: 0xe8c99a, roughness: 0.6 }));
    tip.rotation.z = -Math.PI / 2; tip.position.x = 0.089; pencil.add(tip);
    pencil.position.set(0.05, 0.0037, zBehind(doms[3]) - 0.02); pencil.rotation.y = 0.15; pencil.traverse((o) => { o.castShadow = true; }); refs.add(pencil);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 40), new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 1, roughness: 0.3 }));
    coin.position.set(-0.03, 0.001, zBehind(doms[1]) - 0.01); coin.castShadow = true; refs.add(coin);
  }
  { // basketball near domino 8
    const bt = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d9631e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1410'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 4, 0); g.lineTo(w / 4, h); g.moveTo(w * 0.75, 0); g.lineTo(w * 0.75, h); g.stroke(); });
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 48, 32), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.7 }));
    ball.position.set(doms[7].x - 0.1, 0.12, zBehind(doms[7]) - 0.15); ball.castShadow = true; refs.add(ball);
  }
  { // traffic cone near domino 10
    const ct = canvasTex(256, 256, (g, w) => { g.fillStyle = '#ff6a13'; g.fillRect(0, 0, w, w); g.fillStyle = '#f4f4f4'; g.fillRect(0, w * 0.3, w, w * 0.15); g.fillRect(0, w * 0.6, w, w * 0.12); });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 32), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.5 }));
    cone.position.set(doms[9].x, 0.35, zBehind(doms[9]) - 0.4); cone.castShadow = true; refs.add(cone);
  }
  { // a car near domino 13
    const car = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: 0x2f6fd6, roughness: 0.3, clearcoat: 1, metalness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x1b2430, roughness: 0.1, metalness: 0.5 });
    const tyre = new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.75, 1.8), paint); body.position.y = 0.65; car.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.6, 1.6), glass); cabin.position.set(-0.2, 1.3, 0); car.add(cabin);
    for (const [x, z] of [[-1.4, 0.9], [1.4, 0.9], [-1.4, -0.9], [1.4, -0.9]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 24), tyre); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); car.add(w); }
    car.position.set(doms[12].x + 1.5, 0, zBehind(doms[12]) - 1.6); car.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); refs.add(car);
  }

  return { scene, dominoMeshes, pusher, pusherArm, fitShadow };
}
