// After an update of the station, a page that stayed open gets the new build (web#69, item 1): it loads itself
// one time where nothing is typed, and says so where something is typed.
//
// Two real page builds and one real core. Nothing on the page's side is routed or mocked.
//
// Needs, and fails without (it never skips):
//  - GALE_OLD_DIST and GALE_NEW_DIST: the dist/ folders of two builds with different script names.
//  - PNA_CORE_BIN: an appliance-core.
//  - the station tree (MARSCOM_STATION, or this tree assembled as apps/gale-web): tools/gale_rx.py and
//    its made-up test tables.
//  - port 4101 free. The other ports and all folders are the test's own, the folders under TMPDIR.
//
// The station controller has radio = none: it opens no port and no sound card, and nothing keys. The core
// stays in EMCON.
//
// The update is in the order of the station's installer (mARScom-station scripts/install.sh, stages 5 and 6):
// remove the web folder, copy the new dist/ to it, restart the core.
import { spawn, type ChildProcess } from 'node:child_process';
import { accessSync, chmodSync, constants, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { fkey, line, words } from '../e2e-real/core';

const ME = 'QQ9AAA1';
const PEER = 'QQ9BBB2';
const SERVICE = 'afmars';
const WEB_PORT = 4101;

const REPO = resolve(import.meta.dirname, '..');
const STATION = process.env.MARSCOM_STATION ?? resolve(REPO, '../..');

interface Program { p: ChildProcess; said: () => string; ended: Promise<unknown> }

const running: Program[] = [];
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
  for (const program of running.splice(0).reverse()) await stop(program);
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = '';
});

/** Opens the page of the old build. The count is of the loads of the page since then, the first one too. */
async function openOld(page: Page): Promise<() => number> {
  let loads = 0;
  page.on('load', () => loads++);
  await page.goto('/');
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  expect(await scriptsRun(page), 'the open page runs the old build').toEqual(oldBuild.scripts);
  return () => loads;
}

/** The update, with the page open: the new build in the served folder, then a restart of the core. */
async function update(page: Page): Promise<void> {
  put(newBuild);
  await stop(core);
  await expect(page.getByTestId('st-core'), 'the page sees that the core stopped').not.toHaveText(words('strip.core-up'));
  core = await startCore();
  const served = await (await fetch(`http://127.0.0.1:${WEB_PORT}/index.html`)).text();
  expect(scriptsOf(served), 'the core serves the new build').toEqual(newBuild.scripts);
}

test('an open page with nothing typed loads itself one time and runs the new build', async ({ page }) => {
  const loads = await openOld(page);
  expect(loads()).toBe(1);

  await update(page);
  await expect.poll(() => scriptsRun(page), { message: 'the open page runs the new build (the scripts in its document)', timeout: 30_000 })
    .toEqual(newBuild.scripts);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  // Time for the new page to look at the station's build, and to load again if it did so wrongly.
  await page.waitForTimeout(5000);
  expect(loads(), 'the first load and one load by the page itself').toBe(2);
  await expect(page.getByTestId('help-line')).not.toContainText(words('note.new-build'));
});

test('an open page with typed text does not load itself: it says so and keeps the text', async ({ page }) => {
  // An address that the book holds in a service, so that COMPOSE shows the whole form.
  const known = await line(api, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: SERVICE });
  expect(known.ok, String(known.error)).toBe(true);
  const loads = await openOld(page);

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

  await update(page);
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await expect(page.getByTestId('help-line'), 'the old page says that it is old').toHaveText(words('note.new-build'), { timeout: 20_000 });
  await page.waitForTimeout(5000);
  expect(loads(), 'the first load only').toBe(1);
  expect(await scriptsRun(page), 'the page still runs the old build').toEqual(oldBuild.scripts);
  await typed();
});
