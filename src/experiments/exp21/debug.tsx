/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun, touch } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { fmtDM, minDeviationDeg } from '../../sim/spectroCalc';
import { level, pointAt } from '../../sim/spectroProcedure';

/** Sheet 21 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp21Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const b = run.spectro;
  const h = b.hidden;
  const s = b.state;
  return (
    <>
      <div>
        A={fmtDM(h.A * 60, 1)} n={h.n.toFixed(4)} Dm={fmtDM(minDeviationDeg(h.A, h.n) * 60, 1)} ecc=
        {(h.ecc * 60).toFixed(1)}′ φ={s.telescope.toFixed(2)} ψ={s.table.toFixed(2)} i=
        {b.incidence()?.toFixed(2) ?? '—'} D={b.deviation()?.toFixed(3) ?? '—'} V1=
        {fmtDM(b.reading(1) * 60, 1)} V2={fmtDM(b.reading(2) * 60, 1)} eye=
        {b.crosswireBlur().toFixed(2)} tel={b.distantBlur().toFixed(2)} slit=
        {b.slitBlur().toFixed(2)} lvl={String(b.levelled())} seed={run.seed}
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
            level(b);
            touch();
          }}
        >
          level
        </button>
        {(['direct', 'reflectAB', 'reflectAC', 'refracted'] as const).map((k) => (
          <button
            key={k}
            onClick={() => {
              pointAt(b, k);
              touch();
            }}
          >
            → {k}
          </button>
        ))}
      </div>
    </>
  );
}
