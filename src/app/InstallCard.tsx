import { useState } from 'react';
import { isIos, isStandalone, usePwa } from './pwa';
import { useSettings } from './settings';
import { useT } from '../i18n';

export function InstallCard() {
  const t = useT();
  const installEvent = usePwa((s) => s.installEvent);
  const dismissed = useSettings((s) => s.installDismissed);
  const set = useSettings((s) => s.set);
  const [ios] = useState(() => isIos() && !isStandalone());

  if (dismissed || isStandalone()) return null;

  if (installEvent) {
    return (
      <section className="card install-card" aria-live="polite">
        <h3>{t('install.title', { app: 'Physics' + t('app.guru') })}</h3>
        <p>{t('install.why')}</p>
        <div className="row">
          <button
            className="btn primary"
            onClick={async () => {
              await installEvent.prompt();
              await installEvent.userChoice;
              usePwa.setState({ installEvent: null });
            }}
          >
            {t('install.button')}
          </button>
          <button className="btn" onClick={() => set({ installDismissed: true })}>
            {t('install.dismiss')}
          </button>
        </div>
      </section>
    );
  }

  if (ios) {
    return (
      <section className="card install-card">
        <h3>{t('install.ios.title')}</h3>
        <ol>
          <li>{t('install.ios.step1')}</li>
          <li>{t('install.ios.step2')}</li>
          <li>{t('install.ios.step3')}</li>
        </ol>
        <p className="muted">{t('install.ios.why')}</p>
        <button className="btn" onClick={() => set({ installDismissed: true })}>
          {t('common.ok')}
        </button>
      </section>
    );
  }
  return null;
}
