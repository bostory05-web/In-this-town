import * as THREE from 'three';
import { Post } from './post.js';
import { buildHarbor, buildStorm, buildUnderwater, buildFogNight, buildInterior } from './sets.js';

const params = new URLSearchParams(location.search);
const RENDER = params.has('render');
const QA = params.has('qa'); // flicker check: no film grain, so frame-to-frame noise is real
const EP = params.get('ep') || '1';
const EPMOD = await import(EP === '1' ? './shots.js' : `./ep${EP}/shots.js`);
const { SHOTS, DURATION, overlay } = EPMOD;
const W = +(params.get('w') || 1280), H = +(params.get('h') || 720);

async function loadFonts() {
  const fonts = [['Hand', 'fonts/hand.woff2', {}], ['Fell', 'fonts/fell-italic.woff2', { style: 'italic' }], ['Fell', 'fonts/fell-italic.woff2', {}], ['FellSC', 'fonts/fell-sc.woff2', {}],
    ['Elite', 'fonts/elite.woff2', {}], ['Anton', 'fonts/anton.woff2', {}], ['Aurore', 'fonts/aurore.woff2', {}], ['Apple', 'fonts/apple.woff2', {}],
    ['Pirata', 'fonts/pirata.woff2', {}], ['Luckiest', 'fonts/luckiest.woff2', {}], ['Oswald', 'fonts/oswald700.woff2', {}], ['Caveat', 'fonts/caveat700.woff2', {}]];
  await Promise.all(fonts.map(async ([name, url, desc]) => { const f = new FontFace(name, `url(${url})`, desc); await f.load(); document.fonts.add(f); }));
}

async function init() {
  await loadFonts();
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: !(params.has('nolog') || EPMOD.LOG === false) /* log depth is written per pixel, which switches off the smoothing where two shapes cross */, powerPreference: 'high-performance', preserveDrawingBuffer: RENDER });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const post = new Post(renderer, W, H, { samples: +(params.get('msaa') ?? EPMOD.MSAA ?? 4), ss: +(params.get('ss') || EPMOD.SS || 1) });
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 1600);

  const world = EPMOD.buildWorld ? await EPMOD.buildWorld() : {
    harbor: buildHarbor(), storm: buildStorm(), under: buildUnderwater(), fog: buildFogNight(), interior: buildInterior(),
  };
  window.__WORLD = world; window.__CAM = camera; // for debugging tools
  const NEAR = EPMOD.NEAR || { interior: 0.03, harbor: 0.15, storm: 0.15, under: 0.2, fog: 0.15 };
  // Vertical mode (Shorts): the canvas is a window into a virtual 16:9 frame. `zoom` is the share of the
  // 16:9 width the window shows, `shift` moves it sideways (fraction of that width). No bars, no titles.
  const VERT = params.has('vert');
  function setFrame({ shift = 0, zoom = W / (H * 16 / 9), rise = 0 } = {}) {
    const fw = W / zoom, fh = fw * 9 / 16;
    camera.aspect = 16 / 9;
    camera.setViewOffset(fw, fh, (fw - W) / 2 + shift * fw, (fh - H) / 2 - rise * H, W, H);
    post.scale = fh / 1080;
  }
  if (VERT) { setFrame(); post.U.uBars.value = 0; }
  const P = post.U;
  let lastText = '';

  function renderAt(t) {
    t = Math.min(Math.max(t, 0), DURATION - 1e-3);
    window.QAC = []; // hand-contact gaps reported by the shot ({who, gap})
    const shot = SHOTS.find((s) => t >= s.t0 && t < s.t1) || SHOTS[SHOTS.length - 1];
    const k = (t - shot.t0) / (shot.t1 - shot.t0);
    camera.near = NEAR[shot.set]; camera.updateProjectionMatrix();
    const o = Object.assign({ focus: 30, aperture: 0, tilt: 0, bloom: 0.35, thresh: 1.0, exposure: 1, tint: [1, 1, 1], lift: [0, 0, 0], sat: 1, contrast: 1.05, vignette: 0.4, grain: 0.045, sepia: 0, fade: 0, flash: 0, aberr: 0.0015 }, shot.run(world, t, k, camera) || {});
    camera.updateMatrixWorld();
    if (window.CAMNUDGE) { window.CAMNUDGE(camera); camera.updateMatrixWorld(); } // QA: sub-pixel camera nudge (z-fight test)
    P.uFocus.value = o.focus; P.uAperture.value = o.aperture; P.uTilt.value = o.tilt;
    P.uBloom.value = o.bloom; P.uBloomThresh.value = o.thresh; P.uExposure.value = o.exposure;
    P.uTint.value.setRGB(...o.tint); P.uLift.value.setRGB(...o.lift); P.uSat.value = o.sat; P.uContrast.value = o.contrast;
    P.uVignette.value = o.vignette; P.uGrain.value = QA ? 0 : o.grain; P.uSepia.value = o.sepia; P.uFade.value = o.fade; P.uFlash.value = o.flash;
    P.uAces.value = o.aces ?? 1; P.uSplit.value = o.split ?? 1; P.uAberration.value = o.aberr; P.uTime.value = t;
    if (!VERT) P.uBars.value = o.bars ?? 0.1; // letterbox (the cartoon style has none)
    const lines = VERT ? [] : overlay(t);
    const key = JSON.stringify(lines);
    if (key !== lastText) { post.setText(lines); lastText = key; }
    P.uTextAlpha.value = lines.length ? 1 : 0;
    post.render(world[shot.set].scene, camera);
    return shot.name;
  }

  // Compile every set once so playback doesn't hitch on first use.
  if (!RENDER || params.has('warm')) for (const s of SHOTS) renderAt(s.t0 + 0.01); // (frame-by-frame renders don't need the warm-up)
  renderAt(0);

  window.FILM = { EP, renderAt, setFrame, DURATION, SHOTS: SHOTS.map((s) => ({ t0: s.t0, t1: s.t1, name: s.name, set: s.set })), ready: true };
  if (!RENDER) setupPlayer(renderAt);
}

function setupPlayer(renderAt) {
  const ui = document.getElementById('ui');
  ui.hidden = false;
  const audio = document.getElementById('audio');
  const play = document.getElementById('play'), seek = document.getElementById('seek'), label = document.getElementById('label');
  seek.max = DURATION;
  let playing = false, t = 0, last = performance.now(), hasAudio = false;
  audio.addEventListener('canplay', () => { hasAudio = true; });
  play.onclick = () => {
    playing = !playing; play.textContent = playing ? 'Pause' : 'Play';
    if (hasAudio) { audio.currentTime = t; playing ? audio.play() : audio.pause(); }
    last = performance.now();
  };
  seek.oninput = () => { t = +seek.value; if (hasAudio) audio.currentTime = t; };
  function frame(now) {
    if (playing) {
      t = hasAudio && !audio.paused ? audio.currentTime : t + (now - last) / 1000;
      if (t >= DURATION) { playing = false; play.textContent = 'Play'; t = 0; }
      seek.value = t;
    }
    last = now;
    label.textContent = `${t.toFixed(1)}s  ·  ${renderAt(t)}`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init().catch((e) => { console.error(e); window.FILM = { error: String(e && e.stack || e) }; });
