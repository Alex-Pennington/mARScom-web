// HEARD and CALLS with stations that the real scanner and decoder heard on the simulated receiver.
import { expect, test } from '@playwright/test';
import { ME, PEER, words } from './core';
import { at, core, DECODE_MS, DIAL, help, press, station, unitsOnly, type Row } from './units';

unitsOnly();
const calls = async () => (await core('word_feed', { limit: '200' })).transmissions as Row[];
const own = (r: Row) => r.caller === PEER && (r.called as string[]).includes(ME) && r.open === false;

test.beforeAll(async () => {
  test.setTimeout(DECODE_MS + 20_000);
  // Both made stations are on the air once in each round.
  await expect.poll(async () => {
    const rows = await calls();
    return rows.some(own) && rows.some((r) => r.caller !== PEER && r.open === false);
  }, { timeout: DECODE_MS, intervals: [1000] }).toBe(true);
});

test('HEARD lists the stations heard, with where the list comes from, and Enter opens the calls of the picked one', async ({ page }) => {
  await station(page, 'HEARD');
  const reply = await core('heard_stations');
  const stations = reply.stations as Row[];
  expect(reply.source).toBe('word log');
  await expect(page.getByTestId('heard-source')).toHaveText(words('heard-source.word-log'));
  for (const s of stations) await expect(page.getByTestId('heard-list').locator(`[data-id="${String(s.address)}"]`)).toContainText(String(s.last_channel));
  await press(page, 'HEARD', 'open');
  await expect(help(page)).toHaveText(words('radio.pick-station'));
  await at(page, 'HEARD');
  await page.getByTestId('heard-list').locator(`[data-id="${PEER}"]`).click();
  await press(page, 'HEARD', 'open');
  await at(page, 'CALLS');
  await expect(page.getByTestId('calls-filter')).toHaveValue(PEER);
  await expect(page.getByTestId('calls-list-row-0')).toContainText(PEER);
  const other = String(stations.find((s) => s.address !== PEER)!.address);
  await expect(page.getByTestId('calls-list')).not.toContainText(other);
  await press(page, 'CALLS', 'all');
  await expect(page.getByTestId('calls-filter')).toHaveCount(0);
  await expect(page.getByTestId('calls-list')).toContainText(other);
  expect(await page.locator('body').innerText()).not.toMatch(DIAL);
});

test('CALLS opens the details of a call with the text that was sent in it, and closes them', async ({ page }) => {
  await station(page, 'CALLS');
  await press(page, 'CALLS', 'details');
  await expect(help(page)).toHaveText(words('radio.pick-tx'));
  await expect(page.getByTestId('calls-detail')).toHaveCount(0);
  const call = (await calls()).find((r) => own(r) && (r.amd as string[]).length > 0)!;
  expect(call.amd).toEqual(['UNIT TEST']);
  await page.getByTestId('calls-list').locator('tr', { hasText: 'UNIT TEST' }).first().click();
  await press(page, 'CALLS', 'details');
  await expect(page.getByTestId('calls-detail-title')).toHaveText(
    words('calls-detail-title', { kind: words('calls.kind.call'), caller: PEER }));
  const detail = page.getByTestId('calls-detail');
  await expect(detail).toContainText(ME);
  await expect(detail).toContainText(String(call.channel));
  await expect(page.getByTestId('calls-detail-amd')).toHaveText(words('calls-detail-amd', { amd: 'UNIT TEST' }));
  await press(page, 'CALLS', 'details');
  await expect(detail).toHaveCount(0);
});

test('CALLS says INCOMING when a station calls this one', async ({ page }) => {
  test.setTimeout(DECODE_MS);
  await station(page, 'CALLS');
  await expect(page.getByTestId('calls-incoming')).toContainText(PEER, { timeout: DECODE_MS - 20_000 });
  const inc = (await core('word_feed')).incoming as Row;
  await expect(page.getByTestId('calls-incoming')).toContainText(ME);
  await expect(page.getByTestId('calls-incoming')).toContainText(String(inc.channel));
});
