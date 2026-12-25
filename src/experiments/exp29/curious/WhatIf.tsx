/** The "What if…?" tests of Experiment 29 (src/ui/WhatIfShell.tsx, D94): the jet comes down, θ–t. */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  act,
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf29';
import { STEAM_PARAMS } from '../../../sim/steamParams';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.peak,
    found: o.L / 1e6,
    curve: {
      points: o.curve.map((p) => ({ x: p.t, y: p.theta })),
      mark: { x: o.peakT, y: o.peak },
    },
  };
}

function bench(id: string): Partial<RunState> {
  const s = setup(id);
  return {
    lab: readyLab(s),
    script: (lab) => act(lab, s),
    drip: s.from === 'boilingWater',
    running: false,
    speed: 1,
    // the strong flame shows at the generator, the rest at the calorimeter
    camera: s.flame === NORMAL.flame ? 'jacket' : 'overview',
    zoom: false,
    eyeOffset: 0,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    tubeDeep: true,
    calAt: 'jacket',
    riders: [0, 0, 0, 0],
    pouring: false,
    stirUntil: -1,
    hudTick: 0,
  };
}

/** lab time spent at the generator, s */
const GENERATOR_S = 25;

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench,
  play: (id, end) => {
    const { lab } = useRun.getState();
    const { jet, flame } = setup(id);
    const strong = flame !== NORMAL.flame;
    // the strong flame first: water spurts from the pressure tube
    useRun.setState({ camera: strong ? 'generator' : 'tip' });
    const stopJet = overTime(
      1500,
      (k) => lab.setJet(STEAM_PARAMS.jetStart + (jet - STEAM_PARAMS.jetStart) * k),
      () => useRun.setState({ running: true, speed: 10, stirUntil: Infinity }),
    );
    const stopWatch = useRun.subscribe((r) => {
      if (r.camera === 'generator' && r.hudTick >= GENERATOR_S) useRun.setState({ camera: 'tip' });
      if (r.running && r.hudTick >= WATCH_S) end();
    });
    return () => {
      stopJet();
      stopWatch();
    };
  },
  settle: (id) => {
    const { lab } = useRun.getState();
    while (lab.state.t < WATCH_S) {
      act(lab, setup(id));
      lab.step();
    }
    useRun.setState({ running: false, speed: 1, stirUntil: -1, camera: 'jacket' });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: NORMAL.theta1.toFixed(1), b: usual.value.toFixed(1) },
  value: { unit: '°C', digits: 1 },
  found: { unit: '× 10⁶ J kg⁻¹', digits: 2 },
  graph: { x: 't / s', y: 'θ / °C', now: (r) => r.hudTick },
});
