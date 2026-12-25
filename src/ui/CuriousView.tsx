/**
 * "Still curious?" (src/engine/curious.ts, D94): a puzzle first, then the same idea deeper and
 * deeper, like a dive from the beach to the sea floor: around you, "what if", at home, films, reading, the
 * science behind it, and something nobody knows yet. Everything above "Watch" works offline.
 */
import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { CURIOUS, type Curious, type CuriousLink } from '../engine/curious';
import { useT, type CommonKey } from '../i18n';
import { enLang } from '../i18n/translator';
import './curious.css';

interface Props {
  id: string;
  onClose: () => void;
  /** opened outside the lab: the practical itself is offered at the end */
  onPractical?: () => void;
}

export default function CuriousView(props: Props) {
  const [data, setData] = useState<Curious | null>(null);
  useEffect(() => {
    let live = true;
    void CURIOUS[props.id]?.().then((m) => live && setData(m.default));
    return () => {
      live = false;
    };
  }, [props.id]);
  return data ? <Page {...props} data={data} /> : <div className="curious" />;
}

function Page({ data, onClose, onPractical }: Props & { data: Curious }) {
  const t = useT();
  const own = data.useExpT();
  /** the practical's own words, without their `curious.` */
  const say = (k: string) => own(`${data.prefix}.${k}`);
  const [answer, setAnswer] = useState(false);
  const [homeSeen, setHomeSeen] = useState(false);
  const [test, setTest] = useState<string | null>(null);
  const [seen, setSeen] = useState<readonly string[]>([]);
  const { ids, Lab: WhatIf } = data.whatIf;
  const onSeen = useCallback((id: string) => setSeen((s) => (s.includes(id) ? s : [...s, id])), []);
  const closeTest = useCallback(() => setTest(null), []);
  const next = ids.find((x) => x !== test && !seen.includes(x));

  useEffect(() => {
    if (test) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, test]);

  const word = (k: CommonKey) => <span {...enLang(t(k))}>{t(k)}</span>;
  const { Hero, Deep } = data;
  return (
    <div className="curious" role="dialog" aria-modal="true" data-testid="curious">
      <div className="cu-hero">
        <Hero />
        <header className="cu-top">
          <button
            className="btn icon"
            data-testid="curious-close"
            aria-label={t('nav.back')}
            onClick={onClose}
          >
            ←
          </button>
          <h1>🔭 {word('curious.title')}</h1>
        </header>
      </div>

      <section className="cu-band cu-puzzle">
        <div className="cu-in">
          <p className="cu-question">{say('puzzle')}</p>
          {answer ? (
            <div role="status" data-testid="curious-answer">
              <p>{say('answer.1')}</p>
              <p>{say('answer.2')}</p>
              <p>{say('answer.3')}</p>
            </div>
          ) : (
            <button
              className="btn primary"
              data-testid="curious-answer-show"
              onClick={() => setAnswer(true)}
            >
              {word('curious.showWhy')}
            </button>
          )}
        </div>
      </section>

      <Band k="around" icon="👀">
        <div className="cu-cards">
          {data.around.map(({ id, Art }) => (
            <AroundCard key={id} q={say(`around.${id}.q`)} Art={Art} id={id}>
              {say(`around.${id}.a`)}
            </AroundCard>
          ))}
        </div>
      </Band>

      <Band k="whatIf" icon="🧪">
        <p>{say('if.intro')}</p>
        <ul className="cu-tests">
          {ids.map((x) => (
            <li key={x}>
              <button className="btn" data-testid={`curious-if-${x}`} onClick={() => setTest(x)}>
                <span aria-hidden="true">{seen.includes(x) ? '✓' : '▶'}</span>
                <span>{say(`if.${x}`)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p data-testid="curious-if-count" aria-live="polite">
          {t('curious.tried', { n: seen.length, all: ids.length })}
        </p>
        <p>
          <strong>{t('curious.ownIf')}</strong>
        </p>
      </Band>

      <Band k="home" icon="🏠">
        <div className="cu-card" data-testid="curious-home">
          <h3>{say('home.title')}</h3>
          <p>{say('home.need')}</p>
          <ol>
            {Array.from({ length: data.home.steps }, (_, i) => (
              <li key={i}>{say(`home.${i + 1}`)}</li>
            ))}
          </ol>
          <p className="cu-care">⚠ {say('home.care')}</p>
          {homeSeen ? (
            <p role="status">{say('home.see')}</p>
          ) : (
            <button
              className="btn"
              data-testid="curious-home-show"
              onClick={() => setHomeSeen(true)}
            >
              {word('curious.homeShow')}
            </button>
          )}
        </div>
      </Band>

      <Band k="watch" icon="▶️">
        <p>{t('curious.outside')}</p>
        <Links list={data.watch} say={say} />
      </Band>

      <Band k="read" icon="📖">
        <Links list={data.read} say={say} />
      </Band>

      <Band k="deep" icon="🤿">
        {Deep && <Deep />}
        <Links list={data.deep} say={say} />
      </Band>

      <Band k="unknown" icon="🌌">
        <p className="cu-question">{say('unknown.q')}</p>
        <p>{say('unknown.1')}</p>
        <p>{say('unknown.2')}</p>
        <p>{say('unknown.3')}</p>
        <Links list={data.unknown} say={say} />
        <div className="cu-end">
          {onPractical && (
            <button className="btn primary" data-testid="curious-practical" onClick={onPractical}>
              {word('study.practical')} →
            </button>
          )}
          <button className="btn" onClick={onClose}>
            ← {word('nav.back')}
          </button>
        </div>
      </Band>

      {test && (
        <Suspense fallback={<div className="whatif" />}>
          <WhatIf
            // each test starts at its own question
            key={test}
            id={test}
            onClose={closeTest}
            onSeen={onSeen}
            onNext={next ? () => setTest(next) : undefined}
          />
        </Suspense>
      )}
    </div>
  );
}

type BandKey = 'around' | 'whatIf' | 'home' | 'watch' | 'read' | 'deep' | 'unknown';

function Band({ k, icon, children }: { k: BandKey; icon: string; children: ReactNode }) {
  const t = useT();
  const name = t(`curious.s.${k}`);
  return (
    <section className={`cu-band cu-${k}`} data-testid={`curious-s-${k}`}>
      <div className="cu-in">
        <h2>
          <span aria-hidden="true">{icon}</span> <span {...enLang(name)}>{name}</span>
        </h2>
        {children}
      </div>
    </section>
  );
}

/** The question first; the answer when it is asked for. */
function AroundCard({
  id,
  q,
  Art,
  children,
}: {
  id: string;
  q: string;
  Art: ComponentType;
  children: ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="cu-card cu-around-card">
      <Art />
      <button
        aria-expanded={open}
        data-testid={`curious-around-${id}`}
        onClick={() => setOpen(!open)}
      >
        <strong>{q}</strong>
        {!open && (
          <span className="cu-tap" {...enLang(t('curious.showWhy'))}>
            {t('curious.showWhy')} ▾
          </span>
        )}
      </button>
      {open && <p role="status">{children}</p>}
    </div>
  );
}

const ICON = { video: '▶', play: '🎮', read: '📄', paper: '🔬' } as const;

function Links({ list, say }: { list: readonly CuriousLink[]; say: (key: string) => string }) {
  const t = useT();
  return (
    <ul className="cu-links">
      {list.map((l) => (
        <li key={l.id}>
          <a
            className="cu-card"
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`curious-link-${l.id}`}
          >
            <span className="cu-kind" aria-hidden="true">
              {ICON[l.kind]}
            </span>
            <span>
              <strong>{say(`link.${l.id}`)}</strong>
              <span lang={l.lang} className="cu-name">
                {l.title} ↗
              </span>
              <span className="cu-meta">
                <span lang={l.lang}>{l.site}</span>
                <span>{t(`curious.lang.${l.lang}`)}</span>
                {l.minutes !== undefined && <span>{t('curious.minutes', { n: l.minutes })}</span>}
                <span role="img" aria-label={t('curious.depth', { n: l.depth })}>
                  🤿 {'●'.repeat(l.depth)}
                  {'○'.repeat(5 - l.depth)}
                </span>
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
