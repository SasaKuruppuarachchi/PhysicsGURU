/**
 * The 🐞 report button (top-right on every screen) and its panel: the tester picks a kind,
 * writes what happened, and sends it with the step they are on attached. Offline, the report
 * waits on the device and goes out when the browser is online again (outbox.ts).
 */
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import { useNav } from '../app/nav';
import { useSettings } from '../app/settings';
import { play } from '../ui/sound';
import { flush, queued, submit, type SendResult } from './outbox';
import { pruneToJson, REPORT_KINDS, LIMITS, type Report, type ReportKind } from './payload';
import { FEEDBACK_ENABLED, useFeedback } from './store';
import './feedback.css';

const NICK_KEY = 'pg.feedback.nick';
const ICON: Record<ReportKind, string> = { bug: '🐞', confusing: '😕', idea: '💡' };

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function readNick(): string {
  try {
    return localStorage.getItem(NICK_KEY) ?? '';
  } catch {
    return '';
  }
}

export function FeedbackButton() {
  const t = useT();
  const open = useFeedback((s) => s.open);
  const waiting = useFeedback((s) => s.waiting);
  const setOpen = useFeedback((s) => s.setOpen);

  // send what is waiting: at start, and whenever the browser comes back online
  useEffect(() => {
    const send = () => void flush().then((n) => useFeedback.setState({ waiting: n }));
    useFeedback.setState({ waiting: queued() });
    send();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
  }, []);

  if (!FEEDBACK_ENABLED) return null;
  return (
    <>
      <button
        className="btn icon fb-open"
        data-testid="feedback-open"
        aria-label={t('fb.open')}
        title={t('fb.open')}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">🐞</span>
        {waiting > 0 && (
          <span className="fb-waiting" aria-label={t('fb.waiting', { n: waiting })}>
            {waiting}
          </span>
        )}
      </button>
      {open && <FeedbackPanel onClose={() => setOpen(false)} />}
    </>
  );
}

function FeedbackPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const screen = useNav((s) => s.screen);
  const lang = useSettings((s) => s.lang);
  const probe = useFeedback((s) => s.probe);
  const [kind, setKind] = useState<ReportKind>('bug');
  const [text, setText] = useState('');
  const [nick, setNick] = useState(readNick);
  const [attach, setAttach] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SendResult | null>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const inLab = screen.name === 'experiment' && probe !== null;
  // the place is taken when the panel opens, not when Send is tapped
  const [where] = useState(() => (inLab ? probe.where() : {}));

  useEffect(() => textRef.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    if (!result) return;
    const id = window.setTimeout(onClose, 3000);
    return () => window.clearTimeout(id);
  }, [result, onClose]);

  const send = async () => {
    setBusy(true);
    const name = nick.trim().slice(0, LIMITS.nickname);
    try {
      if (name) localStorage.setItem(NICK_KEY, name);
      else localStorage.removeItem(NICK_KEY);
    } catch {
      // not remembered: fine
    }
    const report: Report = {
      id: newId(),
      createdAt: new Date().toISOString(),
      kind,
      text: text.trim().slice(0, LIMITS.text),
      ...(name ? { nickname: name } : {}),
      appVersion: __APP_VERSION__.slice(0, LIMITS.short),
      lang,
      ua: navigator.userAgent.slice(0, LIMITS.short),
      viewport: `${innerWidth}x${innerHeight}@${Math.round(devicePixelRatio * 10) / 10}`,
      where: { screen: screen.name, ...(attach ? where : { exp: where.exp }) },
      ...(attach && inLab ? { state: pruneToJson(probe.state()) } : {}),
    };
    const r = await submit(report);
    useFeedback.setState({ waiting: queued() });
    setBusy(false);
    setResult(r);
    play(r === 'sent' ? 'star' : 'ok');
  };

  return (
    <div className="fb-backdrop" onClick={onClose}>
      <div
        className="fb-sheet card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fb-title"
        data-testid="feedback-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {result ? (
          <div className="fb-done" role="status" data-testid={`feedback-${result}`}>
            <p className="fb-done-icon" aria-hidden="true">
              {result === 'sent' ? '🙌' : '📥'}
            </p>
            <p>{t(result === 'sent' ? 'fb.sent' : 'fb.queued')}</p>
            <button className="btn primary" onClick={onClose}>
              {t('fb.close')}
            </button>
          </div>
        ) : (
          <>
            <h2 id="fb-title">{t('fb.title')}</h2>
            <div className="fb-kinds" role="group" aria-label={t('fb.kind')}>
              {REPORT_KINDS.map((k) => (
                <button
                  key={k}
                  className={'btn fb-kind' + (k === kind ? ' selected' : '')}
                  aria-pressed={k === kind}
                  data-testid={`feedback-kind-${k}`}
                  onClick={() => setKind(k)}
                >
                  <span aria-hidden="true">{ICON[k]}</span> {t(`fb.kind.${k}`)}
                </button>
              ))}
            </div>
            <label className="fb-field">
              <span>{t('fb.text')}</span>
              <textarea
                ref={textRef}
                data-testid="feedback-text"
                rows={4}
                maxLength={LIMITS.text}
                placeholder={t('fb.placeholder')}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <label className="fb-field">
              <span>{t('fb.name')}</span>
              <input
                type="text"
                data-testid="feedback-name"
                maxLength={LIMITS.nickname}
                autoComplete="nickname"
                value={nick}
                onChange={(e) => setNick(e.target.value)}
              />
            </label>
            {inLab && (
              <label className="fb-attach">
                <input
                  type="checkbox"
                  data-testid="feedback-attach"
                  checked={attach}
                  onChange={(e) => setAttach(e.target.checked)}
                />
                <span>
                  {t('fb.attach')}
                  <br />
                  <small>
                    {t('fb.where', {
                      exp: probe.title,
                      n: where.step ?? '?',
                      m: where.steps ?? '?',
                    })}
                  </small>
                </span>
              </label>
            )}
            <p className="fb-privacy">{t('fb.privacy')}</p>
            <div className="fb-actions">
              <button className="btn" onClick={onClose}>
                {t('common.cancel')}
              </button>
              <button
                className="btn primary"
                data-testid="feedback-send"
                disabled={busy || text.trim().length < 2}
                onClick={() => void send()}
              >
                {t('fb.send')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
