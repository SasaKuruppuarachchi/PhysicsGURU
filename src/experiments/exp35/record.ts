/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp35Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP35_ID, EXP35_VERSION } from './content';
import { scoresOf } from './scoring';

const r4 = (x: number) => Math.round(x * 10000) / 10000;

/** The cells' true ratio E₁/E₂ (Leclanché over Daniell). */
export function trueRatio(): number {
  const c = useRun.getState().lab.hidden.cells;
  return c.L.E0 / c.D.E0;
}

export function buildAttempt(now = new Date()): Exp35Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const ratio = trueRatio();
  const badge =
    g.calc.ratio !== null &&
    g.calc.dRatio !== null &&
    precisionBadge(g.calc.ratio, g.calc.dRatio, ratio);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP35_ID,
    experimentVersion: EXP35_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      E1: r4(h.cells.L.E0),
      E2: r4(h.cells.D.E0),
      ratio: r4(ratio),
      wireOhms: r4(h.rhoPerCm * run.lab.wireCm),
      endACm: r4(h.endACm),
    },
    readings: g.readings,
    procedure: g.procedure,
    ratios: g.ratios,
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
