/**
 * Key tapes from the page on the real core: a tape made here at run time is loaded, used for one message, and wiped;
 * a wrong tape is refused. No key is in this file, and only yes or no about a key reaches a report.
 */
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import {
  act, AIR_MS, API, compose, CONTROLLER, fkey, ids, knowPeer, line, needsController, open, PEER, PEER_API, releaseEmcon,
  screenKey, words, yes,
} from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair or the stand, not a fresh core');

const letters = (): string => Array.from({ length: 3 }, () => String.fromCharCode(65 + randomInt(26))).join('');
const when = (ms: number): string => `${new Date(ms).toISOString().replace(/\D/g, '').slice(0, 12)}Z`;

/** A key tape as core src/keys.cpp reads it, with one key that is current now. */
function tape(id: string, hex = randomBytes(32).toString('hex')): string {
  const now = Date.now();
  const body = ['PNA KEY TAPE 1', 'net T1 TEST', `tape ${id}`, `made ${when(now)}`, 'period-hours 24',
    `key ${id}01 ${when(now - 3_600_000)} ${when(now + 82_800_000)} ${hex}`, ''].join('\n');
  return `${body}end ${createHash('sha256').update(body).digest('hex')}\n`;
}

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
  await wipe(page, id);
  await expect.poll(() => held(API)).toEqual(before);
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
