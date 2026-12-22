/**
 * Places a theory intro's words on their 3D points: each label hangs on a world point plus an
 * offset along the camera's right and up, so it moves and scales with the bench like a real
 * object, and is then kept inside the screen. A leader line ties it to its part.
 */
import * as THREE from 'three';
import type { LabelSpec, Theory } from '../engine/theory';

/** labels have their CSS size at this camera distance, m */
const REF_DIST = 0.42;
const FADE = 0.22;
const clamp = THREE.MathUtils.clamp;
const outBack = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;

export interface LabelEls {
  labels: Map<string, HTMLElement>;
  lines: Map<string, SVGLineElement>;
}

const last = new THREE.PerspectiveCamera();
const v = new THREE.Vector3();
const q = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const back = new THREE.Vector3();

export function placeLabels(
  specs: readonly LabelSpec[],
  els: LabelEls,
  film: Pick<Theory, 'shotAt' | 'duration'>,
  cam: THREE.PerspectiveCamera,
  size: { width: number; height: number },
  t: number,
  reduced: boolean,
  /** px kept free of words at the right and at the bottom (a caption panel) */
  keep: { right: number; bottom: number } = { right: 0, bottom: 0 },
): void {
  const { width: w, height: h } = size;
  const land = w > h * 1.15;
  cam.matrixWorld.extractBasis(right, up, back);
  const px = (p: THREE.Vector3, c = cam): [number, number] => {
    v.copy(p).project(c);
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
  };
  // the last frame's camera, for words that wait there
  last.copy(cam);
  const end = film.shotAt(film.duration, w, h);
  last.setViewOffset(w, h, end.offX, end.offY, w, h);
  last.position.copy(end.position);
  last.lookAt(end.target);
  last.updateMatrixWorld();
  for (const s of specs) {
    const el = els.labels.get(s.id);
    if (!el) continue;
    const line = els.lines.get(s.id);
    const a = reduced
      ? Number(t >= s.from && t < s.to)
      : clamp((t - s.from) / FADE, 0, 1) * clamp((s.to - t) / FADE, 0, 1);
    el.style.visibility = a > 0 ? 'visible' : 'hidden';
    if (line) line.style.visibility = el.style.visibility;
    if (a <= 0) continue;
    if (s.text) {
      const txt = s.text(t);
      if (el.textContent !== txt) el.textContent = txt;
    }
    if (s.words && !reduced) {
      [...el.children].forEach((c, i) => {
        const u = clamp((t - s.from - i * 0.12) / 0.28, 0, 1);
        const e = c as HTMLElement;
        e.style.opacity = String(u);
        e.style.transform = `translateY(${((1 - outBack(u)) * 16).toFixed(1)}px)`;
      });
    }
    const p = s.at(t);
    if (s.focus !== undefined)
      el.style.setProperty(
        '--f',
        THREE.MathUtils.smootherstep(t, s.focus, s.focus + 0.4).toFixed(3),
      );
    const [ax, ay] = px(p);
    const o = s.off(t, land);
    q.copy(p).addScaledVector(right, o[0]).addScaledVector(up, o[1]);
    const near = s.settle ? 1 : clamp(REF_DIST / q.distanceTo(cam.position), 0.92, 1.06);
    let [x, y] = px(q, s.settle ? last : cam);
    const k = near * (s.grow?.(t) ?? 1) * (reduced || s.words ? 1 : 0.7 + 0.3 * outBack(a));
    const bw = (el.offsetWidth * k) / 2;
    const bh = (el.offsetHeight * k) / 2;
    x = clamp(x, 14 + bw, Math.max(14 + bw, w - keep.right - 14 - bw));
    y = clamp(y, 76 + bh, Math.max(76 + bh, h - keep.bottom - 20 - bh));
    el.style.opacity = a.toFixed(3);
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${k.toFixed(3)})`;
    if (!line) continue;
    // from the edge of the words to the part
    const dx = ax - x;
    const dy = ay - y;
    const f = Math.min(
      1,
      (bw + 4) / Math.max(1, Math.abs(dx)),
      (bh + 2) / Math.max(1, Math.abs(dy)),
    );
    line.setAttribute('x1', (x + dx * f).toFixed(1));
    line.setAttribute('y1', (y + dy * f).toFixed(1));
    line.setAttribute('x2', ax.toFixed(1));
    line.setAttribute('y2', ay.toFixed(1));
    line.style.opacity = (f >= 1 ? 0 : a).toFixed(3);
  }
}
