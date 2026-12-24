// Ep24: every set of the film, built when it is first needed
import { shipStage } from '../ep22/ship3.js';
import { cityStage } from './city4.js';
import { desertStage, caveStage, highStage, mountStage, valleyStage } from './lands.js';
export const SETS = { city: cityStage, desert: desertStage, cave: caveStage, high: highStage, mount: mountStage, valley: valleyStage, ship: () => shipStage({ mood: 'night', look: 'kestrel' }), dawn: () => shipStage({ mood: 'dawn', look: 'kestrel' }) };
