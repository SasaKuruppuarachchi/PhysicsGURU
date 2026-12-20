/**
 * Sheet 22's binding of the shared stage flow, once per sheet (22(i) and 22(ii) have different
 * stage lists over the same stage modules): what a snapshot holds, what each stage entry resets,
 * the mistake checks after each stage, and the loops of the readings.
 */
import { useRun } from './run';
import {
  doneOf,
  emptyCalc,
  emptyGraph,
  emptyProcedure,
  emptyReadings,
  emptyTable,
  planned,
  useGame,
  type StageSnapshot,
} from './game';
import { createFlow, type Flow } from '../../engine/flow';
import { emptyViva } from '../../engine/viva';
import { STAGE_IDS_I, STAGE_IDS_II, variant, type StageId, type Variant } from './content';
import { STAGES, STAGES_II } from './stages';
import { useSettings } from '../../app/settings';
import { notifyNextTrial, notifyVirtualNext, setAutoRun } from './trials';
import { resetRetry } from './readings';

const RUN_KEYS = ['placed', 'card', 'swung'] as const;

function takeSnapshot(): StageSnapshot {
  const run = useRun.getState();
  const g = useGame.getState();
  return {
    bench: run.bench.snapshot(),
    run: Object.fromEntries(RUN_KEYS.map((k) => [k, structuredClone(run[k])])),
    game: structuredClone({
      rough: g.rough,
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

/** After an image: the next of the same kind, or on. */
function afterReading(kind: 'real' | 'virtual'): StageId {
  const done = doneOf(kind).length;
  if (done < planned(kind)) {
    notifyNextTrial(kind);
    return kind;
  }
  if (kind === 'real') {
    notifyVirtualNext();
    return 'virtual';
  }
  return 'table';
}

function make<S extends StageId>(ids: readonly S[], all: typeof STAGES): Flow<S> {
  const stages = Object.fromEntries(ids.map((id) => [id, all[id]])) as Record<
    S,
    (typeof STAGES)[StageId]
  >;
  return createFlow<S, StageSnapshot>({
    ids,
    stages,
    session: useGame as never,
    take: takeSnapshot,
    restore: (snap) => {
      useRun.getState().bench.restore(snap.bench);
      useRun.setState({ ...(structuredClone(snap.run) as object) });
      useGame.setState(structuredClone(snap.game));
    },
    onEnter: (mod) => {
      useGame.setState({ reading: null });
      useRun.setState({ camera: mod.camera as never });
      resetRetry();
    },
    next: (stage) => {
      if (stage === 'real' || stage === 'virtual') return afterReading(stage) as S;
      return undefined;
    },
    resetAttempt: (seed) => {
      useRun.getState().reset(seed);
      useGame.setState({
        rough: null,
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
}

/** "Skip to" by auto-fill takes every reading (no stop offer); see trials.ts. */
function withAutoSkip<S extends string>(f: Flow<S>): Flow<S> {
  const raw = f.skipTo;
  return {
    ...f,
    skipTo: async (target) => {
      setAutoRun(true);
      try {
        await raw(target);
      } finally {
        setAutoRun(false);
      }
    },
  };
}

const FLOWS: Record<Variant, Flow<StageId>> = {
  i: withAutoSkip(make(STAGE_IDS_I, STAGES)) as Flow<StageId>,
  ii: withAutoSkip(make(STAGE_IDS_II, STAGES_II)) as Flow<StageId>,
};

/** The flow of the open sheet. */
export function flow(): Flow<StageId> {
  return FLOWS[variant()];
}

export const flowOf = (v: Variant) => FLOWS[v];
