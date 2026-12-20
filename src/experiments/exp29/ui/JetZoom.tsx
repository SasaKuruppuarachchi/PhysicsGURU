import { useRun } from '../run';
import { useExpT } from '../i18n';
import { STEAM_PARAMS } from '../../../sim/steamParams';

/** px per mm in the side view */
const K = 3;
const W = 112;
const H = 118;
/** the water surface's line in the view */
const SURFACE = 78;

/**
 * Side view of the jet's tip over the water (SVG over the scene, no text in WebGL): the gap in
 * mm, the drop growing on the tip, the band "just above the surface" marked on the glass.
 */
export function JetZoom() {
  const et = useExpT();
  useRun((s) => s.hudTick);
  const lab = useRun.getState().lab;
  const mm = lab.state.jet * 1000;
  const tip = Math.max(6, Math.min(H - 6, SURFACE - mm * K));
  const share = Math.min(1, lab.state.drop / STEAM_PARAMS.dropGrams);
  const r = share > 0.05 ? 2.3 * Math.cbrt(share) * K : 0;
  const band = STEAM_PARAMS.jetBand;
  return (
    <figure className="jet-zoom" data-testid="jet-zoom" data-mm={mm.toFixed(1)}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={et('jet.aria')}>
        <rect x={0} y={SURFACE} width={W} height={H - SURFACE} fill="#8fd0ee" />
        <line x1={0} x2={W} y1={SURFACE} y2={SURFACE} stroke="#2c7fb8" strokeWidth={2} />
        {/* the band "just above the surface" */}
        <rect
          x={W - 14}
          y={SURFACE - band[1] * 1000 * K}
          width={10}
          height={(band[1] - band[0]) * 1000 * K}
          fill="#1b9e77"
          opacity={0.5}
        />
        <rect x={W / 2 - 4} y={0} width={8} height={tip} fill="#dfeef6" stroke="#6c7884" />
        {r > 0 && <circle cx={W / 2} cy={tip + r * 0.8} r={r} fill="#5fb8e0" stroke="#2c7fb8" />}
      </svg>
      {/* the height and the band's meaning in HTML beside the drawing, never on the drop (round 11) */}
      <figcaption>
        {et('jet.caption')} ·{' '}
        <strong>{et('jet.mm', { mm: mm.toFixed(0).replace('-', '−') })}</strong>
        <span className="jet-band-note">▮ {et('jet.band')}</span>
      </figcaption>
    </figure>
  );
}
