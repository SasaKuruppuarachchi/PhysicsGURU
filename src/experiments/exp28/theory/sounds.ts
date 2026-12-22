/** What happens on the bench of sheet 28's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { LANDS, P, rig } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    ...Array.from({ length: P.pieces }, (_, i) => ({ at: LANDS(i), hit: 'ice' as const })),
    { at: 4.6, hit: 'heat' },
    { at: 8.85, hit: 'heat', level: 0.7 },
    // the bench is cleared for the student
    { at: 18.4, hit: 'place', level: 0.8 },
    { at: 18.7, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ ice: rig(t).cut, stir: rig(t).cut }),
  beds: (t) => ({ stir: pulse(t, 8.6, 9, 10.2, 10.7) }),
};
