/** What is heard in practical 22 (src/sound/lab.ts). */
import { listenTo, placed, ticks, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    // the holders slide along the bench, a centimetre at a time
    ticks(1, (r) => r.bench.state.lens),
    ticks(1, (r) => r.bench.state.object),
    ticks(1, (r) => r.bench.state.search),
    ticks(1, (r) => r.bench.state.mirror),
    ticks(1, (r) => r.bench.state.pinB),
    ticks(1, (r) => r.card),
    // mirror and pins are put on the bench or taken away
    { hit: 'place', level: 0.6, of: (r) => r.bench.state.mirror !== null },
    { hit: 'place', level: 0.5, of: (r) => r.bench.state.search !== null },
    { hit: 'place', level: 0.5, of: (r) => r.bench.state.pinB !== null },
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
