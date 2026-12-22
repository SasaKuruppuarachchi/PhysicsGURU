/**
 * Mastery levels (D79): each skill is judged against fixed steps, and a student is compared only
 * with their own earlier work. Never a rank, never a class average. Pure TypeScript, shared by the
 * student's own page and the teacher's view of results the student chose to share.
 */
import type { Category } from '../sim/mistakes.ts';

export const SKILLS = ['procedure', 'readings', 'graph', 'calculation', 'viva'] as const;
export type Skill = Category;
export const LEVELS = ['starting', 'developing', 'secure', 'examReady'] as const;
export type Level = (typeof LEVELS)[number];

/** One finished practical, as far as levels need it (and all that is ever shared). */
export interface Result {
  id: string;
  exp: string;
  finishedAt: string;
  mode: 'practice' | 'exam';
  /** 0..1 for each skill the practical has */
  scores: Partial<Record<Skill, number>>;
}

export interface SkillState {
  skill: Skill;
  level: Level;
  /** the level before that; null when there is nothing earlier to compare with */
  before: Level | null;
  /** how many results it rests on */
  n: number;
  /** good enough for the top step, but not yet done once in exam mode (without hints) */
  needsExam: boolean;
}

/** Results one level rests on: the middle one of three, so that one bad day does not count. */
const WINDOW = 3;

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

interface Point {
  score: number;
  exam: boolean;
}

/** The same steps as the stars (0.4, 0.7, 0.9); the top one needs an exam-mode result too. */
function judge(points: Point[]): { level: Level; needsExam: boolean } {
  const s = median(points.map((p) => p.score));
  if (s >= 0.9)
    return points.some((p) => p.exam)
      ? { level: 'examReady', needsExam: false }
      : { level: 'secure', needsExam: true };
  return { level: s >= 0.7 ? 'secure' : s >= 0.4 ? 'developing' : 'starting', needsExam: false };
}

const inOrder = (results: readonly Result[]) =>
  [...results].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));

/** The skills that have a result, in the fixed order. */
export function skillStates(results: readonly Result[]): SkillState[] {
  const sorted = inOrder(results);
  return SKILLS.flatMap((skill): SkillState[] => {
    const all = sorted.flatMap((r): Point[] => {
      const score = r.scores[skill];
      return score === undefined ? [] : [{ score, exam: r.mode === 'exam' }];
    });
    if (!all.length) return [];
    // the first result stays apart as "before", so that a second try already shows a change
    const from = Math.max(all.length - WINDOW, Math.min(1, all.length - 1));
    const earlier = all.slice(Math.max(0, from - WINDOW), from);
    return [
      {
        skill,
        ...judge(all.slice(from)),
        before: earlier.length ? judge(earlier).level : null,
        n: all.length,
      },
    ];
  });
}

export const rank = (l: Level): number => LEVELS.indexOf(l);

/**
 * One thing to do next: the skill on the lowest step, in the practical where its latest result was
 * weakest. Null when every skill is on the top step.
 */
export function nextStep(
  results: readonly Result[],
): { skill: Skill; exp: string; exam: boolean } | null {
  const latest = new Map(inOrder(results).map((r) => [r.exp, r]));
  let pick: { state: SkillState; exp: string; score: number } | null = null;
  for (const state of skillStates(results)) {
    if (state.level === 'examReady') continue;
    for (const r of latest.values()) {
      const score = r.scores[state.skill];
      if (score === undefined) continue;
      const d = pick ? rank(state.level) - rank(pick.state.level) : -1;
      if (d < 0 || (d === 0 && score < pick!.score)) pick = { state, exp: r.exp, score };
    }
  }
  return pick && { skill: pick.state.skill, exp: pick.exp, exam: pick.state.needsExam };
}
