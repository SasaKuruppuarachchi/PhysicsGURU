/**
 * Advances the bridge and the bath in fixed steps (ALPHA_DT; the speed only changes how many
 * steps run per frame), lifts the jockey at the end of a tap, and says at once when the needle
 * hits its stop, the jockey slides along the wire, the bath heats unstirred, or the bath is
 * nearly at its temperature (back to 1× then). Practice mode explains; exam mode only records.
 */
import { BRIDGE_PARAMS } from '../../sim/bridgeParams';
import { ALPHA_DT } from '../../sim/alphaParams';
import { tempStatus, trackAbove } from './bath';
import { useRun, type Speed } from './run';
import { CONFIG } from './content';
import { addMistake, notify, useGame } from './game';

/** what the log showed at the last frame */
let seen = { slams: 0, dragCm: 0, cellOn: false };

export function resetWatch(): void {
  const log = useRun.getState().lab.state.log;
  seen = { slams: log.slams, dragCm: log.dragCm, cellOn: false };
}

/** the drag warning was shown during this press */
let dragShown = false;

/** once per stage: the "stir" reminder, and "nearly there" */
let stirShown = false;
let nearShown = false;
export function resetBathNotices(): void {
  stirShown = false;
  nearShown = false;
}

/** The bath: stir while heating; slow down and hold as the temperature comes near. */
function watchBath(): void {
  const run = useRun.getState();
  const g = useGame.getState();
  const practice = g.mode === 'practice';
  trackAbove();
  if (!stirShown && run.lab.bath.log.stillHeatRun > BATH_STIR_NOTICE_S) {
    stirShown = true;
    if (practice) notify({ icon: '🥄', lines: [{ key: 'bath.stirNotice' }] });
  }
  if (g.stage !== 'temp' || nearShown) return;
  const st = tempStatus();
  if (st.target === null) return;
  const coming =
    st.dir === 'up'
      ? st.thermo >= st.target - CONFIG.targetBand
      : st.wentAbove && st.thermo <= st.target + CONFIG.targetBand;
  if (!coming) return;
  nearShown = true;
  // heating on Full overshoots fast: back to ×1; cooling or holding is slow: ×10 is enough
  const slow: Speed = run.lab.bath.flame === 'high' ? 1 : 10;
  const slowed = run.speed > slow;
  if (slowed) useRun.setState({ speed: slow });
  notify({
    icon: '🌡️',
    cue: 'ok',
    lines: [
      { key: 'temp.nearNotice', vars: { t: st.target } },
      ...(slowed ? [{ key: 'temp.speedBack', vars: { x: slow } }] : []),
    ],
  });
}

/** heating this long unstirred brings the reminder (the mistake comes later), s */
const BATH_STIR_NOTICE_S = 20;

/** The needle sat still at zero with k₁ closed: the balance point. */
let nullShown = false;
export function resetNullNotice(): void {
  nullShown = false;
}

function watch(): void {
  const lab = useRun.getState().lab;
  const s = lab.state;
  const practice = useGame.getState().mode === 'practice';
  if (s.log.slams > seen.slams) {
    addMistake('galvo_slam');
    if (practice) notify({ icon: '⚠️', lines: [{ key: 'balance.slamNotice' }] });
  }
  if (s.log.dragCm > seen.dragCm) {
    if (s.log.dragCm > BRIDGE_PARAMS.tags.dragCm) addMistake('jockey_dragged');
    if (practice && !dragShown && s.log.dragCm - seen.dragCm > 0) {
      dragShown = true;
      notify({ icon: '✋', lines: [{ key: 'balance.dragNotice' }] });
    }
    seen.dragCm = s.log.dragCm;
  }
  if (!s.pressed) dragShown = false;
  // judged on the stretch k₂ is closed now, so the notice comes while it is closed (the longest
  // stretch stays over the limit after k₂ is opened, which made it fire on every later stage)
  if (!s.k2) seen.cellOn = false;
  else if (s.log.cellOnRun > BRIDGE_PARAMS.tags.cellOnS && !seen.cellOn) {
    seen.cellOn = true;
    addMistake('cell_left_on');
    if (practice) notify({ icon: '🔋', lines: [{ key: 'balance.cellNotice' }] });
  }
  seen.slams = s.log.slams;
  if (
    !nullShown &&
    s.pressed &&
    s.k1 &&
    s.k2 &&
    Math.abs(s.needle) < CONFIG.nullDiv &&
    Math.abs(lab.targetDeflection()) < CONFIG.nullDiv &&
    useGame.getState().stage === 'balance'
  ) {
    nullShown = true;
    notify({ icon: '🎯', cue: 'ok', lines: [{ key: 'balance.nullNotice' }] });
  }
}

/** Real seconds since the last frame; `acc` carries the leftover. */
export function driveFrame(realDelta: number, acc: { v: number }): void {
  const run = useRun.getState();
  const d = Math.min(realDelta, 0.1);
  if (run.tapLeft !== null) {
    const left = run.tapLeft - d;
    if (left <= 0) {
      run.lab.press(false);
      useRun.setState({ tapLeft: null });
    } else useRun.setState({ tapLeft: left });
  }
  if (run.holdFor !== null) useRun.setState({ holdFor: run.holdFor + d });
  if (!run.running) {
    acc.v = 0;
    return;
  }
  // a "What if…?" is not part of the attempt: its own steps, no mistakes, no notices
  if (run.whatIf) {
    acc.v += d * run.speed;
    let n = Math.floor(acc.v / ALPHA_DT);
    acc.v -= n * ALPHA_DT;
    const step = run.whatIf.step ?? (() => run.lab.step());
    while (n-- > 0) step();
    return;
  }
  // stirring: on while the student keeps it on, and always at fast-forward
  if ((run.stirOn || run.speed > 1) && run.lab.bath.stirUntil - run.lab.state.t < 1) run.lab.stir();
  acc.v += d * run.speed;
  let n = Math.floor(acc.v / ALPHA_DT);
  acc.v -= n * ALPHA_DT;
  while (n-- > 0) run.lab.step();
  watch();
  watchBath();
}

/** Run time forward now (auto-fill, tests), watched every second as frames would. */
export function advanceSim(seconds: number, o: { stir?: boolean } = {}): void {
  const lab = useRun.getState().lab;
  let left = seconds;
  while (left > 1e-9) {
    const d = Math.min(1, left);
    if (o.stir) lab.stir();
    lab.advance(d);
    left -= d;
    watch();
    watchBath();
  }
}
