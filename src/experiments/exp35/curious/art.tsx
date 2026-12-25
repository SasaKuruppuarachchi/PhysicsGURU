/** Small pictures for the "Still curious?" page: no words in them, and none is needed to follow. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});

/** A lemon with a nail and a copper wire: the meter moves, the bulb stays dark. */
export function Lemon() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <radialGradient id="cu35-lemon" cx=".38" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff27a" />
          <stop offset="1" stopColor="#e8b80f" />
        </radialGradient>
        <linearGradient id="cu35-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd3c4" />
          <stop offset="1" stopColor="#dff5ea" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu35-wall)" />
      <rect y="168" width="400" height="52" fill="#b9774a" />
      <rect y="168" width="400" height="6" fill="#d89a6a" />
      {/* leads: to the meter, to the bulb */}
      <g fill="none" strokeWidth="4" strokeLinecap="round">
        <path d="M176 74C170 24 116 22 100 62" stroke="#c22f2f" />
        <path d="M222 74C214 4 80 -2 72 62" stroke="#1d2730" />
        <path d="M222 76C250 44 306 66 302 132" stroke="#1d2730" />
        <path d="M176 76C196 34 336 26 322 132" stroke="#c22f2f" />
      </g>
      {/* the lemon */}
      <path
        d="M130 128Q122 126 122 134T132 144Q150 178 200 178T268 144Q280 142 280 134T270 126Q252 90 200 90T130 128Z"
        fill="url(#cu35-lemon)"
      />
      <ellipse
        cx="172"
        cy="112"
        rx="18"
        ry="7"
        fill="#fff"
        opacity=".45"
        transform="rotate(-20 172 112)"
      />
      <path d="M176 72V112" stroke="#c46a2b" strokeWidth="6" strokeLinecap="round" />
      <path d="M222 74V114" stroke="#8d99a4" strokeWidth="6" />
      <path d="M212 74H232" stroke="#8d99a4" strokeWidth="6" strokeLinecap="round" />
      {/* the meter, its needle nearly at the end */}
      <g transform="translate(46 60)">
        <rect width="80" height="112" rx="9" fill="#26323d" />
        <rect x="8" y="10" width="64" height="48" rx="4" fill="#fffdf5" />
        <path d="M16 48A28 28 0 0 1 64 48" fill="none" stroke="#53627a" strokeWidth="3" />
        <path d="M40 54L60 30" stroke="#d2491e" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="40" cy="86" r="14" fill="#53627a" />
        <path d="M40 86L49 77" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* the bulb, dark */}
      <g transform="translate(312 116)">
        <circle cy="0" r="25" fill="#c9d6dc" opacity=".85" />
        <path d="M-8 18L-6 0L0 8L6 0L8 18" fill="none" stroke="#53627a" strokeWidth="2.5" />
        <rect x="-12" y="21" width="24" height="24" rx="3" fill="#7b8792" />
        <path d="M-12 29H12M-12 37H12" stroke="#53627a" strokeWidth="2" />
        <rect x="-22" y="45" width="44" height="9" rx="3" fill="#33414f" />
      </g>
    </svg>
  );
}

/** A small chip in the cold, and waves that fall on it. */
export function ColdChip() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#12304f" />
      <g fill="none" stroke="#ffd23f" strokeWidth="4" strokeLinecap="round" className="cu-flow">
        <path d="M14 60q9-16 18 0t18 0 18 0" />
      </g>
      <g stroke="#e2b64a" strokeWidth="4">
        <path d="M80 44H72M80 60H72M80 76H72M136 44h8M136 60h8M136 76h8M92 32v-8M108 32v-8M124 32v-8M92 88v8M108 88v8M124 88v8" />
      </g>
      <rect x="80" y="32" width="56" height="56" rx="4" fill="#5d7f9c" />
      <path d="M88 42H128V52H88V62H128V72H88V80H128" fill="none" stroke="#d7ecf8" strokeWidth="3" />
      <g stroke="#bfe6fb" strokeWidth="3" strokeLinecap="round">
        <path d="M172 26v22M162.500 31.500l19 11M181.500 31.500l-19 11" />
        <path d="M172 76v18M164.200 80.500l15.600 9M179.800 80.500l-15.600 9" />
      </g>
    </svg>
  );
}

/** Two pads on the skin and the beat they pick up. */
export function Heart() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#ffe3da" />
      <path d="M22 120V74Q24 50 48 46L62 42V28H88V42L102 46Q126 50 128 74V120Z" fill="#c98a5e" />
      <path
        d="M86 88C70 76 66 66 73 60Q81 55 86 64Q91 55 99 60C106 66 102 76 86 88Z"
        fill="#d2322d"
        className="cu-glow"
      />
      <g fill="none" stroke="#33414f" strokeWidth="3">
        <path d="M50 66C70 92 120 118 146 92M108 62C124 62 134 72 146 78" />
      </g>
      {[
        [50, 64],
        [108, 62],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="7" fill="#fff" stroke="#33414f" strokeWidth="3" />
      ))}
      <rect x="138" y="24" width="54" height="76" rx="6" fill="#26323d" />
      <rect x="143" y="32" width="44" height="40" rx="2" fill="#0d3b2e" />
      <path
        d="M144 54h9l3-5 3 5h4l4-16 5 24 4-8h11"
        fill="none"
        stroke="#7df0b0"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="152" cy="86" r="5" fill="#7b8792" />
      <circle cx="168" cy="86" r="5" fill="#7b8792" />
    </svg>
  );
}

/** Rain on a zinc roof, with a scratch down to the iron. */
export function Roof() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#7693a6" />
      <g stroke="#dcefff" strokeWidth="3" strokeLinecap="round" className="cu-heat" opacity=".9">
        <path d="M40 8l-5 14M70 14l-5 14M104 6l-5 14M136 12l-5 14M168 8l-5 14M54 32l-4 10M120 30l-4 10" />
      </g>
      <path d="M30 48H170L192 96H8Z" fill="#c9d3da" />
      <g stroke="#98a7b2" strokeWidth="4">
        <path d="M44 48L28 96M58 48L48 96M72 48L68 96M86 48L88 96M100 48L108 96M114 48L128 96M128 48L148 96M142 48L168 96M156 48L186 96" />
      </g>
      <path d="M84 60L108 74L98 78L124 88" fill="none" stroke="#a3491f" strokeWidth="6" />
      <ellipse cx="103" cy="76" rx="26" ry="13" fill="#8fd0f2" opacity=".55" />
      <rect x="16" y="96" width="168" height="24" fill="#efe2c4" />
      <rect x="86" y="102" width="26" height="18" fill="#8a5a34" />
    </svg>
  );
}
