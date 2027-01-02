/**
 * Key tapes from the page on the real core: a tape made here at run time is loaded, used for one message, and wiped;
 * a wrong tape is refused. No key is in this file, and only yes or no about a key reaches a report.
 */
import { randomBytes } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, compose, CONTROLLER, fkey, ids, knowPeer, letters, line, needsController, open, PEER, PEER_API,
  releaseEmcon, screenKey, tape, words, yes,
} from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair or the stand, not a fresh core');

const held = async (port: number): Promise<string[]> =>
  ((await line(port, { cmd: 'keys_list' })).keys as { indicator: string }[]).map((k) => k.indicator).sort();

async function keysScreen(page: Page): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('KEYS'));
  await expect(page.getByTestId('screen-id')).toHaveText('KEYS');
}

/** The question that takes a typed word and Enter before its y. */
async function typedYes(page: Page, word: string): Promise<void> {
  await expect(page.getByTestId('confirm')).toBeFocused();
  await page.waitForTimeout(400);
  await page.keyboard.type(word);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('confirm-typed')).toHaveAttribute('data-done', 'true');
  await yes(page);
}

/** KEYS: load, the tape's text put in the masked box, LOAD typed, y. */
async function load(page: Page, text: string): Promise<void> {
  await page.keyboard.press(act('keys', 'load'));
  await expect(page.getByTestId('f-tape')).toBeFocused();
  await page.keyboard.insertText(text);
  await page.keyboard.press(act('keys', 'tape-load'));
  await typedYes(page, 'LOAD');
}

/** KEYS: zeroize, the tape's letters, typed again, y. */
async function wipe(page: Page, id: string): Promise<void> {
  await page.keyboard.press(act('keys', 'zeroize'));
  await page.getByTestId('f-tape').fill(id);
  await page.keyboard.press(act('keys', 'tape-zeroize'));
  await typedYes(page, id);
}

test('KEYS on the real core: a wrong tape is refused with its reason, a good one loads and is wiped', async ({ page }) => {
  const id = letters();
  const before = await held(API);
  const good = tape(id);
  await keysScreen(page);
  const help = page.getByTestId('help-line');
  // core docs/crypto.md, Key tapes: "A tape is plain text with a SHA-256 check at the end."
  // Fails without the check_end of parse_tape (core src/keys.cpp).
  const at = good.indexOf('\nend ') - 1; // the last digit of the key
  await load(page, good.slice(0, at) + (good[at] === '0' ? '1' : '0') + good.slice(at + 1));
  await expect(help).toContainText('the end check does not match');
  expect(await held(API)).toEqual(before);
  // A key of the wrong length is refused and named. Fails without the 64-digit test of read_key_line.
  await load(page, tape(id, randomBytes(32).toString('hex').slice(1)));
  await expect(help).toContainText(`key ${id}01: the key is not 64 hex digits`);
  expect(await held(API)).toEqual(before);
  // The counter-proof, and load and wipe themselves. core docs/api.md, Net keys: "`key_import {text}`: loads a
  // key tape" and "`key_zeroize {which}`: wipes one key (`QXR01`) or a whole tape (`QXR`)."
  await load(page, good);
  await expect.poll(() => held(API)).toEqual([...before, `${id}01`].sort());
  // The head of the screen is the core's: the keys held, today's, the cipher, the station and the published keys.
  await expect(page.getByTestId('keys-tape')).toContainText(`${id}01`);
  await expect(page.getByTestId('keys-tape')).toContainText('T1 TEST');
  const rally = (await line(API, { cmd: 'rally_status' })) as { ok: boolean; fingerprint?: string; keys_now?: { indicator: string }[] };
  expect(rally.ok).toBe(true);
  expect(rally.keys_now!.map((k) => k.indicator)).toContain(`${id}01`);
  await expect(page.getByTestId('keys-rally')).toContainText(rally.fingerprint!);
  await expect(page.getByTestId('keys-now')).toContainText(`${id}01`);
  const cipher = await line(API, { cmd: 'cipher_status' });
  await expect(page.getByTestId('keys-cipher')).toContainText(String(cipher.name));
  const published = ((await line(API, { cmd: 'keys_list' })).published ?? []) as { indicator: string }[];
  await expect(page.getByTestId('keys-published')).toHaveCount(published.length ? 1 : 0);
  for (const k of published) await expect(page.getByTestId('keys-published')).toContainText(k.indicator);
  await wipe(page, id);
  await expect.poll(() => held(API)).toEqual(before);
  await expect(page.getByTestId('keys-tape')).not.toContainText(`${id}01`);
});

test('a loaded key enciphers one message that the other station reads; wiped, the next send is refused', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  expect(await held(API), 'no key of an earlier run, so the send takes this tape\'s').toEqual([]);
  const id = letters();
  const text = tape(id);
  const mark = `T1 ENCIPHERED ${id}`;
  const out = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((x) => !out.includes(x));
  // Compose, with the codress procedure of the free text template.
  const write = async () => {
    await compose(page);
    await page.getByTestId('f-template').selectOption('FREE_FORM');
    await page.getByTestId('f-procedure').selectOption('ACP127_CODRESS');
    await page.getByTestId('f-to_station').fill(PEER);
    await page.getByTestId('f-text').fill(mark);
    await page.keyboard.press(act('compose', 'send'));
  };
  try {
    await keysScreen(page);
    await load(page, text);
    await expect.poll(() => held(API)).toEqual([`${id}01`]);
    const imported = await line(PEER_API, { cmd: 'key_import', text });
    expect(imported.ok, String(imported.error)).toBe(true);

    // core docs/crypto.md, Codress: a message "in the cipher, under your net's key". Fails if the core sends
    // it in the clear or under no key (api_server.cpp compose_send, send_key_for).
    await write();
    await yes(page);
    await expect.poll(async () => (await added()).length).toBe(1);
    const [msg] = await added();
    await expect.poll(async () => (await ids(PEER_API, 'in')).includes(msg!), { timeout: AIR_MS }).toBe(true);
    const read = await line(PEER_API, { cmd: 'parse_traffic', id: msg! });
    expect(read).toMatchObject({ codress: true, codress_key: `${id}01`, deciphered: true });
    expect(String(read.text)).toContain(mark);

    await keysScreen(page);
    await wipe(page, id);
    await expect.poll(() => held(API)).toEqual([]);
    // core docs/crypto.md, Codress: "With no key for today, codress isn't offered." Fails without
    // codress_why_not in compose_check (core src/compose.cpp).
    await write();
    await expect(page.getByTestId('help-line')).toContainText('no key for today is loaded on this station', { timeout: AIR_MS });
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(await added()).toEqual([msg]);
  } finally {
    await line(API, { cmd: 'key_zeroize', which: id });
    await line(PEER_API, { cmd: 'key_zeroize', which: id });
  }
});

/** The stand works a service with a published key; the pair has none, so there the line is not drawn (the first test). */
test('KEYS names each published key that the core lists, with its service', CONTROLLER, async ({ page }) => {
  await needsController();
  type Published = { indicator: string; service: string; check: string };
  const published = ((await line(API, { cmd: 'keys_list' })).published ?? []) as Published[];
  expect(published.length, 'the stand works a service with a published key').toBeGreaterThan(0);
  for (const k of published) expect(k.indicator, 'a published key has an indicator').toMatch(/\S/);
  await keysScreen(page);
  await expect(page.getByTestId('keys-published')).toHaveText(words('keys-published', {
    keys: published.map((k) => words('keys-published.one', { indicator: k.indicator, service: k.service, check: k.check })).join(', '),
  }));
});

/** The other station's card, loaded from its text: no message and no air. The mark comes off again. */
test('KEYS: the other station is accepted as keymaster with the fingerprint typed and how it was checked', async ({ page }) => {
  const card = (await line(PEER_API, { cmd: 'station_card' })) as unknown as { station: string; fingerprint: string; card: string };
  expect(await line(API, { cmd: 'card_import', text: card.card, source: 'T1' })).toMatchObject({ ok: true });
  const accepted = async () => ((await line(API, { cmd: 'keymaster_list' })).accepted as { station: string }[]).map((k) => k.station);
  try {
    await keysScreen(page);
    await page.getByTestId('keys-list').locator(`[data-id="card-${card.station}"]`).click();
    await page.keyboard.press(act('keys', 'accept'));
    await expect(page.getByTestId('f-fingerprint')).toBeFocused();
    await page.keyboard.type(card.fingerprint);
    await page.getByTestId('f-how').selectOption('in person');
    expect(await accepted()).not.toContain(card.station);
    await page.keyboard.press(act('keys', 'accept-go'));
    await yes(page, card.station);
    await expect.poll(accepted).toContain(card.station);
    // core docs/api.md, keymaster_accept: "`how` is `by voice` or `in person`, for the log".
    const log = (await line(API, { cmd: 'log', stream: 'app', limit: '50' })).events as { text: string }[];
    expect(log.map((e) => e.text).join('\n')).toContain(`accepted ${card.station} as a keymaster after a check in person`);
  } finally {
    await line(API, { cmd: 'keymaster_refuse', station: card.station });
  }
});
