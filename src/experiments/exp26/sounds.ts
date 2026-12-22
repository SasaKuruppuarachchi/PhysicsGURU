/** What is heard in practical 26 (src/sound/lab.ts). */
import { listenTo, placed, riders, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

/** steps in which the heater stands beside what the student does: heard, but far away */
const FAR = 0.3;

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    riders(),
    { hit: 'place', level: 0.7, of: (r) => r.calorimeterAt },
    { hit: 'clink', level: 0.6, of: (r) => r.lidOpen },
    { hit: 'cork', up: true, of: (r) => r.stopperOpen > 0.5 },
    { hit: 'click', up: true, of: (r) => r.stopwatchStart !== null },
    { hit: 'splash', up: true, of: (r) => r.pieces.where === 'calorimeter' },
    { hit: 'ignite', up: true, of: (r) => r.lab.state.burnerOn },
  ],
  open: (r) => ({
    boil: r.cut.heater,
    splash: r.cut.calorimeter,
    stir: r.cut.calorimeter,
  }),
  beds: (r, stage) => {
    const s = r.lab.state;
    // the graph, the calculation and the questions are quiet work
    const near = stage === 'heat' ? 1 : ['transfer', 'mix'].includes(stage) ? FAR : 0;
    const fire = s.burnerOn ? near : 0;
    return {
      flame: fire,
      boil: r.boilT !== null ? fire * 0.9 : 0,
      pour: r.pouring && r.calorimeterAt === 'stand' ? 1 : 0,
      stir: stage === 'mix' && r.running && s.t < r.stirUntil ? 1 : 0,
      slide: r.pieces.where === 'falling' && r.pieces.progress < 0.9 ? 1 : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
