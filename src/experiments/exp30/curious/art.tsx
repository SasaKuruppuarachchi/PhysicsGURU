/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

const drop = (x: number, y: number, r: number) =>
  `M${x} ${y - 1.6 * r}q${1.5 * r} ${1.9 * r} 0 ${2.6 * r}q${-1.5 * r} ${-0.7 * r} 0 ${-2.6 * r}`;

/** A cold bottle on a warm day: water runs down its outside and stands round its foot. */
export function ColdBottle() {
  const beads: [number, number, number][] = [
    [176, 92, 4],
    [190, 104, 5],
    [214, 96, 4],
    [226, 112, 5],
    [174, 122, 5],
    [226, 140, 4],
    [172, 152, 4],
    [186, 170, 5],
    [212, 172, 5],
    [226, 164, 4],
    [194, 60, 3],
    [207, 70, 3],
  ];
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu30-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#f9b44c" />
          <stop offset="1" stopColor="#fde6b0" />
        </linearGradient>
        <linearGradient id="cu30-glass" x2="1" y2="0">
          <stop offset="0" stopColor="#4fb4a0" />
          <stop offset=".35" stopColor="#a9e4d6" />
          <stop offset="1" stopColor="#2c8577" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu30-sky)" />
      <circle cx="292" cy="66" r="26" fill="#fff4c4" className="cu-sun" />
      <path d="M0 150Q70 118 140 146T290 140T400 136V190H0Z" fill="#7fae5c" />
      <rect y="178" width="400" height="42" fill="#8a5a34" />
      <path d="M0 184H400" stroke="#a8734a" strokeWidth="4" />
      {/* water round the foot */}
      <ellipse cx="200" cy="196" rx="58" ry="9" fill="#bfe6ee" opacity=".9" />
      {/* the bottle */}
      <path
        d="M188 26H212V60Q212 74 224 84Q234 92 234 106V184Q234 194 224 194H176Q166 194 166 184V106Q166 92 176 84Q188 74 188 60Z"
        fill="url(#cu30-glass)"
      />
      <path d="M170 116H230V160H170Z" fill="#fff" opacity=".85" />
      <path d="M182 138l10-10 10 12 8-8 10 12" fill="none" stroke="#2c8577" strokeWidth="4" />
      <rect x="185" y="18" width="30" height="12" rx="3" fill="#c23b2e" />
      <path d="M178 104V178" stroke="#fff" strokeWidth="4" opacity=".5" strokeLinecap="round" />
      <g fill="#e9fbff" stroke="#5aa9bd" strokeWidth="1">
        {beads.map(([x, y, r]) => (
          <path key={`${x} ${y}`} d={drop(x, y, r)} />
        ))}
      </g>
      {/* water vapour in the air: many, all round, and none to be seen in life */}
      <g fill="#2386b8" opacity=".5" className="cu-waves">
        {[
          [118, 60],
          [136, 96],
          [104, 126],
          [142, 142],
          [150, 40],
          [256, 40],
          [262, 104],
          [284, 128],
          [252, 150],
          [312, 108],
          [90, 88],
          [240, 72],
        ].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="3.5" />
        ))}
      </g>
    </svg>
  );
}

/** Spectacles fresh from a cold room: one side still misted. */
export function Spectacles() {
  return (
    <svg {...box(200, 120)}>
      <defs>
        <clipPath id="cu30-clip">
          <circle cx="66" cy="62" r="31" />
          <circle cx="134" cy="62" r="31" />
        </clipPath>
      </defs>
      <rect width="200" height="120" fill="#fde9bf" />
      <g clipPath="url(#cu30-clip)">
        <rect width="200" height="120" fill="#cfeaf0" />
        <path d="M30 90L58 58L76 78L100 50V100H30Z" fill="#7fae5c" />
        <circle cx="54" cy="46" r="8" fill="#f9b44c" />
        <rect x="100" width="70" height="120" fill="#f4f8f9" />
        <g fill="#c5dbe1">
          <circle cx="120" cy="50" r="3" />
          <circle cx="136" cy="44" r="4" />
          <circle cx="150" cy="58" r="3" />
          <circle cx="126" cy="72" r="4" />
          <circle cx="142" cy="78" r="3" />
          <circle cx="112" cy="62" r="3" />
          <circle cx="138" cy="62" r="2.5" />
        </g>
      </g>
      <g fill="none" stroke="#2b3a45" strokeWidth="6" strokeLinecap="round">
        <circle cx="66" cy="62" r="31" />
        <circle cx="134" cy="62" r="31" />
        <path d="M96 56Q100 50 104 56M35 56L14 46M165 56L186 46" />
      </g>
    </svg>
  );
}

const Face = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <circle cy="62" r="29" fill="#c98f62" />
    <path d="M-29 58Q-28 30 0 30T29 58Q20 44 0 44T-29 58Z" fill="#2b2320" />
    <circle cx="-10" cy="62" r="3" fill="#2b2320" />
    <circle cx="10" cy="62" r="3" fill="#2b2320" />
  </g>
);

/** Dry air takes the sweat away; in damp air it stays and runs down. */
export function DampHeat() {
  return (
    <svg {...box(200, 120)}>
      <rect width="100" height="120" fill="#fdeac0" />
      <rect x="100" width="100" height="120" fill="#a9cbd4" />
      <Face x={52} />
      <Face x={148} />
      <path
        d="M43 76q9 6 18 0"
        fill="none"
        stroke="#2b2320"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M139 80q9-6 18 0"
        fill="none"
        stroke="#2b2320"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g className="cu-heat" fill="none" stroke="#2f8fb5" strokeWidth="4" strokeLinecap="round">
        <path d="M34 26c-6-7 6-12 0-19M52 24c-6-7 6-12 0-19M70 26c-6-7 6-12 0-19" />
      </g>
      <g fill="#e6f8fd" stroke="#2f7f9d" strokeWidth="1.2">
        <path d={drop(128, 56, 5)} />
        <path d={drop(168, 58, 5)} />
        <path d={drop(133, 80, 5)} />
        <path d={drop(164, 84, 5)} />
        <path d={drop(148, 100, 5)} />
        <path d={drop(126, 108, 4)} />
        <path d={drop(170, 110, 4)} />
      </g>
    </svg>
  );
}

/** Puffy clouds, each with a flat bottom, all at one height. */
export function FlatClouds() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#63b7e0" />
      <path d="M0 104Q50 92 100 100T200 96V120H0Z" fill="#4e8f4c" />
      <g fill="#fff">
        <path d="M14 60Q8 46 24 44Q28 26 46 34Q62 28 64 44Q76 46 72 60Z" />
        <path d="M84 60Q78 42 94 38Q98 14 120 24Q140 20 140 40Q154 44 148 60Z" />
        <path d="M158 60Q154 48 168 46Q172 34 186 40Q200 38 200 50V60Z" />
      </g>
      <g fill="#c9dfea">
        <path d="M14 60H72Q70 54 60 54H26Q16 54 14 60ZM84 60H148Q146 53 134 53H98Q86 53 84 60ZM158 60H200V54H170Q160 54 158 60Z" />
      </g>
      <g className="cu-heat" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round">
        <path d="M46 92c-6-7 6-12 0-20M116 90c-6-7 6-12 0-20M178 90c-6-7 6-12 0-20" />
      </g>
    </svg>
  );
}
