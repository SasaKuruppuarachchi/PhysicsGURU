import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame } from '../game';
import { useExpT } from '../i18n';
import { PlugBox } from '../../../ui/circuit';
import { COILS, boxR0, openKeys, setBoxIn, setPlug, setPowerPack, setR0To } from '../actions';
import { R0_PLAN } from '../content';
import { pairs } from '../game';

/** R₀ values already used for a pair. */
function usedR0(): number[] {
  return pairs().map((p) => p.R0);
}

/** The R₀ suggested for the next pair: the first of the plan not yet used. */
export function suggestedR0(): number {
  const used = usedR0();
  return R0_PLAN.find((r) => !used.includes(r)) ?? R0_PLAN[R0_PLAN.length - 1]!;
}

/** Both balances (Q to C and Q to D) are on the wire with this driver and R₀. */
function bothBalance(): boolean {
  const lab = useRun.getState().lab;
  const b = lab.state.branch;
  if (b.kind !== 'compare') return false;
  const q = b.q;
  lab.setQ('C');
  const c = lab.balancePoint();
  lab.setQ('D');
  const d = lab.balancePoint();
  lab.setQ(q);
  return c !== null && d !== null;
}

function Panel() {
  const et = useExpT();
  const pack = useRun((s) => s.pack);
  const boxIn = useRun((s) => s.boxIn);
  const plugs = useRun((s) => s.r0Plugs);
  const used = usedR0();
  return (
    <div className="power-panel">
      <div className="row power-steps">
        <button
          className="btn"
          aria-pressed={pack}
          data-testid="use-pack"
          onClick={() => setPowerPack(!pack)}
        >
          {pack ? '✓' : '🔌'} {et(pack ? 'power.packIn' : 'power.usePack')}
        </button>
        <button
          className="btn"
          aria-pressed={boxIn}
          data-testid="box-in"
          onClick={() => setBoxIn(!boxIn)}
        >
          {boxIn ? '✓' : '🧰'} {et(boxIn ? 'power.boxInDone' : 'power.boxIn')}
        </button>
      </div>
      {boxIn && (
        <div className="card box-card">
          <p className="big-value" data-testid="r0-value">
            R₀ = {boxR0(plugs)} Ω
          </p>
          <PlugBox
            coils={COILS}
            out={plugs}
            onToggle={setPlug}
            outWord={et('setR.out')}
            inWord={et('setR.in')}
          />
          <p className="muted small" data-testid="r0-tip">
            {et('power.tip', { r: suggestedR0() })}
            {used.length > 0 && <> · {et('power.used', { list: used.join(', ') })}</>}
          </p>
        </div>
      )}
    </div>
  );
}

export const powerStage: StageModule = {
  id: 'power',
  camera: 'driver',
  titleKey: 'stage.power.title',
  instrKey: 'stage.power.instr',
  hintKey: 'stage.power.hint',
  enter: openKeys,
  useWaitingFor: () => {
    const ready = useRun((s) => s.pack && s.boxIn);
    return ready ? null : 'wait.power';
  },
  beforeNext: async () => {
    const r0 = boxR0();
    if (usedR0().includes(r0)) {
      useGame.setState({ feedback: { key: 'power.usedR0', tone: 'warn', vars: { r: r0 } } });
      return false;
    }
    if (!bothBalance()) {
      useGame.setState({ feedback: { key: 'power.noBalance', tone: 'warn', vars: { r: r0 } } });
      return false;
    }
    return true;
  },
  autoFill: () => {
    setPowerPack(true);
    setBoxIn(true);
    setR0To(suggestedR0());
  },
  Panel,
};
