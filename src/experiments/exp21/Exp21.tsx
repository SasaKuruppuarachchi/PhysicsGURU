/**
 * Sheets 21(i) and 21(ii) on one spectrometer: the lab for the variant the entry point names
 * (Exp21i.tsx, Exp21ii.tsx). The variant is set before the shell mounts, so the stores, the flow
 * and the translator all serve the sheet that is open.
 */
import { lazy } from 'react';
import { LabShell } from '../../engine/LabShell';
import { asFlowMethods, type LabBinding } from '../../engine/lab';
import { DEBUG } from '../../app/debug';
import { Scene } from './scene/Scene';
import { FOV } from './scene/cameras';
import { useExpT } from './i18n';
import { flowOf } from './flow';
import { useGame } from './game';
import { useRun } from './run';
import { STAGES, STAGES_II } from './stages';
import { EXP21_IDS, setVariant, stageIds, type Variant } from './content';
import { ReadingPad } from './ui/ReadingPad';
import { Instruments } from './ui/Instruments';
import { listen } from './sounds';
import './exp21.css';

const Exp21Debug = DEBUG ? lazy(() => import('./debug')) : undefined;

function useReadingInterrupt() {
  const reading = useGame((s) => s.reading);
  return reading ? <ReadingPad task={reading} key={JSON.stringify(reading)} /> : null;
}

const bindings: Record<Variant, LabBinding> = {
  i: {
    id: EXP21_IDS.i,
    ids: stageIds('i'),
    stages: STAGES,
    session: useGame,
    run: useRun,
    flow: asFlowMethods(flowOf('i')),
    useExpT,
    useInterrupt: useReadingInterrupt,
  },
  ii: {
    id: EXP21_IDS.ii,
    ids: stageIds('ii'),
    stages: STAGES_II,
    session: useGame,
    run: useRun,
    flow: asFlowMethods(flowOf('ii')),
    useExpT,
    useInterrupt: useReadingInterrupt,
  },
};

const theories = { i: () => import('./theory/i'), ii: () => import('./theory/ii') };

export function Exp21Lab({ v }: { v: Variant }) {
  // before the shell renders (idempotent; the other sheet may have been open last)
  setVariant(v);
  return (
    <LabShell
      binding={bindings[v]}
      Scene={Scene}
      fov={FOV}
      listen={listen}
      overlays={<Instruments />}
      DebugExtra={Exp21Debug}
      theory={theories[v]}
    />
  );
}
