/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';

/** Sheet 25 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp25Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const lab = run.lab;
  const s = lab.state;
  const h = lab.hidden;
  const l = lab.levels();
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s water={lab.bath.water.toFixed(2)} gas={lab.gasTemp.toFixed(2)} thermo=
        {lab.bath.thermo.toFixed(2)} flame={lab.bath.flame} C={l.c.toFixed(1)} M={l.m.toFixed(1)}{' '}
        limb={s.limb.toFixed(1)} off={lab.offMark().toFixed(1)} atm={h.atmosphere} bulb=
        {h.bulbCm3}/{h.deadCm3} γapp={(lab.apparatusGamma() * 1e3).toFixed(3)}e-3 held=
        {run.heldS.toFixed(0)} seed={run.seed}
      </div>
      <div>mistakes: {mistakes.map((m) => m.tag).join(', ') || '—'}</div>
      <div className="row">
        {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((c) => (
          <button key={c} onClick={() => run.set({ camera: c })}>
            {c}
          </button>
        ))}
        <button
          onClick={() => {
            lab.setLimb(lab.limbForMark());
            run.set({ ver: run.ver + 1 });
          }}
        >
          C → P
        </button>
      </div>
    </>
  );
}
