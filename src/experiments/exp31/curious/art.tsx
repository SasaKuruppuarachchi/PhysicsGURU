/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** One hot curry, two spoons: the steel one is hot to its end, the coconut-shell one is not. */
export function TwoSpoons() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu31-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#1f4e57" />
          <stop offset="1" stopColor="#3d7a74" />
        </linearGradient>
        <linearGradient id="cu31-steel" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff4a1c" />
          <stop offset=".6" stopColor="#ff9a5a" />
          <stop offset="1" stopColor="#f3c3a4" />
        </linearGradient>
        <linearGradient id="cu31-wood" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#e8521f" />
          <stop offset=".22" stopColor="#a8683a" />
          <stop offset="1" stopColor="#b98350" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu31-wall)" />
      <g
        className="cu-heat"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".6"
      >
        <path d="M186 104c-10-11 10-20 0-32M214 104c-10-11 10-20 0-32" />
      </g>
      {/* the spoons stand in the curry and lean out of it */}
      <g transform="rotate(-38 160 130)">
        <rect x="154" y="34" width="11" height="110" rx="5.5" fill="url(#cu31-steel)" />
        <ellipse cx="159.5" cy="40" rx="9" ry="13" fill="#f6cdb2" />
      </g>
      <g transform="rotate(30 240 130)">
        <rect x="233" y="22" width="13" height="122" rx="6" fill="url(#cu31-wood)" />
        <path d="M218 112Q239 92 260 112L254 146H224Z" fill="#4a2e1d" />
      </g>
      {/* the clay pot */}
      <ellipse cx="200" cy="132" rx="92" ry="20" fill="#7e3b20" />
      <ellipse cx="200" cy="133" rx="80" ry="14" fill="#f0a11e" />
      <g fill="#c8641a">
        <circle cx="170" cy="134" r="6" />
        <circle cx="206" cy="139" r="7" />
        <circle cx="240" cy="132" r="5" />
      </g>
      <path
        d="M108 134Q104 208 160 208H240Q296 208 292 134Q276 152 200 152T108 134Z"
        fill="#a5502c"
      />
      <path d="M116 158Q200 178 284 158" fill="none" stroke="#7e3b20" strokeWidth="4" />
      <g className="cu-glow" fill="#ffb02e">
        <path d="M152 220q-10-8 3-18q12 8 6 18ZM194 220q-10-8 3-18q12 8 6 18ZM236 220q-10-8 3-18q12 8 6 18Z" />
      </g>
      {/* heat runs up the steel */}
      <g transform="rotate(-38 160 130)">
        <path
          d="M141 100V54M141 54l-7 11M141 54l7 11"
          fill="none"
          stroke="#ffd23f"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

const Foot = ({ x, tint }: { x: number; tint: string }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-14 8H12V52Q12 60 26 63Q42 66 42 75Q42 80 34 80H-14Z" fill="#c98f62" />
    <path d="M-14 72H40Q42 80 34 80H-14Z" fill={tint} />
  </g>
);

/** A foot on tile and a foot on a mat: the same floor, the same temperature. */
export function TileAndMat() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f1ece0" />
      <rect y="80" width="100" height="40" fill="#b9d6de" />
      <path
        d="M0 100H100M25 80V100M75 80V100M50 100V120M0 120H100"
        stroke="#7ea6b2"
        strokeWidth="2.5"
        fill="none"
      />
      <rect x="100" y="80" width="100" height="40" fill="#d9a648" />
      <path
        d="M100 88H200M100 96H200M100 104H200M100 112H200"
        stroke="#a87423"
        strokeWidth="2.5"
        strokeDasharray="9 4"
      />
      <Foot x={38} tint="#5aa9d0" />
      <Foot x={138} tint="#c98f62" />
      <g fill="none" stroke="#e2562c" strokeWidth="5" strokeLinecap="round">
        <path d="M32 86v22M32 108l-6-8M32 108l6-8M56 86v22M56 108l-6-8M56 108l6-8" />
        <path d="M146 86v7" />
      </g>
    </svg>
  );
}

/** A small bird, as round as a ball: air between its feathers. */
export function RoundBird() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#cfe3ea" />
      <path d="M20 102H180" stroke="#7a5230" strokeWidth="7" strokeLinecap="round" />
      <circle cx="100" cy="62" r="42" fill="#fff" opacity=".7" />
      <g stroke="#d9a15f" strokeWidth="5" strokeLinecap="round">
        {Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * 2 * Math.PI;
          const at = (r: number) =>
            `${(100 + r * Math.cos(a)).toFixed(1)} ${(62 + r * Math.sin(a)).toFixed(1)}`;
          return <path key={i} d={`M${at(27)}L${at(39)}`} />;
        })}
      </g>
      <circle cx="100" cy="62" r="29" fill="#a9682f" />
      <ellipse cx="100" cy="74" rx="19" ry="15" fill="#f4e3c4" />
      <circle cx="90" cy="52" r="3.5" fill="#1e2a33" />
      <circle cx="110" cy="52" r="3.5" fill="#1e2a33" />
      <path d="M95 58h10l-5 8Z" fill="#f0a11e" />
      <path d="M92 98v6M108 98v6" stroke="#f0a11e" strokeWidth="4" />
    </svg>
  );
}

/** A stone under a warm tip: a diamond takes the heat away at once. */
export function DiamondTest() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#2a2f4a" />
      <g stroke="#e8f6ff" strokeWidth="2" strokeLinejoin="round">
        <path d="M62 58L80 40H120L138 58L100 106Z" fill="#8fd6f2" />
        <path d="M62 58H138M80 40L86 58L100 106L114 58L120 40M86 58L100 40L114 58" fill="none" />
      </g>
      <path d="M130 4L104 36" stroke="#c9d3da" strokeWidth="11" strokeLinecap="round" />
      <path d="M110 28L103 37" stroke="#ff5a2a" strokeWidth="6" strokeLinecap="round" />
      <g fill="none" stroke="#ffb02e" strokeWidth="4" strokeLinecap="round" className="cu-glow">
        <path d="M96 48L82 62M100 50V76M104 48L118 62" />
      </g>
      <g fill="#fff">
        <circle cx="40" cy="30" r="2" />
        <circle cx="164" cy="44" r="2" />
        <circle cx="32" cy="84" r="2" />
        <circle cx="170" cy="92" r="2" />
      </g>
    </svg>
  );
}
