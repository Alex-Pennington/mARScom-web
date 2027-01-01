// Alex-Pennington/mARScom-modem#99: the words of a whole content check are complete at 1280x720 on MAIN, in the RX LOG
// list and in the burst view, each with the part of the limit that fits there.
import { expect, test } from '@playwright/test';
import { cut } from './cut';
import { openStub } from './helpers';

type Stub = { __galeStub: { core: { rx: { emit: (l: Record<string, unknown>) => void } } } };

for (const lang of ['en', 'ste']) {
  test(`${lang}: nothing of the words of a whole check is cut`, async ({ page }) => {
    await openStub(page, `&profile=new&lang=${lang}`);
    await page.evaluate(() => (window as unknown as Stub).__galeStub.core.rx.emit({
      t: new Date().toISOString(), stream: 'rsp2:scan:1', src: 'capture', event: 'checked', waveform: '110A', mode: '600L',
      quality_db: 17.2, bytes: 45, result: 'real', why: 'content check verified every byte', ref: 'r9#110A.1',
    }));
    const strip = page.getByTestId('main-rx-rsp2');
    await expect(strip).toContainText('re-encode check passed');
    await expect(strip).not.toContainText(/verified every byte|proof|rules out/);
    const main = await cut(strip);
    await page.keyboard.press('F8');
    await page.keyboard.press('y');
    await expect(page.getByTestId('screen-id')).toHaveText('RX-LOG');
    const row = page.getByTestId('rxlog-list-row-0');
    const cell = row.locator('td').last();
    await expect(cell).toHaveText('re-encode check passed; not proof against a few wrong bytes');
    const list = await cut(cell);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const burst = page.getByTestId('rxlog-burst-why-0');
    await expect(burst).toContainText(/[Nn]ot proof against a few wrong bytes/);
    await expect(burst).toContainText('rules out about 8');
    const view = await cut(burst);
    console.log(lang, JSON.stringify({ main, list, view }));
    expect(main.bad).toEqual([]);
    expect(list.bad).toEqual([]);
    expect(view.bad).toEqual([]);
  });
}
