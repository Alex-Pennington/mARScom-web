// TUNER with the real tuner service behind the core (ldg_tuner.py serve --simulate: the repositories' own tuner
// simulator). Every key is proved by the service's own state, read from the core after it. Nothing is tuned: a tune
// is a transmission, and the walks prove that none is sent.
import { expect, test, type Page } from '@playwright/test';
import { act, actionId, words, yes } from './core';
import { observe } from './replies';
import { core, frozen, headStation, help, press, station, unitsOnly, type Row } from './units';

unitsOnly();
const tuner = async () => (await core('tuner_status')).tuner as Row;
const relays = async () => (await tuner()).relays as Row;
const body = 'tuner-body';
/** The relay line as the screen must draw it from the tuner service's own state. */
const relayLine = (r: Row): string => words('tuner.line.relays', {
  L: String(r.L ?? '-'), C: String(r.C ?? '-'), hilo: String(r.hilo ?? '-'), antenna: String(r.antenna),
  bypass: r.bypass === true ? words('tuner.yes') : r.bypass === false ? words('tuner.no') : '-',
});

test.afterEach(async () => {
  // The next walk finds the tuner on the channel's own antenna.
  await core('tuner_antenna', { port: '1' });
});

test('TUNER shows the unit, its channel and its relays, and 1, 2 and b move the real relays', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page, 'TUNER');
  await expect(page.getByTestId('screen-TUNER')).toBeVisible();
  await expect(page.getByTestId('tuner-not-fitted')).toHaveCount(0);
  const before = await tuner();
  expect(before).toMatchObject({ present: true, channel: { ant_rx: 1, ant_tx: 1 } });
  const version = before.version as number[];
  const shown = page.getByTestId(body);
  const antenna = page.getByTestId('tuner-channel');
  await expect(shown).toContainText(
    words('tuner.line.present', { port: String(before.port), ver: words('tuner.line.version', { a: String(version[0]), b: String(version[1]) }) }));
  await expect(shown).toContainText(relayLine(await relays()));
  const by = String((await relays()).port_by);
  await expect(antenna).toContainText(words('tuner.ch.antenna', { port: '1', by: words(`tuner.port-by.${by}`) }));
  for (const port of ['2', '1'] as const) {
    await press(page, 'TUNER', port === '2' ? 'antenna-2' : 'antenna-1');
    await expect.poll(async () => String((await relays()).antenna)).toBe(port);
    await expect(shown).toContainText(relayLine(await relays()));
    await expect(antenna).toContainText(words('tuner.ch.antenna', { port, by: words('tuner.port-by.operator') }));
  }
  await press(page, 'TUNER', 'bypass');
  await expect.poll(async () => (await relays()).bypass).toBe(true);
  await expect(shown).toContainText(relayLine(await relays()));
  const again = checkpoint();
  await press(page, 'TUNER', 'again');
  expect((await again('tuner_status')).tuner).toMatchObject({ present: true, relays: { bypass: true } });
  const recall = checkpoint();
  await press(page, 'TUNER', 'recall');
  const radio = ((await recall('receivers_status')).radios as Row[]).find((r) => r.transmit === true)!;
  // The screen does not hold the channel's value, so it recalls nothing and names the channel.
  await expect(help(page)).toContainText(String(radio.channel));
  await press(page, 'TUNER', 'back');
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
});

test('TUNER says that an order was done when the tuner did it', async ({ page }) => {
  await station(page, 'TUNER');
  await press(page, 'TUNER', 'bypass');
  await expect.poll(async () => (await relays()).bypass).toBe(true);
  await expect(help(page)).toHaveText(words('tuner.done', { what: words('tuner.what.bypass') }));
  await press(page, 'TUNER', 'antenna-2');
  await expect.poll(async () => String((await relays()).antenna)).toBe('2');
  await expect(help(page)).toHaveText(words('tuner.antenna.override', { what: words('tuner.what.antenna', { port: '2' }), rx: '1' }));
});

test('TUNER stores the relays only after y', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page, 'TUNER');
  await press(page, 'TUNER', 'store');
  await expect(page.getByTestId('confirm')).toContainText(words('tuner.store.question'));
  await page.keyboard.press(act('confirm', 'no'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  const store = checkpoint();
  await press(page, 'TUNER', 'store');
  await yes(page, words('tuner.store.question'));
  await store('tuner_store');
  await expect(help(page)).toHaveText(words('tuner.store.done'));
});

/** The commands that the page sends, by name. */
const commands = (page: Page): string[] => {
  const sent: string[] = [];
  page.on('websocket', (ws) => ws.on('framesent', ({ payload }) => sent.push(String((JSON.parse(payload.toString()) as Row).cmd))));
  return sent;
};

test('TUNER opens the choice of tune and closes it again with nothing sent', async ({ page }) => {
  const sent = commands(page);
  await station(page, 'TUNER');
  await expect(page.getByTestId(body)).toContainText(words('tuner.line.not-blocked').trim());
  await press(page, 'TUNER', 'tune');
  await expect(page.getByTestId('panel-tune')).toBeVisible();
  await page.getByTestId(actionId('radio-TUNER', 'close')).click();
  await expect(page.getByTestId('panel-tune')).toHaveCount(0);
  await expect(help(page)).toContainText(words('tuner.no-tune'));
  expect(sent).not.toContain('tuner_tune');
  expect((await tuner()).last_tune).toBeNull();
});

test('TUNER refuses a memory and a full tune on a station with a controller, sends nothing and gives the reason', async ({ page }) => {
  const sent = commands(page);
  await station(page, 'TUNER');
  await expect(page.getByTestId(body)).toContainText(words('tuner.line.not-blocked').trim());
  for (const kind of ['memory', 'full'] as const) {
    await press(page, 'TUNER', 'tune');
    await expect(page.getByTestId('panel-tune')).toBeVisible();
    await press(page, 'TUNER', kind);
    await expect(page.getByTestId('panel-tune')).toHaveCount(0);
    await expect(help(page)).toContainText(words('tuner.tune.refused'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(sent).not.toContain('tuner_tune');
    // The tuner is ready, so the reason is the route: a tune is not a send that the controller asks for.
    await expect(help(page)).toContainText(words('gate.controller-sends-only'));
  }
  expect((await tuner()).last_tune).toBeNull();
});

test('TUNER says so when the tuner service stops answering, and shows the unit again after it', async ({ page }) => {
  await station(page, 'TUNER');
  await expect(page.getByTestId(body)).toBeVisible();
  await frozen('tuner', async () => {
    await press(page, 'TUNER', 'again');
    await expect(page.getByTestId(body)).toContainText(words('tuner.line.last-reply', { why: '' }).trim(), { timeout: 30_000 });
  });
  await expect.poll(async () => (await tuner())?.present, { timeout: 20_000 }).toBe(true);
  await press(page, 'TUNER', 'again');
  await expect(page.getByTestId(body)).toContainText(words('tuner.line.not-blocked'), { timeout: 15_000 });
});

test('TUNER at the radio head: no tuner is fitted, and only Back is offered', async ({ page }) => {
  await headStation(page, 'TUNER');
  await expect(page.getByTestId('tuner-not-fitted')).toContainText('no tuner');
  await expect(page.getByTestId(body)).toHaveCount(0);
  await expect(page.getByTestId(actionId('radio-TUNER', 'tune'))).toHaveCount(0);
  await expect(page.getByTestId(actionId('radio-TUNER', 'back'))).toBeVisible();
});
