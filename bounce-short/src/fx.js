// Impact effects evaluated analytically from simulation time (so slow motion,
// freeze-frames and motion-blur sub-frames are all consistent):
// dust bursts, ground shockwaves, glowing scale rings and an "old size" ghost.
import * as THREE from 'three';
import { PT } from './sim.js';
import { mulberry32, clamp } from './util.js';

export const LEVEL_COLORS = ['#ff3b5c', '#ff8a1f', '#ffd21f', '#2fd06a', '#1fb6ff', '#7a5cff', '#ff4fd8'];

const VERT = `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying float vA; varying vec3 vC; uniform float uScale;
void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = min(aSize*uScale/-mv.z, 900.0); vA=aAlpha; vC=aColor; }`;
const FRAG = `varying float vA; varying vec3 vC; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; if(r>1.0) discard; gl_FragColor=vec4(vC, pow(1.0-r,1.5)*vA); }`;

export class FX {
  constructor(scene, impacts) {
    this.impacts = impacts;
    // pre-generate particle parameters per impact
    const CAP = 6000;
    this.parts = [];
    impacts.forEach((im, k) => {
      const rng = mulberry32(100 + k);
      const n = im.final ? 900 : 70 + 45 * im.level;
      const S = im.rNew;
      for (let i = 0; i < n && this.parts.length < CAP; i++) {
        const big = rng() < 0.75;
        this.parts.push({
          k, ang: rng() * Math.PI * 2, rho0: S * (0.15 + 0.5 * rng()) * (im.final ? 1.2 : 1),
          v: S * (big ? 1.6 + 3.4 * rng() : 3 + 6 * rng()) * (im.final ? 1.4 : 1), vy: S * (big ? 0.25 + 1.0 * rng() : 0.6 + 1.5 * rng()),
          kd: big ? 2.2 : 3.2, life: (big ? 1.3 : 0.7) + 1.3 * rng(), size: S * (big ? 0.22 + 0.32 * rng() : 0.05 + 0.06 * rng()), grow: big ? 2.5 : 0.5,
          shade: 0.86 + 0.18 * rng(), alpha: big ? 0.34 + 0.2 * rng() : 0.8,
        });
      }
    });
    const n = this.parts.length;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { uScale: { value: 1000 } } });
    this.points = new THREE.Points(geo, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 4;
    scene.add(this.points);

    // shockwave rings, scale rings, ghosts (one per impact)
    const ringTex = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 4;
      const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 256, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.65)'); gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 4);
      return new THREE.CanvasTexture(c);
    })();
    this.waves = impacts.map(() => {
      const geo = new THREE.RingGeometry(0.0, 1, 96, 1);
      // radial UVs so the gradient runs inner → outer
      const uv = geo.attributes.uv, p = geo.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.hypot(p.getX(i), p.getY(i)), 0.5);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; scene.add(m); return m;
    });
    this.rings = impacts.map((im) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 12, 128), new THREE.MeshBasicMaterial({ color: LEVEL_COLORS[im.level % 7], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m);
      const m2 = m.clone(); m2.material = m.material.clone(); m2.rotation.set(Math.PI / 2 + 0.5, 0.3, 0); scene.add(m2);
      return [m, m2];
    });
    const ghostMat = () => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform float uA; uniform vec3 uC; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.0-abs(dot(vN,vV)),2.5); gl_FragColor=vec4(uC*(f*1.4+0.06), 1.0)*uA; }',
    });
    this.ghosts = impacts.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), ghostMat()); m.visible = false; scene.add(m); return m; });
  }

  setScale(s) { this.mat.uniforms.uScale.value = s; }

  update(s, ballPos) {
    // particles
    const P = this.parts;
    for (let i = 0; i < P.length; i++) {
      const q = P[i], im = this.impacts[q.k];
      const a = s - im.s;
      if (a <= 0 || a >= q.life) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      const f = (1 - Math.exp(-q.kd * a)) / q.kd;
      const rr = q.rho0 + q.v * f;
      this.pos[i * 3] = im.pos[0] + Math.cos(q.ang) * rr;
      this.pos[i * 3 + 1] = PT + 0.03 + q.vy * f;
      this.pos[i * 3 + 2] = im.pos[2] + Math.sin(q.ang) * rr;
      const t = a / q.life;
      this.size[i] = q.size * (1 + q.grow * t);
      this.alpha[i] = q.alpha * Math.min(1, a / 0.04) * Math.pow(1 - t, 1.3);
      this.col[i * 3] = 0.96 * q.shade; this.col[i * 3 + 1] = 0.92 * q.shade; this.col[i * 3 + 2] = 0.84 * q.shade;
    }
    const g = this.points.geometry;
    for (const k of ['position', 'aColor', 'aSize', 'aAlpha']) g.attributes[k].needsUpdate = true;

    this.impacts.forEach((im, k) => {
      const a = s - im.s;
      // ground shockwave
      const w = this.waves[k], WL = im.final ? 1.0 : 0.7;
      w.visible = a > 0 && a < WL;
      if (w.visible) {
        const e = 1 - Math.pow(1 - a / WL, 3);
        const rad = im.rNew * (0.5 + (im.final ? 4.2 : 3.4) * e);
        w.scale.setScalar(rad); w.position.set(im.pos[0], PT + 0.015 + 0.002 * k, im.pos[2]);
        w.material.opacity = 0.85 * Math.pow(1 - a / WL, 1.4);
      }
      // glowing scale rings expanding from old to new size around the ball
      const RL = 0.5;
      const [r1, r2] = this.rings[k];
      const vis = !im.final && a > 0 && a < RL;
      r1.visible = r2.visible = vis;
      if (vis) {
        const e = 1 - Math.pow(1 - a / RL, 2);
        const rad = im.rOld + (im.rNew * 1.45 - im.rOld) * e;
        for (const r of [r1, r2]) { r.scale.set(rad, rad, rad * 1.5); r.position.copy(ballPos); r.material.opacity = Math.pow(1 - a / RL, 1.2); }
      }
      // ghost of the previous size, anchored at the contact point
      const gh = this.ghosts[k], GL = 0.6;
      gh.visible = !im.final && a > 0 && a < GL;
      if (gh.visible) {
        gh.scale.setScalar(im.rOld);
        gh.position.set(im.pos[0], PT + im.rOld, im.pos[2]);
        gh.material.uniforms.uA.value = 0.75 * (1 - a / GL);
      }
    });
  }
}
