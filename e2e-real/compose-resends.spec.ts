// The operator's keys on the real page: COMPOSE to ALL, COMPOSE to a station that is not in the
// Station book, and one resend in RESENDS ("s", not "send all") of a part that the other station
// asked for by a request it sent on the air. Each is proven with one service on and with two.
//
// Needs a station controller (the station tree's tests/rt_stand.py, GALE_REAL_MODE=stand); a
// loopback pair has none, and the tests are then skipped. With GALE_APLAY (this station's player
// record of the stand) each test also shows that a burst was played for the simulated radio.
import { existsSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, fkey, knowPeer, line, ME, needsController, open, operatorY, pattern, PEER, PEER_API,
  releaseEmcon, screenKey, send, SERVICE, yes,
} from './core';

/** A second service of the stand, for the run with two on. */
const SECOND = 'amars';
const NOT_IN_BOOK = 'QQ9NEW7';

type Out = { id: string; to: string; state: string; service: string; body: string };
const get = async (id: string) => ((await line(API, { cmd: 'get', id })).messages as Out[])[0];
// The player writes its record with the first burst: no file yet is no burst. Any other read error fails.
const bursts = (): number | null => {
  const f = process.env.GALE_APLAY;
  if (!f) return null;
  return existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('"start"')).length : 0;
};

async function services(on: string[]): Promise<void> {
  const r = await line(API, { cmd: 'settings_set', key: 'services', value: on.join(','), confirm: 'Y' });
  expect(r.ok, String(r.error)).toBe(true);
  const list = (await line(API, { cmd: 'services_list' })).services as { service: string; worked: boolean }[];
  expect(list.filter((s) => s.worked).map((s) => s.service).sort()).toEqual([...on].sort());
}

/** The question, its text in the log, then the y. */
async function answer(page: Page, what: string): Promise<string> {
  const q = page.getByTestId('confirm');
  await expect(q).toBeFocused({ timeout: AIR_MS });
  const text = await q.innerText();
  console.log(`[${what}] READS the question:\n${text}`);
  await yes(page);
  return text;
}

async function compose(page: Page, what: string, to: string, two: boolean): Promise<void> {
  const before = bursts();
  await open(page);
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await page.keyboard.type(to);
  // The service field is there when both lists have answered: a Tab before that goes past it.
  if (two) await expect(page.getByTestId('shown')).toHaveAttribute('data-lists', 'read', { timeout: AIR_MS });
  await page.keyboard.press('Tab');
  if (two) {
    // A station the book does not hold, with two services on: the operator picks one.
    await expect(page.getByTestId('f-service')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('f-service')).toHaveValue(SERVICE);
    await page.keyboard.press('Tab');
  }
  await expect(page.getByTestId('f-subject')).toBeFocused();
  await page.keyboard.type('PROOF CHECK IN');
  await page.keyboard.press('Tab');
  await page.keyboard.type('ALL WELL HERE');
  console.log(`[${what}] TYPES: ${fkey('compose')}, ${to}, Tab, ${two ? 'ArrowDown (the service), Tab, ' : ''}subject, Tab, text, ${act('compose', 'send')}, y`);
  // As a person does: the page refuses a send while the form for the service loads, and says so.
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready', { timeout: AIR_MS });
  await page.keyboard.press(act('compose', 'send'));
  const question = await answer(page, what);
  expect(question).toContain(`service ${SERVICE.toUpperCase()}`);
  const help = page.getByTestId('help-line');
  await expect(help).toContainText(pattern('compose-note-queued', { id: new RegExp(`${ME}-\\d+`), to }), { timeout: AIR_MS });
  const said = (await help.textContent())!;
  const id = said.match(new RegExp(`${ME}-\\d+`))![0];
  console.log(`[${what}] READS: ${said}`);
  await expect.poll(async () => (await get(id)).state, { timeout: AIR_MS }).toMatch(/^(sent|acked|unacked)$/);
  const m = await get(id);
  console.log(`[${what}] CORE: ${id} to ${m.to}, service ${m.service}, state ${m.state}; bursts ${before} -> ${bursts()}`);
  expect(m).toMatchObject({ to, service: SERVICE });
  if (before !== null) expect(bursts()!).toBeGreaterThan(before);
}

/** As an operator does it: card_send on the air, card_import of the message that came in, card_check by voice. */
async function cardOver(from: number, fromCall: string, to: number, toCall: string): Promise<void> {
  const card = await line(from, { cmd: 'station_card' });
  const sent = await line(from, { cmd: 'card_send', to: toCall, service: SERVICE });
  expect(sent.ok, String(sent.error)).toBe(true);
  const id = String(sent.id);
  await operatorY(from, id);
  await expect.poll(async () => (await line(to, { cmd: 'get', id })).ok, { timeout: AIR_MS }).toBe(true);
  const got = await line(to, { cmd: 'card_import', id });
  expect(got.ok, String(got.error)).toBe(true);
  expect(got).toMatchObject({ station: fromCall, fingerprint: card.fingerprint });
  const checked = await line(to, { cmd: 'card_check', station: fromCall, fingerprint: String(card.fingerprint), keymaster: 'N' });
  expect(checked.ok, String(checked.error)).toBe(true);
}

async function resend(page: Page, what: string, tag: string): Promise<void> {
  // Each station holds the other's station card: a request is served only when its signature checks.
  await knowPeer();
  const back = await line(PEER_API, { cmd: 'book_put', name: ME, kind: 'station', call: ME, service: SERVICE });
  expect(back.ok, String(back.error)).toBe(true);
  await cardOver(PEER_API, PEER, API, ME);
  await cardOver(API, ME, PEER_API, PEER);
  // By the air, both ways: our part goes to the other station, and its request for it comes back.
  await send(API, { template: 'FREE_FORM', service: SERVICE, routing: PEER, to: PEER,
    text: `PART 1 OF 2 PNA TAPE ${tag}\nPRACTICE PART LINE 1\nEND PART 1 OF 2` });
  await send(PEER_API, { template: 'FREE_FORM', service: SERVICE, routing: ME, to: ME,
    text: `PNA PARTS REQUEST TAPE ${tag}\nMISSING 1\nEND REQUEST` });
  type Row = { request: string; tag: string; station: string; state: string };
  const row = async () => ((await line(API, { cmd: 'parts_queue' })).rows as Row[]).find((r) => r.tag === tag && r.station === PEER);
  await expect.poll(async () => (await row())?.state, { timeout: AIR_MS }).toBe('WAIT');
  const request = (await row())!.request;
  const sentBefore = ((await line(API, { cmd: 'list', dir: 'out', limit: '200' })).messages as Out[]).map((m) => m.id);
  const before = bursts();

  await open(page);
  // RESENDS is in the station layer: its key works after the layer key.
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('RESENDS'));
  await expect(page.getByTestId('screen-id')).toHaveText('RESENDS');
  const mine = page.locator(`[data-testid^="resends-row-"][data-id="${request}"]`);
  await expect(mine).toBeVisible({ timeout: AIR_MS });
  console.log(`[${what}] READS the row: ${await mine.innerText()}`);
  let downs = 0;
  do {
    await page.keyboard.press('ArrowDown');
    downs += 1;
  } while ((await mine.getAttribute('aria-selected')) !== 'true' && downs < 10);
  await expect(mine).toHaveAttribute('aria-selected', 'true');
  console.log(`[${what}] TYPES: ${fkey('layer-station')}, ${screenKey('RESENDS')}, ArrowDown x${downs}, ${act('resends', 'send')}, y`);
  await page.keyboard.press(act('resends', 'send'));
  const question = await answer(page, what);
  expect(question).toContain(tag);
  expect(question).toContain(`service ${SERVICE.toUpperCase()}`);
  await expect.poll(async () => (await row())?.state, { timeout: AIR_MS }).not.toBe('WAIT');
  const part = async () => ((await line(API, { cmd: 'list', dir: 'out', limit: '200' })).messages as Out[])
    .filter((m) => !sentBefore.includes(m.id));
  await expect.poll(async () => (await part()).length, { timeout: AIR_MS }).toBe(1);
  const id = (await part())[0].id;
  await expect.poll(async () => (await get(id)).state, { timeout: AIR_MS }).toMatch(/^(sent|acked|unacked)$/);
  const m = await get(id);
  expect(m).toMatchObject({ to: PEER, service: SERVICE });
  expect(m.body).toContain('PRACTICE PART LINE 1');
  console.log(`[${what}] READS: ${await page.getByTestId('help-line').textContent()}\n[${what}] READS the row: ${await mine.innerText()}`);
  console.log(`[${what}] CORE: request ${request} is ${(await row())!.state}; one new message ${id} to ${m.to}, service ${m.service}, state ${m.state}; bursts ${before} -> ${bursts()}`);
  if (before !== null) expect(bursts()!).toBeGreaterThan(before);
}

for (const on of [[SERVICE], [SERVICE, SECOND]]) {
  const n = on.length === 1 ? 'one service on' : 'two services on';
  test.describe(n, () => {
    test.beforeEach(async () => {
      await needsController();
      await releaseEmcon();
      await services(on);
    });
    test(`COMPOSE to ALL, ${n}`, CONTROLLER, async ({ page }) => {
      await compose(page, `ALL, ${n}`, 'ALL', on.length > 1);
    });
    test(`COMPOSE to a station not in the book, ${n}`, CONTROLLER, async ({ page }) => {
      await compose(page, `not in book, ${n}`, NOT_IN_BOOK, on.length > 1);
    });
    test(`RESENDS sends one request, ${n}`, CONTROLLER, async ({ page }) => {
      await resend(page, `resend, ${n}`, on.length === 1 ? 'TEST0901' : 'TEST0902');
    });
  });
}
