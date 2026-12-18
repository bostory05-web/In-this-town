// Lab set: five evacuated glass drop tubes, landing plates, release magnets,
// a small globe of each planet under its lane, and the ball / shard meshes.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { PLANETS, laneX, PLATE_Y, PLATE_R, PLATE_T, BALL_R, TUBE_R, TUBE_H } from './sim.js';
import { mulberry32 } from './util.js';

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function planetTex(name) {
  return tex(512, 256, (g, w, h) => {
    const r = mulberry32(name.length * 77);
    if (name === 'MOON') { g.fillStyle = '#9fa3aa'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 3 + r() * 18; g.fillStyle = `rgba(60,62,68,${0.25 + r() * 0.3})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = 'rgba(220,222,228,0.25)'; g.beginPath(); g.arc(x - s * 0.25, y - s * 0.25, s * 0.7, 0, 7); g.fill(); } }
    else if (name === 'MARS') { g.fillStyle = '#c4532c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${90 + r() * 60},${30 + r() * 20},20,0.35)`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 40, 5 + r() * 14, r() * 3, 0, 7); g.fill(); } g.fillStyle = '#f2ece6'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 10, w, 10); }
    else if (name === 'EARTH') { g.fillStyle = '#1d5fd1'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f9e4d'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * w, 30 + r() * (h - 60), 20 + r() * 50, 10 + r() * 30, r() * 3, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 40, 3 + r() * 6, 0, 0, 7); g.fill(); } g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); }
    else if (name === 'JUPITER') { const cols = ['#e8cfa6', '#c98f5a', '#f1e2c4', '#b7754a', '#e0bd8c', '#a86a43']; for (let y = 0; y < h; y += 16) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(0, y, w, 16); } g.fillStyle = '#b5543a'; g.beginPath(); g.ellipse(w * 0.6, h * 0.62, 34, 18, 0, 0, 7); g.fill(); }
    else { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ffd34d'); gr.addColorStop(0.5, '#ff9d1c'); gr.addColorStop(1, '#ffd34d'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,${200 + r() * 55},${80 + r() * 80},0.35)`; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 6, 0, 7); g.fill(); } }
  });
}

export function buildWorld(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101318);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.55;

  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a1c22, 0.5));
  const key = new THREE.SpotLight(0xffffff, 700, 40, Math.PI / 5, 0.5, 1.5);
  key.position.set(-3, 10, 8); key.target.position.set(0, 2, 0); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.radius = 4;
  scene.add(key, key.target);
  const rim = new THREE.SpotLight(0x8fb6ff, 300, 40, Math.PI / 5, 0.6, 1.5); rim.position.set(4, 8, -6); rim.target.position.set(0, 2, 0); scene.add(rim, rim.target);

  // floor + backdrop
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.35, metalness: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.22; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: 0x161a21, roughness: 0.9 }));
  wall.position.set(0, 8, -4); scene.add(wall);
  // subtle vertical light strips on the wall
  const stripMat = new THREE.MeshBasicMaterial({ color: 0x2a3240 });
  for (let i = -3; i <= 3; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 14), stripMat); s.position.set(i * 1.05 + 0.525, 5, -3.98); scene.add(s); }

  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.28 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.6, roughness: 0.4 });
  const glassTube = new THREE.MeshPhysicalMaterial({ color: 0xdfefff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5, clearcoat: 1 });
  const lanes = PLANETS.map((pl, i) => {
    const g = new THREE.Group(); g.position.x = laneX(i); scene.add(g);
    // pedestal + base ring
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R + 0.08, TUBE_R + 0.12, 0.22, 48), dark); ped.position.y = -0.11; ped.castShadow = true; ped.receiveShadow = true; g.add(ped);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(TUBE_R + 0.02, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: pl.color, toneMapped: false }));
    glow.rotation.x = Math.PI / 2; glow.position.y = 0.01; g.add(glow);
    const glowTop = glow.clone(); glowTop.position.y = TUBE_H; g.add(glowTop);
    // tube
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R, TUBE_R, TUBE_H, 64, 1, true), glassTube); tube.position.y = TUBE_H / 2; tube.renderOrder = 10; g.add(tube);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(TUBE_R + 0.05, TUBE_R + 0.05, 0.12, 48), dark); cap.position.y = TUBE_H + 0.06; cap.castShadow = true; g.add(cap);
    // stand + plate
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, PLATE_Y - PLATE_T, 24), steel); stand.position.y = (PLATE_Y - PLATE_T) / 2; g.add(stand);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(PLATE_R, PLATE_R, PLATE_T, 48), steel); plate.position.y = PLATE_Y - PLATE_T / 2; plate.castShadow = true; plate.receiveShadow = true; g.add(plate);
    // release magnet (moves)
    const magnet = new THREE.Group();
    const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.1, 32), dark);
    const mr = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.008, 8, 32), new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })); mr.rotation.x = Math.PI / 2; mr.position.y = -0.05;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), dark); rod.position.y = 0.55;
    magnet.add(mb, mr, rod); g.add(magnet);
    // planet globe under the lane
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.27, 64, 32), pl.name === 'SUN'
      ? new THREE.MeshBasicMaterial({ map: planetTex(pl.name), toneMapped: false })
      : new THREE.MeshStandardMaterial({ map: planetTex(pl.name), roughness: 0.9 }));
    globe.position.set(0, TUBE_H + 0.45, 0); g.add(globe);
    return { group: g, plate, magnet, magnetRing: mr, globe };
  });
  const sunGlow = new THREE.PointLight(0xffa21f, 2.5, 2.5); sunGlow.position.set(laneX(4), TUBE_H + 0.45, 0.6); scene.add(sunGlow);

  // ball materials
  const ballMats = {
    steel: new THREE.MeshStandardMaterial({ color: 0xeef1f5, metalness: 1, roughness: 0.08, envMapIntensity: 1.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.3, ior: 1.5, attenuationColor: new THREE.Color(0.7, 0.95, 0.92), attenuationDistance: 1.2, envMapIntensity: 2.2, specularIntensity: 1, clearcoat: 1, iridescence: 0.15 }),
  };
  const shardMats = { glass: ballMats.glass, plate: steel };
  const ballGeo = new THREE.SphereGeometry(BALL_R, 64, 32);
  const shardGeo = (pts) => new ConvexGeometry(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));

  return { scene, lanes, ballMats, shardMats, ballGeo, shardGeo };
}
