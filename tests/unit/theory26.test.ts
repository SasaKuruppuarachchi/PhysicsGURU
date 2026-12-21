import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BEATS, DURATION, P, shotAt, temps, T_END } from '../../src/experiments/exp26/theory/story';
import { CAMERA_PRESETS, FOV } from '../../src/experiments/exp26/scene/cameras';
import { insetFor, presetPose } from '../../src/apparatus/cameraPresets';
import theory from '../../src/experiments/exp26/theory';
import si from '../../src/experiments/exp26/locales/si.json';

const et = (k: string) => {
  const e = (si as Record<string, { text: string }>)[k];
  if (!e) throw new Error(`no string ${k}`);
  return e.text;
};

describe('theory intro of sheet 26 (D72)', () => {
  it('heat lost by the sample = heat gained by water and calorimeter, at every moment', () => {
    for (let t = 4.5; t <= 9; t += 0.25) {
      const x = temps(t);
      const lost = P.m * P.c * (P.Ts - x.sample);
      const gained = (P.mw * P.cw + P.mc * P.cc) * (x.water - P.Tr);
      expect(gained).toBeCloseTo(lost, 6);
      expect(x.sample).toBeGreaterThanOrEqual(x.water - 1e-9);
    }
    expect(Math.round(T_END)).toBe(35);
    expect(theory.guess!(et).choices.find((c) => c.right)!.label).toBe('35 °C');
  });

  it('is short, and its beats follow each other', () => {
    expect(DURATION).toBeLessThanOrEqual(18);
    BEATS.forEach((b, i) => {
      expect(b.still).toBeGreaterThanOrEqual(b.at);
      if (i) expect(b.at).toBeGreaterThan(BEATS[i - 1]!.at);
    });
  });

  it("ends on the practical's own first view", () => {
    for (const [w, h] of [
      [412, 860],
      [760, 380],
    ] as const) {
      const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
      presetPose(CAMERA_PRESETS.setup, w / h, pose, insetFor(w, h), FOV);
      const s = shotAt(DURATION, w, h);
      expect(s.position.distanceTo(pose.position)).toBeLessThan(1e-3);
      expect(s.target.distanceTo(pose.target)).toBeLessThan(1e-3);
    }
  });

  it('every caption stays long enough to read (2.6 words a second, at least 1.5 s)', () => {
    for (const l of theory.labels(et)) {
      if (l.cls !== 'cap') continue;
      const text = l.words ?? (typeof l.node === 'string' ? l.node : '');
      const need = Math.max(1.5, text.split(/\s+/).filter((w) => /[^+→]/.test(w)).length / 2.6);
      expect(l.to - l.from, l.id).toBeGreaterThanOrEqual(need);
    }
  });
});
