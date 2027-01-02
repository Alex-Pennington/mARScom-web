import { expect, test } from '@playwright/test';
import { act, API, line, open, screenKey } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

test('VIEW immediate Undo restores the copy and leaves the earlier tag alone', async ({ page }) => {
  expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
  try {
    const list = await line(API, { cmd: 'list', dir: 'in', limit: '50' });
    expect(list).toMatchObject({ ok: true, training: true });
    const { id } = (list.messages as { id: string }[])[1];
    const get = () => line(API, { cmd: 'get', id });
    const before = await get();
    expect(before.ok).toBe(true);
    // Observe both real writes. A read that beats the save must never count as a restore.
    const writes: string[] = [];
    page.on('websocket', socket => socket.on('framesent', ({ payload }) => {
      const r = JSON.parse(payload.toString());
      if (r.cmd === 'correct' && r.id === id) writes.push(r.body);
    }));
    await open(page);
    await page.keyboard.press(screenKey('MSG-INBOX'));
    await page.getByTestId('inbox-row-1').dblclick();
    await expect(page.getByTestId('view-title')).toContainText(id);
    const press = (name: string) => page.keyboard.press(act('msg-view', name));
    const tag = 'KEEP ' + Date.now();
    await press('tag');
    await page.getByTestId('f-tag').fill(tag);
    await press('setTheTag');
    await expect(page.getByTestId('view-tag')).toHaveText(tag);
    for (let n = 0; n < 8; n++) {
      const copy = 'COPY ' + n;
      await press('correct');
      await page.getByTestId('f-correct').fill(copy);
      await press('saveTheCopy');
      await page.keyboard.press(act('msg-list', 'undo'));
      await expect.poll(() => writes.slice(2 * n)).toEqual([copy, before.corrected_text ?? '']);
      await expect.poll(get).toMatchObject({ ok: true, corrected_text: before.corrected_text, inbox: [{ id, tag }] });
    }
  } finally {
    expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
  }
});
