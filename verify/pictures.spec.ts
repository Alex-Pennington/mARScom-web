// TEMPORARY: CHANNELS, its edit box, the Channel form (as the built core gives it) and TUNER; en and STE, 1280x720.
import { readFileSync } from 'node:fs';
import { test, type Page } from '@playwright/test';
const dir = `${process.env.RUNNER_TEMP}/out`;
const form = JSON.parse(readFileSync(`${dir}/form_get_channel.json`, 'utf8'));
const clipped = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-testid="help-line"],[data-testid="status-strip"],[data-testid^="screen-"] *'))
  .filter((e) => e.tagName !== 'INPUT' && e.tagName !== 'SELECT' && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1)
  .map((e) => `${e.dataset.testid ?? e.tagName}: ${(e.textContent ?? '').slice(0, 80)}`));
async function shot(page: Page, name: string) {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${dir}/${name}.png` });
  console.log(`${name}: clipped ${JSON.stringify(await clipped(page))}`);
}
for (const row of ['en', 'ste']) {
  test(`pictures ${row}`, async ({ page }) => {
    await page.goto(`/?stub=1&profile=new&lang=${row}`);
    await page.getByTestId('screen-MAIN').waitFor();
    await page.evaluate((f) => {
      const core = (window as unknown as { __galeStub: { core: { handle: (r: Record<string, unknown>) => unknown; settings: { record: Record<string, unknown>[] } } } }).__galeStub.core;
      core.settings.record.push({ label: 'PRAC-B', service: 'mars', mode: 'USB', ant_tx: 2 });
      const handle = core.handle.bind(core);
      core.handle = (r) => r.cmd === 'form_list' ? { ok: true, forms: [{ id: 'CHANNEL', title: f.title, summary: f.summary, order: 1 }] }
        : r.cmd === 'form_get' ? { ...f, fields: f.fields.map((x: { key: string }) => x.key === 'ant_tx' ? { ...x, value: '2' } : x) }
        : handle(r);
    }, form);
    await page.keyboard.press('F8');
    await page.keyboard.press('x');
    await page.keyboard.press('c');
    await page.getByTestId('channels-row-0').waitFor();
    await shot(page, `channels.${row}`);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.getByTestId('channels-edit').waitFor();
    await shot(page, `channels-edit.${row}`);
    await page.keyboard.press('Escape');
    await page.keyboard.press('F10');
    await page.getByTestId('rail-FORMS').click();
    await page.getByTestId('forms-list-row-0').click();
    await page.keyboard.press('Enter');
    await page.getByTestId('ff-ant_tx').waitFor();
    await page.getByTestId('ff-ant_tx').scrollIntoViewIfNeeded();
    await shot(page, `channel-form.${row}`);
    await page.goto(`/?stub=1&profile=new&lang=${row}`);
    await page.getByTestId('screen-MAIN').waitFor();
    await page.keyboard.press('F8');
    await page.keyboard.press('l');
    await page.getByTestId('tuner-body').waitFor();
    await shot(page, `tuner.${row}`);
  });
}
