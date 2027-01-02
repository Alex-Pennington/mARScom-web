// A core that stands still while its connections stay open (web#78): SIGSTOP, then SIGCONT. SETTINGS e and F11
// send EMCON ON at once, the strip does not say "connected", and an old "not turned on" line goes away.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { API, act, actionId, fkey, line, open, releaseEmcon, screenKey, words } from './core';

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

const emcon = async () => (await line(API, { cmd: 'status' })).emcon;

/**
 * SETTINGS, out of EMCON (`silent`: turned on with F11 first), with the core then standing still for `use`; it goes
 * on afterwards in every case.
 */
async function standsStill(page: Page, use: () => Promise<void>, silent = false): Promise<void> {
  await releaseEmcon();
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId(actionId('radio-SETTINGS', 'emcon-on'))).toBeVisible();
  await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off');
  if (silent) {
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
  }
  const pid = corePid();
  process.kill(pid, 'SIGSTOP');
  try {
    await use();
  } finally {
    process.kill(pid, 'SIGCONT');
  }
}

const ways: [string, () => string][] = [['SETTINGS e', () => act('radio-SETTINGS', 'emcon-on')], ['F11', () => fkey('emcon')]];

for (const [name, press] of ways) {
  test(`${name} while the core stands still: EMCON is on when it goes on`, async ({ page }) => {
    try {
      await standsStill(page, async () => {
        await page.keyboard.press(press());
        // Past the time limit of a status read (5 s), inside that of EMCON on (20 s).
        await page.waitForTimeout(8000);
      });
      await expect.poll(emcon, { timeout: 15_000 }).toBe(true);
      await expect(page.getByTestId('confirm')).toHaveCount(0);
    } finally {
      await releaseEmcon();
    }
  });
}

test('the core stands still: the strip says no answer, not "connected"; EMCON ON can be pressed', async ({ page }) => {
  try {
    await standsStill(page, async () => {
      await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-no-answer'), { timeout: 15_000 });
      await page.keyboard.press(act('radio-SETTINGS', 'emcon-on'));
      await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-asked');
    });
    await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'), { timeout: 20_000 });
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
  } finally {
    await releaseEmcon();
  }
});

test('the refusal of an EMCON ON with no reply goes away when the strip says ON', async ({ page }) => {
  test.setTimeout(90_000);
  const help = page.getByTestId('help-line');
  const noReply = words('core.no-reply-in', { s: 20 });
  try {
    await standsStill(page, async () => {
      await page.keyboard.press(fkey('emcon'));
      await expect(help).toContainText(noReply, { timeout: 30_000 });
    });
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
    await expect(help).not.toContainText(noReply);
  } finally {
    await releaseEmcon();
  }
});

// The three rules for an old "on": the strip (parts.tsx), SETTINGS (Settings.tsx) and F11 and e (App.tsx).
for (const [name, press] of ways) {
  test(`EMCON on, then the core stands still: not known, and ${name} sends ON, not a release question`, async ({ page }) => {
    test.setTimeout(60_000);
    try {
      await standsStill(page, async () => {
        await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-no-answer'), { timeout: 15_000 });
        await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-unknown'));
        await expect(page.getByTestId('settings-emcon')).toHaveText(words('settings-emcon.unknown'));
        await expect(page.getByTestId('settings-emcon-restart')).toHaveCount(0);
        await page.keyboard.press(press());
        await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-asked');
        await expect(page.getByTestId('confirm')).toHaveCount(0);
      }, true);
      await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
      expect(await emcon()).toBe(true);
      await expect(page.getByTestId('confirm')).toHaveCount(0);
    } finally {
      await releaseEmcon();
    }
  });
}
