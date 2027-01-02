// STEPS with the real station controller and the real keying service on the simulated radio. Only the two steps that
// record an answer are made here: the dummy load, confirmed and cleared. No step that keys the radio is made, and no
// automatic answer is granted.
import { expect, test, type Page } from '@playwright/test';
import { act, words, wordsLike } from './core';
import { observe } from './replies';
import { at, core, frozen, head, headStation, help, station, unitsOnly, type Row } from './units';

unitsOnly();
const press = (page: Page, name: string) => page.keyboard.press(act('steps', name));
const steps = async () => (await core('steps')).steps as Record<string, Row>;

async function steppage(page: Page): Promise<void> {
  await station(page, 'SETTINGS');
  await page.keyboard.press(act('radio-SETTINGS', 'steps'));
  await at(page, 'STEPS');
}

/** A step's question: its answer typed, Enter, then the y once the panel takes it. */
async function answer(page: Page, typed: string): Promise<void> {
  const q = page.getByTestId('confirm');
  await expect(q).toBeFocused({ timeout: 15_000 });
  await page.keyboard.type(typed);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('confirm-typed')).toHaveAttribute('data-done', 'true');
  await page.waitForTimeout(600); // a y sooner than 0.5 s after the question is refused
  await page.keyboard.press(act('confirm', 'yes'));
  await expect(q).toHaveCount(0);
}

test('STEPS shows each step from the controller, and v picks the next service', async ({ page }) => {
  const checkpoint = observe(page);
  await steppage(page);
  await expect(page.getByTestId('screen-STEPS')).toBeVisible();
  const now = await steps();
  expect(now.first_on_air.ok).toBe(true);
  const list = page.getByTestId('steps');
  await expect(list.locator('[data-id="dummy_load"]')).toContainText(String(now.dummy_load.why));
  await expect(list.locator('[data-id="first_on_air"]')).toBeVisible();
  await expect(page.getByTestId('steps-next')).toContainText(words('steps-next.air').trim());
  const before = await page.getByTestId('steps-next').textContent();
  await press(page, 'service');
  await expect(page.getByTestId('steps-next')).not.toHaveText(before!);
  const again = checkpoint();
  await press(page, 'reread');
  expect((await again('steps')).steps).toBeTruthy();
  await press(page, 'back');
  await at(page, 'SETTINGS');
});

/** The dummy load confirmed by its own question: the keying service's approver writes it. */
async function confirmDummyLoad(page: Page): Promise<void> {
  await page.getByTestId('steps').locator('[data-id="dummy_load"]').click();
  await press(page, 'make');
  await answer(page, 'DUMMY LOAD');
  await expect.poll(async () => (await steps()).dummy_load.ok, { timeout: 15_000 }).toBe(true);
}

test.describe('the dummy load', () => {
  test.afterEach(async ({ page }) => {
    // The next walk finds it not confirmed.
    if ((await steps()).dummy_load.ok !== true) return;
    await steppage(page);
    await press(page, 'clear');
    await answer(page, 'CLEAR');
    await expect.poll(async () => (await steps()).dummy_load.ok, { timeout: 15_000 }).toBe(false);
  });

  test('STEPS confirms the dummy load with its typed answer and y, and clears it again', async ({ page }) => {
    expect((await steps()).dummy_load.ok).toBe(false);
    await steppage(page);
    const row = page.getByTestId('steps').locator('[data-id="dummy_load"]');
    await row.click();
    await press(page, 'make');
    await expect(page.getByTestId('confirm')).toBeFocused({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect((await steps()).dummy_load.ok).toBe(false);
    // The round-trip test keys both radios, so it is refused before the dummy load is confirmed.
    await expect(page.getByTestId('roundtrip')).toBeVisible();
    await expect(page.getByTestId('rt-unit')).toHaveText(words('rt-unit.idle') + words('rt-unit.dummy-no'));
    await press(page, 'run-test');
    await expect(help(page)).toHaveText(words('rt-say.no-dummy'));
    await confirmDummyLoad(page);
    await expect(row).not.toContainText('is not confirmed', { timeout: 15_000 });
    await expect(page.getByTestId('rt-unit')).toHaveText(words('rt-unit.idle') + words('rt-unit.dummy-ok'), { timeout: 15_000 });
    await press(page, 'clear');
    await answer(page, 'CLEAR');
    await expect.poll(async () => (await steps()).dummy_load.ok, { timeout: 15_000 }).toBe(false);
    await expect(row).toContainText('is not confirmed', { timeout: 15_000 });
  });

  test('STEPS asks before the round-trip test that it offers, and No starts nothing', async ({ page }) => {
    await steppage(page);
    await confirmDummyLoad(page);
    await expect(page.getByTestId('rt-unit')).toHaveText(words('rt-unit.idle') + words('rt-unit.dummy-ok'), { timeout: 15_000 });
    await press(page, 'run-test');
    await expect(page.getByTestId('confirm')).toContainText(words('rt.question'));
    await page.keyboard.press(act('confirm', 'no'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect((await core('roundtrip_status')).unit).toBe('inactive');
  });
});

test('STEPS says why it can not read the steps when the controller stops answering', async ({ page }) => {
  await steppage(page);
  await expect(page.getByTestId('steps-next')).toBeVisible();
  await expect(page.getByTestId('steps-why')).toHaveCount(0);
  await frozen('rx', async () => {
    await press(page, 'reread');
    await expect(page.getByTestId('steps-why')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('steps').locator('[data-id="dummy_load"]')).toBeVisible();
  });
  await expect(page.getByTestId('steps-why')).toHaveCount(0, { timeout: 60_000 });
});

test('STEPS at the radio head: its own gate, its note, and no service key', async ({ page }) => {
  const s = (await head('steps')).steps as Record<string, unknown>;
  await headStation(page, 'SETTINGS');
  await page.keyboard.press(act('radio-SETTINGS', 'steps'));
  await at(page, 'STEPS');
  await expect(page.getByTestId('steps-head')).toContainText(words('steps-head').trim());
  await expect(page.getByTestId('steps-note')).toHaveText(String(s.note));
  await page.getByTestId('steps').locator('[data-id="first_on_air"]').click();
  await press(page, 'make');
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  await expect(help(page)).toHaveText(wordsLike('steps-say.no-apply', { label: words('step.label.first_on_air') }));
});
