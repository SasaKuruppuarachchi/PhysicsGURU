import type { StageModule } from '../../../engine/stages';
import { ridersFor } from '../../../sim/instruments';
import { useRun } from '../run';
import { massOf, setMass, useGame, type MassWhich } from '../game';
import { MASS_NAMES, massOnPan } from '../readings';
import { WeighControls } from '../ui/ReadingPad';

/** "balance the beams and enter m₁" */
export function waitWeigh(which: MassWhich) {
  return { key: 'wait.weigh', vars: { m: MASS_NAMES[which] } };
}

export function autoWeigh(which: MassWhich): void {
  useRun.setState({ calorimeterAt: 'balance', thermoIn: false });
  const truth = massOnPan();
  useRun.setState({ riders: ridersFor(truth) });
  setMass(which, { value: truth, truth, balanced: true });
}

/**
 * m: the empty, dry calorimeter with its stirrer and lid. m₁ / m₂: with the water / the liquid,
 * once it has cooled; the water is then poured away and the calorimeter dried.
 */
export function makeWeighStage(which: MassWhich): StageModule {
  return {
    id: which,
    camera: 'balance',
    titleKey: `stage.${which}.title`,
    instrKey: `stage.${which}.instr`,
    hintKey: `stage.${which}.hint`,
    enter: () => useRun.setState({ calorimeterAt: 'balance', thermoIn: false }),
    useWaitingFor: () => {
      const weighed = useGame((s) => massOf(which, s) !== null);
      return weighed ? null : waitWeigh(which);
    },
    beforeNext: async () => {
      useRun.setState({ calorimeterAt: 'stand', riders: [0, 0, 0, 0] });
      if (which === 'm1') useRun.getState().lab.empty();
      return true;
    },
    autoFill: () => autoWeigh(which),
    Panel: () => <WeighControls which={which} />,
  };
}
