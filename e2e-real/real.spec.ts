// W1 against a real appliance-core (a --loopback-pair AAM491,AAM492 in scratch, no --link): the
// app loaded from the core's own web port, every screen by keyboard and mouse, and the
// section 8 walk. AAM492 (GALE_PEER_API) sends traffic to AAM491, whose screen this is.
// Nothing here reaches a radio: the pair is wired back to back inside one process.
import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, inState, line, ME, open, outState, pattern, PEER, PEER_API, prec, releaseEmcon, screenKey, words, wordsLike, yes, knowPeer, needsController, SERVICE, AIR_MS, routeWords, send, CONTROLLER, STAND, literal } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

/** A message from the peer to this station; resolves with its id once this station holds it. */
async function peerSends(subj: string, prec = 'R'): Promise<string> {
  const id = await send(PEER_API, { service: SERVICE, template: 'GENADMIN_SIMPLE', prec, routing: ME, to: ME, subj, remarks: `PRACTICE ${subj}` });
  await expect.poll(async () => {
    const l = await line(API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '200' });
    return (l.messages as { id: string }[]).some((m) => m.id === id);
  }, { timeout: AIR_MS }).toBe(true);
  return id;
}

async function inRow(id: string): Promise<Record<string, unknown>> {
  const l = await line(API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '200' });
  return (l.messages as Record<string, unknown>[]).find((m) => m.id === id) ?? {};
}

test.beforeAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await knowPeer();
});

test('served by the core: CSP meta holds, fonts load, the WebSocket is up, rid comes back as sent', async ({ page }) => {
  const violations: string[] = [];
  const outside: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text());
  });
  page.on('request', (r) => {
    if (!r.url().startsWith('http://127.0.0.1:4101/') && !r.url().startsWith('ws://127.0.0.1:4101/')) outside.push(r.url());
  });
  await open(page);
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').length;
  });
  expect(fonts).toBeGreaterThan(0);
  const csp = await page.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content'));
  expect(csp).toContain('connect-src ws://127.0.0.1:4101');
  // The CSP is the meta's: a connection anywhere else is refused by the page.
  const blocked = await page.evaluate(() => new Promise<string>((res) => {
    try {
      const w = new WebSocket('ws://127.0.0.1:4102/ws');
      w.onerror = () => res('error');
      w.onopen = () => res('open');
    } catch (e) {
      res(`threw ${String(e)}`);
    }
  }));
  expect(blocked).not.toBe('open');
  // The core echoes rid as it was sent: a number as a number, a string as a string.
  const rids = await page.evaluate(() => new Promise<unknown[]>((res) => {
    const w = new WebSocket('ws://127.0.0.1:4101/ws');
    const got: unknown[] = [];
    w.onopen = () => {
      w.send(JSON.stringify({ cmd: 'status', rid: 41 }));
      w.send(JSON.stringify({ cmd: 'status', rid: '42' }));
    };
    w.onmessage = (e) => {
      got.push(JSON.parse(String(e.data)).rid);
      if (got.length === 2) {
        w.close();
        res(got);
      }
    };
  }));
  expect(rids).toEqual([41, '42']);
  expect(violations.filter((v) => !v.includes('4102'))).toEqual([]);
  expect(outside).toEqual([]);
});

test('section 8 walk on the real core: a first-time member sends one message in the Operate layer, under 10 keystrokes', CONTROLLER, async ({ page }) => {
  await needsController();
  const pressed: string[] = [];
  const press = async (k: string) => {
    pressed.push(k);
    await page.keyboard.press(k);
  };
  await page.addInitScript(() => {
    const w = window as unknown as { __walk: { guide: boolean; station: boolean } };
    w.__walk = { guide: false, station: false };
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="screen-guide"]')) w.__walk.guide = true;
      if (document.querySelector('[data-testid="layer"]')?.getAttribute('data-text-id') === 'layer.station') w.__walk.station = true;
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  await open(page);
  await expect(page.getByTestId('layer')).toHaveText(words('layer.operate'));
  await press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await expect(page.getByTestId('shown-routing')).toBeVisible();
  await page.keyboard.type(PEER);
  await press('Tab');
  await page.keyboard.type('WALK CHECK-IN');
  await press('Tab');
  await page.keyboard.type('ALL WELL HERE');
  // As a person does: the page refuses a send while the form for the service loads, and says so.
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready', { timeout: AIR_MS });
  await press(act('compose', 'send'));
  await expect(page.getByTestId('confirm')).toContainText(routeWords(), { timeout: AIR_MS });
  await expect(page.getByTestId('confirm')).not.toContainText(words('gate.will-key', { route: '' }).replace(/ \.$/, ''));
  await page.waitForTimeout(400);
  await press(act('confirm', 'yes'));
  await expect(page.getByTestId('help-line')).toContainText(pattern('compose-note-queued', { id: new RegExp(`${ME}-\\d+`), to: PEER }));
  const id = (await page.getByTestId('help-line').textContent())!.match(new RegExp(`${ME}-\\d+`))![0];
  const walk = await page.evaluate(() => (window as unknown as { __walk: { guide: boolean; station: boolean } }).__walk);
  expect(walk).toEqual({ guide: false, station: false });
  console.log(`real-core walk keystrokes beyond the text: ${pressed.length} (${pressed.join(', ')})`);
  expect(pressed.length).toBeLessThanOrEqual(9);
  // The help line says "Queued" before the y. These states come only after it: the station has sent the message.
  await expect.poll(async () => String(((await line(API, { cmd: 'get', id })).messages as { state?: string }[])[0]?.state), { timeout: AIR_MS }).toMatch(/^(sent|delivered|acked|unacked)$/);
  // It left this station and the peer holds it: the real queue took it.
  await expect.poll(async () => {
    const l = await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '200' });
    return (l.messages as { id: string }[]).some((m) => m.id === id);
  }, { timeout: AIR_MS }).toBe(true);
  const out = await line(API, { cmd: 'list', dir: 'out', limit: '200' });
  expect((out.messages as { id: string }[]).map((m) => m.id)).toContain(id);
});

test('MSG-INBOX and MSG-VIEW on the real core: arrival without a key, read on open, QSL, tabs, send again, done and undo', CONTROLLER, async ({ page }) => {
  await needsController();
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  await expect(page.getByTestId('screen-MSG-INBOX')).toBeVisible();
  const id = await peerSends(`INBOX ${Date.now() % 100000}`, 'P');
  const row = page.locator(`[data-id="${id}"]`);
  await expect(row).toContainText(inState('NEW'), { timeout: 10_000 }); // the status counters moved: read again
  await expect(row).toContainText(prec('P'));
  await row.click();
  await page.keyboard.press(act('msg-inbox', 'read'));
  await expect(page.getByTestId('view-state')).toHaveText(words('in-state.delivery', { workflow: inState('READ'), delivery: words('delivery-unconfirmed') }));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect((await inRow(id)).state).toBe('READ');
  await expect(page.getByTestId('view-pane')).toContainText(`SUBJ/INBOX`);
  await page.keyboard.press(act('msg-view', 'nextTab'));
  await expect(page.getByTestId('view-pane')).toHaveText('Sent in the clear: nothing to decode.');
  await page.getByTestId('tab-EVENTS').click();
  await expect(page.getByTestId('view-pane')).toContainText(`received PRIORITY from ${PEER}`);
  await page.getByTestId('tab-PROPS').click();
  await expect(page.getByTestId('view-pane')).toContainText(words('view-prop-checksum'));
  await page.keyboard.press(act('msg-view', 'gotItQsl'));
  await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
  await expect(page.getByTestId('view-state')).toHaveText(words('in-state.delivery', { workflow: inState('QSL'), delivery: words('delivery-unconfirmed') }));
  expect((await inRow(id)).qsl).toEqual([ME]);
  await page.keyboard.press(act('msg-view', 'tag'));
  await page.keyboard.type('PRACTICE TAG');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
  await expect(page.getByTestId('view-tag')).toHaveText('PRACTICE TAG');
  await page.keyboard.press(act('msg-view', 'sendAgain'));
  await expect(page.getByTestId('f-tx-to')).toHaveValue(PEER);
  await page.keyboard.press(act('msg-view', 'sendItAgain'));
  await yes(page, routeWords());
  await expect(page.getByTestId('help-line')).toContainText(pattern('ask-retransmit.queued', { out: new RegExp(`${ME}-\\d+`), to: PEER }));
  await page.mouse.click(700, 300, { button: 'right' });
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-INBOX');
  await page.locator(`[data-id="${id}"]`).click();
  await page.getByTestId(actionId('msg-inbox', 'doneProcessed')).click();
  await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
  await expect(page.locator(`[data-id="${id}"]`)).toHaveCount(0);
  expect((await inRow(id)).state).toBe('PROC');
  await page.keyboard.press(act('msg-list', 'undo')); // undo: the core puts it back exactly as it was (N3)
  await expect(page.locator(`[data-id="${id}"]`)).toBeVisible();
  expect(await inRow(id)).toMatchObject({ state: 'QSL', read: true, processed: false, discarded: false, qsl: [ME] });
});

test('B1 on the real core: a Flash that arrives never moves the selection; mark all marks only the ids it named', async ({ page }) => {
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  const first = await peerSends(`B1 FIRST ${Date.now() % 100000}`);
  const row = page.locator(`[data-id="${first}"]`);
  await expect(row).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press(act('msg-inbox', 'doneProcessed'));
  await expect(page.getByTestId('help-line')).toContainText(words('msg.pick-first')); // nothing selected by default
  await row.click();
  const flashId = await peerSends(`B1 FLASH ${Date.now() % 100000}`, 'Z');
  await expect(page.getByTestId('inbox-row-0')).toHaveAttribute('data-id', flashId, { timeout: 10_000 });
  await expect(page.locator('[data-testid^="inbox-row-"][aria-selected="true"]')).toHaveAttribute('data-id', first);
  await page.keyboard.press(act('msg-inbox', 'doneProcessed'));
  await expect(page.getByTestId('help-line')).toContainText(words('do-mark.done', { id: first, state: words('do-mark.state-processed') }));
  expect((await inRow(first)).state).toBe('PROC');
  expect((await inRow(flashId)).state).toBe('NEW');

  await page.keyboard.press(act('bar-end', 'main'));
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('MSG-PENDING'));
  await expect(page.getByTestId('pending-row-0')).toBeVisible();
  await page.keyboard.press(act('msg-pending', 'allDone'));
  await expect(page.getByTestId('confirm')).toContainText(flashId);
  const late = await peerSends(`B1 LATE ${Date.now() % 100000}`, 'Z'); // arrives between the question and the y
  await yes(page, pattern('ask-mark-all.lines'));
  await expect(page.getByTestId('help-line')).toContainText(wordsLike('ask-mark-all.done', { state: words('ask-mark-all.state-processed') }));
  expect((await inRow(flashId)).state).toBe('PROC');
  expect((await inRow(late)).state).toBe('NEW');
  const p = await line(API, { cmd: 'pending' });
  expect((p.pending as { id: string }[]).map((m) => m.id)).toEqual([late]);
});

test('MSG-OUTBOX on the real core: hold, cancel, send again and release, each sent on the y', CONTROLLER, async ({ page }) => {
  await needsController();
  // Under radio silence the core writes nothing to the controller, so a message is still queued and can be held.
  const write = async (subj: string) => String((await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj, remarks: 'PRACTICE' })).id);
  const atPeer = async (id: string) => ((await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '500' })).messages as { id: string }[]).some((m) => m.id === id);
  await line(API, { cmd: 'emcon', on: 'Y' });
  const first = await write('OUTBOX CANCEL');
  const second = await write('OUTBOX RELEASE');
  const third = await write('OUTBOX RELEASE UNDER EMCON');
  await open(page);
  await page.keyboard.press(screenKey('MSG-OUTBOX'));
  const row = (id: string) => page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`);
  for (const id of [first, second, third]) {
    await row(id).click();
    await page.keyboard.press(act('msg-outbox', 'hold'));
    await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
    await expect(row(id)).toContainText(outState('HELD'));
  }
  // Release under radio silence: the core writes nothing, and the screen says so at once. No question, no send.
  await row(third).click();
  await page.keyboard.press(act('msg-outbox', 'release'));
  await expect(page.getByTestId('help-line')).toContainText(words('confirm.wait-emcon', { ids: third }), { timeout: 10_000 });
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  await expect(row(third)).toContainText(outState('QUEUED'));
  // All are held or wait for a y, so ending radio silence sends none.
  await releaseEmcon();
  await expect(row(third)).toContainText(outState('WRITTEN'), { timeout: 30_000 });
  expect(await atPeer(third)).toBe(false);
  // The y the words promised: it goes on that y and not before.
  await row(third).click();
  await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
  await yes(page, words('ask-keywritten.title', { id: third }));
  await expect(row(third)).toContainText(outState('SENT'), { timeout: AIR_MS });
  await expect.poll(() => atPeer(third), { timeout: AIR_MS }).toBe(true);
  await row(first).click();
  await page.getByTestId(actionId('msg-outbox', 'cancel')).click();
  await yes(page, words('ask-cancel.title', { id: first }));
  await expect(row(first)).toContainText(outState('CANCELLED'));
  expect(await atPeer(first)).toBe(false);
  // Send again: one y, and the other station holds it.
  await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
  await yes(page, words('ask-requeue.title', { id: first }));
  await expect(row(first)).toContainText(outState('SENT'), { timeout: AIR_MS });
  await expect.poll(() => atPeer(first), { timeout: AIR_MS }).toBe(true);
  // Release: it asks the y, and sends.
  await row(second).click();
  await expect(row(second)).toContainText(outState('HELD'));
  expect(await atPeer(second)).toBe(false);
  await page.keyboard.press(act('msg-outbox', 'release'));
  await yes(page, routeWords());
  await expect(row(second)).toContainText(outState('SENT'), { timeout: AIR_MS });
  await expect.poll(() => atPeer(second), { timeout: AIR_MS }).toBe(true);
  await row(second).dblclick();
  await expect(page.getByTestId('view-state')).toContainText(outState('SENT'));
});

test('F11 while a y is in work on the real core: EMCON at once, the strip says it, and nothing keys after it', CONTROLLER, async ({ page }) => {
  await needsController();
  test.skip(!STAND, 'needs the stand, whose station controller can be held still');
  // The answer is made late at its source: this station's controller is stopped, so the core waits on it inside key_confirm.
  const unit = execFileSync('systemctl', ['--user', 'list-units', 'gale-rt-*-a-rx.service', '--plain', '--no-legend'], { encoding: 'utf8' }).trim().split(/\s+/)[0]!;
  expect(unit).toMatch(/^gale-rt-.*-a-rx\.service$/);
  const signal = (name: 'STOP' | 'CONT') => execFileSync('systemctl', ['--user', 'kill', `--signal=${name}`, unit]);
  const id = String((await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'EMCON DURING Y', remarks: 'PRACTICE' })).id);
  const state = async () => String(((await line(API, { cmd: 'get', id })).messages as { state?: string }[])[0]?.state);
  await expect.poll(state, { timeout: AIR_MS }).toBe('written');
  // The controller is stopped as the screen's key_confirm leaves: key_prepare is answered first, and the core runs
  // key_confirm apart from the screen's other requests.
  let hold = false;
  // Every request of the screen goes on, its polls included: the core takes the requests of one socket one after the
  // other, and a poll that asks the held controller waits there. EMCON must not wait behind it.
  await page.routeWebSocket(/.*/, (ws) => {
    const core = ws.connectToServer();
    ws.onMessage((m) => {
      if (hold && String(m).includes('"cmd":"key_confirm"')) { hold = false; signal('STOP'); }
      core.send(m);
    });
  });
  try {
    await open(page);
    await page.keyboard.press(screenKey('MSG-OUTBOX'));
    await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
    await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
    const q = page.getByTestId('confirm');
    await expect(q).toBeFocused({ timeout: AIR_MS });
    await page.waitForTimeout(400);
    hold = true;
    await page.keyboard.press(act('confirm', 'yes'));
    await expect(page.getByTestId('help-line')).toHaveText(words('confirm.working'), { timeout: 4000 });
    // Polls of the screen are at the held controller by now.
    await page.waitForTimeout(3000);
    const pressed = Date.now();
    await page.keyboard.press(fkey('emcon'));
    // EMCON is on in the core while this y is still in work: no result line yet.
    await expect.poll(async () => (await line(API, { cmd: 'status' })).emcon, { timeout: 2000, intervals: [50] }).toBe(true);
    const took = Date.now() - pressed;
    console.log(`F11 to emcon true in the core: ${took} ms`);
    expect(took).toBeLessThan(2000);
    await expect(page.getByTestId('help-line')).toHaveText(words('confirm.emcon-asked'));
    signal('CONT');
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'), { timeout: 20_000 });
    // The two answers come in either order: EMCON's before the y's, or after it.
    await expect(page.getByTestId('help-line')).toContainText(new RegExp(`${literal(words('confirm.silenced'))}|${literal(words('confirm.emcon-after'))}`), { timeout: 45_000 });
    await expect(page.getByTestId('help-line')).toContainText('not keyed', { timeout: 45_000 });
    await page.waitForTimeout(5000);
    expect(await state()).toBe('written');
    expect(((await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '500' })).messages as { id: string }[]).some((m) => m.id === id)).toBe(false);
  } finally {
    signal('CONT');
    await line(API, { cmd: 'cancel', id });
    await releaseEmcon();
  }
});

test('F11 while a release is on its way to the real core: the core takes EMCON on first, and the station still ends in it', CONTROLLER, async ({ page }) => {
  // The release is kept back on its socket, with all that follows it there, as a slow link keeps the order.
  let hold = false;
  let flush: (() => void) | null = null;
  await page.routeWebSocket(/.*/, (ws) => {
    const core = ws.connectToServer();
    // Only the release's own socket waits: the other one, for EMCON on, goes on.
    let kept: (string | Buffer)[] | null = null;
    ws.onMessage((m) => {
      const s = String(m);
      if (hold && s.includes('"cmd":"emcon"') && s.includes('"confirm":"Y"')) {
        hold = false;
        kept = [];
        flush = () => { for (const x of kept!) core.send(x); kept = null; };
      }
      if (kept) kept.push(m);
      else core.send(m);
    });
  });
  const on = async () => (await line(API, { cmd: 'status' })).emcon;
  try {
    await open(page);
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'));
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('confirm')).toContainText(words('act.emcon.off.ask'));
    await page.waitForTimeout(400);
    hold = true;
    await page.keyboard.press(act('confirm', 'yes'));
    await expect.poll(() => flush !== null).toBe(true);
    await page.keyboard.press(fkey('emcon'));
    await expect(page.getByTestId('help-line')).toHaveText(words('confirm.emcon-asked'));
    await page.waitForTimeout(500);
    flush!();
    await expect(page.getByTestId('help-line')).toContainText(words('act.emcon.on.done'));
    await page.waitForTimeout(3000);
    expect(await on()).toBe(true);
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'));
  } finally {
    await releaseEmcon();
  }
});

test('EMCON off on the real core: F11 asks with what waits, n keeps it on, a message queued meanwhile is asked again, y releases', async ({ page }) => {
  await open(page);
  await page.keyboard.press(fkey('emcon'));
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on'));
  const q = page.getByTestId('confirm');
  const on = async () => (await line(API, { cmd: 'status' })).emcon;
  try {
    await page.keyboard.press(fkey('emcon'));
    await expect(q).toContainText(words('act.emcon.off.ask'));
    await page.keyboard.press(act('confirm', 'no'));
    await expect(q).toHaveCount(0);
    expect(await on()).toBe(true);
    await page.keyboard.press(fkey('emcon'));
    await expect(q).toContainText(words('act.emcon.off.ask'));
    expect((await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'EMCON PRACTICE', remarks: 'PRACTICE' })).ok).toBe(true);
    await page.waitForTimeout(400);
    await page.keyboard.press(act('confirm', 'yes'));
    await expect(q).toContainText(words('act.emcon.off.changed'));
    expect(await on()).toBe(true);
    await yes(page, words('act.emcon.off.ask'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));
    expect(await on()).toBe(false);
  } finally {
    await releaseEmcon();
  }
});

test('MSG-PENDING on the real core: Station layer, mark all done by keyboard y', async ({ page }) => {
  await peerSends(`PENDING ${Date.now() % 100000}`);
  await open(page);
  await page.keyboard.press(screenKey('MSG-PENDING'));
  await expect(page.getByTestId('help-line')).toContainText(wordsLike('note.station-only'));
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('MSG-PENDING'));
  await expect(page.getByTestId('pending-row-0')).toBeVisible();
  const n = Number((await page.getByTestId('pending-counts').textContent())!.match(new RegExp(`${words('pending-counts-needs-action')}\\s*(\\d+)`))![1]);
  expect(n).toBeGreaterThan(0);
  await page.keyboard.press(act('msg-pending', 'allDone'));
  await yes(page, words('ask-mark-all.lines', { n, list: words('ask-mark-all.list-pending'), state: words('ask-mark-all.state-processed') }));
  await expect(page.getByTestId('help-line')).toContainText(words('ask-mark-all.done', { done: n, state: words('ask-mark-all.state-processed') }));
  await expect(page.getByTestId('pending-counts')).toContainText(new RegExp(`${words('pending-counts-needs-action')}\\s*0`));
  const p = await line(API, { cmd: 'pending' });
  expect(p.pending_count).toBe(0);
});
