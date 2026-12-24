// TEMPORARY: pictures of the TRAINING screen, the enter question and the practice help; en and STE.
import { test, type Page } from '@playwright/test';
const dir = `${process.env.RUNNER_TEMP}/out`;
const clipped = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('[data-testid="help-line"],[data-testid="status-strip"],[data-testid="training-band"],[data-testid="confirm"] *,[data-testid="screen-TRAINING"] *'))
  .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1).map((e) => e.dataset.testid ?? e.tagName));
async function shot(page: Page, name: string) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${dir}/${name}.png` });
  console.log(`${name}: clipped ${JSON.stringify(await clipped(page))}`);
}
for (const row of ['en', 'ste']) {
  for (const [w, h] of [[1280, 720], [1024, 768]]) {
    test(`pictures new:${row} ${w}`, async ({ page }) => {
      const n = (s: string) => `${s}.${row}.${w}`;
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/?stub=1&profile=new&lang=${row}`);
      await page.getByTestId('screen-MAIN').waitFor();
      await page.keyboard.press('F8');
      await page.getByTestId('rail-TRAINING').click();
      await page.getByTestId('training-state').waitFor();
      await page.mouse.move(0, 0);
      await shot(page, n('training'));
      await page.getByTestId('action-t').hover();
      await shot(page, n('enter-help'));
      await page.mouse.move(0, 0);
      await page.keyboard.press('t');
      await page.getByTestId('confirm').waitFor();
      await shot(page, n('enter-question'));
      await page.waitForTimeout(1500);
      await page.keyboard.press('y');
      await page.getByTestId('training-band').waitFor();
      await shot(page, n('training-on'));
      await page.keyboard.press('F10');
      await page.getByTestId('fkey-F11').hover();
      await shot(page, n('f11-help'));
    });
  }
}
