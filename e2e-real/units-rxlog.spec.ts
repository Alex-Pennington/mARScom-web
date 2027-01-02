// RX-LOG with the lines that the real decoder wrote for the recorded bursts.
import { expect, test } from '@playwright/test';
import { words, wordsLike } from './core';
import { observe } from './replies';
import { at, core, DECODE_MS, DIAL, headStation, help, press, recorded, station, unitsOnly, type Row } from './units';

unitsOnly();

test.beforeAll(async () => {
  test.setTimeout(DECODE_MS + 20_000);
  await recorded();
});

test('RX-LOG lists the decoder lines and steps its filters', async ({ page }) => {
  await station(page, 'RX-LOG');
  await expect(page.getByTestId('screen-RX-LOG')).toBeVisible();
  await expect(page.getByTestId('rxlog-title')).toHaveText(words('rxlog-title'));
  await expect(page.getByTestId('rxlog-absent')).toHaveCount(0);
  const lines = (await core('rx_log', { limit: '200' })).lines as Row[];
  const real = lines.filter((l) => l.result === 'real').length;
  expect(real).toBeGreaterThan(0);
  const rows = page.getByTestId('rxlog-list').locator('tbody tr');
  await expect(rows.first()).toContainText('110A');
  expect(await rows.count()).toBeGreaterThanOrEqual(lines.length);
  await expect(page.getByTestId('rxlog-mark').filter({ hasText: words('check.mark-whole') }).first()).toBeVisible();
  await expect(page.getByTestId('rxlog-stream')).toHaveText(words('rxlog-stream', { stream: words('rxlog.stream-all') }));
  await expect(page.getByTestId('rxlog-result')).toHaveText(words('rxlog-result', { result: words('rxlog.result-all') }));
  await press(page, 'RX-LOG', 'stream');
  await expect(page.getByTestId('rxlog-stream')).toHaveText(words('rxlog-stream', { stream: String(lines[0].radio) }));
  await press(page, 'RX-LOG', 'result');
  await expect(page.getByTestId('rxlog-filters')).toBeVisible();
  const shown = await rows.count();
  expect(shown).toBeGreaterThanOrEqual(real);
  expect(shown).toBeLessThan(lines.length + 1);
  await expect(page.getByTestId('rxlog-count')).toContainText(String(shown));
  await press(page, 'RX-LOG', 'clear');
  await expect(page.getByTestId('rxlog-stream')).toHaveText(words('rxlog-stream', { stream: words('rxlog.stream-all') }));
  await expect(page.getByTestId('rxlog-result')).toHaveText(words('rxlog-result', { result: words('rxlog.result-all') }));
  expect(await page.locator('body').innerText()).not.toMatch(DIAL);
});

test('RX-LOG opens a burst with its lines and its recording, and plays it from the burst', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page, 'RX-LOG');
  await press(page, 'RX-LOG', 'open');
  await expect(help(page)).toHaveText(words('rxlog.pick-line'));
  const lines = (await core('rx_log')).lines as Row[];
  const real = lines.find((l) => l.result === 'real')!;
  const burst = await core('rx_log', { ref: String(real.ref) });
  const capture = burst.capture as Row;
  await page.getByTestId('rxlog-list').locator('tbody tr', { hasText: '110A' }).first().click();
  await press(page, 'RX-LOG', 'open');
  await expect(page.getByTestId('rxlog-burst')).toBeVisible();
  await expect(page.getByTestId('rxlog-burst-title')).toContainText('#110A.1');
  await expect(page.getByTestId('rxlog-burst-detail')).toContainText(words('rxlog-burst-detail.bytes', { n: String(real.bytes) }));
  await expect(page.getByTestId('rxlog-burst-detail')).toContainText(words('rxlog-burst-detail.eom'));
  await expect(page.getByTestId('rxlog-burst-capture')).toContainText(String(capture.channel));
  await expect(page.getByTestId('rxlog-burst-play')).toHaveText(wordsLike('rxlog-burst-play'));
  const sound = checkpoint();
  await press(page, 'RX-LOG', 'play');
  const piece = await sound('capture_audio');
  expect(Number(piece.from_s), 'from the burst, not from the start').toBeGreaterThan(1);
  await expect(page.getByTestId('rxlog-burst-play')).toHaveText(wordsLike('rxlog-burst-play.playing'));
  await press(page, 'RX-LOG', 'stop');
  await expect(help(page)).toHaveText(words('radio.stopped'));
  await press(page, 'RX-LOG', 'close');
  await expect(page.getByTestId('rxlog-burst')).toHaveCount(0);
  await at(page, 'RX-LOG');
});

test('RX-LOG at the radio head says why there is no log', async ({ page }) => {
  await headStation(page, 'RX-LOG');
  await expect(page.getByTestId('rxlog-absent')).toContainText('no receiver has written one');
});
