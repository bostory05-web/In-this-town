// THE SECOND ENVELOPE (v2): the shot list. Fast, mostly visual, every two-shot has an action; 36 short lines.
// Every shot: dur, set (+ tod, so), cam(lt, u), actors(lt, u) -> [{ id, x, y, pose } | { cat } | { fn }], fg, over(g, cam, lt),
// fx { rain, petals, leaves, focus, sepia }, lines [[id, at]], sfx [[at, name]], music (the cue that starts here), fades.
import { SETS, S, ease, easeOut, easeIn, lerp, seg, clamp, camAB, face, chest, walker, walkPose, scr, bigHand, fist, teapot, KNEEL, photoCard, focusLines, prop, drawChar, W, TAU, INK } from './kit.js';
import { LINES } from './timing.js';
import { keys, snap } from './motion.js';
import { dust } from './kit.js';
const L = (id) => (LINES[id] ? LINES[id].dur : 2.5);   // 2.5 s stands in until a take exists
const C = (x, y, z) => ({ x, y, z });
const WIDE = C(0, -300, 1);
const KAITO_X = -300, DAICHI_X = 300;

// a person kneeling behind the low table (the table hides the legs)

// the noodles Daichi tosses: strands flying up and falling back (u 0..1 over the toss)
function noodles(g, cam, x, y0, u, onHead) {
  const [sx, sy] = (() => { const z = cam.z; return [W.w / 2 + (x - cam.x) * z, W.h / 2 + (y0 - cam.y) * z]; })(); const z = cam.z;
  g.save(); g.translate(sx, sy); g.scale(z, z); g.strokeStyle = '#f3d27a'; g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const h = onHead ? -40 : -Math.sin(Math.PI * clamp(u)) * 420, ox = onHead ? (i - 4) * 9 * (Math.abs(i - 4) > 1 ? 3.2 : 1) : (i - 4) * 14 + Math.sin(u * 9 + i) * 10;
    const len = onHead ? (Math.abs(i - 4) > 1 ? 13 : 3) : 0;
    g.beginPath(); g.moveTo(ox, h); for (let k = 1; k <= 8; k++) g.lineTo(ox + Math.sin(k * 1.3 + i + u * 12) * (onHead ? 6 : 12), h + (onHead ? k * len : k * 18 * (u < 0.5 ? -0.4 : 1)));
    g.strokeStyle = INK; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#f3d27a'; g.lineWidth = 6; g.stroke();
  }
  g.restore();
}
function barrel(g, cam, x) { const z = cam.z, [sx, sy] = scr(cam, x, 0); g.save(); g.translate(sx, sy); g.scale(z, z); g.beginPath(); g.moveTo(-95, 0); g.quadraticCurveTo(-120, -150, -95, -300); g.lineTo(95, -300); g.quadraticCurveTo(120, -150, 95, 0); g.closePath(); g.fillStyle = '#8a5a34'; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); for (const y of [-60, -240]) { g.fillStyle = '#4a4a52'; g.fillRect(-108, y - 10, 216, 20); } g.restore(); }
function post(g, cam, x) { const z = cam.z, [sx, sy] = scr(cam, x, 0); g.save(); g.translate(sx, sy); g.scale(z, z); g.fillStyle = '#5a3a26'; g.fillRect(-14, -700, 28, 700); g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(-14, -700, 28, 700); g.restore(); }
function crate(g, cam, x, w = 260, h = 240) { const z = cam.z, [sx, sy] = scr(cam, x, 0); g.save(); g.translate(sx, sy); g.scale(z, z); g.fillStyle = '#7a5a3a'; g.fillRect(-w / 2, -h, w, h); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(-w / 2, -h, w, h); g.beginPath(); g.moveTo(-w / 2, -h); g.lineTo(w / 2, 0); g.moveTo(w / 2, -h); g.lineTo(-w / 2, 0); g.stroke(); g.restore(); }
function waterFront(g, cam, y, t) { const z = cam.z, [, sy] = scr(cam, 0, y); const gr = g.createLinearGradient(0, sy, 0, W.h); gr.addColorStop(0, 'rgba(90,166,214,0.92)'); gr.addColorStop(1, 'rgba(40,100,150,0.95)'); g.fillStyle = gr; g.fillRect(0, sy, W.w, W.h - sy);
  g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 30; i++) g.fillRect((i * 173 + t * 40) % W.w, sy + 10 + (i * 37) % (W.h - sy), 60 + (i % 4) * 20, 3); }
// water from world y yw down to the bank edge yb, then the grassy bank in front (Daichi in the river, Kaito on the bank)
function waterBank(g, cam, yw, yb, t) {
  const [, sw] = scr(cam, 0, yw), [, sb] = scr(cam, 0, yb); const gr = g.createLinearGradient(0, sw, 0, sb); gr.addColorStop(0, 'rgba(110,180,225,0.9)'); gr.addColorStop(1, 'rgba(60,130,190,0.97)'); g.fillStyle = gr; g.fillRect(0, sw, W.w, sb - sw);
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (let i = 0; i < 18; i++) g.fillRect((i * 197 + t * 30) % W.w, sw + 6 + (i * 41) % Math.max(10, sb - sw - 10), 50 + (i % 3) * 30, 3);
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(0, sw - 2, W.w, 4);
  const gb = g.createLinearGradient(0, sb, 0, W.h); gb.addColorStop(0, '#79b452'); gb.addColorStop(1, '#4f8a3a'); g.fillStyle = gb; g.beginPath(); g.moveTo(0, sb + 8); for (let x = 0; x <= W.w; x += 60) g.lineTo(x, sb + Math.sin(x * 0.03) * 6); g.lineTo(W.w, W.h); g.lineTo(0, W.h); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
}
function splash(g, cam, x, y, u) { if (u <= 0 || u >= 1) return; const z = cam.z, [sx, sy] = scr(cam, x, y); g.fillStyle = `rgba(255,255,255,${0.9 * (1 - u)})`;
  for (let i = 0; i < 16; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 15), d = 260 * z * easeOut(u); g.beginPath(); g.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d * 1.4 + 300 * z * u * u, (14 - u * 10) * z, 0, TAU); g.fill(); } }
function stone(g, cam, x0, y0, u) { if (u <= 0 || u >= 1) return; const z = cam.z; const x = x0 + u * 900, hop = Math.abs(Math.sin(u * Math.PI * 4)) * 60 * (1 - u); const [sx, sy] = scr(cam, x, y0 - hop); g.beginPath(); g.ellipse(sx, sy, 10 * z, 6 * z, 0, 0, TAU); g.fillStyle = '#5a5a60'; g.fill();
  for (let k = 1; k < 4; k++) { const ku = k / 4; if (u > ku) { const [rx, ry] = scr(cam, x0 + ku * 900, y0); const rr = (u - ku) * 300 * z; g.beginPath(); g.ellipse(rx, ry, rr, rr * 0.25, 0, 0, TAU); g.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.7 - (u - ku) * 3)})`; g.lineWidth = 3; g.stroke(); } } }
function lightning(g, lt, at) { const k = lt - at; if (k < 0 || k > 0.5) return; const a = k < 0.08 ? 0.85 : k < 0.16 ? 0.2 : k < 0.24 ? 0.6 : 0.6 * (1 - (k - 0.24) / 0.26); g.fillStyle = `rgba(220,230,255,${Math.max(0, a)})`; g.fillRect(0, 0, W.w, W.h); }
function sweatBig(g, x, y, s) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30 * s, y + 50 * s, x, y + 60 * s); g.quadraticCurveTo(x - 30 * s, y + 50 * s, x, y); g.fillStyle = 'rgba(170,215,255,0.95)'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
function towel(g, cam, x, y, sc) { const z = cam.z, [sx, sy] = scr(cam, x, y); g.save(); g.translate(sx, sy); g.scale(z * sc, z * sc); g.beginPath(); g.moveTo(-80, 10); g.quadraticCurveTo(0, -90, 80, 10); g.lineTo(95, 90); g.lineTo(60, 40); g.lineTo(-60, 40); g.lineTo(-95, 90); g.closePath(); g.fillStyle = '#f6f4ee'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.restore(); }
function textCenter(g, s, y, a, size = 64) { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 12; g.fillText(s, W.w / 2, y); g.restore(); }


const roofBase = { set: 'roof', tod: 'night', fx: { rain: 1 } };
const sh = [];
const add = (o) => sh.push(o);
const K = keys;
// poses used again and again
const kn = { kneel: true };
const BLADE_LOW = { armR: { a: 0.25, b: 0.2 }, hold: { R: { kind: 'blade', rot: 2.6 } } };
const BLADE_FWD = { armR: { a: 1.45, b: 0.05 }, hold: { R: { kind: 'blade', rot: 0 } } };
const SIT_DY = 1.8 * S;                       // how far a seated figure sits lower (front view)
const ROD = (rot) => ({ kind: 'stick', rot, s: 1 });
// a person lying on the ground (drawn rotated about the feet): ang > 0 tips the head to screen left
function lying(id, x, y, ang, pose) { return { fn: (g, cam) => { const [sx, sy] = scr(cam, x, y); g.save(); g.translate(sx, sy); g.rotate(-ang); drawChar(g, id, { ...pose, x: 0, y: 0, s: S * cam.z, shadow: false }); g.restore(); } }; }
function snoreBubble(g, cam, x, y, lt) { const [sx, sy] = scr(cam, x, y); const k = (Math.sin(lt * 1.6) + 1) / 2; g.beginPath(); g.arc(sx, sy, (16 + 26 * k) * cam.z / 1.45, 0, TAU); g.fillStyle = 'rgba(190,225,255,0.6)'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
function trembleFist(g, lt, amt, open = 0) {
  const j = Math.sin(lt * 47) * amt, sq = 1 + 0.02 * Math.sin(lt * 3);
  g.save(); g.translate(W.w / 2 - 60 + j * 300, W.h / 2 + 60); g.rotate(-0.45 + j); g.scale(sq, sq);
  g.save(); g.translate(0.27 * 340, 0); g.scale(340, 340); prop(g, 'blade'); g.restore();
  if (open < 0.5) fist(g, 0, 0, 200, 0, '#f4d9c6', '#25262f'); else bigHand(g, 0, 40, 200, 0.2, '#f4d9c6', '#25262f', true);
  g.restore();
  for (let i = 0; i < 3; i++) { const y = ((lt * 600 + i * 300) % 900); g.beginPath(); g.ellipse(W.w / 2 + 380, W.h / 2 - 60 + y * 0.4, 6, 12, 0, 0, TAU); g.fillStyle = 'rgba(200,220,255,0.8)'; g.fill(); }
}

// ================================================================ COLD OPEN: the chase over the roofs, the blade, the choice
add({ name: 'open run', dur: 2.6, ...roofBase, fx: { rain: 1, speed: 0.9, speedDir: -1 }, music: 'open', sfx: [[0, 'rain'], [0.1, 'run_roof'], [1.7, 'thunder']], fadeIn: 0.25,
  cam: (lt) => C(-1000 + 950 * lt + 120, -440, 1.35),
  actors: (lt) => { const k = walker(-1000, 950, lt, 1, { brows: 'angry', eyes: 'narrow', hold: { R: { kind: 'blade', rot: 2.6 } } }); return [{ id: 'kaito', x: k.x, pose: k.pose }]; },
  over: (g, cam, lt) => lightning(g, lt, 1.7) });
const RUN_K = { view: 'side', dir: 1, ...walkPose(0.5, 1), brows: 'angry', eyes: 'narrow', hold: { R: { kind: 'blade', rot: 2.6 } } };
const TUCK = { view: 'side', dir: 1, legL: { a: 1.35, b: 2.4 }, legR: { a: 0.95, b: 2.1 }, armL: { a: -0.9, b: -0.3 }, armR: { a: -1.1, b: -0.2 }, lean: 0.35, brows: 'angry', eyes: 'narrow', hold: { R: { kind: 'blade', rot: 2.6 } } };
const REACH_DOWN = { view: 'side', dir: 1, legL: { a: 0.5, b: 0.6 }, legR: { a: -0.2, b: 0.3 }, armL: { a: 1.0, b: 0.3 }, armR: { a: 0.9, b: 0.2 }, lean: 0.1, brows: 'angry', eyes: 'narrow', hold: { R: { kind: 'blade', rot: 2.6 } } };
add({ name: 'open leap', dur: 2.0, ...roofBase, fx: { rain: 1, speed: 1, speedDir: -1 }, sfx: [[0.2, 'whoosh'], [1.0, 'thunder']],
  cam: (lt) => { const u = seg(lt, 0.15, 1.7); return C(lerp(-760, 760, u) * 0.9, -480 - Math.sin(Math.PI * u) * 280 - 330, 1.2); },
  actors: (lt) => { const u = seg(lt, 0.15, 1.7); return [{ id: 'kaito', x: lerp(-760, 760, u), y: -480 - Math.sin(Math.PI * u) * 280, pose: K('kaito', lt, [[0, RUN_K], [0.4, TUCK], [1.35, TUCK], [1.75, REACH_DOWN]], 0.25) }]; },
  over: (g, cam, lt) => lightning(g, lt, 1.0) });
const SQUAT = { view: 'side', dir: 1, crouch: 2.35, legL: { a: 1.05, b: 2.1 }, legR: { a: 0.85, b: 1.9 }, lean: 0.45, armR: { reach: [1.3, 2.9] }, armL: { a: -0.7, b: 0.3 }, brows: 'angry', eyes: 'narrow', hold: { R: { kind: 'blade', rot: 2.2 } } };
const STAND_BLADE = { view: 'side', dir: 1, ...BLADE_LOW, brows: 'angry', eyes: 'narrow' };
const DAICHI_BACK = { view: 'side', dir: 1, brows: 'sad', eyes: 'narrow' };
add({ name: 'open land', dur: 1.7, ...roofBase, sfx: [[0.2, 'thud']], shake: [[0.2, 45, 0.45]],
  cam: (lt, u) => camAB(C(-120, -440, 1.4), C(-60, -460, 1.45), u),
  actors: (lt) => [{ id: 'kaito', x: -330, y: lerp(-760, 0, easeIn(seg(lt, 0, 0.2))), pose: K('kaito', lt, [[0, REACH_DOWN], [0.2, SQUAT, { tr: 0.06, ease: (u) => u }], [1.0, SQUAT], [1.6, STAND_BLADE]], 0.45) },
    { fn: (g, cam) => dust(g, cam, -330, 0, seg(lt, 0.2, 0.95), 1.2) }, { id: 'daichi', x: 330, pose: DAICHI_BACK }] });
add({ name: 'open h1', dur: 0.5 + L('h1') + 0.8, ...roofBase, lines: [['h1', 0.5]], sfx: [[0.15, 'draw']],
  cam: (lt, u) => camAB(C(0, -470, 1.35), C(220, -500, 2.05), ease(seg(u, 0.1, 0.8))),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: K('kaito', lt, [[0, STAND_BLADE], [0.45, { ...STAND_BLADE, ...BLADE_FWD }]], 0.3) },
    { id: 'daichi', x: 330, pose: { ...DAICHI_BACK, talk: 'h1', noGesture: true, tilt: 0.1, scarfWave: 1 + 0.5 * Math.sin(lt * 5) } }] });
add({ name: 'open tremble', dur: 1.8, set: 'mood', so: { c: ['#05081a', '#1c2a52'] }, fx: { rain: 0.6 }, sfx: [[0.1, 'rain']],
  over: (g, cam, lt) => trembleFist(g, lt, 0.012) });
add({ name: 'open eyes', dur: 2.0, set: 'mood', so: { c: ['#04061a', '#1a2448'] }, fx: { rain: 0.7 },
  cam: (lt, u) => camAB(face(0, 6.5, 0), face(0, 8, 0), u), actors: (lt) => [{ id: 'kaito', x: 0, pose: { eyes: lt < 1 ? 'narrow' : 'normal', brows: lt < 1 ? 'angry' : 'worried', sweat: lt > 0.8, still: true } }] });
add({ name: 'open h2', dur: 0.35 + L('h2') + 0.6, set: 'mood', so: { c: ['#1a0204', '#7a1010'], lines: 0.6 }, lines: [['h2', 0.35]], impact: [0], sfx: [[0, 'impact']],
  cam: (lt, u) => camAB(face(0, 4.2), face(0, 5.2), easeOut(u)), actors: () => [{ id: 'boss', x: 0, pose: { talk: 'h2', brows: 'cold', eyes: 'narrow', smile: 0.15 } }] });
const BLADE_HIGH = { view: 'side', dir: 1, armR: { reach: [0.5, -3.0] }, armL: { reach: [0.7, -2.6] }, lean: -0.12, hold: { R: { kind: 'blade', rot: -1.9 } }, brows: 'angry', eyes: 'narrow' };
add({ name: 'open swing', dur: 2.5, ...roofBase, sfx: [[0.9, 'thunder']], shake: [[0.9, 22, 0.5]], impact: [0.95],
  cam: (lt, u) => camAB(C(0, -470, 1.3), C(0, -490, 1.5), easeOut(u)),
  actors: (lt) => [{ id: 'kaito', x: -260, pose: K('kaito', lt, [[0, { ...STAND_BLADE, ...BLADE_FWD }], [0.7, BLADE_HIGH]], 0.35) }, { id: 'daichi', x: 330, pose: { ...DAICHI_BACK, eyes: 'closed', scarfWave: 1.4 } }],
  over: (g, cam, lt) => { lightning(g, lt, 0.9); if (lt > 1.6) { g.fillStyle = `rgba(255,255,255,${seg(lt, 1.6, 2.5)})`; g.fillRect(0, 0, W.w, W.h); } } });

// ================================================================ ACT 1: brothers
add({ name: 'valley day', dur: 5.5, set: 'valley', tod: 'day', music: 'theme', sfx: [[0, 'birds']], flashIn: 0.9,
  cam: (lt, u) => camAB(C(-450, -260, 1.05), C(250, -240, 1.0), ease(u)) });
const KID_D = { view: 'side', dir: 1, smile: 0.8 };
add({ name: 'river kids', dur: 5, set: 'river', tod: 'sunset', fx: { petals: 1 }, sfx: [[0, 'river'], [1.15, 'whoosh_soft'], [1.5, 'plop'], [1.85, 'plop'], [2.25, 'plop']],
  cam: (lt, u) => camAB(C(0, -260, 1.15), C(120, -280, 1.2), u),
  actors: (lt) => [{ id: 'kaitoKid', x: -160, pose: K('kaitoKid', lt, [[0, { view: 'side', dir: 1, armR: { a: 0.3, b: 0.4 } }], [2.6, { view: 'side', dir: 1, armL: { a: 2.6, b: 0.3 }, armR: { a: 2.5, b: 0.3 }, eyes: 'happy', smile: 0.9, mouth: 0.5 }], [3.6, { view: 'side', dir: 1, armL: { a: 0.4, b: 0.6 }, armR: { a: 0.5, b: 0.8 }, eyes: 'happy', smile: 0.7 }]]) },
    { id: 'daichiKid', x: 160, pose: K('daichiKid', lt, [[0, { ...KID_D, armR: { a: -0.5, b: 0.6 } }], [0.9, { ...KID_D, armR: { a: -1.3, b: 0.7 }, lean: -0.15 }], [1.15, { ...KID_D, armR: { a: 1.8, b: 0.2 }, lean: 0.25 }, { tr: 0.15 }], [2.4, { ...KID_D, armR: { a: 0.3, b: 0.3 }, eyes: 'happy', mouth: 0.5 }]]) },
    { fn: (g, cam) => stone(g, cam, 260, -60, seg(lt, 1.15, 2.7)) }] });
add({ name: 'kids palms', dur: 4.5, set: 'river', tod: 'sunset', fx: { petals: 1 }, sfx: [[1.4, 'chime']],
  cam: (lt, u) => camAB(chest(0, 2.1, true), chest(0, 2.25, true), u),
  actors: (lt) => [{ id: 'kaitoKid', x: -150, pose: K('kaitoKid', lt, [[0, { turn: 0.5, look: 0.8 }], [1.6, { turn: 0.5, look: 0.8, armL: { reach: [-0.5, -1.3] }, showPalm: 'L' }], [2.8, { turn: 0.5, look: 0.8, armL: { reach: [-0.5, -1.3] }, showPalm: 'L', smile: 0.6, eyes: 'happy' }]]) },
    { id: 'daichiKid', x: 150, pose: K('daichiKid', lt, [[0, { turn: -0.5, look: -0.8, smile: 0.8 }], [0.7, { turn: -0.5, look: -0.8, armR: { reach: [0.5, -1.3] }, showPalm: 'R', smile: 0.8, mouth: 0.4 }], [2.6, { turn: -0.5, look: -0.8, armR: { reach: [0.5, -1.3] }, showPalm: 'R', smile: 0.9, eyes: 'happy' }]]) }] });
add({ name: 'kids hands clasp', dur: 3.2, set: 'mood', so: { c: ['#7a3a5a', '#ffb070'], bokeh: 1 }, fx: { petals: 0.6 }, sfx: [[1.0, 'clasp']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.2, 1.0)); bigHand(g, W.w / 2 - 420 + 300 * u, W.h / 2 + 80, 190, 0.9, '#f4d9c6', '#3a5a8c', true, 1); bigHand(g, W.w / 2 + 420 - 300 * u, W.h / 2 + 80, 190, -0.9, '#f6dcc6', '#ef7c22', true, -1);
    if (lt > 1.0) { const k = seg(lt, 1.0, 2.0); g.fillStyle = `rgba(255,240,200,${0.5 * (1 - k)})`; g.beginPath(); g.arc(W.w / 2, W.h / 2 - 40, 300 * k, 0, TAU); g.fill(); } } });
add({ name: 'adult hands clasp', dur: 1.6, set: 'mood', so: { c: ['#6aa0c8', '#fff0d0'], bokeh: 0.6 },
  over: (g, cam, lt) => { const p = Math.sin(lt * 9) * 6 * (1 - seg(lt, 0, 1)); bigHand(g, W.w / 2 - 120, W.h / 2 + 80 + p, 230, 0.9, '#f4d9c6', '#25262f', true, 1); bigHand(g, W.w / 2 + 120, W.h / 2 + 80 + p, 230, -0.9, '#f6dcc6', '#3f6b46', true, -1); } });
// --- sparring with sticks: Daichi charges, Kaito ducks, Daichi flies on and lands on his face
const K_STANCE = { view: 'side', dir: 1, armR: { a: 1.1, b: 0.9 }, armL: { a: 0.9, b: 1.2 }, hold: { R: ROD(0.5) }, legL: { a: -0.35, b: 0.1 }, legR: { a: 0.35, b: 0.2 }, brows: 'angry', smile: 0.3 };
const K_DUCK = { ...K_STANCE, crouch: 2.0, legL: { a: 0.9, b: 1.8 }, legR: { a: 0.6, b: 1.6 }, lean: 0.35, eyes: 'narrow' };
add({ name: 'spar charge', dur: 3.2, set: 'street', tod: 'day', music: 'comedy', sfx: [[0, 'street'], [0.6, 'run'], [1.95, 'whoosh'], [2.6, 'thud']], fx: { speed: (lt) => (lt > 0.6 && lt < 2.4 ? 0.7 : 0), speedDir: 1 },
  cam: (lt, u) => camAB(C(120, -400, 1.1), C(-420, -380, 1.0), ease(seg(lt, 1.2, 2.8))), shake: [[2.6, 16, 0.3]],
  actors: (lt) => {
    const kp = K('kaito', lt, [[0, K_STANCE], [1.75, K_DUCK, { tr: 0.15 }], [2.5, K_DUCK], [3.0, { ...K_STANCE, eyes: 'happy', smile: 0.7 }]]);
    const dx = lt < 0.6 ? 600 : 600 - 600 * (Math.min(lt, 2.45) - 0.6);
    const out = [{ id: 'kaito', x: -150, pose: kp }];
    if (lt < 2.45) out.push({ id: 'daichi', x: dx, pose: { view: 'side', dir: -1, ...(lt < 0.6 ? { armR: { a: 1.1, b: 0.9 }, legL: { a: -0.35, b: 0.1 }, legR: { a: 0.35, b: 0.2 } } : walkPose((lt - 0.6) * 4.2, 1)), armR: { a: lt < 1.7 ? 2.9 : lerp(2.9, 0.6, seg(lt, 1.7, 2.0)), b: 0.2 }, hold: { R: ROD(lt < 1.7 ? -1.6 : -0.2) }, brows: 'angry', mouth: lt > 0.6 ? 0.7 : 0, eyes: lt > 2.1 ? 'wide' : 'normal' }, front: true });
    else out.push(lying('daichi', dx, 0, 1.45, { view: 'side', dir: -1, eyes: 'closed', brows: 'shock', armL: { a: 2.6, b: 0.2 }, armR: { a: 2.4, b: 0.2 } }));
    out.push({ fn: (g, cam) => dust(g, cam, -900, 0, seg(lt, 2.5, 3.2), 1.3) });
    return out;
  } });
add({ name: 'spar up', dur: 4.2, set: 'street', tod: 'day', sfx: [[1.5, 'clasp']],
  cam: (lt, u) => camAB(C(-60, -360, 1.3), C(-60, -380, 1.4), u),
  actors: (lt) => {
    const kp = K('kaito', lt, [[0, { turn: 0.5, look: 0.7, eyes: 'happy', smile: 0.7, hold: { L: ROD(0.4) }, armL: { a: 0.3, b: 0.4 } }], [0.8, { turn: 0.5, look: 0.7, smile: 0.6, hold: { L: ROD(0.4) }, armL: { a: 0.3, b: 0.4 }, armR: { reach: [2.2, 1.9] }, openHand: 'R' }], [1.7, { turn: 0.5, look: 0.7, smile: 0.8, eyes: 'happy', hold: { L: ROD(0.4) }, armL: { a: 0.3, b: 0.4 }, armR: { reach: [2.2, 0.6] } }], [3.2, { turn: 0.3, smile: 0.8, eyes: 'happy', mouth: 0.5, hold: { L: ROD(0.4) }, armL: { a: 0.3, b: 0.4 } }]]);
    const up = lt > 1.6;
    const dp = up ? K('daichi', lt, [[1.6, { turn: -0.4, look: -0.6, eyes: 'happy', smile: 0.9, mouth: 0.6, bob: 0.5, armL: { reach: [-2.0, 0.8] }, sweat: 1 }], [2.2, { turn: -0.2, eyes: 'happy', smile: 0.9, mouth: 0.6, armR: { reach: [-0.2, -2.6] }, sweat: 1 }]])
      : { kneel: true, turn: -0.3, eyes: lt < 0.6 ? 'closed' : 'normal', brows: 'worried', armL: lt > 1.0 ? { reach: [-2.0, 1.4] } : { reach: [-0.4, 2.7] }, mark: lt > 0.2 && lt < 0.9 ? '...' : undefined };
    return [{ id: 'kaito', x: -260, pose: kp }, { id: 'daichi', x: 140, pose: dp }];
  } });
// --- the ramen stand
const stir = (lt) => ({ turn: -0.2, armL: { reach: [0.55 + 0.25 * Math.cos(lt * 5), 1.75 + 0.15 * Math.sin(lt * 5)] }, hold: { L: { kind: 'ladle', rot: 0.4 } }, smile: 0.7 });
const chop = (lt, o = {}) => ({ turn: 0.3, look: 0.3, lookY: 0.6, armR: { reach: [-0.8, 1.75 + 0.35 * Math.abs(Math.sin(lt * 9))] }, hold: { R: { kind: 'knife', rot: -1.3 } }, armL: { reach: [0.9, 1.9] }, ...o });
add({ name: 'ramen stand', dur: 4.5, set: 'ramen', tod: 'day', fg: ['ramenFront'], sfx: [[0.3, 'chop'], [0.65, 'chop'], [1.0, 'chop'], [1.35, 'chop'], [2.8, 'slurp'], [3.6, 'chop'], [3.95, 'chop']],
  cam: (lt, u) => camAB(C(-20, -440, 1.4), C(-20, -460, 1.5), u),
  actors: (lt) => [{ id: 'kaito', x: -220, pose: chop(lt) },
    { id: 'daichi', x: 170, pose: K('daichi', lt, [[0, stir(lt)], [2.5, { turn: -0.1, armL: { reach: [0.75, -0.9] }, hold: { L: { kind: 'ladle', rot: 0.4 } }, eyes: 'closed', smile: 0.4, mouth: 0.3 }], [3.2, { turn: -0.1, armL: { reach: [0.75, -0.9] }, hold: { L: { kind: 'ladle', rot: 0.4 } }, eyes: 'happy', smile: 1, blush: 1 }], [3.9, stir(lt)]], 0.3) }] });
const BOWL_UP = { armL: { reach: [0.35, -2.4] }, armR: { reach: [-0.35, -2.4] }, hold: { L: { kind: 'bowl', rot: 0 } }, eyes: 'happy', smile: 0.9, brows: 'happy' };
add({ name: 'noodle r1', dur: 0.4 + L('r1') + 0.3, set: 'ramen', tod: 'day', fg: ['ramenFront'], lines: [['r1', 0.4]], sfx: [[0.2, 'chop'], [0.5, 'chop']],
  cam: (lt, u) => camAB(C(-20, -470, 1.55), C(0, -480, 1.65), u),
  actors: (lt) => [{ id: 'kaito', x: -260, pose: lt < 1.0 ? chop(lt) : { turn: 0.35, look: 0.6, lookY: -0.2, armL: { reach: [0.9, 1.9] }, armR: { reach: [-0.8, 1.9] }, hold: { R: { kind: 'knife', rot: -1.3 } }, brows: 'worried' } },
    { id: 'daichi', x: 170, pose: { ...K('daichi', lt, [[0, { armL: { reach: [0.4, 1.3] }, armR: { reach: [-0.4, 1.3] }, hold: { L: { kind: 'bowl', rot: 0 } }, smile: 0.8 }], [0.5, BOWL_UP]]), talk: 'r1' } }] });
add({ name: 'noodle toss', dur: 4.2, set: 'ramen', tod: 'day', fg: ['ramenFront'], sfx: [[0.3, 'whoosh'], [2.2, 'splat'], [3.0, 'sigh']], shake: [[2.2, 10, 0.3]],
  cam: () => C(-20, -470, 1.65),
  actors: (lt) => {
    const onHead = lt > 2.2;
    return [{ id: 'kaito', x: -260, pose: K('kaito', lt, [[0, { turn: 0.35, look: 0.6, armL: { reach: [0.9, 1.9] }, armR: { reach: [-0.8, 1.9] } }], [0.5, { turn: 0.35, look: 0.6, lookY: -0.9, armL: { reach: [0.9, 1.9] }, armR: { reach: [-0.8, 1.9] }, brows: 'worried' }], [2.7, { turn: 0.35, look: 0.6, armL: { reach: [0.9, 1.9] }, armR: { reach: [-0.8, -1.95] }, eyes: 'closed', sweat: 1, brows: 'worried' }]]) },
      { id: 'daichi', x: 170, pose: K('daichi', lt, [[0, BOWL_UP], [0.3, { armL: { a: 2.8, b: 0.2 }, armR: { a: 2.8, b: 0.2 }, eyes: 'happy', smile: 1, mouth: 0.5 }, { tr: 0.12 }], [1.2, { armL: { a: 2.6, b: 0.3 }, armR: { a: 2.6, b: 0.3 }, lookY: -1, mouth: 0.6, smile: 0.6 }], [2.25, { armL: { a: 2.6, b: 0.3 }, armR: { a: 2.6, b: 0.3 }, eyes: 'closed', smile: 0.1, still: true }, { tr: 0.05 }]]) },
      { fn: (g, cam) => { if (lt > 0.3) noodles(g, cam, 170, -9.6 * S, onHead ? 1 : seg(lt, 0.3, 2.2), onHead); } }];
  } });
add({ name: 'kaito r2', dur: 0.3 + L('r2') + 0.7, set: 'ramen', tod: 'day', fg: ['ramenFront'], lines: [['r2', 0.3]],
  cam: (lt, u) => camAB(chest(-260, 2.2), chest(-260, 2.35), u),
  actors: () => [{ id: 'kaito', x: -260, pose: { turn: 0.4, look: 0.7, armL: { reach: [1.05, 1.5] }, armR: { reach: [-1.05, 1.35] }, eyes: 'narrow', smile: 0.2, talk: 'r2' } }] });
add({ name: 'daichi r3', dur: 0.3 + L('r3') + 0.9, set: 'ramen', tod: 'day', fg: ['ramenFront'], lines: [['r3', 0.35]],
  cam: (lt, u) => camAB(chest(170, 2.2), chest(170, 2.3), u),
  actors: (lt) => [{ id: 'daichi', x: 170, pose: { ...K('daichi', lt, [[0, { armR: { a: 0.1 } }], [0.3, { armR: { reach: [0.6, -0.3] } }]]), eyes: 'happy', smile: 0.9, sweat: 1, talk: 'r3' } },
    { fn: (g, cam) => noodles(g, cam, 170, -9.6 * S, 1, true) }] });
add({ name: 'cat steals', dur: 4.6, set: 'ramen', tod: 'day', fg: ['ramenFront'], sfx: [[1.3, 'meow'], [2.0, 'shock'], [2.7, 'crash']],
  cam: (lt, u) => camAB(C(60, -380, 1.25), C(60, -380, 1.32), u),
  actors: (lt) => {
    const cx = lt < 1.4 ? lerp(700, 300, seg(lt, 0, 1.4)) : lt < 2.6 ? 300 : lerp(300, -1100, seg(lt, 2.6, 3.8));
    const pose = lt < 1.4 ? 'walk' : lt < 2.6 ? 'sit' : 'run';
    return [{ id: 'daichi', x: 0, pose: K('daichi', lt, [[0, stir(lt)], [2.1, { turn: 0.5, look: 0.8, eyes: 'wide', brows: 'shock', gloom: 1, mouth: 0.7, smile: -0.4, armL: { a: 1.2, b: 0.5 }, armR: { a: 1.2, b: 0.5 }, mark: '!' }, { tr: 0.15 }]]) },
      { cat: { x: cx, y: -250, s: 45, dir: -1, pose, ph: lt * 4, fish: lt > 1.6, blink: lt > 1.9 && lt < 2.05 } },
      { fn: (g, cam) => { if (lt < 1.6) { const [sx, sy] = scr(cam, 330, -262); g.save(); g.translate(sx, sy); g.scale(cam.z * 60, cam.z * 60); prop(g, 'fish'); g.restore(); } } }];
  } });
add({ name: 'daichi r4', dur: 0.2 + L('r4') + 0.5, set: 'ramen', tod: 'day', fg: ['ramenFront'], lines: [['r4', 0.2]], fx: { focus: 0.4 },
  cam: (lt, u) => camAB(chest(0, 2.0), chest(0, 2.15), u),
  actors: (lt) => [{ id: 'daichi', x: 0, pose: { ...K('daichi', lt, [[0, { turn: -0.5, look: -0.9, armL: { a: 1.2, b: 0.5 } }], [0.25, { turn: -0.5, look: -0.9, armL: { reach: [-2.8, -0.5] } }], [0.2 + L('r4'), { turn: -0.6, look: -0.9, armL: { reach: [-2.8, -0.5] }, lean: -0.15 }]]), brows: 'angry', talk: 'r4', scarfWave: 1 } }] });
add({ name: 'chase', dur: 5, set: 'street', tod: 'day', fx: { speed: 0.6, speedDir: 1 }, sfx: [[0, 'run'], [3.8, 'sigh']],
  cam: (lt) => C(-200 - 420 * lt + 300, -330, 0.9),
  actors: (lt) => { const d = walker(-200, -420, lt, 1, { mouth: 0.6, brows: 'angry', eyes: 'narrow', scarfWave: 1.5, armL: { a: 2.6, b: 0.2 }, hold: { L: { kind: 'ladle', rot: -2.2 } } }); const k = walker(700, -430, lt, 1, { brows: 'worried', mouth: 0.3, mark: lt > 2 ? '...' : undefined });
    return [{ cat: { x: -200 - 470 * lt - 380, y: 0, s: 45, dir: -1, pose: 'run', ph: lt * 6, fish: true } }, { id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'bridge leap', dur: 5.5, set: 'river', tod: 'day', so: { bridge: true }, sfx: [[1.4, 'jump'], [2.9, 'splash']], shake: [[2.9, 18, 0.4]],
  cam: () => C(380, -330, 0.72),
  actors: (lt) => {
    const cu = seg(lt, 0, 2.4), cx = 80 + 840 * cu, cy = -100 * 1.25 - 270 * 4 * cu * (1 - cu) * 0.5 * 1.25 + 40;
    const ju = seg(lt, 1.3, 2.9), dx = lerp(-200, 420, ju), dy = -Math.sin(Math.PI * Math.min(ju, 0.6) / 0.6 * 0.5) * 380 + (ju > 0.6 ? ((ju - 0.6) / 0.4) ** 2 * 900 : 0);
    const out = [{ cat: { x: lt < 2.4 ? cx : 920 + (lt - 2.4) * 60, y: lt < 2.4 ? cy : -125, s: 30, dir: 1, pose: lt < 2.4 ? 'run' : 'sit', ph: lt * 6, fish: true } }];
    if (lt < 2.9) out.push({ id: 'daichi', x: lt < 1.3 ? -500 + 300 * lt / 1.3 : dx, y: lt < 1.3 ? 0 : dy, pose: lt < 1.3 ? { view: 'side', dir: 1, ...walkPose(lt * 3, 1), mouth: 0.6 } : { view: 'side', dir: 1, armL: { a: 2.6, b: 0.1 }, armR: { a: 2.4, b: 0.1 }, legL: { a: 0.6 + Math.sin(lt * 20) * 0.4, b: 0.8 }, legR: { a: -0.3 - Math.sin(lt * 20) * 0.4, b: 0.4 }, eyes: ju > 0.55 ? 'wide' : 'normal', brows: ju > 0.55 ? 'shock' : 'angry', mouth: 0.7, scarfWave: 1.5, mark: ju > 0.55 ? '!' : undefined } });
    out.push({ fn: (g, cam) => splash(g, cam, 420, -40, seg(lt, 2.9, 4.4)) });
    return out;
  } });
const D_WET = { crouch: 2.6, gloom: 1, brows: 'sad', smile: -0.3 };
add({ name: 'kaito r5', dur: 0.5 + L('r5') + 0.9, set: 'river', tod: 'day', so: { bridge: true }, lines: [['r5', 0.5]], sfx: [[0.1, 'spit']],
  cam: (lt, u) => camAB(C(-80, -290, 1.1), C(-60, -300, 1.18), u),
  actors: (lt) => [{ id: 'daichi', x: 220, y: -20, pose: { ...D_WET, eyes: lt < 0.6 ? 'closed' : 'normal', mouth: lt < 0.4 ? 0.7 : 0, tilt: Math.sin(lt * 2) * 0.05, noGesture: true } },
    { fn: (g, cam) => waterBank(g, cam, -230, 40, lt) },
    { id: 'kaito', x: -380, y: 150, pose: { ...K('kaito', lt, [[0, { turn: 0.4, look: 0.6 }], [0.5 + L('r5') * 0.8, { turn: 0.4, look: 0.6, armR: { reach: [2.4, 0.9] }, openHand: 'R' }]]), smile: 0.5, eyes: lt > 0.5 + L('r5') ? 'happy' : 'normal', talk: 'r5' } }],
  over: (g, cam, lt) => { const [sx, sy] = scr(cam, 230, -620); if (lt < 0.8) for (let i = 0; i < 4; i++) sweatBig(g, sx - 120 + i * 80, sy + Math.sin(i) * 30 + lt * 80, 0.6); } });
add({ name: 'daichi r6', dur: 0.3 + L('r6') + 0.7, set: 'river', tod: 'day', so: { bridge: true }, lines: [['r6', 0.3]],
  cam: (lt, u) => camAB(face(220, 2.5, 2.6 * S - 20), face(220, 2.65, 2.6 * S - 20), u),
  actors: (lt) => [{ id: 'daichi', x: 220, y: -20, pose: { ...D_WET, ...K('daichi', lt, [[0, { turn: 0.3 }], [0.3, { turn: 0.3, armR: { reach: [2.6, -0.9] } }]]), brows: 'angry', gloom: 0, talk: 'r6', mark: '!' } },
    { fn: (g, cam) => waterBank(g, cam, -230, 40, lt) }] });
add({ name: 'pull out', dur: 4, set: 'river', tod: 'day', sfx: [[0.5, 'water_out']],
  cam: () => C(0, -260, 1.2),
  actors: (lt) => { const up = easeOut(seg(lt, 0.3, 1.5)), on = up > 0.85;
    const d = { id: 'daichi', x: lerp(260, 150, up), y: lerp(-20, 150, up), pose: { view: 'side', dir: -1, crouch: lerp(2.6, 0, up), armR: { a: 1.5, b: 0.1 }, eyes: on ? 'happy' : 'closed', smile: 0.8, mouth: on ? 0.4 : 0 } };
    const k = { id: 'kaito', x: -150, y: 150, pose: { view: 'side', dir: 1, armR: { a: 1.5 - up * 0.2, b: 0.1 }, lean: -0.25 * (1 - up), eyes: 'happy', smile: 0.8, mouth: on ? 0.4 : 0 } };
    const w = { fn: (g, cam) => waterBank(g, cam, -230, 40, lt) };
    return on ? [w, d, k] : [d, w, k]; } });
// --- sunset: the dream of the sea
const K_EAT = { sit: true, turn: 0.3, armR: { reach: [-0.6, 1.0] }, armL: { reach: [0.7, 0.8] }, hold: { R: { kind: 'bowl', rot: 0 }, L: { kind: 'chopsticks', rot: -0.4 } } };
const K_SLURP = { ...K_EAT, armR: { reach: [-0.4, -0.2] }, armL: { reach: [0.55, -0.6] }, eyes: 'closed', mouth: 0.4 };
const D_SIT = { sit: true, turn: -0.3, armL: { reach: [0.6, 1.0] }, hold: { L: { kind: 'bowl', rot: 0 } } };
add({ name: 'sunset r7', dur: 0.5 + L('r7') + 0.5, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], music: 'theme_soft', lines: [['r7', 0.5]], sfx: [[1.4, 'slurp']],
  cam: (lt, u) => camAB(C(0, -470, 2.2), C(30, -480, 2.35), u),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: K('kaito', lt, [[0, K_EAT], [1.3, K_SLURP], [2.2, K_SLURP], [2.7, { ...K_EAT, look: 0.8, smile: 0.3 }]]) },
    { id: 'daichi', x: 200, pose: { ...K('daichi', lt, [[0, { ...D_SIT, armR: { reach: [-0.7, 0.8] } }], [0.5 + L('r7') * 0.35, { ...D_SIT, armR: { reach: [2.4, -1.3] }, openHand: 'R', lookY: -0.7 }], [0.5 + L('r7') + 0.3, { ...D_SIT, armR: { reach: [-0.7, 0.8] }, lookY: -0.4 }]]), smile: 0.6, talk: 'r7' } }] });
add({ name: 'kaito r8', dur: 0.3 + L('r8') + 0.5, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], lines: [['r8', 0.3]],
  cam: (lt, u) => camAB(chest(-200, 2.2, false, SIT_DY), chest(-200, 2.3, false, SIT_DY), u),
  actors: () => [{ id: 'kaito', x: -200, pose: { sit: true, turn: 0.45, look: 0.7, armR: { reach: [-0.6, 1.0] }, hold: { R: { kind: 'bowl', rot: 0 } }, eyes: 'narrow', smile: 0.45, talk: 'r8' } }] });
add({ name: 'daichi r9', dur: 0.2 + L('r9') + 1.0, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], lines: [['r9', 0.2]],
  cam: (lt, u) => camAB(chest(200, 2.2, false, SIT_DY), chest(200, 2.3, false, SIT_DY), u),
  actors: (lt) => [{ id: 'daichi', x: 200, pose: { ...D_SIT, ...K('daichi', lt, [[0, { armR: { reach: [-0.7, 0.8] } }], [0.25, { armR: { reach: [-2.8, 0.3] } }], [0.2 + L('r9') + 0.2, { armR: { reach: [-0.6, 0.9] } }]]), turn: -0.45, look: -0.7, eyes: 'happy', smile: 1, talk: 'r9', bob: lt > 0.2 + L('r9') ? 0.08 * Math.abs(Math.sin(lt * 12)) : 0 } }] });
add({ name: 'both laugh', dur: 2.6, set: 'ramen', tod: 'sunset', fg: ['ramenFront'],
  cam: (lt, u) => camAB(C(0, -470, 2.25), C(0, -475, 2.3), u),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: { ...K('kaito', lt, [[0, { sit: true, turn: 0.3, armR: { reach: [-0.6, 1.0] }, hold: { R: { kind: 'bowl', rot: 0 } } }], [0.8, { sit: true, turn: 0.3, armR: { reach: [-0.6, 1.0] }, armL: { reach: [2.4, 0.4] }, hold: { R: { kind: 'bowl', rot: 0 } } }, { tr: 0.2 }], [1.5, { sit: true, turn: 0.3, armR: { reach: [-0.6, 1.0] }, hold: { R: { kind: 'bowl', rot: 0 } } }]]), eyes: 'happy', smile: 0.9, mouth: 0.35, bob: 0.06 * Math.abs(Math.sin(lt * 10)) } },
    { id: 'daichi', x: 200, pose: { ...D_SIT, armR: { reach: [-0.6, 0.9] }, tilt: lt > 0.9 && lt < 1.6 ? 0.18 : 0, eyes: 'happy', smile: 1, mouth: 0.55, bob: 0.08 * Math.abs(Math.sin(lt * 11 + 1)) } }] });
add({ name: 'guards arrive', dur: 4.6, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], music: 'stop', sfx: [[0.2, 'steps'], [2.6, 'drone']],
  cam: () => C(150, -360, 1.0),
  actors: (lt) => { const g1 = walker(1150, -260, Math.min(lt, 2.4)), g2 = walker(1420, -260, Math.min(lt, 2.4)); if (lt > 2.4) { g1.pose = { turn: -0.4, brows: 'cold' }; g2.pose = { turn: -0.4, brows: 'cold' }; }
    return [{ id: 'kaito', x: -200, pose: K('kaito', lt, [[0, { sit: true, armR: { reach: [-0.6, 1.0] }, hold: { R: { kind: 'bowl', rot: 0 } }, turn: 0.3, smile: 0.5, eyes: 'happy' }], [2.6, { sit: true, armR: { reach: [-0.3, 2.0] }, hold: { R: { kind: 'bowl', rot: 0 } }, turn: 0.6, look: 0.8, brows: 'angry' }]]) },
      { id: 'daichi', x: 200, pose: K('daichi', lt, [[0, { ...D_SIT, eyes: 'happy', smile: 0.6 }], [2.6, { ...D_SIT, turn: 0.6, look: 0.8, eyes: 'wide', smile: -0.2, brows: 'worried' }]]) },
      { id: 'guard', x: g1.x, y: 60, pose: g1.pose, front: true }, { id: 'guard', x: g2.x, y: 60, pose: g2.pose, front: true }]; } });
add({ name: 'guard nods', dur: 2.4, set: 'mood', so: { c: ['#2a1010', '#6a3a3a'] },
  cam: (lt, u) => camAB(face(0, 3.2), face(0, 3.5), u), actors: (lt) => [{ id: 'guard', x: 0, pose: K('guard', lt, [[0, { tilt: 0, brows: 'cold' }], [0.9, { tilt: 0.2, brows: 'cold' }, { tr: 0.25 }], [1.5, { tilt: -0.05, turn: -0.4, brows: 'cold' }]]) }] });
add({ name: 'promise', dur: 0.9 + L('d2') + 1.0, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], lines: [['d2', 0.9]],
  cam: (lt, u) => camAB(chest(0, 1.75), chest(20, 1.9), u),
  actors: (lt) => [{ id: 'kaito', x: -115, pose: K('kaito', lt, [[0, { turn: -0.3, look: -0.5, armR: { a: 0.3, b: 0.3 } }], [0.6, { turn: 0.5, look: 0.8, armR: { a: 0.3, b: 0.3 }, brows: 'worried' }], [0.9 + L('d2') + 0.3, { turn: 0.5, look: 0.8, armR: { a: 0.3, b: 0.3 }, brows: 'sad', smile: 0.2 }]]) },
    { id: 'daichi', x: 115, pose: { ...K('daichi', lt, [[0, { turn: -0.5, look: -0.8, brows: 'worried' }], [0.45, { turn: -0.5, look: -0.8, armL: { reach: [-3.0, 2.0] }, brows: 'worried' }], [0.9 + L('d2') * 0.35, { turn: -0.5, look: -0.8, armL: { reach: [-3.0, 2.0] }, armR: { reach: [0.9, -0.5] }, showPalm: 'R', brows: 'worried', smile: 0.3 }]]), talk: 'd2' } }] });
add({ name: 'kaito r10', dur: 0.5 + L('r10') + 0.9, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], lines: [['r10', 0.5]],
  cam: (lt, u) => camAB(chest(0, 1.75), chest(-30, 1.9), u),
  actors: (lt) => [{ id: 'kaito', x: -115, pose: { ...K('kaito', lt, [[0, { turn: 0.5, look: 0.8 }], [0.4, { turn: 0.5, look: 0.8, armR: { reach: [2.3, 0.25] } }]]), smile: 0.5, brows: 'calm', talk: 'r10' } },
    { id: 'daichi', x: 115, pose: { turn: -0.5, look: -0.8, brows: 'worried', smile: lt > 0.5 + L('r10') ? 0.6 : 0.1, eyes: lt > 0.5 + L('r10') + 0.2 ? 'happy' : 'normal' } }] });
add({ name: 'walk away', dur: 5, set: 'street', tod: 'sunset', music: 'sad', sfx: [[0, 'steps']],
  cam: (lt, u) => camAB(C(-250, -340, 1.0), C(-250, -350, 1.05), u),
  actors: (lt) => { const k = walker(-150, 110, lt), a = walker(80, 110, lt), b = walker(-380, 110, lt);
    return [{ id: 'guard', x: a.x, pose: a.pose }, { id: 'kaito', x: k.x, pose: k.pose }, { id: 'guard', x: b.x, pose: b.pose },
      { id: 'daichi', x: -700, pose: K('daichi', lt, [[0, { turn: 0.5, look: 0.8, smile: 0.5, armR: { reach: [0.9 + 0.3 * Math.sin(lt * 9), -1.6] }, openHand: 'R' }], [2.6, { turn: 0.5, look: 0.8, smile: 0.4, armR: { reach: [0.9 + 0.3 * Math.sin(lt * 9), -1.6] }, openHand: 'R' }], [3.4, { turn: 0.5, look: 0.8, smile: -0.2, brows: 'sad' }]]) }]; } });
add({ name: 'gate shuts', dur: 3, set: 'street', tod: 'dusk', sfx: [[1.7, 'door_slam']], shake: [[1.7, 14, 0.4]],
  cam: () => C(800, -420, 1.4),
  over: (g, cam, lt) => { const u = easeIn(seg(lt, 0.4, 1.7)); const half = W.w / 2 * u; g.fillStyle = '#2a1a12'; g.fillRect(0, 0, half, W.h); g.fillRect(W.w - half, 0, half, W.h);
    g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(-10, -10, half + 10, W.h + 20); g.strokeRect(W.w - half, -10, half + 10, W.h + 20); if (lt > 1.7) { g.fillStyle = `rgba(0,0,0,${seg(lt, 1.7, 2.7)})`; g.fillRect(0, 0, W.w, W.h); } } });

// ================================================================ ACT 2: the first envelope
add({ name: 'gang house night', dur: 4, set: 'street', tod: 'night', music: 'tension', sfx: [[0, 'night']], fadeIn: 0.7,
  cam: (lt, u) => camAB(C(400, -200, 0.8), C(400, -500, 0.95), ease(u)) });
add({ name: 'tea pour', dur: 4, set: 'tabletop', sfx: [[0.4, 'pour']],
  over: (g, cam, lt) => { const cx = W.w / 2 + 120, cy = W.h / 2 + 160; g.save(); g.translate(cx, cy); g.scale(330, 330); prop(g, 'teacup'); g.restore();
    const pu = seg(lt, 0.4, 3.4); teapot(g, cx - 330, cy - 440 + 20 * Math.sin(lt * 2), 190, 0.45 + 0.12 * ease(seg(lt, 0, 0.5)));
    if (pu > 0 && pu < 1) { g.beginPath(); g.moveTo(cx - 72, cy - 445); g.quadraticCurveTo(cx - 10, cy - 330, cx, cy - 70); g.lineWidth = 9; g.strokeStyle = 'rgba(150,170,80,0.85)'; g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx - 30 + k * 30, cy - 80); g.bezierCurveTo(cx + Math.sin(lt * 2 + k) * 40, cy - 200, cx - Math.sin(lt * 2 + k) * 40, cy - 320, cx + Math.sin(lt + k) * 30, cy - 440); g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,0.15)'; g.stroke(); } } });
const B_SIP0 = { view: 'side', dir: 1, ...kn, armR: { a: 0.9, b: 0.6 }, hold: { R: 'teacup' } };
const B_SIP1 = { view: 'side', dir: 1, ...kn, armR: { reach: [0.75, -1.0] }, hold: { R: 'teacup' }, eyes: 'closed' };
add({ name: 'office bow', dur: 4, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 2 }, sfx: [[0, 'room_tone'], [1.6, 'sip']],
  cam: (lt, u) => camAB(C(-55, -255, 1.7), C(-55, -262, 1.82), u),
  actors: (lt) => [{ id: 'boss', x: -440, pose: K('boss', lt, [[0, B_SIP0], [1.3, B_SIP1], [2.4, B_SIP1], [3.0, B_SIP0]]) },
    { id: 'kaito', x: 330, pose: K('kaito', lt, [[0, { view: 'side', dir: -1, ...kn }], [0.9, { view: 'side', dir: -1, ...kn, lean: 0.4, tilt: 0.15, eyes: 'closed', armR: { reach: [-1.0, 2.2] }, armL: { reach: [-1.1, 2.2] } }], [2.3, { view: 'side', dir: -1, ...kn, lean: 0.4, tilt: 0.15, eyes: 'closed', armR: { reach: [-1.0, 2.2] }, armL: { reach: [-1.1, 2.2] } }], [2.9, { view: 'side', dir: -1, ...kn, eyes: 'narrow' }]]) }] });
add({ name: 'boss b1', dur: 0.5 + L('b1') + 0.5, set: 'office', tod: 'night', lines: [['b1', 0.5]],
  cam: (lt, u) => camAB(face(-60, 2.9, KNEEL), face(-60, 3.2, KNEEL), u),
  actors: () => [{ id: 'boss', x: -60, pose: { ...kn, turn: 0.35, look: 0.6, talk: 'b1', smile: 0.15, armR: { reach: [-0.5, 1.6] }, hold: { R: 'teacup' } } }] });
add({ name: 'boss b5', dur: 0.4 + L('b5') + 0.5, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 1 }, lines: [['b5', 0.4]],
  cam: (lt, u) => camAB(chest(-60, 2.1, false, KNEEL - 50), chest(-60, 2.3, false, KNEEL - 50), u),
  actors: (lt) => [{ id: 'boss', x: -60, pose: { ...kn, ...K('boss', lt, [[0, { armR: { reach: [-0.4, 0.7] }, hold: { R: { kind: 'envelope', rot: 0 } } }], [0.4 + L('b5') * 0.6, { armR: { reach: [1.35, 0.35], flip: true }, hold: { R: { kind: 'envelope', rot: 0 } } }]]), turn: 0.35, look: 0.6, eyes: 'narrow', brows: 'cold', talk: 'b5' } }] });
add({ name: 'envelope slides', dur: 3.2, set: 'tabletop', sfx: [[0.5, 'slide']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.4, 1.8)); const x = lerp(300, W.w / 2 + 180, u); g.save(); g.translate(x, W.h / 2 + 60); g.rotate(-0.08); g.scale(330, 330); prop(g, 'envelope'); g.restore(); const k = seg(lt, 1.8, 2.6); bigHand(g, x - 300 - 700 * easeIn(k), W.h / 2 + 90, 220, 1.5, '#ecd0bb', '#8d93a0'); } });
add({ name: 'kaito opens', dur: 3.6, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, sfx: [[0.9, 'paper']],
  cam: (lt, u) => camAB(chest(200, 2.2, false, KNEEL - 60), chest(200, 2.45, false, KNEEL - 60), u),
  actors: (lt) => [{ id: 'kaito', x: 200, pose: { ...kn, ...K('kaito', lt, [[0, { armL: { reach: [0.6, 1.4] }, armR: { reach: [-0.6, 1.4] } }], [0.8, { armL: { reach: [0.6, 0.6] }, armR: { reach: [-0.6, 0.6] } }]]), turn: -0.2, lookY: 0.6, hold: { R: { kind: lt > 1.3 ? 'photo' : 'envelope', rot: 0 } }, eyes: 'narrow' } }] });
add({ name: 'photo target', dur: 2.4, set: 'mood', so: { c: ['#120608', '#4a1a1a'], lines: 0.8 }, sfx: [[0.05, 'hit']], impact: [0],
  over: (g, cam, lt) => photoCard(g, W.w / 2, W.h / 2 + 10, lerp(700, 770, lt / 2.4), 'target', -0.04, { bg: ['#5a5f6a', '#a0a6b0'], pose: { brows: 'cold' } }) });
add({ name: 'station', dur: 5, set: 'station', tod: 'day', music: 'pulse', sfx: [[0, 'station']],
  cam: (lt, u) => camAB(C(0, -330, 0.85), C(80, -340, 0.95), u),
  actors: (lt) => { const k = walker(-1000, 230, Math.min(lt, 3.0)); if (lt > 3.0) k.pose = { turn: 0.5, look: 0.8, eyes: 'narrow', brows: 'angry' };
    return [{ id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35 + 0.1 * Math.sin(lt * 2)] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: 0.8 } }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'kaito eyes station', dur: 1.8, set: 'mood', so: { c: ['#2a3a5a', '#9ab0c8'] }, cam: (lt, u) => camAB(face(0, 6.5, 0), face(0, 7.5, 0), u), actors: () => [{ id: 'kaito', x: 0, pose: { eyes: 'narrow', brows: 'angry', still: true } }] });
add({ name: 'target tie', dur: 2.4, set: 'station', tod: 'day', sfx: [[0.8, 'bell']],
  cam: () => chest(320, 2.0), actors: (lt) => [{ id: 'target', x: 320, pose: K('target', lt, [[0, { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: 0.8 }], [1.3, { turn: -0.4, look: -0.8, armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, brows: 'worried' }]]) }] });
add({ name: 'train coming', dur: 3, set: 'station', tod: 'day', sfx: [[0, 'train_far']],
  cam: () => C(0, -330, 0.85), bg2: (g, cam, lt) => { SETS.train(g, cam, { x: lerp(-2600, -700, easeOut(seg(lt, 0, 3))), y: 0, p: 0.85 }); },
  actors: () => [{ id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: 0.8 } }, { id: 'kaito', x: -308, pose: { turn: 0.5, look: 0.8, eyes: 'narrow' } }] });
add({ name: 'train passes', dur: 2.4, set: 'station', tod: 'day', sfx: [[0, 'train_pass']],
  cam: () => C(0, -330, 0.85), actors: () => [{ id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } } } }, { id: 'kaito', x: -308, pose: { turn: 0.5, look: 0.8, eyes: 'narrow' } }],
  over: (g, cam, lt) => { SETS.train(g, C(0, -330, 0.85), { x: lerp(-200, 4200, lt / 1.8), y: 260, p: 1.6, blur: 1, n: 6 }); if (lt > 1.8) { g.fillStyle = `rgba(0,0,0,${seg(lt, 1.8, 2.2)})`; g.fillRect(0, 0, W.w, W.h); } } });
add({ name: 'black', dur: 1.0, set: 'black' });
add({ name: 'empty platform', dur: 3.4, set: 'station', tod: 'day', music: 'sad_low', sfx: [[0, 'wind']], fadeIn: 0.5,
  cam: (lt, u) => camAB(C(320, -200, 1.5), C(320, -180, 1.65), u),
  actors: (lt) => [{ fn: (g, cam) => { const x = 320 + Math.sin(lt * 1.5) * 40 + lt * 30, [sx, sy] = scr(cam, x, -20); g.save(); g.translate(sx, sy); g.rotate(Math.sin(lt * 2) * 0.2); g.scale(cam.z * 90, cam.z * 40); prop(g, 'paper'); g.restore(); } }] });
add({ name: 'washing hands', dur: 4.4, set: 'room', tod: 'night', sfx: [[0, 'rain_in'], [0.3, 'tap']],
  cam: (lt, u) => camAB(C(-300, -420, 1.25), C(-300, -440, 1.45), u),
  actors: (lt) => [{ id: 'kaito', x: -100, pose: { view: 'side', dir: -1, lean: 0.15, armR: { a: 1.2 + Math.sin(lt * 15) * 0.1, b: 0.5 }, armL: { a: 1.1 + Math.sin(lt * 15 + 1.5) * 0.1, b: 0.6 }, eyes: 'narrow', brows: 'sad', tilt: 0.15 + Math.sin(lt * 31) * 0.01, sweat: lt > 2 } }] });
add({ name: 'mirror', dur: 2.8, set: 'mood', so: { c: ['#1a1a24', '#5a6a7a'] },
  cam: (lt, u) => camAB(face(0, 4.0), face(0, 4.4), u), actors: (lt) => [{ id: 'kaito', x: 0, pose: { eyes: 'narrow', brows: 'sad', gloom: lt > 1.0, still: true } }],
  over: (g) => { g.strokeStyle = '#2a2228'; g.lineWidth = 60; g.strokeRect(330, 40, 1260, 1000); g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(360, 70); g.lineTo(700, 70); g.lineTo(360, 500); g.closePath(); g.fill(); } });
const TWO_BOWLS = { armL: { reach: [0.5, 1.3] }, armR: { reach: [-0.5, 1.3] }, hold: { L: { kind: 'bowl', rot: 0 }, R: { kind: 'bowl', rot: 0 } } };
add({ name: 'daichi d3', dur: 1.2 + L('d3') + 0.4, set: 'room', tod: 'night', lines: [['d3', 1.2]], sfx: [[0.15, 'door_open']], shake: [[0.15, 12, 0.3]],
  cam: () => C(90, -430, 1.35),
  actors: (lt) => { const d = walker(1000, -520, Math.min(lt, 1.1));
    const dp = lt < 1.1 ? { ...d.pose, armR: { a: 1.2, b: 0.3 }, hold: { R: { kind: 'bowl', rot: 0 } }, mouth: 0.4, smile: 0.8 } : { ...K('daichi', lt, [[1.1, { turn: -0.5, look: -0.6, ...TWO_BOWLS }], [1.4, { turn: -0.5, look: -0.6, ...TWO_BOWLS, armL: { reach: [0.6, -0.6] }, armR: { reach: [-0.6, -0.6] } }], [1.2 + L('d3') * 0.6, { turn: -0.5, look: -0.6, ...TWO_BOWLS }]]), smile: 0.9, talk: 'd3' };
    return [{ id: 'kaito', x: -260, pose: K('kaito', lt, [[0, { view: 'side', dir: -1, lean: 0.15, armR: { a: 1.2, b: 0.5 } }], [0.6, { turn: 0.5, look: 0.8, brows: 'sad', eyes: 'wide' }], [1.4, { turn: 0.5, look: 0.8, brows: 'sad' }]], 0.2) }, { id: 'daichi', x: d.x, pose: dp }]; } });
add({ name: 'kaito k4', dur: 0.3 + L('k4') + 0.4, set: 'room', tod: 'night', lines: [['k4', 0.3]],
  cam: (lt, u) => camAB(chest(-260, 2.0), chest(-260, 2.15), u),
  actors: (lt) => [{ id: 'kaito', x: -260, pose: { ...K('kaito', lt, [[0, { turn: 0.5, look: 0.8 }], [0.4, { turn: -0.35, look: -0.6, armR: { reach: [1.4, 0.9] }, openHand: 'R' }]]), brows: 'sad', eyes: 'narrow', talk: 'k4' } }] });
add({ name: 'daichi d6', dur: 0.6 + L('d6') + 0.6, set: 'room', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, lines: [['d6', 0.6]], sfx: [[0.5, 'bowl_down']],
  cam: (lt, u) => camAB(C(10, -215, 2.0), C(10, -220, 2.1), u),
  actors: (lt) => [{ id: 'kaito', x: -150, pose: { ...kn, ...K('kaito', lt, [[0, { turn: -0.2, look: -0.4, brows: 'sad' }], [0.6, { turn: 0.4, look: 0.7, brows: 'worried' }], [0.9, { turn: 0.4, look: 0.7, armR: { reach: [1.05, 0.2], flip: true }, brows: 'worried' }]]), hold: lt > 0.95 ? { R: { kind: 'bowl', rot: 0 } } : {} } },
    { id: 'daichi', x: 170, pose: { ...kn, ...K('daichi', lt, [[0, { turn: -0.4, look: -0.7, armL: { reach: [0.5, 0.6] } }], [0.5, { turn: -0.4, look: -0.7, armL: { reach: [-2.4, 0.6] } }], [1.2, { turn: -0.4, look: -0.7, armL: { reach: [0.4, 0.7] } }]]), hold: lt < 0.95 ? { L: { kind: 'bowl', rot: 0 } } : {}, smile: 0.6, brows: 'angry', talk: 'd6' } }] });
add({ name: 'eating in room', dur: 4.6, set: 'room', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, music: 'theme_soft', sfx: [[0.9, 'slurp'], [1.6, 'slurp'], [3.0, 'plop']],
  cam: (lt, u) => camAB(C(0, -215, 2.0), C(0, -220, 2.1), u),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: { ...kn, ...K('kaito', lt, [[0, { armR: { reach: [-0.6, 0.5] }, armL: { reach: [0.7, 0.45] } }], [0.8, { armR: { reach: [-0.4, -0.2] }, armL: { reach: [0.55, -0.6] }, eyes: 'closed' }], [2.0, { armR: { reach: [-0.6, 0.5] }, armL: { reach: [0.7, 0.45] } }], [3.4, { armR: { reach: [-0.6, 0.5] }, armL: { reach: [0.7, 0.45] }, eyes: 'happy', smile: 0.5 }]]), hold: { R: { kind: 'bowl', rot: 0 }, L: { kind: 'chopsticks', rot: -0.4 } }, turn: 0.4, look: 0.7 } },
    { id: 'daichi', x: 200, pose: { ...kn, ...K('daichi', lt, [[0, { armL: { reach: [0.6, 0.5] }, armR: { reach: [-0.7, 0.45] }, eyes: 'closed', mouth: 0.4 }], [2.6, { armL: { reach: [0.6, 0.5] }, armR: { reach: [-2.4, 0.5] }, eyes: 'happy', smile: 0.8 }], [3.4, { armL: { reach: [0.6, 0.5] }, armR: { reach: [-0.7, 0.45] }, eyes: 'happy', smile: 0.8 }]]), hold: { L: { kind: 'bowl', rot: 0 }, R: { kind: 'chopsticks', rot: 0.4 } }, turn: -0.2 } }] });
add({ name: 'second cup', dur: 3, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 2 }, music: 'tension', sfx: [[0.4, 'pour']],
  cam: (lt, u) => camAB(C(-100, -330, 1.6), C(-100, -340, 1.75), u),
  actors: (lt) => [{ id: 'boss', x: -420, pose: { view: 'side', dir: 1, ...kn, armR: { a: 1.35 + 0.12 * Math.sin(lt * 1.5), b: 0.3 }, eyes: 'narrow' } }] });
add({ name: 'boss b6', dur: 0.4 + L('b6') + 0.5, set: 'office', tod: 'night', lines: [['b6', 0.4]],
  cam: (lt, u) => camAB(face(-60, 3.0, KNEEL), face(-60, 3.3, KNEEL), u),
  actors: () => [{ id: 'boss', x: -60, pose: { ...kn, turn: 0.35, look: 0.6, smile: 0.35, talk: 'b6' } }] });
add({ name: 'second envelope', dur: 3, set: 'tabletop', sfx: [[0.5, 'slide']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.4, 1.9)); const x = lerp(300, W.w / 2 + 180, u); g.save(); g.translate(x, W.h / 2 + 60); g.rotate(-0.08); g.scale(330, 330); prop(g, 'envelope2'); g.restore(); bigHand(g, x - 300, W.h / 2 + 90, 220, 1.5, '#ecd0bb', '#8d93a0'); } });
add({ name: 'kaito opens 2', dur: 3.4, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, sfx: [[1.7, 'paper']],
  cam: (lt, u) => camAB(chest(200, 2.2, false, KNEEL - 60), chest(200, 2.7, false, KNEEL - 60), easeIn(u)),
  actors: (lt) => [{ id: 'kaito', x: 200, pose: { ...kn, turn: -0.2, lookY: 0.6, armL: { reach: [0.6, 0.6 + 0.03 * Math.sin(lt * 40)] }, armR: { reach: [-0.6, 0.6] }, hold: { R: { kind: lt > 1.9 ? 'photo' : 'envelope2', rot: 0 } }, eyes: 'narrow', sweat: lt > 2.2 } }] });
add({ name: 'photo daichi', dur: 2.4, set: 'mood', so: { c: ['#120608', '#6a1a1a'], lines: 1.2 }, sfx: [[0.05, 'impact']], impact: [0], shake: [[0, 25, 0.4]],
  over: (g, cam, lt) => photoCard(g, W.w / 2, W.h / 2 + 10, lerp(700, 800, lt / 2.4), 'daichi', -0.04, { bg: ['#9fd0ee', '#ffe6b0'], pose: { eyes: 'happy', smile: 1, mouth: 0.5 }, mark: true }) });
add({ name: 'kaito shock', dur: 2.2, set: 'mood', so: { c: ['#05050a', '#2a1a3a'], lines: 1 }, music: 'cliff', fx: { focus: 1 },
  cam: (lt, u) => camAB(face(0, 4.5, 0), face(0, 8, 0), easeOut(u)), actors: () => [{ id: 'kaito', x: 0, pose: { eyes: 'wide', brows: 'shock', gloom: 1, mouth: 0.15, sweat: 1, still: true } }] });
add({ name: 'boss b7', dur: 0.4 + L('b7') + 0.8, set: 'office', tod: 'night', lines: [['b7', 0.4]], music: 'tension_low',
  cam: (lt, u) => camAB(face(-60, 3.0, KNEEL), face(-60, 3.8, KNEEL), u),
  actors: (lt) => [{ id: 'boss', x: -60, pose: { ...kn, lean: 0.1 * ease(seg(lt, 0.4, 2.4)), turn: 0.35, look: 0.6, eyes: 'narrow', brows: 'cold', smile: lt > 0.4 + L('b7') ? 0.3 : 0.05, talk: 'b7' } }] });
add({ name: 'kaito fist', dur: 1.8, set: 'mood', so: { c: ['#1a0a1a', '#7a3a4a'], lines: 0.5 }, sfx: [[0.5, 'fist']],
  over: (g, cam, lt) => { const k = easeOut(seg(lt, 0.3, 0.7)); g.save(); g.translate(W.w / 2, W.h / 2 + 100); g.rotate(Math.sin(lt * 40) * 0.01 * k); if (k < 0.5) bigHand(g, 0, 0, 260, 0, '#f4d9c6', '#25262f', true); else fist(g, 0, 0, 280, 0, '#f4d9c6', '#25262f'); g.restore(); } });

// ================================================================ ACT 3: following
add({ name: 'kaito on roof edge', dur: 3.4, set: 'street', tod: 'day', music: 'sneak', sfx: [[0, 'street']],
  cam: (lt, u) => camAB(C(-600, -900, 1.25), C(-560, -900, 1.3), u),
  actors: (lt) => [{ id: 'kaito', x: -600, y: -560, pose: { kneel: true, turn: 0.4, lookY: 0.8, look: 0.5, eyes: 'narrow', tilt: Math.sin(lt * 2) * 0.04 } }],
  over: (g, cam) => { const [sx, sy] = scr(cam, 0, -560); g.fillStyle = '#3d4b63'; g.fillRect(0, sy - 10, W.w, W.h - sy + 10); g.fillStyle = '#1a2030'; g.fillRect(0, sy - 16, W.w, 14); } });
const bite = (lt) => ({ armR: lt % 1.6 < 0.6 ? { reach: [-0.3, -1.0] } : { a: 0.5, b: 1.2 }, hold: { R: { kind: 'dango', rot: 3.1 } } });
add({ name: 'following d7', dur: 2.6 + L('d7') + 0.5, set: 'street', tod: 'day', lines: [['d7', 2.6]], sfx: [[0, 'street'], [2.35, 'shock_small']],
  cam: (lt) => C(lerp(-250, 40, seg(lt, 0, 2.4)), -340, 0.88),
  actors: (lt) => {
    const d = walker(-100, 140, Math.min(lt, 2.3), 0, { smile: 0.7, hold: { R: { kind: 'dango', rot: 3.1 } } });
    const dp = lt < 2.3 ? d.pose : { ...K('daichi', lt, [[2.3, { view: 'side', dir: 1, hold: { R: { kind: 'dango', rot: 3.1 } } }], [2.5, { turn: -0.6, look: -0.9, eyes: 'narrow', brows: 'worried', hold: { R: { kind: 'dango', rot: 3.1 } }, armR: { a: 0.5, b: 1.2 } }]], 0.15), talk: 'd7', mark: '?' };
    const kx = -620 + 170 * Math.min(lt, 2.3);
    const kp = lt < 2.3 ? walker(-620, 170, lt).pose : K('kaito', lt, [[2.3, { view: 'side', dir: 1 }], [2.45, { turn: 0.5, kneel: true, eyes: 'wide', sweat: 1 }, { tr: 0.12 }]]);
    return [{ id: 'kaito', x: kx, pose: kp }, { fn: (g, cam) => barrel(g, cam, -170) }, { id: 'daichi', x: d.x, pose: dp }];
  } });
add({ name: 'daichi d8', dur: 0.3 + L('d8') + 0.9, set: 'street', tod: 'day', lines: [['d8', 0.3]], sfx: [[0.3 + L('d8') + 0.2, 'nom']],
  cam: (lt, u) => camAB(chest(222, 2.0), chest(222, 2.1), u),
  actors: (lt) => [{ id: 'daichi', x: 222, pose: { ...K('daichi', lt, [[0, { turn: -0.6, look: -0.9, armR: { a: 0.5, b: 1.2 }, brows: 'worried' }], [0.3, { turn: -0.2, armL: { a: 1.6, b: -0.9 }, armR: { a: 1.6, b: -0.9 }, brows: 'calm', eyes: 'closed', tilt: 0.12 }], [0.3 + L('d8') + 0.2, { turn: 0.2, armR: { reach: [-0.3, -1.0] }, eyes: 'happy', smile: 0.8, mouth: 0.4 }]]), hold: { R: { kind: 'dango', rot: 3.1 } }, talk: 'd8' } }] });
add({ name: 'thin post', dur: 5, set: 'street', tod: 'day', sfx: [[0.6, 'freeze'], [3.0, 'shrug']],
  cam: () => C(250, -360, 1.0),
  actors: (lt) => [{ id: 'kaito', x: 0, pose: { eyes: 'wide', brows: 'shock', sweat: 1, armL: { a: 0.05, b: 0 }, armR: { a: 0.05, b: 0 }, legL: { a: 0.02 }, legR: { a: 0.02 }, still: true } }, { fn: (g, cam) => post(g, cam, 0) },
    { id: 'daichi', x: 700, pose: K('daichi', lt, [[0, { view: 'side', dir: 1, ...bite(lt) }], [0.6, { turn: -0.6, look: -0.9, eyes: 'narrow', brows: 'worried', hold: { R: { kind: 'dango', rot: 3.1 } }, armR: { a: 0.5, b: 1.2 }, lean: -0.12, mark: '?' }], [1.8, { turn: -0.6, look: -0.9, eyes: 'narrow', brows: 'worried', hold: { R: { kind: 'dango', rot: 3.1 } }, armR: { a: 0.5, b: 1.2 }, lean: -0.2, mark: '?' }], [2.8, { turn: 0.3, armL: { a: 1.6, b: -0.9 }, armR: { a: 1.6, b: -0.9 }, hold: { R: { kind: 'dango', rot: 3.1 } }, eyes: 'closed', smile: 0.3, tilt: 0.12 }], [3.8, { view: 'side', dir: 1, ...bite(lt), smile: 0.6 }]]) }],
  over: (g, cam, lt) => { if (lt > 0.6 && lt < 2.8) { const [sx, sy] = scr(cam, 60, -10.2 * S); sweatBig(g, sx, sy + (lt - 0.6) * 40, 1.2); } } });
add({ name: 'feeding d9', dur: 0.8 + L('d9') + 1.0, set: 'street', tod: 'day', lines: [['d9', 0.8]], sfx: [[0.5, 'meow_happy']],
  cam: (lt, u) => camAB(C(110, -300, 1.35), C(120, -300, 1.45), u),
  actors: (lt) => [{ cat: { x: 450, y: 0, s: 45, dir: -1, pose: 'sit', fish: lt > 0.6, blink: (lt % 1.2) < 0.15 } },
    { id: 'daichi', x: 160, pose: { ...kn, ...K('daichi', lt, [[0, { armR: { reach: [0.8, 2.2] } }], [0.5, { armR: { reach: [1.5, 1.5] } }]]), hold: lt < 0.6 ? { R: { kind: 'fish', rot: 0 } } : {}, turn: 0.4, look: 0.7, lookY: 0.5, eyes: lt > 0.8 + L('d9') ? 'happy' : 'normal', smile: 0.9, talk: 'd9' } },
    { id: 'kaito', x: -330, pose: { turn: 0.6, look: 0.8, brows: lt > 1.6 ? 'sad' : 'calm', smile: lt > 0.8 + L('d9') ? 0.3 : 0 } }, { fn: (g, cam) => crate(g, cam, -330, 360, 300) }] });
add({ name: 'kaito softens', dur: 2.4, set: 'mood', so: { c: ['#3a5a7a', '#f0e0c0'], bokeh: 0.8 }, cam: () => face(0, 3.8), actors: (lt) => [{ id: 'kaito', x: 0, pose: { brows: 'sad', smile: lt > 0.8 ? 0.25 : 0, turn: 0.2, look: 0.4 } }] });
add({ name: 'to the harbour', dur: 4, set: 'street', tod: 'dusk', sfx: [[0, 'steps']],
  cam: (lt) => C(-200 + 160 * lt, -340, 0.9),
  actors: (lt) => { const d = walker(100, 160, lt), k = walker(-600, 160, lt, 0, { eyes: 'narrow' }); return [{ id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'harbour meeting', dur: 5, set: 'harbour', tod: 'dusk', music: 'tension_low', sfx: [[0, 'lake']],
  cam: (lt, u) => camAB(C(150, -380, 0.9), C(200, -400, 1.0), u),
  actors: (lt) => { const d = walker(-300, 180, Math.min(lt, 2.2)); if (lt > 2.2) d.pose = K('daichi', lt, [[2.2, { turn: 0.5, look: 0.7 }], [2.7, { view: 'side', dir: 1, lean: 0.45, tilt: 0.1 }], [3.4, { turn: 0.5, look: 0.7 }]], 0.25);
    return [{ id: 'detective', x: 520, pose: K('detective', lt, [[0, { turn: -0.4, look: -0.6 }], [2.9, { turn: -0.4, look: -0.6, tilt: 0.14 }], [3.4, { turn: -0.4, look: -0.6 }]]) }, { id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: -900, pose: { turn: 0.6, look: 0.9, eyes: 'narrow' } }, { fn: (g, cam) => crate(g, cam, -900, 360, 330) }]; } });
add({ name: 'handover', dur: 4.4, set: 'harbour', tod: 'dusk', sfx: [[1.0, 'paper'], [2.6, 'glint']],
  cam: () => chest(330, 1.7),
  actors: (lt) => [{ id: 'daichi', x: 120, pose: K('daichi', lt, [[0, { turn: 0.45, look: 0.7, armR: { a: 0.1 }, hold: { R: { kind: 'thick', rot: 0 } } }], [0.7, { turn: 0.45, look: 0.7, armR: { reach: [2.2, 0.9] }, hold: { R: { kind: 'thick', rot: 0 } } }], [1.4, { turn: 0.45, look: 0.7, armR: { reach: [2.2, 0.9] } }], [2.0, { turn: 0.45, look: 0.7, armR: { a: 0.1 }, smile: 0.3 }]]) },
    { id: 'detective', x: 540, pose: K('detective', lt, [[0, { turn: -0.4, look: -0.6 }], [1.2, { turn: -0.4, look: -0.6, armL: { reach: [-1.8, 1.9] } }], [2.2, { turn: -0.4, look: -0.6, armL: { reach: [-1.3, 2.3] }, hold: { L: { kind: 'thick', rot: 0 } }, tilt: 0.1 }]]) }],
  over: (g, cam, lt) => { if (lt > 2.4) { const [sx, sy] = scr(cam, 650, -6.4 * S); const k = seg(lt, 2.4, 3.4); g.save(); g.translate(sx, sy); g.fillStyle = '#f2c230'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 14 : 34; g.lineTo(Math.cos(a) * r * cam.z * 0.6, Math.sin(a) * r * cam.z * 0.6); } g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = `rgba(255,255,255,${1 - k})`; g.beginPath(); g.arc(0, 0, 80 * k + 10, 0, TAU); g.fill(); g.restore(); } } });
add({ name: 'kaito k5', dur: 0.4 + L('k5') + 0.9, set: 'harbour', tod: 'dusk', lines: [['k5', 0.4]], sfx: [[0.4 + L('k5') + 0.2, 'fist']],
  cam: (lt, u) => camAB(chest(-900, 2.0), chest(-900, 2.3), u),
  actors: (lt) => [{ id: 'kaito', x: -900, pose: { ...K('kaito', lt, [[0, { turn: 0.6, look: 0.9 }], [0.4 + L('k5') + 0.1, { turn: 0.6, look: 0.9, armR: { reach: [1.4, 2.0] } }]]), eyes: 'narrow', brows: lt > 0.4 + L('k5') ? 'angry' : 'sad', talk: 'k5' } }, { fn: (g, cam) => crate(g, cam, -900, 360, 330), front: true }] });
add({ name: 'guards watching', dur: 3.4, set: 'harbour', tod: 'dusk', music: 'cliff',
  cam: (lt, u) => camAB(C(-400, -700, 1.1), C(-400, -760, 1.25), u),
  actors: (lt) => [{ id: 'guard', x: -620, y: -560, pose: { turn: 0.3, look: 0.5, lookY: 0.6, brows: 'cold' } }, { id: 'guard', x: -250, y: -560, pose: K('guard', lt, [[0, { turn: 0.3, look: 0.5, lookY: 0.6 }], [1.6, { turn: -0.4, look: -0.6, tilt: 0.12 }]]) }],
  over: (g, cam) => { const [, sy] = scr(cam, 0, -560); g.fillStyle = '#26233f'; g.fillRect(0, sy, W.w, W.h - sy); g.fillStyle = '#14122a'; g.fillRect(0, sy, W.w, 14); } });
const feed = (lt) => ({ view: 'side', dir: 1, armR: (lt % 1.5) < 0.3 ? { reach: [1.8, 1.4] } : { reach: [1.2, 1.9] }, openHand: 'R' });
add({ name: 'koi b8', dur: 0.6 + L('b8') + 1.0, set: 'office', tod: 'night', lines: [['b8', 0.6]], sfx: [[0.3, 'koi'], [1.8, 'koi']],
  cam: (lt, u) => camAB(C(-110, -390, 1.35), C(-90, -400, 1.45), u),
  actors: (lt) => [{ id: 'boss', x: 150, pose: { ...feed(lt), talk: 'b8', noGesture: true, eyes: 'narrow', brows: 'cold' } }, { id: 'kaito', x: -380, pose: { view: 'side', dir: 1, ...kn, lean: 0.35, tilt: 0.15, eyes: 'narrow' } }] });
add({ name: 'bridge night', dur: 4.4, set: 'river', tod: 'night', music: 'sad', sfx: [[0, 'river_night']], fadeIn: 0.6,
  cam: (lt, u) => camAB(C(-200, -360, 1.1), C(-200, -420, 1.4), ease(u)),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: K('kaito', lt, [[0, { turn: 0.2, brows: 'sad' }], [1.0, { turn: 0.2, armL: { reach: [0.9, 0.6] }, showPalm: 'L', lookY: 0.5, look: -0.3, brows: 'sad' }], [3.4, { turn: 0.2, armL: { reach: [0.9, 0.6] }, showPalm: 'L', lookY: 0.5, look: -0.3, brows: 'sad', eyes: 'closed' }]]) }] });
add({ name: 'flashback', dur: 2.4, set: 'mood', so: { c: ['#5a3a2a', '#e8c890'], bokeh: 1 }, fx: { sepia: 1 }, sfx: [[0, 'chime']],
  over: (g, cam, lt) => { bigHand(g, W.w / 2 - 120, W.h / 2 + 80, 190, 0.9, '#f4d9c6', '#3a5a8c', true, 1); bigHand(g, W.w / 2 + 120, W.h / 2 + 80, 190, -0.9, '#f6dcc6', '#ef7c22', true, -1); } });
add({ name: 'climbing to the roof', dur: 4, set: 'roof', tod: 'night', fx: { rain: 1 }, sfx: [[0, 'rain'], [1.2, 'steps_roof'], [3.2, 'thunder']],
  cam: (lt, u) => camAB(C(0, -200, 1.1), C(0, -420, 1.3), ease(u)),
  actors: (lt) => [{ id: 'kaito', x: 0, y: lerp(700, 0, easeOut(seg(lt, 0.2, 2.4))), pose: { eyes: 'narrow', brows: 'angry', ...BLADE_LOW, armL: lt < 1.6 ? { reach: [-0.3, -2.7] } : { a: 0.1 } } }],
  over: (g, cam, lt) => lightning(g, lt, 3.2) });

// ================================================================ ACT 4: the rooftop
add({ name: 'roof d10', dur: 0.8 + L('d10') + 1.2, ...roofBase, music: 'open', lines: [['d10', 0.8]],
  cam: (lt, u) => camAB(C(0, -420, 1.2), C(230, -500, 2.0), ease(seg(u, 0.05, 0.6))),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: K('kaito', lt, [[0, STAND_BLADE], [0.4, { ...STAND_BLADE, ...BLADE_FWD }]], 0.25) },
    { id: 'daichi', x: 330, pose: lt < 0.8 + L('d10') + 0.3 ? { ...DAICHI_BACK, eyes: 'normal', talk: 'd10', noGesture: true, scarfWave: 1 + 0.5 * Math.sin(lt * 5) } : { turn: -0.55, look: -0.8, smile: 0.4, brows: 'sad', scarfWave: 1 + 0.5 * Math.sin(lt * 5) } }] });
add({ name: 'kaito k1', dur: 0.6 + L('k1') + 1.2, ...roofBase, lines: [['k1', 0.6]],
  cam: (lt, u) => camAB(chest(-330, 1.9), chest(-330, 2.2), u),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: { ...K('kaito', lt, [[0, { turn: 0.4, look: 0.7, ...BLADE_LOW }], [0.6 + L('k1') * 0.6, { turn: 0.4, look: 0.7, armR: { a: 1.5, b: 0.05 }, hold: { R: { kind: 'blade', rot: 0 } } }]]), talk: 'k1', brows: 'angry', eyes: 'narrow' } }] });
add({ name: 'daichi palm', dur: 3.8, ...roofBase, sfx: [[1.0, 'chime']],
  over: (g, cam, lt) => { const a = seg(lt, 1.9, 2.2); if (a <= 0) return; g.save(); g.globalAlpha = a; const gr = g.createRadialGradient(W.w / 2, W.h / 2, 80, W.w / 2, W.h / 2, W.w * 0.7); gr.addColorStop(0, '#2c3d6e'); gr.addColorStop(1, '#070a1c'); g.fillStyle = gr; g.fillRect(0, 0, W.w, W.h);
    bigHand(g, W.w / 2 + 20, W.h / 2 + 40 + 6 * Math.sin(lt * 2), 250 + 20 * seg(lt, 2.0, 3.8), -0.12, '#f6dcc6', '#3f6b46', true, -1); g.restore(); },
  cam: (lt, u) => camAB(chest(330, 1.9), C(375, -485, 3.2), ease(seg(lt, 0.9, 2.4))),
  actors: (lt) => [{ id: 'daichi', x: 330, pose: K('daichi', lt, [[0, { turn: -0.4, look: -0.7, brows: 'sad' }], [0.9, { turn: -0.4, look: -0.7, armR: { reach: [1.0, -0.4] }, showPalm: 'R', smile: 0.2, brows: 'sad' }]], 0.6) }] });
add({ name: 'daichi offers', dur: 3.4, ...roofBase, sfx: [[1.0, 'paper']],
  cam: () => C(0, -400, 1.35),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: { turn: 0.4, look: 0.7, armR: { a: 1.5, b: 0.05 }, hold: { R: { kind: 'blade', rot: 0 } }, eyes: 'narrow', brows: 'angry' } },
    { id: 'daichi', x: lerp(330, 250, ease(seg(lt, 0.2, 1.0))), pose: K('daichi', lt, [[0, { turn: -0.4, look: -0.7, brows: 'sad', hold: { L: { kind: 'thick', rot: 0 } }, armL: { a: 0.2 } }], [0.9, { turn: -0.4, look: -0.7, armL: { reach: [-2.7, 0.6] }, hold: { L: { kind: 'thick', rot: 0 } }, brows: 'sad', smile: 0.2 }]], 0.5) }] });
add({ name: 'tickets', dur: 4, set: 'mood', so: { c: ['#0a0e22', '#2a3a6a'] }, fx: { rain: 0.5 },
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.3, 1.6)); g.save(); g.translate(W.w / 2 - 150, W.h / 2 + 60); g.rotate(-0.1); g.scale(360, 360); prop(g, 'thick'); g.restore();
    g.save(); g.translate(W.w / 2 + 40 + 200 * u, W.h / 2 - 40 - 140 * u); g.scale(330, 330); prop(g, 'tickets'); g.restore();
    g.save(); g.translate(W.w / 2 - 300 - 100 * u, W.h / 2 - 140 * u); g.rotate(-0.2); g.fillStyle = '#f4f0e4'; g.fillRect(-180, -230, 360, 460); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-180, -230, 360, 460);
    for (let k = 0; k < 9; k++) { g.fillStyle = '#8a8478'; g.fillRect(-140, -180 + k * 40, k % 3 === 2 ? 180 : 280, 10); } g.beginPath(); g.arc(100, 170, 40, 0, TAU); g.fillStyle = '#a8161c'; g.fill(); g.restore(); } });
add({ name: 'daichi d4', dur: 0.5 + L('d4') + 0.8, ...roofBase, lines: [['d4', 0.5]],
  cam: (lt, u) => camAB(face(330, 2.8, 0), face(330, 3.1, 0), u),
  actors: () => [{ id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, talk: 'd4', brows: 'sad', smile: 0.2, scarfWave: 0.8 } }] });
add({ name: 'daichi d5', dur: 0.4 + L('d5') + 1.2, ...roofBase, lines: [['d5', 0.4]],
  cam: (lt, u) => camAB(face(330, 3.4, 0), face(330, 3.9, 0), u),
  actors: (lt) => [{ id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, talk: 'd5', brows: 'sad', smile: 0.8, tears: 1, eyes: lt > 0.4 + L('d5') ? 'happy' : 'normal' } }] });
add({ name: 'blade shakes', dur: 2.2, set: 'mood', so: { c: ['#05081a', '#1c2a52'] }, fx: { rain: 0.6 }, music: 'stop',
  over: (g, cam, lt) => trembleFist(g, lt, 0.03 * seg(lt, 0, 1.2), lt > 1.6 ? 1 : 0) });
add({ name: 'blade falls', dur: 2.8, set: 'tiles', fx: { rain: 0.8 }, sfx: [[1.0, 'clatter']],
  over: (g, cam, lt) => { const u = seg(lt, 0.0, 1.0); const y = lerp(-200, W.h / 2 + 120, easeIn(u)); const r = lerp(2.4, 1.9, u) + (lt > 1.0 ? Math.sin((lt - 1.0) * 30) * 0.1 * Math.max(0, 1 - (lt - 1.0) * 2) : 0);
    g.save(); g.translate(W.w / 2, lt > 1.0 ? W.h / 2 + 120 - Math.abs(Math.sin((lt - 1.0) * 12)) * 30 * Math.max(0, 1 - (lt - 1.0) * 2) : y); g.rotate(r); g.scale(240, 240); prop(g, 'blade'); g.restore(); } });
add({ name: 'guards climb', dur: 3.8, ...roofBase, sfx: [[0.6, 'thunder'], [1.0, 'steps_roof']],
  cam: () => C(0, -400, 0.92),
  actors: (lt) => { const climb = (t0) => { const u = easeOut(seg(lt, t0, t0 + 1.6)); return { y: lerp(640, 0, u), pose: u < 0.95 ? { brows: 'cold', armL: { reach: [-0.3, -2.4] }, armR: { reach: [0.3, -2.4] }, lookY: -0.3 } : { brows: 'cold', armL: { reach: [-0.5, 1.2] }, armR: { reach: [0.5, 1.2] }, openHand: true } }; };
    const g1 = climb(0.2), g2 = climb(0.45); const FISTS = { armL: { reach: [0.4, 0.6] }, armR: { reach: [-0.3, 0.35] }, brows: 'angry', eyes: 'narrow' };
    return [{ id: 'guard', x: -800, y: g1.y, pose: g1.pose }, { id: 'guard', x: 820, y: g2.y, pose: g2.pose },
    { id: 'kaito', x: -330, pose: K('kaito', lt, [[0, { turn: 0.4, look: 0.7, brows: 'worried' }], [1.9, { turn: -0.6, look: -0.8, eyes: 'wide', brows: 'worried', mark: '!' }, { tr: 0.15 }], [2.9, { turn: -0.5, look: -0.8, ...FISTS }, { tr: 0.2 }]]) },
    { id: 'daichi', x: 250, pose: K('daichi', lt, [[0, { turn: -0.4, look: -0.7, brows: 'worried' }], [2.0, { turn: 0.6, look: 0.8, eyes: 'wide', brows: 'worried', mark: '!' }, { tr: 0.15 }], [3.0, { turn: 0.5, look: 0.8, ...FISTS }, { tr: 0.2 }]]) }]; },
  over: (g, cam, lt) => lightning(g, lt, 0.6) });
add({ name: 'kaito k2', dur: 0.6 + L('k2') + 1.6, ...roofBase, lines: [['k2', 0.6]], music: 'action_build', sfx: [[0.6 + L('k2') + 0.15, 'push']],
  cam: () => C(0, -420, 1.3),
  actors: (lt) => { const push = 0.6 + L('k2') + 0.1; return [{ id: 'kaito', x: -150, pose: { ...K('kaito', lt, [[0, { turn: 0.5, look: 0.8 }], [push, { turn: 0.5, look: 0.8, armR: { reach: [2.9, 0.9] }, openHand: 'R', lean: 0.1 }, { tr: 0.12 }], [push + 0.8, { turn: 0.5, look: 0.8, armR: { reach: [1.4, 1.6] } }]]), talk: 'k2', brows: 'angry' } },
    { id: 'daichi', x: 150 + 90 * easeOut(seg(lt, push, push + 0.5)), pose: { turn: -0.5, look: -0.8, brows: 'worried', eyes: 'wide', lean: -0.15 * seg(lt, push, push + 0.3) * (1 - seg(lt, push + 0.5, push + 1.1)) } }]; } });
add({ name: 'boss arrives', dur: 3.2 + L('b3') + 1.0, ...roofBase, lines: [['b3', 3.2]], sfx: [[1.0, 'clap'], [1.7, 'clap'], [2.4, 'clap']],
  cam: (lt, u) => camAB(C(800, -420, 1.0), C(800, -440, 1.1), u),
  actors: (lt) => { const b = walker(1500, -220, Math.min(lt, 2.8)); const clap = lt > 0.8 && lt < 2.9 && ((lt - 0.8) % 0.7) < 0.12;
    return [{ id: 'guard', x: 1150, pose: { armR: { reach: [0.45, -0.7] }, hold: { R: { kind: 'umbrella', rot: 0, s: 2 } } } }, { id: 'boss', x: b.x, pose: lt < 2.8 ? { ...b.pose, armL: { a: 1.4, b: clap ? 1.5 : 1.0 }, armR: { a: 1.4, b: clap ? 1.5 : 1.0 } } : { turn: -0.4, look: -0.7, talk: 'b3', smile: 0.3 } }, { id: 'guard', x: 400, pose: { turn: -0.3, brows: 'cold' } }]; } });
add({ name: 'boss b4', dur: 0.5 + L('b4') + 0.8, ...roofBase, lines: [['b4', 0.5]],
  cam: (lt, u) => camAB(face(0, 3.4, 0), face(0, 3.8, 0), u), actors: () => [{ id: 'boss', x: 0, pose: { turn: -0.35, look: -0.6, talk: 'b4', smile: 0.3, brows: 'cold' } }] });
add({ name: 'together', dur: 2.2 + L('k3') + 1.2, ...roofBase, lines: [['k3', 2.2]], music: 'action', sfx: [[1.2, 'clasp_big']], fx: { rain: 1, focus: 0.6 }, shake: [[1.2, 14, 0.3]],
  cam: (lt, u) => camAB(C(0, -460, 1.4), C(0, -480, 1.6), easeOut(u)),
  actors: (lt) => { const up = snap(seg(lt, 0.6, 1.2)); return [{ id: 'kaito', x: -150, pose: { turn: 0.3, armR: up < 0.05 ? { a: 0.1 } : { reach: [lerp(0.4, 1.6, up), lerp(2.6, -2.0, up)] }, brows: 'angry', talk: 'k3', smile: 0.2 } },
    { id: 'daichi', x: 150, pose: { turn: -0.3, armL: up < 0.05 ? { a: 0.1 } : { reach: [lerp(-0.4, -1.6, up), lerp(2.6, -2.0, up)] }, brows: 'angry', smile: 0.5, scarfWave: Math.sin(lt * 6) * 1.5 } }]; } });
add({ name: 'scuffle', dur: 8, ...roofBase, sfx: [[0.5, 'run_roof'], [2.0, 'slip'], [2.4, 'thud'], [3.0, 'slide'], [4.4, 'whoosh'], [5.2, 'splash_barrel'], [6.4, 'slide'], [7.3, 'splash_barrel']], shake: [[2.4, 18, 0.35], [5.2, 14, 0.3], [7.3, 14, 0.3]], impact: [2.4],
  cam: (lt) => C(lerp(-150, -350, seg(lt, 2, 7)), -420, 1.0),
  actors: (lt) => {
    const g1x = lt < 2.4 ? lerp(-1100, -380, seg(lt, 0.4, 2.4)) : lerp(-380, -1500, easeIn(seg(lt, 2.6, 5.0))), g1y = lt < 2.6 ? 0 : lerp(0, 900, easeIn(seg(lt, 3.6, 5.0)));
    const g2x = lt < 4.4 ? lerp(1100, 0, seg(lt, 0.6, 4.4)) : lerp(0, -1300, easeIn(seg(lt, 4.4, 7.0))), g2y = lt < 5.6 ? 0 : lerp(0, 900, easeIn(seg(lt, 6.2, 7.3)));
    const slip = lt > 2.0 && lt < 3.6;
    return [{ id: 'guard', x: g1x, y: g1y, pose: lt < 2.4 ? { view: 'side', dir: 1, ...walkPose(lt * 3, 1) } : { view: 'side', dir: -1, lean: -0.5, armL: { a: 2.6, b: 0.2 }, armR: { a: 2.4, b: 0.2 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } },
      { id: 'guard', x: g2x, y: g2y, pose: lt < 4.4 ? { view: 'side', dir: -1, ...walkPose(lt * 3, 1) } : { view: 'side', dir: -1, lean: 0.6, armL: { a: 2.0, b: 0.2 }, armR: { a: 2.0, b: 0.2 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } },
      { id: 'daichi', x: -160, pose: slip ? { view: 'side', dir: -1, lean: -1.0, crouch: 1.5, legL: { a: 1.6, b: 0 }, legR: { a: 1.2, b: 0.3 }, armL: { a: 2.4, b: 0 }, armR: { a: 2.0, b: 0 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } : lt < 2 ? { turn: -0.4, brows: 'angry', armL: { reach: [-1.6, 0.6] }, armR: { reach: [-1.0, 0.9] } } : { turn: -0.2, eyes: 'happy', smile: 0.8, sweat: 1, armR: { reach: [0.6, -0.4] } } },
      { id: 'kaito', x: 200, pose: lt > 4.2 && lt < 5.2 ? { crouch: 3.0, legL: { a: 0.9, b: 1.8 }, legR: { a: 0.6, b: 1.6 }, turn: 0.5, look: 0.8, brows: 'angry' } : { turn: lt > 5.5 ? -0.5 : 0.5, brows: 'angry', eyes: lt > 7.5 ? 'happy' : 'normal', smile: lt > 7.5 ? 0.6 : 0, armL: { reach: [lt > 5.5 ? -1.2 : 1.2, 0.8] }, armR: { reach: [lt > 5.5 ? -0.8 : 1.6, 0.4] } } }];
  } });
const KICK0 = { view: 'side', dir: 1, armL: { a: 1.3, b: 1.4 }, armR: { a: 0.9, b: 1.6 }, legL: { a: -0.3, b: 0.2 }, legR: { a: 0.3, b: 0.3 }, brows: 'angry', eyes: 'narrow' };
const KICK1 = { ...KICK0, legR: { a: 1.65, b: 0.0 }, legL: { a: -0.15, b: 0.1 }, lean: -0.35, armL: { a: -0.6, b: 0.4 }, armR: { a: 2.0, b: 0.4 } };
add({ name: 'kick', dur: 3.4, ...roofBase, sfx: [[0.5, 'run_roof'], [0.95, 'whoosh'], [1.15, 'hit'], [2.7, 'splash_barrel']], impact: [1.15], shake: [[1.15, 28, 0.4]],
  cam: (lt) => C(lerp(-260, 60, seg(lt, 0, 3.4)), -450, 1.3),
  actors: (lt) => {
    const gx = lt < 1.15 ? lerp(650, 240, seg(lt, 0.2, 1.1)) : 240 + 1400 * easeOut(seg(lt, 1.15, 2.4)), gy = lt < 1.15 ? 0 : -260 * Math.sin(Math.PI * seg(lt, 1.15, 2.0)) + (lt > 2.0 ? 900 * easeIn(seg(lt, 2.0, 2.7)) : 0);
    return [{ id: 'guard', x: gx, y: gy, pose: lt < 1.15 ? { view: 'side', dir: -1, ...walkPose(lt * 3.2, 1), brows: 'cold' } : { view: 'side', dir: -1, lean: -0.7, armL: { a: 2.6, b: 0.2 }, armR: { a: 2.4, b: 0.2 }, legL: { a: -0.8, b: 0.3 }, legR: { a: 0.4, b: 0.6 }, eyes: 'wide', brows: 'shock', mouth: 0.7 } },
      { id: 'kaito', x: -80, pose: K('kaito', lt, [[0, KICK0], [1.15, KICK1, { tr: 0.18 }], [1.8, KICK1], [2.3, { ...KICK0, eyes: 'normal' }]]) },
      { id: 'daichi', x: -560, pose: K('daichi', lt, [[0, { turn: 0.5, look: 0.8, brows: 'worried' }], [1.5, { turn: 0.5, look: 0.8, armL: { a: 2.7, b: 0.2 }, armR: { a: 2.6, b: 0.2 }, eyes: 'happy', smile: 1, mouth: 0.6, bob: 0.4 }], [2.2, { turn: 0.5, look: 0.8, armL: { a: 2.7, b: 0.2 }, armR: { a: 2.6, b: 0.2 }, eyes: 'happy', smile: 1, mouth: 0.6 }]]) }];
  } });
add({ name: 'lanterns below', dur: 4.6, set: 'street', tod: 'night', sfx: [[0.3, 'whistles'], [1.0, 'crowd']], music: 'turn',
  cam: (lt, u) => camAB(C(0, -900, 0.75), C(0, -800, 0.85), ease(u)),
  actors: (lt) => { const out = []; for (let i = 0; i < 14; i++) { const k = seg(lt, i * 0.15, i * 0.15 + 1.2), x = -1300 + i * 190; out.push({ fn: (g, cam) => { const [sx, sy] = scr(cam, x, -60); g.globalAlpha = k; g.fillStyle = 'rgba(255,200,90,0.35)'; g.beginPath(); g.arc(sx, sy - 120 * cam.z, 70 * cam.z, 0, TAU); g.fill(); g.globalAlpha = 1; } }); }
    out.push({ id: 'detective', x: 0, pose: { turn: 0, lookY: -0.8, armR: { a: 2.6 + 0.15 * Math.sin(lt * 6), b: 0.2 } } }); for (let i = 0; i < 6; i++) out.push({ id: 'detective', x: -900 + i * 360 + (i >= 3 ? 360 : 0), pose: { turn: 0, lookY: -0.6, alpha: seg(lt, 0.4 + i * 0.2, 1.1 + i * 0.2) } }); return out; } });
add({ name: 'boss shock', dur: 2.4, set: 'mood', so: { c: ['#0a0a1a', '#3a2a4a'], lines: 1 }, sfx: [[1.2, 'umbrella_drop']], fx: { focus: 0.8 },
  cam: (lt, u) => camAB(face(0, 3.5, 0), face(0, 5.5, 0), easeOut(u)), actors: () => [{ id: 'boss', x: 0, pose: { eyes: 'wide', brows: 'shock', mouth: 0.4, gloom: 1, sweat: 1, still: true } }] });
add({ name: 'arrest b9', dur: 1.8 + L('b9') + 1.0, set: 'street', tod: 'night', fx: { rain: 0.3 }, lines: [['b9', 1.8]], sfx: [[0, 'steps']],
  cam: (lt) => C(-100 + 80 * Math.min(lt, 1.6), -400, 1.15),
  actors: (lt) => { const tt = Math.min(lt, 1.6), d = walker(-300, 120, tt), b = walker(-60, 120, tt, 0, { armL: { a: -0.4, b: 0.4 }, armR: { a: -0.4, b: 0.4 }, brows: 'angry', eyes: 'narrow' });
    const bp = lt < 1.6 ? b.pose : { turn: -0.5, lookY: -0.9, look: -0.5, armL: { a: -0.4, b: 0.4 }, armR: { a: -0.4, b: 0.4 }, brows: 'angry', eyes: 'wide', talk: 'b9', lean: -0.08 };
    return [{ id: 'detective', x: d.x, pose: lt < 1.6 ? d.pose : { turn: 0.4, look: 0.6 } }, { id: 'boss', x: b.x, pose: bp }, { id: 'detective', x: b.x + 260, pose: lt < 1.6 ? walker(0, 120, lt).pose : { turn: -0.4, look: -0.6, armL: { reach: [-1.4, 1.0] } } }]; } });
add({ name: 'high five', dur: 3.8, set: 'roof', tod: 'night', music: 'theme_soft', fx: { rain: 0.15 }, sfx: [[1.5, 'clasp']],
  cam: (lt, u) => camAB(C(0, -560, 1.7), C(0, -580, 1.8), u),
  actors: (lt) => [{ id: 'kaito', x: -115, pose: K('kaito', lt, [[0, { turn: 0.2, lookY: 0.6, smile: 0.4 }], [1.0, { turn: 0.4, look: 0.7, smile: 0.6, armR: { reach: [0.8, -1.6] }, openHand: 'R' }], [1.5, { turn: 0.4, look: 0.7, smile: 0.8, eyes: 'happy', armR: { reach: [1.6, -2.4] }, openHand: 'R' }, { tr: 0.12 }], [2.4, { turn: 0.3, smile: 0.8, eyes: 'happy', mouth: 0.4 }]]) },
    { id: 'daichi', x: 115, pose: K('daichi', lt, [[0, { turn: -0.3, lookY: 0.6, eyes: 'happy', smile: 0.8 }], [1.0, { turn: -0.4, look: -0.7, smile: 0.9, armL: { reach: [-0.8, -1.6] }, openHand: 'L' }], [1.5, { turn: -0.4, look: -0.7, smile: 1, eyes: 'happy', armL: { reach: [-1.6, -2.4] }, openHand: 'L' }, { tr: 0.12 }], [2.4, { turn: -0.3, smile: 1, eyes: 'happy', mouth: 0.5 }]]) },
    { fn: (g, cam) => { if (lt > 1.5 && lt < 1.9) { const [sx, sy] = scr(cam, 0, -11.2 * S); const k = seg(lt, 1.5, 1.9); g.strokeStyle = `rgba(255,240,180,${1 - k})`; g.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(sx + Math.cos(a) * 40 * cam.z * (0.5 + k), sy + Math.sin(a) * 40 * cam.z * (0.5 + k)); g.lineTo(sx + Math.cos(a) * 90 * cam.z * (0.5 + k), sy + Math.sin(a) * 90 * cam.z * (0.5 + k)); g.stroke(); } } }, front: true }] });
add({ name: 'dawn train', dur: 4.6, set: 'station', tod: 'dawn', music: 'finale', sfx: [[0, 'train_leave']],
  cam: (lt, u) => camAB(C(0, -330, 0.8), C(-200, -330, 0.85), u),
  bg2: (g, cam, lt) => { SETS.train(g, cam, { x: lerp(700, 3400, easeIn(seg(lt, 0.6, 4.6))), y: 0, p: 0.85, tod: 'dawn' }); } });
add({ name: 'train d11', dur: 1.7 + L('d11') + 0.4, set: 'traincar', tod: 'dawn', fg: ['traintable'], lines: [['d11', 1.7]], sfx: [[0, 'train_in'], [0.2, 'snore']],
  cam: (lt, u) => camAB(C(0, -560, 1.45), C(0, -570, 1.52), u),
  actors: (lt) => [{ id: 'kaito', x: -240, pose: { sit: true, turn: 0.5, look: 0.9, lookY: -0.3, smile: 0.3, armL: { reach: [0.6, 1.8] } } },
    { id: 'daichi', x: 240, pose: lt < 1.3 ? { sit: true, turn: -0.3, eyes: 'closed', blink: 1, mouth: 0.25 + Math.sin(lt * 1.6) * 0.15, tilt: 0.2, smile: 0.3, noGesture: true } : { sit: true, ...K('daichi', lt, [[1.3, { turn: -0.3, tilt: 0.2 }], [1.6, { turn: -0.4, look: -0.6, tilt: 0.05, armR: { reach: [-0.5, -1.0] } }]]), eyes: 'narrow', brows: 'worried', talk: 'd11', noGesture: true } }],
  over: (g, cam, lt) => { if (lt < 1.3) snoreBubble(g, cam, 330, -10.4 * S + SIT_DY, lt); } });
add({ name: 'kaito k6', dur: 0.3 + L('k6') + 2.4, set: 'traincar', tod: 'dawn', fg: ['traintable'], lines: [['k6', 0.3]], sfx: [[0.3 + L('k6') + 0.8, 'snore']],
  cam: (lt, u) => camAB(C(0, -560, 1.52), C(0, -575, 1.62), u),
  actors: (lt) => { const sleep = lt > 0.3 + L('k6') * 0.6; return [{ id: 'kaito', x: -240, pose: { sit: true, turn: 0.5, look: 0.9, smile: 0.6, brows: 'calm', talk: 'k6', eyes: lt > 0.3 + L('k6') + 0.6 ? 'happy' : 'normal' } },
    { id: 'daichi', x: 240, pose: sleep ? { sit: true, turn: -0.3, eyes: 'closed', blink: 1, tilt: lerp(0.05, 0.28, seg(lt, 0.3 + L('k6') * 0.6, 0.3 + L('k6') + 0.6)), smile: 0.4, mouth: 0.2 + Math.sin(lt * 1.6) * 0.1 } : { sit: true, turn: -0.4, look: -0.6, eyes: 'narrow', tilt: 0.05 } }]; },
  over: (g, cam, lt) => { if (lt > 0.3 + L('k6') + 0.8) snoreBubble(g, cam, 330, -10.4 * S + SIT_DY, lt); } });
add({ name: 'two hands', dur: 4, set: 'tabletop', sfx: [[0.4, 'paper']],
  over: (g, cam, lt) => { g.fillStyle = 'rgba(255,210,150,0.25)'; g.fillRect(0, 0, W.w, W.h); g.save(); g.translate(W.w / 2, W.h / 2 + 40); g.scale(300, 300); prop(g, 'tickets'); g.restore();
    const u = easeOut(seg(lt, 0, 1.4)); bigHand(g, W.w / 2 - 470 - 120 * (1 - u), W.h / 2 + 140, 200, -1.3, '#f4d9c6', '#25262f', true, 1); bigHand(g, W.w / 2 + 470 + 120 * (1 - u), W.h / 2 + 140, 200, 1.3, '#f6dcc6', '#3f6b46', true, -1);
    const k = seg(lt, 0, 4); const sb = g.createLinearGradient(0, 0, W.w, W.h); sb.addColorStop(0, `rgba(255,230,180,${0.35 * k})`); sb.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = sb; g.fillRect(0, 0, W.w, W.h); } });
add({ name: 'farewell valley', dur: 9, set: 'valley', tod: 'dawn', sfx: [[0, 'birds']], fadeOut: 2.0,
  cam: (lt, u) => camAB(C(300, -60, 1.0), C(-200, -120, 0.92), ease(u)),
  bg2: (g, cam, lt) => { g.save(); g.translate(W.w * 0.5 - cam.x * 0.3, W.h * 0.5); g.scale(0.16, 0.16); g.translate(-W.w / 2, -W.h / 2); SETS.train(g, { x: 0, y: 0, z: 1 }, { x: lerp(-3500, 5200, seg(lt, 0, 9)), y: 0, p: 1, tod: 'dawn', n: 4 }); g.restore(); },
  over: (g, cam, lt) => { textCenter(g, 'Would you have done it?', 980, seg(lt, 3.5, 5) * (1 - seg(lt, 7.6, 8.6)), 56); } });

// timeline
let t = 0; for (const s of sh) { s.t0 = +t.toFixed(3); t += s.dur; s.t1 = +t.toFixed(3); }
export const SHOTS = sh;
export const DURATION = +t.toFixed(3);
// absolute cue times for the sound mix
export const CUES = sh.flatMap((s) => (s.lines || []).map(([id, at]) => ({ id, t: +(s.t0 + at).toFixed(3), shot: s.name })));
export const SFX = sh.flatMap((s) => (s.sfx || []).map(([at, k]) => ({ k, t: +(s.t0 + at).toFixed(3), shot: s.name })));
export const MUSIC = sh.filter((s) => s.music).map((s) => ({ cue: s.music, t: s.t0, shot: s.name }));
export const AMB = sh.map((s) => ({ t0: s.t0, t1: s.t1, set: s.set, tod: s.tod, rain: s.fx?.rain || 0, name: s.name }));
