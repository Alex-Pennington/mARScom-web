/**
 * A reply whose To the operator changes, on the controller stand: where the core sends it, read from the core's own
 * record. core docs/api.md, "list, get": "For our own message (`direction` `out`), `to` is the station to which this
 * row goes." The heading keeps the address as it is written, so the body is read for it.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, delivered, fkey, ids, knowPeer, letters, line, ME, needsController, open, PEER,
  PEER_API, releaseEmcon, SERVICE, stateOf, words, yes,
} from './core';

/** A second station for the book. It is not on this stand: nothing is ever keyed to it. */
const OTHER = 'QQ9CCC3';

type Row = { to: string; state: string; body: string };
const rowOf = async (id: string) => ((await line(API, { cmd: 'get', id })).messages as Row[])[0]!;

/** The book, one message from the peer that reply_draft answers in the general admin form, and what was sent before. */
async function start() {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const put = await line(API, { cmd: 'book_put', name: OTHER, kind: 'station', call: OTHER, service: SERVICE });
  expect(put.ok, String(put.error)).toBe(true);
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  let got = '';
  const end = async () => {
    for (const id of await added()) if ((await stateOf(API, id)) !== 'sent') await line(API, { cmd: 'cancel', id });
    if (got) await line(API, { cmd: 'mark', id: got, state: 'discarded' });
    await line(API, { cmd: 'book_remove', name: OTHER });
    await releaseEmcon();
  };
  const receive = async () => {
    got = await delivered(PEER_API, API, { routing: ME, to: ME, subj: `T1 ASK ${letters()}`, remarks: 'PRACTICE' });
    // What the reply starts from: the form that has the hidden to_station. A read; nothing is stored.
    expect(await line(API, { cmd: 'reply_draft', id: got })).toMatchObject({
      ok: true, template: 'GENADMIN', to: PEER, to_station: PEER, values: { to_station: PEER },
    });
    return got;
  };
  return { added, end, receive };
}

/** MSG-INBOX, the message, Reply: the form as reply_draft fills it. */
async function reply(page: Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('inbox'));
  await page.getByTestId('inbox').locator(`[data-id="${id}"]`).click();
  await page.keyboard.press(act('msg-inbox', 'reply'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  await expect(page.getByTestId('f-to_station')).toHaveValue(PEER);
}

/**
 * Send, up to the question: the core has written the message and nothing is keyed. Reads where the core sends it,
 * then the question, then answers n. Both are printed word for word.
 */
async function askThenNo(page: Page, added: () => Promise<string[]>, what: string): Promise<{ row: Row; text: string }> {
  const before = await added();
  const fresh = async () => (await added()).filter((id) => !before.includes(id));
  await page.keyboard.press(act('compose', 'send'));
  await expect.poll(async () => (await fresh()).length, { timeout: AIR_MS }).toBe(1);
  const [id] = await fresh();
  await expect.poll(() => stateOf(API, id!), { timeout: AIR_MS }).toBe('written');
  const row = await rowOf(id!);
  console.log(`${what}: the core's record of ${id}: to=${row.to}\n${row.body}`);
  const question = page.getByTestId('confirm');
  await expect(question).toBeFocused({ timeout: AIR_MS });
  const text = await question.innerText();
  console.log(`${what}: the question before y:\n${text}`);
  test.info().annotations.push({ type: what, description: `to=${row.to}\n${text}` });
  await page.keyboard.press(act('confirm', 'no'));
  await expect(question).toHaveCount(0);
  expect(await stateOf(API, id!)).toBe('written'); // n: not keyed
  return { row, text };
}

test('a reply with To changed goes to the station in To; unchanged, to the sender', CONTROLLER, async ({ page }) => {
  const { added, end, receive } = await start();
  try {
    const got = await receive();

    // Control: To as the reply fills it.
    await reply(page, got);
    await page.getByTestId('f-text').fill('PRACTICE REPLY');
    const same = await askThenNo(page, added, 'reply, To unchanged');
    expect(same.row.to).toBe(PEER);
    expect(same.text).toContain(words('compose-ask-to', { to: PEER }));

    await reply(page, got);
    await page.getByTestId('f-to_station').fill(OTHER);
    await page.getByTestId('f-text').fill('PRACTICE REPLY TO ANOTHER');
    const changed = await askThenNo(page, added, 'reply, To changed');
    expect(changed.row.body).toContain(`TO ${OTHER}`); // the heading names the station in To
    expect(changed.row.to, 'the core sends to the station in To').toBe(OTHER);
    expect(changed.text).toContain(words('compose-ask-to', { to: OTHER }));
  } finally {
    await end();
  }
});

test('after a reply is sent, a new message from the same screen goes to the station in To', CONTROLLER, async ({ page }) => {
  const { added, end, receive } = await start();
  try {
    const got = await receive();

    // Control, and the first send: the reply as it is filled goes to the sender.
    await reply(page, got);
    await page.getByTestId('f-text').fill('PRACTICE REPLY');
    await page.keyboard.press(act('compose', 'send'));
    await yes(page);
    const [first] = await added();
    await expect.poll(() => stateOf(API, first!), { timeout: AIR_MS }).toBe('sent');
    expect((await rowOf(first!)).to).toBe(PEER);

    // The screen stays open with the fields emptied: a new message, by plain steps.
    await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
    await expect(page.getByTestId('f-to_station')).toHaveValue('');
    await page.getByTestId('f-to_station').fill(OTHER);
    await page.getByTestId('f-subject').fill('T1 NEW AFTER REPLY');
    await page.getByTestId('f-text').fill('PRACTICE NEW MESSAGE');
    const next = await askThenNo(page, added, 'new message after a reply');
    expect(next.row.body).toContain(`TO ${OTHER}`);
    expect(next.row.to, 'the core sends to the station in To').toBe(OTHER);
    expect(next.text).toContain(words('compose-ask-to', { to: OTHER }));
  } finally {
    await end();
  }
});
