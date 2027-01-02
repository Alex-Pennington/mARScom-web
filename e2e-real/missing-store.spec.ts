// Use --store-root pointing to an absent path under the disposable scratch
// directory. The core supplies a real unmounted result while messages still work.
import { expect, test } from '@playwright/test';
import { act, ME, words } from './core';
import { read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

test('NO-DATA reports the core reason without a path, can be left and reopened from the band', async ({ page }) => {
  const health = await read('station_health');
  const store = health.store as { mounted: boolean; why: string; root: string } | undefined;
  test.skip(!store, 'needs --store-root pointing at an absent scratch folder');
  expect(store).toMatchObject({ mounted: false, why: 'no store folder' });
  // NO-DATA takes the place of MAIN before MAIN can offer its identity prompt.
  await page.goto('/');
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('station')).toHaveText(ME);
  await expect(page.getByTestId('nodata-why')).toHaveText(store!.why);
  await expect(page.getByTestId('screen-NO-DATA')).not.toContainText(store!.root);
  await page.keyboard.press(act('radio-NO-DATA', 'go-on'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  await page.getByTestId('nodata-band').click();
  await expect(page.getByTestId('nodata-why')).toHaveText(store!.why);
  await page.keyboard.press(act('radio-NO-DATA', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  expect((await read('station_health')).store).toEqual(store);
});
