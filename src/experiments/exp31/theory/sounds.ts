/** What happens on the bench of sheet 31's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { water } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 0.6, hit: 'heat' },
    { at: 6.45, hit: 'heat', level: 0.7 },
    // the bench is cleared for the student
    { at: 18.6, hit: 'place', level: 0.8 },
    { at: 18.9, hit: 'place', level: 0.6 },
  ],
  beds: (t) => ({
    steam: 0.8 * pulse(t, 0.1, 0.5, 2.4, 3.2),
    trickle: water(t) * (1 - 0.6 * pulse(t, 13.4, 14, 18, 18.5)),
  }),
};
