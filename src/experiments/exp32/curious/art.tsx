/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** A small cell standing up: dark below, copper colour above, the + cap on top. */
function Cell({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={w * 0.34} y={-h * 0.07} width={w * 0.32} height={h * 0.1} rx="2" fill="#aab4bd" />
      <rect width={w} height={h} rx={w * 0.14} fill="#2c3946" />
      <path
        d={`M0 ${h * 0.34}V${w * 0.14}Q0 0 ${w * 0.14} 0H${w * 0.86}Q${w} 0 ${w} ${w * 0.14}V${h * 0.34}Z`}
        fill="#d98b3a"
      />
      <rect x={w * 0.14} width={w * 0.16} height={h} fill="#fff" opacity=".22" />
    </g>
  );
}

/** Eight small cells in a row, and a car that does not move. */
export function AaCells() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu32-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb45e" />
          <stop offset="1" stopColor="#ffe9bd" />
        </linearGradient>
        <linearGradient id="cu32-car" x2="0" y2="1">
          <stop offset="0" stopColor="#e65043" />
          <stop offset="1" stopColor="#b32a2a" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu32-sky)" />
      <path d="M0 116Q70 78 140 106T280 98 400 112V160H0Z" fill="#7fae7a" />
      <rect y="140" width="400" height="80" fill="#5b6672" />
      <rect y="140" width="400" height="5" fill="#d9dfe4" />
      {/* the car, its bonnet up */}
      <g transform="translate(106 40)">
        <path d="M58 60L18 18L10 26L46 64Z" fill="#8e2020" />
        <path
          d="M8 92Q4 64 20 62L62 58Q80 26 104 24H142Q164 26 176 58Q194 62 194 78V92Z"
          fill="url(#cu32-car)"
        />
        <path d="M76 56Q88 36 106 35H118V56ZM126 35H140Q154 36 164 56H126Z" fill="#cdeaf4" />
        <rect x="6" y="72" width="12" height="9" rx="4" fill="#ffe9a8" />
        <path d="M130 64H142" stroke="#7d1c1c" strokeWidth="4" strokeLinecap="round" />
        {[46, 154].map((x) => (
          <g key={x}>
            <circle cx={x} cy="94" r="18" fill="#232c35" />
            <circle cx={x} cy="94" r="8" fill="#c5ced6" />
          </g>
        ))}
      </g>
      {/* the leads from the row into the engine */}
      <path d="M84 176C60 130 92 112 122 104" fill="none" stroke="#c22f2f" strokeWidth="4" />
      <path
        d="M346 178C388 206 60 220 52 190S70 120 112 112"
        fill="none"
        stroke="#1d2730"
        strokeWidth="4"
      />
      {/* eight cells lying end to end */}
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`translate(${116 + i * 28.6} 168) rotate(90)`}>
          <Cell x={0} y={0} w={17} h={26} />
        </g>
      ))}
    </svg>
  );
}

/** A wall clock with one old cell. */
export function Clock() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#d9eee9" />
      <circle cx="82" cy="60" r="44" fill="#1f6f78" />
      <circle cx="82" cy="60" r="37" fill="#fffdf5" />
      <g stroke="#1d2730" strokeWidth="4" strokeLinecap="round">
        <path d="M82 28v5M82 87v5M50 60h5M109 60h5" />
        <path d="M82 60L66 48" strokeWidth="5" />
        <path d="M82 60L98 38" />
      </g>
      <g transform="translate(48 10)">
        <path className="cu-spin" d="M34 50V22" stroke="#d2491e" strokeWidth="2.5" />
      </g>
      <circle cx="82" cy="60" r="4" fill="#d2491e" />
      <Cell x={146} y={38} w={24} h={52} />
    </svg>
  );
}

/** A cell joined end to end by a piece of metal: red hot. */
export function HotCell() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#3a2230" />
      <circle cx="96" cy="66" r="52" fill="#d2491e" opacity=".28" className="cu-glow" />
      <path
        d="M98 26H142Q152 26 152 38V92Q152 102 142 102H98"
        fill="none"
        stroke="#cfd6dc"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Cell x={78} y={34} w={34} h={66} />
      <rect x="78" y="34" width="34" height="66" rx="5" fill="#ff5a1f" opacity=".45" />
      <g className="cu-heat" fill="none" stroke="#ffb347" strokeWidth="4" strokeLinecap="round">
        <path d="M52 76c-8-9 8-16 0-25M34 82c-8-9 8-16 0-25" />
        <path d="M66 24c-6-7 6-12 0-18" />
      </g>
    </svg>
  );
}

/** A big cell beside a small one, with the charge on its way through each. */
export function Sizes() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f6e3b6" />
      <rect y="100" width="200" height="20" fill="#c98f4d" />
      <Cell x={44} y={22} w={52} h={78} />
      <Cell x={128} y={50} w={22} h={50} />
      <g stroke="#ffe27a" strokeWidth="4" className="cu-flow">
        <path d="M56 96V52M70 96V52M84 96V52M139 96V70" />
      </g>
    </svg>
  );
}
