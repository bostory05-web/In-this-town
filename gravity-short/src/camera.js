// Cinematic camera: shot functions from the timeline, smoothing for tracking
// shots, hard cuts, and trauma-based camera shake for big impacts.
import * as THREE from 'three';
import { noise1, clamp } from './util.js';

export class CameraDirector {
  constructor(camera) {
    this.cam = camera;
    this.pos = new THREE.Vector3();
    this.tgt = new THREE.Vector3();
    this.fov = 45;
    this.shotId = null;
    this.trauma = 0;
    this.time = 0;
  }

  addTrauma(x) { this.trauma = clamp(this.trauma + x, 0, 1); }

  update(shotId, shot, dt, videoTime, shakeEnabled = true) {
    const cut = shotId !== this.shotId;
    this.shotId = shotId;
    const k = shot.smooth ? 1 - Math.exp(-dt / shot.smooth) : 1;
    if (cut || k >= 1) { this.pos.copy(shot.pos); this.tgt.copy(shot.target); this.fov = shot.fov; }
    else { this.pos.lerp(shot.pos, k); this.tgt.lerp(shot.target, k); this.fov += (shot.fov - this.fov) * k; }

    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    const s = shakeEnabled ? this.trauma * this.trauma : 0;
    const t = videoTime * 22;
    const off = new THREE.Vector3(noise1(t, 1), noise1(t, 2), noise1(t, 3)).multiplyScalar(0.11 * s);
    this.cam.position.copy(this.pos).add(off);
    this.cam.lookAt(this.tgt.clone().add(off.multiplyScalar(0.5)));
    this.cam.rotateZ(noise1(t, 4) * 0.035 * s + (shot.roll || 0));
    if (Math.abs(this.cam.fov - this.fov) > 1e-4) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
    this.time = videoTime;
    return cut;
  }
}

// Helpers for building shots.
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function orbit(center, radius, angleDeg, height) {
  const a = (angleDeg * Math.PI) / 180;
  return new THREE.Vector3(center.x + Math.sin(a) * radius, height, center.z + Math.cos(a) * radius);
}
