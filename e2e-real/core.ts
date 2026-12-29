// Helpers for the real-core walks: one request to a core's line API, the screen opened from the
// core's own web port, and a trusted keyboard y on the open question.
import net from 'node:net';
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
  const r = await line(API, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: 'mars' });
  if (!r.ok) throw new Error(`book_put ${PEER}: ${String(r.error)}`);
}

/**
 * Skips the test, with the reason in the report, when this core has no station controller: a loopback pair has none
 * (--loopback-pair ignores --controller-socket), and the screen then refuses every send it would confirm (local.spec
 * asserts that). The core is asked, as the screen asks it, so on a stand with a controller the test runs.
 */
export async function needsController(): Promise<void> {
  const r = await line(API, { cmd: 'key_cancel', prepare_id: 'gale-web-probe' });
  test.skip(String(r.error ?? '').startsWith('no station controller is set up'),
    'needs a station controller: this core has none, so the screen refuses the send that this test confirms');
}

export async function yes(page: Page, text?: string | RegExp): Promise<void> {
  const q = page.getByTestId('confirm');
  await expect(q).toBeFocused();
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
