import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, line, open, PEER, pattern, screenKey, words, yes } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable controller-free pair only');
const screen = (page: Page, id: string) => expect(page.getByTestId('screen-id')).toHaveText(id);

async function visit(page: Page, id: string) {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey(id));
  await screen(page, id);
}

test('STATION checks the opened card and closes the call editors without changing identity', async ({ page }) => {
  const checkpoint = observe(page);
  const card = await read('station_card');
  const key = (name: string) => page.keyboard.press(act('station', name));
  await visit(page, 'STATION');
  await expect(page.getByTestId('station-call')).toHaveText(String(card.station));
  await expect(page.getByTestId('station-fingerprint')).toHaveText(String(card.fingerprint));
  const start = (await read('services_list')).services;
  const station = page.getByTestId('station-rows').locator('[data-id="station"]');
  await station.click();
  await key('change');
  await expect(page.getByTestId('f-setting')).toBeVisible();
  await page.getByTestId(actionId('station', 'close')).click();
  await expect(page.getByTestId('f-setting')).toHaveCount(0);
  await key('service-call');
  await expect(page.getByTestId('f-service-call')).toBeVisible();
  await page.getByTestId(actionId('station', 'close')).click();
  await expect(page.getByTestId('f-service-call')).toHaveCount(0);
  const answer = checkpoint();
  await key('reread');
  expect((await answer('services_list')).services).toEqual(start);
  expect((await answer('settings_list', { group: 'station' })).settings).toEqual((await read('settings_list', { group: 'station' })).settings);
  const reread = (await answer('keying_settings')).keying as Record<string, unknown>;
  const verified = (await read('keying_settings')).keying as Record<string, unknown>;
  // The core stamps each snapshot on read. Compare all settings and bound the timestamp.
  expect(reread).toEqual({ ...verified, updated_at: expect.any(Number) });
  expect(Number(reread.updated_at)).toBeLessThanOrEqual(Number(verified.updated_at));
  expect((await read('station_card')).fingerprint).toBe(card.fingerprint);
  await key('back');
  await screen(page, 'MAIN');
});

test('STEPS rereads the actual refusal on a pair with no controller', async ({ page }) => {
  const checkpoint = observe(page);
  const denied = await line(API, { cmd: 'steps' });
  expect(denied).toMatchObject({ ok: false, why: expect.stringContaining('no station controller') });
  await visit(page, 'SETTINGS');
  await page.keyboard.press(act('radio-SETTINGS', 'steps'));
  await screen(page, 'STEPS');
  await expect(page.getByTestId('steps-why')).toContainText(String(denied.why));
  const answer = checkpoint();
  await page.keyboard.press(act('steps', 'reread'));
  expect((await answer('steps', {}, false)).why).toBe(denied.why);
  await answer('roundtrip_status');
  await page.keyboard.press(act('steps', 'back'));
  await screen(page, 'SETTINGS');
});

test('RX-LOG uses the core reason for a missing receiver log after refresh', async ({ page }) => {
  const checkpoint = observe(page);
  const log = await read('rx_log');
  expect(log).toMatchObject({ available: false, lines: [] });
  await visit(page, 'RX-LOG');
  await expect(page.getByTestId('rxlog-absent')).toContainText(String(log.why));
  const answer = checkpoint();
  await page.keyboard.press(act('radio-RX-LOG', 'again'));
  expect(await answer('rx_log')).toMatchObject({ available: false, why: log.why, lines: [] });
  await page.keyboard.press(act('radio-RX-LOG', 'back'));
  await screen(page, 'MAIN');
});

test('DETAILS leads to real calls, favourite filters and health without inventing contacts', async ({ page }) => {
  const checkpoint = observe(page);
  const key = (id: string, name: string) => page.keyboard.press(act('radio-' + id, name));
  await visit(page, 'DETAILS');
  const detail = checkpoint();
  await key('DETAILS', 'again');
  expect((await detail('heard_stations')).stations).toEqual((await read('heard_stations')).stations);
  expect((await detail('word_feed')).transmissions).toEqual((await read('word_feed')).transmissions);
  await key('DETAILS', 'calls');
  await screen(page, 'CALLS');
  await expect(page.getByTestId('calls-list-empty')).toHaveText(words('calls-list.empty'));
  await key('CALLS', 'filter');
  await page.getByTestId('calls-filter').fill(PEER);
  await key('CALLS', 'done');
  await expect(page.getByTestId('calls-showing')).toContainText(PEER);
  const calls = checkpoint();
  await key('CALLS', 'again');
  expect(await calls('word_feed')).toMatchObject({ transmissions: [], available: false });
  await key('CALLS', 'all');
  await expect(page.getByTestId('calls-filter')).toHaveCount(0);
  await key('CALLS', 'stations');
  await screen(page, 'HEARD');
  const heard = checkpoint();
  await key('HEARD', 'again');
  expect(await heard('heard_stations')).toMatchObject({ stations: [], available: false });
  await key('HEARD', 'fav');
  await expect(page.getByTestId('heard-list-empty')).toHaveText(words('heard-list.empty.fav'));
  await key('HEARD', 'fav-all');
  await expect(page.getByTestId('heard-list-empty')).toHaveText(words('heard-list.empty'));
  await key('HEARD', 'back');
  await screen(page, 'CALLS');
  await key('CALLS', 'back');
  await screen(page, 'DETAILS');
  await key('DETAILS', 'stations');
  await screen(page, 'HEARD');
  await key('HEARD', 'back');
  await key('DETAILS', 'health');
  await screen(page, 'HEALTH');
  await expect(page.getByTestId('health-table')).toBeVisible();
  const health = checkpoint();
  await key('HEALTH', 'again');
  expect((await health('station_health')).scanner).toBeNull();
  await expect(page.getByTestId('health-scanner')).toContainText(words('radio.scanner.none'));
  await key('HEALTH', 'back');
  await screen(page, 'DETAILS');
  await key('DETAILS', 'back');
  await screen(page, 'MAIN');
});

test('CAPTURES and RADIO report absent recordings, scanner and audio on the isolated pair', async ({ page }) => {
  const checkpoint = observe(page);
  await visit(page, 'CAPTURES');
  await expect(page.getByTestId('captures-absent')).toBeVisible();
  const captures = checkpoint();
  await page.keyboard.press(act('radio-CAPTURES', 'again'));
  expect(await captures('captures_list')).toMatchObject({ available: false, captures: [] });
  await page.keyboard.press(act('radio-CAPTURES', 'stop'));
  await page.keyboard.press(act('radio-CAPTURES', 'back'));
  await screen(page, 'MAIN');
  const radio = checkpoint();
  await page.keyboard.press(screenKey('RADIO'));
  await screen(page, 'RADIO');
  expect((await radio('scanner_status')).view).toBe((await read('scanner_status')).view);
  await expect(page.getByTestId('radio-view')).toContainText(words('radio.viewword.no-scanner'));
  await page.keyboard.press(act('radio-RADIO', 'hold-window'));
  await expect(page.getByTestId('panel-radio-hold')).toBeVisible();
  await page.keyboard.press(act('radio-RADIO', 'close'));
  await expect(page.getByTestId('panel-radio-hold')).toHaveCount(0);
  const again = checkpoint();
  await page.keyboard.press(act('radio-RADIO', 'again-scanner'));
  expect((await again('scanner_status')).view).toBe('no scanner');
  expect((await again('audio_status', {}, false)).error).toContain('no station controller');
  await page.keyboard.press(act('radio-RADIO', 'back'));
  await screen(page, 'MAIN');
});

test('TUNER distinguishes a supported call with no fitted unit from an unknown command', async ({ page }) => {
  const checkpoint = observe(page);
  const unit = await read('tuner_status');
  expect(unit).toMatchObject({ fitted: false, tuner: null });
  const answer = checkpoint();
  await visit(page, 'TUNER');
  expect(await answer('tuner_status')).toMatchObject({ fitted: false, why: unit.why });
  await expect(page.getByTestId('tuner-not-fitted')).toBeVisible();
  await expect(page.getByTestId('tuner-not-served')).toHaveCount(0);
  await expect(page.getByTestId(actionId('radio-TUNER', 'tune'))).toHaveCount(0);
  await page.keyboard.press(act('radio-TUNER', 'back'));
  await screen(page, 'MAIN');
});

test('TRAINING rereads practice availability without switching the active store', async ({ page }) => {
  const checkpoint = observe(page);
  const before = await read('training_status');
  expect(before.on).toBe(false);
  await visit(page, 'TRAINING');
  await expect(page.getByTestId('training-state-cell-practice-station')).toHaveText(String(before.practice_station));
  const answer = checkpoint();
  await page.keyboard.press(act('training', 'reread'));
  expect(await answer('training_status')).toMatchObject({ on: false, samples: before.samples });
  await expect(page.getByTestId('training-samples')).toHaveText(String(before.samples));
  await page.keyboard.press(act('training', 'back'));
  expect((await read('training_status')).on).toBe(false);
  await screen(page, 'MAIN');
});

// web#67: the line after Practice traffic on, and after a start over, gives the count of the sample traffic only. The
// store holds other messages too (the practice net control's), and the line says so. A core with its sample traffic
// built in never answers 0 here, so the line is read with the count the core gives.
test('TRAINING on and started over give the count as that of the sample traffic and say the store can hold other messages', async ({ page }) => {
  test.setTimeout(120_000);
  expect((await read('training_status')).on).toBe(false);
  const help = page.getByTestId('help-line');
  const says = async (tag: string, slots: Record<string, string> = {}) => {
    await expect(help).toHaveText(new RegExp(`^${pattern(tag, { n: /\d+/, ...slots }).source}$`), { timeout: 30_000 });
    const status = await read('training_status');
    await expect(help).toHaveText(words(tag, { n: String(status.samples), ...slots }));
    // The two claims have no entry of their own in the text table, and the table alone cannot tell this line from the
    // one before web#67 ("N sample messages in the practice store"), which made neither claim.
    await expect(help).toContainText('sample traffic');
    await expect(help).toContainText('other messages');
    // The claim is true of this store: it holds messages from the practice net control, which the count leaves out.
    const rows = (await read('list', { dir: 'in', limit: '500' })).messages as { from: string }[];
    expect(rows.filter((r) => r.from === status.practice_station).length).toBeGreaterThan(0);
  };
  try {
    await visit(page, 'TRAINING');
    await page.keyboard.press(act('training', 'enter'));
    await yes(page, words('training-ask.on.ask'));
    await says('training-ask.done-on');
    await page.keyboard.press(act('training', 'again'));
    await yes(page, words('training-reload.ask'));
    await says('training-reload.done', { on: '' });
    await page.keyboard.press(act('training', 'leave'));
    await yes(page, words('training-ask.off.ask'));
    await expect(help).toHaveText(words('training-ask.done-off'));
  } finally {
    expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
  }
});

test('FORMS cancels an edit, stores the revised title, checks FORM-EDIT, then puts back the original', async ({ page }) => {
  const checkpoint = observe(page);
  const form = 'BOOK';
  const get = () => read('form_template_get', { form });
  const original = await get();
  expect(original.changed).toBe(false);
  await visit(page, 'FORMS');
  const key = (name: string) => page.keyboard.press(act('forms', name));
  const list = checkpoint();
  await key('again');
  expect((await list('form_list')).forms).toEqual((await read('form_list')).forms);
  const row = page.getByTestId('forms-list').locator('[data-id="BOOK"]');
  await row.click();
  await key('edit');
  const field = page.getByTestId('f-template');
  await expect(field).toHaveValue(String(original.text));
  await field.fill('UNSAVED');
  await page.getByTestId(actionId('forms', 'close')).click();
  expect((await get()).text).toBe(original.text);
  const title = 'Practice book entry';
  const edited = String(original.text).replace(/^TITLE .+$/m, 'TITLE ' + title);
  expect(edited).not.toBe(original.text);
  await key('edit');
  await field.fill(edited);
  await key('keep');
  await yes(page, form);
  await expect.poll(get).toMatchObject({ changed: true, text: edited });
  await expect(row).toContainText(title);
  await row.dblclick();
  await screen(page, 'FORM-EDIT');
  expect((await read('form_get', { form })).title).toBe(title);
  await expect(page.getByTestId('form-title')).toContainText(title);
  await page.getByTestId(actionId('form-edit', 'back')).click();
  await row.click();
  await key('put-back');
  await yes(page, form);
  await expect.poll(get).toMatchObject({ changed: false, text: original.text });
  await key('back');
  await screen(page, 'MAIN');
});
