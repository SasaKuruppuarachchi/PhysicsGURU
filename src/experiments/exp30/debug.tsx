/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun, type Speed } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { trueReading } from './truth';

/** Sheet 30 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp30Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const trials = useGame((s) => s.readings.trials.length);
  const lab = run.lab;
  const s = lab.state;
  const h = lab.hidden;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s water={s.waterTemp.toFixed(2)} wall={s.wallTemp.toFixed(2)} room=
        {lab.roomTemp().toFixed(2)} dew={h.dewPoint.toFixed(2)} RH={(h.humidity * 100).toFixed(1)}%
        film={(s.film * 1e6).toFixed(1)}mg breath={(s.breath * 1e6).toFixed(1)}mg pieces=
        {s.pieces.length} fan={s.fanOn ? 'on' : 'off'} read={trueReading(lab, run.thermoIn)} trial=
        {trials} seed={run.seed}
      </div>
      <div>
        appear={s.log.appearTemp?.toFixed(2) ?? '—'} clear={s.log.clearTemp?.toFixed(2) ?? '—'}{' '}
        mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}
      </div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c, zoom: false, look: 'none' })}>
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
        <button onClick={() => lab.addPiece()}>+ice</button>
        <button onClick={() => lab.breathe()}>breathe</button>
      </div>
    </>
  );
}
