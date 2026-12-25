/** What is heard in practical 31 (src/sound/lab.ts). */
import { listenTo, placed, riders, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    placed(),
    riders(),
    { hit: 'place', level: 0.7, of: (r) => r.beakerAt },
    { hit: 'ignite', up: true, of: (r) => r.lab.state.gen.flame !== 'off' },
    { hit: 'click', level: 0.5, of: (r) => r.lab.state.gen.flame },
    { hit: 'click', of: (r) => r.lab.state.collecting },
  ],
  // the generator is a closed can
  open: () => ({ boil: false }),
  beds: (r, stage) => {
    if (!r.playing && !['steam', 'steady', 'read', 'collect', 'm2'].includes(stage)) return {};
    const s = r.lab.state;
    const size = { off: 0, low: 0.3, gentle: 0.5, high: 0.8 }[s.gen.flame];
    return {
      flame: size,
      boil: s.gen.rate > 0 ? 0.5 : 0,
      steam: r.lab.venting ? 0.8 : 0,
      trickle: s.water && s.flow > 0 ? (stage === 'collect' ? 1 : 0.5) : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
