/** The "What if…?" tests of Experiment 21(i) (src/ui/WhatIfShell.tsx, D94): the telescope goes from
 * the light reflected by one face to the light reflected by the other. */
import { createWhatIf, overTime } from '../../../ui/WhatIfShell';
import { ramp } from '../../../apparatus/film';
import {
  CHANGES,
  compare,
  NORMAL,
  readyBench,
  reflectedAt,
  runSetup,
  type ChangeId,
  type Setup21,
} from '../../../sim/whatIf21i';
import { FOV } from '../scene/cameras';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';
import { WhatIfBench } from './Bench';

const setup = (id: string): Setup21 => CHANGES[id as ChangeId];
const outcomeOf = (s: Setup21) => {
  const o = runSetup(s);
  return { value: o.turned, found: o.A };
};
const usual = outcomeOf(NORMAL);
const USUAL_ANGLE = (() => {
  const b = readyBench(NORMAL);
  return [reflectedAt(b, 'reflectAC'), reflectedAt(b, 'reflectAB')] as const;
})();
/** 1 mm off the axis is too little to see: it is drawn this many times larger (the text says so) */
const DRAWN = 5;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The bench at a moment of the test, 0 … 1; below 0 it is the usual one, before the question. */
function pose(id: string, k: number): Partial<RunState> {
  const s = setup(id);
  // the change comes first, in view; then the telescope goes from one image to the other
  const c = ramp(k, 0.02, 0.25);
  const go = ramp(k, 0.34, 0.86);
  const hidden = {
    ...s.hidden,
    A: mix(NORMAL.hidden.A, s.hidden.A, c),
    n: mix(NORMAL.hidden.n, s.hidden.n, c),
  };
  const b = readyBench({ ...s, hidden, table: s.table * c });
  const from = reflectedAt(b, 'reflectAC');
  b.turnTable(s.slip * ramp(k, 0.5, 0.56));
  b.setTelescope(mix(from, reflectedAt(b, 'reflectAB'), go));
  return {
    spectro: b,
    whatIf: {
      usual: USUAL_ANGLE,
      swept: k < 0.3 ? null : [from, mix(from, reflectedAt(b, 'reflectAB'), go)],
      A: hidden.A,
      size: 1,
      tint: id === 'glass' && c > 0.5 ? '#ff9f45' : undefined,
      water: 0,
      offCentre: id === 'centre' ? (DRAWN * c) / 1000 : 0,
    },
  };
}

export default createWhatIf<RunState>({
  useExpT,
  prefix: 'curious.i',
  Scene: WhatIfBench,
  fov: FOV,
  useRun,
  listen,
  bench: (id) => ({
    ...pose(id, 0),
    camera: id === 'centre' ? 'whatIfScale' : 'whatIf',
    magnify: false,
    found: {},
  }),
  play: (id, end) => overTime(8500, (k) => useRun.setState(pose(id, k)), end),
  settle: (id) => useRun.setState(pose(id, 1)),
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: usual.value.toFixed(0) },
  value: { unit: '°', digits: 1 },
  found: { unit: '°', digits: 1 },
});
