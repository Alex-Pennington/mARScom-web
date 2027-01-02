// After an update of the station, a page that stayed open gets the new build (web#69, item 1): it loads itself
// one time where nothing is typed, and says so where something is typed. This holds for an update that restarts
// the core, and for an update of the page only, where the core keeps running. There it loads only in EMCON.
//
// Two real page builds and one real core. Nothing on the page's side is routed or mocked: the test only watches
// its requests and sockets.
//
// An open page must look for a new build in steps of minutes (BUILD_LOOK_MS) and when it comes to the front.
//
// Needs, and fails without (it never skips):
//  - GALE_OLD_DIST and GALE_NEW_DIST: the dist/ folders of two builds with different script names.
//  - PNA_CORE_BIN: an appliance-core.
//  - the station tree (MARSCOM_STATION, or this tree assembled as apps/gale-web): tools/gale_rx.py and
//    its made-up test tables.
//  - port 4101 free. The other ports and all folders are the test's own, the folders under TMPDIR.
//  - GALE_CHROME or Playwright's Chromium. GALE_HEADED=1 shows the browser of the tests that change tabs.
//
// The station controller has radio = none: it opens no port and no sound card, and nothing keys. The core is in
// EMCON from its start; one test turns it off.
//
// The update is in the order of the station's installer (mARScom-station scripts/install.sh): stage 5 removes the
// web folder and copies the new dist/ to it; stage 6 restarts the core only when something else needs it.
import { spawn, type ChildProcess } from 'node:child_process';
import { accessSync, chmodSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, expect, test, type Browser, type Page } from '@playwright/test';
import { releaseEmcon } from '../e2e-roundtrip/emcon';
import { BUILD_LOOK_MS } from '../src/core/build';
import { fkey, line, words } from '../e2e-real/core';

/** The longest wait for the page's own look while it stays in front: one step, and time for the look and the load. */
const LOOK_WAIT_MS = BUILD_LOOK_MS + 60_000;

const ME = 'QQ9AAA1';
const PEER = 'QQ9BBB2';
const SERVICE = 'afmars';
const WEB_PORT = 4101;

const REPO = resolve(import.meta.dirname, '..');
const STATION = process.env.MARSCOM_STATION ?? resolve(REPO, '../..');

interface Program { p: ChildProcess; said: () => string; ended: Promise<unknown> }

const running: Program[] = [];
const browsers: Browser[] = [];
let dir = '';
let api = 0;
let core: Program;
let startCore: () => Promise<Program>;
let oldBuild: Build;
let newBuild: Build;

// The start of the station programs counts in the time of each test.
test.describe.configure({ timeout: 150_000 });

interface Build { dist: string; scripts: string[] }

const fileName = (src: string): string => src.slice(src.lastIndexOf('/') + 1);

/** The file names of the scripts that an index.html asks for. */
const scriptsOf = (html: string): string[] => [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => fileName(m[1])).sort();

function build(variable: string): Build {
  const dist = process.env[variable];
  if (!dist) throw new Error(`${variable} is not set: give the dist/ folder of a page build`);
  const index = join(dist, 'index.html');
  if (!existsSync(index)) throw new Error(`${variable}: no ${index}: build that commit first`);
  const scripts = scriptsOf(readFileSync(index, 'utf8'));
  if (!scripts.length) throw new Error(`${variable}: ${index} asks for no script`);
  for (const s of scripts) {
    if (!existsSync(join(dist, 'assets', s))) throw new Error(`${variable}: ${dist}/assets/${s} is not there`);
  }
  return { dist: resolve(dist), scripts };
}

/** The scripts in the document of the open page; [] while it loads. */
const scriptsRun = (page: Page): Promise<string[]> => page
  .evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src') ?? ''))
  .then((all) => all.map(fileName).sort(), () => []);

/** A port of 127.0.0.1 that is free now: `port`, or any one for 0. */
function freePort(port: number): Promise<number> {
  return new Promise((res, rej) => {
    const s = net.createServer();
    s.once('error', () => rej(new Error(`port ${port} is in use: stop what holds it`)));
    s.listen(port, '127.0.0.1', () => {
      const got = (s.address() as net.AddressInfo).port;
      s.close(() => res(got));
    });
  });
}

/** A program of the test, and the end of what it wrote, for the message when it stops. */
function start(cmd: string, args: string[], env: Record<string, string>): Program {
  let out = '';
  const p = spawn(cmd, args, { cwd: dir, env: { ...process.env, ...env } });
  const keep = (d: Buffer) => { out = (out + d.toString()).slice(-4000); };
  p.stdout?.on('data', keep);
  p.stderr?.on('data', keep);
  const ended = new Promise((res) => { p.once('exit', res); p.once('error', res); });
  const program = { p, said: () => out, ended };
  running.push(program);
  return program;
}

async function stop({ p, ended }: Program): Promise<void> {
  if (p.exitCode !== null || p.signalCode !== null) return;
  p.kill('SIGTERM');
  const hard = setTimeout(() => p.kill('SIGKILL'), 10_000);
  await ended;
  clearTimeout(hard);
}

/** One request to the controller's control socket; {} while it does not answer. */
function ctl(sock: string, req: Record<string, string>): Promise<Record<string, unknown>> {
  return new Promise((res) => {
    const c = net.createConnection(sock, () => c.write(JSON.stringify(req) + '\n'));
    let buf = '';
    c.on('data', (d) => { buf += d.toString(); });
    c.on('end', () => res(buf ? JSON.parse(buf) as Record<string, unknown> : {}));
    c.on('error', () => res({}));
  });
}

/** A made-up table of the station's tests, copied writable by its owner alone, after `change`. */
function table(kind: 'services' | 'channels', to: string, change?: (t: Record<string, Record<string, unknown>>) => void): void {
  const t = JSON.parse(readFileSync(join(STATION, 'tests/fixtures/test-services/plans', kind, `${SERVICE}.json`), 'utf8'));
  change?.(t);
  mkdirSync(to, { recursive: true });
  chmodSync(to, 0o755);
  const file = join(to, `${SERVICE}.json`);
  writeFileSync(file, JSON.stringify(t));
  chmodSync(file, 0o644);
}

/** The folder that the core serves gets this build, as the installer puts it there. */
function put(b: Build): void {
  rmSync(join(dir, 'web'), { recursive: true, force: true });
  cpSync(b.dist, join(dir, 'web'), { recursive: true });
}

/** A station with the old build: the controller with no radio, and the core that serves the page. */
test.beforeEach(async () => {
  oldBuild = build('GALE_OLD_DIST');
  newBuild = build('GALE_NEW_DIST');
  expect(newBuild.scripts, 'GALE_OLD_DIST and GALE_NEW_DIST have the same script names: they are one build').not.toEqual(oldBuild.scripts);
  const bin = process.env.PNA_CORE_BIN ?? '';
  try {
    accessSync(bin, constants.X_OK);
  } catch {
    throw new Error('PNA_CORE_BIN is not a program: give an appliance-core');
  }
  const rx = join(STATION, 'tools', 'gale_rx.py');
  if (!existsSync(rx)) throw new Error(`no station controller at ${rx}: set MARSCOM_STATION to the station tree`);
  await freePort(WEB_PORT);
  api = await freePort(0);

  dir = mkdtempSync(join(tmpdir(), 'nb-'));
  const p = (...x: string[]) => join(dir, ...x);
  table('services', p('services'), (t) => {
    // No trim and no call file here: the station's call is given to the core.
    Object.assign(t.receive, { trim: null });
    Object.assign(t.keying, { identity_file: null, listen_only_without_call: false });
  });
  table('channels', p('channels'));
  for (const d of ['priv', 'db', 'caps']) mkdirSync(p(d), { mode: 0o700 });
  const sock = p('c.sock');
  writeFileSync(p('priv', 'gale-rx.conf'), Object.entries({
    radio: 'none', 'control-socket': sock, 'services-dir': p('services'), 'channels-dir': p('channels'),
    'radio-table': p('radios.json'), 'scanner-socket': p('scan.sock'), 'tuner-socket': p('tuner.sock'),
    store: p('store'), terminal: 'noradio', 'schedule-host': 'local', 'schedule-path': p('sched'),
    'min-free-gb': '0', events: 'no', decode: 'no', 'decode-unit': 'none', 'mover-unit': 'no',
  }).map(([k, v]) => `${k} = ${v}\n`).join(''));
  const env = { GREYBEARD_SERVICES_DIR: p('services'), GREYBEARD_CHANNELS_DIR: p('channels'), GREYBEARD_SERVICES_UNLOCKED: '1' };

  const controller = start('python3', ['-I', rx, '--private', p('priv'), '--test-fakes', 'run'], env);
  await expect.poll(async () => {
    if (controller.p.exitCode !== null) {
      const log = p('priv', 'gale-rx.log');
      throw new Error(`gale_rx.py stopped: ${controller.said()}${existsSync(log) ? readFileSync(log, 'utf8').slice(-2000) : ''}`);
    }
    return (await ctl(sock, { cmd: 'status' })).no_radio;
  }, { message: 'the controller with radio = none answers', timeout: 30_000 }).toBe(true);

  put(oldBuild);
  startCore = async () => {
    const server = start(bin, [
      '--db-dir', p('db'), '--captures', p('caps'), '--api-port', String(api), '--web-port', String(WEB_PORT), '--web-root', p('web'),
      '--link', 'controller', '--controller-socket', sock, '--controller-sis-dir', dir, '--station', ME,
      '--services-dir', p('services'), '--services-unlocked', '--services', SERVICE, '--rx-service', SERVICE,
    ], env);
    await expect.poll(async () => {
      if (server.p.exitCode !== null) throw new Error(`the core stopped: ${server.said()}`);
      return line(api, { cmd: 'status' }).then((r) => r.ok, () => false);
    }, { message: 'the core answers', timeout: 30_000 }).toBe(true);
    return server;
  };
  core = await startCore();
});

test.afterEach(async () => {
  for (const browser of browsers.splice(0)) await browser.close().catch(() => undefined);
  for (const program of running.splice(0).reverse()) await stop(program);
  if (dir) rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  dir = '';
});

/** What the test saw the open page do. */
interface Seen {
  /** Loads of the page, the first one too. */
  loads: number;
  /** Requests for a new document, the first one too. */
  navigations: number;
  /** Sockets that the page opened. */
  sockets: number;
  /** Sockets that closed while the first document was still the page: the page lost the core. */
  dropped: number;
  /** Requests for index.html by the page itself: its looks at the station's build. */
  looks: number;
}

/** Opens the page of the old build, and watches it from its first request. */
async function openOld(page: Page): Promise<Seen> {
  const seen: Seen = { loads: 0, navigations: 0, sockets: 0, dropped: 0, looks: 0 };
  page.on('load', () => seen.loads++);
  page.on('request', (r) => {
    if (r.isNavigationRequest() && r.frame() === page.mainFrame()) seen.navigations++;
    else if (new URL(r.url()).pathname === '/index.html') seen.looks++;
  });
  page.on('websocket', (ws) => {
    seen.sockets++;
    ws.on('close', () => { if (seen.navigations === 1) seen.dropped++; });
  });
  await page.goto(`http://127.0.0.1:${WEB_PORT}/`);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  expect(await scriptsRun(page), 'the open page runs the old build').toEqual(oldBuild.scripts);
  expect(seen.sockets, 'the test sees the page\'s sockets').toBeGreaterThan(0);
  return seen;
}

async function servesNew(): Promise<void> {
  const served = await (await fetch(`http://127.0.0.1:${WEB_PORT}/index.html`)).text();
  expect(scriptsOf(served), 'the core serves the new build').toEqual(newBuild.scripts);
}

/** An update of the page only: stage 5 of the installer. The core is not restarted. */
async function updatePageOnly(): Promise<void> {
  put(newBuild);
  await servesNew();
}

/** The core is the process `pid` still, and the page never lost it. */
function sameCore(pid: number | undefined, seen: Seen): void {
  expect([core.p.pid, core.p.exitCode, core.p.signalCode], 'the same core process still runs').toEqual([pid, null, null]);
  expect(seen.dropped, 'the connection of the page never dropped').toBe(0);
}

/**
 * A page in a Chromium that the test starts itself and that Playwright joins with noDefaults: Playwright then does
 * not emulate focus, so another tab in front hides the page as it does for an operator.
 */
async function tabPage(): Promise<Page> {
  const bin = process.env.GALE_CHROME ?? chromium.executablePath();
  if (!existsSync(bin)) throw new Error(`no Chromium at ${bin}: set GALE_CHROME`);
  const profile = join(dir, 'chrome');
  const program = start(bin, [
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
    '--no-sandbox', '--password-store=basic', '--use-mock-keychain', '--window-size=1280,720',
    ...(process.env.GALE_HEADED ? [] : ['--headless=new']), 'about:blank',
  ], {});
  const portFile = join(profile, 'DevToolsActivePort');
  await expect.poll(() => {
    if (program.p.exitCode !== null) throw new Error(`Chromium stopped: ${program.said()}`);
    return existsSync(portFile) ? readFileSync(portFile, 'utf8').split('\n').length : 0;
  }, { message: 'Chromium opens its debugging port', timeout: 30_000 }).toBeGreaterThan(1);
  const port = readFileSync(portFile, 'utf8').split('\n')[0];
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`, { noDefaults: true });
  browsers.push(browser);
  const context = browser.contexts()[0];
  return context.pages()[0] ?? context.newPage();
}

const visibility = (page: Page) => page.evaluate(() => document.visibilityState);

/** Puts another tab in front of the page. The function it gives brings the page to the front again. */
async function otherTab(page: Page): Promise<() => Promise<void>> {
  const other = await page.context().newPage();
  await other.bringToFront();
  await expect.poll(() => visibility(page), { message: 'another tab in front hides the page' }).toBe('hidden');
  return async () => {
    await page.bringToFront();
    await expect.poll(() => visibility(page), { message: 'the page is in front again' }).toBe('visible');
    await other.close();
  };
}

/** What the core says of radio silence and of its transmitter. */
async function coreState(): Promise<Record<string, unknown>> {
  const { emcon, emcon_cause: cause } = await line(api, { cmd: 'status' });
  return { emcon, cause, tx: (await line(api, { cmd: 'tx_state' })).state };
}

/** Writes a message in COMPOSE and does not send it. The function it gives asserts that the text is there. */
async function writeText(page: Page): Promise<() => Promise<void>> {
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await expect(page.getByTestId('shown-routing')).toBeVisible();
  await page.keyboard.type(PEER);
  await page.keyboard.press('Tab');
  await page.keyboard.type('HALF WRITTEN');
  await page.keyboard.press('Tab');
  await page.keyboard.type('THIS TEXT MUST STAY');
  const typed = async () => {
    await expect(page.getByTestId('f-to_station')).toHaveValue(PEER);
    await expect(page.getByTestId('f-subject')).toHaveValue('HALF WRITTEN');
    await expect(page.getByTestId('f-text')).toHaveValue('THIS TEXT MUST STAY');
  };
  await typed();
  return typed;
}

/** An address that the book holds in a service, so that COMPOSE shows the whole form. */
async function knowPeer(): Promise<void> {
  const known = await line(api, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: SERVICE });
  expect(known.ok, String(known.error)).toBe(true);
}

/** An update that restarts the core: the new build in the served folder, then the restart. */
async function update(page: Page): Promise<void> {
  put(newBuild);
  await stop(core);
  await expect(page.getByTestId('st-core'), 'the page sees that the core stopped').not.toHaveText(words('strip.core-up'));
  core = await startCore();
  await servesNew();
}

test('an open page with nothing typed loads itself one time and runs the new build', async ({ page }) => {
  const seen = await openOld(page);
  expect(seen.loads).toBe(1);

  await update(page);
  await expect.poll(() => scriptsRun(page), { message: 'the open page runs the new build (the scripts in its document)', timeout: 30_000 })
    .toEqual(newBuild.scripts);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  // Time for the new page to look at the station's build, and to load again if it did so wrongly.
  await page.waitForTimeout(5000);
  expect(seen.loads, 'the first load and one load by the page itself').toBe(2);
  await expect(page.getByTestId('help-line')).not.toContainText(words('note.new-build'));
});

test('an open page with typed text does not load itself: it says so and keeps the text', async ({ page }) => {
  await knowPeer();
  const seen = await openOld(page);
  const typed = await writeText(page);

  await update(page);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('help-line'), 'the old page says that it is old').toHaveText(words('note.new-build'), { timeout: 20_000 });
  await page.waitForTimeout(5000);
  expect(seen.loads, 'the first load only').toBe(1);
  expect(await scriptsRun(page), 'the page still runs the old build').toEqual(oldBuild.scripts);
  await typed();
});

test('page-only update in EMCON, nothing typed, the page stays in front: it loads itself one time', async ({ page }) => {
  test.setTimeout(LOOK_WAIT_MS + 150_000);
  const seen = await openOld(page);
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on-restart'));
  const { pid } = core.p;

  await updatePageOnly();
  await expect.poll(() => scriptsRun(page), { message: 'the open page runs the new build', timeout: LOOK_WAIT_MS, intervals: [5000] })
    .toEqual(newBuild.scripts);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on-restart'));

  // F11 right after the load is taken: in EMCON it asks before it releases. Nothing is answered.
  const help = page.getByTestId('help-line');
  await expect(help).not.toContainText(words('note.new-build'));
  await page.keyboard.press(fkey('emcon'));
  await expect(page.getByTestId('confirm')).toBeVisible();
  expect((await coreState()).emcon, 'neither the load nor the question releases EMCON').toBe(true);

  await page.waitForTimeout(5000);
  expect(seen.loads, 'the first load and one load by the page itself').toBe(2);
  sameCore(pid, seen);
});

test('page-only update with EMCON off, nothing typed, the page stays in front: no load, it says so', async ({ page }) => {
  test.setTimeout(LOOK_WAIT_MS + 150_000);
  // EMCON off before the page opens. Nothing waits to go.
  await releaseEmcon((f) => line(api, { cmd: 'emcon', ...f }));
  const seen = await openOld(page);
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));
  const { pid } = core.p;

  await updatePageOnly();
  await expect(page.getByTestId('help-line'), 'the old page says that it is old')
    .toHaveText(words('note.new-build'), { timeout: LOOK_WAIT_MS });
  await page.waitForTimeout(5000);
  expect(seen.loads, 'the first load only').toBe(1);
  expect(await scriptsRun(page), 'the page still runs the old build').toEqual(oldBuild.scripts);

  // The page that did not load takes F11 at once, and EMCON goes on.
  expect((await coreState()).emcon).toBe(false);
  await page.keyboard.press(fkey('emcon'));
  await expect.poll(async () => (await coreState()).emcon, { message: 'F11 turns EMCON on' }).toBe(true);
  sameCore(pid, seen);
});

/** The page's own sockets are kept, so that the test can close them. They are real, and go to the real core. */
async function keepSockets(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const kept: WebSocket[] = [];
    Object.assign(window, { kept });
    window.WebSocket = class extends WebSocket {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        kept.push(this);
      }
    };
  });
}

/** Only the connection drops, and the page connects again to the same core. Then time to look at the build. */
async function dropConnection(page: Page, seen: Seen): Promise<void> {
  const sockets = seen.sockets;
  await page.evaluate(() => (window as unknown as { kept: WebSocket[] }).kept.forEach((ws) => ws.close()));
  await expect.poll(() => seen.sockets, { message: 'the page connects again', timeout: 20_000 }).toBeGreaterThan(sockets);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await page.waitForTimeout(8000);
}

test('page-only update with EMCON off, then only the connection drops: no load, it says so', async ({ page }) => {
  await releaseEmcon((f) => line(api, { cmd: 'emcon', ...f }));
  await keepSockets(page);
  const seen = await openOld(page);
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));
  const { pid } = core.p;

  await updatePageOnly();
  await dropConnection(page, seen);
  expect(seen.loads, 'the first load only').toBe(1);
  await expect(page.getByTestId('help-line'), 'the old page says that it is old').toHaveText(words('note.new-build'));

  await page.keyboard.press(fkey('emcon'));
  await expect.poll(async () => (await coreState()).emcon, { message: 'F11 turns EMCON on' }).toBe(true);
  expect([core.p.pid, core.p.exitCode, core.p.signalCode], 'the same core process still runs').toEqual([pid, null, null]);
});

test('in training with the practice EMCON on and the real one off, the connection drops: no load, it says so', async ({ page }) => {
  await releaseEmcon((f) => line(api, { cmd: 'emcon', ...f }));
  expect(await line(api, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
  expect(await line(api, { cmd: 'emcon', on: 'Y' })).toMatchObject({ ok: true });
  const state = { training: true, emcon: false, practice_emcon: true };
  expect(await line(api, { cmd: 'status' })).toMatchObject(state);
  await keepSockets(page);
  const seen = await openOld(page);

  await updatePageOnly();
  await dropConnection(page, seen);
  expect(seen.loads, 'the first load only').toBe(1);
  await expect(page.getByTestId('help-line'), 'the old page says that it is old').toHaveText(words('note.new-build'));
  expect(await line(api, { cmd: 'status' })).toMatchObject(state);
});

test('page-only update in EMCON, typed text, the page comes to the front: no load, it says so and keeps the text', async () => {
  await knowPeer();
  const page = await tabPage();
  const seen = await openOld(page);
  const typed = await writeText(page);
  // EMCON is on, so only the typed text holds the load back.
  expect((await coreState()).emcon).toBe(true);
  const { pid } = core.p;

  const toFront = await otherTab(page);
  await updatePageOnly();
  await toFront();
  await expect(page.getByTestId('help-line'), 'the old page says that it is old').toHaveText(words('note.new-build'), { timeout: 20_000 });
  await page.waitForTimeout(5000);
  expect(seen.loads, 'the first load only').toBe(1);
  expect(await scriptsRun(page), 'the page still runs the old build').toEqual(oldBuild.scripts);
  await typed();
  sameCore(pid, seen);
});

test('page-only update in EMCON under an open question, the page comes to the front: no load, nothing changes', async () => {
  const page = await tabPage();
  const seen = await openOld(page);
  // F11 in EMCON asks before it releases. Nothing is typed, so only the question holds the load back.
  await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on-restart'));
  await page.keyboard.press(fkey('emcon'));
  await expect(page.getByTestId('confirm')).toBeVisible();
  const before = await coreState();
  expect(before.emcon).toBe(true);
  const { pid } = core.p;
  const looks = seen.looks;

  const toFront = await otherTab(page);
  await updatePageOnly();
  await toFront();
  // Without a look, "no load" would prove nothing.
  await expect.poll(() => seen.looks, { message: 'the open page looked at the station\'s build', timeout: 20_000 }).toBeGreaterThan(looks);
  await page.waitForTimeout(5000);
  expect(seen.loads, 'no load under the question').toBe(1);
  expect(await scriptsRun(page), 'the page still runs the old build').toEqual(oldBuild.scripts);
  await expect(page.getByTestId('confirm')).toBeVisible();
  expect(await coreState(), 'the core\'s state is unchanged').toEqual(before);
  sameCore(pid, seen);
});
