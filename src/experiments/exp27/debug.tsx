/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { trueReading } from './truth';

/** Sheet 27 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp27Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const lab = run.lab;
  const s = lab.state;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s {s.contents} θ={s.temp.toFixed(2)} strata={s.strata.toFixed(2)} room=
        {lab.roomTemp.toFixed(2)} fill={(lab.fill * 100).toFixed(1)}% mark=
        {((lab.hidden.markDepth / 0.075) * 100).toFixed(1)}% fan={s.fan} s_l=
        {lab.hidden.liquidS.toFixed(0)} read={trueReading(lab, run.thermoIn)} seed={run.seed}
      </div>
      <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c, zoom: false })}>
            {c}
          </button>
        ))}
        <button onClick={() => run.set({ zoom: !run.zoom, eyeOffset: 0 })}>zoom</button>
      </div>
      <div className="row">
        {([1, 10, 30, 60] as Speed[]).map((v) => (
          <button key={v} onClick={() => run.set({ speed: v })}>
            ×{v}
          </button>
        ))}
        <button onClick={() => run.set({ thermoIn: !run.thermoIn })}>thermo in/out</button>
      </div>
    </>
  );
}
