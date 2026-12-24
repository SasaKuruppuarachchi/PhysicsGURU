import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { enLang } from '../../../i18n/translator';
import { buildAttempt } from '../record';
import { saveAttempt } from '../../../storage/db';
import { CONFIG } from '../content';
import { AnswersReview, MistakesCard, ResultsActions, StarsCard } from '../../../ui/ResultsParts';

/** decimals that show the error to two significant figures (at least 3) */
/** Decimals that show the error to one significant figure, and the value to the same place. */
const decimals = (d: number | null) =>
  d !== null && d > 0 ? Math.max(1, -Math.floor(Math.log10(d))) : 3;

function Row({
  label,
  v,
  d,
  truth,
}: {
  label: string;
  v: number | null;
  d: number | null;
  truth: number;
}) {
  const et = useExpT();
  if (v === null) return null;
  const n = decimals(d);
  const off = (v / truth - 1) * 100;
  return (
    <li>
      <b>{label}</b> E₁/E₂ = {v.toFixed(n)}
      {d !== null && <> ± {d.toFixed(n)}</>} ·{' '}
      {et('results.diff', { p: (off < 0 ? '−' : '+') + Math.abs(off).toFixed(2) })}
    </li>
  );
}

function Results() {
  const et = useExpT();
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  if (!rec) return null;
  const h = rec.hidden;
  const { ratios, calc } = rec;
  const values = [ratios.a, ratios.b, calc.ratio].filter((v): v is number => v !== null);
  const spread =
    values.length === 3 ? ((Math.max(...values) - Math.min(...values)) / h.ratio) * 100 : null;
  return (
    <div className="results" data-testid="results">
      <h2 {...enLang(et('results.title'))}>{et('results.title')}</h2>
      <section className="card result-main">
        {calc.ratio !== null && calc.dRatio !== null && (
          <p className="big-result" data-testid="results-ratio">
            E₁/E₂ = {calc.ratio.toFixed(decimals(calc.dRatio))} ±{' '}
            {calc.dRatio.toFixed(decimals(calc.dRatio))}
          </p>
        )}
        <p>
          {et('results.trueRatio', {
            r: h.ratio.toFixed(4),
            e1: h.E1.toFixed(3),
            e2: h.E2.toFixed(3),
          })}
        </p>
        <ul className="ratio-list" data-testid="results-methods">
          <Row label="(a)" v={ratios.a} d={ratios.dA} truth={h.ratio} />
          <Row label="(b)" v={ratios.b} d={ratios.dB} truth={h.ratio} />
          <Row label={et('results.graphMethod')} v={calc.ratio} d={calc.dRatio} truth={h.ratio} />
        </ul>
        {spread !== null && (
          <p data-testid="results-agree">
            {spread < 0.5
              ? et('results.agree', { p: spread.toFixed(2) })
              : et('results.disagree', { p: spread.toFixed(2) })}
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
