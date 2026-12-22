/** What is heard in practical 35 (src/sound/lab.ts). */
import { listenTo, placed, wires, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    wires(),
    { hit: 'key', of: (r) => r.lab.state.driverKey },
    // the two-way key, and the cells of circuit (b)
    { hit: 'key', of: (r) => JSON.stringify(r.lab.state.branch) },
    { hit: 'key', level: 0.7, of: (r) => r.r0Plugs.join() },
    { hit: 'touch', up: true, of: (r) => r.lab.state.pressed },
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
