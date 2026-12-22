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

for (const [w, h] of [
  [360, 640],
  [412, 860],
  [760, 380],
] as const)
  test(`exp35: rewiring opens on circuit (b), its notice off the diagram, at ${w}x${h}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/?debug=1&seed=7');
    await page.getByTestId('open-lab').click();
    await page.getByTestId('start-exp35').click();
    await page.getByRole('button', { name: 'debug ▸' }).click();
    await page.getByTestId('debug-skip-rewire').click();
    await expect(page.getByTestId('stage-panel')).toHaveAttribute('data-stage', 'rewire');
    const diagram = page.getByTestId('circuit-diagram');
    await expect(diagram).toBeVisible();
    // the notice says the keys were opened; it covers neither the diagram nor the panel's buttons
    const notice = page.getByTestId('notice');
    await expect(notice).toBeVisible();
    const clear = async () => {
      const n = (await notice.boundingBox())!;
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.x + n.width).toBeLessThanOrEqual(w);
      expect(n.y + n.height).toBeLessThanOrEqual(h);
      for (const l of [
        page.locator('.stage-overlay'),
        page.getByTestId('show-diagram'),
        page.getByTestId('check-wiring'),
      ]) {
        const b = (await l.boundingBox())!;
        const apart =
          n.x >= b.x + b.width - 1 ||
          b.x >= n.x + n.width - 1 ||
          n.y >= b.y + b.height - 1 ||
          b.y >= n.y + n.height - 1;
        expect(apart, `notice ${JSON.stringify(n)} over ${JSON.stringify(b)}`).toBe(true);
      }
    };
    // (polled: the notice slides in and the sheet may still be moving)
    await expect(clear).toPass({ timeout: 4000 });
    // the board keeps the wires of (a), and the notice stays off it too
    await page.getByTestId('diagram-close').dispatchEvent('click');
    await expect(page.getByTestId('wire-pot.A-D.+')).toHaveCount(1);
    if (await notice.count()) await clear();
  });
