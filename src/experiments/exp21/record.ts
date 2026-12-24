/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp21Attempt } from '../../storage/attempt';
import { stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { minDeviationDeg } from '../../sim/spectroCalc';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP21_IDS, EXP21_VERSION, variant } from './content';
import { scoresOf } from './scoring';
import { passesUsed } from './help';

const r4 = (x: number) => Math.round(x * 10000) / 10000;

/** The badge: A within 1′ of the prism's (21(i)); n within 0.0005 (21(ii)). */
export function badgeFor(result: number | null, h: { A: number; n: number }): boolean {
  if (result === null) return false;
  return variant() === 'i' ? Math.abs(result - h.A * 60) <= 1 : Math.abs(result - h.n) <= 0.0005;
}

export function buildAttempt(now = new Date()): Exp21Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.spectro.hidden;
  const v = variant();
  const scores = scoresOf(g, v);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, v, true), CONFIG.weights, CONFIG.categories);
  const passes = passesUsed(g);
  const badge = badgeFor(g.calc.result, h);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP21_IDS[v],
    experimentVersion: EXP21_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      A: r4(h.A),
      n: r4(h.n),
      eccMin: Math.round(h.ecc * 60 * 100) / 100,
      minDev: r4(minDeviationDeg(h.A, h.n)),
    },
    readings: g.readings,
    procedure: g.procedure,
    count: g.count,
    calc: g.calc,
    viva: g.viva,
    scores: Object.fromEntries(
      CONFIG.categories.map((c) => [c, Math.round((scores[c] ?? 0) * 1000) / 1000]),
    ),
    stars: Object.fromEntries(CONFIG.categories.map((c) => [c, stars(scores[c] ?? 0)])),
    total: Math.round(total * 1000) / 1000,
    xp: xpFor(xpTotal, badge),
    precisionBadge: badge,
    mistakes: g.mistakes,
    hintsUsed: g.hintsUsed,
    ...(passes ? { passesUsed: passes } : {}),
    restarts: g.restarts,
    startedAt: g.startedAt,
    finishedAt: now.toISOString(),
  });
}
