import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** Decimals that show the error to one significant figure, and the value to the same place. */
const decimals = (d: number | null) =>
  d !== null && d > 0 ? Math.max(1, -Math.floor(Math.log10(d))) : 2;

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const h = rec.hidden;
  const { calc } = rec;
  const off = calc.r !== null ? (calc.r / h.r - 1) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {calc.r !== null && calc.dr !== null && (
          <p className="big-result" data-testid="results-r">
            r = {calc.r.toFixed(decimals(calc.dr))} ± {calc.dr.toFixed(decimals(calc.dr))} Ω
          </p>
        )}
        <p>{et('results.trueR', { r: h.r.toFixed(3), e: h.E.toFixed(3) })}</p>
        {off !== null && (
          <p data-testid="results-diff">
            {et('results.diff', { p: (off < 0 ? '−' : '+') + Math.abs(off).toFixed(1) })}
          </p>
        )}
        {rec.precisionBadge ? (
          <p className="badge pop-in" data-testid="precision-badge">
            🎯 <b {...enLang(et('results.badgeName'))}>{et('results.badgeName')}</b> —{' '}
            {et('results.badgeWhy')}
          </p>
        ) : off !== null && Math.abs(off) <= 1 ? (
          <p data-testid="results-close">{et('results.close')}</p>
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
