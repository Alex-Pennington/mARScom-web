/**
 * Radio silence on the real core, read from the simulated radio's own record: nothing starts under EMCON. Station A
 * of the controller stand keys through the real gale-key, which writes each change of its fake PTT port to gk/ptt.fake
 * (mARScom-station tools/gale_key.py). A send and a send again under EMCON add no key; after the release the same
 * message keys once on the operator's y. Each count is of the whole record, so a key that came late from an earlier
 * attempt shows as one key too many.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { actionId, AIR_MS, API, CONTROLLER, line, needsController, open, outState, PEER, releaseEmcon, screenKey, send, SERVICE, words, yes } from './core';

const systemctl = (...args: string[]): string => execFileSync('systemctl', ['--user', ...args], { encoding: 'utf8' });

/** gale-key's fake PTT port of station A: in the folder that the stand runs station A's controller in. */
function pttRecord(): string {
  const units = systemctl('list-units', 'gale-rt-*-a-rx.service', '--plain', '--no-legend').trim().split('\n').map((l) => l.trim().split(/\s+/)[0]!);
  const files = units
    .map((u) => join(systemctl('show', '-p', 'WorkingDirectory', '--value', u).trim(), 'gk', 'ptt.fake'))
    .filter((f) => existsSync(f));
  expect(files, 'one stand, with its PTT record').toHaveLength(1);
  return files[0]!;
}

/** How often station A's PTT went on: each rise of RTS or DTR in the record. */
function keys(record: string): number {
  let high = false;
  let n = 0;
  for (const l of readFileSync(record, 'utf8').split('\n')) {
    if (!l.trim()) continue;
    const r = JSON.parse(l) as { rts: number; dtr: number };
    const now = Boolean(r.rts || r.dtr);
    if (now && !high) n += 1;
    high = now;
  }
  return n;
}

const state = async (id: string): Promise<string> =>
  String(((await line(API, { cmd: 'get', id })).messages as { state?: string }[] | undefined)?.[0]?.state);

/** The operator's y under EMCON, asked of the core as the screen asks it: refused, so there is no question. */
async function noQuestion(id: string): Promise<void> {
  const p = await line(API, { cmd: 'key_prepare', msg_id: id });
  expect(p.ok, JSON.stringify(p)).toBe(false);
}

/** MSG-OUTBOX's send again for a written message, and the y. */
async function sendOnScreen(page: Page, id: string): Promise<void> {
  await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
  await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
  await yes(page, words('ask-keywritten.title', { id }));
}

test('EMCON on the real core: a send and a send again key nothing; after the release the same message keys on the y', CONTROLLER, async ({ page }) => {
  await needsController();
  const ptt = pttRecord();
  await line(API, { cmd: 'emcon', on: 'Y' });
  const before = keys(ptt);
  const r = await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'EMCON SEND', remarks: 'PRACTICE' });
  expect(r.ok, String(r.error)).toBe(true);
  const id = String(r.id);
  await expect.poll(() => state(id)).toBe('queued');
  await noQuestion(id);

  // The counter-proof. The release alone keys nothing; the y does, once.
  await open(page);
  await page.keyboard.press(screenKey('MSG-OUTBOX'));
  await releaseEmcon();
  await expect.poll(() => state(id), { timeout: 30_000 }).toBe('written');
  expect(keys(ptt)).toBe(before);
  await sendOnScreen(page, id);
  await expect(page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`)).toContainText(outState('SENT'), { timeout: AIR_MS });
  expect(keys(ptt)).toBe(before + 1);

  // Send again under EMCON: the core queues it and keys nothing.
  await line(API, { cmd: 'emcon', on: 'Y' });
  const again = await line(API, { cmd: 'requeue', id });
  expect(again.ok, String(again.error)).toBe(true);
  await expect.poll(() => state(id)).toBe('queued');
  await noQuestion(id);
  await releaseEmcon();
  await expect.poll(() => state(id), { timeout: 30_000 }).toBe('written');
  expect(keys(ptt)).toBe(before + 1);
  // The operator cancels it (one message at a time waits for its key) and a second message goes: when that one is
  // sent, a key that the attempts under EMCON had left would be counted.
  await line(API, { cmd: 'cancel', id });
  await send(API, { service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'EMCON AFTER', remarks: 'PRACTICE' });
  expect(keys(ptt)).toBe(before + 2);
});
