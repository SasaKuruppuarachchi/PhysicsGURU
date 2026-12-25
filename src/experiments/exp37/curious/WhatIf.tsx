/**
 * The "What if…?" tests of Experiment 37 (src/ui/WhatIfShell.tsx, D94): the balance with 5 Ω across
 * the cell, then with more and more in the box, and the graph of l against R grows with it.
 */
import { createWhatIf, overTime, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  ASKED,
  balance,
  BOX,
  CHANGES,
  compare,
  NORMAL,
  readyLab,
  runSetup,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf37';
import { Scene } from '../scene/Scene';
import { FOV, type CameraPresetId } from '../scene/cameras';
import { SETUP_ITEMS, jockeyOnWire, type SetupItem } from '../scene/layout';
import { useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { SHEET_WIRES } from '../wiring';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.l,
    found: o.r,
    curve: {
      points: o.readings.map((p) => ({ x: p.R, y: p.l })),
      mark: { x: ASKED, y: o.l },
    },
  };
}

/** The view that holds the galvanometer and the jockey at this place. */
function camera(cm: number): CameraPresetId {
  const { x } = jockeyOnWire(cm, 0);
  return Math.abs(x) < 0.2 ? 'needleM' : x < 0 ? 'needleL' : 'needleR';
}

/** One look or touch after the other; ms each. `run` is called as the step goes on, 0 … 1. */
interface Step {
  ms: number;
  do: () => void;
  run?: (k: number) => void;
}

const lab = () => useRun.getState().lab;
/** Lifted to x, then down. */
function touch(x: number): void {
  lab().press(false);
  lab().moveJockey(x);
  lab().press(true);
}
const show = (p: Partial<NonNullable<RunState['whatIf']>>) =>
  useRun.setState((r) => ({ whatIf: { far: 0, secondCell: false, ...r.whatIf, ...p } }));

function steps(id: string): Step[] {
  const s = setup(id);
  const near = (d: number) => touch(balance(lab()) + d);
  let done = 0;
  return [
    {
      ms: 1700,
      do: () => useRun.setState({ running: true, camera: id === 'driver' ? 'overview' : 'box' }),
    },
    {
      ms: 1400,
      do: () => {
        lab().moveJockey(balance(lab()) - 8);
        useRun.setState({ camera: camera(balance(lab())) });
      },
    },
    { ms: 900, do: () => near(-8) },
    { ms: 900, do: () => near(8) },
    { ms: 1300, do: () => near(0) },
    // k₁ stays closed: the needle leaves the zero by itself, in a few seconds instead of minutes
    ...(s.before
      ? [
          {
            ms: 5000,
            do: () => {},
            run: (k: number) => {
              const n = Math.round((k * s.before - done) / lab().dt);
              for (let i = 0; i < n; i++) lab().step();
              done += n * lab().dt;
            },
          },
          { ms: 1300, do: () => near(0) },
        ]
      : []),
    ...BOX.map((R, i) => ({
      ms: 850,
      do: () => {
        show({ far: R });
        if (i === 0) return useRun.setState({ camera: 'wire' });
        lab().setBoxTo(R);
        near(0);
      },
    })),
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
    wires: [
      ...SHEET_WIRES,
      ...(id === 'side'
        ? [
            { a: 'L2.+', b: 'L.+' },
            { a: 'L2.-', b: 'L.-' },
          ]
        : []),
    ],
    wireFrom: null,
    diagram: false,
    holdFor: null,
    tapLeft: null,
    whatIf: { far: 0, secondCell: id === 'side' },
    hudTick: 0,
  }),
  play: (id, end) => {
    const all = steps(id);
    const total = all.reduce((a, s) => a + s.ms, 0);
    let now = -1;
    let from = 0;
    return overTime(
      total,
      (k) => {
        const ms = k * total;
        while (now + 1 < all.length && ms >= from + (all[now]?.ms ?? 0)) {
          all[now]?.run?.(1);
          from += all[now]?.ms ?? 0;
          all[++now]!.do();
        }
        all[now]!.run?.((ms - from) / all[now]!.ms);
      },
      end,
    );
  },
  // back at the balance that was asked for
  settle: (id) => {
    const at = readyLab(setup(id));
    at.advance(setup(id).before);
    const l = balance(at);
    at.moveJockey(l);
    at.press(true);
    show({ far: BOX.at(-1)! });
    useRun.setState({ lab: at, running: false, camera: camera(l) });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { l: usual.value.toFixed(0) },
  value: { unit: 'cm', digits: 0 },
  found: { unit: 'Ω', digits: 1 },
  graph: { x: 'R / Ω', y: 'l / cm', now: (r) => r.whatIf?.far ?? 0 },
});
