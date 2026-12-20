import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { doneReadings, patchTrial, useGame } from '../game';
import { useExpT } from '../i18n';
import { PlugBox } from '../../../ui/circuit';
import { COILS, setPlug } from '../actions';
import { singleR } from '../../../sim/bridgeCalc';

/** R′ on the box now, Ω */
function useBoxR(): number {
  useRun((s) => s.ver);
  return useRun.getState().lab.boxR();
}

function usedValues(): number[] {
  return useGame
    .getState()
    .readings.trials.slice(0, -1)
    .map((t) => t.Rp);
}

function Panel() {
  const et = useExpT();
  const Rp = useBoxR();
  // Rp above already subscribes to every change; read the plugs from the lab directly
  const out = useRun.getState().lab.state.plugsOut.slice();
  const trials = useGame((s) => s.readings.trials);
  const used = trials.slice(0, -1).map((t) => t.Rp);
  const first = doneReadings()[0];
  return (
    <div className="setr-panel">
      <p className="big-value" data-testid="box-R">
        R′ = {Rp.toFixed(1)} Ω
      </p>
      {first && (
        <p className="muted small" data-testid="r-estimate">
          {et('setR.estimate', { r: singleR(first).toFixed(1) })}
        </p>
      )}
      <PlugBox
        coils={COILS}
        out={out}
        onToggle={(i, o) => setPlug(i, o)}
        outWord={et('setR.out')}
        inWord={et('setR.in')}
      />
      {used.length > 0 && (
        <p className="muted small">
          {et('setR.used')} {used.map((v) => v.toFixed(1)).join(' · ')} Ω
        </p>
      )}
    </div>
  );
}

/** The R′ an ideal student picks: a guess first, then values that keep l between 32 and 68 cm. */
export function idealNextR(): number {
  const first = doneReadings()[0];
  if (!first) return 5;
  const R = singleR(first);
  const used = usedValues();
  for (const l of [35, 41, 47, 53, 59, 65, 32, 38, 44, 50, 56, 62, 68]) {
    const v = Math.max(0.1, Math.round(((R * l) / (100 - l)) * 10) / 10);
    if (!used.some((u) => Math.abs(u - v) < 1e-9)) return v;
  }
  return Math.round(R * 10) / 10 + 0.1;
}

export const setRStage: StageModule = {
  id: 'setR',
  camera: 'box',
  titleKey: 'stage.setR.title',
  instrKey: 'stage.setR.instr',
  hintKey: 'stage.setR.hint',
  useWaitingFor: () => {
    const Rp = useBoxR();
    useGame((s) => s.readings.trials.length);
    if (Rp <= 0) return 'wait.setR';
    if (usedValues().some((u) => Math.abs(u - Rp) < 1e-9)) return 'wait.setRUsed';
    return null;
  },
  beforeNext: async () => {
    patchTrial({ Rp: useRun.getState().lab.boxR() });
    return true;
  },
  autoFill: () => {
    const lab = useRun.getState().lab;
    lab.setBoxTo(idealNextR());
    // a first guess that balances near an end is changed before any reading is taken
    const b = lab.balancePoint();
    if (doneReadings().length === 0 && b !== null && (b < 35 || b > 65))
      lab.setBoxTo(Math.max(0.1, Math.round(((lab.boxR() * (100 - b)) / b) * 10) / 10));
    patchTrial({ Rp: useRun.getState().lab.boxR() });
  },
  Panel,
};
