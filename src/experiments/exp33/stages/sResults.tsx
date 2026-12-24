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
  const { R, dR } = rec.calc;
  const trueR = rec.hidden.R;
  const diff = R !== null ? R - trueR : null;
  // the gap is mostly the end resistances (a real effect of the bridge, not careless work)
  const ec = rec.hidden.endCorrectedR;
  const endsExplain = diff !== null && ec !== null && Math.abs(ec - trueR) < Math.abs(diff) / 2;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {R !== null && dR !== null && (
          <p className="big-result" data-testid="results-R">
            R = ({R.toFixed(decimalsFor(dR))} ± {dR.toFixed(decimalsFor(dR))}) Ω
          </p>
        )}
        <p>{et('results.trueR', { r: trueR.toFixed(2) })}</p>
        {diff !== null && (
          <p>{et('results.diff', { p: (diff < 0 ? '−' : '+') + Math.abs(diff).toFixed(2) })}</p>
        )}
        {rec.hidden.endCorrectedR !== null && (
          <p className="muted" data-testid="results-ends">
            {et('results.ends', {
              a: rec.hidden.endACm.toFixed(1),
              b: rec.hidden.endBCm.toFixed(1),
              r: rec.hidden.endCorrectedR.toFixed(2),
            })}
          </p>
        )}
        {rec.precisionBadge ? (
          <p className="badge pop-in" data-testid="precision-badge">
            🎯 <b {...enLang(et('results.badgeName'))}>{et('results.badgeName')}</b> —{' '}
            {et('results.badgeWhy')}
          </p>
        ) : endsExplain ? (
          <p className="result-note" data-testid="results-ends-found">
            🔍 {et('results.noBadgeEnds', { p: `${Math.abs(ec! - trueR).toFixed(2)} Ω` })}
          </p>
        ) : (
          <p className="muted">{et('results.noBadge')}</p>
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
