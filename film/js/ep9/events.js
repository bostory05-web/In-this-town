// LOST LEGENDS — Ep9 FROZEN SEA: the beats (when things happen on screen), the sound effects on them and the name
// and fact cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep9/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, no swooshes; a few soft, real sounds (ice, wood, hooves, a saw) where you see them.
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  words: [0.25, 0.75],                                                  // the thumbnail's words pop in on the opening (in, hook line)
  wordsOut: W_('o1', 'woke', 0, 0.3),
  hatch: S_('a11', -0.9),                                               // Crane comes up through the hatch
  taps: [W_('a20', 'tap', 0, 0.05), W_('a20', 'tap', 0, 0.4), W_('a20', 'tap', 0, 0.75)],
  step: W_('a20', 'step', 0, -0.1),
  slide: S_('a23', -0.7),                                               // Haldor goes past on his belly
  bump: END('a23', 0.25),                                               // ... into a ridge
  groan: S_('a29', -1.35),                                              // the hull groans
  squeeze: [S_('a30', -0.2), END('b2')],                                // the ice heaps up against her sides
  e15: [S_('b4', 0), END('b4', -0.4)],                                  // the Endurance crushed and going down
  saw: [S_('b8', -0.2), END('b12')],
  powder: W_('b8', 'gunpowder', 0, 0),
  lie: S_('b14', -0.5),                                                 // Haldor lies down to measure the channel
  creaks: [S_('b15', 0.3), S_('b15', 2.1)],
  fell: W_('c4', 'fell', 0, -0.2),
  barrel: W_('c11', 'climbed', 0, -0.1),                                // Haldor gets into the barrel
  stop: S_('c12', -0.4), jump: W_('c12', 'jumped', 0, 0),               // the riders pull up; the leader jumps down
  walk: S_('c18', 0), halt: W_('c18', 'stopped', 0, -0.1),              // she walks the line; stops at the barrel
  pop: S_('d1', -0.55),                                                 // Haldor stands up in the barrel
  runs: [W_('d7', 'run', 0, 0.1), W_('d7', 'now', 0, 0.3), W_('d7', 'again', 0, 0.1)],
  rocks: [W_('d9', 'left', 0), W_('d9', 'right', 0), W_('d9', 'left', 1), W_('d9', 'right', 1)],
  groan2: W_('d9', 'groaned', 0, -0.1), crack: W_('d9', 'crack', 0, 0.05), split: W_('d9', 'split', 0, 0), open: W1('d9', 'water', 0, 0),
  bow: W_('d12', 'bowed', 0, -0.1), bite: W_('d13', 'chew', 0, -0.25),
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [B.hatch, 'hatch', -8],
  ...B.taps.map((t) => [t, 'tap_ice', -4]), [B.step, 'step_ice', -6], [W_('a21', 'it', 0, -0.4), 'creak_s', -14],
  [B.slide, 'slide', -8], [B.bump, 'thud', -4],
  [W_('a26', 'elephant', 0, 0.35), 'trumpet', -14],
  [W_('a28', 'sound', 0, 0.2), 'creak_s', -10],
  [B.groan, 'groan', -2], [S_('a30', 0.2), 'crunch', -12],
  [S_('b1', 0.5), 'crunch', -12], [S_('b2', 1.0), 'crunch', -10],
  [S_('b4', 0.4), 'groan', -8], [W_('b4', 'cracked', 0, 0), 'crack_s', -6],
  [B.powder, 'boing', -16],
  [B.lie, 'thud', -12],
  ...B.creaks.map((t) => [t, 'creak_l', -8]),
  [W_('b17', 'riders', 0, -0.3), 'hooves_far', -10],
  [S_('c3', 0.3), 'march', -12], [B.fell, 'splash_s', -12],
  [S_('c7', 2.0), 'hooves', -12],
  [B.barrel, 'thud', -12], [S_('c12', -0.3), 'hooves', -10], [B.jump, 'step_ice', -6],
  [B.halt, 'step_ice', -10], [B.pop, 'pop', -8],
  ...B.runs.map((t) => [t, 'run_deck', -10]),
  ...B.rocks.map((t) => [t + 0.1, 'creak_s', -12]),
  [B.groan2, 'groan', -4], [B.crack, 'crack_l', 0], [B.split + 0.3, 'crack_run', -6],
  [S_('d10', 0.3), 'hooves', -12], [S_('d10', 1.0), 'ice_bump', -12],
  [B.bow, 'rustle', -14], [B.bite, 'chomp', -4], [S_('d14', 0.4), 'chomp', -10],
  [S_('d16', 0.1), 'neigh', -10],
];

// ---------------------------------------------------------------- name and fact cards (top left) [from, to, text]
export const LABELS = [
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [S_('a4', 0.1), S_('a4', 2.8), 'BOSUN HALDOR'],
  [S_('a5', 0.1), S_('a5', 2.8), 'CAPTAIN CRANE'],
  [W_('a7', 'grease', 0, -0.2), END('a7', 0.6), 'GREASE ICE'],
  [W_('a8', 'pancake', 0, -0.4), END('a8', 0.6), 'PANCAKE ICE'],
  [W_('a13', 'salt', 0, 0), END('a13', 0.8), 'SEA WATER FREEZES AT -2 °C'],
  [W_('a19', 'ten', 0, -0.1), END('a19', 0.4), '10 CM OF CLEAR ICE = 1 PERSON'],
  [W_('a25', 'london', 0, -0.2), END('a26', 0.4), 'LONDON · FROST FAIR · 1814'],
  [W_('b2', 'pressure', 0, -0.2), END('b2', 0.2), 'PRESSURE RIDGES'],
  [W_('b3', 'endurance', 0, -0.2), END('b4', 0.2), 'ENDURANCE · 1915'],
  [W_('b5', 'twenty', 0, -0.1), END('b5', 0.4), 'FOUND IN 2022 · 3 KM DOWN'],
  [W_('c3', 'sixteen', 0, -0.1), END('c4', 0.2), 'SWEDEN · 1658'],
  [W_('c7', 'seventeen', 0, -0.1), END('c9', 0.2), 'DEN HELDER · 1795'],
  [S_('d2', 0.2), S_('d2', 3.0), "HALDOR'S MUM"],
  [W_('d6', 'sallying', 0, -0.2), END('d6', 0.4), 'SALLYING SHIP'],
  [S_('d17', 0.3), END('d17', 0.3), 'THE BALTIC SEA STILL FREEZES'],
];
