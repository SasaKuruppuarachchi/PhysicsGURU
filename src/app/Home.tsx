import { useNav } from './nav';
import { useT } from '../i18n';
import { InstallCard } from './InstallCard';

/** Warm the experiment chunk so tapping "Start" is instant (it is precached anyway). */
function prefetchExp26() {
  void import('../experiments/exp26/Exp26');
}

export function Home() {
  const go = useNav((s) => s.go);
  const t = useT();
  return (
    <main className="screen home">
      <header className="home-header">
        <img src="/icons/logo.svg" alt="" width={56} height={56} />
        <div>
          <h1 lang="en">PhysicsGURU</h1>
          <p className="tagline">{t('app.tagline')}</p>
        </div>
      </header>

      <InstallCard />

      <h2>{t('home.experiments')}</h2>
      <article className="card exp-card" data-testid="exp26-card">
        <p className="exp-number">{t('home.exp26.number')}</p>
        <h3>{t('home.exp26.title')}</h3>
        <button
          className="btn primary big"
          data-testid="start-exp26"
          onPointerEnter={prefetchExp26}
          onFocus={prefetchExp26}
          onClick={() => go({ name: 'experiment', id: 'exp26' })}
        >
          {t('home.start')}
        </button>
      </article>
      <p className="muted">{t('home.comingSoon')}</p>

      <nav className="bottom-nav">
        <button className="btn" data-testid="nav-history" onClick={() => go({ name: 'history' })}>
          {t('nav.history')}
        </button>
        <button className="btn" onClick={() => go({ name: 'settings' })}>
          {t('nav.settings')}
        </button>
      </nav>
    </main>
  );
}
