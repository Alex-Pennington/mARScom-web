// W2 against a real appliance-core (a --loopback-pair AAM491,AAM492 in scratch, no --link): the
// app loaded from the core's own web port. MSG-SEARCH, MSG-ACTIVITY, MSG-REPORTS and RESENDS in
// the Station layer, by keyboard and mouse. AAM492 (GALE_PEER_API) sends traffic to AAM491,
// whose screen this is. For RESENDS, AAM491 sends AAM492 the parts of a practice tape and
// AAM492 asks for parts again in signed requests (the cards are exchanged first), so the
// queue's rows are the real core's. Nothing reaches a radio: the pair is wired back to back.
import { expect, test } from '@playwright/test';
import { act, actionId, API, fkey, lead, line, literal, ME, open, PEER, PEER_API, releaseEmcon, screenKey, words, yes, knowPeer, needsController, SERVICE, AIR_MS, routeWords, send, CONTROLLER } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

/** A tape tag of 8 capitals and digits, new every run, so runs on one core never collide. */
const TAG = `W2${Date.now().toString(36).toUpperCase().slice(-6)}`.padEnd(8, '0').slice(0, 8);

/** Each station takes the other's card, so it can check the other's signed messages. */
async function cards(): Promise<void> {
  const ca = await line(API, { cmd: 'station_card' });
  const cb = await line(PEER_API, { cmd: 'station_card' });
  expect((await line(PEER_API, { cmd: 'card_import', text: String(ca.card) })).ok).toBe(true);
  expect((await line(API, { cmd: 'card_import', text: String(cb.card) })).ok).toBe(true);
}

/** This station sends the peer parts 1..n of a practice tape, by name. */
async function sendParts(tag: string, n: number): Promise<void> {
  for (let i = 1; i <= n; i++) {
    await send(API, { service: SERVICE, template: 'FREE_FORM', routing: PEER, to: PEER, text: `PART ${i} OF ${n} PNA TAPE ${tag}\nPRACTICE PART LINE ${i}\nEND PART ${i} OF ${n}` });
  }
}

/** A resend row's words for parts of this run's tape. */
const rowWords = (parts: string): string => words('resends-acts.row', { what: `tape ${TAG}`, word: words(parts.includes(' ') ? 'resends-acts.parts' : 'resends-acts.part'), parts, station: PEER });
const resendState = (s: string): string => words('resends.state-text', { word: words(`resends.state.${s}`), state: s });

async function station(page: import('@playwright/test').Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey(id));
  await expect(page.getByTestId('screen-id')).toHaveText(id);
}

/** A message from the peer; resolves with its id once this station holds it. */
async function peerSends(text: string, template = 'FREE_FORM'): Promise<string> {
  const id = await send(PEER_API, { service: SERVICE, template, routing: ME, to: ME, text });
  await expect.poll(async () => {
    const l = await line(API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '500' });
    return (l.messages as { id: string }[]).some((m) => m.id === id);
  }, { timeout: AIR_MS }).toBe(true);
  return id;
}

async function queueRow(request: string): Promise<Record<string, unknown> | undefined> {
  const q = await line(API, { cmd: 'parts_queue', limit: '1000' });
  return (q.rows as Record<string, unknown>[]).find((r) => r.request === request);
}

test.beforeAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await knowPeer();
});

test('MSG-SEARCH on the real core: the core\'s filter line, an expression, a bad one, Enter reads', async ({ page }) => {
  const id = await peerSends(`W2 SEARCH ${TAG}`);
  await station(page, 'MSG-SEARCH');
  await page.keyboard.press(act('msg-search', 'fields'));
  await page.keyboard.type(PEER);
  await page.keyboard.press('Enter');
  await expect(page.locator(`[data-testid^="search-row-"][data-id="${id}"]`)).toBeVisible();
  await expect(page.getByTestId('search-filter')).toHaveText(words('search-filter', { effective: `SENDER CONTAINS ${PEER} AND NOT DISCARDED`, more: '' }));
  await page.getByTestId('s-sender').fill('');
  await page.getByTestId('s-expr').fill('frm ~ X');
  await page.getByTestId(actionId('msg-search', 'search')).click();
  await expect(page.getByTestId('search-error')).toContainText('(at character');
  await page.getByTestId('s-expr').fill(`id = ${id}`);
  await page.getByTestId(actionId('msg-search', 'search')).click();
  await expect(page.getByTestId('search-row-0')).toHaveAttribute('data-id', id);
  await expect(page.getByTestId('search-row-1')).toHaveCount(0);
  await expect(page.getByTestId('search-filter')).toHaveText(words('search-filter', { effective: `NOT DISCARDED AND (id = ${id})`, more: '' }));
  await page.getByTestId('search-row-0').dblclick();
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-VIEW');
  await expect(page.getByTestId('view-pane')).toContainText(`W2 SEARCH ${TAG}`);
});

test('MSG-ACTIVITY on the real core: an arrival shows on IN/OUT within a poll; APP; EVENTS of one message; c', async ({ page }) => {
  await station(page, 'MSG-ACTIVITY');
  await expect(page.getByTestId('activity-counters')).toContainText(lead('activity-counters').trim());
  const id = await peerSends(`W2 ACTIVITY ${TAG}`);
  await expect(page.getByTestId('activity-pane')).toContainText(`IN   -  ${id}`, { timeout: 10_000 });
  await page.keyboard.press(act('msg-activity', 'nextTab'));
  await expect(page.getByTestId('activity-pane')).not.toHaveText(words('activity-nothing'));
  await page.keyboard.press(act('msg-activity', 'eventsOf'));
  await page.keyboard.type(id);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('activity-pane')).toContainText(id);
  await expect(page.getByTestId('activity-pane')).toHaveAttribute('data-stream', 'msg');
  await page.keyboard.press(act('msg-activity', 'clearView'));
  await expect(page.getByTestId('activity-pane')).toHaveText(words('activity-nothing'));
});

test('MSG-REPORTS on the real core: station log, COMTRAFSTAT, COMTRAFICSUM as a draft that sends nothing; e exports the report (report_export)', async ({ page }) => {
  const today = new Date().toISOString().slice(0, 10);
  const before = (await line(API, { cmd: 'list', dir: 'out', limit: '1000' })).messages as unknown[];
  await station(page, 'MSG-REPORTS');
  await page.getByTestId('r-from').fill(today);
  await page.getByTestId('r-to').fill(today);
  await page.keyboard.press('Enter');
  await page.keyboard.press(act('msg-reports', 'station_log'));
  await expect(page.getByTestId('report-out')).toContainText(`STATION LOG ${ME} ${today} TO ${today}`);
  await page.keyboard.press(act('msg-reports', 'comtrafstat'));
  await expect(page.getByTestId('report-out')).toContainText(`COMTRAFSTAT ${ME}`);
  await page.keyboard.press(act('msg-reports', 'export'));
  await expect(page.getByTestId('help-line')).toContainText(words('do-report-export.done', { file: `comtrafstat-${today}-${today}.txt`, folder: '', bytes: '', practice: '' }));
  await page.getByTestId(actionId('msg-reports', 'comtrafsum')).click();
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
  await expect(page.getByTestId('f-subject')).toHaveValue(`COMTRAFICSUM ${today} TO ${today}`);
  await expect(page.getByTestId('f-text')).toHaveValue(/^RECEIVED {2}Z \d+ .*\nPENDING ACTION NOW \d+\n$/s);
  await expect(page.getByTestId('help-line')).toContainText(words('reports-say-draft', { note: '' }).split('. ')[0]);
  const after = (await line(API, { cmd: 'list', dir: 'out', limit: '1000' })).messages as unknown[];
  expect(after.length).toBe(before.length);
});

test('RESENDS on the real core: real rows; s and A send by request id after a y; d drops; EMCON refuses now', CONTROLLER, async ({ page }) => {
  await needsController();
  // Requests left open by an earlier run on this core are dropped first, so A names only this run's.
  const old = await line(API, { cmd: 'parts_queue', limit: '1000' });
  for (const r of old.rows as { request: string; state: string }[]) {
    if (['WAIT', 'HELD-EMCON', 'FLAGGED'].includes(r.state)) await line(API, { cmd: 'parts_queue_drop', request: r.request });
  }
  await cards();
  // AAM491 sends the parts of a practice tape; AAM492 asks for parts 2 3, then for part 1.
  await sendParts(TAG, 3);
  const r23 = await peerSends(`PNA PARTS REQUEST TAPE ${TAG}\nMISSING 2 3\nEND REQUEST`);
  const r1 = await peerSends(`PNA PARTS REQUEST TAPE ${TAG}\nMISSING 1\nEND REQUEST`);
  await expect.poll(async () => (await queueRow(r1))?.state).toBe('WAIT');
  expect((await queueRow(r23))?.state).toBe('WAIT');

  await station(page, 'RESENDS');
  const row = (id: string) => page.locator(`[data-testid^="resends-row-"][data-id="${id}"]`);
  await expect(row(r23)).toContainText(`tape ${TAG}`);
  await expect(row(r23)).toContainText(resendState('WAIT'));

  // s on the part-1 request, by click and a keyboard y.
  await row(r1).click();
  await page.getByTestId(actionId('resends', 'send')).click();
  await yes(page, new RegExp(literal(routeWords() + words('resends-acts.send-resend', { row: rowWords('1'), request: r1 }))));
  await expect(page.getByTestId('help-line')).toHaveText(`${words('resends-acts.result', { what: words('resends-acts.what-request', { request: r1 }), sends: 1, stations: 1 })}. ${words('confirm.handed-to-controller')}`, { timeout: AIR_MS });
  await expect(row(r1)).toContainText(resendState('SENT'));

  // A names exactly the other request, then sends it by id.
  const ids = (port: number, dir: string) => line(port, { cmd: 'list', dir, include_processed: 'Y', limit: '500' }).then((l) => (l.messages as { id: string }[]).map((m) => m.id));
  const before = new Set(await ids(API, 'out'));
  await page.keyboard.press(act('resends', 'send-all'));
  const named = words('resends-acts.all-named', { n: 1, list: words('resends-acts.all-row', { request: r23, row: rowWords('2 3') }), more: '' });
  await yes(page, new RegExp(literal(words('resends-acts.all-head-all', { sends: 2, named }))));
  // Two sends, so the screen says after each that the controller has it.
  await expect(page.getByTestId('help-line')).toContainText(`${words('resends-acts.all-done', { sent: 2, held: '' })}. ${words('confirm.handed-to-controller')}`, { timeout: AIR_MS });
  await expect(row(r23)).toContainText(resendState('SENT'));
  // One transmitter on the air at a time: the other station sends again once it has heard both.
  await expect.poll(async () => {
    const heard = new Set(await ids(PEER_API, 'in'));
    return (await ids(API, 'out')).filter((id) => !before.has(id) && heard.has(id)).length;
  }, { timeout: AIR_MS }).toBeGreaterThanOrEqual(2);

  // d: a new request for part 2 (sent once: it waits), dropped after a y.
  const again = await peerSends(`PNA PARTS REQUEST TAPE ${TAG}\nMISSING 2\nEND REQUEST`);
  await page.keyboard.press(act('resends', 'again'));
  await expect(row(again)).toContainText(resendState('WAIT'));
  await row(again).click();
  await page.keyboard.press(act('resends', 'drop'));
  // W2 review N6: the question names the part the core drops, read from the real queue.
  const drop = words('resends-acts.drop-line', { parts: 'part 2', what: `tape ${TAG}`, station: PEER, request: again, words: 'part 2 waiting', verb: 'it is' });
  await yes(page, new RegExp(literal(words('resends-acts.drop-title', { row: rowWords('2') }) + drop)));
  await expect(row(again)).toContainText(resendState('DROPPED'));
  expect((await queueRow(again))?.state).toBe('DROPPED');
  // Coordinator ruling on W3, point 3: d names parts from parts_list, each part's own state.
  // Its shape on the real core: requests[{id, from, kind, tag, missing, states}], states per part.
  const pl = await line(API, { cmd: 'parts_list', all: 'Y' });
  expect(Object.keys(pl).sort()).toEqual(['hold_s', 'ok', 'requests', 'sets', 'store_mode']);
  const mine = (pl.requests as { id: string; from: string; kind: string; tag: string; missing: number[]; states: string[] }[]).find((x) => x.id === again)!;
  expect(mine).toEqual({ id: again, from: PEER, kind: 'tape', tag: TAG, missing: [2], states: ['dropped'] });
  expect((pl.requests as { id: string; states: string[] }[]).find((x) => x.id === r23)!.states).toEqual(['sent', 'sent']);

  // EMCON: a send now is refused before any question; at the net slot the core says no net is scheduled.
  const more = await peerSends(`PNA PARTS REQUEST TAPE ${TAG}\nMISSING 3\nEND REQUEST`);
  await line(API, { cmd: 'emcon', on: 'Y' });
  try {
    await page.keyboard.press(act('resends', 'again'));
    await expect(row(more)).toContainText(resendState('HELD-EMCON'));
    await row(more).click();
    await page.keyboard.press(act('resends', 'send'));
    await expect(page.getByTestId('help-line')).toContainText('not sent: radio silence (EMCON) is on');
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await page.keyboard.press(act('resends', 'when-net'));
    await page.keyboard.press(act('resends', 'send'));
    await yes(page, words('resends-acts.when-net', { net: words('resends.next-to-sit') }).split(';')[0]);
    await expect(page.getByTestId('help-line')).toContainText('no net is scheduled');
    expect((await queueRow(more))?.state).toBe('HELD-EMCON');
  } finally {
    await releaseEmcon();
    await line(API, { cmd: 'parts_queue_drop', request: more });
  }
});
