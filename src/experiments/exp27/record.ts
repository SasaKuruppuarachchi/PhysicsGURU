/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp27Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP27_ID, EXP27_VERSION } from './content';
import { scoresOf } from './scoring';

const r2 = (x: number) => Math.round(x * 100) / 100;

export function buildAttempt(now = new Date()): Exp27Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const badge =
    g.calc.S !== null && g.calc.dS !== null && precisionBadge(g.calc.S, g.calc.dS, h.liquidS);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP27_ID,
    experimentVersion: EXP27_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      liquidS: Math.round(h.liquidS),
      calorimeterMassG: r2(h.calorimeterMass * 1000),
      roomTemp: r2(h.roomStart),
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
