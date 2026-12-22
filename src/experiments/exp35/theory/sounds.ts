/** What happens on the bench of sheet 35's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { KEY_IN, SWITCH, TOUCHES } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: KEY_IN, hit: 'key' },
    { at: SWITCH, hit: 'key' },
    ...TOUCHES.map((x) => ({ at: x.down, hit: 'touch' as const })),
    // the bench is cleared for the student
    { at: 19.2, hit: 'place', level: 0.8 },
    { at: 19.5, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
