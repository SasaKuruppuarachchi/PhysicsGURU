import { describe, expect, it } from 'vitest';
import { flowOf } from '../../src/experiments/exp22/flow';
import { useRun } from '../../src/experiments/exp22/run';
import { useGame } from '../../src/experiments/exp22/game';
import { CONFIG, setVariant, type Variant } from '../../src/experiments/exp22/content';
import {
  setCard,
  setEyeBack,
  setEyeSide,
  setObject,
  setSearch,
} from '../../src/experiments/exp22/actions';
import { submitRough } from '../../src/experiments/exp22/stages/sRough';
import { suggestedObjectAt } from '../../src/experiments/exp22/trials';
import { startReading } from '../../src/experiments/exp22/stages/sImage';
import { submitDistance, truthOf } from '../../src/experiments/exp22/readings';
import { eyeScene } from '../../src/experiments/exp22/view';
import { isAttemptRecord } from '../../src/storage/attempt';
import en from '../../src/experiments/exp22/locales/en.json';
import si from '../../src/experiments/exp22/locales/si.json';

function use(v: Variant) {
  setVariant(v);
  return flowOf(v);
}

describe('exp22 full auto-filled runs (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a clean record, all
  // planned images (22(i): 6 real + 2 virtual; 22(ii): 6 virtual), full marks in every category
  // but the graph (the handles snap to graph-paper squares: ≥ 0.9 there), f from the student's
  // line within 3 % (convex) / 4 % (concave) of the lens's true f for each seed and within
  // 1.5 % / 2 % on average (the sim test, ideal procedure: worst 1.1 % / 1.9 %), the sign of f
  // right, Δf > 0, and a record under 20 kB. How often the true f lies inside ± Δf is reported.
  for (const [v, worstRule, meanRule, n] of [
    ['i', 0.03, 0.015, 8],
    ['ii', 0.04, 0.02, 6],
  ] as const) {
    it(`22(${v}): reaches results with ${n} images for 20 seeds`, async () => {
      const flow = use(v);
      let worst = 0;
      let sum = 0;
      let covered = 0;
      for (let seed = 1; seed <= 20; seed++) {
        flow.startAttempt(seed);
        await flow.skipTo('results');
        const g = useGame.getState();
        expect(g.stage, `seed ${seed}`).toBe('results');
        const rec = g.record!;
        expect(isAttemptRecord(rec)).toBe(true);
        expect(rec.experimentId).toBe(v === 'i' ? 'exp22i' : 'exp22ii');
        expect(
          rec.mistakes.map((m) => m.tag),
          `seed ${seed}`,
        ).toEqual([]);
        expect(rec.readings.trials.length, `seed ${seed}`).toBe(n);
        expect(rec.readings.trials.filter((t) => t.kind === 'real').length).toBe(v === 'i' ? 6 : 0);
        for (const c of CONFIG.categories)
          expect(rec.scores[c], `${seed} ${c}`).toBeGreaterThanOrEqual(c === 'graph' ? 0.9 : 1);
        expect(Math.sign(rec.calc.f!)).toBe(Math.sign(rec.hidden.f));
        const err = Math.abs(rec.calc.f! / rec.hidden.f - 1);
        worst = Math.max(worst, err);
        sum += err;
        expect(err, `seed ${seed}`).toBeLessThanOrEqual(worstRule);
        expect(rec.calc.df!).toBeGreaterThan(0);
        if (rec.precisionBadge) covered++;
        expect(JSON.stringify(rec).length).toBeLessThan(20_000);
      }
      expect(sum / 20).toBeLessThanOrEqual(meanRule);
      console.log(
        `exp22(${v}) flow: worst f error ${(worst * 100).toFixed(2)} %, mean ${((sum / 20) * 100).toFixed(2)} %, badge ${covered}/20`,
      );
    }, 600_000);
  }
});

describe('exp22 no-parallax rules', () => {
  it('practice refuses a reading before the eye moved, and with the tips apart', async () => {
    const flow = use('i');
    flow.startAttempt(4);
    useGame.setState({ mode: 'practice' });
    await flow.skipTo('real');
    const b = useRun.getState().bench;
    setObject(80);
    setSearch(10);
    startReading('real');
    expect(useGame.getState().feedback?.key).toBe('image.swingFirst');
    setEyeSide(-1);
    setEyeSide(1);
    startReading('real');
    // the image is further from the eye than the pin: the pin goes towards the lens
    expect(useGame.getState().feedback?.key).toBe('image.notYet.far.real');
    expect(useGame.getState().reading).toBeNull();
    setSearch(b.idealMatch()! + 2);
    setEyeSide(-1);
    setEyeSide(1);
    startReading('real');
    expect(useGame.getState().feedback?.key).toBe('image.notYet.near.real');
    // an eye nearer than 25 cm cannot focus: refused first
    setSearch(b.idealMatch()!);
    setEyeSide(-1);
    setEyeSide(1);
    setEyeBack(12);
    startReading('real');
    expect(useGame.getState().feedback?.key).toBe('image.eyeClose');
    setEyeBack(28);
    setEyeSide(-1);
    setEyeSide(1);
    startReading('real');
    expect(useGame.getState().reading?.q).toBe('u');
  });

  it('the tips move apart with the eye unless they are at the same place', () => {
    use('i');
    const flow = flowOf('i');
    flow.startAttempt(5);
    const b = useRun.getState().bench;
    b.setSearch(22);
    b.setObject(80);
    const apart = (side: number) => {
      b.setEye(side);
      const v = eyeScene(b);
      return v.image!.x - v.search!.x;
    };
    b.setSearch(b.idealMatch()! - 3);
    expect(Math.abs(apart(1) - apart(-1))).toBeGreaterThan(0.004);
    b.setSearch(b.idealMatch()!);
    expect(Math.abs(apart(1) - apart(-1))).toBeLessThan(0.0005);
  });

  it('an eye too close and parallax left are recorded with the reading', async () => {
    const flow = use('i');
    flow.startAttempt(6);
    useGame.setState({ mode: 'exam' });
    await flow.skipTo('real');
    const b = useRun.getState().bench;
    setObject(80);
    setSearch(b.idealMatch()! - 2);
    setEyeBack(12);
    startReading('real');
    for (const q of ['u', 'v'] as const) submitDistance('real', q, truthOf(q)!);
    const tags = useGame.getState().mistakes.map((m) => m.tag);
    expect(tags).toContain('parallax_left');
    expect(tags).toContain('eye_too_close');
    expect(useGame.getState().procedure.noSwing).toBe(1);
  });
});

describe('exp22 locales', () => {
  it('si and en have the same keys and placeholders', () => {
    const ek = Object.keys(en).sort();
    expect(Object.keys(si).sort()).toEqual(ek);
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort();
    for (const k of ek)
      expect(ph((si as Record<string, { text: string }>)[k]!.text), k).toEqual(
        ph((en as Record<string, string>)[k]!),
      );
  });
});

describe('exp22 rough focal length (teen tester round 8)', () => {
  it('practice keeps the pad open for a ruler mark typed as the distance', async () => {
    const flow = use('i');
    flow.startAttempt(4);
    useGame.setState({ mode: 'practice' });
    await flow.skipTo('rough');
    const b = useRun.getState().bench;
    setCard(b.centre() - Math.abs(b.hidden.f));
    const card = useRun.getState().card!;
    expect(submitRough(card)).toBe(false);
    expect(useGame.getState().rough).toBeNull();
    expect(useGame.getState().mistakes).toEqual([]);
    expect(submitRough(truthOf('rough')!)).toBe(true);
    expect(useGame.getState().rough).not.toBeNull();
  });

  it('the suggested object stays on the rule after a misread rough f (exam)', async () => {
    const flow = use('i');
    flow.startAttempt(4);
    useGame.setState({ mode: 'exam' });
    await flow.skipTo('rough');
    submitRough(35);
    expect(suggestedObjectAt('real')).toBeLessThanOrEqual(97);
  });
});
