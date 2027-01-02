/** MSG-OUTBOX on the real core: its counts, the help of a state, and the cancel question answered no and yes. */
import { expect, test } from '@playwright/test';
import { act, API, fkey, knowPeer, line, open, PEER, SERVICE, stateOf, words, yes } from './core';

/** The header's line from the core's status counts (src/screens/msg/Outbox.tsx outboxCounts). */
async function counts(): Promise<string> {
  const s = (await line(API, { cmd: 'status' })) as Record<string, number | undefined>;
  const written = s.written ?? 0;
  const unacked = s.unacked_not_receipted ?? s.unacked ?? 0;
  return words('outbox-counts', {
    waiting: (s.queued ?? 0) + written,
    written: written ? words('outbox-counts.written', { n: written }) : '',
    held: s.held ?? 0,
    failed: s.failed ?? 0,
    unacked: unacked ? words('outbox-counts.unacked', { n: unacked }) : '',
    receipted: s.receipted ? words('outbox-counts.receipted', { n: s.receipted }) : '',
  });
}

test('OUTBOX: counts and state help are the core\'s; a cancel answered no changes nothing, yes cancels', async ({ page }) => {
  await knowPeer();
  const r = await line(API, { cmd: 'compose_send', hold: 'Y', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'T1 HELD', remarks: 'PRACTICE' });
  expect(r.ok, String(r.error)).toBe(true);
  const id = String(r.id);
  try {
    await expect.poll(() => stateOf(API, id)).toBe('held');
    await open(page);
    await page.keyboard.press(fkey('outbox'));
    await expect(page.getByTestId('outbox-counts')).toHaveText(await counts());
    await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
    await expect(page.getByTestId('outbox-state-help')).toContainText(id);
    await expect(page.getByTestId('outbox-state-help')).toContainText(words('out-state-help-held'));
    const question = page.getByTestId('confirm');
    await page.keyboard.press(act('msg-outbox', 'cancel'));
    await expect(page.getByTestId('confirm-title')).toHaveText(words('ask-cancel.title', { id }));
    await page.waitForTimeout(400);
    await page.getByTestId('confirm-no').click();
    await expect(question).toHaveCount(0);
    expect(await stateOf(API, id)).toBe('held');
    await page.keyboard.press(act('msg-outbox', 'cancel'));
    await yes(page, words('ask-cancel.title', { id }));
    await expect.poll(() => stateOf(API, id)).toBe('cancelled');
    await expect(page.getByTestId('outbox-counts')).toHaveText(await counts());
  } finally {
    if ((await stateOf(API, id)) === 'held') await line(API, { cmd: 'cancel', id });
  }
});
