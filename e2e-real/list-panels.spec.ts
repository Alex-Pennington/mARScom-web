// Populate the disposable tables through the real core. No pre-existing rows
// are replaced, and each successful addition is undone even after a UI failure.
import { expect, test } from '@playwright/test';
import { act, API, fkey, line, ME, open, PEER, screenKey, SERVICE } from './core';
import { read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'controller-free disposable pair only');

test('SETTINGS preserves the order and identities of multiple book, schedule and channel rows', async ({ page }) => {
  const undo: (() => Promise<unknown>)[] = [];
  const books = async () => (await read('book_list')).entries as { name: string }[];
  const slots = async () => (await read('sched_list')).schedules as { name: string; auto_open: boolean }[];
  const channels = async () => (await read('channels_list')).channels as { name: string; service: string }[];
  // T1 runs every file on one pair: earlier tests may have left rows.
  const before = [await books(), await slots(), await channels()];
  try {
    for (const [name, call, time] of [['DESK-B', PEER, '0900'], ['DESK-A', ME, '0800']]) {
      await read('book_put', { name, kind: 'station', call, service: SERVICE });
      undo.push(() => read('book_remove', { name }));
      await read('sched_put', { name, days: 'DAILY', time, exercise: 'Y', auto_open: 'N' });
      undo.push(() => read('sched_remove', { name }));
    }
    for (const name of ['EDC', 'DCB', 'CBA', 'BCD', 'ABC']) {
      await read('channel_put', { name, service: SERVICE, use: 'DESK' });
      undo.push(() => read('channel_remove', { name }));
    }
    const addresses = await books();
    const schedule = await slots();
    const rows = await channels();
    expect(addresses).toHaveLength(before[0].length + 2);
    expect(schedule).toHaveLength(before[1].length + 2);
    for (const slot of schedule.filter((s) => s.name.startsWith('DESK-'))) expect(slot.auto_open).toBe(false);
    expect(rows).toHaveLength(before[2].length + 5);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('SETTINGS'));
    const openList = async (name: string) => {
      await expect(page.getByTestId('settings-rows-row-0')).toBeVisible();
      await page.keyboard.press(act('radio-SETTINGS', name));
      await expect(page.getByTestId('screen-id')).toHaveText(name.toUpperCase());
    };
    const calls = await line(API, { cmd: 'ale_calls' });
    expect(calls).toMatchObject({ ok: false, error: expect.stringContaining('no station controller') });
    await openList('book');
    await expect(page.getByTestId('book-ale-why')).toContainText(String(calls.error));
    await expect(page.getByTestId('book-row-1')).toHaveAttribute('data-id', addresses[1].name);
    await page.keyboard.press(act('book', 'back'));
    await openList('schedule');
    await expect(page.getByTestId('schedule-row-1')).toHaveAttribute('data-id', schedule[1].name);
    await page.keyboard.press(act('schedule', 'back'));
    await openList('channels');
    const identity = (i: number) => rows[i].name + ' (' + rows[i].service + ')';
    await expect(page.getByTestId('channels-row-2')).toHaveAttribute('data-id', identity(2));
    await expect(page.getByTestId('channels-row-3')).toHaveAttribute('data-id', identity(3));
    await expect(page.getByTestId('channels-row-4')).toHaveAttribute('data-id', identity(4));
  } finally {
    await page.close();
    for (const remove of undo.reverse()) await remove();
    expect([await books(), await slots(), await channels()]).toEqual(before);
  }
});

test('BBS guard list marks the second real row selected without editing it', async ({ page }) => {
  expect((await read('guard_list')).items).toEqual([]);
  try {
    await read('guard_set', { items: 'DESK-A,DESK-B' });
    const rows = (await read('guard_list')).items as string[];
    expect(rows).toEqual(['DESK-A', 'DESK-B']);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('BBS-GUARD'));
    const second = page.getByTestId('guard-row-1');
    await expect(second).toHaveAttribute('data-id', rows[1]);
    await second.click();
    await expect(second).toHaveAttribute('aria-selected', 'true');
    expect((await read('guard_list')).items).toEqual(rows);
  } finally {
    await page.close();
    await read('guard_set', { items: '' });
    expect((await read('guard_list')).items).toEqual([]);
  }
});
