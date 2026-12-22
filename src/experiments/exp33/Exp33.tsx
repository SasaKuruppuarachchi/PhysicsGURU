/** Lazily loaded entry point of sheet 33 (unknown resistance with a metre bridge). */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { GalvoDial, ScaleZoom } from '../../ui/circuit';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { submitLength } from './readings';
import { listen } from './sounds';
import './exp33.css';

const Exp33Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** The number pad for l (replaces the stage controls while open). */
function LengthPad() {
  const et = useExpT();
  const t = useT();
  const close = () => useGame.setState({ reading: null });
  return (
    <ReadingEntry
      label={et('reading.lPrompt')}
      unit="cm"
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={(v) => {
        const r = submitLength(v);
        if (r.retry) return et('reading.checkAgain');
        const practice = useGame.getState().mode === 'practice';
        useGame.setState({
          feedback: !practice
            ? null
            : r.nearEnd
              ? { key: 'balance.nearEnd', tone: 'warn' }
              : r.offBalance
                ? { key: 'balance.offBalance', tone: 'warn' }
                : r.ok
                  ? { key: 'reading.ok', tone: 'ok' }
                  : { key: 'balance.misread', tone: 'warn' },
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
  return reading ? <LengthPad /> : null;
}

const FIRST = STAGE_IDS.indexOf(TRIAL_FIRST);
const LAST = STAGE_IDS.indexOf(TRIAL_LAST);

/** "Point n/N" in the steps that repeat for every R′. */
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
  id: 'exp33',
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

export default function Exp33() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp33Debug}
      theory={theory}
    />
  );
}

const needle = () => useRun.getState().lab.state.needle;

/** While balancing: the galvanometer and the scale under the jockey, always in view. */
function Instruments() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  if (stage !== 'balance') return null;
  const s = useRun.getState().lab.state;
  return (
    <div className="instruments" data-testid="instruments">
      <GalvoDial needle={needle} label={et('galvo.aria')} />
      <ScaleZoom x={s.x} label={et('scale.aria')} />
    </div>
  );
}
