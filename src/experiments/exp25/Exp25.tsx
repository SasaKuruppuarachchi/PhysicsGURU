/** Lazily loaded entry point of sheet 25 (the pressure law at constant volume, γV). */
import { lazy, useState } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { MeterZoom } from '../../ui/circuit';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT, type Exp25Key } from './i18n';
import { flow } from './flow';
import { plannedTrials, useGame, type ReadingTask } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { submitLevel, submitMark, type Submitted } from './readings';
import { BaroZooms } from './stages/sBaro';
import { LevelZooms } from './stages/sLevel';
import { listen } from './sounds';
import './exp25.css';

const Exp25Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** Practice feedback after a reading (exam mode only records). */
function feedbackFor(r: Submitted): { key: string; tone: 'ok' | 'warn' } | null {
  if (useGame.getState().mode !== 'practice') return null;
  if (r.refused) return { key: `level.refused.${r.refused}`, tone: 'warn' };
  if (r.ok) return { key: 'reading.ok', tone: 'ok' };
  return { key: `reading.misread.${r.misread[0] ?? 'm'}`, tone: 'warn' };
}

/** The number pad for the barometer, P's mark, or M's level then θ (replaces the stage
 * controls while open). */
function ReadingPad({ task }: { task: ReadingTask }) {
  const et = useExpT();
  const t = useT();
  const [m, setM] = useState<number | null>(null);
  // a message for the M pad after it asks again (it remounts under its own key)
  const [again, setAgain] = useState<string | null>(null);
  const close = () => useGame.setState({ reading: null });
  const step = task.kind === 'm' && m !== null ? 'theta' : task.kind;
  const prompt: Record<string, string> = {
    atmosphere: et('reading.atmPrompt'),
    pointer: et('reading.pointerPrompt'),
    m: et('reading.mPrompt'),
    theta: et('reading.thetaPrompt', { m: m ?? 0 }),
  };
  return (
    <ReadingEntry
      key={step + (again ?? '')}
      initialMsg={step === 'm' ? again : null}
      label={prompt[step]!}
      unit={step === 'theta' ? '°C' : 'mm'}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={(v) => {
        if (task.kind !== 'm') {
          const r = submitMark(task.kind as 'atmosphere' | 'pointer', v);
          if (r.retry) return et('reading.checkAgain');
          if (!r.ok && useGame.getState().mode === 'practice' && r.misread.length > 0)
            return et(`reading.misread.${task.kind}` as Exp25Key);
          useGame.setState({ feedback: feedbackFor(r) });
          return null;
        }
        if (step === 'm') {
          setM(v);
          return null;
        }
        const r = submitLevel(m!, v);
        if (r.retry) {
          setM(null);
          setAgain(et('reading.checkAgain'));
          return null;
        }
        if (!r.refused && r.misread.length > 0 && useGame.getState().mode === 'practice') {
          // M wrong: back to the M pad with the message (θ wrong: ask θ again here)
          if (r.misread[0] === 'm') {
            setM(null);
            setAgain(et('reading.misread.m'));
            return null;
          }
          return et('reading.misread.theta');
        }
        useGame.setState({ feedback: feedbackFor(r) });
        return null;
      }}
      onCancel={close}
      cancelLabel={t('common.cancel')}
    />
  );
}

function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} /> : null;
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
  id: 'exp25',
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

export default function Exp25() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp25Debug}
      theory={theory}
    />
  );
}

/** The thermometer's scale near the thread, half-degree divisions. */
function ThermoZoom({ width = 170 }: { width?: number }) {
  const et = useExpT();
  const lab = useRun.getState().lab;
  return (
    <div className="thermo-zoom" data-testid="thermo-zoom" data-value={lab.bath.thermo.toFixed(2)}>
      <MeterZoom
        value={lab.bath.thermo}
        fullScale={110}
        divisions={220}
        unit="°C"
        width={width}
        half={width < 170 ? 4 : 6}
        major={4}
        label={et('thermo.aria')}
      />
    </div>
  );
}

/** The barometer and P's mark; the thermometer while waiting on the bath; the two limbs and
 * the thermometer while setting C to P and reading. */
function Instruments() {
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading);
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  if (stage !== 'baro' && stage !== 'temp' && stage !== 'level') return null;
  return (
    <div className="instruments" data-testid="instruments">
      {stage === 'baro' && <BaroZooms />}
      {stage === 'level' && <LevelZooms />}
      {/* in the level step it fits beside the two tubes, above the half-way sheet (round 10) */}
      {stage === 'temp' && <ThermoZoom />}
      {stage === 'level' && reading?.kind !== 'atmosphere' && <ThermoZoom width={118} />}
    </div>
  );
}
