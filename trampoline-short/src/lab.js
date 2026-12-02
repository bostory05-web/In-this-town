// Studio lab, trampoline (frame, legs, fabric, coil springs), steel balls,
// lifting cable and a height ruler.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function tex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildLab(renderer, meta) {
  const P = meta.P;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x24272c);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.75;

  // ---- lights: bright studio ----
  scene.add(new THREE.HemisphereLight(0xe8eef8, 0x2a2c30, 0.55));
  const key = new THREE.SpotLight(0xffffff, 700, 40, Math.PI / 5.2, 0.55, 1.6);
  key.position.set(-3.5, 11, 6); key.target.position.set(0, 1, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  key.shadow.camera.near = 4; key.shadow.camera.far = 30;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.7); fill.position.set(6, 4, 8); scene.add(fill);
  const rim = new THREE.SpotLight(0x9cc8ff, 260, 30, Math.PI / 6, 0.6, 1.5); rim.position.set(4, 7, -7); rim.target.position.set(0, 1.5, 0); scene.add(rim, rim.target);

  // ---- floor + cyclorama ----
  const floorTex = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#3b3e44'; g.fillRect(0, 0, w, w);
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 9000; i++) { const v = 50 + r() * 30; g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.25)`; g.fillRect(r() * w, r() * w, 2, 2); }
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
  });
  floorTex.repeat.set(8, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5, metalness: 0.0, envMapIntensity: 0.25 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 16, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x2c2f35, roughness: 0.9, side: THREE.BackSide }));
  cyc.position.set(0, 8, 0); scene.add(cyc);
  // a few soft light panels on the wall
  const panelMat = new THREE.MeshBasicMaterial({ color: 0x5b6270 });
  for (const x of [-5.5, 5.5]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 7), panelMat); p.position.set(x, 4.5, -14.8); scene.add(p); }

  // ---- trampoline frame ----
  const galv = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.85, roughness: 0.32 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(P.frameR, 0.035, 16, 160), galv);
  ring.rotation.x = Math.PI / 2; ring.position.y = P.frameY; ring.castShadow = true; scene.add(ring);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pts = [-0.32, 0.32].map((da) => new THREE.Vector3(Math.cos(a + da / P.frameR) * P.frameR, 0, Math.sin(a + da / P.frameR) * P.frameR));
    for (const p of pts) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, P.frameY, 12), galv);
      leg.position.set(p.x, P.frameY / 2, p.z); leg.castShadow = true; scene.add(leg);
    }
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, pts[0].distanceTo(pts[1]), 12), galv);
    foot.position.copy(pts[0]).add(pts[1]).multiplyScalar(0.5); foot.position.y = 0.03;
    foot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pts[1].clone().sub(pts[0]).normalize()); foot.castShadow = true; scene.add(foot);
  }

  // ---- fabric ----
  const N = meta.mesh.pts.length;
  const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Float32Array(N * 3);
  const rOuter = P.matR;
  meta.mesh.pts.forEach((p, i) => {
    uv[i * 2] = p[0] * 3; uv[i * 2 + 1] = p[1] * 3;
    const r = Math.hypot(p[0], p[1]);
    const web = r > rOuter - 0.12 ? 1 : 0;
    const c = web ? 0.55 : 1.0; col.set([c, c, c], i * 3);
  });
  const matGeo = new THREE.BufferGeometry();
  matGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  matGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  matGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  matGeo.setIndex(meta.mesh.tris);
  const weave = tex(512, 512, (g, w) => {
    g.fillStyle = '#141518'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < w; i += 8) {
      g.fillStyle = i % 16 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.09)'; g.fillRect(i, 0, 4, w);
      g.fillStyle = i % 16 ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.07)'; g.fillRect(0, i, w, 4);
    }
  });
  const matMesh = new THREE.Mesh(matGeo, new THREE.MeshStandardMaterial({ map: weave, vertexColors: true, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide, envMapIntensity: 0.15 }));
  matMesh.castShadow = true; matMesh.receiveShadow = true; matMesh.frustumCulled = false;
  scene.add(matMesh);
  // webbing band colour: light grey edge (vertex colour scales the dark weave up)
  matMesh.material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(vec3(0.62,0.64,0.68), diffuseColor.rgb / max(vColor, vec3(0.001)), step(0.8, vColor.r));');
  };

  // ---- coil springs (instanced helix, unit length along +Y) ----
  const helixPts = [];
  const coils = 16, segs = coils * 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = t * coils * Math.PI * 2;
    helixPts.push(new THREE.Vector3(Math.cos(a) * 0.022, 0.08 + t * 0.84, Math.sin(a) * 0.022));
  }
  helixPts.unshift(new THREE.Vector3(0, 0, 0)); helixPts.push(new THREE.Vector3(0, 1, 0));
  const helixGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), segs * 2, 0.0045, 6, false);
  const springMat = new THREE.MeshStandardMaterial({ color: 0xd6dbe2, metalness: 1, roughness: 0.25 });
  const springs = new THREE.InstancedMesh(helixGeo, springMat, P.nSprings);
  springs.castShadow = true; springs.frustumCulled = false; scene.add(springs);

  // ---- ruler (height above the mat) ----
  const rulerTex = tex(128, 2048, (g, w, h) => {
    g.fillStyle = '#e9ecf1'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1f26';
    for (let i = 0; i <= 40; i++) {
      const y = h - (i / 40) * h; const big = i % 10 === 0, mid = i % 5 === 0;
      g.fillRect(0, y - (big ? 4 : 2), big ? 80 : mid ? 55 : 30, big ? 8 : 4);
      if (big && i > 0 && i < 40) { g.font = 'bold 46px sans-serif'; g.fillText(`${i / 10} m`, 30, y + 60); }
    }
  });
  rulerTex.wrapS = rulerTex.wrapT = THREE.ClampToEdgeWrapping;
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4, 0.03), [0, 0, 0, 0, 1, 0].map((k) => (k ? new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.6 }) : new THREE.MeshStandardMaterial({ color: 0x1d2025 }))));
  ruler.position.set(-2.75, P.frameY + 2, -1.6); ruler.castShadow = true; scene.add(ruler);
  const rulerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, P.frameY, 10), new THREE.MeshStandardMaterial({ color: 0x1d2025 }));
  rulerPost.position.set(-2.75, P.frameY / 2, -1.6); scene.add(rulerPost);

  // ---- cable + electromagnet ----
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 }));
  const magnet = new THREE.Group();
  const mb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 32), new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.7, roughness: 0.3 }));
  const mr = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 8, 40), new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }));
  mr.rotation.x = Math.PI / 2; mr.position.y = -0.055;
  magnet.add(mb, mr); mb.castShadow = true;
  scene.add(cable, magnet);

  return { scene, matMesh, springs, cable, magnet, magnetRing: mr };
}

// Steel ball finishes, each with a stencilled mass label.
export function ballMaterial(ex) {
  const fin = {
    chrome: { color: '#f2f4f7', rough: 0.06, label: '#ffd21f' },
    brushed: { color: '#c3c8cf', rough: 0.28, label: '#ffd21f' },
    gunmetal: { color: '#7c8592', rough: 0.22, label: '#ff8a1f' },
    black: { color: '#3a3e45', rough: 0.3, label: '#ff3b3b' },
  }[ex.finish];
  const mk = (metal) => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
    const g = c.getContext('2d');
    g.fillStyle = metal ? '#ffffff' : fin.color; g.fillRect(0, 0, 2048, 1024);
    g.font = '900 150px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const x of [512, 1536]) {
      g.fillStyle = metal ? '#000000' : fin.label;
      g.fillText(`${ex.mass} KG`, x, 512);
    }
    if (!metal) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 380, 2048, 6); g.fillRect(0, 640, 2048, 6); }
    const t = new THREE.CanvasTexture(c); if (!metal) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  return new THREE.MeshStandardMaterial({ map: mk(false), metalnessMap: mk(true), metalness: 1, roughness: fin.rough, envMapIntensity: 1.2 });
}
