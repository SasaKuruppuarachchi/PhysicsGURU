/**
 * The "What if…?" tests of Experiment 34 (src/ui/WhatIfShell.tsx, D94): the bath is heated and l is
 * read at each temperature, then the jockey goes from the first balance point to the last one.
 */
import { createWhatIf, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  Heating,
  LAST,
  NORMAL,
  readyLab,
  ROOM,
  runSetup,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf34';
import { playSteps } from '../../../ui/playSteps';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { useRun, type RunState, type WhatIfBench } from '../run';
import { SHEET_WIRES } from '../wiring';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  const points = o.points.map((p) => ({ x: p.theta, y: p.l }));
  return { value: o.l, found: o.alpha, curve: { points, mark: points[points.length - 1]! } };
}

const patch = (p: Partial<WhatIfBench>) =>
  useRun.setState((s) => ({ whatIf: { ...s.whatIf!, ...p } }));

/** The heating of this test, on the bench's lab. */
const heating = (id: string) => new Heating(useRun.getState().lab, setup(id));

/** The jockey at x: down on the wire, or lifted over it. */
function touch(x: number, down: boolean): void {
  const { lab } = useRun.getState();
  if (!down || lab.state.x !== x) lab.press(false);
  lab.moveJockey(x);
  lab.press(down);
  useRun.setState((s) => ({ ver: s.ver + 1 }));
}

/** At the bridge: the needle at the balance point of the start, then at the one of now. */
function atBridge(first: number, end: () => void): () => void {
  const { lab } = useRun.getState();
  const last = lab.balancePoint()!;
  const same = Math.abs(last - first) < 0.05;
  useRun.setState({ speed: 1 });
  touch(first, false);
  lab.setK1(true);
  lab.setK2(true);
  patch({ follow: true, theta: Infinity });
  return playSteps(
    [
      [1500, () => touch(first, true)],
      [1300, () => !same && touch(first, false)],
      [same ? 0 : 400, () => !same && touch(last, false)],
      [same ? 0 : 500, () => !same && touch(last, true)],
      [1900, () => {}],
    ],
    end,
  );
}

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench: (id) => {
    const s = setup(id);
    const lab = readyLab(s);
    lab.moveJockey(lab.balancePoint()!);
    return {
      lab,
      running: false,
      speed: 60,
      stirOn: false,
      camera: 'overview',
      placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
      wires: [...SHEET_WIRES],
      wireFrom: null,
      diagram: false,
      holdFor: null,
      tapLeft: null,
      scaleZoom: false,
      hudTick: 0,
      whatIf: { longLeads: s.leads > 0, follow: false, theta: 0 },
    };
  },
  play: (id, end) => {
    const heat = heating(id);
    const first = useRun.getState().lab.balancePoint()!;
    let stop = () => {};
    let done = false;
    let seen = 0;
    const step = () => {
      if (done) return;
      done = heat.tick();
      if (heat.points.length > seen) {
        seen = heat.points.length;
        patch({ theta: heat.points[seen - 1]!.theta });
      }
      // out of the frame loop: the store changes the camera and the speed
      if (done) {
        patch({ step: undefined });
        stop = playSteps([[0, () => (stop = atBridge(first, end))]], () => {});
      }
    };
    patch({ step });
    useRun.setState({ camera: 'heat', running: true });
    return () => stop();
  },
  settle: (id) => {
    const lab = readyLab(setup(id));
    useRun.setState({ lab, running: false });
    const heat = heating(id);
    while (!heat.tick());
    lab.moveJockey(lab.balancePoint()!);
    lab.setK1(true);
    lab.setK2(true);
    lab.press(true);
    patch({ follow: true, theta: Infinity, step: undefined });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: {
    a: ROOM.toFixed(1),
    b: LAST,
    m: usual.curve!.points[0]!.y.toFixed(1),
    n: usual.value.toFixed(1),
  },
  value: { unit: 'cm', digits: 1 },
  found: { unit: '× 10⁻³ °C⁻¹', digits: 2 },
  graph: { x: 'θ / °C', y: 'l / cm', now: (r) => r.whatIf?.theta ?? 0 },
});
