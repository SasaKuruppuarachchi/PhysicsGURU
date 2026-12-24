import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  afterCheck,
  canUnlock,
  hintAt,
  passesIn,
  pending,
  stepMark,
  type HelpMap,
} from '../../src/engine/ladder';
import { flowOf } from '../../src/experiments/exp21/flow';
import { useGame } from '../../src/experiments/exp21/game';
import { setVariant } from '../../src/experiments/exp21/content';
import { checkNow, setCalc } from '../../src/experiments/exp21/stages/sCalc';
import { checkCount, setCount } from '../../src/experiments/exp21/stages/sCount';
import { marksOf, ownNumbers, unlock } from '../../src/experiments/exp21/help';
import { expectedCalc } from '../../src/experiments/exp21/analysis';

// Hints after wrong tries in practice (D87).
const check = (h: HelpMap, v: number, ok: boolean) => afterCheck(h, ['a'], { a: v }, { a: ok });

describe('the ladder', () => {
  it('each new wrong answer opens a hint and lowers the marks; right after 0–3 tries', () => {
    let h: HelpMap = {};
    for (const [i, want] of [1, 0.8, 0.6, 0.4, 0.4].entries()) {
      expect(stepMark(check(h, 99, true).a)).toBe(want);
      if (h.a) expect(hintAt(h.a)).toBe(Math.min(i, 3));
      expect(h.a ? canUnlock(h.a) : false).toBe(i === 4);
      h = check(h, i, false);
      expect(stepMark(h.a)).toBe(0);
    }
  });

  it('checking the same answer again opens nothing', () => {
    const once = check({}, 5, false);
    const again = check(once, 5, false);
    expect(again.a).toMatchObject({ tries: 1, note: 'same' });
    expect(check(again, 6, false).a).toMatchObject({ tries: 2, note: null });
  });

  it('a right answer that an earlier step made wrong is no new try', () => {
    const stale = check(check({}, 5, true), 5, false);
    expect(stale.a).toMatchObject({ tries: 0, note: 'stale', ok: false });
    expect(check(stale, 5, false).a).toMatchObject({ tries: 0, note: 'stale' });
    expect(stepMark(check(stale, 7, true).a)).toBe(1);
  });

  it('an unlocked answer has no marks; a free pass counts for the XP only', () => {
    const base = { tries: 4, last: 1, ok: true, note: null };
    expect(stepMark({ ...base, unlocked: 'marks' }, true)).toBe(0);
    expect(stepMark({ ...base, unlocked: 'pass' })).toBe(0);
    expect(stepMark({ ...base, unlocked: 'pass' }, true)).toBe(1);
    expect(passesIn({ a: { ...base, unlocked: 'pass' }, b: base })).toBe(1);
  });

  it('knows an answer that was not checked', () => {
    const h = check({}, 5, false);
    expect(pending(h, { a: 5 })).toBe(false);
    expect(pending(h, { a: 6 })).toBe(true);
    expect(pending(undefined, { a: 6 })).toBe(true);
  });
});

describe('21(i) in practice', () => {
  afterAll(() => setVariant('i'));
  beforeEach(async () => {
    setVariant('i');
    flowOf('i').startAttempt(5);
    useGame.setState({ mode: 'practice' });
    await flowOf('i').skipTo('calc');
  });
  const right = (s: string) => Math.round(expectedCalc()![s]!);
  const fill = (over: Record<string, number> = {}) => {
    for (const s of ['t1', 't2', 'twoA', 'A']) setCalc(s, over[s] ?? right(s));
  };
  const yes = async (p: Promise<void>) => {
    await Promise.resolve();
    useGame.getState().confirm!.resolve(true);
    useGame.setState({ confirm: null });
    await p;
  };
  const finish = async () => {
    await flowOf('i').nextStage();
    expect(useGame.getState().stage).toBe('viva');
    await flowOf('i').skipTo('results');
    return useGame.getState().record!;
  };

  it('right at once: full marks', async () => {
    fill();
    checkNow();
    const rec = await finish();
    expect(rec.scores.calculation).toBe(1);
    expect(rec.passesUsed).toBeUndefined();
  });

  it('one wrong try at one of eight steps costs a fifth of that step', async () => {
    const t1 = right('t1');
    fill({ t1: t1 + 60 });
    checkNow();
    const g = useGame.getState();
    expect(g.feedback?.key).toBe('help.look');
    expect(marksOf(g.calc.help, g.calc.entered)).toMatchObject({ t1: false, twoA: true });
    // changed but not checked: no mark either way, so typing cannot be used to search
    setCalc('t1', t1);
    const h = useGame.getState().calc;
    expect(marksOf(h.help, h.entered).t1).toBeUndefined();
    checkNow();
    // the mean came from the old θ′: work it out again, at no cost
    expect(useGame.getState().calc.help!.twoA).toMatchObject({ tries: 0, note: 'stale' });
    setCalc('twoA', right('twoA'));
    setCalc('A', right('A'));
    checkNow();
    expect((await finish()).scores.calculation).toBeCloseTo((7 + 0.8) / 8, 3);
  });

  it('Next checks a changed answer first and stays on a wrong one', async () => {
    fill();
    checkNow();
    setCalc('A', 60);
    const next = flowOf('i').nextStage();
    await Promise.resolve();
    expect(useGame.getState().calc.help!.A!.tries).toBe(1);
    useGame.getState().confirm!.resolve(false);
    await next;
    expect(useGame.getState().stage).toBe('calc');
  });

  it('hint 3 shows the student’s own numbers, never the answer', () => {
    fill();
    for (const s of ['t1', 't2', 'twoA', 'A']) {
      const x = ownNumbers(s);
      expect(x).toMatch(/\d+°\d+′.* = \?$/);
      const a = right(s);
      expect(x).not.toContain(`= ${Math.floor(a / 60)}°`);
    }
  });

  for (const how of ['marks', 'pass'] as const)
    it(`unlocking (${how}): no marks for the step, ${how === 'pass' ? 'all' : 'less'} XP`, async () => {
      for (let k = 1; k <= 4; k++) {
        fill({ A: 60 * k });
        checkNow();
      }
      expect(canUnlock(useGame.getState().calc.help!.A!)).toBe(true);
      const want = right('A');
      await yes(unlock('calc', 'A', want, how));
      expect(useGame.getState().calc.entered.A).toBe(want);
      // starting the step again does not win the marks back
      flowOf('i').restartStage();
      expect(useGame.getState().calc.help!.A!.unlocked).toBe(how);
      fill();
      checkNow();
      const rec = await finish();
      expect(rec.scores.calculation).toBeCloseTo(7 / 8, 3);
      expect(rec.passesUsed).toBe(how === 'pass' ? 1 : undefined);
      expect(rec.xp).toBe(
        100 + Math.round(300 * (how === 'pass' ? 1 : 1 - 0.25 / 8)) + (rec.precisionBadge ? 50 : 0),
      );
    });

  it('the count has the hints too', () => {
    flowOf('i').startAttempt(5);
    useGame.setState({ mode: 'practice', stage: 'count' });
    setCount('mainDiv', 1);
    setCount('divs', 30);
    setCount('span', 29);
    setCount('lc', 1);
    checkCount();
    expect(useGame.getState().count.help!.mainDiv).toMatchObject({ tries: 1, ok: false });
    // a hint of one step gives no other away
    setCount('divs', 20);
    checkCount();
    expect(ownNumbers('span')).toBe('… − 1 = ?');
  });

  it('exam and 21(ii) have none', async () => {
    flowOf('i').startAttempt(5);
    useGame.setState({ mode: 'exam' });
    await flowOf('i').skipTo('calc');
    fill({ A: 60 });
    checkNow();
    expect(useGame.getState().calc.help).toBeUndefined();
    setVariant('ii');
    flowOf('ii').startAttempt(5);
    useGame.setState({ mode: 'practice' });
    await flowOf('ii').skipTo('calc');
    setCalc('d1', 1);
    checkNow();
    expect(useGame.getState().calc.help).toBeUndefined();
  });
});
