/**
 * Sheet 35's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the route through the balances: circuit (a)
 * twice, rewire to (b), twice, the ratios by hand, then for each R₀ the driver and a pair.
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyGraph,
  emptyProcedure,
  emptyReadings,
  emptyRatios,
  emptyTrial,
  plan,
  plannedTrials,
  useGame,
  addMistake,
  type StageSnapshot,
} from './game';
import { createFlow } from '../../engine/flow';
import { emptyViva } from '../../engine/viva';
import { STAGE_IDS, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { notifyNextTrial, setAutoRun } from './trials';
import { resetNotices, resetWatch } from './driver';
import { resetRetry } from './readings';

const RUN_KEYS = ['placed', 'wires', 'pack', 'boxIn', 'r0Plugs'] as const;

function takeSnapshot(): StageSnapshot {
  const run = useRun.getState();
  const g = useGame.getState();
  return {
    lab: run.lab.snapshot(),
    run: Object.fromEntries(RUN_KEYS.map((k) => [k, structuredClone(run[k])])),
    game: structuredClone({
      readings: g.readings,
      procedure: g.procedure,
      mistakes: g.mistakes,
      setupTried: g.setupTried,
      ratios: g.ratios,
      graph: g.graph,
      calc: g.calc,
      viva: g.viva,
    }),
  };
}

/** After a balance: the next stage of the route. */
function afterBalance(): StageId {
  const g = useGame.getState();
  const done = g.readings.trials.length;
  if (done >= plannedTrials(g)) return 'graph';
  useGame.setState({
    readings: {
      ...g.readings,
      trials: [...g.readings.trials, emptyTrial(done, g.procedure.pairs)],
    },
  });
  notifyNextTrial(done);
  const p = plan(g);
  const next = p[done]!;
  const prev = p[done - 1]!;
  if (next.method === 'b' && prev.method === 'a') return 'rewire';
  if (next.method === 'g' && prev.method === 'b') return 'ratios';
  if (next.method === 'g' && next.q === 'C') return 'power';
  return 'balance';
}

const created = createFlow<StageId, StageSnapshot>({
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  take: takeSnapshot,
  restore: (snap) => {
    useRun.getState().lab.restore(snap.lab);
    useRun.setState({
      ...(structuredClone(snap.run) as object),
      holdFor: null,
      tapLeft: null,
      wireFrom: null,
      endSides: { A: 0, B: 0 },
    });
    useGame.setState(structuredClone(snap.game));
    resetWatch();
  },
  onEnter: (mod) => {
    const lab = useRun.getState().lab;
    lab.press(false);
    useGame.setState({ reading: null });
    useRun.setState({
      camera: mod.camera as never,
      running: true,
      holdFor: null,
      tapLeft: null,
      wireFrom: null,
      endSides: { A: 0, B: 0 },
    });
    resetWatch();
    resetNotices();
    resetRetry();
  },
  afterStage: () => {
    for (const t of useRun.getState().lab.mistakes()) addMistake(t);
  },
  next: (stage) => {
    if (stage === 'balance') return afterBalance();
    if (stage === 'rewire' || stage === 'power') return 'balance';
    return undefined;
  },
  resetAttempt: (seed) => {
    useRun.getState().reset(seed);
    useGame.setState({
      readings: emptyReadings(),
      procedure: emptyProcedure(),
      mistakes: [],
      setupTried: [],
      ratios: emptyRatios(),
      graph: emptyGraph(),
      calc: emptyCalc(),
      viva: emptyViva(),
      record: null,
      saved: null,
      notice: null,
      confirm: null,
    });
  },
  mode: () => useSettings.getState().mode,
});

const skipToRaw = created.skipTo;
export const flow = { ...created };

/** "Skip to" by auto-fill takes every pair (no stop offer); see trials.ts. */
flow.skipTo = async (target) => {
  setAutoRun(true);
  try {
    await skipToRaw(target);
  } finally {
    setAutoRun(false);
  }
};

export const { enterStage, nextStage, restartStage, redoFrom, toggleHint, startAttempt, skipTo } =
  flow;
