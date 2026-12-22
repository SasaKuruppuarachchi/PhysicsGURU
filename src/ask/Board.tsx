/**
 * The published questions of one practical. Everybody can read them, with or without an account,
 * and offline once they have been seen. In a lab, the current step's questions come first.
 */
import { useCallback, useState } from 'react';
import { REPORT_REASONS, type PublicQuestion } from './shared';
import { api, loadBoard, useAsk } from './store';
import { useAskT } from './i18n';
import { useCall, useLoad } from './calls';
import { ErrorLine, Loading, T } from './parts';

export function Board({ exp, stage }: { exp: string; stage?: string }) {
  const t = useAskT();
  const canAsk = useAsk((s) => !!s.me?.canAsk);
  const { data, error, again } = useLoad(useCallback(() => loadBoard(exp), [exp]));
  if (!data) return <Loading error={error} again={again} />;
  const here = data.questions.filter((q) => stage && q.stage === stage);
  const others = data.questions.filter((q) => !here.includes(q));
  const list = (qs: PublicQuestion[]) => (
    <ul className="ask-list">
      {qs.map((q) => (
        <Item key={q.id} q={q} canVote={canAsk && !data.saved} online={!data.saved} />
      ))}
    </ul>
  );
  return (
    <div data-testid="ask-board">
      {data.saved && (
        <p className="muted" role="status">
          {t('board.saved')}
        </p>
      )}
      {!data.questions.length && <p className="muted">{t('board.empty')}</p>}
      {here.length > 0 && (
        <>
          <h3>{t('board.here')}</h3>
          {list(here)}
          {others.length > 0 && <h3>{t('board.others')}</h3>}
        </>
      )}
      {others.length > 0 && list(others)}
    </div>
  );
}

function Item({ q, canVote, online }: { q: PublicQuestion; canVote: boolean; online: boolean }) {
  const t = useAskT();
  const { busy, error, run } = useCall();
  const [voted, setVoted] = useState(q.voted);
  const [reporting, setReporting] = useState<'no' | 'asking' | 'done'>('no');
  const votes = q.votes + (voted ? 1 : 0) - (q.voted ? 1 : 0);
  const vote = () =>
    void run(async () => {
      await api('vote', { id: q.id, on: !voted });
      setVoted(!voted);
    });
  return (
    <li className="card ask-item" data-testid="ask-item">
      <p className="ask-q">{q.text}</p>
      {q.step !== null && <p className="muted">{t('board.step', { n: q.step })}</p>}
      {q.answer ? (
        <div className="ask-a">
          <strong>✓ {t('board.answer')}</strong>
          <p>{q.answer}</p>
        </div>
      ) : (
        <p className="muted">⏳ {t('board.noAnswer')}</p>
      )}
      {votes > 0 && <p className="muted">{t('board.votes', { n: votes })}</p>}
      <div className="row">
        {canVote && (
          <button
            className={'btn' + (voted ? ' selected' : '')}
            aria-pressed={voted}
            disabled={busy}
            data-testid="ask-vote"
            onClick={vote}
          >
            {t('board.me2')}
          </button>
        )}
        {online && reporting === 'no' && (
          <button
            className="btn ask-quiet"
            data-testid="ask-report"
            onClick={() => setReporting('asking')}
          >
            ⚑ <T k="report" />
          </button>
        )}
      </div>
      {reporting === 'asking' && (
        <div className="ask-sure" role="group" aria-label={t('report.why')}>
          <p>{t('report.why')}</p>
          <div className="row">
            {REPORT_REASONS.map((r) => (
              <button
                key={r}
                className="btn"
                disabled={busy}
                data-testid={`ask-report-${r}`}
                onClick={() =>
                  void run(() => api('report', { id: q.id, reason: r })).then(
                    (ok) => ok && setReporting('done'),
                  )
                }
              >
                {t(`report.${r}`)}
              </button>
            ))}
            <button className="btn primary" onClick={() => setReporting('no')}>
              <T k="close" />
            </button>
          </div>
        </div>
      )}
      {reporting === 'done' && <p role="status">✓ {t('report.thanks')}</p>}
      <ErrorLine code={error} />
    </li>
  );
}
