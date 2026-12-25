/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** Fish on crushed ice, on a market stall. */
export function FishOnIce() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu28-fish" x2="0" y2="1">
          <stop offset="0" stopColor="#3b6f93" />
          <stop offset=".5" stopColor="#a9cfdf" />
          <stop offset="1" stopColor="#eef7fa" />
        </linearGradient>
        <linearGradient id="cu28-ice" x2="0" y2="1">
          <stop offset="0" stopColor="#f4fcff" />
          <stop offset="1" stopColor="#a8daee" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="#ffd18a" />
      <path
        d="M0 0h400v34q-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0-20 18-40 0Z"
        fill="#e2562c"
      />
      <path
        d="M40 0h40v34q-20 18-40 0ZM120 0h40v34q-20 18-40 0ZM200 0h40v34q-20 18-40 0ZM280 0h40v34q-20 18-40 0ZM360 0h40v34q-20 18-40 0Z"
        fill="#fff3e0"
      />
      <path
        d="M20 196V150q30-34 70-26 24-24 62-14 38-20 78 0 34-12 66 10 50-4 84 32v44Z"
        fill="url(#cu28-ice)"
      />
      <g fill="#fff" stroke="#8cc8e0" strokeWidth="2" strokeLinejoin="round">
        <path d="M52 150l16-8 12 10-6 14-18 0ZM100 128l16-6 10 12-10 12-16-4ZM182 112l14-8 14 8-4 14-18 0ZM262 118l16-4 10 12-10 12-16-6ZM318 142l18-6 10 12-10 12-16-4ZM346 168l14-6 10 10-8 10-14-2ZM30 172l14-8 12 8-4 12-16 2Z" />
      </g>
      <g stroke="#2c5674" strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M96 146Q150 108 220 128 252 138 276 146L312 122 304 150 314 176 276 156Q240 178 180 176 124 172 96 146Z"
          fill="url(#cu28-fish)"
        />
        <path d="M176 122l20-16 26 22Z" fill="#3b6f93" />
        <path d="M128 134q14 14 2 30" fill="none" />
      </g>
      <circle cx="116" cy="142" r="5.5" fill="#fff" />
      <circle cx="116" cy="142" r="3" fill="#16222c" />
      <path
        d="M150 146q8 8 0 16M170 142q8 10 0 22M190 142q8 10 0 22M210 144q8 8 0 18M230 146q8 6 0 14"
        fill="none"
        stroke="#5b93b3"
        strokeWidth="2.5"
      />
      <g fill="#fff" stroke="#8cc8e0" strokeWidth="2" strokeLinejoin="round">
        <path d="M132 176l16-8 14 8-4 14-20 0ZM196 174l16-6 12 10-8 12-18-2ZM252 170l16-6 12 10-8 14-18-4ZM76 168l16-6 10 10-8 12-16-2Z" />
      </g>
      <rect y="190" width="400" height="30" fill="#6b4a2f" />
      <path d="M0 192h400" stroke="#8a6340" strokeWidth="4" />
      <g fill="#3aa5cf" className="cu-glow">
        <path d="M120 196q6 9 0 13-6-4 0-13M206 196q6 9 0 13-6-4 0-13M292 196q6 9 0 13-6-4 0-13" />
      </g>
    </svg>
  );
}

/** Oranges on a branch, covered in ice, on a freezing night. */
export function Orange() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#17304c" />
      <circle cx="30" cy="22" r="11" fill="#f4f0d0" />
      <circle cx="35" cy="19" r="10" fill="#17304c" />
      <g fill="#fff">
        <circle cx="70" cy="14" r="1.8" />
        <circle cx="150" cy="12" r="1.8" />
        <circle cx="186" cy="30" r="1.8" />
        <circle cx="14" cy="60" r="1.8" />
      </g>
      <path d="M-4 40Q60 24 110 34T204 26" stroke="#6b4a2f" strokeWidth="8" fill="none" />
      <g fill="#2f8f4e">
        <path d="M48 32q-20-18-34-4 14 14 34 4ZM138 32q18-20 36-8-12 18-36 8ZM96 32q-6-22 14-26 8 16-14 26ZM120 36q20 4 22 22-20 0-22-22Z" />
      </g>
      <g className="cu-glow">
        <circle cx="70" cy="68" r="31" fill="#ffb347" opacity=".35" />
        <circle cx="130" cy="74" r="28" fill="#ffb347" opacity=".35" />
      </g>
      <circle cx="70" cy="68" r="23" fill="#f08c1e" />
      <circle cx="130" cy="74" r="20" fill="#f08c1e" />
      <g fill="#d9f3fd" opacity=".85">
        <path d="M47 62q2-18 23-18t23 18q-8 6-14 0-8 8-16 0-8 6-16 0ZM110 68q2-15 20-15t20 15q-6 5-12 0-8 7-14 0-8 5-14 0Z" />
        <path d="M58 90l4 18 5-16ZM72 91l4 16 4-17ZM122 93l4 16 4-15ZM136 92l4 12 3-13Z" />
      </g>
      <g className="cu-glow" fill="#7cc8ea">
        <path d="M168 50q5 8 0 11-5-3 0-11M180 70q5 8 0 11-5-3 0-11M160 84q5 8 0 11-5-3 0-11M30 84q5 8 0 11-5-3 0-11" />
      </g>
    </svg>
  );
}

/** Ice made at night cools a building by day. */
export function IceStore() {
  return (
    <svg {...box(200, 120)}>
      <defs>
        <clipPath id="cu28-day">
          <path d="M100 0h100v120H100Z" />
        </clipPath>
      </defs>
      <rect width="200" height="120" fill="#17304c" />
      <rect x="100" width="100" height="120" fill="#a9def4" />
      <circle cx="26" cy="22" r="10" fill="#f4f0d0" />
      <circle cx="31" cy="19" r="9" fill="#17304c" />
      <circle cx="176" cy="22" r="13" fill="#ffc22e" className="cu-sun" />
      <rect y="106" width="200" height="14" fill="#59626e" />
      <rect x="66" y="22" width="68" height="84" fill="#33414f" />
      <g clipPath="url(#cu28-day)">
        <rect x="66" y="22" width="68" height="84" fill="#f4f7f9" />
      </g>
      <g fill="#ffd98a">
        <path d="M74 32h10v10H74ZM74 52h10v10H74ZM74 72h10v10H74Z" />
      </g>
      <g fill="#3aa5cf">
        <path d="M106 32h10v10h-10ZM120 32h10v10h-10ZM106 52h10v10h-10ZM120 52h10v10h-10ZM106 72h10v10h-10ZM120 72h10v10h-10Z" />
      </g>
      <rect x="14" y="64" width="42" height="42" rx="5" fill="#8c98a6" />
      <rect x="19" y="69" width="32" height="32" rx="3" fill="#d9f3fd" />
      <g stroke="#7cc0dc" strokeWidth="3" strokeLinecap="round">
        <path d="M35 74v22M25.500 79.500l19 11M44.500 79.500l-19 11" />
      </g>
      <path d="M56 92H66" stroke="#7cc8ea" strokeWidth="6" className="cu-flow" />
      <g className="cu-waves" stroke="#2386b8" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M142 44q8-6 16 0t16 0M142 64q8-6 16 0t16 0M142 84q8-6 16 0t16 0" />
      </g>
    </svg>
  );
}

/** Snow on a mountain in the sun, and the river that comes from it. */
export function Snow() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#bfe6f5" />
      <circle cx="164" cy="24" r="14" fill="#ffc22e" className="cu-sun" />
      <path d="M0 100L48 44 84 82 112 34 200 104V120H0Z" fill="#6f8aa0" />
      <path
        d="M112 34L84 82l10-4 8 10 10-12 10 14 10-10 16 6ZM48 44L26 70l10-3 8 8 10-9 12 3Z"
        fill="#fff"
      />
      <path d="M0 104q50-14 100-6t100 4v18H0Z" fill="#69a84f" />
      <path d="M112 84q-10 8 0 14t-10 22h26q8-14-4-20t-4-16Z" fill="#2386b8" />
      <path
        d="M114 88q-6 6 2 12t-4 18"
        stroke="#bfe6f5"
        strokeWidth="3"
        fill="none"
        className="cu-flow"
      />
      <g fill="#2f6b3a">
        <path d="M24 108l10-26 10 26ZM42 110l8-20 8 20ZM164 108l9-24 9 24Z" />
      </g>
    </svg>
  );
}
