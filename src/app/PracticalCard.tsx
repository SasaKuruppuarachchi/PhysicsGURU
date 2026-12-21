/** One practical as a tappable row: bench picture, sheet number, what is found, how, best stars. */
import { useNav } from './nav';
import { useT } from '../i18n';
import { enLang } from '../i18n/translator';
import { Stars } from '../ui/Stars';
import { stars } from '../sim/scoring';
import type { ExperimentEntry, Section } from '../engine/registry';

const ICON: Record<Section, string> = {
  light: 'M12 3c3 3 3 15 0 18-3-3-3-15 0-18zM2 8l8 3M2 16l8-3M14 12h8',
  heat: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z',
  electricity: 'M13 2 5 14h6l-1 8 8-12h-6z',
};

export function SectionIcon({ s }: { s: Section }) {
  return (
    <svg className="sec-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON[s]} />
    </svg>
  );
}

export function PracticalCard({
  e,
  best,
  testId = 'start',
}: {
  e: ExperimentEntry;
  best?: number;
  testId?: string;
}) {
  const go = useNav((s) => s.go);
  const t = useT();
  // warm the chunk so the lab opens at once (it is precached anyway)
  const prefetch = () => void e.load();
  const pct = best === undefined ? null : Math.round(best * 100);
  const number = t(e.numberKey);
  return (
    <button
      className={`practical ${e.section}`}
      data-testid={`${testId}-${e.id}`}
      // the full printed title is what a screen reader says
      aria-label={`${number}. ${t(e.titleKey)}${pct === null ? '' : `. ${t('home.best', { p: pct })}`}`}
      onPointerEnter={prefetch}
      onFocus={prefetch}
      onClick={() => go({ name: 'experiment', id: e.id })}
    >
      <img src={`/thumbs/${e.id}.webp`} alt="" width={96} height={72} loading="lazy" />
      <span className="practical-text">
        <span className="practical-symbol" lang="en">
          {e.symbol[0]}
          {e.symbol[1] && <sub>{e.symbol[1]}</sub>}
        </span>
        <span className="practical-no">{number.replace(/^[^0-9]*/, '')}</span>
        <span className="practical-title">{t(e.shortKey)}</span>
        <span className="practical-method">{t(e.methodKey)}</span>
        {best !== undefined && pct !== null && (
          <span className="practical-best" data-testid={`${e.id}-best`}>
            <Stars n={stars(best)} label={t('home.best', { p: pct })} />{' '}
            <span {...enLang(t('home.best'))}>{t('home.best', { p: pct })}</span>
          </span>
        )}
      </span>
      <span className="practical-go" aria-hidden="true">
        ›
      </span>
    </button>
  );
}
