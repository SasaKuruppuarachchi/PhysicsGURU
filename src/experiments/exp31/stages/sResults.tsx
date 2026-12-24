import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { k, dk, ks } = rec.calc;
  const trueK = rec.hidden.trueK;
  const diff = k !== null ? ((k - trueK) / trueK) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {k !== null && dk !== null && (
          <p className="big-result" data-testid="results-k">
            k = ({k.toFixed(0)} ± {Math.max(1, dk).toFixed(0)}) <small>W m⁻¹ K⁻¹</small>
          </p>
        )}
        {ks.length > 1 && (
          <p className="muted" data-testid="results-trials">
            {ks.map((x, i) => `k${'₁₂₃₄₅₆'[i] ?? i + 1} = ${x.toFixed(0)}`).join(' · ')}
          </p>
        )}
        <p>{et('results.trueK', { k: trueK.toFixed(0) })}</p>
        {diff !== null && (
          <p>{et('results.diff', { p: (diff < 0 ? '−' : '+') + Math.abs(diff).toFixed(1) })}</p>
        )}
        {diff !== null && diff > 3 && !rec.procedure.mercury && (
          <p className="muted" data-testid="results-why-mercury">
            {et('results.whyMercury')}
          </p>
        )}
        {rec.precisionBadge ? (
          <p className="badge pop-in" data-testid="precision-badge">
            🎯 <b {...enLang(et('results.badgeName'))}>{et('results.badgeName')}</b> —{' '}
            {et('results.badgeWhy')}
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
  useWaitingFor: () => null, // full screen: no Next
  Panel: Results,
  fullScreen: true,
};
