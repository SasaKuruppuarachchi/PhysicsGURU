/** The effect sounds of practical 26 (D83): off until the student switches them on, then in step. */
import { expect, test } from '@playwright/test';

interface Heard {
  __sounds: { hit?: string; bed?: string; level: number; clear?: number }[];
}

test('the film is silent until the loudspeaker is tapped, and quiet again after it', async ({
  page,
}) => {
  await page.addInitScript(() => ((window as unknown as Heard).__sounds = []));
  const heard = () => page.evaluate(() => (window as unknown as Heard).__sounds);
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await page.waitForFunction(() => '__theory' in window, undefined, { timeout: 40_000 });
  await page.waitForTimeout(1500);
  expect(await heard()).toEqual([]);
  const button = page.getByTestId('sound');
  const box = (await button.boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.95);
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => (await heard()).filter((e) => e.bed === 'flame' && e.level > 0).length)
    .toBeGreaterThan(0);
  await expect
    .poll(async () => (await heard()).some((e) => e.hit === 'splash'), { timeout: 40_000 })
    .toBe(true);
  // skipped: nothing goes on over the first step
  await page.getByTestId('theory-skip').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  const last = new Map((await heard()).filter((e) => e.bed).map((e) => [e.bed, e.level]));
  expect([...last.values()].every((v) => v === 0)).toBe(true);
  // the first step: something put on the bench is heard
  await page.locator('[data-testid^="place-"]').first().click();
  await expect.poll(async () => (await heard()).some((e) => e.hit === 'place')).toBe(true);
  await page.getByTestId('sound').click();
  const n = (await heard()).length;
  await page.locator('[data-testid^="place-"]').first().click();
  await page.waitForTimeout(500);
  expect((await heard()).length).toBe(n);
});

/** What must be heard on the way through each practical (auto-filled), besides what else is. */
const EXPECTED: Record<string, string[]> = {
  exp21i: ['light', 'place', 'tick'],
  exp21ii: ['light', 'place', 'tick'],
  exp22i: ['place', 'tick'],
  exp22ii: ['place', 'tick'],
  exp25: ['place', 'ignite', 'flame'],
  exp26: ['place', 'clink', 'ignite', 'flame', 'boil', 'splash'],
  exp27: ['place', 'clink', 'fan'],
  exp28: ['place', 'clink', 'ice'],
  exp29: ['place', 'clink', 'ignite', 'flame', 'steam'],
  exp30: ['place', 'ice', 'fan'],
  exp31: ['place', 'clink', 'ignite', 'flame', 'trickle'],
  exp32: ['place', 'key'],
  exp33: ['place', 'key'],
  exp34: ['place', 'key', 'ignite', 'flame'],
  exp35: ['place', 'key'],
  exp37: ['place', 'key'],
};

test('every practical is heard, and falls silent for the graph and the results', async ({
  browser,
}) => {
  test.setTimeout(600_000);
  for (const [id, expected] of Object.entries(EXPECTED)) {
    const page = await browser.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => {
      (window as unknown as Heard).__sounds = [];
      const state = { sound: true, liteSuggested: true, lang: 'sien' };
      localStorage.setItem('pg.settings', JSON.stringify({ state, version: 2 }));
    });
    await page.goto('/?debug=1&seed=5');
    await page.getByTestId('open-lab').click();
    await page.getByTestId('start-' + id).click();
    await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('sound')).toBeVisible();
    const tap = (selector: string) =>
      page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);
    await tap('.debug-panel > button');
    const seen: Record<string, string[]> = {};
    const times: Record<string, number> = {};
    for (let i = 0; i < 24; i++) {
      const panel = page.getByTestId('stage-panel');
      if (!(await panel.count())) break;
      const stage = (await panel.getAttribute('data-stage')) ?? '';
      if (['graph', 'calc', 'viva', 'results'].includes(stage)) break;
      // the trials after the first are the same: on to the paper work
      times[stage] = (times[stage] ?? 0) + 1;
      if (times[stage] > 2) {
        await tap('[data-testid="debug-skip-graph"], [data-testid="debug-skip-calc"]');
        await page.waitForTimeout(900);
        continue;
      }
      // from the very start: in practical 30 a fan is blowing already
      const from = i ? await page.evaluate(() => (window as unknown as Heard).__sounds.length) : 0;
      if (stage === 'setup') {
        await tap('[data-testid^="place-"]');
        await page.waitForTimeout(200);
      }
      await tap('[data-testid="debug-autofill"]');
      await page.waitForTimeout(900);
      const now = await page.evaluate(
        (n) =>
          (window as unknown as Heard).__sounds
            .slice(n)
            .flatMap((e) => (e.hit ? [e.hit] : e.bed && e.level > 0 ? [e.bed] : [])),
        from,
      );
      seen[stage] = [...new Set([...(seen[stage] ?? []), ...now])];
      await tap('[data-testid="next-stage"]');
      await page.waitForTimeout(450);
      await tap('.confirm .btn.primary');
      await page.waitForTimeout(150);
    }
    if (process.env.SOUND_LOG) console.log(id, JSON.stringify(seen));
    // over the whole run: some things begin just as the step changes
    const heard = new Set(
      await page.evaluate(() =>
        (window as unknown as Heard).__sounds.flatMap((e) =>
          e.hit ? [e.hit] : e.bed && e.level > 0 ? [e.bed] : [],
        ),
      ),
    );
    expect(
      expected.filter((s) => !heard.has(s)),
      `${id}: not heard, of ${JSON.stringify(seen)}`,
    ).toEqual([]);
    const last = await page.evaluate(() => {
      const m = new Map<string, number>();
      for (const e of (window as unknown as Heard).__sounds) if (e.bed) m.set(e.bed, e.level);
      return [...m].filter(([, v]) => v > 0);
    });
    expect(last, `${id}: still going on at the end`).toEqual([]);
    expect(errors, id).toEqual([]);
    await page.close();
  }
});

test('the jockey is heard when a finger puts it on the wire', async ({ browser }) => {
  // auto-fill presses and lifts it in one instant, so this is done by hand
  for (const id of ['exp33', 'exp34', 'exp35', 'exp37']) {
    const page = await browser.newPage();
    await page.addInitScript(() => {
      (window as unknown as Heard).__sounds = [];
      const state = { sound: true, liteSuggested: true, lang: 'sien' };
      localStorage.setItem('pg.settings', JSON.stringify({ state, version: 2 }));
    });
    await page.goto('/?debug=1&seed=5');
    await page.getByTestId('open-lab').click();
    await page.getByTestId('start-' + id).click();
    await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId('debug-skip-balance').click();
    await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'balance');
    await page.getByRole('button', { name: 'debug ▾' }).click();
    const touches = () =>
      page.evaluate(
        () => (window as unknown as Heard).__sounds.filter((e) => e.hit === 'touch').length,
      );
    const before = await touches();
    await page.getByTestId('jockey-tap').click();
    await expect.poll(touches, { message: id }).toBe(before + 1);
    await page.close();
  }
});

test('the boiling is dull behind the heater’s wall and clear in the cross-section (D85)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    (window as unknown as Heard).__sounds = [];
    const state = { sound: true, liteSuggested: true, lang: 'sien' };
    localStorage.setItem('pg.settings', JSON.stringify({ state, version: 2 }));
  });
  await page.goto('/?debug=1&seed=5');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-heat').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'heat');
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await page.getByTestId('light-burner').click();
  await page.getByRole('button', { name: '×30', exact: true }).click();
  const boil = () =>
    page.evaluate(
      () => (window as unknown as Heard).__sounds.filter((e) => e.bed === 'boil').pop() ?? null,
    );
  await expect.poll(async () => (await boil())?.level ?? 0, { timeout: 90_000 }).toBeGreaterThan(0);
  expect((await boil())!.clear).toBe(0);
  await page.getByTestId('cut-heater').click();
  await expect.poll(async () => (await boil())!.clear).toBe(1);
  await page.getByTestId('cut-heater').click();
  await expect.poll(async () => (await boil())!.clear).toBe(0);
});
