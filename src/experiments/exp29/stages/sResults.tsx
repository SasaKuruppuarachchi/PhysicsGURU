import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** 2.26 × 10⁶ (three significant figures, as students write L). */
export function sci(x: number): string {
  const e = Math.floor(Math.log10(Math.abs(x)));
  const sup = String(e)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUP[Number(d)]))
    .join('');
  return `${(x / 10 ** e).toFixed(2)} × 10${sup}`;
}

/** decimals of L and ΔL in units of 10⁶: one more when ΔL is under 0.01 × 10⁶ */
function places(dL: number): number {
  return dL < 0.95e4 ? 3 : 2;
}

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { L, dL, Ls } = rec.calc;
  const trueL = rec.hidden.trueL;
  const diff = L !== null ? ((L - trueL) / trueL) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {L !== null && dL !== null && (
          <p className="big-result" data-testid="results-L">
            L = ({(L / 1e6).toFixed(places(dL))} ± {(dL / 1e6).toFixed(places(dL))}) × 10⁶{' '}
            <small className="nowrap">J kg⁻¹</small>
          </p>
        )}
        {Ls.length > 1 && (
          <p className="muted" data-testid="results-trials">
            {Ls.map((x, i) => `L${'₁₂₃₄₅₆'[i] ?? i + 1} = ${sci(x)}`).join(' · ')}
          </p>
        )}
        <p>{et('results.trueL', { l: sci(trueL) })}</p>
        {diff !== null && (
          <p>{et('results.diff', { p: (diff < 0 ? '−' : '+') + Math.abs(diff).toFixed(1) })}</p>
        )}
        {/* a careful run comes out a little low: heat is lost while the water mixes (T34) */}
        {diff !== null && diff < 0 && diff > -3 && L !== null && dL !== null && L + dL < trueL && (
          <p className="muted" data-testid="results-why-low">
            {et('results.whyLow')}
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
