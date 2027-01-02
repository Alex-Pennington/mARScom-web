import { expect, test } from '@playwright/test';
import { act, API, fkey, line, open, pattern, screenKey, words, yes } from './core';
import { read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable controller-free pair only');

// web#67: the line after Practice traffic on, and after a start over, gives the count of the sample traffic only. The
// store holds other messages too (the practice net control's), and the line says so. A core with its sample traffic
// built in never answers 0 here, so the line is read with the count the core gives.
test('TRAINING on and started over give the count as that of the sample traffic and say the store can hold other messages', async ({ page }) => {
  test.setTimeout(120_000);
  expect((await read('training_status')).on).toBe(false);
  const help = page.getByTestId('help-line');
  const says = async (tag: string, slots: Record<string, string> = {}) => {
    await expect(help).toHaveText(new RegExp(`^${pattern(tag, { n: /\d+/, ...slots }).source}$`), { timeout: 30_000 });
    const status = await read('training_status');
    await expect(help).toHaveText(words(tag, { n: String(status.samples), ...slots }));
    // The two claims have no entry of their own in the text table, and the table alone cannot tell this line from the
    // one before web#67 ("N sample messages in the practice store"), which made neither claim.
    await expect(help).toContainText('sample traffic');
    await expect(help).toContainText('other messages');
    // The claim is true of this store: it holds messages from the practice net control, which the count leaves out.
    const rows = (await read('list', { dir: 'in', limit: '500' })).messages as { from: string }[];
    expect(rows.filter((r) => r.from === status.practice_station).length).toBeGreaterThan(0);
  };
  try {
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('TRAINING'));
    await expect(page.getByTestId('screen-id')).toHaveText('TRAINING');
    await page.keyboard.press(act('training', 'enter'));
    await yes(page, words('training-ask.on.ask'));
    await says('training-ask.done-on');
    await page.keyboard.press(act('training', 'again'));
    await yes(page, words('training-reload.ask'));
    await says('training-reload.done', { on: '' });
    await page.keyboard.press(act('training', 'leave'));
    await yes(page, words('training-ask.off.ask'));
    await expect(help).toHaveText(words('training-ask.done-off'));
  } finally {
    expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
  }
});
