import { describe, expect, it } from 'vitest';
import { createStore } from 'zustand/vanilla';
import { createFlow } from '../../src/engine/flow';
import { sessionDefaults, type SessionState } from '../../src/engine/session';
import type { StageModule } from '../../src/engine/stages';

type Id = 'a' | 'b' | 'c';
interface Lab {
  n: number;
}

/** A three-stage fake experiment: each stage's auto-fill adds to a counter. */
function fake(opts: { blockB?: boolean; trials?: number } = {}) {
  const lab: Lab = { n: 0 };
  const session = createStore<SessionState<Id, Lab>>()(() => sessionDefaults<Id, Lab>('a'));
  const entered: Id[] = [];
  const mod = (id: Id, extra: Partial<StageModule> = {}): StageModule => ({
    id,
    camera: 'x',
    titleKey: id,
    instrKey: id,
    hintKey: id,
    useWaitingFor: () => null,
    autoFill: () => (lab.n += 1),
    enter: () => entered.push(id),
    Panel: () => null,
    ...extra,
  });
  const stages: Record<Id, StageModule> = {
    a: mod('a'),
    b: mod('b', opts.blockB ? { beforeNext: (confirm) => confirm('b.sure') } : {}),
    c: mod('c'),
  };
  const flow = createFlow<Id, Lab>({
    ids: ['a', 'b', 'c'],
    stages,
    session,
    take: () => ({ ...lab }),
    restore: (snap) => (lab.n = snap.n),
    resetAttempt: () => (lab.n = 0),
    mode: () => 'practice',
    // repeated trials of a → b: after b, back to a until `trials` are done
    next: (s) => (s === 'b' && lab.n < 2 * (opts.trials ?? 1) ? 'a' : undefined),
  });
  return { lab, session, flow, entered };
}

describe('engine flow', () => {
  it('starts at the first stage and walks the list with snapshots', async () => {
    const { lab, session, flow, entered } = fake();
    flow.startAttempt();
    expect(session.getState().stage).toBe('a');
    await flow.skipTo('c');
    expect(session.getState().stage).toBe('c');
    expect(lab.n).toBe(2);
    expect(entered).toEqual(['a', 'b', 'c']);
    expect(Object.keys(session.getState().snapshots)).toEqual(['a', 'b', 'c']);
  });

  it('restart returns to the stage entry state and counts a restart', async () => {
    const { lab, session, flow } = fake();
    flow.startAttempt();
    await flow.skipTo('b');
    lab.n = 99;
    flow.restartStage();
    expect(lab.n).toBe(1);
    expect(session.getState().restarts).toBe(1);
    expect(session.getState().stage).toBe('b');
  });

  it('redo from an earlier stage restores it and drops later snapshots', async () => {
    const { lab, session, flow } = fake();
    flow.startAttempt();
    await flow.skipTo('c');
    flow.redoFrom('a');
    expect(session.getState().stage).toBe('a');
    expect(lab.n).toBe(0);
    expect(Object.keys(session.getState().snapshots)).toEqual(['a']);
  });

  it('a practice confirmation holds Next until answered; skipTo stops there', async () => {
    const { session, flow } = fake({ blockB: true });
    flow.startAttempt();
    const done = flow.skipTo('c');
    await Promise.resolve();
    await Promise.resolve();
    const q = session.getState().confirm;
    expect(q?.key).toBe('b.sure');
    q?.resolve(false);
    await done;
    expect(session.getState().stage).toBe('b');
  });

  it('hints count only when opened, and only in practice', () => {
    const { session, flow } = fake();
    flow.startAttempt();
    flow.toggleHint();
    flow.toggleHint();
    flow.toggleHint();
    expect(session.getState().hintsUsed).toBe(2);
    session.setState({ mode: 'exam', hintOpen: false });
    flow.toggleHint();
    expect(session.getState().hintOpen).toBe(false);
  });

  it('a trial loop repeats a group of stages before moving on', async () => {
    const { lab, session, flow, entered } = fake({ trials: 3 });
    flow.startAttempt();
    await flow.skipTo('c');
    expect(session.getState().stage).toBe('c');
    expect(lab.n).toBe(6);
    expect(entered).toEqual(['a', 'b', 'a', 'b', 'a', 'b', 'c']);
  });
});
