import type { StageModule } from '../../../engine/stages';
import { ridersFor } from '../../../sim/instruments';
import { useRun } from '../run';
import { setMass, useGame } from '../game';
import { massOnPan } from '../readings';
import { BalanceControls } from '../ui/BalanceControls';
import { MassReadingButton } from '../ui/ReadingPad';

/** Shared by the m₁ and m₃ stages (m₂ has pouring first). */
export function WeighPanel({ which }: { which: 'm1' | 'm2' | 'm3' }) {
  return (
    <>
      <BalanceControls which={which} />
      <MassReadingButton which={which} />
    </>
  );
}

export function autoWeigh(which: 'm1' | 'm2' | 'm3'): void {
  useRun.setState({ calorimeterAt: 'balance' });
  const truth = massOnPan(which);
  useRun.setState({ riders: ridersFor(truth) });
  setMass(which, { value: truth, truth, balanced: true });
}

export function weighStage(which: 'm1' | 'm3'): StageModule {
  return {
    id: which,
    camera: 'balance',
    titleKey: `stage.${which}.title`,
    instrKey: `stage.${which}.instr`,
    hintKey: `stage.${which}.hint`,
    enter: () => useRun.setState({ calorimeterAt: 'balance', lidOpen: false }),
    useCanAdvance: () => useGame((s) => s.readings[which] !== null),
    beforeNext: async () => {
      useRun.setState({ calorimeterAt: 'stand' });
      return true;
    },
    autoFill: () => autoWeigh(which),
    Panel: () => <WeighPanel which={which} />,
  };
}
