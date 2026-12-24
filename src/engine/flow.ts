/**
 * Stage flow shared by every experiment: enter / next / restart this step / redo from an earlier
 * step, hints, attempt start and the debug "skip to". The experiment supplies its stage list and
 * how to take and restore a snapshot of its lab, run and attempt state.
 */
import type { StageModule } from './stages';
import { askConfirmIn, type SessionStore } from './session';
import { keepHelp } from './ladder';
import type { Mode } from '../app/settings';

export interface FlowConfig<S extends string, Snap> {
  ids: readonly S[];
  stages: Record<S, StageModule>;
  session: SessionStore<S, Snap>;
  /** everything the experiment needs to return to this moment */
  take: () => Snap;
  /**
   * Put the lab, run and attempt state back as in `snap`. `redo` = going back to an earlier
   * stage (the experiment may also reset view state such as cross-sections).
   */
  restore: (snap: Snap, how: 'restart' | 'redo') => void;
  /** on each stage entry, before the stage's own `enter` (camera, transient UI) */
  onEnter?: (mod: StageModule) => void;
  /** after a stage's `beforeNext` passed, before moving on (mistake checks) */
  afterStage?: (stage: S) => void;
  /**
   * The stage after `stage`, when it is not simply the next in `ids` (repeated trials: back to
   * the first stage of the trial). Return undefined for the usual order.
   */
  next?: (stage: S) => S | undefined;
  /** reset the lab and the experiment's own attempt state */
  resetAttempt: (seed: number | undefined, mode: Mode) => void;
  /** the mode a new attempt starts in (from the settings) */
  mode: () => Mode;
}

export interface Flow<S extends string> {
  enterStage: (id: S, snapshot?: boolean) => void;
  nextStage: () => Promise<void>;
  restartStage: () => void;
  redoFrom: (id: S) => void;
  toggleHint: () => void;
  /** practice-mode safety net: in exam mode every confirmation is an automatic "yes" */
  confirmIfPractice: (key: string) => Promise<boolean>;
  startAttempt: (seed?: number) => void;
  /** ?debug=1 and tests: auto-fill every stage up to (not including) `target` */
  skipTo: (target: S) => Promise<void>;
}

export function createFlow<S extends string, Snap>(cfg: FlowConfig<S, Snap>): Flow<S> {
  const { ids, stages, session } = cfg;
  const first = ids[0];
  if (first === undefined) throw new Error('an experiment needs at least one stage');
  const get = () => session.getState();

  const enterStage = (id: S, snapshot = true): void => {
    const mod = stages[id];
    session.setState({ stage: id, hintOpen: false, feedback: null, confirm: null });
    cfg.onEnter?.(mod);
    mod.enter?.();
    if (snapshot) {
      const snap = cfg.take();
      session.setState({ snapshot: snap, snapshots: { ...get().snapshots, [id]: snap } });
    }
  };

  const confirmIfPractice = (key: string): Promise<boolean> =>
    get().mode === 'practice' ? askConfirmIn(session, key) : Promise.resolve(true);

  const nextStage = async (): Promise<void> => {
    const stage = get().stage;
    const mod = stages[stage];
    if (mod.beforeNext && !(await mod.beforeNext(confirmIfPractice))) return;
    cfg.afterStage?.(stage);
    const next = cfg.next?.(stage) ?? ids[ids.indexOf(stage) + 1];
    if (next) enterStage(next);
  };

  const restore = (snap: Snap, how: 'restart' | 'redo'): void => {
    const before = get();
    cfg.restore(snap, how);
    session.setState(keepHelp(before, get()));
  };

  const restartStage = (): void => {
    const g = get();
    if (!g.snapshot) return;
    restore(g.snapshot, 'restart');
    session.setState({ restarts: g.restarts + 1 });
    enterStage(g.stage, false);
  };

  const redoFrom = (id: S): void => {
    const g = get();
    const snap = g.snapshots[id];
    if (snap === undefined) return;
    restore(snap, 'redo');
    const keep = ids.indexOf(id);
    session.setState({
      restarts: g.restarts + 1,
      snapshot: snap,
      snapshots: Object.fromEntries(
        Object.entries(g.snapshots).filter(([k]) => ids.indexOf(k as S) <= keep),
      ) as Partial<Record<S, Snap>>,
    });
    enterStage(id, false);
  };

  const toggleHint = (): void => {
    const g = get();
    if (g.mode !== 'practice') return;
    session.setState({
      hintOpen: !g.hintOpen,
      hintsUsed: g.hintOpen ? g.hintsUsed : g.hintsUsed + 1,
    });
  };

  const startAttempt = (seed?: number): void => {
    const mode = cfg.mode();
    cfg.resetAttempt(seed, mode);
    session.setState({
      mode,
      startedAt: new Date().toISOString(),
      hintsUsed: 0,
      restarts: 0,
      snapshot: null,
      snapshots: {},
    });
    enterStage(first);
  };

  const skipTo = async (target: S): Promise<void> => {
    for (;;) {
      const stage = get().stage;
      if (stage === target) return;
      const entry = get().snapshot;
      stages[stage].autoFill?.();
      await nextStage();
      // blocked (e.g. a confirmation); a trial loop of one stage enters it again, with a new
      // entry snapshot
      if (get().stage === stage && get().snapshot === entry) return;
    }
  };

  return {
    enterStage,
    nextStage,
    restartStage,
    redoFrom,
    toggleHint,
    confirmIfPractice,
    startAttempt,
    skipTo,
  };
}
