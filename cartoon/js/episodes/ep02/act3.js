// ACT 3 — "OVER THE ROOFTOPS". The lamb runs off over the roof with his nightcap. A chase along the ridge, a belly
// flop into the geraniums, the butterfly net (it catches Muffin)… then the lamb steps off the chimney and FLOATS.
// He hangs on, and rises into a sky full of sleeping sheep: they're clouds. The lamb yawns, the cap drops, he lets go…
import {
  drawDoddle, pose, EXPR, walk, headPos, toTorso, drawMuffin, drawSheep, sheepMouth, EX, RF, lightTint, drawSky, drawStars, drawMoon, drawCloud, drawHills,
  camera, tinted, vignette, K, S, E, clamp, lerp, autoBlink, win, hash, NIGHT, outShot, num, zzz, puff, bang, dizzy, speedLines, bulb,
  shake, stroke, blob, oval, glow, land, drawCap,
} from './common.js';
import { drawNet } from '../../props/props.js';

const RY = RF.RIDGE_Y - 8;
const ROOF = { x: 760, y: 1440, z: 1.3 };
const lambCap = (c, L, t, flop = 0.8) => { const [mx, my] = sheepMouth(L); drawCap(c, mx, my, -0.3, (L.s ?? 1) * 0.62 * 0.9, t, flop); };

// ---------------------------------------------------------------------------------------------------
// 1. OUTSIDE THE COTTAGE: the lamb pops out of the dormer and scampers up the slates. A bald head follows it out.
const c01 = {
  name: 'C01 out of the dormer', dur: 7.0,
  cues: [[0.2, 'owl', { gain: 0.45 }], [0.8, 'window', { gain: 0.7 }], [1.2, 'tile', { gain: 0.4 }], [1.6, 'tile', { gain: 0.4 }], [2.0, 'tile', { gain: 0.4 }], [2.6, 'baa_lamb', { gain: 0.5 }],
    [3.6, 'creak', { gain: 0.5 }], [4.4, 'tile', { gain: 0.4 }], [5.0, 'tile', { gain: 0.4 }], [5.6, 'tile', { gain: 0.4 }]],
  draw(ctx, t) {
    const D = EX.DORMER, open = K(t, [[0.7, 0], [0.85, 1, 'back']]);
    const lx = K(t, [[0.8, D.x], [1.1, D.x + 10], [2.4, 820, 'inOut'], [6, 860]]), ly = K(t, [[0.8, D.y + 40], [1.1, D.y - 30, 'out'], [2.4, EX.RIDGE.y + 2, 'inOut']]);
    const L = { x: lx, y: ly, s: 0.3, lamb: true, flip: 1, mode: t > 2.4 ? 'stand' : 'walk', phase: t * 4, eyes: 1, mouth: 'grin', look: t > 2.4 ? [-0.8, 0.4] : [1, -0.4], seed: 66 };
    const px = K(t, [[3.5, D.x], [4.2, D.x - 10], [6.8, 690, 'inOut']]), py = K(t, [[3.5, D.y + 120], [4.2, D.y - 10, 'out'], [6.8, EX.RIDGE.y + 4, 'inOut']]);
    const wk = walk(t * 2.4, 14, 16);
    const P = pose({ x: px, y: py, s: 0.27, turn: 0.15, cap: { on: false }, feet: t > 4.2 ? wk.feet : {}, bob: t > 4.2 ? wk.bob : 0, crouch: t < 4.2 ? 20 : 0,
      face: { ...EXPR.determined, lookY: -0.8, lookX: 0.4 }, armL: { a: 1.6, b: 0.3, hand: 'open' }, armR: { a: 2.2, b: 0.2, hand: 'open' } });
    const cam = { x: K(t, [[0, 680], [7, 720]]), y: 1650, z: 1.42 };
    outShot(ctx, EX, cam, { L: NIGHT, dormerOpen: open }, t, (c) => {
      c.save(); if (t < 1.1) { c.beginPath(); c.rect(0, 0, 1400, D.y + D.h / 2 + 18); c.clip(); }
      if (t > 0.75) { drawSheep(c, L, t); lambCap(c, L, t); }
      c.restore();
      if (t > 3.4) { c.save(); if (t < 4.2) { c.beginPath(); c.rect(0, 0, 1400, D.y + D.h / 2 + 18); c.clip(); } drawDoddle(c, P, t); c.restore(); }
    });
  },
};

// 2. SILHOUETTES against the moon: a lamb, then a little man, scampering along the ridge.
const c02 = {
  name: 'C02 silhouettes', dur: 5.5,
  cues: [[0.5, 'patter', { gain: 0.4 }], [2.3, 'patter', { gain: 0.5 }], [3.6, 'baa_lamb', { gain: 0.4 }]],
  draw(ctx, t) {
    // a giant moon right behind the ridge
    const W = ctx.canvas.width / ctx.__base.a, H = ctx.canvas.height / ctx.__base.a;
    ctx.save(); ctx.setTransform(ctx.__base);
    drawSky(ctx, 0, 0, W, H, NIGHT, 0.9); drawStars(ctx, 0, 0, W, H * 0.7, NIGHT, t, 80, 21);
    drawMoon(ctx, W * 0.5, H * 0.52, 400, 1, t);
    // the ridge (black silhouette) + chimney
    ctx.fillStyle = '#141528';
    ctx.beginPath(); ctx.moveTo(-10, H * 0.86); ctx.lineTo(W + 10, H * 0.86); ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.fill();
    ctx.fillRect(W * 0.78, H * 0.6, 120, H * 0.3); ctx.fillRect(W * 0.775, H * 0.58, 140, 30);
    // silhouettes
    const sil = (fn) => { ctx.save(); ctx.filter = 'brightness(0)'; fn(); ctx.restore(); };
    const lx = K(t, [[0, -150], [3.6, W * 0.62]]), dx = K(t, [[1.6, -200], [5.5, W * 0.6]]);
    sil(() => drawSheep(ctx, { x: lx, y: H * 0.86, s: 0.62, lamb: true, mode: 'walk', phase: t * 4.5, seed: 66, shadow: false }, t));
    if (t > 1.6) sil(() => drawDoddle(ctx, pose({ x: dx, y: H * 0.86, s: 0.42, cap: { on: false }, ...walk(t * 4.5, 34, 30), lean: 0.2, armL: { a: 1.8, b: -0.4 }, armR: { a: -0.6, b: -0.8 }, shadow: false }), t));
    ctx.restore();
    vignette(ctx, 0.45);
  },
};

// 3. THE ROOF: the lamb waits on the ridge by the chimney, wagging its tail, cap in its mouth. He tiptoes closer…
// arms out, wobbling… almost… and it hops up onto the chimney pot.
const c03 = {
  name: 'C03 tiptoe on the ridge', dur: 8.0,
  cues: [[0.4, 'tile', { gain: 0.3 }], [1.2, 'tile', { gain: 0.3 }], [2.0, 'tile', { gain: 0.3 }], [2.6, 'wobble', { gain: 0.6 }], [3.6, 'tile', { gain: 0.3 }], [4.4, 'tile', { gain: 0.3 }], [5.4, 'hop', { gain: 0.6 }],
    [5.6, 'baa_lamb', { gain: 0.5 }], [6.4, 'huff', { gain: 0.6 }]],
  draw(ctx, t) {
    const x = K(t, [[0, 120], [5.2, 830]]);
    const wob = Math.sin(t * 3.1) * 0.12 + win(t, 2.4, 3.3, 0.2) * Math.sin(t * 13) * 0.25;
    const wk = t < 5.2 ? walk(t * 1.6, 18, 14) : { feet: {}, bob: 0 };
    const P = pose({ x, y: RY, s: 0.95, turn: 0.2, lean: wob, cap: { on: false }, feet: wk.feet, bob: wk.bob,
      face: t < 5.4 ? { ...EXPR.determined, lookX: 0.7, squint: 0.4 } : { ...EXPR.annoyed, lookX: 0.6, lookY: -0.8 },
      armL: { a: 1.6 + wob, b: 0.1, hand: 'open' }, armR: { a: 1.6 - wob, b: 0.1, hand: 'open' } });
    const hop = clamp((t - 5.4) / 0.4);
    const L = { x: lerp(1060, 1045, hop), y: lerp(RY + 6, RF.CHIM.top - 120, hop) - Math.sin(hop * Math.PI) * 120, s: 0.95, lamb: true, flip: -1, mode: hop > 0 && hop < 1 ? 'jump' : 'stand', tuck: 0.8,
      eyes: 1, mouth: 'grin', look: [-0.6, 0.2], wag: 1, seed: 66, squash: land(t, 5.8), shadow: hop === 0 };
    outShot(ctx, RF, { ...ROOF, x: K(t, [[0, 640], [5.5, 800, 'inOut']]) }, { L: NIGHT }, t, (c) => { drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t); });
  },
};

// 4. He LUNGES — the lamb springs up onto the aerial — and he belly-flops onto the ridge and toboggans along it,
// face-first into the geraniums. Petals everywhere. A giggle from above.
const c04 = {
  name: 'C04 belly flop', dur: 8.0,
  cues: [[0.5, 'jump', { gain: 0.6 }], [0.6, 'hop', { gain: 0.6 }], [1.05, 'thud', { gain: 0.9 }], [1.1, 'oof', { gain: 0.7 }], [1.2, 'slide', { gain: 0.9 }], [2.2, 'crash_pot', { gain: 0.9 }], [2.4, 'feather', { gain: 0.5 }],
    [3.4, 'chuckle_sheep', { gain: 0.6 }], [4.6, 'spit', { gain: 0.6 }], [6.0, 'groan', { gain: 0.5 }]],
  draw(ctx, t) {
    const dv = clamp((t - 0.4) / 0.65);
    const sl = K(t, [[1.05, 0], [2.2, 1, 'out']]);
    let P;
    if (t < 0.4) P = pose({ x: 830, y: RY, s: 0.95, crouch: K(t, [[0, 0], [0.4, 40]]), cap: { on: false }, face: { ...EXPR.determined, mouth: 'grit', lookY: -0.8 }, armL: { a: 1.0, b: -0.5 }, armR: { a: 1.0, b: -0.5 } });
    else if (t < 1.05) P = pose({ x: lerp(830, 930, dv), y: RY - Math.sin(dv * Math.PI) * 200 - dv * 40, s: 0.95, rot: lerp(0, 1.45, dv), cap: { on: false }, face: { ...EXPR.determined, mouth: 'grit' }, armL: { a: 2.8, b: 0, hand: 'open' }, armR: { a: 2.8, b: 0, hand: 'open' } });
    else P = pose({ x: lerp(930, 1150, sl), y: RY - 75, s: 0.95, rot: 1.5, squash: land(t, 1.05, 0.2), cap: { on: false },
      face: t < 2.2 ? { ...EXPR.shock, eye: 1.3 } : { ...EXPR.sad, blink: 0.6, mouth: t > 4.5 && t < 5 ? 'puff' : 'wavy', puff: 0.7, lookY: -1 }, armL: { a: 2.9, b: 0, hand: 'open' }, armR: { a: 2.9, b: 0, hand: 'open' } });
    const hop = clamp((t - 0.55) / 0.45);
    const L = { x: lerp(1045, 1190, hop), y: lerp(RF.CHIM.top - 120, 902, hop) - Math.sin(hop * Math.PI) * 140, s: 0.95, lamb: true, flip: -1, mode: hop > 0 && hop < 1 ? 'jump' : 'stand', tuck: 0.8,
      eyes: t > 3.3 && t < 4.2 ? 0.05 : 1, mouth: 'grin', look: [-0.5, 0.8], wag: 1, seed: 66, shadow: false };
    const hp = headPos(P);
    outShot(ctx, RF, { x: 1000, y: 1350, z: 1.25 }, { L: NIGHT }, t, (c) => {
      drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t);
    }, (c) => {
      for (let i = 0; i < 9; i++) { const a = t - 2.2; if (a < 0 || a > 2.5) break; const ang = -2.6 + i * 0.35, d = 60 + 160 * E.out(clamp(a / 0.4));
        oval(c, 1290 + Math.cos(ang) * d, 1620 + Math.sin(ang) * d * 0.6 + Math.max(0, a - 0.4) * 120, 13, 10, i % 2 ? '#e8475b' : '#5ea65a', { w: 3, n: 7, rot: a * 3 + i }); }
      bang(c, 1290, 1640, t - 2.2, 1);
    });
  },
};

// 5. The butterfly net (still up here from last time). He swings — whoosh — and catches… Muffin. Deadpan.
const c05 = {
  name: 'C05 the net catches Muffin', dur: 8.0,
  cues: [[0.6, 'step', { gain: 0.3 }], [1.6, 'glint', { gain: 0.5 }], [2.4, 'swish', { gain: 0.8 }], [3.2, 'swish', { gain: 0.8 }], [3.95, 'swish', { gain: 0.9 }], [4.15, 'fwomp', { gain: 0.8 }], [4.4, 'meow', { gain: 0.6 }],
    [5.4, 'pop_eyes', { gain: 0.5 }], [6.4, 'sigh', { gain: 0.6 }]],
  draw(ctx, t) {
    const grab = t > 1.4;
    const sw = t < 2.0 ? 0 : t < 4.15 ? Math.sin((t - 2.0) * 3.0 * Math.PI / 1.3) * 1.2 : K(t, [[4.15, -0.9], [4.6, -0.5]]);
    const netTheta = -0.15 + sw;
    const P = pose({ x: 820, y: RY, s: 0.95, turn: 0.25, cap: { on: false }, lean: sw * 0.08,
      face: t < 4.2 ? { ...EXPR.determined, lookX: 0.6, lookY: -0.8 } : t < 5.4 ? { ...EXPR.happy, lookX: -0.6, lookY: -0.2 } : { ...EXPR.annoyed, lookX: -0.7, lookY: -0.1, mouth: 'flat' },
      armR: grab ? { a: 2.4, b: 0.1, hand: 'fist', hold: (c, side, fa) => {
        c.rotate(-fa + netTheta); drawNet(c, 330, -sw * 0.5, t);
        if (t > 4.15) { c.translate(0, -330 - 56); c.rotate(-netTheta); drawMuffin(c, { x: 0, y: 40, s: 0.5, mode: 'sit', eyes: 'half', look: 0.8, blink: t > 6.8 && t < 7.0 ? 1 : 0 }, t); }
      } } : { a: 0.6, b: -0.6, hand: 'open' },
      armL: { a: 0.8, b: -0.9, hand: 'open' } });
    const caught = t > 4.15;
    const L = { x: 1190, y: 902, s: 0.95, lamb: true, flip: -1, mode: 'stand', eyes: t > 4.3 && t < 5.0 ? 0.05 : 1, mouth: 'grin', look: [-0.5, 0.8], wag: 1, seed: 66, shadow: false };
    outShot(ctx, RF, { x: 860, y: 1330, z: 1.22 }, { L: NIGHT }, t, (c) => {
      if (!caught) drawMuffin(c, { x: 520, y: RY + 6, s: 0.48, mode: 'sit', eyes: 'half', look: 0.6 }, t);
      if (!grab) { c.save(); c.translate(960, RY - 10); c.rotate(-0.25); drawNet(c, 330, 0, t); c.restore(); }
      drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t);
    });
  },
};

// 6. Up the chimney he goes. He reaches for the lamb on the aerial… it steps off into thin air… and FLOATS.
// He grabs its back leg — and it carries him up off the chimney. Muffin watches him go.
const c06 = {
  name: 'C06 the lamb floats', dur: 9.0,
  cues: [[0.3, 'climb', { gain: 0.6 }], [1.0, 'climb', { gain: 0.6 }], [1.7, 'climb', { gain: 0.6 }], [2.6, 'strain', { gain: 0.5 }], [3.6, 'float', { gain: 0.8 }], [3.7, 'twinkle', { gain: 0.6 }],
    [4.4, 'pop_eyes', { gain: 0.9 }], [5.3, 'snatch', { gain: 0.6 }], [5.6, 'whistle_up', { gain: 0.7 }], [6.3, 'yelp', { gain: 0.6 }], [7.8, 'meow', { gain: 0.3 }]],
  draw(ctx, t) {
    // climb the chimney side (0-2.4), stand on the chimney cap and reach (2.4-5.2), grab (5.2), rise (5.6+)
    const climb = clamp(t / 2.4);
    const lift = Math.max(0, t - 5.5);
    const Lx = 1190 + Math.sin(t * 1.3) * 8 * (t > 3.6 ? 1 : 0) - (t > 3.6 ? K(t, [[3.6, 0], [4.6, 120, 'inOut']]) : 0);
    const Ly = (t < 3.6 ? 902 : K(t, [[3.6, 902], [4.6, 880, 'inOut']])) - lift * lift * 60 - lift * 80;
    const L = { x: Lx, y: Ly, s: 0.95, lamb: true, flip: -1, mode: t < 3.6 ? 'stand' : 'float', eyes: 1, mouth: 'grin', look: [-0.5, 0.6], wag: 1, seed: 66, shadow: false };
    // the back hoof, where he grabs
    const hoof = [L.x + 40 * 0.95 * 0.62, L.y + 4];
    let P;
    if (t < 2.4) P = pose({ x: 990 + climb * 10, y: RY - climb * (RY - RF.CHIM.top + 40), s: 0.95, flip: 1, turn: 0.6, cap: { on: false }, face: { ...EXPR.determined, mouth: 'grit', lookY: -0.8 },
      armL: { a: 2.6 + Math.sin(t * 8) * 0.3, b: 0, hand: 'fist' }, armR: { a: 2.6 - Math.sin(t * 8) * 0.3, b: 0, hand: 'fist' }, feet: { L: [-30, -Math.abs(Math.sin(t * 8)) * 40], R: [30, -Math.abs(Math.cos(t * 8)) * 40] } });
    else {
      const top = RF.CHIM.top - 30;
      const s = 0.95;
      const base = { x: t < 5.5 ? 1080 : hoof[0] - 40, y: t < 5.5 ? top : hoof[1] + 400 * s, s, cap: { on: false } };
      const B = pose(base);
      P = pose(base, {
        face: t < 4.4 ? { ...EXPR.determined, lookX: 0.5, lookY: -0.8 } : t < 5.2 ? { ...EXPR.shock, eye: 1.4, lookY: -0.9, mouth: 'o', open: 0.6 } : { ...EXPR.worry, eye: 1.3, lookY: -0.6, mouth: 'wavy', sweat: 1 },
        armR: t < 5.2 ? { to: toTorso(B, L.x - 30, L.y + 30), hand: 'open', stretch: 1.3 } : { to: toTorso(B, hoof[0], hoof[1]), hand: 'fist', stretch: 1.2 },
        armL: t < 5.2 ? { a: 0.9, b: -0.3, hand: 'open' } : { to: toTorso(B, hoof[0] + 10, hoof[1] + 20), hand: 'fist', stretch: 1.3 },
        feet: t > 5.5 ? { L: [-30, Math.sin(t * 9) * 20], R: [30, -Math.sin(t * 9) * 20] } : {}, crouch: t < 5.5 ? 0 : -10 });
    }
    const cam = { x: K(t, [[0, 1000], [5.5, 1100]]), y: K(t, [[0, 1420], [2.4, 1200, 'inOut'], [5.5, 1100], [9, 500, 'in']]), z: 1.15 };
    outShot(ctx, RF, cam, { L: NIGHT }, t, (c) => {
      drawMuffin(c, { x: 640, y: RY + 6, s: 0.48, mode: 'sit', eyes: t > 5.6 ? 'open' : 'half', look: 0.9, lookY: t > 5.6 ? -1 : -0.3 }, t);
      drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t);
    });
  },
};

// ------------------------------------- the sky -------------------------------------------------------
// A tall night sky above the town: the moon, and the whole flock drifting asleep like clouds.
const FLOCK = [[-200, 300, 1.1], [420, 120, 0.9], [980, -80, 1.2], [1600, 220, 1.0], [2100, 40, 0.85], [260, -420, 0.8], [1250, -520, 1.0], [1900, -380, 0.9], [700, -760, 1.1], [1500, -900, 0.8],
  [-100, -700, 0.9], [2200, -800, 1.0], [1100, 400, 0.75], [600, 520, 0.7]].map(([x, y, s], i) => ({ x, y, s, seed: 100 + i }));
export function skyScene(ctx, cam, t, chars, front, o = {}) {
  const L = NIGHT;
  camera(ctx, cam, () => {
    drawSky(ctx, -1500, -2600, 5200, 5200, L, 0.8);
    drawStars(ctx, -1500, -2600, 5200, 3600, L, t, 260, 33);
    drawMoon(ctx, o.moonX ?? 1500, o.moonY ?? -300, 330, 1, t);
  });
  tinted(ctx, lightTint(L), (c) => camera(c, cam, () => {
    // far below: hills and the town (the rooftop set's far layer, lower down)
    c.save(); c.translate(0, 900); RF.far(c, { L }, t); c.restore();
    drawCloud(c, 300 + t * 6, 700, 1.4, '#c4cdf2', 0.5); drawCloud(c, 1800 - t * 4, 500, 1.1, '#c4cdf2', 0.4);
  }));
  camera(ctx, cam, () => { ctx.save(); ctx.translate(0, 900); RF.farLights(ctx, { L }, t); ctx.restore(); });
  tinted(ctx, lightTint(L), (c) => camera(c, cam, () => {
    for (const f of FLOCK) {
      if (o.skip && o.skip(f)) continue;
      const bob = Math.sin(t * 0.8 + f.seed) * 14;
      drawSheep(c, { x: f.x + Math.sin(t * 0.3 + f.seed) * 20, y: f.y + bob, s: f.s, mode: 'float', eyes: 0, mouth: 'smile', seed: f.seed, shadow: false, ...(o.sheep ? o.sheep(f) : {}) }, t);
    }
    chars && chars(c);
  }));
  camera(ctx, cam, () => {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; glow(ctx, o.moonX ?? 1500, o.moonY ?? -300, 1100, 'rgba(120,150,255,0.25)', 1, 0.3); ctx.restore();
    for (const f of FLOCK) if (f.seed % 3 === 0 && !(o.skip && o.skip(f))) zzz(ctx, f.x + 120 * f.s, f.y - 220 * f.s, t + f.seed, 0.7, 0.8 * f.s);
    front && front(ctx);
  });
  vignette(ctx, 0.4);
}
function hanging(hx, hy, t, face, s = 0.95, extra = {}) {
  const base = { x: hx - 40, y: hy + 400 * s, s, cap: { on: false } };
  const B = pose(base);
  return pose(base, { face, armR: { to: toTorso(B, hx, hy), hand: 'fist', stretch: 1.2 }, armL: { to: toTorso(B, hx + 10, hy + 20), hand: 'fist', stretch: 1.3 },
    feet: { L: [-30, Math.sin(t * 3) * 14], R: [30, -Math.sin(t * 3) * 14] }, crouch: -10 }, extra);
}

// 7. THE SKY: up, up, past the chimneys, into a sky full of sheep — all fast asleep, floating like clouds.
const c07 = {
  name: 'C07 a sky full of sheep', dur: 10.0,
  cues: [[0.3, 'choir', { gain: 0.6 }], [2.0, 'twinkle', { gain: 0.5 }], [4.5, 'snore', { gain: 0.3 }], [6.5, 'snore', { gain: 0.3, pan: 0.4 }], [7.5, 'aww', { gain: 0.5 }]],
  draw(ctx, t) {
    const rise = t * 70;
    const L = { x: 900, y: 600 - rise, s: 0.95, lamb: true, flip: -1, mode: 'float', eyes: K(t, [[6, 1], [9, 0.5]]), mouth: 'grin', look: [-0.3, 0.3], wag: 1, seed: 66, shadow: false };
    const hoof = [L.x + 40 * 0.95 * 0.62, L.y + 4 + Math.sin(t * 1.6 + 66) * 6];
    const P = hanging(hoof[0], hoof[1], t, t < 3 ? { ...EXPR.worry, eye: 1.2, lookY: 0.8 } : { ...EXPR.happy, eye: 1.2, lookX: Math.sin(t * 0.7) * 0.8, lookY: -0.2, mouth: 'o', open: 0.4, blush: 0.5 });
    const cam = { x: K(t, [[0, 900], [10, 1000]]), y: K(t, [[0, 900], [10, 0]], 'lin') - 100, z: K(t, [[0, 1.0], [10, 0.72, 'inOut']]) };
    skyScene(ctx, cam, t, (c) => { drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t); });
  },
};

// 8. CLOSE: a sheep drifts by, snoring. He pokes it — his finger sinks in like a cloud. Puff! They ARE clouds.
const c08 = {
  name: 'C08 they are clouds', dur: 7.0,
  cues: [[0.5, 'snore', { gain: 0.4 }], [2.2, 'poke', { gain: 0.6 }], [2.5, 'poof', { gain: 0.6 }], [3.3, 'ding', { gain: 0.4 }], [4.0, 'twinkle', { gain: 0.5 }], [5.2, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    const L = { x: 980, y: -200, s: 0.95, lamb: true, flip: -1, mode: 'float', eyes: 1, mouth: 'grin', seed: 66, shadow: false };
    const hoof = [L.x + 40 * 0.95 * 0.62, L.y + 4 + Math.sin(t * 1.6 + 66) * 6];
    const poke = win(t, 1.8, 3.0, 0.2);
    const P0 = hanging(hoof[0], hoof[1], t, {});
    const sx = K(t, [[0, 1500], [2.2, 1260, 'out'], [7, 1200]]), sy = 260;
    const P = hanging(hoof[0], hoof[1], t, t < 1.8 ? { ...EXPR.calm, lookX: 0.8 } : t < 3.2 ? { ...EXPR.shock, eye: 1.2, lookX: 0.9, mouth: 'o', open: 0.3 } : { ...EXPR.happy, eye: 1.15, lookX: 0.5, blush: 0.6 },
      0.95, { armL: poke ? { to: toTorso(P0, sx - 80, sy - 120), hand: 'point', stretch: 1.5 } : { to: toTorso(P0, hoof[0] + 10, hoof[1] + 20), hand: 'fist', stretch: 1.3 } });
    const dent = poke * 0.12;
    const cam = { x: 1050, y: 60, z: 1.35 };
    skyScene(ctx, cam, t + 10, (c) => {
      drawSheep(c, { x: sx, y: sy, s: 1.1, flip: -1, mode: 'float', eyes: t > 2.6 && t < 3.0 ? 0.4 : 0, mouth: 'smile', seed: 140, shadow: false, squash: 1 - dent }, t);
      drawDoddle(c, P, t); drawSheep(c, L, t); lambCap(c, L, t);
    }, (c) => {
      puff(c, sx - 100, sy - 120, t - 2.5, 0.8, '#ffffff');
      zzz(c, sx + 120, sy - 260, t, 1, 0.9);
    }, { skip: (f) => Math.abs(f.x - 1200) < 400 && Math.abs(f.y - 100) < 450, moonX: 1500, moonY: -200 });
  },
};

// 9. The lamb yawns. The cap falls out of its mouth. He lets go to catch it — got it! — puts it on… looks down. Gulp.
const c09 = {
  name: 'C09 the cap drops', dur: 8.0,
  cues: [[0.6, 'baa_yawn', { gain: 0.6 }], [1.3, 'whistle_down', { gain: 0.4 }], [1.6, 'gasp', { gain: 0.6 }], [2.1, 'catch', { gain: 0.8 }], [3.0, 'rustle', { gain: 0.4 }], [3.6, 'chuckle', { gain: 0.5 }],
    [4.9, 'gulp', { gain: 0.9 }], [5.6, 'whistle_down', { gain: 0.9 }]],
  draw(ctx, t) {
    const L = { x: 980, y: -200 + K(t, [[2.0, 0], [5.6, -40]]), s: 0.95, lamb: true, flip: -1, mode: 'float', eyes: t > 0.5 && t < 1.4 ? 0.05 : t > 2.5 ? 0.4 : 1, mouth: t > 0.5 && t < 1.4 ? 'baa' : 'smile', seed: 66, shadow: false };
    const hoof = [L.x + 40 * 0.95 * 0.62, L.y + 4];
    const capDrop = t > 1.2;
    const letGo = t > 1.7;
    const fall = Math.max(0, t - 5.6);
    // the cap falls (1.2 – 2.1), he catches it at 2.1, puts it on by 3.0
    const capY = K(t, [[1.2, hoof[1] - 40], [2.1, hoof[1] + 300, 'in']]);
    const hx = hoof[0] - 40, hy = hoof[1] + 380 + (letGo ? K(t, [[1.7, 0], [2.1, 60, 'in'], [2.3, 40, 'out']]) : 0) + fall * fall * 900;
    const capOn = t > 3.0;
    const B = pose({ x: hx, y: hy, s: 0.95 });
    const P = pose({ x: hx, y: hy, s: 0.95, cap: { on: capOn, swing: capOn ? Math.sin(t * 6) * 0.2 : 0 }, crouch: -10,
      face: !letGo ? { ...EXPR.shock, lookY: 0.9, eye: 1.3 } : t < 3.0 ? { ...EXPR.determined, lookY: 0.4 } : t < 4.6 ? { ...EXPR.happy, blink: 1 } : { ...EXPR.shock, eye: 1.45, pupil: 0.45, lookY: 1, mouth: 'o', open: 0.5, sweat: 1 },
      armR: !letGo ? { to: toTorso(B, hoof[0], hoof[1] - (hy - hoof[1] - 380)), hand: 'fist', stretch: 1.2 } : t < 3.0 ? { to: toTorso(B, hx + 40, Math.min(capY, hy - 300) ), hand: 'open', stretch: 1.3 } : t < 4.6 ? { to: [40, -420], hand: 'fist', stretch: 1.4 } : { a: 2.5, b: 0.3, hand: 'open' },
      armL: !letGo ? { a: 2.9, b: 0, hand: 'fist' } : t < 3.0 ? { to: toTorso(B, hx - 20, Math.min(capY, hy - 300)), hand: 'open', stretch: 1.3 } : t < 4.6 ? { to: [-40, -420], hand: 'fist', stretch: 1.4 } : { a: 2.5, b: 0.3, hand: 'open' },
      feet: { L: [-30, 0], R: [30, 0] } });
    const cam = { x: 1000, y: 0, z: 1.3 };
    skyScene(ctx, cam, t + 17, (c) => {
      drawDoddle(c, P, t); drawSheep(c, L, t);
      if (!capDrop) lambCap(c, L, t);
      else if (t < 2.1) drawCap(c, hoof[0] - 20, capY, Math.sin(t * 8) * 0.4, 0.95 * 0.62 * 0.9, t);
    }, (c) => speedLines(c, hx, hy - 300, Math.PI / 2, clamp(fall * 3), 160), { skip: (f) => Math.abs(f.x - 1000) < 450 && Math.abs(f.y) < 500 });
  },
};

// 10. DOWN he comes — BOING off one sleeping sheep, BOING off another, each one waking up cross — BOING —
// and the last one flings him sideways across the sky.
const BOUNCES = [[0.5, 700, 650], [1.35, 1150, 1150], [2.2, 650, 1650], [3.05, 1100, 2150]];
const c10 = {
  name: 'C10 boing boing boing', dur: 7.5,
  cues: [...BOUNCES.map(([tb], i) => [tb, 'boing', { gain: 0.9, pan: i % 2 ? 0.3 : -0.3 }]), ...BOUNCES.map(([tb], i) => [tb + 0.25, i % 2 ? 'baa_low' : 'baa', { gain: 0.45 }]),
    [3.1, 'whistle_up', { gain: 0.7 }], [3.3, 'yell', { gain: 0.8 }], [5.0, 'wind_soft', { gain: 0.5 }]],
  draw(ctx, t) {
    // Doddle's path: falls to each sheep top, bounces to the next; after the last, flung right and up
    const keys = [[0, 900, 150], ...BOUNCES.map(([tb, x, y]) => [tb, x, y - 120])];
    let x, y, rot = 0;
    if (t < BOUNCES[3][0]) {
      let i = 1; while (i < keys.length - 1 && t > keys[i][0]) i++;
      const [t0, x0, y0] = keys[i - 1], [t1, x1, y1] = keys[i], u = (t - t0) / (t1 - t0);
      x = lerp(x0, x1, u); y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * (i === 1 ? 0 : 260); rot = Math.sin(t * 5) * 0.4;
    } else { const u = t - BOUNCES[3][0]; x = 1100 + u * 1400; y = 2030 - u * 700 + u * u * 100; rot = u * 6; }
    const P = pose({ x, y: y + 200, s: 0.95, rot, cap: { on: true, swing: Math.sin(t * 9) * 0.5 }, face: { ...EXPR.shock, eye: 1.35, mouth: 'o', open: 0.6 },
      armL: { a: 2.6 + Math.sin(t * 17) * 0.3, b: 0.3, hand: 'open' }, armR: { a: 2.6 - Math.sin(t * 17) * 0.3, b: 0.3, hand: 'open' }, feet: { L: [-50, -20], R: [50, -40] } });
    const cam = { x: K(t, [[0, 900], [3.1, 950], [4.5, 1700, 'in']]), y: K(t, [[0, 300], [3.1, 1850, 'inOut'], [5, 1500]]), z: 1.0 };
    const bounced = (i) => t > BOUNCES[i][0];
    skyScene(ctx, cam, t + 30, (c) => {
      BOUNCES.forEach(([tb, bx, by], i) => {
        const sq = land(t, tb, 0.4);
        drawSheep(c, { x: bx, y: by + 120, s: 1.1, flip: i % 2 ? -1 : 1, mode: 'float', eyes: bounced(i) ? 0.55 : 0, brow: bounced(i) ? 0.9 : 0, mouth: bounced(i) ? 'flat' : 'smile', squash: sq, seed: 200 + i, shadow: false }, t);
      });
      drawDoddle(c, P, t);
    }, (c) => BOUNCES.forEach(([tb, bx, by]) => bang(c, bx, by - 40, t - tb, 0.8)), { skip: (f) => true, moonX: 1600, moonY: -200 });
  },
};

// 11. OUTSIDE THE COTTAGE: a tiny figure arcs across the moonlit sky… straight in through the dormer window. CRASH.
const c11 = {
  name: 'C11 back through the window', dur: 6.0,
  cues: [[0.2, 'whistle_down', { gain: 0.8 }], [2.55, 'crash', { gain: 1.0 }], [2.6, 'boing', { gain: 0.6 }], [3.4, 'tinkle', { gain: 0.5 }], [4.2, 'owl', { gain: 0.5 }]],
  draw(ctx, t) {
    const D = EX.DORMER;
    const u = clamp(t / 2.55);
    const x = lerp(-100, D.x, u), y = lerp(500, D.y, u) - Math.sin(u * Math.PI) * 300;
    const P = pose({ x, y: y + 60, s: 0.27, rot: u * 8, cap: { on: true }, face: { ...EXPR.shock }, armL: { a: 2.6, b: 0 }, armR: { a: 2.6, b: 0 } });
    const rattle = t > 2.55 ? Math.sin((t - 2.55) * 40) * 0.25 * Math.exp(-(t - 2.55) * 3) : 0;
    const cam = { x: 700, y: 1500, z: 1.38 };
    const sh = shake(t, 8 * win(t, 2.55, 2.85, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    outShot(ctx, EX, cam, { L: NIGHT, dormerOpen: 1 + rattle }, t, (c) => {
      if (u < 1) drawDoddle(c, P, t);
      if (t > 2.55) {
        // a slipper flies back out of the window and bonks onto the roof
        const v = clamp((t - 2.7) / 0.9);
        if (v > 0 && v < 1) { c.save(); c.translate(lerp(D.x, D.x + 160, v), D.y - 20 - Math.sin(v * Math.PI) * 140 + v * 80); c.rotate(v * 9); oval(c, 0, 0, 16, 9, '#8a63d2', { w: 3.5, n: 8 }); c.restore(); }
        if (v >= 1) { c.save(); c.translate(D.x + 160, D.y + 60); c.rotate(0.4); oval(c, 0, 0, 16, 9, '#8a63d2', { w: 3.5, n: 8 }); c.restore(); }
      }
    }, (c) => { puff(c, D.x, D.y, t - 2.55, 0.5, '#f4f0e6'); bang(c, D.x, D.y - 20, t - 2.55, 0.5); });
  },
};

export const ACT3 = [c01, c02, c03, c04, c05, c06, c07, c08, c09, c10, c11];
