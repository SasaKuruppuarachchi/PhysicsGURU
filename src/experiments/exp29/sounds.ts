/** What is heard in practical 29 (src/sound/lab.ts). */
import { listenTo, placed, riders, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    riders(),
    { hit: 'place', level: 0.7, of: (r) => r.calAt },
    { hit: 'ignite', up: true, of: (r) => r.lab.state.gen.flame !== 'off' },
    { hit: 'click', level: 0.5, of: (r) => r.lab.state.gen.flame },
  ],
  // the generator is a closed can
  open: () => ({ boil: false }),
  beds: (r, stage) => {
    const g = r.lab.state.gen;
    const bench = !!r.script || !['calc', 'viva', 'results'].includes(stage);
    const size = { off: 0, low: 0.35, gentle: 0.6, high: 1 }[g.flame];
    const near = stage === 'steam' || r.script ? 1 : 0.6;
    return {
      flame: bench ? size * near : 0,
      boil: bench && g.rate > 0 ? 0.7 * near : 0,
      steam: bench && g.rate > 0 ? near : 0,
      pour: r.pouring ? 1 : 0,
      stir: r.running && r.lab.state.t < r.stirUntil ? 1 : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
