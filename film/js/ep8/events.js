// LOST LEGENDS — Ep8 KID CAPTAIN: the beats (when things happen on screen), the sound effects on them and the name
// cards. No three.js here: shots.js reads the beats, and the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep8/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;                 // a line's start (+ offset)
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;     // a line's end
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
// when the n-th word of line id that starts with `w` begins (or ends: W1)
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  bang: [S_('r4', -1.15), S_('r4', -0.78), S_('r4', -0.41)],                 // Crane nails his rules to the mast
  finns: [0, 1, 2, 3, 4].map((i) => W_('v6', 'finn', i)),                    // Haldor reads out the votes
  cranes: [W_('v7', 'crane', 0), W_('v7', 'crane', 1)],
  dump: S_('v11', -0.85),                                                    // Crane tips the votes out of his hat
  plop: W_('v11', 'captain', 0, 0.05),                                       // ... and drops it on Finn
  pushUp: W_('v12', 'wait', 0, -0.05),
  knocks: [W_('k4', 'bang', 0, 0.05), W_('k4', 'table', 0, 0.05)],           // hardtack on the barrel
  bugs: W_('k4', 'bugs', 0, -0.1),
  throwBrush: W_('k5', 'ever', 0, 0.05), brushSplash: END('k5', 0.45),
  party: END('k7', 0.15),                                                    // the fiddle strikes up
  slip: W_('d1', 'ate', 0, 0.05), thud: W1('d1', 'it', 0, 0.12),            // Haldor slips on the frosting
  jumps: [0.35, 0.85, 1.35, 1.8, 2.25].map((o) => END('d2', o)),             // Haldor, Ruth, the sailor, Finn, the bosun's mate (cannonballs)
  helm: W1('d3', 'ship', 0, 0.25),                                           // the helmsman goes too
  rope: W_('d4', 'rope', 0, 0.1),
  growl: W_('l6', 'all', 0, 0.2),
  mapTurn: [S_('e5', -1.45), S_('e5', -0.55)],
  hands: W_('e8', 'hand', 0, -0.2),
  craneHand: [S_('e10', -0.75), S_('e10', 0.35)],
  hatBack: [S_('e11', -1.55), S_('e11', -0.95), S_('e11', -0.35)],          // off Finn's head, handed over, on Crane's
  cheer: W_('e11', 'cake', 0, 0.1),
  sneak: [S_('e13', -1.3), S_('e13', -0.1)],                                 // Haldor's hand creeps to the hat
};
// the jumpers in order (toon ids)
export const JUMPERS = ['bosun', 'ruth', 'sailor', 'finn', 'sailor3'];

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  ...B.bang.map((t) => [t, 'hammer', 0]),
  [S_('v2', -0.05), 'sting', -2],
  ...B.finns.map((t) => [t - 0.12, 'paper', -6]), ...B.cranes.map((t) => [t - 0.12, 'paper', -6]),
  [B.dump, 'rustle', -4], [B.plop, 'plop', -2], [B.pushUp, 'squeak', -10],
  ...B.knocks.map((t) => [t, 'knock', 0]), [B.bugs, 'skitter', -8],
  [B.throwBrush, 'whoosh', -6], [B.brushSplash, 'splash_s', -4],
  [B.slip, 'slide', -4], [B.thud, 'thud', 0],
  ...B.jumps.map((t, i) => [t + 0.55, i % 2 ? 'splash_l' : 'splash_m', -2]), ...B.jumps.map((t) => [t - 0.05, 'whee', -14]),
  [B.helm + 0.6, 'splash_l', -2],
  [B.rope, 'whoosh', -6],
  [B.growl, 'growl', 0],
  [B.mapTurn[0] + 0.3, 'paper', -6],
  [B.hands, 'whoosh', -12],
  [S_('e10', -1.15), 'cricket', -14],
  [B.hatBack[2], 'plop', -6], [B.cheer, 'cheer', -6],
  [B.sneak[1], 'tap', -6],
];

// ---------------------------------------------------------------- name cards (top left) [from, to, text]
export const LABELS = [
  [S_('r1', 0.3), S_('r1', 3.2), 'FINN, 12'],
  [W_('r3', 'captain', 1), W_('r3', 'captain', 1, 2.8), 'CAPTAIN CRANE'],
  [S_('r6', 0.1), S_('r6', 2.8), 'BOSUN HALDOR'],
  [W_('r10', 'charles', 0, -0.2), W_('r10', 'charles', 0, 3.0), 'CHARLES VANE · 1718'],
  [S_('k3', 0.6), S_('k3', 3.4), 'FIRST MATE RUTH'],
];
