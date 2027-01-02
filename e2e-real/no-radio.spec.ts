import { expect, test } from '@playwright/test';
import { API, line, open, words } from './core';

// Dedicated scratch pair with the station launcher's missing-library output.
if (process.env.GALE_REAL_MODE === 'no-radio') test('MAIN explains why the launcher has no radio', async ({ page }) => {
  expect(await line(API, { cmd: 'scanner_status' })).toMatchObject({ ok: true, view: 'no scanner' });
  const health = await line(API, { cmd: 'station_health' });
  expect(health).toMatchObject({ ok: true, radio: { available: true, radio: 'no radio' } });
  const { why } = health.radio as { why: string };
  expect(why).toBeTruthy();
  await open(page);
  await expect(page.getByTestId('state-word')).toHaveAttribute('data-state', 'No radio');
  const warning = page.getByTestId('main-incoming').getByTestId('inc-noradio');
  await expect(warning).toBeVisible();
  await expect(warning).toHaveText(words('inc-noradio', { why }));
  await expect(page.getByTestId('inc-idle')).toHaveCount(0);
});
