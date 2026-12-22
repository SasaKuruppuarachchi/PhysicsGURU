/** What happens at the spectrometer in the films of sheet 21 (src/sound/film.ts). */
import type { FilmSounds } from '../../../sound/film';

export const SOUNDS_I: FilmSounds = {
  hits: [
    { at: 1.1, hit: 'light' },
    // the light leaves both faces
    { at: 3.65, hit: 'light', level: 0.8 },
    // the telescope arrives at one beam, then at the other
    { at: 5.9, hit: 'click' },
    { at: 8.7, hit: 'click' },
    { at: 17.9, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
export const SOUNDS_II: FilmSounds = {
  hits: [
    { at: 0.6, hit: 'light' },
    { at: 2.4, hit: 'light', level: 0.7 },
    // the smallest deviation
    { at: 7.4, hit: 'found', level: 0.7 },
    { at: 14.2, hit: 'click' },
    { at: 18.9, hit: 'place', level: 0.6 },
  ],
  beds: () => ({}),
};
