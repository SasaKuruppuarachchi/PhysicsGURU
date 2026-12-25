/**
 * The "What if…?" tests of Experiment 25 (src/ui/WhatIfShell.tsx, D94): the bath warms the gas from 30
 * to 80 °C and somebody keeps the mercury at P, or does not. h against θ.
 */
import { createWhatIf, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  arrived,
  CHANGES,
  compare,
  FROM_C,
  NORMAL,
  readyLab,
  runSetup,
  tend,
  TO_C,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf25';
import { Scene } from '../scene/Scene';
import { FOV, type CameraPresetId } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

/** what the student sees first: the part that is not as usual */
const FIRST: Record<ChangeId, CameraPresetId> = {
  more: 'baro',
  bigger: 'bath',
  hills: 'baro',
  untouched: 'manometer',
  half: 'bath',
  wet: 'bath',
};
/** then the mercury; the wider view where M goes high */
const THEN: Record<ChangeId, CameraPresetId> = {
  more: 'baro',
  bigger: 'manometer',
  hills: 'baro',
  untouched: 'manometer',
  half: 'manometer',
  wet: 'baro',
};
/** the first part is watched for this long, ms */
const FIRST_MS = 2500;

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  const top = o.curve[o.curve.length - 1]!;
  return {
    value: o.h,
    found: o.gamma,
    curve: {
      points: o.curve.map((p) => ({ x: p.theta, y: p.h })),
      mark: { x: top.theta, y: top.h },
    },
  };
}

function bench(id: string): Partial<RunState> {
  return {
    lab: readyLab(setup(id)),
    running: false,
    speed: 60,
    stirOn: false,
    camera: FIRST[id as ChangeId],
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    zoom: null,
    bulbHalf: id === 'half',
    // twice the volume
    bulbScale: id === 'bigger' ? Math.cbrt(2) : 1,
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
    const t0 = performance.now();
    let raf = 0;
    useRun.setState({ running: true });
    const tick = () => {
      const { lab, camera } = useRun.getState();
      if (arrived(lab)) return end();
      tend(lab, setup(id));
      const then = THEN[id as ChangeId];
      if (camera !== then && performance.now() - t0 > FIRST_MS) useRun.setState({ camera: then });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  },
  settle: (id) => {
    const { lab } = useRun.getState();
    while (!arrived(lab)) {
      tend(lab, setup(id));
      lab.advance(1);
    }
    if (setup(id).levelled) lab.setLimb(lab.limbForMark());
    lab.setFlame('off');
    useRun.setState({ running: false, camera: THEN[id as ChangeId] });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: FROM_C, b: TO_C, h: usual.value.toFixed(0) },
  value: { unit: 'mm', digits: 0 },
  found: { unit: '°C⁻¹', digits: 4 },
  graph: { x: 'θ / °C', y: 'h / mm', now: (r) => r.lab.gasTemp },
});
