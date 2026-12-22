/**
 * Sheets 22(i) and 22(ii) on one optical bench: the lab for the variant the entry point names
 * (Exp22i.tsx, Exp22ii.tsx). The variant is set before the shell mounts, so the stores, the flow
 * and the translator all serve the sheet that is open.
 */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { ReadingEntry } from '../../ui/ReadingEntry';
import { useT } from '../../i18n';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useExpT, type Exp22Key } from './i18n';
import { flowOf } from './flow';
import { useGame } from './game';
import { useRun } from './run';
import { lookFrom } from '../../engine/labView';
import { Hud } from './ui/Hud';
import { STAGES, STAGES_II } from './stages';
import { EXP22_IDS, setVariant, stageIds, type Variant } from './content';
import { submitDistance } from './readings';
import { submitRough } from './stages/sRough';
import { trialNote } from './stages/sImage';
import { listen } from './sounds';
import './exp22.css';

const Exp22Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

/** The number pad for the distance being read (replaces the stage controls while open). */
function DistancePad() {
  const et = useExpT();
  const t = useT();
  const reading = useGame((s) => s.reading);
  if (!reading) return null;
  const q = reading.q;
  const close = () => useGame.setState({ reading: null });
  return (
    <ReadingEntry
      key={q}
      label={et(`reading.${q}` as Exp22Key)}
      unit="cm"
      submitLabel={et('reading.confirm')}
      deleteLabel={et('numpad.del')}
      invalidMsg={et('reading.invalid')}
      onSubmit={(v) => {
        const practice = useGame.getState().mode === 'practice';
        if (q === 'rough') {
          const ok = submitRough(v);
          if (!ok && practice) return et('rough.misread');
          useGame.setState({
            feedback: practice
              ? { key: ok ? 'reading.ok' : 'image.misread', tone: ok ? 'ok' : 'warn' }
              : null,
          });
          return null;
        }
        const kind = useGame.getState().stage === 'real' ? 'real' : 'virtual';
        const r = submitDistance(kind, q, v);
        if (r.retry) return et('reading.checkAgain');
        // the last distance is in: back out to the bench, where the image now shows
        if (!useGame.getState().reading) lookFrom('bench');
        useGame.setState({
          feedback: !practice
            ? null
            : r.ok
              ? { key: 'reading.ok', tone: 'ok' }
              : { key: 'image.misread', tone: 'warn' },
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
  return reading ? <DistancePad /> : null;
}

/** "Image n/N" while taking readings. */
function useTrialNote(): string | null {
  const et = useExpT();
  const stage = useGame((s) => s.stage);
  useGame((s) => s.readings);
  if (stage !== 'real' && stage !== 'virtual') return null;
  return et(`trial.note.${stage}`, trialNote(stage));
}

const bindings: Record<Variant, LabBinding> = {
  i: {
    id: EXP22_IDS.i,
    ids: stageIds('i'),
    stages: STAGES,
    session: useGame,
    run: useRun,
    flow: asFlowMethods(flowOf('i')),
    useExpT,
    useInterrupt: useReadingInterrupt,
    useStageNote: useTrialNote,
  },
  ii: {
    id: EXP22_IDS.ii,
    ids: stageIds('ii'),
    stages: STAGES_II,
    session: useGame,
    run: useRun,
    flow: asFlowMethods(flowOf('ii')),
    useExpT,
    useInterrupt: useReadingInterrupt,
    useStageNote: useTrialNote,
  },
};

const theories = { i: () => import('./theory/i'), ii: () => import('./theory/ii') };

export function Exp22Lab({ v }: { v: Variant }) {
  // before the shell renders (idempotent; the other sheet may have been open last)
  setVariant(v);
  return (
    <LabShell
      binding={bindings[v]}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Hud />}
      DebugExtra={Exp22Debug}
      theory={theories[v]}
    />
  );
}
