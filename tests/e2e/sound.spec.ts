/** The effect sounds of practical 26 (D83): off until the student switches them on, then in step. */
import { expect, test } from '@playwright/test';

interface Heard {
  __sounds: { hit?: string; bed?: string; level: number }[];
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
