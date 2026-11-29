// Physical material table + matching Three.js render materials.
import * as THREE from 'three';
import { mulberry32 } from './util.js';

// e0: low-speed coefficient of restitution.
// vc/p: viscoelastic softening — restitution falls as impact speed rises:
//        e(v) = e0 / (1 + (v / vc)^p)
// breakV: impact speed (m/s) above which the object fractures (Infinity = never).
export const PHYS = {
  rubber:   { density: 1100, e0: 0.90, vc: 20, p: 1.4, friction: 0.9, breakV: Infinity, angDamp: 0.25 },
  tennis:   { density: 380,  e0: 0.78, vc: 16, p: 1.3, friction: 0.8, breakV: Infinity, angDamp: 0.30 },
  steel:    { density: 7850, e0: 0.55, vc: 10, p: 1.2, friction: 0.35, breakV: Infinity, angDamp: 0.15 },
  wood:     { density: 650,  e0: 0.42, vc: 9,  p: 1.2, friction: 0.6, breakV: 26, angDamp: 0.4, frags: 3 },
  glass:    { density: 2500, e0: 0.45, vc: 9,  p: 1.2, friction: 0.4, breakV: 17, angDamp: 0.3, frags: 4 },
  concrete: { density: 2300, e0: 0.20, vc: 6,  p: 1.2, friction: 0.85, breakV: 40, angDamp: 0.5, frags: 3 },
};

export function restitution(mat, speed) {
  const m = PHYS[mat];
  return m.e0 / (1 + Math.pow(speed / m.vc, m.p));
}

function canvasTex(size, draw, repeat = 1, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function woodTex() {
  const rng = mulberry32(7);
  return canvasTex(512, (g, s) => {
    g.fillStyle = '#c8955a'; g.fillRect(0, 0, s, s);
    // planks
    const planks = 4;
    for (let i = 0; i < planks; i++) {
      const y = (i * s) / planks;
      g.fillStyle = `hsl(${28 + rng() * 6}, ${48 + rng() * 10}%, ${50 + rng() * 8}%)`;
      g.fillRect(0, y, s, s / planks);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(90,50,20,${0.08 + rng() * 0.15})`;
        g.lineWidth = 1 + rng() * 2;
        g.beginPath();
        const yy = y + rng() * (s / planks);
        g.moveTo(0, yy);
        for (let x = 0; x <= s; x += 32) g.lineTo(x, yy + Math.sin(x * 0.02 + k) * 3 * rng());
        g.stroke();
      }
      g.fillStyle = 'rgba(60,30,10,0.55)'; g.fillRect(0, y, s, 4);
    }
    // frame + brace
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 46; g.strokeRect(23, 23, s - 46, s - 46);
    g.strokeStyle = 'rgba(40,20,5,0.5)'; g.lineWidth = 4; g.strokeRect(46, 46, s - 92, s - 92); g.strokeRect(2, 2, s - 4, s - 4);
    g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4);
    g.fillStyle = '#9a6633'; g.fillRect(-s * 0.68, -22, s * 1.36, 44);
    g.strokeStyle = 'rgba(40,20,5,0.45)'; g.lineWidth = 3; g.strokeRect(-s * 0.68, -22, s * 1.36, 44);
    g.restore();
    // nails
    g.fillStyle = '#444';
    for (const [x, y] of [[23, 23], [s - 23, 23], [23, s - 23], [s - 23, s - 23]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  });
}

function concreteTex() {
  const rng = mulberry32(11);
  return canvasTex(256, (g, s) => {
    g.fillStyle = '#9a9a96'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = 110 + rng() * 80;
      g.fillStyle = `rgba(${v},${v},${v - 4},${0.25 + rng() * 0.3})`;
      g.fillRect(rng() * s, rng() * s, 1 + rng() * 3, 1 + rng() * 3);
    }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(60,60,60,0.5)'; g.beginPath(); g.arc(rng() * s, rng() * s, 1 + rng() * 2.5, 0, 7); g.fill(); }
  });
}

function tennisTex() {
  return canvasTex(512, (g, s) => {
    g.fillStyle = '#d7f03a'; g.fillRect(0, 0, s, s);
    g.strokeStyle = '#f7f7ee'; g.lineWidth = 16;
    g.beginPath();
    for (let x = 0; x <= s; x += 4) { const y = s / 2 + Math.sin((x / s) * Math.PI * 2) * s * 0.18; x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  }, 1);
}

function rubberStripeTex(color) {
  return canvasTex(256, (g, s) => {
    g.fillStyle = color; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.fillRect(0, s * 0.44, s, s * 0.12);
  });
}

const cache = {};
export function renderMaterial(mat, color) {
  const key = mat + ':' + color;
  if (cache[key]) return cache[key];
  let m;
  switch (mat) {
    case 'rubber':
      m = new THREE.MeshPhysicalMaterial({ map: rubberStripeTex(color), roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.9 });
      break;
    case 'tennis':
      m = new THREE.MeshStandardMaterial({ map: tennisTex(), roughness: 0.95 });
      break;
    case 'steel':
      m = new THREE.MeshStandardMaterial({ color: 0xe8ebef, metalness: 1.0, roughness: 0.12, envMapIntensity: 1.4 });
      break;
    case 'wood':
      m = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.72 });
      break;
    case 'glass':
      m = new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, specularIntensity: 1, depthWrite: false, side: THREE.DoubleSide });
      break;
    case 'concrete':
      m = new THREE.MeshStandardMaterial({ map: concreteTex(), roughness: 0.92 });
      break;
  }
  cache[key] = m;
  return m;
}

// Exposed so the lab module can reuse the generator.
export { canvasTex };
