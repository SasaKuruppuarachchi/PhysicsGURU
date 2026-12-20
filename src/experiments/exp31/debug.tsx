/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { moveBeaker, useRun, type BeakerAt, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { THERMO_IDS } from '../../sim/searleLab';

/** Sheet 31 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp31Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const trials = useGame((s) => s.readings.trials.length);
  const lab = run.lab;
  const s = lab.state;
  return (
    <>
      <div>
        t={s.t.toFixed(0)}s chamber={s.chamberT.toFixed(1)} vent={(s.vent * 1000).toFixed(1)}mg/s{' '}
        {THERMO_IDS.map((id) => `${id}=${s.thermo[id].toFixed(2)}`).join(' ')} drift=
        {(lab.drift * 60).toFixed(3)}°C/min steady={String(lab.steady)} head=
        {(s.head * 100).toFixed(2)}cm flow={(s.flow * 1000).toFixed(2)}g/s k=
        {lab.hidden.conductivity.toFixed(1)} trueK={lab.trueK().toFixed(1)} trial={trials} seed=
        {run.seed}
      </div>
      <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c })}>
            {c}
          </button>
        ))}
      </div>
      <div className="row">
        {([1, 10, 30, 60] as Speed[]).map((v) => (
          <button key={v} onClick={() => run.set({ speed: v })}>
            ×{v}
          </button>
        ))}
        {(['outlet', 'balance'] as BeakerAt[]).map((a) => (
          <button key={a} onClick={() => moveBeaker(a)}>
            {a}
          </button>
        ))}
        <button onClick={() => lab.advance(600)}>+10 min</button>
      </div>
    </>
  );
}
