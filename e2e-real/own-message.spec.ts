// RETRANSMIT proposes this station's address in the message's service as From, and our own message is not said to
// be "as received" (web#79).
import { expect, test } from '@playwright/test';
import { API, act, line, open, screenKey, words } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'writes a service identity on the disposable pair');

/** A service with an identity of its own, and an address for it. */
const SERVICE = 'amateur';
const OWN = 'TESTZ';
/** The station it goes to, in no book: the other station of the pair is booked in another service, and the core refuses that crossing. */
const TO = 'TESTY';

test("RETRANSMIT of our message proposes our address in its service as From", async ({ page }) => {
  const before = await line(API, { cmd: 'identity_get', service: SERVICE });
  expect(before.ok, String(before.error)).toBe(true);
  const set = await line(API, { cmd: 'identity_set', service: SERVICE, addresses: `${OWN}@` });
  expect(set.ok, String(set.error)).toBe(true);
  let id = '';
  try {
    const sent = await line(API, { cmd: 'compose_send', hold: 'Y', service: SERVICE, template: 'FREE_FORM', procedure: 'ACP127_PLAINDRESS',
      routing: TO, to: TO, to_station: TO, text: 'OWN MESSAGE' });
    expect(sent.ok, String(sent.error)).toBe(true);
    id = (sent.ids as string[] | undefined)?.[0] ?? String(sent.id);
    await open(page);
    await page.keyboard.press(screenKey('MSG-OUTBOX'));
    await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('view-head')).toBeVisible();
    await page.keyboard.press(act('msg-view', 'sendAgain'));
    await expect(page.getByTestId('f-tx-de')).toHaveValue(OWN);
    await expect(page.getByTestId('tx-sends')).toHaveText(words('view-sends.own'));
    await expect(page.getByTestId('tab-TEXT')).toHaveText(words('tab-TEXT.own'));
  } finally {
    if (id) await line(API, { cmd: 'cancel', id });
    await line(API, { cmd: 'identity_set', service: SERVICE, addresses: (before.addresses as string[]).join(' ') });
  }
});
