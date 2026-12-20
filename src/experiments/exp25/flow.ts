/**
 * Sheet 25's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the trial loop (bring the bath to the
 * temperature and hold it → set C to P and read M and θ, once for each planned temperature).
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
import { STAGE_IDS, TRIAL_LAST, TRIAL_FIRST, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { notifyNextTrial, setAutoRun } from './trials';
import { resetBathNotices } from './driver';
import { resetRetry } from './readings';

const RUN_KEYS = ['placed', 'stirOn'] as const;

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

const created = createFlow<StageId, StageSnapshot>({
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  take: takeSnapshot,
  restore: (snap) => {
    useRun.getState().lab.restore(snap.lab);
    useRun.setState({ ...(structuredClone(snap.run) as object), heldS: 0, zoom: null });
    useGame.setState(structuredClone(snap.game));
  },
  onEnter: (mod) => {
    useGame.setState({ reading: null });
    useRun.setState({
      camera: mod.camera as never,
      running: true,
      zoom: null,
      // fast-forward only while waiting on the bath
      ...(mod.id !== 'temp' && { speed: 1 }),
      ...(mod.id === 'temp' && { wentAbove: false, heldS: 0 }),
    });
    resetBathNotices();
    resetRetry();
  },
  afterStage: () => {
    for (const t of useRun.getState().lab.mistakes()) addMistake(t);
  },
  next: (stage) => {
    if (stage !== TRIAL_LAST) return undefined;
    const g = useGame.getState();
    const done = g.readings.trials.length;
    if (done >= plannedTrials(g)) return undefined;
    useGame.setState({
      readings: { ...g.readings, trials: [...g.readings.trials, emptyTrial(done)] },
    });
    notifyNextTrial(done);
    return TRIAL_FIRST;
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

/** "Skip to" by auto-fill takes every point (no stop offer); see trials.ts. */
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
