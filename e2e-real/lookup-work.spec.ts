// Core-generated practice traffic supplies enough rows to check scrolling,
// search and pagination without making the operator send any traffic.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { act, actionId, API, fkey, line, open, screenKey, words } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

test.beforeAll(async () => {
  test.setTimeout(90_000);
  expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
});
test.afterAll(async () => {
  expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
});

async function station(page: Page) {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
}
const position = (pane: Locator) => pane.evaluate(e => e.scrollTop);

test('SEARCH clears the expression, runs a different field search and opens its exact result', async ({ page }) => {
  const checkpoint = observe(page);
  const samples = await read('list', { dir: 'in', limit: '10' });
  expect(samples.training).toBe(true);
  const rows = samples.messages as { id: string; from: string }[];
  const key = (name: string) => page.keyboard.press(act('msg-search', name));
  await station(page);
  await page.keyboard.press(fkey('search'));
  const expr = 'id = ' + rows[0].id;
  await page.getByTestId('s-expr').fill(expr);
  const first = checkpoint();
  await page.getByTestId(actionId('msg-search', 'search')).click();
  expect((await first('search', { expr })).messages).toMatchObject([{ id: rows[0].id }]);
  await expect(page.getByTestId('search-row-0')).toHaveAttribute('data-id', rows[0].id);
  await key('newSearch');
  await expect(page.getByTestId('s-expr')).toHaveValue('');
  const field = page.getByTestId('s-sender');
  await expect(field).toBeFocused();
  await field.fill(rows[1].from);
  const next = checkpoint();
  await field.press('Enter');
  const found = await next('search', { sender: rows[1].from });
  const ids = (found.messages as { id: string }[]).map(m => m.id);
  expect(ids).toContain(rows[1].id);
  const displayed = page.getByTestId('search').locator('[data-id]');
  await expect.poll(() => displayed.evaluateAll(els => els.map(e => e.getAttribute('data-id')))).toEqual(ids);
  await expect(page.getByTestId('search-filter')).toContainText(String(found.filter));
  await displayed.nth(1).click();
  await key('read');
  await expect(page.getByTestId('view-title')).toContainText(ids[1]);
  await page.keyboard.press(act('msg-view', 'back'));
  await expect(page.getByTestId('search-row-1')).toHaveAttribute('data-id', ids[1]);
  await key('back');
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});

test('ACTIVITY follows the core stream, scrolls and clears only the displayed events', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page);
  const log = checkpoint();
  await page.keyboard.press(fkey('activity'));
  const events = (await log('log', { stream: 'io' })).events as { id: string; seq: number }[];
  expect(events.length).toBeGreaterThan(20);
  const pane = page.getByTestId('activity-pane');
  await expect(pane).toHaveAttribute('data-stream', 'io');
  await expect(pane).toContainText(events[0].id);
  const key = (name: string) => page.keyboard.press(act('msg-activity', name));
  await key('first');
  expect(await position(pane)).toBe(0);
  await key('down');
  const line = await position(pane);
  expect(line).toBeGreaterThan(0);
  await key('up');
  expect(await position(pane)).toBe(0);
  await key('pageDown');
  expect(await position(pane)).toBeGreaterThan(line);
  await key('pageUp');
  expect(await position(pane)).toBe(0);
  await key('newest');
  await expect(page.getByTestId('activity-live')).toHaveText(words('activity-live'));
  const app = checkpoint();
  await key('nextTab');
  expect((await app('log', { stream: 'app' })).stream).toBe('app');
  await key('lastTab');
  await expect(pane).toHaveAttribute('data-stream', 'io');
  await key('clearView');
  await expect(pane).not.toContainText(events[0].id);
  const persisted = (await read('log', { stream: 'io', after: '0', limit: '200' })).events;
  expect(persisted).toContainEqual(events[0]);
  await key('back');
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});

test('REPORTS draws each page the core returned and scrolls in both directions', async ({ page }) => {
  const checkpoint = observe(page);
  const samples = await read('list', { dir: 'in', limit: '50' });
  const sample = (samples.messages as { created_at: number }[])[10];
  const day = new Date(sample.created_at * 1000).toISOString().slice(0, 10);
  await station(page);
  await page.keyboard.press(screenKey('MSG-REPORTS'));
  await page.getByTestId('r-from').fill(day);
  await page.getByTestId('r-to').fill(day);
  await page.getByTestId('r-per').fill('10');
  const answer = checkpoint();
  await page.getByTestId(actionId('msg-reports', 'station_log')).click();
  const r = await answer('report', { kind: 'station_log', from: day, to: day, lines_per_page: 10 });
  const pages = r.pages as string[];
  expect(pages.length).toBeGreaterThan(1);
  const pane = page.getByTestId('report-out');
  for (const text of pages) await expect(pane).toContainText(text.trim());
  await page.keyboard.press(act('msg-reports', 'pageDown'));
  expect(await position(pane)).toBeGreaterThan(0);
  await page.keyboard.press(act('msg-reports', 'pageUp'));
  expect(await position(pane)).toBe(0);
  await page.keyboard.press(act('msg-reports', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});

test('OUTBOX reads both real lists before filtering and opening an empty draft', async ({ page }) => {
  const checkpoint = observe(page);
  await open(page);
  const answer = checkpoint();
  await page.keyboard.press(fkey('outbox'));
  const messages = await answer('list', { dir: 'out' });
  const queue = await answer('queue');
  expect(messages.messages).toEqual((await read('list', { dir: 'out' })).messages);
  expect(queue.messages).toEqual([]);
  expect(queue.messages).toEqual((await read('queue')).messages);
  await page.keyboard.press(act('msg-outbox', 'find'));
  const filter = page.getByTestId('filter');
  await expect(filter).toBeFocused();
  await filter.fill('NO SUCH ROW');
  await filter.press('Enter');
  await expect(page.getByTestId('outbox-empty')).toBeVisible();
  await page.keyboard.press(act('msg-outbox', 'new'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  await expect(page.getByTestId('f-to_station')).toHaveValue('');
  await expect(page.getByTestId('f-subject')).toHaveValue('');
  await expect(page.getByTestId('f-text')).toHaveValue('');
  await page.getByTestId(actionId('compose', 'back')).click();
  await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  await expect(filter).toHaveValue('NO SUCH ROW');
  await page.keyboard.press(act('msg-outbox', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  expect((await read('list', { dir: 'out' })).messages).toEqual(messages.messages);
});
