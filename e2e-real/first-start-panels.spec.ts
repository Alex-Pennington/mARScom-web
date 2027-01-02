// Run this file alone against an empty, disconnected core (GALE_REAL_MODE=fresh).
// The setup form saves one synthetic call. Stop at STATION.
import { expect, test } from '@playwright/test';
import { words, yes } from './core';
import { observe, read } from './replies';

// A separate startup mode, as in setup.spec.ts. Run against its own empty store.

if (process.env.GALE_REAL_MODE === 'fresh') test('first start shows the saved station and the next step returned by SETUP', async ({ page }) => {
  const call = 'QQ9TEST';
  const checkpoint = observe(page);
  const opening = checkpoint();
  await page.goto('/');
  const setup = page.getByTestId('screen-first-run');
  await expect(setup).toBeVisible();
  const form = await opening('form_get', { form: 'SETUP' });
  expect((form.fields as { key: string }[]).map(field => field.key)).toEqual(['call']);
  await expect(setup.getByTestId('setup-f-net_word')).toHaveCount(0);
  await expect(setup.getByTestId('setup-f-call')).toBeFocused();
  await page.keyboard.type(call.toLowerCase());
  const saving = checkpoint();
  await page.keyboard.press('Enter');
  await yes(page, words('setup-ask.title', { call }));
  const saved = await saving('form_submit', { form: 'SETUP', call });
  const result = saved.result as { call: string; next: string; keys_made: boolean };
  expect(result.call).toBe(call);
  expect(result.keys_made).toBe(true);
  expect(result.next).toContain(call);

  // The core closes the setup port and starts the station against the saved store.
  const station = page.getByTestId('screen-STATION');
  await expect(station).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  const fresh = station.getByTestId('station-fresh');
  await expect(fresh).toBeVisible();
  await expect(fresh).toHaveText(words('station-fresh.pre') + result.call + words('station-fresh.post'));
  const next = station.getByTestId('station-next');
  await expect(next).toBeVisible();
  await expect(next).toHaveText(words('act.core-says', { warning: result.next }));

  // Negative evidence only. The station call is editable, and first start hides keying.
  const settings = await read('settings_list', { group: 'station' });
  expect(settings.settings).toContainEqual(expect.objectContaining({ key: 'station', class: 'operator', value: call }));
  await expect(station.getByTestId('station-call-locked')).toHaveCount(0);
  await expect(station.getByTestId('station-keying')).toHaveCount(0);
  const status = await read('status');
  expect(status).toMatchObject({ station: call, sent: 0, queued: 0, emcon: true });
});
