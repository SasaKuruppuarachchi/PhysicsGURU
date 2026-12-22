/** Lazily loaded entry point of Experiment 26: its binding to the shared lab shell. */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { useT } from '../../i18n';
import { StopwatchHud } from '../../ui/StopwatchHud';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { ReadingOverlay } from './ReadingOverlay';
import { CutButtons } from './ui/CutButtons';
import { ReadingPad } from './ui/ReadingPad';
import { flow } from './flow';
import { useGame } from './game';
import { STAGES } from './stages';
import { STAGE_IDS } from './content';
import { listen } from './sounds';
import './exp26.css';

const Exp26Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** While a reading is pending, its number pad replaces the stage controls. */
function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} key={JSON.stringify(reading)} /> : null;
}

const binding: LabBinding = {
  id: 'exp26',
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  run: useRun,
  flow: asFlowMethods(flow),
  useExpT,
  useInterrupt: useReadingInterrupt,
};

const theory = () => import('./theory');

export default function Exp26() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      overlays={<Overlays />}
      DebugExtra={Exp26Debug}
      theory={theory}
      listen={listen}
    />
  );
}

function Overlays() {
  const stage = useGame((s) => s.stage);
  return (
    <>
      {STAGE_IDS.indexOf(stage) < STAGE_IDS.indexOf('graph') && <Stopwatch />}
      <ReadingOverlay />
      <CutButtons />
    </>
  );
}

function Stopwatch() {
  const t = useT();
  const start = useRun((s) => s.stopwatchStart);
  const now = useRun((s) => s.hudTick);
  if (start === null) return null;
  return <StopwatchHud elapsed={Math.max(0, now - start)} label={t('stopwatch')} />;
}
