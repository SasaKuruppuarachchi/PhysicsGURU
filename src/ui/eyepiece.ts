/**
 * What is seen through an eyepiece is drawn in HTML (SVG) and laid exactly on the eyepiece of the
 * 3D instrument: the scene moves and scales it every frame, so it grows out of the instrument as
 * the camera flies up to it and stays inside its rim.
 */
export const eyepiece: { el: HTMLElement | null } = { el: null };

/** Put the view (drawn with radius `drawnR` px) at a point of the canvas with radius `r` px. */
export function placeEyepiece(x: number, y: number, r: number, drawnR: number): void {
  const el = eyepiece.el;
  if (!el) return;
  el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(r / drawnR).toFixed(4)})`;
}
