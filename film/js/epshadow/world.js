// The town and the old bridge: cel-shaded storybook sets whose light tells the time (dawn, day, late, sunset, dusk).
// Everything still is merged by material (merge()), so a whole street is a few draw calls. The sun's shadow map is fitted
// to each shot (S.sun(dir, centre, radius)): the shadows are the main character, so they must be crisp.
import * as THREE from 'three';
import { toon, M, canvasTex, lathe, inkMat } from './../epgranny/toon3d.js';
import { mulberry32, lerp } from '../util.js';
import { windy, blow, NIGHT } from './look.js';
const V = (...a) => new THREE.Vector3(...a);
const cache = new Map();
export const mt = (c, o) => { const k = c + JSON.stringify(o || {}); if (!cache.has(k)) cache.set(k, toon(c, o)); return cache.get(k); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---- merge every still mesh of a group by material ----------------------------------------------------------
export function merge(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), B = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return; const m4 = inv.clone().multiply(o.matrixWorld), geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(m4);
    if (m4.determinant() < 0) { for (const a of Object.values(geo.attributes)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const t = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = t; } }
    const k = o.material.uuid + o.castShadow + o.receiveShadow; if (!B.has(k)) B.set(k, { mat: o.material, cs: o.castShadow, rs: o.receiveShadow, L: [] }); B.get(k).L.push(geo);
  });
  const out = new THREE.Group();
  for (const { mat, cs, rs, L } of B.values()) {
    const n = L.reduce((a, q) => a + q.attributes.position.count, 0), G = new THREE.BufferGeometry();
    for (const [nm, sz] of [['position', 3], ['normal', 3], ['uv', 2]]) { const A = new Float32Array(n * sz); let o = 0; for (const q of L) { const a = q.attributes[nm]; if (a) A.set(a.array.subarray(0, a.count * sz), o); o += q.attributes.position.count * sz; } G.setAttribute(nm, new THREE.BufferAttribute(A, sz)); }
    const m = new THREE.Mesh(G, mat); m.castShadow = cs; m.receiveShadow = rs; m.frustumCulled = false; if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; out.add(m);
  }
  return out;
}

// ---- sky and light -------------------------------------------------------------------------------------------
export const MOODS = {
  dawn: { night: 0, top: 0x4f86dc, mid: 0xffb9a6, hor: 0xffe3a6, sun: 0xffdca0, sunI: 2.7, hs: 0x8f98ea, hg: 0x8a6a98, hI: 1.75, fog: 0xffd0b0, cloud: 0xffe9d8, cloud2: 0xf3a9b4, disc: 0xfff6d8 },
  day: { night: 0, top: 0x2f8fee, mid: 0x86cdfb, hor: 0xdff4ff, sun: 0xfff2d6, sunI: 2.75, hs: 0xa9b8ff, hg: 0x8a86b8, hI: 1.8, fog: 0xcdeaff, cloud: 0xffffff, cloud2: 0xc4dcf8, disc: 0xffffff },
  late: { night: 0, top: 0x4a8fdf, mid: 0xffd6a0, hor: 0xffebb0, sun: 0xffd48c, sunI: 2.9, hs: 0x9a94e6, hg: 0x8a6690, hI: 1.65, fog: 0xffdcae, cloud: 0xfff0d6, cloud2: 0xf2b28e, disc: 0xfff4cc },
  sunset: { night: 0.75, top: 0x47409e, mid: 0xff7e62, hor: 0xffc65c, sun: 0xffa552, sunI: 3.0, hs: 0x8674d8, hg: 0x7a4684, hI: 1.6, fog: 0xff9a66, cloud: 0xffc080, cloud2: 0xc8508a, disc: 0xfff0b0 },
  dusk: { night: 1.15, top: 0x15163f, mid: 0x5b3a86, hor: 0xe0607a, sun: 0xff8a50, sunI: 0.0, hs: 0x6466c4, hg: 0x3a2a66, hI: 1.25, fog: 0x6a3f80, cloud: 0x8a4a90, cloud2: 0x44307a, disc: 0xffb070 },
};
MOODS.night = { night: 1.2, top: 0x0b1233, mid: 0x1d2a63, hor: 0x3d4f96, sun: 0x9fb8ff, sunI: 1.15, hs: 0x5a70c8, hg: 0x2a2a5a, hI: 1.25, fog: 0x2a3a78, cloud: 0x33437e, cloud2: 0x1c2754, disc: 0xf2f4ff };
MOODS.snow = { night: 0.1, top: 0x8fa9cc, mid: 0xc3d4ea, hor: 0xe9f0fa, sun: 0xfff4e6, sunI: 1.7, hs: 0xc4d2f4, hg: 0x9aa2c8, hI: 2.0, fog: 0xdbe6f4, cloud: 0xf4f8ff, cloud2: 0xc6d3e8, disc: 0xffffff };
let SNOW = false; export const setSnow = (v) => { SNOW = !!v; }; const white = (c, k = 0.86) => (SNOW ? '#' + new THREE.Color(c).lerp(new THREE.Color(0xf3f7ff), k).getHexString() : c); // a snowy town (buildTown({ snow: true }))
export function makeLight(scene) {
  const sun = new THREE.DirectionalLight(0xffffff, 2.6), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.6); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 1.6;
  const U = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uDisc: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSun: { value: V(0, 0.3, 1) }, uT: { value: 0 }, uR: { value: 0.055 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: /* glsl */`#include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vD; uniform vec3 uTop,uMid,uHor,uC1,uC2,uDisc,uSunC,uSun; uniform float uT,uR;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fb(vec2 p){ return n(p)*.5+n(p*2.1+3.1)*.28+n(p*4.3+7.7)*.15+n(p*9.1)*.07; }
      void main(){
        #include <logdepthbuf_fragment>
        vec3 d=normalize(vD); float e=d.y;
        vec3 c=mix(uHor,uMid,smoothstep(0.0,0.20,e)); c=mix(c,uTop,smoothstep(0.12,0.62,e));
        float a=acos(clamp(dot(d,normalize(uSun)),-1.,1.));
        c+=uSunC*(0.55*exp(-a*5.5)+0.28*exp(-a*1.8))*0.75;
        vec2 q=vec2(d.x*1.0,d.z*1.0)/(0.16+max(e,0.))*1.15*(1.+1.9*max(e,0.))+vec2(uT*0.01,3.7);
        float k=fb(q), t=0.57+0.15*smoothstep(0.28,0.62,e), band=smoothstep(0.03,0.1,e)*smoothstep(0.74,0.52,e);
        float w=clamp(fwidth(k)*1.4,0.0015,0.018), m=smoothstep(t,t+w,k)*band; float lit=smoothstep(t+0.03,t+0.03+w,fb(q-normalize(d.xz+1e-4)*0.13));
        c=mix(c,mix(uC1,uC2,lit*.75),m*0.92);
        float disc=1.-smoothstep(uR*0.97,uR*1.03,a); c=mix(c,uDisc*1.5,disc*(1.-m*.6));
        gl_FragColor=vec4(c,1.); }` }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); scene.fog = new THREE.Fog(0xffffff, 60, 260);
  const L = { sun, hemi, dome, U };
  L.mood = (a, b, k = 0) => { // one mood, or a blend of two
    const A = MOODS[a], Bm = MOODS[b || a], mx = (n) => new THREE.Color(A[n]).lerp(new THREE.Color(Bm[n]), k), f = (n) => lerp(A[n], Bm[n], k);
    U.uTop.value.copy(mx('top')); U.uMid.value.copy(mx('mid')); U.uHor.value.copy(mx('hor')); U.uC1.value.copy(mx('cloud')); U.uC2.value.copy(mx('cloud2')); U.uDisc.value.copy(mx('disc')); U.uSunC.value.copy(mx('sun'));
    sun.color.copy(mx('sun')); sun.intensity = f('sunI'); hemi.color.copy(mx('hs')); hemi.groundColor.copy(mx('hg')); hemi.intensity = f('hI'); scene.fog.color.copy(mx('fog')); NIGHT.v = f('night'); for (const q of NIGHT.lit) q(NIGHT.v);
  };
  // az: where the sun stands (0 = +z, PI/2 = +x), el: height in degrees; the shadow map covers `r` metres round c
  L.sunAt = (az, el, c = V(), r = 7, discEl) => {
    const e = THREE.MathUtils.degToRad(el), d = V(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e));
    const de = THREE.MathUtils.degToRad(discEl ?? el); U.uSun.value.set(Math.sin(az) * Math.cos(de), Math.sin(de), Math.cos(az) * Math.cos(de));
    sun.target.position.copy(c); sun.position.copy(c).addScaledVector(d, 60); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    const s = sun.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = 1; s.far = 130; s.updateProjectionMatrix(); return d;
  };
  return L;
}

// ---- textures -------------------------------------------------------------------------------------------------
const cobble = () => canvasTex(1024, 1024, (c, w, h) => {
  const r = mulberry32(5); c.fillStyle = '#8d86a6'; c.fillRect(0, 0, w, h); const n = 12, s = w / n;
  for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const x = i * s + (j % 2) * s / 2, y = j * s, k = r(); c.fillStyle = `hsl(${262 + k * 26},${12 + k * 8}%,${70 + (r() - 0.5) * 9}%)`; c.beginPath(); c.roundRect(x + 5, y + 5, s - 10, s - 10, 22); c.fill(); c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.roundRect(x + 13, y + 11, s - 34, 12, 6); c.fill(); }
}, { repeat: [3.5, 70] });
const slabs = () => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f0dfc8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,60,80,0.45)'; c.lineWidth = 7; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(14, 14, w / 2 - 28, 14); c.fillRect(w / 2 + 14, 14, w / 2 - 28, 14); }, { repeat: [1, 58] });
export const grassTex = (rx, ry, base = '#6cc04a', dk = '#55a63c', lt = '#8bd75f') => canvasTex(512, 512, (c, w, h) => { const r = mulberry32(9); c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, s = 9 + r() * 12; c.strokeStyle = i % 3 ? dk : lt; c.lineWidth = 4; c.lineCap = 'round'; for (const q of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + q * 5, y); c.lineTo(x + q * 10, y - s); c.stroke(); } } }, { repeat: [rx, ry] });
const siding = (col, brick) => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,15,50,0.22)'; c.lineWidth = 4;
  const n = brick ? 14 : 11; for (let j = 0; j <= n; j++) { const y = j * h / n; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); if (brick) for (let i = 0; i < 7; i++) { const x = (i + (j % 2) / 2) * w / 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h / n); c.stroke(); } }
});
const shingle = (col) => canvasTex(512, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(30,8,40,0.38)'; c.lineWidth = 5; const n = 9, m = 9; for (let j = 0; j <= n; j++) for (let i = -1; i <= m; i++) { const x = (i + (j % 2) / 2) * w / m, y = j * h / n; c.beginPath(); c.arc(x + w / m / 2, y, w / m / 2, 0, Math.PI); c.stroke(); } });
function facade(o) { // a drawn house front: siding, windows with shutters and glints, a door (or none)
  return canvasTex(1024, 1024, (c, w, h) => {
    c.fillStyle = o.col; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(40,15,50,0.2)'; c.lineWidth = 4; const n = 20;
    for (let j = 0; j <= n; j++) { const y = j * h / n; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); if (o.brick) for (let i = 0; i < 12; i++) { const x = (i + (j % 2) / 2) * w / 12; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h / n); c.stroke(); } }
    const win = (x, y, ww, hh) => {
      c.lineJoin = 'round'; c.strokeStyle = '#2b1426'; c.lineWidth = 8;
      for (const s of [-1, 1]) { c.fillStyle = o.shut; c.beginPath(); c.rect(x + (s < 0 ? -ww * 0.5 : ww), y, ww * 0.5, hh); c.fill(); c.stroke(); c.lineWidth = 3; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(x + (s < 0 ? -ww * 0.42 : ww * 1.08), y + hh * i / 7); c.lineTo(x + (s < 0 ? -ww * 0.08 : ww * 1.42), y + hh * i / 7); c.stroke(); } c.lineWidth = 8; }
      c.fillStyle = '#fffaf0'; c.beginPath(); c.rect(x - 10, y - 10, ww + 20, hh + 20); c.fill(); c.stroke();
      const g = c.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#7fb6e8'); g.addColorStop(1, '#d9f1ff'); c.fillStyle = g; c.fillRect(x + 6, y + 6, ww - 12, hh - 12);
      c.save(); c.beginPath(); c.rect(x + 6, y + 6, ww - 12, hh - 12); c.clip(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(x + ww * 0.2, y + hh); c.lineTo(x + ww * 0.62, y); c.lineTo(x + ww * 0.82, y); c.lineTo(x + ww * 0.4, y + hh); c.fill(); c.fillStyle = 'rgba(255,240,220,0.9)'; for (const s of [0, 1]) { c.beginPath(); c.moveTo(x + s * ww, y); c.quadraticCurveTo(x + s * ww + (s ? -1 : 1) * ww * 0.36, y + hh * 0.3, x + s * ww, y + hh * 0.75); c.fill(); } c.restore();
      c.fillStyle = '#fffaf0'; c.fillRect(x + ww / 2 - 5, y, 10, hh); c.fillRect(x, y + hh * 0.45, ww, 10);
      c.fillStyle = '#9a5a3a'; c.beginPath(); c.rect(x - 14, y + hh + 6, ww + 28, 24); c.fill(); c.lineWidth = 6; c.stroke(); for (let i = 0; i < 7; i++) { c.fillStyle = ['#ff5d8f', '#ffd23a', '#ffffff', '#ff7a4a'][(i + (o.seed || 0)) % 4]; c.beginPath(); c.arc(x + (i + 0.5) * ww / 7, y + hh + 2 - (i % 2) * 7, 12, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); }
    };
    const fl = o.floors || 2, cols = o.cols || 3, cw = w / cols, fh = h / fl;
    for (let f = 0; f < fl; f++) for (let i = 0; i < cols; i++) { if (f === fl - 1 && (o.shop || i === Math.floor(cols / 2))) continue; win(cw * (i + 0.5) - cw * 0.2, f * fh + fh * 0.2, cw * 0.4, fh * 0.52); }
  });
}
const paneRects = (o) => { const L = [], fl = o.floors || 2, cols = o.cols || 3; for (let f = 0; f < fl; f++) for (let i = 0; i < cols; i++) if (!(f === fl - 1 && (o.shop || i === Math.floor(cols / 2)))) L.push([(i + 0.3) / cols, (f + 0.2) / fl, 0.4 / cols, 0.52 / fl, f * cols + i]); return L; }; // x, y (from the top), w, h as shares of the front
const glow = (o) => canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (const [x, y, ww, hh, i] of paneRects(o)) { if ((i * 7 + (o.seed || 0) * 3) % 5 === 1) continue; const g = c.createLinearGradient(0, y * h, 0, (y + hh) * h); g.addColorStop(0, '#ffb43c'); g.addColorStop(1, '#ff8a28'); c.fillStyle = g; c.fillRect(x * w, y * h, ww * w, hh * h); } if (o.shop) { c.fillStyle = '#ffb050'; c.fillRect(0.06 * w, 0.62 * h, 0.52 * w, 0.24 * h); } });
function relief(g, o, w, h) { // the front in depth: shutters with slats, a sill with flowers, a lintel, the cross of the window
  const cream = mt(0xfffaf0), sh = mt(o.shut), dk = mt('#' + new THREE.Color(o.shut).multiplyScalar(0.72).getHexString()), C = [0xff5d8f, 0xffd23a, 0xffffff, 0xff7a4a], leaf = windy(0x4fae3f, 0.02, '1.0');
  for (const [x0, y0, ww0, hh0, i] of paneRects(o)) {
    const ww = ww0 * w, hh = hh0 * h, x = -w / 2 + x0 * w + ww / 2, y = h - y0 * h - hh / 2;
    for (const s of [-1, 1]) { M(box(ww * 0.5, hh + 0.06, 0.06), sh, { parent: g, pos: [x + s * ww * 0.77, y, 0.075], ink: 0.8 }); for (let q = 0; q < 5; q++) M(box(ww * 0.38, 0.05, 0.02), dk, { parent: g, pos: [x + s * ww * 0.77, y + hh * (q - 2) * 0.18, 0.113], ink: 0, shadow: false }); }
    M(box(ww + 0.16, 0.1, 0.16), cream, { parent: g, pos: [x, y + hh / 2 + 0.07, 0.11], ink: 0.8 }); M(box(0.05, hh, 0.04), cream, { parent: g, pos: [x, y, 0.055], ink: 0 }); M(box(ww, 0.05, 0.034), cream, { parent: g, pos: [x, y + hh * 0.05, 0.053], ink: 0 });
    M(box(ww + 0.26, 0.2, 0.26), mt(0x9a5a3a), { parent: g, pos: [x, y - hh / 2 - 0.12, 0.17], ink: 0.8 });
    for (let q = 0; q < 6; q++) { const fx = x + (q - 2.5) * (ww + 0.1) / 6; blow(M(new THREE.IcosahedronGeometry(0.1, 1), leaf, { parent: g, pos: [fx, y - hh / 2 + 0.02, 0.19], ink: 0.6 })); M(new THREE.IcosahedronGeometry(0.066, 1), mt(C[(q + i + (o.seed || 0)) % 4]), { parent: g, pos: [fx + (q % 2 ? 0.02 : -0.02), y - hh / 2 + 0.1 + (q % 2) * 0.045, 0.25], ink: 0.6 }); }
  }
}
function gable(w, d, h, over = 0.45) { // a roof prism, ridge along x
  const s = new THREE.Shape(); s.moveTo(-d / 2 - over, -0.1); s.lineTo(d / 2 + over, -0.1); s.lineTo(d / 2 + over, 0.12); s.lineTo(0, h); s.lineTo(-d / 2 - over, 0.12); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + over * 2, bevelEnabled: false }); g.translate(0, 0, -(w / 2 + over)); g.rotateY(Math.PI / 2); return g;
}
export function house(o) { // front faces +z
  const g = new THREE.Group(), { w = 7, d = 6, h = 5.6 } = o, wall = toon(0xffffff, { map: siding(o.col, o.brick) }), rf = o.roofMat || toon(0xffffff, { map: shingle(white(o.roof || '#c8503c')) });
  M(box(w, h, d), wall, { parent: g, pos: [0, h / 2, -d / 2] });
  const fm = toon(0xffffff, { map: facade(o), emissive: 0xffffff, emissiveMap: glow(o), emissiveIntensity: 0 }); NIGHT.lit.push((v) => { fm.emissiveIntensity = v * 0.95; }); M(new THREE.PlaneGeometry(w, h), fm, { parent: g, pos: [0, h / 2, 0.03], ink: 0, shadow: false }); relief(g, o, w, h);
  if (o.flat) { M(box(w + 0.5, 0.45, d + 0.5), mt(0xfff0dc), { parent: g, pos: [0, h + 0.2, -d / 2] }); }
  else { const r = M(gable(w, d, o.rh || 2.6), rf, { parent: g, pos: [0, h, -d / 2] }); r.material.map.repeat.set(0.35, 0.35); r.material.map.wrapS = r.material.map.wrapT = THREE.RepeatWrapping; M(box(0.7, 1.7, 0.7), mt(0xa8503c), { parent: g, pos: [w * 0.28, h + (o.rh || 2.6) * 0.75, -d * 0.62] }); M(box(0.9, 0.22, 0.9), mt(0xfff0dc), { parent: g, pos: [w * 0.28, h + (o.rh || 2.6) * 0.75 + 0.9, -d * 0.62] }); }
  if (!o.shop) {
    M(box(2.2, 0.16, 1.3), mt(0xd8c4b4), { parent: g, pos: [0, 0.08, 0.65] }); M(box(1.8, 0.16, 0.9), mt(0xe6d4c2), { parent: g, pos: [0, 0.24, 0.45] });
    if (!o.openDoor) { M(box(1.15, 2.1, 0.1), mt(o.door || 0x3f7fd0), { parent: g, pos: [0, 1.37, 0.06] }); M(new THREE.SphereGeometry(0.06, 10, 8), mt(0xffd23a), { parent: g, pos: [0.4, 1.3, 0.15], ink: 0.6 }); }
    for (const s of [-1, 1]) { M(box(0.14, 2.3, 0.2), mt(0xfffaf0), { parent: g, pos: [s * 0.68, 1.45, 0.08] }); M(new THREE.CylinderGeometry(0.07, 0.07, 2.35, 10), mt(0xfffaf0), { parent: g, pos: [s * 1.0, 1.35, 1.1] }); }
    M(box(1.5, 0.14, 0.2), mt(0xfffaf0), { parent: g, pos: [0, 2.63, 0.08] }); M(gable(2.4, 1.3, 0.55, 0.12), rf, { parent: g, pos: [0, 2.65, 0.55] });
  }
  return g;
}
export function tree(o = {}) {
  const g = new THREE.Group(), k = o.k || 1, r = mulberry32(o.seed || 1), A = windy(SNOW ? 0xe6eefb : o.a || 0x4fae3f), Bm = windy(SNOW ? 0xf8fbff : o.b || 0x72cc4e);
  M(new THREE.CylinderGeometry(0.16 * k, 0.26 * k, 1.9 * k, 10), mt(0x7a4a34), { parent: g, pos: [0, 0.95 * k, 0] });
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + r(), y = 2.0 + (i / 7) * 1.7, q = 0.75 * Math.sin((1 - i / 8) * 1.4); blow(M(new THREE.IcosahedronGeometry((0.95 - i * 0.06) * k, 4), i % 3 === 1 ? Bm : A, { parent: g, pos: [Math.cos(a) * q * k, y * k, Math.sin(a) * q * k] })); }
  return g;
}
const BULB = toon(0xfff2c0, { emissive: 0xffb850, emissiveIntensity: 0.25 }); NIGHT.lit.push((v) => { BULB.emissiveIntensity = 0.25 + v * 1.5; });
export function lamp() { const g = new THREE.Group(), m = mt(0x2d3a4e); M(new THREE.CylinderGeometry(0.05, 0.08, 3.1, 10), m, { parent: g, pos: [0, 1.55, 0] }); M(new THREE.CylinderGeometry(0.16, 0.2, 0.25, 12), m, { parent: g, pos: [0, 0.12, 0] }); M(new THREE.SphereGeometry(0.22, 16, 12), BULB, { parent: g, pos: [0, 3.3, 0] }); M(new THREE.ConeGeometry(0.28, 0.2, 14), m, { parent: g, pos: [0, 3.55, 0] }); return g; }
function fence(n) { const g = new THREE.Group(), m = mt(0xffffff); for (let i = 0; i < n; i++) M(box(0.12, 0.85, 0.05), m, { parent: g, pos: [0, 0.45, i * 0.26], rot: [0, Math.PI / 2, 0], ink: 0.7 }); for (const y of [0.28, 0.62]) M(box(0.05, 0.09, n * 0.26), m, { parent: g, pos: [-0.05, y, (n - 1) * 0.13], ink: 0.7 }); return g; }
function flowers(n, seed, w, d) { const g = new THREE.Group(), r = mulberry32(seed), C = [0xff5d8f, 0xffd23a, 0xffffff, 0xb06cf0, 0xff7a4a]; for (let i = 0; i < n; i++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * d; blow(M(new THREE.SphereGeometry(0.14, 12, 9), windy(0x4fae3f, 0.03, 'clamp(wp.y * 3.0, 0.0, 1.0)'), { parent: g, pos: [x, 0.1, z], ink: 0.6 })); M(new THREE.SphereGeometry(0.07, 8, 6), mt(C[i % 5]), { parent: g, pos: [x, 0.27, z], ink: 0.6 }); } return g; }
function hills(scene, col1, col2, r0 = 150) {
  const g = new THREE.Group(), r = mulberry32(21); for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, R = r0 + r() * 50, s = 26 + r() * 20; M(new THREE.SphereGeometry(1, 24, 12), mt(i % 2 ? col1 : col2), { parent: g, pos: [Math.sin(a) * R, -5, Math.cos(a) * R], scale: [s, 9 + r() * 8, s], ink: 0, shadow: false }); }
  scene.add(merge(g));
}

// ---- the street: runs along z, road |x| < 3.5, pavements to 5.9, house fronts at |x| = 9 -----------------------
export const HOME = V(-9, 0, 0), TOWER = V(9, 0, -17), BAKERY = V(-9, 0, -30);
export function buildTown(opt = {}) {
  SNOW = !!opt.snow;
  const scene = new THREE.Scene(), L = makeLight(scene), g = new THREE.Group();
  const flat = (w, d, mat, x, z, y) => M(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat, { parent: g, pos: [x, y, z], ink: 0, shadow: false });
  flat(7, 140, toon(0xffffff, { map: cobble() }), 0, 0, 0); if (SNOW) { flat(7, 140, mt(0xe9f0fc), 0, 0, 0.012); for (const s of [-1, 1]) flat(2.4, 140, mt(0xf6f9ff), s * 4.7, 0, 0.14); }
  const sl = toon(0xffffff, { map: slabs() });
  for (const s of [-1, 1]) { M(box(2.4, 0.12, 140), mt(0xd2bca6), { parent: g, pos: [s * 4.7, 0.05, 0] }); flat(2.4, 140, sl, s * 4.7, 0, 0.125); }
  const gr = toon(0xffffff, { map: SNOW ? grassTex(26, 40, '#f1f5ff', '#d9e3f7', '#ffffff') : grassTex(26, 40) }); for (const s of [-1, 1]) flat(96, 150, gr, s * 53.9, 0, 0.02);
  flat(400, 400, mt(SNOW ? 0xeaf1fd : 0x68ba48), 0, 0, -0.12);
  const P = [ // side, z, look
    [-1, 0, { col: '#ffd9a0', shut: '#3f8f8a', roof: '#c8503c', openDoor: true, seed: 1 }], [-1, 12, { col: '#9fd3e8', shut: '#e8604a', roof: '#5a62a8', door: 0xe8604a, seed: 2 }], [-1, 24, { col: '#f5a3a0', shut: '#fff2d8', roof: '#7a4a7a', door: 0x2f8f9d, seed: 3 }], [-1, 37, { col: '#fff0c4', shut: '#5a8f4a', roof: '#c8503c', door: 0x5a8f4a, seed: 0 }], [-1, 50, { col: '#c9b4ee', shut: '#ffffff', roof: '#4a5a8a', door: 0xffc928, seed: 1 }],
    [-1, -14, { col: '#c4e3a6', shut: '#c8503c', roof: '#8a4a3a', door: 0xc8503c, seed: 2 }], [-1, -44, { col: '#9fd3e8', shut: '#fff2d8', roof: '#c8503c', door: 0x5a62a8, seed: 3 }], [-1, -57, { col: '#ffd9a0', shut: '#7a4a7a', roof: '#5a62a8', door: 0x7a4a7a, seed: 0 }],
    [1, 4, { col: '#f5a3a0', shut: '#3f5f9f', roof: '#4a5a8a', door: 0xffc928, seed: 2 }], [1, 17, { col: '#fff0c4', shut: '#e8604a', roof: '#7a4a7a', door: 0xe8604a, seed: 0 }], [1, 30, { col: '#a9dcc0', shut: '#ffffff', roof: '#c8503c', door: 0x8a4a3a, seed: 3 }], [1, 43, { col: '#9fd3e8', shut: '#ffc928', roof: '#5a62a8', door: 0x3f7fd0, seed: 1 }], [1, 56, { col: '#ffd9a0', shut: '#c8503c', roof: '#8a4a3a', door: 0x2f8f9d, seed: 2 }],
    [1, -7.5, { col: '#c9b4ee', shut: '#fff2d8', roof: '#c8503c', door: 0x3f8f8a, seed: 1, w: 6 }], [1, -30, { col: '#ffd9a0', shut: '#3f8f8a', roof: '#5a62a8', door: 0xe8604a, seed: 0 }], [1, -43, { col: '#c4e3a6', shut: '#7a4a7a', roof: '#c8503c', door: 0x7a4a7a, seed: 3 }], [1, -56, { col: '#f5a3a0', shut: '#ffffff', roof: '#4a5a8a', door: 0x3f7fd0, seed: 2 }],
  ];
  for (const [s, z, o] of P) { const h = house(o); h.position.set(s * 9, 0.02, z); h.rotation.y = -s * Math.PI / 2; g.add(h); const path = M(box(3.2, 0.05, 1.6), mt(0xeddcc6), { parent: g, pos: [s * 7.4, 0.06, z], shadow: false, ink: 0 }); void path; }
  // the tall house of the piano, with a hoist beam out of its top floor
  const tw = house({ w: 8, d: 7, h: 11.5, col: '#e88a6a', brick: true, shut: '#3f5f9f', floors: 4, cols: 3, flat: true, door: 0x3f5f9f, seed: 1 }); tw.position.set(9, 0.02, -17); tw.rotation.y = -Math.PI / 2; g.add(tw);
  M(box(5.6, 0.28, 0.28), mt(0x8a5a3a), { parent: g, pos: [7.4, 11.2, -17] }); M(new THREE.TorusGeometry(0.22, 0.07, 8, 18), mt(0x3a3f55), { parent: g, pos: [4.8, 10.9, -17], rot: [0, Math.PI / 2, 0] });
  // the bakery: a wide window, a striped awning, the sign
  const bk = house({ w: 9, d: 7, h: 6, col: '#ffc9d8', shut: '#ffffff', floors: 2, cols: 3, flat: true, shop: true, seed: 0 }); bk.position.set(-9, 0.02, -30); bk.rotation.y = Math.PI / 2; g.add(bk);
  M(new THREE.PlaneGeometry(8.6, 2.5), toon(0xffffff, { map: canvasTex(1024, 300, (c, w, h) => { c.fillStyle = '#7a3a2a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffe9a8'; c.fillRect(24, 24, 560, h - 40); c.fillRect(800, 24, 200, h - 40); c.fillStyle = '#c8604a'; c.fillRect(620, 20, 150, h - 20); c.fillStyle = '#ffe9a8'; c.fillRect(645, 45, 100, 110); c.strokeStyle = '#2b1426'; c.lineWidth = 8; c.strokeRect(24, 24, 560, h - 40); c.strokeRect(800, 24, 200, h - 40); c.strokeRect(620, 20, 150, h - 20); for (let i = 0; i < 9; i++) { c.fillStyle = ['#e8a04a', '#f7d29a', '#ff86b0', '#8a4a2a'][i % 4]; c.beginPath(); c.ellipse(70 + i * 58, 236 - (i % 2) * 10, 26, 19, 0, 0, 7); c.fill(); c.lineWidth = 4; c.stroke(); } c.fillStyle = '#b06a3a'; c.fillRect(24, 252, 560, 14); }) }), { parent: bk, pos: [0, 1.3, 0.06], ink: 0, shadow: false }); g.add(bk);
  for (let i = 0; i < 9; i++) M(box(1.0, 0.08, 1.6), mt(i % 2 ? 0xffffff : 0xff5d8f), { parent: bk, pos: [(i - 4) * 1.0, 2.95, 0.75], rot: [0.42, 0, 0], ink: 0.8 });
  M(new THREE.PlaneGeometry(5.4, 1.15), toon(0xffffff, { map: canvasTex(1024, 220, (c, w, h) => { c.fillStyle = '#7a3a2a'; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 50); c.fill(); c.fillStyle = '#fff3dc'; c.font = '150px Luckiest'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAKERY', w / 2, h / 2 + 14); }), transparent: true }), { parent: bk, pos: [0, 3.85, 0.09], ink: 0, shadow: false });
  const TR = [[-7.2, 6.5], [7.2, 10.7], [-7.4, 18], [7.3, 23.6], [-7.3, 30.5], [7.3, 36.5], [-7.3, 43.5], [7.3, 49.5], [-7.3, -7], [7.3, -24], [-7.3, -20.5], [-7.3, -38.5], [7.3, -36.6], [7.3, -49.5], [-7.3, -50.6], [-7, 58], [7, 62], [-7, -64], [7, -63]];
  TR.forEach(([x, z], i) => { const q = tree({ seed: i + 3, k: 0.95 + (i % 3) * 0.14, a: i % 4 === 2 ? 0xe88a4a : undefined, b: i % 4 === 2 ? 0xffb45a : undefined }); q.position.set(x, 0, z); g.add(q); });
  for (let i = 0; i < 34; i++) { const a = i * 1.7, s = i % 2 ? 1 : -1, q = tree({ seed: i + 40, k: 1.5 + (i % 3) * 0.3 }); q.position.set(s * (24 + (i * 7) % 26), 0, -66 + i * 4 + Math.sin(a) * 2); g.add(q); }
  for (const z of [-60, -48, -36, -25, -10.6, 9, 21, 33, 45, 57]) for (const s of [-1, 1]) { const q = lamp(); q.position.set(s * 3.95, 0.12, z + (s > 0 ? 3 : 0)); g.add(q); }
  for (const [s, z, n] of [[-1, 2.0, 14], [-1, -5.6, 13], [1, 6, 14], [1, -1.4, 12], [-1, 14, 18], [1, 19, 16], [-1, 26, 14]]) { const q = fence(n); q.position.set(s * 6.15, 0.05, z); g.add(q); }
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, q = flowers(9, i + 2, 1.2, 3); q.position.set(s * 8.0, 0.05, -50 + i * 9.2); g.add(q); }
  { const r = mulberry32(77), bl = [windy(SNOW ? 0xdfe9fa : 0x58b03c, 0.05, 'clamp(wp.y * 3.0, 0.0, 1.0)'), windy(SNOW ? 0xf4f8ff : 0x86d056, 0.05, 'clamp(wp.y * 3.0, 0.0, 1.0)')], hz = P.map(([s, z]) => [s, z]); // blades of grass in the front gardens
    for (let i = 0; i < 420; i++) { const s = r() < 0.5 ? -1 : 1, z = -60 + r() * 120, x = 6.35 + r() * 2.4; if (hz.some(([q, y]) => q === s && Math.abs(y - z) < 1.1) || (s > 0 && Math.abs(z + 17) < 1.4) || (s < 0 && Math.abs(z + 30) < 4.6)) continue; for (let j = 0; j < 3; j++) M(new THREE.ConeGeometry(0.028, 0.24 + r() * 0.16, 4), bl[(i + j) % 2], { parent: g, pos: [s * x + (j - 1) * 0.07, 0.12, z + (r() - 0.5) * 0.08], rot: [(r() - 0.5) * 0.3, 0, (j - 1) * -0.28], ink: 0, shadow: false }); }
    const FL = [0xff5d8f, 0xffd23a, 0x5ac8fa, 0x7ae07a, 0xffffff, 0xff7a4a]; // strings of flags from house to house
    for (const [z, dz] of [[-23.4, 1.5], [-36.5, -1], [13.4, 1.2], [24.2, -1.4], [40.5, 1]]) { const N = 17, pt = (k) => [-8.9 + 17.8 * k, 5.0 - 1.15 * 4 * k * (1 - k), z + dz * (k - 0.5)]; for (let i = 0; i < N; i++) { const a = pt(i / N), b = pt((i + 1) / N), m = M(new THREE.CylinderGeometry(0.012, 0.012, 1.09, 5), mt(0xfffaf0), { parent: g, pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ink: 0, shadow: false }); m.rotation.set(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2);
      const t = new THREE.Shape(); t.moveTo(-0.24, 0); t.lineTo(0.24, 0); t.lineTo(0, -0.46); t.closePath(); const c = pt((i + 0.5) / N), f = M(new THREE.ExtrudeGeometry(t, { depth: 0.015, bevelEnabled: false }), windy(FL[i % 6], 0.09, 'clamp((5.1 - wp.y) * 0.8, 0.2, 1.0)'), { parent: g, pos: c, rot: [0, 0, 0], ink: 0.6, shadow: false }); blow(f); } }
    const lf = [0xe88a4a, 0xffb45a, 0xd8683a]; for (let i = 0; i < 150; i++) { const x = (r() < 0.5 ? -1 : 1) * (3.0 + r() * 2.8), z = -58 + r() * 116; if (Math.abs(z - 1) < 5 || Math.abs(z - 31) < 6) continue; M(new THREE.CircleGeometry(0.07, 5), mt(lf[i % 3], { side: THREE.DoubleSide }), { parent: g, pos: [x, Math.abs(x) > 3.5 ? 0.137 + (i % 7) * 0.0008 : 0.012 + (i % 7) * 0.0008, z], rot: [-Math.PI / 2, 0, r() * 6], scale: [1, 0.6, 1], ink: 0, shadow: false }); } }
  M(box(0.5, 0.7, 0.42), mt(0xe23b34), { parent: g, pos: [5.4, 0.95, 8.4] }); M(box(0.12, 0.6, 0.12), mt(0x2d3a4e), { parent: g, pos: [5.4, 0.4, 8.4] });
  M(lathe([[0.001, 0.8], [0.09, 0.78], [0.13, 0.66], [0.13, 0.12], [0.18, 0.1], [0.18, 0], [0.001, 0]], 16), mt(0xe23b34), { parent: g, pos: [3.95, 0.12, -13] });
  scene.add(merge(g)); hills(scene, SNOW ? 0xe3ecfb : 0x7cc46a, SNOW ? 0xcfdcf4 : 0x63ae66);
  // the front door of home, which opens
  const door = new THREE.Group(); door.position.set(-8.94, 0.34, 0.57); door.rotation.y = 0; scene.add(door); M(box(0.09, 2.05, 1.14), mt(0x3f8f8a), { parent: door, pos: [0, 1.03, -0.57] }); M(new THREE.SphereGeometry(0.06, 10, 8), mt(0xffd23a), { parent: door, pos: [0.09, 1.0, -1.0], ink: 0.6 });
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.1), new THREE.MeshBasicMaterial({ color: 0x4a2a30 })); hole.rotation.y = Math.PI / 2; hole.position.set(-8.955, 1.38, 0); scene.add(hole);
  return { scene, L, door };
}

// ---- the old bridge: along x over a river that flows along z; the sun goes down at its far (-x) end ------------
export const BW = 1.5, PL = 0.3; // half width, plank pitch
export function buildBridge() {
  const scene = new THREE.Scene(), L = makeLight(scene), g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uS: { value: new THREE.Color() }, uSun: L.U.uSun }, transparent: false,
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: /* glsl */`#include <common>
      #include <logdepthbuf_pars_fragment>
      varying vec3 vW; uniform float uT; uniform vec3 uA,uB,uS,uSun;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        #include <logdepthbuf_fragment>
        vec3 v=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW);
        vec3 f0=normalize(vec3(cameraPosition.x-vW.x,0.,cameraPosition.z-vW.z)+1e-4); vec2 ax=f0.xz, sd=vec2(-ax.y,ax.x);
        float sc=1./(1.+dist*.035); vec2 p=vec2(dot(vW.xz,sd)*.55,dot(vW.xz,ax)*2.2)*sc+vec2(uT*.05,uT*.32);
        float w=n(p)*.6+n(p*2.3+5.)*.4-.5;
        float f=pow(1.-clamp(v.y,0.,1.),2.2); vec3 c=mix(uA,uB,clamp(f*1.05+w*.18,0.,1.));
        c=mix(c,uB*1.1,smoothstep(.17,.19,w)*.55); c=mix(c,uA*.92,smoothstep(-.20,-.22,w)*.35);
        vec2 s2=normalize(uSun.xz+1e-4), dv=normalize(vW.xz-cameraPosition.xz); float off=acos(clamp(dot(s2,dv),-1.,1.));
        float path=smoothstep(.30,.0,off-w*.22); c=mix(c,uS*1.3,step(.52,path+w*.45)*clamp(f*1.6,0.,1.));
        c+=uS*.9*smoothstep(.80,.86,n(vW.xz*2.6+vec2(uT*.9,-uT*.6)))*smoothstep(.55,.0,off)*clamp(f*2.,0.,1.);
        gl_FragColor=vec4(c,1.); }` }));
  water.position.y = -3.6; scene.add(water);
  // the banks
  const gr = toon(0xffffff, { map: grassTex(20, 30, '#7fbf4a', '#62a13a', '#a4db62') });
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, -5); sh.lineTo(2.6, -0.5); sh.quadraticCurveTo(3.6, -0.03, 6, -0.03); sh.lineTo(120, 0.6); sh.lineTo(120, -5); const e = new THREE.ExtrudeGeometry(sh, { depth: 260, bevelEnabled: false, curveSegments: 6 }); e.translate(0, 0, -130); if (s < 0) e.rotateY(Math.PI); const m = M(e, gr, { parent: g, pos: [s * 8.4, 0, 0], ink: 0 }); void m; }
  gr.map.repeat.set(0.25, 0.25);
  M(box(60, 0.05, 2.6), mt(0xe6cfa6), { parent: g, pos: [41, 0.13, 0], rot: [0, 0, 0.0056], ink: 0, shadow: false }); M(box(60, 0.05, 2.6), mt(0xe6cfa6), { parent: g, pos: [-41, 0.13, 0], rot: [0, 0, -0.0056], ink: 0, shadow: false });
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, z = -70 + (i * 13.7) % 140; if (Math.abs(z) < 11) continue; const q = tree({ seed: i + 90, k: 1.1 + (i % 4) * 0.22, a: i % 5 === 1 ? 0xe88a4a : undefined, b: i % 5 === 1 ? 0xffb45a : undefined }); q.position.set(s * (14 + (i * 5.3) % 24), 0, z); g.add(q); }
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, r = (i * 0.618) % 1; M(new THREE.IcosahedronGeometry(0.35 + r * 0.6, 1), mt(i % 3 ? 0xd9ccd2 : 0xc2b4c6), { parent: g, pos: [s * (8.9 + r * 0.9), -3.55 + r * 0.9, -32 + i * 1.42] , rot: [0, i, 0], scale: [1.35, 0.6, 1] }); }
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, r = (i * 0.618) % 1; blow(M(new THREE.ConeGeometry(0.05, 1.0 + r * 0.6, 7), windy(i % 3 ? 0x4f9a3f : 0x86c24a, 0.1, 'clamp((wp.y + 3.4) * 0.8, 0.0, 1.0)'), { parent: g, pos: [s * (8.3 + r * 0.5), -3.1, -18 + i * 0.41], rot: [0, 0, (r - 0.5) * 0.4], ink: 0.6 })); }
  { const q = lamp(); q.position.set(12.6, 0.1, 1.9); g.add(q); } // (none on the sun's side: its shadow would lie next to Milo's)
  // little town far behind the sunset
  for (let i = 0; i < 13; i++) { const z = -46 + i * 7.6; M(box(6, 5 + (i % 3) * 1.6, 5), mt([0xffd9a0, 0xf5a3a0, 0x9fd3e8, 0xc9b4ee][i % 4]), { parent: g, pos: [-86 - (i % 2) * 6, 2.5, z] }); M(gable(5.4, 6, 2.6), mt([0xc8503c, 0x5a62a8, 0x7a4a7a][i % 3]), { parent: g, pos: [-86 - (i % 2) * 6, 5 + (i % 3) * 0.8, z], rot: [0, Math.PI / 2, 0] }); }
  { const lw = new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0, fog: false }); NIGHT.lit.push((v) => { lw.opacity = Math.max(0, Math.min(1, (v - 0.5) * 2)); lw.visible = lw.opacity > 0.01; }); const q = new THREE.Group(); for (let i = 0; i < 13; i++) for (let j = 0; j < 3; j++) if ((i * 3 + j) % 4) M(new THREE.PlaneGeometry(0.9, 1.1), lw, { parent: q, pos: [-82.9 - (i % 2) * 6, 2.2 + (j % 2) * 1.6, -47.7 + i * 7.6 + j * 1.7], rot: [0, Math.PI / 2, 0], ink: 0, shadow: false }); scene.add(merge(q)); }
  scene.add(merge(g)); hills(scene, 0x8fc06a, 0x6fae66, 170);
  // the bridge itself: two stone ends that stand, planks that can each fall, rails in short lengths
  const br = new THREE.Group(); scene.add(br); const wood = [mt(0xc98a54), mt(0xb87a48), mt(0xd89a62)], dark = mt(0x7a4a34), planks = [], n = Math.round(18.6 / PL);
  for (let i = 0; i < n; i++) { const x = -9.3 + (i + 0.5) * PL, p = M(box(PL - 0.025, 0.09, BW * 2 + 0.16 * ((i * 7) % 3 - 1) * 0.5), wood[(i * 5) % 3], { parent: br, pos: [x, -0.045, 0], ink: 0.7 }); p.userData.x = x; planks.push(p); }
  const rails = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { // 2 m bays
    const q = new THREE.Group(); q.position.set(-9 + i * 2 + 1, 0, s * (BW - 0.02)); br.add(q); M(box(0.13, 1.0, 0.13), dark, { parent: q, pos: [-1, 0.45, 0] }); M(box(2.0, 0.1, 0.1), wood[1], { parent: q, pos: [0, 0.88, 0] }); q.userData = { x: -9 + i * 2 + 1, s }; rails.push(q);
  }
  const beams = []; for (const s of [-1, 1]) for (const e of [-1, 1]) { const b = M(box(9.3, 0.26, 0.2), dark, { parent: br, pos: [e * 4.65, -0.24, s * 1.1] }); b.userData.e = e; beams.push(b); }
  for (const x of [-6.4, 6.4]) for (const s of [-1, 1]) M(new THREE.CylinderGeometry(0.17, 0.2, 4.4, 10), dark, { parent: br, pos: [x, -2.4, s * 1.1] });
  const B = { scene, L, water, planks, rails, beams, br };
  B.mood = (a, b, k) => { L.mood(a, b, k); const c = L.U; water.material.uniforms.uA.value.copy(c.uTop.value).multiplyScalar(0.55); water.material.uniforms.uB.value.copy(c.uMid.value).lerp(c.uHor.value, 0.35).multiplyScalar(0.95); water.material.uniforms.uS.value.copy(c.uDisc.value); };
  // the break: planks with |x - c| < half fall one after another; rail: which bays go; t seconds since the crack
  B.reset = () => { for (const p of planks) { p.position.set(p.userData.x, -0.045, 0); p.rotation.set(0, 0, 0); p.visible = true; } for (const q of rails) { q.position.set(q.userData.x, 0, q.userData.s * (BW - 0.02)); q.rotation.set(0, 0, 0); q.visible = true; } for (const b of beams) { b.visible = true; b.rotation.z = 0; b.position.y = -0.24; b.position.x = b.userData.e * 4.65; b.scale.x = 1; } };
  B.breakAt = (t, x0, x1) => { // the gap runs from x0 to x1
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    planks.forEach((p, i) => { const d = p.userData.x - mid; if (Math.abs(d) < half) { const dt = t - 0.1 - Math.abs(d) * 0.22 - ((i * 7) % 5) * 0.05; if (dt > 0) { p.position.y = -0.045 - 4.9 * dt * dt; p.position.x = p.userData.x + d * 0.12 * dt; p.rotation.z = dt * ((i % 2) ? 2.4 : -1.9); p.rotation.x = dt * ((i % 3) - 1) * 1.5; if (p.position.y < -9) p.visible = false; } } else { const e = Math.abs(d) - half; if (e < 1.2) p.rotation.z = Math.sin(t * 34 + i) * 0.03 * Math.exp(-t * 2.2); } });
    for (const q of rails) { const d = q.userData.x - mid; if (Math.abs(d) < half + 0.75) { const dt = t - 0.25 - Math.abs(d) * 0.15; if (dt > 0) { q.position.y = -4.9 * dt * dt; q.rotation.z = dt * 1.3 * Math.sign(d + 0.1); q.rotation.x = dt * 0.8 * q.userData.s; if (q.position.y < -9) q.visible = false; } } }
    for (const b of beams) { const e = b.userData.e, end = e < 0 ? x0 : x1, len = 9.3 - Math.abs(end); if (t > 0.1) { b.scale.x = Math.max(0.1, len / 9.3); b.position.x = e * (9.3 - len / 2); } }
  };
  return B;
}
