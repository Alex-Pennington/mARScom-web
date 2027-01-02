// web#69 point 3: the start screen showed "sent unsigned" for a message that only waited. The line is the
// core's note on the message, the newest line of its log; it says "not signed".
import { expect, test } from '@playwright/test';
import { API, line, literal, open, pattern } from './core';

/** A service with an identity of its own: its address is not the station's keypair, so its message is not signed. */
const SERVICE = 'amateur';
const OWN = 'TESTZ';
/** The station it goes to, in no book. */
const TO = 'TESTY';

test('the start screen says that a message that waits is not signed, not that it was sent', async ({ page }) => {
  const before = await line(API, { cmd: 'identity_get', service: SERVICE });
  expect(before.ok, String(before.error)).toBe(true);
  const set = await line(API, { cmd: 'identity_set', service: SERVICE, addresses: `${OWN}@` });
  expect(set.ok, String(set.error)).toBe(true);
  let id = '';
  try {
    await open(page);
    // Held: it waits, and nothing is keyed.
    const sent = await line(API, { cmd: 'compose_send', hold: 'Y', service: SERVICE, template: 'FREE_FORM', procedure: 'ACP127_PLAINDRESS',
      routing: TO, to: TO, to_station: TO, text: 'WAITING MESSAGE' });
    expect(sent.ok, String(sent.error)).toBe(true);
    id = String(sent.id);
    expect(sent.signed).toBe(false);
    const why = String(sent.unsigned_why);
    expect(why).toMatch(/: not signed$/);
    expect(why).not.toMatch(/\bsent\b/i);
    await expect(page.getByTestId('main-log')).toHaveText(pattern('main-log', {
      line: pattern('main-log-line', { time: /\S+/, id: `${id} `, text: new RegExp(`${literal(why)}$`) }),
    }));
  } finally {
    if (id) await line(API, { cmd: 'cancel', id });
    await line(API, { cmd: 'identity_set', service: SERVICE, addresses: (before.addresses as string[]).join(' ') });
  }
});
