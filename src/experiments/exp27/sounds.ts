/** What is heard in practical 27 (src/sound/lab.ts). */
import { listenTo, placed, riders, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    riders(),
    { hit: 'place', level: 0.7, of: (r) => r.calorimeterAt },
    { hit: 'clink', level: 0.6, of: (r) => r.lab.state.lid },
    { hit: 'click', level: 0.6, of: (r) => r.lab.state.fan > 0 },
    { hit: 'click', up: true, of: (r) => r.stopwatchStart !== null },
  ],
  beds: (r) => {
    const s = r.lab.state;
    return {
      fan: Math.min(1, s.fan / 3),
      pour: r.pouring ? 1 : 0,
      stir: r.running && s.stirring && s.contents !== 'none' ? 0.6 : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
