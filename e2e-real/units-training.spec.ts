// TRAINING on a station with its programs: the practice store, and the station's own traffic that stays outside it.
import { expect, test, type Page } from '@playwright/test';
import { act, words, yes } from './core';
import { core, head, headStation, station, unitsOnly, type Row } from './units';

unitsOnly();
const press = (page: Page, name: string) => page.keyboard.press(act('training', name));

test.afterEach(async () => {
  if ((await core('training_status')).on === true) await core('training', { on: 'N' });
});

test('TRAINING shows the station traffic outside, and goes on and off after y', async ({ page }) => {
  await station(page, 'TRAINING');
  const before = await core('training_status');
  const real = before.real as Row;
  await expect(page.getByTestId('training-state')).toBeVisible();
  await expect(page.getByTestId('training-on')).toHaveText(words('training-on.off'));
  await expect(page.getByTestId('training-real')).toContainText(words('training-real.counts', {
    received: String(real.received), waiting: String(Number(real.queued) + Number(real.written)), key: '', unacked: String(real.unacked), again: '', emcon: '',
  }));
  await press(page, 'enter');
  await yes(page, words('training-ask.on.ask'));
  await expect.poll(async () => (await core('training_status')).on, { timeout: 20_000 }).toBe(true);
  await expect(page.getByTestId('training-on')).toHaveText(words('training-on.on'));
  await expect(page.getByTestId('training-samples')).toHaveText(String((await core('training_status')).samples));
  await press(page, 'leave');
  await yes(page, words('training-ask.off.ask'));
  await expect.poll(async () => (await core('training_status')).on, { timeout: 20_000 }).toBe(false);
  await expect(page.getByTestId('training-on')).toHaveText(words('training-on.off'));
});

test('TRAINING says so when an earlier release filled the practice store', async ({ page }) => {
  await headStation(page, 'TRAINING');
  await expect(page.getByTestId('training-state')).toBeVisible();
  await expect(page.getByTestId('training-old')).toHaveCount(0);
  await press(page, 'enter');
  await yes(page, words('training-ask.on.ask'));
  try {
    await expect.poll(async () => (await head('training_status')).on, { timeout: 20_000 }).toBe(true);
    expect((await head('training_status')).samples_old, 'start station-units.py with --earlier-core').toBe(true);
    await expect(page.getByTestId('training-old')).toHaveText(words('training-old'));
  } finally {
    await head('training', { on: 'N' });
  }
});
