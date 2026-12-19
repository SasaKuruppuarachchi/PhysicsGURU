import type { StageModule } from '../../../engine/stages';
import { ridersFor } from '../../../sim/instruments';
import { useRun } from '../run';
import { currentTrial, setMass, useGame } from '../game';
import { massOnPan } from '../readings';
import { WeighControls } from '../ui/ReadingPad';

const NAMES = { m1: 'm₁', m2: 'm₂', m3: 'm₃' } as const;

/** "balance the beams and enter m₁" */
export function waitWeigh(which: 'm1' | 'm2' | 'm3') {
  return { key: 'wait.weigh', vars: { m: NAMES[which] } };
}

export function autoWeigh(which: 'm1' | 'm2' | 'm3'): void {
  useRun.setState({ calorimeterAt: 'balance', thermoIn: false });
  const truth = massOnPan();
  useRun.setState({ riders: ridersFor(truth) });
  setMass(which, { value: truth, truth, balanced: true });
}

/** m₁: the empty calorimeter with its stirrer, once per attempt. */
export const m1Stage: StageModule = {
  id: 'm1',
  camera: 'balance',
  titleKey: 'stage.m1.title',
  instrKey: 'stage.m1.instr',
  hintKey: 'stage.m1.hint',
  enter: () => useRun.setState({ calorimeterAt: 'balance', thermoIn: false }),
  useWaitingFor: () => {
    const weighed = useGame((s) => s.readings.m1 !== null);
    return weighed ? null : waitWeigh('m1');
  },
  beforeNext: async () => {
    useRun.setState({ calorimeterAt: 'supports' });
    return true;
  },
  autoFill: () => autoWeigh('m1'),
  Panel: () => <WeighControls which="m1" />,
};

export function useWeighed(which: 'm2' | 'm3'): boolean {
  return useGame((s) => currentTrial(s)[which] !== null);
}
