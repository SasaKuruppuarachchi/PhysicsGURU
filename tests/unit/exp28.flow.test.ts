import { describe, expect, it } from 'vitest';
import { skipTo, startAttempt } from '../../src/experiments/exp28/flow';
import { useGame } from '../../src/experiments/exp28/game';
import { CONFIG } from '../../src/experiments/exp28/content';
import { isAttemptRecord } from '../../src/storage/attempt';
import { exp28Translator } from '../../src/experiments/exp28/i18n';
import en from '../../src/experiments/exp28/locales/en.json';
import si from '../../src/experiments/exp28/locales/si.json';

describe('exp28 full auto-filled run (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record,
  // all four trials filled, full marks in every category, and the mean L within ±5 % of the
  // hidden true value (the sim-only test allows ±5 % per trial).
  it('reaches results through four trials with L within ±5 % for 20 seeds', async () => {
    for (let seed = 1; seed <= 20; seed++) {
      startAttempt(seed);
      await skipTo('results');
      const g = useGame.getState();
      expect(g.stage).toBe('results');
      const rec = g.record!;
      expect(isAttemptRecord(rec)).toBe(true);
      expect(rec.experimentId).toBe('exp28');
      expect(
        rec.mistakes.map((m) => m.tag),
        `seed ${seed}`,
      ).toEqual([]);
      expect(rec.readings.trials).toHaveLength(CONFIG.trials);
      for (const t of rec.readings.trials) {
        expect(t.m2 && t.m3 && t.theta1 && t.theta2, `seed ${seed}`).toBeTruthy();
        expect(t.pieces).toBeGreaterThanOrEqual(4);
      }
      for (const c of CONFIG.categories) expect(rec.scores[c], `${seed} ${c}`).toBe(1);
      expect(rec.calc.Ls).toHaveLength(CONFIG.trials);
      const err = (rec.calc.L! - rec.hidden.trueL) / rec.hidden.trueL;
      expect(Math.abs(err), `seed ${seed}`).toBeLessThan(0.05);
      expect(rec.calc.dL!).toBeGreaterThan(0);
      expect(JSON.stringify(rec).length).toBeLessThan(16_000);
    }
  }, 120_000);
});

describe('exp28 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('sien keeps the teaching in Sinhala and the trial label short', () => {
    const t = exp28Translator('sien');
    expect(t('trial.note', { n: 2, total: 4 })).toBe('Trial 2/4');
    expect(t('stage.ice.title')).toBe(exp28Translator('si')('stage.ice.title'));
  });
});
