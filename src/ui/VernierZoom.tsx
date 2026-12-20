import { useLayoutEffect, useRef } from 'react';

/** px per mm of the magnified strip: one vernier step (0.05 mm) is 3 px */
const K = 60;
/** 20 vernier divisions over 39 mm: 1.95 mm each, least count 0.05 mm */
const DIV = 1.95;
const N = 20;
const H = 104;
/** the main scale's digits sit above y = MAIN, its ticks hang down to the vernier at y = VER */
const MAIN = 30;
const VER = 54;

/**
 * Vernier callipers' scales, magnified, in a strip the student scrolls along (digits only, no
 * words): the main scale in mm with cm digits above, the vernier's 20 divisions below, labelled
 * 0 … 10. Read the main scale just left of the vernier's zero, then find the vernier line that
 * meets a main-scale line: 0.05 mm per vernier division. It opens with the vernier's zero in view.
 */
export function VernierZoom({ valueMm, label }: { valueMm: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const from = Math.floor(valueMm) - 4;
  const to = Math.ceil(valueMm + N * DIV) + 4;
  const W = (to - from) * K;
  const x = (mm: number) => (mm - from) * K;
  // open with the vernier's zero near the left edge (again when the length changes)
  useLayoutEffect(() => {
    if (box.current) box.current.scrollLeft = (valueMm - (Math.floor(valueMm) - 4)) * K - 70;
  }, [valueMm]);
  const main = [];
  for (let mm = from; mm <= to; mm++) {
    const cm = mm % 10 === 0;
    const five = mm % 5 === 0;
    main.push(
      <line
        key={'m' + mm}
        x1={x(mm)}
        x2={x(mm)}
        y1={VER - 2 - (cm ? 22 : five ? 16 : 11)}
        y2={VER - 2}
        stroke="#1e2a3a"
        strokeWidth={cm ? 2 : 1.3}
      />,
    );
    if (cm)
      main.push(
        <text
          key={'c' + mm}
          x={x(mm)}
          y={MAIN - 4}
          textAnchor="middle"
          fontSize={16}
          fill="#1e2a3a"
        >
          {mm / 10}
        </text>,
      );
  }
  const ver = [];
  for (let j = 0; j <= N; j++) {
    const at = x(valueMm + j * DIV);
    const long = j % 2 === 0;
    ver.push(
      <line
        key={'v' + j}
        x1={at}
        x2={at}
        y1={VER}
        y2={VER + (long ? 20 : 13)}
        stroke={j === 0 ? '#c0392b' : '#1e2a3a'}
        strokeWidth={j === 0 ? 2 : 1.3}
      />,
    );
    if (long)
      ver.push(
        <text key={'l' + j} x={at} y={VER + 36} textAnchor="middle" fontSize={15} fill="#1e2a3a">
          {j / 2}
        </text>,
      );
  }
  return (
    <div
      className="vernier-zoom"
      ref={box}
      data-testid="vernier-zoom"
      role="img"
      aria-label={label}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x={0} y={0} width={W} height={VER - 2} fill="#eef2f5" />
        <rect
          x={x(valueMm) - 30}
          y={VER - 2}
          width={N * DIV * K + 60}
          height={H - VER + 2}
          fill="#dfe6ec"
        />
        {main}
        {ver}
      </svg>
    </div>
  );
}
