/**
 * F11 from Compose on the controller stand: a send from the page under the EMCON that the key made is refused and
 * keys nothing. The release's two steps with n and changed facts are in real.spec.ts ("EMCON off on the real core").
 */
import { expect, test } from '@playwright/test';
import {
  act, AIR_MS, API, compose, CONTROLLER, fkey, ids, knowPeer, line, needsController, PEER, ptt, pttRecord,
  releaseEmcon, stateOf, words, yes,
} from './core';

test('F11 in Compose: EMCON at once and shown, the page\'s send is refused, released by F11 and y', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const record = pttRecord();
  const before = ptt(record).rises;
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  await compose(page);
  await page.getByTestId('f-to_station').fill(PEER);
  await page.getByTestId('f-subject').fill('T1 F11');
  await page.getByTestId('f-text').fill('PRACTICE');
  const question = page.getByTestId('confirm');
  try {
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'));
    await expect(question).toHaveCount(0);
    await expect(page.getByTestId('f-text')).toHaveValue('PRACTICE');
    // core docs/api.md, emcon: "Nothing is sent, acks included, until the operator releases it."
    // Fails without the core's EMCON stop of the write: the question would come.
    await page.keyboard.press(act('compose', 'send'));
    await expect.poll(async () => (await added()).length).toBe(1);
    const [id] = await added();
    await expect(page.getByTestId('help-line')).toContainText(words('confirm.wait-emcon', { ids: id! }), { timeout: AIR_MS });
    await expect(question).toHaveCount(0);
    expect(await stateOf(API, id!)).toBe('queued');
    expect(ptt(record).rises).toBe(before);

    // "A release has two steps." Fails without the emcon request with confirm Y after the y.
    await page.keyboard.press(fkey('emcon'));
    await expect(question).toContainText(words('act.emcon.off.ask'));
    expect((await line(API, { cmd: 'status' })).emcon).toBe(true);
    await yes(page, words('act.emcon.off.ask'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));
    await expect.poll(() => stateOf(API, id!), { timeout: AIR_MS }).toBe('written');
    expect(ptt(record).rises).toBe(before); // the release alone keys nothing
  } finally {
    await releaseEmcon();
    for (const id of await added()) await line(API, { cmd: 'cancel', id });
  }
});
