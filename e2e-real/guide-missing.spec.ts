import { expect, test } from '@playwright/test';
import { act, fkey, open } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');
test.use({ acceptDownloads: false, viewport: { width: 1280, height: 1024 } });

// Use a clean web build without references/. Check the reader itself, not just HTTP.
test('GUIDE without installed references shows the core error for both keys', async ({ page }) => {
  await open(page);
  await page.keyboard.press(fkey('guide'));
  const card = page.getByTestId('guide-page');
  await expect(card).toHaveAttribute('data-page', 'MAIN');
  for (const [key, file] of [['nifog', 'NIFOG-2.02-2025-01.pdf'], ['auxfog', 'AUXFOG-1.1.pdf']]) {
    const path = '/references/' + file;
    const response = page.waitForResponse(r => new URL(r.url()).pathname === path);
    await page.keyboard.press(act('guide', key));
    const frame = page.getByTestId('guide-document');
    await expect(frame).toHaveAttribute('src', path);
    await expect(frame).toHaveAttribute('title', file);
    const r = await response;
    expect(r.status()).toBe(404);
    expect(r.headers()['content-type']).toContain('text/plain');
    const body = frame.contentFrame().locator('body');
    await expect(body).toBeVisible();
    await expect(body).toHaveText('404 Not Found');
    await frame.screenshot({ path: test.info().outputPath(key + '.png') });
    await page.keyboard.press(act('guide', 'back-page'));
    await expect(frame).toHaveCount(0);
    await expect(card).toHaveAttribute('data-page', 'MAIN');
  }
});
