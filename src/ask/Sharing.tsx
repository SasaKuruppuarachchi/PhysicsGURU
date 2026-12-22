/** The student decides: share results with the class teacher or not, and take it back any time. */
import { useState } from 'react';
import { useNav } from '../app/nav';
import type { Me } from './shared';
import { apiMe } from './store';
import { forgetSent, syncResults } from './sync';
import { enLang, useAskT } from './i18n';
import { useCall } from './calls';
import { ErrorLine, SureButton, T } from './parts';

export function Sharing({ me }: { me: Me }) {
  const t = useAskT();
  const go = useNav((s) => s.go);
  const [earlier, setEarlier] = useState(false);
  const { busy, error, run } = useCall();
  return (
    <section className="card" data-testid="ask-sharing">
      <h2 {...enLang(t('share.title'))}>{t('share.title')}</h2>
      <p>{t('share.what')}</p>
      {me.shareFrom ? (
        <>
          <p>
            <strong>✓ {t('share.yes', { teacher: me.teacherName ?? '' })}</strong>
          </p>
          <SureButton
            label="share.off"
            sure={t('share.off.sure')}
            testId="ask-share-off"
            disabled={busy}
            onYes={() =>
              void run(async () => {
                await apiMe('share', { on: false });
                forgetSent(me.id);
              })
            }
          />
        </>
      ) : (
        <>
          <label className="ask-check">
            <input
              type="checkbox"
              data-testid="ask-share-earlier"
              checked={earlier}
              onChange={(e) => setEarlier(e.target.checked)}
            />
            <span>
              {t('share.earlier')}
              <br />
              <span className="muted">{t('share.earlier.help')}</span>
            </span>
          </label>
          <button
            className="btn"
            data-testid="ask-share-on"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                forgetSent(me.id);
                await apiMe('share', { on: true, earlier });
                await syncResults();
              })
            }
          >
            <T k="share.on" />
          </button>
        </>
      )}
      <ErrorLine code={error} />
      <p className="ask-more">
        <button className="btn" onClick={() => go({ name: 'history' })}>
          📊 <T k="share.see" /> →
        </button>
      </p>
    </section>
  );
}
