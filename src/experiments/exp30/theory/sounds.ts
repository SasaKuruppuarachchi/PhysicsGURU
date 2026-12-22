/** What happens on the bench of sheet 30's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { ICE_AT, rig } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    ...ICE_AT.map((at) => ({ at, hit: 'ice' as const, level: 0.7 })),
    // the bench is cleared for the student
    { at: 19.0, hit: 'place', level: 0.8 },
    { at: 19.3, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ ice: rig(t).cut, stir: rig(t).cut }),
  beds: (t) => ({ stir: 0.8 * pulse(t, 2.9, 3.2, 5.4, 6) }),
};
