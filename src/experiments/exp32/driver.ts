/**
 * Advances the cell and the meters in fixed steps (VI_DT, real time: the needles and the cell
 * live in it), keeps the needles "as seen" while the key is down and settled, and says at once
 * when a meter reads backwards or past full scale, or the key has been held too long (practice
 * mode explains; exam mode only records).
 */
import { VI_DT, VI_PARAMS } from '../../sim/viParams';
import type { Meter } from '../../sim/viLab';
import { useRun } from './run';
import { CONFIG } from './content';
import { addMistake, notify, useGame } from './game';
import { exp32Translator } from './i18n';
import { useSettings } from '../../app/settings';

/** the key has been down this long before the needles count as settled, s */
export const SETTLE_S = 0.8;

let seen = { overloads: 0, reversed: 0, keyWarned: false };

export function resetWatch(): void {
  const log = useRun.getState().lab.state.log;
  seen = { overloads: log.overloads, reversed: log.reversed, keyWarned: false };
}

/** Which meter is on its low stop (read backwards) or high stop now. */
function onStop(stop: 'low' | 'high'): Meter | null {
  const n = useRun.getState().lab.state.needle;
  const v = stop === 'low' ? VI_PARAMS.stopLow : VI_PARAMS.stopHigh;
  for (const m of ['amm', 'volt'] as const) if (Math.abs(n[m] - v) < 1e-9) return m;
  return null;
}

function watch(): void {
  const run = useRun.getState();
  // a "What if…?" test is not the student's attempt
  if (run.whatIf) return;
  const s = run.lab.state;
  const practice = useGame.getState().mode === 'practice';
  // the meter's name in the student's language (notice vars are not translated)
  const meterName = (m: Meter | null) =>
    exp32Translator(useSettings.getState().lang)(m === 'volt' ? 'term.voltmeter' : 'term.ammeter');
  if (s.log.reversed > seen.reversed) {
    seen.reversed = s.log.reversed;
    addMistake('meter_reversed');
    const m = onStop('low');
    if (m && !run.backwards.includes(m)) useRun.setState({ backwards: [...run.backwards, m] });
    if (practice)
      notify({
        icon: '↩️',
        lines: [{ key: 'read.reversedNotice', vars: { m: meterName(onStop('low')) } }],
      });
  }
  if (s.log.overloads > seen.overloads) {
    seen.overloads = s.log.overloads;
    addMistake('meter_overload');
    if (practice) notify({ icon: '⚠️', lines: [{ key: 'read.overloadNotice' }] });
  }
  if (!s.keyDown) seen.keyWarned = false;
  else if (s.log.keyOnRun > CONFIG.keyWarnS && !seen.keyWarned) {
    seen.keyWarned = true;
    if (practice) notify({ icon: '🔋', lines: [{ key: 'read.keyNotice' }] });
  }
  if (s.log.keyOnRun > VI_PARAMS.tags.keyHeldS) addMistake('key_held');
  // the needles as the student last saw them with the key down and settled
  if (s.keyDown && s.log.keyOnRun >= SETTLE_S) {
    useRun.setState({
      seen: {
        amm: s.needle.amm,
        volt: s.needle.volt,
        ammRange: s.range.amm,
        voltRange: s.range.volt,
      },
      pressS: Math.max(run.pressS, s.log.keyOnRun),
    });
  }
}

/** Real seconds since the last frame; `acc` carries the leftover. */
export function driveFrame(realDelta: number, acc: { v: number }): void {
  const run = useRun.getState();
  const d = Math.min(realDelta, 0.1);
  if (!run.running) {
    acc.v = 0;
    return;
  }
  acc.v += d;
  let n = Math.floor(acc.v / VI_DT);
  acc.v -= n * VI_DT;
  while (n-- > 0) run.lab.step();
  watch();
}

/** Run time forward now (auto-fill, tests). */
export function advanceSim(seconds: number): void {
  const lab = useRun.getState().lab;
  const n = Math.round(seconds / VI_DT);
  // watched every 0.1 s, as a frame would
  for (let i = 0; i < n; i++) {
    lab.step();
    if (i % 10 === 9) watch();
  }
  watch();
}
