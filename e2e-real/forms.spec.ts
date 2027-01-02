/** FORM-EDIT on the real core: the service a form's send goes in, and a long bundle that goes in parts. */
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, fkey, ids, knowPeer, line, needsController, open, PEER, releaseEmcon, screenKey, SERVICE,
  words, wordsLike,
} from './core';

type Row = { service: string; display_name?: string; worked: boolean; transmit: boolean };
const services = async () => (await line(API, { cmd: 'services_list' })).services as Row[];
const named = (s: Row): string => s.display_name || s.service;

async function form(page: Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  await page.getByTestId('forms-list').getByText(id, { exact: true }).dblclick();
  await expect(page.getByTestId('screen-id')).toHaveText('FORM-EDIT');
}

test('a form that names no station: nothing is queued until the operator picks its service', async ({ page }) => {
  const held = await ids(API, 'out');
  const can = (await services()).filter((s) => s.worked && s.transmit);
  expect(can.length, 'the core works two services it can send in').toBeGreaterThan(1);
  const other = can.find((s) => s.service !== SERVICE)!;
  await form(page, 'PARTS_QUEUE');
  await expect(page.getByTestId('form-service')).toContainText(wordsLike('form-edit.service-none'));
  await page.keyboard.press(act('form-edit', 'queue'));
  await expect(page.getByTestId('help-line')).toContainText(wordsLike('form-edit.none'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  await page.getByTestId('ff-service').selectOption(other.service);
  await expect(page.getByTestId('form-service')).toContainText(named(other));
  expect(await ids(API, 'out')).toEqual(held);
});

test('a long bundle goes in parts from one send, and the form shows the core\'s result', CONTROLLER, async ({ page }) => {
  test.setTimeout(8 * 60_000);
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const mine = (await services()).find((s) => s.service === SERVICE)!;
  // Book entries with made-up Q calls, which are never issued: over one part's 6000 bytes.
  const names = Array.from({ length: 100 }, (_, i) => `QQ9T${String(i).padStart(2, '0')}`);
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  try {
    for (const name of names) {
      expect(await line(API, { cmd: 'book_put', name, kind: 'station', call: name, service: SERVICE, note: 'PRACTICE '.repeat(8).trim() })).toMatchObject({ ok: true });
    }
    // Under EMCON the core queues the parts and nothing is keyed.
    await line(API, { cmd: 'emcon', on: 'Y' });
    await form(page, 'BUNDLE_SEND');
    await page.getByTestId('ff-to').selectOption(PEER);
    await page.getByTestId('ff-label').fill('T1 PARTS');
    await expect(page.getByTestId('form-service')).toContainText(named(mine));
    await page.keyboard.press(act('form-edit', 'queue'));
    await expect(page.getByTestId('help-line')).toContainText(wordsLike('confirm.wait-emcon'), { timeout: AIR_MS });
    const parts = await added();
    expect(parts.length).toBeGreaterThan(1);
    const heads: string[] = [];
    for (const id of parts) {
      const got = ((await line(API, { cmd: 'get', id })).messages as { body: string; state: string }[])[0]!;
      expect(got.state).toBe('queued');
      // core docs/crypto.md, Parts: "PART 2 OF 5 PNA TAPE ..." heads each part; a bundle's says BUNDLE.
      heads.push(/(?<!END )PART \d+ OF \d+ PNA BUNDLE/.exec(got.body)?.[0] ?? 'no part header');
      await expect(page.getByTestId('help-line')).toContainText(id);
    }
    expect(heads.sort()).toEqual(parts.map((_, i) => `PART ${i + 1} OF ${parts.length} PNA BUNDLE`).sort());
    await expect(page.getByTestId('form-result')).toContainText(words('form-edit.result-line', { k: 'parts', v: String(parts.length) }));
  } finally {
    for (const id of await added()) await line(API, { cmd: 'cancel', id });
    for (const name of names) await line(API, { cmd: 'book_remove', name });
    await releaseEmcon();
  }
});
