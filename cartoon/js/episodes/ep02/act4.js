// ACT 4 — "BACK TO BED". He crashes home with his cap at last… but the flock has moved into his bed. Shoved onto the
// floor, he tries counting again. The twist: the sheep can't sleep either — and they count HIM. Sunrise sends the flock
// back to the sky; he finally gets his bed… for about four seconds.
import {
  drawDoddle, pose, EXPR, headPos, toTorso, drawMuffin, drawSheep, BR, EX, K, E, clamp, lerp, win, hash,
  NIGHT, breathe, bedroomShot, outShot, bedDoddle, drawBed, num, zzz, puff, bang, bubble, dream, SILL, shake, oval, iris, drawCloud, drawCap,
} from './common.js';
import { W, H } from '../../core/film.js';

const CU = { x: 1000, y: 1300, z: 2.0 }, MED = { x: 1000, y: 1330, z: 1.35 };
const FLOORY = 1830; // y of his feet when he lies on the rug (pose rotated 1.5: head to the right)
const ticks = (t0, t1, g = 0.4, step = 0.5) => { const c = []; for (let t = t0, i = 0; t < t1; t += step, i++) c.push([t, i % 2 ? 'tock' : 'tick', { gain: g }]); return c; };
const DAWN = (k) => ({ night: 1 - k, dark: 0, dawn: k, day: 0.22 * (1 - k) });

// A sheep tucked up in bed: only the head shows over the quilt. (hx, hy) = head centre; rise 0..1 pops it up from under.
function bedSheep(c, hx, hy, o, t) {
  const s = o.s ?? 0.98, flip = o.flip || 1, up = -170;
  const y = hy + (164 - up) * s + (1 - (o.rise ?? 1)) * 190;
  c.save(); c.beginPath(); c.rect(hx - 200, -2000, 400, hy + 62 * s + 2000); c.clip();
  drawSheep(c, { mode: 'stand', shadow: false, ...o, x: hx - 96 * s * flip, y, s, flip, head: { y: up, tilt: o.tilt || 0 } }, t);
  c.restore();
}
// the four lodgers: head x, flip, seed
const LODGERS = [[700, 1, 11], [835, 1, 12], [1170, -1, 13], [1300, -1, 14]];
const AFTER = [760, 915, 1075, 1235]; // spread out across the bed once he's gone
const HY = 1372;
const snoreM = (t, i) => (Math.sin(t * 2.2 + i * 1.3) > 0 ? 'o' : 'flat');

// Mr. Doddle lying on his back on the rug (head to the right). Returns the pose and his chest point.
function floorDoddle(o = {}) {
  const P = pose({ x: 1720, y: FLOORY, s: 1, rot: 1.5, shadow: false, cap: { on: true },
    armL: { a: 0.3, b: -0.2, hand: 'open' }, armR: { a: 0.3, b: -0.2, hand: 'open' } }, o);
  return P;
}
const chest = (P) => [P.x + 215 * P.s, P.y - 105 * P.s];

// ---------------------------------------------------------------------------------------------------
// 1. MED: CRASH — he tumbles in through the window and lands in bed. Boing, boing. The cap drifts down… onto his head.
const d01 = {
  name: 'D01 crash landing', dur: 8.0,
  cues: [[0.0, 'crash', { gain: 0.8 }], [0.1, 'whistle_down', { gain: 0.5 }], [0.75, 'spring', { gain: 0.9 }], [0.8, 'boing', { gain: 0.8 }], [1.35, 'boing', { gain: 0.6 }], [1.8, 'boing', { gain: 0.4 }],
    [2.4, 'float', { gain: 0.5 }], [4.55, 'pop', { gain: 0.6 }], [5.2, 'pat_head', { gain: 0.6 }], [5.9, 'sigh', { gain: 0.8 }], [6.8, 'chuckle', { gain: 0.5 }]],
  draw(ctx, t) {
    const u = clamp(t / 0.75);
    const bounce = t < 0.75 ? 0 : Math.abs(Math.sin((t - 0.75) * Math.PI / 0.5)) * 140 * Math.exp(-(t - 0.75) * 2.4) * (t < 2.3 ? 1 : 0);
    const capOn = t > 4.55;
    let P;
    if (t < 0.75) {
      P = pose({ x: lerp(380, 1000, u), y: lerp(1100, 1652, E.in(u)) - Math.sin(u * Math.PI) * 120, s: 1, rot: (1 - u) * -6.2, cap: { on: false },
        face: { ...EXPR.shock, eye: 1.3 }, armL: { a: 2.6, b: 0, hand: 'open' }, armR: { a: 2.6, b: 0, hand: 'open' } });
    } else {
      P = bedDoddle({ y: 1652 - bounce, chest: breathe(t, 0.15), cap: { on: capOn, swing: capOn ? K(t, [[4.55, 0.6], [5.4, 0, 'elastic']]) : 0 },
        face: t < 2.4 ? { ...EXPR.shock, eye: 1.2, mouth: 'o', open: 0.4 } : t < 4.55 ? { ...EXPR.calm, lookX: 0.15, lookY: K(t, [[2.4, -1], [4.5, -0.6]]), eye: 1.1, mouth: 'o', open: 0.15 }
          : t < 5.9 ? { ...EXPR.happy, lookY: -0.6 } : { ...EXPR.sleep, mouth: 'smile', sleepLids: false, blink: K(t, [[5.9, 0], [6.4, 0.75]]) },
        armR: t > 4.9 && t < 5.7 ? { to: [70, -330], hand: 'open', ha: -0.5 + Math.sin(t * 16) * 0.2 } : { to: [58, -78], hand: 'mitt' } });
    }
    const hp = headPos(P);
    const cx = K(t, [[2.3, 760], [3.0, 1080], [3.6, 930], [4.2, 1040], [4.55, hp.x]]), cy = K(t, [[0.8, 870], [2.3, 900], [4.55, hp.y - 80, 'in']]);
    const cam = { ...MED, x: 940 }; const sh = shake(t, 16 * win(t, 0.72, 1.0, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    bedroomShot(ctx, cam, { L: NIGHT, winOpen: 1, curtainWave: win(t, 0, 1.6, 0.3) }, t, (c) => {
      if (t < 0.75) drawDoddle(c, P, t); else drawBed(c, P, t, 'noarms');
      drawMuffin(c, { x: 1010, y: 1745 - (t > 0.75 && t < 1.3 ? Math.sin((t - 0.75) / 0.55 * Math.PI) * 120 : 0), s: 0.6, mode: t > 0.75 && t < 1.6 ? 'sit' : 'curl', eyes: t > 0.75 && t < 2.2 ? 'open' : 'sleep' }, t);
    }, (c) => {
      if (t >= 0.75) drawBed(c, P, t, 'arms');
      if (!capOn && t > 0.8) drawCap(c, cx, cy, Math.sin(t * 3) * 0.5, 1, t, 0.6);
      if (t < 1.4) puff(c, 560, 1120, t, 1.0, '#f4f0e6');
    });
  },
};

// 2. CU: bliss. Tick… tock… His eyes close. Then the quilt beside him RUSTLES. One eye opens.
const d02 = {
  name: 'D02 something in the bed', dur: 6.0,
  cues: [...ticks(0.2, 5.8, 0.4), [2.9, 'rustle', { gain: 0.7 }], [3.25, 'pop_eyes', { gain: 0.6 }], [4.3, 'rustle', { gain: 0.6 }], [4.7, 'baa_soft', { gain: 0.6 }]],
  draw(ctx, t) {
    const rise = K(t, [[3.9, 0], [4.6, 1, 'out']]);
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { turn: t > 4.4 ? 0.3 : 0 },
      face: t < 3.2 ? { ...EXPR.sleep } : { ...EXPR.annoyed, blinkL: 1, eye: 1.15, lookX: t > 4.4 ? 0.9 : 0.4, lookY: -0.2, mouth: 'flat' } });
    const cam = { ...CU, x: 1060, z: K(t, [[0, 2.0], [6, 2.1]]) };
    bedroomShot(ctx, cam, { L: NIGHT, winOpen: 1, lumpX: t > 2.9 && t < 3.5 ? Math.sin(t * 30) * 8 : 0,
      top: (c) => t < 2.9 && zzz(c, 1060, 1150, t, 0.8, 0.8) }, t, (c) => {
      drawBed(c, P, t, 'noarms');
      bedSheep(c, 1185, HY - 20, { flip: -1, rise, eyes: 1, look: [-0.8, 0], mouth: 'smile', seed: 13 }, t);
    }, (c) => drawBed(c, P, t, 'arms'), 0.5);
  },
};

// 3. MED: he looks right — a sheep. He looks left — another one pops up. And another. They smile. He doesn't.
const d03 = {
  name: 'D03 lodgers', dur: 8.0,
  cues: [[0.6, 'pop', { gain: 0.7 }], [0.7, 'baa_soft', { gain: 0.5 }], [1.9, 'pop', { gain: 0.7 }], [2.0, 'baa', { gain: 0.5 }], [3.2, 'pop', { gain: 0.8 }], [3.3, 'baa_lamb', { gain: 0.5 }],
    [4.3, 'blink', { gain: 0.6 }], [5.1, 'blink', { gain: 0.6 }], [6.2, 'baa_yawn', { gain: 0.6 }], [7.1, 'sigh', { gain: 0.7 }]],
  draw(ctx, t) {
    const look = K(t, [[0, 0.9], [0.4, -0.9, 'inOut'], [1.7, -0.9], [2.0, 0.9, 'inOut'], [3.0, 0.9], [3.3, 0, 'inOut']]);
    const P = bedDoddle({ chest: breathe(t, 0.15), head: { turn: look * 0.3 },
      face: t < 4.0 ? { ...EXPR.annoyed, lookX: look, lookY: -0.1, eye: 1.1 } : { ...EXPR.annoyed, lookX: 0, lookY: 0, blink: win(t, 4.3, 4.45, 0.02) + win(t, 5.1, 5.25, 0.02), mouth: t > 7.0 ? 'frown' : 'flat', tash: win(t, 7.1, 7.6, 0.1) } });
    const rises = [0.4, 1.7, -1, 3.0];
    bedroomShot(ctx, { ...MED, z: 1.5 }, { L: NIGHT, winOpen: 1 }, t, (c) => {
      drawBed(c, P, t, 'noarms');
      LODGERS.forEach(([hx, flip, seed], i) => {
        const r0 = rises[i];
        const rise = r0 < 0 ? 1 : K(t, [[r0, 0], [r0 + 0.3, 1, 'back']]);
        const yawn = i === 0 && t > 6.2 && t < 7.0;
        bedSheep(c, hx, HY, { flip, seed, rise, eyes: yawn ? 0.1 : 1, look: [hx < 1000 ? 0.9 : -0.9, 0], mouth: yawn ? 'baa' : 'smile', blink: (t * 0.7 + i * 0.37) % 1 < 0.04 ? 1 : 0, tilt: yawn ? -0.25 : 0 }, t);
      });
    }, (c) => drawBed(c, P, t, 'arms'));
  },
};

// 4. WIDE: lights out. The whole flock snores in chorus. He is squeezed thin in the middle, eyes wide open.
const d04 = {
  name: 'D04 snoring chorus', dur: 10.0,
  cues: [[0.3, 'snore', { gain: 0.6 }], [1.6, 'baa_low', { gain: 0.4 }], [2.3, 'snore', { gain: 0.6 }], [3.2, 'snore', { gain: 0.7 }], [4.3, 'snore', { gain: 0.7 }], [5.2, 'baa_low', { gain: 0.4 }],
    [5.6, 'squeeze', { gain: 0.6 }], [6.4, 'snore', { gain: 0.8 }], [7.5, 'snore', { gain: 0.8 }], [8.4, 'whistle_up', { gain: 0.4 }], [8.8, 'snore', { gain: 0.9 }]],
  draw(ctx, t) {
    const sq = K(t, [[5.4, 1.0], [5.8, 1.13, 'back']]);
    const P = bedDoddle({ squash: sq, chest: breathe(t, 0.1), face: { ...EXPR.annoyed, eye: 1.2, lookX: Math.sin(t * 1.1) * 0.7, lookY: -0.3, mouth: 'flat', blink: 0 },
      armL: { to: [-30, -78], hand: 'mitt' }, armR: { to: [30, -78], hand: 'mitt' } });
    const squeeze = K(t, [[5.4, 0], [5.8, 1, 'back']]);
    bedroomShot(ctx, { x: 1000, y: K(t, [[0, 1330], [10, 1300]]), z: K(t, [[0, 1.12], [10, 1.2]]) }, { L: NIGHT, winOpen: 1,
      top: (c) => { LODGERS.forEach(([hx], i) => zzz(c, hx + 20, HY - 120, t + i * 0.7, 0.9, 0.7)); } }, t, (c) => {
      drawBed(c, P, t, 'noarms');
      LODGERS.forEach(([hx, flip, seed], i) => {
        const dx = (hx < 1000 ? 1 : -1) * squeeze * 30;
        bedSheep(c, hx + dx, HY + Math.sin(t * 2.2 + i * 1.3) * 4, { flip, seed, eyes: 0, mouth: snoreM(t, i), tilt: Math.sin(t * 2.2 + i * 1.3) * 0.06 }, t);
      });
    }, (c) => { drawBed(c, P, t, 'arms'); drawMuffin(c, { x: 1010, y: 1745, s: 0.6, mode: 'curl' }, t); });
  },
};

// 5. MED-WIDE: one sheep rolls over in its sleep. SHOVE. The whole row slides along and he's pushed off the edge — THUMP.
const d05 = {
  name: 'D05 shoved out of bed', dur: 8.0,
  cues: [[0.5, 'snore', { gain: 0.6 }], [1.4, 'rustle', { gain: 0.8 }], [1.5, 'baa_low', { gain: 0.5 }], [1.9, 'scrape', { gain: 0.7 }], [2.6, 'rustle', { gain: 0.7 }], [2.9, 'scrape', { gain: 0.6 }],
    [3.4, 'whistle_down', { gain: 0.4 }], [3.85, 'thump', { gain: 1.0 }], [3.9, 'oof', { gain: 0.8 }], [5.0, 'snore', { gain: 0.6 }], [6.4, 'groan', { gain: 0.6 }]],
  draw(ctx, t) {
    const push = K(t, [[1.4, 0], [1.9, 1, 'back'], [2.6, 1], [3.0, 2, 'back']]);
    const fall = clamp((t - 3.1) / 0.75);
    let P, inBed = t < 3.1;
    if (inBed) P = bedDoddle({ x: 1000 + push * 150, rot: push * 0.12, face: { ...EXPR.shock, lookX: -0.8, eye: 1.2 }, armL: { to: [-58, -78], hand: 'open' }, armR: { to: [100, -20], hand: 'open' } });
    else P = pose({ x: lerp(1330, 1720, fall), y: lerp(1500, FLOORY, E.in(fall)) - Math.sin(fall * Math.PI) * 120, s: 1, rot: lerp(0.5, 1.5, fall), shadow: false,
      squash: fall >= 1 ? 1 - 0.2 * Math.sin(clamp((t - 3.85) / 0.25) * Math.PI) : 1,
      face: fall < 1 ? { ...EXPR.shock, eye: 1.3 } : { ...EXPR.grumpy, lookX: -0.6, lookY: -0.7, blink: win(t, 4.6, 4.75, 0.02) },
      armL: fall < 1 ? { a: 2.6, b: 0, hand: 'open' } : { a: 0.3, b: -0.2, hand: 'open' }, armR: fall < 1 ? { a: 2.6, b: 0, hand: 'open' } : { a: 0.3, b: -0.2, hand: 'open' } });
    const roll = K(t, [[1.3, 0], [1.6, 1, 'back'], [2.6, 1], [2.9, 2, 'back']]);
    const cam = { x: 1260, y: 1500, z: 1.02 }; const sh = shake(t, 12 * win(t, 3.85, 4.1, 0.04)); cam.sx = sh[0]; cam.sy = sh[1];
    bedroomShot(ctx, cam, { L: NIGHT, winOpen: 1, lumpX: inBed ? push * 120 : 0 }, t, (c) => {
      if (inBed) drawBed(c, P, t, 'noarms');
      LODGERS.forEach(([hx, flip, seed], i) => {
        const x = lerp(hx, AFTER[i], clamp(push / 2));
        bedSheep(c, x, HY, { flip: i === 0 ? (roll > 0.5 ? -1 : 1) : flip, seed, eyes: 0, mouth: snoreM(t, i) }, t);
      });
    }, (c) => {
      if (inBed) drawBed(c, P, t, 'arms'); else drawDoddle(c, P, t);
      drawMuffin(c, { x: 1010, y: 1745, s: 0.6, mode: 'curl' }, t);
      if (t > 3.85) puff(c, 1900, 1860, t - 3.85, 0.9, '#e8d9b8');
    });
  },
};

// 6. On the rug: Muffin pads over, climbs onto his chest, makes herself a loaf and purrs. He sighs.
const d06 = {
  name: 'D06 Muffin on his chest', dur: 7.0,
  cues: [[0.6, 'patter', { gain: 0.4 }], [2.2, 'hop', { gain: 0.6 }], [2.35, 'oof', { gain: 0.5 }], [3.0, 'purr', { gain: 0.7 }], [4.9, 'sigh', { gain: 0.8 }]],
  draw(ctx, t) {
    const P = floorDoddle({ chest: breathe(t, 0.2), face: { ...EXPR.grumpy, lookX: t < 2.2 ? -0.8 : -0.3, lookY: t < 2.2 ? 0.2 : 0.6, blink: t > 4.9 && t < 5.6 ? 0.6 : 0, mouth: t > 4.9 ? 'wavy' : 'frown', puff: t > 2.3 && t < 2.6 ? 0.6 : 0 } });
    const [chx, chy] = chest(P);
    const walkU = clamp(t / 2.0), hopU = clamp((t - 2.0) / 0.35);
    const M = t < 2.0 ? { x: lerp(1180, chx - 120, walkU), y: 1905, mode: 'walk', phase: t * 3 } : t < 2.35 ? { x: lerp(chx - 120, chx, hopU), y: lerp(1905, chy, hopU) - Math.sin(hopU * Math.PI) * 80, mode: 'sit' } : { x: chx, y: chy + breathe(t, 3), mode: 'loaf', eyes: 'half', look: 0.6 };
    bedroomShot(ctx, { x: 1820, y: 1720, z: 1.45 }, { L: NIGHT, winOpen: 1 }, t, null, (c) => {
      drawDoddle(c, P, t);
      drawMuffin(c, { s: 0.55, ...M }, t);
    });
  },
};

// 7. He counts something else: cats. 1… 2… the third cat sits down ON the fence and just stares. So does Muffin.
const d07 = {
  name: 'D07 counting cats', dur: 10.0,
  cues: [[0.6, 'inhale', { gain: 0.5 }], [1.2, 'pop', { gain: 0.6 }], [2.4, 'jump', { gain: 0.4 }], [3.0, 'ding', { gain: 0.5 }], [3.8, 'jump', { gain: 0.4 }], [4.4, 'ding', { gain: 0.5 }],
    [5.9, 'hop', { gain: 0.5 }], [6.3, 'meow', { gain: 0.5 }], [7.6, 'purr', { gain: 0.4 }], [8.4, 'groan', { gain: 0.7 }], [9.1, 'pop', { gain: 0.6 }]],
  draw(ctx, t) {
    const P = floorDoddle({ chest: breathe(t, 0.2), face: t < 5.8 ? { ...EXPR.calm, lookX: 0.3, lookY: -0.9, eye: 1.05 } : t < 8.3 ? { ...EXPR.annoyed, lookX: 0.3, lookY: -0.9 } : { ...EXPR.grumpy, blink: 0.6, mouth: 'wavy', tash: win(t, 8.4, 9, 0.1) } });
    const [chx, chy] = chest(P), hp = headPos(P);
    const a = K(t, [[1.0, 0], [1.4, 1, 'back'], [9.0, 1], [9.2, 0, 'in']]);
    const bx = 1700, by = 1300, bw = 640, bh = 420;
    bedroomShot(ctx, { x: 1800, y: 1560, z: 1.2 }, { L: NIGHT, winOpen: 1, top: (c) => {
      bubble(c, bx, by, bw, bh, a, hp.x - 40, hp.y - 60, (cc) => {
        dream(cc, bw, bh, t, [[1.8, 'cat', 1], [3.2, 'cat', 2]]);
        // the third cat: walks up, hops onto the fence top… and sits there. Staring.
        const k = bh / 560; cc.save(); cc.scale(k, k);
        const u = clamp((t - 4.6) / 1.2), w = bw / k;
        if (t > 4.6) {
          const onFence = t > 5.9;
          const x = onFence ? 0 : lerp(-w * 0.55, -70, u), y = onFence ? 18 - Math.max(0, 0.25 - (t - 5.9)) * 300 : 112;
          drawMuffin(cc, { x, y, s: 0.62, mode: onFence ? 'sit' : 'walk', phase: t * 3, eyes: 'half', look: onFence ? 0 : 0.5, blink: t > 7.4 && t < 7.55 ? 1 : 0 }, t);
        }
        cc.restore();
      }, t);
    } }, t, null, (c) => {
      drawDoddle(c, P, t);
      drawMuffin(c, { x: chx, y: chy + breathe(t, 3), s: 0.55, mode: 'loaf', eyes: t > 6 ? 'open' : 'half', look: t > 6.3 ? 0 : 0.6 }, t);
    });
  },
};

// 8. THE TWIST. Up on the bed, one sheep is still awake. It can't sleep either. It shuts its eyes and imagines…
// little Mr. Doddles in pyjamas, jumping a fence. 1… 2… 3… 4… zzz. They count HIM.
const d08 = {
  name: 'D08 the sheep count him', dur: 10.0,
  cues: [[0.4, 'snore', { gain: 0.5 }], [1.0, 'pop_eyes', { gain: 0.6 }], [1.8, 'sigh', { gain: 0.4 }], [2.6, 'pop', { gain: 0.6 }], [3.4, 'jump', { gain: 0.4 }], [4.0, 'ding', { gain: 0.5 }],
    [4.6, 'jump', { gain: 0.4 }], [5.2, 'ding', { gain: 0.5 }], [5.8, 'jump', { gain: 0.4 }], [6.4, 'ding', { gain: 0.5 }], [7.0, 'jump', { gain: 0.4 }], [7.6, 'ding', { gain: 0.5 }],
    [8.0, 'baa_yawn', { gain: 0.5 }], [8.7, 'snore', { gain: 0.7 }], [9.3, 'pop', { gain: 0.5 }]],
  draw(ctx, t) {
    const awake = K(t, [[0.9, 0], [1.1, 1.25, 'back'], [2.2, 1.0], [2.5, 0.5], [4.2, 0.4], [5.4, 0.28], [6.6, 0.16], [7.8, 0]]);
    const a = K(t, [[2.4, 0], [2.8, 1, 'back'], [8.9, 1], [9.2, 0, 'in']]);
    const [hx, flip, seed] = LODGERS[3];
    bedroomShot(ctx, { x: 1180, y: 1180, z: 1.55 }, { L: NIGHT, winOpen: 1, top: (c) => {
      bubble(c, 1130, 920, 600, 380, a, AFTER[3] - 30, HY - 110, (cc) => dream(cc, 600, 380, t, [[3.0, 'doddle', 1], [4.2, 'doddle', 2], [5.4, 'doddle', 3], [6.6, 'doddle', 4]], { sky0: '#ffd9f0', sky1: '#fff3d6' }), t);
      if (t > 8.6) zzz(c, AFTER[3] + 30, HY - 120, t - 8.6, 0.9, 0.8);
    } }, t, (c) => {
      LODGERS.forEach(([x, f, sd], i) => {
        if (i === 3) bedSheep(c, AFTER[i], HY, { flip: f, seed: sd, eyes: awake, look: t < 2.4 ? [-0.4, -0.6] : [0, 0], brow: t < 2.4 ? -0.6 : 0, mouth: t > 8.6 ? snoreM(t, 3) : t > 7.8 ? 'smile' : 'flat', tilt: -awake * 0.05 }, t);
        else bedSheep(c, AFTER[i], HY, { flip: f, seed: sd, eyes: 0, mouth: snoreM(t, i) }, t);
      });
    }, null, 0.45);
  },
};

// 9. CU on the floor: Mr. Doddle, deadpan, straight down the lens. A blink. Another. A tiny shrug of the moustache.
const d09 = {
  name: 'D09 deadpan', dur: 6.0,
  cues: [[1.0, 'blink', { gain: 0.8 }], [2.2, 'blink', { gain: 0.8 }], [3.4, 'twitch', { gain: 0.6 }], [4.5, 'sigh', { gain: 0.6 }]],
  draw(ctx, t) {
    const P = floorDoddle({ chest: breathe(t, 0.15), head: { tilt: -0.25 }, face: { ...EXPR.annoyed, squint: 0.2, eye: 1.05, lookX: 0, lookY: 0, mouth: t > 4.5 ? 'smile' : 'flat',
      blink: win(t, 1.0, 1.15, 0.03) + win(t, 2.2, 2.35, 0.03) + (t > 4.5 ? K(t, [[4.5, 0], [5.4, 0.6]]) : 0), tash: win(t, 3.4, 3.9, 0.08) * (Math.sin(t * 30) * 0.5 + 0.5), browL: t > 3.4 ? 0.5 : -0.3 } });
    const hp = headPos(P), [chx, chy] = chest(P);
    bedroomShot(ctx, { x: hp.x - 20, y: hp.y + 10, z: K(t, [[0, 2.3], [6, 2.45]]) }, { L: NIGHT, winOpen: 1 }, t, null, (c) => {
      drawDoddle(c, P, t);
      drawMuffin(c, { x: chx, y: chy + breathe(t, 3), s: 0.55, mode: 'loaf', eyes: 'sleep' }, t);
    }, 0.5);
  },
};

// 10. WIDE, slow pull back: everybody asleep. The little lamb hops in at the window, trots over and curls up by his
// head as a pillow. Zzz from the bed, zzz from the rug.
const d10 = {
  name: 'D10 all asleep', dur: 10.0,
  cues: [[0.3, 'snore', { gain: 0.5 }], [1.6, 'hop', { gain: 0.5 }], [2.0, 'step_hoof', { gain: 0.3 }], [2.6, 'step_hoof', { gain: 0.3 }], [3.2, 'step_hoof', { gain: 0.3 }], [3.8, 'step_hoof', { gain: 0.3 }],
    [4.3, 'hop', { gain: 0.4 }], [4.8, 'baa_yawn', { gain: 0.4 }], [5.4, 'snore', { gain: 0.6 }], [7.0, 'snore', { gain: 0.5 }], [8.6, 'snore', { gain: 0.4 }]],
  draw(ctx, t) {
    const P = floorDoddle({ chest: breathe(t, 0.2), face: { ...EXPR.sleep } });
    const hp = headPos(P), [chx, chy] = chest(P);
    // the lamb: sill → floor → trot along the front → curl up at his head
    const lx = K(t, [[1.3, SILL[0]], [1.9, 620], [4.2, 1640, 'lin'], [4.6, 1790]]);
    const ly = t < 1.3 ? SILL[1] : t < 1.9 ? lerp(SILL[1], 1960, (t - 1.3) / 0.6) - Math.sin((t - 1.3) / 0.6 * Math.PI) * 160 : t < 4.2 ? 1960 : K(t, [[4.2, 1960], [4.6, FLOORY + 95]]) - Math.sin(clamp((t - 4.2) / 0.4) * Math.PI) * 70;
    const lamb = { x: lx, y: ly, s: 0.9, lamb: true, seed: 66, flip: t > 4.6 ? -1 : 1, mode: t < 1.3 ? 'stand' : t < 1.9 || (t > 4.2 && t < 4.6) ? 'jump' : t < 4.2 ? 'walk' : 'lie', phase: t * 2.8,
      eyes: t > 5.0 ? 0 : 1, mouth: t > 4.6 && t < 5.2 ? 'baa' : 'smile', tuck: 0.6 };
    const cam = { x: K(t, [[0, 1650], [10, 1420, 'inOut']]), y: K(t, [[0, 1650], [10, 1460, 'inOut']]), z: K(t, [[0, 1.5], [10, 0.85, 'inOut']]) };
    bedroomShot(ctx, cam, { L: NIGHT, winOpen: 1, top: (c) => {
      AFTER.forEach((hx, i) => zzz(c, hx + 20, HY - 120, t + i * 0.7, 0.85, 0.7));
      zzz(c, hp.x + 60, hp.y - 120, t, 1, 0.9);
    } }, t, (c) => {
      LODGERS.forEach(([hx, flip, seed], i) => bedSheep(c, AFTER[i], HY, { flip, seed, eyes: 0, mouth: snoreM(t, i) }, t));
    }, (c) => {
      drawDoddle(c, P, t);
      drawMuffin(c, { x: chx, y: chy + breathe(t, 3), s: 0.55, mode: 'loaf', eyes: 'sleep' }, t);
      drawSheep(c, lamb, t);
    });
  },
};

// 11. SUNRISE. A warm beam slides across the bed; the flock wakes, stretches, and one by one hops out through the
// window — and drifts up into the morning sky.
const LEAVE = [[3.0, 3], [3.8, 2], [4.6, 1], [5.4, 0]];
const d11 = {
  name: 'D11 sunrise, the flock leaves', dur: 10.0,
  cues: [[0.3, 'birds', { gain: 0.5 }], [1.6, 'baa_yawn', { gain: 0.5 }], [2.2, 'baa_yawn', { gain: 0.4 }], [3.0, 'hop', { gain: 0.5 }], [3.8, 'hop', { gain: 0.5 }], [4.6, 'hop', { gain: 0.5 }], [5.4, 'hop', { gain: 0.5 }],
    [3.6, 'float', { gain: 0.4 }], [5.0, 'baa', { gain: 0.4 }], [6.8, 'baa_lamb', { gain: 0.4 }], [7.5, 'hop', { gain: 0.4 }], [8.2, 'float', { gain: 0.4 }]],
  draw(ctx, t) {
    const k = K(t, [[0, 0], [2.5, 1, 'inOut']]);
    const sheepAt = (t0, i) => {
      const [hx, flip, seed] = LODGERS[i];
      const x0 = AFTER[i], u = t - t0;
      if (u < 0) return { bed: { hx: x0, flip, seed } };
      if (u < 0.9) { const v = u / 0.9; return { in: { x: lerp(x0, SILL[0], v), y: lerp(1480, SILL[1], v) - Math.sin(v * Math.PI) * 260, s: 0.82, mode: 'jump', tuck: 0.8, flip: -1, seed, eyes: 1, mouth: 'grin' } }; }
      const v = clamp((u - 0.9) / 2.4);
      return { out: { x: lerp(SILL[0], 230, v), y: lerp(SILL[1], 760, E.out(v)), s: lerp(0.82, 0.45, v), mode: 'float', flip: -1, seed, eyes: 1, mouth: 'smile', shadow: false } };
    };
    const all = LEAVE.map(([t0, i]) => sheepAt(t0, i));
    const lamb = sheepAt(7.5, 0); // the lamb last, from the rug
    const lu = t - 7.5;
    const lambP = lu < 0 ? null : lu < 0.9 ? { x: lerp(1950, SILL[0], lu / 0.9), y: lerp(1820, SILL[1], lu / 0.9) - Math.sin(lu / 0.9 * Math.PI) * 300, s: 0.9, lamb: true, mode: 'jump', flip: -1, seed: 66, eyes: 1, mouth: 'grin' } : null;
    const lambOut = lu >= 0.9 ? { x: lerp(SILL[0], 300, clamp((lu - 0.9) / 1.6)), y: lerp(SILL[1], 900, E.out(clamp((lu - 0.9) / 1.6))), s: 0.8, lamb: true, mode: 'float', flip: -1, seed: 66, eyes: 1, mouth: 'smile', shadow: false } : null;
    void lamb;
    bedroomShot(ctx, { x: 1000, y: 1330, z: 0.92 }, { L: DAWN(k), winOpen: 1, moon: false, beam: { x: K(t, [[0, 700], [3, 1000, 'out']]), y: 1350, a: k * 0.8, w: 420, h: 340, sun: 1 },
      outside: (c) => { for (const s of all) if (s.out) drawSheep(c, s.out, t); if (lambOut) drawSheep(c, lambOut, t); } }, t, (c) => {
      all.forEach((s, j) => { if (!s.bed) return; const i = LEAVE[j][1]; const wake = t > 1.2 + j * 0.3; bedSheep(c, s.bed.hx, HY, { flip: s.bed.flip, seed: s.bed.seed, eyes: wake ? 1 : 0, mouth: wake ? (t < 2.4 + j * 0.3 ? 'baa' : 'smile') : snoreM(t, i), look: [-0.6, 0] }, t); });
    }, (c) => {
      for (const s of all) if (s.in) drawSheep(c, s.in, t);
      if (lambP) drawSheep(c, lambP, t);
    }, 0.3);
  },
};

// 12. EXTERIOR, dawn: the flock floats up out of his window and turns back into little clouds. He leans out and waves.
const d12 = {
  name: 'D12 the flock becomes clouds', dur: 10.0,
  cues: [[0.2, 'birds', { gain: 0.6 }], [1.0, 'float', { gain: 0.5 }], [2.5, 'poof', { gain: 0.5 }], [3.4, 'poof', { gain: 0.5 }], [4.3, 'poof', { gain: 0.5 }], [5.2, 'poof', { gain: 0.5 }], [6.1, 'poof', { gain: 0.4 }],
    [6.6, 'baa_lamb', { gain: 0.4 }], [7.4, 'yawn', { gain: 0.7 }], [8.5, 'twinkle', { gain: 0.4 }]],
  draw(ctx, t) {
    const D = EX.DORMER;
    const wave = t > 1.5 && t < 7.0;
    const P = pose({ x: D.x - 4, y: D.y + 102, s: 0.27, shadow: false, cap: { on: true }, lean: -0.08,
      face: t < 7.2 ? { ...EXPR.happy, lookX: -0.3, lookY: -1 } : { ...EXPR.sleep, mouth: t < 8.2 ? 'yawn' : 'smile', open: 0.8, sleepLids: false },
      armR: wave ? { a: 2.6 + Math.sin(t * 9) * 0.35, b: 0.4, hand: 'open' } : { a: 0.5, b: -0.4, hand: 'mitt' }, armL: { a: 0.5, b: -0.4, hand: 'mitt' } });
    const ROUTE = [[0.2, -260, 360], [0.9, 60, 430], [1.6, -120, 560], [2.3, 190, 620], [3.0, -330, 700], [3.6, 250, 520]];
    const cam = { x: K(t, [[0, 640], [10, 620]]), y: K(t, [[0, 1560], [3, 1560], [9, 1330, 'inOut']]), z: K(t, [[0, 1.75], [9, 1.25, 'inOut']]) };
    outShot(ctx, EX, cam, { L: { night: 0, dark: 0, dawn: 1 }, sunRise: K(t, [[0, 0.4], [10, 0.8]]), dormerOpen: 1 }, t, (c) => {
      for (const [t0, dx, rise] of ROUTE) {
        const u = clamp((t - t0) / 2.6);
        if (u <= 0) continue;
        const x = D.x + dx * E.out(u), y = D.y - 20 - rise * E.out(u);
        const into = clamp((u - 0.7) / 0.3);
        if (into < 1) { c.save(); c.globalAlpha *= 1 - into; drawSheep(c, { x, y, s: lerp(0.12, 0.3, u), mode: 'float', flip: dx < 0 ? -1 : 1, seed: t0 * 10, eyes: 1, mouth: 'smile', shadow: false }, t); c.restore(); }
        if (into > 0) drawCloud(c, x, y - 15, 0.32 * (0.6 + into * 0.4), '#fff4f0', into);
      }
      c.save(); c.beginPath(); c.rect(D.x - 300, 0, 600, D.y + D.h / 2 - 12); c.clip(); drawDoddle(c, P, t); c.restore();
    }, null, 0.25);
  },
};

// 13. His bed, at last. He crawls in, sighs, asleep before his head lands. The alarm clock RINGS — he flattens it
// without waking. Silence. Then, under the quilt beside him… one more sheep pops up and winks at us. Iris out.
const d13 = {
  name: 'D13 the bed at last', dur: 10.0,
  cues: [[0.4, 'spring', { gain: 0.5 }], [0.9, 'sigh', { gain: 0.9 }], [1.8, 'snore', { gain: 0.5 }], [3.2, 'alarm', { gain: 0.9 }], [3.95, 'slap', { gain: 0.9 }], [4.0, 'bonk', { gain: 0.6 }],
    [4.6, 'snore', { gain: 0.6 }], [6.0, 'rustle', { gain: 0.6 }], [6.4, 'pop', { gain: 0.7 }], [7.0, 'glint', { gain: 0.6 }], [7.3, 'baa_laugh', { gain: 0.6 }]],
  draw(ctx, t) {
    const ring = t > 3.2 && t < 3.95 ? 1 : 0;
    const slap = K(t, [[3.5, 0], [3.9, 1, 'in'], [4.6, 1], [5.2, 0, 'inOut']]);
    let P = bedDoddle({ chest: breathe(t, 0.15), cap: { on: true }, face: t < 1.3 ? { ...EXPR.happy, blink: K(t, [[0.9, 0], [1.3, 1]]) } : { ...EXPR.sleep, mouth: ring ? 'wavy' : 'smile' } });
    const hand = toTorso(P, lerp(1120, 1400, slap), lerp(1560, 1400, slap));
    P = pose(P, { armR: slap > 0 ? { to: hand, hand: 'open', ha: -0.4 } : { to: [58, -78], hand: 'mitt' } });
    const rise = K(t, [[6.2, 0], [6.6, 1, 'back']]);
    const hp = headPos(P);
    const cam = { x: K(t, [[0, 1100], [6, 1120]]), y: 1320, z: K(t, [[0, 1.45], [8, 1.6]]) };
    bedroomShot(ctx, cam, { L: { night: 0, dark: 0, dawn: 1, day: 0 }, moon: false, winOpen: 1, clockRing: ring, beam: { x: 1000, y: 1300, a: 0.55, w: 400, h: 330, sun: 1 },
      top: (c) => { if (t > 1.6) zzz(c, hp.x + 70, hp.y - 120, t, 0.9, 0.8); if (slap > 0.95 && t < 4.6) bang(c, 1400, 1420, t - 3.9, 0.6); } }, t, (c) => {
      drawBed(c, P, t, 'noarms');
      bedSheep(c, 1220, HY - 10, { flip: -1, seed: 19, rise, eyes: 1, look: [-0.3, 0.2], blink: t > 7.0 && t < 7.35 ? 1 : 0, mouth: t > 7.3 ? 'grin' : 'smile', tilt: t > 7.0 ? -0.15 : 0 }, t);
    }, (c) => { drawBed(c, P, t, 'arms'); drawMuffin(c, { x: 1010, y: 1745, s: 0.6, mode: 'curl' }, t); }, 0.4);
    const r = K(t, [[8.2, 1400], [8.9, 170, 'out3'], [9.4, 170], [9.8, 0, 'in']]);
    if (t > 8.2) {
      const sx = (1240 - cam.x) * cam.z + W / 2, sy = (HY - 30 - cam.y) * cam.z + H / 2;
      iris(ctx, sx, sy, r);
    }
  },
};

export const ACT4 = [d01, d02, d03, d04, d05, d06, d07, d08, d09, d10, d11, d12, d13];
