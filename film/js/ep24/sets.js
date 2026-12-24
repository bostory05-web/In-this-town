// Ep24: every set of the film, built when it is first needed
import { shipStage } from '../ep22/ship3.js';
import { cityStage } from './city4.js';
import { desertStage, caveStage, highStage, mountStage, valleyStage } from './lands.js';
import { palaceStage, pageStage, jarStage, duelStage, bookStage, beachStage } from './lands2.js';
export const SETS = { city: cityStage, desert: desertStage, cave: caveStage, high: highStage, mount: mountStage, valley: valleyStage, palace: palaceStage, page: pageStage, jar: jarStage, duel: duelStage, book: bookStage, beach: beachStage, ship: () => shipStage({ mood: 'night', look: 'kestrel' }), dawn: () => shipStage({ mood: 'dawn', look: 'kestrel' }), early: () => shipStage({ mood: 'early', look: 'kestrel' }) };
