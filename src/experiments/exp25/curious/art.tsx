/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** A closed bottle in the fridge, pushed in by the air around it; a dashed line shows how it was. */
export function Fridge() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu25-in" x2="0" y2="1">
          <stop offset="0" stopColor="#f3fbff" />
          <stop offset="1" stopColor="#b9dff0" />
        </linearGradient>
        <linearGradient id="cu25-pet" x2="1" y2="0">
          <stop offset="0" stopColor="#8fcbe6" />
          <stop offset=".45" stopColor="#e3f6fd" />
          <stop offset="1" stopColor="#6fb4d6" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="#5d7185" />
      <rect x="44" y="-20" width="312" height="260" rx="18" fill="#dfe8ee" />
      <rect x="58" y="-10" width="284" height="240" rx="10" fill="url(#cu25-in)" />
      <circle cx="200" cy="8" r="26" fill="#fff" opacity=".9" />
      <rect x="58" y="188" width="284" height="8" fill="#8fb4c6" />
      <rect x="58" y="196" width="284" height="40" fill="#cfe6f0" />
      <g>
        <path d="M92 188v-46q0-6 6-6h28q6 0 6 6v46Z" fill="#fff" />
        <path d="M92 160h40v18H92Z" fill="#e2562c" />
        <path d="M98 136l6-14h16l6 14Z" fill="#dfe8ee" />
      </g>
      <g>
        <circle cx="292" cy="170" r="18" fill="#e2562c" />
        <path
          d="M292 154q-2-8 6-11"
          stroke="#2f8f4e"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <circle cx="264" cy="175" r="13" fill="#f0a53a" />
      </g>
      <path
        d="M176 186V104q0-22 14-32V60h20v12q14 10 14 32v82Z"
        fill="none"
        stroke="#3b5a70"
        strokeWidth="2.5"
        strokeDasharray="6 5"
      />
      <rect x="189" y="46" width="22" height="13" rx="3" fill="#1f6fa8" />
      <path
        d="M191 59h18v12q12 8 13 26l-11 20 9 16-13 15 12 20-1 18H180l-2-15 13-21-14-17 10-18-10-20q1-16 14-24Z"
        fill="url(#cu25-pet)"
        stroke="#3f87ac"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M187 97l12 16-9 20 12 13-12 20M212 118l-12 15 9 12"
        fill="none"
        stroke="#3f87ac"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <g
        className="cu-glow"
        stroke="#e2562c"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M142 118h22M157 110l8 8-8 8" />
        <path d="M258 118h-22M243 110l-8 8 8 8" />
      </g>
    </svg>
  );
}

/** A tyre on a road in the hot sun. */
export function Tyre() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#ffe3a8" />
      <rect y="92" width="200" height="28" fill="#59626e" />
      <path d="M8 106h28M60 106h28M112 106h28M164 106h28" stroke="#ffe08a" strokeWidth="4" />
      <circle cx="168" cy="26" r="15" fill="#ffc22e" />
      <g className="cu-sun" stroke="#ffc22e" strokeWidth="4" strokeLinecap="round">
        <path d="M168 2v4M168 46v4M144 26h4M188 26h4M151 9l3 3M182 40l3 3M185 9l-3 3M154 40l-3 3" />
      </g>
      <circle cx="94" cy="56" r="42" fill="#2b333d" />
      <circle cx="94" cy="56" r="25" fill="#c9d3db" />
      <circle cx="94" cy="56" r="7" fill="#59626e" />
      <g stroke="#8794a1" strokeWidth="5">
        <path d="M94 50V33M100 58l15 6M88 58l-15 6M98 62l9 14M90 62l-9 14" />
      </g>
      <g fill="#ffb347" className="cu-glow">
        <circle cx="94" cy="22" r="3" />
        <circle cx="126" cy="44" r="3" />
        <circle cx="62" cy="44" r="3" />
        <circle cx="118" cy="80" r="3" />
        <circle cx="70" cy="80" r="3" />
      </g>
      <g className="cu-heat" fill="none" stroke="#d2491e" strokeWidth="3" strokeLinecap="round">
        <path d="M24 88c-6-7 6-12 0-19M40 88c-6-7 6-12 0-19M152 88c-6-7 6-12 0-19" />
      </g>
    </svg>
  );
}

/** Somebody pulls at a fridge door that does not want to open. */
export function Door() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#fbe9d2" />
      <rect y="106" width="200" height="14" fill="#c99b6a" />
      <rect
        x="76"
        y="6"
        width="62"
        height="102"
        rx="6"
        fill="#d7e2ea"
        stroke="#7f95a6"
        strokeWidth="2.5"
      />
      <path d="M76 42h62" stroke="#7f95a6" strokeWidth="2.5" />
      <path d="M84 18v16M84 52v24" stroke="#5d7185" strokeWidth="5" strokeLinecap="round" />
      <g
        className="cu-glow"
        stroke="#1f6fa8"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M174 74h-24M158 66l-8 8 8 8" />
        <path d="M174 26h-24M158 18l-8 8 8 8" />
      </g>
      <path
        d="M84 64L50 62L34 78"
        fill="none"
        stroke="#a5653b"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M22 108L30 74q4-10 14-6l4 6-4 34Z" fill="#2f8f4e" />
      <circle cx="32" cy="50" r="13" fill="#a5653b" />
      <path d="M19 50q0-15 14-15 12 0 12 11-14-4-20 8Z" fill="#33241a" />
    </svg>
  );
}

/** A spray can standing in strong sun. */
export function Spray() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#ffd9b0" />
      <rect y="98" width="200" height="22" fill="#b9793f" />
      <circle cx="30" cy="24" r="17" fill="#ffc22e" />
      <g className="cu-sun" stroke="#ffc22e" strokeWidth="5" strokeLinecap="round">
        <path d="M54 34l14 7M48 48l12 12M30 50v14" />
      </g>
      <rect x="80" y="34" width="44" height="68" rx="6" fill="#d2491e" />
      <path d="M82 36q4-14 20-14t20 14Z" fill="#c9d3db" />
      <rect x="94" y="10" width="16" height="13" rx="3" fill="#f4f7f9" />
      <rect x="86" y="46" width="32" height="50" rx="4" fill="#fff3e0" />
      <path d="M86 78q8-5 16 0t16 0v14q0 4-4 4H90q-4 0-4-4Z" fill="#3aa5cf" />
      <g fill="#e2562c" className="cu-glow">
        <circle cx="94" cy="54" r="2.6" />
        <circle cx="108" cy="58" r="2.6" />
        <circle cx="98" cy="68" r="2.6" />
        <circle cx="112" cy="70" r="2.6" />
      </g>
      <g
        className="cu-glow"
        stroke="#d2491e"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M132 52h16M142 46l6 6-6 6M132 78h16M142 72l6 6-6 6M72 52H60M66 46l-6 6 6 6M72 78H60M66 72l-6 6 6 6" />
      </g>
    </svg>
  );
}
