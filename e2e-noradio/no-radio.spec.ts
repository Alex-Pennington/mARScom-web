// A station with no transmitter (web#67): the question before y says so, and so does the line after a y
// that keyed nothing. Neither that question nor the one asked again says what is keyed or a station ID.
//
// Needs, and fails without (it never skips):
//  - PNA_CORE_BIN: an appliance-core that has status.keying.no_radio. That takes both
//    mARScom-apps 124c361 or 59bf3c5 ("status.keying says that a station has no transmitter") and
//    mARScom-network b1a9017 or d7ddd9e ("Keep the station controller's no_radio in ControllerStatus").
//  - the station tree (MARSCOM_STATION, or this tree assembled as apps/gale-web): tools/gale_rx.py and
//    its made-up test tables.
//  - a built dist/, and ports 4101 and 4110 free.
//
// Both programs are the real ones. The controller has radio = none: it opens no port and no sound card, and
// nothing keys. The service keeps a parking channel, so the controller names a send channel and the core asks
// for the y; the frame then has no way out, which is what such a station does.
import { spawn, type ChildProcess } from 'node:child_process';
import { accessSync, chmodSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { releaseEmcon } from '../e2e-roundtrip/emcon';
import { act, API, fkey, line, words } from '../e2e-real/core';

const NEEDS = 'needs an appliance-core with status.keying.no_radio: mARScom-apps 124c361 (or 59bf3c5) and mARScom-network b1a9017 (or d7ddd9e), or later';
const ME = 'QQ9AAA1';
const PEER = 'QQ9BBB2';
const SERVICE = 'afmars';

const REPO = resolve(import.meta.dirname, '..');
const STATION = process.env.MARSCOM_STATION ?? resolve(REPO, '../..');

const running: ChildProcess[] = [];
let dir = '';
/** Starts the station controller and waits until it answers and names its send channel. */
let startController: () => Promise<{ p: ChildProcess; send: string }>;
let station: ChildProcess;

/** A program of the test, and the end of what it wrote, for the message when it stops. */
function start(cmd: string, args: string[], env: Record<string, string>): { p: ChildProcess; said: () => string } {
  let out = '';
  const p = spawn(cmd, args, { cwd: dir, env: { ...process.env, ...env } });
  const keep = (d: Buffer) => { out = (out + d.toString()).slice(-4000); };
  p.stdout?.on('data', keep);
  p.stderr?.on('data', keep);
  running.push(p);
  return { p, said: () => out };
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

test.beforeAll(async () => {
  const core = process.env.PNA_CORE_BIN ?? '';
  try {
    accessSync(core, constants.X_OK);
  } catch {
    throw new Error(`PNA_CORE_BIN is not a program: ${NEEDS}`);
  }
  const rx = join(STATION, 'tools', 'gale_rx.py');
  if (!existsSync(rx)) throw new Error(`no station controller at ${rx}: set MARSCOM_STATION to the station tree`);

  dir = mkdtempSync(join(tmpdir(), 'nr-'));
  const p = (...x: string[]) => join(dir, ...x);
  table('services', p('services'), (t) => {
    // No trim and no call file here: the station's call is given to the core. The scan plan stays: the
    // controller refuses a whole table without one, and then it knows no service and names no channel.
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

  startController = async () => {
    const controller = start('python3', ['-I', rx, '--private', p('priv'), '--test-fakes', 'run'], env);
    await expect.poll(async () => {
      if (controller.p.exitCode !== null) {
        const log = p('priv', 'gale-rx.log');
        throw new Error(`gale_rx.py stopped: ${controller.said()}${existsSync(log) ? readFileSync(log, 'utf8').slice(-2000) : ''}`);
      }
      return (await ctl(sock, { cmd: 'status' })).no_radio;
    }, { message: 'the controller with radio = none answers', timeout: 30_000 }).toBe(true);
    // A refused table must fail here, with the controller's words, and not later as a missing question.
    let send = '';
    await expect.poll(async () => {
      const channels = (await ctl(sock, { cmd: 'status' })).send_channel as Record<string, string> | undefined;
      const log = p('priv', 'gale-rx.log');
      send = channels?.[SERVICE] ?? `no send_channel: ${controller.said()}${existsSync(log) ? readFileSync(log, 'utf8').slice(-2000) : ''}`;
      return send;
    }, { message: `the controller names a send channel for ${SERVICE}`, timeout: 30_000 }).not.toMatch(/^no send_channel/);
    return { p: controller.p, send };
  };
  station = (await startController()).p;

  const server = start(core, [
    '--db-dir', p('db'), '--captures', p('caps'), '--api-port', String(API), '--web-port', '4101', '--web-root', join(REPO, 'dist'),
    '--link', 'controller', '--controller-socket', sock, '--controller-sis-dir', dir, '--station', ME,
    '--services-dir', p('services'), '--services-unlocked', '--services', SERVICE, '--rx-service', SERVICE,
  ], env);
  await expect.poll(async () => {
    if (server.p.exitCode !== null) throw new Error(`the core stopped (ports 4101 and ${API} free?): ${server.said()}`);
    return line(API, { cmd: 'status' }).then((r) => r.ok, () => false);
  }, { message: 'the core answers', timeout: 30_000 }).toBe(true);
  // The core's own word, before anything is drawn: an older core fails here, by name.
  await expect.poll(async () => ((await line(API, { cmd: 'status' })).keying as { no_radio?: boolean } | undefined)?.no_radio,
    { message: NEEDS, timeout: 30_000 }).toBe(true);
});

test.afterAll(async () => {
  for (const p of running.reverse()) p.kill('SIGTERM');
  if (dir) rmSync(dir, { recursive: true, force: true });
});

/** Writes a message and sends it, up to the core's question before the y. */
async function askToSend(page: Page, subject: string): Promise<void> {
  await releaseEmcon((f) => line(API, { cmd: 'emcon', ...f }));
  const put = await line(API, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: SERVICE });
  expect(put.ok, String(put.error)).toBe(true);
  // The core asks for the y only on a channel of its own plan. The installer puts the channels there with this call.
  const { receive } = JSON.parse(readFileSync(join(dir, 'services', `${SERVICE}.json`), 'utf8')) as { receive: { park_channel: string } };
  const planned = await line(API, { cmd: 'channel_put', name: receive.park_channel, service: SERVICE });
  expect(planned.ok, String(planned.error)).toBe(true);

  await page.goto('/');
  await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'));
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await expect(page.getByTestId('shown-routing')).toBeVisible();
  await page.keyboard.type(PEER);
  await page.keyboard.press('Tab');
  await page.keyboard.type(subject);
  await page.keyboard.press('Tab');
  await page.keyboard.type('NOTHING GOES ON THE AIR');
  await page.keyboard.press(act('compose', 'send'));
}

/** The part of the line of what is keyed between the message and the channel, which no run knows before. */
const keyed = () => words('confirm.keys-line', { msg: '|', service: SERVICE.toUpperCase(), channel: '|' }).split('|')[1];
/** The start of the station ID line. */
const stationId = () => words('confirm.station-id', { id: '|', more: '', exp: '' }).split('|')[0];
/** The line of the time to answer, whole: the seconds are the core's. */
const answerWithin = () => new RegExp(`^${words('confirm.answer-within', { s: '|' }).replace(/[.()]/g, '\\$&').replace('|', '\\d+')}$`);

test('no transmitter: the question before y and the line after it say so', async ({ page }) => {
  test.setTimeout(120_000);
  await askToSend(page, 'NO RADIO CHECK');

  const question = page.getByTestId('confirm');
  const help = page.getByTestId('help-line');
  // With no question, the failure shows what the help line said instead.
  await expect.poll(async () => (await question.count() ? await question.textContent() : `no question; the help line: ${await help.textContent()}`),
    { timeout: 30_000 }).toContain(words('gate.controller-no-radio'));
  await expect(question).not.toContainText(words('gate.controller-keys'));
  // Nor what is keyed, nor a station ID: only the time to answer stands there, on a line of its own.
  await expect(question).not.toContainText(keyed());
  await expect(question).not.toContainText(stationId());
  await expect(question.getByTestId('confirm-line').filter({ hasText: answerWithin() })).toHaveCount(1);
  await page.waitForTimeout(600); // the core takes no y under 0.5 s after its question
  await page.keyboard.press(act('confirm', 'yes'));
  await expect(question).toHaveCount(0);

  const said = words('confirm.not-keyed-no-radio', { error: '' }).split('(')[0].trim();
  await expect(help).toContainText(said, { timeout: 30_000 });
  // Once, also when the core's own words begin with it (web#67, item 2).
  expect((await help.textContent())!.match(/not keyed/g)).toHaveLength(1);
});

// The channel of a station with no transmitter is the park_channel of the service's table, which the controller
// reads at its start. A changed table and a restart between the question and the y move it: the core sends
// nothing and gives a new question, which the screen asks (askAgain).
test('no transmitter: the question asked again for a new channel says no station ID and not what is keyed', async ({ page }) => {
  test.setTimeout(120_000);
  await askToSend(page, 'NO RADIO MOVED');

  const question = page.getByTestId('confirm');
  await expect(question).toContainText(words('gate.controller-no-radio'), { timeout: 30_000 });
  // The message's id, from the line that says it is written.
  const [before, after] = words('confirm.written-line', { ids: '|' }).split('|');
  const written = (await question.getByTestId('confirm-line').filter({ hasText: before }).textContent())!;
  const msg = written.slice(before.length, -after.length);

  const file = join(dir, 'services', `${SERVICE}.json`);
  const table = JSON.parse(readFileSync(file, 'utf8')) as { receive: { park_channel: string } };
  const was = table.receive.park_channel;
  const now = was === 'QAF3' ? 'QAF1' : 'QAF3';
  // The installer puts every channel of the table in the core's plan, so the new one is there too.
  const planned = await line(API, { cmd: 'channel_put', name: now, service: SERVICE });
  expect(planned.ok, String(planned.error)).toBe(true);
  table.receive.park_channel = now;
  writeFileSync(file, JSON.stringify(table));
  const stopped = new Promise((r) => station.once('exit', r));
  station.kill('SIGTERM');
  await stopped;
  const again = await startController();
  station = again.p;
  expect(again.send).toBe(now);

  // Both questions begin with the same sentence. Each question is a new panel, so the first panel must be
  // gone before anything here is read as the second.
  const first = await question.elementHandle();
  await page.keyboard.press(act('confirm', 'yes'));
  await first!.waitForElementState('hidden', { timeout: 30_000 });
  // The whole of the second question: no station ID line, no line of what is keyed.
  await expect(question.getByTestId('confirm-line')).toHaveText(
    [words('confirm.moved-line', { was, now, msg }), words('gate.controller-no-radio'), answerWithin()], { timeout: 30_000 });
});
