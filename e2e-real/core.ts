// Helpers for the real-core walks: one request to a core's line API, the screen opened from the
// core's own web port, and a trusted keyboard y on the open question.
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { guideLines } from '../src/guide-page.mjs';
import { key, lead, literal, pattern, words, wordsLike } from '../e2e/sheet';
import { sheet } from '../src/sheet';
import { releaseEmcon as release } from '../e2e-roundtrip/emcon';

export { lead, literal, pattern, words, wordsLike };

// Words and keys come from the sheet and the language files of the layout the built app draws.
/** A screen's key, as the sheet names it. */
export const screenKey = (id: string): string => sheet().keys.screens[id].key!;
/** The key of one action of a key table, as Playwright presses it. */
export const act = (table: string, name: string): string => key(table, name).key.replace(/^Ctrl\+/, 'Control+');
/** An action bar button's test id: it names the sheet's key. */
export const actionId = (table: string, name: string): string => `action-${key(table, name).key}`;
export const fkey = (name: string): string => sheet().keys.fkeys[name].key!;
export const inState = (s: string): string => words('in-state', { word: words(`in-state-${s}`), state: s });
export const outState = (s: string): string => words('out-state', { word: words(`out-state-${s.toLowerCase()}`), state: s });
export const prec = (letter: string): string => words('prec-word', { word: words(`prec-${letter}`), letter });

export const API = Number(process.env.GALE_API ?? 4110);
export const PEER_API = Number(process.env.GALE_PEER_API ?? 4111);
export const ME = process.env.GALE_STATION ?? 'AAM491';
export const PEER = process.env.GALE_PEER ?? 'AAM492';
/** The service the two stations work and send in. */
export const SERVICE = process.env.GALE_SERVICE ?? 'mars';

/**
 * The two stations are T1's controller stand (tests/rt_stand.py), not a loopback pair: a send goes through each
 * station's controller and keying service, over simulated air at its real speed. Nothing reaches a radio.
 */
export const STAND = process.env.GALE_REAL_MODE === 'stand';
/** How long a message may take to reach the other station: the stand's air runs in real time. */
export const AIR_MS = STAND ? 120_000 : 15_000;
/** What a send's question says of the core's route. */
/** The tests that confirm a send: they need a station controller. T1 runs them on the stand by this tag. */
export const CONTROLLER = { tag: '@controller' };
export const routeWords = (): string => words(STAND ? 'gate.controller-keys' : 'gate.loopback');
/** The core's name of the route that a standing permission stays on. */
export const ROUTE = STAND ? 'greybeard-ale station controller over STANAG 5066 SIS (frames to the outbox)' : 'loopback';

/** One request to a core's line API (one JSON object per line). */
export function line(port: number, req: Record<string, string>): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const s = net.connect(port, '127.0.0.1', () => s.write(JSON.stringify(req) + '\n'));
    let buf = '';
    s.on('data', (d) => {
      buf += d.toString();
      const n = buf.indexOf('\n');
      if (n >= 0) {
        s.end();
        resolve(JSON.parse(buf.slice(0, n)));
      }
    });
    s.on('error', reject);
  });
}

/**
 * Both stations of the pair out of EMCON, through the question each release asks: the other one has to answer. Turn
 * training off first, or it is the practice station's EMCON that is released.
 */
export async function releaseEmcon(): Promise<void> {
  for (const port of [API, PEER_API]) await release((f) => line(port, { cmd: 'emcon', ...f }));
}

/**
 * The other station in this one's Station book (and in the practice store when training is on), in the service: an
 * address the book does not hold has no service, and a send to it waits for the operator's pick (screens/compose).
 */
export async function knowPeer(): Promise<void> {
  const r = await line(API, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: SERVICE });
  if (!r.ok) throw new Error(`book_put ${PEER}: ${String(r.error)}`);
}

/**
 * Skips the test, with the reason in the report, when this core has no station controller: a loopback pair has none
 * (--loopback-pair ignores --controller-socket), and the screen then refuses every send it would confirm (local.spec
 * asserts that). The core is asked, as the screen asks it, so on a stand with a controller the test runs.
 */
export async function needsController(): Promise<void> {
  // On the stand the test must run and send: a core that has lost its controller there is a failure, not a skip.
  if (STAND) return test.setTimeout(8 * 60_000);
  const r = await line(API, { cmd: 'key_cancel', prepare_id: 'gale-web-probe' });
  test.skip(String(r.error ?? '').startsWith('no station controller is set up'),
    'needs a station controller: this core has none, so the screen refuses the send that this test confirms');
}

/** One held connection to a core's line API: a y is confirmed only on the connection that prepared it. */
async function held<T>(port: number, use: (ask: (req: Record<string, string>) => Promise<Record<string, unknown>>) => Promise<T>): Promise<T> {
  const s = net.connect(port, '127.0.0.1');
  let buf = '';
  let got: ((r: Record<string, unknown>) => void) | null = null;
  s.on('data', (d) => {
    buf += d.toString();
    const n = buf.indexOf('\n');
    if (n < 0 || !got) return;
    const r = JSON.parse(buf.slice(0, n)) as Record<string, unknown>;
    buf = buf.slice(n + 1);
    got(r);
  });
  try {
    await new Promise<void>((res, rej) => s.once('connect', res).once('error', rej));
    return await use((req) => new Promise((res) => {
      got = res;
      s.write(JSON.stringify(req) + '\n');
    }));
  } finally {
    s.destroy();
  }
}

/** What this station has on the air, or will key without a further act of the operator. */
async function ourTraffic(): Promise<string[]> {
  const waiting: string[] = [];
  const tx = await line(API, { cmd: 'tx_state' });
  if (tx.state !== 'off') waiting.push(`transmitter ${String(tx.state)} ${String(tx.why ?? '')}`.trim());
  const st = await line(API, { cmd: 'status' });
  // In EMCON nothing that is queued goes.
  if (st.emcon) return waiting;
  if (Number(st.acks_waiting) > 0) waiting.push(`${String(st.acks_waiting)} ACK(s) waiting`);
  const keying = (st.keying ?? {}) as { standing?: string[]; answers_written?: number };
  if (keying.standing?.includes('machine') && keying.answers_written) waiting.push(`${keying.answers_written} answer(s) written`);
  // A written message waits for a y, except one that a standing routing grant keys. A held one is not in the queue.
  // Not counted while written: a BBS answer under the machine grant and a QSL receipt under auto_qsl. They also key
  // by themselves, but no reply of the core says which written message is one. The transmitter state shows them on air.
  const routed = keying.standing?.includes('routing') ? ((await line(API, { cmd: 'route_list' })).routed as { out_id: string }[]) : [];
  for (const m of (await line(API, { cmd: 'queue', limit: '1000' })).messages as { id: string; state: string; waiting_for_link?: boolean }[]) {
    const goes = m.state === 'sending' || (m.state === 'queued' && !m.waiting_for_link) || (m.state === 'written' && routed.some((r) => r.out_id === m.id));
    if (goes) waiting.push(`${m.id} ${m.state}`);
  }
  return waiting;
}

/**
 * Waits until this station has nothing on the air and nothing that waits for its turn, before the other station sends.
 * Two stations transmitted at once: the other one sent while this one still keyed a message, so this one could not
 * hear it. Known limit 1: a steady signal can read as free after about 6 s, so the sender's own wait is not enough.
 */
async function ourAirClear(): Promise<void> {
  await expect.poll(async () => (await ourTraffic()).join(', '), { timeout: AIR_MS, message: `${ME} still has traffic on the air or going by itself` }).toBe('');
}

/**
 * compose_send by the line API of the station on `port`, and on the stand that station's operator's y for it, as
 * its own screen asks it (core docs/api.md, key_prepare). The id of the message.
 */
export async function send(port: number, fields: Record<string, string>): Promise<string> {
  if (STAND && port === PEER_API) await ourAirClear();
  const r = await line(port, { cmd: 'compose_send', ...fields });
  expect(r.ok, String(r.error)).toBe(true);
  const id = String(r.id);
  if (STAND) await operatorY(port, id);
  return id;
}

/** The operator's y for message `id` at the station on `port`, until its controller has keyed it. */
export async function operatorY(port: number, id: string): Promise<void> {
  const state = async () => String(((await line(port, { cmd: 'get', id })).messages as { state?: string }[] | undefined)?.[0]?.state);
  await expect.poll(state, { timeout: AIR_MS }).toBe('written');
  await held(port, async (ask) => {
    let p = await ask({ cmd: 'key_prepare', msg_id: id });
    expect(p.ok, String(p.error)).toBe(true);
    for (let n = 0; n < 5; n++) {
      await new Promise((res) => setTimeout(res, 600)); // sooner than 0.5 s after the question, a y is refused
      const c = await ask({ cmd: 'key_confirm', prepare_id: String(p.prepare_id), confirm: 'Y' });
      expect(c.ok, String(c.error)).toBe(true);
      if (c.asked !== false) return;
      p = c; // the send channel moved: the core asks again
    }
    throw new Error(`key_confirm of ${id}: asked again 5 times`);
  });
  await expect.poll(state, { timeout: AIR_MS }).toBe('sent');
}

const systemctl = (...args: string[]): string => execFileSync('systemctl', ['--user', ...args], { encoding: 'utf8' });

/** gale-key's fake PTT port of station A: in the folder that the stand runs station A's controller in. */
export function pttRecord(): string {
  const units = systemctl('list-units', 'gale-rt-*-a-rx.service', '--plain', '--no-legend').trim().split('\n').map((l) => l.trim().split(/\s+/)[0]!);
  const files = units
    .map((u) => join(systemctl('show', '-p', 'WorkingDirectory', '--value', u).trim(), 'gk', 'ptt.fake'))
    .filter((f) => existsSync(f));
  expect(files, 'one stand, with its PTT record').toHaveLength(1);
  return files[0]!;
}

/** Station A's PTT as the record has it: `rises`, how often RTS or DTR went on; `high`, whether it is on now. */
export function ptt(record: string): { rises: number; high: boolean } {
  let high = false;
  let rises = 0;
  for (const l of readFileSync(record, 'utf8').split('\n')) {
    if (!l.trim()) continue;
    const r = JSON.parse(l) as { rts: number; dtr: number };
    const now = Boolean(r.rts || r.dtr);
    if (now && !high) rises += 1;
    high = now;
  }
  return { rises, high };
}

export const stateOf = async (port: number, id: string): Promise<string> =>
  String(((await line(port, { cmd: 'get', id })).messages as { state?: string }[] | undefined)?.[0]?.state);

/** The ids of a station's messages, sent (`out`) or received (`in`). */
export async function ids(port: number, dir: 'in' | 'out'): Promise<string[]> {
  const r = await line(port, { cmd: 'list', dir, include_processed: 'Y', limit: '500' });
  expect(r.ok, String(r.error)).toBe(true);
  return (r.messages as { id: string }[]).map((m) => m.id);
}

/** COMPOSE, opened and ready for typing. */
export async function compose(page: Page): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
}

/** A message from the station on `port` that the station on `to` holds: its id. */
export async function delivered(port: number, to: number, fields: Record<string, string>): Promise<string> {
  const id = await send(port, { service: SERVICE, template: 'GENADMIN_SIMPLE', ...fields });
  await expect.poll(async () => (await ids(to, 'in')).includes(id), { timeout: AIR_MS }).toBe(true);
  return id;
}

export const letters = (): string => Array.from({ length: 3 }, () => String.fromCharCode(65 + randomInt(26))).join('');

export async function yes(page: Page, text?: string | RegExp): Promise<void> {
  const q = page.getByTestId('confirm');
  // On the stand a send's question waits until the core has the message ready and the channel is quiet.
  await expect(q).toBeFocused({ timeout: STAND ? AIR_MS : 5000 });
  if (text) await expect(q).toContainText(text);
  await page.waitForTimeout(400);
  await page.keyboard.press(act('confirm', 'yes'));
  await expect(q).toHaveCount(0);
}

export async function open(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('station')).toHaveText(ME);
  await leaveCallBox(page);
}

/**
 * While a service is LISTEN ONLY for want of the station's call (the pair has none for Amateur), the start screen's
 * call box takes the keys at startup (screens/settings/Identity.tsx). Esc leaves it, as the box says, and the
 * screen letters work again. Waits for the box to take them, so no later key is typed into it.
 */
async function leaveCallBox(page: Page): Promise<void> {
  const rows = (await line(API, { cmd: 'services_list' })).services as { identity?: unknown; listen_only?: boolean }[];
  if (!rows.some((r) => r.identity && r.listen_only)) return;
  const box = page.getByTestId('f-service-call');
  await expect(box).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(box).not.toBeFocused();
}

/**
 * One connection to the core (the core 76390b1 segfaults when training is toggled while a second
 * connection makes requests: api_server.cpp:2608-2612). The page's own WebSocket goes through
 * this proxy, and `send` puts a request on that same connection, as another client's would, so a
 * training toggle never runs beside another connection's request. Register before page.goto.
 */
export async function sameConnection(page: Page): Promise<{ send: (req: Record<string, string>) => Promise<Record<string, unknown>> }> {
  let server: import('@playwright/test').WebSocketRoute | null = null;
  let n = 0;
  const waiting = new Map<string, (r: Record<string, unknown>) => void>();
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const s = ws.connectToServer();
    server = s;
    ws.onMessage((m) => s.send(m));
    s.onMessage((m) => {
      const text = typeof m === 'string' ? m : m.toString();
      try {
        const r = JSON.parse(text) as Record<string, unknown>;
        const done = typeof r.rid === 'string' ? waiting.get(r.rid) : undefined;
        if (done) {
          waiting.delete(r.rid as string);
          return done(r);
        }
      } catch {
        // not ours: pass it on
      }
      ws.send(m);
    });
  });
  return {
    send: (req) => new Promise((resolve, reject) => {
      if (!server) return reject(new Error('the page has no connection to the core yet'));
      const rid = `probe-${++n}`;
      waiting.set(rid, resolve);
      server.send(JSON.stringify({ ...req, rid }));
    }),
  };
}

/**
 * What GUIDE draws for a page the core sent: the card's title and text, the Keys list from the sheet, then
 * the card's example and see-also (src/guide-page.mjs). A form's or message type's page is the core's lines.
 */
export async function guideText(card: unknown): Promise<string> {
  const start = await line(API, { cmd: 'guide_start' });
  // n and s are the audio step and the default hold (screens/radio audio.ts and direct.ts).
  return guideLines(card as Record<string, unknown>, sheet(), { title: String(start.next_title ?? '') || words('guide-next.done'), n: 5, s: 600 }).join('\n');
}

/** GUIDE shows the card the core sent and, for a screen's card, the sheet's Keys list; no card line types a key. */
export async function expectGuide(page: Page, card: unknown): Promise<void> {
  const shown = page.getByTestId('guide-page');
  const c = card as { id: string; text?: string };
  expect(await shown.textContent()).toBe(await guideText(card));
  if (/^(FORM|TYPE)-/.test(c.id)) return;
  await expect(shown).toContainText(String(c.text).split('\n')[0]);
  await expect(shown).toContainText(`${words('rail-head-operate')}:`);
  expect(await shown.textContent()).not.toMatch(/^(KEY|HELP) /m);
}

const when = (ms: number): string => `${new Date(ms).toISOString().replace(/\D/g, '').slice(0, 12)}Z`;

/** A key tape as core src/keys.cpp reads it, made at run time, with one key that is current now. */
export function tape(id: string, hex = randomBytes(32).toString('hex')): string {
  const now = Date.now();
  const body = ['PNA KEY TAPE 1', 'net T1 TEST', `tape ${id}`, `made ${when(now)}`, 'period-hours 24',
    `key ${id}01 ${when(now - 3_600_000)} ${when(now + 82_800_000)} ${hex}`, ''].join('\n');
  return `${body}end ${createHash('sha256').update(body).digest('hex')}\n`;
}
