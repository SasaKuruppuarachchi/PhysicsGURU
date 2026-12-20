/**
 * Sheet 29's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the trial loop (m₂ … m₃ again until the
 * configured number of trials is done).
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyProcedure,
  emptyReadings,
  emptyTrial,
  useGame,
  addMistake,
  plannedTrials,
  type StageSnapshot,
} from './game';
import { createFlow } from '../../engine/flow';
import { emptyViva } from '../../engine/viva';
import { STAGE_IDS, TRIAL_FIRST, TRIAL_LAST, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { isParallaxAngle } from '../../sim/instruments';
import { massReadingOk, thermoReadingOk } from './truth';
import { notifyNextTrial, setAutoRun } from './trials';
import { resetAttemptWatch, resetTrialWatch } from './driver';

const RUN_KEYS = ['placed', 'tubeDeep', 'calAt', 'riders', 'stirUntil', 'running'] as const;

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
      calc: g.calc,
      viva: g.viva,
    }),
  };
}

/** Tags that depend on all temperature readings so far. */
function checkReadings(): void {
  const r = useGame.getState().readings;
  const temps = [r.room, ...r.trials.flatMap((t) => [t.theta1, t.theta2])].filter(
    (x) => x !== null,
  );
  if (temps.some((x) => !thermoReadingOk(x.value, x.truth))) addMistake('reading_error');
  if (temps.some((x) => isParallaxAngle(x.eye))) addMistake('parallax');
  const masses = [r.m1, ...r.trials.flatMap((t) => [t.m2, t.m3])].filter((x) => x !== null);
  if (masses.some((x) => !massReadingOk(x.value, x.truth))) addMistake('balance_misread');
}

const created = createFlow<StageId, StageSnapshot>({
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  take: takeSnapshot,
  restore: (snap) => {
    useRun.getState().lab.restore(snap.lab);
    useRun.setState({ ...(structuredClone(snap.run) as object) });
    useGame.setState(structuredClone(snap.game));
  },
  onEnter: (mod) => {
    useGame.setState({ reading: null });
    useRun.setState({
      zoom: false,
      eyeOffset: 0,
      camera: mod.camera as never,
      pouring: false,
      speed: 1,
      running: true,
    });
  },
  afterStage: () => {
    checkReadings();
    for (const t of useRun.getState().lab.mistakes()) addMistake(t);
  },
  next: (stage) => {
    if (stage !== TRIAL_LAST) return undefined;
    const g = useGame.getState();
    const done = g.readings.trials.length;
    if (done >= plannedTrials(g)) return undefined;
    // the next trial: emptied, dried calorimeter, fresh tap water
    useRun.getState().lab.newTrial();
    useRun.setState({ calAt: 'bench' });
    resetTrialWatch();
    useGame.setState({ readings: { ...g.readings, trials: [...g.readings.trials, emptyTrial()] } });
    notifyNextTrial(done);
    return TRIAL_FIRST;
  },
  resetAttempt: (seed) => {
    useRun.getState().reset(seed);
    resetAttemptWatch();
    useGame.setState({
      readings: emptyReadings(),
      procedure: emptyProcedure(),
      mistakes: [],
      setupTried: [],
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

/** "Skip to" by auto-fill does every trial (no stop offer); see trials.ts. */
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
