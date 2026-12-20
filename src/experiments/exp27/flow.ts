/**
 * Sheet 27's binding of the shared stage flow: what a snapshot holds, what each stage entry
 * resets, and the mistake checks after each stage (each run's own, then the two runs compared).
 */
import { useRun } from './run';
import {
  addMistake,
  emptyCalc,
  emptyGraph,
  emptyProcedure,
  emptyReadings,
  useGame,
  type StageSnapshot,
} from './game';
import { createFlow } from '../../engine/flow';
import { emptyViva } from '../../engine/viva';
import { compareRuns, type CoolRunLog } from '../../sim/coolLab';
import { isParallaxAngle } from '../../sim/instruments';
import { STAGE_IDS, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { thermoReadingOk } from './truth';

const RUN_KEYS = [
  'placed',
  'calorimeterAt',
  'thermoIn',
  'riders',
  'speed',
  'running',
  'stopwatchStart',
  'atMark',
  'partner',
  'partnerAsked',
] as const;

/** the water run's log, kept for the comparison after the liquid run */
let waterLog: CoolRunLog | null = null;

function takeSnapshot(): StageSnapshot {
  const run = useRun.getState();
  const g = useGame.getState();
  return {
    lab: run.lab.snapshot(),
    run: {
      ...Object.fromEntries(RUN_KEYS.map((k) => [k, structuredClone(run[k])])),
      waterLog: structuredClone(waterLog),
    },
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

/** Tags that depend on the temperature readings the student took by hand. */
function checkReadings(): void {
  const r = useGame.getState().readings;
  const own = (run: typeof r.water) =>
    run.readings.slice(0, run.partnerFrom ?? run.readings.length);
  const temps = [r.room1, r.room2, ...own(r.water), ...own(r.liquid)].filter((x) => x !== null);
  if (temps.some((x) => !thermoReadingOk(x.value, x.truth))) addMistake('reading_error');
  if (temps.some((x) => isParallaxAngle(x.eye))) addMistake('parallax');
}

const created = createFlow<StageId, StageSnapshot>({
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  take: takeSnapshot,
  restore: (snap) => {
    useRun.getState().lab.restore(snap.lab);
    const { waterLog: wl, ...run } = structuredClone(snap.run) as Record<string, unknown>;
    waterLog = (wl as CoolRunLog | null) ?? null;
    useRun.setState(run as object);
    useGame.setState(structuredClone(snap.game));
  },
  onEnter: (mod) => {
    useGame.setState({ reading: null });
    useRun.setState({
      zoom: false,
      eyeOffset: 0,
      camera: mod.camera as never,
      pouring: false,
      running: true,
      atMark: false,
    });
  },
  afterStage: (id) => {
    checkReadings();
    const lab = useRun.getState().lab;
    const log = lab.state.log;
    if ((id === 'water' || id === 'liquid') && log) {
      for (const t of lab.mistakesOf(log)) addMistake(t);
      if (id === 'water') waterLog = structuredClone(log);
      else if (waterLog) for (const t of compareRuns(waterLog, log)) addMistake(t);
    }
  },
  resetAttempt: (seed) => {
    useRun.getState().reset(seed);
    waterLog = null;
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

export const flow = created;
export const { enterStage, nextStage, restartStage, redoFrom, toggleHint, startAttempt, skipTo } =
  flow;
