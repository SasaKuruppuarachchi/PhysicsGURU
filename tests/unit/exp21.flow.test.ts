import { describe, expect, it } from 'vitest';
import { flowOf } from '../../src/experiments/exp21/flow';
import { useRun } from '../../src/experiments/exp21/run';
import { useGame } from '../../src/experiments/exp21/game';
import { setVariant, type Variant } from '../../src/experiments/exp21/content';
import { exp21Translator } from '../../src/experiments/exp21/i18n';
import { submitDiv, submitMain, vernierNow } from '../../src/experiments/exp21/readings';
import { checkCount, setCount } from '../../src/experiments/exp21/stages/sCount';
import { pointAt } from '../../src/sim/spectroProcedure';
import { refractiveIndex } from '../../src/sim/spectroCalc';
import { isAttemptRecord } from '../../src/storage/attempt';
import en from '../../src/experiments/exp21/locales/en.json';
import si from '../../src/experiments/exp21/locales/si.json';

function use(v: Variant) {
  setVariant(v);
  return flowOf(v);
}
const tags = () => useGame.getState().mistakes.map((m) => m.tag);

describe('exp21 full auto-filled runs (UI logic path, no rendering)', () => {
  // Pass rule, set before the first run: every seed reaches the results with a valid, clean
  // record and full marks in every category; the student's A within 1′ of the prism's (21(i):
  // readings to 1′ on both verniers, A = (θ′ + θ″)/4) and n within 0.0005 (21(ii): A given to
  // the minute, d_m to 1′), i.e. the badge every time; the record under 16 kB. 21(i) must meet
  // both a V₁ that passes 0° and one that does not.
  for (const v of ['i', 'ii'] as const) {
    it(`21(${v}): 16 seeds reach the results with the badge`, async () => {
      const flow = use(v);
      const crossed = new Set<boolean>();
      for (let seed = 1; seed <= 16; seed++) {
        flow.startAttempt(seed);
        await flow.skipTo('results');
        const g = useGame.getState();
        expect(g.stage, `seed ${seed}`).toBe('results');
        const rec = g.record!;
        expect(isAttemptRecord(rec)).toBe(true);
        expect(rec.experimentId).toBe(v === 'i' ? 'exp21i' : 'exp21ii');
        expect(tags(), `seed ${seed}`).toEqual([]);
        for (const [c, s] of Object.entries(rec.scores)) expect(s, `${seed} ${c}`).toBe(1);
        const h = useRun.getState().spectro.hidden;
        if (v === 'i') {
          expect(Math.abs(rec.calc.result! - h.A * 60), `seed ${seed}`).toBeLessThanOrEqual(1);
          crossed.add(rec.readings.Q.v1!.value < rec.readings.P.v1!.value);
        } else {
          expect(Math.abs(rec.calc.result! - h.n), `seed ${seed}`).toBeLessThanOrEqual(0.0005);
          expect(rec.procedure.givenA).toBe(Math.round(h.A * 60));
          expect(Math.abs(rec.procedure.pastMinMin!)).toBeLessThanOrEqual(1);
        }
        expect(rec.precisionBadge, `seed ${seed}`).toBe(true);
        expect(JSON.stringify(rec).length).toBeLessThan(16_000);
      }
      if (v === 'i') expect([...crossed].sort()).toEqual([false, true]);
    }, 600_000);
  }
});

describe('exp21 exam: what a skipped step costs', () => {
  it('21(i): the table left unlevelled is tagged', async () => {
    const flow = use('i');
    flow.startAttempt(4);
    useGame.setState({ mode: 'exam' });
    await flow.skipTo('level');
    useRun.getState().spectro.placePrism('apex');
    await flow.nextStage();
    expect(useGame.getState().stage).toBe('readQ');
    await flow.skipTo('results');
    expect(tags()).toContain('table_not_level');
    expect(useGame.getState().record!.procedure.levelled).toBe(false);
  }, 120_000);

  it('21(ii): clamping the table before the image turns back gives a larger n', async () => {
    const flow = use('ii');
    flow.startAttempt(5);
    useGame.setState({ mode: 'exam' });
    await flow.skipTo('mindev');
    const b = useRun.getState().spectro;
    b.placePrism('refract');
    b.clampTable(true);
    pointAt(b, 'refracted');
    await flow.nextStage();
    expect(useGame.getState().stage).toBe('readQ');
    await flow.skipTo('results');
    const rec = useGame.getState().record!;
    expect(tags()).toContain('not_min_deviation');
    expect(rec.procedure.pastMinMin!).toBeGreaterThan(1);
    expect(rec.calc.result!).toBeGreaterThan(rec.hidden.n + 0.001);
  }, 120_000);

  it('a misread vernier in the exam is kept and tagged; practice asks again', async () => {
    const flow = use('i');
    flow.startAttempt(6);
    await flow.skipTo('readQ');
    pointQ();
    const truth = vernierNow(1);
    useGame.setState({ mode: 'practice' });
    expect(submitMain({ pos: 'Q', v: 1, step: 'main' }, truth.main + 1).retry).toBe(
      'read.mainWrong',
    );
    useGame.setState({ mode: 'exam' });
    const next = submitMain({ pos: 'Q', v: 1, step: 'main' }, truth.main).next!;
    submitDiv(next, (truth.div + 5) % 30);
    expect(tags()).toContain('reading_error');
  }, 120_000);
});

/** The read stage's auto-fill points the telescope; here only the pointing is wanted. */
function pointQ() {
  const b = useRun.getState().spectro;
  pointAt(b, 'reflectAC');
}

describe('exp21 sim helpers used by the calc', () => {
  it('n from the sheet example: A = 60°, d_m = 37°30′', () => {
    expect(refractiveIndex(3600, 37.5 * 60)).toBeCloseTo(1.5037, 3);
  });
});

describe('exp21 locales', () => {
  it('si has every en key, drafted for review, with the same placeholders', () => {
    const s = si as Record<string, { text: string; _review?: boolean }>;
    for (const [k, v] of Object.entries(en)) {
      expect(s[k], k).toBeDefined();
      expect(s[k]!._review, k).toBe(true);
      const ph = (x: string) => (x.match(/{{\w+}}/g) ?? []).sort();
      expect(ph(s[k]!.text), k).toEqual(ph(v));
    }
  });
  it('21(ii) reads its twins; sien keeps teaching in Sinhala and the buttons short', () => {
    setVariant('ii');
    expect(exp21Translator('en')('stage.readP.title')).toBe('The direct image (P)');
    setVariant('i');
    expect(exp21Translator('en')('stage.readP.title')).toBe('Reflection from face AB (P)');
    const t = exp21Translator('sien');
    expect(t('tel.magnify')).toBe('Magnify');
    // apparatus is named in Sinhala, also on buttons (LANGUAGE.md rule 6, D69)
    expect(t('tel.clamp')).toBe(exp21Translator('si')('tel.clamp'));
    expect(t('stage.level.instr')).toBe(exp21Translator('si')('stage.level.instr'));
  });
});

describe('exp21: teen tester round 13', () => {
  it('the slit messages say what to do: wide → narrower, closed → open it', () => {
    expect(en['wait.slitWide']).toMatch(/narrower/);
    expect(en['wait.slitNarrow']).toMatch(/open/);
  });

  it('a wrong least count is a mistake; practice asks before moving on with it', async () => {
    const flow = use('i');
    flow.startAttempt(3);
    useGame.setState({ mode: 'practice' });
    await flow.skipTo('count');
    setCount('lc', 2);
    checkCount();
    expect(tags()).toEqual(['calc_error']);
    const next = flow.nextStage();
    await Promise.resolve();
    expect(useGame.getState().confirm?.key).toBe('help.stillWrong');
    useGame.getState().confirm!.resolve(false);
    await next;
    expect(useGame.getState().stage).toBe('count');
  });

  it('the telescope turns freely again at P', async () => {
    const flow = use('i');
    flow.startAttempt(3);
    await flow.skipTo('readP');
    expect(useRun.getState().spectro.state.telClamped).toBe(false);
  });
});
