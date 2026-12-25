/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** Two feet on a thin digital scale, cut open: metal bars with strips glued to them. */
export function Scale() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu33-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe3e6" />
          <stop offset="1" stopColor="#eef8f6" />
        </linearGradient>
        <linearGradient id="cu33-glass" x2="0" y2="1">
          <stop offset="0" stopColor="#5d7f95" />
          <stop offset="1" stopColor="#3b566b" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu33-wall)" />
      <rect y="178" width="400" height="42" fill="#d9b98c" />
      <path
        d="M0 178H400M60 178L36 220M150 178L138 220M250 178L262 220M340 178L364 220"
        stroke="#c19c69"
        strokeWidth="2"
      />
      {/* legs and feet */}
      <g fill="#a9693f">
        <path d="M150 0H186V92C186 104 184 116 180 122H124C118 122 118 112 126 108L146 98Z" />
        <path d="M214 0H250V98L274 108C282 112 282 122 276 122H220C216 116 214 104 214 92Z" />
      </g>
      <path d="M146 0H190V34H146ZM210 0H254V34H210Z" fill="#2f5d86" />
      {/* the glass top and its display */}
      <rect x="92" y="122" width="216" height="12" rx="5" fill="url(#cu33-glass)" />
      <rect x="176" y="124" width="48" height="8" rx="2" fill="#bff5c9" />
      <g fill="#22643a">
        <rect x="183" y="126" width="6" height="4" />
        <rect x="193" y="126" width="6" height="4" />
        <rect x="203" y="126" width="6" height="4" />
      </g>
      {/* cut open below: the bars bend a little, with a strip above and below */}
      <rect
        x="98"
        y="134"
        width="204"
        height="40"
        fill="#f7fbfb"
        stroke="#3b566b"
        strokeWidth="3"
      />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(400 0) scale(-1 1)' : undefined}>
          <rect x="108" y="146" width="12" height="28" fill="#6c7f8d" />
          <path d="M108 146C140 146 160 149 182 156V166C160 159 140 156 108 156Z" fill="#9fb2be" />
          <path
            d="M128 145.5Q146 146 164 150"
            fill="none"
            stroke="#e2562c"
            strokeWidth="5"
            className="cu-glow"
          />
          <path d="M128 158Q146 158.5 164 162.5" fill="none" stroke="#2386b8" strokeWidth="5" />
          <path d="M176 134V152" stroke="#6c7f8d" strokeWidth="6" />
        </g>
      ))}
      <rect x="92" y="172" width="216" height="8" rx="3" fill="#3b566b" />
    </svg>
  );
}

/** A leak in a cable under a road, found from one end. */
export function Cable() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#cfeaf5" />
      <rect y="42" width="200" height="78" fill="#a87447" />
      <rect y="34" width="200" height="12" fill="#5b636b" />
      <path d="M4 40H196" stroke="#fff" strokeWidth="2" strokeDasharray="12 9" />
      <g fill="#8a5a33">
        <circle cx="30" cy="62" r="4" />
        <circle cx="92" cy="104" r="5" />
        <circle cx="170" cy="60" r="4" />
        <circle cx="60" cy="108" r="3" />
      </g>
      {/* the two wires, joined at the far end */}
      <path
        d="M36 34V74Q36 78 40 78H176V92H40Q28 92 28 80V34"
        fill="none"
        stroke="#22303c"
        strokeWidth="7"
      />
      <path
        d="M36 34V74Q36 78 40 78H176V92H40Q28 92 28 80V34"
        fill="none"
        stroke="#f0a63a"
        strokeWidth="3"
        className="cu-flow"
      />
      {/* the leak into the soil */}
      <g className="cu-glow" stroke="#ffe15a" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M122 94l-6 9 7 1-5 10M132 95l6 8-6 3 6 9" />
      </g>
      <circle cx="126" cy="92" r="6" fill="#ffe15a" />
      {/* the bridge at the near end */}
      <rect x="16" y="14" width="34" height="22" rx="4" fill="#27414f" />
      <path d="M22 31a11 11 0 0 1 22 0Z" fill="#fff" />
      <path d="M33 31V22" stroke="#d2491e" strokeWidth="2" />
    </svg>
  );
}

/** A lorry bends a bridge a little; strips under its beam feel it. */
export function Lorry() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#d6eef7" />
      <path d="M0 92Q50 84 100 92T200 92V120H0Z" fill="#2f93b4" />
      <path d="M0 58V120H24L30 58ZM200 58V120H176L170 58Z" fill="#8d9a86" />
      <path d="M0 58Q100 68 200 58V70Q100 82 0 70Z" fill="#6d7882" />
      <path d="M0 58Q100 68 200 58" fill="none" stroke="#3a444c" strokeWidth="4" />
      {[60, 92, 124].map((x) => (
        <rect
          key={x}
          x={x}
          y="74"
          width="18"
          height="6"
          rx="2"
          fill="#e2562c"
          className="cu-glow"
        />
      ))}
      <path
        d="M69 80Q74 96 100 100M101 80V100M133 80Q128 96 100 100"
        fill="none"
        stroke="#33414f"
        strokeWidth="2"
      />
      <rect x="91" y="97" width="19" height="13" rx="2" fill="#33414f" />
      <path d="M94 104h3l2-4 3 7 2-3h3" fill="none" stroke="#8df0a2" strokeWidth="1.5" />
      {/* the lorry */}
      <rect x="62" y="28" width="52" height="28" rx="2" fill="#f2b632" />
      <path d="M116 36H130L138 46V56H116Z" fill="#c4481c" />
      <path d="M121 40H129L133 46H121Z" fill="#d6eef7" />
      <g fill="#22303c">
        <circle cx="74" cy="58" r="6" />
        <circle cx="90" cy="59" r="6" />
        <circle cx="127" cy="58" r="6" />
      </g>
    </svg>
  );
}

/** The pressure in an artery, heartbeat by heartbeat. */
export function Pulse() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e9f3f1" />
      <rect x="78" y="12" width="106" height="66" rx="7" fill="#33414f" />
      <rect x="85" y="19" width="92" height="52" rx="3" fill="#0f2027" />
      <path
        d="M87 58C92 58 94 28 98 28C103 28 103 44 107 46C110 48 112 58 117 58C122 58 124 28 128 28C133 28 133 44 137 46C140 48 142 58 147 58C152 58 154 28 158 28C163 28 163 44 167 46L175 56"
        fill="none"
        stroke="#ff6d5a"
        strokeWidth="3"
      />
      <path d="M131 78V96M112 97H150" stroke="#33414f" strokeWidth="6" strokeLinecap="round" />
      {/* the arm, the tube and the sensor with its four resistors */}
      <path d="M0 98C24 90 46 92 66 98L64 112C44 110 22 112 0 118Z" fill="#a9693f" />
      <path d="M38 99C46 84 30 74 40 62" fill="none" stroke="#8fd0e6" strokeWidth="4" />
      <circle cx="42" cy="44" r="22" fill="#fff" stroke="#33414f" strokeWidth="3" />
      <path
        d="M42 29L57 44L42 59L27 44Z"
        fill="none"
        stroke="#e2562c"
        strokeWidth="4"
        className="cu-glow"
      />
      <path d="M64 44H78" stroke="#33414f" strokeWidth="3" />
    </svg>
  );
}
