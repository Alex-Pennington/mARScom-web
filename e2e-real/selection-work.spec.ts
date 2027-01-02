import { expect, test, type Page } from '@playwright/test';
import { act, API, fkey, line, ME, open, screenKey, words } from './core';
import { tid } from '../src/testid';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable controller-free pair only');

async function decline(page: Page) {
  await expect(page.getByTestId('confirm')).toBeFocused();
  await page.keyboard.press(act('confirm', 'no'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
}

test('SETTINGS rechecks services before asking and keeps both selections unchanged on No', async ({ page }) => {
  const checkpoint = observe(page);
  const services = async () => (await read('services_list')).services as { service: string; can_turn_on: boolean; worked: boolean }[];
  const before = await services();
  const i = before.findIndex(x => x.can_turn_on && x.worked);
  expect(i).toBeGreaterThanOrEqual(0);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  const settings = (name: string) => page.keyboard.press(act('radio-SETTINGS', name));
  await expect(page.getByTestId('settings-services')).toBeVisible();
  await settings('services');
  const row = page.getByTestId(tid('services-rows-row-' + i));
  await row.click();
  const picked = row.getByTestId('service-pick');
  await expect(picked).toHaveText(words('service-pick.work'));
  await settings('svc-toggle');
  await expect(picked).toHaveText(words('service-pick.off'));
  const check = checkpoint();
  await settings('svc-set');
  expect((await check('services_list')).services).toEqual(before);
  await decline(page);
  expect(await services()).toEqual(before);
  const openingBook = checkpoint();
  await settings('book');
  const current = async () => {
    const all = (await read('settings_list')).settings as { key: string }[];
    return all.find(r => r.key === 'book-auto-add-heard');
  };
  const start = await current();
  expect(start).toBeDefined();
  expect((await openingBook('settings_list')).settings).toContainEqual(start);
  await expect(page.getByTestId('book-auto')).toBeVisible();
  // The outer row is drawn with a placeholder during the initial read.
  await expect(page.getByTestId('book-auto-hint')).toHaveText(words('book-auto-hint'));
  await page.keyboard.press(act('book', 'add-heard'));
  await decline(page);
  expect(await current()).toEqual(start);
});

test('INBOX marks QSL locally, VIEW scrolls the practice copy and opens the core reply draft without queuing it', async ({ page }) => {
  test.setTimeout(90_000);
  expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
  try {
    const checkpoint = observe(page);
    const rows = (await read('list', { dir: 'in', limit: '1' })).messages as { id: string }[];
    const { id } = rows[0];
    const out = async () => (await read('list', { dir: 'out' })).messages;
    const before = await out();
    await open(page);
    await page.keyboard.press(fkey('inbox'));
    const row = page.getByTestId('inbox-row-0');
    await expect(row).toHaveAttribute('data-id', id);
    await row.click();
    const mark = checkpoint();
    await page.keyboard.press(act('msg-inbox', 'gotItQsl'));
    await mark('qsl', { id, expect_store: 'training' });
    expect((await read('get', { id })).inbox).toMatchObject([{ id, qsl: [ME] }]);
    expect(await out()).toEqual(before);
    await row.dblclick();
    const key = (name: string) => page.keyboard.press(act('msg-view', name));
    const pane = page.getByTestId('view-pane');
    await expect(pane).not.toBeEmpty();
    const position = () => pane.evaluate(e => e.scrollTop);
    await key('down');
    const one = await position();
    expect(one).toBeGreaterThan(0);
    await key('up');
    expect(await position()).toBe(0);
    await key('pageDown');
    expect(await position()).toBeGreaterThan(one);
    await key('pageUp');
    expect(await position()).toBe(0);
    const answer = checkpoint();
    await key('reply');
    const draft = await answer('reply_draft', { id });
    const to = draft.template === 'FREE_FORM' ? draft.to_station : draft.to;
    expect(to).toBeTruthy();
    await expect(page.getByTestId('f-to_station')).toHaveValue(String(to));
    expect(await out()).toEqual(before);
  } finally {
    // The practice store is global. Close the page before switching back.
    await page.close();
    expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
  }
});
