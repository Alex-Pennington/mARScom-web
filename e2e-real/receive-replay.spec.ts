// A disposable, controller-free core with the scanner recording and two complete
// passes of the capture decoder over that file. The core admits its raw copy once.
import { expect, test } from '@playwright/test';
import { act, fkey, open, screenKey, words, wordsLike } from './core';
import { read } from './replies';

type Event = { t: string; ref: string; stream: string; event: string; waveform: string; result: string; bytes: number };
type Decode = { id: string; heard: { waveform: string }; core_state: string };

if (process.env.GALE_REAL_MODE === 'archive-fixture') {
  test.beforeEach(async () => {
    expect(await read('status')).toMatchObject({ emcon: true, queued: 0, sent: 0 });
  });
  test.afterEach(async () => {
    expect(await read('status')).toMatchObject({ emcon: true, queued: 0, sent: 0 });
  });

  test('RX LOG shows both decoder passes newest first and opens the burst in event order', async ({ page }) => {
    const rows = (await read('rx_log')).lines as Event[];
    expect(rows.map(r => r.event)).toEqual(['checked', 'decoded', 'checked', 'decoded']);
    const ref = rows[0].ref;
    expect(rows.every(r => r.ref === ref && r.waveform === '110A')).toBe(true);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('RX-LOG'));
    const list = [page.getByTestId('rxlog-list-row-0'), page.getByTestId('rxlog-list-row-1'), page.getByTestId('rxlog-list-row-2')];
    for (const [n, item] of list.entries()) {
      const row = rows[n];
      await expect(item).toHaveAttribute('data-id', [row.t, row.stream, row.event, row.result].join(' '));
      await expect(item).toContainText(row.event);
      await expect(item).toContainText(row.waveform);
    }
    await list[2].click();
    await page.keyboard.press(act('radio-RX-LOG', 'open'));
    const burst = (await read('rx_log', { ref })).lines as Event[];
    expect(burst.map(r => r.t)).toEqual(rows.map(r => r.t).reverse());
    await expect(page.getByTestId('rxlog-burst-title')).toContainText(ref);
    const first = page.getByTestId('rxlog-burst-line-0');
    const third = page.getByTestId('rxlog-burst-line-2');
    for (const [i, item] of [[0, first], [2, third]] as const) {
      await expect(item.getByTestId('rxlog-burst-cell-event')).toHaveText(burst[i].event);
      await expect(item.getByTestId('rxlog-burst-cell-mode')).toContainText(burst[i].waveform);
      await expect(item.getByTestId('rxlog-burst-cell-time')).toContainText(burst[i].t.slice(11, 19));
    }
  });

  test('INBOX and VIEW preserve the no-header warning on the raw scanner copy', async ({ page }) => {
    const messages = async () => (await read('list', { dir: 'in' })).messages as Decode[];
    await expect.poll(messages).toMatchObject([{ core_state: 'unverified', from: 'UNKNOWN', to: 'UNKNOWN', heard: { waveform: '110A' } }]);
    const [decode] = await messages();
    await open(page);
    await page.keyboard.press(screenKey('MSG-INBOX'));
    const row = page.getByTestId('inbox-row-0');
    await expect(row).toHaveAttribute('data-id', decode.id);
    await expect(row.getByTestId('decode-tag')).toContainText(decode.heard.waveform);
    await expect(row.getByTestId('no-header').first()).toHaveText(words('check.header-mark'));
    await row.dblclick();
    await expect(page.getByTestId('view-title')).toContainText(decode.id);
    const event = ((await read('rx_log')).lines as Event[])[0];
    await expect(page.getByTestId('view-unverified')).toHaveText(wordsLike('view-unverified', { bytes: String(event.bytes) }));
    expect(await messages()).toMatchObject([{ id: decode.id, core_state: decode.core_state }]);
  });
}
