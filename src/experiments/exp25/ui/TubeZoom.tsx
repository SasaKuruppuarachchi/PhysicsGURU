/**
 * A zoomed look along a vertical scale (the metre rule beside the manometer, or the barometer's
 * scale): mm ticks, digits every 10 mm, a glass tube with its mercury column and convex meniscus,
 * and optionally the pointer P's tip. Digits only; the words around it are HTML. Mercury out of
 * the window is shown by an arrow at the edge (shape, not colour).
 */
const W = 132;
const H = 220;
const TUBE_X = 78;
const TUBE_W = 18;

export interface TubeZoomProps {
  /** the scale value at the window's middle, mm */
  centre: number;
  /** mm shown above and below the middle */
  half: number;
  /** the mercury's top, mm on the scale */
  mercury: number;
  /** the pointer's tip, mm (drawn hanging down inside the tube) */
  pointer?: number;
  label: string;
  testId: string;
}

export function TubeZoom({ centre, half, mercury, pointer, label, testId }: TubeZoomProps) {
  const py = (mm: number) => H / 2 - ((mm - centre) / (2 * half)) * H;
  const ticks = [];
  for (let mm = Math.ceil(centre - half); mm <= Math.floor(centre + half); mm++) {
    const ten = mm % 10 === 0;
    const five = mm % 5 === 0;
    const y = py(mm);
    ticks.push(
      <line
        key={mm}
        x1={0}
        x2={ten ? 30 : five ? 22 : 14}
        y1={y}
        y2={y}
        stroke="#1e2a3a"
        strokeWidth={ten ? 2 : 1}
      />,
    );
    if (ten)
      ticks.push(
        <text key={'t' + mm} x={34} y={y + 5} className="scale-digit">
          {mm}
        </text>,
      );
  }
  const top = py(mercury);
  const above = top < 0;
  const below = top > H;
  const yTop = Math.max(-4, Math.min(H + 4, top));
  return (
    <svg
      className="tube-zoom"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      data-testid={testId}
      data-mercury={mercury.toFixed(2)}
    >
      <rect x="0" y="0" width={W} height={H} fill="#f6f1e2" stroke="#9aa6b2" />
      {ticks}
      <rect
        x={TUBE_X - TUBE_W / 2}
        y={0}
        width={TUBE_W}
        height={H}
        fill="#e9f6ff"
        stroke="#8aa3b8"
      />
      {!above && !below && (
        <path
          d={`M ${TUBE_X - TUBE_W / 2 + 2} ${H} L ${TUBE_X - TUBE_W / 2 + 2} ${yTop + 3} Q ${TUBE_X} ${yTop - 4} ${TUBE_X + TUBE_W / 2 - 2} ${yTop + 3} L ${TUBE_X + TUBE_W / 2 - 2} ${H} Z`}
          fill="#aeb5bd"
          stroke="#5d6670"
        />
      )}
      {above && (
        <rect x={TUBE_X - TUBE_W / 2 + 2} y={0} width={TUBE_W - 4} height={H} fill="#aeb5bd" />
      )}
      {above && <path d={`M ${TUBE_X} 4 l -9 14 l 18 0 z`} fill="#1e2a3a" />}
      {below && <path d={`M ${TUBE_X} ${H - 4} l -9 -14 l 18 0 z`} fill="#1e2a3a" />}
      {pointer !== undefined && py(pointer) > -2 && (
        <>
          <line
            x1={TUBE_X}
            x2={TUBE_X}
            y1={0}
            y2={py(pointer) - 8}
            stroke="#1e2a3a"
            strokeWidth={3}
          />
          <path
            d={`M ${TUBE_X - 4} ${py(pointer) - 9} L ${TUBE_X} ${py(pointer)} L ${TUBE_X + 4} ${py(pointer) - 9} Z`}
            fill="#1e2a3a"
          />
        </>
      )}
    </svg>
  );
}
