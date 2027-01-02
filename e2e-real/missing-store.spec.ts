// Use --store-root pointing to an absent path under the disposable scratch
// directory and GALE_EXPECT_MISSING_STORE=1 for the unmounted path.
// An ordinary pair supplies the opposite case without skipping this walk.
import { expect, test } from '@playwright/test';
import { act, ME, open, words } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

test('NO-DATA follows the actual store state and never displays the root path', async ({ page }) => {
  const health = await read('station_health');
  const store = health.store as { mounted: boolean; why: string; root: string } | undefined;
  if (process.env.GALE_EXPECT_MISSING_STORE !== '1') {
    expect(store).toBeUndefined();
    expect(health.store_why).toContain('no store-root is set');
    const opening = observe(page)();
    await open(page);
    const shown = await opening('station_health');
    expect(shown.store).toBeUndefined();
    expect(shown.store_why).toBe(health.store_why);
    await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
    await expect(page.getByTestId('nodata-band')).toHaveCount(0);
    return;
  }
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
