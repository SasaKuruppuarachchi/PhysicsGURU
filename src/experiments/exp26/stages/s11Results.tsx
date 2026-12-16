import type { StageModule } from '../../../engine/stages';
import { useGame } from '../game';
import { useExpT, type Exp26Key } from '../i18n';
import { useT, type CommonKey } from '../../../i18n';
import { enLang } from '../../../i18n/translator';
import { useNav } from '../../../app/nav';
import { buildAttempt } from '../record';
import { startAttempt } from '../flow';
import { saveAttempt } from '../../../storage/db';
import { downloadJson, exportFileName, exportPayload } from '../../../storage/export';
import { CATEGORIES } from '../../../sim/scoring';
import { Stars, fmtSig, useCountUp } from '../../../ui/Stars';
import { InstallCard } from '../../../app/InstallCard';
import { play } from '../../../ui/sound';
import { useEffect } from 'react';

function Results() {
  const t = useT();
  const et = useExpT();
  const go = useNav((s) => s.go);
  const rec = useGame((s) => s.record);
  const saved = useGame((s) => s.saved);
  const xp = useCountUp(rec?.xp ?? 0, 1200, 900);
  useEffect(() => {
    if (rec) play('done');
  }, [rec]);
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

      <section className="card">
        <h3>{et('results.stars')}</h3>
        <ul className="star-list">
          {CATEGORIES.map((c, i) => (
            <li key={c}>
              <span>{et(`results.cat.${c}` as Exp26Key)}</span>
              <span className="star-score">
                <Stars
                  n={rec.stars[c]}
                  label={et('results.starsAria', { n: rec.stars[c] })}
                  delay={300 + i * 380}
                />
                <span className="muted"> {Math.round(rec.scores[c] * 100)} %</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="total">
          {et('results.total', { p: Math.round(rec.total * 100) })} ·{' '}
          <strong
            data-testid="results-xp"
            className="xp-gain"
            aria-label={et('results.xp', { xp: rec.xp })}
          >
            {et('results.xp', { xp })}
          </strong>
        </p>
      </section>

      <section className="card">
        <h3>{et('results.mistakes')}</h3>
        {rec.mistakes.length === 0 ? (
          <p>{et('results.noMistakes')}</p>
        ) : (
          <ul className="mistake-list" data-testid="results-mistakes">
            {rec.mistakes.map((m) => (
              <li key={m.tag}>
                <strong>⚠ {et(`mistake.${m.tag}.title` as Exp26Key)}</strong>
                <span>{et(`mistake.${m.tag}.why` as Exp26Key)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="muted" role="status" data-testid="results-saved">
        {saved === null ? '' : saved ? et('results.saved') : et('results.notSaved')}
      </p>
      <InstallCard />
      <div className="results-actions">
        <button className="btn primary" data-testid="again" onClick={() => startAttempt()}>
          ↻ <span {...enLang(et('results.again'))}>{et('results.again')}</span>{' '}
          <small>({et('results.againNote')})</small>
        </button>
        <button
          className="btn"
          data-testid="export"
          onClick={() => downloadJson(exportFileName(), exportPayload([rec]))}
        >
          ⤓ <span {...enLang(t('history.export'))}>{t('history.export')}</span>
        </button>
        <button className="btn" onClick={() => go({ name: 'history' })}>
          📊 <span {...enLang(t('nav.history'))}>{t('nav.history')}</span>
        </button>
        <button className="btn" onClick={() => go({ name: 'home' })}>
          🏠 <span {...enLang(t('nav.home'))}>{t('nav.home')}</span>
        </button>
      </div>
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
