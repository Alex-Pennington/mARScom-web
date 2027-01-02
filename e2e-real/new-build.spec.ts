// The station has another build than the page that runs (web#69): the page loads itself again once, and when it
// is still old then it says so and stays.
import { expect, test } from '@playwright/test';
import { words } from './core';

test('the station has another build: the page loads once, then says so', async ({ page }) => {
  let loads = 0;
  page.on('load', () => loads++);
  // Only the page's own look at index.html: the load of "/" stays as the core serves it.
  await page.route('**/index.html', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/-[A-Za-z0-9_-]{8}\.(js|css)/g, '-otherbuild.$1');
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await expect(page.getByTestId('help-line')).toHaveText(words('note.new-build'), { timeout: 20_000 });
  await page.waitForTimeout(3000);
  expect(loads).toBe(2);
});
