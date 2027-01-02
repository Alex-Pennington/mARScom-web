// Use the isolated #87 core, with controller and tuner sockets both absent.
// Set GALE_MISSING_TUNER=1 only when the core was given the absent --tuner-socket path.
// Read MAIN in both layers. Never open TUNER or request a keying operation.
import { expect, test } from '@playwright/test';
import { fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

// Use this check on the separate disconnected socket fixture only.

if (process.env.GALE_REAL_MODE === 'controller-write') test('MAIN shows an unanswered controller and distinguishes an absent tuner from an unreachable one', async ({ page }) => {
  const unavailable = process.env.GALE_MISSING_TUNER === '1';
  const opening = observe(page)();
  await open(page);
  const status = await opening('status');
  expect(status).toMatchObject({ emcon: true, sent: 0, queued: 0 });
  const keying = status.keying as { controller: string; held: number; gale_key_fitted: boolean };
  expect(keying).toMatchObject({ controller: 'not answering', held: 0, gale_key_fitted: true });
  const strip = page.getByTestId('st-gale-key');
  await expect(strip).toBeVisible();
  await expect(strip).toHaveText(words('strip.gale-key', { state: keying.controller }));

  const tuner = await opening('tuner_status', {}, !unavailable);
  await page.keyboard.press(fkey('layer-station'));
  await expect(page.getByTestId('main-title')).toHaveAttribute('data-text-id', 'main-title.station');
  const entry = page.getByTestId('rail-TUNER');
  if (unavailable) {
    expect(tuner).toMatchObject({ ok: false, code: 'no-tuner', tuner: null });
    await expect(entry).toBeVisible();
    await expect(entry).toHaveRole('button');
    await expect(entry).toBeEnabled();
    await expect(entry.getByTestId('rail-entry-key')).toHaveText(screenKey('TUNER'));
    await expect(entry.getByTestId('rail-entry-label')).toHaveText(words('screen-TUNER'));
  } else {
    expect(tuner).toMatchObject({ ok: true, fitted: false, tuner: null });
    await expect(entry).toHaveCount(0);
  }
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  const after = await read('status');
  expect(after).toMatchObject({ emcon: true, sent: 0, queued: 0 });
});
