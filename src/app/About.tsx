import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { TopBar } from './Settings';

/** The creator's portfolio (opened only when the student taps it; the app itself makes no calls). */
export const PORTFOLIO_URL = 'https://sasakuruppuarachchi.github.io/';
/** Concept and educational content: Ranjan Jayarathna's page. */
export const CONCEPT_URL = 'https://www.facebook.com/RanjanPhysicsGuru/';

export function About() {
  const t = useT();
  const up = useNav((s) => s.up);
  return (
    <main className="screen about">
      <TopBar title={t('nav.about')} onBack={() => up()} backLabel={t('nav.back')} />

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

      <section className="card about-motto" data-testid="about-motto">
        <h2 {...enLang(t('about.motto'))}>{t('about.motto')}</h2>
        {/* Pali, the same in every language: in Sinhala letters and in Latin ones */}
        <p className="about-pali" lang="pi-Sinh">
          ආලොකො උදපාදි
        </p>
        <p className="about-pali-latin" lang="pi-Latn">
          Aloko Udapadi
        </p>
        <p className="muted">{t('about.mottoMeaning')}</p>
      </section>

      <Credit
        heading={t('about.createdBy')}
        name={t('about.creatorName')}
        photo="/credits/creator.webp"
        href={PORTFOLIO_URL}
        linkLabel={t('about.portfolio')}
        testId="creator"
      />
      <Credit
        heading={t('about.concept')}
        name={t('about.conceptName')}
        photo="/credits/concept.webp"
        href={CONCEPT_URL}
        linkLabel={t('about.facebook')}
        testId="concept"
      />

      <section className="card">
        <p>{t('about.free')}</p>
        <p className="muted">{t('about.builtWith')}</p>
      </section>
    </main>
  );
}

/** A credit: heading, round photo, name and a link (opened in a new tab only when tapped). */
function Credit(props: {
  heading: string;
  name: string;
  photo: string;
  href: string;
  linkLabel: string;
  testId: string;
}) {
  return (
    <section className="card about-credit" data-testid={`about-${props.testId}`}>
      <a
        className="credit"
        href={props.href}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={`${props.testId}-link`}
      >
        <img src={props.photo} alt="" width={64} height={64} />
        <span className="credit-text">
          <span className="credit-heading" {...enLang(props.heading)}>
            {props.heading}
          </span>
          <span className="credit-name" {...enLang(props.name)}>
            {props.name}
          </span>
          <span className="credit-link" {...enLang(props.linkLabel)}>
            {props.linkLabel}
          </span>
        </span>
      </a>
    </section>
  );
}
