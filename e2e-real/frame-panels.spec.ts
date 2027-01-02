// The disposable pair has no scanner, receiver or station controller.
// Match the absence indicators against actual reads and the selected language.
import { expect, test, type Page } from '@playwright/test';
import { act, fkey, ME, open, screenKey, words } from './core';
import { read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'controller-free disposable pair only');

test('MAIN mirrors core counts, receive availability and idle state in both layers', async ({ page }) => {
  const status = await read('status');
  const log = await read('rx_log');
  expect(log).toMatchObject({ available: false, lines: [] });
  expect((await read('scanner_status')).source).toBe(false);
  expect(status).toMatchObject({ station: ME, sending: '', received: 0 });
  await open(page);
  const title = page.getByTestId('title-bar');
  await expect(title).toContainText(String(status.station));
  await expect(title.getByTestId('screen-label')).toHaveText(words('main-title.operate'));
  await expect(title.getByTestId('clock')).toHaveText(/^([01]\d|2[0-3]):[0-5]\d:[0-5]\dZ$/);
  const heading = page.getByTestId('main-title');
  await expect(heading).toHaveAttribute('data-text-id', 'main-title.operate');
  const tx = title.getByTestId('tx-indicator');
  await expect(tx).toHaveAttribute('data-text-id', 'tx.unread');
  await expect(page.getByTestId('main-tx-indicator')).toHaveText(words('tx.unread'));
  await expect(page.getByTestId('main-rx').getByTestId('main-rx-none')).toContainText(String(log.why));
  await expect(page.getByTestId('inc-own')).toHaveAttribute('data-text-id', 'inc-own');
  await expect(page.getByTestId('main-contacts')).toContainText(words('main-contacts-none'));
  const call = page.getByTestId('main-call');
  await expect(call.getByTestId('call-inactive')).toHaveAttribute('aria-disabled', 'true');
  await expect(call.getByTestId('main-last-call')).toHaveAttribute('data-text-id', 'main-last-call.why');
  const signal = page.getByTestId('main-signal');
  await expect(signal.getByTestId('sig-sinad')).toHaveAttribute('data-text-id', 'sig-sinad');
  await expect(signal.getByTestId('sig-sync')).toHaveText(words('sig-sync.none'));
  const strip = page.getByTestId('status-strip');
  await expect(strip.getByTestId('st-queued')).toHaveText(words('strip.waiting', { n: Number(status.queued) + Number(status.written) }));
  await expect(strip.getByTestId('st-failed')).toHaveText(words('strip.failed', { n: Number(status.failed) }));
  await expect(strip.getByTestId('st-counts')).toContainText(words('strip.counts-in', { n: Number(status.received) }));
  await expect(strip.getByTestId('st-link')).toHaveText(words('strip.link-not-read'));
  await expect(strip.getByTestId('st-scanner')).toHaveAttribute('data-text-id', 'strip.scanner-not-answering');
  await expect(strip.getByTestId('st-health')).toHaveAttribute('data-text-id', 'strip.health-no-data');
  await page.getByTestId('fkey-F8').click();
  await expect(heading).toHaveAttribute('data-text-id', 'main-title.station');
  await page.keyboard.press(fkey('layer-operate'));
  await expect(heading).toHaveAttribute('data-text-id', 'main-title.operate');
});

async function follow(page: Page, selector: string, id: string) {
  await page.getByTestId(selector).click();
  await expect(page.getByTestId('screen-id')).toHaveText(id);
  await page.getByTestId('fkey-F10').click();
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
}

test('MAIN rail, function row and action bar open their own destinations and return', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('rail-MSG-COMPOSE').getByTestId('rail-entry-key')).toHaveText(screenKey('MSG-COMPOSE'));
  await follow(page, 'rail-MSG-INBOX', 'MSG-INBOX');
  await follow(page, 'action-m', 'MSG-INBOX');
  await follow(page, 'fkey-F3', 'MSG-INBOX');
  await follow(page, 'action-2', 'CHAT');
  await page.keyboard.press(fkey('layer-station'));
  await follow(page, 'fkey-F6', 'MSG-SEARCH');
  await follow(page, 'action-s', 'MSG-SEARCH');
  await follow(page, 'action-a', 'MSG-ACTIVITY');
  await follow(page, 'action-r', 'MSG-REPORTS');
  await follow(page, 'action-w', 'HEARD');
  await follow(page, 'action-g', 'BBS-GUARD');
  await follow(page, 'action-t', 'TRAINING');
  await follow(page, 'action-x', 'SETTINGS');
});

test('STATION and SETTINGS report core identities, two service states and the missing keying unit', async ({ page }) => {
  const services = (await read('services_list')).services as { service: string; listen_only: boolean; identity: boolean; worked: boolean }[];
  const listen = services.filter(x => x.listen_only && x.identity);
  expect(listen).toHaveLength(1);
  await open(page);
  await page.keyboard.press(screenKey('STATION'));
  await expect(page.getByTestId('station-service-call')).toHaveAttribute('data-service', listen[0].service);
  await expect(page.getByTestId('station-service-call')).toHaveText(words('station-service-call.listen-only'));
  const station = (await read('settings_list', { group: 'station' })).settings as { key: string }[];
  await expect(page.getByTestId('station-rows-row-0')).toHaveAttribute('data-id', station[0].key);
  const keying = page.getByTestId('station-keying-how').getByTestId('station-keying-words');
  await expect(keying).toHaveAttribute('data-text-id', 'fit.keying-no-key-why');
  const why = await keying.innerText();
  await page.keyboard.press(act('station', 'service-call'));
  await expect(page.getByTestId('call-prompt').getByTestId('listen-only')).toHaveAttribute('data-service', listen[0].service);
  await expect(page.getByTestId('f-service-call')).toBeFocused();
  await page.getByTestId('action-Escape').click();
  await expect(page.getByTestId('call-prompt')).toHaveCount(0);
  await page.keyboard.press(act('station', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  const panel = page.getByTestId('screen-SETTINGS');
  await expect(panel.getByTestId('settings-keying')).toHaveText(why);
  await expect(panel.getByTestId('services-rows-row-0')).toHaveAttribute('data-id', services[0].service);
  const second = panel.getByTestId('services-rows-row-1');
  await expect(second).toHaveAttribute('data-id', services[1].service);
  expect(services[1]).toMatchObject({ worked: true, listen_only: false });
  await expect(second.getByTestId('service-state')).toHaveText(words('service-state.on'));
  await expect(page.getByTestId('st-services')).toHaveRole('button');
  await page.keyboard.press(act('radio-SETTINGS', 'find'));
  const filter = panel.getByTestId('settings-filter');
  await filter.fill('NONEXISTENT-SETTING-987');
  await expect(panel.getByTestId('settings-find-none')).toBeVisible();
  await expect(panel.getByTestId('settings-rows').locator('[data-id]')).toHaveCount(0);
});
