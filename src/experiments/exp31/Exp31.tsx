/** Lazily loaded entry point of sheet 31 (Searle's method): its lab-shell binding. */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useExpT } from './i18n';
import { ReadingPad } from './ui/ReadingPad';
import { LengthZoom, ThermoDashboard } from './ui/Dashboard';
import { StopwatchHud } from '../../ui/StopwatchHud';
import { useRun } from './run';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { listen } from './sounds';
import './exp31.css';

const Exp31Debug = DEBUG ? lazy(() => import('./debug')) : undefined;
const theory = () => import('./theory');

function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} key={JSON.stringify(reading)} /> : null;
}

const FIRST = STAGE_IDS.indexOf(TRIAL_FIRST);
const LAST = STAGE_IDS.indexOf(TRIAL_LAST);

/** "Occasion n/N" after the step number, in the steps that repeat for every occasion. */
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
  id: 'exp31',
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  run: useRun,
  flow: asFlowMethods(flow),
  useExpT,
  useInterrupt: useReadingInterrupt,
  useStageNote: useTrialNote,
};

export default function Exp31() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Overlays />}
      DebugExtra={Exp31Debug}
      theory={theory}
    />
  );
}

/** Over the scene: the thermometers while waiting and reading, the stopwatch while collecting. */
function Overlays() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const elapsed = useRun((s) => (s.hudTick >= 0 && stage === 'collect' ? s.lab.elapsed : 0));
  if (stage === 'steady' || stage === 'read') return <ThermoDashboard canRead={stage === 'read'} />;
  if (stage === 'collect')
    // positioned by itself at the side of the view (src/ui/lab.css)
    return <StopwatchHud elapsed={elapsed} label={et('stopwatch.aria')} />;
  return <LengthZoom />;
}
