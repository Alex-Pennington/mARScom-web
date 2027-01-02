// These reads exercise the station's own snapshots, with no controller attached.
import { expect, test } from '@playwright/test';
import { act, fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'controller-free disposable pair only');

test('DETAILS and HEALTH draw the same core snapshot, fixed settings and source reasons', async ({ page }) => {
  const check = observe(page);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  const loading = check();
  await page.getByTestId('rail-DETAILS').click();
  const details = page.getByTestId('screen-DETAILS');
  await expect(details).toBeVisible();
  const feed = await loading('word_feed');
  expect(feed).toMatchObject({ available: false, transmissions: [] });
  expect(await loading('heard_stations')).toMatchObject({ available: false, stations: [] });
  await expect(details.getByTestId('details-calls')).toContainText(words('details-calls-none.no-log'));
  await expect(details.getByTestId('details-lqa')).toContainText(words('details-lqa-none'));
  const h = await read('station_health');
  const part = (name: string) => h[name] as { available: boolean; why: string };
  expect(h.clock).toMatchObject({ set_by: 'none', gps: { fitted: false } });
  await expect(details.getByTestId('details-health')).toContainText(part('health').why);
  await expect(details.getByTestId('settings-fixed-title')).toHaveText(words('settings-fixed-title'));
  const table = details.getByTestId('settings-table');
  expect(feed.own_addresses).toEqual(expect.any(Array));
  await expect(table.getByTestId('set-own_addresses')).toHaveAttribute('data-served', 'true');
  await expect(table.getByTestId('set-favourite_count')).toContainText(words('set-favourite_count.value', { n: 0 }));
  await expect(table.getByTestId('set-stale')).toContainText(words('set-stale.clock_s'));
  await expect(table.getByTestId('set-plan_labels')).toContainText(part('scan_plan').why);
  await expect(table.getByTestId('set-send_queue')).toContainText(part('send_queue').why);
  const health = check();
  await page.keyboard.press(act('radio-DETAILS', 'health'));
  const panel = page.getByTestId('screen-HEALTH');
  await expect(panel).toBeVisible();
  expect((await health('station_health')).radio_table).toEqual(h.radio_table);
  await expect(panel.getByTestId('health-clock')).toContainText(words('radio.clock.not-set'));
  await expect(panel.getByTestId('health-check')).toContainText(part('health').why);
  await expect(panel.getByTestId('health-engine')).toContainText(part('engine').why);
  expect(part('scanner_log').available).toBe(false);
  const scan = panel.getByTestId('health-scanlog');
  // The core's reason names its log file. HEALTH shows the reason, and never a path in it.
  const why = part('scanner_log').why.replace(/\S*\/\S*/g, words('core.path-not-shown'));
  await expect(scan).toContainText(words('radio.not-available', { why }));
  // A null scanner is not a declaration that no scanner is fitted.
  expect(h.scanner).toBeNull();
  await expect(panel.getByTestId('health-scanner')).toContainText(words('radio.scanner.none'));
  await expect(panel.getByTestId('health-no-scanner')).toHaveCount(0);
  const radios = h.radio_table as { radios: unknown[]; radios_why: string };
  expect(radios.radios).toEqual([]);
  await expect(panel.getByTestId('health-radio')).toHaveCount(0);
  await expect(panel.getByTestId('health-radios')).toContainText(radios.radios_why);
  await page.keyboard.press(fkey('main'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  await page.getByTestId('action-h').click();
  await expect(page.getByTestId('screen-id')).toHaveText('HEALTH');
});

test('MAIN guide and theme buttons perform the actions shown on the function row', async ({ page }) => {
  const check = observe(page);
  await open(page);
  const root = page.locator('html');
  const theme = await root.getAttribute('data-theme');
  expect(theme).toBeTruthy();
  await expect(page.getByTestId('fkey-F12')).toBeEnabled();
  await page.getByTestId('fkey-F12').click();
  await expect(root).not.toHaveAttribute('data-theme', theme!);
  const loading = check();
  await page.getByTestId('fkey-F1').click();
  const card = (await loading('guide_help', { screen: 'MAIN' })).page as { id: string };
  await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', card.id);
  await page.getByTestId('action-q').click();
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  await page.keyboard.press(screenKey('MSG-INBOX'));
  await expect(page.getByTestId('action-u')).toHaveRole('button');
  // T1 runs every file on one pair: earlier tests may have left messages.
  const before = (await read('list', { dir: 'in' })).messages;
  await page.getByTestId('action-u').click();
  await expect(page.getByTestId('help-line')).toHaveText(words('undo.nothing'));
  expect((await read('list', { dir: 'in' })).messages).toEqual(before);
});
