/**
 * Demo-video recorder shared by every experiment's demo script (scripts/demo/<id>.mjs).
 *
 * Records a phone-sized run (390 × 844 CSS px, DPR 2) with Playwright, as the owner reviews the
 * app: on a phone, in an MP4 sent to the remote device. Rules for the story itself (what to show,
 * how slowly) are in docs/EXPERIMENT_PLAYBOOK.md, "Demo video". Convert the .webm it prints with
 * scripts/video.sh. Software rendering is slow, so the app may offer lite mode: "Not now" is
 * tapped after 1.5 s, as a student would.
 */
import { chromium } from '@playwright/test';

export async function startRecording(outDir) {
  const b = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    recordVideo: { dir: outDir, size: { width: 780, height: 1688 } },
  });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    let seen = 0;
    setInterval(() => {
      const b = [...document.querySelectorAll('.toast[role="status"] button')].find(
        (x) => x.textContent.trim() === 'Not now',
      );
      if (!b) {
        seen = 0;
        return;
      }
      if (!seen) seen = performance.now();
      else if (performance.now() - seen > 1500) b.click();
    }, 250);
  });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  const finish = async () => {
    const v = p.video();
    await ctx.close();
    const path = await v.path();
    await b.close();
    console.log('video', path);
    return path;
  };
  return { p, finish, ...helpers(p) };
}

/** Student-like actions on the shared UI (debug panel, number pad, balance, bottom sheet). */
export function helpers(p) {
  const w = (ms) => p.waitForTimeout(ms);
  const hideDebug = () => p.addStyleTag({ content: '.debug-panel{display:none!important}' });
  const js = (sel) => p.evaluate((s) => document.querySelector(s)?.click(), sel);
  const debugClick = async (tid) => {
    await p.evaluate(() => {
      if (!document.querySelector('.debug-panel.open'))
        document.querySelector('.debug-panel > button').click();
    });
    await w(150);
    await js(`[data-testid="${tid}"]`);
    await w(150);
    await p.evaluate(() => {
      if (document.querySelector('.debug-panel.open'))
        document.querySelector('.debug-panel > button').click();
    });
  };
  const skip = (id) => debugClick(`debug-skip-${id}`);
  const tryDo = async (name, f) => {
    try {
      await f();
    } catch (e) {
      console.log('FAILED', name, e.message.split('\n')[0]);
    }
  };
  const stage = () => p.getByTestId('stage-panel').getAttribute('data-stage');
  const next = async () => {
    await p.getByTestId('next-stage').click({ timeout: 5000 });
    await w(1500);
    console.log('stage', await stage());
  };

  const dbg = async (re) => {
    await p.evaluate(() => {
      if (!document.querySelector('.debug-panel.open'))
        document.querySelector('.debug-panel > button').click();
    });
    await w(120);
    const txt = await p.locator('.debug-panel').innerText();
    await p.evaluate(() => {
      if (document.querySelector('.debug-panel.open'))
        document.querySelector('.debug-panel > button').click();
    });
    return parseFloat(txt.match(re)[1]);
  };
  const typeReading = async (val) => {
    await p.getByTestId('read-thermo').click();
    await w(1400);
    const pad = p.getByTestId('numpad');
    for (const ch of val) {
      await pad.getByRole('button', { name: ch, exact: true }).click();
      await w(240);
    }
    await w(500);
    await p.getByTestId('numpad-ok').click();
    await w(1300);
    const warn = await p.locator('.reading-pad .feedback.warn').count();
    if (warn) console.log('reading rejected', val);
  };
  const weigh = async (label) => {
    const st = () => p.getByTestId('pointer-state').getAttribute('data-state');
    await p.getByTestId('pointer-state').waitFor();
    await w(1200);
    const click = async (sel) => {
      await p.locator(sel).click();
      await w(280);
    };
    // start from zero, as on a real balance
    const vals0 = await p.locator('.beam-value').allInnerTexts();
    for (let beam = 0; beam < 4; beam++) {
      let v = parseFloat(vals0[beam]);
      if (beam === 3) {
        while (v >= 0.1) {
          await p.locator('[aria-label="Less 0.1 g"]').click();
          await w(110);
          v = parseFloat((await p.locator('.beam-value').allInnerTexts())[3]);
        }
      }
      while (v > 0) {
        await p.locator(`[data-testid="rider-${beam}-minus"]`).click();
        await w(110);
        v = parseFloat((await p.locator('.beam-value').allInnerTexts())[beam]);
      }
    }
    await w(500);
    for (let pass = 0; pass < 3 && (await st()) !== 'ok'; pass++)
      outer: for (let beam = 0; beam < 4; beam++) {
        const steps =
          beam === 3
            ? [
                ['[aria-label="More 0.1 g"]', '[aria-label="Less 0.1 g"]'],
                ['[data-testid="rider-3-plus"]', '[data-testid="rider-3-minus"]'],
              ]
            : [[`[data-testid="rider-${beam}-plus"]`, `[data-testid="rider-${beam}-minus"]`]];
        for (const [plus, minus] of steps) {
          for (let i = 0; i < 12; i++) {
            const s = await st();
            if (s === 'ok') break outer;
            if (s === 'light') {
              await click(minus);
              break;
            }
            await click(plus);
          }
          if ((await st()) === 'ok') break outer;
        }
      }
    if ((await st()) !== 'ok') {
      console.log(label, 'not balanced, auto-fill');
      await debugClick('debug-autofill');
      await w(1500);
      return;
    }
    await w(1200);
    const vals = await p.locator('.beam-value').allInnerTexts();
    const sum = vals.reduce((a, v) => a + parseFloat(v), 0).toFixed(2);
    console.log(label, await st(), vals.join(' + '), '=', sum);
    await p.getByTestId('enter-mass').click();
    await w(800);
    const pad = p.getByTestId('numpad');
    for (const ch of sum) {
      await pad.getByRole('button', { name: ch, exact: true }).click();
      await w(220);
    }
    await w(600);
    await p.getByTestId('numpad-ok').click();
    await w(1800);
  };
  const swipe = async (dy) => {
    const hb = await p.getByTestId('sheet-handle').boundingBox();
    const x = hb.x + hb.width / 2,
      y = hb.y + 10;
    await p.mouse.move(x, y);
    await p.mouse.down();
    for (let i = 1; i <= 12; i++) {
      await p.mouse.move(x, y + (dy * i) / 12);
      await w(25);
    }
    await p.mouse.up();
    await w(900);
  };

  return { w, hideDebug, js, debugClick, skip, tryDo, stage, next, dbg, typeReading, weigh, swipe };
}
