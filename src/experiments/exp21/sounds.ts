/** What is heard in practical 21 (src/sound/lab.ts). */
import { listenTo, ticks, type LabSounds } from '../../sound/lab';
import { useGame } from './game';
import { useRun, type RunState } from './run';

export const SOUNDS: LabSounds<RunState> = {
  marks: [
    { hit: 'light', up: true, of: (r) => r.spectro.state.lampOn && r.spectro.state.lampAtSlit },
    { hit: 'place', level: 0.6, of: (r) => r.spectro.state.prism?.place ?? '' },
    { hit: 'click', level: 0.7, of: (r) => r.spectro.state.telClamped },
    { hit: 'click', level: 0.7, of: (r) => r.spectro.state.tableClamped },
    // the telescope and the prism table go round, the screws and the focus are turned
    ticks(1, (r) => r.spectro.state.telescope),
    ticks(1, (r) => r.spectro.state.table),
    ticks(0.1, (r) => {
      const s = r.spectro.state;
      return s.eyepiece + s.objective + s.collimator + s.slit;
    }),
    // an image comes under the crosswires
    {
      hit: 'found',
      level: 0.6,
      up: true,
      of: (r) => Object.values(r.found).filter(Boolean).length,
    },
  ],
};
export const listen = listenTo(useRun, useGame, SOUNDS);
