// First start against a real appliance-core 76390b1 started with no call (setup mode), served
// on 4101 from dist/: SETUP through the core's own form, the port closing and reopening on the
// new station, then the section 8 send. Run with GALE_REAL_MODE=fresh against a core started
// as README "Against the real core" says; its tx program is a do-nothing stand-in named
// gale-tx, so the route reads "via gale-tx" and nothing is keyed.
import { expect, test } from '@playwright/test';
import { act, API, fkey, line, pattern, screenKey, words, wordsLike, yes } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'fresh', 'needs a fresh core in setup mode (GALE_REAL_MODE=fresh)');

const CALL = process.env.GALE_FRESH_CALL ?? 'AAM497';

test('a fresh real box: SETUP through the core\'s form, the station starts, then one message queued', async ({ page }) => {
  const setupKeys: string[] = [];
  const sendKeys: string[] = [];
  const press = async (into: string[], key: string) => {
    into.push(key);
    await page.keyboard.press(key);
  };
  await page.goto('/');
  await expect(page.getByTestId('screen-first-run')).toBeVisible();
  await expect(page.getByRole('heading')).toHaveText(wordsLike('setup-title')); // the core's form title
  await expect(page.getByTestId('setup-f-call')).toBeFocused();
  await page.keyboard.type('aam49 x');
  await page.keyboard.press('Tab'); // not counted: shows the core's problem, then back
  await expect(page.getByTestId('setup-problem-call')).toContainText('a station call: 3 to 12 of A-Z, 0-9 and -, with at least one letter, no - first or last, not ALL');
  await page.getByTestId('setup-f-call').fill('');
  await page.getByTestId('setup-f-call').focus();
  await page.keyboard.type(CALL.toLowerCase());
  await press(setupKeys, 'Enter');
  await expect(page.getByTestId('confirm')).toContainText(words('setup-ask.title', { call: CALL }));
  await page.waitForTimeout(400);
  await press(setupKeys, act('confirm', 'yes'));
  // The core closes the port and reopens it as the station; the screen reconnects and keeps the
  // fingerprint on STATION (from the core's station_card) until the member moves on (N6).
  await expect(page.getByTestId('screen-STATION')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('station')).toHaveText(CALL);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('station-fingerprint')).toHaveText(/^[A-Z0-9]{4}( [A-Z0-9]{4}){3}$/);
  await press(setupKeys, 'Enter');
  await expect(page.getByTestId('screen-MAIN')).toBeVisible();
  await page.keyboard.press(screenKey('STATION')); // not counted: it comes back on its key
  await expect(page.getByTestId('station-fingerprint')).toHaveText(/^[A-Z0-9]{4}( [A-Z0-9]{4}){3}$/);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('screen-MAIN')).toBeVisible();

  // A new installation starts in EMCON, and the screen says why. Its release asks first; not counted, a step of its own.
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on-restart'));
  await page.keyboard.press(fkey('emcon'));
  await expect(page.getByTestId('confirm')).toContainText(words('act.emcon.off.none-wait'));
  await yes(page, words('act.emcon.off.ask'));
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));

  await press(sendKeys, fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await expect(page.getByTestId('shown-routing')).toBeVisible();
  await page.keyboard.type('AAM492');
  await press(sendKeys, 'Tab');
  await page.keyboard.type('FIRST CHECK-IN');
  await press(sendKeys, 'Tab');
  await page.keyboard.type('ALL WELL HERE');
  // As a person does: the page refuses a send while the form for the service loads, and says so.
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  await press(sendKeys, act('compose', 'send'));
  if (process.env.GALE_DUMMY_TX === '1') {
    // The disposable host holds the queued message until the channel clears.
    await expect(page.getByTestId('help-line')).toContainText(new RegExp(`Queued ${CALL}-\\d+ to AAM492`));
    await expect(page.getByTestId('help-line')).toContainText('until the channel has been quiet');
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(sendKeys.length).toBeLessThanOrEqual(9);
    return;
  }
  await expect(page.getByTestId('confirm')).toContainText(words('gate.wav-queued'));
  await page.waitForTimeout(400);
  await press(sendKeys, act('confirm', 'yes'));
  await expect(page.getByTestId('help-line')).toContainText(pattern('compose-note-queued', { id: new RegExp(`${CALL}-\\d+`), to: 'AAM492' }));
  console.log(`real fresh walk: SETUP keystrokes beyond the call: ${setupKeys.length} (${setupKeys.join(', ')}); send keystrokes beyond the text: ${sendKeys.length} (${sendKeys.join(', ')})`);
  expect(sendKeys.length).toBeLessThanOrEqual(9);
});

// apps#73: after the first start the core's settings_list must carry the call that was set, and the SETTINGS
// screen must show it. Runs after the first-start test, on the same fresh core. Elements are found by test id and
// data-id; the only words read are the core's own source value inside setting-detail (taken from the API, not
// typed here).
test('a fresh real box: SETTINGS, after the first start, shows the call that was set and where it comes from (apps#73)', async ({ page }) => {
  const card = await line(API, { cmd: 'station_card' });
  expect(card.station, 'the first-start test must have set the call on this core').toBe(CALL);
  const rows = (await line(API, { cmd: 'settings_list' })).settings as { key: string; value: string; source: string }[];
  const own = rows.filter((r) => r.key === 'station');
  expect(own).toHaveLength(1);

  await page.goto('/');
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'), { timeout: 20_000 });
  await expect(page.getByTestId('station')).toHaveText(CALL);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId('screen-id')).toHaveText('SETTINGS');
  const row = page.getByTestId('settings-rows').locator('[data-id="station"]');
  await expect(row).toHaveCount(1);
  await expect(row.getByTestId('msg-list-cell').nth(1)).toHaveText(CALL);
  expect(own[0].value).toBe(CALL); // the core's own row says the same as the page
  expect(own[0].source).toBe('first start');
  await row.click();
  await expect(page.getByTestId('setting-detail')).toContainText(own[0].source);
});
