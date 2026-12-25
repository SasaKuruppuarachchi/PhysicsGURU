/** The "What if…?" tests of Experiment 22(i) (src/ui/WhatIfShell.tsx, D94): the real image moves,
 * and the search pin goes to it. */
import { createWhatIf, overTime } from '../../../ui/WhatIfShell';
import { ramp } from '../../../apparatus/film';
import {
  CHANGES,
  compare,
  LENS_AT,
  NORMAL,
  readyBench,
  runSetup,
  type ChangeId,
  type Setup22,
} from '../../../sim/whatIf22i';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';
import { WhatIfBench } from './Bench';
import { viewOf } from './viewOf';

const setup = (id: string): Setup22 => CHANGES[id as ChangeId];
const outcomeOf = (s: Setup22) => {
  const o = runSetup(s);
  return { value: o.v, found: o.f };
};
const usual = outcomeOf(NORMAL);
const PIN_AT = readyBench(NORMAL).state.search!;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const MS: Record<ChangeId, number> = {
  strong: 6500,
  swap: 6500,
  window: 6500,
  half: 6500,
  still: 10500,
};

/** The bench at a moment of the test, 0 … 1 (0: the usual one, before the question). */
function pose(id: string, k: number): Partial<RunState> {
  const s = setup(id);
  // the change comes first, then the pin is moved to where the image is now
  const c = ramp(k, 0.04, 0.45);
  const p = ramp(k, 0.5, 0.88);
  const far = id === 'window';
  const b = readyBench({
    ...NORMAL,
    f: mix(NORMAL.f, s.f, c),
    u: far ? NORMAL.u : mix(NORMAL.u, s.u, c),
  });
  const image = b.image().at;
  // the pin is lent forward at once where nobody moves the eye
  const pin =
    id === 'still' ? mix(PIN_AT, PIN_AT - s.short, ramp(k, 0.03, 0.14)) : mix(PIN_AT, image, p);
  b.setSearch(far && k > 0.12 ? null : pin);
  if (id === 'still') {
    const t = Math.max(0, Math.min(1, (k - 0.44) / 0.34));
    b.setEye(Math.sin(t * 4 * Math.PI) * 0.9);
  }
  const card = far && k > 0.12 ? mix(LENS_AT - 24, LENS_AT - runSetup(s).v, p) : null;
  return {
    bench: b,
    card,
    camera: viewOf(far ? 'card' : 'row'),
    placed: Object.fromEntries(SETUP_ITEMS.map((i) => [i, true])) as Record<SetupItem, boolean>,
    whatIf: {
      show: card === null ? 'real' : 'rough',
      image: card === null,
      eye: id === 'still' && k > 0.16 && k < 0.8,
      half: s.half ? c : 0,
      thick: id === 'strong' ? mix(1, 1.7, c) : 1,
      second: 0,
      gone: far && k > 0.1 ? ['mirror', 'object', 'screen', 'search'] : ['mirror'],
      usual: LENS_AT - usual.value,
      changed:
        k < 0.04 ? null : far ? (card ?? null) : id === 'still' ? (k < 0.14 ? null : pin) : image,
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
  bench: (id) => pose(id, 0),
  play: (id, end) => overTime(MS[id as ChangeId], (k) => useRun.setState(pose(id, k)), end),
  settle: (id) => useRun.setState(pose(id, 1)),
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { u: NORMAL.u, v: usual.value.toFixed(1) },
  value: { unit: 'cm', digits: 1 },
  found: { unit: 'cm', digits: 1 },
});
