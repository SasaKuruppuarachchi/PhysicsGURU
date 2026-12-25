/** What is heard in practical 34 (src/sound/lab.ts). */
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
    { hit: 'ignite', up: true, of: (r) => r.lab.bath.flame !== 'off' },
    { hit: 'click', level: 0.5, of: (r) => r.lab.bath.flame },
  ],
  beds: (r, stage) => {
    if (!r.whatIf && !['temp', 'balance', 'table'].includes(stage)) return {};
    const f = r.lab.bath.flame;
    // at the bridge the burner is farther away
    const near = (r.whatIf ? r.camera === 'heat' && !r.whatIf.follow : stage === 'temp') ? 1 : 0.4;
    return {
      flame: near * (f === 'high' ? 1 : f === 'hold' ? 0.5 : 0),
      boil: r.lab.bath.water > 85 ? 0.6 * near : 0,
      stir: r.running && r.lab.stirring ? 0.8 * near : 0,
    };
  },
};
export const listen = listenTo(useRun, useGame, SOUNDS);
