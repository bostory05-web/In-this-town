// Knife Rivals clip editor, style v2 (after the viewer's reference video): gameplay on a shader quad
// (cut punches, shake, RGB split, zoom blur, speed lines, flash, grade, soft blur for the end card),
// and a 3D layer: a 3-second hook title on top (white, one word green, emojis at its sides),
// one-word captions in Poppins Black (white, hot words red), emoji and text pop-ins (5:00 timer,
// 1V1 / 4V4, OUT NOW!, FREE) with white sticker outlines, a 3D knife thrown into the map, and a
// Roblox-style game card at the end (thumbnail, name, PLAY button, search bar typing "Knife Rivals").
// Data: film/<clip>_data/timeline.json from clips/knife_rivals/prep.py (CLIP=knife_rivals2).
// Render: PAGE=knife2.html EP=knife_rivals2 W=1080 H=1920 EXTRA=data=knife_rivals2_data node render/render.mjs video 60 0 <dur>
import * as THREE from 'three';

const q = new URLSearchParams(location.search);
const W = +(q.get('w') || 1080), H = +(q.get('h') || 1920);
const D = q.get('data') || 'knife_rivals2_data';
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace;

const TL = await (await fetch(`${D}/timeline.json`)).json();
await Promise.all([
  new FontFace('Poppins', 'url(fonts/poppins-black.ttf)', { weight: '900' }).load(),
  new FontFace('Poppins', 'url(fonts/poppins-extrabold.ttf)', { weight: '800' }).load(),
].map((p) => p.then((f) => document.fonts.add(f))));
await document.fonts.load('200px "Noto Color Emoji"', '😱');
const logoImg = new Image(); logoImg.src = `${D}/logo.jpg`; await logoImg.decode().catch(() => {});

// ---------- gameplay layer ----------
const frameTex = new THREE.Texture();
frameTex.colorSpace = THREE.NoColorSpace; frameTex.minFilter = THREE.LinearFilter; frameTex.generateMipmaps = false;
const U = {
  tex: { value: frameTex }, zoom: { value: 1 }, off: { value: new THREE.Vector2() }, rgb: { value: 0 },
  flash: { value: 0 }, blur: { value: 0 }, lines: { value: 0 }, time: { value: 0 }, shine: { value: -9 },
  dim: { value: 0 }, soft: { value: 0 },
};
const bgScene = new THREE.Scene();
const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tex; uniform float zoom, rgb, flash, blur, lines, time, shine, dim, soft; uniform vec2 off;
    varying vec2 vUv;
    vec2 tr(vec2 uv){ return clamp((uv - 0.5) / zoom + 0.5 + off, 0.001, 0.999); }
    vec3 smp(vec2 uv){
      vec2 d = (uv - 0.5);
      return vec3(texture2D(tex, tr(uv + d * rgb)).r, texture2D(tex, tr(uv)).g, texture2D(tex, tr(uv - d * rgb)).b);
    }
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    void main(){
      vec3 c = smp(vUv);
      if (blur > 0.001) { vec3 a = c; for (int i = 1; i < 10; i++) a += smp(0.5 + (vUv - 0.5) * (1.0 - blur * float(i) / 9.0)); c = a / 10.0; }
      if (soft > 0.001) { // soft disc blur for the end card's background
        vec3 a = c; float n = 1.0;
        for (int i = 0; i < 24; i++) { float r = sqrt(float(i + 1) / 24.0) * soft; float an = float(i) * 2.39996;
          a += texture2D(tex, tr(vUv + vec2(cos(an), sin(an) * 0.5625) * r)).rgb; n += 1.0; }
        c = a / n;
      }
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, 1.25);                     // saturation
      c = (c - 0.5) * 1.08 + 0.5 + 0.012;            // contrast
      c = pow(max(c, 0.0), vec3(0.96));              // a little lift in the mids
      if (lines > 0.001) {
        vec2 p = (vUv - 0.5) * vec2(1.0, 1.78);
        float a = atan(p.y, p.x) / 6.2831853 + 0.5; float k = floor(a * 140.0);
        float on = step(0.72, h1(k * 1.7 + floor(time * 24.0) * 3.1));
        c = mix(c, vec3(1.0), on * smoothstep(0.42 + 0.2 * h1(k + 9.0), 0.95, length(p)) * lines * 0.85);
      }
      if (shine > -2.0) {
        float d = (vUv.x + (1.0 - vUv.y) * 0.35) - shine;
        c += vec3(1.0) * exp(-d * d * 900.0) * smoothstep(0.25, 0.6, dot(c, vec3(0.333))) * 0.9;
      }
      vec2 v = vUv - 0.5; c *= 1.0 - dot(v, v) * 0.5;
      c *= 1.0 - dim;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
})));
const imgCache = new Map();
function loadImg(url) {
  if (!imgCache.has(url)) {
    const im = new Image(); im.src = url; imgCache.set(url, im.decode().then(() => im));
    if (imgCache.size > 8) imgCache.delete(imgCache.keys().next().value);
  }
  return imgCache.get(url);
}

// ---------- 3D layer: z=0 maps 1:1 to the 1080x1920 frame ----------
const fx = new THREE.Scene();
const FOV = 30;
const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 10, 20000);
cam.position.z = 960 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
{
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x30343c, side: THREE.BackSide })));
  const panel = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(0, 4.5, 1, 6, 2, new THREE.Color(6, 6, 6)); panel(-4.5, 1, 2, 2, 5, new THREE.Color(3, 3.2, 3.6)); panel(4.5, -1, 1, 2, 4, new THREE.Color(3.5, 1.2, 1.2));
  fx.environment = pm.fromScene(env, 0.03).texture;
}
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(300, 800, 900); fx.add(sun);
fx.add(new THREE.AmbientLight(0xffffff, 0.35));
function makeKnife() {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, -0.13); s.lineTo(0, 0.17); s.lineTo(1.55, 0.17); s.quadraticCurveTo(1.85, 0.16, 2.05, -0.02); s.quadraticCurveTo(1.6, -0.17, 1.0, -0.15); s.lineTo(0, -0.13);
  const steel = new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 1, roughness: 0.18 });
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 }), steel); blade.position.z = -0.0175; g.add(blade);
  const dark = new THREE.MeshStandardMaterial({ color: 0x23262b, metalness: 0.9, roughness: 0.35 });
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.16), dark); guard.position.x = -0.05; g.add(guard);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.85, 20), new THREE.MeshStandardMaterial({ color: 0xe3142c, roughness: 0.45 })); handle.rotation.z = Math.PI / 2; handle.position.x = -0.53; g.add(handle);
  for (const x of [-0.3, -0.53, -0.76]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.093, 0.018, 8, 24), dark); r.rotation.y = Math.PI / 2; r.position.x = x; g.add(r); }
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), dark); pommel.position.x = -1.0; g.add(pommel);
  const pivot = new THREE.Group(); g.position.x = -0.5; pivot.add(g); return pivot;
}
const knife = makeKnife(); knife.visible = false; fx.add(knife);

// ---------- drawing helpers ----------
function plane(cw, ch, s = 1, order = 10) {
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(cw * s, ch * s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
  m.renderOrder = order; m.visible = false; fx.add(m); m.userData.c = c; m.userData.t = t; return m;
}
function words(x, parts, X, Y, size, stroke, weight = 900) { // parts: [[text, colour], ...] centred on X
  x.font = `${weight} ${size}px Poppins`; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.textAlign = 'left';
  const ws = parts.map(([s]) => x.measureText(s).width), total = ws.reduce((a, b) => a + b, 0);
  let cx = X - total / 2;
  x.fillStyle = 'rgba(0,0,0,0.5)';
  parts.forEach(([s], i) => { x.lineWidth = stroke + 6; x.strokeStyle = 'rgba(0,0,0,0.5)'; x.strokeText(s, cx + 5, Y + 12); x.fillText(s, cx + 5, Y + 12); cx += ws[i]; });
  cx = X - total / 2;
  parts.forEach(([s, col], i) => { x.lineWidth = stroke; x.strokeStyle = '#000'; x.strokeText(s, cx, Y); x.fillStyle = col; x.fillText(s, cx, Y); cx += ws[i]; });
  return total;
}
const pill = (x, X, Y, w, h, r, fill) => { x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill(); };
function sticker(x, draw, w, h, outline = 12) { // draws `draw` with a white sticker outline and a soft shadow
  const a = document.createElement('canvas'); a.width = w; a.height = h; draw(a.getContext('2d'));
  const sil = document.createElement('canvas'); sil.width = w; sil.height = h; const sx = sil.getContext('2d');
  sx.drawImage(a, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#fff'; sx.fillRect(0, 0, w, h);
  x.save(); x.globalAlpha = 0.35; x.filter = 'blur(6px) brightness(0)'; x.drawImage(sil, 6, 12); x.restore();
  for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; x.drawImage(sil, Math.cos(an) * outline, Math.sin(an) * outline); }
  x.drawImage(a, 0, 0);
}
const easeOut = (v) => 1 - Math.pow(1 - Math.min(1, Math.max(0, v)), 3);
const back = (v) => { v = Math.min(1, Math.max(0, v)); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const noise = (t, s) => Math.sin(t * 37.1 + s) * 0.6 + Math.sin(t * 61.7 + s * 2.3) * 0.4;
function popIn(m, t, t0, t1, x, y, rot = 0, size = 1) { // pop in with overshoot, little wobble, quick pop out
  m.visible = t >= t0 && t < t1; if (!m.visible) return;
  const out = clamp01((t1 - t) / 0.12);
  m.scale.setScalar((0.35 + 0.65 * back((t - t0) / 0.16)) * size * (0.6 + 0.4 * out));
  m.rotation.set(-0.3 * Math.exp(-(t - t0) * 10), 0, rot + 0.1 * Math.exp(-(t - t0) * 6) * Math.sin((t - t0) * 28));
  m.position.set(x, y, 0);
  m.material.opacity = out;
}

const SH = TL.shots, WD = TL.words, LN = TL.lines, lastShot = SH[SH.length - 1];

// ---------- captions: one word at a time, Poppins Black, white with red hot words ----------
const capCache = new Map();
function capMesh(i) {
  if (capCache.has(i)) return capCache.get(i);
  const w = WD[i], m = plane(1500, 360, 0.6);
  const x = m.userData.c.getContext('2d');
  let fs = 190; x.font = `900 ${fs}px Poppins`; const tw = x.measureText(w.w).width; if (tw > 1300) fs *= 1300 / tw;
  words(x, [[w.w, w.c === '#FFFFFF' ? '#FFFFFF' : w.c]], 750, 190, fs, 30);
  m.userData.t.needsUpdate = true; capCache.set(i, m); return m;
}

// ---------- hook title (line 0) ----------
const titles = TL.title.map((tt) => {
  const m = plane(1500, 240, 0.62, 12), x = m.userData.c.getContext('2d');
  const parts = tt.text.split(' ').map((s, k, a) => [s + (k < a.length - 1 ? ' ' : ''), s === tt.hot ? '#3BFF3B' : '#FFFFFF']);
  x.font = '900 160px Poppins'; const tw = x.measureText(tt.text).width;
  const fs = Math.min(160, 160 * 1380 / tw);
  words(x, parts, 750, 125, fs, 28 * fs / 160); m.userData.t.needsUpdate = true;
  return { ...tt, m };
});
function emojiMesh(e, px = 300) {
  const m = plane(px + 60, px + 60, 1, 13);
  sticker(m.userData.c.getContext('2d'), (x) => { x.font = `${px * 0.82}px "Noto Color Emoji"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, (px + 60) / 2, (px + 60) / 2 + px * 0.06); }, px + 60, px + 60, 10);
  m.userData.t.needsUpdate = true; return m;
}
const titleEmojis = TL.title.filter((tt) => tt.emoji).flatMap((tt) => [{ t: tt.t, m: emojiMesh(tt.emoji, 210), x: -250, rot: -0.25 }, { t: tt.t + 0.08, m: emojiMesh(tt.emoji, 210), x: 250, rot: 0.25 }]);

// ---------- pop-ins ----------
const stickers = TL.stickers.map((s) => {
  if (s.emoji) return { ...s, m: emojiMesh(s.emoji, s.size || 280) };
  if (s.kind === 'tag') {
    const m = plane(700, 240, 1, 13);
    sticker(m.userData.c.getContext('2d'), (x) => { pill(x, 40, 40, 620, 160, 80, s.color); words(x, [[s.text, '#fff']], 350, 124, 110, 16); }, 700, 240, 10);
    m.userData.t.needsUpdate = true; return { ...s, m };
  }
  if (s.kind === 'vs') {
    const mk = (glitch) => {
      const m = plane(900, 360, 1, 13), x = m.userData.c.getContext('2d');
      const [a, , b] = s.text; const parts = [[a, '#fff'], ['V', '#FF2B2B'], [b, '#fff']];
      if (glitch) { x.globalAlpha = 0.8; x.save(); x.translate(-16, 0); words(x, parts.map(([t]) => [t, '#00E5FF']), 450, 190, 280, 0); x.restore(); x.save(); x.translate(16, 0); words(x, parts.map(([t]) => [t, '#FF2B6B']), 450, 190, 280, 0); x.restore(); x.globalAlpha = 1; }
      words(x, parts, 450, 190, 280, 34); m.userData.t.needsUpdate = true; return m;
    };
    return { ...s, m: mk(false), g: mk(true) };
  }
  if (s.kind === 'timer') {
    const m = plane(700, 340, 1, 13);
    m.userData.draw = (sec) => {
      const x = m.userData.c.getContext('2d'); x.clearRect(0, 0, 700, 340);
      sticker(x, (y) => { pill(y, 40, 30, 620, 270, 46, 'rgba(15,16,20,0.92)'); y.lineWidth = 8; y.strokeStyle = '#FF2B2B'; y.beginPath(); y.roundRect(40, 30, 620, 270, 46); y.stroke();
        words(y, [[`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, '#fff']], 350, 140, 150, 0);
        words(y, [['MOST KILLS WINS', '#FF2B2B']], 350, 248, 56, 0, 800); }, 700, 340, 8);
      m.userData.t.needsUpdate = true;
    };
    m.userData.draw(300); return { ...s, m, sec: 300 };
  }
  return null;
}).filter(Boolean);

// ---------- end card: search bar + Roblox-style game card ----------
const lastLine = WD.filter((w) => w.line === LN.length - 1);
const tSearch = (lastLine.find((w) => w.w.startsWith('SEARCH')) || { s: lastShot.t0 + 0.2 }).s;
const tPlay = (lastLine.find((w) => w.w.startsWith('PLAY')) || { s: lastShot.t0 + 1 }).s;
const label = plane(1100, 170, 0.9, 14); words(label.userData.c.getContext('2d'), [['SEARCH ON ', '#FFE600'], ['ROBLOX', '#FFFFFF']], 550, 90, 104, 22); label.userData.t.needsUpdate = true;
const QUERY = 'Knife Rivals';
const bar = plane(960, 190, 0.92, 14);
let barState = '';
function drawBar(n, caret) {
  const x = bar.userData.c.getContext('2d'); x.clearRect(0, 0, 960, 190);
  sticker(x, (y) => {
    pill(y, 30, 30, 900, 130, 65, '#fff');
    y.lineWidth = 12; y.strokeStyle = '#8a8f98'; y.lineCap = 'round';
    y.beginPath(); y.arc(112, 92, 30, 0, Math.PI * 2); y.stroke(); y.beginPath(); y.moveTo(134, 114); y.lineTo(158, 138); y.stroke();
    y.font = '800 74px Poppins'; y.textAlign = 'left'; y.textBaseline = 'middle'; y.fillStyle = '#16181d';
    const s = QUERY.slice(0, n); y.fillText(s, 192, 98);
    if (caret) { const cw = y.measureText(s).width; y.fillRect(198 + cw, 60, 8, 76); }
  }, 960, 190, 8);
  bar.userData.t.needsUpdate = true;
}
drawBar(0, true);
const card = plane(900, 820, 0.95, 14);
{
  const x = card.userData.c.getContext('2d');
  sticker(x, (y) => {
    pill(y, 30, 30, 840, 760, 54, '#fff');
    y.save(); y.beginPath(); y.roundRect(66, 66, 768, 432, 34); y.clip(); y.fillStyle = '#000'; y.fillRect(66, 66, 768, 432);
    if (logoImg.naturalWidth) y.drawImage(logoImg, 66, 66, 768, 432); y.restore();
    y.font = '900 92px Poppins'; y.textAlign = 'left'; y.textBaseline = 'alphabetic'; y.fillStyle = '#111317'; y.fillText('Knife Rivals', 70, 610);
    y.font = '800 40px Poppins'; y.fillStyle = '#22C55E'; y.fillText('OUT NOW', 72, 672);
    y.fillStyle = '#6b7280'; y.fillText('  •  FREE TO PLAY', 72 + y.measureText('OUT NOW').width, 672);
  }, 900, 820, 10);
  card.userData.t.needsUpdate = true;
}
const button = plane(760, 220, 0.95, 15);
sticker(button.userData.c.getContext('2d'), (y) => {
  pill(y, 30, 30, 700, 150, 75, '#22C55E');
  words(y, [['PLAY NOW', '#fff']], 318, 108, 88, 14);
  y.beginPath(); y.moveTo(592, 72); y.lineTo(592, 144); y.lineTo(652, 108); y.closePath(); y.lineWidth = 12; y.strokeStyle = '#000'; y.lineJoin = 'round'; y.stroke(); y.fillStyle = '#fff'; y.fill();
}, 760, 220, 8);
button.userData.t.needsUpdate = true;
const hand = emojiMesh('👆', 200);

function endCard(t, on) {
  for (const m of [label, bar, card, button, hand]) m.visible = false;
  if (!on) return;
  const t0 = lastShot.t0;
  popIn(label, t, Math.max(t0, tSearch - 0.05), 99, 0, 735);
  popIn(bar, t, Math.max(t0 + 0.05, tSearch - 0.02), 99, 0, 590);
  const n = Math.round(clamp01((t - tSearch - 0.1) / 0.55) * QUERY.length), caret = n < QUERY.length || Math.floor(t * 3) % 2 === 0;
  if (`${n}${caret}` !== barState) { barState = `${n}${caret}`; drawBar(n, caret); }
  popIn(card, t, t0 + 0.02, 99, 0, -70);
  popIn(button, t, t0 + 0.18, 99, 0, -455);
  if (t > tPlay) {
    const k = t - tPlay; button.scale.multiplyScalar(1 + 0.06 * Math.sin(k * 10) * Math.exp(-k * 0.5) - (k < 0.12 ? 0.08 : 0));
    popIn(hand, t, tPlay - 0.12, 99, 150, -560 - 30 * Math.abs(Math.sin(k * 6)), -0.2);
  }
}

// ---------- render one frame ----------
async function renderAt(t) {
  let si = SH.findIndex((s) => t >= s.t0 && t < s.t1); if (si < 0) si = t < SH[0].t0 ? 0 : SH.length - 1;
  const s = SH[si], u = Math.max(0, t - s.t0), fxs = s.fx || [];
  const idx = Math.min(s.n - 1, Math.floor(u * TL.fps)) + 1;
  const img = await loadImg(`${D}/${s.dir}/${String(idx).padStart(4, '0')}.jpg`);
  if (frameTex.image !== img) { frameTex.image = img; frameTex.needsUpdate = true; }
  for (let k = 1; k <= 2; k++) if (idx + k <= s.n) loadImg(`${D}/${s.dir}/${String(idx + k).padStart(4, '0')}.jpg`);

  const punch = si === 0 ? 0.2 : 0.13;
  U.zoom.value = 1.035 + punch * Math.exp(-u * 9) + 0.018 * Math.min(u, 2.5);
  const sh = fxs.includes('shake') ? 0.016 * Math.exp(-u * 5) : 0;
  U.off.value.set(noise(t, 1) * sh, noise(t, 7) * sh * 0.6);
  U.rgb.value = (fxs.includes('rgb') ? 0.03 : 0.008) * Math.exp(-u * 11);
  U.blur.value = fxs.includes('blur') ? 0.16 * Math.exp(-u * 9) : 0;
  U.flash.value = fxs.includes('flash') ? 0.75 * Math.max(0, 1 - u / 0.14) : 0;
  U.time.value = t;
  U.soft.value = s.soft ? 0.035 * easeOut(u / 0.3) : 0;
  U.dim.value = s.soft ? 0.38 * easeOut(u / 0.3) : 0;
  const L1 = LN[1], tExplode = (WD.find((w) => w.line === 1 && w.w.startsWith('EXPLODE')) || { s: L1.end }).s;
  U.lines.value = t >= L1.start - 0.05 && t < tExplode ? 0.85 : 0;
  U.shine.value = s.fit && s.line === LN.length - 2 && s.src === '267e81e0' ? -0.4 + ((u - 0.3) % 1.1) * 2.2 : -9;

  // the 3D knife is thrown from the bottom of the screen into the map at "Throw it"
  const kt = (t - (L1.start - 0.05)) / 0.6;
  knife.visible = kt >= 0 && kt < 1;
  if (knife.visible) {
    const b = easeOut(kt);
    knife.position.set(-120 + 420 * b, -900 + 1150 * b, 500 - 4300 * b);
    knife.rotation.set(0.5, -0.6 + 0.4 * b, 0.6 - Math.PI * 7 * b);
    knife.scale.setScalar(300);
  }

  // hook title during line 0 (it is the caption there)
  const tEnd = L1.start - 0.02;
  titles.forEach((tt, k) => popIn(tt.m, t, tt.t - 0.03, tEnd, 0, 660 - k * 128));
  titleEmojis.forEach((e, k) => popIn(e.m, t, e.t, tEnd, e.x, 250 + (k % 2 ? 20 : -20), e.rot));

  // captions (not during the hook title, not on the end card), lower on the fitted shots
  for (const m of capCache.values()) m.visible = false;
  for (let i = 0; i < WD.length; i++) {
    const w = WD[i], nx = WD[i + 1];
    if (w.line === 0 || w.s >= lastShot.t0 - 0.02) continue;
    const end = nx && nx.s - w.e < 0.35 ? nx.s - 0.01 : w.e + 0.25;
    if (t < w.s - 0.02 || t >= end) continue;
    const m = capMesh(i), v = (t - w.s + 0.02) / 0.12, hot = w.c !== '#FFFFFF';
    m.scale.setScalar((0.6 + 0.4 * back(v)) * (hot ? 1.1 : 1));
    m.rotation.set(-0.15 * Math.exp(-(t - w.s) * 10), 0, 0);
    m.position.set(0, s.fit ? -470 : -150, 0);
    m.visible = true; break;
  }

  // pop-ins
  for (const st of stickers) {
    const t1 = st.t + (st.dur || 1);
    if (st.kind === 'vs') {
      const gl = t - st.t < 0.12 || (t - st.t > 0.45 && t - st.t < 0.5);
      popIn(st.m, t, st.t, t1, st.x || 0, st.y, st.rot || 0); popIn(st.g, t, st.t, t1, st.x || 0, st.y, st.rot || 0);
      st.m.visible = st.m.visible && !gl; st.g.visible = st.g.visible && gl;
      if (st.g.visible) st.g.position.x += noise(t, 3) * 14;
      continue;
    }
    if (st.kind === 'timer') { const sec = 300 - Math.max(0, Math.floor((t - st.t) * 7)); if (sec !== st.sec) { st.sec = sec; st.m.userData.draw(sec); } }
    popIn(st.m, t, st.t, t1, st.x || 0, st.y, st.rot || 0);
  }
  endCard(t, s === lastShot);

  renderer.clear(); renderer.render(bgScene, bgCam); renderer.clearDepth(); renderer.render(fx, cam);
  return `${s.dir} ${s.src}@${s.t}`;
}

window.FILM = { ready: true, DURATION: TL.dur, renderAt, SHOTS: SH.map((s) => ({ t0: s.t0, t1: s.t1, set: s.src, name: s.dir })) };
if (!q.get('render')) { const t0 = performance.now(); const loop = async () => { await renderAt(((performance.now() - t0) / 1000) % TL.dur); requestAnimationFrame(loop); }; loop(); }
