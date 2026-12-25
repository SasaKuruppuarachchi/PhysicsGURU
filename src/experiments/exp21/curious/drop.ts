/**
 * A ray in a round raindrop (radius 1, the middle at the origin): in at height `b`, one reflection at
 * the back, out again. The sun is on the left, so the way back to it is −x. Pure functions.
 */
export const N_DROP = 1.333;
export interface P {
  x: number;
  y: number;
}
export interface DropRay {
  /** where it goes in, is reflected and comes out */
  at: [P, P, P];
  /** the direction it leaves in, radians */
  out: number;
  /** between that direction and the way back to the sun, degrees */
  angle: number;
}

export function dropRay(b: number, n = N_DROP): DropRay {
  const i = Math.asin(b);
  const r = Math.asin(b / n);
  // each stretch inside the drop spans the same angle at the middle
  const step = Math.PI - 2 * r;
  const p = (a: number): P => ({ x: Math.cos(a), y: Math.sin(a) });
  const first = Math.PI - i;
  const turned = Math.PI + 2 * i - 4 * r;
  return {
    at: [p(first), p(first - step), p(first - 2 * step)],
    // the light first went along +x and has turned clockwise
    out: -turned,
    angle: ((Math.PI - turned) * 180) / Math.PI,
  };
}

/** The largest of these angles, and the height that gives it. */
export function bowOf(n = N_DROP): { b: number; angle: number } {
  const b = Math.sqrt((4 - n * n) / 3);
  return { b, angle: dropRay(b, n).angle };
}
