// Version 2 of the look (Dec 2026, "better animation and graphics"): softer shading on skin, a sunlit edge on every figure, and wind.
import * as THREE from 'three';
import { toon, INK } from './../epgranny/toon3d.js';

const ramp = (v) => { const t = new THREE.DataTexture(new Uint8Array(v.flatMap((x) => [x, x, x, 255])), v.length, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
const SKIN = ramp([172, 214, 255]), CLOTH = ramp([128, 200, 255]);
export const WIND = { uW: { value: 0 } };   // seconds: everything the wind moves
export const NIGHT = { v: 0, lit: [] };     // 0 day .. 1 dusk: windows and street lamps come on

// a figure's material: skin gets a gentle shadow (no hard dark half of a face), and the sun draws a bright line along the edge it stands on
export function figure(color, o = {}, soft = false) {
  const m = toon(color, { ...o, gradientMap: soft ? SKIN : CLOTH });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */`
      #if NUM_DIR_LIGHTS > 0
      { float rf = 1.0 - abs(dot(normalize(vViewPosition), normal)), sd = dot(normal, directionalLights[0].direction);
        outgoingLight += directionalLights[0].color * (diffuseColor.rgb * 0.75 + 0.18) * 0.13 * smoothstep(0.60, 0.66, rf) * smoothstep(0.02, 0.22, sd); }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'figure-rim'; return m;
}

// ---- wind: leaves, reeds, grass. The same push goes into the fill, the ink line and the shadow ------------------------------
const PUSH = /* glsl */`
  { vec3 wp = (modelMatrix * vec4(transformed, 1.0)).xyz; float g = 0.65 + 0.35 * sin(uW * 0.55 + wp.x * 0.05 - wp.z * 0.04), h = WH;
    transformed.x += WA * h * g * (sin(uW * 1.5 + wp.x * 0.35 + wp.z * 0.28) + 0.45 * sin(uW * 3.7 + wp.z * 1.9 + wp.y * 1.3));
    transformed.y += WA * h * g * 0.35 * sin(uW * 2.3 + wp.x * 1.1 + wp.z * 0.8); }`;
const put = (s, a, h) => { s.uniforms.uW = WIND.uW; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + PUSH.replaceAll('WA', a.toFixed(3)).replace('WH', h)); };
const windM = new Map();
export function windy(color, amp = 0.07, h = 'clamp((wp.y - 0.8) * 0.5, 0.0, 1.6)') {
  const key = `${color}|${amp}|${h}`; if (windM.has(key)) return windM.get(key);
  const m = toon(color); m.onBeforeCompile = (s) => put(s, amp, h); m.customProgramCacheKey = () => 'wind' + amp + h;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = (s) => put(s, amp, h); d.customProgramCacheKey = () => 'windd' + amp + h; m.userData.depth = d;
  const ink = new THREE.MeshBasicMaterial({ color: 0x1b1022, side: THREE.BackSide });
  ink.onBeforeCompile = (s) => { Object.assign(s.uniforms, INK, { uIW: { value: 1 } }); put(s, amp, h);
    s.vertexShader = 'uniform float uPx, uNear, uIW; uniform vec2 uRes;\n' + s.vertexShader.replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
      { vec3 vn = normalize(normalMatrix * normal); vec4 cn = projectionMatrix * vec4(vn, 0.0); float l = length(cn.xy), k = clamp(uNear / max(gl_Position.w, 1e-3), 0.35, 1.0);
        if (l > 1e-5) gl_Position.xy += cn.xy / l * (uPx * uIW * k) * 2.0 / uRes * gl_Position.w; }`); };
  ink.customProgramCacheKey = () => 'windi' + amp + h; m.userData.ink = ink; windM.set(key, m); return m;
}
// give a mesh made by M() the windy ink line too
export const blow = (mesh) => { if (mesh.children[0] && mesh.material.userData.ink) mesh.children[0].material = mesh.material.userData.ink; return mesh; };
