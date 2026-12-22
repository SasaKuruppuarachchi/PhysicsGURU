/** What happens on the bench of sheet 37's film, to be heard (src/sound/film.ts; words and relation sound by themselves). */
import type { FilmSounds } from '../../../sound/film';
import { JOIN, KEY_IN, TOUCHES } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: KEY_IN, hit: 'key' },
    { at: JOIN, hit: 'key' },
    ...TOUCHES.map((x) => ({ at: x.down, hit: 'touch' as const })),
    // the bench is cleared for the student
    { at: 18.6, hit: 'place', level: 0.8 },
    { at: 18.9, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
