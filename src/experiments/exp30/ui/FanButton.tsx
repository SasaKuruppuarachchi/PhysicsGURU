import { useRun } from '../run';
import { notify, useGame, patchProcedure } from '../game';
import { useExpT } from '../i18n';
import { STAGE_IDS } from '../content';

/** The desk fan's switch, floating over the scene while the bench is in use. */
export function FanButton() {
  const et = useExpT();
  const on = useRun((s) => (s.hudTick >= 0 ? s.lab.state.fanOn : false));
  const stage = useGame((s) => s.stage);
  const reading = useGame((s) => s.reading !== null);
  if (reading || STAGE_IDS.indexOf(stage) >= STAGE_IDS.indexOf('calc')) return null;
  const label = on ? et('fan.on') : et('fan.off');
  return (
    <button
      className={'btn fan-switch' + (on ? ' on' : '')}
      data-testid="fan-switch"
      aria-pressed={on}
      onClick={() => {
        const lab = useRun.getState().lab;
        lab.setFan(!on);
        patchProcedure({ fanOff: on });
        useRun.setState({ hudTick: lab.state.t + 1e-6 });
        if (on) notify({ icon: '✋', cue: 'ok', lines: [{ key: 'fan.goodHabit' }] });
      }}
    >
      <span aria-hidden="true">{on ? '💨' : '✋'}</span> {label}
    </button>
  );
}
