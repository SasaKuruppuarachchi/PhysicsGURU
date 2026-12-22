/**
 * Every theory intro (D72, D73) keeps the same rules: short, readable, one right answer, every
 * string in both languages, and a last frame that is the practical's own first view. A new
 * `src/experiments/<id>/theory` is checked without adding anything here.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { ReactNode } from 'react';
import type { Theory } from '../../src/engine/theory';
import { firstInset, presetPose, type CameraPreset } from '../../src/apparatus/cameraPresets';
import { POT_BENCH } from '../../src/apparatus/FilmPot';
import { LAYOUT as layout35 } from '../../src/experiments/exp35/scene/layout';
import { LAYOUT as layout37 } from '../../src/experiments/exp37/scene/layout';
import { pausesOf } from '../../src/engine/theoryPauses';
import { EXPERIMENTS } from '../../src/engine/registry';
import { entryText, type Entry } from '../../src/i18n/translator';

const films = import.meta.glob<{ default: Theory }>(
  '../../src/experiments/*/theory/{index,i,ii}.{ts,tsx}',
  {
    eager: true,
  },
);
const locales = import.meta.glob<{ default: Record<string, Entry> }>(
  '../../src/experiments/*/locales/{si,en}.json',
  { eager: true },
);
const cameras = import.meta.glob<{ CAMERA_PRESETS: Record<string, CameraPreset>; FOV: number }>(
  '../../src/experiments/*/scene/cameras.ts',
  { eager: true },
);

const list = Object.entries(films)
  .filter(([, m]) => m.default && 'duration' in m.default)
  .map(([f, m]) => ({ exp: /experiments\/(\w+)\//.exec(f)![1]!, file: f, film: m.default }));

/** plain text of a label's node */
function textOf(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(textOf).join('');
  const el = n as { type: unknown; props: { children?: ReactNode } };
  if (typeof el.type === 'function')
    return textOf((el.type as (p: unknown) => ReactNode)(el.props));
  return textOf(el.props.children);
}

const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

describe('theory intros', () => {
  it('the potentiometer stands where both of its films draw the light over it', () => {
    for (const l of [layout35, layout37]) {
      expect(l.pot.equals(POT_BENCH.pot)).toBe(true);
      expect(l.acc.equals(POT_BENCH.acc)).toBe(true);
    }
  });

  it('finds them', () => {
    // one for every practical (sheets 21 and 22 have two each)
    expect(list.length).toBe(EXPERIMENTS.length);
  });

  for (const { exp, file, film } of list) {
    const tr = (lang: 'si' | 'en') => (key: string, vars?: Record<string, string | number>) => {
      const e = locales[`../../src/experiments/${exp}/locales/${lang}.json`]!.default[key];
      if (e === undefined) throw new Error(`${exp} ${lang}: no string ${key}`);
      return entryText(e)!.replace(/\{\{(\w+)\}\}/g, (_, v: string) => String(vars?.[v] ?? ''));
    };
    describe(file.replace('../../src/experiments/', ''), () => {
      it('is 12 to 20 s long, and its beats follow each other', () => {
        expect(film.duration).toBeGreaterThanOrEqual(12);
        expect(film.duration).toBeLessThanOrEqual(20);
        expect(film.beats[0]!.at).toBe(0);
        film.beats.forEach((b, i) => {
          expect(b.still).toBeGreaterThanOrEqual(b.at);
          expect(b.still).toBeLessThanOrEqual(film.beats[i + 1]?.at ?? film.duration);
          if (i) expect(b.at).toBeGreaterThan(film.beats[i - 1]!.at);
        });
      });

      it("ends on the practical's own first view, lights on", () => {
        const cam = cameras[`../../src/experiments/${exp}/scene/cameras.ts`]!;
        for (const [w, h] of [
          [412, 860],
          [360, 640],
          [760, 380],
        ] as const) {
          const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
          presetPose(cam.CAMERA_PRESETS.setup!, w / h, pose, firstInset(w, h), cam.FOV);
          const s = film.shotAt(film.duration, w, h);
          expect(s.position.distanceTo(pose.position)).toBeLessThan(1e-3);
          expect(s.target.distanceTo(pose.target)).toBeLessThan(1e-3);
        }
        expect(film.dark(film.duration)).toBeLessThan(0.01);
      });

      it('has its strings in Sinhala and English, and shows no text on both sides of a cut', () => {
        for (const lang of ['si', 'en'] as const) {
          const labels = film.labels(tr(lang));
          expect(new Set(labels.map((l) => l.id)).size).toBe(labels.length);
          for (const l of labels) {
            expect(l.to, l.id).toBeGreaterThan(l.from);
            expect((l.words ?? l.text?.(l.from) ?? textOf(l.node)).length, l.id).toBeGreaterThan(0);
          }
        }
      });

      it('gives time to read: captions at 2.6 words a second, at least 1.5 s', () => {
        for (const l of film.labels(tr('si'))) {
          if (l.cls !== 'cap' && l.cls !== 'note') continue;
          const n = words(l.words ?? l.text?.(l.from) ?? textOf(l.node));
          expect(n, `${l.id}: too many words`).toBeLessThanOrEqual(9);
          expect(l.to - l.from, l.id).toBeGreaterThanOrEqual(Math.max(1.5, n / 2.6));
        }
      });

      it('stands still when words appear, long enough to read them (D82)', () => {
        for (const lang of ['si', 'en'] as const) {
          const labels = film.labels(tr(lang));
          const at = film.guess?.(tr(lang)).at;
          const pauses = pausesOf(labels, film.duration, at);
          pauses.forEach((p, i) => {
            if (i) expect(p.at).toBeGreaterThan(pauses[i - 1]!.at);
          });
          for (const l of labels) {
            if (l.cls !== 'cap' && l.cls !== 'note') continue;
            const n = words(l.words ?? l.text?.(l.from) ?? textOf(l.node));
            // all pauses while it is on screen; the guess stops the film as well
            const still =
              pauses.reduce((a, p) => a + (p.at >= l.from && p.at < l.to ? p.hold : 0), 0) +
              (at !== undefined && at > l.from && at <= l.to + 0.1 ? 3 : 0);
            expect(l.to - l.from + still, `${lang} ${l.id}`).toBeGreaterThanOrEqual(
              Math.max(2.4, n / 2.1),
            );
          }
          const total = film.duration + pauses.reduce((a, p) => a + p.hold, 0);
          expect(total).toBeLessThanOrEqual(45);
        }
      });

      it('asks one guess with one right answer, and shows the result after it', () => {
        const g = film.guess?.(tr('si'));
        expect(g).toBeDefined();
        expect(g!.choices.filter((c) => c.right)).toHaveLength(1);
        expect(g!.choices.length).toBeGreaterThanOrEqual(2);
        expect(g!.choices.length).toBeLessThanOrEqual(3);
        expect(g!.show[0]).toBeGreaterThan(g!.at);
        expect(g!.show[1] - g!.show[0]).toBeGreaterThanOrEqual(1.5);
        expect(g!.wait).toBeGreaterThanOrEqual(3);
      });
    });
  }
});
