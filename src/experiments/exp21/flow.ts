/**
 * Sheet 21's binding of the shared stage flow, once per sheet (21(i) and 21(ii) have different
 * stage lists over the same stage modules): what a snapshot holds, what each stage entry resets,
 * and the checks after each stage (T49: practice tags the readings still wrong afterwards).
 */
import { useRun } from './run';
import {
  addMistake,
  emptyCalc,
  emptyCount,
  emptyProcedure,
  emptyReadings,
  useGame,
  type StageSnapshot,
} from './game';
import { createFlow, type Flow } from '../../engine/flow';
import { emptyViva } from '../../engine/viva';
import { CONFIG, STAGE_IDS_I, STAGE_IDS_II, variant, type StageId, type Variant } from './content';
import { STAGES, STAGES_II } from './stages';
import { useSettings } from '../../app/settings';
import { entryOk } from './readings';
import { resetTrace } from './actions';

const RUN_KEYS = ['found', 'magnify', 'vernier'] as const;

function takeSnapshot(): StageSnapshot {
  const run = useRun.getState();
  const g = useGame.getState();
  return {
    spectro: run.spectro.snapshot(),
    run: Object.fromEntries(RUN_KEYS.map((k) => [k, structuredClone(run[k])])),
    game: structuredClone({
      readings: g.readings,
      procedure: g.procedure,
      mistakes: g.mistakes,
      count: g.count,
      calc: g.calc,
      viva: g.viva,
      trace: g.trace,
    }),
  };
}

/** After a reading stage: a vernier still misread, or the cross-wire left off the image. */
function checkReadings(stage: StageId): void {
  const pos = stage === 'readQ' ? 'Q' : stage === 'readP' ? 'P' : null;
  if (!pos) return;
  const at = useGame.getState().readings[pos];
  for (const e of [at.v1, at.v2])
    if (e && !entryOk(e)) addMistake('reading_error', e.value - e.truth);
  if (at.offMin !== null && Math.abs(at.offMin) > CONFIG.crosswireTolMin)
    addMistake('crosswire_off', at.offMin);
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
      // the wrong tries stay: starting a step again does not win back its marks (D87)
      const { count, calc } = useGame.getState();
      useRun.getState().spectro.restore(snap.spectro);
      useRun.setState({ ...(structuredClone(snap.run) as object) });
      useGame.setState(structuredClone(snap.game));
      const back = useGame.getState();
      useGame.setState({
        count: { ...back.count, help: count.help },
        calc: { ...back.calc, help: calc.help },
      });
      useRun.getState().set({ ver: useRun.getState().ver + 1 });
    },
    onEnter: (mod) => {
      useGame.setState({ reading: null });
      useRun.setState({ camera: mod.camera as never });
      if (mod.id === 'mindev') resetTrace();
    },
    afterStage: (stage) => checkReadings(stage as StageId),
    resetAttempt: (seed) => {
      useRun.getState().reset(seed);
      const h = useRun.getState().spectro.hidden;
      useGame.setState({
        readings: emptyReadings(),
        procedure: {
          ...emptyProcedure(),
          // 21(ii) is given the prism angle (measured in 21(i)), to the minute
          givenA: variant() === 'ii' ? Math.round(h.A * 60) : null,
        },
        mistakes: [],
        count: emptyCount(),
        calc: emptyCalc(),
        viva: emptyViva(),
        trace: [],
        record: null,
        saved: null,
        notice: null,
        confirm: null,
      });
    },
    mode: () => useSettings.getState().mode,
  });
}

const FLOWS: Record<Variant, Flow<StageId>> = {
  i: make(STAGE_IDS_I, STAGES) as Flow<StageId>,
  ii: make(STAGE_IDS_II, STAGES_II) as Flow<StageId>,
};

/** The flow of the open sheet. */
export function flow(): Flow<StageId> {
  return FLOWS[variant()];
}

export const flowOf = (v: Variant) => FLOWS[v];
