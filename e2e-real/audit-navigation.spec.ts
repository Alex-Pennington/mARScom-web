// Only the disposable pair. Never accept a question, drop traffic or start a call.
import { expect, test, type Page } from '@playwright/test';
import { act, actionId, fkey, open, screenKey, SERVICE, words } from './core';
import { observe, read } from './replies';
import { tid } from '../src/testid';
test.skip(process.env.GALE_REAL_MODE !== 'pair', 'isolated real loopback pair only');

async function station(page: Page) {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await expect(page.getByTestId('rail-RADIO')).toBeVisible();
}

test('MAIN offers the worked services and opens the station tools from the action bar', async ({ page }) => {
  const start = observe(page)();
  await station(page);
  const rows = (await start('services_list')).services as { worked: boolean; display_name: string }[];
  expect(rows).toEqual((await read('services_list')).services);
  const names = rows.filter(r => r.worked).map(r => r.display_name);
  expect(names.length).toBeGreaterThan(0);
  await expect(page.getByTestId('main-services').locator('b')).toHaveText(names.join(', '));
  for (const id of ['RADIO', 'TUNER', 'CAPTURES', 'RX-LOG']) {
    await page.getByTestId(tid('action-' + screenKey(id))).click();
    await expect(page.getByTestId('screen-id')).toHaveText(id);
    await page.keyboard.press(fkey('main'));
    await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  }
  await page.keyboard.press(screenKey('DETAILS'));
  const status = await read('status');
  expect(status.modem).toBe('loopback');
  await expect(page.getByTestId('set-route')).toContainText(String(status.modem));
});

test('ROUTES shows the refusal and discards both incomplete editors', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page);
  const start = checkpoint();
  await page.getByTestId(tid('fkey-' + fkey('routes'))).click();
  const routes = await start('route_list');
  expect(routes).toMatchObject({ auto_send: false, auto_send_why_not: expect.any(String) });
  expect(routes.auto_send_why_not).toBeTruthy();
  await expect(page.getByTestId('routes-standing')).toContainText(words('routes-standing'));
  await expect(page.getByTestId('routes-why-not')).toContainText(String(routes.auto_send_why_not));
  await expect(page.getByTestId(actionId('bbs-routes', 'rerun'))).toBeVisible();
  const press = (name: string) => page.keyboard.press(act('bbs-routes', name));
  await press('broadcast');
  await expect(page.getByTestId('f-broadcast')).toHaveValue(String(routes.broadcast_ri));
  await page.getByTestId(actionId('bbs-routes', 'close')).click();
  await expect(page.getByTestId('f-broadcast')).toHaveCount(0);
  await page.getByTestId(actionId('bbs-routes', 'add')).click();
  await expect(page.getByTestId('rule-service')).toHaveText(/\S/);
  await expect(page.getByTestId('f-rule-key')).toHaveValue('');
  await page.getByTestId(actionId('bbs-routes', 'close')).click();
  await expect(page.getByTestId('panel-rule')).toHaveCount(0);
  expect(await read('route_list')).toMatchObject({ rules: routes.rules, broadcast_ri: routes.broadcast_ri, auto_send: false });
});

test('RESENDS shows the empty queue, service choices and unsaved NET selection', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page);
  const start = checkpoint();
  await page.keyboard.press(screenKey('RESENDS'));
  const q = await start('parts_queue');
  expect(q).toMatchObject({ rows: [], summary: expect.any(String) });
  await expect(page.getByTestId('resends-summary')).toContainText(String(q.summary));
  await expect(page.getByTestId('resends-empty')).toBeVisible();
  await expect(page.getByTestId('resends-when')).toHaveText(words('resends-when.now'));
  await expect(page.getByTestId(actionId('resends', 'send-all'))).toBeVisible();
  const services = (await read('services_list')).services as { transmit: boolean; worked: boolean; service: string }[];
  const expected = services.filter(s => s.transmit && s.worked).map(s => s.service);
  expect(expected.length).toBeGreaterThan(1);
  const choices = page.getByTestId('resends-service');
  await expect(choices).toBeVisible();
  expect(await choices.locator('option').evaluateAll(opts => opts.map(o => (o as HTMLOptionElement).value))).toEqual(['', ...expected]);
  await page.keyboard.press(act('resends', 'when-now'));
  await expect(page.getByTestId('resends-when')).toHaveText(words('resends-when.net'));
  await page.getByTestId('resends-net').fill('DESK');
  await expect(page.getByTestId('resends-net')).toHaveValue('DESK');
  expect(await read('parts_queue')).toMatchObject({ rows: [], summary: q.summary });
});

test('INBOX and PENDING switch the actions between two real pending lists without applying them', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page);
  let start = checkpoint();
  await page.keyboard.press(fkey('inbox'));
  expect((await start('list', { dir: 'in' })).messages).toEqual((await read('list', { dir: 'in', limit: '50' })).messages);
  await expect(page.getByTestId(actionId('msg-inbox', 'gotItReceipt'))).toBeVisible();
  start = checkpoint();
  await page.keyboard.press(fkey('pending'));
  const answer = await start('pending');
  await expect(page.getByTestId(actionId('msg-pending', 'allDone'))).toBeVisible();
  await page.keyboard.press(act('msg-pending', 'otherList'));
  await expect(page.getByTestId(actionId('msg-pending', 'discardAll'))).toBeVisible();
  await expect(page.getByTestId(actionId('msg-pending', 'allDone'))).toHaveCount(0);
  const { rid, ...saved } = answer;
  expect(await read('pending', { limit: '50' })).toMatchObject(saved);
});

test('BOOK distinguishes an ALE-only entry and cancels destination selection before a call', async ({ page }) => {
  const checkpoint = observe(page);
  const name = 'AUDIT DESK';
  const entry = { name, call: '234', ale: 'XYZ', service: SERVICE, kind: 'station' };
  const before = (await read('book_list')).entries as { name: string }[];
  expect(before.some(r => r.name === name)).toBe(false);
  await read('book_put', entry);
  try {
    await station(page);
    await page.keyboard.press(screenKey('SETTINGS'));
    await expect(page.getByTestId('settings-rows-row-0')).toBeVisible();
    const listing = checkpoint();
    await page.keyboard.press(act('radio-SETTINGS', 'book'));
    expect((await listing('book_list')).entries).toContainEqual(expect.objectContaining({ ...entry, messages: false }));
    await page.getByTestId('book').locator('tr[data-id]').filter({ hasText: name }).click();
    await expect(page.getByTestId('book-not-messages')).toContainText(entry.call);
    const start = checkpoint();
    await page.keyboard.press(act('book', 'ale-call'));
    expect((await start('channels_list')).channels).toEqual((await read('channels_list')).channels);
    await expect(page.getByTestId('book-ale-pick')).toContainText(entry.ale);
    await page.keyboard.press(act('book', 'pick-to'));
    await expect(page.getByTestId('book-to')).toHaveValue(entry.ale);
    await page.keyboard.press('Escape');
    if (await page.getByTestId('book-ale-pick').isVisible()) await page.keyboard.press('Escape');
    await expect(page.getByTestId('book-ale-pick')).toHaveCount(0);
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect((await read('book_list')).entries).toContainEqual(expect.objectContaining(entry));
  } finally {
    await read('book_remove', { name });
    expect((await read('book_list')).entries).toEqual(before);
  }
});
