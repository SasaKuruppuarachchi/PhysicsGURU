/**
 * Sheet 37's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the loop of the readings: set R, balance,
 * and again until the table.
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyGraph,
  emptyProcedure,
  emptyReadings,
  emptyTable,
  emptyTrial,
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

const RUN_KEYS = ['placed', 'wires'] as const;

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
      table: g.table,
      graph: g.graph,
      calc: g.calc,
      viva: g.viva,
    }),
  };
}

/** After a balance: set the next R, or on to the table. */
function afterBalance(): StageId {
  const g = useGame.getState();
  const done = g.readings.trials.length;
  if (done >= plannedTrials(g)) return 'table';
  useGame.setState({ readings: { ...g.readings, trials: [...g.readings.trials, emptyTrial()] } });
  notifyNextTrial(done);
  return 'setR';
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
      lastTouchLoad: null,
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
      lastTouchLoad: null,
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
    return undefined;
  },
  resetAttempt: (seed) => {
    useRun.getState().reset(seed);
    useGame.setState({
      readings: emptyReadings(),
      procedure: emptyProcedure(),
      mistakes: [],
      setupTried: [],
      table: emptyTable(),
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

/** "Skip to" by auto-fill takes every reading (no stop offer); see trials.ts. */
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
