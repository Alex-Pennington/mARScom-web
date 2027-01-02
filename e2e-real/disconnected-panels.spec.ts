// Use only the disconnected #87 core fixture. Its controller socket must stay absent.
// Read the displays only. Never use a controller probe or an ALE or keying action.
import { expect, test } from '@playwright/test';
import { act, fkey, ME, open, screenKey, words } from './core';
import { observe, read } from './replies';

// A separate startup mode, as in setup.spec.ts. Run against its own empty store.

if (process.env.GALE_REAL_MODE === 'controller-write') test('STATION shows the configured keying rows while controller reads fail in SETTINGS and BOOK', async ({ page }) => {
  const checkpoint = observe(page);
  const before = await read('status');
  expect(before).toMatchObject({ station: ME, emcon: true, sent: 0, queued: 0 });
  expect(before.keying).toMatchObject({ gale_key_fitted: true });
  await open(page);

  const opening = checkpoint();
  await page.keyboard.press(screenKey('STATION'));
  const panel = page.getByTestId('station-keying');
  await expect(panel).toBeVisible();
  const reply = await opening('keying_settings');
  const keying = reply.keying as { station: string; ptt_line: string | null; engineering_readouts: boolean };
  expect(keying).toMatchObject({ station: ME, ptt_line: null, engineering_readouts: false });
  await expect(panel.getByTestId('station-keying-title')).toHaveText(words('station-keying-title'));
  await expect(panel.getByTestId('keying-station').getByTestId('keying-value')).toHaveText(keying.station);
  await expect(panel.getByTestId('keying-ptt_line').getByTestId('keying-value')).toHaveText(words('keying-value.ptt-unset'));
  await expect(panel.getByTestId('keying-engineering_readouts').getByTestId('keying-value')).toHaveText(words('keying-yn.no'));
  await expect(panel.getByTestId('station-keying-note')).toHaveText(words('station-keying-note'));
  await expect(page.getByTestId('station-keying-how')).toHaveCount(0);
  await page.keyboard.press(act('station', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');

  // The missing controller prevents a usable ALE answer row or a list of calls.
  await page.keyboard.press(fkey('layer-station'));
  const settings = checkpoint();
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId('settings-rows-row-0')).toBeVisible();
  const steps = await settings('steps', {}, false);
  expect(steps.error).toBeTruthy();
  await expect(page.getByTestId('settings-ale')).toHaveCount(0);
  const book = checkpoint();
  await page.keyboard.press(act('radio-SETTINGS', 'book'));
  await expect(page.getByTestId('screen-BOOK')).toBeVisible();
  const calls = await book('ale_calls', {}, false);
  expect(calls.error).toBeTruthy();
  await expect(page.getByTestId('book-ale-why')).toHaveText(words('book-ale-why', { why: String(calls.error) }));
  await expect(page.getByTestId('book-ale-control')).toHaveCount(0);
  const after = await read('status');
  expect(after).toMatchObject({ station: ME, emcon: true, sent: 0, queued: 0 });
});
