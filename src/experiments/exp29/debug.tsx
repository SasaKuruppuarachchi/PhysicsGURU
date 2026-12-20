/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { moveCalorimeter, useRun, type CalAt, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { trueReading } from './truth';

/** Sheet 29 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp29Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const trials = useGame((s) => s.readings.trials.length);
  const lab = run.lab;
  const s = lab.state;
  const g = s.gen;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s θ={s.waterTemp.toFixed(2)} thermo={s.thermo.toFixed(2)} room=
        {lab.hidden.roomTemp.toFixed(2)} gen={g.temp.toFixed(1)} rate={(g.rate * 1000).toFixed(0)}
        mg/s warm={g.warm.toFixed(2)} head={(g.head * 100).toFixed(1)}cm jet=
        {(s.jet * 1000).toFixed(1)}mm drop={(s.drop * 1000).toFixed(0)}mg steam=
        {s.log.steamIn.toFixed(2)}g read={trueReading(lab)} trial={trials} seed={run.seed}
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
        {([1, 5, 10, 30] as Speed[]).map((v) => (
          <button key={v} onClick={() => run.set({ speed: v })}>
            ×{v}
          </button>
        ))}
        {(['bench', 'ice', 'jacket', 'balance'] as CalAt[]).map((a) => (
          <button key={a} onClick={() => moveCalorimeter(a)}>
            {a}
          </button>
        ))}
        <button onClick={() => lab.setJet(0.003)}>jet 3 mm</button>
      </div>
    </>
  );
}
