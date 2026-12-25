/**
 * The parts of a results screen every experiment shares: the stars per category with the total
 * and XP, what to improve (mistake texts from the experiment's bundle), and the actions.
 */
import { useEffect, useId, useState } from 'react';
import { useLab } from '../engine/lab';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useNav } from '../app/nav';
import { downloadJson, exportFileName, exportPayload } from '../storage/export';
import type { AttemptRecord } from '../storage/attempt';
import { inHomeOrder } from '../engine/registry';
import { CURIOUS, curiousKey } from '../engine/curious';
import { useLabView } from '../engine/labView';
import type { Category } from '../sim/mistakes';
import { PASS_MAX } from '../progress/rewards';
import { useRewards } from '../progress/useRewards';
import { Stars, useCountUp } from './Stars';
import { InstallCard } from '../app/InstallCard';
import { play } from './sound';

export function StarsCard({
  rec,
  categories,
}: {
  rec: AttemptRecord;
  /** the experiment's categories, in order */
  categories: readonly Category[];
}) {
  const et = useLab().useExpT();
  const t = useT();
  const xp = useCountUp(rec.xp, 1200, 900);
  const got = useRewards(rec);
  const r = got?.byId[rec.id];
  useEffect(() => {
    play('done');
  }, [rec]);
  return (
    <section className="card">
      <h3>{et('results.stars')}</h3>
      <ul className="star-list">
        {categories.map((c, i) => (
          <li key={c}>
            <span>{et(`results.cat.${c}`)}</span>
            <span className="star-score">
              <Stars
                n={rec.stars[c] ?? 0}
                label={et('results.starsAria', { n: rec.stars[c] ?? 0 })}
                delay={300 + i * 380}
              />
              <span className="muted"> {Math.round((rec.scores[c] ?? 0) * 100)} %</span>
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
      {got && r && (r.times > 1 || r.passes > 0 || got.streak > 1) && (
        <ul className="reward-list" data-testid="results-rewards">
          {r.times > 1 && (
            <li>
              🎁 <strong>{t('reward.bonus', { k: r.times, xp: r.bonusXp })}</strong>
              <span className="muted">{t(r.times === 3 ? 'reward.why.x3' : 'reward.why.x2')}</span>
            </li>
          )}
          {r.passes > 0 && (
            <li>
              🎟️ <strong>{t('reward.gotPass', { n: r.passes })}</strong>
              <span className="muted">
                {got.passes}/{PASS_MAX}
              </span>
            </li>
          )}
          {got.streak > 1 && (
            <li>
              🔥 {t('reward.streak')}: <strong>{got.streak}</strong>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}

export function MistakesCard({ mistakes }: { mistakes: readonly { tag: string }[] }) {
  const et = useLab().useExpT();
  return (
    <section className="card">
      <h3>{et('results.mistakes')}</h3>
      {mistakes.length === 0 ? (
        <p>{et('results.noMistakes')}</p>
      ) : (
        <ul className="mistake-list" data-testid="results-mistakes">
          {mistakes.map((m) => (
            <li key={m.tag}>
              <strong>⚠ {et(`mistake.${m.tag}.title`)}</strong>
              <span>{et(`mistake.${m.tag}.why`)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * After an exam (never in practice, which says so at each step): every question and calculation
 * step with the student's answer, the right one and a short reason (D86).
 */
export function AnswersReview({ rec }: { rec: AttemptRecord }) {
  const t = useT();
  const lab = useLab();
  const et = lab.useExpT();
  const id = useId();
  const [open, setOpen] = useState(false);
  if (rec.mode !== 'exam') return null;
  const parts = lab.ids.flatMap((s) => {
    const stage = lab.stages[s];
    const lines = stage?.review?.(et) ?? [];
    return stage && lines.length ? [{ id: s, title: et(stage.titleKey), lines }] : [];
  });
  if (!parts.length) return null;
  const toggle = open ? 'review.hide' : 'review.show';
  return (
    <section className="card">
      <button
        className="btn review-toggle"
        data-testid="review-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        🔍 <span {...enLang(t(toggle))}>{t(toggle)}</span>
      </button>
      <div id={id} hidden={!open} data-testid="review">
        {parts.map((p) => (
          <section key={p.id} className="review-part" data-testid={`review-${p.id}`}>
            <h3>{p.title}</h3>
            <p className="muted">
              {t('review.count', { ok: p.lines.filter((l) => l.ok).length, n: p.lines.length })}
            </p>
            <ol className="review-list">
              {p.lines.map((l) => (
                <li key={l.id} className={l.ok ? 'ok' : 'bad'} data-testid={`review-line-${l.id}`}>
                  <strong>{l.label}</strong>
                  <span>
                    <b className="review-mark" aria-hidden="true">
                      {l.ok ? '✓' : '✗'}
                    </b>{' '}
                    {t(l.ok ? 'review.yoursRight' : 'review.yours')}: {l.given ?? '—'}
                  </span>
                  {!l.ok && (
                    <span>
                      {t('review.right')}: <b>{l.right}</b>
                    </span>
                  )}
                  {l.why && <span className="hint">{l.why}</span>}
                </li>
              ))}
            </ol>
          </section>
        ))}
        <p className="muted">{t('review.note')}</p>
      </div>
    </section>
  );
}

/** Saved state, the install card, and: again, export, history, home. */
export function ResultsActions({
  rec,
  saved,
  againNote,
}: {
  rec: AttemptRecord;
  saved: boolean | null;
  /** e.g. "new sample" (translated) */
  againNote: string;
}) {
  const t = useT();
  const lab = useLab();
  const et = lab.useExpT();
  const go = useNav((s) => s.go);
  const up = useNav((s) => s.up);
  const order = inHomeOrder();
  const i = order.findIndex((e) => e.id === lab.id);
  const next = i >= 0 ? order[i + 1] : undefined;
  return (
    <>
      <p className="muted" role="status" data-testid="results-saved">
        {saved === null ? '' : saved ? et('results.saved') : et('results.notSaved')}
      </p>
      {CURIOUS[lab.id] && (
        <section className="card curious-card" data-testid="results-curious">
          <h3>
            🔭 <span {...enLang(t('curious.title'))}>{t('curious.title')}</span>
          </h3>
          <p>{et(curiousKey(lab.id))}</p>
          <button
            className="btn"
            data-testid="curious-open"
            onClick={() => useLabView.setState({ curious: true })}
          >
            <span {...enLang(t('curious.open'))}>{t('curious.open')}</span> →
          </button>
        </section>
      )}
      <InstallCard />
      <div className="results-actions">
        <button className="btn primary" data-testid="again" onClick={() => lab.flow.startAttempt()}>
          ↻ <span {...enLang(et('results.again'))}>{et('results.again')}</span>{' '}
          <small>({againNote})</small>
        </button>
        {next && (
          <button
            className="btn primary"
            data-testid="next-experiment"
            onClick={() => go({ name: 'experiment', id: next.id })}
          >
            <span {...enLang(t('results.nextExp'))}>
              {t('results.nextExp', { name: t(next.numberKey) })}
            </span>{' '}
            →
          </button>
        )}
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
        <button className="btn" onClick={() => up()}>
          🏠 <span {...enLang(t('nav.home'))}>{t('nav.home')}</span>
        </button>
      </div>
    </>
  );
}
