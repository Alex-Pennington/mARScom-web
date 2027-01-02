// RADIO with a real scanner on a simulated receiver, the real station controller and its simulated radio and sound
// card. Each order is proved by what the scanner or the sound card says after it. None of them transmits.
import { expect, test } from '@playwright/test';
import { act, actionId, SERVICE, words, wordsLike, yes } from './core';
import { at, core, DECODE_MS, DIAL, frozen, head, headStation, help, press, station, unitsOnly, type Row } from './units';

unitsOnly();
const scanner = async () => (await core('scanner_status')).scanner as Row;
const hold = async () => (await scanner()).hold as Row | null;
const card = async () => ((await core('audio_status')).radios as Row[]).find((r) => r.capture !== null)!;

test('RADIO shows the scanner at work, the radios and the sound card, with channels by name only', async ({ page }) => {
  await station(page, 'RADIO');
  await expect(page.getByTestId('screen-RADIO')).toBeVisible();
  const sc = await scanner();
  await expect(page.getByTestId('radio-state')).toBeVisible();
  await expect(page.getByTestId('radio-plan')).toHaveText(String(sc.plan));
  const seen = new Set<string>();
  const names = Object.values((await core('channels_list')).channels as Row[]).map((c) => String(c.name));
  // The scan goes on: the screen follows the real scanner over its windows.
  await expect.poll(async () => {
    const window = await page.getByTestId('radio-window').textContent();
    const channel = (await page.getByTestId('radio-channels').textContent())!;
    expect(names).toContain(channel);
    seen.add(`${window} ${channel}`);
    return seen.size;
  }, { timeout: 90_000, intervals: [500] }).toBeGreaterThan(2);
  await expect(page.getByTestId('radio-hold')).toHaveText(words('radio-hold.none'));
  const radios = (await core('receivers_status')).radios as Row[];
  expect(radios.map((r) => r.scans)).toEqual([false, true]);
  await expect(page.getByTestId('radio-radios')).toBeVisible();
  for (const r of radios) {
    await expect(page.getByTestId(`radio-radio-${String(r.radio)}-name`)).toContainText(String(r.radio).toUpperCase());
    await expect(page.getByTestId(`radio-radio-${String(r.radio)}-channel`)).toHaveText(String(r.channel ?? '-'));
  }
  const c = await card();
  await expect(page.getByTestId('radio-audio')).toBeVisible();
  await expect(page.getByTestId(`radio-audio-${String(c.radio)}-card`)).toHaveText(String(c.card));
  expect(await page.locator('body').innerText()).not.toMatch(DIAL);
  await expect(page.getByTestId('radio-eng-decoder')).toHaveCount(0);
});

test('RADIO holds the window shown, releases it, and holds a typed window for the typed time', async ({ page }) => {
  await station(page, 'RADIO');
  await expect(page.getByTestId('radio-state')).toBeVisible();
  await press(page, 'RADIO', 'hold');
  await expect.poll(hold, { timeout: 75_000 }).toMatchObject({ window: expect.any(Number) });
  const held = (await hold())!;
  expect(Number(held.left_s)).toBeGreaterThan(500);
  await expect(page.getByTestId('radio-hold')).toHaveText(wordsLike('radio-hold', { window: String(held.window) }));
  await press(page, 'RADIO', 'release');
  await expect.poll(hold, { timeout: 75_000 }).toBeNull();
  await expect(page.getByTestId('radio-hold')).toHaveText(words('radio-hold.none'));
  await press(page, 'RADIO', 'hold-window');
  await page.getByTestId('f-radio').fill('5 120');
  await page.keyboard.press(act('radio-RADIO', 'submit-hold'));
  await expect.poll(hold, { timeout: 75_000 }).toMatchObject({ window: 5 });
  expect(Number((await hold())!.left_s)).toBeLessThanOrEqual(120);
  await expect(page.getByTestId('radio-window')).toContainText('5');
  await press(page, 'RADIO', 'release');
  await expect.poll(hold, { timeout: 75_000 }).toBeNull();
});

test('RADIO records a named channel after y, and the recording is one of the scanner', async ({ page }) => {
  const channel = String(((await scanner()).trim_channels as string[])[1]);
  await station(page, 'RADIO');
  await expect(page.getByTestId('radio-state')).toBeVisible();
  await press(page, 'RADIO', 'record');
  await page.getByTestId('f-radio').fill(`${channel} 6`);
  await page.keyboard.press(act('radio-RADIO', 'submit-record'));
  await yes(page, words('radio.record.question'));
  await expect(page.getByTestId('radio-hold')).toContainText(channel, { timeout: 75_000 });
  await expect.poll(async () => ((await core('captures_list')).captures as Row[])
    .some((c) => c.trigger === 'net' && c.channel === channel), { timeout: 60_000 }).toBe(true);
  await press(page, 'RADIO', 'release');
  await expect.poll(hold, { timeout: 75_000 }).toBeNull();
});

test.describe('the trim', () => {
  test.afterEach(async () => {
    await core('scanner_trim', { on: 'N', service: SERVICE });
    await expect.poll(async () => (await scanner()).trim_available, { timeout: 75_000 }).toBe(true);
  });

  test('RADIO offers a trim for a scan over 15 s, and trims it after y', async ({ page }) => {
    const before = await scanner();
    await station(page, 'RADIO');
    await expect(page.getByTestId('radio-trim')).toHaveText(wordsLike('radio.trim.line.offer', { cycle: String(before.cycle_s) }));
    await press(page, 'RADIO', 'trim');
    await expect(page.getByTestId('confirm')).toContainText((before.trim_channels as string[]).join(', '));
    await yes(page, words('radio.trim.question.on'));
    await expect.poll(async () => Number((await scanner()).windows), { timeout: 75_000 }).toBe(Number(before.windows) - 1);
  });

  test('RADIO says that the trim is on, and turns it off again after y', async ({ page }) => {
    const before = Number((await scanner()).windows);
    await core('scanner_trim', { on: 'Y', service: SERVICE });
    await expect.poll(async () => Number((await scanner()).windows), { timeout: 75_000 }).toBe(before - 1);
    await station(page, 'RADIO');
    await expect(page.getByTestId('radio-trim')).toHaveText(wordsLike('radio.trim.line.on'), { timeout: 10_000 });
    await press(page, 'RADIO', 'trim-off');
    await yes(page, words('radio.trim.question.off'));
    await expect.poll(async () => Number((await scanner()).windows), { timeout: 75_000 }).toBe(before);
  });
});

test('RADIO moves the picked level on the simulated sound card and puts it back', async ({ page }) => {
  await station(page, 'RADIO');
  const level = async (d: string) => Number(((await card())[d] as Row).percent);
  const radio = String((await card()).radio);
  for (const d of ['capture', 'playback'] as const) {
    const start = await level(d);
    const cell = page.getByTestId(`radio-audio-${radio}-${d}`);
    await expect(cell).toHaveAttribute('aria-current', 'true');
    await press(page, 'RADIO', 'audio-up');
    await expect.poll(() => level(d)).toBe(start + 5);
    await expect(cell).toContainText(`${start + 5}%`);
    await press(page, 'RADIO', 'audio-down');
    await expect.poll(() => level(d)).toBe(start);
    await expect(cell).toContainText(`${start}%`);
    await press(page, 'RADIO', 'audio-next');
  }
});

test('RADIO names the station that calls this one', async ({ page }) => {
  test.setTimeout(DECODE_MS);
  await station(page, 'RADIO');
  await expect.poll(async () => (await core('scanner_status')).incoming, { timeout: DECODE_MS - 30_000 }).toBeTruthy();
  const call = (await core('scanner_status')).incoming as Row;
  await expect(page.getByTestId('radio-incoming')).toContainText(String(call.caller), { timeout: 10_000 });
  await expect(page.getByTestId('radio-incoming')).toContainText(String(call.channel));
});

test('RADIO shows the decoder and the visits only with the engineering readouts on', async ({ page }) => {
  await core('settings_set', { key: 'engineering-readouts', value: 'yes' });
  try {
    await station(page, 'RADIO');
    await expect(page.getByTestId('radio-eng-decoder')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('radio-eng-visits')).toContainText(/\d+/);
    const visits = Number(await page.getByTestId('radio-eng-visits-value').textContent());
    await expect.poll(async () => Number(await page.getByTestId('radio-eng-visits-value').textContent()), { timeout: 90_000 }).toBeGreaterThan(visits);
  } finally {
    await core('settings_set', { key: 'engineering-readouts', value: 'no' });
  }
});

test('RADIO keeps the last state, and says so, when the scanner stops answering', async ({ page }) => {
  await station(page, 'RADIO');
  await expect(page.getByTestId('radio-state')).toBeVisible();
  const plan = (await page.getByTestId('radio-plan').textContent())!;
  await expect(page.getByTestId('radio-stale')).toHaveCount(0);
  await frozen('scan', async () => {
    await expect(page.getByTestId('radio-stale')).toHaveText(wordsLike('radio-stale.why'), { timeout: 75_000 });
    await expect(page.getByTestId('radio-plan')).toHaveText(plan);
  });
  await expect(page.getByTestId('radio-stale')).toHaveCount(0, { timeout: 75_000 });
});

test('RADIO says that the sound cards are not read when the station controller stops answering', async ({ page }) => {
  await station(page, 'RADIO');
  await expect(page.getByTestId('radio-audio')).toBeVisible();
  await expect(page.getByTestId('radio-audio-error')).toHaveCount(0);
  await frozen('rx', async () => {
    await expect(page.getByTestId('radio-audio-error')).toHaveText(wordsLike('radio-audio-error.last'), { timeout: 75_000 });
  });
  await expect(page.getByTestId('radio-audio-error')).toHaveCount(0, { timeout: 75_000 });
});

test('RADIO does not show the last state of the radios as the state now when the controller stops answering', async ({ page }) => {
  await station(page, 'RADIO');
  await expect(page.getByTestId('radio-radios')).toBeVisible();
  await expect(page.getByTestId('radio-radios-why')).toHaveCount(0);
  await frozen('rx', async () => {
    await expect(page.getByTestId('radio-radios-why')).toHaveText(wordsLike('radio.rows.stale.age'), { timeout: 75_000 });
    await expect(page.getByTestId('radio-radios')).toBeVisible();
  });
  await expect(page.getByTestId('radio-radios-why')).toHaveCount(0, { timeout: 75_000 });
});

test('RADIO at the radio head: no data disk, no scanner, only the table of radios', async ({ page }) => {
  await headStation(page, 'RADIO');
  const store = (await head('scanner_status')).store as Row;
  expect(store.mounted).toBe(false);
  await expect(page.getByTestId('radio-store')).toHaveText(words('radio.store.not-mounted.why', { why: String(store.why) }));
  await expect(page.getByTestId('radio-no-scanner')).toHaveText(wordsLike('radio-no-scanner'));
  await expect(page.getByTestId('radio-radios')).toBeVisible();
  await expect(page.getByTestId('radio-state')).toHaveCount(0);
  await expect(page.getByTestId(actionId('radio-RADIO', 'hold'))).toHaveCount(0);
  await press(page, 'RADIO', 'again-table');
  await expect(help(page)).toContainText(words('radio.again.table'));
  await press(page, 'RADIO', 'back');
  await at(page, 'MAIN');
});
