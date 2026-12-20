/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';

/** Sheet 37 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp37Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const lab = run.lab;
  const s = lab.state;
  const h = lab.hidden;
  return (
    <>
      <div>
        t={s.t.toFixed(1)}s E={s.cells.L.E.toFixed(4)} r={s.cells.L.r.toFixed(3)} (r₀=
        {h.cells.L.r0.toFixed(3)}) drv={lab.driver().E.toFixed(3)}V I=
        {(lab.driverCurrent() * 1000).toFixed(1)}mA x={s.x.toFixed(2)} bal=
        {lab.balancePoint()?.toFixed(2) ?? '—'} bal(k₁)=
        {lab.balancePoint({ load: true })?.toFixed(2) ?? '—'} needle={s.needle.toFixed(1)} k3=
        {String(s.driverKey)} k2={String(s.shortProtect)} R={lab.boxR()} load=
        {s.log.loadRun.toFixed(0)}s seed={run.seed}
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
