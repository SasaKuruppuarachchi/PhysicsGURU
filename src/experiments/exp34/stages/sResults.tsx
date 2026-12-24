import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** α and Δα written out in units of 10⁻³ °C⁻¹ (students compare 4.1 with 4.3, not 0.0041). */
const milli = (v: number, d: number) => (v * 1000).toFixed(d);

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { alpha, dAlpha } = rec.calc;
  const h = rec.hidden;
  const d =
    dAlpha !== null && dAlpha > 0 ? Math.max(2, 1 - Math.floor(Math.log10(dAlpha * 1000))) : 2;
  const off = alpha !== null ? (alpha / h.alpha - 1) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {alpha !== null && dAlpha !== null && (
          <p className="big-result" data-testid="results-alpha">
            α = ({milli(alpha, d)} ± {milli(dAlpha, d)}) × 10⁻³ °C⁻¹
          </p>
        )}
        <p>{et('results.trueAlpha', { a: milli(h.alpha, 2), r: h.R0.toFixed(1) })}</p>
        {off !== null && (
          <p>{et('results.diff', { p: (off < 0 ? '−' : '+') + Math.abs(off).toFixed(1) })}</p>
        )}
        {h.alphaFromPoints !== null && (
          <p className="muted" data-testid="results-points">
            {et('results.points', { a: milli(h.alphaFromPoints, 2) })}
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
  useWaitingFor: () => null,
  Panel: Results,
  fullScreen: true,
};
