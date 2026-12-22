/** Lazily loaded entry point of sheet 34 (temperature coefficient of resistance, metre bridge). */
import { lazy, useState } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { GalvoDial, MeterZoom, ScaleZoom } from '../../ui/circuit';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { submitBalance } from './readings';
import { listen } from './sounds';
import './exp34.css';

const Exp34Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** The number pad for l, then θ (replaces the stage controls while open). */
function BalancePad() {
  const et = useExpT();
  const t = useT();
  const [l, setL] = useState<number | null>(null);
  const close = () => useGame.setState({ reading: null });
  const step = l === null ? 'l' : 'theta';
  return (
    <ReadingEntry
      key={step}
      label={step === 'l' ? et('reading.lPrompt') : et('reading.thetaPrompt', { l: l! })}
      unit={step === 'l' ? 'cm' : '°C'}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={(v) => {
        if (step === 'l') {
          setL(v);
          return null;
        }
        const r = submitBalance(l!, v);
        if (r.retry) {
          setL(null);
          return et('reading.checkAgain');
        }
        const practice = useGame.getState().mode === 'practice';
        useGame.setState({
          feedback: !practice
            ? null
            : r.lagging
              ? { key: 'balance.lagging', tone: 'warn' }
              : r.nearEnd
                ? { key: 'balance.nearEnd', tone: 'warn' }
                : r.offBalance
                  ? { key: 'balance.offBalance', tone: 'warn' }
                  : r.ok
                    ? { key: 'reading.ok', tone: 'ok' }
                    : {
                        key: r.misread.includes('theta')
                          ? 'balance.misreadTheta'
                          : 'balance.misread',
                        tone: 'warn',
                      },
        });
        return null;
      }}
      onCancel={close}
      cancelLabel={t('common.cancel')}
    />
  );
}

function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <BalancePad /> : null;
}

const FIRST = STAGE_IDS.indexOf(TRIAL_FIRST);
const LAST = STAGE_IDS.indexOf(TRIAL_LAST);

/** "Point n/N" in the steps that repeat for every temperature. */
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
  id: 'exp34',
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

export default function Exp34() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp34Debug}
      theory={theory}
    />
  );
}

const needle = () => useRun.getState().lab.state.needle;

/** The thermometer's scale near the thread, half-degree divisions (always in view). */
function ThermoZoom() {
  const et = useExpT();
  const lab = useRun.getState().lab;
  return (
    <div className="thermo-zoom" data-testid="thermo-zoom" data-value={lab.bath.thermo.toFixed(2)}>
      <MeterZoom
        value={lab.bath.thermo}
        fullScale={110}
        divisions={220}
        unit="°C"
        width={170}
        half={6}
        major={4}
        label={et('thermo.aria')}
      />
    </div>
  );
}

/** While balancing: the galvanometer, the scale under the jockey and the thermometer; while
 * waiting on the bath: the thermometer. */
function Instruments() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  if (stage !== 'balance' && stage !== 'temp') return null;
  const s = useRun.getState().lab.state;
  return (
    <div className="instruments" data-testid="instruments">
      {stage === 'balance' && <GalvoDial needle={needle} label={et('galvo.aria')} />}
      {stage === 'balance' && <ScaleZoom x={s.x} label={et('scale.aria')} />}
      <ThermoZoom />
    </div>
  );
}
