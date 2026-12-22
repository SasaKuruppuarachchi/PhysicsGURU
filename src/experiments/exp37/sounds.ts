/** What is heard in practical 37 (src/sound/lab.ts). */
import { listenTo, placed, wires, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    wires(),
    { hit: 'key', of: (r) => r.lab.state.driverKey },
    // k₁, and the plugs of the box
    { hit: 'key', of: (r) => JSON.stringify(r.lab.state.branch) },
    { hit: 'touch', up: true, of: (r) => r.lab.state.pressed },
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
