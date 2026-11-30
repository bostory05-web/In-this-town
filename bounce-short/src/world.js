// Environment: sky, metric grid ground, test platform, props, scale tower,
// toy town for scale, lights. Simple and colourful so the ball is the focus.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PT, PLAT } from './sim.js';
import { mulberry32 } from './util.js';

function tex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildWorld(renderer, layout) {
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.fog = new THREE.Fog(0xcfe6ff, 140, 520);

  // sky dome gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.08,0.0,1.0); vec3 top=vec3(0.36,0.62,0.98); vec3 hor=vec3(0.86,0.93,1.0); gl_FragColor=vec4(mix(hor,top,pow(h,0.7)),1.0); }',
  }));
  scene.add(sky);

  // lights
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x8fa68a, 0.9));
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.8);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const sunDir = new THREE.Vector3(-0.45, 1, 0.55).normalize();

  // ground: 1 m minor / 10 m major grid (scale reference)
  const gtex = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#9fd8b8'; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
    for (let i = 0; i <= 10; i++) { const p = (i * w) / 10; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 8; g.strokeRect(0, 0, w, w);
  });
  gtex.repeat.set(100, 100);
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.95 }));
  groundMesh.rotation.x = -Math.PI / 2; groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // platform (its group vibrates on impacts)
  const platGroup = new THREE.Group(); scene.add(platGroup);
  const topTex = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(40,50,70,0.10)'; g.lineWidth = 2;
    for (let i = 1; i < 12; i++) { const p = (i * w) / 12; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, w); g.moveTo(0, p); g.lineTo(w, p); g.stroke(); }
    // target rings
    const c = w / 2;
    [[0.42, '#ff5a5f'], [0.34, '#f4f1ea'], [0.26, '#ffb400'], [0.18, '#f4f1ea'], [0.1, '#4f7cff'], [0.035, '#f4f1ea']].forEach(([r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * w * 0.5, 0, 7); g.fill(); });
    g.strokeStyle = '#2b3240'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, w - 12);
  });
  const sideTex = tex(512, 64, (g, w, h) => {
    g.fillStyle = '#ff5a5f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 32, h);
  });
  sideTex.repeat.set(6, 1);
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.5 });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(PLAT, PT, PLAT), [sideMat, sideMat, new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.55 }), sideMat, sideMat, sideMat]);
  plat.position.y = PT / 2; plat.castShadow = true; plat.receiveShadow = true;
  platGroup.add(plat);

  // props
  const propMeshes = layout.map((p) => {
    let m;
    if (p.kind === 'cone') {
      const ct = tex(256, 256, (g, w) => { g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.fillRect(0, w * 0.35, w, w * 0.15); g.fillRect(0, w * 0.62, w, w * 0.12); });
      m = new THREE.Mesh(new THREE.ConeGeometry(p.size[0], p.size[1], 32), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.6 }));
    } else if (p.kind === 'ball') {
      m = new THREE.Mesh(new THREE.SphereGeometry(p.size[0], 32, 16), new THREE.MeshPhysicalMaterial({ color: p.color, roughness: 0.3, clearcoat: 1 }));
    } else {
      const ct = tex(256, 256, (g, w) => {
        g.fillStyle = p.color; g.fillRect(0, 0, w, w);
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 18; g.strokeRect(14, 14, w - 28, w - 28);
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, w - 6);
      });
      m = new THREE.Mesh(new THREE.BoxGeometry(...p.size), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.55 }));
    }
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    return m;
  });

  // scale tower: 40 m with metre marks
  const towerTex = tex(128, 4096, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (let m = 0; m < 40; m++) {
      const y0 = h - ((m + 1) / 40) * h;
      if (m % 2 === 0) { g.fillStyle = m % 10 < 5 ? '#ff5a5f' : '#4f7cff'; g.fillRect(0, y0, w, h / 40); }
    }
    g.fillStyle = '#1d2433'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center';
    for (let m = 5; m < 40; m += 5) { const y = h - (m / 40) * h; g.fillStyle = '#1d2433'; g.fillRect(0, y - 3, w, 6); g.fillStyle = '#fff'; g.fillRect(8, y - 70, w - 16, 60); g.fillStyle = '#1d2433'; g.fillText(`${m}m`, w / 2, y - 22); }
  });
  towerTex.wrapS = towerTex.wrapT = THREE.ClampToEdgeWrapping;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 40, 1.4), new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.6 }));
  tower.position.set(-17, 20, -20); tower.castShadow = true;
  scene.add(tower);

  // toy town + trees for scale
  const rng = mulberry32(9);
  const houseCols = ['#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#ffc6ff', '#ffadad'];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.7 });
  const winTex = tex(256, 256, (g, w) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#7fa8d6';
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(40 + i * 110, 40 + j * 110, 66, 66);
  });
  for (let i = 0; i < 16; i++) {
    const a = -Math.PI * 0.95 + (i / 15) * Math.PI * 1.9 + (rng() - 0.5) * 0.15;
    const d = 46 + rng() * 20;
    const x = Math.sin(a) * d, z = -Math.cos(a) * d;
    if (Math.abs(x + 17) < 4 && Math.abs(z + 20) < 4) continue;
    const w = 5 + rng() * 4, hgt = 4 + rng() * 6;
    const mat = new THREE.MeshStandardMaterial({ color: houseCols[i % houseCols.length], map: winTex, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, w), mat);
    body.position.set(x, hgt / 2, z); body.rotation.y = -a; body.castShadow = true; body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, w * 0.55, 4), roofMat);
    roof.position.set(x, hgt + w * 0.275, z); roof.rotation.y = -a + Math.PI / 4; roof.castShadow = true;
    scene.add(body, roof);
  }
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3fbf6b, roughness: 0.8 });
  for (let i = 0; i < 22; i++) {
    const a = rng() * Math.PI * 2, d = 34 + rng() * 30;
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    const s = 0.8 + rng() * 0.8;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.3 * s, 2 * s, 8), trunkMat);
    tr.position.set(x, s, z); tr.castShadow = true;
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * s, 1), leafMat);
    lf.position.set(x, 2.6 * s, z); lf.castShadow = true;
    scene.add(tr, lf);
  }

  // place the sun's shadow frustum around the action
  function fitShadow(center, halfSize) {
    const hs = Math.max(4, halfSize);
    sun.position.copy(center).addScaledVector(sunDir, hs * 3 + 20);
    sun.target.position.copy(center);
    const c = sun.shadow.camera;
    c.left = -hs; c.right = hs; c.top = hs; c.bottom = -hs; c.near = 1; c.far = hs * 6 + 60;
    c.updateProjectionMatrix();
  }

  return { scene, platGroup, propMeshes, fitShadow };
}
