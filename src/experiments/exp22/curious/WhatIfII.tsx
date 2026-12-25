/** The "What if…?" tests of Experiment 22(ii) (src/ui/WhatIfShell.tsx, D94): the virtual image moves,
 * and pin B is moved until its image in the mirror stands there too. */
import { createWhatIf, overTime } from '../../../ui/WhatIfShell';
import { ramp } from '../../../apparatus/film';
import {
  CHANGES,
  compare,
  NORMAL,
  readyBench,
  runSetup,
  type ChangeId,
  type Setup22ii,
} from '../../../sim/whatIf22ii';
import { LENS_AT } from '../../../sim/whatIf22i';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';
import { WhatIfBench } from './Bench';
import { viewOf } from './viewOf';

const setup = (id: string): Setup22ii => CHANGES[id as ChangeId];
const outcomeOf = (s: Setup22ii) => {
  const o = runSetup(s);
  return { value: o.v, found: o.f };
};
const usual = outcomeOf(NORMAL);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const MS = 7000;

/** The bench at a moment of the test, 0 … 1 (0: the usual one, before the question). */
function pose(id: string, k: number): Partial<RunState> {
  const s = setup(id);
  // the change comes first, then pin B is moved
  const c = ramp(k, 0.04, 0.45);
  // a lens is changed by its power 1/f: it passes through a flat glass on the way to a convex one
  const power = mix(1 / NORMAL.f, 1 / s.f, id === 'two' ? ramp(k, 0.38, 0.5) : c);
  const f = Math.abs(power) < 1e-6 ? 1e6 : 1 / power;
  const now: Setup22ii = {
    kind: f < 0 ? 'convex' : 'concave',
    f,
    u: mix(NORMAL.u, s.u, c),
    x: mix(NORMAL.x, s.x, c),
    push: s.push * ramp(k, 0.04, 0.25),
  };
  const b = readyBench(now);
  const matched = b.state.pinB!;
  b.setPinB(mix(readyBench(NORMAL).state.pinB!, matched, ramp(k, 0.5, 0.88)));
  const image = b.image().at;
  const worked = LENS_AT + runSetup(s).v;
  return {
    bench: b,
    card: null,
    camera: viewOf(id === 'convex' || id === 'mirror' ? 'row' : 'near'),
    placed: Object.fromEntries(SETUP_ITEMS.map((i) => [i, true])) as Record<SetupItem, boolean>,
    whatIf: {
      show: 'virtual',
      image: true,
      eye: false,
      half: 0,
      thick: 1,
      second: id === 'two' ? ramp(k, 0.04, 0.4) : 0,
      gone: [],
      usual: LENS_AT + usual.value,
      // with the mirror pushed, the distance worked out is not where the image is
      changed: s.push
        ? k < 0.88
          ? null
          : mix(LENS_AT, worked, ramp(k, 0.88, 0.97))
        : k < 0.04
          ? null
          : image,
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
  bench: (id) => pose(id, 0),
  play: (id, end) => overTime(MS, (k) => useRun.setState(pose(id, k)), end),
  settle: (id) => useRun.setState(pose(id, 1)),
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { u: NORMAL.u, v: usual.value.toFixed(1) },
  value: { unit: 'cm', digits: 1 },
  found: { unit: 'cm', digits: 1 },
});
