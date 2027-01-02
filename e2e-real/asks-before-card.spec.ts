// A resend request that comes before the station card of its sender (mARScom-apps#78), on the real
// page and the real core of the pair stand.
//
// 1. The other station asks for a part of a tape that this station sent it. This station holds no
//    card of it, so the core cannot check the signature: parts_queue lists the request in
//    unchecked_rows with why "no_card" (apps appliance/src/api_server.cpp write_unchecked_rows) and
//    not in its rows.
// 2. RESENDS shows it below the queue: who says it asks, that the name is not proven, why it waits
//    and what to do (web src/screens/resends/Resends.tsx, the resends-unchecked block). Each sentence
//    is found by its test id and its text id, not by the words of one language.
// 3. s on it sends nothing and asks nothing: the help line says why (resends.unchecked.no-send).
// 4. The card comes over the air and the operator loads and checks it. The request is now a row of
//    the queue that waits for the operator (WAIT), and still nothing goes by itself.
// 5. Only the operator's s and y send the part, once.
//
// Needs a station controller (the station tree's tests/rt_stand.py, GALE_REAL_MODE=stand), as
// compose-resends.spec.ts: the last step is a send that the screen confirms. On a loopback pair the
// test is skipped with the reason.
//
// Needs a fresh stand: a pair on which this station holds no card of the other station. The core
// has no command that takes a card away (api_server.cpp kCmds: card_import, cards_list, card_check,
// card_send, card_keymaster), and a spec here cannot start a pair of its own (the stand is started
// outside Playwright, operator/tools/agent_walk.py run_real_core_phase: rt_stand.Stand(...).up()).
// A stand that already holds the card (bundle.spec.ts, compose-resends.spec.ts and others load
// cards) fails this test at once with that reason; it is never skipped.
import { existsSync, readFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, CONTROLLER, fkey, knowPeer, line, ME, needsController, open, operatorY, PEER, PEER_API,
  releaseEmcon, screenKey, send, SERVICE, yes,
} from './core';

type Out = { id: string; to: string; state: string; service: string; body: string };
type Row = { request: string; tag: string; station: string; state: string; name_unproven?: boolean };
type Unchecked = { request: string; station: string; signer: string; tag: string; parts: string; why: string; reason: string };

// The player writes its record with the first burst: no file yet is no burst. Any other read error fails.
const bursts = (): number | null => {
  const f = process.env.GALE_APLAY;
  if (!f) return null;
  return existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter((l) => l.includes('"start"')).length : 0;
};

async function oneService(): Promise<void> {
  const r = await line(API, { cmd: 'settings_set', key: 'services', value: SERVICE, confirm: 'Y' });
  expect(r.ok, String(r.error)).toBe(true);
}

const queue = async () => line(API, { cmd: 'parts_queue' });
const rowOf = async (tag: string): Promise<Row | undefined> =>
  ((await queue()).rows as Row[] | undefined ?? []).find((r) => r.tag === tag && r.station === PEER);
const uncheckedOf = async (tag: string): Promise<Unchecked | undefined> =>
  ((await queue()).unchecked_rows as Unchecked[] | undefined ?? []).find((r) => r.tag === tag);

const get = async (id: string) => ((await line(API, { cmd: 'get', id })).messages as Out[])[0];

/** This station's sent messages that carry the part of tape `tag`: the resend, once it goes. */
const partsOut = async (tag: string, before: string[]): Promise<Out[]> => {
  const ids = ((await line(API, { cmd: 'list', dir: 'out', limit: '500' })).messages as Out[])
    .map((m) => m.id).filter((id) => !before.includes(id));
  const mine: Out[] = [];
  for (const id of ids) {
    const m = await get(id);
    if (m?.body?.includes(`PNA TAPE ${tag}`)) mine.push({ ...m, id });
  }
  return mine;
};

/** The other station's card on the air, then this operator loads it and checks it by voice. */
async function peerCardComes(): Promise<void> {
  const card = await line(PEER_API, { cmd: 'station_card' });
  const sent = await line(PEER_API, { cmd: 'card_send', to: ME, service: SERVICE });
  expect(sent.ok, String(sent.error)).toBe(true);
  const id = String(sent.id);
  await operatorY(PEER_API, id);
  await expect.poll(async () => (await line(API, { cmd: 'get', id })).ok, { timeout: AIR_MS }).toBe(true);
  const got = await line(API, { cmd: 'card_import', id });
  expect(got.ok, String(got.error)).toBe(true);
  expect(got).toMatchObject({ station: PEER, fingerprint: card.fingerprint });
  const checked = await line(API, { cmd: 'card_check', station: PEER, fingerprint: String(card.fingerprint), keymaster: 'N' });
  expect(checked.ok, String(checked.error)).toBe(true);
}

/** ArrowDown until the element says it is selected (the screen's own data-selected or aria-selected). */
async function select(page: Page, el: ReturnType<Page['locator']>, attr: 'data-selected' | 'aria-selected'): Promise<number> {
  let downs = 0;
  while ((await el.getAttribute(attr)) !== 'true' && downs < 20) {
    await page.keyboard.press('ArrowDown');
    downs += 1;
  }
  await expect(el).toHaveAttribute(attr, 'true');
  return downs;
}

test('RESENDS: a request before the card waits unchecked, then waits for the operator', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await oneService();

  // The test's own input: a pair where this station holds no card of the other one.
  const cards = ((await line(API, { cmd: 'cards_list' })).cards as { station: string }[] | undefined) ?? [];
  if (cards.some((c) => c.station === PEER))
    throw new Error(`${ME} already holds the station card of ${PEER}: this test needs a pair that has not exchanged cards ` +
      '(run it first on a new stand; the core cannot take a card away)');

  const tag = `LATE${randomInt(1000, 10000)}`;
  await knowPeer();
  const back = await line(PEER_API, { cmd: 'book_put', name: ME, kind: 'station', call: ME, service: SERVICE });
  expect(back.ok, String(back.error)).toBe(true);
  // Our part goes to the other station, and its signed request for it comes back, before any card.
  await send(API, { template: 'FREE_FORM', service: SERVICE, routing: PEER, to: PEER,
    text: `PART 1 OF 2 PNA TAPE ${tag}\nPRACTICE PART LINE 1\nEND PART 1 OF 2` });
  await send(PEER_API, { template: 'FREE_FORM', service: SERVICE, routing: ME, to: ME,
    text: `PNA PARTS REQUEST TAPE ${tag}\nMISSING 1\nEND REQUEST` });

  // 1. The core: unchecked for want of the card, not a row of the queue.
  await expect.poll(async () => (await uncheckedOf(tag))?.why, { timeout: AIR_MS }).toBe('no_card');
  const u = (await uncheckedOf(tag))!;
  expect(u).toMatchObject({ station: PEER, signer: PEER, tag, parts: '1' });
  expect(await rowOf(tag)).toBeUndefined();
  const request = u.request;
  const sentBefore = ((await line(API, { cmd: 'list', dir: 'out', limit: '500' })).messages as Out[]).map((m) => m.id);
  const before = bursts();

  // 2. RESENDS shows it, with its reason and what to do.
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('RESENDS'));
  await expect(page.getByTestId('screen-id')).toHaveText('RESENDS');
  await expect(page.getByTestId('resends-unchecked-head')).toHaveAttribute('data-text-id', 'resends.unchecked.head');
  const waiting = page.locator(`[data-testid="resends-unchecked-row"][data-id="${request}"]`);
  await expect(waiting).toBeVisible({ timeout: AIR_MS });
  const asks = waiting.getByTestId('resends-unchecked-asks');
  const why = waiting.getByTestId('resends-unchecked-why');
  await expect(asks).toHaveAttribute('data-text-id', 'resends.unchecked.asks');
  await expect(asks).toContainText(PEER);
  await expect(asks).toContainText(tag);
  // no-card: the reason (no card of the signer is held) and what to do (get, load and check the card).
  await expect(why).toHaveAttribute('data-text-id', 'resends.unchecked.no-card');
  await expect(why).toContainText(PEER);
  await expect(page.locator(`[data-testid^="resends-row-"][data-id="${request}"]`)).toHaveCount(0);
  console.log(`[unchecked] READS: ${await waiting.innerText()}`);

  // 3. s on it: no question, nothing sent, the help line says why.
  const downs = await select(page, waiting, 'data-selected');
  await page.keyboard.press(act('resends', 'send'));
  await expect(page.getByTestId('help-line')).toHaveAttribute('data-text-id', 'resends.unchecked.no-send');
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  console.log(`[unchecked] TYPES: ${fkey('layer-station')}, ${screenKey('RESENDS')}, ArrowDown x${downs}, ${act('resends', 'send')}`);
  await page.waitForTimeout(3000);
  expect(await partsOut(tag, sentBefore)).toEqual([]);
  expect((await uncheckedOf(tag))?.request).toBe(request);

  // 4. The card comes: the request waits in the queue for the operator, and nothing goes by itself.
  await peerCardComes();
  await page.keyboard.press(act('resends', 'again'));
  const mine = page.locator(`[data-testid^="resends-row-"][data-id="${request}"]`);
  await expect(mine).toBeVisible({ timeout: AIR_MS });
  // The row's own state, read from the row (MsgList data-state: the core's state, lower case).
  await expect(mine).toHaveAttribute('data-state', 'wait');
  await expect(waiting).toHaveCount(0);
  expect(await uncheckedOf(tag)).toBeUndefined();
  expect(await rowOf(tag)).toMatchObject({ request, state: 'WAIT', name_unproven: false });
  await page.waitForTimeout(5000);
  expect(await partsOut(tag, sentBefore)).toEqual([]);
  expect((await rowOf(tag))?.state).toBe('WAIT');
  if (before !== null) expect(bursts()).toBe(before);
  console.log(`[card came] READS the row: ${await mine.innerText()}`);

  // 5. The operator's s and y: the part goes, once, to the station that asked.
  await select(page, mine, 'aria-selected');
  await page.keyboard.press(act('resends', 'send'));
  const q = page.getByTestId('confirm');
  await expect(q).toBeFocused({ timeout: AIR_MS });
  await expect(q).toContainText(tag);
  await yes(page);
  await expect.poll(async () => (await rowOf(tag))?.state, { timeout: AIR_MS }).not.toBe('WAIT');
  await expect.poll(async () => (await partsOut(tag, sentBefore)).length, { timeout: AIR_MS }).toBe(1);
  const m = (await partsOut(tag, sentBefore))[0];
  expect(m).toMatchObject({ to: PEER, service: SERVICE });
  expect(m.body).toContain('PRACTICE PART LINE 1');
  console.log(`[sent] CORE: request ${request} is ${(await rowOf(tag))!.state}; one part ${m.id} to ${m.to}; bursts ${before} -> ${bursts()}`);
  if (before !== null) expect(bursts()!).toBeGreaterThan(before);
});
