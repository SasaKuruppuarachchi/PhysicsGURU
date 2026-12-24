import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** The error to one significant figure, and the value to the same place (whole J kg⁻¹ K⁻¹ at most). */
function rounded(v: number, d: number): { v: string; d: string } {
  const place = d > 0 ? Math.pow(10, Math.floor(Math.log10(d))) : 1;
  const r = (x: number) => String(Math.round(x / place) * place);
  return { v: r(v), d: r(d) };
}

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const h = rec.hidden;
  const { calc } = rec;
  const off = calc.S !== null ? (calc.S / h.liquidS - 1) * 100 : null;
  const shown = calc.S !== null && calc.dS !== null ? rounded(calc.S, calc.dS) : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {shown && (
          <p className="big-result" data-testid="results-s">
            s<sub>l</sub> = {shown.v} ± {shown.d} J kg⁻¹ K⁻¹
          </p>
        )}
        <p>{et('results.trueS', { s: h.liquidS })}</p>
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
        ) : off !== null && Math.abs(off) <= 2 ? (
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
