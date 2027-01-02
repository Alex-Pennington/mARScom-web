// BUNDLE_MAKE and BUNDLE_LOAD on the page against a real appliance-core: a --loopback-pair AAM491,AAM492 on one
// machine with the tests, the app loaded from the core's web port, which serves one station (AAM491). A bundle is
// one service's, and the core refuses both calls with none. Runs with one service on and with more: the core's
// services_list says which. The BUNDLE_SEND test keys the send, so it needs a station controller: it runs on T1's
// controller stand (tests/rt_stand.py, simulated air) and is skipped on the loopback pair; the others run on the
// pair. Nothing reaches a radio.
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { shownName } from '../src/core/services';
import { act, AIR_MS, API, CONTROLLER, fkey, line, ME, needsController, open, PEER, PEER_API, releaseEmcon, screenKey, SERVICE, STAND, words, yes, knowPeer } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a pair of stations');
const PAIR = 'runs against a loopback pair';

const RUN = Date.now().toString(36).toUpperCase().slice(-5);
const DIR = mkdtempSync(join(tmpdir(), 'bundle-'));
type Row = { service: string; display_name: string; worked: boolean };
let on: Row[] = [];
const nameOf = (service: string): string => on.find((s) => s.service === service)!.display_name;

/** Each station takes the other's card; `check`: and checks it, so a bundle's signer counts as checked. */
async function cards(check: boolean): Promise<void> {
  for (const [from, to] of [[API, PEER_API], [PEER_API, API]]) {
    const own = await line(from, { cmd: 'station_card' });
    const got = await line(to, { cmd: 'card_import', text: String(own.card) });
    expect(got.ok, String(got.error)).toBe(true);
    if (check) expect((await line(to, { cmd: 'card_check', station: String(got.station), fingerprint: String(got.fingerprint) })).ok).toBe(true);
  }
}

/** The Station book entries of this file: they go from both books at its end, so the next files do not see them. */
const entered: string[] = [];

/** A Station book entry of the station on `port`, so a bundle holds something only that station had. */
async function entry(port: number, name: string): Promise<void> {
  entered.push(name);
  const r = await line(port, { cmd: 'book_put', name, kind: 'station', call: name, service: SERVICE });
  expect(r.ok, String(r.error)).toBe(true);
}

async function booked(port: number, name: string): Promise<boolean> {
  return ((await line(port, { cmd: 'book_list' })).entries as { name: string }[]).some((e) => e.name === name);
}

async function form(page: Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  await page.getByTestId('forms-list').getByText(id, { exact: true }).dblclick();
  await expect(page.getByTestId('screen-FORM-EDIT')).toHaveAttribute('data-form', id);
  await expect(page.getByTestId('form-service')).toBeVisible();
}

/** With one service on it is shown and nothing is asked; with more, the operator picks. */
async function service(page: Page, pick: string): Promise<void> {
  if (on.length === 1) {
    await expect(page.getByTestId('ff-service')).toHaveCount(0);
  } else {
    await page.getByTestId('ff-service').selectOption(pick);
  }
  await expect(page.getByTestId('form-service')).toContainText(nameOf(pick));
}

const submit = (page: Page) => page.keyboard.press(act('form-edit', 'run'));
const done = async (page: Page, action: string) => expect(page.getByTestId('form-result-title')).toHaveText(words('form-result-title.done', { action }));
const loaded = async (page: Page) => expect(page.getByTestId('form-result')).toContainText(words('form-edit.result-line', { k: 'loaded', v: 'true' }));

test.beforeAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await knowPeer();
  await cards(false);
  on = ((await line(API, { cmd: 'services_list' })).services as Row[]).filter((s) => s.worked);
  expect(on.map((s) => s.service)).toContain(SERVICE);
});

test.afterAll(async () => {
  for (const port of [API, PEER_API]) {
    for (const name of entered) if (await booked(port, name)) expect((await line(port, { cmd: 'book_remove', name })).ok).toBe(true);
  }
});

// First in the file: it needs the other station's card not yet checked here.
test('BUNDLE_LOAD that waits for the yes does not say done: nothing is loaded yet', async ({ page }) => {
  test.skip(STAND, PAIR);
  const held = (await line(API, { cmd: 'cards_list' })).cards as { station: string; checked: boolean }[];
  // A missing condition is a failure, never a silent skip: this test needs a fresh pair and runs first.
  expect(held.some((c) => c.station === PEER && c.checked), 'this pair has checked the other card already: run on a fresh pair').toBe(false);
  const name = `UN${RUN}`;
  await entry(PEER_API, name);
  const made = await line(PEER_API, { cmd: 'bundle_make', service: SERVICE });
  expect(made.ok, String(made.error)).toBe(true);
  const file = join(DIR, 'unchecked.pnb');
  writeFileSync(file, String(made.text));
  await form(page, 'BUNDLE_LOAD');
  await service(page, SERVICE);
  await page.getByTestId('ff-file').fill(file);
  await submit(page);
  await yes(page);
  const field = ((await line(API, { cmd: 'form_get', form: 'BUNDLE_LOAD' })).fields as { key: string; label: string }[]).find((f) => f.key === 'accept')!.label;
  await expect(page.getByTestId('form-result-title')).toHaveText(words('form-result-title.open', { action: 'bundle_load' }));
  await expect(page.getByTestId('form-result')).toContainText(words('forms-open.needs-yes', { field }));
  expect(await booked(API, name)).toBe(false);
  await page.getByTestId('ff-accept').selectOption('Y');
  await submit(page);
  await yes(page);
  await done(page, 'bundle_load');
  expect(await booked(API, name)).toBe(true);
});

test('BUNDLE_MAKE on the page makes a bundle of one service, which the other station loads', async ({ page }) => {
  test.skip(STAND, PAIR);
  await cards(true);
  const name = `MK${RUN}`;
  const out = join(DIR, 'page.pnb');
  await entry(API, name);
  await form(page, 'BUNDLE_MAKE');
  if (on.length > 1) {
    await page.getByTestId('ff-out').fill(out);
    await submit(page);
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(existsSync(out)).toBe(false);
  }
  await service(page, SERVICE);
  await page.getByTestId('ff-out').fill(out);
  await submit(page);
  await yes(page, nameOf(SERVICE));
  await done(page, 'bundle_make');
  expect(readFileSync(out, 'utf8')).toContain(`BOOK ${name}`);
  expect(await booked(PEER_API, name)).toBe(false);
  const r = await line(PEER_API, { cmd: 'bundle_load', file: out, service: SERVICE });
  expect(r.ok, String(r.error)).toBe(true);
  expect(await booked(PEER_API, name)).toBe(true);
});

test('BUNDLE_LOAD on the page loads the other station\'s bundle from a file', async ({ page }) => {
  test.skip(STAND, PAIR);
  await cards(true);
  const name = `LF${RUN}`;
  await entry(PEER_API, name);
  const made = await line(PEER_API, { cmd: 'bundle_make', service: SERVICE });
  expect(made.ok, String(made.error)).toBe(true);
  const file = join(DIR, 'peer.pnb');
  writeFileSync(file, String(made.text));
  expect(await booked(API, name)).toBe(false);
  await form(page, 'BUNDLE_LOAD');
  await service(page, SERVICE);
  await page.getByTestId('ff-file').fill(file);
  await submit(page);
  await expect(page.getByTestId('confirm')).toContainText(nameOf(SERVICE));
  expect(await booked(API, name)).toBe(false);
  await yes(page);
  await done(page, 'bundle_load');
  await loaded(page);
  expect(await booked(API, name)).toBe(true);
});

test('BUNDLE_LOAD on the page loads a bundle that came in, and warns of another service than its message\'s', async ({ page }) => {
  test.skip(STAND, PAIR);
  await cards(true);
  const name = `LM${RUN}`;
  await entry(PEER_API, name);
  // The pair holds no private frequency plan, and without one the core makes no member copy in an enciphered service.
  // directory_only asks for the copy without frequencies (core docs/api.md, Startup bundles).
  const sent = await line(PEER_API, { cmd: 'bundle_send', to: ME, service: SERVICE, directory_only: 'Y' });
  expect(sent.ok, String(sent.error)).toBe(true);
  expect(sent.failed).toEqual([]);
  const first = (sent.sent as { station: string; ids: string[] }[])[0].ids[0];
  await expect.poll(async () => (await line(API, { cmd: 'get', id: first })).ok, { timeout: AIR_MS }).toBe(true);
  expect(PEER).not.toBe(ME);
  await form(page, 'BUNDLE_LOAD');
  await page.getByTestId('ff-id').selectOption(first);
  const other = on.find((s) => s.service !== SERVICE);
  // The warning names each service as shownName does: a display_name that differs from the id only in capitals is the id.
  const shown = (s: string) => shownName(s, nameOf(s));
  const warning = (into: string) => words('forms-gates.bundle-other', { of: shown(SERVICE), into: shown(into) });
  if (other) {
    await service(page, other.service);
    await submit(page);
    await expect(page.getByTestId('confirm')).toContainText(warning(other.service));
    await page.keyboard.press(act('confirm', 'no'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(await booked(API, name)).toBe(false);
  }
  await service(page, SERVICE);
  await submit(page);
  await expect(page.getByTestId('confirm')).toContainText(nameOf(SERVICE));
  await expect(page.getByTestId('confirm')).not.toContainText(warning(SERVICE).split(' ')[0]);
  await yes(page);
  await done(page, 'bundle_load');
  await loaded(page);
  expect(await booked(API, name)).toBe(true);
});

test('BUNDLE_SEND on the page sends a bundle after a y, and the other station loads it', CONTROLLER, async ({ page }) => {
  await needsController();
  await cards(true);
  const name = `SD${RUN}`;
  await entry(API, name);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  await page.getByTestId('forms-list').getByText('BUNDLE_SEND', { exact: true }).dblclick();
  await page.getByTestId('ff-to').selectOption([PEER]);
  await expect(page.getByTestId('form-service')).toContainText(nameOf(SERVICE));
  await submit(page);
  await yes(page, nameOf(SERVICE));
  await done(page, 'bundle_send');
  await expect(page.getByTestId('form-result')).toContainText(words('form-edit.result-items', { k: 'failed', n: '0' }));
  // The message from this station, received. The other station also keeps the decoder's raw copy of the same burst
  // (from UNKNOWN, core_state unverified), which is not the message and which bundle_load refuses. `state` is the
  // operator's word for the row (NEW, READ), core_state is what the core holds.
  let ids: string[] = [];
  await expect.poll(async () => {
    const list = await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '50' });
    const found: string[] = [];
    for (const m of list.messages as { id: string; from: string; core_state: string }[]) {
      if (m.from !== ME || m.core_state !== 'received') continue;
      const got = (await line(PEER_API, { cmd: 'get', id: m.id })).messages as { body?: string }[] | undefined;
      if (got?.[0]?.body?.includes(`BOOK ${name}`)) found.push(m.id);
    }
    ids = found;
    return ids.length;
  }, { timeout: AIR_MS }).toBeGreaterThan(0);
  expect(ids, 'more than one received message holds the bundle').toHaveLength(1);
  const [id] = ids;
  const r = await line(PEER_API, { cmd: 'bundle_load', id, service: SERVICE });
  expect(r.ok, String(r.error)).toBe(true);
  expect(await booked(PEER_API, name)).toBe(true);
});
