import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { TopBar } from './Settings';

/** The creator's portfolio (opened only when the student taps it; the app itself makes no calls). */
export const PORTFOLIO_URL = 'https://sasakuruppuarachchi.github.io/';

export function About() {
  const t = useT();
  const go = useNav((s) => s.go);
  const name = t('about.creatorName');
  return (
    <main className="screen about">
      <TopBar
        title={t('nav.about')}
        onBack={() => go({ name: 'home' })}
        backLabel={t('nav.back')}
      />

      <section className="card about-app">
        <img src="/icons/logo-128.webp" alt="" width={72} height={72} />
        <div>
          <h2>
            <span lang="en">Physics</span>
            <span {...enLang(t('app.guru'))}>{t('app.guru')}</span>
          </h2>
          <p className="tagline">
            {t('app.subject')} <span {...enLang(t('app.labs'))}>{t('app.labs')}</span>
          </p>
        </div>
      </section>

      <section className="card about-creator" data-testid="about-creator">
        <h3 {...enLang(t('about.createdBy'))}>{t('about.createdBy')}</h3>
        <a
          className="creator"
          href={PORTFOLIO_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="creator-link"
        >
          <img src="/credits/creator.webp" alt="" width={96} height={96} />
          <span className="creator-name" {...enLang(name)}>
            {name}
          </span>
          <span className="btn small" {...enLang(t('about.portfolio'))}>
            {t('about.portfolio')}
          </span>
        </a>
      </section>

      <section className="card">
        <p>{t('about.free')}</p>
        <p className="muted">{t('about.builtWith')}</p>
      </section>
    </main>
  );
}
