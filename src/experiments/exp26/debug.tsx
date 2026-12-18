/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { trueReading } from './truth';

/** Experiment 26 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp26Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const s = run.lab.state;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s hw={s.heaterWaterTemp.toFixed(1)} Ts={s.sampleTemp.toFixed(2)} θ=
        {s.waterTemp.toFixed(2)} steam={trueReading(run.lab, 'steam')} {run.lab.hidden.material}{' '}
        seed={run.seed}
      </div>
      <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c, zoom: null })}>
            {c}
          </button>
        ))}
        <button onClick={() => run.set({ zoom: 'steam', eyeOffset: 0 })}>zoom steam</button>
        <button onClick={() => run.set({ zoom: 'calorimeter', eyeOffset: 0 })}>zoom cal</button>
        <button onClick={() => run.set({ zoom: null })}>unzoom</button>
      </div>
      <div className="row">
        {([1, 10, 30] as Speed[]).map((v) => (
          <button key={v} onClick={() => run.set({ speed: v })}>
            ×{v}
          </button>
        ))}
        <button onClick={() => run.lab.setBurner(!s.burnerOn)}>burner</button>
        <button onClick={() => run.set({ lidOpen: !run.lidOpen })}>lid</button>
        <button onClick={() => run.lab.pourWater(run.lab.waterMassForGap(0.0125) - s.waterMass)}>
          fill
        </button>
      </div>
    </>
  );
}
