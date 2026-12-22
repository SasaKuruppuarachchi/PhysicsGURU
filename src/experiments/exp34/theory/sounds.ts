/** What happens on the bench of sheet 34's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { open } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 5.25, hit: 'heat' },
    // the jockey is tapped along the wire
    { at: 9.6, hit: 'touch' },
    { at: 11.4, hit: 'touch' },
    { at: 12.4, hit: 'touch' },
    // the bench is cleared for the student
    { at: 19.3, hit: 'place', level: 0.8 },
    { at: 19.6, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ patter: Math.min(1, open(t)) }),
  beds: (t) => ({
    // electrons on ions, more often in the hot wire
    patter: Math.min(1, open(t)) * (0.5 + 0.5 * pulse(t, 5.3, 7.9, 18.3, 19)),
    flame: 0.5 * pulse(t, 5.2, 5.7, 8, 8.6),
  }),
};
