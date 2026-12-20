/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';

/** Sheet 32 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp32Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const lab = run.lab;
  const s = lab.state;
  const h = lab.hidden;
  const sol = lab.solve({ keyDown: true });
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s E={s.E.toFixed(4)}/{h.E0.toFixed(4)} r={s.r.toFixed(3)}/
        {h.r0.toFixed(3)} slider={s.slider.toFixed(3)} I*={(sol.I * 1000).toFixed(1)}mA V*=
        {(sol.V * 1000).toFixed(0)}mV key={String(s.keyDown)} seed={run.seed}
      </div>
      <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c })}>
            {c}
          </button>
        ))}
      </div>
    </>
  );
}
