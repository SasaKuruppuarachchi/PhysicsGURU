/** What happens on the bench of sheet 29's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { pulse } from '../../../apparatus/film';
import { steam, rig } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 4.6, hit: 'heat' },
    { at: 7.2, hit: 'heat', level: 0.6 },
    // the bench is cleared for the student
    { at: 18.6, hit: 'place', level: 0.8 },
    { at: 18.9, hit: 'place', level: 0.6 },
  ],
  open: (t) => ({ stir: rig(t).cut }),
  beds: (t) => {
    // first at the generator, then at the water, where the jet condenses with a rumble
    const at = pulse(t, 0, 0.3, 2.4, 3.2);
    return {
      flame: 0.7 * at,
      boil: 0.8 * at + 0.6 * pulse(t, 4.3, 4.7, 6.9, 7.2),
      steam: steam(t) * pulse(t, 0.2, 0.6, 7, 7.2) * (0.5 + 0.5 * pulse(t, 2.4, 3, 7, 7.2)),
      stir: 0.6 * pulse(t, 5, 5.4, 9.2, 9.8),
    };
  },
};
