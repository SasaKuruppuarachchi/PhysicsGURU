/** What happens on the bench of sheet 33's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { KEY_IN, TOUCHES } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: KEY_IN, hit: 'key' },
    ...TOUCHES.map((x) => ({ at: x.down, hit: 'touch' as const })),
    // the needle stands at zero
    { at: 8.05, hit: 'found', level: 0.7 },
    // the bench is cleared for the student
    { at: 17.9, hit: 'place', level: 0.8 },
    { at: 18.2, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
