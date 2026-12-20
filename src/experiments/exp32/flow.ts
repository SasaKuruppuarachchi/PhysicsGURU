/**
 * Sheet 32's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the trial loop (one reading stage per point).
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyGraph,
  emptyProcedure,
  emptyReadings,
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
import { resetWatch } from './driver';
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
    useRun.setState({
      ...(structuredClone(snap.run) as object),
      wireFrom: null,
      seen: null,
      pressS: 0,
    });
    useGame.setState(structuredClone(snap.game));
    resetWatch();
  },
  onEnter: (mod) => {
    const lab = useRun.getState().lab;
    lab.pressKey(false);
    useGame.setState({ reading: null });
    useRun.setState({ camera: mod.camera as never, running: true, wireFrom: null });
    resetWatch();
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
    useGame.setState({ readings: { ...g.readings, trials: [...g.readings.trials, emptyTrial()] } });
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
