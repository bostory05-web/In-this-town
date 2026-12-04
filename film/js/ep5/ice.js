// Episode 005: the pack ice, the aurora and the stars.
//
// The ice is ONE height field (no overlapping layers, so nothing can z-fight): a 3 km square
// whose grid is dense (≈0.45 m) in the middle where people walk and coarse at the horizon.
// Snow drifts, sastrugi, pressure ridges and the ice that has piled up against both hulls are
// all in the same height function, which the shots also use to stand people on the snow.
// The crack that opens between the ships (and the hole the Octavius leaves) are pushed DOWN
// below the sea in the vertex shader, so the ocean shows through: the walls are steep and
// always cross the water at a large angle.
//
// The aurora and the stars live on a dome drawn at the far plane (like the sky), so they can
// never fight with anything; stars are anti-aliased with a minimum on-screen size so they
// don't twinkle on and off between frames.
import * as THREE from 'three';
import { makeNoise2, clamp } from '../util.js';

const n2 = makeNoise2(505), n3 = makeNoise2(77);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function fbm(x, z, oct = 4) { let a = 0, f = 1, w = 0.5; for (let i = 0; i < oct; i++) { a += w * n2(x * f, z * f); f *= 2.03; w *= 0.5; } return a; }

// ---- the layout (world metres). The Northern Star lies at the origin, bow toward +x.
export const STAR = { x: 0, z: 0, h: 0, list: 0.02, y: -0.2 };
// the Octavius, ~260 m north (−z), bow toward the north-east, listing to port
export const OCT = { x: 46, z: -262, h: 0.55, list: 0.06, y: -0.6 };
export const ICE_Y = 0.42;              // the level of the flat ice (the sea is at 0)
const SHIPS = [{ ...STAR, pile: 1.0, side: 0 }, { ...OCT, pile: 1.05, side: 1 }];
// the hull plan (buildHull: L 30, B 8): half-width at u (0 stern .. 1 bow), and the deck height (local 2.0)
const halfW = (u) => 4 * Math.max(u < 0.6 ? 0.8 + 0.2 * Math.sin((Math.PI / 2) * (u / 0.6)) : Math.pow(Math.cos((Math.PI / 2) * (u - 0.6) / 0.4), 0.8), 0.015);
export const DECK_LOCAL = 2.0;
// pressure ridges (polylines), kept clear of the walking route
const RIDGES = [
  [[-180, -120], [-60, -150], [-10, -205], [-40, -330], [-120, -420]],
  [[120, -80], [160, -170], [140, -300], [210, -400]],
  [[-260, 60], [-120, 90], [40, 120], [200, 80], [330, 130]],
];
// the route between the ships (for walking) and the crack that opens across it
export const ROUTE = [[6.5, -6.5], [12.5, -40], [24, -120], [38, -200], [50.5, -252.5]];
export const CRACK = [[-60, -52], [-20, -44], [6, -50], [24, -41], [52, -48], [90, -40]];

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz));
  return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t];
}
export function lineDist(px, pz, L) { let d = 1e9; for (let i = 0; i < L.length - 1; i++) d = Math.min(d, segDist(px, pz, L[i], L[i + 1])[0]); return d; }
// metres outside the hull's deck outline in the ship's frame (negative inside)
export function hullFrame(S, x, z) {
  const dx = x - S.x, dz = z - S.z, c = Math.cos(S.h), s = Math.sin(S.h);
  const u = dx * c - dz * s, v = dx * s + dz * c; // u along the bow (cos h, -sin h), v to starboard (+z local)
  const u01 = u / 30 + 0.5;
  let dm;
  if (u01 >= 0 && u01 <= 1) dm = Math.abs(v) - halfW(u01);
  else { const ue = u01 < 0 ? 0 : 1; dm = Math.hypot((u01 - ue) * 30, Math.max(0, Math.abs(v) - halfW(ue))); }
  return { u, v, dm };
}

// the static ice surface (no crack, no hole). Used to build the mesh AND to place people.
export function iceHeight(x, z) {
  let y = ICE_Y;
  const r = Math.hypot(x, z + 130);
  y += 0.16 * Math.max(0, fbm(x * 0.03, z * 0.03)) + 0.05 * fbm(x * 0.21, z * 0.07, 2) * sst(4, 30, r); // drifts; sastrugi away from the action
  // pressure ridges: jumbled blocks along each line
  for (const L of RIDGES) {
    const d = lineDist(x, z, L);
    if (d < 9) { const k = 1 - d / 9, b = 0.55 + 0.45 * n3(x * 0.6, z * 0.6); y += 2.6 * k * k * b + 0.4 * k * Math.abs(n3(x * 1.7 + 9, z * 1.7)); }
  }
  // keep the walking route smooth
  const dr = lineDist(x, z, ROUTE); y = ICE_Y + (y - ICE_Y) * sst(1.4, 6, dr);
  // ice piled against the hulls (higher on the Octavius's starboard side, a ramp up to her rail)
  for (const S of SHIPS) {
    const { u, v, dm } = hullFrame(S, x, z);
    if (dm < 9) {
      let pile = S.pile * (1 - sst(0.2, 8, dm)) * (0.7 + 0.3 * n3(x * 0.4, z * 0.4));
      if (S.side && v > 0 && Math.abs(u + 1) < 4.5) pile += 0.55 * (1 - sst(0.5, 4.5, Math.abs(u + 1))) * (1 - sst(0.3, 5, dm)); // the boarding ramp
      if (S.side && u < -13.0) pile += 1.0 * (1 - sst(0.3, 3.2, dm)) * (1 - sst(2.3, 3.5, Math.abs(v))) * sst(-13.0, -14.8, u); // snow banked against her stern (Mara stands on it to clear the nameboard)
      y += pile;
      if (dm < 0) y = Math.min(y, S.y + DECK_LOCAL - 0.4); // inside the hull's outline: always under the deck
    }
  }
  return y;
}

// ===================================================================== the ice field
export function buildIceField(env) {
  // A non-uniform grid: ~0.47 m cells near the middle growing to tens of metres at the edge
  // (x = A s^3 + B s), refined to 18 cm where the crack opens at the crossing and 30 cm round the
  // Octavius (her hole), so the edges stay smooth instead of following coarse triangles.
  const A = 1500, B = 150, N0 = 640, cx = 20, cz = -130;
  const base = (d) => { // the cubic map's cell size at offset d from the centre
    let s = Math.cbrt(Math.abs(d) / A); for (let k = 0; k < 6; k++) s -= (A * s ** 3 + B * s - Math.abs(d)) / (3 * A * s * s + B);
    return (3 * A * s * s + B) * 2 / N0; };
  const axis = (c, fine) => {
    const lo = c - (A + B), step = 0.05, n = Math.ceil(2 * (A + B) / step), F = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) { const x = lo + (i + 0.5) * step; let sp = base(x - c); for (const [a, b, f] of fine) if (x > a && x < b) sp = Math.min(sp, f); F[i + 1] = F[i] + step / sp; }
    const N = Math.ceil(F[n]), out = new Float64Array(N + 1);
    for (let k = 0, i = 0; k <= N; k++) { const tgt = (k / N) * F[n]; while (i < n - 1 && F[i + 1] < tgt) i++; out[k] = lo + (i + (tgt - F[i]) / Math.max(1e-9, F[i + 1] - F[i])) * step; }
    out[0] = lo; out[N] = lo + n * step; return out;
  };
  const XS = axis(cx, [[-16, 44, 0.18], [44, 66, 0.3]]);
  const ZS = axis(cz, [[-62, -30, 0.18], [-278, -246, 0.3]]);
  const NX = XS.length - 1, NZ = ZS.length - 1, EDGE0 = A * 0.975 ** 3 + B * 0.975, EDGE1 = A * 0.996 ** 3 + B * 0.996;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), col = new Float32Array((NX + 1) * (NZ + 1) * 3);
  for (let j = 0, k = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++, k++) {
    const x = XS[i], z = ZS[j];
    let y = iceHeight(x, z);
    y += (-1.4 - y) * sst(EDGE0, EDGE1, Math.max(Math.abs(x - cx), Math.abs(z - cz))); // the far edge of the pack dips under the sea
    pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    // colour: snow white-blue, old blue ice where it's piled or broken
    const blue = clamp((y - ICE_Y - 0.5) / 2.2) * (0.6 + 0.4 * n3(x * 0.3, z * 0.3));
    const w = 0.92 + 0.06 * fbm(x * 0.08, z * 0.08, 2);
    col[k * 3] = w * (1 - 0.42 * blue); col[k * 3 + 1] = w * (1 - 0.2 * blue); col[k * 3 + 2] = w;
  }
  const idx = new Uint32Array(NX * NZ * 6);
  for (let j = 0, q = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  const U = {
    uCrack: { value: CRACK.map(([x, z]) => new THREE.Vector2(x, z)) },
    uCrackOpen: { value: 0 },   // 0..1: how far the crack has opened (width up to ~2.6 m)
    uCrackLine: { value: 0 },   // 0..1: the dark hairline before it opens
    uHole: { value: new THREE.Vector4(OCT.x, OCT.z, 0, 0) }, // x, z, radius, depth: the hole the Octavius leaves
    uHoleH: { value: OCT.h },
  };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(0.93, 0.96, 1.0), roughness: 0.62, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    const PARS = /* glsl */`
      uniform vec2 uCrack[6]; uniform float uCrackOpen, uCrackLine; uniform vec4 uHole; uniform float uHoleH;
      float hsh(float x){ return fract(sin(x*127.1)*43758.5453); }
      // distance to the crack polyline, and the arc position (for a jagged width)
      vec2 crackD(vec2 p){ float d = 1e9, s = 0.0, acc = 0.0;
        for (int i = 0; i < 5; i++){ vec2 a = uCrack[i], b = uCrack[i+1], ab = b - a; float L = length(ab);
          float t = clamp(dot(p - a, ab) / (L*L), 0.0, 1.0); float e = length(p - a - ab*t); if (e < d){ d = e; s = acc + t*L; } acc += L; }
        return vec2(d, s); }
      float crackW(float s){ return uCrackOpen * max(0.0, 0.7 + 0.55*sin(s*0.9) + 0.35*sin(s*2.3 + 1.7)) * 1.25 * smoothstep(26.0, 9.0, abs(s - 76.64)); } // it opens wide only near the crossing (where the ice mesh is fine), tapering to the hairline
      // how far below the ice the surface is pushed here (m)
      float dip(vec2 p){
        vec2 c = crackD(p); float w = crackW(c.y);
        float k = uCrackOpen > 0.0 ? 1.0 - smoothstep(w, w + 0.8, c.x) : 0.0;
        vec2 q = p - uHole.xy; float ch = cos(uHoleH), sh = sin(uHoleH);
        vec2 hv = vec2(q.x*ch - q.y*sh, q.x*sh + q.y*ch) / vec2(uHole.z*1.0 + 1e-3, uHole.z*0.38 + 1e-3);
        float hk = uHole.w > 0.0 ? 1.0 - smoothstep(0.92, 1.0, length(hv) + 0.04*sin(atan(hv.y, hv.x)*7.0)) : 0.0;
        return max(k * 1.15, hk * uHole.w);
      }
      varying vec2 vXZ;
`;
    sh.vertexShader = PARS + sh.vertexShader
      .replace('#include <beginnormal_vertex>', /* glsl */`
        vec4 wpos0 = modelMatrix * vec4(position, 1.0);
        float d0 = dip(wpos0.xz);
        vec3 objectNormal = vec3(normal);
        if (d0 > 0.0) { // tilt the normal to follow the wall that the dip makes
          float e = 0.12; float dx = dip(wpos0.xz + vec2(e, 0.0)) - dip(wpos0.xz - vec2(e, 0.0)), dz = dip(wpos0.xz + vec2(0.0, e)) - dip(wpos0.xz - vec2(0.0, e));
          objectNormal = normalize(objectNormal + vec3(dx, 0.0, dz) / (2.0*e)); }
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y -= d0; vXZ = wpos0.xz;');
    sh.fragmentShader = PARS + sh.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      { vec2 c = crackD(vXZ); float w = max(crackW(c.y), 0.0);
        float fw = fwidth(c.x) * 1.5;
        float hair = uCrackLine * (1.0 - smoothstep(0.025 + fw, 0.06 + 2.0*fw, c.x - w)); // a dark hairline (anti-aliased)
        float wet = uCrackOpen > 0.0 ? 1.0 - smoothstep(w + 0.2, w + 0.9, c.x) : 0.0;  // wet, darker rim
        diffuseColor.rgb *= 1.0 - 0.85*hair - 0.35*wet;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.45, 0.55), smoothstep(w + 0.25, w, c.x) * step(0.001, uCrackOpen)); }`);
  };
  mat.customProgramCacheKey = () => 'ice5';
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false;
  return { mesh: m, U };
}

// ===================================================================== aurora + stars (at the far plane)
export function buildAurora() {
  const U = { uTime: { value: 0 }, uAur: { value: 1 }, uStars: { value: 1 }, uAurDir: { value: 0 }, uRes: { value: 1080 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition);
        vec4 p = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uAur, uStars, uAurDir;
      varying vec3 vDir;
      float h31(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(fract(sin(i*91.7)*4375.85), fract(sin((i+1.0)*91.7)*4375.85), f); }
      // one curtain: a wavy base line in (azimuth, elevation), bright at the bottom, rays above
      vec3 curtain(float az, float el, float base, float amp, float ph, float hgt, float bright){
        float b = base + amp*(0.55*sin(az*2.1 + ph + uTime*0.05) + 0.3*sin(az*5.3 - ph*1.7 + uTime*0.08) + 0.15*sin(az*11.0 + ph + uTime*0.11));
        float x = el - b;
        float body = smoothstep(-0.012, 0.004, x) * exp(-max(x, 0.0) / hgt);
        float rays = 0.55 + 0.45*n1(az*34.0 + ph*13.0 + uTime*0.25) * n1(az*13.0 - uTime*0.1);
        float fold = 0.6 + 0.4*sin(az*7.0 + ph*3.0 + uTime*0.07);
        float k = body * rays * fold * bright;
        vec3 green = vec3(0.12, 1.0, 0.45), violet = vec3(0.55, 0.16, 0.85);
        return k * mix(green, violet, smoothstep(0.02, hgt*2.2, x)) ;
      }
      void main(){
        vec3 d = normalize(vDir); float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z) - uAurDir;
        vec3 col = vec3(0.0);
        if (el > -0.02) {
          float fade = smoothstep(-0.02, 0.06, el);
          col += curtain(az, el, 0.16, 0.06, 0.0, 0.16, 1.1) * fade;
          col += curtain(az + 0.6, el, 0.3, 0.08, 2.3, 0.12, 0.7) * fade;
          col += curtain(az - 0.9, el, 0.48, 0.1, 4.1, 0.09, 0.45) * fade;
          col *= uAur * smoothstep(-2.3, -1.2, az) * (1.0 - smoothstep(1.3, 2.4, az)); // the aurora is in the northern half of the sky
          // stars: one per cell of a 3-D grid on the sphere, anti-aliased, never smaller than ~1.3 px
          vec3 p = d * 70.0; vec3 c = floor(p); float s = 0.0;
          float px = max(fwidth(p.x), max(fwidth(p.y), fwidth(p.z)));
          for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) for (int k = 0; k < 2; k++) {
            vec3 cc = c + vec3(i, j, k) - 0.5; float h = h31(cc);
            if (h > 0.86) { vec3 sp = cc + 0.5 + (vec3(h31(cc+3.1), h31(cc+7.7), h31(cc+11.3)) - 0.5)*0.8;
              float r = length(p - sp * (length(p) / length(sp)));
              float sg = 0.95*px, e = (h - 0.86) / 0.14;   // a soft gaussian ~2 px wide at any zoom: its total brightness
              s += exp(-(r*r)/(sg*sg)) * (0.1 + 0.9*e*e*e*e); }    // barely changes as it crosses pixels, so stars don't crawl
          }
          col += vec3(0.85, 0.9, 1.0) * s * uStars * smoothstep(0.0, 0.2, el);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(850, 48, 24), mat);
  m.frustumCulled = false; m.renderOrder = -1;
  return { mesh: m, U };
}
