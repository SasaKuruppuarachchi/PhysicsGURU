/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** An old bulb in a dark room, at the moment its filament breaks. */
export function Bulb() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu34-room" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2440" />
          <stop offset="1" stopColor="#34406a" />
        </linearGradient>
        <radialGradient id="cu34-flash">
          <stop offset="0" stopColor="#fff6cf" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ffcf5c" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffcf5c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu34-room)" />
      {/* a window with the moon */}
      <rect
        x="34"
        y="42"
        width="78"
        height="92"
        rx="3"
        fill="#0f1730"
        stroke="#6b5136"
        strokeWidth="6"
      />
      <path d="M73 42V134M34 88H112" stroke="#6b5136" strokeWidth="4" />
      <path d="M92 56a13 13 0 1 0 8 23 15 15 0 0 1-8-23Z" fill="#f3efd2" />
      <circle cx="200" cy="116" r="120" fill="url(#cu34-flash)" className="cu-glow" />
      <path d="M200 0V26" stroke="#10131f" strokeWidth="5" />
      <path d="M184 24H216V54H184Z" fill="#8a7350" />
      <path d="M182 32H218M182 40H218M182 48H218" stroke="#5e4d33" strokeWidth="3" />
      <path
        d="M184 54C184 72 156 84 156 118A44 44 0 0 0 244 118C244 84 216 72 216 54Z"
        fill="#fff8df"
        fillOpacity=".3"
        stroke="#e9eef7"
        strokeWidth="3"
      />
      <path
        d="M194 54V92L180 112M206 54V92L220 112"
        fill="none"
        stroke="#c9d2de"
        strokeWidth="2.5"
      />
      {/* the filament, open at its thin place */}
      <path
        d="M180 112l4-7 4 9 4-9 3 6"
        fill="none"
        stroke="#ff8c2e"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M206 109l3-4 4 9 3-9 4 7"
        fill="none"
        stroke="#ff8c2e"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g stroke="#fffbe6" strokeWidth="3" strokeLinecap="round" className="cu-glow">
        <path d="M200 98v-9M200 118v10M193 101l-6-7M207 101l6-7M194 116l-6 7M207 116l6 7" />
      </g>
      <circle cx="200" cy="108" r="6" fill="#fff" />
      {/* a hand's switch on the wall */}
      <rect x="306" y="96" width="44" height="58" rx="5" fill="#eef1f4" />
      <rect x="318" y="108" width="20" height="34" rx="3" fill="#b9c3cd" />
      <path d="M318 125H338V139a3 3 0 0 1-3 3H321a3 3 0 0 1-3-3Z" fill="#fff" />
      <rect y="206" width="400" height="14" fill="#222b49" />
    </svg>
  );
}

/** A thermometer that is a fine wire: its coil in the probe, a meter instead of a scale. */
export function WireThermometer() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e4f2f6" />
      <path
        d="M112 68H190V104Q190 114 180 114H122Q112 114 112 104Z"
        fill="#fff"
        stroke="#8fb4c2"
        strokeWidth="3"
      />
      <path
        d="M114 80q9-5 18 0t18 0 18 0 20 0V104Q188 112 180 112H122Q114 112 114 104Z"
        fill="#7cc4dd"
      />
      <g fill="none" stroke="#d2491e" strokeWidth="3" strokeLinecap="round" className="cu-heat">
        <path d="M128 58c-6-7 6-12 0-19M172 58c-6-7 6-12 0-19" />
      </g>
      <rect
        x="140"
        y="30"
        width="22"
        height="74"
        rx="10"
        fill="#d9e6ec"
        fillOpacity=".8"
        stroke="#53627a"
        strokeWidth="2"
      />
      <path
        d="M147 34V74L145 78l12 3-12 4 12 4-12 4 6 4 5-3V34"
        fill="none"
        stroke="#7b8794"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M147 32C140 6 104 8 92 40M155 32C146 -6 100 0 86 40"
        fill="none"
        stroke="#c0392b"
        strokeWidth="3"
      />
      <rect x="20" y="38" width="84" height="56" rx="7" fill="#33414f" />
      <rect x="28" y="46" width="68" height="26" rx="3" fill="#bff5c9" />
      <path
        d="M34 66V60M42 66V57M50 66V54M58 66V51"
        stroke="#22643a"
        strokeWidth="5"
        className="cu-glow"
      />
      <circle cx="42" cy="83" r="5" fill="#e2562c" />
      <circle cx="62" cy="83" r="5" fill="#a9c9d6" />
      <circle cx="82" cy="83" r="5" fill="#a9c9d6" />
    </svg>
  );
}

/** Air rushes past a hot wire on its way into an engine. */
export function AirWire() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f1ece0" />
      <path d="M0 30H128V92H0Z" fill="#dff1f8" />
      <path d="M0 26H128V34H0ZM0 88H128V96H0Z" fill="#53627a" />
      <g fill="none" stroke="#2386b8" strokeWidth="4" strokeLinecap="round">
        <path d="M6 46H60M4 61H52M6 76H60" className="cu-flow" />
        <path d="M84 50q12-6 24 0M84 74q12 6 24 0" className="cu-flow" />
      </g>
      <path d="M72 34V44M72 78V88" stroke="#33414f" strokeWidth="5" />
      <path
        d="M72 44l-5 4 10 4-10 4 10 4-10 4 10 4-10 4 5 6"
        fill="none"
        stroke="#e2562c"
        strokeWidth="4"
        strokeLinejoin="round"
        className="cu-glow"
      />
      {/* the engine */}
      <rect x="128" y="20" width="62" height="84" rx="8" fill="#4b5866" />
      <rect x="136" y="8" width="46" height="18" rx="4" fill="#657384" />
      <rect x="140" y="36" width="38" height="32" fill="#2b3641" />
      <rect x="143" y="50" width="32" height="18" fill="#a9b6c1" />
      <path d="M159 68V84" stroke="#a9b6c1" strokeWidth="6" />
      <circle cx="159" cy="86" r="9" fill="#a9b6c1" />
      <path d="M150 48q9-14 18 0Z" fill="#ffb347" className="cu-glow" />
    </svg>
  );
}

/** A scanner whose magnet is a coil with no resistance. */
export function Scanner() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e3eef4" />
      <rect y="104" width="200" height="16" fill="#c3d3dc" />
      <path
        d="M52 104V52Q52 10 100 10T148 52V104Z"
        fill="#fbfdfe"
        stroke="#8fa5b3"
        strokeWidth="3"
      />
      <circle
        cx="100"
        cy="56"
        r="35"
        fill="none"
        stroke="#2386b8"
        strokeWidth="5"
        className="cu-flow"
      />
      <circle cx="100" cy="56" r="27" fill="#26343f" />
      <path d="M44 72H156L168 82H34Z" fill="#7fb0c4" />
      <rect x="86" y="82" width="28" height="22" fill="#a9bcc7" />
      {/* somebody lies on the table */}
      <circle cx="100" cy="58" r="9" fill="#a9693f" />
      <path d="M80 72Q82 64 100 64T120 72Z" fill="#2f9c8f" />
      <g fill="none" stroke="#9fd3e8" strokeWidth="3" strokeLinecap="round">
        <path d="M24 30v16M17 34l14 8M31 34l-14 8M176 30v16M169 34l14 8M183 34l-14 8" />
      </g>
    </svg>
  );
}
