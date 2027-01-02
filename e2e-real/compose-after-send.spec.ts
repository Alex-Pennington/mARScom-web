/** COMPOSE after a send on the real core: the emptied form holds nothing typed, so Back asks nothing. */
import { expect, test } from '@playwright/test';
import { act, actionId, AIR_MS, API, compose, CONTROLLER, ids, knowPeer, line, needsController, PEER, releaseEmcon, words } from './core';

test('one message sent, then Back: no leave question', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  await line(API, { cmd: 'emcon', on: 'Y' }); // queued, nothing keyed
  try {
    await compose(page);
    await page.getByTestId('f-to_station').fill(PEER);
    await page.getByTestId('f-subject').fill('T1 THEN BACK');
    await page.getByTestId('f-text').fill('PRACTICE');
    await page.keyboard.press(act('compose', 'send'));
    await expect.poll(async () => (await added()).length, { timeout: AIR_MS }).toBe(1);
    const [id] = await added();
    await expect(page.getByTestId('help-line')).toContainText(words('confirm.wait-emcon', { ids: id! }), { timeout: AIR_MS });
    await expect(page.getByTestId('f-text')).toHaveValue('');
    await page.getByTestId(actionId('compose', 'back')).click();
    await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
    await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  } finally {
    for (const id of await added()) await line(API, { cmd: 'cancel', id });
    await releaseEmcon();
  }
});
