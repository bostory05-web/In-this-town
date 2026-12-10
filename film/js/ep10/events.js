// LOST LEGENDS — Ep10 GIANT SQUID: the beats (when things happen on screen), the sound effects on them and the name
// and fact cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep10/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, no swooshes; a few soft, real sounds (rope, wood, a splash, a click) where you see them.
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
const armUp = W_('a20', 'came', 0, -0.2);
export const INWATER = 1.1;                                           // a grab: from the tip round them to the splash
export const B = {
  // the cold open, Haldor's tall tale: the arms come up (rise), then each grabs one of the crew at its time and has them
  // in the water INWATER s later (Crane, Haldor, Ruth)
  rise: W_('o1', 'came', 0, -0.15),
  grabs: [0, 0.45, 0.9].map((d) => W_('o1', 'ate', 0, -0.35 + d)),   // Crane, Haldor, Ruth
  calm: [W_('a3', 'stopped', 0), W_('a3', 'flat', 0, 0.6)],             // the sails fall slack
  cast: S_('a5', 0.5),                                                  // Haldor casts his line
  tight: S_('a13', 0.3),                                                // the line goes tight
  snap: W_('a16', 'slack', 0, -0.1),                                    // bitten through, the crew fall over
  dark: W_('a18', 'dark', 0, 0),
  armUp,                                                                // the arm comes out of the water
  armGrip: Math.min(armUp + 2.6, S_('a21', 0.6)),                       // ... and is round the rail
  mop: [S_('b16', 0.4), S_('b16', 1.4), S_('b16', 2.4)],                // three careful pokes
  letGo: W_('b17', 'let', 0, -0.1),
  marks: W_('b17', 'let', 0, 0.8),
  eye: W_('b19', 'something', 0, -0.2),
  spout1: W_('c8', 'mist', 0, -0.4),
  surface: W_('c8', 'something', 0, -0.3),
  squidGone: W_('d8', 'let', 0, 1.5),
  sneeze: W_('d10', 'sneezed', 0, -0.1),
  click: W_('d11', 'click', 0, 0),
  blow: W_('d13', 'blew', 0, 0),
  soak: S_('d16', -0.3),
  dive: S_('d17', 0.2),
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [B.rise + 0.2, 'splash_big', -8], ...B.grabs.flatMap((t, i) => [[t, 'squelch', -10 - 2 * i], [t + INWATER, 'splash_s', -8 - 2 * i]]),
  [B.grabs[2] + INWATER + 0.5, 'bubble', -14],
  [B.calm[0] + 0.3, 'sail_luff', -16],
  [W_('a5', 'dropped', 0, 0.2), 'plop', -10],
  [B.tight, 'creak_s', -10], [S_('a13', 1.6), 'creak_s', -12],
  [S_('a15', 0.5), 'rope', -12], [S_('a16', 0.4), 'creak_l', -10],
  [B.snap, 'snap', -4], [B.snap + 0.35, 'thud', -4], [B.snap + 0.55, 'thud', -8],
  [W_('a18', 'water', 0, 0), 'rumble', -14],
  [armUp, 'splash_big', -6], [armUp + 1.6, 'squelch', -8], [B.armGrip, 'creak_l', -8],
  [S_('b1', 0.6), 'creak_s', -12], [W_('b1', 'wrapped', 0, 0.2), 'squelch', -12],
  ...B.mop.map((t) => [t, 'squish', -12]),
  [B.letGo + 0.2, 'squelch', -10], [B.letGo + 1.4, 'splash_s', -10],
  [S_('b18', 0.1), 'cheer', -14],
  [B.eye + 0.5, 'bubble', -16],
  [W_('c5', 'pressed', 0, 0), 'rumble', -18],
  [B.spout1, 'blow', -15], [B.surface + 0.4, 'splash_s', -14],
  [W_('c17', 'rammed', 0, 0), 'thud', -8],
  [B.sneeze, 'boom', -6],
  [B.click, 'click', -2], [B.click + 0.06, 'creak_s', -14],
  [S_('d12', 0.8), 'click', -12], [S_('d12', 2.0), 'click', -14],
  [B.blow, 'blow', -8], [B.soak, 'splash_s', -8], [B.soak + 1.0, 'drips', -10],
  [B.dive + 0.9, 'splash_s', -12], [END('d17', 0.2), 'splash_s', -14],
  [W_('d18', 'something', 0, 0.3), 'flop', -10], [S_('d19', 0.8), 'flop', -12],
];

// ---------------------------------------------------------------- name and fact cards (top left) [from, to, text]
export const LABELS = [
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [W_('a2', 'canary', 0, -0.2), END('a2', 0.3), 'THE CANARY ISLANDS'],
  [S_('a4', 0.1), S_('a4', 2.8), 'CAPTAIN CRANE'],
  [W_('a5', 'bosun', 0, 0), W_('a5', 'bosun', 0, 2.6), 'BOSUN HALDOR'],
  [W_('a7', 'seventeen', 0, -0.1), END('a8', 0.3), 'NORWAY · 1750s'],
  [W_('b4', 'twelve', 0, -0.1), END('b4', 0.4), 'GIANT SQUID · UP TO 12 M'],
  [W_('b10', 'eighteen', 0, -0.1), END('b11', 0.3), 'THE ALECTON · 1861'],
  [W_('b12', 'jules', 0, -0.1), END('b12', 0.3), 'JULES VERNE · 1870'],
  [W_('b13', 'two', 0, -0.1), W_('b13', 'first', 1, -0.2), 'FIRST PHOTO · 2004'],
  [W_('b13', 'first', 1, -0.1), END('b14', 0.3), 'FIRST VIDEO · 2012'],
  [W_('c9', 'sperm', 0, -0.1), END('c10', 0.3), 'SPERM WHALE'],
  [W_('c17', 'eighteen', 0, -0.1), END('c17', 0.3), 'THE ESSEX · 1820'],
  [W_('d6', 'two', 0, -0.1), END('d6', 0.3), 'SLEEPING WHALES · 2008'],
  [W_('d14', 'blowhole', 0, -0.1), END('d14', 0.3), 'BLOWHOLE ON THE LEFT'],
  [W_('d21', 'nineteen', 0, -0.1), END('d21', 0.3), 'THE BRUNSWICK · 1930s'],
];
