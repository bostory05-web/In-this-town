// Studio for the perfect-fit station: pastel backdrop, satin plates with the exact
// chamfered hole (same mesh as the physics), glossy plastic pieces and a gripper.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { plateMesh } from './shapes.js';
import { PLATE, PIECE_H } from './sim.js';

export function buildScene(renderer, stations) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd6cbc0);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8ab9e, 0.32));
  const key = new THREE.DirectionalLight(0xfff8f0, 3.4);
  key.position.set(-0.9, 2.4, 1.3); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004; key.shadow.radius = 5;
  const sc = key.shadow.camera; sc.left = -0.9; sc.right = 0.9; sc.top = 0.9; sc.bottom = -0.9; sc.near = 0.5; sc.far = 6;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1e6, 0.9); rim.position.set(1.2, 1.0, -1.5); scene.add(rim);

  // backdrop: soft curved sweep behind and below the plate (tinted per station)
  const backMat = new THREE.MeshStandardMaterial({ color: 0xf1e9e1, roughness: 0.95 });
  const back = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 6, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfc3b7, roughness: 0.95, side: THREE.BackSide }));
  back.position.set(0, -1, 0); back.receiveShadow = true; scene.add(back);
  const backColor = back.material.color;

  // plates
  const plates = stations.map((st) => {
    const m = plateMesh(st.hole, PLATE);
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
    g.setIndex(new THREE.BufferAttribute(m.indices, 1));
    g = g.toNonIndexed(); g.computeVertexNormals();
    const tint = new THREE.Color(st.color).lerp(new THREE.Color(0xffffff), 0.38);
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: tint, roughness: 0.55, metalness: 0, side: THREE.DoubleSide }));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
    return mesh;
  });

  // pieces: extruded outline with a small bevel for highlights (rotated so the extrusion is +y)
  const pieces = stations.map((st) => {
    const shape = new THREE.Shape(st.outline.map((p) => new THREE.Vector2(p[0], p[1])));
    const bev = 0.0025;
    const g = new THREE.ExtrudeGeometry(shape, { depth: PIECE_H - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.8, bevelOffset: -bev * 0.8, bevelSegments: 3, curveSegments: 48 });
    g.rotateX(-Math.PI / 2); g.translate(0, -(PIECE_H - 2 * bev) / 2, 0);
    const mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(st.color).multiplyScalar(0.92), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18, sheen: 0 }));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
    return mesh;
  });

  // gripper: thin rod with two fingers that hold the piece before release
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 1, roughness: 0.3 });
  const gripper = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 16), steel); rod.position.y = 0.6; gripper.add(rod);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.4 })); gripper.add(hub);
  const fingers = [-1, 1].map((sgn) => { const f = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.05, 0.02), steel); f.position.set(sgn * 0.02, -0.03, 0); gripper.add(f); return f; });
  gripper.traverse((o) => { o.castShadow = true; });
  scene.add(gripper);

  return { scene, plates, pieces, gripper, fingers, backColor };
}
