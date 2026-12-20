import { useLayoutEffect, useRef } from 'react';

/** px per degree of the magnified strip: one vernier step (1′) is 3 px */
const K_READ = 180;
/** the whole vernier at once, to count its divisions: 14.5° and a degree each side in about 380 px */
const K_COUNT = 21;
/** 30 vernier divisions over 29 half-degrees: least count 1′ */
const N = 30;
const DIV = (29 * 0.5) / 30;
const H = 108;
/** the main scale's digits sit above y = MAIN, its marks hang down to the vernier at y = VER */
const MAIN = 30;
const VER = 56;

/**
 * A spectrometer vernier, magnified and straightened, in a strip the student scrolls along
 * (digits only, no words): the main circular scale in half degrees with the degrees above, the
 * vernier's 30 divisions below, labelled 0 … 30. Read the main scale just left of the vernier's
 * zero, then find the vernier line that meets a main-scale line: 1′ per division. It opens with
 * the vernier's zero in view. Past 360° the main scale's numbers start again from 0. `whole`:
 * less magnified, the whole vernier in view (to count its divisions), degrees every 2°.
 */
export function AngleVernierZoom({
  readingDeg,
  label,
  whole = false,
}: {
  readingDeg: number;
  label: string;
  whole?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const K = whole ? K_COUNT : K_READ;
  const pad = whole ? 1 : 2;
  const from = Math.floor(readingDeg) - pad;
  const to = Math.ceil(readingDeg + N * DIV) + pad;
  const W = (to - from) * K;
  const x = (deg: number) => (deg - from) * K;
  useLayoutEffect(() => {
    if (box.current)
      box.current.scrollLeft = whole ? 0 : (readingDeg - (Math.floor(readingDeg) - pad)) * K - 70;
  }, [readingDeg, whole, K, pad]);
  const main = [];
  for (let k = from * 2; k <= to * 2; k++) {
    const deg = k / 2;
    const isDeg = k % 2 === 0;
    const ten = isDeg && deg % 10 === 0;
    main.push(
      <line
        key={'m' + k}
        x1={x(deg)}
        x2={x(deg)}
        y1={VER - 2 - (ten ? 22 : isDeg ? 16 : 10)}
        y2={VER - 2}
        stroke="#1e2a3a"
        strokeWidth={ten ? 2.2 : isDeg ? 1.6 : 1.2}
      />,
    );
    if (isDeg && (!whole || k % 4 === 0))
      main.push(
        <text
          key={'d' + k}
          x={x(deg)}
          y={MAIN - 6}
          textAnchor="middle"
          fontSize={ten ? 17 : 14}
          fontWeight={ten ? 700 : 400}
          fill="#1e2a3a"
        >
          {((deg % 360) + 360) % 360}
        </text>,
      );
  }
  const ver = [];
  for (let j = 0; j <= N; j++) {
    const at = x(readingDeg + j * DIV);
    const long = j % 5 === 0;
    const named = whole ? j % 10 === 0 : long;
    ver.push(
      <line
        key={'v' + j}
        x1={at}
        x2={at}
        y1={VER}
        y2={VER + (long ? 20 : 12)}
        stroke={j === 0 ? '#c0392b' : '#1e2a3a'}
        strokeWidth={j === 0 ? 2 : whole ? 1 : 1.2}
      />,
    );
    if (named)
      ver.push(
        <text key={'l' + j} x={at} y={VER + 38} textAnchor="middle" fontSize={15} fill="#1e2a3a">
          {j}
        </text>,
      );
  }
  return (
    <div
      className="vernier-zoom"
      ref={box}
      data-testid="angle-vernier"
      role="img"
      aria-label={label}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <rect x={0} y={0} width={W} height={VER - 2} fill="#efe8d6" />
        <rect
          x={x(readingDeg) - (whole ? 8 : 24)}
          y={VER - 2}
          width={N * DIV * K + (whole ? 16 : 48)}
          height={H - VER + 2}
          fill="#dfe6ec"
        />
        {main}
        {ver}
      </svg>
    </div>
  );
}
