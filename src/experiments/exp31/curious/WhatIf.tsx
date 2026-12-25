/** The "What if…?" tests of Experiment 31 (src/ui/WhatIfShell.tsx, D94): steam comes, θ₃–t. */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  TAP,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf31';
import { Scene } from '../scene/Scene';
import { FOV, type CameraPresetId } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

/** where the change shows: before the question is answered, and as the test begins */
const LOOK: Partial<Record<string, [CameraPresetId, CameraPresetId]>> = {
  flow: ['tank', 'tank'],
  flame: ['overview', 'generator'],
};

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.t3,
    found: o.k,
    curve: {
      points: o.curve.map((p) => ({ x: p.t / 60, y: p.theta })),
      mark: { x: WATCH_S / 60, y: o.t3 },
    },
  };
}

function bench(id: string): Partial<RunState> {
  const s = setup(id);
  const lab = readyLab(s);
  // the student sees the tank go up
  lab.setHead(NORMAL.head);
  return {
    lab,
    playing: true,
    steelRod: s.k !== NORMAL.k,
    running: false,
    speed: 1,
    camera: LOOK[id]?.[0] ?? 'rod',
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    beakerAt: 'outlet',
    riders: [0, 0, 0, 0],
    calliperAt: -1,
    dTool: null,
    hudTick: 0,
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
  play: (id, end) => {
    const { lab } = useRun.getState();
    const { head } = setup(id);
    useRun.setState({ camera: LOOK[id]?.[1] ?? 'rod' });
    const go = () => useRun.setState({ running: true, speed: 60 });
    let stopTank = () => {};
    if (head === NORMAL.head) go();
    else stopTank = overTime(1800, (k) => lab.setHead(NORMAL.head + (head - NORMAL.head) * k), go);
    const stopWatch = useRun.subscribe((r) => {
      // the change first, then the rod and its thermometers
      if (r.camera !== 'rod' && r.hudTick > WATCH_S / 5) useRun.setState({ camera: 'rod' });
      if (r.hudTick >= WATCH_S) end();
    });
    return () => {
      stopTank();
      stopWatch();
    };
  },
  settle: (id) => {
    const { lab } = useRun.getState();
    if (lab.state.head !== setup(id).head) lab.setHead(setup(id).head);
    while (lab.state.t < WATCH_S) lab.step();
    useRun.setState({ running: false, speed: 1, camera: 'rod' });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: TAP.toFixed(1), b: usual.value.toFixed(1), m: WATCH_S / 60 },
  value: { unit: '°C', digits: 1 },
  found: { unit: 'W m⁻¹ K⁻¹', digits: 0 },
  graph: { x: 't / min', y: 'θ₃ / °C', now: (r) => r.hudTick / 60 },
});
