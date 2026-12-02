// Neutral grey laboratory: concrete floor with a ceramic test pad (tiles crack /
// shatter), wet-floor darkening, props, water + spray materials, studio lights.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function tex(w, h, draw, srgb = true, rep = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.repeat.set(rep, rep);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// wet-map shader patch: darker, glossier where water has reached the floor
function wetPatch(mat, wetTex, half) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWet = { value: wetTex }; sh.uniforms.uWetHalf = { value: half };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform sampler2D uWet; uniform float uWetHalf;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat wetK = texture2D(uWet, vWPos.xz / (2.0*uWetHalf) + 0.5).r;\nroughnessFactor = mix(roughnessFactor, 0.06, wetK);')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat wetC = texture2D(uWet, vWPos.xz / (2.0*uWetHalf) + 0.5).r;\ndiffuseColor.rgb *= mix(1.0, 0.55, wetC);');
  };
}

export function buildScene(renderer, meta) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x60646a);
  scene.fog = new THREE.Fog(0x60646a, 18, 40);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.7;

  // lights
  scene.add(new THREE.HemisphereLight(0xf0f3f8, 0x55585e, 0.6));
  const key = new THREE.SpotLight(0xffffff, 800, 45, Math.PI / 5, 0.5, 1.6);
  key.position.set(-4, 11, 6.5); key.target.position.set(0, 0.5, 0);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
  key.shadow.camera.near = 5; key.shadow.camera.far = 30;
  scene.add(key, key.target);
  const rim = new THREE.SpotLight(0xdde8ff, 420, 40, Math.PI / 6, 0.6, 1.5); rim.position.set(5, 8, -7); rim.target.position.set(0, 1, 0); scene.add(rim, rim.target);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6); fill.position.set(3, 4, 9); scene.add(fill);

  // wet map (R8, updated per frame)
  const WN = meta.WET.n;
  const wetData = new Uint8Array(WN * WN * 4);
  const wetTex = new THREE.DataTexture(wetData, WN, WN, THREE.RGBAFormat);
  wetTex.magFilter = THREE.LinearFilter; wetTex.minFilter = THREE.LinearFilter; wetTex.needsUpdate = true;

  // floor
  const concrete = tex(1024, 1024, (g, w) => {
    const r = rng(3); g.fillStyle = '#5c5f65'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 16000; i++) { const v = 100 + r() * 50; g.fillStyle = `rgba(${v},${v + 2},${v + 5},0.18)`; g.fillRect(r() * w, r() * w, 2 + r() * 3, 2 + r() * 3); }
    g.strokeStyle = 'rgba(40,42,46,0.35)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
  }, true, 10);
  const floorMat = new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.62, metalness: 0 });
  wetPatch(floorMat, wetTex, meta.WET.half);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // backdrop (curved, neutral grey)
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 20, 96, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: 0x666a70, roughness: 0.95, side: THREE.BackSide }));
  cyc.position.set(0, 10, 6); scene.add(cyc);

  // ceramic test pad
  const T = meta.TILE.n, TS = meta.TILE.size, T0 = -(T * TS) / 2;
  const tileTex = tex(512, 512, (g, w) => {
    const r = rng(8); g.fillStyle = '#8f9399'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 3000; i++) { const v = 130 + r() * 30; g.fillStyle = `rgba(${v},${v + 2},${v + 4},0.25)`; g.fillRect(r() * w, r() * w, 2, 2); }
    g.strokeStyle = '#6f7378'; g.lineWidth = 10; g.strokeRect(0, 0, w, w);
  });
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.28, metalness: 0 });
  wetPatch(tileMat, wetTex, meta.WET.half);
  const crackTex = [];
  const tiles = [], cracks = [], holes = [];
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.95 });
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const t = j * T + i, cx = T0 + (i + 0.5) * TS, cz = T0 + (j + 0.5) * TS;
    const m = new THREE.Mesh(new THREE.BoxGeometry(TS, 0.012, TS), tileMat);
    m.position.set(cx, 0.006, cz); m.receiveShadow = true; scene.add(m); tiles.push(m);
    const ct = tex(512, 512, (g, w) => {
      const r = rng(100 + t); g.strokeStyle = 'rgba(25,25,28,0.95)'; g.lineCap = 'round';
      const ox = w * (0.3 + r() * 0.4), oy = w * (0.3 + r() * 0.4);
      for (let k = 0; k < 6; k++) {
        let x = ox, y = oy, a = r() * Math.PI * 2;
        g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, y);
        for (let s = 0; s < 14; s++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 30; y += Math.sin(a) * 30; g.lineTo(x, y); }
        g.stroke();
      }
    }, false);
    crackTex.push(ct);
    const cm = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false }));
    cm.rotation.x = -Math.PI / 2; cm.position.set(cx, 0.0125, cz); cm.visible = false; scene.add(cm); cracks.push(cm);
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.01, TS - 0.01), holeMat);
    hm.rotation.x = -Math.PI / 2; hm.position.set(cx, 0.002, cz); hm.visible = false; hm.receiveShadow = true; scene.add(hm); holes.push(hm);
  }

  // props
  const looks = {
    crate: new THREE.MeshStandardMaterial({ map: tex(512, 512, (g, w) => {
      const r = rng(4); g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(30,${40 + r() * 10}%,${46 + r() * 8}%)`; g.fillRect(0, (i * w) / 4 + 3, w, w / 4 - 6); }
      g.strokeStyle = '#7a5530'; g.lineWidth = 40; g.strokeRect(20, 20, w - 40, w - 40);
    }), roughness: 0.75 }),
    bin: new THREE.MeshStandardMaterial({ color: 0x2f6fd6, roughness: 0.4 }),
    cone: new THREE.MeshStandardMaterial({ map: tex(256, 256, (g, w) => { g.fillStyle = '#ff6a13'; g.fillRect(0, 0, w, w); g.fillStyle = '#f4f4f4'; g.fillRect(0, w * 0.3, w, w * 0.16); g.fillRect(0, w * 0.6, w, w * 0.12); }), roughness: 0.5 }),
    concrete: new THREE.MeshStandardMaterial({ map: tex(256, 256, (g, w) => { const r = rng(5); g.fillStyle = '#a3a39d'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2500; i++) { const v = 120 + r() * 70; g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`; g.fillRect(r() * w, r() * w, 2, 2); } }), roughness: 0.92 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.22 }),
    tile: tileMat,
  };
  const makeMesh = (spec) => {
    let geo;
    if (spec.look === 'cone') geo = new THREE.ConeGeometry(spec.r * 1.25, spec.h, 32);
    else if (spec.shape === 'cyl') geo = new THREE.CylinderGeometry(spec.r, spec.r, spec.h, 40);
    else geo = new THREE.BoxGeometry(...spec.size);
    const m = new THREE.Mesh(geo, looks[spec.look]); m.castShadow = true; m.receiveShadow = true;
    if (spec.look === 'cone') { const base = new THREE.Mesh(new THREE.BoxGeometry(spec.r * 3, 0.03, spec.r * 3), looks.cone); base.position.y = -spec.h / 2 + 0.015; base.castShadow = true; m.add(base); }
    if (spec.look === 'bin') { const rim = new THREE.Mesh(new THREE.BoxGeometry(spec.size[0] + 0.03, 0.03, spec.size[2] + 0.03), looks.bin); rim.position.y = spec.size[1] / 2; m.add(rim); }
    scene.add(m);
    return m;
  };

  // water + spray
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.0, transmission: 1, thickness: 0.18, ior: 1.333,
    attenuationColor: new THREE.Color(0.62, 0.86, 0.93), attenuationDistance: 0.9, specularIntensity: 0.9, envMapIntensity: 0.75, side: THREE.FrontSide,
  });
  const waterGeo = new THREE.BufferGeometry();
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.castShadow = false; water.receiveShadow = false; water.frustumCulled = false;
  scene.add(water);
  const sprayMat = new THREE.MeshPhysicalMaterial({ color: 0xbfd5dc, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.38, envMapIntensity: 1.0, clearcoat: 1 });
  const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), sprayMat, 14000);
  spray.frustumCulled = false; scene.add(spray);

  // shallow floor film as a smoothed heightfield (depth from particle volume per area)
  const FN = 220, FH = 5.5;
  const filmGeo = new THREE.PlaneGeometry(2 * FH, 2 * FH, FN - 1, FN - 1);
  filmGeo.rotateX(-Math.PI / 2);
  const filmMat = waterMat.clone(); filmMat.attenuationDistance = 0.22; filmMat.envMapIntensity = 1.1; filmMat.thickness = 0.06;
  const film = new THREE.Mesh(filmGeo, filmMat);
  film.frustumCulled = false; scene.add(film);
  const depth = new Float32Array(FN * FN), tmp = new Float32Array(FN * FN);
  function updateFilm() {
    // blur x2 (separable 5-tap)
    const k = [1, 4, 6, 4, 1].map((v) => v / 16);
    for (let pass = 0; pass < 2; pass++) {
      for (let z = 0; z < FN; z++) for (let x = 0; x < FN; x++) { let s = 0; for (let d = -2; d <= 2; d++) { const xx = Math.min(FN - 1, Math.max(0, x + d)); s += depth[z * FN + xx] * k[d + 2]; } tmp[z * FN + x] = s; }
      for (let z = 0; z < FN; z++) for (let x = 0; x < FN; x++) { let s = 0; for (let d = -2; d <= 2; d++) { const zz = Math.min(FN - 1, Math.max(0, z + d)); s += tmp[zz * FN + x] * k[d + 2]; } depth[z * FN + x] = s; }
    }
    const pos = filmGeo.attributes.position.array;
    for (let i = 0; i < FN * FN; i++) {
      const d = depth[i];
      // vertices are laid out row-major in z then x, matching the depth grid (PlaneGeometry rows run along -z after rotation)
      pos[i * 3 + 1] = d > 0.004 ? 0.004 + d * 0.9 : -0.02;
    }
    filmGeo.attributes.position.needsUpdate = true;
    filmGeo.computeVertexNormals();
  }
  const filmState = { n: FN, half: FH, depth };

  return { scene, wetTex, wetData, tiles, cracks, holes, makeMesh, water, waterGeo, spray, film: filmState, updateFilm };
}
