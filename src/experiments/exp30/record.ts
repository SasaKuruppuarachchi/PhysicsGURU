/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type Exp30Attempt } from '../../storage/attempt';
import { precisionBadge, stars, weightedTotalOf, xpFor } from '../../sim/scoring';
import { passesField } from '../../engine/ladder';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP30_ID, EXP30_VERSION } from './content';
import { scoresOf } from './scoring';

const r2 = (x: number) => Math.round(x * 100) / 100;

/** True RH at the room temperature the student's θ₁ and θ₂ stand for (their true values), %. */
export function trueRH(): number | null {
  const g = useGame.getState();
  const { theta1, theta2 } = g.readings;
  if (!theta1 || !theta2) return null;
  const lab = useRun.getState().lab;
  return lab.humidityAt((lab.roomTemp(theta1.t) + lab.roomTemp(theta2.t)) / 2) * 100;
}

export function buildAttempt(now = new Date()): Exp30Attempt {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotalOf(scores, CONFIG.weights, CONFIG.categories);
  // a free pass saves the XP of an unlocked answer, never its marks (D87)
  const xpTotal = weightedTotalOf(scoresOf(g, true), CONFIG.weights, CONFIG.categories);
  const rh = trueRH();
  const badge =
    g.calc.RH !== null &&
    g.calc.dRH !== null &&
    rh !== null &&
    precisionBadge(g.calc.RH, g.calc.dRH, rh);
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP30_ID,
    experimentVersion: EXP30_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      dewPoint: r2(h.dewPoint),
      trueRH: rh === null ? null : r2(rh),
      roomStart: r2(h.roomStart),
    },
    readings: g.readings,
    procedure: g.procedure,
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
