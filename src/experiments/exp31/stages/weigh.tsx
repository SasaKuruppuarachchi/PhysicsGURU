import type { StageModule } from '../../../engine/stages';
import { ridersFor } from '../../../sim/instruments';
import { moveBeaker, useRun } from '../run';
import { currentTrial, setMass, useGame } from '../game';
import { massOnPan } from '../readings';
import { WeighControls } from '../ui/ReadingPad';
import { offerStop } from '../trials';

const NAMES = { m1: 'm₁', m2: 'm₂' } as const;

/** "balance the beams and enter m₁" */
export function waitWeigh(which: 'm1' | 'm2') {
  return { key: 'wait.weigh', vars: { m: NAMES[which] } };
}

export function autoWeigh(which: 'm1' | 'm2'): void {
  moveBeaker('balance');
  const truth = massOnPan();
  useRun.setState({ riders: ridersFor(truth) });
  setMass(which, { value: truth, truth, balanced: true });
}

/** m₁: the empty beaker, once per attempt (then back under the outlet). */
export const m1Stage: StageModule = {
  id: 'm1',
  camera: 'balance',
  titleKey: 'stage.m1.title',
  instrKey: 'stage.m1.instr',
  hintKey: 'stage.m1.hint',
  enter: () => moveBeaker('balance'),
  useWaitingFor: () => {
    const weighed = useGame((s) => s.readings.m1 !== null);
    return weighed ? null : waitWeigh('m1');
  },
  beforeNext: async () => {
    moveBeaker('outlet');
    return true;
  },
  autoFill: () => autoWeigh('m1'),
  Panel: () => <WeighControls which="m1" />,
};

/** m₂: the beaker with the water collected, every occasion. */
export const m2Stage: StageModule = {
  id: 'm2',
  camera: 'balance',
  titleKey: 'stage.m2.title',
  instrKey: 'stage.m2.instr',
  hintKey: 'stage.m2.hint',
  enter: () => moveBeaker('balance'),
  useWaitingFor: () => {
    const weighed = useGame((s) => currentTrial(s).m2 !== null);
    return weighed ? null : waitWeigh('m2');
  },
  beforeNext: async () => {
    // after the second occasion: do the rest, or go on to the calculation
    await offerStop();
    return true;
  },
  autoFill: () => autoWeigh('m2'),
  Panel: () => <WeighControls which="m2" />,
};
