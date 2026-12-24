import { expect, test, type Page } from '@playwright/test';

// Hints after wrong tries, unlocking and free passes (D87, D88), as a student meets them.
const mode = (page: Page, m: 'exam' | 'practice') =>
  page.evaluate((v) => {
    localStorage['pg.settings'] = JSON.stringify({ state: { mode: v }, version: 2 });
  }, m);

async function open(page: Page, skip: string, id = 'exp21i') {
  await page.goto('/?debug=1&seed=5');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-' + id).click();
  await expect(page.getByTestId('stage-panel')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-' + skip).click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
}

async function type(page: Page, step: string, v: string) {
  await page.getByTestId('calc-' + step).click();
  const pad = page.getByTestId('calc-pad');
  for (const ch of v) await pad.getByRole('button', { name: ch, exact: true }).click();
  await pad.locator('button.primary').click();
}

test('three hints, then the film or unlocking, with a free pass from the exam', async ({
  page,
}) => {
  await page.goto('/');
  await mode(page, 'exam');
  await open(page, 'results');
  await expect(page.getByTestId('results-rewards')).toContainText('3× XP bonus');
  await expect(page.getByTestId('results-rewards')).toContainText('1/3');
  await expect(page.getByTestId('results-saved')).not.toBeEmpty();

  await mode(page, 'practice');
  await open(page, 'calc');
  // 21(i), seed 5: θ′ = 119°8′, θ″ = 119°0′
  await type(page, 't1', '119°8');
  await type(page, 't2', '119°0');
  await type(page, 'twoA', '119°4');
  await type(page, 'A', '10');
  await page.getByTestId('calc-check').click();
  const help = page.getByTestId('help-A');
  await expect(help).toHaveAttribute('data-hint', '1');
  await expect(help).toContainText('80 %');
  await expect(page.getByTestId('help-t1')).toHaveCount(0);

  await page.getByTestId('calc-check').click(); // the same answer: no new hint
  await expect(help).toHaveAttribute('data-hint', '1');
  for (const [v, hint] of [
    ['20', '2'],
    ['30', '3'],
  ] as const) {
    await type(page, 'A', v);
    await page.getByTestId('calc-check').click();
    await expect(help).toHaveAttribute('data-hint', hint);
    await expect(page.getByTestId('unlock-A')).toHaveCount(0);
  }
  await expect(help).toContainText('119°4′ ÷ 2 = ?');
  await type(page, 'A', '40');
  await page.getByTestId('calc-check').click();
  await expect(page.getByTestId('unlock-A')).toBeVisible();
  for (const id of ['unlock-A', 'pass-A', 'help-film-A'])
    expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(44);

  // the detailed film, and back to the same step
  await page.getByTestId('help-film-A').click();
  await expect(page.locator('.study').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('.study')).toHaveCount(0);
  await expect(page.getByTestId('unlock-A')).toBeVisible();

  await page.getByTestId('pass-A').click();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await page.getByTestId('confirm-yes').click();
  await expect(page.getByTestId('calc-A')).toContainText('59°32′');
  await expect(page.getByTestId('calc-A')).toBeDisabled();
  await expect(page.getByTestId('unlocked-A')).toBeVisible();
  await expect(page.getByRole('status').first()).toContainText('59°32′');
  await page.getByTestId('next-stage').click();
  await expect(page.getByTestId('viva-question')).toBeVisible();
});

test('started again after unlocking: the fields are open, and it can be unlocked again', async ({
  page,
}) => {
  await page.goto('/');
  await mode(page, 'practice');
  await open(page, 'calc');
  await type(page, 't1', '119°8');
  await type(page, 't2', '119°0');
  await type(page, 'twoA', '119°4');
  for (const v of ['10', '20', '30', '40']) {
    await type(page, 'A', v);
    await page.getByTestId('calc-check').click();
  }
  await page.getByTestId('unlock-A').click();
  await page.getByTestId('confirm-yes').click();
  await expect(page.getByTestId('calc-A')).toBeDisabled();
  // the debug tools of this test lie over the footer
  await page.addStyleTag({ content: '[data-testid=debug-panel]{display:none}' });
  await page.getByRole('button', { name: /Restart/ }).click();
  for (const s of ['t1', 't2', 'twoA', 'A'])
    await expect(page.getByTestId('calc-' + s)).toBeEnabled();
  await expect(page.getByTestId('calc-check')).toBeDisabled();
  await type(page, 't1', '119°8');
  await expect(page.getByTestId('calc-t1')).toContainText('119°8′');
});

test('a table opens its hints too; the notebook keeps the relations until the second', async ({
  page,
}) => {
  await page.goto('/');
  await mode(page, 'practice');
  await open(page, 'table', 'exp33');
  await type(page, 'invRp', '7');
  await type(page, 'invL', '7');
  await page.getByTestId('calc-check').click();
  await expect(page.getByTestId('help-invRp')).toHaveAttribute('data-hint', '1');
  await type(page, 'invRp', '8');
  await page.getByTestId('calc-check').click();
  await expect(page.getByTestId('help-invRp')).toHaveAttribute('data-hint', '2');
  // two wrong checks no longer open the table
  await expect(page.getByTestId('next-stage')).toBeDisabled();
  await expect(page.getByTestId('notebook')).toContainText('…');

  await open(page, 'calc', 'exp33');
  await expect(page.getByTestId('formulas-hidden').first()).toBeVisible();
  await expect(page.getByTestId('notebook')).not.toContainText('R = 100 G');
  await expect(page.getByTestId('stage-panel')).not.toContainText('100 G');
  for (const s of ['G', 'C', 'dR']) await type(page, s, '5');
  await type(page, 'R', '3');
  await page.getByTestId('calc-check').click();
  await expect(page.getByTestId('notebook')).not.toContainText('R = 100 G');
  await type(page, 'R', '4');
  await page.getByTestId('calc-check').click();
  await expect(page.getByTestId('notebook')).toContainText('R = 100 G');
});
