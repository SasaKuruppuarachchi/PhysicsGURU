/**
 * Sheet 31's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, the mistake checks after each stage, and the occasion loop (steady … m₂ again, at a
 * new head, until the configured number of occasions is done).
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
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { lengthReadingOk, massReadingOk, thermoReadingOk, timeReadingOk } from './truth';
import { notifyNextTrial, setAutoRun } from './trials';
import { resetAttemptWatch, resetTrialWatch } from './driver';

const RUN_KEYS = ['placed', 'beakerAt', 'riders', 'calliperAt', 'dTool', 'running'] as const;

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

/** Tags for the readings that are still wrong after a stage (practice corrects at once). */
function checkReadings(): void {
  const r = useGame.getState().readings;
  const temps = r.trials
    .flatMap((t) => [t.theta1, t.theta2, t.theta3, t.theta4])
    .filter((x) => x !== null);
  const lengths = [
    ...r.D.map((x) => x && lengthReadingOk(x.value, x.truth, 'vernier')),
    r.d && lengthReadingOk(r.d.value, r.d.truth, r.d.by),
  ];
  const times = r.trials.map((t) => t.t && timeReadingOk(t.t.value, t.t.truth));
  if (
    temps.some((x) => !thermoReadingOk(x.value, x.truth)) ||
    [...lengths, ...times].some((ok) => ok === false)
  )
    addMistake('reading_error');
  const masses = [r.m1, ...r.trials.map((t) => t.m2)].filter((x) => x !== null);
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
      camera: mod.camera as never,
      // waiting for the steady state goes on at the speed chosen while the steam came through
      // (teen tester round 12); every other step starts at ×1
      speed: mod.id === 'steady' ? useRun.getState().speed : 1,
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
    // the next occasion: the beaker emptied and back under the outlet
    const lab = useRun.getState().lab;
    lab.newTrial();
    // the tank raised or lowered for the new occasion (the student may change it again)
    lab.setHead(CONFIG.heads[done % CONFIG.heads.length]!);
    useRun.setState({ beakerAt: 'outlet' });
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
