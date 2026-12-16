/**
 * Stage flow: enter / next / restart, snapshots for practice-mode restarts, and attempt start.
 */
import { useRun } from './run';
import {
  emptyCalc,
  emptyGraph,
  emptyReadings,
  emptyViva,
  useGame,
  addMistake,
  askConfirm,
  type StageSnapshot,
} from './game';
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

export function enterStage(id: StageId, snapshot = true): void {
  const mod = STAGES[id];
  useGame.setState({ stage: id, hintOpen: false, feedback: null, reading: null, confirm: null });
  useRun.setState({
    zoom: null,
    eyeOffset: 0,
    camera: mod.camera as never,
    nextMark: null,
    atMark: false,
    pouring: false,
    running: true,
  });
  mod.enter?.();
  if (snapshot) {
    const snap = takeSnapshot();
    useGame.setState({
      snapshot: snap,
      snapshots: { ...useGame.getState().snapshots, [id]: snap },
    });
  }
}

/** Practice-mode safety net: in exam mode every confirmation is an automatic "yes". */
export function confirmIfPractice(key: string): Promise<boolean> {
  return useGame.getState().mode === 'practice' ? askConfirm(key) : Promise.resolve(true);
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

export async function nextStage(): Promise<void> {
  const g = useGame.getState();
  const mod = STAGES[g.stage];
  if (mod.beforeNext && !(await mod.beforeNext(confirmIfPractice))) return;
  checkReadings();
  for (const t of useRun.getState().lab.mistakes()) addMistake(t);
  const i = STAGE_IDS.indexOf(g.stage);
  const next = STAGE_IDS[i + 1];
  if (next) enterStage(next);
}

export function restartStage(): void {
  const g = useGame.getState();
  const snap = g.snapshot;
  if (!snap) return;
  const run = useRun.getState();
  run.lab.restore(snap.lab);
  useRun.setState(structuredClone(snap.run) as never);
  useGame.setState({ ...structuredClone(snap.game), restarts: g.restarts + 1 });
  enterStage(g.stage, false);
}

/**
 * Practice: go back to the start of an earlier stage (e.g. refill after an overflow), as it was
 * when the student first entered it. Counts as a restart.
 */
export function redoFrom(id: StageId): void {
  const g = useGame.getState();
  const snap = g.snapshots[id];
  if (!snap) return;
  useRun.getState().lab.restore(snap.lab);
  useRun.setState({
    ...(structuredClone(snap.run) as object),
    cut: { heater: false, calorimeter: false },
  });
  useGame.setState({
    ...structuredClone(snap.game),
    restarts: g.restarts + 1,
    snapshot: snap,
    snapshots: Object.fromEntries(
      Object.entries(g.snapshots).filter(
        ([k]) => STAGE_IDS.indexOf(k as StageId) <= STAGE_IDS.indexOf(id),
      ),
    ),
  });
  enterStage(id, false);
}

export function useHint(): void {
  const g = useGame.getState();
  if (g.mode !== 'practice') return;
  useGame.setState({
    hintOpen: !g.hintOpen,
    hintsUsed: g.hintOpen ? g.hintsUsed : g.hintsUsed + 1,
  });
}

export function startAttempt(seed?: number): void {
  const s = useSettings.getState();
  useRun.getState().reset(seed, s.altitudeM);
  useGame.setState({
    mode: s.mode,
    startedAt: new Date().toISOString(),
    readings: emptyReadings(),
    procedure: { transferDuration: null, stopwatchOffset: null, gapBelowRimCm: null },
    mistakes: [],
    hintsUsed: 0,
    restarts: 0,
    setupTried: [],
    mixFinished: false,
    graph: emptyGraph(),
    calc: emptyCalc(),
    viva: emptyViva(),
    record: null,
    saved: null,
    snapshots: {},
  });
  enterStage('setup');
}

/** ?debug=1: auto-fill every stage up to (not including) `target`. */
export async function skipTo(target: StageId): Promise<void> {
  for (;;) {
    const g = useGame.getState();
    if (g.stage === target) return;
    STAGES[g.stage].autoFill?.();
    const before = g.stage;
    await nextStage();
    if (useGame.getState().stage === before) return; // blocked (e.g. a confirmation)
  }
}
