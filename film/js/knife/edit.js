// Knife Rivals clip editor (Whop clipping, 1080x1920): the gameplay frames on a full-screen
// shader quad (punch-in zoom on every cut, shake, RGB split, zoom blur, speed lines, flash,
// grade, a shine across the logo), and a 3D layer on top: pop-in word captions in Luckiest Guy
// and a real 3D throwing knife that flies in on "A knife." and is thrown on "throw it".
// Data: film/knife_data/timeline.json from clips/knife_rivals/prep.py.
// Render: PAGE=knife.html EP=knife W=1080 H=1920 node render/render.mjs video 60
import * as THREE from 'three';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = +(q.get('h') || 1920);
const PX = 1920 / H; // all layout below is in 1080x1920 pixels
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.autoClear = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const TL = await (await fetch('knife_data/timeline.json')).json();
await new FontFace('Luckiest', 'url(fonts/luckiest.woff2)').load().then((f) => document.fonts.add(f));

// ---------- gameplay layer ----------
const frameTex = new THREE.Texture();
frameTex.colorSpace = THREE.NoColorSpace; // passed straight through by the shader
frameTex.minFilter = THREE.LinearFilter; frameTex.generateMipmaps = false;
const U = {
  tex: { value: frameTex }, zoom: { value: 1 }, off: { value: new THREE.Vector2() }, rgb: { value: 0 },
  flash: { value: 0 }, blur: { value: 0 }, lines: { value: 0 }, time: { value: 0 }, shine: { value: -9 },
  dim: { value: 0 },
};
const bgScene = new THREE.Scene();
const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tex; uniform float zoom, rgb, flash, blur, lines, time, shine, dim; uniform vec2 off;
    varying vec2 vUv;
    vec2 tr(vec2 uv){ return clamp((uv - 0.5) / zoom + 0.5 + off, 0.001, 0.999); }
    vec3 smp(vec2 uv){
      vec2 d = (uv - 0.5);
      vec3 c;
      c.r = texture2D(tex, tr(uv + d * rgb)).r;
      c.g = texture2D(tex, tr(uv)).g;
      c.b = texture2D(tex, tr(uv - d * rgb)).b;
      return c;
    }
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      vec3 c = smp(vUv);
      if (blur > 0.001) { // radial zoom blur toward the centre
        vec3 a = c;
        for (int i = 1; i < 10; i++) a += smp(0.5 + (vUv - 0.5) * (1.0 - blur * float(i) / 9.0));
        c = a / 10.0;
      }
      // punchy grade: saturation and contrast
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.22);
      c = (c - 0.5) * 1.07 + 0.5 + 0.01;
      // anime speed lines from the edges
      if (lines > 0.001) {
        vec2 p = (vUv - 0.5) * vec2(1.0, 1.78);
        float a = atan(p.y, p.x) / 6.2831853 + 0.5;
        float k = floor(a * 140.0);
        float on = step(0.72, h1(k * 1.7 + floor(time * 24.0) * 3.1));
        float r = length(p);
        float m = on * smoothstep(0.42 + 0.2 * h1(k + 9.0), 0.95, r);
        c = mix(c, vec3(1.0), m * lines * 0.85);
      }
      // shine sweeping across the bright parts (the logo)
      if (shine > -2.0) {
        float d = (vUv.x + (1.0 - vUv.y) * 0.35) - shine;
        float lum = smoothstep(0.25, 0.6, dot(c, vec3(0.333)));
        c += vec3(1.0) * exp(-d * d * 900.0) * lum * 0.9;
      }
      vec2 v = vUv - 0.5;
      c *= 1.0 - dot(v, v) * 0.55;          // vignette
      c *= 1.0 - dim;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
})));

const imgCache = new Map();
function loadImg(url) {
  if (!imgCache.has(url)) {
    const im = new Image(); im.src = url;
    imgCache.set(url, im.decode().then(() => im));
    if (imgCache.size > 6) imgCache.delete(imgCache.keys().next().value);
  }
  return imgCache.get(url);
}

// ---------- 3D layer (pixel units: z=0 plane maps 1:1 to the 1080x1920 frame) ----------
const fx = new THREE.Scene();
const FOV = 30;
const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 10, 20000);
cam.position.z = 960 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// a little studio for the metal to reflect
{
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x30343c, side: THREE.BackSide })));
  const panel = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(0, 4.5, 1, 6, 2, new THREE.Color(6, 6, 6));
  panel(-4.5, 1, 2, 2, 5, new THREE.Color(3, 3.2, 3.6));
  panel(4.5, -1, 1, 2, 4, new THREE.Color(3.5, 1.2, 1.2));
  fx.environment = pm.fromScene(env, 0.03).texture;
}
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(300, 800, 900); fx.add(sun);
fx.add(new THREE.AmbientLight(0xffffff, 0.35));

function makeKnife() {
  const g = new THREE.Group();
  const s = new THREE.Shape(); // blade in x (guard at 0, tip at 2.05), back edge on top
  s.moveTo(0, -0.13); s.lineTo(0, 0.17); s.lineTo(1.55, 0.17);
  s.quadraticCurveTo(1.85, 0.16, 2.05, -0.02);
  s.quadraticCurveTo(1.6, -0.17, 1.0, -0.15); s.lineTo(0, -0.13);
  const steel = new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.18 });
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 }), steel);
  blade.position.z = -0.0175; g.add(blade);
  const dark = new THREE.MeshStandardMaterial({ color: 0x23262b, metalness: 0.9, roughness: 0.35 });
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.16), dark); guard.position.x = -0.05; g.add(guard);
  const red = new THREE.MeshStandardMaterial({ color: 0xe3142c, metalness: 0.1, roughness: 0.45 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.85, 20), red);
  handle.rotation.z = Math.PI / 2; handle.position.x = -0.53; g.add(handle);
  for (const x of [-0.3, -0.53, -0.76]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.018, 8, 24), dark); r.rotation.y = Math.PI / 2; r.position.x = x; g.add(r); }
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), dark); pommel.position.x = -1.0; g.add(pommel);
  const pivot = new THREE.Group(); g.position.x = -0.5; pivot.add(g); // spin about the middle
  return pivot;
}
const knife = makeKnife();
knife.scale.setScalar(250);
knife.visible = false;
fx.add(knife);

// captions: one word at a time, popping in
const capCache = new Map();
function capMesh(i) {
  if (capCache.has(i)) return capCache.get(i);
  const w = TL.words[i];
  const c = document.createElement('canvas'); c.width = 1500; c.height = 380;
  const x = c.getContext('2d');
  let fs = 210; x.font = `${fs}px Luckiest`;
  const tw = x.measureText(w.w).width; if (tw > 1280) { fs *= 1280 / tw; x.font = `${fs}px Luckiest`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const cx = 750, cy = 200;
  x.fillStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 40; x.strokeStyle = 'rgba(0,0,0,0.55)';
  x.strokeText(w.w, cx + 6, cy + 16); x.fillText(w.w, cx + 6, cy + 16);   // drop shadow
  x.lineWidth = 34; x.strokeStyle = '#000'; x.strokeText(w.w, cx, cy);
  x.fillStyle = w.c; x.fillText(w.w, cx, cy);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1500 * 0.62, 380 * 0.62), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
  m.renderOrder = 10; m.visible = false; fx.add(m);
  capCache.set(i, m);
  return m;
}

// ---------- timing helpers ----------
const SH = TL.shots, WD = TL.words, LN = TL.lines;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const easeInOut = (v) => { v = clamp01(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
const back = (v) => { v = clamp01(v); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const noise = (t, s) => Math.sin(t * 37.1 + s) * 0.6 + Math.sin(t * 61.7 + s * 2.3) * 0.4;
const lastShot = SH[SH.length - 1];

// ---------- end card, the campaign's CTA: OUT NOW!, SEARCH ON ROBLOX + a search bar typing
// "Knife Rivals", and a PLAY NOW button popping in on "play" ----------
function cardMesh(w, h, draw, s = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * s, h * s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
  m.renderOrder = 11; m.visible = false; fx.add(m);
  m.userData.redraw = (...a) => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); draw(x, w, h, ...a); t.needsUpdate = true; };
  m.userData.redraw();
  return m;
}
const outlined = (x, txt, X, Y, size, fill, stroke = 12) => {
  x.font = `${size}px Luckiest`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = stroke; x.strokeStyle = '#000'; x.strokeText(txt, X, Y); x.fillStyle = fill; x.fillText(txt, X, Y);
};
const pill = (x, X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
const badge = cardMesh(620, 200, (x, w, h) => {
  pill(x, 18, 34, w - 36, h - 52, 34, 'rgba(0,0,0,0.6)');
  pill(x, 10, 20, w - 36, h - 52, 34, '#FF2D3D');
  x.lineWidth = 8; x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(10, 20, w - 36, h - 52, 34); x.stroke();
  outlined(x, 'OUT NOW!', (w - 26) / 2, 20 + (h - 52) / 2 + 6, 104, '#fff', 14);
});
const label = cardMesh(1000, 140, (x, w, h) => outlined(x, 'SEARCH ON ROBLOX', w / 2, h / 2 + 6, 96, '#FFE600', 18));
const QUERY = 'Knife Rivals';
const bar = cardMesh(940, 170, (x, w, h, n = 0, caret = true) => {
  pill(x, 14, 22, w - 28, h - 34, (h - 34) / 2, 'rgba(0,0,0,0.55)');
  pill(x, 8, 10, w - 28, h - 34, (h - 34) / 2, '#fff');
  x.lineWidth = 12; x.strokeStyle = '#8a8f98'; x.lineCap = 'round';        // magnifier
  x.beginPath(); x.arc(92, 72, 30, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.moveTo(114, 94); x.lineTo(138, 118); x.stroke();
  x.font = '78px Luckiest'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#1b1d22';
  const s = QUERY.slice(0, n); x.fillText(s, 172, 82);
  if (caret) { const cw = x.measureText(s).width; x.fillStyle = '#1b1d22'; x.fillRect(178 + cw, 44, 8, 74); }
});
const button = cardMesh(700, 190, (x, w, h) => {
  pill(x, 16, 26, w - 32, h - 44, (h - 44) / 2, 'rgba(0,0,0,0.6)');
  pill(x, 8, 12, w - 32, h - 44, (h - 44) / 2, '#22C55E');
  x.lineWidth = 8; x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(8, 12, w - 32, h - 44, (h - 44) / 2); x.stroke();
  outlined(x, 'PLAY NOW', w / 2 - 40, 12 + (h - 44) / 2 + 6, 96, '#fff', 14);
  x.beginPath(); x.moveTo(w - 150, 50); x.lineTo(w - 150, 128); x.lineTo(w - 84, 89); x.closePath();   // play arrow
  x.lineWidth = 12; x.strokeStyle = '#000'; x.lineJoin = 'round'; x.stroke(); x.fillStyle = '#fff'; x.fill();
});
const lastLine = WD.filter((w) => w.line === LN.length - 1);
const tSearch = (lastLine.find((w) => w.w.startsWith('SEARCH')) || { s: lastShot.t0 }).s;
const tPlay = (lastLine.find((w) => w.w.startsWith('PLAY')) || { s: lastShot.t0 + 1 }).s;
let barState = '';
function pop(m, t, t0, y, rot = 0, size = 1) {
  m.visible = t >= t0;
  if (!m.visible) return;
  const v = (t - t0) / 0.16;
  m.scale.setScalar((0.4 + 0.6 * back(v)) * size);
  m.rotation.set(-0.25 * Math.exp(-(t - t0) * 10), 0, rot + 0.08 * Math.exp(-(t - t0) * 6) * Math.sin((t - t0) * 30));
  m.position.set(0, y, 0);
}
function endCard(t, on) {
  for (const m of [badge, label, bar, button]) m.visible = false;
  if (!on) return;
  pop(badge, t, lastShot.t0 + 0.12, 520, -0.07);
  pop(label, t, tSearch - 0.05, -150);
  pop(bar, t, tSearch - 0.02, -290);
  const n = Math.round(clamp01((t - tSearch - 0.12) / 0.6) * QUERY.length);
  const caret = n < QUERY.length || Math.floor(t * 3) % 2 === 0;
  if (`${n}${caret}` !== barState) { barState = `${n}${caret}`; bar.userData.redraw(n, caret); }
  pop(button, t, tPlay - 0.04, -470);
  if (t > tPlay + 0.2) button.scale.multiplyScalar(1 + 0.045 * Math.sin((t - tPlay) * 9));
}

async function renderAt(t) {
  let si = SH.findIndex((s) => t >= s.t0 && t < s.t1); if (si < 0) si = t < SH[0].t0 ? 0 : SH.length - 1;
  const s = SH[si], u = Math.max(0, t - s.t0), fxs = s.fx || [];
  const idx = Math.min(s.n - 1, Math.floor(u * TL.fps)) + 1;
  const img = await loadImg(`knife_data/${s.dir}/${String(idx).padStart(4, '0')}.jpg`);
  if (frameTex.image !== img) { frameTex.image = img; frameTex.needsUpdate = true; }
  // next frames in the background
  for (let k = 1; k <= 2; k++) if (idx + k <= s.n) loadImg(`knife_data/${s.dir}/${String(idx + k).padStart(4, '0')}.jpg`);

  // every cut punches in and settles; the very first one harder (the hook)
  const punch = si === 0 ? 0.2 : 0.13;
  U.zoom.value = 1.035 + punch * Math.exp(-u * 9) + 0.018 * Math.min(u, 2.5);
  const sh = fxs.includes('shake') ? 0.016 * Math.exp(-u * 5) : 0;
  U.off.value.set(noise(t, 1) * sh, noise(t, 7) * sh * 0.6);
  U.rgb.value = (fxs.includes('rgb') ? 0.03 : 0.008) * Math.exp(-u * 11);
  U.blur.value = fxs.includes('blur') ? 0.16 * Math.exp(-u * 9) : 0;
  U.flash.value = fxs.includes('flash') ? 0.8 * Math.max(0, 1 - u / 0.15) : 0;
  U.time.value = t;
  // speed lines while the knife is thrown across the map
  const L2 = LN[2];
  U.lines.value = t >= L2.start - 0.05 && t < L2.end ? 0.9 * (1 - clamp01((t - L2.start) / (L2.end - L2.start)) * 0.6) : 0;
  // the logo: a shine sweeps across, twice; the frame is lifted to make room for the CTA below it
  if (s === lastShot) {
    const v = (u - 0.35) % 1.1; U.shine.value = -0.4 + v * 2.2;
    U.off.value.y -= 0.075 * easeOut(u / 0.25);
  } else U.shine.value = -9;
  endCard(t, s === lastShot);
  // dim the game a touch while the 3D knife is on screen
  const L1 = LN[1];
  const kOn = t >= L1.start - 0.12 && t < L2.start + 0.55;
  U.dim.value = kOn ? 0.28 * (1 - clamp01((t - L2.start) / 0.4)) : 0;

  // ---- the 3D knife ----
  knife.visible = kOn;
  if (kOn) {
    const a = (t - (L1.start - 0.12)) / 0.42; // fly in from the lower left, spinning
    const p = easeOut(a);
    knife.position.set(-900 + 900 * p, -500 + 760 * p, 600 * (1 - p));
    knife.rotation.set(0.35 * Math.sin(t * 2.1), -0.5 + 0.9 * p + Math.sin(t * 1.7) * 0.25, Math.PI * 4 * (1 - p) + 0.25);
    knife.scale.setScalar(250 * (1 + 0.08 * Math.sin(clamp01(a) * Math.PI)));
    if (t >= L2.start - 0.05) { // thrown: spins hard and flies off into the map
      const b = easeInOut((t - (L2.start - 0.05)) / 0.55);
      knife.position.set(900 * b, 260 + 140 * b, -3800 * b);
      knife.rotation.set(0.2, -0.3 + 0.5 * b, 0.25 - Math.PI * 6 * b);
    }
  }

  // ---- captions ----
  for (const m of capCache.values()) m.visible = false;
  for (let i = 0; i < WD.length; i++) {
    const w = WD[i], nx = WD[i + 1];
    const end = nx && nx.s - w.e < 0.35 ? nx.s - 0.01 : w.e + 0.25;
    if (t < w.s - 0.02 || t >= end) continue;
    if (w.s >= lastShot.t0 - 0.02) continue; // the logo says the name itself
    const m = capMesh(i), v = (t - w.s + 0.02) / 0.14;
    const hot = w.c !== '#FFFFFF';
    const sc = (0.55 + 0.45 * back(v)) * (hot ? 1.12 : 1);
    m.scale.setScalar(sc);
    const wob = (i % 2 ? 1 : -1) * 0.06 * Math.exp(-(t - w.s) * 7);
    m.rotation.set(-0.12 * Math.exp(-(t - w.s) * 9), 0, wob);
    const kUp = kOn ? 120 : 0; // under the knife when it is on screen
    m.position.set(hot ? noise(t, i) * 3 : 0, -190 - kUp, 0);
    m.visible = true;
    break;
  }

  renderer.clear();
  renderer.render(bgScene, bgCam);
  renderer.clearDepth();
  renderer.render(fx, cam);
  return `${s.dir} ${s.src}@${s.t}`;
}

window.FILM = {
  ready: true, DURATION: TL.dur, renderAt,
  SHOTS: SH.map((s) => ({ t0: s.t0, t1: s.t1, set: s.src, name: s.dir })),
};
// preview when opened in a browser: play in real time
if (!q.get('render')) {
  const t0 = performance.now();
  const loop = async () => { await renderAt(((performance.now() - t0) / 1000) % TL.dur); requestAnimationFrame(loop); };
  loop();
}
