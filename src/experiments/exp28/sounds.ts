/** What is heard in practical 28 (src/sound/lab.ts). */
import { listenTo, placed, riders, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    riders(),
    { hit: 'place', level: 0.7, of: (r) => r.calorimeterAt },
    { hit: 'clink', level: 0.6, of: (r) => r.lab.state.lidOn },
    { hit: 'ice', up: true, of: (r) => r.lab.state.log.piecesAdded },
    { hit: 'splash', level: 0.6, up: true, of: (r) => r.splashCount },
  ],
  open: (r) => ({
    ice: r.cut.calorimeter,
    splash: r.cut.calorimeter,
    stir: r.cut.calorimeter,
  }),
  beds: (r) => ({
    pour: r.pouring ? 1 : 0,
    stir: r.running && r.lab.state.t < r.stirUntil ? 1 : 0,
  }),
};
export const listen = listenTo(useRun, useGame, SOUNDS);
