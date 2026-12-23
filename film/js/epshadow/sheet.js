// Cast sheet and set checks: EP=shadow EXTRA=sheet=1 ... stills 0.5 1.5 ... (each second is one picture)
import * as THREE from 'three';
import { makePerson, makeShade, gait, LOOKS } from './kids.js';
import { makePiano, makeTruck, makeDonut, makeCat, makeDuck, makeBench } from './props.js';
import { setInk } from './../epgranny/toon3d.js';
const V = (...a) => new THREE.Vector3(...a);
export function sheetShots() {
  const P = {}; let pr;
  const aim = (cam, p, q, fov = 35) => { cam.position.set(...p); cam.up.set(0, 1, 0); cam.lookAt(V(...q)); cam.fov = fov; cam.updateProjectionMatrix(); };
  const cast = (w, set, ids) => { for (const k in P) P[k].root.removeFromParent(); for (const id of ids) { P[id] ||= makePerson(id); w[set].scene.add(P[id].root); } };
  const R = { aces: 0, split: 0, bloom: 0.25, thresh: 1.0, vignette: 0.25, grain: 0.02, contrast: 1.03, bars: 0 };
  const S = [
    (w, t, k, cam) => { cast(w, 'town', ['big', 'milo']); w.town.L.mood('day'); w.town.L.sunAt(2.4, 45, V(0, 0, 0), 4); P.big.pose({ at: [0.42, 0, 0], ry: 0 }); P.big.face({ mouth: 'smile', look: [0, 0] }); P.milo.pose({ at: [-0.42, 0, 0], ry: 0, hand: { [-1]: [-0.4, 1.05, 0.12] }, curl: { [-1]: 0 } }); P.milo.face({ mouth: 'grin' }); aim(cam, [0, 1.0, 5.0], [0, 0.78, 0], 24); },
    (w, t, k, cam) => { cast(w, 'town', ['big', 'milo']); w.town.L.mood('day'); w.town.L.sunAt(2.4, 45, V(0, 0, 0), 4); P.big.pose({ at: [0.42, 0, 0], ry: 2.4 }); P.big.face({}); P.milo.pose({ at: [-0.42, 0, 0], ry: 3.5 }); P.milo.face({}); aim(cam, [0, 1.0, 5.0], [0, 0.78, 0], 24); },
    (w, t, k, cam) => { cast(w, 'town', ['man', 'old', 'lady', 'baker']); w.town.L.mood('day'); w.town.L.sunAt(2.4, 45, V(0, 0, 0), 5); ['man', 'old', 'lady', 'baker'].forEach((id, i) => { P[id].pose({ at: [(i - 1.5) * 0.85, 0, 0], ry: 0 }); P[id].face({ mouth: 'smile' }); }); aim(cam, [0, 1.3, 9.0], [0, 1.0, 0], 24); },
    (w, t, k, cam) => { cast(w, 'town', ['big', 'milo']); w.town.L.mood('day'); w.town.L.sunAt(2.4, 45, V(0, 0, 0), 4); P.big.pose({ ...gait(P.big, 0.1, { run: 1, stride: 0.95 }), at: [0, 0, 0.8], ry: 1.2 }); P.big.face({ mouth: 'yell', big: 1.2, pupil: 0.7, brow: -0.7 }); P.milo.pose({ ...gait(P.milo, 0.6, { run: 1, stride: 0.7 }), at: [-0.3, 0, -0.8], ry: 1.2 }); P.milo.face({ mouth: 'wobble', tear: 0.6, wet: 1, brow: -0.8, worry: 0.6 }); aim(cam, [0, 1.0, 5.6], [0, 0.78, 0], 26); },
    (w, t, k, cam) => { cast(w, 'town', []); w.town.L.mood('dawn'); w.town.L.sunAt(Math.PI - 0.25, 13, V(0, 0, 0), 16); aim(cam, [2.6, 3.2, 17], [-1.5, 2.2, -14], 50); },
    (w, t, k, cam) => { cast(w, 'bridge', ['big', 'milo']); w.bridge.reset(); w.bridge.mood('sunset'); w.bridge.L.sunAt(-Math.PI / 2 + 0.2, 10, V(0, 0, 0), 9); P.big.pose({ at: [1, 0, 0], ry: -1.57 }); P.milo.pose({ at: [-1, 0, 0], ry: -1.57 }); P.big.face({}); P.milo.face({}); P.big.shade(false); aim(cam, [9, 3.4, 5.5], [-3, 0.6, 0], 50); },
    (w, t, k, cam) => { cast(w, 'town', []); pr ||= { p: makePiano(), t: makeTruck(), d: makeDonut(), c: makeCat(), k: makeDuck(), b: makeBench() }; const s = w.town.scene; s.add(pr.p.root, pr.t.root, pr.d, pr.c.root, pr.k.root, pr.b); w.town.L.mood('day'); w.town.L.sunAt(2.0, 45, V(0, 0, 0), 9); pr.p.hang(1); pr.p.root.position.set(-2.3, 0.3, 0); pr.p.root.rotation.y = 0.5; pr.t.root.position.set(1.8, 0, -2); pr.t.root.rotation.y = -0.5; pr.d.position.set(-0.2, 0.5, 2.6); pr.c.root.position.set(-1.6, 0, 4); pr.c.pose(t); pr.k.root.position.set(1.9, 0, 4); pr.b.position.set(-2.2, 0, 2.4); aim(cam, [0, 3.6, 11.5], [0, 1.3, 0], 38); },
  ];
  return S.map((run, i) => ({ t0: i, t1: i + 1, name: 'sheet' + i, set: i === 5 ? 'bridge' : 'town', run: (w, t, k, cam) => { setInk(5, 4); run(w, t, k, cam); return R; } }));
}
