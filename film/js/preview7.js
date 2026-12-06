// Ep7 character preview: the crew, rebuilt with human-shaped bodies, on deck on a bright summer day.
// 0-6 s line-up (idle, breathing, blinking), 6-12 s Finn turnaround, 12-17 s walk, 17-21 s Finn's face.
import * as THREE from 'three';
import { buildPerson } from './people.js';
import { CREW } from './crew.js';
import { woodTexture } from './textures.js';

const q = new URLSearchParams(location.search), W = +(q.get('w') || 1280), H = +(q.get('h') || 720);
const c = document.getElementById('c'); c.width = W; c.height = H;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace;
r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, W / H, 0.05, 3000);

// ---- summer sky: deep blue overhead, pale at the horizon, a warm glow around the sun
const SUN = V(-0.45, 0.78, 0.43).normalize();
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: SUN } },
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `varying vec3 d; uniform vec3 sun;
    void main(){ float h = max(d.y, 0.0);
      vec3 col = mix(vec3(0.80,0.90,1.0), vec3(0.20,0.47,0.86), pow(h, 0.55));
      float s = max(dot(d, sun), 0.0); col += vec3(1.0,0.92,0.75) * (pow(s, 600.0) * 6.0 + pow(s, 12.0) * 0.25);
      // a few soft summer clouds
      vec2 p = d.xz / (d.y + 0.25) * 2.0; float cl = sin(p.x*1.3)*sin(p.y*1.1+1.0) + 0.5*sin(p.x*2.7+2.0)*sin(p.y*2.3);
      cl = smoothstep(0.55, 1.1, cl) * smoothstep(0.02, 0.2, d.y) * 0.85; col = mix(col, vec3(1.0), cl);
      if (d.y < 0.0) col = vec3(0.80,0.90,1.0);
      gl_FragColor = vec4(col, 1.0); }`,
})));
scene.fog = new THREE.Fog(0xcfe4f8, 120, 1400);
const sun = new THREE.DirectionalLight(0xfff1dc, 3.3); sun.position.copy(SUN).multiplyScalar(30); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 80 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.025; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xbfdcff, 0x8a6a48, 1.25));
const fill = new THREE.DirectionalLight(0xcfe2ff, 0.6); fill.position.set(6, 3, -8); scene.add(fill);

// ---- sea: deep summer blue with moving ripples that catch the sun
const waveTex = (() => {
  const n = 256, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), img = x.createImageData(n, n);
  const hgt = (i, j) => { let v = 0; for (let k = 0; k < 6; k++) { const a = k * 1.7, f = 2 + k * 3; v += Math.sin(((i * Math.cos(a) + j * Math.sin(a)) / n) * Math.PI * 2 * f + k) / (1 + k * 0.6); } return v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const dx = hgt(i + 1, j) - hgt(i - 1, j), dy = hgt(i, j + 1) - hgt(i, j - 1), k = (j * n + i) * 4;
    img.data[k] = 128 + dx * 40; img.data[k + 1] = 128 + dy * 40; img.data[k + 2] = 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); return t;
})();
const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshPhysicalMaterial({ color: 0x1c6c96, roughness: 0.12, metalness: 0.0, normalMap: waveTex, normalScale: new THREE.Vector2(0.6, 0.6), clearcoat: 0.6, clearcoatRoughness: 0.08 }));
sea.rotation.x = -Math.PI / 2; sea.position.y = -1.6; scene.add(sea);

// ---- the deck: light planks, bulwarks with a rail, the mainmast, barrels, a coil of rope
const plank = woodTexture({ seed: 7, base: [168, 128, 88], planks: 12, dirt: 0.25 }); plank.repeat.set(3, 3);
const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.3, 9), new THREE.MeshStandardMaterial({ map: plank, roughness: 0.8 }));
deck.position.y = -0.15; deck.receiveShadow = true; scene.add(deck);
const woodM = new THREE.MeshStandardMaterial({ map: woodTexture({ seed: 5, base: [120, 82, 52], planks: 4 }), roughness: 0.75 });
const box = (w, h, d, x, y, z, m = woodM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
box(18, 0.9, 0.16, 0, 0.45, -4.4); box(18, 0.1, 0.3, 0, 0.95, -4.4); // far bulwark + rail
box(0.16, 0.9, 9, -9, 0.45, 0); box(0.16, 0.9, 9, 9, 0.45, 0);
const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 16, 24), woodM); mast.position.set(3.4, 8, -2.6); mast.castShadow = true; scene.add(mast);
const sailM = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.9, side: THREE.DoubleSide });
const sailG = new THREE.PlaneGeometry(7, 5, 20, 10); { const p = sailG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 3.5; p.setZ(i, 0.6 * (1 - x * x)); } sailG.computeVertexNormals(); }
const sail = new THREE.Mesh(sailG, sailM); sail.position.set(3.4, 8.6, -2.35); sail.castShadow = true; scene.add(sail);
box(7.4, 0.14, 0.14, 3.4, 11.2, -2.4); box(7.4, 0.14, 0.14, 3.4, 6.0, -2.4);
for (const [x, z] of [[-6.6, -3.5], [-5.9, -3.7], [-6.3, -2.9]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 24), woodM); b.position.set(x, 0.4, z); b.castShadow = b.receiveShadow = true; scene.add(b); }
box(0.8, 0.6, 0.8, 6.8, 0.3, -3.5); box(0.6, 0.45, 0.6, 7.3, 0.9 + 0.0 - 0.15, -3.4);
const rope = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 32), new THREE.MeshStandardMaterial({ color: 0xb59a6a, roughness: 0.95 })); rope.rotation.x = -Math.PI / 2; rope.position.set(-2.8, 0.05, -3.4); rope.castShadow = true; scene.add(rope);

// ---- the crew
const P = {}; for (const id of Object.keys(CREW)) { P[id] = buildPerson(CREW[id].opts); scene.add(P[id].group); }
const LINE = { cook: [-3.6, -1.2, 0.35], lookout: [-2.5, -0.7, 0.25], navigator: [-1.35, -1.0, 0.15], captain: [-0.1, -0.4, 0.0], mate: [1.15, -0.8, -0.2], bosun: [2.4, -1.1, -0.3], sailor: [3.55, -0.7, -0.4], boy: [0.9, 0.4, -0.1] };
const ease = (x) => x * x * (3 - 2 * x), cl = (x) => Math.max(0, Math.min(1, x));
const blink = (t, k) => { const u = (t + k * 0.77) % 3.7; return u < 0.13 ? Math.sin((u / 0.13) * Math.PI) : 0; };
const idle = (t, k, extra = {}) => ({ breath: Math.sin(t * 1.7 + k), blink: blink(t, k), yaw: 0.12 * Math.sin(t * 0.4 + k), pitch: 0.03 * Math.sin(t * 0.6 + k * 2),
  armL: [0.03 * Math.sin(t * 0.8 + k), 0.06], armR: [-0.03 * Math.sin(t * 0.8 + k), 0.06], curl: 0.35, ...extra });
const place = (p, x, z, ry) => { p.group.visible = true; p.group.position.set(x, 0, z); p.group.rotation.y = ry; };
const look = (p, x, y) => p.lookEyes(x, y);

const SHOTS = [{ t0: 0, t1: 6, name: 'line-up' }, { t0: 6, t1: 12, name: 'Finn turnaround' }, { t0: 12, t1: 17, name: 'walk' }, { t0: 17, t1: 21, name: 'Finn close' }];
const DURATION = 21;
function renderAt(t) {
  waveTex.offset.set(t * 0.012, t * 0.007);
  for (const p of Object.values(P)) p.group.visible = false;
  if (t >= 100) { // inspection / z-fight QA: 100+n full length, 200+n chest-up close, 300+n the other five;
    // n = angle step (60 deg); a fraction >= 0.5 nudges the camera by 0.4 mm (a flicker test pair)
    const grp = Math.floor(t / 100), n = Math.floor(t - grp * 100), nudge = (t % 1) >= 0.5 ? 0.0004 : 0, a = n * Math.PI / 3;
    const ALL = ['cook', 'lookout', 'navigator', 'captain', 'mate', 'bosun', 'sailor', 'boy'];
    if (grp >= 4) { // 4: action poses, 5: head close-up of crew member n, 6: low camera, 7: high camera
      const act = [
        (p) => p.walk(n * 1.05), (p) => p.walk(n * 1.05 + 2.1),
        (p) => p.pose({ expr: 'shout', mouth: 0.9, armL: [-1.5, 0.3], armR: [-0.4, 0.1], elbowL: 0.4, elbowR: 1.6, curl: 0.9 }),
        (p) => p.pose({ expr: 'scared', armL: [-0.9, -0.1], armR: [-0.9, -0.1], elbowL: 1.9, elbowR: 1.9, kneeL: 0.6, kneeR: 0.6, legL: -0.35, legR: -0.35, lean: 0.15, curl: 0.8 }),
        (p) => p.pose({ expr: 'happy', armL: [-2.8, 0.2], armR: [-2.8, 0.2], elbowL: 0.2, elbowR: 0.2, yaw: 0.6, pitch: -0.3, tilt: 0.2 }),
        (p) => p.pose({ expr: 'determined', armL: [0.3, 0.9], armR: [-1.2, 0.0], elbowR: 2.2, legL: -1.2, kneeL: 1.4, twist: 0.4, chestLean: 0.2, pitch: 0.4 }),
      ];
      if (grp === 5) {
        const id = ALL[n % 8]; place(P[id], 0, 0, 0.55); P[id].pose({ expr: n % 2 ? 'happy' : 'neutral', mouth: n % 3 === 0 ? 0.6 : undefined });
        P[id].group.updateMatrixWorld(true); const h = new THREE.Vector3(); P[id].head.getWorldPosition(h);
        const dd = n >= 10 ? 0.55 : 1.0; // 510+: a tighter face close-up (eyes, brows, mouth, hat edges)
        cam.fov = 30; cam.position.set(h.x + 0.15 * dd + nudge, h.y + 0.08 + nudge, h.z + dd); cam.lookAt(h.x, h.y + 0.04, h.z);
      } else {
        ALL.forEach((id, i) => { place(P[id], (i - 3.5) * 0.95, 0, grp === 4 ? 0.5 : a); grp === 4 ? act[n % 6](P[id]) : P[id].pose({ expr: 'neutral', armL: [0, 0.12], armR: [0, 0.12] }); });
        cam.fov = 40;
        if (grp === 4) { cam.position.set(1.5 + nudge, 1.2 + nudge, 7.5); cam.lookAt(0, 0.9, 0); }
        else if (grp === 6) { cam.position.set(nudge, 0.25 + nudge, 6.5); cam.lookAt(0, 1.0, 0); }
        else { cam.position.set(nudge, 4.5 + nudge, 4.5); cam.lookAt(0, 0.8, 0); }
      }
      cam.aspect = W / H; cam.updateProjectionMatrix(); r.render(scene, cam); return "qa";
    }
    const ids = grp === 3 ? ['cook', 'lookout', 'navigator', 'mate', 'sailor'] : ['captain', 'boy', 'bosun'];
    ids.forEach((id, i) => { place(P[id], (i - (ids.length - 1) / 2) * 1.0, 0, a); P[id].pose({ expr: 'neutral', armL: [0, 0.12], armR: [0, 0.12], curl: 0.3 }); });
    if (grp === 2) { cam.fov = 30; cam.position.set(nudge, 1.45 + nudge, 2.4); cam.lookAt(0, 1.3, 0); }
    else { cam.fov = 30; cam.position.set(nudge, 1.0 + nudge, grp === 3 ? 6.2 : 4.6); cam.lookAt(0, 0.9, 0); }
  } else if (t < 6) { // the line-up: everyone breathing, blinking, glancing; Finn waves; the camera glides past
    const k = t / 6;
    Object.entries(LINE).forEach(([id, [x, z, ry]], i) => { place(P[id], x, z, ry); P[id].pose(idle(t, i, { expr: id === 'boy' ? 'happy' : id === 'bosun' ? 'happy' : id === 'lookout' ? 'neutral' : 'neutral', smile: id === 'captain' ? 0.1 : undefined })); });
    const w = Math.sin(t * 7) * 0.35;
    P.boy.pose(idle(t, 9, { expr: 'happy', armR: [-0.2, 2.5 + w * 0.3], elbowR: 0.6 + w, curlR: 0.1 }));
    look(P.boy, 0, 0.1);
    cam.fov = 36; cam.position.set(-1.8 + 3.0 * ease(k), 1.45, 6.2 - 0.4 * k); cam.lookAt(-0.4 + 1.6 * ease(k), 1.05, -0.6);
  } else if (t < 12) { // Finn turns all the way round (a reference turnaround), the crew behind him
    const k = (t - 6) / 6, b = P.boy;
    Object.entries(LINE).forEach(([id, [x, z, ry]], i) => { if (id === 'boy') return; place(P[id], x, z - 1.2, ry); P[id].pose(idle(t, i)); });
    place(b, 0.6, 1.4, ease(k) * Math.PI * 2); b.pose(idle(t, 9, { expr: 'happy', yaw: 0, armL: [0, 0.12], armR: [0, 0.12] }));
    cam.fov = 30; cam.position.set(0.6, 1.0, 5.0); cam.lookAt(0.6, 0.72, 1.4);
  } else if (t < 17) { // Jonah and Finn walk toward us down the deck; the captain points the way
    const k = (t - 12) / 5, b = P.boy, s = P.sailor, cp = P.captain;
    place(cp, -2.2, -2.6, 0.5); cp.pose(idle(t, 3, { expr: 'determined', armR: [-1.45, 0.25], elbowR: 0.1, curlR: 0.25 }));
    place(P.mate, -1.2, -3.0, 0.2); P.mate.pose(idle(t, 4, { smile: 0.3 }));
    const zS = -2.2 + t * 0 + k * 4.4, zB = -2.0 + k * 3.6;
    place(s, 0.75, zS, 0); s.walk((t - 12) * 5.6, 1, { expr: 'determined', yaw: -0.15 });
    place(b, -0.05, zB, 0); b.walk((t - 12) * 6.6 + 1.2, 1, { expr: 'happy', yaw: 0.35 }); look(b, 0.5, 0.1);
    cam.fov = 34; cam.position.set(0.4, 1.35, 4.4 + k * 1.2); cam.lookAt(0.35, 0.95, zB - 0.5);
  } else { // Finn, close: awe -> scared -> a grin
    const k = (t - 17) / 4, b = P.boy;
    place(P.captain, 1.6, -1.6, -0.3); P.captain.pose(idle(t, 3));
    place(P.bosun, -1.4, -2.2, 0.3); P.bosun.pose(idle(t, 5, { expr: 'happy' }));
    place(b, 0, 0.6, 0.25);
    const ex = k < 0.36 ? 'awe' : k < 0.7 ? 'scared' : 'happy';
    b.pose(idle(t, 9, { expr: ex, pitch: ex === 'awe' ? -0.2 : 0, yaw: ex === 'scared' ? -0.25 : 0.1, blink: ex === 'scared' ? 0 : blink(t, 9) }));
    look(b, ex === 'scared' ? 0.6 : 0, ex === 'awe' ? 0.5 : 0);
    const hp = new THREE.Vector3(); b.head.getWorldPosition(hp);
    cam.fov = 28; cam.position.set(hp.x + 0.35, hp.y + 0.05, hp.z + 1.55 - k * 0.15); cam.lookAt(hp.x, hp.y + 0.03, hp.z);
  }
  cam.aspect = W / H; cam.updateProjectionMatrix();
  r.render(scene, cam);
  return SHOTS.find((s) => t >= s.t0 && t < s.t1)?.name || '';
}
window.FILM = { ready: true, DURATION, SHOTS, renderAt };
