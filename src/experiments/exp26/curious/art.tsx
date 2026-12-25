/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** Noon on the beach: hot sand on the left, the cool sea on the right. */
export function Beach() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#5cc3ea" />
          <stop offset="1" stopColor="#d8f3fb" />
        </linearGradient>
        <linearGradient id="cu-sea" x2="0" y2="1">
          <stop offset="0" stopColor="#1a93b4" />
          <stop offset="1" stopColor="#0c5f80" />
        </linearGradient>
        <linearGradient id="cu-sand" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd489" />
          <stop offset="1" stopColor="#ef9f4a" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu-sky)" />
      <g className="cu-sun">
        <circle cx="236" cy="70" r="38" fill="#fff3b8" opacity=".55" />
        <circle cx="236" cy="70" r="24" fill="#ffd23f" />
      </g>
      <rect y="112" width="400" height="108" fill="url(#cu-sea)" />
      <g className="cu-waves" fill="none" stroke="#d9f6ff" strokeWidth="3" strokeLinecap="round">
        <path d="M262 136q12-8 24 0t24 0 24 0 24 0 24 0" opacity=".75" />
        <path d="M286 160q12-8 24 0t24 0 24 0 24 0" opacity=".55" />
        <path d="M312 186q12-8 24 0t24 0 24 0" opacity=".4" />
      </g>
      <path d="M0 118C70 108 170 116 226 142C268 162 292 194 304 220H0Z" fill="#fdf6e4" />
      <path d="M0 122C70 112 166 122 218 147C258 167 278 196 288 220H0Z" fill="url(#cu-sand)" />
      {/* heat over the sand */}
      <g className="cu-heat" fill="none" stroke="#d2491e" strokeWidth="4" strokeLinecap="round">
        <path d="M92 158c-9-10 9-18 0-28" />
        <path d="M120 162c-9-10 9-18 0-28" />
        <path d="M148 166c-9-10 9-18 0-28" />
      </g>
      {/* footprints, far apart: somebody was in a hurry */}
      <g fill="#b9691f" opacity=".75">
        <ellipse cx="70" cy="200" rx="9" ry="5" transform="rotate(-24 70 200)" />
        <ellipse cx="122" cy="192" rx="9" ry="5" transform="rotate(-24 122 192)" />
        <ellipse cx="176" cy="196" rx="9" ry="5" transform="rotate(12 176 196)" />
        <ellipse cx="228" cy="204" rx="9" ry="5" transform="rotate(12 228 204)" />
      </g>
      {/* a coconut palm */}
      <g transform="translate(66 0)">
        <path d="M34 150C40 110 38 84 52 56" stroke="#7a5230" strokeWidth="9" fill="none" />
        <g fill="#2f8f4e">
          <path d="M52 56C30 34 8 40 0 54C18 46 34 50 52 56Z" />
          <path d="M52 56C44 26 20 16 4 20C26 26 38 38 52 56Z" />
          <path d="M52 56C58 28 80 18 98 24C78 28 64 40 52 56Z" />
          <path d="M52 56C76 42 96 50 104 66C86 58 70 56 52 56Z" />
          <path d="M52 56C44 66 40 78 42 92C50 80 54 70 52 56Z" />
        </g>
        <g fill="#8a5a2c">
          <circle cx="49" cy="63" r="5" />
          <circle cx="58" cy="62" r="5" />
        </g>
      </g>
    </svg>
  );
}

/** Heat from an engine to the air, carried round by water. */
export function Radiator() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e4f2f6" />
      <path
        d="M66 38H140M140 86H66"
        fill="none"
        stroke="#fff"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <path d="M66 38H140" stroke="#e2562c" strokeWidth="9" className="cu-flow" />
      <path d="M140 86H66" stroke="#2386b8" strokeWidth="9" className="cu-flow" />
      <rect x="16" y="24" width="56" height="76" rx="8" fill="#4b5866" />
      <rect x="24" y="12" width="40" height="16" rx="4" fill="#657384" />
      <circle cx="44" cy="62" r="17" fill="#e2562c" />
      <circle cx="44" cy="62" r="9" fill="#ffc14d" />
      <rect x="134" y="20" width="44" height="84" rx="6" fill="#33414f" />
      <g stroke="#a9c9d6" strokeWidth="3">
        <path d="M141 32h30M141 44h30M141 56h30M141 68h30M141 80h30M141 92h30" />
      </g>
      <g stroke="#2386b8" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7">
        <path d="M184 40q5 5 0 10M184 60q5 5 0 10M184 80q5 5 0 10" />
      </g>
    </svg>
  );
}

/** A silo of hot stone between the wind and a house in the snow. */
export function SandSilo() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#1f3a56" />
      <path d="M0 100Q50 88 100 98T200 94V120H0Z" fill="#f3f8fc" />
      <g stroke="#e8eef4" strokeWidth="4" strokeLinecap="round">
        <path d="M34 100V50" />
        <g className="cu-spin">
          <path d="M34 50V26M34 50l21 12M34 50L13 62" />
        </g>
      </g>
      <rect x="74" y="26" width="52" height="74" rx="4" fill="#8c98a6" />
      <path d="M74 28Q100 10 126 28Z" fill="#b5c0cb" />
      <rect x="82" y="38" width="36" height="56" rx="3" fill="#c4481c" />
      <g fill="#ffb347" className="cu-glow">
        {[46, 58, 70, 82].flatMap((y, i) =>
          [88, 96, 104, 112].map((x) => (
            <circle key={`${x} ${y}`} cx={x + (i % 2 ? 1.5 : -1.5)} cy={y} r="3" />
          )),
        )}
      </g>
      <path d="M126 92H156" stroke="#e2562c" strokeWidth="6" />
      <path d="M150 100V70L170 52L190 70V100Z" fill="#a5402c" />
      <path d="M144 72L170 47L196 72" fill="none" stroke="#fff" strokeWidth="6" />
      <rect x="163" y="76" width="14" height="14" fill="#ffd98a" />
      <g fill="#fff">
        <circle cx="62" cy="20" r="2" />
        <circle cx="140" cy="16" r="2" />
        <circle cx="16" cy="18" r="2" />
        <circle cx="184" cy="28" r="2" />
      </g>
    </svg>
  );
}

/** Somebody under the noon sun, mostly made of water. */
export function Body() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#fff0c9" />
      <circle cx="160" cy="28" r="17" fill="#ffc22e" />
      <g stroke="#ffc22e" strokeWidth="4" strokeLinecap="round" className="cu-sun">
        <path d="M160 2v5M160 49v5M134 28h5M181 28h5M142 10l4 4M174 42l4 4M178 10l-4 4M146 42l-4 4" />
      </g>
      <defs>
        <clipPath id="cu-body">
          <circle cx="82" cy="28" r="15" />
          <path d="M58 120V66Q58 48 82 48T106 66V120Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#cu-body)">
        <rect x="50" width="70" height="120" fill="#f1c9a0" />
        <path d="M50 48q8-6 16 0t16 0 16 0 16 0V120H50Z" fill="#3aa5cf" />
      </g>
      <g fill="none" stroke="#33414f" strokeWidth="3">
        <circle cx="82" cy="28" r="15" />
        <path d="M58 120V66Q58 48 82 48T106 66V120" />
      </g>
      <g fill="#3aa5cf">
        <path d="M118 56q6 9 0 12-6-3 0-12M126 80q6 9 0 12-6-3 0-12M44 70q6 9 0 12-6-3 0-12" />
      </g>
    </svg>
  );
}
