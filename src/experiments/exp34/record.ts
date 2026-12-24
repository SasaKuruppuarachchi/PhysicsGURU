/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp34Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { computeAlpha } from '../../sim/alphaCalc';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { columns } from './analysis';
import { useRun } from './run';
import { CONFIG, EXP34_ID, EXP34_VERSION } from './content';
import { scoresOf } from './scoring';

const r3 = (x: number) => Math.round(x * 1000) / 1000;

export function buildAttempt(now = new Date()): Exp34Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const coil = run.lab.coil;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const badge =
    g.calc.alpha !== null &&
    g.calc.dAlpha !== null &&
    precisionBadge(g.calc.alpha, g.calc.dAlpha, coil.alpha);
  const cols = columns(g);
  const fromPoints = cols.length >= 2 ? (computeAlpha(cols)?.alpha ?? null) : null;
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP34_ID,
    experimentVersion: EXP34_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      R0: coil.R0,
      alpha: coil.alpha,
      room: coil.room,
      endACm: r3(h.endACm),
      endBCm: r3(h.endBCm),
      alphaFromPoints: fromPoints === null ? null : Number(fromPoints.toPrecision(4)),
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
