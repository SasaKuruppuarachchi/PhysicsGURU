import type { StageModule } from '../../../engine/stages';
import { useRun } from '../run';
import { useGame, usedR } from '../game';
import { useExpT } from '../i18n';
import { PlugBox } from '../../../ui/circuit';
import { COILS, boxR, openKeys, plugsOut, setPlug, setRTo } from '../actions';
import { CONFIG } from '../content';
import { suggestedR } from '../trials';

function Panel() {
  const et = useExpT();
  useRun((s) => s.ver);
  const readings = useGame((g) => g.readings);
  const used = usedR({ ...useGame.getState(), readings });
  const n = useGame((g) => g.readings.trials.length);
  const total = useGame((g) => g.procedure.planned);
  return (
    <div className="setr-panel">
      <p className="muted small">{et('setR.which', { n, total })}</p>
      <div className="card box-card">
        <p className="big-value" data-testid="r-value">
          R = {boxR()} Ω
        </p>
        <PlugBox
          coils={COILS}
          out={plugsOut()}
          onToggle={setPlug}
          outWord={et('setR.out')}
          inWord={et('setR.in')}
        />
        <p className="muted small" data-testid="r-tip">
          {et('setR.tip', { r: suggestedR() })}
          {used.length > 0 && <> · {et('setR.used', { list: used.join(', ') })}</>}
        </p>
      </div>
    </div>
  );
}

export const setRStage: StageModule = {
  id: 'setR',
  camera: 'box',
  titleKey: 'stage.setR.title',
  instrKey: 'stage.setR.instr',
  hintKey: 'stage.setR.hint',
  enter: openKeys,
  useWaitingFor: () => {
    useRun((s) => s.ver);
    return boxR() >= CONFIG.minR ? null : { key: 'wait.setR', vars: { min: CONFIG.minR } };
  },
  beforeNext: async () => {
    const r = boxR();
    if (r < CONFIG.minR) {
      useGame.setState({
        feedback: { key: 'setR.tooSmall', tone: 'warn', vars: { min: CONFIG.minR } },
      });
      return false;
    }
    if (usedR().includes(r)) {
      useGame.setState({ feedback: { key: 'setR.usedR', tone: 'warn', vars: { r } } });
      return false;
    }
    return true;
  },
  autoFill: () => {
    setRTo(suggestedR());
  },
  Panel,
};
