// TEMPORARY: pictures of GUIDE for the Out Box in new:en and new:ste.
import { expect, test } from '@playwright/test';
const dir = `${process.env.RUNNER_TEMP}/out`;
for (const row of ['en', 'ste']) {
  test(`GUIDE on MSG-OUTBOX, new:${row}`, async ({ page }) => {
    await page.goto(`/?stub=1&profile=new&lang=${row}`);
    await page.getByTestId('screen-MAIN').waitFor();
    await expect(page.locator('html')).toHaveAttribute('lang', row);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${dir}/main.${row}.png` });
    await page.keyboard.press('o');
    await page.getByTestId('screen-MSG-OUTBOX').waitFor();
    await page.screenshot({ path: `${dir}/outbox.${row}.png` });
    await page.keyboard.press('F1');
    const guide = page.getByTestId('guide-page');
    await guide.waitFor();
    await page.waitForTimeout(500);
    console.log(`--- GUIDE text new:${row}\n${await guide.innerText()}\n---`);
    await page.screenshot({ path: `${dir}/guide.${row}.png` });
    for (const i of [1, 2]) {
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${dir}/guide.${row}.${i}.png` });
    }
  });
}
