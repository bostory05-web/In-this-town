// Anime Genesis clip editor (text + music, no voice; after the viewer's example): the gameplay plays in a window over
// its own blur, "breaks out" to full screen on the big hits; anime cuts (diagonal slash, flash, RGB split, zoom blur,
// speed lines); a hook title, the game's name in 3D letters on top, two-line captions popping on the beat; an end card.
// The name is lettered here (we have no official logo file). No emojis (the viewer asked for few overlays).
// Render: PAGE=genesis.html EP=anime_genesis W=1080 H=1920 node render/render.mjs video 60 0 21.2 clean.mp4
import * as THREE from 'three';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1080), H = +(q.get('h') || 1920), D = 'anime_genesis_data';
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.autoClear = false;
const TL = await (await fetch(`${D}/timeline.json`)).json();
for (const [n, u] of [['Poppins', 'poppins-black.ttf'], ['Bangers', 'bangers.woff2']]) document.fonts.add(await new FontFace(n, `url(fonts/${u})`).load());
const clamp01 = (v) => Math.min(1, Math.max(0, v)), out3 = (v) => 1 - (1 - clamp01(v)) ** 3;
const back = (v) => { v = clamp01(v); return 1 + 3.2 * (v - 1) ** 3 + 2.2 * (v - 1) ** 2; };
const noise = (t, s) => Math.sin(t * 37.1 + s) * 0.6 + Math.sin(t * 61.7 + s * 2.3) * 0.4;
const BEAT = 60 / TL.bpm, END = TL.end;

// ---------- picture ----------
const tex = new THREE.Texture(); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
const U = { tex: { value: tex }, zoom: { value: 1 }, off: { value: new THREE.Vector2() }, rgb: { value: 0 }, flash: { value: 0 }, blur: { value: 0 },
  lines: { value: 0 }, time: { value: 0 }, hh: { value: 600 }, cy: { value: 960 }, soft: { value: 0 }, slash: { value: -1 }, acc: { value: new THREE.Color('#fff') } };
const bg = new THREE.Scene(), bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
bg.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tex; uniform float zoom, rgb, flash, blur, lines, time, hh, cy, soft, slash; uniform vec2 off; uniform vec3 acc; varying vec2 vUv;
    float h1(float n){ return fract(sin(n) * 43758.5453); }
    vec2 uvOf(vec2 p){ float s = max(1.0, hh / 600.0) * zoom; return clamp((p - vec2(540., cy)) / (vec2(1080., 1200.) * s) + 0.5 + off, 0.002, 0.998); }
    vec3 smp(vec2 p){ vec2 d = (p - vec2(540., cy)) * rgb; return vec3(texture2D(tex, uvOf(p + d)).r, texture2D(tex, uvOf(p)).g, texture2D(tex, uvOf(p - d)).b); }
    vec3 soften(vec2 uv, float r){ vec3 a = vec3(0.); for (int i = 0; i < 40; i++){ float k = sqrt((float(i) + .5) / 40.) * r, an = float(i) * 2.39996;
      a += texture2D(tex, clamp(uv + vec2(cos(an), sin(an) * .9) * k, .002, .998), 3.2).rgb; } return a / 40.; }
    void main(){
      vec2 p = vUv * vec2(1080., 1920.);
      // diagonal anime slash: the halves slide apart while a white blade line runs across
      float sd = dot(p - vec2(540., cy), normalize(vec2(-0.42, 1.))), cutk = slash >= 0. ? exp(-slash * 9.) : 0.;
      vec2 q = p + vec2(1., .42) * sign(sd) * 70. * cutk;
      float dy = abs(p.y - cy) - hh; vec3 c;
      vec3 back_ = soften((p - vec2(540., 960.)) / vec2(1728., 1920.) + .5, .05);
      back_ = mix(vec3(dot(back_, vec3(.333))), back_, 1.35) * .5;
      if (dy < 0.) {
        c = smp(q);
        if (blur > .001) { vec3 a = c; for (int i = 1; i < 12; i++) a += smp(vec2(540., cy) + (q - vec2(540., cy)) * (1. - blur * float(i) / 11.)); c = a / 12.; }
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, 1.16); c = (c - .5) * 1.07 + .51;
        if (lines > .001) { vec2 v = (p - vec2(540., cy)) / 1000.; float a = floor((atan(v.y, v.x) / 6.2831853 + .5) * 150.);
          c = mix(c, vec3(1.), step(.7, h1(a * 1.7 + floor(time * 24.) * 3.1)) * smoothstep(.34 + .2 * h1(a + 9.), .85, length(v)) * lines * .8); }
        if (hh < 950.) c *= smoothstep(0., 90., -dy) * .25 + .75;
      } else c = back_ * (1. - .35 * exp(-dy / 60.));
      if (hh < 950.) c = mix(c, acc * 1.1, smoothstep(5., 3., abs(dy)) * .95) + acc * exp(-abs(dy) / 16.) * .28;
      if (soft > 0.) c = mix(c, back_ * 1.5, soft);
      if (slash >= 0.) { float run = clamp(slash / .1, 0., 1.); float w = 16. * exp(-slash * 14.);
        c += vec3(1.) * smoothstep(w, w * .3, abs(sd)) * step(p.x / 1080., run) * step(.4, w); }
      c = mix(c, vec3(1.), flash); gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    }` })));
const cache = new Map();
function load(u) { if (!cache.has(u)) { const im = new Image(); im.src = u; cache.set(u, im.decode().then(() => im)); if (cache.size > 6) cache.delete(cache.keys().next().value); } return cache.get(u); }

// ---------- 3D layer (z = 0 is 1:1 with the frame) ----------
const fx = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 10, 20000); cam.position.z = 960 / Math.tan(Math.PI / 12);
function sprite(w, h, draw, order = 10, depth = 0, side = '#000') { // depth > 0 stacks darker copies behind: solid 3D letters
  const mk = (d) => { const c = document.createElement('canvas'); c.width = w; c.height = h; d(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h), mats = [];
  const add = (t, z, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); m.position.z = z; m.renderOrder = o; g.add(m); mats.push(m.material); return m; };
  if (depth) { const t = mk((x) => { draw(x); x.globalCompositeOperation = 'source-in'; x.fillStyle = side; x.fillRect(0, 0, w, h); }); for (let i = 10; i >= 1; i--) add(t, -depth * i / 10, order + (10 - i) * 0.01); }
  add(mk(draw), 0, order + 0.5); g.visible = false; g.userData.op = (o) => mats.forEach((m) => { m.opacity = o; }); fx.add(g); return g;
}
function text(x, s, X, Y, size, fill, stroke, font = 'Poppins', align = 'center') {
  x.font = `${size}px ${font}`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round';
  if (stroke) { x.lineWidth = stroke; x.strokeStyle = '#000'; x.strokeText(s, X, Y); } x.fillStyle = fill; x.fillText(s, X, Y);
}
const probe = document.createElement('canvas').getContext('2d');
const width = (s, size, font = 'Poppins') => { probe.font = `${size}px ${font}`; return probe.measureText(s).width; };
const grad = (x, y0, y1, ...cs) => { const g = x.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => g.addColorStop(i / (cs.length - 1), c)); return g; };
function pop(m, t, t0, t1, x, y, s = 1, rot = 0) {
  m.visible = t >= t0 && t < t1; if (!m.visible) return; const k = t - t0, o = clamp01((t1 - t) / 0.08);
  m.scale.setScalar(s * (1 + 0.9 * Math.exp(-k * 26)) * (0.55 + 0.45 * back(k / 0.13)) * (0.8 + 0.2 * o)); m.userData.op(o * clamp01(k / 0.03 + 0.4));
  m.position.set(x, y, 0); m.rotation.set(0, 0, rot);
}
// the game's name
const name = sprite(1000, 420, (x) => {
  const line = (s, y, size, a, b, c) => { x.save(); x.translate(500, y); x.transform(1, 0, -0.12, 1, 0, 0); x.letterSpacing = '6px';
    text(x, s, 0, 0, size, '#0b0716', 44, 'Bangers'); x.lineWidth = 16; x.strokeStyle = '#fff'; x.strokeText(s, 0, 0); x.fillStyle = grad(x, -size * .42, size * .42, a, b, c); x.fillText(s, 0, 0); x.restore(); };
  line('ANIME', 115, 190, '#FFF6B0', '#FFC21A', '#FF6A00'); line('GENESIS', 295, 220, '#D9FBFF', '#38BDFF', '#5B3BFF');
}, 40, 46, '#1a0b3d');
const status = sprite(900, 100, (x) => { x.fillStyle = '#0b0716'; x.beginPath(); x.roundRect(70, 8, 760, 80, 40); x.fill(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(); text(x, 'OUT NOW • FREE ON ROBLOX', 450, 51, 45, '#fff', 0); }, 40);

// hook title
let hy = 690; const hook = TL.hook.map((h) => {
  const full = h.parts.map((p) => p[0]).join(''), base = h.big ? 230 : h.small ? 54 : 124, size = Math.min(base, base * 960 / width(full, base)), hgt = size * 1.12;
  const m = sprite(1080, Math.ceil(size * 1.7), (x) => { let cx = 540 - width(full, size) / 2; const y = size * .85;
    for (const pass of [0, 1]) { let X = cx; for (const [s, c] of h.parts) { if (!pass) { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 18; x.shadowOffsetY = 8; } else x.shadowColor = 'transparent';
      const col = c === 1 ? grad(x, y - size * .4, y + size * .4, '#FFFBC2', '#FFD21A') : c === 2 ? grad(x, y - size * .4, y + size * .4, '#FF9A8A', '#FF1E2D') : '#fff';
      if (!pass) { x.font = `${size}px Poppins`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * .2; x.strokeStyle = '#000'; x.strokeText(s, X, y); } else text(x, s, X, y, size, col, 0, 'Poppins', 'left');
      X += width(s, size); } } }, 30, h.big ? 60 : 0, '#5c0410');
  hy -= hgt / 2; const y = hy; hy -= hgt / 2; return { ...h, m, y };
});
// captions: words pop one after the other on the 8ths
const caps = TL.caps.map((c) => {
  let i = 0; const ws = []; c.lines.forEach((ln, li) => {
    const txt = ln.map((w) => w.replace('*', '')), hot = ln.some((w) => w[0] === '*'), base = hot ? 150 : 104;
    let size = base; const full = txt.join('   '), tw = width(full, base) - (txt.length - 1) * width(' ', base) * 1.2; if (tw > 980) size *= 980 / tw;
    const sp = width(' ', size) * 1.8; let X = -(txt.reduce((a, w) => a + width(w, size), 0) + sp * (txt.length - 1)) / 2;
    ln.forEach((w, k) => { const s = txt[k], w1 = width(s, size), isHot = w[0] === '*';
      const m = sprite(Math.ceil(w1 + 90), Math.ceil(size * 1.6), (x) => { const y = size * .8, cx = (w1 + 90) / 2; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 14; x.shadowOffsetY = 8; text(x, s, cx, y, size, '#000', size * .2); x.shadowColor = 'transparent';
        text(x, s, cx, y, size, isHot ? grad(x, y - size * .42, y + size * .42, '#fff', c.col, c.col) : '#fff', 0); }, 30 + i * 0.6);
      ws.push({ m, x: X + w1 / 2, y: (li ? -508 : -386) + (c.dy || 0), t: c.t0 + i * BEAT / 2 }); X += w1 + sp; i++; }); });
  return { ...c, ws };
});
// end card
const play = sprite(900, 150, (x) => text(x, 'PLAY IT NOW ON ROBLOX', 450, 76, 66, '#fff', 20), 40);
const bar = sprite(900, 170, () => {}, 40), barTex = bar.children[0].material.map; let barKey = '';
function drawBar(n, caret) { const key = n + '|' + caret; if (key === barKey) return; barKey = key; const c = barTex.image, x = c.getContext('2d'); x.clearRect(0, 0, 900, 170);
  x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 20; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(20, 20, 860, 124, 62); x.fill(); x.shadowColor = 'transparent';
  x.lineWidth = 11; x.strokeStyle = '#7b8190'; x.lineCap = 'round'; x.beginPath(); x.arc(96, 78, 27, 0, 7); x.stroke(); x.beginPath(); x.moveTo(116, 98); x.lineTo(138, 120); x.stroke();
  const s = 'Anime Genesis'.slice(0, n); text(x, s, 176, 85, 68, '#12131a', 0, 'Poppins', 'left'); if (caret) x.fillRect(182 + width(s, 68), 48, 7, 66); barTex.needsUpdate = true; }
const btn = sprite(760, 210, (x) => { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24; x.shadowOffsetY = 10; x.fillStyle = grad(x, 30, 170, '#4DFF8A', '#12B84B'); x.beginPath(); x.roundRect(30, 25, 700, 150, 75); x.fill(); x.shadowColor = 'transparent'; x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(112, 64); x.lineTo(112, 138); x.lineTo(174, 101); x.fill(); text(x, 'PLAY FREE', 430, 106, 88, '#fff', 14); }, 41);
const bio = sprite(900, 110, (x) => text(x, 'GAME LINK IN BIO', 450, 56, 62, '#FFE600', 18), 40);
// embers
const NP = 90, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const x = dot.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
const embers = new THREE.Points(pg, new THREE.PointsMaterial({ size: 26, map: new THREE.CanvasTexture(dot), transparent: true, depthTest: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); embers.renderOrder = 5; embers.frustumCulled = false; fx.add(embers);
const rnd = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const SH = TL.shots;
async function renderAt(t) {
  let si = SH.findIndex((s) => t + 1e-4 < s.t1); if (si < 0) si = SH.length - 1; const s = SH[si], u = Math.max(0, t - s.t0), f = s.fx || [], has = (k) => f.includes(k);
  const i = Math.min(s.n, Math.floor(u * TL.fps + 0.01) + 1), url = (k) => `${D}/${s.dir}/${String(k).padStart(4, '0')}.jpg`;
  const img = await load(url(i)); if (tex.image !== img) { tex.image = img; tex.needsUpdate = true; } if (i < s.n) load(url(i + 1));
  const bt = (t % BEAT), kick = t >= 3.2 ? Math.exp(-bt * 12) : 0;
  U.zoom.value = 1.03 + 0.14 * Math.exp(-u * 9) + (has('zoom') ? 0.22 * Math.exp(-u * 7) : 0) + 0.03 * Math.min(u, 2) + 0.012 * kick;
  const sh = has('shake') ? 0.02 * Math.exp(-u * 4.5) : 0; U.off.value.set(noise(t, 1) * sh, noise(t, 7) * sh);
  U.rgb.value = (has('rgb') ? 0.05 : 0.01) * Math.exp(-u * 10); U.blur.value = has('blur') || has('zoom') ? 0.22 * Math.exp(-u * 10) : 0;
  U.flash.value = has('flash') && t > 0.1 ? 0.6 * Math.max(0, 1 - u / 0.12) : 0; U.slash.value = has('slash') && u < 0.5 ? u : -1;
  U.time.value = t; U.lines.value = has('full') ? 0.8 : has('shake') ? 0.9 * Math.exp(-u * 4) : 0;
  const full = has('full') ? Math.min(out3(u / 0.14), SH[si + 1] && !SH[si + 1].fx.includes('full') ? clamp01((s.t1 - t) / 0.1) : 1) : 0;
  const k = si > 0 && SH[si - 1].fx.includes('full') && has('full') ? 1 : full; U.hh.value = 600 + 380 * k; U.cy.value = 920 + 40 * k;
  U.soft.value = has('soft') ? 0.85 * out3(u / 0.3) : 0;
  const cap = caps.find((c) => t >= c.t0 && t < c.t1); U.acc.value.set(cap ? cap.col : t < 3.2 ? '#FF3B3B' : '#38BDFF').convertLinearToSRGB();

  hook.forEach((h) => pop(h.m, t < 0.02 && h.t === 0 ? 0.06 : t, h.t, 3.2, 0, h.y, h.big ? 1 + 0.03 * Math.exp(-((t + 9) % BEAT) * 10) : 1));
  hook.forEach((h) => { if (h.big) h.m.rotation.y = 0.16 * Math.sin(t * 3); });
  // the name: slams in on the drop, stays on top, then comes to the middle for the end card
  if (t < END) { pop(name, t, 3.2, 99, 0, 725, 0.76 + 0.022 * kick); pop(status, t, 3.6, END, 0, 535, 0.92); }
  else { const e = out3((t - END) / 0.25); name.visible = true; name.userData.op(1); name.position.set(0, 725 - 285 * e, 0); name.scale.setScalar(0.76 + 0.3 * e + 0.03 * kick); status.visible = false; }
  name.rotation.set(0.06 * Math.sin(t * 2.1), 0.2 * Math.sin(t * 1.7), 0);
  for (const c of caps) for (const w of c.ws) pop(w.m, t, w.t, c.t1, w.x, w.y);
  pop(play, t, END + 0.4, 99, 0, 130); pop(bar, t, END + 0.6, 99, 0, -20); pop(btn, t, END + 0.8, 99, 0, -215, 1 + 0.045 * kick - 0.1 * Math.exp(-(((t - END - 2) / 0.05) ** 2))); pop(bio, t, END + 1.2, 99, 0, -385);
  if (bar.visible) { const n = Math.round(13 * clamp01((t - END - 0.8) / 0.8)); drawBar(n, n < 13 || Math.floor(t * 3) % 2 === 0); }
  for (let j = 0; j < NP; j++) { const v = 160 + 320 * rnd(j + 5); pp[j * 3] = (rnd(j) - .5) * 1300 + 40 * Math.sin(t * 2 + j); pp[j * 3 + 1] = ((rnd(j + 50) * 2100 + t * v) % 2100) - 1050; pp[j * 3 + 2] = -300 + 900 * rnd(j + 90); }
  pg.attributes.position.needsUpdate = true; embers.material.color.copy(U.acc.value); embers.material.opacity = 0.75;
  renderer.clear(); renderer.render(bg, bgCam); renderer.clearDepth(); renderer.render(fx, cam); return s.dir;
}
window.FILM = { ready: true, DURATION: TL.dur, renderAt, SHOTS: SH.map((s) => ({ t0: s.t0, t1: s.t1, set: s.src, name: s.dir })) };
if (!q.get('render')) { const a = performance.now(), l = async () => { await renderAt(((performance.now() - a) / 1000) % TL.dur); requestAnimationFrame(l); }; l(); }
