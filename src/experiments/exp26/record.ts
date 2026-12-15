/** Build the attempt record (the future sync payload) from the finished run. */
import { ATTEMPT_SCHEMA, newAttemptId, type AttemptRecord } from '../../storage/attempt';
import {
  CATEGORIES,
  precisionBadge,
  stars,
  weightedTotal,
  xpFor,
  type CategoryScores,
} from '../../sim/scoring';
import { useSettings } from '../../app/settings';
import { useGame } from './game';
import { useRun } from './run';
import { CONFIG, EXP26_ID, EXP26_VERSION } from './content';
import { calcScore, graphScore, procedureScore, readingsScore, vivaScore } from './scoring';

const r2 = (x: number) => Math.round(x * 100) / 100;

export function scoresOf(g = useGame.getState()): CategoryScores {
  return {
    procedure: procedureScore(g.mistakes, g.hintsUsed),
    readings: readingsScore(g.readings),
    graph: graphScore(g.mistakes, g.graph),
    calculation: calcScore(g.calc),
    viva: vivaScore(g.viva),
  };
}

export function buildAttempt(now = new Date()): AttemptRecord {
  const g = useGame.getState();
  const run = useRun.getState();
  const s = useSettings.getState();
  const h = run.lab.hidden;
  const scores = scoresOf(g);
  const total = weightedTotal(scores, CONFIG.weights);
  const badge = g.calc.S !== null && g.calc.dS !== null && precisionBadge(g.calc.S, g.calc.dS, h.S);
  const starMap = Object.fromEntries(
    CATEGORIES.map((c) => [c, stars(scores[c])]),
  ) as AttemptRecord['stars'];
  return structuredClone({
    schema: ATTEMPT_SCHEMA,
    id: newAttemptId(),
    experimentId: EXP26_ID,
    experimentVersion: EXP26_VERSION,
    appVersion: __APP_VERSION__,
    mode: g.mode,
    lang: s.lang,
    seed: run.seed,
    altitudeM: s.altitudeM,
    hidden: {
      material: h.material,
      trueS: h.S,
      sampleMassG: r2(h.sampleMass * 1000),
      calorimeterMassG: r2(h.calorimeterMass * 1000),
      roomTemp: r2(h.roomTemp),
      steamTemp: r2(h.steamTemp),
    },
    readings: g.readings,
    procedure: g.procedure,
    graph: g.graph,
    calc: g.calc,
    viva: g.viva,
    scores: Object.fromEntries(
      CATEGORIES.map((c) => [c, Math.round(scores[c] * 1000) / 1000]),
    ) as CategoryScores,
    stars: starMap,
    total: Math.round(total * 1000) / 1000,
    xp: xpFor(total, badge),
    precisionBadge: badge,
    mistakes: g.mistakes,
    hintsUsed: g.hintsUsed,
    restarts: g.restarts,
    startedAt: g.startedAt,
    finishedAt: now.toISOString(),
  });
}
