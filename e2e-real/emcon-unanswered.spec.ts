// EMCON and a y when a request has no answer, or no link to go on (web#70). The real core only: it is stopped
// (SIGSTOP, as emcon-hung.spec) or one of its connections is cut or held back. Every reply here is the core's own.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page, type WebSocketRoute } from '@playwright/test';
import {
  act, actionId, AIR_MS, API, CONTROLLER, fkey, line, needsController, open, PEER, releaseEmcon, screenKey,
  SERVICE, STAND, stateOf, words,
} from './core';

test.skip(!['pair', 'stand'].includes(process.env.GALE_REAL_MODE ?? ''), 'stops the core process: a disposable core only');

/** The process of the core that serves this station's line API. */
function corePid(): number {
  for (const d of readdirSync('/proc').filter((n) => /^\d+$/.test(n))) {
    try {
      const args = readFileSync(`/proc/${d}/cmdline`, 'utf8').split('\0');
      const port = args.indexOf('--api-port');
      if (args[0].endsWith('appliance-core') && port > 0 && args[port + 1] === String(API)) return Number(d);
    } catch {
      // gone, or not ours to read
    }
  }
  throw new Error(`no appliance-core with --api-port ${API}`);
}

const status = () => line(API, { cmd: 'status' });
const emcon = async () => (await status()).emcon;
const help = (page: Page) => page.getByTestId('help-line');

test('a y with no answer from the core: the line says the result is not known, not done and not "not keyed"', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  const id = String((await line(API, { cmd: 'compose_send', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj: 'Y NO ANSWER', remarks: 'PRACTICE' })).id);
  await expect.poll(() => stateOf(API, id), { timeout: AIR_MS }).toBe('written');
  const pid = corePid();
  // The core stops as the screen's key_confirm leaves. The request goes on to it unchanged.
  let stop = false;
  let stopped = false;
  // The page then drops its question (key_cancel). A core that goes on takes the y and that drop in either order, and
  // the message is sent or waits accordingly. Here the drop is late, so the y comes first.
  const late: (() => void)[] = [];
  let y = false;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const core = ws.connectToServer();
    ws.onMessage((m) => {
      if (stopped && !y && String(m).includes('"cmd":"key_cancel"')) {
        late.push(() => core.send(m));
        return;
      }
      if (stop && String(m).includes('"cmd":"key_confirm"')) {
        stop = false;
        stopped = true;
        process.kill(pid, 'SIGSTOP');
      }
      core.send(m);
    });
  });
  try {
    await open(page);
    await page.keyboard.press(screenKey('MSG-OUTBOX'));
    await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
    await page.getByTestId(actionId('msg-outbox', 'sendAgain')).click();
    await expect(page.getByTestId('confirm')).toBeFocused({ timeout: AIR_MS });
    await page.waitForTimeout(400);
    stop = true;
    await page.keyboard.press(act('confirm', 'yes'));
    await expect.poll(() => stopped, { timeout: 15_000 }).toBe(true);
    // 30 s for key_confirm, then key_cancel and one read of the message, 5 s each.
    const why = words('core.no-reply-in', { s: 30 });
    await expect(help(page)).toContainText(words('confirm.result-not-known', { id, why }), { timeout: 60_000 });
    await expect(help(page)).not.toContainText('not keyed');
    await expect(help(page)).not.toContainText(words('confirm.handed-to-controller'));
    await expect(help(page)).not.toContainText(words('confirm.waiting-key'));
    // The core goes on, and does what the y asked: the line was right not to say that it did not.
    process.kill(pid, 'SIGCONT');
    await expect.poll(() => stateOf(API, id), { timeout: AIR_MS }).toBe('sent');
    expect(late.length, 'the page dropped its question').toBeGreaterThan(0);
    y = true;
    for (const send of late.splice(0)) send();
    expect(await emcon()).toBe(false);
    await expect.poll(async () => (await line(API, { cmd: 'tx_state' })).state, { timeout: AIR_MS }).toBe('off');
  } finally {
    process.kill(pid, 'SIGCONT');
    await line(API, { cmd: 'cancel', id }); // refused for a message that is sent
    await releaseEmcon();
  }
});

test('F11 with the normal link down: EMCON ON goes over the second socket', async ({ page }) => {
  // Only the screen's normal socket (no "?emcon") is cut, and each new one is closed. The second socket is untouched.
  let cut = false;
  let link: { screen: WebSocketRoute; core: WebSocketRoute } | undefined;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    if (cut) return void ws.close();
    link = { screen: ws, core: ws.connectToServer() };
  });
  try {
    await releaseEmcon();
    await open(page);
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off'));
    cut = true;
    await link!.core.close();
    await link!.screen.close();
    await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-down'));
    expect(await emcon()).toBe(false);
    await page.keyboard.press(fkey('emcon'));
    await expect.poll(emcon, { timeout: 10_000 }).toBe(true);
    await expect(help(page)).toContainText(words('act.emcon.on.done'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-down'));
    await transmitterOff();
  } finally {
    await releaseEmcon();
  }
});

test('F11 after Practice traffic came on while an EMCON ON is unanswered: the second one is sent too', async ({ page }) => {
  // The core takes the first EMCON ON and answers it. Its replies are held back, on both sockets, until the end.
  let hold = false;
  const rids = new Set<unknown>();
  const held: (() => void)[] = [];
  let trained: unknown; // the core's reply to the probe's training on
  let normal: WebSocketRoute | undefined;
  await page.routeWebSocket(/.*/, (ws) => {
    const core = ws.connectToServer();
    if (!ws.url().includes('?')) normal = core;
    ws.onMessage((m) => {
      const r = JSON.parse(String(m)) as { cmd?: string; on?: unknown; rid?: unknown };
      if (hold && r.cmd === 'emcon' && r.on === 'Y') rids.add(r.rid);
      core.send(m);
    });
    core.onMessage((m) => {
      const rid = (JSON.parse(String(m)) as { rid?: unknown }).rid;
      if (rid === 'probe-training') return void (trained = JSON.parse(String(m)));
      if (rids.has(rid)) held.push(() => ws.send(m));
      else ws.send(m);
    });
  });
  test.setTimeout(60_000);
  try {
    await line(API, { cmd: 'training', on: 'N' });
    await releaseEmcon();
    await open(page);
    hold = true;
    const pressed = Date.now();
    await page.keyboard.press(fkey('emcon'));
    await expect.poll(emcon, { timeout: 5000 }).toBe(true);
    await expect.poll(() => held.length).toBeGreaterThan(0);
    hold = false;
    // On the screen's own connection, as another client's request (core.ts sameConnection).
    const asked = Date.now();
    normal!.send(JSON.stringify({ cmd: 'training', on: 'Y', rid: 'probe-training' }));
    // A core's first training on fills the practice store before it answers, and this connection's status polls wait
    // behind it. The limit is the screen's for the unanswered EMCON ON (EMCON_TIMEOUT_MS), which this test is inside.
    await expect.poll(() => trained, { timeout: 20_000 }).toMatchObject({ ok: true, on: true });
    test.info().annotations.push({ type: 'training-on-ms', description: String(Date.now() - asked) });
    // The next TX or status poll says training (250 ms, 1 s).
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-off-practice'));
    expect((await status()).practice_emcon).toBe(false);
    await page.keyboard.press(fkey('emcon'));
    await expect.poll(async () => (await status()).practice_emcon, { timeout: 5000 }).toBe(true);
    await expect(help(page)).toContainText(words('practice-emcon.done-silent'));
    await expect(help(page)).not.toContainText(words('core.clash'));
    await expect(page.getByTestId('st-emcon')).toHaveText(words('strip.emcon-on-practice'));
    expect(await status()).toMatchObject({ training: true, emcon: true, practice_emcon: true });
    await transmitterOff();
    // The first one was still unanswered: the screen gives a request up after 20 s.
    expect(Date.now() - pressed).toBeLessThan(20_000);
  } finally {
    for (const send of held) send();
    await line(API, { cmd: 'training', on: 'Y' });
    await releaseEmcon(); // the practice station's
    await line(API, { cmd: 'training', on: 'N' });
    await releaseEmcon();
  }
});

test('F11 when a release has had no answer for 20 s: EMCON ON is sent, and no release is asked', async ({ page }) => {
  test.setTimeout(90_000);
  const pid = corePid();
  // The core stops as the screen's release leaves. The request goes on to it unchanged.
  let stop = false;
  let stopped = false;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const core = ws.connectToServer();
    ws.onMessage((m) => {
      const s = String(m);
      if (stop && s.includes('"cmd":"emcon"') && s.includes('"confirm":"Y"')) {
        stop = false;
        stopped = true;
        process.kill(pid, 'SIGSTOP');
      }
      core.send(m);
    });
  });
  const strip = page.getByTestId('st-emcon');
  const q = page.getByTestId('confirm');
  try {
    await releaseEmcon();
    await open(page);
    await page.keyboard.press(fkey('emcon'));
    await expect(strip).toHaveText(words('strip.emcon-on'));
    await page.keyboard.press(fkey('emcon'));
    await expect(q).toContainText(words('act.emcon.off.ask'));
    await page.waitForTimeout(400);
    stop = true;
    await page.keyboard.press(act('confirm', 'yes'));
    await expect.poll(() => stopped, { timeout: 15_000 }).toBe(true);
    await expect(help(page)).toContainText(words('core.no-reply-in', { s: 20 }), { timeout: 30_000 });
    await page.keyboard.press(fkey('emcon'));
    await expect(strip).toHaveAttribute('data-text-id', 'strip.emcon-asked');
    await expect(q).toHaveCount(0);
    process.kill(pid, 'SIGCONT');
    // The core takes the release first, then the EMCON ON behind it.
    await expect(help(page)).toContainText(words('act.emcon.on.done'), { timeout: 20_000 });
    await page.waitForTimeout(3000);
    expect(await emcon()).toBe(true);
    await expect(strip).toHaveText(words('strip.emcon-on'));
    await expect(q).toHaveCount(0);
    await transmitterOff();
  } finally {
    process.kill(pid, 'SIGCONT');
    await releaseEmcon();
  }
});

/**
 * The transmitter is off, by the station controller's own word. Checked on the stand only: the pair has no
 * controller, so the core says "unread" there whatever it does, and no check of it can fail.
 */
async function transmitterOff(): Promise<void> {
  if (STAND) expect((await line(API, { cmd: 'tx_state' })).state).toBe('off');
}
