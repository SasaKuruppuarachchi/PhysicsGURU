/**
 * "Still curious?" (D94): reached from the end of the detailed film, the list of films and the
 * results; it calls nobody until a link is tapped, and leaves the practical as it was.
 */
import { expect, test, type Page } from '@playwright/test';

interface Player {
  __study?: { ends: number[]; seek: (T: number) => void; ready: () => boolean };
}

/** 44 px targets, 15 px text and nothing wider than the screen. */
async function look(page: Page, root: string): Promise<void> {
  const before = page.viewportSize()!;
  for (const [width, height] of [
    [360, 640],
    [760, 380],
  ] as const) {
    await page.setViewportSize({ width, height });
    const bad = await page.locator(root).evaluate((el) => {
      const name = (e: Element) => `${e.tagName} ${e.textContent?.slice(0, 40)}`;
      const seen = [...el.querySelectorAll('*')].filter(
        (e) => e.getBoundingClientRect().width > 0 && !e.closest('svg'),
      );
      return {
        small: seen
          .filter((e) => e.matches('button, a'))
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width < 43.9 || r.height < 43.9;
          })
          .map(name),
        tiny: seen
          .filter((e) => e.matches('p, span, strong, li, button, td, h1, h2, h3'))
          .filter((e) => e.textContent?.trim() && parseFloat(getComputedStyle(e).fontSize) < 15)
          .map(name),
        wide: seen.filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map(name),
      };
    });
    expect(bad, `${root} at ${width}x${height}`).toEqual({ small: [], tiny: [], wide: [] });
  }
  await page.setViewportSize(before);
}

test('from the end of the film, down the page, with no call to another site', async ({ page }) => {
  test.setTimeout(180_000);
  const outside: string[] = [];
  const errors: string[] = [];
  page.on('request', (r) => {
    if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) outside.push(r.url());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByTestId('open-studies').click();
  await page.getByTestId('study-exp26').click();
  await page.waitForFunction(() => (window as unknown as Player).__study?.ready(), undefined, {
    timeout: 40_000,
  });
  await expect(page.getByTestId('study-curious')).toHaveCount(0); // only at the end
  await page.evaluate(() => {
    const s = (window as unknown as Player).__study!;
    s.seek(s.ends.at(-1)! - 0.6);
  });
  await page.getByTestId('study-play').click();
  await page.getByTestId('study-curious-open').click({ timeout: 15_000 });

  // the question comes before the answer, everywhere
  await expect(page.getByTestId('curious')).toBeVisible();
  await expect(page.getByTestId('curious-answer')).toHaveCount(0);
  await page.getByTestId('curious-answer-show').click();
  await expect(page.getByTestId('curious-answer')).toBeVisible();
  for (const x of ['radiator', 'silo', 'body'])
    await page.getByTestId(`curious-around-${x}`).click();
  await page.getByTestId('curious-home-show').click();
  await expect(page.getByTestId('curious-mole')).not.toContainText('24.5');
  await page.getByTestId('curious-mole-show').click();
  await expect(page.getByTestId('curious-mole')).toContainText('24.5');
  await look(page, '.curious');
  for (const a of await page.locator('.cu-links a').all()) {
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', /noopener/);
  }

  // a test: the guess first, then the bench and the curve, then why
  await page.getByTestId('curious-if-hills').click();
  await page.getByTestId('whatif-same').click();
  await expect(page.getByTestId('whatif-result')).toHaveCount(0);
  await page.getByTestId('whatif-skip').click();
  await expect(page.getByTestId('whatif-result')).toHaveAttribute('data-verdict', 'lower');
  await look(page, '.whatif');
  await page.getByTestId('whatif-next').click();
  await expect(page.getByTestId('whatif-higher')).toBeVisible();
  await page.getByTestId('whatif-close').click();
  await expect(page.getByTestId('curious-if-count')).toContainText('1');

  // the phone's Back goes to the list of films, not into the film again
  await page.goBack();
  await expect(page.getByTestId('study-list')).toBeVisible();
  await page.getByTestId('curious-exp26').click();
  await page.getByTestId('curious-practical').click();
  await expect(page.getByTestId('exp26-screen')).toBeVisible();
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('from the results: a test runs to its end, and the results are as they were', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-results').click();
  await expect(page.getByTestId('results-saved')).not.toBeEmpty({ timeout: 60_000 });
  // the developer's panel lies over the page's own buttons
  await page.addStyleTag({ content: '.debug-panel { display: none }' });
  // (not the XP: it is still counting up)
  const shown = () =>
    Promise.all(
      ['results-material', 'results-S', 'results-mistakes'].map(async (id) =>
        (await page.getByTestId(id).count()) ? page.getByTestId(id).innerText() : '',
      ),
    );
  const before = await shown();
  await page.getByTestId('curious-open').click();
  await page.getByTestId('curious-if-aluminium').click();
  await page.getByTestId('whatif-higher').click();
  await expect(page.getByTestId('whatif-result')).toHaveAttribute('data-verdict', 'higher', {
    timeout: 90_000,
  });
  await page.getByTestId('whatif-close').click();
  // Back closes the page and stays at the results
  await page.goBack();
  await expect(page.getByTestId('curious')).toHaveCount(0);
  await expect(page.getByTestId('results')).toBeVisible();
  expect(await shown()).toEqual(before);
  // the next attempt starts fresh, with its own lab
  await page.getByTestId('again').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible();
});

/** Every page there is: what it shows fits, and every test opens and ends without an error. */
const PAGES = [
  ...['exp21i', 'exp21ii', 'exp22i', 'exp22ii', 'exp25', 'exp26', 'exp27', 'exp28', 'exp29'],
  ...['exp30', 'exp31', 'exp32', 'exp33', 'exp34', 'exp35', 'exp37'],
];
for (const id of PAGES)
  test(`${id}: the page and all its tests`, async ({ page }) => {
    test.setTimeout(300_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    await page.getByTestId('open-studies').click();
    await expect(page.locator('.curious-door')).toHaveCount(PAGES.length);
    await page.getByTestId(`curious-${id}`).click();
    await page.getByTestId('curious-answer-show').click();
    for (const c of await page.locator('.cu-around-card button').all()) await c.click();
    await page.getByTestId('curious-home-show').click();
    // no text key instead of a text
    expect(await page.getByTestId('curious').innerText()).not.toMatch(/curious\.|\{\{/);
    await look(page, '.curious');
    const tests = page.locator('.cu-tests button');
    const n = await tests.count();
    expect(n).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < n; i++) {
      await tests.nth(i).click();
      await page.getByTestId('whatif-same').click();
      await page.getByTestId('whatif-skip').click();
      await expect(page.getByTestId('whatif-result')).toBeVisible();
      expect(await page.getByTestId('whatif').innerText()).not.toMatch(/curious\.|\{\{|NaN/);
      if (i === 0) await look(page, '.whatif');
      await page.getByTestId('whatif-close').click();
    }
    await expect(page.getByTestId('curious-if-count')).toContainText(String(n));
    expect(errors).toEqual([]);
  });
