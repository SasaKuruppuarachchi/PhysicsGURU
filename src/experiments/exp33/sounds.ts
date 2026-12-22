/** What is heard in practical 33 (src/sound/lab.ts). */
import { listenTo, placed, wires, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    wires(),
    { hit: 'key', of: (r) => r.lab.state.k1 },
    { hit: 'key', of: (r) => r.lab.state.k2 },
    { hit: 'key', level: 0.7, of: (r) => r.lab.state.plugsOut.join() },
    { hit: 'touch', up: true, of: (r) => r.lab.state.pressed },
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
