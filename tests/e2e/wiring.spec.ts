import { expect, test } from '@playwright/test';

/** The wiring steps on a small phone (D74, D75): the sheet hides no terminal, and each is big enough. */
test.use({ viewport: { width: 360, height: 640 } });

const EXPS = ['32', '33', '34', '35', '37'];

for (const n of EXPS)
  test(`exp${n}: every terminal of the board can be touched on a small phone`, async ({ page }) => {
    await page.goto('/?debug=1&seed=7');
    await page.getByTestId('open-lab').click();
    await page.getByTestId('start-exp' + n).click();
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId('debug-skip-wire').click();
    await page.getByRole('button', { name: 'debug ▾' }).click();
    const panel = page.getByTestId('stage-panel');
    await expect(panel).toHaveAttribute('data-stage', 'wire');

    // the circuit to build comes first, and one button brings it back
    await expect(page.getByTestId('circuit-diagram')).toBeVisible();
    await expect(page.getByTestId('wiring-board')).toHaveCount(0);
    await page.getByTestId('diagram-close').click();
    await expect(page.getByTestId('wiring-board')).toBeVisible();
    await page.getByTestId('show-diagram').click();
    await expect(page.getByTestId('circuit-diagram')).toBeVisible();
    await page.getByTestId('show-diagram').click();
    const board = page.getByTestId('wiring-board');
    await expect(board).toBeVisible();
    // the overlay ends where the sheet begins (the sheet may still be moving)
    await expect
      .poll(() =>
        page.evaluate(() => {
          const o = document.querySelector('.stage-overlay')!.getBoundingClientRect();
          const p = document.querySelector('.stage-panel')!.getBoundingClientRect();
          return Math.round(o.bottom - p.top);
        }),
      )
      .toBeLessThanOrEqual(1);
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll('.wiring-board .terminal')].flatMap((t) => {
        t.scrollIntoView({ block: 'nearest' });
        const r = t.querySelector('circle')!.getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const ok = r.width >= 43.95 && !!top && t.contains(top);
        return ok ? [] : [`${t.getAttribute('data-testid')} ${r.width.toFixed(1)}`];
      }),
    );
    expect(bad).toEqual([]);
  });

test('exp35: rewiring opens on circuit (b), and the board keeps the wires of (a)', async ({
  page,
}) => {
  await page.goto('/?debug=1&seed=7');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp35').click();
  await page.getByRole('button', { name: 'debug ▸' }).click();
  await page.getByTestId('debug-skip-rewire').click();
  await page.getByRole('button', { name: 'debug ▾' }).click();
  await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'rewire');
  await expect(page.getByTestId('circuit-diagram')).toBeVisible();
  await page.getByTestId('diagram-close').click();
  await expect(page.getByTestId('wire-pot.A-D.+')).toHaveCount(1);
});
