/** Lazily loaded entry point of sheet 37 (internal resistance of a cell, potentiometer). */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { GalvoDial, ScaleZoom } from '../../ui/circuit';
import { potRowReversed } from '../../apparatus/Potentiometer';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { flow } from './flow';
import { plannedTrials, useGame } from './game';
import { STAGES } from './stages';
import { STAGE_IDS } from './content';
import { submitBalance } from './readings';
import { LoadTimer } from './stages/sBalance';
import { listen } from './sounds';
import './exp37.css';

const Exp37Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** The number pad for l (replaces the stage controls while open). */
function BalancePad() {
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
        const r = submitBalance(v);
        if (r.noLoad) return et('balance.noLoad');
        if (r.retry) return et('reading.checkAgain');
        const practice = useGame.getState().mode === 'practice';
        useGame.setState({
          feedback: !practice
            ? null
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
  return reading ? <BalancePad /> : null;
}

/** "Balance n/N" in the balancing step. */
function useTrialNote(): string | null {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const n = useGame((s) => s.readings.trials.length);
  const total = useGame((s) => plannedTrials(s));
  if (stage !== 'balance' && stage !== 'setR') return null;
  return et('trial.note', { n, total });
}

const binding: LabBinding = {
  id: 'exp37',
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

export default function Exp37() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp37Debug}
      theory={theory}
    />
  );
}

const needle = () => useRun.getState().lab.state.needle;

/** While balancing: the galvanometer and the scale under the jockey. */
function Instruments() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  if (stage !== 'balance') return null;
  const lab = useRun.getState().lab;
  const x = lab.state.x;
  return (
    <div className="instruments" data-testid="instruments">
      <GalvoDial needle={needle} label={et('galvo.aria')} />
      <LoadTimer compact />
      <ScaleZoom x={x} label={et('scale.aria')} max={lab.wireCm} reversed={potRowReversed(x)} />
    </div>
  );
}
