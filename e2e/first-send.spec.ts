import { expect, test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { API, line } from '../e2e-real/core';
import { isFirstSend } from './first-send-body';
import { openByRail, releaseEmcon, yes } from './helpers';
import { releaseEmcon as releaseBy } from '../e2e-roundtrip/emcon';

const live = !!process.env.GALE_WEB_URL;

type StubCore = {
  receiptsBack: boolean;
  outbox: { id: string; to: string; core_state: string; body: string }[];
  calls: { cmd: string }[];
  handle(req: Record<string, string>): Record<string, unknown>;
};

type BootWindow = Window & {
  __galeStub: { core: StubCore };
  audit: { keys: string[]; first: string; guide: boolean; station: boolean };
};

/**
 * To is a one-letter name from the station book, for the other station: a call needs 3 characters or more, and the
 * counts are of this. The station step gives the live station's name; the simulated station has A, for AAM492.
 */
const NAME = process.env.GALE_FIRST_SEND_NAME ?? 'A';
const PEER = 'AAM492';
const SEND = ['F2', NAME.toLowerCase(), 'Tab', 's', 'Tab', '5', 'Control', 'Enter', 'y'];
/**
 * Alex, 2026-12-28: after a restart the station is in EMCON, its release (F11 and y) counts, and the limit is 11 keys.
 * With EMCON released already the limit is fewer than 10. A live run is the one after a restart.
 */
const CASES = [
  { afterRestart: true, title: 'after a restart, EMCON release included, takes at most 11 keydowns', keys: ['F11', 'y', ...SEND], most: 11 },
  { afterRestart: false, title: 'with EMCON released already takes fewer than ten keydowns', keys: SEND, most: 9 },
];

for (const c of live ? CASES.slice(0, 1) : CASES) test(`first send from boot MAIN ${c.title}, without GUIDE`, async ({ page }) => {
  test.setTimeout(live ? 120_000 : 60_000);
  const evidence = process.env.GALE_FIRST_SEND_EVIDENCE;
  if (live && !evidence) throw new Error('Run through the first-send-live station step');
  let cold = false;
  // The keys of the send: taken when it is done, so that what reads the screen afterwards is not counted.
  let sent: string[] | undefined;
  // What the step reads: the id of this attempt (the step looks for it in the other station's in box) and the state
  // the operator's screen shows for it. No call, address or text.
  const seen: { id?: string; screen_state?: string; screen_receipted?: boolean } = {};
  const record = async (confirmed = false) => {
    if (!evidence) return;
    // One length per captured keydown, including modifiers. Never export typed characters.
    const keys = sent ?? await page.evaluate(() => (window as unknown as BootWindow).audit?.keys ?? []);
    writeFileSync(evidence, JSON.stringify({ cold, after_restart: c.afterRestart, keydowns: keys.map(k => k.length), confirmed, ...seen }));
  };

  // Bind the line API readback to this page's send, even with old identical outbox rows.
  let sends = 0;
  let id = '';
  if (live) page.on('websocket', socket => {
    let pending = '';
    socket.on('framesent', ({ payload }) => {
      const req = JSON.parse(String(payload));
      if (req.cmd === 'compose_send') {
        sends++;
        pending = String(req.rid);
      }
    });
    socket.on('framereceived', ({ payload }) => {
      const reply = JSON.parse(String(payload));
      if (pending && String(reply.rid) === pending && reply.ok === true && typeof reply.id === 'string') {
        id = reply.id;
        seen.id = reply.id;
        pending = '';
      }
    });
  });
  await page.addInitScript(() => {
    const audit = { keys: [] as string[], first: '', guide: false, station: false };
    (window as unknown as BootWindow).audit = audit;
    window.addEventListener('keydown', e => audit.keys.push(e.key), true);
    new MutationObserver(() => {
      audit.first ||= document.querySelector('[data-testid="screen-id"]')?.textContent ?? '';
      audit.guide ||= !!document.querySelector('[data-testid="screen-guide"]');
      audit.station ||= !!document.querySelector('[data-testid="layer"][data-text-id="layer.station"]');
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });

  // Fresh browser on a provisioned station. No saved draft, profile override or navigation.
  await page.goto(live ? '/' : '/?stub=1');
  await record();
  await expect(page.getByTestId('frame')).toHaveAttribute('data-link', 'up', { timeout: 30_000 });
  await expect(page.getByTestId('screen-MAIN')).toBeVisible();
  await expect(page.getByTestId('layer')).toHaveAttribute('data-text-id', 'layer.operate');
  await expect(page.locator('[data-testid="training-band"], [data-testid="nodata-band"], [data-testid="confirm"]')).toHaveCount(0);
  const start = await page.evaluate(() => {
    const w = window as unknown as BootWindow;
    return { ...w.audit, stub: !!w.__galeStub };
  });
  expect(start).toEqual({ first: 'MAIN', guide: false, station: false, keys: [], stub: !live });
  cold = true;
  await record();
  if (!live) {
    const prior = await page.evaluate(() => {
      const core = (window as unknown as BootWindow).__galeStub.core;
      // Enable the stub's automatic send result without seeding a prior practice send.
      core.receiptsBack = true;
      return core.outbox.length;
    });
    expect(prior).toBe(0);
    // The sender's book has the one-letter name for the other station; the live step sees to it there.
    const put = await page.evaluate(([name, call]) => (window as unknown as BootWindow).__galeStub.core.handle({ cmd: 'book_put', name, call, service: 'mars' }), [NAME, PEER]);
    expect(put.ok).toBe(true);
  }
  if (!c.afterRestart) {
    // Released before the operator comes to the keyboard, by the same two steps on the core: no key is pressed.
    await releaseBy((f) => page.evaluate((fields) => (window as unknown as BootWindow).__galeStub.core.handle({ cmd: 'emcon', ...fields }), f));
    await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off');
  }

  try {
    // The release is in the same key record as the send, and is refused here unless a restart is the cause.
    if (c.afterRestart) await releaseEmcon(page);
    // A one-letter book name, subject and report. Count even text and modifiers.
    await page.keyboard.press('F2');
    await expect(page.getByTestId('f-to_station')).toBeFocused();
    for (const field of ['f-to_station', 'f-subject', 'f-text']) {
      expect((await page.getByTestId(field).inputValue()).length).toBe(0);
    }
    await page.keyboard.press(NAME.toLowerCase());
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('f-subject')).toBeFocused();
    await page.keyboard.press('s');
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('f-text')).toBeFocused();
    await page.keyboard.press('5');
    await expect(page.getByTestId('shown')).toHaveAttribute('data-lists', 'read');
    await expect(page.getByTestId('shown-routing')).toBeVisible();
    await page.keyboard.press('Control+Enter');
    // The question names the station by its real call.
    await yes(page, live ? undefined : `${PEER} (${NAME})`);
    sent = await page.evaluate(() => (window as unknown as BootWindow).audit.keys.slice());
  } finally {
    await record();
  }

  // The step looks for the message at the other station even when a later check here fails.
  await record();
  if (live) {
    await expect.poll(async () => {
      if (!id || sends !== 1) return false;
      const r = await line(API, { cmd: 'get', id });
      const row = (r.messages as Record<string, string>[] | undefined)?.[0];
      // A fast ACK can advance the sent row before the first read (roundtrip.ts WENT_OUT).
      return r.ok === true && row?.id === id && row.direction === 'out' &&
        ['sent', 'delivered', 'acked', 'unacked'].includes(String(row.core_state ?? row.state).toLowerCase()) && isFirstSend(row.body);
    }, { timeout: 60_000 }).toBe(true);
    expect(sends).toBe(1);
  } else {
    await expect.poll(async () => (await page.evaluate(() => {
      const { outbox } = (window as unknown as BootWindow).__galeStub.core;
      return outbox.map(row => [row.to, row.core_state, row.body]);
    })).map(([to, state, body]) => [to, state, isFirstSend(body)])).toEqual([[PEER, 'sent', true]]);
    seen.id = await page.evaluate(() => (window as unknown as BootWindow).__galeStub.core.outbox[0].id);
    const commands = await page.evaluate(() => (window as unknown as BootWindow).__galeStub.core.calls.map(c => c.cmd));
    expect(commands.filter(c => c === 'compose_send')).toHaveLength(1);
    expect(commands.filter(c => c.startsWith('guide_'))).toEqual([]);
  }
  const audit = await page.evaluate(() => (window as unknown as BootWindow).audit);
  expect(audit.guide).toBe(false);
  expect(audit.station).toBe(false);
  expect(sent).toEqual(c.keys);
  expect(sent!.length).toBeLessThanOrEqual(c.most);
  await record(true);
  // The delivery state as the operator's screen shows it: its row in OUTBOX, in the screen's own state word.
  await openByRail(page, 'MSG-OUTBOX');
  const row = page.locator(`[data-testid^="outbox-row-"][data-id="${seen.id}"]`);
  await expect(row).toBeVisible();
  seen.screen_state = (await row.getAttribute('data-state')) ?? '';
  seen.screen_receipted = (await row.getAttribute('data-receipted')) === 'true';
  await record(true);
});
