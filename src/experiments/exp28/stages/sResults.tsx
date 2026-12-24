import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** 3.38 × 10⁵ (three significant figures, as students write L). */
export function sci(x: number): string {
  const e = Math.floor(Math.log10(Math.abs(x)));
  return `${(x / 10 ** e).toFixed(2)} × 10${e === 5 ? '⁵' : e === 4 ? '⁴' : e === 3 ? '³' : `^${e}`}`;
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
            L = ({sci(L)} ± {(dL / 1e5).toFixed(2)} × 10⁵) <small>J kg⁻¹</small>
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
