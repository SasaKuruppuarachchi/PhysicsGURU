import { useNav } from './nav';
import { useT } from '../i18n';
import { TopBar } from './Settings';

export function History() {
  const t = useT();
  const go = useNav((s) => s.go);
  return (
    <main className="screen">
      <TopBar
        title={t('history.title')}
        onBack={() => go({ name: 'home' })}
        backLabel={t('nav.back')}
      />
      <p className="muted">{t('history.empty')}</p>
    </main>
  );
}
