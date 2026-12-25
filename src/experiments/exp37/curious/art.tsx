/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** Two hands hold a phone that has just gone dark, one fifth of its battery left. */
export function Phone() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu37-room" x2="1" y2="1">
          <stop offset="0" stopColor="#4a3f86" />
          <stop offset="1" stopColor="#1e2350" />
        </linearGradient>
        <linearGradient id="cu37-glass" x2="1" y2="1">
          <stop offset="0" stopColor="#2a3038" />
          <stop offset=".5" stopColor="#0c0f13" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu37-room)" />
      <g fill="#8b7fd6" opacity=".35">
        <circle cx="60" cy="40" r="5" />
        <circle cx="342" cy="48" r="7" />
        <circle cx="318" cy="24" r="4" />
        <circle cx="92" cy="22" r="4" />
      </g>
      {/* the hands behind */}
      <g fill="#b97b50">
        <path d="M30 220Q34 150 74 126Q92 118 102 130V220Z" />
        <path d="M370 220Q366 150 326 126Q308 118 298 130V220Z" />
      </g>
      <rect x="78" y="50" width="244" height="126" rx="18" fill="#c6ccd6" />
      <rect x="82" y="54" width="236" height="118" rx="15" fill="#1a1f26" />
      <rect x="92" y="62" width="216" height="102" rx="8" fill="url(#cu37-glass)" />
      <path d="M112 62H172L124 164H92V104Z" fill="#fff" opacity=".07" />
      {/* the battery sign, the last thing on the screen */}
      <g className="cu-glow">
        <rect
          x="150"
          y="90"
          width="92"
          height="46"
          rx="8"
          fill="none"
          stroke="#e9edf2"
          strokeWidth="5"
        />
        <rect x="246" y="103" width="8" height="20" rx="3" fill="#e9edf2" />
        <rect x="157" y="97" width="16" height="32" rx="3" fill="#ff5a3c" />
      </g>
      {/* the thumbs */}
      <g fill="#cf9063" stroke="#a96c42" strokeWidth="2">
        <path d="M54 176Q60 132 96 118Q116 114 114 130Q104 142 96 176Z" />
        <path d="M346 176Q340 132 304 118Q284 114 286 130Q296 142 304 176Z" />
      </g>
    </svg>
  );
}

/** A car at night: one lamp bright, one dim, a spark at the engine. */
export function CarLamps() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#17233c" />
      <circle cx="170" cy="22" r="10" fill="#f2ecd0" />
      <rect y="98" width="200" height="22" fill="#2f3a4a" />
      <path d="M66 74L4 60V112L66 90Z" fill="#ffe27a" className="cu-glow" opacity=".5" />
      <path
        d="M60 94V74Q62 66 76 64L92 42Q96 38 104 38H132Q140 38 146 44L160 64Q172 66 172 76V94Z"
        fill="#d8583f"
      />
      <path d="M86 62L98 46H112V62ZM118 46H132L146 62H118Z" fill="#a9d3e4" />
      <rect x="60" y="74" width="10" height="12" rx="4" fill="#ffd23f" />
      <path d="M86 66L78 78H86L80 90L96 74H88L94 66Z" fill="#fff3b8" />
      {[84, 148].map((x) => (
        <g key={x}>
          <circle cx={x} cy="96" r="13" fill="#0d141c" />
          <circle cx={x} cy="96" r="6" fill="#aab4bd" />
        </g>
      ))}
    </svg>
  );
}

/** A weak torch on a snowy mountain. */
export function ColdTorch() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#2d4a73" />
      <path d="M-10 120L52 34L84 78L120 24L210 120Z" fill="#6f8fb4" />
      <path d="M52 34L38 54L50 50L58 58L66 53ZM120 24L104 48L116 44L126 54L142 48Z" fill="#fff" />
      <path d="M0 102Q50 92 100 102T200 98V120H0Z" fill="#eef6fc" />
      <path d="M118 70L176 48V104L118 88Z" fill="#ffe27a" opacity=".22" />
      <g>
        <rect x="42" y="70" width="58" height="18" rx="4" fill="#26323d" />
        <path d="M98 70L118 62V96L98 88Z" fill="#53627a" />
        <rect x="60" y="65" width="14" height="6" rx="2" fill="#d2491e" />
      </g>
      <g fill="#fff" className="cu-waves">
        {[
          [20, 22],
          [46, 14],
          [84, 26],
          [146, 16],
          [176, 34],
          [24, 58],
          [160, 78],
          [92, 46],
        ].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="2.6" />
        ))}
      </g>
    </svg>
  );
}

/** A fridge beside the kitchen lamp, on the same two long wires. */
export function Kitchen() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f7e2bd" />
      <rect y="102" width="200" height="18" fill="#b9774a" />
      <g fill="none" stroke="#1d2730" strokeWidth="3">
        <path d="M0 14H132V34M0 22H74V46" />
      </g>
      <path d="M0 14H132" stroke="#d2491e" strokeWidth="3" className="cu-flow" />
      <rect
        x="50"
        y="42"
        width="48"
        height="62"
        rx="5"
        fill="#e6edf1"
        stroke="#8b99a5"
        strokeWidth="3"
      />
      <path d="M50 62H98M90 50v7M90 68v12" stroke="#8b99a5" strokeWidth="3" />
      <path
        d="M100 90h9M104 82h9M104 98h9"
        stroke="#53627a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M132 62L92 104H172Z" fill="#ffd23f" opacity=".25" className="cu-glow" />
      <path d="M116 50Q118 34 132 34T148 50Z" fill="#1f6f78" />
      <circle cx="132" cy="54" r="8" fill="#ffe9a8" className="cu-glow" />
    </svg>
  );
}
