// OUTBOX "send again" on the rows of a message to a collective: the question before y names the
// station of the row. On the second station's row, y sends and that station gets the message; on the
// first row the question is answered n.
//
// Needs a core that names our own message's station in its list row: mARScom-apps 3396d99 or later.
// Needs a station controller (the station tree's tests/rt_stand.py, GALE_REAL_MODE=stand); a
// loopback pair has none, and the test is then skipped.
import { expect, test } from '@playwright/test';
import {
  act, API, CONTROLLER, knowPeer, line, needsController, open, PEER, PEER_API, releaseEmcon, screenKey, SERVICE, words, yes, AIR_MS,
} from './core';

/** A station of the book that is not on the air: first in the collective, so first in the heading. */
const ABSENT = 'QQ9XXX9';
const PAIR = 'PAIRTEST';

const atPeer = async (mark: string): Promise<boolean> => {
  const rows = (await line(PEER_API, { cmd: 'list', dir: 'in' })).messages as { id: string }[];
  for (const m of rows) if (JSON.stringify(await line(PEER_API, { cmd: 'get', id: m.id })).includes(mark)) return true;
  return false;
};

const CASES: { name: string; send: (mark: string) => Record<string, string> }[] = [
  {
    name: 'an ACP 127 message with two TO lines',
    send: (mark) => ({ template: 'FREE_FORM', procedure: 'ACP127_PLAINDRESS', routing: ABSENT, to: `${ABSENT}\n${PEER}`, to_station: PAIR, text: mark }),
  },
  {
    name: 'a general admin message to a collective',
    send: (mark) => ({ template: 'GENADMIN_SIMPLE', routing: PAIR, to: PAIR, subj: 'S', remarks: mark }),
  },
];

for (const c of CASES) {
  test(`OUTBOX send again names the station of each row: ${c.name}`, CONTROLLER, async ({ page }) => {
    await needsController();
    await releaseEmcon();
    await knowPeer();
    const entries: Record<string, string>[] = [
      { cmd: 'book_put', name: ABSENT, kind: 'station', call: ABSENT, service: SERVICE },
      { cmd: 'book_put', name: PAIR, kind: 'collective', members: `${ABSENT},${PEER}`, service: SERVICE },
    ];
    for (const req of entries) {
      const put = await line(API, req);
      expect(put.ok, String(put.error)).toBe(true);
    }
    const mark = `OUTBOXPAIR${Date.now()}`;
    // Held: nothing is keyed before "send again".
    const sent = await line(API, { cmd: 'compose_send', hold: 'Y', service: SERVICE, ...c.send(mark) });
    expect(sent.ok, String(sent.error)).toBe(true);
    const [first, second] = sent.ids as string[];
    expect((await line(API, { cmd: 'get', id: first })).messages).toMatchObject([{ to: ABSENT }]);
    expect((await line(API, { cmd: 'get', id: second })).messages).toMatchObject([{ to: PEER }]);

    await open(page);
    await page.keyboard.press(screenKey('MSG-OUTBOX'));
    const question = page.getByTestId('confirm');
    const sendAgain = async (id: string, to: string, other: string) => {
      await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
      await page.keyboard.press(act('msg-outbox', 'sendAgain'));
      await expect(question).toBeFocused({ timeout: AIR_MS });
      await expect(question).toContainText(words('ask-requeue.line-held', { id, to }));
      await expect(question).not.toContainText(other);
    };
    await sendAgain(second, PEER, ABSENT);
    await expect(question).not.toContainText(PAIR);
    await yes(page, words('ask-requeue.title', { id: second }));
    await expect.poll(() => atPeer(mark), { timeout: AIR_MS }).toBe(true);
    await sendAgain(first, ABSENT, PEER);
    await expect(question).not.toContainText(PAIR);
    await page.keyboard.press(act('confirm', 'no'));
    await expect(question).toHaveCount(0);
    // The first copy does not stay in the outbox of the stand.
    const cancelled = await line(API, { cmd: 'cancel', id: first });
    expect(cancelled.ok, String(cancelled.error)).toBe(true);
  });
}
