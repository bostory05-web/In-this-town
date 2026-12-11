// LOST LEGENDS — Ep11 MEGALODON: the beats (when things happen on screen), the sound effects on them and the name and
// fact cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep11/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, no swooshes; a few soft, real sounds (a splash, a gulp, bubbles, a bucket) where you see them.
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  under: W_('o1', 'under', 0, -0.4),                 // the cold open: the shadow slides under the ship
  throw: W_('a25', 'threw', 0, -0.1),                // Haldor tips the fish scraps over the side
  swirl: W_('a26', 'swirl', 0, -0.6),
  shadow: W_('a27', 'shadow', 0, -0.2),              // the shadow slides out from under the Kestrel
  fin: W_('b1', 'fin', 0, -0.3),                     // the fin rises beside the ship
  circle: S_('b9', 0.2),                             // it circles the ship
  turn: W_('b15', 'turned', 0, -0.1),                // it turns and comes straight at the ship
  slip: W_('b18', 'slipped', 0, -0.15),              // Finn's foot slips
  splash: W_('b18', 'head', 0, 0.35),                // ... and he hits the water
  mouth: W_('b19', 'mouth', 0, -0.4),                // the mouth opens in front of him
  drink: S_('c2', 0.1),                              // it starts drinking
  turn2: W_('c16', 'turned', 0, -0.1),               // the whale shark turns away; more fins coming
  more: [W_('c16', 'another', 0, -0.1), W_('c16', 'another', 1, -0.1), W_('c16', 'ten', 0, -0.1)],
  rope: W_('d3', 'rope', 0, 0.1),
  away: S_('d12', 0.2),                              // the whale sharks swim off into the sunset
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [S_('o1', 0.2), 'swish', -16],                                          // the fin cutting the water
  [B.under, 'rumble', -16],
  [W_('a5', 'look', 0, 0.3), 'clink', -18],
  [B.throw + 0.3, 'pour', -12], [B.throw + 0.9, 'plop', -14],
  [B.swirl + 0.4, 'bubble', -16],
  [B.shadow + 0.3, 'rumble', -14],
  [B.fin + 0.2, 'splash_s', -14], [B.fin + 0.8, 'swish', -16],
  [W_('b8', 'bucket', 0, 0.3), 'clank', -12],
  [B.turn + 0.4, 'swish', -14],
  [B.slip, 'squeak', -12], [B.splash, 'splash_big', -6], [B.splash + 0.6, 'bubble', -12],
  [B.mouth + 0.2, 'rumble', -12],
  [B.drink + 0.2, 'gulp', -10], [B.drink + 1.6, 'gulp', -12], [B.drink + 3.0, 'gulp', -14],
  [W_('c10', 'swam', 0, 0), 'bubble', -18],
  [B.more[0], 'swish', -16], [B.more[2] + 0.2, 'swish', -14],
  [B.rope, 'rope', -12], [B.rope + 0.8, 'splash_s', -14],
  [S_('d4', 0.3), 'drips', -12],
  [B.away + 0.5, 'swish', -20],
];

// ---------------------------------------------------------------- name and fact cards (top left) [from, to, text]
export const LABELS = [
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [W_('a2', 'mexico', 0, -0.3), END('a2', 0.3), 'THE CARIBBEAN SEA'],
  [S_('a5', 0.1), S_('a5', 2.6), 'BOSUN HALDOR'],
  [W_('a11', '1666', 0, -0.1), END('a12', 0.3), 'NICOLAS STENO · ITALY · 1666'],
  [S_('a13', 0.1), S_('a13', 2.6), 'CAPTAIN CRANE'],
  [W_('a16', 'megalodon', 0, -0.1), END('a16', 0.3), 'MEGALODON = "BIG TOOTH"'],
  [W_('b10', '1918', 0, -0.1), END('b11', 0.3), 'AUSTRALIA · 1918'],
  [W_('b12', '1875', 0, -0.1), END('b12', 0.3), 'HMS CHALLENGER · 1875'],
  [W_('c5', 'whale', 0, -0.1), END('c5', 0.6), 'WHALE SHARK'],
  [W_('c12', '2020', 0, -0.1), END('c12', 0.3), 'TEETH ON ITS EYES · 2020'],
  [W_('d2', '2009', 0, -0.1), END('d2', 0.3), 'MEXICO · 2009'],
  [W_('d6', 'about', 0, -0.1), END('d6', 0.3), 'GONE · 3.5 MILLION YEARS AGO'],
];
