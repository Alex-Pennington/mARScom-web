// TEMPORARY: MAIN after F11, MAIN and Station setup with practice silence on, the OFF question; en and STE.
import { expect, test, type Page } from '@playwright/test';
const dir = `${process.env.RUNNER_TEMP}/out`;
type Stub = { __galeStub: { core: { emcon: boolean; handle(r: object): unknown } } };
const clipped = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-testid="help-line"],[data-testid="status-strip"],[data-testid="training-band"],[data-testid^="settings-emcon"]'))
  .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.dataset.testid));
async function start(page: Page, row: string, realSilent: boolean) {
  await page.goto(`/?stub=1&profile=new&lang=${row}`);
  await page.getByTestId('screen-MAIN').waitFor();
  await expect(page.locator('html')).toHaveAttribute('lang', row);
  await page.evaluate((s) => { const c = (window as unknown as Stub).__galeStub.core; c.emcon = s; c.handle({ cmd: 'training', on: 'Y' }); }, realSilent);
  await page.getByTestId('training-band').waitFor();
  await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off');
}
async function shot(page: Page, name: string) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${dir}/${name}.png` });
  console.log(`${name}: clipped ${JSON.stringify(await clipped(page))}`);
}
for (const row of ['en', 'ste']) {
  test(`pictures new:${row}`, async ({ page }) => {
    await start(page, row, false);
    await page.keyboard.press('F11');
    await expect(page.getByTestId('help-line')).toHaveAttribute('data-text-id', 'practice-emcon.done-off');
    await shot(page, `main-after-f11.${row}`);
    await page.keyboard.press('Escape');
    await page.mouse.move(0, 0);
    await shot(page, `main-silent.${row}`);
    await page.keyboard.press('F8');
    await page.keyboard.press('x');
    await page.getByTestId('screen-SETTINGS').waitFor();
    await page.getByTestId('settings-emcon-real').waitFor();
    await shot(page, `setup-silent.${row}`);
    await page.keyboard.press('F11');
    await page.getByTestId('confirm').waitFor();
    await shot(page, `question-off.${row}`);
  });
  test(`pictures new:${row}, real station silent`, async ({ page }) => {
    await start(page, row, true);
    await page.keyboard.press('F11');
    await expect(page.getByTestId('help-line')).toHaveAttribute('data-text-id', 'practice-emcon.done-silent');
    await shot(page, `main-real-silent.${row}`);
  });
}
