// LOST LEGENDS — Ep14 MRBEAST CHEST: the beats (when things happen on screen), the sound effects on them and the name
// cards. No three.js here: shots.js reads the beats, the audio mix reads SFX and the captions read LABELS
// (node -e "import('./film/js/ep14/events.js').then(m => console.log(JSON.stringify({SFX: m.SFX, LABELS: m.LABELS})))").
// Sound: calm. No wave beds, few swooshes; real sounds where you see them (the boat's bump, the chest landing, the lid,
// coins, Haldor's stomach, the squall's rain and wind, the chest sliding, the coins being shared out).
import { T, WT, WHO, DURATION } from './timing.js';

export const S_ = (id, o = 0) => T[id][0] + o;
export const END = (id, o = 0) => T[id][0] + T[id][1] + o;
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export function W_(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[1] : T[id][0]) + o; }
export function W1(id, w, n = 0, o = 0) { const ws = WT[id].filter(([x]) => norm(x).startsWith(norm(w))); const q = ws[Math.min(n, ws.length - 1)]; return (q ? q[2] : END(id)) + o; }
export { T, WT, WHO, DURATION };

// ---------------------------------------------------------------- beats
export const B = {
  bump: W_('a2', 'bumped', 0, 0.1),                   // the rowing boat bumps the Kestrel
  try1: W_('a6', 'one', 0, -0.3),                     // Haldor: one hand ...
  try2: W_('a6', 'two', 0, -0.3),                     // ... two hands ...
  try3: W_('a6', 'whole', 0, -0.3),                   // ... the whole crew
  hoist: S_('a9', -0.1),                              // up it comes on the tackle ...
  over: W_('a9', 'over', 0, 0),                       // ... over the rail ...
  land: W_('a9', 'deck', 0, 0.1),                     // ... and down onto the deck
  count: S_('a10', 0.0),                              // three, two, one
  open: W_('a11', 'opened', 0, -0.1),                 // the lid goes up
  hands: W_('a20', 'four', 0, -0.1),                  // four hands on the chest
  growl: S_('b3', 0.2),                               // Haldor's stomach
  dark: W_('b17', 'dark', 0, -0.4),                   // the sky goes dark
  squall: W_('b18', 'coming', 0, 0),                  // the squall hits
  crane: W_('c2', 'took', 0, -0.1),                   // Crane takes his hand off
  ruth: W_('c7', 'let', 0, -0.1),                     // Ruth lets go
  lean: W_('c9', 'leaned', 0, -0.2),                  // the ship leans over ...
  slide: W_('c9', 'slide', 0, -0.2),                  // ... the chest slides
  stop: W_('c12', 'stopped', 0, -0.1),                // ... and stops at the rail
  calm: S_('c13', 0.0),                               // the squall is gone
  night: S_('d1', -0.6),
  pillow: W_('d1b', 'right', 0, -0.15),                // MrBeast's pillow is on the deck, next to you
  letgo: W_('d6', 'let', 0, -0.1),                    // Haldor lets go
  win: S_('d7', 0.0),
  share: W_('d15', 'shared', 0, -0.2),                // the gold shared out, coin by coin
};

// ---------------------------------------------------------------- sound effects [time, name, gain dB]
export const SFX = [
  [B.bump, 'knock', -12],
  [B.try1 + 0.4, 'strain', -14], [B.try3 + 0.6, 'strain', -12],
  [B.hoist, 'creak', -16], [B.land, 'thump', -6],
  [B.open, 'lid', -12], [B.open + 0.35, 'coins', -16],
  [B.hands + 0.6, 'thump', -16],
  [B.growl, 'growl', -10],
  [W_('b16b', 'with', 0, 0.2), 'creak', -20],           // the wheel turning on its own
  [B.squall - 0.6, 'gust', -16],
  [B.slide, 'scrape', -14], [B.stop, 'thump', -10],
  [B.share, 'coins', -16], [B.share + 1.2, 'coins', -18], [B.share + 2.4, 'coins', -18],
];

// ---------------------------------------------------------------- name cards (top left) [from, to, text]
// only where the picture has no title of its own
export const LABELS = [
  [W_('o3', 'cartoon', 0, -0.3), W_('o3', 'by', 0, -0.2), 'MRBEAST · A FAN CARTOON'],
  [S_('a1', 0.3), S_('a1', 3.0), 'FINN, 12'],
  [S_('a5', 0.1), S_('a5', 2.6), 'BOSUN HALDOR'],
  [W_('a20', 'captain', 0, 0), W_('a20', 'haldor', 0, 0), 'CAPTAIN CRANE'],
  [W_('a20', 'ruth', 1, 0), W_('a20', 'ruth', 1, 1.6), 'FIRST MATE RUTH'],
];
