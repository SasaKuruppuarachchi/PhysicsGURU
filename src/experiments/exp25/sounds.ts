/** What is heard in practical 25 (src/sound/lab.ts). */
import { listenTo, placed, ticks, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    { hit: 'ignite', up: true, of: (r) => r.lab.bath.flame !== 'off' },
    // the open limb is raised or lowered on its stand, half a centimetre at a time
    ticks(5, (r) => r.lab.state.limb),
    // the flame is turned up or down
    { hit: 'click', level: 0.5, of: (r) => r.lab.bath.flame },
  ],
  beds: (r, stage) => {
    if (!['temp', 'level', 'table'].includes(stage)) return {};
    const f = r.lab.bath.flame;
    return {
      flame: f === 'high' ? 1 : f === 'hold' ? 0.5 : 0,
      boil: r.lab.bath.water > 85 ? 0.6 : 0,
      stir: r.running && r.lab.stirring ? 0.8 : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
