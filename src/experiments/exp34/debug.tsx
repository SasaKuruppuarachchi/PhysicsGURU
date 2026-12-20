/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';

/** Sheet 34 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp34Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const lab = run.lab;
  const s = lab.state;
  const h = lab.hidden;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s coil={lab.coil.R0.toFixed(2)}Ω·α={(lab.coil.alpha * 1e3).toFixed(3)}e-3
        water={lab.bath.water.toFixed(2)} coilθ={lab.bath.body.toFixed(2)} thermo=
        {lab.bath.thermo.toFixed(2)} flame={lab.bath.flame} Rθ={h.R.toFixed(2)} R={lab.boxR()} x=
        {s.x.toFixed(2)} bal=
        {lab.balancePoint()?.toFixed(2) ?? '—'} needle={s.needle.toFixed(1)} E={s.E.toFixed(3)} k1=
        {String(s.k1)} k2={String(s.k2)} ends={h.endACm.toFixed(2)}/{h.endBCm.toFixed(2)} seed=
        {run.seed}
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
            const b = lab.balancePoint();
            if (b !== null) lab.moveJockey(b);
            run.set({ ver: run.ver + 1 });
          }}
        >
          jockey → balance
        </button>
      </div>
    </>
  );
}
