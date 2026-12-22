/** Lazily loaded entry point of sheet 28 (latent heat of fusion of ice): its lab-shell binding. */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { EyeReadingOverlay } from '../../ui/EyeReadingOverlay';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { CutButton } from './ui/CutButton';
import { ReadingPad } from './ui/ReadingPad';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { listen } from './sounds';
import './exp28.css';

const Exp28Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

/** While a reading is pending, its number pad replaces the stage controls. */
function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} key={JSON.stringify(reading)} /> : null;
}

const FIRST = STAGE_IDS.indexOf(TRIAL_FIRST);
const LAST = STAGE_IDS.indexOf(TRIAL_LAST);

/** "Trial n/N" after the step number, in the steps that repeat for every trial. */
function useTrialNote(): string | null {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const n = useGame((s) => s.readings.trials.length);
  const total = useGame((s) => plannedTrials(s));
  const i = STAGE_IDS.indexOf(stage);
  if (CONFIG.trials < 2 || i < FIRST || i > LAST) return null;
  return et('trial.note', { n, total });
}

const binding: LabBinding = {
  id: 'exp28',
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  run: useRun,
  flow: asFlowMethods(flow),
  useExpT,
  useInterrupt: useReadingInterrupt,
  useStageNote: useTrialNote,
};

const theory = () => import('./theory');

export default function Exp28() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Overlays />}
      DebugExtra={Exp28Debug}
      theory={theory}
    />
  );
}

function Overlays() {
  return (
    <>
      <ReadingOverlay />
      <CutButton />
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
