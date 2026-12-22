/** Mastery levels (src/progress/levels.ts, D79). */
import { describe, expect, it } from 'vitest';
import { nextStep, skillStates, type Result } from '../../src/progress/levels';

let day = 0;
const r = (scores: Result['scores'], mode: Result['mode'] = 'practice', exp = 'exp26'): Result => ({
  id: `r${++day}`,
  exp,
  mode,
  scores,
  finishedAt: new Date(Date.UTC(2026, 11, 1) + day * 86_400_000).toISOString(),
});
const readings = (...s: number[]) => skillStates(s.map((x) => r({ readings: x })))[0]!;

describe('levels', () => {
  it('has steps at 40, 70 and 90 %', () => {
    expect([0.39, 0.4, 0.69, 0.7, 0.89].map((x) => readings(x).level)).toEqual([
      'starting',
      'developing',
      'developing',
      'secure',
      'secure',
    ]);
  });

  it('the top step needs a result in exam mode as well', () => {
    expect(readings(0.95)).toMatchObject({ level: 'secure', needsExam: true });
    expect(skillStates([r({ readings: 0.95 }, 'exam')])[0]).toMatchObject({
      level: 'examReady',
      needsExam: false,
    });
  });

  it('compares with the student’s own earlier results, from the second one on', () => {
    expect(readings(0.5)).toMatchObject({ level: 'developing', before: null, n: 1 });
    expect(readings(0.3, 0.8)).toMatchObject({ level: 'secure', before: 'starting' });
    expect(readings(0.3, 0.3, 0.3, 0.8, 0.8, 0.8)).toMatchObject({
      level: 'secure',
      before: 'starting',
    });
  });

  it('one bad day does not take a level away, two do', () => {
    expect(readings(0.8, 0.8, 0.8, 0.1).level).toBe('secure');
    expect(readings(0.8, 0.8, 0.1, 0.1).level).toBe('starting');
  });

  it('does not depend on the order of the list, and leaves out what was never done', () => {
    const a = [r({ readings: 0.2, viva: 1 }), r({ readings: 0.8, viva: 1 })];
    expect(skillStates([...a].reverse())).toEqual(skillStates(a));
    expect(skillStates(a).map((s) => s.skill)).toEqual(['readings', 'viva']);
    expect(skillStates([])).toEqual([]);
  });
});

describe('the next step', () => {
  it('is the weakest skill, in the practical where it is weakest now', () => {
    const all = [
      r({ readings: 0.1, graph: 0.8 }, 'practice', 'exp26'), // since improved
      r({ readings: 0.6, graph: 0.8 }, 'practice', 'exp26'),
      r({ readings: 0.5, graph: 0.8 }, 'practice', 'exp32'),
    ];
    expect(nextStep(all)).toEqual({ skill: 'readings', exp: 'exp32', exam: false });
  });

  it('is exam mode when only that is missing, and nothing when all is done', () => {
    expect(nextStep([r({ readings: 0.95 })])).toMatchObject({ exam: true });
    expect(nextStep([r({ readings: 0.95 }, 'exam')])).toBeNull();
    expect(nextStep([])).toBeNull();
  });
});
