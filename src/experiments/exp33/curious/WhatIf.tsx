/**
 * The "What if…?" tests of Experiment 33 (src/ui/WhatIfShell.tsx, D94): the jockey looks for the
 * balance point, and the needle's reading is drawn against its place on the wire.
 */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import { BRIDGE_PARAMS } from '../../../sim/bridgeParams';
import {
  CHANGES,
  compare,
  dragAll,
  dragOnce,
  DRAGGED,
  hunt,
  NORMAL,
  readyBridge,
  runSetup,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf33';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState, type WhatIfBench } from '../run';
import { SHEET_WIRES } from '../wiring';
import { listen } from '../sounds';
import { useExpT } from '../i18n';
import { playSteps, type Step } from '../../../ui/playSteps';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

/** needle divisions as the current they stand for, mA */
const MILLI = 1e3 / BRIDGE_PARAMS.divPerAmp;

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.l,
    found: o.R,
    curve: {
      points: o.curve.map((p) => ({ x: p.x, y: p.needle * MILLI })),
      mark: { x: o.l, y: 0 },
    },
  };
}

const patch = (p: Partial<WhatIfBench>) =>
  useRun.setState((s) => ({ whatIf: { ...s.whatIf!, ...p } }));

/** The jockey at x: down on the wire, or lifted over it. */
function touch(x: number, down: boolean): void {
  const { lab, whatIf } = useRun.getState();
  if (lab.state.x !== x) {
    lab.press(false);
    lab.moveJockey(x);
  }
  lab.press(down);
  useRun.setState((s) => ({ ver: s.ver + 1 }));
  if (down) patch({ reached: Math.max(whatIf!.reached, x) });
}

/** a touch lasts long enough for the needle to come nearly to rest, ms */
const DOWN_MS = 650;
const UP_MS = 260;

function search(s: Setup): Step[] {
  const { lab } = useRun.getState();
  const xs = hunt(lab);
  const steps: Step[] = [
    [
      0,
      () => {
        lab.setK2(true);
        patch({ follow: true });
        touch(xs[0]!, false);
      },
    ],
    [900, () => {}],
  ];
  xs.forEach((x, i) => {
    const last = i === xs.length - 1;
    steps.push(
      [i ? UP_MS : 0, () => touch(x, true)],
      // near the balance the protective resistor is taken out, for a sharper reading
      [last ? 700 : DOWN_MS, () => (last ? lab.setK1(true) : touch(x, false))],
      [last ? 1700 : 0, () => {}],
    );
    if (!last) steps.push([0, () => touch(xs[i + 1]!, false)]);
  });
  return s.drags ? [[500, () => {}], ...steps] : steps;
}

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench: (id) => {
    const s = setup(id);
    const lab = readyBridge(s);
    lab.moveJockey(s.drags ? DRAGGED.from : 10);
    return {
      lab,
      running: true,
      camera: 'overview',
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
      wires: [...SHEET_WIRES],
      wireFrom: null,
      diagram: false,
      holdFor: null,
      tapLeft: null,
      scaleZoom: false,
      hudTick: 0,
      whatIf: { cells: s.cells, swapped: s.boxGap === 'right', follow: false, reached: 0 },
    };
  },
  play: (id, end) => {
    const s = setup(id);
    let stop = () => {};
    const look = () => (stop = playSteps(search(s), end));
    if (!s.drags) look();
    else {
      const { lab } = useRun.getState();
      useRun.setState({ camera: 'scrape' });
      let done = 0;
      stop = overTime(
        90 * s.drags,
        (k) => {
          for (; done < Math.round(k * s.drags); done++) dragOnce(lab);
        },
        () => {
          lab.press(false);
          look();
        },
      );
    }
    return () => stop();
  },
  settle: (id) => {
    const s = setup(id);
    const lab = readyBridge(s);
    dragAll(lab, s.drags);
    lab.moveJockey(lab.balancePoint()!);
    lab.setK1(true);
    lab.setK2(true);
    lab.press(true);
    useRun.setState({ lab, running: false });
    patch({ follow: true, reached: 100 });
  },
  usual: outcomeOf(NORMAL),
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { r: NORMAL.R, p: NORMAL.Rp, l: runSetup(NORMAL).l.toFixed(1) },
  value: { unit: 'cm', digits: 1 },
  found: { unit: 'Ω', digits: 2 },
  graph: { x: 'l / cm', y: 'I / mA', now: (r) => r.whatIf?.reached ?? 0 },
});
