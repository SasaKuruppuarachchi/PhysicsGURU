/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp33Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { endCorrectedR } from '../../sim/bridgeCalc';
import { useSettings } from '../../app/settings';
import { doneReadings, useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP33_ID, EXP33_VERSION } from './content';
import { scoresOf } from './scoring';

const r3 = (x: number) => Math.round(x * 1000) / 1000;

export function buildAttempt(now = new Date()): Exp33Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const badge = g.calc.R !== null && g.calc.dR !== null && precisionBadge(g.calc.R, g.calc.dR, h.R);
  const done = doneReadings(g);
  const corr = done.length >= 2 ? endCorrectedR(done, h.endACm, h.endBCm) : null;
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP33_ID,
    experimentVersion: EXP33_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      R: h.R,
      endACm: r3(h.endACm),
      endBCm: r3(h.endBCm),
      endCorrectedR: corr === null ? null : r3(corr),
    },
    readings: g.readings,
    procedure: g.procedure,
    table: g.table,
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
