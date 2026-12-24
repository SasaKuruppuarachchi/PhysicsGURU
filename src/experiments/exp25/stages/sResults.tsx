import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG, IDEAL_GAMMA_TEXT } from '../content';
import { IDEAL_GAMMA } from '../../../sim/gasParams';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** γV and ΔγV written out in units of 10⁻³ °C⁻¹ (students compare 3.6 with 3.66, not 0.0036). */
const milli = (v: number, d: number) => (v * 1000).toFixed(d);

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { gamma, dGamma } = rec.calc;
  const h = rec.hidden;
  const d =
    dGamma !== null && dGamma > 0 ? Math.max(2, 1 - Math.floor(Math.log10(dGamma * 1000))) : 2;
  const off = gamma !== null ? (gamma / IDEAL_GAMMA - 1) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {gamma !== null && dGamma !== null && (
          <p className="big-result" data-testid="results-gamma">
            γV = ({milli(gamma, d)} ± {milli(dGamma, d)}) × 10⁻³ °C⁻¹
          </p>
        )}
        <p>{et('results.ideal', { g: IDEAL_GAMMA_TEXT })}</p>
        {off !== null && (
          <p>{et('results.diff', { p: (off < 0 ? '−' : '+') + Math.abs(off).toFixed(1) })}</p>
        )}
        <p data-testid="results-apparatus">
          {et('results.apparatus', { g: milli(h.apparatusGamma, 2) })}
        </p>
        <p className="muted">{et('results.whyLow')}</p>
        {h.gammaFromPoints !== null && (
          <p className="muted" data-testid="results-points">
            {et('results.points', { g: milli(h.gammaFromPoints, 2) })}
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
