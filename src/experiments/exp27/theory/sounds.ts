/** What happens on the bench of sheet 27's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { rig } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 0.6, hit: 'heat' },
    { at: 3.5, hit: 'place', level: 0.6 },
    // the bench is cleared for the student
    { at: 18.9, hit: 'place', level: 0.8 },
    { at: 19.2, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ stir: rig(t).cut }),
  beds: (t) => ({
    fan: 0.9 * rig(t).wind * (1 - 0.6 * pulse(t, 11.8, 12.6, 17, 18)),
    stir: 0.35 * pulse(t, 0.5, 0.9, 11.4, 12),
  }),
};
