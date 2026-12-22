/** What happens on the bench of sheet 32's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { BACK, circuit, open } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 0.3, hit: 'key' },
    // the key is let go when everything is over
    { at: BACK - 0.2, hit: 'key', level: 0.7 },
    // the bench is cleared for the student
    { at: 18.6, hit: 'place', level: 0.8 },
    { at: 18.9, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ patter: open(t) }),
  beds: (t) => ({
    // the charges knock against what stands in their way, more the larger the current
    patter: t < BACK - 0.4 ? 4.5 * Math.min(0.1, circuit(t).I) * Math.min(1, t / 0.6) : 0,
  }),
};
