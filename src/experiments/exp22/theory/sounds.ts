/** What happens on the bench of both films of sheet 22, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 0.6, hit: 'light' },
    // the rays go on through the lens
    { at: 3.6, hit: 'light', level: 0.8 },
    { at: 7.2, hit: 'place', level: 0.6 },
    // the search pin stands at the image
    { at: 10.9, hit: 'place', level: 0.5 },
    // the bench is cleared for the student
    { at: 18.3, hit: 'place', level: 0.8 },
    { at: 18.6, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
