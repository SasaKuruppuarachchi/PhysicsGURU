/** Small pictures for the "Still curious?" pages of Experiments 22(i) and 22(ii): no words in them. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});
const SKIN = '#c98d5c';

/** A finger sharp in front, a coconut palm blurred far behind it. */
export function FingerAndTree() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu22-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#6cc5ea" />
          <stop offset="1" stopColor="#e3f5fb" />
        </linearGradient>
        <filter id="cu22-far" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
      </defs>
      <rect width="400" height="220" fill="url(#cu22-sky)" />
      <g filter="url(#cu22-far)">
        <path d="M0 176Q200 160 400 176V220H0Z" fill="#6fb35c" />
        <path d="M262 178C268 140 262 106 276 76" stroke="#7a5230" strokeWidth="9" fill="none" />
        <g fill="#2f8f4e">
          <path d="M276 76C250 50 226 58 216 74C238 66 256 68 276 76Z" />
          <path d="M276 76C266 40 240 30 222 36C246 42 260 56 276 76Z" />
          <path d="M276 76C284 42 308 32 328 40C306 44 290 58 276 76Z" />
          <path d="M276 76C304 58 328 68 336 88C316 78 298 76 276 76Z" />
        </g>
        <circle cx="271" cy="84" r="6" fill="#8a5a2c" />
        <circle cx="283" cy="84" r="6" fill="#8a5a2c" />
      </g>
      <path d="M148 220V92Q148 66 170 66T192 92V220Z" fill={SKIN} />
      <path d="M157 96V84Q157 74 170 74T183 84V96Q170 104 157 96Z" fill="#f6dccb" />
      <path
        d="M154 142Q170 150 186 142M154 150Q170 158 186 150"
        stroke="#9a6238"
        strokeWidth="2.5"
        fill="none"
      />
      <path d="M104 220V178Q104 164 118 164T132 178V220Z" fill="#bd8152" />
    </svg>
  );
}

/** The lens inside a phone moves a little. */
export function PhoneCamera() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e6f3ea" />
      <rect x="118" y="6" width="40" height="108" rx="8" fill="#33414f" />
      <rect x="146" y="26" width="6" height="68" rx="2" fill="#7fd0ff" />
      <g className="cu-glow">
        <ellipse cx="128" cy="60" rx="7" ry="27" fill="#cfeaf8" stroke="#4d8fb4" strokeWidth="2" />
      </g>
      <path
        d="M116 100h22M132 95l6 5-6 5M122 95l-6 5 6 5"
        stroke="#ffd23f"
        strokeWidth="3"
        fill="none"
      />
      <g>
        <path d="M44 112V66" stroke="#3a8f3f" strokeWidth="5" />
        <g fill="#e2562c">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="44" cy="37" rx="7" ry="13" transform={`rotate(${a} 44 52)`} />
          ))}
        </g>
        <circle cx="44" cy="52" r="8" fill="#ffd23f" />
      </g>
      <path
        d="M58 46L128 36L148 60M58 58L128 84L148 60"
        fill="none"
        stroke="#f59a00"
        strokeWidth="2.5"
      />
    </svg>
  );
}

/** An eye with goggles under water. */
export function UnderWater() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#2b93bd" />
      <path d="M0 14q12-8 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V0H0Z" fill="#cdeefa" />
      <ellipse cx="100" cy="70" rx="44" ry="44" fill={SKIN} />
      <path d="M58 48Q70 18 104 22Q140 24 144 54Q120 34 58 48Z" fill="#2b1c14" />
      <rect x="52" y="52" width="96" height="32" rx="15" fill="#1f2a36" />
      <rect x="59" y="57" width="37" height="22" rx="10" fill="#e6f6fd" />
      <rect x="104" y="57" width="37" height="22" rx="10" fill="#e6f6fd" />
      <g fill="#2b1c14">
        <circle cx="78" cy="68" r="6" />
        <circle cx="122" cy="68" r="6" />
      </g>
      <path d="M90 98Q100 104 110 98" stroke="#7a3f24" strokeWidth="3" fill="none" />
      <g fill="none" stroke="#e6f6fd" strokeWidth="2.5" className="cu-waves">
        <circle cx="164" cy="46" r="6" />
        <circle cx="174" cy="28" r="4" />
        <circle cx="30" cy="60" r="5" />
      </g>
    </svg>
  );
}

/** Grandmother holds the paper far away. */
export function Newspaper() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#fbe8cf" />
      <path d="M28 120V94Q30 76 54 76T82 96V120Z" fill="#8e44ad" />
      <circle cx="56" cy="50" r="22" fill={SKIN} />
      <path d="M33 52Q30 24 56 24Q74 24 78 40Q58 34 50 44Q42 48 33 52Z" fill="#dfe3e8" />
      <circle cx="33" cy="44" r="9" fill="#dfe3e8" />
      <circle cx="69" cy="50" r="2.6" fill="#2b1c14" />
      <path d="M66 62Q72 64 75 60" stroke="#7a3f24" strokeWidth="2.5" fill="none" />
      <path d="M72 92L140 78" stroke={SKIN} strokeWidth="11" strokeLinecap="round" />
      <path d="M136 28L172 38V100L136 90Z" fill="#fff" stroke="#8b97a5" strokeWidth="2" />
      <g stroke="#53627a" strokeWidth="2.5">
        <path d="M142 42l24 6M142 52l24 6M142 62l24 6M142 72l24 6" />
      </g>
      <path d="M78 50H132" stroke="#e2562c" strokeWidth="2.5" strokeDasharray="6 5" />
    </svg>
  );
}

/** A face with glasses: behind the lenses the eyes, and the edge of the face, look smaller. */
export function GlassesFace() {
  const eye = (cx: number, r: number) => (
    <g>
      <ellipse cx={cx} cy="112" rx={r} ry={r * 0.6} fill="#fff" />
      <circle cx={cx} cy="112" r={r * 0.46} fill="#4a2a18" />
      <circle cx={cx} cy="112" r={r * 0.2} fill="#0f0a07" />
    </g>
  );
  return (
    <svg {...box(400, 220)}>
      <rect width="400" height="220" fill="#ffd98f" />
      <path d="M118 220Q124 196 200 194T282 220Z" fill="#fff" />
      <path d="M118 100Q118 30 200 30T282 100Q282 210 200 210T118 100Z" fill={SKIN} />
      <path
        d="M112 104Q104 14 200 14T288 104Q276 62 236 58Q176 66 140 60Q120 72 112 104Z"
        fill="#23160f"
      />
      <g>
        <circle cx="160" cy="112" r="33" fill="#e9f6ff" opacity=".85" />
        <circle cx="240" cy="112" r="33" fill="#e9f6ff" opacity=".85" />
        {/* the skin seen through the lens */}
        <circle cx="160" cy="112" r="33" fill={SKIN} opacity=".8" />
        <circle cx="240" cy="112" r="33" fill={SKIN} opacity=".8" />
        {eye(160, 14)}
        {eye(240, 14)}
        <g fill="none" stroke="#1d3557" strokeWidth="7">
          <circle cx="160" cy="112" r="33" />
          <circle cx="240" cy="112" r="33" />
          <path d="M193 106Q200 100 207 106M127 104L112 98M273 104L288 98" />
        </g>
        <path
          d="M142 98Q148 90 158 89M222 98Q228 90 238 89"
          stroke="#fff"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      <path d="M200 128Q192 148 202 150" stroke="#8f5a34" strokeWidth="4" fill="none" />
      <path
        d="M176 174Q200 192 226 174"
        stroke="#7a3f24"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** A drop makes stripes wider, a bubble makes them narrower. */
export function DropAndBubble() {
  const lines = (x: number, step: number) =>
    Array.from({ length: 13 }, (_, i) => (
      <path key={i} d={`M${x + (i - 6) * step} 0V120`} strokeWidth={step * 0.4} />
    ));
  return (
    <svg {...box(200, 120)}>
      <defs>
        <clipPath id="cu22-drop">
          <circle cx="58" cy="60" r="32" />
        </clipPath>
        <clipPath id="cu22-bubble">
          <circle cx="142" cy="60" r="32" />
        </clipPath>
      </defs>
      <rect width="100" height="120" fill="#fdf6e4" />
      <rect x="100" width="100" height="120" fill="#7cc7e6" />
      <g stroke="#33414f">
        <g>
          {Array.from({ length: 20 }, (_, i) => (
            <path key={i} d={`M${i * 10 + 8} 0V120`} strokeWidth="4" />
          ))}
        </g>
        <g clipPath="url(#cu22-drop)">
          <rect x="20" y="20" width="80" height="80" fill="#cfeefb" stroke="none" />
          {lines(58, 17)}
        </g>
        <g clipPath="url(#cu22-bubble)">
          <rect x="100" y="20" width="90" height="80" fill="#f4fbff" stroke="none" />
          {lines(142, 5.4)}
        </g>
      </g>
      <g fill="none" strokeWidth="3">
        <circle cx="58" cy="60" r="32" stroke="#2f7ea6" />
        <circle cx="142" cy="60" r="32" stroke="#ffffff" />
      </g>
      <path
        d="M38 44Q42 36 50 34M122 44Q126 36 134 34"
        stroke="#fff"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Rays from the whole yard go through the concave lens in a door to an eye. */
export function DoorViewer() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#d6efdc" />
      <rect y="96" width="200" height="24" fill="#7dbb6a" />
      <rect x="104" width="26" height="120" fill="#9a6238" />
      <rect x="104" y="46" width="26" height="28" fill="#f3e3cf" />
      <path
        d="M104 47H112Q107 60 112 73H104Q109 60 104 47Z"
        fill="#8fc9e6"
        stroke="#3d7ea2"
        strokeWidth="1.5"
      />
      <ellipse cx="125" cy="60" rx="4" ry="12" fill="#8fc9e6" stroke="#3d7ea2" strokeWidth="1.5" />
      <g stroke="#f59a00" strokeWidth="2.5" fill="none">
        <path d="M30 8L107 55L125 55L160 60" />
        <path d="M20 60H160" />
        <path d="M30 112L107 65L125 65L160 60" />
      </g>
      <g>
        <circle cx="30" cy="30" r="8" fill={SKIN} />
        <path d="M18 62V50Q18 41 30 41T42 50V62Z" fill="#2f7fd0" />
        <path d="M22 62V96M38 62V96" stroke="#33414f" strokeWidth="7" />
      </g>
      <ellipse cx="172" cy="60" rx="17" ry="13" fill="#fff" stroke="#33414f" strokeWidth="2" />
      <circle cx="164" cy="60" r="7" fill="#4a2a18" />
    </svg>
  );
}

/** Jupiter with its moons, and a telescope with one convex and one concave lens. */
export function GalileoScope() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#14213d" />
      <g fill="#fff">
        <circle cx="22" cy="20" r="1.5" />
        <circle cx="170" cy="70" r="1.5" />
        <circle cx="60" cy="50" r="1.5" />
        <circle cx="182" cy="104" r="1.5" />
      </g>
      <circle cx="122" cy="26" r="13" fill="#e8b27a" />
      <path d="M110 22H134M109 28H135" stroke="#b9743f" strokeWidth="3" />
      <g fill="#fff6d8">
        <circle cx="82" cy="30" r="2.8" />
        <circle cx="98" cy="28" r="2.8" />
        <circle cx="146" cy="24" r="2.8" />
        <circle cx="164" cy="21" r="2.8" />
      </g>
      <g transform="rotate(-24 96 84)">
        <rect x="42" y="72" width="100" height="24" rx="3" fill="#8a5a2c" />
        <rect x="26" y="76" width="20" height="16" rx="3" fill="#6d4420" />
        <ellipse
          cx="142"
          cy="84"
          rx="6"
          ry="14"
          fill="#a9d4ea"
          stroke="#e6f6fd"
          strokeWidth="1.5"
        />
        <path
          d="M24 75H33Q28 84 33 93H24Q29 84 24 75Z"
          fill="#a9d4ea"
          stroke="#e6f6fd"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}
