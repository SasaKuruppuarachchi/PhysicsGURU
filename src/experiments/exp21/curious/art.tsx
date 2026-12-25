/** Small pictures for the "Still curious?" pages of Experiments 21(i) and 21(ii): no words in them. */
const box = (w: number, h: number) => ({
  viewBox: `0 0 ${w} ${h}`,
  'aria-hidden': true as const,
  preserveAspectRatio: 'xMidYMid slice',
});
const RAINBOW = ['#e23b2e', '#f28c1e', '#f7d21e', '#3fae5a', '#2f7fd0', '#6a45b5'];

/** The Sun, its light spread into colours, and the dark lines in them. */
export function SunSpectrum() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <radialGradient id="cu21-sun">
          <stop offset="0" stopColor="#fff7c9" />
          <stop offset=".6" stopColor="#ffd23f" />
          <stop offset="1" stopColor="#ff8f1f" />
        </radialGradient>
        <linearGradient id="cu21-band">
          {[
            '#5a1ec0',
            '#2f3cff',
            '#00c8eb',
            '#1fd545',
            '#ffe100',
            '#ff8c00',
            '#e8210e',
            '#7d0a00',
          ].map((c, i) => (
            <stop key={c} offset={i / 7} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="#0d1b33" />
      <g fill="#fff">
        {[
          [30, 40],
          [92, 24],
          [142, 58],
          [262, 30],
          [318, 62],
          [372, 26],
          [54, 92],
          [350, 104],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.6" />
        ))}
      </g>
      <g className="cu-sun">
        <circle cx="200" cy="76" r="62" fill="#ff9d2e" opacity=".25" />
        <circle cx="200" cy="76" r="47" fill="url(#cu21-sun)" />
      </g>
      <path d="M200 112L74 158H326Z" fill="#fff" opacity=".16" />
      <rect x="66" y="154" width="268" height="46" rx="6" fill="url(#cu21-band)" />
      <g stroke="#0d1b33" strokeWidth="2.4">
        {[78, 98, 138, 172, 174, 182, 234, 296].map((x) => (
          <path key={x} d={`M${x} 154V200`} />
        ))}
      </g>
    </svg>
  );
}

/** A car's light goes into a corner of the reflector and straight back. */
export function Reflector() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#1c2b44" />
      <rect y="98" width="200" height="22" fill="#33414f" />
      <g>
        <rect x="6" y="62" width="58" height="30" rx="8" fill="#4d8fc2" />
        <path d="M14 62L24 44H48L58 62Z" fill="#a9d4ea" />
        <circle cx="20" cy="94" r="9" fill="#10161d" />
        <circle cx="50" cy="94" r="9" fill="#10161d" />
        <circle cx="64" cy="72" r="5" fill="#fff3b8" />
      </g>
      <path d="M138 24L174 60L138 96" fill="none" stroke="#c0392b" strokeWidth="12" />
      <path d="M138 24L174 60L138 96" fill="none" stroke="#ffd0c8" strokeWidth="2.5" />
      <g fill="none" stroke="#ffd23f" strokeWidth="4" className="cu-flow">
        <path d="M70 48H162" />
        <path d="M162 48V72" />
        <path d="M162 72H70" />
      </g>
      <path d="M92 65L80 72L92 79" fill="none" stroke="#ffd23f" strokeWidth="4" />
    </svg>
  );
}

/** A sextant against the evening sea. */
export function Sextant() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#f9c98a" />
      <circle cx="160" cy="30" r="13" fill="#fff0b0" />
      <rect y="84" width="200" height="36" fill="#23708f" />
      <g fill="none" stroke="#8a5a1c" strokeLinecap="round">
        <path d="M98 14L58 90M98 14L138 90" strokeWidth="7" />
        <path d="M55 88Q98 118 141 88" strokeWidth="11" />
        <path d="M98 14L112 100" strokeWidth="5" stroke="#4c5866" />
      </g>
      <g stroke="#fff3d0" strokeWidth="2">
        {[62, 71, 80, 89, 98, 107, 116, 125, 134].map((x) => (
          <path key={x} d={`M${x} ${90 + 13 * (1 - ((x - 98) / 43) ** 2)}v8`} />
        ))}
      </g>
      <path d="M86 20L108 10" stroke="#e4f6ff" strokeWidth="7" />
      <path d="M160 30L98 16L72 56" fill="none" stroke="#e2562c" strokeWidth="3" />
      <rect
        x="112"
        y="44"
        width="40"
        height="11"
        rx="4"
        fill="#33414f"
        transform="rotate(-8 132 50)"
      />
    </svg>
  );
}

/** A laser shines on the arm of an atomic force microscope; the tip feels the atoms. */
export function AtomArm() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#e9eef8" />
      <g fill="#4a7fc0">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={12 + i * 22} cy={i === 5 ? 92 : 104} r="12" />
        ))}
      </g>
      <g fill="#ffffff" opacity=".45">
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={8 + i * 22} cy={(i === 5 ? 92 : 104) - 4} r="3.5" />
        ))}
      </g>
      <path d="M14 42L132 60L130 68L12 52Z" fill="#53627a" />
      <path d="M114 64H132L122 80Z" fill="#33414f" />
      <path d="M66 0L118 57L176 12" fill="none" stroke="#e03131" strokeWidth="4" />
      <rect
        x="164"
        y="2"
        width="28"
        height="18"
        rx="3"
        fill="#33414f"
        transform="rotate(38 178 11)"
      />
    </svg>
  );
}

/** Sun behind, rain in front: the bow stands round the shadow of the head. */
export function Rainbow() {
  return (
    <svg {...box(400, 220)}>
      <defs>
        <linearGradient id="cu21-rain" x2="0" y2="1">
          <stop offset="0" stopColor="#5d7f9c" />
          <stop offset="1" stopColor="#b9d3df" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#cu21-rain)" />
      <g stroke="#e5f3fa" strokeWidth="2" strokeLinecap="round" opacity=".55">
        {Array.from({ length: 26 }, (_, i) => (
          <path key={i} d={`M${(i * 53) % 400} ${(i * 37) % 130}l-4 13`} />
        ))}
      </g>
      <g fill="none" strokeWidth="8">
        {RAINBOW.map((c, i) => (
          <circle key={c} cx="200" cy="196" r={142 - i * 8} stroke={c} opacity=".9" />
        ))}
      </g>
      <path d="M0 158Q100 138 200 152T400 146V220H0Z" fill="#4d9a4a" />
      <path d="M0 184Q130 166 260 182T400 178V220H0Z" fill="#3a7f3d" />
      {/* somebody seen from behind, with the shadow in front */}
      <ellipse cx="200" cy="176" rx="7" ry="13" fill="#22512a" />
      <g>
        <path d="M186 220V202Q186 192 200 192T214 202V220Z" fill="#d9482b" />
        <circle cx="200" cy="184" r="9" fill="#2b1c14" />
      </g>
    </svg>
  );
}

/** Light goes round inside a cut diamond and comes out in colours. */
export function Diamond() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#1d2440" />
      <path d="M52 40L72 20H128L148 40L100 106Z" fill="#cfeaf8" />
      <path
        d="M52 40H148M72 20L84 40L100 20L116 40L128 20M84 40L100 106L116 40"
        fill="none"
        stroke="#7fb4d0"
        strokeWidth="2"
      />
      <path d="M96 0L92 20L70 64L128 68L112 20" fill="none" stroke="#ffd23f" strokeWidth="3.5" />
      <g strokeWidth="3" strokeLinecap="round">
        {RAINBOW.map((c, i) => (
          <path key={c} d={`M112 20L${116 + i * 9} 2`} stroke={c} />
        ))}
      </g>
      <g fill="#fff" className="cu-glow">
        <path d="M40 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
        <path d="M160 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
      </g>
    </svg>
  );
}

/** A piece of sky seems to lie on the hot road. */
export function HotRoad() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="66" fill="#8fd0ef" />
      <circle cx="160" cy="20" r="12" fill="#ffd23f" />
      <rect y="62" width="200" height="58" fill="#d9b066" />
      <path d="M88 64H112L170 120H30Z" fill="#59636e" />
      <path d="M100 86V94M100 102V116" stroke="#fff" strokeWidth="3" />
      <path d="M84 70Q100 66 117 70T122 76Q100 81 78 76T84 70Z" fill="#a9e0f7" />
      <g transform="translate(91 50)">
        <rect width="18" height="13" rx="3" fill="#d9482b" />
        <rect x="3" y="2" width="12" height="5" fill="#cfeaf8" />
      </g>
      <g className="cu-heat" fill="none" stroke="#e8743a" strokeWidth="2.5" strokeLinecap="round">
        <path d="M64 88c-5-6 5-11 0-17" />
        <path d="M138 88c-5-6 5-11 0-17" />
      </g>
    </svg>
  );
}

/** A drop of juice on the glass of a refractometer bends the light. */
export function JuiceDrop() {
  return (
    <svg {...box(200, 120)}>
      <rect width="200" height="120" fill="#fdf0dc" />
      <path d="M22 26Q44 6 62 28Q72 56 44 64Q16 58 22 26Z" fill="#f28c1e" />
      <path d="M44 16Q46 6 56 6Q54 14 44 16Z" fill="#3a8f3f" />
      <path d="M76 86H156L128 50H92Z" fill="#a9d4ea" stroke="#4d8fb4" strokeWidth="2" />
      <path d="M96 48Q110 32 124 48Z" fill="#f2a93a" />
      <rect x="150" y="70" width="44" height="22" rx="6" fill="#33414f" />
      <path d="M66 98L104 58L112 46" fill="none" stroke="#e03131" strokeWidth="3.5" />
      <path d="M112 46L152 80" fill="none" stroke="#e03131" strokeWidth="3.5" />
      <path
        d="M62 44Q80 34 94 44"
        fill="none"
        stroke="#f2a93a"
        strokeWidth="3"
        strokeDasharray="4 5"
      />
    </svg>
  );
}
