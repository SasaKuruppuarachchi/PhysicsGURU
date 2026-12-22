/** Lazily loaded entry point of sheet 27 (specific heat capacity of a liquid by cooling). */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { EyeReadingOverlay } from '../../ui/EyeReadingOverlay';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { ReadingPad } from './ui/ReadingPad';
import { LiveCurve } from './ui/CoolingGraph';
import { StopwatchHud } from '../../ui/StopwatchHud';
import { runDone } from './readings';
import { flow } from './flow';
import { useGame } from './game';
import { STAGES } from './stages';
import { STAGE_IDS } from './content';
import { listen } from './sounds';
import './exp27.css';

const Exp27Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

const theory = () => import('./theory');

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

/** While a reading is pending, its number pad replaces the stage controls. */
function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} key={JSON.stringify(reading)} /> : null;
}

/** "Water" / "Liquid" after the step number while a run cools. */
function useRunNote(): string | null {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  if (stage === 'water' || stage === 'm1') return et('note.water');
  if (stage === 'liquid' || stage === 'm2') return et('note.liquid');
  return null;
}

const binding: LabBinding = {
  id: 'exp27',
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  run: useRun,
  flow: asFlowMethods(flow),
  useExpT,
  useInterrupt: useReadingInterrupt,
  useStageNote: useRunNote,
};

export default function Exp27() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      theory={theory}
      overlays={
        <>
          <ReadingOverlay />
          <CoolingCorner />
        </>
      }
      DebugExtra={Exp27Debug}
    />
  );
}

/** While a run cools, its curve grows in a corner of the 3D view (not over the reading view). */
function CoolingCorner() {
  const stage = useGame((s) => s.stage);
  const zoom = useRun((s) => s.zoom);
  const start = useRun((s) => s.stopwatchStart);
  const t = useRun((s) => (s.hudTick >= 0 ? s.lab.state.t : 0));
  const n = useGame((g) =>
    stage === 'water' || stage === 'liquid' ? g.readings[stage].readings.length : 0,
  );
  const done = useGame((g) => (stage === 'water' || stage === 'liquid') && runDone(stage, g));
  const et = useExpT();
  if (zoom || (stage !== 'water' && stage !== 'liquid')) return null;
  return (
    <>
      <LiveCurve kind={stage} />
      {start !== null && (
        <StopwatchHud elapsed={done ? (n - 1) * 30 : t - start} label={et('cool.clock')} />
      )}
    </>
  );
}

/** The zoomed thermometer view's controls (shared src/ui/EyeReadingOverlay.tsx). */
function ReadingOverlay() {
  const zoom = useRun((s) => s.zoom);
  const eye = useRun((s) => s.eyeOffset);
  const reading = useGame((s) => s.reading !== null);
  if (!zoom) return null;
  return (
    <EyeReadingOverlay
      eye={eye}
      range={EYE_RANGE}
      onEye={(v) => useRun.setState({ eyeOffset: v })}
      onClose={reading ? null : () => useRun.setState({ zoom: false })}
    />
  );
}
