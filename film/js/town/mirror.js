// A real mirror: the set is drawn a second time from behind the glass, with OTHER people standing in it. For "Ten Seconds Early": the reflection is ten seconds ahead of the street.
//   const G = makeMirror(w, h, { y0: share of the glass that is plain window at the bottom, streak }); set.scene.add(G.root) (the glass looks along its own +z)
//   G.draw(set, cam, () => { hide the real ones, pose the early ones; return () => { put everything back } })   -> call it in K.late, after the camera is placed
import * as THREE from 'three';
export function makeMirror(w, h, o = {}) {
  const R = new THREE.WebGLRenderTarget(810, 1440, { type: THREE.HalfFloatType, samples: 4 }), cam2 = new THREE.PerspectiveCamera(), MT = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({ transparent: !!o.clear, uniforms: { tR: { value: R.texture }, uM: { value: MT }, uClear: { value: o.clear || 0 }, uTint: { value: new THREE.Color(...(o.tint || [0.94, 0.98, 1.0])) }, uLift: { value: o.lift ?? 0.03 }, uAsp: { value: w / h }, uStreak: { value: o.streak ?? 0.16 }, uShift: { value: 0 }, uRip: { value: 0 }, uT: { value: 0 }, uRound: { value: o.round ? 1 : 0 } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nuniform mat4 uM; varying vec4 vP; varying vec2 vU; void main(){ vU = uv; vP = uM * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: /* glsl */`#include <common>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D tR; uniform vec3 uTint; uniform float uClear, uLift, uAsp, uStreak, uShift, uRip, uT, uRound; varying vec4 vP; varying vec2 vU;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 q = vP.xy / vP.w; vec2 c = (vU - 0.5) * vec2(uAsp, 1.0); float d = length(vU - 0.5) * 2.0;
        if (uRound > 0.5) { float a = atan(vU.y - 0.5, vU.x - 0.5); if (d > 0.86 + 0.08 * sin(a * 3.0 + 1.0) + 0.05 * sin(a * 5.0 + 2.4)) discard; q += uRip * 0.004 * vec2(sin(d * 26.0 - uT * 9.0), cos(d * 22.0 - uT * 8.0)); }
        vec3 col = clamp(texture2D(tR, q).rgb, 0.0, 8.0) * uTint + uLift;
        float s = c.x * 0.86 - c.y * 0.5 + uShift, b = smoothstep(0.0, 0.012, s + 0.34) * smoothstep(0.0, 0.012, -0.16 - s) + 0.6 * smoothstep(0.0, 0.012, s + 0.10) * smoothstep(0.0, 0.012, -0.045 - s);
        col += uStreak * b; float al = mix(1.0, smoothstep(0.10, 0.40, vU.y) * 0.72 + 0.28, uClear);
        gl_FragColor = vec4(col, al); }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = 2; const root = new THREE.Group(); root.add(m);
  const n = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Vector3(), tg = new THREE.Vector3(), up = new THREE.Vector3(), pl = new THREE.Plane(), v4 = new THREE.Vector4(), q = new THREE.Vector4();
  const refl = (x) => x.sub(p).reflect(n).add(p);
  return { root, mat, draw(set, cam, ahead, t = 0) {
    if (window.DRY || globalThis.REHEARSE) { const b = ahead ? ahead() : null; if (b) b(); return; } // the poses only (rehearsal, arm check)
    const r = window.__R; m.updateWorldMatrix(true, false); cam.updateMatrixWorld(); p.setFromMatrixPosition(m.matrixWorld); n.set(0, 0, 1).transformDirection(m.matrixWorld); c.setFromMatrixPosition(cam.matrixWorld); if (c.clone().sub(p).dot(n) <= 0) return;
    cam.getWorldDirection(tg).add(c); up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(n); cam2.position.copy(refl(c)); cam2.up.copy(up); cam2.lookAt(refl(tg)); cam2.near = cam.near; cam2.far = cam.far; cam2.updateMatrixWorld(); cam2.projectionMatrix.copy(cam.projectionMatrix);
    MT.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
    pl.setFromNormalAndCoplanarPoint(n, p).applyMatrix4(cam2.matrixWorldInverse); v4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam2.projectionMatrix.elements; // nothing between the glass and the camera behind it
    q.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(q)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w;
    cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert(); mat.uniforms.uT.value = t; const back = ahead ? ahead() : null; m.visible = false; const old = r.getRenderTarget(); r.setRenderTarget(R); r.clear(); r.render(set.scene, cam2); r.setRenderTarget(old); m.visible = true; if (back) back();
  } };
}
