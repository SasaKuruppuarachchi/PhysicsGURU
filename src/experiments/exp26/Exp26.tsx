import { useNav } from '../../app/nav';
import { useT } from '../../i18n';
import { TopBar } from '../../app/Settings';

/** Placeholder until milestone 3/4: the lazily loaded experiment entry point. */
export default function Exp26() {
  const t = useT();
  const go = useNav((s) => s.go);
  return (
    <main className="screen" data-testid="exp26-screen">
      <TopBar
        title={t('home.exp26.number')}
        onBack={() => go({ name: 'home' })}
        backLabel={t('nav.back')}
      />
      <p>{t('home.exp26.title')}</p>
    </main>
  );
}
