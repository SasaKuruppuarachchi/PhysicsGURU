/** The "What if…?" tests of Experiment 21(ii) (src/ui/WhatIfShell.tsx, D94): the table is turned until
 * the refracted light turns back, and the telescope follows it. */
import { createWhatIf, overTime } from '../../../ui/WhatIfShell';
import { ramp } from '../../../apparatus/film';
import {
  CHANGES,
  compare,
  findMinimum,
  NORMAL,
  outAt,
  placedBench,
  runSetup,
  type ChangeId,
  type Setup21ii,
} from '../../../sim/whatIf21ii';
import { FOV } from '../scene/cameras';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';
import { WhatIfBench } from './Bench';

const setup = (id: string): Setup21ii => CHANGES[id as ChangeId];
const outcomeOf = (s: Setup21ii) => {
  const o = runSetup(s);
  return { value: o.dm, found: o.n };
};
const usual = outcomeOf(NORMAL);
const turnOf = (s: Setup21ii) => findMinimum(placedBench(s), s.mirrored);
const TURN = turnOf(NORMAL);
const TURNS = new Map(Object.keys(CHANGES).map((id) => [id, turnOf(setup(id))]));
/** the table goes this much too far, so that the image is seen to turn back, degrees */
const PAST = 9;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The bench at a moment of the test, 0 … 1 (0: the usual one, at minimum deviation). */
function pose(id: string, k: number): Partial<RunState> {
  const s = setup(id);
  // the change comes first, in view, while the table goes back to where the prism was placed
  const c = ramp(k, 0.02, 0.26);
  const flipped = s.mirrored && c > 0.5;
  const now: Setup21ii = {
    ...NORMAL,
    mirrored: flipped,
    hidden: {
      ...NORMAL.hidden,
      A: mix(NORMAL.hidden.A, s.hidden.A, c),
      n: mix(NORMAL.hidden.n, s.hidden.n, c),
    },
  };
  const b = placedBench(now);
  const turn = TURNS.get(id)!;
  const past = turn + Math.sign(turn) * PAST;
  // to the minimum and past it, then back to it
  const search = s.search
    ? mix(0, past, ramp(k, 0.3, 0.72)) + (turn - past) * ramp(k, 0.76, 0.92)
    : 0;
  b.turnTable(k < 0.28 ? (flipped ? -TURN : TURN) * (1 - c) : search);
  const out = outAt(b);
  // when the light jumps to the other side the telescope takes its time to follow
  b.setTelescope(s.mirrored ? mix(-usual.value, out, ramp(k, 0.12, 0.3)) : out);
  return {
    spectro: b,
    whatIf: {
      usual: [0, -usual.value],
      swept: k < 0.28 ? null : [0, out],
      A: now.hidden.A,
      size: s.mirrored ? Math.abs(1 - 2 * c) : 1,
      tint: id === 'flint' && c > 0.5 ? '#ff9f45' : undefined,
      light: id === 'violet' && c > 0.5 ? '#7a2cff' : undefined,
      water: id === 'water' ? c : 0,
      offCentre: 0,
    },
  };
}

export default createWhatIf<RunState>({
  useExpT,
  prefix: 'curious.ii',
  Scene: WhatIfBench,
  fov: FOV,
  useRun,
  listen,
  bench: (id) => ({ ...pose(id, 0), camera: 'whatIfBend', magnify: false, found: {} }),
  play: (id, end) =>
    overTime(setup(id).search ? 9500 : 6000, (k) => useRun.setState(pose(id, k)), end),
  settle: (id) => useRun.setState(pose(id, 1)),
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: usual.value.toFixed(1) },
  value: { unit: '°', digits: 1 },
  found: { unit: '', digits: 3 },
});
