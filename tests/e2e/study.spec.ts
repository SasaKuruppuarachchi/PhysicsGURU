/**
 * The detailed theory animations (D78): from their door on the home screen, from step 1 and from
 * the results of a practical. They wait for the student at the end of every part, and leave the
 * practical as it was.
 */
import { expect, test, type Page } from '@playwright/test';

/** the lesson's handle (src/ui/StudyPlayer.tsx) */
interface Player {
  __study?: {
    ends: number[];
    seek: (T: number) => void;
    calls: () => number;
    ready: () => boolean;
  };
}
const ready = (page: Page) =>
  page.waitForFunction(() => (window as unknown as Player).__study?.ready(), undefined, {
    timeout: 40_000,
  });

test('from the home screen: its own pace, a question, and on to the practical', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByTestId('open-studies').click();
  await expect(page.locator('[data-testid^="study-exp"]')).toHaveCount(16);
  await page.getByTestId('study-exp26').click();
  await ready(page);
  await expect(page.getByTestId('study-title')).toContainText('1/6');

  // it runs by itself through the part and then waits
  await expect(page.getByTestId('study-play')).toHaveText('⏸');
  const first = await page.getByTestId('study-say').textContent();
  await expect(page.getByTestId('study-say')).not.toHaveText(first!, { timeout: 30_000 });
  await page.getByTestId('study-back').click();
  await expect(page.getByTestId('study-say')).toHaveText(first!);
  await page.evaluate(() => {
    const s = (window as unknown as Player).__study!;
    s.seek(s.ends[3]! - 0.6);
  });
  await page.getByTestId('study-play').click();
  await expect(page.getByTestId('study-play')).toHaveText('↺', { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(page.getByTestId('study-title')).toContainText('1/6'); // still waiting

  // part 2 from the list of parts; its question at the end
  await page.getByTestId('study-parts').click();
  await page.getByTestId('study-part-2').click();
  await page.evaluate(() => {
    const s = (window as unknown as Player).__study!;
    s.seek(s.ends[7]! - 0.6);
  });
  await page.getByTestId('study-play').click();
  await page.getByTestId('study-answer-2').click({ timeout: 15_000 });
  await expect(page.getByTestId('study-why')).toContainText('✗');
  await expect(page.getByTestId('study-why')).toContainText('✓');

  // the end offers the practical
  await page.getByTestId('study-parts').click();
  await page.getByTestId('study-part-6').click();
  await page.evaluate(() => {
    const s = (window as unknown as Player).__study!;
    s.seek(s.ends.at(-1)! - 0.6);
  });
  await page.getByTestId('study-play').click();
  await page.getByTestId('study-done').click({ timeout: 15_000 });
  await expect(page.getByTestId('exp26-screen')).toBeVisible({ timeout: 20_000 });
  expect(errors).toEqual([]);
});

test('from step 1 and from the results: the practical is as it was', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  const panel = page.getByTestId('stage-panel');
  await expect(panel).toBeVisible({ timeout: 20_000 });
  const step1 = await panel.locator('h2').first().textContent();
  await page.getByTestId('study-open').click();
  await ready(page);
  await expect(page.locator('canvas')).toHaveCount(1); // one 3D view at a time
  await page.goBack(); // the phone's Back closes the lesson, not the practical
  await expect(page.getByTestId('study')).toHaveCount(0);
  await expect(panel.locator('h2').first()).toHaveText(step1!);
  await expect(page.locator('canvas')).toHaveCount(1);

  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-results').click();
  // the developer panel lies over the foot of the results
  await page.addStyleTag({ content: '.debug-panel { display: none !important }' });
  const results = page.locator('.results-screen');
  await expect(results).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('study-open')).toBeVisible();
  await page.waitForTimeout(3000); // the XP counts up first
  const before = await results.innerText();
  await page.getByTestId('study-open').click();
  await ready(page);
  await page.getByTestId('study-close').click();
  await expect(page.getByTestId('study')).toHaveCount(0);
  expect(await results.innerText()).toBe(before);
});

test('every lesson draws, within the budget, and with reduced motion it is stills', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByTestId('open-studies').click();
  const ids = await page
    .locator('[data-testid^="study-exp"]')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.testid!));
  for (const id of ids) {
    await page.getByTestId(id).click();
    await ready(page);
    await expect(page.getByTestId('study-play'), id).toHaveCount(0);
    const say = await page.getByTestId('study-say').textContent();
    await page.getByTestId('study-next').click();
    await expect(page.getByTestId('study-say'), id).not.toHaveText(say!);
    const calls = await page.evaluate(async () => {
      const s = (window as unknown as Player).__study!;
      let most = 0;
      for (const T of s.ends) {
        s.seek(T - 0.5);
        await new Promise((r) => setTimeout(r, 120));
        most = Math.max(most, s.calls());
      }
      return most;
    });
    expect(calls, id).toBeGreaterThan(3);
    expect(calls, id).toBeLessThanOrEqual(66);
    await page.getByTestId('study-close').click();
    await expect(page.getByTestId('study-list')).toBeVisible();
  }
  expect(errors).toEqual([]);
});
