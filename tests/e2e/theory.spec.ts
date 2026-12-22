import { expect, test } from '@playwright/test';

/** the film's handle (src/ui/TheoryPlayer.tsx) */
interface Player {
  __theory?: {
    duration: number;
    seek: (t: number) => void;
    pause: () => void;
    calls: () => number;
    at: () => number;
    ready: () => boolean;
  };
}

test('the theory intro plays once, asks for a guess, and becomes the practical (D72)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('theory')).toBeVisible();
  await expect(page.getByTestId('stage-panel')).toHaveCount(0);
  const guess = page.getByTestId('guess-1');
  await expect(guess).toBeVisible({ timeout: 40_000 });
  expect((await guess.boundingBox())!.height).toBeGreaterThanOrEqual(43.95);
  await guess.click();
  await expect(page.locator('.theory-yours')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.theory-yours')).toContainText('64 °C');
  // it goes on into the lab by itself: one canvas, step 1
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId('theory')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('canvas')).toHaveCount(1);
  // again from its button; Skip can be pressed (the 🐞 button once lay over it)
  await page.getByTestId('theory-replay').click();
  await page.getByTestId('theory-skip').click();
  await expect(page.getByTestId('theory')).toHaveCount(0, { timeout: 15_000 });
  // the next visit starts with the practical
  await page.reload();
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('theory')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the picture stands still while new words are read, and a tap goes on (D82)', async ({
  page,
}) => {
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await page.waitForFunction(() => (window as unknown as Player).__theory?.ready(), undefined, {
    timeout: 40_000,
  });
  const at = () => page.evaluate(() => (window as unknown as Player).__theory!.at());
  const stands = async () =>
    page.waitForFunction(
      async (from) => {
        const T = (window as unknown as Player).__theory!;
        const a = T.at();
        await new Promise((r) => setTimeout(r, 200));
        return a > from && T.at() === a;
      },
      await at(),
      { timeout: 20_000 },
    );
  await stands();
  const first = await at();
  await expect(page.locator('[data-label="heat"]')).toBeVisible();
  // by itself, to the next words
  await expect.poll(at, { timeout: 15_000 }).toBeGreaterThan(first + 0.3);
  await stands();
  const second = await at();
  expect(second).toBeGreaterThan(first + 0.5);
  // or at once, with a tap
  const before = Date.now();
  await page.locator('.theory-scene').click({ position: { x: 60, y: 420 } });
  await expect.poll(at, { timeout: 5_000, intervals: [50] }).toBeGreaterThan(second);
  expect(Date.now() - before).toBeLessThan(2_000);
});

test('with reduced motion the intro is stills with a Next button', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  for (let i = 0; i < 7; i++) await page.getByTestId('theory-next').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
});

test('every practical has an intro that draws, runs and hands over to step 1 (D73)', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByTestId('open-lab').click();
  await expect(page.locator('[data-testid^="start-"]')).toHaveCount(16);
  const ids = await page
    .locator('[data-testid^="start-"]')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!.slice(6)));
  expect(ids).toHaveLength(16);
  for (const id of ids) {
    await page.goto('/?debug=1&theory=1&seed=7');
    await page.getByTestId('open-lab').click();
    await page.getByTestId('start-' + id).click();
    await page.waitForFunction(() => (window as unknown as Player).__theory?.ready(), undefined, {
      timeout: 40_000,
    });
    const film = await page.evaluate(async () => {
      const T = (window as unknown as Player).__theory!;
      T.pause();
      let calls = 0;
      for (const share of [0.15, 0.45, 0.75, 1]) {
        T.seek(T.duration * share);
        await new Promise((r) => setTimeout(r, 250));
        calls = Math.max(calls, T.calls());
      }
      const shown = [...document.querySelectorAll<HTMLElement>('.theory .fl')].filter(
        (e) => e.style.visibility === 'visible',
      ).length;
      return { calls, shown };
    });
    expect(film.calls, `${id}: draw calls`).toBeGreaterThan(3);
    expect(film.calls, `${id}: draw calls`).toBeLessThanOrEqual(62);
    expect(film.shown, `${id}: words in the last frame`).toBeGreaterThan(0);
    await page.getByTestId('theory-skip').click();
    await expect(page.getByTestId('stage-panel'), id).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('theory'), id).toHaveCount(0, { timeout: 15_000 });
    await expect(page.locator('canvas'), id).toHaveCount(1);
    expect(errors, id).toEqual([]);
  }
});
