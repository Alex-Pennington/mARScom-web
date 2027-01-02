// OUTBOX at 1280 pixels (web#79): the longest station call stays on one line.
import { expect, test } from '@playwright/test';
import { API, SERVICE, line, open, screenKey } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'a held message on the disposable pair');

/** 16 characters, the most a station call may have (src/core/addresses.ts STATION_MAX), with hyphens to break at. */
const CALL = 'TESTA-TESTB-1234';

test('OUTBOX shows the longest call on one line', async ({ page }) => {
  expect(page.viewportSize()?.width).toBe(1280);
  const sent = await line(API, { cmd: 'compose_send', hold: 'Y', service: SERVICE, template: 'FREE_FORM', procedure: 'ACP127_PLAINDRESS',
    routing: 'AAM492', to: CALL, to_station: CALL, text: 'ONE LINE' });
  expect(sent.ok, String(sent.error)).toBe(true);
  const id = (sent.ids as string[] | undefined)?.[0] ?? String(sent.id);
  try {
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
    await line(API, { cmd: 'cancel', id });
  }
});
