import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { fmtDM } from '../../../sim/spectroCalc';
import { CONFIG, variant } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const h = rec.hidden;
  const r = rec.calc.result;
  const i = variant() === 'i';
  const diff = r === null ? null : i ? r - h.A * 60 : r - h.n;
  const sign = (x: number) => (x < 0 ? '−' : '+');
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {r !== null && (
          <p className="big-result" data-testid="results-main">
            {i ? `A = ${fmtDM(r, 1)}` : `n = ${r.toFixed(4)}`}
          </p>
        )}
        {i ? (
          <p>{et('results.trueA', { a: fmtDM(h.A * 60, 1) })}</p>
        ) : (
          <>
            <p>{et('results.trueN', { n: h.n.toFixed(4) })}</p>
            <p>{et('results.trueDm', { d: fmtDM(h.minDev * 60, 1) })}</p>
          </>
        )}
        {diff !== null && (
          <p data-testid="results-diff">
            {i
              ? et('results.diffA', { d: sign(diff) + Math.abs(diff).toFixed(1) })
              : et('results.diffN', { d: sign(diff) + Math.abs(diff).toFixed(4) })}
          </p>
        )}
        {i && <p className="muted small">{et('results.eccNote', { e: h.eccMin.toFixed(1) })}</p>}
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
