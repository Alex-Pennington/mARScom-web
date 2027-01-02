// The screen resets when compose_send stores a message. This happens before
// preparation or confirmation. Only the existing software stand confirms it.
import { expect, test } from '@playwright/test';
import { act, actionId, AIR_MS, CONTROLLER, fkey, knowPeer, line, needsController, open, PEER, PEER_API, routeWords, STAND, yes } from './core';
import { observe, read } from './replies';

test('COMPOSE starts clean after a successful write and Back asks no new question', CONTROLLER, async ({ page }) => {
  test.skip(!STAND && process.env.GALE_REAL_MODE !== 'controller-write', 'isolated write fixture or software stand only');
  await needsController();
  await knowPeer();
  const check = observe(page);
  await open(page);
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  const field = page.getByTestId('f-more-class');
  const template = await page.getByTestId('f-template').inputValue();
  const form = await read('compose_form', { template });
  const initial = (form.fields as { key: string; default?: string }[]).find(f => f.key === 'class')!.default;
  expect(initial).toBeTruthy();
  await expect(field).toHaveValue(initial!);
  await page.getByTestId('f-to_station').fill(PEER);
  await page.getByTestId('f-subject').fill('LOCAL CHECK');
  await page.getByTestId('f-text').fill('CHECK THE NEXT FORM');
  const answer = check();
  await page.keyboard.press(act('compose', 'send'));
  const { id } = await answer('compose_send', { template });
  expect(id).toBeTruthy();
  if (STAND) {
    await yes(page, routeWords());
    await expect.poll(async () => {
      const inbox = await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '200' });
      return (inbox.messages as { id: string }[]).map(m => m.id);
    }, { timeout: AIR_MS }).toContain(id);
  }
  const sent = await read('list', { dir: 'out', limit: '200' });
  expect(sent.messages).toContainEqual(expect.objectContaining({ id }));
  await expect(page.getByTestId('f-text')).toHaveValue('');
  await expect(page.getByTestId('f-to_station')).toHaveValue('');
  await expect(page.getByTestId('f-subject')).toHaveValue('');
  await expect.soft(field).toHaveValue(initial!);
  await page.getByTestId(actionId('compose', 'back')).click();
  await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});
