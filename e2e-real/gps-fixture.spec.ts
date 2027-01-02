// Station's GPS simulator in no-fix mode, through the real GPS reader and a fresh pair.
// Only the three operator displays are read. No adjustment to the clock or station.
import { expect, test, type Page } from '@playwright/test';
import { act, fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

if (process.env.GALE_GPS_FIXTURE === '1') {
  test.beforeAll(() => { expect(process.env.GALE_REAL_MODE).toBe('pair'); });

  const noFix = { fitted: true, available: true, device_connected: true, fresh: true, fix: false, sats: null, source: '' };
  const line = () => words('radio.gps.line', { fix: words('radio.gps.nofix'), sats: '?', source: '?', stale: '' });

  async function start(page: Page) {
    const checkpoint = observe(page);
    const first = checkpoint();
    expect(await read('station_health')).toMatchObject({ clock: { gps: noFix } });
    await open(page);
    expect(await first('station_health')).toMatchObject({ clock: { gps: noFix } });
    return checkpoint;
  }

  test('The status strip reports a connected GPS without a fix', async ({ page }) => {
    await start(page);
    await expect(page.getByTestId('st-gps')).toHaveText(words('strip.gps-no-fix'));
  });

  test('DETAILS distinguishes no fix from a missing GPS', async ({ page }) => {
    await start(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('DETAILS'));
    await expect(page.getByTestId('screen-id')).toHaveText('DETAILS');
    await expect(page.getByTestId('details-gps').locator('td')).toHaveText(line());
  });

  test('HEALTH reads the same GPS state on opening from DETAILS', async ({ page }) => {
    const checkpoint = await start(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('DETAILS'));
    await expect(page.getByTestId('screen-id')).toHaveText('DETAILS');
    const opened = checkpoint();
    await page.keyboard.press(act('radio-DETAILS', 'health'));
    await expect(page.getByTestId('screen-id')).toHaveText('HEALTH');
    expect(await opened('station_health')).toMatchObject({ clock: { gps: noFix } });
    await expect(page.getByTestId('health-gps').locator('td')).toHaveText(line());
  });
}
