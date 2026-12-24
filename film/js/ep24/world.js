// Ep24: the worlds that Haldor tells. Every one of them can be coloured, only ink on white paper, or gone: st.told(center, colour radius, ink radius).
// Shared here: the painted sky with the light of the lanterns below it, heightfield ground, onion domes, palms, the pop-up of a set part.
import * as THREE from 'three';
import { clamp, lerp, mulberry32, noise1, smooth, makeNoise2 } from '../util.js';
import { tex, mk, cardMat } from '../ink/stage.js';
import { halo } from '../ep20/sets.js';
import { dark, blocks, picture, lathe as lathe0, BOX, CYL, ROD, TAPER, rod, C, lamp, thing } from '../ep21/lamp.js';
import { ringBox, HIP, DOME } from '../ep23/city3.js';
const lathe = (P, n) => lathe0([...P].reverse(), n); // profiles are written from the top down
export { THREE, clamp, lerp, mulberry32, noise1, smooth, dark, blocks, picture, lathe, BOX, CYL, ROD, TAPER, rod, C, lamp, thing, ringBox, HIP, DOME, tex, mk, cardMat, halo };
export const PAPER = '#f7efdf', TAU = Math.PI * 2, N2 = makeNoise2(7);

// the skies of the stories
export const SKY = {
  tale: { stops: [[0, '#0a0c3a'], [0.2, '#1c1c6e'], [0.36, '#4a2f96'], [0.44, '#a04a9c'], [0.485, '#f0887c'], [0.5, '#ffc27a'], [0.52, '#8a4a7a'], [1, '#2a1a4a']], cloud: '#d878a8', stars: 1500 },
  desert: { stops: [[0, '#060a30'], [0.22, '#12246a'], [0.38, '#26549c'], [0.46, '#4f8cc4'], [0.495, '#a8d4dc'], [0.52, '#3a4a7a'], [1, '#141a44']], cloud: '#5a86c0', stars: 2200 },
  high: { stops: [[0, '#0c1048'], [0.2, '#223a96'], [0.36, '#4a7cd0'], [0.45, '#9cc4ec'], [0.49, '#ffe2c0'], [0.52, '#e8b0b8'], [0.7, '#8a7ac0'], [1, '#3a3a80']], cloud: '#f4d8e4', stars: 700 },
  valley: { stops: [[0, '#081238'], [0.22, '#0f3a6a'], [0.38, '#1f7c94'], [0.46, '#5cc4b4'], [0.495, '#d8f4c8'], [0.52, '#1f4a5a'], [1, '#0a1c30']], cloud: '#6ac0b8', stars: 1500 },
  palace: { stops: [[0, '#1a0a2a'], [0.3, '#5a1a4a'], [0.45, '#b83a4a'], [0.5, '#ff9a4a'], [0.55, '#6a2a3a'], [1, '#1a0a1a']], cloud: '#e86a5a', stars: 400 },
};
export function skyDome(st, name, seed = 5) { const M = SKY[name], W = 4096, H = 1536, [c, g] = mk(W, H), r = mulberry32(seed), q = g.createLinearGradient(0, 0, 0, H); for (const [a, k] of M.stops) q.addColorStop(a, k); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W * 0.25, 0); g.rotate(0.25); for (let i = 0; i < 200; i++) halo(g, r() * W * 0.85, H * 0.08 + (r() - 0.5) * (r() * 300), 40 + r() * 90, name === 'desert' ? '#8ab8ff' : '#d89aff', 0.05); g.restore();
  for (let i = 0; i < M.stars; i++) { const x = r() * W, y = r() * H * 0.45, s = 0.9 + r() * r() * r() * 5; g.fillStyle = `rgba(${r() < 0.25 ? '255,232,180' : '255,255,255'},${(0.3 + r() * 0.7) * (1 - 0.8 * y / H / 0.45)})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); if (s > 3.6) halo(g, x, y, s * 6, '#ffe8c8', 0.35); }
  for (let i = 0; i < 30; i++) { const x = r() * W, y = H * (0.39 + r() * 0.1), w = 120 + r() * 340, h = 8 + r() * 20; for (const o of [-W, 0, W]) { g.fillStyle = M.cloud; g.globalAlpha = 0.24 + r() * 0.14; g.beginPath(); g.ellipse(x + o, y, w, h, 0, 0, 7); g.ellipse(x + o - w * 0.3, y - h * 0.8, w * 0.42, h, 0, 0, 7); g.ellipse(x + o + w * 0.25, y - h * 0.7, w * 0.34, h * 0.9, 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
  const U = { map: { value: tex(c, { mip: false }) }, uP: { value: 0 }, uFl: { value: 0 } }, m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec2 vU; varying vec3 vD; void main(){ vU=uv; vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; varying vec3 vD; uniform sampler2D map; uniform float uP,uFl; float hs(vec2 p){ p=fract(p*vec2(127.31,311.7)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 c=texture2D(map,vU).rgb; c+=uFl*vec3(.5,.45,.6); if(uP>0.){ vec3 d=normalize(vD); float n=vn(d.xz*7.+d.y*3.)*.6+vn(d.xy*17.)*.25+.15*vn(d.zy*41.); float k=smoothstep(n-.03,n+.03,uP*1.1-.03); vec3 pp=vec3(.93,.865,.74); c=mix(c,pp,k); c+=vec3(.4,.3,.1)*(1.-abs(k*2.-1.))*.35; } gl_FragColor=vec4(c,1.); }` })); m.renderOrder = -10000; m.frustumCulled = false; st.scene.add(m); st.dome = m; st.domeU = U; st.items.push({ upd: (t, cam) => { m.position.copy(cam.position); m.rotation.y = st.domeYaw ?? 0; U.uP.value = 0; U.uFl.value = 0; st.U.uPap.value.set(0, 0, 0, 0); st.U.uPR.value.set(1e4, 1e4); } });
  // the world round a point c: in colour up to rc metres, only ink on paper up to ri, nothing beyond; sky: 0 there, 1 paper
  st.told = (c, rc, ri = 1e4, sky, amp = 5) => { st.U.uPap.value.set(c[0], c[1], c[2], amp); st.U.uPR.value.set(rc, ri); U.uP.value = sky ?? (1 - smooth(4, 60, rc)); }; }
// how the world leaves and comes back: k 1 = all there, 0 = nothing. Returns [rc, ri, sky]
export const fade = (k, R = 120) => { k = clamp(k); const e = (x) => x * x * R; return [e(clamp((k - 0.35) / 0.65)) + (k >= 1 ? 1e4 : -2), e(clamp(k / 0.62)) * 1.25 + (k >= 0.62 ? 1e4 : -2), 1 - smooth(0.4, 0.95, k)]; };

// ground from a height function over a grid; k = the kind of surface (11 sand, 12 rock, 4 paving)
export function field(st, f, { x0 = -80, x1 = 80, z0 = -80, z1 = 80, nx = 120, nz = 120, c = '#e0a868', k = 11, par, ink = 1, px = 1.6 } = {}) { const g = new THREE.BufferGeometry(), P = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; I.push(a, d, b, b, d, e); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return blocks(st, g, [{ p: [0, 0, 0], s: 1, c, k }], { round: 1, ink, px, par }); }
export const ONION = lathe([[0.02, 1.62], [0.04, 1.42], [0.1, 1.2], [0.3, 1.0], [0.62, 0.84], [0.93, 0.6], [1.04, 0.36], [0.98, 0.14], [0.84, 0]], 26);
export const JAR = lathe([[0.30, 1.0], [0.34, 1.0], [0.36, 0.94], [0.28, 0.88], [0.26, 0.82], [0.42, 0.7], [0.52, 0.5], [0.5, 0.3], [0.38, 0.1], [0.3, 0], [0.01, 0]], 26);
// a palm: trunk and leaf blades
export function palms(st, L, par) { const T = [], F = []; for (const [x, z, h, a, y = 0] of L) { const b = [Math.cos(a) * h * 0.13, Math.sin(a) * h * 0.13]; let p = [x, y, z]; for (let i = 1; i <= 4; i++) { const k = i / 4, q = [x + b[0] * k * k, y + h * k, z + b[1] * k * k]; T.push(rod(p, q, 0.17 - 0.02 * i, i % 2 ? '#8a5a3a' : '#7a4c34')); p = q; } for (let i = 0; i < 9; i++) { const w = a + i / 9 * TAU, c = Math.cos(w), s = Math.sin(w); let u = p; const G = i % 3 ? '#3f9a5a' : '#2f8060'; for (let j = 1; j <= 3; j++) { const r = [0, 0.85, 1.6, 2.15][j] * h * 0.2, e = [p[0] + c * r, p[1] + [0, 0.34, 0.12, -0.55][j] * h * 0.16, p[2] + s * r]; F.push(rod(u, e, [0, 0.13, 0.12, 0.07][j] * (h / 5), G)); u = e; } } } blocks(st, ROD, T, { round: 1, px: 1.2, par }); blocks(st, new THREE.SphereGeometry(1, 7, 5), F.map((o) => ({ ...o, s: [o.s[0] * 2.1, o.s[1] * 0.6, o.s[0] * 0.8] })), { round: 1, px: 1.1, par }); }
// parts that grow out of the ground at a word
export function parts(st, names) { st.P = {}; for (const n of names) { const G = new THREE.Group(); st.scene.add(G); st.P[n] = G; } st.items.push({ upd: () => { for (const n of names) { st.P[n].visible = true; st.P[n].scale.set(1, 1, 1); st.P[n].position.set(0, 0, 0); } } }); st.pop = (n, k, k2 = k) => { const G = st.P[n]; G.visible = k > 0.004; G.scale.set(1, Math.max(0.004, k2), 1); }; }
export const boing = (t, t0, d = 0.6) => { const x = clamp((t - t0) / d); if (x <= 0) return 0; const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// the moon's place in the sky of a story: far away, always seen from the same side
export const MOON = { d: 420, r: 24 };
