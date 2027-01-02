import { expect, test, type Page } from '@playwright/test';
import { act, API, line, ME, open, PEER, PEER_API, releaseEmcon, screenKey, send, SERVICE, words } from './core';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

const pair = [[API, ME], [PEER_API, PEER]] as const;

// Use the existing pair fixture only. Training can mask the actual route,
// so check both endpoints again outside training before preparing the pair.
test.beforeAll(async () => {
  for (const [port, station] of pair) {
    expect(await line(port, { cmd: 'status' })).toMatchObject({ ok: true, station, modem: /^loopback( |$)/ });
  }
  for (const [port, station] of pair) {
    expect(await line(port, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
    expect(await line(port, { cmd: 'status' })).toMatchObject({ ok: true, station, modem: /^loopback( |$)/ });
  }
  await releaseEmcon();
});

async function incoming() {
  for (const [port, station] of pair) {
    expect(await line(port, { cmd: 'status' })).toMatchObject({
      ok: true, station, modem: /^loopback( |$)/, emcon: false,
    });
    expect(await line(port, { cmd: 'training_status' })).toMatchObject({ ok: true, on: false });
  }
  const id = await send(PEER_API, {
    service: SERVICE, template: 'GENADMIN_SIMPLE', routing: ME, to: ME,
    subj: 'VIEW UNDO ' + Date.now(), remarks: 'PRACTICE',
  });
  const get = () => line(API, { cmd: 'get', id });
  await expect.poll(get, { timeout: 15_000 }).toMatchObject({ ok: true, inbox: [{ id }] });
  return { id, get };
}

async function select(page: Page, id: string) {
  await page.getByTestId('inbox').locator('tr[data-id="' + id + '"]').dblclick();
  await expect(page.getByTestId('view-title')).toContainText(id);
  await expect(page.getByTestId('view-tag')).toBeVisible();
}

const press = (page: Page, name: string) => page.keyboard.press(act('msg-view', name));
const undo = (page: Page) => page.keyboard.press(act('msg-list', 'undo'));
async function save(page: Page, text: string) {
  await press(page, 'correct');
  await page.getByTestId('f-correct').fill(text);
  await press(page, 'saveTheCopy');
}

type Message = Awaited<ReturnType<typeof incoming>>;
async function withTag(page: Page, message: Message, run: (tag: string) => Promise<void>) {
  const { id, get } = message;
  const before = await get();
  const originalTag = (before.inbox as { tag: string }[])[0].tag;
  expect(originalTag).toBe('');
  const tag = 'KEEP ' + Date.now();
  try {
    await open(page);
    await page.keyboard.press(screenKey('MSG-INBOX'));
    await select(page, id);
    await press(page, 'tag');
    await page.getByTestId('f-tag').fill(tag);
    await press(page, 'setTheTag');
    await expect(page.getByTestId('view-tag')).toHaveText(tag);
    expect(await get()).toMatchObject({ inbox: [{ id, tag }] });
    await run(tag);
  } finally {
    await page.close();
    const restore = { id, expect_store: 'real' };
    const tagged = await line(API, { cmd: 'tag', ...restore, text: originalTag });
    const copy = await line(API, { cmd: 'correct', ...restore, body: String(before.corrected_text ?? '') });
    expect(tagged.ok).toBe(true);
    expect(copy.ok).toBe(true);
    expect(await get()).toMatchObject({ corrected_text: before.corrected_text, inbox: [{ id, tag: originalTag }] });
  }
}

test('VIEW immediate Undo restores the copy and keeps the earlier tag for 48 rounds', async ({ page }) => {
  test.setTimeout(120_000);
  const message = await incoming();
  const { id, get } = message;
  const writes: string[] = [];
  page.on('websocket', socket => socket.on('framesent', ({ payload }) => {
    const r = JSON.parse(payload.toString());
    if (r.cmd === 'correct' && r.id === id) writes.push(r.body);
  }));
  await withTag(page, message, async tag => {
    const before = await get();
    for (let n = 0; n < 48; n++) {
      const copy = 'COPY ' + n;
      await save(page, copy);
      await undo(page);
      // A read that beats the save must never count as a restore.
      await expect.poll(() => writes.slice(2 * n)).toEqual([copy, before.corrected_text ?? '']);
      await expect.poll(get).toMatchObject({ ok: true, corrected_text: before.corrected_text, inbox: [{ id, tag }] });
      await expect(page.getByTestId('view-head-corrected')).toHaveCount(0);
    }
  });
});

// Pass every request to the real core. Pause delivery of just the matching reply
// so the operator can press Undo after commit but before VIEW knows the outcome.
async function pauseReply(page: Page, id: string) {
  const writes: string[] = [];
  const edits: { cmd: string; id: string }[] = [];
  let resume: (() => void) | undefined;
  let disconnect: (() => Promise<void>) | undefined;
  await page.routeWebSocket(/\/ws$/, browser => {
    const server = browser.connectToServer();
    let rid: string | undefined;
    browser.onMessage(frame => {
      const r = JSON.parse(frame.toString());
      if (['correct', 'tag', 'mark'].includes(r.cmd)) edits.push({ cmd: r.cmd, id: r.id });
      if (r.cmd === 'correct' && r.id === id) {
        writes.push(r.body);
        if (writes.length === 1) rid = String(r.rid);
      }
      server.send(frame);
    });
    server.onMessage(frame => {
      const r = JSON.parse(frame.toString());
      if (rid !== undefined && String(r.rid) === rid && r.ok) {
        rid = undefined;
        resume = () => browser.send(frame);
        disconnect = async () => { await browser.close(); await server.close(); };
      } else browser.send(frame);
    });
  });
  return {
    writes, edits,
    wait: () => expect.poll(() => Boolean(resume)).toBe(true),
    resume: () => resume!(),
    disconnect: () => disconnect!(),
  };
}

for (const scenario of ['resume', 'switch', 'disconnect'] as const) {
  test('VIEW Undo with a pending save reply: ' + scenario, async ({ page }) => {
    const a = await incoming();
    const b = scenario === 'switch' ? await incoming() : null;
    const paused = await pauseReply(page, a.id);
    const errors: Error[] = [];
    page.on('pageerror', error => errors.push(error));
    await withTag(page, a, async tag => {
      const before = await a.get();
      const copy = 'WAIT FOR REPLY';
      await save(page, copy);
      await paused.wait();
      expect(await a.get()).toMatchObject({ corrected_text: copy, inbox: [{ id: a.id, tag }] });
      await undo(page);
      if (scenario === 'resume') {
        paused.resume();
        await expect.poll(() => paused.writes).toEqual([copy, before.corrected_text ?? '']);
        await expect.poll(a.get).toMatchObject({ corrected_text: before.corrected_text, inbox: [{ id: a.id, tag }] });
      } else {
        let other: Awaited<ReturnType<Message['get']>> | undefined;
        if (b) {
          await press(page, 'back');
          await select(page, b.id);
          await expect.poll(b.get).toMatchObject({ inbox: [{ id: b.id, read: true }] });
          other = await b.get();
          paused.resume();
          await expect(page.getByTestId('help-line')).toHaveText(words('undo.nothing'));
        } else {
          await paused.disconnect();
          await expect(page.getByTestId('coredown-band')).toHaveText(words('band.core-down'));
          await expect(page.getByTestId('help-line')).toHaveText(words('undo.nothing'));
          await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'), { timeout: 15_000 });
        }
        await undo(page);

        // The note can predate that second key. Reopen from the inbox and
        // wait for a fresh core read before ruling out a late write to A or B.
        await press(page, 'back');
        await expect(page.getByTestId('screen-id')).toHaveText('MSG-INBOX');
        await select(page, (b ?? a).id);
        if (b && other) {
          expect(await b.get()).toMatchObject({
            corrected_text: other.corrected_text,
            inbox: other.inbox,
          });
        } else {
          await expect(page.getByTestId('view-tag')).toHaveText(tag);
          await expect(page.getByTestId('view-head-corrected')).toBeVisible();
        }
        expect(paused.edits).toEqual([{ cmd: 'tag', id: a.id }, { cmd: 'correct', id: a.id }]);
        expect(await a.get()).toMatchObject({ corrected_text: copy, inbox: [{ id: a.id, tag }] });
        expect(paused.writes).toEqual([copy]);
      }
      expect(errors).toEqual([]);
    });
  });
}
