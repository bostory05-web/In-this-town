// Ep11 MEGALODON sets.
// 'sea': the Ep7 sea world (the Kestrel, the sky, the ocean), with a warm turquoise Caribbean sea, plus flat cards laid
// on the water (seen through it from above): whale sharks from above, a school of fish, the fish scraps and the swirl.
// 'uw': under the sea, bright and clear: a blue gradient all round, the surface from below with moving light, the
// Kestrel's hull, light shafts, drifting plankton. The whale sharks, Finn and the fish there are cards (shots.js).
import * as THREE from 'three';
import { buildSea } from '../ep7/sets.js';

// a drawing on a card laid flat (face up), centred on its group; draw(x, o) in metres, y up (y = -z in the world)
export function flatCard(w, h, res, draw) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * res); cv.height = Math.round(h * res); const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }); mat.color.setScalar(1.06);
  const geo = new THREE.PlaneGeometry(w, h), group = new THREE.Group();
  const add = () => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m; };
  group.add(add());
  const me = { group, mat, tex,
    pose(o = {}) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(res, 0, 0, -res, cv.width / 2, cv.height / 2); x.lineJoin = x.lineCap = 'round'; draw(x, o); tex.needsUpdate = true; return me; },
    copy() { const g = new THREE.Group(); g.add(add()); g.visible = false; return g; },   // another one sharing the same picture
  };
  return me;
}

// the beams of sunlight in the water (a soft vertical stripe, bright at the top)
function beamTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,1)'); h.addColorStop(0.5, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = v; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-out'; g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the underside of the surface: bright wobbly light lines (tiled)
function surfaceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = 'rgba(160,235,250,0.55)'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 7; g.lineCap = 'round';
  const r = (i) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 60; i++) { const cx = r(i) * 512, cy = r(i + 3) * 512, rr = 24 + 40 * r(i + 7); g.beginPath();
    for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, q = rr * (0.8 + 0.3 * Math.sin(a * 3 + i)); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const UW = { top: new THREE.Color('#7ee6f2'), mid: new THREE.Color('#1fa4c8'), bot: new THREE.Color('#06447a'), fog: new THREE.Color('#2a9cc4') };
export function buildUnder() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(UW.fog.clone(), 0.028);
  // all round: a gradient sphere that follows the camera
  const bg = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: UW.top }, mid: { value: UW.mid }, bot: { value: UW.bot }, fogc: { value: UW.fog } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, bot, fogc; varying vec3 vP; void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(fogc, top, smoothstep(0.0, 0.7, y)) : mix(fogc, bot, smoothstep(0.0, 0.6, -y)); gl_FragColor = vec4(c, 1.0); }',
  }));
  bg.renderOrder = -1; scene.add(bg);
  // the surface from below
  const stex = surfaceTexture();
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial({ map: stex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: true }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 0; scene.add(surf);
  // the Kestrel's hull from below: a long dark half-shell and the keel
  const hullM = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.95 });
  const hull = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hullM); shell.scale.set(13, 3.0, 3.6); hull.add(shell);
  const keel = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 0.3), new THREE.MeshStandardMaterial({ color: 0x2e2016, roughness: 1 })); keel.position.y = -3.1; hull.add(keel);
  const rudder = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.25), keel.material); rudder.position.set(-12.6, -1.6, 0); hull.add(rudder);
  hull.position.set(-5.0, 0, -12); hull.visible = false; scene.add(hull);   // off by default (it read as a dark slab behind Finn)
  scene.add(new THREE.HemisphereLight(0xb8f4ff, 0x0a3a5a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(10, 40, 6); scene.add(sun);
  // light shafts
  const bm = new THREE.MeshBasicMaterial({ map: beamTexture(), color: new THREE.Color(0.3, 0.42, 0.45), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const shafts = new THREE.Group(); const r = (i) => { const s = Math.sin(i * 51.3 + 7.7) * 43758.5; return s - Math.floor(s); };
  for (let k = 0; k < 26; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + 2.5 * r(k), 34), bm); s.position.set((r(k + 1) - 0.5) * 90, -16, (r(k + 2) - 0.5) * 90); s.rotation.set(0.15 * (r(k + 3) - 0.5), r(k + 4) * Math.PI, 0.22 + 0.1 * r(k + 5)); shafts.add(s); }
  scene.add(shafts);
  // plankton and specks drifting (a box of points that wraps round the camera)
  const N = 4000, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (r(i * 3 + 11) - 0.5) * 40; pp[i * 3 + 1] = -r(i * 3 + 12) * 20; pp[i * 3 + 2] = (r(i * 3 + 13) - 0.5) * 40; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const specks = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.045, transparent: true, opacity: 0.75, depthWrite: false }));
  scene.add(specks);
  return {
    name: 'uw', scene, bg, surf, stex, hull, shafts, specks,
    // per frame: keep the sky sphere on the camera, move the light on the surface, drift the specks round the camera
    update(t, cam) {
      bg.position.copy(cam.position); stex.offset.set(t * 0.012, t * 0.007);
      specks.position.set(0.4 * Math.sin(t * 0.13), 0.15 * Math.sin(t * 0.21), 0.4 * Math.cos(t * 0.11));   // a slow drift, no jumps
      shafts.children.forEach((s, i) => { s.scale.x = 1 + 0.15 * Math.sin(t * 0.6 + i); });
    },
  };
}

// the sea world: the Kestrel on a warm, clear, turquoise sea
export function buildSharkWorld() {
  const S = buildSea();
  return S;
}
