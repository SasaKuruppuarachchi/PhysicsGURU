import { useEffect } from 'react';
import { usePwa } from './pwa';
import { useT } from '../i18n';

export function UpdateToast() {
  const t = useT();
  const { needRefresh, offlineReady, update, dismissRefresh, dismissOfflineReady } = usePwa();

  useEffect(() => {
    if (!offlineReady) return;
    const id = window.setTimeout(dismissOfflineReady, 4000);
    return () => window.clearTimeout(id);
  }, [offlineReady, dismissOfflineReady]);

  if (needRefresh) {
    return (
      <div className="toast" role="status" data-testid="update-toast">
        <span>{t('update.available')}</span>
        <button className="btn primary" onClick={() => void update?.()}>
          {t('update.reload')}
        </button>
        <button className="btn" onClick={dismissRefresh}>
          {t('update.later')}
        </button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="toast passive" role="status" data-testid="offline-ready">
        <span>{t('offline.ready')}</span>
      </div>
    );
  }
  return null;
}
