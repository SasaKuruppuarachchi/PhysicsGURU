import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** Decimals for a result and its error: the error to one significant figure (at least two). */
function decimalsFor(err: number): number {
  return err > 0 ? Math.max(2, -Math.floor(Math.log10(err))) : 2;
}

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { r, dr, E, dE } = rec.calc;
  const h = rec.hidden;
  const inside = (v: number | null, d: number | null, truth: number) =>
    v !== null && d !== null && Math.abs(v - truth) <= d;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {r !== null && dr !== null && (
          <p className="big-result" data-testid="results-r">
            r = ({r.toFixed(decimalsFor(dr))} ± {dr.toFixed(decimalsFor(dr))}) Ω
          </p>
        )}
        {E !== null && dE !== null && (
          <p className="big-result" data-testid="results-E">
            E = ({E.toFixed(decimalsFor(dE))} ± {dE.toFixed(decimalsFor(dE))}) V
          </p>
        )}
        <p>{et('results.truth', { r: h.r.toFixed(2), E: h.E.toFixed(3) })}</p>
        {h.rFromPoints !== null && (
          <p className="muted" data-testid="results-points">
            {et('results.points', {
              r: h.rFromPoints.toFixed(2),
              E: (h.EFromPoints ?? 0).toFixed(3),
            })}
          </p>
        )}
        {rec.precisionBadge ? (
          <p className="badge pop-in" data-testid="precision-badge">
            🎯 <b {...enLang(et('results.badgeName'))}>{et('results.badgeName')}</b> —{' '}
            {et('results.badgeWhy')}
          </p>
        ) : (
          <p className="muted">
            {inside(E, dE, h.E) ? et('results.rOutside') : et('results.noBadge')}
          </p>
        )}
      </section>
      <StarsCard rec={rec} categories={CONFIG.categories} />
      <MistakesCard mistakes={rec.mistakes} />
      <AnswersReview rec={rec} />
      <ResultsActions rec={rec} saved={saved} againNote={et('results.againNote')} />
    </div>
  );
}

export const resultsStage: StageModule = {
  id: 'results',
  camera: 'overview',
  titleKey: 'results.title',
  instrKey: 'results.title',
  hintKey: 'results.title',
  enter: () => {
    const rec = buildAttempt();
    useGame.setState({ record: rec, saved: null });
    void saveAttempt(rec).then((ok) => useGame.setState({ saved: ok }));
  },
  useWaitingFor: () => null,
  Panel: Results,
  fullScreen: true,
};
