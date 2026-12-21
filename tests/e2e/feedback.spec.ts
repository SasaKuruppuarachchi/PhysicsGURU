/**
 * The 🐞 tester report (D64): opened from a lab, it carries the experiment, step and seed; it is
 * sent at once when the server answers and waits on the device when it does not. The preview
 * server has no Function, so /api/feedback is answered here.
 */
import { expect, test } from '@playwright/test';

test('a report from a lab carries the step and goes out when the server answers', async ({
  page,
}) => {
  const bodies: Record<string, unknown>[] = [];
  let up = false;
  await page.route('**/api/feedback', async (route) => {
    if (!up) return route.abort('internetdisconnected');
    bodies.push(route.request().postDataJSON() as Record<string, unknown>);
    await route.fulfill({ status: 201, contentType: 'application/json', body: '{"ok":true}' });
  });

  await page.goto('/?debug=1&seed=5');
  await page.getByTestId('open-lab').click();
  await page.getByTestId('start-exp26').click();
  await expect(page.getByTestId('exp26-screen')).toBeVisible({ timeout: 20_000 });

  // server down: the report waits on the device, the button shows how many wait
  await page.getByTestId('feedback-open').click();
  const panel = page.getByTestId('feedback-panel');
  await expect(panel).toBeVisible();
  // touch targets and text sizes in the panel
  const sizes = await panel.evaluate((el) => ({
    // the checkbox is small, but its whole label (≥ 44 px) is the target
    small: [...el.querySelectorAll('button, input:not([type=checkbox]), textarea, .fb-attach')]
      .map((b) => b.getBoundingClientRect())
      .filter((r) => r.width > 0 && (r.width < 43.95 || r.height < 43.95)).length,
    tiny: [...el.querySelectorAll('p, span, label, small, h2')]
      .filter((e) => e.textContent?.trim())
      .map((e) => parseFloat(getComputedStyle(e).fontSize))
      .filter((px) => px < 15).length, // body text floor at the default size (D65)
  }));
  expect(sizes).toEqual({ small: 0, tiny: 0 });
  await expect(page.getByTestId('feedback-send')).toBeDisabled();
  await page.getByTestId('feedback-kind-confusing').click();
  await page.getByTestId('feedback-text').fill('The balance number is hard to read');
  await page.getByTestId('feedback-send').click();
  await expect(page.getByTestId('feedback-queued')).toBeVisible();
  await page.getByText('Close').click();
  await expect(page.getByTestId('feedback-open')).toContainText('1');

  // back online: it goes by itself, once
  up = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByTestId('feedback-open')).not.toContainText('1');
  expect(bodies).toHaveLength(1);
  const r = bodies[0] as {
    kind: string;
    text: string;
    where: { screen: string; exp: string; stage: string; step: number; seed: number };
    state: string;
  };
  expect(r.kind).toBe('confusing');
  expect(r.where).toMatchObject({ screen: 'experiment', exp: 'exp26', step: 1, seed: 5 });
  expect(typeof r.where.stage).toBe('string');
  expect(JSON.parse(r.state).game.stage).toBe(r.where.stage);

  // a second report is sent at once
  await page.getByTestId('feedback-open').click();
  await page.getByTestId('feedback-text').fill('An idea: show the units');
  await page.getByTestId('feedback-kind-idea').click();
  await page.getByTestId('feedback-send').click();
  await expect(page.getByTestId('feedback-sent')).toBeVisible();
  expect(bodies).toHaveLength(2);
});
