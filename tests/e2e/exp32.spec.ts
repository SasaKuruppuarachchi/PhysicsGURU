import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp32').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

async function type(page: Page, value: string) {
  for (const ch of value) await page.keyboard.press(ch);
  await page.keyboard.press('Enter');
}

test('exp32: set-up, then the circuit is wired by taps and checked', async ({ page }) => {
  await openExp(page);
  for (const item of ['cell', 'key', 'amm', 'r1', 'rheostat', 'volt'])
    await page.getByTestId('place-' + item).click();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'wire');

  // the step opens on the finished circuit diagram
  await page.getByTestId('diagram-close').click();
  const wires: [string, string][] = [
    ['cell.+', 'amm.+'],
    ['amm.-', 'r1.a'],
    ['r1.b', 'rh.A'],
    ['rh.C', 'key.a'],
    ['key.b', 'cell.-'],
    ['volt.+', 'rh.A'],
  ];
  for (const [a, b] of wires) {
    await page.getByTestId('term-' + a).click();
    await page.getByTestId('term-' + b).click();
  }
  // one lead short: the check says so and the stage stays
  await page.getByTestId('check-wiring').click();
  await expect(page.locator('.stage-panel .feedback')).toBeVisible();
  await expect(page.getByTestId('next-stage')).toBeDisabled();
  await page.getByTestId('term-volt.-').click();
  await page.getByTestId('term-rh.C').click();
  await page.getByTestId('check-wiring').click();
  await expect(page.getByTestId('next-stage')).toBeEnabled();
  const t = await page.getByTestId('term-rh.C').boundingBox();
  expect(t!.width).toBeGreaterThanOrEqual(43.95);
});

test('exp32: a reading by hand: hold the key, read V then I', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'read');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'read');
  await expect(page.getByTestId('instruments')).toBeVisible();
  await page.getByTestId('range-amm-0').click();
  await expect(page.getByTestId('range-amm-0')).toHaveAttribute('aria-pressed', 'true');
  // hold the tap key long enough for the needles to settle, then let go
  const key = page.getByTestId('tap-key');
  await key.hover();
  await page.mouse.down();
  await expect(key).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect(key).toHaveAttribute('aria-pressed', 'false');

  await page.getByTestId('read-meters').click();
  const V = Number(await page.getByTestId('meter-volt').getAttribute('data-value'));
  const I = Number(await page.getByTestId('meter-amm').getAttribute('data-value'));
  expect(V).toBeGreaterThan(0);
  expect(I).toBeGreaterThan(0);
  await type(page, String(Math.round(V)));
  await type(page, String(Math.round(I)));
  await expect(page.getByTestId('point-done')).toBeVisible();
  await expect(page.getByTestId('notebook')).toContainText(String(Math.round(I)));
});

test('exp32: auto run reaches the graph and the results with r and E', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await expect(page.getByTestId('handle-1')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-r')).toContainText('Ω');
  await expect(page.getByTestId('results-E')).toContainText('V');
});
