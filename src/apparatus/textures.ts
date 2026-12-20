/**
 * Canvas textures generated in code. DIGITS AND TICKS ONLY — never words: all language text is
 * HTML (Sinhala needs the browser's shaper). Generated once and cached.
 */
import * as THREE from 'three';
import type { ThermometerSpec } from '../sim/instruments';

const DIGIT_FONT = '"Noto Sans", system-ui, sans-serif';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ---------------- thermometer scale ----------------

export interface ScaleTile {
  texture: THREE.CanvasTexture;
  /** temperature at the bottom and top edge of the tile */
  from: number;
  to: number;
}

export interface ScaleStyle {
  /** pixels per division */
  pxPerDiv: number;
  /** divisions per tile */
  divsPerTile: number;
  /** a long tick + label every N divisions */
  labelEvery: number;
  /** a medium tick every N divisions */
  midEvery: number;
  width: number;
}

export function scaleStyleFor(spec: ThermometerSpec): ScaleStyle {
  if (spec.division <= 0.1)
    return { pxPerDiv: 20, divsPerTile: 100, labelEvery: 10, midEvery: 5, width: 256 };
  // 0.2 °C: 600 divisions, so smaller tiles keep the textures ≈ 7 MB; a label every 2 °C
  if (spec.division <= 0.2)
    return { pxPerDiv: 16, divsPerTile: 120, labelEvery: 10, midEvery: 5, width: 192 };
  return { pxPerDiv: 36, divsPerTile: 40, labelEvery: 10, midEvery: 2, width: 256 };
}

const scaleCache = new Map<string, ScaleTile[]>();

/**
 * The scale strip is split into tiles so each texture stays ≤ 2048 px tall (cheap phones) while a
 * zoomed view still shows crisp 0.1 °C ticks. Ticks run from the left edge to the middle (the
 * thread sits in front of them); numbers are on the right.
 */
export function thermometerScaleTiles(spec: ThermometerSpec): ScaleTile[] {
  const key = `${spec.id}`;
  const cached = scaleCache.get(key);
  if (cached) return cached;
  const st = scaleStyleFor(spec);
  const totalDivs = Math.round((spec.max - spec.min) / spec.division);
  const tiles: ScaleTile[] = [];
  for (let d0 = 0; d0 < totalDivs; d0 += st.divsPerTile) {
    const divs = Math.min(st.divsPerTile, totalDivs - d0);
    const h = divs * st.pxPerDiv;
    const [c, ctx] = canvas(st.width, h);
    ctx.fillStyle = '#fbfbf7';
    ctx.fillRect(0, 0, st.width, h);
    ctx.fillStyle = '#1e2a3a';
    ctx.strokeStyle = '#1e2a3a';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const fontPx = Math.round(st.pxPerDiv * (spec.division <= 0.1 ? 3.2 : 2.0));
    ctx.font = `700 ${fontPx}px ${DIGIT_FONT}`;
    // include one division beyond each edge so labels cut at a tile boundary appear on both tiles
    for (let i = -st.labelEvery; i <= divs + st.labelEvery; i++) {
      const div = d0 + i;
      if (div < 0 || div > totalDivs) continue;
      const y = h - i * st.pxPerDiv;
      const long = div % st.labelEvery === 0;
      const mid = !long && div % st.midEvery === 0;
      const len = long ? st.width * 0.5 : mid ? st.width * 0.36 : st.width * 0.24;
      ctx.lineWidth = long ? 4 : 2.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(len, y);
      ctx.stroke();
      if (long) {
        const value = spec.min + div * spec.division;
        ctx.fillText(String(Math.round(value)), st.width * 0.56, y);
      }
    }
    tiles.push({
      texture: toTexture(c),
      from: spec.min + d0 * spec.division,
      to: spec.min + (d0 + divs) * spec.division,
    });
  }
  scaleCache.set(key, tiles);
  return tiles;
}

// ---------------- stopwatch face ----------------

let stopwatchFace: THREE.CanvasTexture | null = null;

export function stopwatchFaceTexture(): THREE.CanvasTexture {
  if (stopwatchFace) return stopwatchFace;
  const s = 512;
  const [c, ctx] = canvas(s, s);
  const r = s / 2;
  ctx.fillStyle = '#fbfbf7';
  ctx.beginPath();
  ctx.arc(r, r, r - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 44px ${DIGIT_FONT}`;
  for (let i = 0; i < 300; i++) {
    // 0.2 s ticks, longer each second, label every 5 s
    const a = (i / 300) * Math.PI * 2 - Math.PI / 2;
    const sec = i % 5 === 0;
    const five = i % 25 === 0;
    const r1 = r - 10;
    const r0 = five ? r - 52 : sec ? r - 34 : r - 22;
    ctx.lineWidth = five ? 5 : sec ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(r + Math.cos(a) * r0, r + Math.sin(a) * r0);
    ctx.lineTo(r + Math.cos(a) * r1, r + Math.sin(a) * r1);
    ctx.stroke();
    if (five) {
      const label = String((i / 5) % 60 === 0 ? 60 : i / 5);
      ctx.fillText(label, r + Math.cos(a) * (r - 90), r + Math.sin(a) * (r - 90));
    }
  }
  stopwatchFace = toTexture(c);
  return stopwatchFace;
}

// ---------------- balance beam markings ----------------

const beamCache = new Map<string, THREE.CanvasTexture>();

/** Notches and numbers for one beam: `positions` notches, labelled with `labelStep` units. */
export function beamTexture(
  positions: number,
  labelEvery: number,
  labelValue: (i: number) => string,
): THREE.CanvasTexture {
  const key = `${positions}:${labelEvery}:${labelValue(labelEvery)}`;
  const hit = beamCache.get(key);
  if (hit) return hit;
  const w = 2048;
  const h = 96;
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = '#e8edf1';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `700 40px ${DIGIT_FONT}`;
  const margin = 40;
  for (let i = 0; i < positions; i++) {
    const x = margin + (i / (positions - 1)) * (w - 2 * margin);
    const labelled = i % labelEvery === 0;
    ctx.lineWidth = labelled ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, labelled ? 40 : 22);
    ctx.stroke();
    if (labelled) ctx.fillText(labelValue(i), x, 44);
  }
  const t = toTexture(c);
  beamCache.set(key, t);
  return t;
}

// ---------------- soft round sprite (steam, splash) ----------------

let soft: THREE.CanvasTexture | null = null;

export function softSpriteTexture(): THREE.CanvasTexture {
  if (soft) return soft;
  const s = 64;
  const [c, ctx] = canvas(s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  soft = toTexture(c);
  return soft;
}

// ---------------- wire gauze ----------------

let gauze: THREE.CanvasTexture | null = null;

export function gauzeTexture(): THREE.CanvasTexture {
  if (gauze) return gauze;
  const s = 256;
  const [c, ctx] = canvas(s, s);
  ctx.fillStyle = '#8a949e';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#5d6772';
  ctx.lineWidth = 2;
  for (let i = 0; i <= s; i += 12) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, s);
    ctx.moveTo(0, i);
    ctx.lineTo(s, i);
    ctx.stroke();
  }
  ctx.fillStyle = '#e9e4da'; // ceramic centre
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.28, 0, Math.PI * 2);
  ctx.fill();
  gauze = toTexture(c);
  return gauze;
}

let mesh: THREE.CanvasTexture | null = null;

/** Square wire mesh on a transparent background (the wire-gauze stirrer). */
export function wireMeshTexture(): THREE.CanvasTexture {
  if (mesh) return mesh;
  const s = 128;
  const [c, ctx] = canvas(s, s);
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 3;
  for (let i = 4; i < s; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, s);
    ctx.moveTo(0, i);
    ctx.lineTo(s, i);
    ctx.stroke();
  }
  mesh = new THREE.CanvasTexture(c);
  mesh.colorSpace = THREE.SRGBColorSpace;
  return mesh;
}

let frost: THREE.CanvasTexture | null = null;
/** A frosted, speckled film of tiny droplets (dew on a polished wall). No digits or words. */
export function frostTexture(): THREE.CanvasTexture {
  if (frost) return frost;
  const s = 128;
  const [c, ctx] = canvas(s, s);
  ctx.fillStyle = '#dfe8ee';
  ctx.fillRect(0, 0, s, s);
  // deterministic speckle (no Math.random: the same texture every time)
  let x = 12345;
  const rnd = () => (x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 900; i++) {
    const r = 0.6 + rnd() * 1.6;
    ctx.fillStyle = rnd() > 0.5 ? '#ffffff' : '#b9c6cf';
    ctx.beginPath();
    ctx.arc(rnd() * s, rnd() * s, r, 0, Math.PI * 2);
    ctx.fill();
  }
  frost = new THREE.CanvasTexture(c);
  frost.wrapS = frost.wrapT = THREE.RepeatWrapping;
  frost.repeat.set(4, 2);
  frost.colorSpace = THREE.SRGBColorSpace;
  return frost;
}

let shine: THREE.CanvasTexture | null = null;
/**
 * A soft room seen in a polished wall: a warm grey wall, a light ceiling and two bright windows.
 * Used as a reflection map so polished copper shows bright streaks (no digits or words).
 */
export function polishedEnvTexture(): THREE.CanvasTexture {
  if (shine) return shine;
  const w = 256;
  const h = 128;
  const [c, ctx] = canvas(w, h);
  // dark around the horizon so the copper keeps its colour; light ceiling, dark floor
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#e8e2da');
  g.addColorStop(0.35, '#7d6a58');
  g.addColorStop(0.5, '#4a3a2d');
  g.addColorStop(1, '#241a13');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // narrow bright windows all round: a cylinder shows them as vertical streaks of light
  ctx.fillStyle = '#ffffff';
  ctx.filter = 'blur(2px)';
  for (let x = 14; x < w; x += 42) ctx.fillRect(x, 36, 9, 56);
  ctx.filter = 'none';
  shine = new THREE.CanvasTexture(c);
  shine.mapping = THREE.EquirectangularReflectionMapping;
  shine.colorSpace = THREE.SRGBColorSpace;
  return shine;
}

// ---------------- metre bridge scale ----------------

let metreScale: THREE.CanvasTexture | null = null;

/** The bridge's metre scale: mm ticks, cm numbers every 10 cm (digits only). 0 at u = 0. */
export function metreScaleTexture(): THREE.CanvasTexture {
  if (metreScale) return metreScale;
  const W = 4096;
  const H = 72;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#f6f1e2';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  const pad = 6;
  const px = (mm: number) => pad + (mm / 1000) * (W - 2 * pad);
  for (let mm = 0; mm <= 1000; mm++) {
    const cm = mm % 10 === 0;
    const five = mm % 50 === 0;
    const ten = mm % 100 === 0;
    ctx.lineWidth = ten ? 2.4 : cm ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(px(mm), 0);
    ctx.lineTo(px(mm), ten ? 34 : five ? 26 : cm ? 20 : 11);
    ctx.stroke();
  }
  ctx.font = `700 30px ${DIGIT_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let cm = 0; cm <= 100; cm += 10) {
    ctx.textAlign = cm === 0 ? 'left' : cm === 100 ? 'right' : 'center';
    ctx.fillText(String(cm), px(cm * 10), H - 2);
  }
  metreScale = toTexture(c);
  metreScale.anisotropy = 8;
  return metreScale;
}

// ---------------- potentiometer scales ----------------

const potScales = new Map<number, THREE.CanvasTexture>();

/**
 * The scale beside one metre of a potentiometer's zig-zag wire: millimetre ticks and the length
 * from A in cm, so wire `row` (0-based) reads 100·row … 100·(row + 1). Odd rows run back (their
 * numbers grow to the left). Digits only.
 */
export function potScaleTexture(row: number): THREE.CanvasTexture {
  const cached = potScales.get(row);
  if (cached) return cached;
  const W = 4096;
  const H = 72;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#f6f1e2';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  const pad = 6;
  const back = row % 2 === 1;
  const px = (mm: number) => {
    const f = mm / 1000;
    return pad + (back ? 1 - f : f) * (W - 2 * pad);
  };
  for (let mm = 0; mm <= 1000; mm++) {
    const cm = mm % 10 === 0;
    const five = mm % 50 === 0;
    const ten = mm % 100 === 0;
    ctx.lineWidth = ten ? 2.4 : cm ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(px(mm), 0);
    ctx.lineTo(px(mm), ten ? 34 : five ? 26 : cm ? 20 : 11);
    ctx.stroke();
  }
  ctx.font = `700 30px ${DIGIT_FONT}`;
  ctx.textBaseline = 'bottom';
  for (let cm = 0; cm <= 100; cm += 10) {
    const x = px(cm * 10);
    ctx.textAlign = x < W * 0.02 ? 'left' : x > W * 0.98 ? 'right' : 'center';
    ctx.fillText(String(row * 100 + cm), x, H - 2);
  }
  const t = toTexture(c);
  t.anisotropy = 8;
  potScales.set(row, t);
  return t;
}

// ---------------- centre-zero galvanometer dial ----------------

let galvoDial: THREE.CanvasTexture | null = null;

/** Centre-zero dial, 30–0–30 divisions over ±45° (digits only). The pivot is at the bottom centre. */
export function galvoDialTexture(): THREE.CanvasTexture {
  if (galvoDial) return galvoDial;
  const W = 512;
  const H = 288;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#fbfbf7';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H - 24;
  const R = 230;
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 30px ${DIGIT_FONT}`;
  for (let d = -30; d <= 30; d++) {
    const a = (d / 30) * (Math.PI / 4) - Math.PI / 2;
    const long = d % 10 === 0;
    const mid = d % 5 === 0;
    const r0 = R - (long ? 34 : mid ? 24 : 14);
    ctx.lineWidth = long ? 4 : mid ? 2.5 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
    if (long)
      ctx.fillText(String(Math.abs(d)), cx + Math.cos(a) * (R - 58), cy + Math.sin(a) * (R - 58));
  }
  galvoDial = toTexture(c);
  return galvoDial;
}

let meterDial: THREE.CanvasTexture | null = null;
/**
 * Dial of an analogue meter (sheet 32): 100 divisions over ±45° from the left, ticks only (the
 * range and the numbers are read in the zoomed dial in HTML, which follows the range switch).
 */
export function meterDialTexture(): THREE.CanvasTexture {
  if (meterDial) return meterDial;
  const W = 512;
  const H = 288;
  const [c, ctx] = canvas(W, H);
  ctx.fillStyle = '#fbfbf7';
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H - 24;
  const R = 230;
  ctx.strokeStyle = '#1e2a3a';
  for (let d = 0; d <= 100; d++) {
    const a = ((d - 50) / 50) * (Math.PI / 4) - Math.PI / 2;
    const long = d % 10 === 0;
    const mid = d % 5 === 0;
    const r0 = R - (long ? 34 : mid ? 24 : 14);
    ctx.lineWidth = long ? 4 : mid ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    ctx.stroke();
  }
  meterDial = toTexture(c);
  return meterDial;
}

let circleScale: THREE.CanvasTexture | null = null;
/**
 * The spectrometer's main circular scale (sheet 21), for a ring whose UVs span its outer
 * diameter: a mark every 0.5°, longer every 5°, and the degrees every 10° (digits only). The
 * numbers grow anticlockwise seen from above, from the ring's +x; the experiment turns the ring.
 */
export function circleScaleTexture(): THREE.CanvasTexture {
  if (circleScale) return circleScale;
  const W = 1024;
  const [c, ctx] = canvas(W, W);
  const cx = W / 2;
  const R = W / 2 - 4;
  ctx.fillStyle = '#e9e2cf';
  ctx.fillRect(0, 0, W, W);
  ctx.strokeStyle = '#1e2a3a';
  ctx.fillStyle = '#1e2a3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 22px ${DIGIT_FONT}`;
  for (let k = 0; k < 720; k++) {
    const deg = k / 2;
    const a = (deg * Math.PI) / 180;
    const ten = k % 20 === 0;
    const five = k % 10 === 0;
    const r0 = R - (ten ? 34 : five ? 26 : 16);
    ctx.lineWidth = ten ? 3 : five ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cx - Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * R, cx - Math.sin(a) * R);
    ctx.stroke();
    if (ten) {
      const rt = R - 56;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * rt, cx - Math.sin(a) * rt);
      ctx.rotate(-a + Math.PI / 2);
      ctx.fillText(String(deg), 0, 0);
      ctx.restore();
    }
  }
  circleScale = toTexture(c);
  return circleScale;
}
