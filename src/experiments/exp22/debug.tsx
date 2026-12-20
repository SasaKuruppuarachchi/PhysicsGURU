/* Developer-only panel (?debug=1). English only, not translated: never shown to students. */
import { useRun } from './run';
import { useGame } from './game';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/cameras';
import { touch } from './run';

/** Sheet 22 rows of the ?debug=1 panel (lazy chunk, loaded only with the flag). */
export default function Exp22Debug() {
  const run = useRun();
  const mistakes = useGame((s) => s.mistakes);
  const b = run.bench;
  const s = b.state;
  const img = b.image();
  return (
    <>
      <div>
        f={b.hidden.f.toFixed(2)} off={b.hidden.centreOffset.toFixed(2)} u={b.u().toFixed(2)} img=
        {img.at.toFixed(2)} v={img.v.toFixed(2)} m={img.m.toFixed(2)} match=
        {b.matchPoint()?.toFixed(2) ?? '—'} ideal={b.idealMatch()?.toFixed(2) ?? '—'} par=
        {b.parallax().toFixed(2)}mrad eye={s.eyeSide.toFixed(2)}/{s.eyeBack} seed={run.seed}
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
            const at = b.idealMatch();
            if (at === null) return;
            if (s.mirror === null) b.setSearch(at);
            else b.setPinB(at);
            touch();
          }}
        >
          pin → no parallax
        </button>
      </div>
    </>
  );
}
