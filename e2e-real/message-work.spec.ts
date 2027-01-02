// The pinned core supplies the samples. No peer, traffic or controller is needed.
import { expect, test, type Page } from '@playwright/test';
import { act, API, fkey, line, open, screenKey, yes } from './core';
import { tid } from '../src/testid';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

type Row = { id: string; read: boolean; tag: string; unverified: boolean };
const ids = (rows: unknown) => (rows as Row[]).map(row => row.id);
const inbox = async (limit = 50) => {
  const r = await read('list', { dir: 'in', limit: String(limit) });
  expect(r.training).toBe(true);
  return r.messages as Row[];
};
const entry = async (id: string) => (await read('get', { id })).inbox as Row[];
const press = (page: Page, action: string) => page.keyboard.press(act('msg-view', action));

test.beforeAll(async () => {
  test.setTimeout(90_000);
  expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
});
test.afterAll(async () => {
  expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
});

test('MAIN moves between real received rows and opens the selected message', async ({ page }) => {
  const rows = await inbox(8);
  const index = rows.findIndex((r, n) => n > 1 && !r.unverified);
  expect(index).toBeGreaterThan(0);
  await open(page);
  const shown = page.getByTestId('main-received').locator('[data-id]');
  await expect.poll(() => shown.evaluateAll(els => els.map(el => el.getAttribute('data-id')))).toEqual(ids(rows));
  await expect(page.getByTestId('recv-MSG').first()).toHaveAttribute('data-id', rows[0].id);
  const main = (key: string) => page.keyboard.press(act('main', key));
  for (let n = 0; n <= index; n++) await main('received-down');
  await main('received-up');
  await expect(shown.nth(index - 1)).toHaveAttribute('aria-selected', 'true');
  await main('received-down');
  const id = rows[index].id;
  await main('received-open');
  await expect(page.getByTestId('view-title')).toContainText(id);
  await expect.poll(() => entry(id)).toMatchObject([{ id, read: true, unverified: false }]);
});

test('INBOX follows core filters, keeps selection by id and exports only the chosen row', async ({ page }) => {
  const checkpoint = observe(page);
  const rows = await inbox();
  expect(rows.length).toBeGreaterThan(11);
  await open(page);
  await page.keyboard.press(fkey('inbox'));
  const list = page.getByTestId('inbox').locator('[data-id]');
  const visibleIds = () => list.evaluateAll(els => els.map(el => el.getAttribute('data-id')));
  await expect.poll(visibleIds).toEqual(ids(rows));
  await expect(page.getByTestId('inbox-row-2')).toHaveAttribute('data-id', rows[2].id);
  await expect(page.getByTestId('inbox-row-3')).toHaveAttribute('data-id', rows[3].id);
  await expect(page.getByTestId('msg-list-head').last()).toHaveAttribute('data-text-id', 'msg-col-state');
  for (const [move, n] of [['home', 0], ['down', 1], ['pageDown', 11], ['pageUp', 1], ['up', 0], ['end', rows.length - 1]] as const) {
    await page.keyboard.press(act('msg-list', move));
    await expect(list.nth(n)).toHaveAttribute('data-selected', 'true');
  }
  const key = (action: string) => page.keyboard.press(act('msg-inbox', action));
  for (const [action, field] of [['mineOnly', 'mine'], ['hideDelivered', 'hide_delivered'], ['showDone', 'include_processed']]) {
    for (const value of ['Y', 'N']) {
      const answer = checkpoint();
      await key(action);
      const filtered = await answer('list', { dir: 'in', [field]: value });
      expect(filtered.training).toBe(true);
      if (field === 'hide_delivered') await expect(page.getByTestId('toggle-D')).toHaveAttribute('aria-pressed', String(value === 'Y'));
      if (field === 'include_processed') await expect(page.getByTestId('toggle-P')).toHaveAttribute('aria-pressed', String(value === 'Y'));
      await expect.poll(visibleIds).toEqual(ids(filtered.messages));
    }
  }
  await expect(page.getByTestId('action-/')).toBeEnabled();
  await key('find');
  const id = rows[0].id;
  await expect(page.getByTestId('filter')).toBeFocused();
  await page.keyboard.type(id);
  await page.keyboard.press('Enter');
  await expect.poll(visibleIds).toEqual([id]);
  await list.first().click();
  const answer = checkpoint();
  await expect(page.getByTestId('action-e')).toBeEnabled();
  await key('export');
  expect((await answer('export', { id, expect_store: 'training' })).files).toContain(id + '.txt');
  await expect(page.getByTestId('action-Enter')).toBeEnabled();
  await key('read');
  await expect(page.getByTestId('view-title')).toContainText(id);
  await expect.poll(() => entry(id)).toMatchObject([{ id, read: true }]);
  await press(page, 'back');
  await expect(page.getByTestId('filter')).toHaveValue(id);
  await key('back');
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});

test('VIEW cancels then saves a tag and corrected copy, preserving the original through export and undo', async ({ page }) => {
  const checkpoint = observe(page);
  const { id } = (await inbox())[1];
  const before = await read('get', { id });
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  await page.getByTestId('inbox-row-1').dblclick();
  await expect(page.getByTestId('view-title')).toContainText(id);
  const pane = page.getByTestId('view-pane');
  const first = await pane.getAttribute('data-tab');
  await press(page, 'nextTab');
  await expect(pane).not.toHaveAttribute('data-tab', first!);
  await press(page, 'previousTab');
  await expect(pane).toHaveAttribute('data-tab', first!);
  for (const [action, close] of [['tag', 'close'], ['correct', 'close2']]) {
    await press(page, action);
    await page.getByTestId(tid('f-' + action)).fill('UNSAVED');
    await press(page, close);
    await expect(page.getByTestId(tid('panel-' + action))).toHaveCount(0);
  }
  expect((await entry(id))[0].tag).toEqual((before.inbox as Row[])[0].tag);
  expect((await read('get', { id })).corrected_text).toEqual(before.corrected_text);
  const tag = 'REVIEW ' + Date.now().toString(36).toUpperCase();
  await press(page, 'tag');
  await page.getByTestId('f-tag').fill(tag);
  await press(page, 'setTheTag');
  await expect(page.getByTestId('view-tag')).toHaveText(tag);
  expect(await entry(id)).toMatchObject([{ id, tag }]);
  const copy = 'CORRECTED ' + tag;
  await press(page, 'correct');
  await page.getByTestId('f-correct').fill(copy);
  await press(page, 'saveTheCopy');
  await expect.poll(async () => (await read('get', { id })).corrected_text).toBe(copy);
  await page.keyboard.press(act('msg-list', 'undo'));
  await expect.poll(async () => (await read('get', { id })).corrected_text).toBe(before.corrected_text);
  const answer = checkpoint();
  await press(page, 'export');
  expect((await answer('export', { id })).files).toContain(id + '.txt');
  const body = (r: Record<string, unknown>) => (r.messages as { body: string }[])[0].body;
  expect(body(await read('get', { id }))).toBe(body(before));
  for (const [action, field] of [['done', 'processed'], ['discard', 'discarded']]) {
    await press(page, action);
    await expect.poll(() => entry(id)).toMatchObject([{ id, [field]: true }]);
    await page.keyboard.press(act('msg-list', 'undo'));
    await expect.poll(() => entry(id)).toMatchObject([{ id, [field]: false }]);
  }
});

test('COMPOSE copies real message groups, keeps a draft twice and drops it without queuing', async ({ page }) => {
  const row = (await inbox())[0];
  const original = await read('get', { id: row.id });
  const body = (original.messages as { body: string }[])[0].body;
  const out = async () => ids((await read('list', { dir: 'out' })).messages);
  const before = await out();
  await open(page);
  await page.keyboard.press(fkey('inbox'));
  await page.getByTestId('inbox-row-0').dblclick();
  await expect(page.getByTestId('view-title')).toContainText(row.id);
  await expect(page.getByTestId('view-pane')).not.toBeEmpty();
  await press(page, 'copyGroups');
  await press(page, 'back');
  await page.keyboard.press(act('msg-inbox', 'new'));
  const compose = (action: string) => page.keyboard.press(act('compose', action));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  for (const [action, field] of [['template', 'template'], ['procedure', 'procedure'], ['urgency', 'prec']]) {
    await compose(action);
    await expect(page.getByTestId(tid('f-' + field))).toBeFocused();
  }
  const more = page.getByTestId('shown-more-value');
  const label = await more.innerText();
  await compose('more');
  await expect(more).not.toHaveText(label);
  await compose('more');
  await expect(more).toHaveText(label);
  const text = page.getByTestId('f-text');
  await text.focus();
  await compose('pasteCopied');
  const pasted = await text.inputValue();
  expect(pasted.length).toBeGreaterThan(20);
  expect(body.replace(/\r/g, '')).toContain(pasted);
  await compose('back'); // Esc leaves the focused field before it can leave the screen.
  await expect(text).not.toBeFocused();
  for (const choice of ['stay', 'stay2', 'leaveDropIt']) {
    await compose('back');
    await expect(page.getByTestId('compose-leave')).toBeVisible();
    await compose(choice);
    await expect(page.getByTestId('compose-leave')).toHaveCount(0);
    if (choice !== 'leaveDropIt') await expect(text).toHaveValue(pasted);
  }
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-INBOX');
  expect(await out()).toEqual(before);
});

test('PENDING marks one row, switches lists and discards exactly the errors confirmed', async ({ page }) => {
  const checkpoint = observe(page);
  const pending = async () => read('pending', { limit: '1000' });
  const start = await pending();
  const [id] = ids(start.pending);
  const errors = ids(start.errors);
  expect(errors.length).toBeGreaterThan(1);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(fkey('pending'));
  const key = (name: string) => page.keyboard.press(act('msg-pending', name));
  const first = page.getByTestId('pending-row-0');
  await expect(first).toHaveAttribute('data-id', id);
  await first.click();
  await key('read');
  await expect(page.getByTestId('view-title')).toContainText(id);
  await press(page, 'back');
  await first.click();
  try {
    await key('done');
    await expect.poll(async () => ids((await pending()).pending)).toEqual(ids(start.pending).slice(1));
    await key('otherList');
    await page.keyboard.press(act('msg-list', 'home'));
    await expect(page.getByTestId('errors-row-0')).toHaveAttribute('data-selected', 'true');
    await key('discard');
    await expect.poll(async () => ids((await pending()).errors)).toEqual(errors.slice(1));
    await key('discardAll');
    await yes(page, errors[1]);
    await expect.poll(async () => ids((await pending()).errors)).toEqual([]);
    expect(ids((await pending()).pending)).toEqual(ids(start.pending).slice(1));
    const reply = checkpoint();
    await key('readAgain');
    expect((await reply('pending')).errors_count).toBe(0);
    await key('back');
    await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  } finally {
    // Subsequent walks must see the same practice errors this walk consumed.
    for (const changed of [id, ...errors]) {
      await read('mark', { id: changed, state: 'new', expect_store: 'training' });
    }
  }
});
