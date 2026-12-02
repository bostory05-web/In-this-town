// Browser entry: one fixed side camera; every frame rebuilds the liquid surface
// from the recorded particles. No text anywhere.
import * as THREE from 'three';
import { buildScene } from './scene.js';
import { Surface } from './mc.js';

const W = 1080, H = 1920, FPS = 30, XFADE = 9;
let meta, renderer, S, camera, surface, out, outG, prev, prevG;
const stages = []; // cached stage data (heavy, at most two)
const infos = []; // per-stage metadata (light, kept)
let propMeshes = [], fragMeshes = new Map(), stageStart = [];

function simTime(st, u) {
  const k = st.keys;
  for (let i = 1; i < k.length; i++) if (u <= k[i][0]) return k[i - 1][1] + ((u - k[i - 1][0]) / (k[i][0] - k[i - 1][0])) * (k[i][1] - k[i - 1][1]);
  return k[k.length - 1][1];
}

async function init() {
  meta = await (await fetch('sim/meta.json')).json();
  let acc = 0;
  for (const st of meta.STAGES) { stageStart.push(acc); acc += Math.round(st.dur * FPS); }
  stageStart.push(acc);
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.85;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  S = buildScene(renderer, meta);
  // ONE fixed side-view camera for the whole video
  camera = new THREE.PerspectiveCamera(44, W / H, 0.05, 120);
  camera.position.set(0, 2.25, 9.4);
  camera.lookAt(0, 1.2, 0);
  surface = new Surface({ cell: 0.028, radius: 0.105, iso: 0.42 });
  propMeshes = meta.PROPS.map((p) => S.makeMesh(p));
  out = document.createElement('canvas'); out.width = W; out.height = H; outG = out.getContext('2d');
  prev = document.createElement('canvas'); prev.width = W; prev.height = H; prevG = prev.getContext('2d');
}

async function loadStage(k) {
  if (stages[k]) return stages[k];
  const info = await (await fetch(`sim/stage${k}.json`)).json();
  const bin = await (await fetch(`sim/stage${k}.bin`)).arrayBuffer();
  const wet = new Float32Array(await (await fetch(`sim/wet${k}.bin`)).arrayBuffer());
  // keep at most two stages in memory
  for (let i = 0; i < stages.length; i++) if (stages[i] && Math.abs(i - k) > 1) stages[i] = null;
  stages[k] = { info, bin, wet }; infos[k] = info;
  return stages[k];
}

function setFrame(k, lf) {
  const st = stages[k], info = st.info, dv = new DataView(st.bin);
  let o = lf * info.frameBytes;
  const Q = info.Q, n = info.n;
  // fluid particles
  const px = new Float32Array(n * 3);
  let cnt = 0;
  for (let i = 0; i < n; i++) {
    const x = dv.getInt16(o, true), y = dv.getInt16(o + 2, true), z = dv.getInt16(o + 4, true); o += 6;
    if (x === 32767 || y === 32767) continue;
    px[cnt * 3] = x / Q; px[cnt * 3 + 1] = y / Q; px[cnt * 3 + 2] = z / Q; cnt++;
  }
  // floor film: particles in the bottom layer -> heightfield; the rest -> marching cubes
  const film = S.film;
  film.depth.fill(0);
  const FN = film.n, FH = film.half, cellA = (2 * FH / FN) ** 2, pv = 0.045 ** 3;
  let up = 0;
  const upx = surface.upx || (surface.upx = new Float32Array(n * 3));
  for (let i = 0; i < cnt; i++) {
    const x = px[i * 3], y = px[i * 3 + 1], z = px[i * 3 + 2];
    if (y < 0.12) {
      const gx = (x + FH) / (2 * FH) * FN, gz = (z + FH) / (2 * FH) * FN;
      const ix = Math.floor(gx), iz = Math.floor(gz);
      if (ix >= 1 && iz >= 1 && ix < FN - 2 && iz < FN - 2) {
        const fx = gx - ix, fz = gz - iz, w = pv / cellA;
        film.depth[iz * FN + ix] += w * (1 - fx) * (1 - fz); film.depth[iz * FN + ix + 1] += w * fx * (1 - fz);
        film.depth[(iz + 1) * FN + ix] += w * (1 - fx) * fz; film.depth[(iz + 1) * FN + ix + 1] += w * fx * fz;
      }
    } else { upx[up * 3] = x; upx[up * 3 + 1] = y; upx[up * 3 + 2] = z; up++; }
  }
  S.updateFilm();
  const v = surface.build(upx, up);
  S.waterGeo.setAttribute('position', new THREE.BufferAttribute(surface.pos.slice(0, v * 3), 3));
  S.waterGeo.setAttribute('normal', new THREE.BufferAttribute(surface.nrm.slice(0, v * 3), 3));
  S.waterGeo.setDrawRange(0, v);
  // spray droplets
  const sn = dv.getInt32(o, true); o += 4;
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < info.SMAX; i++) {
    if (i < sn) {
      p.set(dv.getInt16(o + i * 6, true) / Q, dv.getInt16(o + i * 6 + 2, true) / Q, dv.getInt16(o + i * 6 + 4, true) / Q);
      const r = 0.009 + ((i * 2654435761) % 1000) / 1000 * 0.013;
      m4.compose(p, q0, sc.set(r, r, r)); S.spray.setMatrixAt(i, m4);
    }
  }
  S.spray.count = sn; S.spray.instanceMatrix.needsUpdate = true;
  o += info.SMAX * 6;
  // bodies: props then tile shards
  const nb = meta.PROPS.length + info.fragments.length;
  for (const m of fragMeshes.values()) m.visible = false;
  for (let i = 0; i < info.MAX_BODIES; i++) {
    const bo = o + i * 32;
    if (i >= nb || dv.getFloat32(bo, true) !== 1) continue;
    const f = (j) => dv.getFloat32(bo + 4 + j * 4, true);
    let mesh;
    if (i < meta.PROPS.length) mesh = propMeshes[i];
    else {
      const key = `${k}:${i}`;
      mesh = fragMeshes.get(key);
      if (!mesh) { mesh = S.makeMesh(info.fragments[i - meta.PROPS.length]); fragMeshes.set(key, mesh); }
      mesh.visible = true;
    }
    mesh.position.set(f(0), f(1), f(2)); mesh.quaternion.set(f(3), f(4), f(5), f(6));
  }
  o += info.MAX_BODIES * 32;
  // tiles
  const T = meta.TILE.n * meta.TILE.n;
  for (let t = 0; t < T; t++) {
    const s = dv.getUint8(o + t);
    S.tiles[t].visible = s < 2; S.cracks[t].visible = s === 1; S.holes[t].visible = s === 2;
  }
  // wet floor
  const sT = simTime(info.stage, lf / FPS);
  const WN = meta.WET.n, wd = S.wetData;
  for (let i = 0; i < WN * WN; i++) { const w = st.wet[i]; const val = w >= 0 && w <= sT ? Math.min(255, 140 + (sT - w) * 500) : 0; wd[i * 4] = val; wd[i * 4 + 3] = 255; }
  S.wetTex.needsUpdate = true;
}

async function frame(f) {
  let k = 0;
  while (f >= stageStart[k + 1]) k++;
  const lf = f - stageStart[k];
  await loadStage(k);
  if (k > 0 && lf < XFADE) await loadStage(k - 1);
  if (k > 0 && lf < XFADE) {
    setFrame(k - 1, stageStart[k] - stageStart[k - 1] - 1);
    renderer.render(S.scene, camera); prevG.drawImage(renderer.domElement, 0, 0);
  }
  setFrame(k, lf);
  renderer.render(S.scene, camera);
  outG.globalAlpha = 1; outG.drawImage(renderer.domElement, 0, 0);
  if (k > 0 && lf < XFADE) { outG.globalAlpha = 1 - (lf + 1) / (XFADE + 1); outG.drawImage(prev, 0, 0); outG.globalAlpha = 1; }
  // subtle lens vignette (no text, no graphics)
  const vg = outG.createRadialGradient(W / 2, H * 0.5, H * 0.32, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)');
  outG.fillStyle = vg; outG.fillRect(0, 0, W, H);
  return out.toDataURL('image/jpeg', 0.93);
}

function events() {
  const ev = [];
  meta.STAGES.forEach((st, k) => {
    const info = infos[k];
    if (!info) return;
    const v0 = stageStart[k] / FPS;
    // invert the piecewise time map
    const toVideo = (s) => { const kk = st.keys; for (let i = 1; i < kk.length; i++) if (s <= kk[i][1]) return kk[i - 1][0] + ((s - kk[i - 1][1]) / (kk[i][1] - kk[i - 1][1])) * (kk[i][0] - kk[i - 1][0]); return null; };
    const rateAt = (s) => { const kk = st.keys; for (let i = 1; i < kk.length; i++) if (s <= kk[i][1]) return (kk[i][1] - kk[i - 1][1]) / (kk[i][0] - kk[i - 1][0]); return 1; };
    for (const e of info.events) { const u = toVideo(e.t); if (u !== null) ev.push({ ...e, stage: k, N: st.N, t: v0 + u, rate: +rateAt(e.t).toFixed(3) }); }
    for (const a of info.audio) ev.push({ type: 'env', stage: k, N: st.N, t: v0 + a.f / FPS, floor: a.floor, fast: a.fast, spray: a.spray, rate: +rateAt(simTime(st, a.f / FPS)).toFixed(3) });
    if (k > 0) ev.push({ type: 'xfade', t: v0, stage: k, N: st.N });
  });
  ev.push({ type: 'end', t: stageStart[stageStart.length - 1] / FPS });
  return ev.sort((a, b) => a.t - b.t);
}

window.__init = init;
window.__frame = frame;
window.__events = async () => { for (let k = 0; k < meta.STAGES.length; k++) if (!infos[k]) infos[k] = await (await fetch(`sim/stage${k}.json`)).json(); return events(); };
window.__info = () => ({ total: stageStart[stageStart.length - 1] / FPS, frames: stageStart[stageStart.length - 1], stageStart });
