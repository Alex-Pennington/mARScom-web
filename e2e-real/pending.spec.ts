/** MSG-PENDING on the real core's practice store: both counts are the core's, before and after a discard. */
import { expect, test } from '@playwright/test';
import { act, API, fkey, line, open, words } from './core';

test.beforeAll(async () => {
  expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
});
test.afterAll(async () => {
  expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
});

test('PENDING: the two counts follow the core', async ({ page }) => {
  const pending = async () => (await line(API, { cmd: 'pending', limit: '1000' })) as unknown as
    { pending_count: number; errors_count: number; errors: { id: string }[] };
  const start = await pending();
  expect(start.errors_count, 'the practice store holds damaged traffic').toBeGreaterThan(0);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(fkey('pending'));
  const count = async (which: 'needs-action' | 'format-errors', n: number) =>
    expect(page.getByTestId(`pending-counts-${which}`)).toHaveText(`${words(`pending-counts-${which}`)} ${n}`);
  await count('needs-action', start.pending_count);
  await count('format-errors', start.errors_count);
  const id = start.errors[0]!.id;
  try {
    await page.keyboard.press(act('msg-pending', 'otherList'));
    await page.keyboard.press(act('msg-list', 'home'));
    await page.keyboard.press(act('msg-pending', 'discard'));
    await expect.poll(async () => (await pending()).errors_count).toBe(start.errors_count - 1);
    await count('format-errors', start.errors_count - 1);
    await count('needs-action', start.pending_count);
  } finally {
    await line(API, { cmd: 'mark', id, state: 'new', expect_store: 'training' });
  }
});
