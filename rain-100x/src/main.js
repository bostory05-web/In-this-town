// What if rain fell 100× faster? One fixed camera on a parked car at night.
// Every frame is a pure function of time (hits, damage, fragments are precomputed).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildHits, speedAt, multAt, STAGES, HOOK, END, TOTAL, fragmentPos } from './rain.js';
import { mulberry32, clamp, smooth, easeOutBack } from './util.js';
import interUrl from '@fontsource/inter/files/inter-latin-900-normal.woff2';
import monoUrl from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2';

const W = 1080, H = 1920, FPS = 30;
let renderer, scene, camera, out, outG, H_, rain, rainPos, splash, dents, chips, holes, glassMesh, glassCtx, glassTex, melon, shards = [], melonChunks = [], lampLight;
const NRAIN = 5200, RAIN_BOX = { x0: -3.5, x1: 4.5, z0: -3, z1: 4.2, top: 4.2 };

function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function buildCar() {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x1f4fae, metalness: 0.6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0d0f13, roughness: 0.5 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 1, roughness: 0.2 });
  const lower = new THREE.Mesh(new RoundedBoxGeometry(4.45, 0.62, 1.78, 4, 0.16), paint); lower.position.y = 0.62; g.add(lower);
  // hood/trunk top surfaces are part of the lower body; cabin from an extruded side profile
  const prof = new THREE.Shape([[-1.55, 0.92], [-0.95, 1.46], [0.38, 1.46], [1.22, 0.92]].map(([x, y]) => new THREE.Vector2(x, y)));
  const cab = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 1.5, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }), paint);
  cab.position.z = -0.75; g.add(cab);
  // side windows (dark glass) slightly proud of the cabin sides
  const winShape = new THREE.Shape([[-1.4, 0.98], [-0.9, 1.4], [0.32, 1.4], [1.0, 0.98]].map(([x, y]) => new THREE.Vector2(x, y)));
  const winMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1018, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
  for (const z of [0.792, -0.792]) { const w = new THREE.Mesh(new THREE.ShapeGeometry(winShape), winMat); w.position.z = z; if (z < 0) w.rotation.y = Math.PI; g.add(w); }
  for (const [x, z] of [[1.45, 0.9], [-1.45, 0.9], [1.45, -0.9], [-1.45, -0.9]]) {
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 32), dark); tyre.rotation.x = Math.PI / 2; tyre.position.set(x, 0.36, z); g.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.27, 24), chrome); rim.rotation.x = Math.PI / 2; rim.position.set(x, 0.36, z); g.add(rim);
  }
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6 });
  for (const z of [0.62, -0.62]) { const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.32), lightMat); hl.position.set(2.23, 0.76, z); g.add(hl); }
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2030 });
  for (const z of [0.66, -0.66]) { const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.3), tailMat); tl.position.set(-2.23, 0.78, z); g.add(tl); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

let HITS;
async function init() {
  for (const [fam, url, w] of [['InterX', interUrl, 900], ['JBMono', monoUrl, 800]]) { const ff = new FontFace(fam, `url(${url})`, { weight: String(w) }); await ff.load(); document.fonts.add(ff); }
  HITS = buildHits();
  // windshield fails after the 20th 100× crack
  const c100 = HITS.hits.filter((h) => h.effect === 'crack' && h.mult === 100);
  HITS.shatterT = c100[Math.min(c100.length - 1, 20)].t;
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x070a12); scene.fog = new THREE.FogExp2(0x0a0f1a, 0.045);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = 0.25;
  scene.add(new THREE.HemisphereLight(0x6f86b8, 0x0a0c10, 0.35));
  // streetlamp (warm, behind the car -> backlit rain)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.2, 16), new THREE.MeshStandardMaterial({ color: 0x2a2e35, metalness: 0.6, roughness: 0.5 })); pole.position.set(-1.8, 2.6, -2.6); scene.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); head.position.set(-1.45, 5.15, -2.6); scene.add(head);
  lampLight = new THREE.SpotLight(0xffc98a, 220, 16, Math.PI / 3.2, 0.5, 1.4); lampLight.position.set(-1.45, 5.05, -2.6); lampLight.target.position.set(0.3, 0, 0.6);
  lampLight.castShadow = true; lampLight.shadow.mapSize.set(2048, 2048); lampLight.shadow.bias = -0.0003; scene.add(lampLight, lampLight.target);
  const fill = new THREE.DirectionalLight(0x8fa8ff, 0.5); fill.position.set(5, 3, 6); scene.add(fill);
  // wet asphalt
  const asphalt = tex(1024, 1024, (g, w) => { const r = mulberry32(4); g.fillStyle = '#1a1c20'; g.fillRect(0, 0, w, w); for (let i = 0; i < 30000; i++) { const v = 20 + r() * 30; g.fillStyle = `rgba(${v},${v},${v + 4},0.6)`; g.fillRect(r() * w, r() * w, 2, 2); } });
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping; asphalt.repeat.set(10, 10);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshPhysicalMaterial({ map: asphalt, roughness: 0.12, metalness: 0.2, clearcoat: 0.6 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const curb = new THREE.Mesh(new THREE.BoxGeometry(40, 0.15, 3), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.8 })); curb.position.set(0, 0.075, -4.2); curb.receiveShadow = true; scene.add(curb);
  // car
  scene.add(buildCar());
  // windshield: glass plane with a live crack texture
  const gc = document.createElement('canvas'); gc.width = 1024; gc.height = 1024; glassCtx = gc.getContext('2d'); glassTex = new THREE.CanvasTexture(gc);
  const wsLen = Math.hypot(0.85, 0.54);
  // the pane lies on the cabin's sloped front face: from (0.38, 1.46) down to (1.22, 0.92)
  const wsNormal = new THREE.Vector3(0.54, 0.85, 0).normalize();
  const placeOnWindshield = (mesh, lift) => {
    mesh.position.set(0.8, 1.19, 0).addScaledVector(wsNormal, lift);
    const xAxis = new THREE.Vector3(0, 0, -1), yAxis = new THREE.Vector3(-0.85, 0.54, 0).normalize();
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, wsNormal));
  };
  glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.42, wsLen * 0.97), new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: glassTex, metalness: 0.2, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5 }));
  placeOnWindshield(glassMesh, 0.05); scene.add(glassMesh);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.42, wsLen * 0.97), new THREE.MeshBasicMaterial({ color: 0x050608 }));
  placeOnWindshield(hole, 0.045); scene.add(hole);
  // watermelon on a crate
  const crate = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.4, 0.45, 3, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.7 })); crate.position.set(2.5, 0.2, 1.75); crate.castShadow = true; crate.receiveShadow = true; scene.add(crate);
  const mt = tex(512, 256, (g, w, h) => { g.fillStyle = '#2f7d32'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b4d1e'; for (let x = 0; x < w; x += 36) { g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y * 0.08) * 8, y); g.lineTo(x + 14, h); g.lineTo(x + 14, 0); g.fill(); } });
  melon = new THREE.Mesh(new THREE.SphereGeometry(0.17, 48, 32), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.35 })); melon.scale.set(1.15, 0.95, 1); melon.position.set(2.5, 0.565, 1.75); melon.castShadow = true; scene.add(melon);
  // rain streaks
  const rg = new THREE.BufferGeometry(); rainPos = new Float32Array(NRAIN * 6); rg.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xbcd4ff, transparent: true, opacity: 0.55 })); rain.frustumCulled = false; scene.add(rain);
  // splashes (points)
  const sg = new THREE.BufferGeometry(); const sp = new Float32Array(6000 * 3), ss = new Float32Array(6000), sa = new Float32Array(6000);
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aSize', new THREE.BufferAttribute(ss, 1)); sg.setAttribute('aAlpha', new THREE.BufferAttribute(sa, 1));
  splash = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uScale: { value: 1000 } },
    vertexShader: 'attribute float aSize; attribute float aAlpha; varying float vA; uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=aSize*uScale/-mv.z; vA=aAlpha; }',
    fragmentShader: 'varying float vA; void main(){ float r=length(gl_PointCoord-0.5)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vec3(0.75,0.85,1.0), pow(1.0-r,1.5)*vA); }' }));
  splash.frustumCulled = false; splash.userData = { sp, ss, sa, sg }; scene.add(splash);
  // damage decals: dents (dark, glossy), chips (bare metal), melon holes (red)
  const decal = (color, metal, rough, n) => { const m = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14), new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, polygonOffset: true, polygonOffsetFactor: -2 }), n); m.count = 0; scene.add(m); return m; };
  dents = decal(0x0c1a38, 0.6, 0.15, 3000); chips = decal(0xb9c0c8, 1, 0.35, 3000); holes = decal(0xc0222a, 0, 0.6, 400);
  buildFragments();
  camera = new THREE.PerspectiveCamera(42, W / H, 0.05, 80);
  camera.position.set(5.6, 2.35, 4.9); camera.lookAt(0.45, 0.85, 0.35);
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
}

function buildFragments() {
  const r = mulberry32(9);
  // windshield shards: 2D Voronoi of the pane (local u along slope, w across), extruded thin
  const L = Math.hypot(0.85, 0.54), Wd = 1.46, seeds = Array.from({ length: 46 }, () => [r() * L, r() * Wd]);
  const cells = seeds.map(() => []);
  for (let a = 0; a <= 60; a++) for (let b = 0; b <= 90; b++) { const u = (a / 60) * L, w = (b / 90) * Wd; let best = 0, bd = 1e9; seeds.forEach((s, i) => { const d = (s[0] - u) ** 2 + (s[1] - w) ** 2; if (d < bd) { bd = d; best = i; } }); cells[best].push([u, w]); }
  const hull = (pts) => { pts = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of pts.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); };
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfd6e6, roughness: 0.05, transparent: true, opacity: 0.7, clearcoat: 1 });
  const top = new THREE.Vector3(0.38, 1.46, 0), slope = new THREE.Vector3(0.85, -0.54, 0).normalize();
  for (const c of cells) {
    if (c.length < 4) continue;
    const h = hull(c); const cu = h.reduce((s, p) => s + p[0], 0) / h.length, cw = h.reduce((s, p) => s + p[1], 0) / h.length;
    const shape = new THREE.Shape(h.map(([u, w]) => new THREE.Vector2(u - cu, w - cw)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false });
    const m = new THREE.Mesh(geo, glassMat); m.visible = false; m.castShadow = true; scene.add(m);
    const p0 = top.clone().addScaledVector(slope, cu); p0.z = cw - Wd / 2;
    // driven inward/down by the 100× rain; some spray outward
    const v = [(r() - 0.7) * 1.2, -1.5 - r() * 3, (r() - 0.5) * 1.6];
    const inside = Math.abs(p0.z) < 0.7;
    shards.push({ mesh: m, f: { p: [p0.x, p0.y, p0.z], v, floor: inside && p0.x < 1.2 ? 0.75 : 0.003 }, spin: [(r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14] });
  }
  // watermelon chunks
  const red = new THREE.MeshStandardMaterial({ color: 0xd8323e, roughness: 0.6 }), green = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.4 });
  for (let i = 0; i < 34; i++) {
    const s = 0.03 + r() * 0.06; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), r() < 0.6 ? red : green); m.visible = false; m.castShadow = true; scene.add(m);
    const a = r() * Math.PI * 2, el = r() * 0.9, sp = 1.5 + r() * 4;
    melonChunks.push({ mesh: m, f: { p: [2.5, 0.57, 1.75], v: [Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp * 0.5 - 1.5, Math.sin(a) * Math.cos(el) * sp], floor: s * 0.5 }, spin: [(r() - 0.5) * 20, (r() - 0.5) * 20, (r() - 0.5) * 20] });
  }
}

const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), sv = new THREE.Vector3(), pv = new THREE.Vector3();
function setScene(t) {
  // in the hook we flash forward to the 100× windshield failure
  const st = t < HOOK.v1 ? HITS.shatterT - 0.35 + t * 0.55 : t;
  const v = speedAt(t), mult = multAt(t);
  // rain streaks: length = v × exposure (1/120 s), capped; spacing scrolls with v
  const r = mulberry32(1), len = Math.min(5, Math.max(0.06, v / 120)), span = RAIN_BOX.top + 1;
  const visible = t >= END.v0 ? 0 : NRAIN;
  for (let i = 0; i < NRAIN; i++) {
    const x = RAIN_BOX.x0 + r() * (RAIN_BOX.x1 - RAIN_BOX.x0), z = RAIN_BOX.z0 + r() * (RAIN_BOX.z1 - RAIN_BOX.z0), ph = r();
    let y = RAIN_BOX.top - ((ph * span + st * v * (0.9 + 0.2 * r())) % span);
    if (i >= visible) y = -50;
    rainPos.set([x, y, z, x - 0.002 * v / 9, y + len, z], i * 6);
  }
  rain.geometry.attributes.position.needsUpdate = true;
  rain.material.opacity = mult >= 50 ? 0.32 : mult >= 10 ? 0.42 : 0.55;
  // damage decals accumulated up to st
  let nd = 0, nc = 0, nh = 0;
  const sd = splash.userData; let ns = 0;
  for (const h of HITS.hits) {
    if (h.t > st) break;
    const age = st - h.t;
    if (h.effect === 'dent' || h.effect === 'chip') {
      const mesh = h.effect === 'dent' ? dents : chips, s = h.effect === 'dent' ? 0.012 + h.size * 0.012 * (h.mult / 50) : 0.006 + h.size * 0.005;
      pv.set(h.p[0], h.p[1] + 0.003, h.p[2]); q.setFromUnitVectors(Z, sv.set(...h.n).normalize());
      m4.compose(pv, q, new THREE.Vector3(s, s, s));
      if (h.effect === 'dent') dents.setMatrixAt(nd++, m4); else chips.setMatrixAt(nc++, m4);
    } else if (h.effect === 'pierce' && st < HITS.melonT) {
      pv.set(h.p[0], h.p[1] + 0.002, h.p[2]); q.setFromUnitVectors(Z, sv.set(h.p[0] - 2.5, h.p[1] - 0.565, h.p[2] - 1.75).normalize());
      m4.compose(pv, q, new THREE.Vector3(0.012, 0.012, 0.012)); holes.setMatrixAt(nh++, m4);
    }
    // splash droplets for recent hits
    if (age < 0.22 && ns < 5800 && !(h.surf === 'glass' && st > HITS.shatterT) && !(h.surf === 'melon' && st > HITS.melonT)) {
      const k = h.mult >= 50 ? 10 : h.mult >= 10 ? 7 : 4, rr = mulberry32(Math.floor(h.t * 1e6));
      const spd = h.mult >= 100 ? 5 : h.mult >= 50 ? 3.5 : h.mult >= 10 ? 2.2 : 0.8;
      for (let j = 0; j < k; j++) {
        const a = rr() * Math.PI * 2, up = 0.4 + rr() * 0.8, sp2 = spd * (0.4 + rr());
        const x = h.p[0] + Math.cos(a) * sp2 * age, z = h.p[2] + Math.sin(a) * sp2 * age, y = Math.max(h.p[1], h.p[1] + up * sp2 * age - 4.9 * age * age);
        sd.sp.set([x, y, z], ns * 3); sd.ss[ns] = (h.mult >= 50 ? 0.03 : 0.015) * (1 + age * 6); sd.sa[ns] = (1 - age / 0.22) * (h.mult >= 50 ? 0.5 : 0.7); ns++;
      }
    }
  }
  dents.count = nd; chips.count = nc; holes.count = nh;
  dents.instanceMatrix.needsUpdate = chips.instanceMatrix.needsUpdate = holes.instanceMatrix.needsUpdate = true;
  for (let i = ns; i < 6000; i++) { sd.sa[i] = 0; sd.ss[i] = 0; }
  for (const k of ['position', 'aSize', 'aAlpha']) sd.sg.attributes[k].needsUpdate = true;
  splash.material.uniforms.uScale.value = (H / 2) / Math.tan((camera.fov * Math.PI) / 360);
  // windshield cracks (drawn into the pane texture) and failure
  const g = glassCtx; g.fillStyle = '#0d1520'; g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = 'rgba(240,248,255,0.9)'; g.lineCap = 'round';
  const L = Math.hypot(0.85, 0.54);
  for (const h of HITS.hits) {
    if (h.t > st) break; if (h.effect !== 'crack') continue;
    const u = (h.p[0] - 0.35) / 0.85, w = (h.p[2] + 0.73) / 1.46; const cx = (1 - w) * 1024, cy = u * 1024;
    const rr = mulberry32(Math.floor(h.t * 1e6)); const rad = (h.mult >= 100 ? 70 : 38) * (0.5 + rr());
    g.lineWidth = 1.6; for (let k = 0; k < 7; k++) { const a = rr() * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); g.stroke(); }
    g.beginPath(); g.arc(cx, cy, rad * 0.25, 0, 7); g.stroke();
  }
  glassTex.needsUpdate = true;
  const broken = st >= HITS.shatterT;
  glassMesh.visible = !broken;
  for (const s of shards) {
    s.mesh.visible = broken;
    if (!broken) continue;
    const a = st - HITS.shatterT, p = fragmentPos(s.f, a);
    s.mesh.position.set(...p);
    s.mesh.rotation.set(s.spin[0] * Math.min(a, 0.6), s.spin[1] * Math.min(a, 0.6), s.spin[2] * Math.min(a, 0.6));
  }
  const burst = st >= HITS.melonT;
  melon.visible = !burst;
  for (const c of melonChunks) {
    c.mesh.visible = burst; if (!burst) continue;
    const a = st - HITS.melonT; c.mesh.position.set(...fragmentPos(c.f, a)); c.mesh.rotation.set(c.spin[0] * Math.min(a, 0.7), c.spin[1] * Math.min(a, 0.7), c.spin[2] * Math.min(a, 0.7));
  }
  return { st, mult, v };
}

function hud(t, mult, v) {
  const g = outG;
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const txt = (text, y, size, fill, bg, sc = 1, a = 1, font = 'InterX') => { if (a <= 0 || sc <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, y); g.scale(sc, sc); g.font = `900 ${size}px "${font}", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(text).width, mw = W - 110; if (w > mw) g.scale(mw / w, mw / w); if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(-w / 2 - 26, -size * 0.6, w + 52, size * 1.18, 20); g.fill(); } else { g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 0, 0); } g.fillStyle = fill; g.fillText(text, 0, 2); g.restore(); };
  if (t < HOOK.v1) { txt('WHAT IF RAIN FELL', 170, 92, '#ffffff', null, easeOutBack(t / 0.3)); txt('100× FASTER?', 288, 104, '#10131a', '#4dc3ff', easeOutBack((t - 0.15) / 0.3), t > 0.15 ? 1 : 0); return; }
  if (t >= END.v0) { const a = t - END.v0; txt('WOULD YOU GO', 190, 104, '#ffffff', null, easeOutBack(a / 0.3)); txt('OUTSIDE?', 315, 110, '#10131a', '#ff4a5a', easeOutBack((a - 0.15) / 0.3), a > 0.15 ? 1 : 0); return; }
  const s = STAGES.find((x) => t < x.v1), age = t - s.v0, pop = age < 0.35 ? easeOutBack(age / 0.35) : 1;
  const col = { 1: '#ffffff', 10: '#8fe0ff', 50: '#ffb020', 100: '#ff3b4a' }[mult];
  txt(`${mult}× RAIN`, 175, 150, col, null, pop);
  g.save(); g.font = '800 46px "JBMono", monospace'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.globalAlpha = 0.95; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(`${Math.round(v)} m/s`, W / 2, 285); g.fillText(`${Math.round(v)} m/s`, W / 2, 285); g.restore();
  const note = { 1: 'NORMAL RAIN', 10: 'IT WOULD STING', 50: 'AS FAST AS A BULLET', 100: 'FASTER THAN SOUND' }[mult];
  txt(note, 372, 50, '#10131a', col === '#ffffff' ? '#d8e4ff' : col, easeOutBack((age - 0.2) / 0.3), age > 0.2 ? 1 : 0);
}

function frame(f) {
  const t = f / FPS;
  const { mult, v } = setScene(t);
  renderer.render(scene, camera); outG.drawImage(renderer.domElement, 0, 0);
  // white flash at each stage change, and when the glass fails
  let fl = 0; for (const s of STAGES.slice(1)) { const a = t - s.v0; if (a >= 0 && a < 0.2) fl = Math.max(fl, 0.4 * (1 - a / 0.2)); }
  { const a = t - HOOK.v1; if (a >= 0 && a < 0.2) fl = Math.max(fl, 0.6 * (1 - a / 0.2)); }
  if (fl > 0) { outG.fillStyle = `rgba(255,255,255,${fl})`; outG.fillRect(0, 0, W, H); }
  hud(t, mult, v);
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  for (const s of STAGES) ev.push({ type: 'stage', t: s.v0, mult: s.mult, d: s.v1 - s.v0 });
  ev.push({ type: 'hookrain', t: 0, d: HOOK.v1 });
  ev.push({ type: 'shatter', t: HITS.shatterT }); ev.push({ type: 'shatter', t: 0.35 / 0.55 * 0 + (0.35 / 0.55) });
  ev.push({ type: 'melon', t: HITS.melonT });
  for (const h of HITS.hits) if (h.surf !== 'ground') ev.push({ type: 'hit', t: h.t, mult: h.mult, surf: h.surf, effect: h.effect });
  ev.push({ type: 'endtext', t: END.v0 }); ev.push({ type: 'end', t: TOTAL });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = events;
window.__info = () => ({ total: TOTAL, frames: Math.round(TOTAL * FPS), shots: [], impacts: { shatterT: HITS.shatterT, melonT: HITS.melonT, hits: HITS.hits.length }, masses: null });
