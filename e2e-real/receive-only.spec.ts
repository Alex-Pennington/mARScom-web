// Disposable loopback pair. Pass the two receive-only/ files to --favourites and
// --radio-table and create an empty modem-rx/ under the fresh --gale-dir.
import { expect, test } from '@playwright/test';
import { fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

// Register only with the named fixture. A wrong core mode must fail before any writes.
if (process.env.GALE_RECEIVE_ONLY === '1') {
  test.beforeAll(() => { expect(process.env.GALE_REAL_MODE).toBe('pair'); });
  test('MAIN and HEARD list unheard favourites in file order with no word log', async ({ page }) => {
    const checkpoint = observe(page);
    const answer = checkpoint();
    const favourites = ['LABA', 'LABB', 'LABC', 'LABD', 'LABE'];
    const heard = await read('heard_stations');
    expect(heard).toMatchObject({ favourites_file: true, available: false,
      stations: favourites.map(address => ({ address, favourite: true, last_heard: null })) });
    await open(page);
    expect((await answer('heard_stations')).stations).toEqual(heard.stations);
    await expect(page.getByTestId('contact').locator('b')).toHaveText(favourites);
    await page.keyboard.press(fkey('layer-station'));
    const opened = checkpoint();
    await page.keyboard.press(screenKey('HEARD'));
    await expect(page.getByTestId('screen-id')).toHaveText('HEARD');
    expect((await opened('heard_stations')).stations).toEqual(heard.stations);
    await expect(page.getByTestId('heard-list-row-0')).toContainText('Alder');
    await expect(page.getByTestId('heard-list-row-0')).toHaveAttribute('data-id', 'LABA');
    await expect(page.getByTestId('heard-list-row-1')).toContainText('Birch');
    await expect(page.getByTestId('heard-list-row-4')).toContainText('Fir');
    await expect(page.getByTestId('heard-list').locator('tbody tr')).toHaveCount(favourites.length);
  });

  test('MAIN separates overlapping receive-only names when no decoder is writing', async ({ page }) => {
    const checkpoint = observe(page);
    const answer = checkpoint();
    const status = await read('receivers_status');
    const names = ['draws857', 'ft897', 'ft897d', 'rsp2', 'rtl-two'];
    expect(status).toMatchObject({ radios: [], receivers: names.map(radio => ({ radio })) });
    const log = await read('rx_log');
    expect(log).toMatchObject({ available: true, lines: [] });
    await open(page);
    expect((await answer('receivers_status')).receivers).toEqual(status.receivers);
    await expect(page.getByTestId('main-rx').locator('b')).toHaveText(names.map(name => name.toUpperCase()));
    const none = words('main-rx-none.no-decoder');
    await expect(page.getByTestId('main-rx-draws857')).toHaveText('DRAWS857 ' + none);
    await expect(page.getByTestId('main-rx-ft897')).toHaveText('FT897 ' + none);
    await expect(page.getByTestId('main-rx-ft897d')).toHaveText('FT897D ' + none);
    await expect(page.getByTestId('main-rx-rsp2')).toHaveText('RSP2 ' + none);
    await expect(page.getByTestId('main-rx-rtl-two')).toHaveText('RTL-TWO ' + none);
  });

  test('RX-LOG shows an available empty log without an absent-source warning', async ({ page }) => {
    const checkpoint = observe(page);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    const opened = checkpoint();
    await page.keyboard.press(screenKey('RX-LOG'));
    await expect(page.getByTestId('screen-id')).toHaveText('RX-LOG');
    expect(await opened('rx_log', { limit: 200 })).toMatchObject({ available: true, lines: [] });
    await expect(page.getByTestId('rxlog-list-empty')).toHaveText(words('rxlog-list.empty'));
    await expect(page.getByTestId('rxlog-list').locator('tbody tr')).toHaveCount(0);
    await expect(page.getByTestId('rxlog-absent')).toHaveCount(0);
  });
}
