/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** Tea in the saucer, thin and wide, beside the cup it came from. */
export function Saucer() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu27-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe9c9" />
          <stop offset="1" stopColor="#f7cf98" />
        </linearGradient>
        <linearGradient id="cu27-tea" x2="0" y2="1">
          <stop offset="0" stopColor="#d9823a" />
          <stop offset="1" stopColor="#a34a16" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu27-wall)" />
      <rect y="150" width="400" height="70" fill="#8a5a38" />
      <path d="M0 158h400" stroke="#a5714a" strokeWidth="3" />
      <g
        className="cu-heat"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
        opacity=".9"
      >
        <path d="M134 112c-10-12 10-20 0-32" />
        <path d="M164 116c-10-14 10-24 0-38" />
        <path d="M194 116c-10-14 10-24 0-38" />
        <path d="M224 112c-10-12 10-20 0-32" />
      </g>
      <g
        className="cu-heat"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".7"
      >
        <path d="M289 76c-8-10 8-16 0-26" />
      </g>
      <ellipse cx="172" cy="188" rx="104" ry="11" fill="#5f3b22" opacity=".45" />
      <path d="M54 158Q92 184 136 188h72q44-4 82-30Z" fill="#f7fbfd" />
      <path d="M88 176q26 10 48 12h72q22-2 48-12-84 10-168 0Z" fill="#c6dbe6" />
      <ellipse cx="172" cy="157" rx="120" ry="17" fill="#fff" />
      <ellipse cx="172" cy="159" rx="98" ry="11" fill="url(#cu27-tea)" />
      <path
        d="M104 157q34-6 74-5"
        stroke="#f6c08a"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        opacity=".8"
      />
      <g transform="translate(-14 0)">
        <path d="M268 96h70q0 62-22 72h-26q-22-10-22-72Z" fill="#f7fbfd" />
        <path d="M336 108q26-2 22 20-4 18-28 16" fill="none" stroke="#f7fbfd" strokeWidth="8" />
        <path d="M272 122q30 8 64 0" stroke="#2386b8" strokeWidth="5" fill="none" />
        <ellipse cx="303" cy="96" rx="35" ry="8" fill="#dfe8ee" />
        <ellipse cx="303" cy="98" rx="29" ry="5" fill="#a34a16" />
      </g>
    </svg>
  );
}

/** A fan blows at a thermometer: its reading does not go below that of the room. */
export function FanAir() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#dff1f5" />
      <rect y="100" width="200" height="20" fill="#c99b6a" />
      <path d="M62 104V78" stroke="#4b5866" strokeWidth="7" />
      <ellipse cx="62" cy="104" rx="22" ry="6" fill="#33414f" />
      <circle cx="62" cy="48" r="33" fill="#fff" stroke="#4b5866" strokeWidth="4" />
      <g className="cu-spin" fill="#2386b8" style={{ transformOrigin: '62px 48px' }}>
        <path d="M62 48q-14-24 2-28 12 4-2 28ZM62 48q28 0 23 15-9 9-23-15ZM62 48q-14 24-25 13-4-13 25-13Z" />
      </g>
      <circle cx="62" cy="48" r="5" fill="#33414f" />
      <g className="cu-flow" stroke="#2386b8" strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M102 30q10-6 20 0t20 0M102 50q10-6 20 0t20 0M102 70q10-6 20 0t20 0" />
      </g>
      <rect
        x="155"
        y="12"
        width="14"
        height="74"
        rx="7"
        fill="#fff"
        stroke="#4b5866"
        strokeWidth="3"
      />
      <circle cx="162" cy="90" r="11" fill="#d2491e" stroke="#4b5866" strokeWidth="3" />
      <path d="M162 88V44" stroke="#d2491e" strokeWidth="6" />
      <path d="M174 26h8M174 38h8M174 50h8M174 62h8" stroke="#4b5866" strokeWidth="2.5" />
    </svg>
  );
}

/** An elephant with its large ears spread out. */
export function Elephant() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#ffe3a8" />
      <circle cx="172" cy="22" r="13" fill="#ffc22e" />
      <rect y="104" width="200" height="16" fill="#9cbf6a" />
      <path d="M62 118V70q4-30 38-30t38 30v48h-20V96H82v22Z" fill="#76838f" />
      <g>
        <path d="M84 40Q40 8 26 40 20 78 66 82 82 72 84 40Z" fill="#8a97a3" />
        <path d="M116 40q44-32 58 0 6 38-40 42-16-10-18-42Z" fill="#8a97a3" />
        <path
          d="M78 46Q50 30 38 46q-2 22 26 28 12-8 14-28ZM122 46q28-16 40 0 2 22-26 28-12-8-14-28Z"
          fill="#d79a8c"
        />
        <path
          d="M76 52L48 48M74 58l-24 6M124 52l28-4M126 58l24 6"
          stroke="#b5483a"
          strokeWidth="2.5"
          fill="none"
        />
      </g>
      <ellipse cx="100" cy="50" rx="25" ry="29" fill="#8f9ca8" />
      <path
        d="M90 66q0 34-6 42 8 6 14 0 8-14 12-42Z"
        fill="#8f9ca8"
        stroke="#6b7883"
        strokeWidth="2"
      />
      <circle cx="88" cy="46" r="3.4" fill="#222b34" />
      <circle cx="112" cy="46" r="3.4" fill="#222b34" />
    </svg>
  );
}

/** A cup of hot tea and a jug of cold milk: now, or later? */
export function Milk() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f6e3f0" />
      <rect y="98" width="200" height="22" fill="#8a5a38" />
      <path d="M38 50h64q0 46-20 50H58Q38 96 38 50Z" fill="#fff" />
      <path d="M100 58q20-2 17 15-3 13-22 12" fill="none" stroke="#fff" strokeWidth="7" />
      <ellipse cx="70" cy="50" rx="32" ry="7" fill="#dfe8ee" />
      <ellipse cx="70" cy="51" rx="27" ry="4.6" fill="#a34a16" />
      <g className="cu-heat" stroke="#c58fb3" strokeWidth="5" fill="none" strokeLinecap="round">
        <path d="M56 40c-7-8 7-14 0-22M72 40c-7-8 7-14 0-22M88 40c-7-8 7-14 0-22" />
      </g>
      <path d="M136 52l-8-14h36l2 8q14 0 12 18-2 14-14 14l2 22h-36Z" fill="#3aa5cf" />
      <path d="M165 54q6 0 5 10-1 7-6 8Z" fill="#f6e3f0" />
      <path d="M134 44h28l1 6h-26Z" fill="#fff" />
      <g fill="#fff">
        <path d="M126 44q6 9 0 13-6-4 0-13M118 60q5 8 0 11-5-3 0-11" />
      </g>
    </svg>
  );
}
