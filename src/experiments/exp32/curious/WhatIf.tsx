/**
 * The "What if…?" tests of Experiment 32 (src/ui/WhatIfShell.tsx, D94): one press of the key, and
 * what the milliammeter shows; then the graph of the whole practical.
 */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf32';
import type { ViLab } from '../../../sim/viLab';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  const mark = { x: o.V, y: o.I };
  return {
    value: o.I,
    found: o.r,
    curve: {
      points: [...o.readings.map((p) => ({ x: p.V, y: p.I })), mark].sort((a, b) => a.x - b.x),
      mark,
    },
  };
}

/** The bench's own wires: with two cells, the second goes between the key and the first. */
function benchWires(id: string): RunState['wires'] {
  const wires = setup(id).wires;
  if (id !== 'row') return wires.slice();
  return wires.flatMap((w) =>
    w.b === 'cell.-'
      ? [
          { a: w.a, b: 'cell2.-' },
          { a: 'cell2.+', b: 'cell.-' },
        ]
      : [w],
  );
}

/** Before the key goes down the whole bench is seen, then the milliammeter, ms. */
const LOOK_MS = 1300;
const PRESS_MS = 2600;
/** a long press takes this long to watch, and the needle rests this long at the end, ms */
const LONG_MS = 8000;
const REST_MS = 1800;

function holdFor(lab: ViLab, s: number): void {
  if (!lab.state.keyDown) lab.pressKey(true);
  while (lab.state.log.keyOnRun < s - 1e-9) lab.step();
}

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench: (id) => ({
    lab: readyLab(setup(id)),
    running: false,
    camera: 'all',
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, k !== 'r1' || id !== 'noR1'])) as Record<
      SetupItem,
      boolean
    >,
    wires: benchWires(id),
    wireFrom: null,
    diagram: false,
    whatIf: { secondCell: id === 'row' },
    hudTick: 0,
  }),
  play: (id, end) => {
    const { press } = setup(id);
    const down = Math.max(press * 1000, press > 10 ? LONG_MS : 0);
    const total = PRESS_MS + down + REST_MS;
    return overTime(
      total,
      (k) => {
        const ms = k * total;
        const { lab, camera } = useRun.getState();
        if (ms > LOOK_MS && camera !== 'current') useRun.setState({ camera: 'current' });
        if (ms > PRESS_MS) holdFor(lab, Math.min(1, (ms - PRESS_MS) / down) * press);
      },
      end,
    );
  },
  settle: (id) => {
    holdFor(useRun.getState().lab, setup(id).press);
    useRun.setState({ camera: 'current' });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { i: usual.value.toFixed(0) },
  value: { unit: 'mA', digits: 0 },
  found: { unit: 'Ω', digits: 1 },
  // the line comes when the readings are done, all at once
  graph: { x: 'V / mV', y: 'I / mA', now: () => -Infinity },
});
