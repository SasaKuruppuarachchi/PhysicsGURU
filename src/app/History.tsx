import { lazy, Suspense, useEffect, useState } from 'react';
import { fmtDM } from '../sim/spectroCalc';
import { useNav } from './nav';
import { useSettings } from './settings';
import { useT, type CommonKey } from '../i18n';
import { TopBar } from './Settings';
import { listAttempts } from '../storage/db';
import { downloadJson, exportFileName, exportPayload } from '../storage/export';
import type { AttemptRecord } from '../storage/attempt';
import { Stars, fmtSig } from '../ui/Stars';
import { experimentById } from '../engine/registry';
import { ASK_ON } from '../ask/flag';
import { toResults } from '../progress/fromAttempt';
import { rewards } from '../progress/rewards';
import { RewardsCard } from '../progress/RewardsCard';
import { SkillsCard } from '../progress/SkillsCard';

// the teacher's words come before any score (D79)
const MyFeedback = ASK_ON ? lazy(() => import('../ask/Feedback')) : null;

const numberOf = (id: string) => experimentById(id)?.numberKey;
/** a latent heat in units of 10⁵ J kg⁻¹, as students write it: 3.39 */
const fmt5 = (x: number) => (x / 1e5).toFixed(2);
const fmt6 = (x: number) => (x / 1e6).toFixed(2);

/** Attempt history (IndexedDB) and "Export my results (JSON)". Does not load three.js. */
export function History() {
  const t = useT();
  const up = useNav((s) => s.up);
  const lang = useSettings((s) => s.lang);
  const [list, setList] = useState<AttemptRecord[] | null>(null);
  useEffect(() => {
    let live = true;
    void listAttempts().then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, []);
  const locale = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-LK' : 'en-GB';
  const got = list && rewards(list);

  return (
    <main className="screen" data-testid="history">
      <TopBar title={t('history.title')} onBack={() => up()} backLabel={t('nav.back')} />
      {MyFeedback && (
        <Suspense fallback={null}>
          <MyFeedback quiet />
        </Suspense>
      )}
      {list && <SkillsCard results={toResults(list)} own />}
      {list === null ? (
        <p className="muted">{t('history.loading')}</p>
      ) : list.length === 0 ? (
        <p className="muted">{t('history.empty')}</p>
      ) : (
        <>
          <p className="history-xp">
            <strong>{t('history.totalXp', { xp: got!.xp })}</strong>
          </p>
          <RewardsCard r={got!} />
          <ul className="history-list">
            {list.map((r) => {
              const starList = Object.values(r.stars);
              const starSum = starList.reduce<number>((a, b) => a + b, 0);
              return (
                <li key={r.id} className="card history-item" data-testid="history-item">
                  <div className="history-head">
                    <strong>
                      {numberOf(r.experimentId) && t(numberOf(r.experimentId)!)}
                      {r.experimentId === 'exp26' && (
                        <> · {t(`material.${r.hidden.material}` as CommonKey)}</>
                      )}
                    </strong>
                    <span className="muted">
                      {new Date(r.finishedAt ?? r.startedAt).toLocaleString(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                  {r.experimentId === 'exp25' &&
                    r.calc.gamma !== null &&
                    r.calc.dGamma !== null && (
                      <p className="history-s">
                        γ<sub>V</sub> = ({(r.calc.gamma * 1000).toFixed(2)} ±{' '}
                        {(r.calc.dGamma * 1000).toFixed(2)}) × 10⁻³ °C⁻¹{' '}
                        <span className="muted">
                          ({t('history.true', { v: (r.hidden.apparatusGamma * 1000).toFixed(2) })})
                        </span>
                        {r.precisionBadge && ' 🎯'}
                      </p>
                    )}
                  {r.experimentId === 'exp26' && r.calc.S !== null && r.calc.dS !== null && (
                    <p className="history-s">
                      S = {fmtSig(r.calc.S)} ± {fmtSig(r.calc.dS)} J kg⁻¹ K⁻¹{' '}
                      <span className="muted">
                        ({t('history.true', { v: fmtSig(r.hidden.trueS) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp27' && r.calc.S !== null && r.calc.dS !== null && (
                    <p className="history-s">
                      s<sub>l</sub> = {fmtSig(r.calc.S)} ± {fmtSig(r.calc.dS)} J kg⁻¹ K⁻¹{' '}
                      <span className="muted">
                        ({t('history.true', { v: fmtSig(r.hidden.liquidS) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp28' && r.calc.L !== null && r.calc.dL !== null && (
                    <p className="history-s">
                      L = ({fmt5(r.calc.L)} ± {fmt5(r.calc.dL)}) × 10⁵ J kg⁻¹{' '}
                      <span className="muted">
                        ({t('history.true', { v: `${fmt5(r.hidden.trueL)} × 10⁵` })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp31' && r.calc.k !== null && r.calc.dk !== null && (
                    <p className="history-s">
                      k = ({r.calc.k.toFixed(0)} ± {Math.max(1, r.calc.dk).toFixed(0)}) W m⁻¹ K⁻¹{' '}
                      <span className="muted">
                        ({t('history.true', { v: r.hidden.trueK.toFixed(0) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp29' && r.calc.L !== null && r.calc.dL !== null && (
                    <p className="history-s">
                      L = ({fmt6(r.calc.L)} ± {fmt6(r.calc.dL)}) × 10⁶ J kg⁻¹{' '}
                      <span className="muted">
                        ({t('history.true', { v: `${fmt6(r.hidden.trueL)} × 10⁶` })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp30' && r.calc.RH !== null && r.calc.dRH !== null && (
                    <p className="history-s">
                      R<sub>H</sub> = {r.calc.RH.toFixed(1)} ± {r.calc.dRH.toFixed(1)} %{' '}
                      {r.hidden.trueRH !== null && (
                        <span className="muted">
                          ({t('history.true', { v: r.hidden.trueRH.toFixed(1) })})
                        </span>
                      )}
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp32' && r.calc.r !== null && r.calc.E !== null && (
                    <p className="history-s">
                      r = {r.calc.r.toFixed(2)} Ω · E = {r.calc.E.toFixed(3)} V{' '}
                      <span className="muted">
                        (
                        {t('history.true', {
                          v: `${r.hidden.r.toFixed(2)} Ω, ${r.hidden.E.toFixed(3)} V`,
                        })}
                        )
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp34' &&
                    r.calc.alpha !== null &&
                    r.calc.dAlpha !== null && (
                      <p className="history-s">
                        α = ({(r.calc.alpha * 1e3).toPrecision(3)} ±{' '}
                        {(r.calc.dAlpha * 1e3).toPrecision(1)}) × 10⁻³ °C⁻¹{' '}
                        <span className="muted">
                          ({t('history.true', { v: `${(r.hidden.alpha * 1e3).toFixed(2)} × 10⁻³` })}
                          )
                        </span>
                        {r.precisionBadge && ' 🎯'}
                      </p>
                    )}
                  {r.experimentId === 'exp35' &&
                    r.calc.ratio !== null &&
                    r.calc.dRatio !== null && (
                      <p className="history-s">
                        E₁/E₂ = {r.calc.ratio.toFixed(3)} ± {r.calc.dRatio.toPrecision(1)}{' '}
                        <span className="muted">
                          ({t('history.true', { v: r.hidden.ratio.toFixed(3) })})
                        </span>
                        {r.precisionBadge && ' 🎯'}
                      </p>
                    )}
                  {r.experimentId === 'exp21i' && r.calc.result !== null && (
                    <p className="history-s">
                      A = {fmtDM(r.calc.result)}{' '}
                      <span className="muted">
                        ({t('history.true', { v: fmtDM(r.hidden.A * 60, 1) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp21ii' && r.calc.result !== null && (
                    <p className="history-s">
                      n = {r.calc.result.toFixed(4)}{' '}
                      <span className="muted">
                        ({t('history.true', { v: r.hidden.n.toFixed(4) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {(r.experimentId === 'exp22i' || r.experimentId === 'exp22ii') &&
                    r.calc.f !== null &&
                    r.calc.df !== null && (
                      <p className="history-s">
                        f = {r.calc.f.toFixed(1)} ± {r.calc.df.toPrecision(1)} cm{' '}
                        <span className="muted">
                          ({t('history.true', { v: r.hidden.f.toFixed(1) })})
                        </span>
                        {r.precisionBadge && ' 🎯'}
                      </p>
                    )}
                  {r.experimentId === 'exp37' && r.calc.r !== null && r.calc.dr !== null && (
                    <p className="history-s">
                      r = {r.calc.r.toFixed(2)} ± {r.calc.dr.toPrecision(1)} Ω{' '}
                      <span className="muted">
                        ({t('history.true', { v: r.hidden.r.toFixed(2) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  {r.experimentId === 'exp33' && r.calc.R !== null && r.calc.dR !== null && (
                    <p className="history-s">
                      R = {r.calc.R.toPrecision(4)} ± {r.calc.dR.toPrecision(1)} Ω{' '}
                      <span className="muted">
                        ({t('history.true', { v: r.hidden.R.toFixed(2) })})
                      </span>
                      {r.precisionBadge && ' 🎯'}
                    </p>
                  )}
                  <p className="history-meta">
                    <Stars
                      n={Math.round(starSum / Math.max(1, starList.length))}
                      label={t('history.stars', { n: starSum })}
                    />{' '}
                    {t('history.stars', { n: starSum })} · +{r.xp + (got!.byId[r.id]?.bonusXp ?? 0)}{' '}
                    XP
                    {(got!.byId[r.id]?.times ?? 1) > 1 && ` (${got!.byId[r.id]!.times}×)`} ·{' '}
                    {t(`history.mode.${r.mode}` as CommonKey)}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <button
        className="btn primary"
        data-testid="export-all"
        disabled={!list || list.length === 0}
        onClick={() => list && downloadJson(exportFileName(), exportPayload(list))}
      >
        ⤓ {t('history.export')}
      </button>
    </main>
  );
}
