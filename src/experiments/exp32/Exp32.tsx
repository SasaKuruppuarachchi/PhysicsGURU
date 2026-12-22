/** Lazily loaded entry point of sheet 32 (internal resistance and emf of a dry cell). */
import { lazy, useState } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { MeterDial, MeterZoom } from '../../ui/circuit';
import { fullScale, divisionOf, type Meter } from '../../sim/viLab';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useRun } from './run';
import { useExpT } from './i18n';
import { flow } from './flow';
import { plannedTrials, useGame, type Seen } from './game';
import { STAGES } from './stages';
import { CONFIG, STAGE_IDS, TRIAL_FIRST, TRIAL_LAST } from './content';
import { submitMeters } from './readings';
import { listen } from './sounds';
import './exp32.css';

const Exp32Debug = DEBUG ? lazy(() => import('./debug')) : undefined;
const theory = () => import('./theory');

/** The number pad for V, then for I (replaces the stage controls while open). */
function MetersPad({ seen }: { seen: Seen }) {
  const et = useExpT();
  const t = useT();
  const [V, setV] = useState<number | null>(null);
  const close = () => useGame.setState({ reading: null });
  const step = V === null ? 'V' : 'I';
  return (
    <ReadingEntry
      key={step}
      label={step === 'V' ? et('reading.vPrompt') : et('reading.iPrompt', { v: V! })}
      unit={step === 'V' ? 'mV' : 'mA'}
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={(v) => {
        if (step === 'V') {
          setV(v);
          return null;
        }
        const r = submitMeters(V!, v, seen);
        if (r.retry) {
          setV(null);
          return et('reading.checkAgain');
        }
        const practice = useGame.getState().mode === 'practice';
        useGame.setState({
          feedback: !practice
            ? null
            : r.uneven
              ? { key: 'read.uneven', tone: 'warn' }
              : r.ok
                ? { key: 'reading.ok', tone: 'ok' }
                : {
                    key: 'read.misread',
                    tone: 'warn',
                    vars: {
                      m: r.misread
                        .map((m) => et(m === 'volt' ? 'term.voltmeter' : 'term.ammeter'))
                        .join(' + '),
                    },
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
  return reading ? <MetersPad seen={reading.seen} /> : null;
}

const FIRST = STAGE_IDS.indexOf(TRIAL_FIRST);
const LAST = STAGE_IDS.indexOf(TRIAL_LAST);

/** "Point n/N" in the step that repeats for every point. */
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
  id: 'exp32',
  ids: STAGE_IDS,
  stages: STAGES,
  session: useGame,
  run: useRun,
  flow: asFlowMethods(flow),
  useExpT,
  useInterrupt: useReadingInterrupt,
  useStageNote: useTrialNote,
};

export default function Exp32() {
  return (
    <LabShell
      binding={binding}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp32Debug}
      theory={theory}
    />
  );
}

const live = (m: Meter) => () => useRun.getState().lab.state.needle[m];

/** One meter: its dial and its scale magnified around the needle (live, or as seen). */
function MeterColumn({ m, seen }: { m: Meter; seen: Seen | null }) {
  const et = useExpT();
  const lab = useRun.getState().lab;
  const range = seen ? (m === 'amm' ? seen.ammRange : seen.voltRange) : lab.state.range[m];
  const fs = fullScale(m, range);
  const n = seen ? (m === 'amm' ? seen.amm : seen.volt) : lab.state.needle[m];
  const unit = m === 'amm' ? 'mA' : 'mV';
  const divs = fs / divisionOf(m, range);
  const name = et(m === 'amm' ? 'term.ammeter' : 'term.voltmeter');
  return (
    <div className="meter-col" data-testid={`meter-${m}`} data-value={(n * fs).toFixed(1)}>
      <MeterDial
        needle={seen ? () => n : live(m)}
        fullScale={fs}
        unit={unit}
        label={et('meter.aria', { m: name })}
      />
      <MeterZoom
        value={n * fs}
        fullScale={fs}
        divisions={divs}
        unit={unit}
        width={170}
        half={5}
        label={et('meter.zoomAria', { m: name })}
      />
    </div>
  );
}

/** While reading: both meters, always in view (frozen "as seen" while the pad is open). */
function Instruments() {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading);
  useRun((s) => s.ver);
  useRun((s) => s.hudTick);
  if (stage !== 'read') return null;
  const seen = reading?.seen ?? null;
  return (
    <div className="instruments" data-testid="instruments">
      <MeterColumn m="volt" seen={seen} />
      <MeterColumn m="amm" seen={seen} />
      {seen && <p className="seen-tag">{et('meter.asSeen')}</p>}
    </div>
  );
}
