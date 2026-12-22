/** What happens on the bench of sheet 25's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { BACK, inside } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 5.6, hit: 'heat' },
    { at: 11.95, hit: 'heat', level: 0.7 },
    // the bench is cleared for the student
    { at: 19.4, hit: 'place', level: 0.8 },
    { at: 19.7, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ patter: inside(t) }),
  beds: (t) => ({
    // the molecules on the wall of the bulb: more often when it is hot
    patter: pulse(t, 0.6, 1.2, 9, 9.6) * (0.5 + 0.5 * pulse(t, 5.7, 8, 9, 9.6)),
    flame: 0.6 * (pulse(t, 5.4, 5.9, 8.2, 8.8) + pulse(t, 11.9, 12.2, 13.8, 14.3)),
    // nothing while the bench is cleared
    stir: 0.4 * pulse(t, 5.7, 6.2, 7.8, 8.3) * Number(t < BACK),
  }),
};
