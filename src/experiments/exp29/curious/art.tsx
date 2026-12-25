/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** A thermometer with its thread as high as every other one here. */
const Thermo = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-7" y="0" width="14" height="86" rx="7" fill="#fff" stroke="#41525f" strokeWidth="2" />
    <path d="M0 80V22" stroke="#d8361f" strokeWidth="5" strokeLinecap="round" />
    <circle cy="86" r="10" fill="#d8361f" stroke="#41525f" strokeWidth="2" />
    <path d="M7 24h7M7 38h5M7 52h7M7 66h5" stroke="#41525f" strokeWidth="2" />
  </g>
);

/** Boiling water and the steam over it: two thermometers, the same reading. */
export function BoilingPot() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu29-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2a45" />
          <stop offset="1" stopColor="#7c4437" />
        </linearGradient>
        <linearGradient id="cu29-water" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd4ea" />
          <stop offset="1" stopColor="#3a93b8" />
        </linearGradient>
        <radialGradient id="cu29-fire" cy="1" r="1">
          <stop offset="0" stopColor="#ffd65c" />
          <stop offset="1" stopColor="#ee5a24" />
        </radialGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu29-wall)" />
      {/* steam */}
      <g fill="#fff">
        <ellipse cx="206" cy="92" rx="86" ry="30" opacity=".28" />
        <ellipse cx="236" cy="62" rx="62" ry="32" opacity=".3" />
        <ellipse cx="200" cy="36" rx="52" ry="26" opacity=".22" />
      </g>
      <g
        className="cu-heat"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".8"
      >
        <path d="M150 96c-12-13 12-24 0-38" />
        <path d="M206 88c-12-13 12-24 0-38" />
        <path d="M286 96c-12-13 12-24 0-38" />
      </g>
      <Thermo x={246} y={4} />
      {/* the pot, cut open */}
      <path d="M118 116H290V176Q290 190 276 190H132Q118 190 118 176Z" fill="url(#cu29-water)" />
      <g fill="#fff" opacity=".85">
        <circle cx="140" cy="168" r="4" />
        <circle cx="150" cy="142" r="6" />
        <circle cx="198" cy="172" r="5" />
        <circle cx="212" cy="148" r="7" />
        <circle cx="238" cy="166" r="4" />
        <circle cx="262" cy="144" r="6" />
        <circle cx="272" cy="172" r="5" />
        <circle cx="226" cy="126" r="5" />
      </g>
      <Thermo x={178} y={86} />
      <path
        d="M112 100V176Q112 196 132 196H276Q296 196 296 176V100"
        fill="none"
        stroke="#c9d3da"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path d="M108 122H92M300 122H316" stroke="#1e2a33" strokeWidth="10" strokeLinecap="round" />
      <g fill="url(#cu29-fire)" className="cu-glow">
        <path d="M136 220q-10-12 4-22q12 10 6 22ZM172 220q-10-13 4-23q12 11 6 23ZM208 220q-10-13 4-23q12 11 6 23ZM244 220q-10-13 4-23q12 11 6 23ZM274 220q-8-12 4-21q10 9 5 21Z" />
      </g>
    </svg>
  );
}

/** A clay water jug: its skin is damp, and the water that leaves takes heat along. */
export function ClayJug() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#fbeed2" />
      <path d="M0 100H200V120H0Z" fill="#b98a55" />
      <path
        d="M88 14H112L109 40C138 46 146 66 146 78C146 96 126 104 100 104C74 104 54 96 54 78C54 66 62 46 91 40Z"
        fill="#c4663a"
      />
      <path d="M88 14H112L111 24H89Z" fill="#a34f28" />
      <path d="M62 66Q100 78 138 66" fill="none" stroke="#a34f28" strokeWidth="3" />
      <g fill="#6cc3dd">
        <path d="M66 78q5 8 0 11-5-3 0-11M84 86q5 8 0 11-5-3 0-11M108 84q5 8 0 11-5-3 0-11M130 78q5 8 0 11-5-3 0-11" />
      </g>
      <g className="cu-heat" fill="none" stroke="#3aa0c4" strokeWidth="4" strokeLinecap="round">
        <path d="M40 74c-7-8 7-14 0-22M30 92c-7-8 7-14 0-22" />
        <path d="M160 74c-7-8 7-14 0-22M171 92c-7-8 7-14 0-22" />
      </g>
    </svg>
  );
}

/** String hoppers in a steamer: steam goes up and turns to water on the cooler food. */
export function Steamer() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e9f2ec" />
      <path d="M54 78H146V100Q146 108 138 108H62Q54 108 54 100Z" fill="#8a98a4" />
      <path d="M60 84H140V98Q140 102 136 102H64Q60 102 60 98Z" fill="#58b0d2" />
      <path d="M50 24H150V76H50Z" fill="#fff" stroke="#8a98a4" strokeWidth="4" />
      {[44, 66].map((y) => (
        <g key={y}>
          <path d={`M56 ${y}H144`} stroke="#b98a55" strokeWidth="4" />
          {[76, 100, 124].map((x) => (
            <g key={x} fill="none" stroke="#e8c98d" strokeWidth="2.5">
              <ellipse cx={x} cy={y - 6} rx="10" ry="4" />
              <path d={`M${x - 9} ${y - 7}q9 7 18 0M${x - 8} ${y - 4}q8-8 16 0`} />
            </g>
          ))}
        </g>
      ))}
      <path d="M46 24Q100 0 154 24Z" fill="#8a98a4" />
      <circle cx="100" cy="9" r="5" fill="#41525f" />
      <g className="cu-heat" fill="none" stroke="#7cbcd4" strokeWidth="3" strokeLinecap="round">
        <path d="M88 82c-5-6 5-10 0-16M112 82c-5-6 5-10 0-16M88 58c-5-6 5-10 0-16M112 58c-5-6 5-10 0-16" />
      </g>
      <path d="M92 118q-6-6 2-12q7 6 3 12ZM106 118q-6-6 2-12q7 6 3 12Z" fill="#ee6a24" />
    </svg>
  );
}

/** Points of a spiral arm that starts at the eye and opens outwards. */
const arm = (turn: number, from = 0, to = 1) =>
  Array.from({ length: 25 }, (_, i) => {
    const k = from + ((to - from) * i) / 24;
    const a = turn - k * 5.2;
    const r = 9 + 52 * k;
    return `${i ? 'L' : 'M'}${(116 + r * Math.cos(a)).toFixed(1)} ${(60 + 0.85 * r * Math.sin(a)).toFixed(1)}`;
  }).join('');

/** A cyclone over a warm sea, from space. */
export function Cyclone() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#0f5f86" />
      <path d="M0 0H46Q32 22 44 44T28 92Q24 110 34 120H0Z" fill="#4c9a5f" />
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        {[0, 2.1, 4.2].map((a) => (
          <g key={a}>
            <path d={arm(a)} strokeWidth="6" opacity=".5" />
            <path d={arm(a, 0, 0.62)} strokeWidth="11" opacity=".9" />
          </g>
        ))}
      </g>
      <circle cx="116" cy="60" r="6" fill="#0f5f86" />
    </svg>
  );
}

const Molecule = ({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle cx="-12" cy="11" r="8" fill="#e8eef2" stroke="#41525f" strokeWidth="1.5" />
    <circle cx="12" cy="11" r="8" fill="#e8eef2" stroke="#41525f" strokeWidth="1.5" />
    <circle r="14" fill="#d8482f" stroke="#41525f" strokeWidth="1.5" />
  </g>
);

/** One water molecule held by its four neighbours. */
export function FourNeighbours() {
  return (
    <svg {...box(200, 120)} style={{ display: 'block', maxWidth: 340, margin: '0 auto 8px' }}>
      <g stroke="#2386b8" strokeWidth="4" strokeDasharray="4 5">
        <path d="M100 58L46 26M100 58L154 26M100 62L46 98M100 62L154 98" />
      </g>
      <Molecule x={40} y={22} turn={20} />
      <Molecule x={160} y={22} turn={-20} />
      <Molecule x={40} y={98} turn={150} />
      <Molecule x={160} y={98} turn={-150} />
      <Molecule x={100} y={58} />
    </svg>
  );
}
