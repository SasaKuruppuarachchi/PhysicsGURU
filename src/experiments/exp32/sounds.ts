/** What is heard in practical 32 (src/sound/lab.ts). */
import { listenTo, placed, ticks, wires, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    wires(),
    { hit: 'key', of: (r) => r.lab.state.keyDown },
    // the slider of the rheostat
    ticks(0.03, (r) => r.lab.state.slider),
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
