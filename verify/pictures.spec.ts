import { test } from '@playwright/test';
const dir = `${process.env.RUNNER_TEMP}/out`;
for (const row of ['en', 'ste']) {
  test(`GUIDE on MSG-INBOX, new:${row}`, async ({ page }) => {
    await page.goto(`/?stub=1&profile=new&lang=${row}`);
    await page.locator('html[lang="' + row + '"]').waitFor({ timeout: 20_000 }).catch(() => {});
    await page.getByTestId('screen-MAIN').waitFor();
    await page.keyboard.press('m');
    await page.getByTestId('screen-MSG-INBOX').waitFor();
    await page.screenshot({ path: `${dir}/inbox.${row}.png` });
    await page.keyboard.press('F1');
    await page.getByTestId('guide-page').waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${dir}/guide.${row}.png` });
    for (const [i] of [1, 2, 3].entries()) {
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${dir}/guide.${row}.${i + 1}.png` });
    }
  });
}
