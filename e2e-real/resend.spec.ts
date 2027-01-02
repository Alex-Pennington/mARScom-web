/**
 * A message that was cut on the air, on the controller stand: it is failed, nothing sends it again by itself, the
 * operator's send again and y key it once, and that is the only copy. The cut is made by F11 during the key (that
 * F11 cuts is proved in mARScom-station, tests/test_setup_never_keys.py).
 */
import { expect, test } from '@playwright/test';
import {
  actionId, AIR_MS, API, CONTROLLER, fkey, ids, knowPeer, line, needsController, open, outState, PEER, PEER_API, ptt,
  pttRecord, releaseEmcon, screenKey, send, SERVICE, stateOf, words, yes,
} from './core';

test('a cut message: failed, not sent by itself, sent once on the operator\'s send again', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const record = pttRecord();
  const before = ptt(record).rises;
  // Long, so that the key lasts long enough to be cut.
  const remarks = Array.from({ length: 25 }, (_, i) => `PRACTICE LINE ${i + 1} OF A LONG MESSAGE THAT IS CUT ON THE AIR`).join('\n');
  const r = await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'T1 CUT', remarks });
  expect(r.ok, String(r.error)).toBe(true);
  const id = String(r.id);
  await expect.poll(() => stateOf(API, id), { timeout: AIR_MS }).toBe('written');
  const copies = async () => (await ids(PEER_API, 'in')).filter((x) => x === id).length;

  await open(page);
  await page.keyboard.press(screenKey('MSG-OUTBOX'));
  const row = page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`);
  const again = page.getByTestId(actionId('msg-outbox', 'sendAgain'));
  try {
    await row.click();
    await again.click();
    await yes(page, words('ask-keywritten.title', { id }));
    await expect.poll(() => ptt(record).high, { timeout: AIR_MS, intervals: [100] }).toBe(true);
    await page.keyboard.press(fkey('emcon'));
    // core docs/api.md, keying: "The message is `failed` in each case: nothing sends it again by itself, and
    // `requeue` sends the whole message again."
    await expect.poll(() => stateOf(API, id), { timeout: AIR_MS }).toBe('failed');
    const got = (await line(API, { cmd: 'get', id })).messages as Record<string, unknown>[];
    expect(JSON.stringify(got[0])).toContain('stopped on the air');
    expect(ptt(record)).toEqual({ rises: before + 1, high: false });
    await expect(row).toContainText(outState('FAILED'), { timeout: 30_000 });

    // Nothing by itself after the release. The counter-proof: the send again below keys.
    await releaseEmcon();
    await page.waitForTimeout(60_000);
    expect(ptt(record).rises).toBe(before + 1);
    expect(await stateOf(API, id)).toBe('failed');
    expect(await copies()).toBe(0);

    // Fails without the requeue of the operator's y (the screen's send again; core, "requeue").
    await row.click();
    await again.click();
    await yes(page, words('ask-requeue.title', { id }));
    await expect(row).toContainText(outState('SENT'), { timeout: AIR_MS });
    await expect.poll(copies, { timeout: AIR_MS }).toBe(1);
    expect(ptt(record).rises).toBe(before + 2);

    // Once: after a wait and a next message, which keys once, no further key of the first is counted.
    // Fails if the core keys a sent message again.
    await page.waitForTimeout(20_000);
    await send(API, { service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'T1 AFTER CUT', remarks: 'PRACTICE' });
    expect(ptt(record).rises).toBe(before + 3);
    expect(await copies()).toBe(1);
  } finally {
    await releaseEmcon();
    if ((await stateOf(API, id)) !== 'sent') await line(API, { cmd: 'cancel', id });
  }
});
