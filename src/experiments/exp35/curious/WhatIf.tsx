/**
 * The "What if…?" tests of Experiment 35 (src/ui/WhatIfShell.tsx, D94): the jockey tries the wire
 * from A to B, the graph shows where the needle goes, then comes the fine balance.
 */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  TAPS,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf35';
import { POT_PARAMS } from '../../../sim/potParams';
import { COILS } from '../actions';
import { Scene } from '../scene/Scene';
import { FOV, type CameraPresetId } from '../scene/cameras';
import { SETUP_ITEMS, jockeyOnWire, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { SHEET_WIRES } from '../wiring';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome & { l: number } {
  const o = runSetup(s);
  return {
    l: o.l1,
    value: o.l1,
    found: o.ratio,
    curve: {
      points: o.curve.map((p) => ({ x: p.x, y: p.uA })),
      mark: { x: o.l1, y: 0 },
    },
  };
}

/** The view that holds the galvanometer and the jockey at this place. */
function camera(cm: number): CameraPresetId {
  const { x } = jockeyOnWire(cm, 0);
  return Math.abs(x) < 0.2 ? 'needleM' : x < 0 ? 'needleL' : 'needleR';
}

/** One look or touch after the other; ms each. */
interface Step {
  ms: number;
  do: () => void;
}

const lab = () => useRun.getState().lab;
/** Lifted to x, then down. */
function touch(x: number): void {
  lab().press(false);
  lab().moveJockey(x);
  lab().press(true);
}

function steps(id: string): Step[] {
  const { l } = outcomeOf(setup(id));
  return [
    { ms: 1500, do: () => useRun.setState({ running: true }) },
    ...TAPS.map((x) => ({
      ms: 850,
      do: () => {
        useRun.setState({ camera: 'wire', whatIf: { far: x } });
        touch(x);
      },
    })),
    // close to the needle, k₂ closed: a little to the left, to the right, there
    {
      ms: 1500,
      do: () => {
        lab().press(false);
        lab().moveJockey(l - 4);
        lab().setShortProtect(true);
        useRun.setState({ camera: camera(l), whatIf: { far: POT_PARAMS.wireCm } });
      },
    },
    { ms: 1000, do: () => touch(l - 4) },
    { ms: 1000, do: () => touch(l + 4) },
    { ms: 2200, do: () => touch(l) },
  ];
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
    camera: 'overview',
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    wires: SHEET_WIRES.a.slice(),
    wireFrom: null,
    diagram: false,
    holdFor: null,
    tapLeft: null,
    pack: setup(id).pack,
    boxIn: setup(id).R0 > 0,
    // the one 5 Ω plug out
    r0Plugs: COILS.map((c) => c === setup(id).R0),
    whatIf: { far: 0 },
    hudTick: 0,
  }),
  play: (id, end) => {
    const all = steps(id);
    const total = all.reduce((a, s) => a + s.ms, 0);
    let next = 0;
    let from = 0;
    return overTime(
      total,
      (k) => {
        for (; next < all.length && k * total >= from; next++) {
          all[next]!.do();
          from += all[next]!.ms;
        }
      },
      end,
    );
  },
  settle: (id) => {
    const { l } = outcomeOf(setup(id));
    const at = readyLab(setup(id));
    at.setShortProtect(true);
    at.moveJockey(l);
    at.press(true);
    useRun.setState({
      lab: at,
      running: false,
      camera: camera(l),
      whatIf: { far: POT_PARAMS.wireCm },
    });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { l: usual.value.toFixed(0) },
  value: { unit: 'cm', digits: 0 },
  found: { unit: '', digits: 2 },
  graph: { x: 'l / cm', y: 'I / µA', now: (r) => r.whatIf?.far ?? 0 },
});
