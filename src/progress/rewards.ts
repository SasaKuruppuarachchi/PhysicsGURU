/**
 * Game rewards (D87): bonus XP, free passes and the weekly streak, worked out from the finished
 * attempts, never stored. They change XP only: stars, skill levels and what a teacher sees stay
 * what the student really did. Pure TypeScript.
 */
export interface Finished {
  id: string;
  experimentId: string;
  finishedAt: string | null;
  mode: 'practice' | 'exam';
  total: number;
  xp: number;
  stars: Partial<Record<string, number>>;
  passesUsed?: number;
}

export interface Reward {
  /** 2 or 3: the attempt's XP count that many times; 1 without a bonus */
  times: 1 | 2 | 3;
  /** the XP on top of the attempt's own */
  bonusXp: number;
  /** free passes this attempt brought (none while the student holds the most) */
  passes: number;
}

export interface Rewards {
  /** all XP, bonuses included */
  xp: number;
  /** free passes in hand */
  passes: number;
  /** weeks in a row with a finished practical; 0 once a whole week was missed */
  streak: number;
  byId: Record<string, Reward>;
}

export const PASS_MAX = 3;
export const EXAM_PASS = 0.7;
export const STREAK_PASS = 3;

/** A number for the week a moment falls in (Monday to Sunday, the student's own clock). */
export function weekOf(d: Date): number {
  const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
  return Math.floor((day + 3) / 7);
}

export function rewards(list: readonly Finished[], now = new Date()): Rewards {
  const done = list
    .filter((r) => r.finishedAt !== null)
    .sort((a, b) => a.finishedAt!.localeCompare(b.finishedAt!));
  const passed = new Set<string>();
  const perfect = new Set<string>();
  const byId: Record<string, Reward> = {};
  let xp = 0;
  let passes = 0;
  let streak = 0;
  let week: number | null = null;
  for (const r of done) {
    passes = Math.max(0, passes - (r.passesUsed ?? 0));
    let earned = 0;
    const w = weekOf(new Date(r.finishedAt!));
    if (w !== week) {
      streak = week !== null && w === week + 1 ? streak + 1 : 1;
      week = w;
      if (streak % STREAK_PASS === 0) earned++;
    }
    let times: Reward['times'] = 1;
    if (r.mode === 'exam') {
      const stars = Object.values(r.stars);
      const all = stars.length > 0 && stars.every((s) => s === 3);
      const good = r.total >= EXAM_PASS;
      if (all && !perfect.has(r.experimentId)) times = 3;
      else if (good && !passed.has(r.experimentId)) times = 2;
      if (all) perfect.add(r.experimentId);
      if (good && !passed.has(r.experimentId)) {
        passed.add(r.experimentId);
        earned++;
      }
    }
    const held = Math.min(PASS_MAX, passes + earned);
    byId[r.id] = { times, bonusXp: (times - 1) * r.xp, passes: held - passes };
    passes = held;
    xp += times * r.xp;
  }
  if (week !== null && weekOf(now) > week + 1) streak = 0;
  return { xp, passes, streak, byId };
}
