// The Granny Short's sets, all in the bright cel-shaded cartoon look:
//   crater  inside the volcano: a cartoon lava lake, a rock island, red rock walls, bubbles, embers, falling rocks
//   outside the island volcano in a blue sea, from far: the eruption plume and lava bombs
//   sky     high over the sea among puffy clouds, a seagull
//   beach   a sunny beach with palms, the volcano smoking far away
import * as THREE from 'three';
import { toon, M, canvasTex, INK } from './toon3d.js';
import { mulberry32, noise1 } from '../util.js';

// ---- shared bits -------------------------------------------------------------------------------------------
export function skyTex(top = '#3d9bff', mid = '#8fd0ff', low = '#d8f2ff') {
  return canvasTex(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h); });
}
const NOISE = /* glsl */`
  float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
    return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }`;

// Cartoon lava: domain-warped noise in four flat bands (crust, orange, bright, yellow-hot) with ink lines
// at the crust's edge. Values above 1 feed the bloom. uHeat brightens it as the eruption comes.
export function lavaMat(scale = 0.45) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 0 }, uScale: { value: scale } },
    vertexShader: /* glsl */`#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: NOISE + /* glsl */`uniform float uTime, uHeat, uScale; varying vec3 vW;
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p = vW.xz*uScale;
        vec2 q = vec2(fbm(p + vec2(0.0, uTime*0.12)), fbm(p + vec2(5.2, -uTime*0.1)));
        float n = fbm(p + 2.2*q + vec2(uTime*0.05, 0.0));
        float c1 = 0.45 - 0.08*uHeat, c2 = 0.57 - 0.05*uHeat, c3 = 0.69 - 0.04*uHeat;
        vec3 col = vec3(0.26, 0.045, 0.03);
        col = mix(col, vec3(1.55, 0.3, 0.04), step(c1, n));
        col = mix(col, vec3(2.2, 0.75, 0.08), step(c2, n));
        col = mix(col, vec3(2.8, 1.9, 0.55), step(c3, n));
        float w = fwidth(n)*1.4;
        col *= 1.0 - 0.85*(1.0 - smoothstep(0.0, w, abs(n - c1)));
        col *= 1.0 + uHeat*0.35;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// Puffy cartoon cloud: white toon balls with ink, a flat-ish bottom.
export function cloud(rnd, size = 1, color = 0xffffff) {
  const g = new THREE.Group(), m = toon(color);
  const n = 5 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const r = size * (0.55 + rnd() * 0.5) * (1 - Math.abs(i - n / 2) / n * 0.8);
    M(new THREE.IcosahedronGeometry(r, 3), m, { pos: [(i - n / 2) * size * 0.62, r * 0.35 + rnd() * size * 0.25, (rnd() - 0.5) * size * 0.5], parent: g, shadow: false, receive: false });
  }
  return g;
}
export function dot(sz = 64) { return canvasTex(sz, sz, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); }
export function lights(scene, o) {
  const hemi = new THREE.HemisphereLight(o.sky, o.ground, o.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(o.sun, o.sunI); sun.position.set(...o.sunPos); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const s = o.shadow || 4; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 120 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun); scene.add(sun.target);
  return { hemi, sun };
}
export function rockGeo(r, detail, seed, squash = 0.7) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + 0.22 * Math.sin(v.x * 7 + seed) * Math.cos(v.z * 6 - seed) + 0.1 * Math.sin(v.y * 11 + seed * 2); v.multiplyScalar(n); v.y *= squash; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

// ---- crater -------------------------------------------------------------------------------------------------
export function buildCrater() {
  const scene = new THREE.Scene(); scene.background = skyTex('#4fa6ff', '#9fcfff', '#ffcf9a');
  scene.fog = new THREE.Fog(0x7a3020, 34, 140);
  const L = lights(scene, { sky: 0xfff4e8, ground: 0xff8a50, hemi: 1.0, sun: 0xffffff, sunI: 2.4, sunPos: [3, 14, 6], shadow: 3.5 });
  const lava = lavaMat(0.45);
  const lavaMesh = new THREE.Mesh(new THREE.CircleGeometry(60, 96), lava); lavaMesh.rotation.x = -Math.PI / 2; scene.add(lavaMesh);
  // the rock island where Granny sits (top at y = 0.42)
  const basalt = toon(0x5d4644);
  const isle = new THREE.Group(); scene.add(isle);
  const prof = [[1.8, -0.3], [1.68, 0.02], [1.5, 0.22], [1.25, 0.38], [0.9, 0.42], [0.001, 0.42]]; // bottom-up: faces out
  const ig = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  { const p = ig.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), k = 1 + 0.09 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11); if (v.y < 0.41) { v.x *= k; v.z *= k; } p.setXYZ(i, v.x, v.y, v.z); } ig.computeVertexNormals(); }
  M(ig, basalt, { parent: isle });
  const rnd = mulberry32(7);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.2; if (Math.abs(Math.sin(a)) > 0.8) continue; M(rockGeo(0.22 + rnd() * 0.18, 1, i), toon(0x4d3836), { pos: [Math.cos(a) * 1.35, 0.4, Math.sin(a) * 1.35], rot: [0, rnd() * 6, 0], parent: isle }); }
  // the vent: a glowing crack beside the chair
  const vent = new THREE.Group(); vent.position.set(0, 0.425, -0.58); isle.add(vent);
  const ventGlow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, 0.2) })); ventGlow.rotation.x = -Math.PI / 2; vent.add(ventGlow);
  M(new THREE.TorusGeometry(0.32, 0.07, 8, 24), toon(0x3d2c2a), { rot: [Math.PI / 2, 0, 0], parent: vent });
  // islets in the lake
  for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, d = 4 + rnd() * 9; M(rockGeo(0.4 + rnd() * 0.9, 1, i + 9, 0.45), basalt, { pos: [Math.cos(a) * d, 0.05, Math.sin(a) * d], rot: [0, rnd() * 6, 0], parent: scene }); }
  // crater walls (profile listed top-down so the faces look inward), banded by height
  const wp = []; for (let i = 0; i <= 14; i++) { const y = 26 - i * 2; wp.push(new THREE.Vector2(15 + (y / 26) * 9 - 1.2 * Math.sin(i * 1.3), y)); }
  const wg = new THREE.LatheGeometry(wp, 96);
  { const p = wg.attributes.position, v = new THREE.Vector3(), col = []; const c0 = new THREE.Color(0x8a3a24), c1 = new THREE.Color(0xa8583a), c2 = new THREE.Color(0x6a4a44);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x); const k = 1 + 0.06 * Math.sin(a * 7 + v.y * 0.3) + 0.04 * Math.sin(a * 17 - v.y);
      v.x *= k; v.z *= k; p.setXYZ(i, v.x, v.y, v.z); const b = Math.floor((v.y + 2 * Math.sin(a * 3)) / 5) % 3; const c = [c0, c1, c2][(b + 3) % 3]; col.push(c.r, c.g, c.b); }
    wg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); wg.computeVertexNormals(); }
  const walls = new THREE.Mesh(wg, toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); walls.receiveShadow = true; scene.add(walls);
  // lava lights under the island's edges
  const lavaL = [];
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; const l = new THREE.PointLight(0xff6a1a, 5, 6, 1.6); l.position.set(Math.cos(a) * 2.4, 0.25, Math.sin(a) * 2.4); scene.add(l); lavaL.push(l); }
  // bubbles that swell and pop
  const bubM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.8, 0.1) });
  const bubbles = []; for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), bubM); const a = rnd() * Math.PI * 2, d = 2.1 + rnd() * 5; b.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); b.userData = { ph: rnd(), sp: 0.35 + rnd() * 0.4, r: 0.12 + rnd() * 0.2 }; scene.add(b); bubbles.push(b); }
  const big = M(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.5, 0.06) }), { parent: scene, shadow: false }); big.visible = false; // the hero bubble (a3)
  M(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 0.8) }), { pos: [-0.35, 0.72, 0.35], parent: big, ink: 0, shadow: false }); // its highlight
  // embers rising
  const EN = 260, ep = new Float32Array(EN * 3), eSeed = []; for (let i = 0; i < EN; i++) { eSeed.push([rnd() * Math.PI * 2, 1.5 + rnd() * 12, rnd(), 0.3 + rnd() * 0.6]); }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ color: new THREE.Color(3, 1.4, 0.3), size: 0.09, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(embers);
  // falling rocks (pooled)
  const rocks = []; for (let i = 0; i < 6; i++) { const r = M(rockGeo(0.3 + i * 0.05, 1, 30 + i, 0.85), toon(0x463634, { emissive: 0x3a0c00 }), { parent: scene }); r.visible = false; rocks.push(r); }
  // smoke wisps up by the rim
  const smoke = []; for (let i = 0; i < 10; i++) { const s = M(new THREE.IcosahedronGeometry(1.4 + rnd(), 2), toon(0x6a5a5a), { parent: scene, shadow: false, receive: false }); const a = rnd() * Math.PI * 2; s.position.set(Math.cos(a) * 13, 18 + rnd() * 6, Math.sin(a) * 13); s.userData = { a, ph: rnd() }; smoke.push(s); }
  // glowing cracks spreading over the island top (a1), the floating crust slab the yarn lands on (b3)
  const crackTex = canvasTex(1024, 1024, (c, w, h) => { const r2 = mulberry32(5); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 14; i++) { let x = w / 2 + (r2() - 0.5) * 200, y = h / 2 + (r2() - 0.5) * 200, a = r2() * Math.PI * 2; c.lineWidth = 9 + r2() * 8; c.beginPath(); c.moveTo(x, y);
      for (let j = 0; j < 9; j++) { a += (r2() - 0.5) * 1.1; x += Math.cos(a) * 50; y += Math.sin(a) * 50; c.lineTo(x, y); } c.stroke(); } });
  const cracks = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ map: crackTex, color: new THREE.Color(3, 1.2, 0.2), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  cracks.rotation.x = -Math.PI / 2; cracks.position.y = 0.423; isle.add(cracks);
  const slab = M(rockGeo(0.34, 1, 77, 0.28), toon(0x3d2c2a), { pos: [0.45, 0.03, 2.1], parent: scene });
  // lava splash blobs (4 pooled bursts)
  const blobs = []; for (let g = 0; g < 4; g++) { const arr = []; for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), bubM); b.visible = false; scene.add(b); arr.push({ b, a: rnd() * 6.283, v: 0.6 + rnd() * 1.2, u: 1.8 + rnd() * 2.4, s: 0.04 + rnd() * 0.05 }); } blobs.push(arr); }
  const W = { scene, lava, isle, vent, ventGlow, lavaL, bubbles, big, rocks, embers, smoke, cracks, slab, sun: L.sun, hemi: L.hemi };
  W.burst = (g, pos, k, size = 1) => { for (const o of blobs[g]) { const y = o.u * size * k - 4.9 * k * k; const vis = k > 0 && y > -0.1; o.b.visible = vis; if (!vis) continue;
    o.b.position.set(pos[0] + Math.cos(o.a) * o.v * size * k, pos[1] + y, pos[2] + Math.sin(o.a) * o.v * size * k); o.b.scale.setScalar(o.s * size); } };
  const vpuff = []; for (let i = 0; i < 7; i++) { const p = M(new THREE.IcosahedronGeometry(0.12, 2), toon(0xb8a8a4), { parent: vent, shadow: false, receive: false }); p.visible = false; vpuff.push(p); }
  W.ventSmoke = (t, amt) => vpuff.forEach((p, i) => { const k = (t * 0.9 + i / vpuff.length) % 1; p.visible = amt > 0;
    const a = i * 2.4; p.position.set(Math.cos(a) * (0.2 + k * 0.5), 0.05 + k * 1.6, Math.sin(a) * (0.2 + k * 0.4)); p.scale.setScalar(amt * (0.6 + k * 2.2) * Math.sin(Math.PI * Math.min(k * 1.2, 1)) + 1e-3); });
  W.reset = () => { vpuff.forEach((p) => (p.visible = false)); blobs.flat().forEach((o) => (o.b.visible = false)); rocks.forEach((r) => (r.visible = false)); big.visible = false; cracks.material.opacity = 0; };
  W.tick = (t, heat = 0) => {
    lava.uniforms.uTime.value = t; lava.uniforms.uHeat.value = heat;
    lavaL.forEach((l, i) => { l.intensity = (5 + heat * 6) * (0.85 + 0.15 * Math.sin(t * 3 + i * 2)); });
    ventGlow.material.color.setRGB(3 + heat * 2, 1.3 + heat, 0.2);
    for (const b of bubbles) { const u = b.userData, k = (t * u.sp + u.ph) % 1; const s = u.r * Math.min(k * 1.4, 1) * (k > 0.92 ? 0 : 1); b.scale.set(s, s * 0.8, s); b.visible = s > 0.001; }
    for (let i = 0; i < EN; i++) { const [a, d, ph, sp] = eSeed[i]; const k = (t * sp * 0.25 + ph) % 1; ep[i * 3] = Math.cos(a + k) * d; ep[i * 3 + 1] = k * 14; ep[i * 3 + 2] = Math.sin(a + k) * d; }
    eg.attributes.position.needsUpdate = true;
    smoke.forEach((s) => { const u = s.userData; s.position.y = 18 + ((t * 0.4 + u.ph * 8) % 8); s.scale.setScalar(1 + 0.3 * Math.sin(t + u.a)); });
  };
  W.tick(0);
  return W;
}

// ---- outside: the island volcano in the sea ---------------------------------------------------------------
export function buildOutside() {
  const scene = new THREE.Scene(); scene.background = skyTex();
  scene.fog = new THREE.Fog(0xbfe6ff, 300, 1400);
  const L = lights(scene, { sky: 0xdff1ff, ground: 0x5aa04a, hemi: 1.2, sun: 0xfff6e0, sunI: 2.6, sunPos: [60, 120, 90], shadow: 90 });
  L.sun.shadow.camera.far = 400; L.sun.shadow.camera.updateProjectionMatrix();
  const seaTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#2aa3ea'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const x = (i * 71) % w, y = (i * 113) % h; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 8, x + 22, y); c.stroke(); } }, { repeat: [90, 90] });
  const sea = new THREE.Mesh(new THREE.CircleGeometry(2500, 64), toon(0xffffff, { map: seaTex })); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  // sand ring and the cone
  M(new THREE.CylinderGeometry(88, 96, 2, 64), toon(0xf4d58a), { pos: [0, 0, 0], parent: scene, ink: 0 });
  const vp = [[86, 0], [82, 1.5], [60, 9], [40, 20], [24, 34], [15.5, 44.5], [13, 44], [9, 38.5], [0.001, 40]]; // from the foot up: faces out
  const vg = new THREE.LatheGeometry(vp.map(([r, y]) => new THREE.Vector2(r, y)), 96, 0, Math.PI * 2);
  { const p = vg.attributes.position, v = new THREE.Vector3(), col = []; const green = new THREE.Color(0x58c050), brown = new THREE.Color(0x9a6a44), grey = new THREE.Color(0x7c6e6a), dark = new THREE.Color(0x4a3a3a);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); const k = 1 + 0.05 * Math.sin(a * 9) * (r > 16 ? 1 : 0); v.x *= k; v.z *= k; p.setXYZ(i, v.x, v.y, v.z);
      const h = v.y + 3 * Math.sin(a * 5); const c = r < 14 ? dark : h < 10 ? green : h < 22 ? brown : grey; col.push(c.r, c.g, c.b); }
    vg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); vg.computeVertexNormals(); }
  const cone = M(vg, toon(0xffffff, { vertexColors: true }), { parent: scene });
  const craterLava = new THREE.Mesh(new THREE.CircleGeometry(10, 48), lavaMat(0.6)); craterLava.rotation.x = -Math.PI / 2; craterLava.position.y = 39.6; scene.add(craterLava);
  const rnd = mulberry32(21);
  // palms around the foot
  for (let i = 0; i < 16; i++) { const a = rnd() * Math.PI * 2, d = 84 + rnd() * 6; const p = palm(rnd, 5 + rnd() * 2); p.position.set(Math.cos(a) * d, 0.8, Math.sin(a) * d); p.rotation.y = rnd() * 6; scene.add(p); }
  const clouds = []; for (let i = 0; i < 9; i++) { const c = cloud(rnd, 9 + rnd() * 6); const a = rnd() * Math.PI * 2, d = 160 + rnd() * 300; c.position.set(Math.cos(a) * d, 70 + rnd() * 70, Math.sin(a) * d); scene.add(c); clouds.push(c); }
  // the eruption: ash puffs, lava bombs, a shock ring
  const ash = [], ashM = toon(0x5b5254), ashM2 = toon(0x8a7f80);
  for (let i = 0; i < 26; i++) { const s = M(new THREE.IcosahedronGeometry(1, 2), i % 3 ? ashM : ashM2, { parent: scene, shadow: false, receive: false }); s.visible = false; s.userData = { a: rnd() * Math.PI * 2, r: rnd(), d: rnd(), ph: rnd() }; ash.push(s); }
  const bombM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.2, 0.15) });
  const bombs = []; for (let i = 0; i < 18; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rnd() * 1.2, 1), bombM); b.visible = false; b.userData = { a: rnd() * Math.PI * 2, v: 30 + rnd() * 25, u: 0.2 + rnd() * 0.5, ph: rnd() * 0.3 }; scene.add(b); bombs.push(b); }
  const fountain = new THREE.Mesh(new THREE.ConeGeometry(8, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.3, 0.2), side: THREE.DoubleSide })); fountain.visible = false; scene.add(fountain);
  const W = { scene, cone, craterLava, ash, bombs, fountain, clouds, sun: L.sun };
  W.tick = (t, erupt = -1) => { // erupt: seconds since the blast (< 0: calm)
    craterLava.material.uniforms.uTime.value = t; craterLava.material.uniforms.uHeat.value = erupt >= 0 ? 1 : 0.3;
    const on = erupt >= 0;
    ash.forEach((s, i) => { const u = s.userData; s.visible = on; if (!on) return; const k = erupt * (0.9 + u.d * 0.5) - u.ph * 0.4; if (k < 0) { s.visible = false; return; }
      const q = 1 - Math.exp(-k * 1.6), h = 44 + q * 75 * (0.6 + u.r * 0.7), spread = q * (6 + u.d * 16);
      s.position.set(Math.cos(u.a) * spread, h, Math.sin(u.a) * spread); s.scale.setScalar(5 + q * (12 + u.r * 12)); });
    bombs.forEach((b) => { const u = b.userData, k = erupt - u.ph; b.visible = on && k > 0 && k < 4; if (!b.visible) return;
      b.position.set(Math.cos(u.a) * u.v * u.u * k, 44 + u.v * k - 9.8 * k * k, Math.sin(u.a) * u.v * u.u * k); b.rotation.set(k * 3, k * 2, 0); });
    fountain.visible = on && erupt < 3.5; if (fountain.visible) { const s = Math.min(erupt * 3, 1); fountain.scale.set(s * (1 - erupt / 6), s, s * (1 - erupt / 6)); fountain.position.y = 44 + 15 * s; fountain.rotation.x = Math.PI; }
  };
  W.tick(0);
  return W;
}
export function palm(rnd, h = 5) {
  const g = new THREE.Group(), trunk = toon(0x9a6a3a), leaf = toon(0x3fae4a, { side: THREE.DoubleSide }), n = 6;
  let p = new THREE.Vector3(), lean = 0.12 + rnd() * 0.15;
  for (let i = 0; i < n; i++) { const q = p.clone().add(new THREE.Vector3(Math.sin(lean * i) * h / n * 0.5, h / n, 0));
    const s = M(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.18 - i * 0.012, h / n * 1.05, 8), trunk, { parent: g, ink: 0.7 });
    s.position.copy(p).add(q).multiplyScalar(0.5); s.lookAt(q.clone().add(q.clone().sub(p))); s.rotateX(Math.PI / 2); p = q; }
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const lf = M(leafGeo(h * 0.42), leaf, { parent: g, ink: 0.7 }); lf.position.copy(p); lf.rotation.set(0, a, 0); }
  M(new THREE.SphereGeometry(0.22, 10, 8), toon(0x6a4a2a), { pos: [p.x, p.y - 0.15, p.z], parent: g, ink: 0.7 });
  return g;
}
function leafGeo(len) { // a drooping leaf along +x
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(len * 0.5, len * 0.22, len, 0); s.quadraticCurveTo(len * 0.5, -len * 0.22, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, -0.5 * (x / len) ** 2 * len * 0.6 + 0.15 * x / len * len * 0.3); }
  g.computeVertexNormals();
  return g;
}

// ---- sky ----------------------------------------------------------------------------------------------------
export function buildSky() {
  const scene = new THREE.Scene(); scene.background = skyTex('#2f8cff', '#7cc6ff', '#cdefff');
  scene.fog = new THREE.Fog(0xcdefff, 120, 900);
  const L = lights(scene, { sky: 0xeaf6ff, ground: 0x8ab8d8, hemi: 1.3, sun: 0xfff6e0, sunI: 2.4, sunPos: [6, 10, 8], shadow: 3 });
  const rnd = mulberry32(33);
  const clouds = []; for (let i = 0; i < 30; i++) { const c = cloud(rnd, 2 + rnd() * 4); const a = rnd() * Math.PI * 2, d = 11 + rnd() * 60; c.position.set(Math.cos(a) * d, -45 + rnd() * 70, Math.sin(a) * d - (Math.sin(a) < 0 ? 15 : 0)); scene.add(c); clouds.push(c); }
  const sea = new THREE.Mesh(new THREE.CircleGeometry(4000, 48), toon(0x2aa3ea)); sea.rotation.x = -Math.PI / 2; sea.position.y = -900; scene.add(sea);
  const gull = seagull(); scene.add(gull.group);
  const W = { scene, clouds, gull, sun: L.sun };
  W.tick = (t) => { gull.flap(t); };
  return W;
}
export function seagull() {
  const g = new THREE.Group(), w = toon(0xffffff), grey = toon(0xd0d6e0), y = toon(0xffb21a);
  M(new THREE.SphereGeometry(0.16, 16, 12), w, { scale: [0.8, 0.8, 1.6], parent: g });
  M(new THREE.SphereGeometry(0.11, 14, 10), w, { pos: [0, 0.08, 0.24], parent: g });
  M(new THREE.ConeGeometry(0.035, 0.12, 8), y, { pos: [0, 0.07, 0.37], rot: [Math.PI / 2, 0, 0], parent: g, ink: 0.5 });
  for (const s of [-1, 1]) M(new THREE.SphereGeometry(0.018, 8, 6), toon(0x111111), { pos: [s * 0.06, 0.12, 0.31], parent: g, ink: 0 });
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.1, 0.05, 0); g.add(p); M(new THREE.BoxGeometry(0.36, 0.02, 0.13), grey, { pos: [s * 0.18, 0, 0], parent: p, ink: 0.5 }); return p; });
  return { group: g, flap: (t) => { const a = Math.sin(t * 9) * 0.45; wings[0].rotation.z = -a; wings[1].rotation.z = a; } };
}

// ---- beach --------------------------------------------------------------------------------------------------
export function buildBeach() {
  const scene = new THREE.Scene(); scene.background = skyTex('#2f8cff', '#86ccff', '#dff4ff');
  scene.fog = new THREE.Fog(0xdff4ff, 80, 700);
  const L = lights(scene, { sky: 0xeaf6ff, ground: 0xe8c880, hemi: 1.15, sun: 0xfff2d8, sunI: 2.7, sunPos: [5, 9, 7], shadow: 4 });
  const sandTex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f6d88c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(200,150,80,0.35)';
    for (let i = 0; i < 70; i++) { c.beginPath(); c.arc((i * 97) % w, (i * 53) % h, 2 + (i % 3), 0, 7); c.fill(); } }, { repeat: [40, 40] });
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), toon(0xffffff, { map: sandTex })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; scene.add(sand);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), toon(0x2aa3ea)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -760); scene.add(sea);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1.2), toon(0xffffff)); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.05, -10); scene.add(foam);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3), toon(0xd9b46a)); wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.02, -8.6); scene.add(wet);
  const rnd = mulberry32(55);
  for (const [x, z, h] of [[-3.2, -3, 5.2], [3.6, -5, 6], [-7, -6, 5.6], [8, -2, 5], [-11, 1, 6.2]]) { const p = palm(rnd, h); p.position.set(x, 0, z); p.rotation.y = rnd() * 6; scene.add(p); }
  // the volcano far away, still smoking
  const far = M(new THREE.ConeGeometry(70, 60, 40, 1, true), toon(0x6f8a7a), { pos: [-60, 29, -420], parent: scene, shadow: false });
  void far;
  const puffs = []; for (let i = 0; i < 8; i++) { const s = M(new THREE.IcosahedronGeometry(8 + i * 2, 2), toon(0x8a8486), { parent: scene, shadow: false, receive: false }); s.position.set(-60 + i * 6, 64 + i * 12, -420 - i * 3); puffs.push(s); }
  for (let i = 0; i < 5; i++) { const c = cloud(rnd, 8 + rnd() * 6); c.position.set(-150 + i * 80, 60 + rnd() * 40, -380 - rnd() * 100); scene.add(c); }
  // sand splash (pooled blobs) and a little crater ring
  const sandM = toon(0xf0cc7a), splash = [];
  for (let i = 0; i < 26; i++) { const b = M(new THREE.IcosahedronGeometry(0.06 + rnd() * 0.06, 1), sandM, { parent: scene, ink: 0.6, shadow: false }); b.visible = false; b.userData = { a: rnd() * Math.PI * 2, v: 1.5 + rnd() * 2.5, u: 2 + rnd() * 3 }; splash.push(b); }
  const ring = M(new THREE.TorusGeometry(0.9, 0.12, 8, 32), sandM, { rot: [Math.PI / 2, 0, 0], parent: scene, ink: 0.7 }); ring.scale.set(1, 1, 0.5); ring.visible = false;
  const W = { scene, splash, ring, puffs, sun: L.sun };
  W.tick = (t, land = -1, at = [0, 0, 0]) => {
    puffs.forEach((p, i) => { p.position.y = 64 + i * 12 + Math.sin(t * 0.5 + i) * 2; });
    splash.forEach((b) => { const u = b.userData, k = land; b.visible = k > 0 && k < 1.3; if (!b.visible) return;
      const y = u.u * k - 4.9 * k * k; b.position.set(at[0] + Math.cos(u.a) * u.v * k, Math.max(at[1] + y, 0.05), at[2] + Math.sin(u.a) * u.v * k); });
    ring.visible = land > 0; ring.position.set(at[0], 0.04, at[2]); const s = Math.min(Math.max(land, 0) * 3, 1); ring.scale.set(s, s, s * 0.5);
  };
  W.tick(0);
  return W;
}

// ---- speed lines (anime focus lines) on a card right in front of the camera ----------------------------------
export function speedLines() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uAsp: { value: 1080 / 1920 }, uDir: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: /* glsl */`uniform float uTime, uAmt, uAsp, uDir; varying vec2 vUv;
      float h(float x){ return fract(sin(x*127.1)*43758.5453); }
      void main(){
        vec2 p = (vUv - 0.5)*vec2(uAsp, 1.0)*2.0;
        float a; float r; float line;
        if (uDir < 0.5) { a = atan(p.y, p.x); r = length(p); float N = 90.0; float i = floor((a/6.2832 + 0.5)*N);
          float f = fract((a/6.2832 + 0.5)*N); float on = step(0.55, h(i + floor(uTime*14.0)*7.0)); float w = 0.10 + 0.2*h(i*3.1);
          line = on*smoothstep(w, 0.0, abs(f-0.5))*smoothstep(0.55, 1.05, r); }
        else { float N = 70.0; float i = floor(vUv.x*N); float f = fract(vUv.x*N); float on = step(0.6, h(i + floor(uTime*16.0)*5.0));
          float y = fract(vUv.y + uTime*3.0 + h(i)*4.0); line = on*smoothstep(0.12, 0.0, abs(f-0.5))*smoothstep(0.0, 0.2, y)*smoothstep(0.75, 0.45, y)*smoothstep(0.0, 0.25, abs(vUv.x-0.5)); }
        gl_FragColor = vec4(vec3(1.0), line*uAmt*0.85);
      }`,
    transparent: true, depthTest: false, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.renderOrder = 999; m.frustumCulled = false;
  return {
    mesh: m,
    place(scene, camera, t, amt, dir = 0) { // dir 0: radial focus lines, 1: vertical rush lines (falling)
      if (m.parent !== scene) scene.add(m);
      m.visible = amt > 0.001; mat.uniforms.uTime.value = t; mat.uniforms.uAmt.value = amt; mat.uniforms.uDir.value = dir; mat.uniforms.uAsp.value = camera.aspect;
      const d = Math.max(camera.near * 2, 0.06), hh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d;
      m.position.copy(camera.position); m.quaternion.copy(camera.quaternion); m.translateZ(-d); m.scale.set(hh * camera.aspect, hh, 1);
    },
  };
}
export { INK, noise1 };
