// Shared toon materials and static merging: a house of 60 pieces becomes a few draw calls. Groups with userData.live stay apart.
import * as THREE from 'three';
import { toon as toon0 } from '../epgranny/toon3d.js';
const cache = new Map();
export function toon(color, o) { if (o) return toon0(color, o); if (!cache.has(color)) cache.set(color, toon0(color)); return cache.get(color); }
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), G = new Map(), gone = [];
  const walk = (o) => { if (o !== root && o.userData.live) return; if (o.isMesh && !o.isInstancedMesh) { const k = o.material.uuid + o.castShadow + o.receiveShadow; if (!G.has(k)) G.set(k, []); G.get(k).push(o); } o.children.forEach(walk); };
  walk(root);
  for (const L of G.values()) {
    let nv = 0, ni = 0; for (const o of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let v = 0, q = 0; const a = new THREE.Vector3(), nm = new THREE.Matrix3(), m = new THREE.Matrix4();
    for (const o of L) { m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m); const g = o.geometry, A = g.attributes, n = A.position.count, flip = m.determinant() < 0;
      for (let i = 0; i < n; i++) { a.fromBufferAttribute(A.position, i).applyMatrix4(m).toArray(P, (v + i) * 3); a.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(N, (v + i) * 3); if (A.uv) { U[(v + i) * 2] = A.uv.getX(i); U[(v + i) * 2 + 1] = A.uv.getY(i); } }
      const c = g.index ? g.index.count : n; for (let i = 0; i < c; i++) { const j = flip ? (i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1) : i; I[q + i] = v + (g.index ? g.index.getX(j) : j); } v += n; q += c; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const o = new THREE.Mesh(g, L[0].material); o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; gone.push(...L); L.out = o;
  }
  for (const o of gone) o.removeFromParent();
  for (const L of G.values()) root.add(L.out);
  return root;
}
