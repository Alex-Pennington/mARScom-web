// The classic profile is removed: a URL that still names it opens the new layout, with no page error.
import { expect, test } from '@playwright/test';

for (const [query, lang] of [['profile=classic', 'en'], ['profile=classic&lang=ste', 'ste']]) {
  test(`?${query} opens the new layout in ${lang}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/?stub=1&${query}`);
    await expect(page.getByTestId('screen-MAIN')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.keyboard.press('o');
    await expect(page.getByTestId('screen-MSG-OUTBOX')).toBeVisible();
    // The new layout draws the rail on MAIN only; classic drew it on every screen.
    await expect(page.getByTestId('rail')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
