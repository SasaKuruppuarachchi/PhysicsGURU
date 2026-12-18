/**
 * Experiment 26's binding of the shared stage flow (src/engine/flow.ts): what a snapshot holds,
 * what each stage entry resets, and the mistake checks after each stage.
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyGraph,
  emptyReadings,
  emptyViva,
  useGame,
  addMistake,
  type StageSnapshot,
} from './game';
import { createFlow } from '../../engine/flow';
import { STAGE_IDS, type StageId } from './content';
import { STAGES } from './stages';
import { useSettings } from '../../app/settings';
import { isParallaxAngle } from '../../sim/instruments';
import { thermoReadingOk } from './truth';

const RUN_KEYS = [
  'placed',
  'lidOpen',
  'calorimeterAt',
  'riders',
  'beakerTilt',
  'stopperOpen',
  'pieces',
  'stirUntil',
  'splashCount',
  'stopwatchStart',
  'boilT',
  'speed',
  'running',
] as const;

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
      mixFinished: g.mixFinished,
      graph: g.graph,
      calc: g.calc,
      viva: g.viva,
    }),
  };
}

/** Tags that depend on all readings so far. */
function checkReadings(): void {
  const r = useGame.getState().readings;
  const thermo = [
    ...r.heating.map((x) => ({ x, which: 'steam' as const })),
    ...r.table.map((x) => ({ x, which: 'calorimeter' as const })),
    ...(r.thetaR ? [{ x: r.thetaR, which: 'calorimeter' as const }] : []),
  ];
  if (thermo.some(({ x, which }) => !thermoReadingOk(x.value, x.truth, which)))
    addMistake('reading_error');
  if (thermo.some(({ x }) => isParallaxAngle(x.eye))) addMistake('parallax');
}

export const flow = createFlow<StageId, StageSnapshot>({
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  take: takeSnapshot,
  restore: (snap, how) => {
    useRun.getState().lab.restore(snap.lab);
    useRun.setState({
      ...(structuredClone(snap.run) as object),
      // going back to an earlier step starts with the parts whole again
      ...(how === 'redo' ? { cut: { heater: false, calorimeter: false } } : {}),
    });
    useGame.setState(structuredClone(snap.game));
  },
  onEnter: (mod) => {
    useGame.setState({ reading: null });
    useRun.setState({
      zoom: null,
      eyeOffset: 0,
      camera: mod.camera as never,
      nextMark: null,
      atMark: false,
      pouring: false,
      running: true,
    });
  },
  afterStage: () => {
    checkReadings();
    for (const t of useRun.getState().lab.mistakes()) addMistake(t);
  },
  resetAttempt: (seed) => {
    useRun.getState().reset(seed, useSettings.getState().altitudeM);
    useGame.setState({
      readings: emptyReadings(),
      procedure: { transferDuration: null, stopwatchOffset: null, gapBelowRimCm: null },
      mistakes: [],
      setupTried: [],
      mixFinished: false,
      graph: emptyGraph(),
      calc: emptyCalc(),
      viva: emptyViva(),
      record: null,
      saved: null,
    });
  },
  mode: () => useSettings.getState().mode,
});

export const {
  enterStage,
  nextStage,
  restartStage,
  redoFrom,
  toggleHint,
  confirmIfPractice,
  startAttempt,
  skipTo,
} = flow;
