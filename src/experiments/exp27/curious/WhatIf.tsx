/** The "What if…?" tests of Experiment 27 (src/ui/WhatIfShell.tsx, D94): one cooling, then θ–t. */
import { createWhatIf, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  AT_S,
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  START_C,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf27';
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
    value: o.temp,
    found: o.S,
    curve: {
      points: o.curve.map((p) => ({ x: p.t / 60, y: p.temp })),
      mark: { x: AT_S / 60, y: o.temp },
    },
  };
}

/** the lab's time when the clock starts */
const start = { t: 0 };

function bench(id: string): Partial<RunState> {
  const lab = readyLab(setup(id));
  start.t = lab.state.t;
  return {
    lab,
    running: false,
    speed: 30,
    // the fan is in the picture when the test is about it
    camera: id === 'fan' ? 'wind' : 'inside',
    zoom: false,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    calorimeterAt: 'stand',
    thermoIn: true,
    pouring: false,
    stopwatchStart: null,
    atMark: false,
    // the paint is on the outside
    showInside: id !== 'black',
    hudTick: lab.state.t,
  };
}

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench,
  play: (_, end) => {
    useRun.setState({ running: true });
    return useRun.subscribe((r) => {
      if (r.running && r.lab.state.t - start.t >= WATCH_S) end();
    });
  },
  settle: () => {
    const { lab } = useRun.getState();
    while (lab.state.t - start.t < WATCH_S) lab.step();
    lab.setFan(0);
    useRun.setState({ running: false });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: START_C, b: usual.value.toFixed(1), m: AT_S / 60 },
  value: { unit: '°C', digits: 1 },
  found: { unit: 'J kg⁻¹ K⁻¹', digits: 0 },
  graph: { x: 't / min', y: 'θ / °C', now: (r) => (r.lab.state.t - start.t) / 60 },
});
