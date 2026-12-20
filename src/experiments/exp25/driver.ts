/**
 * Advances the bath and the gas in fixed steps (GAS_DT; the speed only changes how many steps
 * run per frame), counts how long the temperature has been held, and says at once when the bath
 * heats unstirred, the bath is nearly at its temperature (back to 1× then), or the mercury in C
 * climbs towards the capillary. Practice mode explains; exam mode only records.
 */
import { GAS_DT } from '../../sim/gasParams';
import { tempStatus, trackAbove } from './bath';
import { useRun, type Speed } from './run';
import { CONFIG } from './content';
import { notify, useGame } from './game';

/** once per stage: the "stir" reminder, "nearly there", "held", the capillary warning */
let stirShown = false;
let nearShown = false;
let heldShown = false;
let capShown = false;
/** the speed the student had chosen before the near-target brake (given back on Hold) */
let slowedFrom: Speed | null = null;
export function speedBeforeNear(): Speed | null {
  return slowedFrom;
}
export function clearSpeedBeforeNear(): void {
  slowedFrom = null;
}
export function resetBathNotices(): void {
  slowedFrom = null;
  stirShown = false;
  nearShown = false;
  heldShown = false;
  capShown = false;
}

/** heating this long unstirred brings the reminder (the mistake comes later), s */
const BATH_STIR_NOTICE_S = 20;

/** The bath: stir while heating; slow down and hold as the temperature comes near. */
function watchBath(elapsed: number): void {
  const run = useRun.getState();
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  trackAbove();
  if (!stirShown && run.lab.bath.log.stillHeatRun > BATH_STIR_NOTICE_S) {
    stirShown = true;
    if (practice) notify({ icon: '🥄', lines: [{ key: 'bath.stirNotice' }] });
  }
  if (!capShown && run.lab.offMark() > CONFIG.capillaryWarnMm) {
    capShown = true;
    if (practice) {
      notify({ icon: '⚠️', lines: [{ key: 'level.capillaryNotice' }] });
      if (run.speed > 1) useRun.setState({ speed: 1 });
    }
  }
  if (g.stage !== 'temp') return;
  const st = tempStatus();
  if (st.target === null) return;
  // the hold clock runs while the bath sits at the temperature
  const held = st.near && st.steady ? run.heldS + elapsed : 0;
  if (held !== run.heldS) useRun.setState({ heldS: held });
  if (!heldShown && held >= CONFIG.holdS) {
    heldShown = true;
    if (run.speed > 1) useRun.setState({ speed: 1 });
    notify({ icon: '✅', cue: 'ok', lines: [{ key: 'temp.heldNotice' }] });
  }
  if (nearShown) return;
  const coming =
    st.dir === 'up'
      ? st.thermo >= st.target - CONFIG.targetBand
      : st.wentAbove && st.thermo <= st.target + CONFIG.targetBand;
  if (!coming) return;
  nearShown = true;
  // heating on Full overshoots fast: back to ×1; cooling or holding is slow: ×10 is enough
  const slow: Speed = run.lab.bath.flame === 'high' ? 1 : 10;
  const slowed = run.speed > slow;
  if (slowed) {
    slowedFrom = run.speed;
    useRun.setState({ speed: slow });
  }
  notify({
    icon: '🌡️',
    cue: 'ok',
    lines: [
      { key: 'temp.nearNotice', vars: { t: st.target } },
      ...(slowed ? [{ key: 'temp.speedBack', vars: { x: slow } }] : []),
    ],
  });
}

/** Real seconds since the last frame; `acc` carries the leftover. */
export function driveFrame(realDelta: number, acc: { v: number }): void {
  const run = useRun.getState();
  const d = Math.min(realDelta, 0.1);
  if (!run.running) {
    acc.v = 0;
    return;
  }
  // stirring: on while the student keeps it on, and always at fast-forward
  if ((run.stirOn || run.speed > 1) && run.lab.bath.stirUntil - run.lab.state.t < 1) run.lab.stir();
  acc.v += d * run.speed;
  let n = Math.floor(acc.v / GAS_DT);
  acc.v -= n * GAS_DT;
  const t0 = run.lab.state.t;
  while (n-- > 0) run.lab.step();
  watchBath(run.lab.state.t - t0);
}

/** Run time forward now (auto-fill, tests), watched every second as frames would. */
export function advanceSim(seconds: number, o: { stir?: boolean } = {}): void {
  const lab = useRun.getState().lab;
  let left = seconds;
  while (left > 1e-9) {
    const d = Math.min(1, left);
    if (o.stir) lab.stir();
    const t0 = lab.state.t;
    lab.advance(d);
    left -= d;
    watchBath(lab.state.t - t0);
  }
}
