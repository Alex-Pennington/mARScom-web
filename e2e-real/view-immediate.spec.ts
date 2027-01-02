// The pinned core supplies the samples. No peer, traffic or controller is needed.
import { expect, test, type Page } from '@playwright/test';
import { act, API, line, open, screenKey } from './core';
import { tid } from '../src/testid';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

type Row = { id: string; read: boolean; tag: string; unverified: boolean };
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

// Only on an empty disposable pair. No retries. Record the order of browser writes,
// actual replies, the independent store observation and the immediate Undo key.
// The event log contains no message content, record IDs or station names.
const trials = Number(process.env.GALE_UNDO_TRIALS ?? 0);
for (let run = 1; run <= trials; run++) test('VIEW immediate Undo trial ' + run, async ({ page }) => {
  const events: string[] = [];
  const t0 = performance.now();
  const note = (what: string) => events.push((performance.now() - t0).toFixed(2) + ' ' + what);
  page.on('websocket', socket => {
    if (!socket.url().endsWith('/ws')) return;
    const pending = new Map<string, string>();
    socket.on('framesent', ({ payload }) => {
      const r = JSON.parse(payload.toString());
      if (!['correct', 'mark', 'tag', 'export'].includes(r.cmd)) return;
      const label = r.cmd === 'mark' ? 'mark ' + r.state :
        r.cmd === 'correct' ? 'correct ' + (r.body ? 'set' : 'clear') : r.cmd;
      pending.set(String(r.rid), label);
      note('request ' + label);
    });
    socket.on('framereceived', ({ payload }) => {
      const r = JSON.parse(payload.toString());
      const label = pending.get(String(r.rid));
      if (label) {
        note('reply ' + label + ' ok=' + r.ok);
        pending.delete(String(r.rid));
      }
    });
  });
  const undo = async (field: string) => {
    note('line API confirmed ' + field);
    note('press Undo');
    await page.keyboard.press(act('msg-list', 'undo'));
    note('key returned');
  };
  const { id: target } = (await inbox())[1];
  const reset = { id: target, expect_store: 'training' };
  if (run > 1) {
    await read('mark', { ...reset, state: 'new' });
    await read('correct', { ...reset, body: '' });
    await read('tag', { ...reset, text: '' });
  }
  try {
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
    await undo('corrected copy');
    await expect.poll(async () => (await read('get', { id })).corrected_text).toBe(before.corrected_text);
    const answer = checkpoint();
    await press(page, 'export');
    expect((await answer('export', { id })).files).toContain(id + '.txt');
    const body = (r: Record<string, unknown>) => (r.messages as { body: string }[])[0].body;
    expect(body(await read('get', { id }))).toBe(body(before));
    for (const [action, field] of [['done', 'processed'], ['discard', 'discarded']]) {
      await press(page, action);
      await expect.poll(() => entry(id)).toMatchObject([{ id, [field]: true }]);
      await undo(field);
      await expect.poll(() => entry(id)).toMatchObject([{ id, [field]: false }]);
    }
  } finally {
    console.log('VIEW trial ' + run + ' ' + JSON.stringify(events));
  }
});
