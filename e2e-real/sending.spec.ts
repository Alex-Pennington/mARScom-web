/**
 * Sending from the page on the controller stand: the page, the real core, the station controller and gale-key.
 * "On the air" is read from the simulated radio's PTT record, not from a reply.
 */
import { expect, test } from '@playwright/test';
import {
  act, actionId, AIR_MS, API, compose, CONTROLLER, ids, knowPeer, needsController, open, outState, PEER, PEER_API, ptt,
  pttRecord, releaseEmcon, screenKey, stateOf, words, wordsLike, yes,
} from './core';

test('a send from Compose: refused with the reason, then the order, n keys nothing, y keys once and it is sent', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const record = pttRecord();
  const before = ptt(record).rises;
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  const copies = async (id: string) => (await ids(PEER_API, 'in')).filter((x) => x === id).length;
  await compose(page);
  await page.getByTestId('f-to_station').fill(PEER);
  await page.getByTestId('f-subject').fill('T1 SEND');
  // core docs/api.md, compose_send: "Refused with the issues while any error stands."
  // Fails without the c.add of "has a character the radio can't send" (core compose.cpp, the field checks).
  await page.getByTestId('f-text').fill('PRACTICE COST €5');
  await page.keyboard.press(act('compose', 'send'));
  await expect(page.getByTestId('help-line')).toContainText(wordsLike('compose-say-not-sent'));
  await expect(page.getByTestId('help-line')).toContainText("a character the radio can't send");
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(await added()).toEqual([]);

  // core docs/api.md, key_prepare and key_confirm: a written message is handed down on "the operator's y".
  // Fails without the key_prepare of the written message (src/confirm/controller.ts, "Step 2").
  await page.getByTestId('f-text').fill('PRACTICE COST 5');
  await page.keyboard.press(act('compose', 'send'));
  const question = page.getByTestId('confirm');
  await expect(question).toBeFocused({ timeout: AIR_MS });
  const [id] = await added();
  expect(await stateOf(API, id!)).toBe('written');
  expect(ptt(record).rises).toBe(before);
  await page.keyboard.press(act('confirm', 'no'));
  await expect(question).toHaveCount(0);
  await page.waitForTimeout(15_000); // the counter-proof of the n: the y below keys, so the chain could have
  expect(ptt(record).rises).toBe(before);
  expect(await stateOf(API, id!)).toBe('written');
  expect(await copies(id!)).toBe(0);

  // Fails without the key_confirm after the y (src/confirm/controller.ts).
  await open(page);
  await page.keyboard.press(screenKey('MSG-OUTBOX'));
  const row = page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`);
  await row.click();
  await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
  await yes(page, words('ask-keywritten.title', { id: id! }));
  await expect(row).toContainText(outState('SENT'), { timeout: AIR_MS });
  await expect.poll(() => copies(id!), { timeout: AIR_MS }).toBe(1);
  expect(ptt(record)).toEqual({ rises: before + 1, high: false });
});
