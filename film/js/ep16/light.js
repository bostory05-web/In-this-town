// Ep16: real light on the flat toon cards (the animation upgrade). The crew are camera-facing cards with an unlit
// (MeshBasic) material, so at night they glowed like stickers. litCard() teaches a card's material three things, all
// in world space so a card lights correctly wherever it stands:
//   - ambient: the night's colour and how dark it is (uAmb)
//   - up to four point lights (a lantern in a hand, the stern lantern, Saint Elmo's blue fire, lightning): each a
//     position, a reach in metres and a colour; the light falls off smoothly with distance (uLP / uLC)
//   - a rim: a thin bright edge on the side the rim light comes from (lightning behind them, the moon in the fog),
//     found from the drawing's own outline (where the alpha ends a few texels toward the light)
// Everything else (the ink, the colours, the mouths) stays the drawing: lit = drawing x light + rim. One uniform set
// is shared by every lit card, so a shot sets the light once (setLight) and every card in it agrees.
import * as THREE from 'three';

export const LU = {
  uAmb: { value: new THREE.Color(1, 1, 1) },
  uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) },   // xyz, reach (0 = off)
  uLC: { value: [0, 1, 2, 3].map(() => new THREE.Color(0, 0, 0)) },
  uRimDir: { value: new THREE.Vector2(0, 0) },   // texel step toward the rim light (uv units; 0 = no rim)
  uRimCol: { value: new THREE.Color(0, 0, 0) },
  uLit: { value: 0 },                            // 0: the plain drawing (day scenes), 1: lit
};

// install the lighting on a toon / prop card (toon.js me.card, or toonprops propCard's mesh): call once
export function litCard(mesh) {
  const m = mesh.material;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform vec3 uAmb; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform vec2 uRimDir; uniform vec3 uRimCol; uniform float uLit;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      if (uLit > 0.5) {
        vec3 Ls = uAmb;
        for (int i = 0; i < 4; i++) { if (uLP[i].w <= 0.0) continue; float d = distance(vWP, uLP[i].xyz); float k = clamp(1.0 - d / uLP[i].w, 0.0, 1.0); Ls += uLC[i] * k * k * (3.0 - 2.0 * k); }
        float rim = 0.0;
        if (dot(uRimDir, uRimDir) > 0.0) {
          float a0 = sampledDiffuseColor.a, ao = 0.0;
          for (int j = 1; j <= 4; j++) ao += texture2D(map, vMapUv + uRimDir * float(j)).a;
          rim = clamp(a0 - ao * 0.25, 0.0, 1.0);
        }
        diffuseColor.rgb = diffuseColor.rgb * Ls + uRimCol * rim * a0rim(sampledDiffuseColor.a);
      }`)
      .replace('void main() {', 'float a0rim(float a) { return smoothstep(0.3, 0.9, a); }\nvoid main() {');
  };
  m.customProgramCacheKey = () => 'ep16lit';
  m.needsUpdate = true;
}

// set the light for this frame. o: { amb: [r,g,b], lights: [{p: Vector3 (world), r, col: [r,g,b]}...], rim: {dir: [x,y]
// (screen direction toward the rim light, any length), col: [r,g,b], w: texels at 1000 px} }; null = plain drawings
export function setLight(o) {
  if (!o) { LU.uLit.value = 0; return; }
  LU.uLit.value = 1; LU.uAmb.value.setRGB(...(o.amb || [1, 1, 1]));
  for (let i = 0; i < 4; i++) {
    const L = (o.lights || [])[i];
    if (L && L.r > 0) { LU.uLP.value[i].set(L.p.x, L.p.y, L.p.z, L.r); LU.uLC.value[i].setRGB(...L.col); } else LU.uLP.value[i].set(0, 0, 0, 0);
  }
  const r = o.rim;
  if (r && r.col) { const d = Math.hypot(r.dir[0], r.dir[1]) || 1, w = (r.w ?? 3) / 1000; LU.uRimDir.value.set(r.dir[0] / d * w, r.dir[1] / d * w); LU.uRimCol.value.setRGB(...r.col); }
  else { LU.uRimDir.value.set(0, 0); LU.uRimCol.value.setRGB(0, 0, 0); }
}
