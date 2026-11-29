// Particle effects: impact dust, sparks, glass glitter, splinters.
// Particles advance in *simulation* time so slow motion / freeze apply to them.
import * as THREE from 'three';
import { PT, PLATFORM } from './constants.js';
import { mulberry32 } from './util.js';

const VERT = `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
varying float vAlpha; varying vec3 vColor;
uniform float uScale;
void main(){
  vec4 mv = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
  vAlpha = aAlpha; vColor = aColor;
}`;
const FRAG = `
varying float vAlpha; varying vec3 vColor; uniform float uSoft;
void main(){
  vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float a = mix(1.0 - step(1.0, r), pow(1.0 - r, 1.6), uSoft);
  gl_FragColor = vec4(vColor, a * vAlpha);
}`;

class Points {
  constructor(scene, cap, additive, soft) {
    this.cap = cap; this.n = 0;
    this.pos = new Float32Array(cap * 3); this.vel = new Float32Array(cap * 3);
    this.col = new Float32Array(cap * 3); this.size = new Float32Array(cap); this.alpha = new Float32Array(cap);
    this.life = new Float32Array(cap); this.maxLife = new Float32Array(cap); this.size0 = new Float32Array(cap);
    this.grow = new Float32Array(cap); this.drag = new Float32Array(cap); this.gk = new Float32Array(cap); this.a0 = new Float32Array(cap);
    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3); this.aPos.setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 3); this.aSize = new THREE.BufferAttribute(this.size, 1); this.aAlpha = new THREE.BufferAttribute(this.alpha, 1);
    geo.setAttribute('position', this.aPos); geo.setAttribute('aColor', this.aCol); geo.setAttribute('aSize', this.aSize); geo.setAttribute('aAlpha', this.aAlpha);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: 1000 }, uSoft: { value: soft } },
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);
  }
  spawn(p, v, color, size, life, opts = {}) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.pos.set([p.x, p.y, p.z], i * 3); this.vel.set([v.x, v.y, v.z], i * 3);
    this.col.set(color, i * 3);
    this.size0[i] = size; this.size[i] = size; this.life[i] = 0; this.maxLife[i] = life;
    this.grow[i] = opts.grow ?? 0; this.drag[i] = opts.drag ?? 0; this.gk[i] = opts.gk ?? 0; this.a0[i] = opts.alpha ?? 1;
    this.alpha[i] = this.a0[i];
  }
  update(dt, g) {
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      this.life[i] += dt;
      if (this.life[i] >= this.maxLife[i]) continue;
      const d = Math.exp(-this.drag[i] * dt);
      let vx = this.vel[i * 3] * d, vy = this.vel[i * 3 + 1] * d - g * this.gk[i] * dt, vz = this.vel[i * 3 + 2] * d;
      let x = this.pos[i * 3] + vx * dt, y = this.pos[i * 3 + 1] + vy * dt, z = this.pos[i * 3 + 2] + vz * dt;
      const onPlat = Math.abs(x) < PLATFORM / 2 && Math.abs(z) < PLATFORM / 2;
      const floorY = onPlat ? PT : 0;
      if (y < floorY + 0.005) { y = floorY + 0.005; vy = -vy * 0.3; vx *= 0.6; vz *= 0.6; }
      const t = this.life[i] / this.maxLife[i];
      // compact in place
      this.pos[j * 3] = x; this.pos[j * 3 + 1] = y; this.pos[j * 3 + 2] = z;
      this.vel[j * 3] = vx; this.vel[j * 3 + 1] = vy; this.vel[j * 3 + 2] = vz;
      this.col[j * 3] = this.col[i * 3]; this.col[j * 3 + 1] = this.col[i * 3 + 1]; this.col[j * 3 + 2] = this.col[i * 3 + 2];
      this.life[j] = this.life[i]; this.maxLife[j] = this.maxLife[i]; this.size0[j] = this.size0[i];
      this.grow[j] = this.grow[i]; this.drag[j] = this.drag[i]; this.gk[j] = this.gk[i]; this.a0[j] = this.a0[i];
      this.size[j] = this.size0[j] * (1 + this.grow[j] * t);
      this.alpha[j] = this.a0[j] * (t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.92) ;
      j++;
    }
    this.n = j;
    this.points.geometry.setDrawRange(0, this.n);
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aSize.needsUpdate = this.aAlpha.needsUpdate = true;
  }
  setScale(s) { this.mat.uniforms.uScale.value = s; }
}

const DUST = { wood: [0.62, 0.47, 0.32], concrete: [0.66, 0.66, 0.64], glass: [0.85, 0.92, 1.0], rubber: [0.72, 0.72, 0.74], tennis: [0.75, 0.78, 0.6], steel: [0.6, 0.62, 0.65], static: [0.7, 0.72, 0.75] };

export class Effects {
  constructor(scene, seed = 1) {
    this.rng = mulberry32(seed * 131 + 7);
    this.dust = new Points(scene, 9000, false, 1);
    this.spark = new Points(scene, 5000, true, 0.6);
    this.glint = new Points(scene, 5000, true, 0.2);
  }
  setScale(s) { this.dust.setScale(s); this.spark.setScale(s); this.glint.setScale(s); }

  impact(info, gMul) {
    const r = this.rng, E = info.energy, p = info.point;
    const mat = info.matA !== 'static' ? info.matA : info.matB;
    const other = info.matA === 'static' ? info.matB : info.matB === 'static' ? 'static' : info.matB;
    // dust ring: amount scales with log of impact energy
    const n = Math.min(70, Math.floor(Math.max(0, Math.log10(E + 1) - 1.2) * 16));
    const spd = Math.min(6, 0.4 + Math.sqrt(info.speed) * 0.35);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, s = spd * (0.4 + r() * 0.8);
      const c = DUST[mat] || DUST.static;
      const sh = 0.85 + r() * 0.25;
      this.dust.spawn({ x: p.x + Math.cos(a) * 0.05, y: p.y + 0.02 + r() * 0.05, z: p.z + Math.sin(a) * 0.05 },
        { x: Math.cos(a) * s, y: r() * s * 0.35, z: Math.sin(a) * s },
        [c[0] * sh, c[1] * sh, c[2] * sh], 0.05 + r() * 0.07, 0.8 + r() * 1.4,
        { grow: 3 + r() * 3, drag: 2.6, gk: 0.002 * Math.sqrt(gMul), alpha: 0.32 + r() * 0.2 });
    }
    // sparks for metal impacts at speed
    if ((mat === 'steel' || other === 'steel') && info.speed > 9) {
      const m = Math.min(90, Math.floor(info.speed * 1.3));
      for (let i = 0; i < m; i++) {
        const a = r() * Math.PI * 2, el = r() * 0.9, s = (2 + r() * 6) * Math.min(3, info.speed / 15);
        this.spark.spawn({ x: p.x, y: p.y + 0.02, z: p.z }, { x: Math.cos(a) * Math.cos(el) * s, y: Math.sin(el) * s, z: Math.sin(a) * Math.cos(el) * s },
          [1.0, 0.55 + r() * 0.35, 0.18 + r() * 0.2], 0.018 + r() * 0.02, 0.18 + r() * 0.4, { drag: 0.5, gk: 1, alpha: 1 });
      }
    }
  }

  shatter(br, gMul) {
    const r = this.rng, p = br.point, mat = br.obj.mat, s = br.info.speed;
    const c = DUST[mat];
    const n = mat === 'glass' ? 40 : 130;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = (0.5 + r() * 2.5) * Math.min(4, s / 15);
      this.dust.spawn({ x: p.x + (r() - 0.5) * br.size, y: Math.max(PT + 0.02, p.y + (r() - 0.5) * br.size), z: p.z + (r() - 0.5) * br.size },
        { x: Math.cos(a) * sp, y: r() * sp * 0.6, z: Math.sin(a) * sp }, [c[0], c[1], c[2]], 0.07 + r() * 0.1, 1.2 + r() * 1.6,
        { grow: 3.5, drag: 2.2, gk: 0.002 * Math.sqrt(gMul), alpha: mat === 'glass' ? 0.18 : 0.45 });
    }
    // flying chips / glints (fall with real gravity)
    const m = mat === 'glass' ? 220 : 120;
    for (let i = 0; i < m; i++) {
      const a = r() * Math.PI * 2, el = r() * 1.0, sp = (1 + r() * 5) * Math.min(4, s / 15);
      const col = mat === 'glass' ? [0.75, 0.9, 1.0] : mat === 'wood' ? [0.55, 0.36, 0.18] : [0.55, 0.55, 0.53];
      const target = mat === 'glass' ? this.glint : this.dust;
      target.spawn({ x: p.x, y: p.y, z: p.z }, { x: Math.cos(a) * Math.cos(el) * sp, y: Math.sin(el) * sp, z: Math.sin(a) * Math.cos(el) * sp },
        col, mat === 'glass' ? 0.02 + r() * 0.02 : 0.025 + r() * 0.03, 0.4 + r() * 0.8, { drag: 0.4, gk: 1, alpha: mat === 'glass' ? 0.9 : 1 });
    }
  }

  update(dt, g) { this.dust.update(dt, g); this.spark.update(dt, g); this.glint.update(dt, g); }
}
