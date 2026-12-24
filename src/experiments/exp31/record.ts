/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp31Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP31_ID, EXP31_VERSION } from './content';
import { scoresOf } from './scoring';

const r2 = (x: number) => Math.round(x * 100) / 100;

export function buildAttempt(now = new Date()): Exp31Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const badge =
    g.calc.k !== null && g.calc.dk !== null && precisionBadge(g.calc.k, g.calc.dk, h.conductivity);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP31_ID,
    experimentVersion: EXP31_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      trueK: r2(h.conductivity),
      roomTemp: r2(h.roomTemp),
      diameterMm: r2(h.diameter * 1000),
      holeSpacingMm: r2(h.holeSpacing * 1000),
    },
    readings: g.readings,
    procedure: { ...g.procedure, mercury: run.lab.state.mercury },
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
