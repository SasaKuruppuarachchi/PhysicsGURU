/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { trueReading } from './truth';

/** Sheet 28 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp28Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const trials = useGame((s) => s.readings.trials.length);
  const lab = run.lab;
  const s = lab.state;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s θ={s.waterTemp.toFixed(2)} room={lab.hidden.roomTemp.toFixed(2)} dew=
        {lab.hidden.dewPoint.toFixed(1)} ice={(lab.iceMass * 1000).toFixed(2)}g pieces=
        {s.pieces.length} dewMass={(s.dewMass * 1e6).toFixed(0)}mg read=
        {trueReading(lab, run.thermoIn)} trial={trials} seed={run.seed}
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
        <button onClick={() => lab.pourWater(lab.waterMassForShare(2 / 3) - s.waterMass)}>
          fill ⅔
        </button>
        <button onClick={() => lab.addPiece({ blotted: true, releaseHeight: 0 })}>+ice</button>
      </div>
    </>
  );
}
