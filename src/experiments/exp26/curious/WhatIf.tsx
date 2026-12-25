/** The "What if…?" tests of Experiment 26 (src/ui/WhatIfShell.tsx, D94): the sample falls, then θ–t. */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf26';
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
    found: o.S,
    curve: {
      points: o.curve.map((p) => ({ x: p.t, y: p.theta })),
      mark: { x: o.peakT, y: o.peak },
    },
  };
}

function bench(id: string): Partial<RunState> {
  return {
    lab: readyLab(setup(id)),
    running: false,
    speed: 10,
    camera: 'transfer',
    zoom: null,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    lidOpen: true,
    calorimeterAt: 'stand',
    stopperOpen: 0,
    pieces: { where: 'heater', progress: 0 },
    stirUntil: -1,
    pouring: false,
    beakerTilt: 0,
    stopwatchStart: 0,
    nextMark: null,
    atMark: false,
    boilT: 0,
    showInside: true,
    hudTick: 0,
  };
}

/** The sample is in the water, and the lab's time runs. */
function land({ fall, stirred }: Setup): void {
  useRun.getState().lab.transfer(fall);
  useRun.setState({
    pieces: { where: 'calorimeter', progress: 1 },
    lidOpen: false,
    // the cork goes back, out of the way of the water
    stopperOpen: 0,
    stirUntil: stirred ? Infinity : -1,
    camera: 'calorimeter',
    running: true,
  });
}

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench,
  play: (id, end) => {
    useRun.setState({ stopperOpen: 1 });
    // a slow fall is seen to be slow, without the whole wait
    const stopFall = overTime(
      1100 + Math.min(4500, setup(id).fall * 220),
      (k) => useRun.setState({ pieces: { where: 'falling', progress: k } }),
      () => land(setup(id)),
    );
    const stopWatch = useRun.subscribe((r) => {
      if (r.running && r.hudTick >= WATCH_S) end();
    });
    return () => {
      stopFall();
      stopWatch();
    };
  },
  settle: (id) => {
    const { lab } = useRun.getState();
    if (lab.state.sampleLocation === 'heater') land(setup(id));
    while (lab.state.t < WATCH_S) {
      if (setup(id).stirred) lab.stir();
      lab.step();
    }
    useRun.setState({ running: false });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: NORMAL.hidden.initialWaterTemp.toFixed(1), b: usual.value.toFixed(1) },
  value: { unit: '°C', digits: 1 },
  found: { unit: 'J kg⁻¹ K⁻¹', digits: 0 },
  graph: { x: 't / s', y: 'θ / °C', now: (r) => r.hudTick },
});
