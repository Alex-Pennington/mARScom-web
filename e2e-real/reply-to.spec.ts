/**
 * A reply whose To the operator changes, on the controller stand: where the core sends it, read from the core's own
 * record. core docs/api.md, "list, get": "For our own message (`direction` `out`), `to` is the station to which this
 * row goes." The question before the y names that station and no other. The heading keeps the address as it is
 * written, so the body is read for it.
 */
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, delivered, fkey, ids, knowPeer, letters, line, ME, needsController, open, PEER,
  PEER_API, releaseEmcon, SERVICE, stateOf, words, yes,
} from './core';
import { observe } from './replies';

/** A second station for the book. It is not on this stand: nothing is ever keyed to it. */
const OTHER = 'QQ9CCC3';

type Row = { to: string; state: string; body: string };
const rowOf = async (id: string) => ((await line(API, { cmd: 'get', id })).messages as Row[])[0]!;

/** The book, the messages from the peer that the test replies to, and what was sent before. */
async function start() {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const put = await line(API, { cmd: 'book_put', name: OTHER, kind: 'station', call: OTHER, service: SERVICE });
  expect(put.ok, String(put.error)).toBe(true);
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  const got: string[] = [];
  const end = async () => {
    for (const id of await added()) if ((await stateOf(API, id)) !== 'sent') await line(API, { cmd: 'cancel', id });
    for (const id of got) await line(API, { cmd: 'mark', id, state: 'discarded' });
    await line(API, { cmd: 'book_remove', name: OTHER });
    await releaseEmcon();
  };
  /** A general admin message: the form that has the hidden to_station. */
  const receive = async () => {
    const id = await delivered(PEER_API, API, { routing: ME, to: ME, subj: `T1 ASK ${letters()}`, remarks: 'PRACTICE' });
    got.push(id);
    // A read; nothing is stored.
    expect(await line(API, { cmd: 'reply_draft', id })).toMatchObject({
      ok: true, template: 'GENADMIN', to: PEER, to_station: PEER, values: { to_station: PEER },
    });
    return id;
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

/** The open question's title and To line name `station`, and no other. `replyTo` left off: a new message. */
async function questionNames(page: Page, station: string, subject: string, replyTo?: string): Promise<void> {
  const tag = `send-title${replyTo ? '.reply' : ''}${subject ? '' : replyTo ? '-no-subject' : '.no-subject'}`;
  await expect(page.getByTestId('confirm-title')).toHaveText(words(tag, { subject, to: station, replyTo: replyTo ?? '' }));
  const lines = await page.getByTestId('confirm-line').allTextContents();
  // The To line goes on after three spaces with the urgency: nothing else stands between.
  expect(lines.filter((l) => l.startsWith(`${words('compose-ask-to', { to: station })}   `)), lines.join('\n')).toHaveLength(1);
}

/**
 * Send, up to the question: the core has written the message and nothing is keyed. Reads where the core sends it,
 * holds the question against that, then answers n.
 */
async function askThenNo(page: Page, added: () => Promise<string[]>, replyTo?: string, named = (to: string) => to): Promise<Row> {
  const before = await added();
  const fresh = async () => (await added()).filter((id) => !before.includes(id));
  const subject = (await page.getByTestId('f-subject').inputValue()).trim();
  // As a person does: the page refuses a send while the form for the service loads, and says so.
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready', { timeout: AIR_MS });
  await page.keyboard.press(act('compose', 'send'));
  await expect.poll(async () => (await fresh()).length, { timeout: AIR_MS }).toBe(1);
  const [id] = await fresh();
  await expect.poll(() => stateOf(API, id!), { timeout: AIR_MS }).toBe('written');
  const row = await rowOf(id!);
  const question = page.getByTestId('confirm');
  await expect(question).toBeFocused({ timeout: AIR_MS });
  await questionNames(page, named(row.to), subject, replyTo);
  await page.keyboard.press(act('confirm', 'no'));
  await expect(question).toHaveCount(0);
  expect(await stateOf(API, id!)).toBe('written'); // n: not keyed
  return row;
}

/** What COMPOSE has picked by itself. */
const picks = async (page: Page) => ({
  template: await page.getByTestId('f-template').inputValue(),
  procedure: await page.getByTestId('f-procedure').inputValue(),
  prec: await page.getByTestId('f-prec').inputValue(),
});

test('a reply with To changed goes to the station in To; unchanged, to the sender', CONTROLLER, async ({ page }) => {
  const { added, end, receive } = await start();
  try {
    const got = await receive();

    // Control: To as the reply fills it.
    await reply(page, got);
    await page.getByTestId('f-text').fill('PRACTICE REPLY');
    expect((await askThenNo(page, added, got)).to).toBe(PEER);

    await reply(page, got);
    await page.getByTestId('f-to_station').fill(OTHER);
    await page.getByTestId('f-text').fill('PRACTICE REPLY TO ANOTHER');
    const changed = await askThenNo(page, added, got);
    expect(changed.body).toContain(`TO ${OTHER}`); // the heading names the station in To
    expect(changed.to, 'the core sends to the station in To').toBe(OTHER);
  } finally {
    await end();
  }
});

test('after a reply is sent, the screen holds a new message and nothing of the reply', CONTROLLER, async ({ page }) => {
  const { added, end, receive } = await start();
  try {
    const got = await receive();
    const seen = observe(page);
    await open(page);
    await page.keyboard.press(fkey('compose'));
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
    const plain = await picks(page);
    // A field other than To that is asked, with the form's own start: the classification.
    const mark = page.getByTestId('f-more-class');
    const start0 = await mark.inputValue();
    expect(start0).not.toBe('');
    const other = (await mark.locator('option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value)))
      .find((v) => v !== start0 && v.startsWith(start0));
    expect(other, 'another unclassified marking to choose').toBeTruthy();

    // Control, and the first send: the reply as it is filled goes to the sender.
    await reply(page, got);
    await page.getByTestId('f-text').fill('PRACTICE REPLY');
    await mark.selectOption(''); // emptied by the operator
    const subject = (await page.getByTestId('f-subject').inputValue()).trim();
    const answer = seen();
    // As a person does: the page refuses a send while the form for the service loads, and says so.
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready', { timeout: AIR_MS });
    await page.keyboard.press(act('compose', 'send'));
    await expect(page.getByTestId('confirm')).toBeFocused({ timeout: AIR_MS });
    await answer('compose_send', { class: '' }); // empty, not the value it had before
    // The message is written and the screen has forgotten the reply: its own question still says what it is.
    await questionNames(page, PEER, subject, got);
    await yes(page);
    const [first] = await added();
    await expect.poll(() => stateOf(API, first!), { timeout: AIR_MS }).toBe('sent');
    const sent = await rowOf(first!);
    expect(sent.to).toBe(PEER);

    // The screen stays open: a new message, as F2 from MAIN opens it.
    await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
    await expect(page.getByTestId('compose-title')).toHaveText(words('compose-title'));
    for (const id of ['f-to_station', 'f-subject', 'f-text']) await expect(page.getByTestId(id)).toHaveValue('');
    await expect.poll(() => picks(page)).toEqual(plain);
    await expect(mark).toHaveValue(start0);
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');

    await page.getByTestId('f-to_station').fill(OTHER);
    await page.getByTestId('f-subject').fill('T1 NEW AFTER REPLY');
    await page.getByTestId('f-text').fill('PRACTICE NEW MESSAGE');
    await mark.selectOption(other!);
    const next = await askThenNo(page, added);
    expect(next.body).toContain(`TO ${OTHER}`);
    expect(next.body).not.toContain(subject);
    expect(next.body, 'the marking the operator chose').toContain(other!);
    // And after this one: the start of the form again, not what was chosen or typed.
    await expect(mark).toHaveValue(start0);
    for (const id of ['f-to_station', 'f-subject', 'f-text']) await expect(page.getByTestId(id)).toHaveValue('');
    expect(next.to, 'the core sends to the station in To').toBe(OTHER);
  } finally {
    await end();
  }
});

test('the question names every station in To, also one that is not in the book', CONTROLLER, async ({ page }) => {
  const { added, end } = await start();
  try {
    await open(page);
    await page.keyboard.press(fkey('compose'));
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
    const first = 'QQ9DDD4'; // in no book
    await page.getByTestId('f-to_station').fill(`${first} ${OTHER}`);
    await page.getByTestId('f-subject').fill('T1 TWO STATIONS');
    await page.getByTestId('f-text').fill('PRACTICE');
    const row = await askThenNo(page, added, undefined, () => `${first} ${OTHER}`);
    expect(row.to).toBe(first);
    for (const call of [first, OTHER]) expect(row.body).toContain(call);
  } finally {
    await end();
  }
});

test('a book the page cannot read: the question has the call the core gives a short name, and every other station', CONTROLLER, async ({ page }) => {
  const { added, end } = await start();
  // Under 3 characters: a longer name has the form of a routing indicator, and the core leaves that as written.
  const short = 'T1';
  try {
    const put = await line(API, { cmd: 'book_put', name: short, kind: 'station', call: OTHER, service: SERVICE });
    expect(put.ok, String(put.error)).toBe(true);
    // The page's request for the book is lost on the way; everything else goes to the real core and back.
    let lost = 0;
    await page.routeWebSocket(/\/ws$/, (ws) => {
      const core = ws.connectToServer();
      ws.onMessage((m) => {
        if ((JSON.parse(String(m)) as { cmd?: string }).cmd === 'book_list') lost += 1;
        else core.send(m);
      });
    });
    await open(page);
    await page.keyboard.press(fkey('compose'));
    // Until the page gives the request up it sends nothing.
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready', { timeout: AIR_MS });
    await page.getByTestId('f-to_station').fill(`${short} ${PEER}`);
    // With no book the page asks for the service.
    await page.getByTestId('f-service').selectOption(SERVICE);
    await page.getByTestId('f-subject').fill('T1 NO BOOK');
    await page.getByTestId('f-text').fill('PRACTICE');
    const row = await askThenNo(page, added, undefined, (to) => `${to} (${short}) ${PEER}`);
    expect(lost).toBeGreaterThan(0);
    expect(row.to).toBe(OTHER);
  } finally {
    await line(API, { cmd: 'book_remove', name: short });
    await end();
  }
});

// Plain text, a chat line and the ACP 126 forms have no reply on this stand: its receiver hands them over with no
// sender, and the page refuses ("reply.decode"). Seen on the real core, 2027-01-02.
