// Cel-shaded 3D cartoon look for the Shorts (the reference video's style): a 3-step toon ramp,
// black ink outlines (an inverted hull pushed out a few pixels in screen space) and drawn canvas textures.
import * as THREE from 'three';

let GRAD = null;
export function gradMap() {
  if (GRAD) return GRAD;
  const v = [118, 196, 255]; // shadow, mid, lit (linear multipliers on the base colour)
  const d = new Uint8Array(v.flatMap((x) => [x, x, x, 255]));
  GRAD = new THREE.DataTexture(d, v.length, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.generateMipmaps = false; GRAD.needsUpdate = true;
  return GRAD;
}

export function toon(color, o = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), ...o });
}

// One shared set of outline uniforms: uPx is the line width in pixels at full strength, uNear the camera
// distance under which the line is full width (farther things get thinner lines, down to 35%).
export const INK = { uBias: { value: 0 }, uPx: { value: 6 }, uRes: { value: new THREE.Vector2(1080, 1920) }, uNear: { value: 4 }, uBig: { value: 0 } };
const inkMats = new Map();
export function inkMat(w = 1, color = 0x1b1022, b = 1) {
  const key = `${w}|${color}|${b}`;
  if (inkMats.has(key)) return inkMats.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, INK, { uW: { value: w } });
    s.vertexShader = 'uniform float uPx, uNear, uW, uBias, uBig; uniform vec2 uRes; varying float vFar;\n' + s.vertexShader.replace('#include <project_vertex>', /* glsl */`#include <project_vertex>
      { vec3 vn = normalize(normalMatrix * normal); vec4 cn = projectionMatrix * vec4(vn, 0.0);
        float l = length(cn.xy); vFar = smoothstep(7.0, 26.0, gl_Position.w) * min(1.0, uBias * 1000.0) * (1.0 - uBig * smoothstep(38.0, 46.0, gl_Position.w));
        float k = clamp(uNear / max(gl_Position.w, 1e-3), 0.35, 1.0); k = mix(k, 0.8, uBig * smoothstep(38.0, 46.0, gl_Position.w));
        if (l > 1e-5) gl_Position.xy += cn.xy / l * (uPx * uW * k) * 2.0 / uRes * gl_Position.w;
        #ifndef USE_LOGDEPTHBUF
        if (uBias > 0.0 && gl_Position.w > 0.25) { float vz = mvPosition.z - uBias * ${(b || 1).toFixed(2)} * (1.0 + 0.12 * gl_Position.w); gl_Position.z = (projectionMatrix[2][2] * vz + projectionMatrix[3][2]) / -vz * gl_Position.w; } // the line sits a little behind its shape: no slivers where shapes cross (not for corners beside or behind the camera: dividing by ~0 threw the line of a long kerb over the road)
        #endif
      }`);
    s.fragmentShader = 'varying float vFar;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.22, 0.40), vFar * 0.75);'); // far lines soften, so they do not sparkle
  };
  m.customProgramCacheKey = () => `ink${w}|${b}`;
  inkMats.set(key, m);
  return m;
}

// Mesh helper: M(geometry, material, {ink, pos, rot, scale, shadow, parent})
export function M(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.pos) m.position.set(...o.pos);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale !== undefined) Array.isArray(o.scale) ? m.scale.set(...o.scale) : m.scale.setScalar(o.scale);
  m.castShadow = o.shadow ?? true; m.receiveShadow = o.receive ?? true;
  if (o.ink !== 0) { const h = new THREE.Mesh(geo, inkMat(o.ink ?? 1, o.inkColor, o.inkBack)); h.castShadow = false; h.receiveShadow = false; m.add(h); }
  if (o.parent) o.parent.add(m);
  return m;
}

// A canvas texture (sRGB) drawn by fn(ctx, w, h).
export function canvasTex(w, h, fn, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}

// Place a mesh whose length runs along local +Y between two points (for limbs, sticks, needles).
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function between(mesh, a, b, baseLen = 1) {
  _d.subVectors(b, a); const L = _d.length();
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_up, _d.normalize());
  mesh.scale.set(1, L / baseLen, 1);
  return L;
}

// Analytic two-bone IK: from root a to target t with bone lengths l1, l2; the elbow bends toward `pole`.
export function ik2(a, t, l1, l2, pole) {
  const d = new THREE.Vector3().subVectors(t, a); let L = d.length();
  const maxL = (l1 + l2) * 0.999; if (L > maxL) { d.multiplyScalar(maxL / L); L = maxL; }
  const end = a.clone().add(d);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hgt = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  const dir = d.clone().normalize();
  const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const elbow = a.clone().add(dir.multiplyScalar(x)).add(p.multiplyScalar(hgt));
  return { elbow, end };
}

// A lathe from (radius, height) pairs, front (+z) at u = 0.5 so a texture's centre faces forward.
export function lathe(pts, seg = 40) {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI, Math.PI * 2);
}

// Call once per frame from a shot: line width in real pixels, scaled with the render size (6 px at 1080 wide).
const QS = new URLSearchParams(location.search), RW = +(QS.get('w') || 1080), RH = +(QS.get('h') || 1920);
export function setInk(px = 6, near = 4, bias = 0) { INK.uBias.value = bias; INK.uRes.value.set(RW, RH); INK.uPx.value = px * RW / 1080; INK.uNear.value = near; }
