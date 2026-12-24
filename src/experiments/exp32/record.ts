/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp32Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { computeVI } from '../../sim/viCalc';
import { VI_PARAMS } from '../../sim/viParams';
import { useSettings } from '../../app/settings';
import { doneReadings, useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP32_ID, EXP32_VERSION } from './content';
import { scoresOf } from './scoring';

const r4 = (x: number) => Math.round(x * 10000) / 10000;

export function buildAttempt(now = new Date()): Exp32Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  // the badge: the true internal resistance inside r ± Δr
  const badge =
    g.calc.r !== null && g.calc.dr !== null && precisionBadge(g.calc.r, g.calc.dr, h.r0);
  const fit = computeVI(doneReadings(g), VI_PARAMS.R1);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP32_ID,
    experimentVersion: EXP32_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      E: r4(h.E0),
      r: r4(h.r0),
      rFromPoints: fit ? r4(fit.r) : null,
      EFromPoints: fit ? r4(fit.E) : null,
    },
    readings: g.readings,
    procedure: g.procedure,
    graph: g.graph,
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
    ...passesField(g),
    restarts: g.restarts,
    startedAt: g.startedAt,
    finishedAt: now.toISOString(),
  });
}
