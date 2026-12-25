/** The "What if…?" tests of Experiment 28 (src/ui/WhatIfShell.tsx, D94): the ice goes in, then θ–t. */
import { createWhatIf, type WhatIfOutcome } from '../../../ui/WhatIfShell';
import {
  CHANGES,
  compare,
  EVERY_S,
  NORMAL,
  putIn,
  readyLab,
  runSetup,
  runToEnd,
  WATCH_S,
  type ChangeId,
  type Setup,
} from '../../../sim/whatIf28';
import { Scene } from '../scene/Scene';
import { FOV } from '../scene/cameras';
import { SETUP_ITEMS, type SetupItem } from '../scene/layout';
import { NO_PIECE, useRun, type RunState } from '../run';
import { listen } from '../sounds';
import { useExpT } from '../i18n';

const setup = (id: string): Setup => CHANGES[id as ChangeId];

function outcomeOf(s: Setup): WhatIfOutcome {
  const o = runSetup(s);
  return {
    value: o.low,
    found: o.L / 1e5,
    curve: {
      points: o.curve.map((p) => ({ x: p.t, y: p.theta })),
      mark: { x: o.lowT, y: o.low },
    },
  };
}

function bench(id: string): Partial<RunState> {
  return {
    lab: readyLab(setup(id)),
    running: false,
    speed: 30,
    camera: 'inside',
    zoom: false,
    placed: Object.fromEntries(SETUP_ITEMS.map((k) => [k, true])) as Record<SetupItem, boolean>,
    calorimeterAt: 'supports',
    thermoIn: true,
    pouring: false,
    stirUntil: -1,
    held: NO_PIECE,
    lowering: false,
    showInside: true,
    showPour: false,
    hudTick: 0,
  };
}

/** a piece is lifted out of the bowl this long before it goes in, s of lab time (0.8 s to look at) */
const CARRY_S = 24;

const usual = outcomeOf(NORMAL);

export default createWhatIf<RunState>({
  useExpT,
  Scene,
  fov: FOV,
  useRun,
  listen,
  bench,
  play: (id, end) => {
    const s = setup(id);
    const water = s.melted === 1;
    let turn = 0;
    let raf = 0;
    const lift = () =>
      useRun.setState(
        water
          ? { showPour: true }
          : { held: { phase: 'above', t: 0, blotted: true, height: 0.04 } },
      );
    lift();
    const t0 = performance.now();
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { lab, held, running } = useRun.getState();
      // the first piece is carried over while the lab's time stands still
      if (!running && performance.now() - t0 < 900) return;
      if (turn < s.times && lab.state.t >= turn * EVERY_S - 1e-9) {
        putIn(lab, s);
        turn++;
        // the beaker goes on pouring until the last turn
        useRun.setState({ held: NO_PIECE, showPour: water && turn < s.times, running: true });
      } else if (
        turn < s.times &&
        lab.state.t >= turn * EVERY_S - CARRY_S &&
        held.phase === 'none' &&
        !water
      )
        lift();
      // the last ice has gone: close the wall, so that dew on the outside can be seen
      if (turn === s.times && lab.state.pieces.length === 0 && lab.state.dewMass > 0)
        useRun.setState({ showInside: false });
      if (lab.state.t >= WATCH_S) end();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  },
  settle: (id) => {
    // skipped at any moment: the same run again, to its end
    const lab = readyLab(setup(id));
    runToEnd(lab, setup(id));
    useRun.setState({
      lab,
      running: false,
      held: NO_PIECE,
      showPour: false,
      showInside: lab.state.dewMass === 0,
    });
  },
  usual,
  outcome: (id) => outcomeOf(setup(id)),
  compare,
  vars: { a: NORMAL.start, b: usual.value.toFixed(1), n: NORMAL.times * NORMAL.piece * 1000 },
  value: { unit: '°C', digits: 1 },
  found: { unit: '×10⁵ J kg⁻¹', digits: 2 },
  graph: { x: 't / s', y: 'θ / °C', now: (r) => r.lab.state.t },
});
