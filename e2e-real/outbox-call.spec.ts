// OUTBOX at 1280 pixels (web#79): the longest station call stays on one line.
import { expect, test } from '@playwright/test';
import { API, SERVICE, line, open, releaseEmcon, screenKey } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'a held message on the disposable pair');

/**
 * 16 characters, the most a station address may have (src/core/addresses.ts STATION_MAX), with hyphens to break at.
 * A composed message takes 3 to 12 (core compose.cpp, check_field), so this one goes by the core's `send`, which takes 16.
 */
const CALL = 'TESTA-TESTB-1234';

test('OUTBOX shows the longest call on one line', async ({ page }) => {
  expect(page.viewportSize()?.width).toBe(1280);
  let id = '';
  try {
    // `send` has no hold of its own: in EMCON the message waits in the queue until it is held, so nothing goes out.
    try {
      const emcon = await line(API, { cmd: 'emcon', on: 'Y' });
      expect(emcon.ok, String(emcon.error)).toBe(true);
      const sent = await line(API, { cmd: 'send', service: SERVICE, to: CALL, body: 'ONE LINE' });
      expect(sent.ok, String(sent.error)).toBe(true);
      id = String(sent.id);
      const held = await line(API, { cmd: 'hold', id });
      expect(held.ok, String(held.error)).toBe(true);
    } catch (e) {
      if (id) await line(API, { cmd: 'cancel', id }); // before the release: a message not held would go
      throw e;
    } finally {
      await releaseEmcon();
    }
    await open(page);
    await page.keyboard.press(screenKey('MSG-OUTBOX'));
    const cell = page.locator(`[data-testid^="outbox-row-"][data-id="${id}"] [data-testid="msg-list-cell"]`, { hasText: CALL });
    await expect(cell).toHaveText(CALL);
    expect(await cell.evaluate((e) => {
      const words = document.createRange();
      words.selectNodeContents(e);
      return words.getClientRects().length;
    })).toBe(1);
  } finally {
    if (id) await line(API, { cmd: 'cancel', id });
  }
});
