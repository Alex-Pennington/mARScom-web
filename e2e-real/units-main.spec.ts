// The receiver parts of MAIN and HEALTH that draft 84 leaves open for want of a receiver: a real call, a real decode
// and a real scanner on the simulated receiver.
import { expect, test } from '@playwright/test';
import { act, open, PEER, SERVICE, words, wordsLike } from './core';
import { at, core, DECODE_MS, headStation, recorded, unitsOnly, type Row } from './units';

unitsOnly();

test.beforeAll(async () => {
  test.setTimeout(DECODE_MS + 20_000);
  await recorded();
});

test('MAIN opens the details of a modem decode, closes them, and opens the message from them', async ({ page }) => {
  await open(page);
  const decode = ((await core('list', { dir: 'in', limit: '8' })).messages as Row[]).find((m) => m.heard)!;
  const heard = decode.heard as Row;
  const row = page.getByTestId('main-received').locator(`[data-id="${String(decode.id)}"]`);
  await expect(row.getByTestId('main-received-heard')).toContainText(String(heard.channel));
  await row.click();
  await expect(row).toHaveAttribute('data-selected', 'true');
  await page.keyboard.press(act('main', 'received-open'));
  await expect(page.getByTestId('main-decode')).toHaveAttribute('data-id', String(decode.id));
  await expect(page.getByTestId('main-decode-channel')).toHaveText(words('main-decode-channel', { value: String(heard.channel) }));
  await expect(page.getByTestId('main-decode-modem')).toHaveText(
    words('main-decode-modem', { value: words('main-decode-modem.mode', { waveform: String(heard.waveform), mode: String(heard.mode) }) }));
  await expect(page.getByTestId('main-decode-view')).toBeVisible();
  await page.getByTestId('main-decode-close').click();
  await expect(page.getByTestId('main-decode')).toHaveCount(0);
  await page.keyboard.press(act('main', 'received-open'));
  await expect(page.getByTestId('main-decode')).toBeVisible();
  await page.keyboard.press(act('main', 'decode-view'));
  await at(page, 'MSG-VIEW');
});

test('MAIN shows the call to this station, then the scan, and the newest line of each receiver', async ({ page }) => {
  test.setTimeout(DECODE_MS);
  await open(page);
  await expect(page.getByTestId('inc-call')).toContainText(PEER, { timeout: 100_000 });
  const call = (await core('word_feed')).incoming as Row;
  await expect(page.getByTestId('inc-detail')).toContainText(String(call.channel));
  const line = ((await core('rx_log')).lines as Row[])[0];
  const strip = page.getByTestId('main-rx');
  await expect(strip.getByTestId(`main-rx-${String(line.radio)}`)).toContainText(String(line.waveform));
  // A call is shown for one minute. Then the panel shows the scan again.
  await expect(page.getByTestId('inc-scanning')).toHaveText(words('inc-scanning'), { timeout: 100_000 });
  await expect(page.getByTestId('inc-call')).toHaveCount(0);
});

test('MAIN offers the trim of a scan over 15 s', async ({ page }) => {
  const service = ((await core('services_list')).services as Row[]).find((s) => s.service === SERVICE)!;
  await open(page);
  await expect(page.getByTestId('main-trim')).toHaveText(wordsLike('radio.trim.line.offer', { names: String(service.display_name) }));
  await page.keyboard.press(act('main', 'trim-on'));
  await expect(page.getByTestId('confirm')).toContainText(words('radio.trim.question.on'));
  await page.keyboard.press(act('confirm', 'no'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(((await core('scanner_status')).scanner as Row).trim_available).toBe(true);
});

test('HEALTH at the radio head says that no scanner is fitted', async ({ page }) => {
  await headStation(page, 'HEALTH');
  await expect(page.getByTestId('health-no-scanner')).toBeVisible();
  await expect(page.getByTestId('health-scanner')).toHaveCount(0);
});
