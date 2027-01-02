/** MSG-VIEW on the real core: a message's heading and marks are the core's own fields. */
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, delivered, fkey, ids, letters, line, ME, needsController, open, PEER, PEER_API, prec,
  releaseEmcon, tape, words,
} from './core';

type Got = { messages: Record<string, any>[]; inbox: Record<string, any>[] };
const get = async (id: string) => (await line(API, { cmd: 'get', id })) as unknown as Got;

async function view(page: Page, list: 'inbox' | 'outbox', id: string): Promise<void> {
  await page.keyboard.press(fkey(list));
  const row = page.locator(`[data-testid^="${list}-row-"][data-id="${id}"]`);
  // The double click is not tested here. In OUTBOX it opens nothing on a message not yet selected: the first click
  // draws the help line above the list, the rows move down, and the second click misses the row.
  await row.click();
  await expect(row).toHaveAttribute('data-selected', 'true');
  await page.keyboard.press(act(`msg-${list}`, 'read'));
  await expect(page.getByTestId('view-title')).toContainText(id);
}

test('VIEW: a received message\'s heading, and the send-again panel filled from the core', async ({ page }) => {
  await releaseEmcon();
  const id = await delivered(PEER_API, API, { prec: 'P', routing: ME, to: ME, subj: 'T1 HEAD', remarks: 'PRACTICE' });
  const held = await ids(API, 'out');
  const key = letters();
  expect(await line(API, { cmd: 'key_import', text: tape(key) })).toMatchObject({ ok: true });
  try {
    await open(page);
    await view(page, 'inbox', id);
    const got = await get(id);
    const row = got.inbox[0]!;
    await expect(page.getByTestId('view-from')).toHaveText(String(got.messages[0]!.from));
    await expect(page.getByTestId('view-to')).toHaveText(String(got.messages[0]!.to));
    await expect(page.getByTestId('view-head-prec')).toHaveText(prec('P'));
    expect(row.dtg, 'the core gives the row its DTG').toBeTruthy();
    await expect(page.getByTestId('view-head-dtg')).toHaveText(String(row.dtg));
    await expect(page.getByTestId('view-heading')).toContainText(String(row.dtg));
    await expect(page.getByTestId('view-head-record')).toHaveText(String(row.record));
    await expect(page.getByTestId('view-head')).toContainText(String(row.record));
    // A message received has no "did it arrive".
    await expect(page.getByTestId('view-arrived')).toHaveCount(0);
    await page.keyboard.press(act('msg-view', 'sendAgain'));
    await expect(page.getByTestId('panel-transmit')).toBeVisible();
    await expect(page.getByTestId('f-tx-de')).toHaveValue(String((await line(API, { cmd: 'status' })).station));
    // The keys offered are the nets of the keys the core holds.
    await page.getByTestId('f-tx-key').selectOption('T1 TEST');
    await expect(page.getByTestId('f-tx-key')).toHaveValue('T1 TEST');
    await page.getByTestId('f-tx-key').blur();
    await page.keyboard.press(act('msg-view', 'close3'));
    await expect(page.getByTestId('panel-transmit')).toHaveCount(0);
    expect(await ids(API, 'out')).toEqual(held);
  } finally {
    await line(API, { cmd: 'key_zeroize', which: key });
  }
});

test('VIEW: a receipted message shows its three marks, and the receipt names the message', async ({ page }) => {
  await releaseEmcon();
  const id = await delivered(API, PEER_API, { routing: PEER, to: PEER, subj: 'T1 RECEIPT', remarks: 'PRACTICE' });
  const r = await line(PEER_API, { cmd: 'qsl', id, send: 'Y' });
  expect(r).toMatchObject({ ok: true, sent: true });
  await expect.poll(async () => (await get(id)).messages[0]!.receipted, { timeout: AIR_MS }).toBe(true);
  await open(page);
  await view(page, 'outbox', id);
  const m = (await get(id)).messages[0]!;
  // core docs/api.md, list and get: delivery_state is next_hop_receipted when the QSL came back.
  expect(m.delivery_state).toBe('next_hop_receipted');
  const ack = m.state === 'acked' ? words('arrived-yes') : m.state === 'unacked' ? words('arrived-no') : words('msg.dash');
  await expect(page.getByTestId('view-arrived')).toBeVisible();
  await expect(page.getByTestId('view-mark-ack')).toHaveText(ack);
  await expect(page.getByTestId('view-mark-delivery')).toHaveText(words('delivery-next_hop_receipted'));
  await expect(page.getByTestId('view-arrived')).toContainText(words('delivery-next_hop_receipted'));
  await expect(page.getByTestId('view-mark-receipt')).toContainText(String(m.receipt.by));
  await page.keyboard.press(act('msg-view', 'back'));
  await view(page, 'inbox', String(m.receipt.receipt_id));
  await expect(page.getByTestId('view-receipt-for')).toContainText(id);
});

test('VIEW: a message off the air shows the state of its content check', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  const id = await delivered(PEER_API, API, { routing: ME, to: ME, subj: 'T1 CHECK', remarks: 'PRACTICE' });
  // core docs/api.md, "The content check of a live burst": only a 110A burst carries `check`.
  const state = async () => String((await get(id)).inbox[0]?.check?.state);
  await expect.poll(state, { timeout: 150_000 }).not.toMatch(/^(waiting|undefined)$/);
  await open(page);
  await view(page, 'inbox', id);
  await expect(page.getByTestId('view-check')).toHaveAttribute('data-check', await state());
});
