import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { useT, type CommonKey } from '../../../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CATEGORIES } from '../../../sim/scoring';
import { fmtSig } from '../../../ui/Stars';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

function Results() {
  const t = useT();
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const { S, dS } = rec.calc;
  const trueS = rec.hidden.trueS;
  const diff = S !== null ? ((S - trueS) / trueS) * 100 : null;
  const material = t(`material.${rec.hidden.material}` as CommonKey);

  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>

      <section className="card result-main">
        <p className="reveal" data-testid="results-material">
          {et('results.material', { name: material })}
        </p>
        {S !== null && dS !== null && (
          <p className="big-result" data-testid="results-S">
            S = {fmtSig(S)} ± {fmtSig(dS)} <small>J kg⁻¹ K⁻¹</small>
          </p>
        )}
        <p>{et('results.trueS', { s: fmtSig(trueS) })}</p>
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
        {diff !== null && diff < 0 && <p className="hint">{et('results.lowNote')}</p>}
      </section>

      <StarsCard rec={rec} categories={CATEGORIES} />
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
