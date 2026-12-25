import type { CameraPresetId } from '../scene/cameras';

/** A row of pins is seen from the front on a wide screen, and along the row on an upright phone. */
export function viewOf(part: 'row' | 'near' | 'card'): CameraPresetId {
  const tall = window.innerWidth <= window.innerHeight * 1.15;
  if (part === 'card') return tall ? 'whatIfCardTall' : 'whatIfCard';
  if (part === 'near') return tall ? 'whatIfNearTall' : 'whatIfNear';
  return tall ? 'whatIfTall' : 'whatIf';
}
