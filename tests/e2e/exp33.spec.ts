import { expect, test, type Page } from '@playwright/test';

async function openExp(page: Page, query = '?debug=1&seed=7') {
  await page.goto('/' + query);
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp33').click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
}

async function skipTo(page: Page, id: string) {
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + id).click();
  const close = page.getByRole('button', { name: 'debug ▾' });
  if (await close.count()) await close.click();
}

test('exp33: set-up refuses the coil in the left gap, then the circuit is wired by taps', async ({
  page,
}) => {
  await openExp(page);
  for (const item of ['cell', 'k2', 'galvo', 'protect', 'jockey'])
    await page.getByTestId('place-' + item).click();
  await page.getByTestId('gap-left-coil').click();
  await expect(page.locator('.stage-panel .feedback')).toBeVisible();
  await page.getByTestId('gap-left-box').click();
  await expect(page.getByTestId('gaps-done')).toBeVisible();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'wire');

  // the step opens on the finished circuit diagram
  await page.getByTestId('diagram-close').click();
  const wires: [string, string][] = [
    ['cell.+', 'bridge.A'],
    ['cell.-', 'k2.a'],
    ['k2.b', 'bridge.B'],
    ['bridge.O', 'galvo.a'],
    ['galvo.b', 'prot.a'],
  ];
  for (const [a, b] of wires) {
    await page.getByTestId('term-' + a).click();
    await page.getByTestId('term-' + b).click();
  }
  // one wire short: the check names what is missing
  await page.getByTestId('check-wiring').click();
  await expect(page.locator('.stage-panel .feedback')).toContainText('සර්පණ ස්පර්ශකය');
  await expect(page.getByTestId('next-stage')).toBeDisabled();
  await page.getByTestId('term-prot.b').click();
  await page.getByTestId('term-jockey').click();
  await page.getByTestId('check-wiring').click();
  await expect(page.getByTestId('next-stage')).toBeEnabled();
  // terminals are big enough to tap
  const t = await page.getByTestId('term-bridge.O').boundingBox();
  expect(t!.width).toBeGreaterThanOrEqual(43.95);
});

test('exp33: balancing by hand: keys, a tap on the wire, the reading of l', async ({ page }) => {
  await openExp(page);
  await skipTo(page, 'balance');
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'balance');
  await expect(page.getByTestId('galvo-dial')).toBeVisible();
  await expect(page.getByTestId('scale-zoom')).toBeVisible();
  const k2 = page.getByTestId('key-k2');
  await k2.click();
  await expect(k2).toHaveAttribute('aria-pressed', 'true');
  // a tap: the jockey touches the wire, then lifts by itself
  await page.getByTestId('jockey-tap').click();
  await expect(page.getByTestId('jockey-state')).toContainText('▼');
  await expect(page.getByTestId('jockey-state')).toContainText('▽', { timeout: 3000 });
  // a finger on the strip moves the jockey there
  const strip = page.getByTestId('jockey-strip');
  const box = (await strip.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height / 2);
  await expect(strip).toHaveAttribute('aria-valuenow', /^(29|30|31)(\.\d)?$/);

  // put the jockey at the balance (debug) and read the scale under it
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByRole('button', { name: 'jockey → balance' }).click();
  const x = Number(await strip.getAttribute('aria-valuenow'));
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await page.getByTestId('read-l').click();
  for (const ch of (Math.round(x * 10) / 10).toFixed(1)) await page.keyboard.press(ch);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('l-recorded')).toBeVisible();
  // practice mode: k₂ must be opened before going on
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'balance');
  await expect(page.locator('.stage-panel .feedback')).toContainText('k₂');
  await k2.click();
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'setR');
  await expect(page.getByTestId('stage-note')).toContainText('2/6');
});

test('exp33: auto run reaches the graph with six points and the results with R', async ({
  page,
}) => {
  await openExp(page);
  await skipTo(page, 'graph');
  await expect(page.getByTestId('line-graph')).toBeVisible();
  await expect(page.getByTestId('handle-1')).toBeVisible();
  await skipTo(page, 'results');
  await expect(page.getByTestId('results-R')).toContainText('Ω');
  await expect(page.getByTestId('results-ends')).toBeVisible();
});
