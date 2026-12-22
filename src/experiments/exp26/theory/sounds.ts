/** What is heard in sheet 26's films, at the times of the story (story.ts). */
import type { FilmSounds } from '../../../sound/film';
import { pulse, ramp } from '../../../apparatus/film';
import { DURATION, rig } from './story';

export const SOUNDS: FilmSounds = {
  hits: [
    { at: 2.3, hit: 'cork' },
    { at: 4.3, hit: 'splash' },
    { at: 4.75, hit: 'heat' },
    { at: 7.45, hit: 'found' },
    // the balance of heat: lost, gained, equal
    { at: 9.3, hit: 'part' },
    { at: 9.85, hit: 'part' },
    { at: 10.4, hit: 'part' },
    { at: 13.25, hit: 'found' },
    // the bench is cleared for the student
    { at: 16.85, hit: 'place' },
    { at: 17.15, hit: 'place', level: 0.7 },
  ],
  beds: (t) => {
    const r = rig(t);
    // near the heater it is loud, at the calorimeter far away; behind the equation it is silent
    const near = 1 - 0.75 * ramp(t, 2.6, 4) - 0.25 * ramp(t, 7.5, 9);
    return {
      flame: r.lit ? near * pulse(t, 0, 0.4, 15, 15.9) : 0,
      boil: r.lit ? near * 0.9 * pulse(t, 0.3, 1.2, 15, 15.9) : 0,
      slide: r.where === 'falling' ? pulse(t, 2.75, 2.95, 4.1, 4.3) : 0,
      stir: r.where === 'calorimeter' && t < DURATION ? pulse(t, 4.9, 5.2, 6.8, 7.2) : 0,
    };
  },
};
