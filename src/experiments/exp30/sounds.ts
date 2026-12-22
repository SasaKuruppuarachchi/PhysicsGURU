/** What is heard in practical 30 (src/sound/lab.ts). */
import { listenTo, placed, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    { hit: 'ice', up: true, of: (r) => r.lab.state.log.piecesAdded },
    { hit: 'click', level: 0.6, of: (r) => r.lab.state.fanOn },
  ],
  beds: (r) => ({
    pour: r.pouring ? 1 : 0,
    stir: r.running && r.lab.state.t < r.stirUntil ? 1 : 0,
    fan: r.lab.state.fanOn ? 0.7 : 0,
  }),
};
export const listen = listenTo(useRun, useGame, SOUNDS);
