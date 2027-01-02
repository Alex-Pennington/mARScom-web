// SETTINGS e and a core that stands still while its connections stay open (web#78): SIGSTOP, then SIGCONT.
// SETTINGS e turns EMCON on as F11 does (the order leaves without a status read first), the strip says that the core
// does not answer, and an old "not turned on" line goes away when the strip says ON. The release keeps its question.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { API, act, actionId, fkey, line, open, releaseEmcon, screenKey, words, yes } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'stops the core process: the disposable pair only');

/** The process of the core that serves this station's line API. */
function corePid(): number {
  for (const d of readdirSync('/proc').filter((n) => /^\d+$/.test(n))) {
    try {
      const args = readFileSync(`/proc/${d}/cmdline`, 'utf8').split('\0');
      const port = args.indexOf('--api-port');
      if (args[0].endsWith('appliance-core') && port > 0 && args[port + 1] === String(API)) return Number(d);
    } catch {
      // gone, or not ours to read
    }
  }
  throw new Error(`no appliance-core with --api-port ${API}`);
}

/** EMCON as the core's own status tells it. */
const emcon = async () => (await line(API, { cmd: 'status' })).emcon;

/** SETTINGS with EMCON off, as an operator gets there. */
async function settings(page: Page): Promise<void> {
  await releaseEmcon();
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId(actionId('radio-SETTINGS', 'emcon-on'))).toBeVisible();
  await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off');
}

/** SETTINGS e pressed while the core stands still; it goes on afterwards in every case. */
async function eWhileStill(page: Page, use: () => Promise<void>): Promise<void> {
  await settings(page);
  const pid = corePid();
  process.kill(pid, 'SIGSTOP');
  try {
    await page.keyboard.press(act('radio-SETTINGS', 'emcon-on'));
    await use();
  } finally {
    process.kill(pid, 'SIGCONT');
  }
}

test('SETTINGS e while the core stands still: EMCON is on by the core status when it goes on', async ({ page }) => {
  try {
    await eWhileStill(page, async () => {
      // Past the time limit of a status read (5 s), inside that of EMCON on (20 s).
      await page.waitForTimeout(8000);
    });
    await expect.poll(emcon, { timeout: 15_000 }).toBe(true);
    await expect(page.getByTestId('confirm')).toHaveCount(0);
  } finally {
    await releaseEmcon();
  }
});

test('SETTINGS e while the core stands still: the strip says no answer and that EMCON was asked', async ({ page }) => {
  try {
    await eWhileStill(page, async () => {
      await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-no-answer'), { timeout: 15_000 });
      await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-asked');
    });
    await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'), { timeout: 20_000 });
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
  } finally {
    await releaseEmcon();
  }
});

test('SETTINGS e: the refusal of an EMCON ON with no reply goes away when the strip says ON', async ({ page }) => {
  test.setTimeout(90_000);
  const help = page.getByTestId('help-line');
  const noReply = words('core.no-reply-in', { s: 20 });
  try {
    await eWhileStill(page, async () => {
      await expect(help).toContainText(noReply, { timeout: 30_000 });
    });
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
    await expect(help).not.toContainText(noReply);
  } finally {
    await releaseEmcon();
  }
});

test('SETTINGS e with EMCON on still asks before it turns it off', async ({ page }) => {
  try {
    await settings(page);
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
    await expect(page.getByTestId(actionId('radio-SETTINGS', 'emcon-off'))).toBeVisible();
    await page.keyboard.press(act('radio-SETTINGS', 'emcon-off'));
    const q = page.getByTestId('confirm');
    await expect(q).toContainText(words('act.emcon.off.ask'));
    // Nothing is released before the y.
    expect(await emcon()).toBe(true);
    await yes(page);
    await expect.poll(emcon, { timeout: 15_000 }).toBe(false);
  } finally {
    await releaseEmcon();
  }
});
