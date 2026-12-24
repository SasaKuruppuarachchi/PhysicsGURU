/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp25Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { gammaFromPoints } from '../../sim/gasCalc';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { D_ATMOSPHERE, graphPoints } from './analysis';
import { useRun } from './run';
import { CONFIG, EXP25_ID, EXP25_VERSION } from './content';
import { scoresOf } from './scoring';

export function buildAttempt(now = new Date()): Exp25Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const apparatus = run.lab.apparatusGamma();
  const badge =
    g.calc.gamma !== null &&
    g.calc.dGamma !== null &&
    precisionBadge(g.calc.gamma, g.calc.dGamma, apparatus);
  const pts = graphPoints(g);
  const atm = g.readings.atmosphere?.value ?? h.atmosphere;
  const fromPoints =
    pts.length >= 2 ? (gammaFromPoints(pts, atm, D_ATMOSPHERE)?.gamma ?? null) : null;
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP25_ID,
    experimentVersion: EXP25_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      room: h.room,
      atmosphere: h.atmosphere,
      bulbCm3: h.bulbCm3,
      deadCm3: h.deadCm3,
      apparatusGamma: Number(apparatus.toPrecision(4)),
      gammaFromPoints: fromPoints === null ? null : Number(fromPoints.toPrecision(4)),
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
