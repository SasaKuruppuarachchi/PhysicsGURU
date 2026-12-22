/** Lazily loaded entry point of sheet 29 (latent heat of vaporisation): its lab-shell binding. */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { EyeReadingOverlay } from '../../ui/EyeReadingOverlay';
import { MeterZoom } from '../../ui/circuit';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { ReadingPad } from './ui/ReadingPad';
import { JetZoom } from './ui/JetZoom';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { thermoTemp } from './truth';
import { listen } from './sounds';
import './exp29.css';

const Exp29Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** Max eye offset in the reading view, m (≈ ±30° at the reading distance). */
export const EYE_RANGE = 0.028;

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
  id: 'exp29',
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

export default function Exp29() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Overlays />}
      DebugExtra={Exp29Debug}
      theory={theory}
    />
  );
}

function Overlays() {
  return (
    <>
      <ReadingOverlay />
      <Instruments />
    </>
  );
}

/** The calorimeter's thermometer near the thread (0.1 °C divisions), live while steaming. */
function ThermoStrip() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const t = thermoTemp(useRun.getState().lab);
  return (
    <div className="thermo-zoom" data-testid="thermo-strip" data-value={t.toFixed(2)}>
      <MeterZoom
        value={t}
        fullScale={50}
        divisions={500}
        unit="°C"
        width={150}
        half={8}
        major={10}
        label={et('thermo.aria')}
      />
    </div>
  );
}

/** While steaming: the jet's tip and the thermometer; then the thermometer to θ₂. */
function Instruments() {
  const stage = useGame((s) => s.stage);
  const zoom = useRun((s) => s.zoom);
  if (zoom || (stage !== 'steam' && stage !== 'theta2')) return null;
  return (
    <div className="instruments" data-testid="instruments">
      {stage === 'steam' && <JetZoom />}
      <ThermoStrip />
    </div>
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
