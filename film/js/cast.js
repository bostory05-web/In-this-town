// The cast. Every appearance of a character is built from these definitions,
// so the captain, crew, guards and fisherman look identical in every shot and
// on the reference sheets.
import { buildPuppet } from './builders.js';

const CREW_COATS = [0x2a4a6a, 0x6a2a2a, 0x3a5a3a, 0x5a4a2a, 0x2a2a5a, 0x6a5a3a, 0x4a2a4a, 0x2a5a5a];
export const CAST = {
  captain: { name: 'Captain', note: 'Navy coat, red sash, gold-trimmed tricorne, black beard', opts: { coat: 0x18223a, hat: 'tricorne', beard: 0x1a120c, scale: 1.08, trousers: 0x2a2018, trim: 0xc9a050, sash: 0x7a1a14 } },
  helmsman: { name: 'Helmsman', note: 'Brown jerkin, black bandana', opts: { coat: 0x4a3a2a, hat: 'bandana', hatColor: 0x1a1a1a, beard: 0x3a2a1a, skin: 0xb07a58, trousers: 0x5a5040 } },
  ...Object.fromEntries(CREW_COATS.map((c, k) => [`sailor${k + 1}`, {
    name: `Sailor ${k + 1}${k === 2 ? ' (the spotter)' : ''}`, note: k % 2 === 0 ? 'Striped shirt' : 'Plain shirt',
    opts: { coat: c, stripes: k % 2 === 0, hat: k % 3 === 0 ? 'cap' : 'bandana', hatColor: [0x8a1a1a, 0x1a1a1a, 0x3a3a6a][k % 3], beard: k % 4 === 1 ? 0x2a1a10 : null, skin: [0xc89470, 0x9a6a4a, 0xd8a888, 0x7a5236][k % 4], trousers: 0x6a604c },
  }])),
  guard1: { name: 'Harbour guard (sees the ship)', note: 'Red militia coat, tricorne', opts: { coat: 0x7a1d18, hat: 'tricorne' } },
  guard2: { name: 'Harbour guard (lantern)', note: 'Red militia coat, tricorne', opts: { coat: 0x6a1a16, hat: 'tricorne', skin: 0xb07a58 } },
  guard3: { name: 'Harbour guard', note: 'Red militia coat, tricorne', opts: { coat: 0x74201a, hat: 'tricorne', skin: 0xd6a07c } },
  inspector: { name: 'Investigator', note: 'Brown coat, grey beard', opts: { coat: 0x3b2c22, hat: 'tricorne', hatColor: 0x2a1d14, beard: 0x5a4a3a, skin: 0xd2a080 } },
  fisherman: { name: 'Old fisherman', note: 'Grey wool, cap, white beard', opts: { coat: 0x4a4a46, trousers: 0x3a3428, hat: 'cap', hatColor: 0x2a2a2e, beard: 0xd8d4cc, skin: 0xc0906c } },
  ...Object.fromEntries([0x5a4a3a, 0x3a4a5a, 0x6a5a40, 0x4a3a30].map((c, k) => [`worker${k + 1}`, {
    name: `Dock worker ${k + 1}`, note: 'Carries barrels',
    opts: { coat: c, stripes: k === 1, hat: k % 2 ? 'bandana' : 'cap', hatColor: [0x6a2a1a, 0x2a2a2a][k % 2], skin: [0x9a6a4a, 0xc89470, 0x7a5236, 0xd8a888][k], trousers: 0x5a5040 },
  }])),
};
export const cast = (id) => buildPuppet(CAST[id].opts);
