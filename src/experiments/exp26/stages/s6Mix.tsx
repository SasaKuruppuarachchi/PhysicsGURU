import type { StageModule } from '../../../engine/stages';
import { observedMax } from '../../../sim/calc';
import { useRun, type Speed } from '../run';
import { addMistake, useGame } from '../game';
import { CONFIG } from '../content';
import { useExpT } from '../i18n';
import { HoldButton, SpeedSelect } from '../../../ui/controls';
import { ThermoLook, ThermoReadingButton } from '../ui/ReadingPad';
import { ReadingsList } from '../../../ui/ReadingsList';
import { advanceToMark } from '../driver';
import { submitReading } from '../readings';
import { trueReading } from '../truth';

/** readings needed before Next (enough for the cooling line after the maximum) */
const MIN_TABLE = 8;

function nextTableMark(): number | null {
  const sw = useRun.getState().stopwatchStart;
  if (sw === null) return null;
  return sw + CONFIG.tableInterval * (useGame.getState().readings.table.length + 1);
}

function coolingSeconds(): number {
  const table = useGame.getState().readings.table;
  const max = observedMax(table.map((r) => ({ t: r.t, theta: r.value })));
  const last = table[table.length - 1];
  return max && last ? last.t - max.t : 0;
}

function Panel() {
  const et = useExpT();
  const lidOpen = useRun((s) => s.lidOpen);
  const atMark = useRun((s) => s.atMark);
  const speed = useRun((s) => s.speed);
  const burnerOn = useRun((s) => s.lab.state.burnerOn && s.hudTick >= 0);
  const stirring = useRun((s) => s.lab.state.t < s.stirUntil);
  const table = useGame((s) => s.readings.table);
  const nextT = CONFIG.tableInterval * (table.length + 1);
  return (
    <div className="stack">
      <ThermoLook which="calorimeter" />
      {lidOpen && (
        <button
          className="btn primary"
          data-testid="lid-on"
          onClick={() => useRun.setState({ lidOpen: false })}
        >
          {et('mix.lidOn')}
        </button>
      )}
      {atMark ? (
        <ThermoReadingButton
          which="calorimeter"
          purpose="table"
          label={et('mix.readPrompt', { t: nextT - CONFIG.tableInterval })}
        />
      ) : (
        <p className="muted">{et('mix.waitNext', { t: nextT })}</p>
      )}
      <div className="row">
        <HoldButton
          className={'stir' + (stirring ? ' active' : '')}
          testId="stir"
          onDown={() => useRun.setState({ stirUntil: Number.POSITIVE_INFINITY })}
          onUp={(ms) => {
            const t = useRun.getState().lab.state.t;
            useRun.setState({ stirUntil: ms < 300 ? t + CONFIG.stirTap : t + 0.5 });
          }}
        >
          🥄 {et('mix.stir')}
          <small> {et('mix.stirHelp')}</small>
        </HoldButton>
        {burnerOn && (
          <button className="btn small" onClick={() => useRun.getState().lab.setBurner(false)}>
            {et('mix.burnerOff')}
          </button>
        )}
      </div>
      {!atMark && (
        <SpeedSelect<Speed>
          label={et('speed.label')}
          value={speed}
          options={[1, 10, 30]}
          onChange={(s) => useRun.setState({ speed: s })}
        />
      )}
      {table.length > 0 && (
        <ReadingsList
          rows={table.map((r) => [String(r.t), r.value.toFixed(1)])}
          headers={[et('readings.time'), et('readings.temp')]}
        />
      )}
    </div>
  );
}

export const mixStage: StageModule = {
  id: 'mix',
  camera: 'calorimeter',
  titleKey: 'stage.mix.title',
  instrKey: 'stage.mix.instr',
  hintKey: 'stage.mix.hint',
  enter: () => useRun.setState({ nextMark: nextTableMark, calorimeterAt: 'stand' }),
  useWaitingFor: () => {
    const n = useGame((s) => s.readings.table.length);
    return n >= MIN_TABLE ? null : { key: 'wait.mix', vars: { need: MIN_TABLE, n } };
  },
  beforeNext: async (confirm) => {
    if (coolingSeconds() < CONFIG.minCoolingMinutes * 60) {
      if (!(await confirm('mix.confirmShort'))) return false;
      addMistake('short_cooling', coolingSeconds());
    }
    useGame.setState({ mixFinished: true });
    useRun.setState({ nextMark: null, running: true, atMark: false, stirUntil: -1, speed: 1 });
    return true;
  },
  autoFill: () => {
    useRun.setState({
      lidOpen: false,
      stirUntil: Number.POSITIVE_INFINITY,
      nextMark: nextTableMark,
    });
    for (let i = 0; i < 200; i++) {
      if (!advanceToMark(60)) break;
      submitReading(
        { kind: 'thermo', which: 'calorimeter', purpose: 'table' },
        trueReading(useRun.getState().lab, 'calorimeter'),
      );
      if (coolingSeconds() >= 300) break;
    }
    useRun.setState({ stirUntil: -1 });
  },
  Panel,
};
