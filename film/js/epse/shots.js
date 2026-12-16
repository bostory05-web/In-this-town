// THE SECOND ENVELOPE: the shot list. Mostly silent: faces, action and music tell it; 12 short lines.
// Every shot: dur, set (+ tod, so), cam(lt, u), actors(lt, u) -> [{ id, x, y, pose } | { cat } | { fn }], fg, over(g, cam, lt),
// fx { rain, petals, leaves, focus, sepia }, lines [[id, at]], sfx [[at, name]], music (the cue that starts here), fades.
import { SETS, S, ease, easeOut, easeIn, lerp, seg, clamp, camAB, face, chest, walker, walkPose, scr, bigHand, fist, teapot, KNEEL, photoCard, focusLines, prop, drawChar, W, TAU, INK } from './kit.js';
import { LINES } from './timing.js';
const L = (id) => LINES[id].dur;
const C = (x, y, z) => ({ x, y, z });
const WIDE = C(0, -300, 1);
const KAITO_X = -300, DAICHI_X = 300;

// a person kneeling behind the low table (the table hides the legs)
const kneel = { crouch: 3.6 };
// the noodles Daichi tosses: strands flying up and falling back (u 0..1 over the toss)
function noodles(g, cam, x, y0, u, onHead) {
  const [sx, sy] = (() => { const z = cam.z; return [W.w / 2 + (x - cam.x) * z, W.h / 2 + (y0 - cam.y) * z]; })(); const z = cam.z;
  g.save(); g.translate(sx, sy); g.scale(z, z); g.strokeStyle = '#f3d27a'; g.lineWidth = 6; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const h = onHead ? 0 : -Math.sin(Math.PI * clamp(u)) * 420, ox = (i - 4) * 14 + Math.sin(u * 9 + i) * 10;
    g.beginPath(); g.moveTo(ox, h); for (let k = 1; k <= 8; k++) g.lineTo(ox + Math.sin(k * 1.3 + i + u * 12) * 12, h + (onHead ? k * 14 : k * 18 * (u < 0.5 ? -0.4 : 1)));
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

// ================================================================ COLD OPEN: the rooftop, rain
add({ name: 'open roof wide', dur: 5, ...roofBase, music: 'open', sfx: [[0, 'rain'], [3.2, 'thunder']], fadeIn: 0.6,
  cam: (lt, u) => camAB(C(0, -340, 0.85), C(0, -360, 1.0), ease(u)),
  actors: () => [{ id: 'kaito', x: -420, pose: { view: 'side', dir: 1, armR: { a: 0.25, b: 0.2 }, hold: { R: { kind: 'blade', rot: 2.6 } }, brows: 'angry', eyes: 'narrow' } },
    { id: 'daichi', x: 380, pose: { view: 'side', dir: 1, scarfWave: 1, brows: 'calm', smile: 0 } }],
  over: (g, cam, lt) => lightning(g, lt, 3.2) });
add({ name: 'open blade grip', dur: 3, set: 'mood', so: { c: ['#05081a', '#1c2a52'] }, fx: { rain: 0.6 },
  over: (g, cam, lt) => { const sq = 1 + 0.02 * Math.sin(lt * 3); g.save(); g.translate(W.w / 2 - 60, W.h / 2 + 60); g.rotate(-0.45); g.scale(sq, sq); g.save(); g.translate(0.27 * 340, 0); g.scale(340, 340); prop(g, 'blade'); g.restore(); fist(g, 0, 0, 200, 0, '#f4d9c6', '#25262f'); g.restore(); for (let i = 0; i < 3; i++) { const y = ((lt * 600 + i * 300) % 900); g.beginPath(); g.ellipse(W.w / 2 + 380, W.h / 2 - 60 + y * 0.4, 6, 12, 0, 0, TAU); g.fillStyle = 'rgba(200,220,255,0.8)'; g.fill(); } } });
add({ name: 'open daichi turns', dur: Math.max(5.2, 2.4 + L('d1') + 1.2), ...roofBase, lines: [['d1', 2.4]],
  cam: (lt, u) => camAB(chest(DAICHI_X, 2.3), chest(DAICHI_X, 2.5), u),
  actors: (lt) => [{ id: 'daichi', x: DAICHI_X, pose: lt < 1.5 ? { view: 'side', dir: 1, scarfWave: Math.sin(lt * 4) } : { turn: -0.55, look: -0.8, smile: 0.5, brows: 'calm', scarfWave: Math.sin(lt * 4), talk: 'd1' } }] });
add({ name: 'open kaito eyes', dur: 3.2, set: 'mood', so: { c: ['#04061a', '#1a2448'] }, fx: { rain: 0.7 }, sfx: [[2.7, 'thunder']],
  cam: (lt, u) => camAB(face(0, 6.5, 0), face(0, 8, 0), u), actors: () => [{ id: 'kaito', x: 0, pose: { eyes: 'narrow', brows: 'angry' } }],
  over: (g, cam, lt) => { if (lt > 2.7) { g.fillStyle = `rgba(255,255,255,${clamp((lt - 2.7) / 0.4)})`; g.fillRect(0, 0, W.w, W.h); } } });

// ================================================================ ACT 1: brothers
add({ name: 'valley day', dur: 9, set: 'valley', tod: 'day', music: 'theme', sfx: [[0, 'birds']], flashIn: 0.9,
  cam: (lt, u) => camAB(C(-450, -260, 1.05), C(350, -240, 1.0), ease(u)) });
add({ name: 'river kids', dur: 7.5, set: 'river', tod: 'sunset', fx: { petals: 1 }, sfx: [[0, 'river'], [2.2, 'plop'], [2.6, 'plop'], [3.0, 'plop']],
  cam: (lt, u) => camAB(C(0, -260, 1.15), C(120, -280, 1.2), u),
  actors: (lt) => [{ id: 'kaitoKid', x: -160, pose: { view: 'side', dir: 1, armR: { a: 0.3, b: 0.4 } } },
    { id: 'daichiKid', x: 160, pose: { view: 'side', dir: 1, armR: lt < 1.8 ? { a: -0.6 - lt * 0.3, b: 0.6 } : { a: lerp(-1.1, 1.8, seg(lt, 1.8, 2.1)), b: 0.2 }, eyes: lt > 2.6 ? 'happy' : 'normal', mouth: lt > 2.8 ? 0.5 : 0, smile: 0.8 } },
    { fn: (g, cam) => stone(g, cam, 260, -60, seg(lt, 2.05, 3.6)) }] });
add({ name: 'kids palms', dur: 6.5, set: 'river', tod: 'sunset', fx: { petals: 1 }, sfx: [[1.6, 'chime']],
  cam: (lt, u) => camAB(chest(0, 2.1, true), chest(0, 2.25, true), u),
  actors: (lt) => [{ id: 'kaitoKid', x: -150, pose: { turn: 0.5, look: 0.8, armL: lt > 2.2 ? { reach: [-0.35, -0.9] } : {}, showPalm: 'L', smile: lt > 3.5 ? 0.6 : 0, eyes: lt > 3.8 ? 'happy' : 'normal' } },
    { id: 'daichiKid', x: 150, pose: { turn: -0.5, look: -0.8, armR: lt > 0.8 ? { reach: [0.35, -0.9] } : {}, showPalm: 'R', smile: 0.8, eyes: lt > 3.6 ? 'happy' : 'normal', mouth: lt > 1.2 && lt < 2.0 ? 0.5 : 0 } }] });
add({ name: 'kids hands clasp', dur: 5, set: 'mood', so: { c: ['#7a3a5a', '#ffb070'], bokeh: 1 }, fx: { petals: 0.6 }, sfx: [[1.6, 'clasp']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.3, 1.6)); bigHand(g, W.w / 2 - 420 + 300 * u, W.h / 2 + 80, 190, 0.9, '#f4d9c6', '#3a5a8c', true, 1); bigHand(g, W.w / 2 + 420 - 300 * u, W.h / 2 + 80, 190, -0.9, '#f6dcc6', '#ef7c22', true, -1);
    if (lt > 1.6) { const k = seg(lt, 1.6, 2.6); g.fillStyle = `rgba(255,240,200,${0.5 * (1 - k)})`; g.beginPath(); g.arc(W.w / 2, W.h / 2 - 40, 300 * k, 0, TAU); g.fill(); } } });
add({ name: 'adult hands clasp', dur: 3.5, set: 'mood', so: { c: ['#6aa0c8', '#fff0d0'], bokeh: 0.6 }, sfx: [[0, 'pot']],
  over: (g, cam, lt) => { bigHand(g, W.w / 2 - 120, W.h / 2 + 80, 230, 0.9, '#f4d9c6', '#25262f', true, 1); bigHand(g, W.w / 2 + 120, W.h / 2 + 80, 230, -0.9, '#f6dcc6', '#3f6b46', true, -1); } });
add({ name: 'ramen stand', dur: 8, set: 'ramen', tod: 'day', fg: ['ramenFront'], music: 'comedy', sfx: [[0, 'street'], [1, 'chop'], [1.5, 'chop'], [2, 'chop'], [4, 'chop'], [4.5, 'chop']],
  cam: (lt, u) => camAB(C(0, -330, 0.95), C(0, -360, 1.05), u),
  actors: (lt) => [{ id: 'kaito', x: -220, pose: { turn: 0.3, armR: { a: 0.6 + Math.abs(Math.sin(lt * 7)) * 0.3, b: 1.9 }, armL: { a: 0.5, b: 1.8 }, look: 0.3, lookY: 0.6 } },
    { id: 'daichi', x: 170, pose: { turn: -0.2, armL: { a: 0.9 + Math.sin(lt * 3) * 0.25, b: 1.3 }, hold: { L: { kind: 'ladle', rot: 0.4 } }, smile: 0.7, eyes: lt % 3 < 1 ? 'happy' : 'normal', mouth: 0 } }] });
add({ name: 'noodle toss', dur: 7.5, set: 'ramen', tod: 'day', fg: ['ramenFront'], sfx: [[1.4, 'whoosh'], [3.4, 'splat'], [4.6, 'sigh']],
  cam: () => C(-20, -470, 1.75),
  actors: (lt) => {
    const up = lt > 1.0 && lt < 1.6, onHead = lt > 3.4;
    return [{ id: 'kaito', x: -260, pose: { turn: 0.35, look: lt > 1.4 ? 0.6 : 0.3, lookY: lt > 1.4 && lt < 3.4 ? -0.8 : 0, armR: lt > 4.0 ? { reach: [-0.2, -2.6] } : { a: 0.6, b: 1.8 }, eyes: lt > 4.2 ? 'closed' : 'normal', sweat: lt > 4.0, brows: lt > 4 ? 'worried' : 'calm' } },
      { id: 'daichi', x: 170, pose: { armL: up ? { a: 2.8, b: 0.2 } : { a: 0.8, b: 1.2 }, armR: up ? { a: 2.8, b: 0.2 } : { a: 0.8, b: 1.2 }, smile: onHead ? 0.2 : 0.9, eyes: onHead ? 'closed' : lt > 1.6 ? 'normal' : 'happy', lookY: lt > 1.6 && lt < 3.4 ? -1 : 0, mouth: lt > 1.6 && lt < 3.4 ? 0.6 : 0 } },
      { fn: (g, cam) => { if (lt > 1.2) noodles(g, cam, 170, -9.6 * S + (onHead ? 0 : 0), onHead ? 1 : seg(lt, 1.2, 3.4), onHead); } }];
  } });
add({ name: 'cat steals', dur: 7.5, set: 'ramen', tod: 'day', fg: ['ramenFront'], sfx: [[1.8, 'meow'], [3.8, 'shock'], [4.6, 'crash']],
  cam: (lt, u) => camAB(C(60, -380, 1.25), C(60, -380, 1.3), u),
  actors: (lt) => {
    const cx = lt < 2.4 ? lerp(700, 300, seg(lt, 0, 2.4)) : lt < 4.4 ? 300 : lerp(300, -1100, seg(lt, 4.4, 6.0));
    const pose = lt < 2.4 ? 'walk' : lt < 4.4 ? 'sit' : 'run';
    return [{ id: 'daichi', x: 0, pose: lt < 3.6 ? { turn: -0.5, armL: { a: 0.9 + Math.sin(lt * 3) * 0.25, b: 1.3 }, hold: { L: { kind: 'ladle', rot: 0.4 } }, eyes: 'happy', smile: 0.6 } : { turn: 0.5, look: 0.8, eyes: 'wide', brows: 'shock', gloom: 1, mouth: 0.7, smile: -0.4, armL: { a: 1.2, b: 0.5 }, armR: { a: 1.2, b: 0.5 } } },
      { cat: { x: cx, y: -250, s: 45, dir: lt < 4.4 ? -1 : -1, pose, ph: lt * 4, fish: lt > 2.6, blink: lt > 3 && lt < 3.2 } },
      { fn: (g, cam) => { if (lt < 2.6) { const [sx, sy] = scr(cam, 330, -262); g.save(); g.translate(sx, sy); g.scale(cam.z * 60, cam.z * 60); prop(g, 'fish'); g.restore(); } } }];
  } });
add({ name: 'chase', dur: 8, set: 'street', tod: 'day', sfx: [[0, 'run'], [5.5, 'sigh']],
  cam: (lt) => C(-200 - 420 * lt + 300, -330, 0.9),
  actors: (lt) => { const d = walker(-200, -420, lt, 1, { mouth: 0.6, brows: 'angry', eyes: 'narrow', scarfWave: 1 }); const k = walker(700, -430, lt, 1, { brows: 'worried', mouth: 0.3 });
    return [{ cat: { x: -200 - 470 * lt - 380, y: 0, s: 45, dir: -1, pose: 'run', ph: lt * 6, fish: true } }, { id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'bridge leap', dur: 7.5, set: 'river', tod: 'day', so: { bridge: true }, sfx: [[1.6, 'jump'], [3.1, 'splash']],
  cam: () => C(380, -330, 0.72),
  actors: (lt) => {
    const cu = seg(lt, 0, 2.6), cx = 80 + 840 * cu, cy = -100 * 1.25 - 270 * 4 * cu * (1 - cu) * 0.5 * 1.25 + 40;
    const ju = seg(lt, 1.4, 3.1), dx = lerp(-200, 420, ju), dy = -Math.sin(Math.PI * Math.min(ju, 0.6) / 0.6 * 0.5) * 380 + (ju > 0.6 ? ((ju - 0.6) / 0.4) ** 2 * 900 : 0);
    const out = [{ cat: { x: lt < 2.6 ? cx : 920 + (lt - 2.6) * 60, y: lt < 2.6 ? cy : -125, s: 30, dir: 1, pose: lt < 2.6 ? 'run' : 'sit', ph: lt * 6, fish: true } }];
    if (lt < 3.1) out.push({ id: 'daichi', x: lt < 1.4 ? -500 + 300 * lt / 1.4 : dx, y: lt < 1.4 ? 0 : dy - 0, pose: lt < 1.4 ? { view: 'side', dir: 1, ...walkPose(lt * 3, 1), mouth: 0.6 } : { view: 'side', dir: 1, armL: { a: 2.6, b: 0.1 }, armR: { a: 2.4, b: 0.1 }, legL: { a: 0.6, b: 0.8 }, legR: { a: -0.3, b: 0.4 }, eyes: ju > 0.55 ? 'wide' : 'normal', brows: ju > 0.55 ? 'shock' : 'angry', mouth: 0.7, scarfWave: 1 } });
    out.push({ fn: (g, cam) => splash(g, cam, 420, -40, seg(lt, 3.1, 4.6)) });
    return out;
  } });
add({ name: 'daichi in water', dur: 6.5, set: 'river', tod: 'day', so: { bridge: true }, sfx: [[0.3, 'spit'], [2.5, 'laugh_silent']],
  cam: () => C(0, -250, 1.1),
  actors: (lt) => [{ id: 'daichi', x: 220, y: -20, pose: { crouch: 2.6, eyes: lt < 1.5 ? 'closed' : 'normal', gloom: lt > 1.5, mouth: lt < 0.8 ? 0.6 : 0, brows: 'sad', smile: -0.3, tilt: Math.sin(lt * 2) * 0.05 } },
    { fn: (g, cam) => waterBank(g, cam, -230, 40, lt) },
    { id: 'kaito', x: -380, y: 150, pose: { turn: 0.4, eyes: lt > 2.2 ? 'happy' : 'normal', smile: lt > 2.2 ? 0.8 : 0.2, armR: lt > 3.6 ? { a: 1.3, b: 0.1 } : {}, tilt: lt > 2.2 && lt < 3.6 ? Math.sin(lt * 14) * 0.04 : 0 } }],
  over: (g, cam, lt) => { const [sx, sy] = scr(cam, 230, -620); if (lt < 1.4) for (let i = 0; i < 4; i++) sweatBig(g, sx - 120 + i * 80, sy + Math.sin(i) * 30 + lt * 60, 0.6); } });
add({ name: 'pull out', dur: 5, set: 'river', tod: 'day', sfx: [[0.6, 'water_out']],
  cam: () => C(0, -260, 1.2),
  actors: (lt) => { const up = easeOut(seg(lt, 0.4, 1.8)), on = up > 0.85;
    const d = { id: 'daichi', x: lerp(260, 150, up), y: lerp(-20, 150, up), pose: { view: 'side', dir: -1, crouch: lerp(2.6, 0, up), armR: { a: 1.5, b: 0.1 }, eyes: on ? 'happy' : 'closed', smile: 0.8, mouth: on ? 0.4 : 0 } };
    const k = { id: 'kaito', x: -150, y: 150, pose: { view: 'side', dir: 1, armR: { a: 1.5 - up * 0.2, b: 0.1 }, lean: -0.15 * (1 - up), eyes: 'happy', smile: 0.8 } };
    const w = { fn: (g, cam) => waterBank(g, cam, -230, 40, lt) };
    return on ? [w, d, k] : [d, w, k]; } });
add({ name: 'eating sunset', dur: 8.5, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], music: 'theme_soft', sfx: [[1.2, 'slurp'], [3.4, 'slurp'], [5.8, 'slurp']],
  cam: (lt, u) => camAB(C(0, -360, 1.25), C(0, -380, 1.35), u),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: { sit: true, armR: { reach: [-0.6, 1.0] }, armL: { reach: [0.7, 0.8] }, hold: { R: { kind: 'bowl', rot: 0 } }, eyes: 'happy', smile: 0.6, turn: 0.3 } },
    { id: 'daichi', x: 200, pose: { sit: true, armL: { reach: [0.6, 1.0] }, armR: { reach: [-0.7, 0.8] }, hold: { L: { kind: 'bowl', rot: 0 } }, eyes: (lt % 2.3) < 1.2 ? 'closed' : 'happy', mouth: (lt % 2.3) < 1.2 ? 0.35 : 0, smile: 0.7, turn: -0.3 } },
] });
add({ name: 'guards arrive', dur: 6.5, set: 'ramen', tod: 'sunset', fg: ['ramenFront'], music: 'stop', sfx: [[0.2, 'steps'], [3.2, 'drone']],
  cam: () => C(150, -360, 1.0),
  actors: (lt) => { const g1 = walker(1250, -230, Math.min(lt, 3.2)), g2 = walker(1520, -230, Math.min(lt, 3.2)); if (lt > 3.2) { g1.pose = { turn: -0.4 }; g2.pose = { turn: -0.4 }; }
    return [{ id: 'kaito', x: -200, pose: lt < 3.4 ? { sit: true, armR: { reach: [-0.6, 1.0] }, hold: { R: { kind: 'bowl', rot: 0 } }, turn: 0.3 } : { sit: true, turn: 0.6, look: 0.8, brows: 'angry' } },
      { id: 'daichi', x: 200, pose: { sit: true, armL: { reach: [0.6, 1.0] }, hold: { L: { kind: 'bowl', rot: 0 } }, turn: lt > 3.4 ? 0.6 : -0.3, look: lt > 3.4 ? 0.8 : 0, eyes: lt > 3.4 ? 'wide' : 'happy', smile: lt > 3.4 ? -0.2 : 0.6 } },
      { id: 'guard', x: g1.x, y: 60, pose: g1.pose, front: true }, { id: 'guard', x: g2.x, y: 60, pose: g2.pose, front: true }]; } });
add({ name: 'guard nods', dur: 3.5, set: 'mood', so: { c: ['#2a1010', '#6a3a3a'] },
  cam: (lt, u) => camAB(face(0, 3.2), face(0, 3.5), u), actors: (lt) => [{ id: 'guard', x: 0, pose: { tilt: lt > 1.2 && lt < 2.2 ? 0.18 : 0 } }] });
add({ name: 'kaito serious', dur: 3, set: 'mood', so: { c: ['#3a1a2a', '#e08a5a'] },
  cam: (lt, u) => camAB(face(0, 3.6), face(0, 4.2), u), actors: () => [{ id: 'kaito', x: 0, pose: { brows: 'angry', eyes: 'narrow' } }] });
add({ name: 'promise', dur: Math.max(6, 1.6 + L('d2') + 2.2), set: 'ramen', tod: 'sunset', fg: ['ramenFront'], lines: [['d2', 1.6]],
  cam: (lt, u) => camAB(chest(0, 1.7), chest(40, 1.85), u),
  actors: (lt) => [{ id: 'kaito', x: -230, pose: { turn: 0.5, look: 0.8, brows: lt > 3.6 ? 'sad' : 'calm' } },
    { id: 'daichi', x: 230, pose: { turn: -0.5, look: -0.8, armR: lt > 0.8 ? { reach: [1.0, -0.4] } : {}, showPalm: 'R', smile: 0.4, brows: 'worried', talk: 'd2' } }] });
add({ name: 'kaito nods', dur: 3.5, set: 'mood', so: { c: ['#3a1a2a', '#f0a070'], bokeh: 0.7 },
  cam: () => face(0, 3.8), actors: (lt) => [{ id: 'kaito', x: 0, pose: { tilt: lt > 1 && lt < 1.8 ? 0.12 : 0, smile: lt > 1.8 ? 0.3 : 0, brows: 'sad' } }] });
add({ name: 'walk away', dur: 8.5, set: 'street', tod: 'sunset', music: 'sad', sfx: [[0, 'steps']],
  cam: (lt, u) => camAB(C(-250, -340, 1.0), C(-250, -350, 1.05), u),
  actors: (lt) => { const k = walker(-150, 110, lt), a = walker(80, 110, lt), b = walker(-380, 110, lt);
    return [{ id: 'guard', x: a.x, pose: a.pose }, { id: 'kaito', x: k.x, pose: k.pose }, { id: 'guard', x: b.x, pose: b.pose },
      { id: 'daichi', x: -700, pose: { turn: 0.5, look: 0.8, smile: lerp(0.4, -0.3, seg(lt, 2, 6)), brows: lt > 3 ? 'sad' : 'worried', armR: lt < 2 ? { a: 1.6, b: 0.4 } : {} } }]; } });
add({ name: 'gate shuts', dur: 4, set: 'street', tod: 'dusk', sfx: [[2.4, 'door_slam']],
  cam: () => C(800, -420, 1.4),
  over: (g, cam, lt) => { const u = easeIn(seg(lt, 0.8, 2.4)); const half = W.w / 2 * u; g.fillStyle = '#2a1a12'; g.fillRect(0, 0, half, W.h); g.fillRect(W.w - half, 0, half, W.h);
    g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(-10, -10, half + 10, W.h + 20); g.strokeRect(W.w - half, -10, half + 10, W.h + 20); if (lt > 2.4) { g.fillStyle = `rgba(0,0,0,${seg(lt, 2.4, 3.6)})`; g.fillRect(0, 0, W.w, W.h); } } });

// ================================================================ ACT 2: the first envelope
add({ name: 'gang house night', dur: 6, set: 'street', tod: 'night', music: 'tension', sfx: [[0, 'night']], fadeIn: 1,
  cam: (lt, u) => camAB(C(400, -200, 0.8), C(400, -500, 0.95), ease(u)) });
add({ name: 'tea pour', dur: 6, set: 'tabletop', sfx: [[0.8, 'pour']],
  over: (g, cam, lt) => { const cx = W.w / 2 + 120, cy = W.h / 2 + 160; g.save(); g.translate(cx, cy); g.scale(330, 330); prop(g, 'teacup'); g.restore();
    const pu = seg(lt, 0.6, 5); teapot(g, cx - 330, cy - 440, 190, 0.55);
    if (pu > 0 && pu < 1) { g.beginPath(); g.moveTo(cx - 72, cy - 445); g.quadraticCurveTo(cx - 10, cy - 330, cx, cy - 70); g.lineWidth = 9; g.strokeStyle = 'rgba(150,170,80,0.85)'; g.stroke(); }
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx - 30 + k * 30, cy - 80); g.bezierCurveTo(cx + Math.sin(lt * 2 + k) * 40, cy - 200, cx - Math.sin(lt * 2 + k) * 40, cy - 320, cx + Math.sin(lt + k) * 30, cy - 440); g.lineWidth = 10; g.strokeStyle = 'rgba(255,255,255,0.15)'; g.stroke(); } } });
add({ name: 'office two shot', dur: 7, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 2 }, sfx: [[0, 'room_tone']],
  cam: (lt, u) => camAB(C(0, -420, 0.95), C(0, -440, 1.05), u),
  actors: (lt) => [{ id: 'boss', x: -420, pose: { view: 'side', dir: 1, ...kneel, armR: { a: 0.9, b: 0.6 } } }, { id: 'kaito', x: 420, pose: { view: 'side', dir: -1, ...kneel, armR: { a: 0.6, b: 0.6 }, eyes: lt % 4 < 0.12 ? 'closed' : 'normal' } }] });
add({ name: 'boss b1', dur: Math.max(5, 1.2 + L('b1') + 1.6), set: 'office', tod: 'night', lines: [['b1', 1.2]],
  cam: (lt, u) => camAB(face(-60, 2.9, KNEEL), face(-60, 3.2, KNEEL), u),
  actors: () => [{ id: 'boss', x: -60, pose: { ...kneel, turn: 0.35, look: 0.6, talk: 'b1', smile: 0.1 } }] });
add({ name: 'envelope slides', dur: 5, set: 'tabletop', sfx: [[1.0, 'slide']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.8, 2.6)); const x = lerp(300, W.w / 2 + 180, u); g.save(); g.translate(x, W.h / 2 + 60); g.rotate(-0.08); g.scale(330, 330); prop(g, 'envelope'); g.restore(); const k = seg(lt, 2.6, 3.6); bigHand(g, x - 300 - 700 * easeIn(k), W.h / 2 + 90, 220, 1.5, '#ecd0bb', '#8d93a0'); } });
add({ name: 'kaito opens', dur: 5.5, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, sfx: [[1.2, 'paper']],
  cam: (lt, u) => camAB(chest(200, 1.8, false, KNEEL), chest(200, 2.05, false, KNEEL), u),
  actors: (lt) => [{ id: 'kaito', x: 200, pose: { ...kneel, turn: -0.2, lookY: 0.6, armL: { reach: [0.55, 1.4] }, armR: { reach: [-0.55, 1.4] }, hold: { R: { kind: lt > 1.6 ? 'photo' : 'envelope', rot: 0 } }, eyes: 'narrow' } }] });
add({ name: 'photo target', dur: 4, set: 'mood', so: { c: ['#120608', '#4a1a1a'], lines: 0.8 }, sfx: [[0.2, 'hit']],
  over: (g, cam, lt) => photoCard(g, W.w / 2, W.h / 2 + 10, lerp(700, 760, lt / 4), 'target', -0.04, { bg: ['#5a5f6a', '#a0a6b0'], pose: { brows: 'cold' } }) });
add({ name: 'station', dur: 7, set: 'station', tod: 'day', music: 'pulse', sfx: [[0, 'station']],
  cam: (lt, u) => camAB(C(0, -330, 0.85), C(80, -340, 0.95), u),
  actors: (lt) => { const k = walker(-1100, 180, Math.min(lt, 4.4)); if (lt > 4.4) k.pose = { turn: 0.5, look: 0.8, eyes: 'narrow', brows: 'angry' };
    return [{ id: 'detective', x: -1500, pose: { turn: 0.2, alpha: 0 } }, { id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: 0.8, eyes: 'normal' } }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'kaito eyes station', dur: 3, set: 'mood', so: { c: ['#2a3a5a', '#9ab0c8'] }, cam: (lt, u) => camAB(face(0, 6.5, 0), face(0, 7.5, 0), u), actors: () => [{ id: 'kaito', x: 0, pose: { eyes: 'narrow', brows: 'angry' } }] });
add({ name: 'target tie', dur: 3, set: 'station', tod: 'day', sfx: [[1.2, 'bell']],
  cam: () => chest(320, 2.0), actors: (lt) => [{ id: 'target', x: 320, pose: { turn: lt > 1.6 ? -0.4 : 0, armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: lt > 1.6 ? 0 : 0.8, look: lt > 1.6 ? -0.8 : 0 } }] });
add({ name: 'train coming', dur: 4, set: 'station', tod: 'day', sfx: [[0, 'train_far']],
  cam: () => C(0, -330, 0.85), bg2: (g, cam, lt) => { SETS.train(g, cam, { x: lerp(-2600, -700, easeOut(seg(lt, 0, 4))), y: 0, p: 0.85 }); },
  actors: () => [{ id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } }, lookY: 0.8 } }, { id: 'kaito', x: -308, pose: { turn: 0.5, look: 0.8, eyes: 'narrow' } }] });
add({ name: 'train passes', dur: 3, set: 'station', tod: 'day', sfx: [[0, 'train_pass']],
  cam: () => C(0, -330, 0.85), actors: () => [{ id: 'target', x: 320, pose: { armL: { reach: [0.55, 1.35] }, armR: { reach: [-0.55, 1.35] }, hold: { R: { kind: 'paper', rot: 0, s: 1.4 } } } }, { id: 'kaito', x: -308, pose: { turn: 0.5, look: 0.8, eyes: 'narrow' } }],
  over: (g, cam, lt) => { SETS.train(g, C(0, -330, 0.85), { x: lerp(-200, 4200, lt / 2.2), y: 260, p: 1.6, blur: 1, n: 6 }); if (lt > 2.2) { g.fillStyle = `rgba(0,0,0,${seg(lt, 2.2, 2.6)})`; g.fillRect(0, 0, W.w, W.h); } } });
add({ name: 'black', dur: 1.6, set: 'black' });
add({ name: 'empty platform', dur: 5.5, set: 'station', tod: 'day', music: 'sad_low', sfx: [[0, 'wind']], fadeIn: 0.6,
  cam: (lt, u) => camAB(C(320, -200, 1.5), C(320, -180, 1.65), u),
  actors: (lt) => [{ fn: (g, cam) => { const x = 320 + Math.sin(lt * 1.5) * 40, [sx, sy] = scr(cam, x, -20); g.save(); g.translate(sx, sy); g.rotate(Math.sin(lt * 2) * 0.2); g.scale(cam.z * 90, cam.z * 40); prop(g, 'paper'); g.restore(); } }] });
add({ name: 'washing hands', dur: 8, set: 'room', tod: 'night', sfx: [[0, 'rain_in'], [0.5, 'tap']],
  cam: (lt, u) => camAB(C(-300, -420, 1.25), C(-300, -440, 1.4), u),
  actors: (lt) => [{ id: 'kaito', x: -100, pose: { view: 'side', dir: -1, lean: 0.15, armR: { a: 1.2 + Math.sin(lt * 9) * 0.06, b: 0.5 }, armL: { a: 1.1 + Math.sin(lt * 9 + 1) * 0.06, b: 0.6 }, eyes: 'narrow', brows: 'sad', tilt: 0.15 } }] });
add({ name: 'mirror', dur: 4.5, set: 'mood', so: { c: ['#1a1a24', '#5a6a7a'] },
  cam: () => face(0, 4.2), actors: (lt) => [{ id: 'kaito', x: 0, pose: { eyes: 'narrow', brows: 'sad', gloom: lt > 1.5 } }],
  over: (g) => { g.strokeStyle = '#2a2228'; g.lineWidth = 60; g.strokeRect(330, 40, 1260, 1000); g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(360, 70); g.lineTo(700, 70); g.lineTo(360, 500); g.closePath(); g.fill(); } });
add({ name: 'daichi bursts in', dur: Math.max(7, 1.4 + L('d3') + 1.8), set: 'room', tod: 'night', lines: [['d3', 1.4]], sfx: [[0.3, 'door_open']],
  cam: () => C(150, -420, 1.05),
  actors: (lt) => { const d = walker(1000, -330, Math.min(lt, 1.6)); if (lt > 1.6) d.pose = { turn: -0.5, look: -0.6, smile: 0.8, talk: 'd3', armL: { reach: [0.5, 1.3] }, armR: { reach: [-0.5, 1.3] }, hold: { L: { kind: 'bowl', rot: 0 }, R: { kind: 'bowl', rot: 0 } } };
    else d.pose = { ...d.pose, armR: { a: 1.2, b: 0.3 }, hold: { R: { kind: 'bowl', rot: 0 } }, mouth: 0.4, smile: 0.8 };
    return [{ id: 'kaito', x: -260, pose: lt < 1.0 ? { view: 'side', dir: -1, lean: 0.15, armR: { a: 1.2, b: 0.5 } } : { turn: 0.5, look: 0.8, eyes: 'normal', brows: 'sad' } }, { id: 'daichi', x: d.x, pose: d.pose }]; } });
add({ name: 'eating in room', dur: 8, set: 'room', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, music: 'theme_soft', sfx: [[1.0, 'slurp'], [2.4, 'slurp'], [3.1, 'slurp'], [5.5, 'slurp']],
  cam: (lt, u) => camAB(C(0, -300, 1.35), C(0, -310, 1.45), u),
  actors: (lt) => [{ id: 'kaito', x: -260, pose: { ...kneel, armR: { reach: [-0.6, 1.0] }, armL: { reach: [0.7, 0.8] }, hold: { R: { kind: 'bowl', rot: 0 } }, turn: 0.4, look: 0.7, smile: lt > 4 ? 0.4 : 0, eyes: lt > 5.5 ? 'happy' : 'normal', brows: lt > 4 ? 'calm' : 'sad' } },
    { id: 'daichi', x: 260, pose: { ...kneel, armL: { reach: [0.6, 0.9] }, armR: { reach: [-0.7, 0.8] }, hold: { L: { kind: 'bowl', rot: 0 } }, eyes: 'closed', mouth: (lt % 1.6) < 0.9 ? 0.4 : 0.1, smile: 0.6, turn: -0.2 } }] });
add({ name: 'second cup', dur: 5, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 2 }, music: 'tension', sfx: [[0.6, 'pour']],
  cam: (lt, u) => camAB(C(-100, -330, 1.6), C(-100, -340, 1.75), u),
  actors: (lt) => [{ id: 'boss', x: -420, pose: { view: 'side', dir: 1, ...kneel, armR: { a: 1.5, b: 0.3 }, eyes: 'narrow' } }] });
add({ name: 'second envelope', dur: 5, set: 'tabletop', sfx: [[1.0, 'slide']],
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.8, 2.8)); const x = lerp(300, W.w / 2 + 180, u); g.save(); g.translate(x, W.h / 2 + 60); g.rotate(-0.08); g.scale(330, 330); prop(g, 'envelope2'); g.restore(); bigHand(g, x - 300, W.h / 2 + 90, 220, 1.5, '#ecd0bb', '#8d93a0'); } });
add({ name: 'kaito opens 2', dur: 5, set: 'office', tod: 'night', fg: ['table'], fgOpts: { cups: 0, pot: false }, sfx: [[2.4, 'paper']],
  cam: (lt, u) => camAB(chest(200, 2.0, false, KNEEL), chest(200, 2.4, false, KNEEL), easeIn(u)),
  actors: (lt) => [{ id: 'kaito', x: 200, pose: { ...kneel, turn: -0.2, lookY: 0.6, armL: { reach: [0.55, 1.4] }, armR: { reach: [-0.55, 1.4] }, hold: { R: { kind: lt > 2.6 ? 'photo' : 'envelope2', rot: 0 } }, eyes: 'narrow', sweat: lt > 3 } }] });
add({ name: 'photo daichi', dur: 3.6, set: 'mood', so: { c: ['#120608', '#6a1a1a'], lines: 1.2 }, sfx: [[0.05, 'impact']],
  over: (g, cam, lt) => { photoCard(g, W.w / 2, W.h / 2 + 10, lerp(700, 800, lt / 3.6), 'daichi', -0.04, { bg: ['#9fd0ee', '#ffe6b0'], pose: { eyes: 'happy', smile: 1, mouth: 0.5 }, mark: true }); if (lt < 0.25) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W.w, W.h); g.globalCompositeOperation = 'source-over'; } } });
add({ name: 'kaito shock', dur: 3.6, set: 'mood', so: { c: ['#05050a', '#2a1a3a'], lines: 1 }, music: 'cliff', fx: { focus: 1 },
  cam: (lt, u) => camAB(face(0, 4.5, 0), face(0, 8, 0), easeOut(u)), actors: () => [{ id: 'kaito', x: 0, pose: { eyes: 'wide', brows: 'shock', gloom: 1, mouth: 0.15, sweat: 1 } }] });

// ================================================================ ACT 3: following
add({ name: 'boss b2', dur: Math.max(5, 1.0 + L('b2') + 2.0), set: 'office', tod: 'night', lines: [['b2', 1.0]], music: 'tension_low',
  cam: (lt, u) => camAB(face(-60, 3.3, KNEEL), face(-60, 3.8, KNEEL), u), actors: (lt) => [{ id: 'boss', x: -60, pose: { ...kneel, turn: 0.35, look: 0.6, talk: 'b2', smile: lt > 1 + L('b2') ? 0.4 : 0.1, eyes: lt > 1 + L('b2') ? 'narrow' : 'normal' } }] });
add({ name: 'kaito on roof edge', dur: 6, set: 'street', tod: 'day', music: 'sneak', sfx: [[0, 'street']],
  cam: (lt, u) => camAB(C(-600, -900, 1.25), C(-560, -900, 1.3), u),
  actors: () => [{ id: 'kaito', x: -600, y: -560, pose: { crouch: 1.6, turn: 0.4, lookY: 0.8, look: 0.5, eyes: 'narrow' } }],
  over: (g, cam) => { const [sx, sy] = scr(cam, 0, -560); g.fillStyle = '#3d4b63'; g.fillRect(0, sy - 10, W.w, W.h - sy + 10); g.fillStyle = '#1a2030'; g.fillRect(0, sy - 16, W.w, 14); } });
add({ name: 'following', dur: 9.5, set: 'street', tod: 'day', sfx: [[0, 'street'], [4.2, 'shock_small']],
  cam: (lt) => C(-300 + 120 * lt, -340, 0.85),
  actors: (lt) => { const d = walker(-100, 120, lt, 0, { hold: { R: { kind: 'dango', rot: 3.1 } }, smile: 0.7 }); const turned = lt > 4.0 && lt < 5.6;
    if (turned) d.pose = { turn: -0.6, look: -0.9, hold: { R: { kind: 'dango', rot: 3.1 } }, armR: { a: 0.5, b: 1.2 }, brows: 'worried' };
    const kx = lt < 4 ? -700 + 120 * lt : lt < 5.6 ? -220 : -220 + 120 * (lt - 5.6);
    return [{ id: 'kaito', x: kx, pose: turned ? { crouch: 3.2, turn: 0.5, eyes: 'wide', sweat: 1 } : walker(0, 120, lt).pose }, { fn: (g, cam) => barrel(g, cam, -170) }, { id: 'daichi', x: d.x, pose: d.pose }]; } });
add({ name: 'thin post', dur: 7.5, set: 'street', tod: 'day', sfx: [[1.0, 'freeze'], [3.8, 'shrug']],
  cam: () => C(250, -360, 1.0),
  actors: (lt) => [{ id: 'kaito', x: 0, pose: { turn: 0.0, eyes: 'wide', brows: 'shock', sweat: 1, armL: { a: 0.05, b: 0 }, armR: { a: 0.05, b: 0 }, legL: { a: 0.02 }, legR: { a: 0.02 } } }, { fn: (g, cam) => post(g, cam, 0) },
    { id: 'daichi', x: 700, pose: lt < 1 ? { view: 'side', dir: 1, hold: { R: { kind: 'dango', rot: 3.1 } } } : lt < 3.6 ? { turn: -0.6, look: -0.9, eyes: 'narrow', brows: 'worried', hold: { R: { kind: 'dango', rot: 3.1 } }, armR: { a: 0.5, b: 1.2 } } : { armL: { a: 1.6, b: -0.9 }, armR: { a: 1.6, b: -0.9 }, eyes: 'closed', smile: 0.3, tilt: 0.12 } }],
  over: (g, cam, lt) => { if (lt > 1 && lt < 3.6) { const [sx, sy] = scr(cam, 60, -10.2 * S); sweatBig(g, sx, sy, 1.2); } } });
add({ name: 'feeding the cat', dur: 7.5, set: 'street', tod: 'day', sfx: [[2.0, 'meow_happy']],
  cam: (lt, u) => camAB(C(250, -300, 1.4), C(250, -300, 1.5), u),
  actors: (lt) => [{ cat: { x: 450, y: 0, s: 45, dir: -1, pose: 'sit', blink: lt > 2 && (lt % 1.2) < 0.15 } },
    { id: 'daichi', x: 160, pose: { crouch: 2.6, turn: 0.4, look: 0.7, lookY: 0.6, armR: { reach: [1.3, 1.9] }, hold: { R: { kind: 'dango', rot: 2.4 } }, eyes: lt > 2 ? 'happy' : 'normal', smile: 0.9 } },
    { id: 'kaito', x: -330, pose: { turn: 0.6, look: 0.8, eyes: 'normal', brows: lt > 3 ? 'sad' : 'calm' } }, { fn: (g, cam) => crate(g, cam, -330, 360, 300) }] });
add({ name: 'kaito softens', dur: 3.5, set: 'mood', so: { c: ['#3a5a7a', '#f0e0c0'], bokeh: 0.8 }, cam: () => face(0, 3.8), actors: (lt) => [{ id: 'kaito', x: 0, pose: { brows: 'sad', smile: lt > 1.2 ? 0.25 : 0, turn: 0.2, look: 0.4 } }] });
add({ name: 'to the harbour', dur: 6.5, set: 'street', tod: 'dusk', sfx: [[0, 'steps']],
  cam: (lt) => C(-200 + 140 * lt, -340, 0.9),
  actors: (lt) => { const d = walker(100, 140, lt), k = walker(-600, 140, lt, 0, { eyes: 'narrow' }); return [{ id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: k.x, pose: k.pose }]; } });
add({ name: 'harbour meeting', dur: 8, set: 'harbour', tod: 'dusk', music: 'tension_low', sfx: [[0, 'lake']],
  cam: (lt, u) => camAB(C(150, -380, 0.9), C(200, -400, 1.0), u),
  actors: (lt) => { const d = walker(-300, 140, Math.min(lt, 3)); if (lt > 3) d.pose = { turn: 0.5, look: 0.7 };
    return [{ id: 'detective', x: 520, pose: { turn: -0.4, look: -0.6 } }, { id: 'daichi', x: d.x, pose: d.pose }, { id: 'kaito', x: -900, pose: { turn: 0.6, look: 0.9, eyes: 'narrow' } }, { fn: (g, cam) => crate(g, cam, -900, 360, 330) }]; } });
add({ name: 'handover', dur: 6.5, set: 'harbour', tod: 'dusk', sfx: [[1.4, 'paper'], [3.6, 'glint']],
  cam: () => chest(330, 1.7),
  actors: (lt) => [{ id: 'daichi', x: 120, pose: { turn: 0.45, look: 0.7, armR: lt > 0.8 && lt < 2.2 ? { reach: [2.2, 0.9] } : { a: 0.1 }, hold: lt < 1.8 ? { R: { kind: 'thick', rot: 0 } } : {} } },
    { id: 'detective', x: 540, pose: { turn: -0.4, look: -0.6, armL: lt > 1.6 ? { reach: [-0.9, 1.1] } : {}, hold: lt > 1.8 ? { L: { kind: 'thick', rot: 0 } } : {}, tilt: lt > 2.6 && lt < 3.2 ? 0.1 : 0 } }],
  over: (g, cam, lt) => { if (lt > 3.4) { const [sx, sy] = scr(cam, 650, -6.4 * S); const k = seg(lt, 3.4, 4.4); g.save(); g.translate(sx, sy); g.fillStyle = '#f2c230'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 14 : 34; g.lineTo(Math.cos(a) * r * cam.z * 0.6, Math.sin(a) * r * cam.z * 0.6); } g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = `rgba(255,255,255,${1 - k})`; g.beginPath(); g.arc(0, 0, 80 * k + 10, 0, TAU); g.fill(); g.restore(); } } });
add({ name: 'kaito hardens', dur: 4, set: 'mood', so: { c: ['#1a0a1a', '#7a3a4a'], lines: 0.5 }, sfx: [[0.6, 'fist']],
  cam: (lt, u) => camAB(face(0, 3.6), face(0, 4.6), u), actors: () => [{ id: 'kaito', x: 0, pose: { brows: 'angry', eyes: 'narrow', vein: 1 } }] });
add({ name: 'guards watching', dur: 5.5, set: 'harbour', tod: 'dusk', music: 'cliff',
  cam: (lt, u) => camAB(C(-400, -700, 1.1), C(-400, -760, 1.25), u),
  actors: () => [{ id: 'guard', x: -620, y: -560, pose: { turn: 0.3, look: 0.5, lookY: 0.6 } }, { id: 'guard', x: -250, y: -560, pose: { turn: 0.3, look: 0.5, lookY: 0.6 } }],
  over: (g, cam) => { const [, sy] = scr(cam, 0, -560); g.fillStyle = '#26233f'; g.fillRect(0, sy, W.w, W.h - sy); g.fillStyle = '#14122a'; g.fillRect(0, sy, W.w, 14); } });
add({ name: 'bridge night', dur: 8, set: 'river', tod: 'night', music: 'sad', sfx: [[0, 'river_night']], fadeIn: 0.8,
  cam: (lt, u) => camAB(C(-200, -360, 1.1), C(-200, -420, 1.4), ease(u)),
  actors: (lt) => [{ id: 'kaito', x: -200, pose: { turn: 0.2, armL: lt > 1.5 ? { reach: [0.9, 0.6] } : {}, showPalm: 'L', lookY: lt > 1.5 ? 0.5 : 0, look: lt > 1.5 ? -0.3 : 0, brows: 'sad', eyes: lt > 5 ? 'closed' : 'normal' } }] });
add({ name: 'flashback', dur: 4, set: 'mood', so: { c: ['#5a3a2a', '#e8c890'], bokeh: 1 }, fx: { sepia: 1 }, sfx: [[0, 'chime']],
  over: (g, cam, lt) => { bigHand(g, W.w / 2 - 120, W.h / 2 + 80, 190, 0.9, '#f4d9c6', '#3a5a8c', true, 1); bigHand(g, W.w / 2 + 120, W.h / 2 + 80, 190, -0.9, '#f6dcc6', '#ef7c22', true, -1); } });
add({ name: 'boss and koi', dur: 6, set: 'office', tod: 'night', sfx: [[0, 'room_tone']],
  cam: (lt, u) => camAB(C(0, -460, 1.1), C(0, -470, 1.2), u),
  actors: (lt) => [{ id: 'boss', x: 0, pose: { view: 'side', dir: -1, armR: { a: 0.9, b: 1.0 }, hold: { R: { kind: 'fan', rot: 0 } } } }] });
add({ name: 'climbing to the roof', dur: 6, set: 'roof', tod: 'night', fx: { rain: 1 }, sfx: [[0, 'rain'], [2.0, 'steps_roof'], [4.6, 'thunder']],
  cam: (lt, u) => camAB(C(0, -200, 1.1), C(0, -420, 1.3), ease(u)),
  actors: (lt) => [{ id: 'kaito', x: 0, y: lerp(700, 0, easeOut(seg(lt, 0.4, 3.4))), pose: { eyes: 'narrow', brows: 'angry', armR: { a: 0.25, b: 0.2 }, hold: { R: { kind: 'blade', rot: 2.6 } } } }],
  over: (g, cam, lt) => lightning(g, lt, 4.6) });

// ================================================================ ACT 4: the rooftop
add({ name: 'roof again', dur: Math.max(6, 2.6 + L('d1') + 1.4), ...roofBase, music: 'open', lines: [['d1', 2.6]],
  cam: (lt, u) => camAB(C(0, -380, 1.05), C(0, -400, 1.15), u),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: { view: 'side', dir: 1, armR: { a: 0.25, b: 0.2 }, hold: { R: { kind: 'blade', rot: 2.6 } }, eyes: 'narrow', brows: 'angry' } },
    { id: 'daichi', x: 330, pose: lt < 1.8 ? { view: 'side', dir: 1, scarfWave: Math.sin(lt * 4) } : { turn: -0.55, look: -0.8, smile: 0.5, talk: 'd1', scarfWave: Math.sin(lt * 4) } }] });
add({ name: 'kaito k1', dur: Math.max(6, 0.8 + L('k1') + 1.6), ...roofBase, lines: [['k1', 0.8]],
  cam: (lt, u) => camAB(chest(-330, 1.9), chest(-330, 2.2), u),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: { turn: 0.4, look: 0.7, talk: 'k1', brows: 'angry', eyes: 'narrow', armR: lt > 0.8 + L('k1') * 0.6 ? { a: 1.5, b: 0.05 } : { a: 0.3, b: 0.3 }, hold: { R: { kind: 'blade', rot: lt > 0.8 + L('k1') * 0.6 ? 0 : 2.6 } } } }] });
add({ name: 'daichi palm', dur: 5, ...roofBase, sfx: [[1.2, 'chime']],
  cam: (lt, u) => camAB(chest(330, 1.9), chest(330, 2.1), u),
  actors: (lt) => [{ id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, armR: lt > 1 ? { reach: [1.0, -0.4] } : {}, showPalm: 'R', smile: 0.2, brows: 'sad', scarfWave: Math.sin(lt * 4) } }] });
add({ name: 'daichi offers', dur: 5, ...roofBase, sfx: [[1.4, 'paper']],
  cam: () => C(0, -400, 1.35),
  actors: (lt) => [{ id: 'kaito', x: -330, pose: { turn: 0.4, look: 0.7, armR: { a: 1.5, b: 0.05 }, hold: { R: { kind: 'blade', rot: 0 } }, eyes: 'narrow', brows: 'angry' } },
    { id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, armR: lt > 0.8 ? { reach: [-2.6, 0.6] } : {}, hold: { R: { kind: 'thick', rot: 0 } }, brows: 'sad', smile: 0.2 } }] });
add({ name: 'tickets', dur: 5.5, set: 'mood', so: { c: ['#0a0e22', '#2a3a6a'] }, fx: { rain: 0.5 },
  over: (g, cam, lt) => { const u = easeOut(seg(lt, 0.4, 2)); g.save(); g.translate(W.w / 2 - 150, W.h / 2 + 60); g.rotate(-0.1); g.scale(360, 360); prop(g, 'thick'); g.restore();
    g.save(); g.translate(W.w / 2 + 40 + 200 * u, W.h / 2 - 40 - 140 * u); g.scale(330, 330); prop(g, 'tickets'); g.restore();
    g.save(); g.translate(W.w / 2 - 300 - 100 * u, W.h / 2 - 140 * u); g.rotate(-0.2); g.fillStyle = '#f4f0e4'; g.fillRect(-180, -230, 360, 460); g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(-180, -230, 360, 460);
    for (let k = 0; k < 9; k++) { g.fillStyle = '#8a8478'; g.fillRect(-140, -180 + k * 40, k % 3 === 2 ? 180 : 280, 10); } g.beginPath(); g.arc(100, 170, 40, 0, TAU); g.fillStyle = '#a8161c'; g.fill(); g.restore(); } });
add({ name: 'daichi d4', dur: Math.max(5.5, 0.6 + L('d4') + 1.2), ...roofBase, lines: [['d4', 0.6]],
  cam: (lt, u) => camAB(face(330, 2.8, 0), face(330, 3.1, 0), u),
  actors: () => [{ id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, talk: 'd4', brows: 'sad', smile: 0.2, scarfWave: 0.5 } }] });
add({ name: 'daichi d5', dur: Math.max(5, 0.5 + L('d5') + 1.6), ...roofBase, lines: [['d5', 0.5]],
  cam: (lt, u) => camAB(face(330, 3.4, 0), face(330, 3.9, 0), u),
  actors: (lt) => [{ id: 'daichi', x: 330, pose: { turn: -0.4, look: -0.7, talk: 'd5', brows: 'sad', smile: 0.8, tears: 1, eyes: lt > 0.5 + L('d5') ? 'happy' : 'normal' } }] });
add({ name: 'blade falls', dur: 4, set: 'tiles', fx: { rain: 0.8 }, music: 'stop', sfx: [[1.6, 'clatter']],
  over: (g, cam, lt) => { const u = seg(lt, 0.6, 1.6); const y = lerp(-200, W.h / 2 + 120, easeIn(u)); const r = lerp(2.4, 1.9, u) + (lt > 1.6 ? Math.sin((lt - 1.6) * 30) * 0.1 * Math.max(0, 1 - (lt - 1.6) * 2) : 0);
    g.save(); g.translate(W.w / 2, lt > 1.6 ? W.h / 2 + 120 - Math.abs(Math.sin((lt - 1.6) * 12)) * 30 * Math.max(0, 1 - (lt - 1.6) * 2) : y); g.rotate(r); g.scale(240, 240); prop(g, 'blade'); g.restore(); } });
add({ name: 'guards climb', dur: 5, ...roofBase, sfx: [[1.0, 'thunder'], [1.4, 'steps_roof']],
  cam: () => C(0, -380, 0.8),
  actors: (lt) => [{ id: 'guard', x: -1100, y: lerp(700, 0, easeOut(seg(lt, 0.4, 2.4))), pose: {} }, { id: 'guard', x: 1100, y: lerp(700, 0, easeOut(seg(lt, 0.6, 2.6))), pose: {} },
    { id: 'kaito', x: -330, pose: { turn: lt > 2.6 ? -0.6 : 0.4, look: lt > 2.6 ? -0.8 : 0.7, eyes: lt > 2.6 ? 'wide' : 'normal', brows: 'worried' } }, { id: 'daichi', x: 330, pose: { turn: lt > 2.6 ? 0.6 : -0.4, look: lt > 2.6 ? 0.8 : -0.7, eyes: lt > 2.6 ? 'wide' : 'normal', brows: 'worried' } }],
  over: (g, cam, lt) => lightning(g, lt, 1.0) });
add({ name: 'kaito run', dur: Math.max(4, 0.8 + L('k2') + 2.2), ...roofBase, lines: [['k2', 0.8]], music: 'action_build',
  cam: () => C(0, -420, 1.3),
  actors: (lt) => [{ id: 'kaito', x: -230, pose: { turn: 0.5, look: 0.8, talk: 'k2', brows: 'angry', armR: lt > 1.5 ? { reach: [2.9, 0.9] } : {} } }, { id: 'daichi', x: 230 + (lt > 1.6 ? 60 * easeOut(seg(lt, 1.6, 2.2)) : 0), pose: { turn: -0.5, look: -0.8, brows: 'worried', eyes: 'wide' } }] });
add({ name: 'boss arrives', dur: Math.max(7, 3.6 + L('b3') + 1.2), ...roofBase, lines: [['b3', 3.6]], sfx: [[1.2, 'clap'], [1.9, 'clap'], [2.6, 'clap']],
  cam: (lt, u) => camAB(C(800, -420, 1.0), C(800, -440, 1.1), u),
  actors: (lt) => { const b = walker(1500, -180, Math.min(lt, 3)); const clap = lt > 1 && lt < 3.2 && (lt % 0.7) < 0.12;
    return [{ id: 'guard', x: 1150, pose: { armR: { reach: [0.45, -0.7] }, hold: { R: { kind: 'umbrella', rot: 0, s: 2 } } } }, { id: 'boss', x: b.x, pose: lt < 3 ? { ...b.pose, armL: { a: 1.4, b: clap ? 1.5 : 1.0 }, armR: { a: 1.4, b: clap ? 1.5 : 1.0 } } : { turn: -0.4, look: -0.7, talk: 'b3', smile: 0.3 } }, { id: 'guard', x: 400, pose: { turn: -0.3 } }]; } });
add({ name: 'boss b4', dur: Math.max(5, 0.6 + L('b4') + 1.4), ...roofBase, lines: [['b4', 0.6]],
  cam: (lt, u) => camAB(face(0, 3.4, 0), face(0, 3.8, 0), u), actors: () => [{ id: 'boss', x: 0, pose: { turn: -0.35, look: -0.6, talk: 'b4', smile: 0.3, brows: 'cold' } }] });
add({ name: 'together', dur: Math.max(6, 2.6 + L('k3') + 1.6), ...roofBase, lines: [['k3', 2.6]], music: 'action', sfx: [[1.4, 'clasp_big']], fx: { focus: 0.6 },
  cam: (lt, u) => camAB(C(0, -460, 1.4), C(0, -480, 1.6), easeOut(u)),
  actors: (lt) => { const up = easeOut(seg(lt, 0.6, 1.4)); return [{ id: 'kaito', x: -150, pose: { turn: 0.3, armR: up < 0.05 ? {} : { reach: [lerp(0.4, 1.6, up), lerp(2.6, -2.0, up)] }, brows: 'angry', talk: 'k3', smile: 0.2 } },
    { id: 'daichi', x: 150, pose: { turn: -0.3, armL: up < 0.05 ? {} : { reach: [lerp(-0.4, -1.6, up), lerp(2.6, -2.0, up)] }, brows: 'angry', smile: 0.5, scarfWave: Math.sin(lt * 6) * 1.5 } }]; } });
add({ name: 'scuffle', dur: 9, ...roofBase, sfx: [[0.6, 'run_roof'], [2.0, 'slip'], [2.4, 'thud'], [3.0, 'slide'], [4.4, 'whoosh'], [5.2, 'splash_barrel'], [6.4, 'slide'], [7.4, 'splash_barrel']],
  cam: () => C(0, -400, 0.85),
  actors: (lt) => {
    const g1x = lt < 2.4 ? lerp(-1100, -380, seg(lt, 0.4, 2.4)) : lerp(-380, -1500, easeIn(seg(lt, 2.6, 5.0))), g1y = lt < 2.6 ? 0 : lerp(0, 900, easeIn(seg(lt, 3.6, 5.0)));
    const g2x = lt < 4.4 ? lerp(1100, 0, seg(lt, 0.6, 4.4)) : lerp(0, -1300, easeIn(seg(lt, 4.4, 7.2))), g2y = lt < 5.6 ? 0 : lerp(0, 900, easeIn(seg(lt, 6.2, 7.4)));
    const slip = lt > 2.0 && lt < 3.6;
    return [{ id: 'guard', x: g1x, y: g1y, pose: lt < 2.4 ? { view: 'side', dir: 1, ...walkPose(lt * 3, 1) } : { view: 'side', dir: -1, lean: -0.5, armL: { a: 2.6, b: 0.2 }, armR: { a: 2.4, b: 0.2 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } },
      { id: 'guard', x: g2x, y: g2y, pose: lt < 4.4 ? { view: 'side', dir: -1, ...walkPose(lt * 3, 1) } : { view: 'side', dir: -1, lean: 0.6, armL: { a: 2.0, b: 0.2 }, armR: { a: 2.0, b: 0.2 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } },
      { id: 'daichi', x: -160, y: slip ? 0 : 0, pose: slip ? { view: 'side', dir: -1, lean: -1.0, crouch: 1.5, legL: { a: 1.6, b: 0 }, legR: { a: 1.2, b: 0.3 }, armL: { a: 2.4, b: 0 }, armR: { a: 2.0, b: 0 }, eyes: 'wide', brows: 'shock', mouth: 0.6 } : lt < 2 ? { turn: -0.4, brows: 'angry' } : { turn: -0.2, eyes: 'happy', smile: 0.8, sweat: 1 } },
      { id: 'kaito', x: 200, pose: lt > 4.2 && lt < 5.2 ? { crouch: 3.0, turn: 0.5, look: 0.8, brows: 'angry' } : { turn: lt > 5.5 ? -0.5 : 0.5, brows: 'angry', eyes: lt > 7.6 ? 'happy' : 'normal', smile: lt > 7.6 ? 0.6 : 0 } }];
  } });
add({ name: 'lanterns below', dur: 6.5, set: 'street', tod: 'night', sfx: [[0.4, 'whistles'], [1.2, 'crowd']], music: 'turn',
  cam: (lt, u) => camAB(C(0, -900, 0.75), C(0, -800, 0.85), ease(u)),
  actors: (lt) => { const out = []; for (let i = 0; i < 14; i++) { const k = seg(lt, i * 0.2, i * 0.2 + 1.5), x = -1300 + i * 190; out.push({ fn: (g, cam) => { const [sx, sy] = scr(cam, x, -60); g.globalAlpha = k; g.fillStyle = 'rgba(255,200,90,0.35)'; g.beginPath(); g.arc(sx, sy - 120 * cam.z, 70 * cam.z, 0, TAU); g.fill(); g.globalAlpha = 1; } }); }
    out.push({ id: 'detective', x: 0, pose: { turn: 0, lookY: -0.8, armR: { a: 2.6, b: 0.2 } } }); for (let i = 0; i < 6; i++) out.push({ id: 'detective', x: -900 + i * 360 + (i >= 3 ? 360 : 0), pose: { turn: 0, lookY: -0.6, alpha: seg(lt, 0.5 + i * 0.25, 1.3 + i * 0.25) } }); return out; } });
add({ name: 'boss shock', dur: 3.2, set: 'mood', so: { c: ['#0a0a1a', '#3a2a4a'], lines: 1 }, sfx: [[1.6, 'umbrella_drop']],
  cam: (lt, u) => camAB(face(0, 3.5, 0), face(0, 5.5, 0), easeOut(u)), actors: () => [{ id: 'boss', x: 0, pose: { eyes: 'wide', brows: 'shock', mouth: 0.4, gloom: 1, sweat: 1 } }] });
add({ name: 'arrest', dur: 6.5, set: 'street', tod: 'night', fx: { rain: 0.3 }, sfx: [[0, 'steps']],
  cam: (lt) => C(-100 + 80 * lt, -360, 1.0),
  actors: (lt) => { const d = walker(-300, 120, lt), b = walker(-60, 120, lt, 0, { armL: { a: -0.4, b: 0.4 }, armR: { a: -0.4, b: 0.4 }, brows: 'angry', eyes: 'narrow' });
    if (lt > 3.4 && lt < 5) b.pose = { ...b.pose, view: 'front', turn: -0.6, lookY: -0.8, look: -0.6 };
    return [{ id: 'detective', x: d.x, pose: d.pose }, { id: 'boss', x: b.x, pose: b.pose }, { id: 'detective', x: b.x + 260, pose: walker(0, 120, lt).pose }]; } });
add({ name: 'looking down', dur: 5, set: 'roof', tod: 'night', music: 'theme_soft', fx: { rain: 0.15 },
  cam: (lt, u) => camAB(C(0, -480, 1.4), C(0, -500, 1.5), u),
  actors: (lt) => [{ id: 'kaito', x: -150, pose: { turn: 0.2, lookY: 0.6, smile: 0.4, brows: 'calm' } }, { id: 'daichi', x: 150, pose: { turn: -0.3, lookY: 0.6, eyes: lt > 2 ? 'happy' : 'normal', smile: 0.8, armR: lt > 2.4 ? { reach: [-2.3, -0.2] } : {} } }] });
add({ name: 'dawn train', dur: 7.5, set: 'station', tod: 'dawn', music: 'finale', sfx: [[0, 'train_leave']],
  cam: (lt, u) => camAB(C(0, -330, 0.8), C(-200, -330, 0.85), u),
  bg2: (g, cam, lt) => { SETS.train(g, cam, { x: lerp(700, 3400, easeIn(seg(lt, 1, 7.5))), y: 0, p: 0.85, tod: 'dawn' }); } });
add({ name: 'inside the train', dur: 8.5, set: 'traincar', tod: 'dawn', fg: ['traintable'], sfx: [[0, 'train_in'], [2, 'snore'], [4.5, 'snore']],
  cam: (lt, u) => camAB(C(0, -560, 1.45), C(0, -570, 1.55), u),
  actors: (lt) => [{ id: 'kaito', x: -240, y: 0, pose: { sit: true, turn: 0.5, look: 0.9, lookY: -0.3, smile: lt > 3 ? 0.5 : 0.2, brows: 'calm' } }, { id: 'daichi', x: 240, y: 0, pose: { sit: true, turn: -0.3, eyes: 'closed', mouth: 0.25 + Math.sin(lt * 1.6) * 0.15, tilt: 0.2, smile: 0.3 } }],
  over: (g, cam, lt) => { const [sx, sy] = scr(cam, 330, -10.4 * S + 2.3 * 0.68 * S); const k = (Math.sin(lt * 1.6) + 1) / 2; g.beginPath(); g.arc(sx + 40, sy, 20 + 30 * k, 0, TAU); g.fillStyle = 'rgba(190,225,255,0.6)'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); } });
add({ name: 'two hands', dur: 6, set: 'tabletop', sfx: [[0.5, 'paper']],
  over: (g, cam, lt) => { g.fillStyle = 'rgba(255,210,150,0.25)'; g.fillRect(0, 0, W.w, W.h); g.save(); g.translate(W.w / 2, W.h / 2 + 40); g.scale(300, 300); prop(g, 'tickets'); g.restore();
    bigHand(g, W.w / 2 - 470, W.h / 2 + 140, 200, -1.3, '#f4d9c6', '#25262f', true, 1); bigHand(g, W.w / 2 + 470, W.h / 2 + 140, 200, 1.3, '#f6dcc6', '#3f6b46', true, -1);
    const k = seg(lt, 0, 6); const sb = g.createLinearGradient(0, 0, W.w, W.h); sb.addColorStop(0, `rgba(255,230,180,${0.35 * k})`); sb.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = sb; g.fillRect(0, 0, W.w, W.h); } });
add({ name: 'farewell valley', dur: 11, set: 'valley', tod: 'dawn', sfx: [[0, 'birds']], fadeOut: 2.2,
  cam: (lt, u) => camAB(C(300, -60, 1.0), C(-200, -120, 0.92), ease(u)),
  bg2: (g, cam, lt) => { g.save(); g.translate(W.w * 0.5 - cam.x * 0.3, W.h * 0.5); g.scale(0.16, 0.16); g.translate(-W.w / 2, -W.h / 2); SETS.train(g, { x: 0, y: 0, z: 1 }, { x: lerp(-3500, 5200, seg(lt, 0, 11)), y: 0, p: 1, tod: 'dawn', n: 4 }); g.restore(); },
  over: (g, cam, lt) => { textCenter(g, 'Would you have done it?', 980, seg(lt, 5, 6.5) * (1 - seg(lt, 9.6, 10.6)), 56); } });

// timeline
let t = 0; for (const s of sh) { s.t0 = +t.toFixed(3); t += s.dur; s.t1 = +t.toFixed(3); }
export const SHOTS = sh;
export const DURATION = +t.toFixed(3);
// absolute cue times for the sound mix
export const CUES = sh.flatMap((s) => (s.lines || []).map(([id, at]) => ({ id, t: +(s.t0 + at).toFixed(3), shot: s.name })));
export const SFX = sh.flatMap((s) => (s.sfx || []).map(([at, k]) => ({ k, t: +(s.t0 + at).toFixed(3), shot: s.name })));
export const MUSIC = sh.filter((s) => s.music).map((s) => ({ cue: s.music, t: s.t0, shot: s.name }));
export const AMB = sh.map((s) => ({ t0: s.t0, t1: s.t1, set: s.set, tod: s.tod, rain: s.fx?.rain || 0, name: s.name }));
