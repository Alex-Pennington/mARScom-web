// Only the Phase 8 disposable controller stand provides these synthetic identities.
import { test, expect } from '@playwright/test';
import { goTo, lineApi, PlaywrightUI, railEntry, yes } from './station';
import { questionNames, QUESTION_LINES_EXPR, waitOut, wentOut, type AskedLine } from './roundtrip';
import { releaseEmcon } from './emcon';

test.skip(process.env.GALE_PHASE8 !== 'local-fixture', 'requires an isolated simulated radio pair');
const service = 'afmars';
const timeout = 60000;
type End = { name: string; addr: string; ui: PlaywrightUI; api: ReturnType<typeof lineApi> };

async function approve(sender: End, receiver: End, expected?: string) {
  const { ui } = sender;
  const dialog = ui.page.getByTestId('confirm');
  await expect(dialog).toBeFocused({ timeout: 30000 });
  const lines = await ui.evaluate<AskedLine[]>(QUESTION_LINES_EXPR);
  const label = lines.find(l => l.tag === 'confirm.keys-line')?.text ?? '';
  const id = label.match(/QQ9[AB]{3}[12]-[0-9]+/)?.[0];
  if (!id || !id.startsWith(sender.name+'-')) throw new Error(label);
  if (expected) expect(id).toBe(expected);
  await questionNames(sender, id, lines);
  await yes(ui, label);
  await waitOut(sender, id, wentOut, 'controller sent '+id, timeout);
  await expect.poll(async () => {
    const r = await receiver.api.call('get', { id });
    return r.messages;
  }, { timeout }).toMatchObject([{ id, direction: 'in', service }]);
  return id;
}

async function release(sender: End, receiver: End, text: string) {
  const { api, ui } = sender;
  const page = ui.page;
  expect((await api.call('emcon', { on: 'Y' })).ok).toBe(true);
  const r = await api.call('compose_send', { template: 'FREE_FORM', service, routing: receiver.addr, to: receiver.addr, text });
  expect(r.ok, String(r.error)).toBe(true);
  const id = String(r.id);
  expect((await api.call('hold', { id })).ok).toBe(true);
  await releaseEmcon((f) => api.call('emcon', f));
  await goTo(ui, 'MSG-OUTBOX');
  const row = page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`);
  await expect(row).toHaveAttribute('data-state', 'held');
  await row.click();
  await page.getByTestId('action-r').click();
  return approve(sender, receiver, id);
}

test('protected traffic on simulated radios', async ({ browser }) => {
  test.setTimeout(360000);
  async function end(name: string, port: number) {
    const ui = await PlaywrightUI.open(browser, 'http://127.0.0.1:'+port);
    await expect(ui.page.getByTestId('station')).toHaveText(name);
    return { name, addr:name, ui, api:lineApi(name, port+9) };
  }
  const a = await end('QQ9AAA1',4101);
  const b = await end('QQ9BBB2',4102);
  for (const [local, peer] of [[a,b],[b,a]]) {
    expect((await local.api.call('book_put', { name:peer.name, kind:'station', call:peer.addr, service })).ok).toBe(true);
    const card = await peer.api.call('station_card');
    expect((await local.api.call('card_import', { text:String(card.card) })).ok).toBe(true);
  }
  const tag = 'TEST0801';
  const tape = await test.step('Release held tape part', () =>
    release(a,b,`PART 1 OF 2 PNA TAPE ${tag}\nPRACTICE PART LINE 1\nEND PART 1 OF 2`));
  await test.step('Request the part and resend by request ID', async () => {
    const request = await release(b,a,`PNA PARTS REQUEST TAPE ${tag}\nMISSING 1\nEND REQUEST`);
    const page = a.ui.page;
    await (await railEntry(page,'RESENDS')).click();
    await page.locator(`[data-testid^="resends-row-"][data-id="${request}"]`).click();
    await page.getByTestId('action-s').click();
    await approve(a,b);
    const q = await a.api.call('parts_queue');
    expect(q.rows).toContainEqual(expect.objectContaining({ request, state:'SENT' }));
  });
  await test.step('Send again from inbox', async () => {
    const page = b.ui.page;
    await goTo(b.ui,'MSG-INBOX');
    await page.getByTestId('inbox').locator(`[data-id="${tape}"]`).dblclick();
    // The action strip mounts before the selected message can seed retransmit.
    await expect(page.getByTestId('view-from')).toContainText(a.addr);
    await expect(page.getByTestId('view-title')).toContainText(tape);
    await page.getByTestId('action-a').click();
    await expect(page.getByTestId('f-tx-to')).toHaveValue(a.addr);
    await page.keyboard.press('Control+Enter');
    await approve(b,a);
  });
  await test.step('Submit CARD_SEND', async () => {
    const page = a.ui.page;
    await (await railEntry(page,'FORMS')).click();
    await page.getByTestId('forms-list').getByText('CARD_SEND', { exact:true }).dblclick();
    await page.getByTestId('ff-to').fill(b.addr);
    await page.getByTestId('ff-to').blur();
    await expect(page.getByTestId('form-gate')).toHaveAttribute('data-gate','traffic');
    await page.keyboard.press('Control+Enter');
    await approve(a,b);
  });
});
