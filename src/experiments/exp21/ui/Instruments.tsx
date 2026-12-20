/**
 * Over the scene: the view through the telescope (while adjusting, levelling and reading), and
 * the magnified vernier (the least count, and while reading: V₁ or V₂ by its tab).
 */
import { AngleVernierZoom } from '../../../ui/AngleVernierZoom';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { TelescopeView, type ViewMode } from './TelescopeView';
import type { StageId } from '../content';

const MODE: Partial<Record<StageId, ViewMode>> = {
  eyepiece: 'wall',
  telescope: 'distant',
  collimator: 'slit',
  level: 'slit',
  mindev: 'slit',
  readQ: 'slit',
  readP: 'slit',
};

/** The magnified vernier: the whole of it to count (count stage), or the one being read. */
function VernierPanel({ count }: { count: boolean }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const v = useRun((s) => s.vernier);
  const b = useRun((s) => s.spectro);
  return (
    <div className="vernier-panel" data-testid="vernier-panel">
      <p className="muted small">
        {count ? et('vernier.countHelp') : et('vernier.which', { v: v === 1 ? 'V₁' : 'V₂' })}
      </p>
      <AngleVernierZoom
        readingDeg={b.reading(v)}
        label={et('vernier.aria', { v: v === 1 ? 'V₁' : 'V₂' })}
        whole={count}
      />
    </div>
  );
}

export function Instruments() {
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading !== null);
  const mode = MODE[stage];
  const read = stage === 'readQ' || stage === 'readP';
  if (!mode && stage !== 'count') return null;
  return (
    <div className="instruments spectro-instruments">
      {/* while a vernier is read, it takes the telescope view's place above the sheet */}
      {mode && !(read && reading) && <TelescopeView mode={mode} />}
      {(stage === 'count' || (read && reading)) && <VernierPanel count={stage === 'count'} />}
    </div>
  );
}
