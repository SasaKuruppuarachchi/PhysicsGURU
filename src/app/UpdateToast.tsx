import { useEffect } from 'react';
import { usePwa } from './pwa';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { useNav } from './nav';

export function UpdateToast() {
  const t = useT();
  const { needRefresh, offlineReady, update, dismissRefresh, dismissOfflineReady } = usePwa();

  // Reloading in the middle of an experiment would lose the attempt: offer updates elsewhere.
  const inExperiment = useNav((s) => s.screen.name === 'experiment');

  // "Ready offline" waits until the film or the practical is over: it lay over the first caption
  // of the theory film just when a new student should read it (D82).
  const busy = useNav(
    (s) =>
      s.screen.name === 'experiment' || s.screen.name === 'studies' || s.screen.name === 'study',
  );
  const showOffline = offlineReady && !busy;

  useEffect(() => {
    if (!showOffline) return;
    const id = window.setTimeout(dismissOfflineReady, 4000);
    return () => window.clearTimeout(id);
  }, [showOffline, dismissOfflineReady]);

  if (needRefresh && !inExperiment) {
    return (
      <div className="toast" role="status" data-testid="update-toast">
        <span {...enLang(t('update.available'))}>{t('update.available')}</span>
        <button
          className="btn primary"
          {...enLang(t('update.reload'))}
          onClick={() => void update?.()}
        >
          {t('update.reload')}
        </button>
        <button className="btn" onClick={dismissRefresh} {...enLang(t('update.later'))}>
          {t('update.later')}
        </button>
      </div>
    );
  }
  if (showOffline) {
    return (
      <div className="toast passive" role="status" data-testid="offline-ready">
        <span {...enLang(t('offline.ready'))}>{t('offline.ready')}</span>
      </div>
    );
  }
  return null;
}
