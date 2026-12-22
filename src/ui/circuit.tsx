/**
 * Shared circuit controls (sheets 32–37): a centre-zero galvanometer dial, a plug-type resistance
 * box, the jockey strip along a bridge or potentiometer wire, a zoomed scale under the jockey, a
 * key switch and a wiring board (tap two terminals to join them). Words come in as props; state is
 * read through getters so the needle moves without React re-rendering. Styles in lab.css.
 */
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { RepeatButton } from './RepeatButton';

// ---------------- galvanometer dial ----------------

/** Centre-zero dial, 30–0–30 over ±SWEEP°; `needle()` in divisions, read every animation frame. */
/** half the dial's sweep, degrees: wide enough that the digits 30 20 10 0 do not touch */
const SWEEP = 62;

export function GalvoDial({ needle, label }: { needle: () => number; label: string }) {
  const hand = useRef<SVGLineElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const d = Math.max(-33, Math.min(33, needle()));
      hand.current?.setAttribute('transform', `rotate(${(d / 30) * SWEEP} 80 92)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [needle]);
  const ticks = [];
  for (let d = -30; d <= 30; d++) {
    const a = ((d / 30) * SWEEP - 90) * (Math.PI / 180);
    const long = d % 10 === 0;
    const r0 = long ? 60 : d % 5 === 0 ? 66 : 70;
    ticks.push(
      <line
        key={d}
        x1={80 + Math.cos(a) * r0}
        y1={92 + Math.sin(a) * r0}
        x2={80 + Math.cos(a) * 76}
        y2={92 + Math.sin(a) * 76}
        stroke="#1e2a3a"
        strokeWidth={long ? 2.4 : 1.2}
      />,
    );
    if (long)
      ticks.push(
        <text
          key={'t' + d}
          x={80 + Math.cos(a) * 47}
          y={92 + Math.sin(a) * 47 + 5}
          textAnchor="middle"
          className="galvo-digit"
        >
          {Math.abs(d)}
        </text>,
      );
  }
  return (
    <svg
      className="galvo-dial"
      viewBox="0 0 160 100"
      role="img"
      aria-label={label}
      data-testid="galvo-dial"
    >
      <rect x="1" y="1" width="158" height="98" rx="10" fill="#fbfbf7" stroke="#33414f" />
      {ticks}
      <line
        ref={hand}
        x1="80"
        y1="92"
        x2="80"
        y2="20"
        stroke="#d8362f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="80" cy="92" r="5" fill="#33414f" />
    </svg>
  );
}

// ---------------- plug-type resistance box ----------------

/** One button per coil: pull the plug out (adds the coil) or push it in. State in words, not colour. */
export function PlugBox(props: {
  coils: readonly number[];
  out: readonly boolean[];
  onToggle: (i: number, out: boolean) => void;
  outWord: string;
  inWord: string;
  disabled?: boolean;
}) {
  return (
    <div className="plug-box" role="group">
      {props.coils.map((c, i) => {
        const out = props.out[i]!;
        return (
          <button
            key={i}
            className={'plug' + (out ? ' out' : '')}
            aria-pressed={out}
            data-testid={`plug-${i}`}
            disabled={props.disabled}
            onClick={() => props.onToggle(i, !out)}
          >
            <span className="plug-value">{c}</span>
            <span className="plug-state">
              {out ? '○' : '●'} {out ? props.outWord : props.inWord}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ---------------- key switch ----------------

/** A key: open (gap) or closed (plug in), with the state in a word and a symbol. */
export function KeySwitch(props: {
  name: ReactNode;
  closed: boolean;
  onToggle: () => void;
  openWord: string;
  closedWord: string;
  testId: string;
  note?: ReactNode;
  /** a note for each state: both are laid out (one hidden), so the key keeps one height and
   * what is under it does not jump when it is toggled */
  notes?: { open: ReactNode; closed: ReactNode };
}) {
  return (
    <button
      className={'btn key-switch' + (props.closed ? ' closed' : '')}
      aria-pressed={props.closed}
      data-testid={props.testId}
      onClick={props.onToggle}
    >
      <span className="key-name">{props.name}</span>
      <span className="key-icon" aria-hidden>
        {props.closed ? '─●─' : '─ ○ ─'}
      </span>
      <span className="key-state">{props.closed ? props.closedWord : props.openWord}</span>
      {props.notes ? (
        <small className="key-note key-notes">
          <span className={props.closed ? 'off' : undefined}>{props.notes.open}</span>
          <span className={props.closed ? undefined : 'off'}>{props.notes.closed}</span>
        </small>
      ) : (
        props.note && <small className="key-note">{props.note}</small>
      )}
    </button>
  );
}

// ---------------- jockey strip ----------------

/**
 * The wire from 0 to `length` cm: a finger down touches the jockey to the wire there; moving the
 * finger while down drags it along (as on the real wire); nudge buttons move it lifted, and Tap
 * touches it where it is. With `rows` > 1 the wire is drawn as that many lengths joined at
 * alternate ends (a potentiometer's zig-zag wires): row 1 runs left to right, row 2 back.
 */
export function JockeyStrip(props: {
  x: number;
  pressed: boolean;
  length?: number;
  rows?: number;
  onDown: (x: number) => void;
  onMove: (x: number) => void;
  onUp: () => void;
  onNudge: (dx: number) => void;
  onTap: () => void;
  labels: {
    strip: string;
    tap: string;
    left: string;
    right: string;
    fineLeft: string;
    fineRight: string;
    down: string;
    up: string;
  };
}) {
  const L = props.length ?? 100;
  const rows = Math.max(1, props.rows ?? 1);
  const per = L / rows;
  /** which row holds x (the end of a row belongs to it) */
  const rowOf = (x: number) => Math.min(rows - 1, Math.max(0, Math.ceil(x / per) - 1));
  const jRow = rowOf(props.x);
  return (
    <div className={'jockey-strip' + (rows > 1 ? ' multi' : '')}>
      {Array.from({ length: rows }, (_, i) => (
        <StripRow
          key={i}
          from={i * per}
          per={per}
          reversed={i % 2 === 1}
          x={jRow === i ? props.x : null}
          pressed={props.pressed}
          total={L}
          single={rows === 1}
          label={rows === 1 ? props.labels.strip : `${props.labels.strip} ${i + 1}`}
          testId={rows === 1 ? 'jockey-strip' : `jockey-strip-${i + 1}`}
          onDown={props.onDown}
          onMove={props.onMove}
          onUp={props.onUp}
          onNudge={props.onNudge}
          onTap={props.onTap}
        />
      ))}
      <div className="jstrip-row">
        <RepeatButton
          className="nudge"
          label={props.labels.left}
          testId="nudge-left"
          onStep={() => props.onNudge(-1)}
        >
          ◀◀
        </RepeatButton>
        <RepeatButton
          className="nudge"
          label={props.labels.fineLeft}
          testId="nudge-fine-left"
          onStep={() => props.onNudge(-0.1)}
        >
          ◀
        </RepeatButton>
        <button className="btn primary tap-btn" data-testid="jockey-tap" onClick={props.onTap}>
          👆 {props.labels.tap}
        </button>
        <RepeatButton
          className="nudge"
          label={props.labels.fineRight}
          testId="nudge-fine-right"
          onStep={() => props.onNudge(0.1)}
        >
          ▶
        </RepeatButton>
        <RepeatButton
          className="nudge"
          label={props.labels.right}
          testId="nudge-right"
          onStep={() => props.onNudge(1)}
        >
          ▶▶
        </RepeatButton>
      </div>
      <p className="jstrip-state small" data-testid="jockey-state">
        {props.pressed ? props.labels.down : props.labels.up}
      </p>
    </div>
  );
}

/** One length of the wire, `from` … `from + per` cm (right to left when reversed). */
function StripRow(props: {
  from: number;
  per: number;
  reversed: boolean;
  /** the jockey, when it is on this row */
  x: number | null;
  pressed: boolean;
  total: number;
  single: boolean;
  label: string;
  testId: string;
  onDown: (x: number) => void;
  onMove: (x: number) => void;
  onUp: () => void;
  onNudge: (dx: number) => void;
  onTap: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const down = useRef(false);
  const { from, per, reversed } = props;
  /** share of the bar's width from its left edge at cm c */
  const at = (c: number) => (reversed ? 1 - (c - from) / per : (c - from) / per);
  const xAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = bar.current!.getBoundingClientRect();
    let f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    if (reversed) f = 1 - f;
    return Math.round((from + f * per) * 10) / 10;
  };
  // arrows move the jockey along the wire: on a reversed row "right" is towards A
  const dir = reversed ? -1 : 1;
  const ticks = [];
  const step = per <= 100 ? 10 : per / 10;
  for (let c = from; c <= from + per + 1e-9; c += step)
    ticks.push(
      <span key={c} className="jstrip-tick" style={{ left: `${at(c) * 100}%` }}>
        {Math.round(c)}
      </span>,
    );
  return (
    <div
      ref={bar}
      className={'jstrip-bar' + (reversed ? ' reversed' : '')}
      role="slider"
      aria-label={props.label}
      aria-valuemin={props.single ? 0 : from}
      aria-valuemax={props.single ? props.total : from + per}
      aria-valuenow={props.x ?? undefined}
      tabIndex={0}
      data-testid={props.testId}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        down.current = true;
        props.onDown(xAt(e));
      }}
      onPointerMove={(e) => {
        if (down.current) props.onMove(xAt(e));
      }}
      onPointerUp={() => {
        down.current = false;
        props.onUp();
      }}
      onPointerCancel={() => {
        if (!down.current) return;
        down.current = false;
        props.onUp();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') props.onNudge(-0.1 * dir);
        if (e.key === 'ArrowRight') props.onNudge(0.1 * dir);
        if (e.key === 'Enter' || e.key === ' ') props.onTap();
      }}
    >
      <div className="jstrip-wire" />
      {ticks}
      {props.x !== null && (
        <div
          className={'jstrip-jockey' + (props.pressed ? ' down' : '')}
          style={{ left: `${at(props.x) * 100}%` }}
          aria-hidden
        >
          {props.pressed ? '▼' : '▽'}
        </div>
      )}
    </div>
  );
}

// ---------------- zoomed scale ----------------

/** The scale ±`half` cm around x, mm ticks and cm digits, with the jockey's edge in the middle. */
export function ScaleZoom({
  x,
  label,
  half = 2.5,
  max = 100,
  reversed = false,
}: {
  x: number;
  label: string;
  half?: number;
  /** the scale's end, cm */
  max?: number;
  /** the scale runs right to left here (a potentiometer's return wire) */
  reversed?: boolean;
}) {
  const W = 300;
  const H = 54;
  const px = (cm: number) => W / 2 + ((reversed ? x - cm : cm - x) / (2 * half)) * W;
  const marks = [];
  const from = Math.ceil((x - half) * 10);
  const to = Math.floor((x + half) * 10);
  for (let mm = from; mm <= to; mm++) {
    if (mm < 0 || mm > max * 10) continue;
    const cm = mm % 10 === 0;
    const five = mm % 5 === 0;
    marks.push(
      <line
        key={mm}
        x1={px(mm / 10)}
        x2={px(mm / 10)}
        y1={0}
        y2={cm ? 24 : five ? 17 : 11}
        stroke="#1e2a3a"
        strokeWidth={cm ? 2 : 1}
      />,
    );
    if (cm)
      marks.push(
        <text key={'t' + mm} x={px(mm / 10)} y={44} textAnchor="middle" className="scale-digit">
          {mm / 10}
        </text>,
      );
  }
  return (
    <svg
      className="scale-zoom"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={label}
      data-testid="scale-zoom"
    >
      <rect x="0" y="0" width={W} height={H} fill="#f6f1e2" stroke="#9aa6b2" />
      {marks}
      <path d={`M ${W / 2} 30 l -6 -12 l 12 0 z`} fill="#d8362f" />
      <line x1={W / 2} x2={W / 2} y1={0} y2={30} stroke="#d8362f" strokeWidth={1.5} />
    </svg>
  );
}

// ---------------- wiring board ----------------

export interface BoardTerminal {
  id: string;
  x: number;
  y: number;
  /** spoken name, e.g. "cell +" */
  name: string;
  /** a symbol drawn beside it (+, −, A, B, O) */
  mark?: string;
}

/**
 * The circuit drawn as a diagram: tap one terminal, then another, to join them with a wire. The
 * selected terminal gets a ring and a dashed halo (not colour alone).
 */
export function WiringBoard(props: {
  width: number;
  height: number;
  terminals: readonly BoardTerminal[];
  wires: readonly { a: string; b: string }[];
  selected: string | null;
  onTap: (id: string) => void;
  label: string;
  children: ReactNode;
}) {
  const at = new Map(props.terminals.map((t) => [t.id, t]));
  return (
    <svg
      className="wiring-board"
      viewBox={`0 0 ${props.width} ${props.height}`}
      // never drawn so small that a terminal (46 units) is under 44 px: the overlay scrolls instead
      style={{ minHeight: Math.ceil((props.height * 44) / 46) }}
      role="group"
      aria-label={props.label}
      data-testid="wiring-board"
    >
      {props.children}
      {props.wires.map((w, i) => {
        const a = at.get(w.a);
        const b = at.get(w.b);
        if (!a || !b) return null;
        const mx = (a.x + b.x) / 2;
        const my = Math.min(a.y, b.y) - 18 - 0.08 * Math.hypot(a.x - b.x, a.y - b.y);
        return (
          <path
            key={i}
            d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
            fill="none"
            stroke={['#c0392b', '#1f2d3d', '#2d6cdf'][i % 3]}
            strokeWidth={3}
            strokeLinecap="round"
            data-testid={`wire-${w.a}-${w.b}`}
          />
        );
      })}
      {props.terminals.map((t) => {
        const sel = props.selected === t.id;
        return (
          <g
            key={t.id}
            role="button"
            aria-label={t.name}
            aria-pressed={sel}
            tabIndex={0}
            data-testid={`term-${t.id}`}
            className={'terminal' + (sel ? ' selected' : '')}
            onClick={() => props.onTap(t.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') props.onTap(t.id);
            }}
          >
            <circle cx={t.x} cy={t.y} r={23} fill="transparent" />
            {sel && (
              <circle
                cx={t.x}
                cy={t.y}
                r={15}
                fill="none"
                stroke="#d55e00"
                strokeWidth={3}
                strokeDasharray="4 3"
              />
            )}
            <circle cx={t.x} cy={t.y} r={7} fill="#d1aa4a" stroke="#5a4a1a" strokeWidth={2} />
            {t.mark && (
              <text x={t.x + 11} y={t.y - 9} className="term-mark">
                {t.mark}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ---------------- analogue meters (sheet 32) ----------------

/**
 * A moving-coil meter's whole dial: 0 at the left, full scale at the right over 90°, numbers at
 * 0, half and full scale of the range in use. `needle()` is a share of full scale, read every
 * animation frame (or fixed, for the needle "as seen").
 */
export function MeterDial({
  needle,
  fullScale,
  unit,
  label,
}: {
  needle: () => number;
  fullScale: number;
  unit: string;
  label: string;
}) {
  const hand = useRef<SVGLineElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const n = Math.max(-0.05, Math.min(1.05, needle()));
      hand.current?.setAttribute('transform', `rotate(${(n - 0.5) * 90} 75 88)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [needle]);
  const ticks = [];
  for (let d = 0; d <= 20; d++) {
    const a = ((d / 20 - 0.5) * 90 - 90) * (Math.PI / 180);
    const long = d % 10 === 0;
    const r0 = long ? 56 : d % 2 === 0 ? 62 : 66;
    ticks.push(
      <line
        key={d}
        x1={75 + Math.cos(a) * r0}
        y1={88 + Math.sin(a) * r0}
        x2={75 + Math.cos(a) * 70}
        y2={88 + Math.sin(a) * 70}
        stroke="#1e2a3a"
        strokeWidth={long ? 2.2 : 1}
      />,
    );
    if (long)
      ticks.push(
        <text
          key={'t' + d}
          x={75 + Math.cos(a) * 44}
          y={88 + Math.sin(a) * 44 + 4}
          textAnchor="middle"
          className="galvo-digit"
        >
          {(fullScale * d) / 20}
        </text>,
      );
  }
  return (
    <svg className="meter-dial" viewBox="0 0 150 100" role="img" aria-label={label}>
      <rect x="1" y="1" width="148" height="98" rx="8" fill="#fbfbf7" stroke="#33414f" />
      {ticks}
      <text x="75" y="70" textAnchor="middle" className="meter-unit">
        {unit}
      </text>
      <line ref={hand} x1="75" y1="88" x2="75" y2="20" stroke="#d8362f" strokeWidth="2" />
      <circle cx="75" cy="88" r="4" fill="#33414f" />
    </svg>
  );
}

/**
 * The meter's scale magnified around the needle (straightened): a mark for every division,
 * numbers every five divisions, the needle in the middle. Reading to half a division is what
 * the sheet asks of an analogue meter.
 */
export function MeterZoom({
  value,
  fullScale,
  divisions,
  unit,
  label,
  half = 8,
  width = 300,
  major = 5,
  edgeLabels = true,
}: {
  /** numbers at the strip's ends too (anchored inside); off for narrow strips, where an end
   * number would run into its neighbour */
  edgeLabels?: boolean;
  /** divisions between labelled (long) ticks */
  major?: number;
  /** the strip's width in px (a narrow one shows fewer divisions at the same size) */
  width?: number;
  /** what the needle shows, in the meter's unit */
  value: number;
  fullScale: number;
  divisions: number;
  unit: string;
  label: string;
  /** divisions shown each side of the needle */
  half?: number;
}) {
  const W = width;
  const H = 54;
  const div = fullScale / divisions;
  const at = value / div;
  const px = (d: number) => W / 2 + ((d - at) / (2 * half)) * W;
  const marks = [];
  for (let d = Math.ceil(at - half); d <= Math.floor(at + half); d++) {
    if (d < 0 || d > divisions) continue;
    const five = d % major === 0;
    marks.push(
      <line
        key={d}
        x1={px(d)}
        x2={px(d)}
        y1={0}
        y2={five ? 24 : 13}
        stroke="#1e2a3a"
        strokeWidth={five ? 2 : 1}
      />,
    );
    if (five && (edgeLabels || (px(d) >= 12 && px(d) <= W - 12))) {
      // a number at an edge is anchored inside the strip, so it is never cut
      const x = px(d);
      const anchor = x < 16 ? 'start' : x > W - 16 ? 'end' : 'middle';
      marks.push(
        <text
          key={'t' + d}
          x={anchor === 'start' ? Math.max(x, 3) : anchor === 'end' ? Math.min(x, W - 3) : x}
          y={44}
          textAnchor={anchor}
          className="scale-digit"
        >
          {Number((d * div).toPrecision(4))}
        </text>,
      );
    }
  }
  return (
    <svg
      className="meter-zoom"
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label={label}
    >
      <rect x="0" y="0" width={W} height={H} fill="#f6f1e2" stroke="#9aa6b2" />
      {marks}
      {unit && (
        <>
          <rect x={W - 34} y={1} width={33} height={17} fill="#f6f1e2" />
          <text x={W - 5} y={14} textAnchor="end" className="meter-unit">
            {unit}
          </text>
        </>
      )}
      <path d={`M ${W / 2} 30 l -6 -12 l 12 0 z`} fill="#d8362f" />
      <line x1={W / 2} x2={W / 2} y1={0} y2={30} stroke="#d8362f" strokeWidth={1.5} />
    </svg>
  );
}
