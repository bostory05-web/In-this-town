// YouTube thumbnails for LOST LEGENDS Ep. 019 EL DORADO. The film's own painted sets (three.js, soft focus) behind the
// film's own drawn characters at poster size, each with a pale sticker edge. Variants:
//   it   THIS IS IT?!      Haldor stares at the tiny gold raft in his hand
//   man  IT'S NOT A CITY   Haldor stares at the golden king
// Haldor and his hand are a hand-drawn poster portrait (poster.js), not the film's puppet blown up: at this size the
// puppet's shading bands and see-through layers show, and the viewer called it z-fighting.
import * as THREE from 'three';
import { Post } from '../post.js';
import { buildWorld } from './shots.js';
import { Pen, mix } from '../ink/pen.js';
import { CAST } from '../ink/cast.js';
import { actor, shoot } from '../ink/play.js';
import { goldRaft } from './props2.js';
import { twinkle } from './props.js';
import { haldor, handBack, handFront } from './poster.js';

const W = 1920, H = 1080;
for (const [n, u] of [['Luckiest', 'fonts/luckiest.woff2'], ['Anton', 'fonts/anton.woff2']]) { const f = new FontFace(n, `url(${u})`); await f.load(); document.fonts.add(f); }
const canvas = document.getElementById('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.toneMapping = THREE.NoToneMapping;
const post = new Post(renderer, W, H, { samples: 0 }), P = post.U; P.uBars.value = 0; P.uTextAlpha.value = 0;
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 1600), world = await buildWorld(), out = document.getElementById('out'), g = out.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; return [c, x]; };

function back(set, a, { blur = 5, dim = 0, col = '#000', sat = 1.15 } = {}) { const st = world[set]; shoot(cam, { p: a.slice(0, 3), l: a.slice(3, 6), f: a[6] }, null, 0, { t: 2 }); cam.near = 0.1; cam.updateProjectionMatrix(); st.tick(2, cam); cam.updateMatrixWorld();
  Object.assign(P.uBloom, { value: 0.2 }); P.uBloomThresh.value = 0.92; P.uExposure.value = 1; P.uSat.value = sat; P.uContrast.value = 1.07; P.uVignette.value = 0.1; P.uGrain.value = 0; P.uAces.value = 0; P.uSplit.value = 0.25; P.uAberration.value = 0; P.uFade.value = 0; P.uFlash.value = 0; P.uAperture.value = 0; P.uTilt.value = 0; P.uTint.value.setRGB(1, 1, 1); P.uLift.value.setRGB(0, 0, 0); P.uSepia.value = 0;
  post.render(st.scene, cam); g.save(); g.filter = `blur(${blur}px)`; g.drawImage(canvas, -12, -12, W + 24, H + 24); g.restore(); if (dim) { g.fillStyle = col; g.globalAlpha = dim; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
const halo = (x, y, r, c, a, mode = 'screen') => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.save(); g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); };
const rays = (x, y, n, c, a, r0 = 0.1, l = 1800) => { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; const q = g.createRadialGradient(x, y, 60, x, y, l); q.addColorStop(0, c); q.addColorStop(1, c + '00'); g.fillStyle = q; for (let i = 0; i < n; i++) { const b = i / n * 6.283 + r0, w = 3.1416 / n * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b - w) * l, y + Math.sin(b - w) * l); g.lineTo(x + Math.cos(b + w) * l, y + Math.sin(b + w) * l); g.fill(); } g.restore(); };
// a drawn thing at poster size: s px per metre, its own origin at x, y; edge = pale sticker line
function cut(fn, x, y, s, { edge = 9, edgeCol = '#fff8e4', shadow = 26, light = {}, lit, k = 1.7, t = 2 } = {}) { const [c, q] = mk(), pen = new Pen(); Object.assign(pen.light, light); q.setTransform(s, 0, 0, -s, x, y); pen.begin(q, s, t, k); fn(pen, q); q.setTransform(1, 0, 0, 1, 0, 0);
  if (lit) { q.save(); q.globalCompositeOperation = 'source-atop'; for (const [lx, ly, r, col, a] of lit) { const G = q.createRadialGradient(lx, ly, 0, lx, ly, r); G.addColorStop(0, col); G.addColorStop(1, col + '00'); q.globalAlpha = a; q.fillStyle = G; q.fillRect(0, 0, W, H); } q.restore(); }
  if (edge) { const [m, z] = mk(); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = edgeCol; z.fillRect(0, 0, W, H); g.save(); g.shadowColor = 'rgba(10,6,20,0.55)'; g.shadowBlur = shadow; g.shadowOffsetY = 8; const [e, ez] = mk(); for (let i = 0; i < 28; i++) ez.drawImage(m, Math.cos(i / 28 * 6.283) * edge, Math.sin(i / 28 * 6.283) * edge); g.drawImage(e, 0, 0); g.restore(); } g.drawImage(c, 0, 0); }
function words(txt, x, y, size, col, { rot = 0, stroke = 0.17, align = 'left' } = {}) { g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Luckiest`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 18; g.shadowOffsetY = 10; g.strokeStyle = '#1a0f1c'; g.lineWidth = size * stroke; g.strokeText(txt, 0, 0); g.shadowColor = 'transparent'; const q = g.createLinearGradient(0, -size * 0.75, 0, 0); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillText(txt, 0, 0); g.restore(); }
const YEL = ['#fff27a', '#ffc81e'], WHT = ['#ffffff', '#f4ecdc'];
function arrow(a, b, c, w = 34) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; const an = Math.atan2(c[1] - b[1], c[0] - b[0]), tip = (o) => { g.beginPath(); g.moveTo(c[0] + Math.cos(an) * w * 1.9, c[1] + Math.sin(an) * w * 1.9); g.lineTo(c[0] + Math.cos(an + 2.0) * w * 2.0, c[1] + Math.sin(an + 2.0) * w * 2.0); g.lineTo(c[0] + Math.cos(an - 2.0) * w * 2.0, c[1] + Math.sin(an - 2.0) * w * 2.0); g.closePath(); }; for (const [col, o] of [['#ffffff', 20], ['#f0281e', 0]]) { g.strokeStyle = g.fillStyle = col; g.lineWidth = w + o; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); tip(); g.lineWidth = o + 4; g.stroke(); g.fill(); } g.restore(); }

const px = (fn) => (p, q) => { q.setTransform(1, 0, 0, 1, 0, 0); fn(q); };
const burst = (gx, gy) => { back('night', [0, 1.9, 6.5, 0, 2.0, 0, 36], { blur: 9, sat: 1.4, dim: 0.45, col: '#14106a' }); halo(gx, gy, 1500, '#d0207a', 0.85, 'source-over'); halo(gx, gy, 1000, '#ff6a10', 1, 'source-over'); halo(gx, gy, 600, '#ffc42a', 1, 'source-over'); rays(gx, gy, 14, '#ffe070', 0.4); };
const V = {
  it() { const gx = 590, gy = 650, rx = 578, ry = 934, rs = 300; burst(gx, gy); halo(gx, gy, 380, '#fffbe0', 1, 'source-over'); cut(px(haldor), 0, 0, 1, { edge: 12 }); cut(px(handBack), 0, 0, 1, { edge: 12 });
    cut((p, q) => goldRaft(p, q, 2, { shine: 1 }), rx, ry, rs, { edge: 8, edgeCol: '#4a1c08', shadow: 14, k: 2.2, light: { x: -0.4, y: 0.9, shade: 0.3, shadeCol: '#8a3a00', rim: 0.8, rimCol: '#fffbd0', rimW: 1.6 } }); cut(px(handFront), 0, 0, 1, { edge: 0 });
    cut((p) => { for (const [x, y, r] of [[-1.1, 1.3, 0.15], [0.92, 1.55, 0.13], [1.12, 0.92, 0.09], [-1.3, 0.72, 0.09], [0.1, 1.5, 0.11]]) twinkle(p, x, y, r, 1); }, rx, ry, rs, { edge: 0 }); words('THIS IS', 62, 190, 195, WHT, { rot: -0.03 }); words('IT?!', 70, 446, 290, YEL, { rot: -0.03 }); },
  man() { const gx = 560, gy = 640; burst(gx, gy); halo(gx, gy, 380, '#fffbe0', 1, 'source-over'); cut(px(haldor), 0, 0, 1, { edge: 12 });
    const B = actor('king', [[0, { face: 'proud', turn: 0.14, yaw: 0.2, pitch: 0.03, nA: { a: -0.75, e: -0.75, h: 'open' }, fA: { a: 0.75, e: 0.75, h: 'open' } }]], { seed: 8, still: 1 });
    cut((p) => B.draw(p, 2, 0, 0, 1), 545, 1660, 590, { k: 2.4, edge: 11, light: { x: -0.4, y: 0.85, shade: 0.34, shadeCol: '#8a3a00', rim: 0.25, rimCol: '#fffbd0', rimW: 1 } }); cut((p) => { for (const [x, y, r] of [[-0.62, 1.86, 0.1], [0.6, 1.98, 0.09], [0.74, 1.62, 0.06], [-0.8, 1.5, 0.06], [-0.1, 1.24, 0.06]]) twinkle(p, x, y, r, 1); }, 545, 1660, 590, { edge: 0 });
    words("IT'S NOT", 62, 180, 180, WHT, { rot: -0.03 }); words('A CITY', 66, 392, 235, YEL, { rot: -0.03 }); },
};
window.THUMB = { variants: Object.keys(V), render: (n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); V[n](); return out.toDataURL('image/png'); }, ready: true };
