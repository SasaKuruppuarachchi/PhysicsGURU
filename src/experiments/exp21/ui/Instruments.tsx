/**
 * Over the scene: the view through the telescope, laid on the 3D eyepiece (while adjusting,
 * levelling and reading), and the magnified vernier growing out of its window on the 3D scale
 * (the least count, and while reading V₁ or V₂).
 */
import { useEffect } from 'react';
import { lookFrom, lookSoon, useLabView } from '../../../engine/labView';
import { InsetFrame, ThroughButton } from '../../../ui/InsetFrame';
import { LoupeLines, Loupes } from '../../../ui/Loupes';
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

const STAGES_THROUGH = Object.keys(MODE);

/** The magnified vernier: the whole of it to count (count stage), or the one being read. */
function VernierLoupe({ count }: { count: boolean }) {
  const et = useExpT();
  useRun((s) => s.ver);
  const v = useRun((s) => s.vernier);
  const b = useRun((s) => s.spectro);
  const name = v === 1 ? 'V₁' : 'V₂';
  return (
    <>
      <LoupeLines ids={['vernier']} />
      <div className="through-hud" data-testid="vernier-panel">
        <Loupes
          of={[
            {
              id: 'vernier',
              body: (
                <>
                  <p className="muted small loupe-help">
                    {count ? et('vernier.countHelp') : et('vernier.which', { v: name })}
                  </p>
                  <AngleVernierZoom
                    readingDeg={b.reading(v)}
                    label={et('vernier.aria', { v: name })}
                    whole={count}
                  />
                </>
              ),
            },
          ]}
        />
      </div>
    </>
  );
}

export function Instruments() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading !== null);
  const look = useLabView((s) => s.look);
  const mode = MODE[stage];
  // the first step with the telescope shows the instrument, then flies up to the eyepiece; the
  // next steps stay there
  useEffect(() => {
    if (!STAGES_THROUGH.includes(stage)) lookFrom('bench');
    else if (useLabView.getState().look !== 'close') lookSoon();
  }, [stage]);
  if (stage === 'count' || reading) return <VernierLoupe count={stage === 'count'} />;
  if (!mode) return null;
  const close = look === 'close';
  return (
    <>
      <TelescopeView mode={mode} />
      <div className="through-hud">
        {close ? (
          <InsetFrame corner label={et('look.bench')} onOpen={() => lookFrom('bench')} />
        ) : (
          <ThroughButton icon="🔭" onClick={() => lookFrom('close')}>
            {et('look.telescope')}
          </ThroughButton>
        )}
      </div>
    </>
  );
}
