// W3 against a real appliance-core (a --loopback-pair AAM491,AAM492 in scratch, no --link): the
// app loaded from the core's own web port. BBS-SETUP, BBS-GUARD and BBS-ROUTES in the Station
// layer, by keyboard and mouse, each change after a trusted keyboard y, checked on the core's
// line API afterwards. Machine mode ON and routing ON run on the loopback pair's route, which
// reaches no radio; each is turned OFF again at the end. Nothing here dials, links or tunes.
import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, line, literal, ME, open, pattern, PEER, PEER_API, releaseEmcon, screenKey, words, wordsLike, yes, needsController, SERVICE, AIR_MS, send, ROUTE, STAND, CONTROLLER } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

/** The head and question of the machine-mode save, as the confirm shows them. */
const saveHead = (): string => literal(words('bbs-acts.save-head'));
/** A controller's station also takes the mode's standing grant on the same y. */
const granted = (mode: string): string => words('confirm.granted', { what: words('confirm.standing-grant-for', { mode }) });
const purgeDays = (): string => literal(words('bbs-field.purge_days'));

async function station(page: Page, id: string): Promise<void> {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey(id));
  await expect(page.getByTestId('screen-id')).toHaveText(id);
}
const help = (page: Page) => page.getByTestId('help-line');
const bbs = () => line(API, { cmd: 'bbs_get' });
// Whether the station's log says that its controller keyed the ack of message `id`. The log comes in pages, oldest first.
async function ackKeyed(id: string): Promise<boolean> {
  for (let after = 0; ;) {
    const r = await line(API, { cmd: 'log', after: String(after), limit: '500' });
    const events = r.events as { id: string; text: string }[];
    if (!events.length) return false;
    if (events.some((e) => e.id === id && /^ack to .* keyed by the station controller/.test(e.text))) return true;
    after = Number(r.last);
  }
}

test.beforeAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await line(API, { cmd: 'bbs_set', machine_mode: 'N', routing: 'N' });
});
test.afterAll(async () => {
  await line(API, { cmd: 'bbs_set', machine_mode: 'N', routing: 'N' });
});

test('BBS-SETUP on the real core: a number and a choice saved alone; an out-of-range number refused before asking', async ({ page }) => {
  const before = await bbs();
  const days = Number(before.purge_days) === 31 ? 32 : 31;
  await station(page, 'BBS-SETUP');
  await expect(page.getByTestId('bbs-val-machine_call')).toHaveText(words('bbs-field.machine_call.value', { value: `${ME}-CM` }));
  await expect(page.getByTestId('bbs-auto')).toContainText(words('bbs-auto', { version: 'PNA MESSAGE CORE BBS 1', auto: 'machine mode is off' }).split('. Sent')[0]);
  await page.getByTestId('bbs-row-purge_days').click();
  await page.keyboard.press(act('bbs-setup', 'change'));
  await page.getByTestId('f-bbs-value').fill(String(days));
  await page.getByTestId('f-bbs-value').press('Enter');
  await page.getByTestId('bbs-row-zee_multi').dblclick();
  await page.keyboard.press(act('bbs-setup', 'save'));
  await yes(page, new RegExp(`${saveHead()}.*${literal(words('bbs-field.zee_multi'))}: (${words('bbs-value.yes')}|${words('bbs-value.no')}|Y|N).*${purgeDays()}: \\d+`, 'i'));
  await expect(help(page)).toHaveText(words('bbs-acts.save-done', { practice: '' }));
  const after = await bbs();
  expect(after.purge_days).toBe(days);
  expect(after.zee_multi).toBe(!before.zee_multi);
  // Everything else as it was.
  for (const k of ['accept', 'ack', 'ack_delay_ms', 'max_errors', 'machine_mode', 'routing']) expect(after[k], k).toEqual(before[k]);
  // A value outside the core's range (bbs.cpp:351, W3 review N6) is refused on the screen, before any question.
  await page.getByTestId('bbs-row-max_errors').click();
  await page.keyboard.press('Enter');
  await page.getByTestId('f-bbs-value').fill('101');
  await page.getByTestId('f-bbs-value').press('Enter');
  await expect(help(page)).toHaveText(words('bbs-parse.range', { label: words('bbs-field.max_errors'), min: 0, max: 100 }));
  expect((await line(API, { cmd: 'bbs_set', max_errors: '101' })).ok).toBe(false);
  expect((await line(API, { cmd: 'bbs_set', zee_max_bytes: '255' })).ok).toBe(false);
});

/** Every frame the page sends the core, in order, through a pass-through proxy. Register before goto. */
async function watchFrames(page: Page): Promise<Record<string, unknown>[]> {
  const sent: Record<string, unknown>[] = [];
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const s = ws.connectToServer();
    ws.onMessage((m) => {
      try {
        sent.push(JSON.parse(typeof m === 'string' ? m : m.toString()) as Record<string, unknown>);
      } catch {
        // not JSON: passed on unread
      }
      s.send(m);
    });
    s.onMessage((m) => ws.send(m));
  });
  return sent;
}

test('bbs_set carries expect_store on the real core 0fb6c5b: made for the store in force, refused for the other (phoenix_nest_mars#3)', async ({ page }) => {
  const before = await bbs();
  // On the line API: the other store is refused and nothing changes; the store in force is taken.
  const other = Number(before.purge_days) === 40 ? 41 : 40;
  const no = await line(API, { cmd: 'bbs_set', purge_days: String(other), expect_store: 'training' });
  expect(no.ok).toBe(false);
  expect(no.store_mismatch).toBe(true);
  expect((await bbs()).purge_days).toBe(before.purge_days);
  const yes1 = await line(API, { cmd: 'bbs_set', purge_days: String(before.purge_days), expect_store: 'real' });
  expect(yes1.ok, String(yes1.error)).toBe(true);
  // Through the screen: the save goes out stamped and is made.
  const sent = await watchFrames(page);
  const days = Number(before.purge_days) === 33 ? 34 : 33;
  await station(page, 'BBS-SETUP');
  await page.getByTestId('bbs-row-purge_days').click();
  await page.keyboard.press('Enter');
  await page.getByTestId('f-bbs-value').fill(String(days));
  await page.getByTestId('f-bbs-value').press('Enter');
  await page.keyboard.press(act('bbs-setup', 'save'));
  await yes(page, new RegExp(`${purgeDays()}: \\d+`));
  await expect(help(page)).toHaveText(words('bbs-acts.save-done', { practice: '' }));
  expect((await bbs()).purge_days).toBe(days);
  const saves = sent.filter((f) => f.cmd === 'bbs_set');
  expect(saves).toHaveLength(1);
  expect(saves[0]).toMatchObject({ purge_days: days, expect_store: 'real' });
  await line(API, { cmd: 'bbs_set', purge_days: String(before.purge_days) });
});

test('BBS-SETUP on the real core: machine mode ON is protected, a y turns it on and it acknowledges by itself; OFF goes at once', CONTROLLER, async ({ page }) => {
  await needsController();
  await station(page, 'BBS-SETUP');
  await page.getByTestId('bbs-row-machine_mode').dblclick();
  await expect(page.getByTestId('bbs-machine-on')).toBeVisible();
  await page.getByTestId(actionId('bbs-setup', 'save')).click();
  await yes(page, new RegExp(`${literal(words('bbs-acts.mm-title'))}.*${literal(words('bbs-acts.mm-route', { modem: ROUTE }))}.*${literal(words('bbs-acts.mm-question'))}`));
  await expect(help(page)).toHaveText(`${words('bbs-acts.mm-done', { practice: '' })}; ${granted('machine')}`, { timeout: AIR_MS });
  expect((await bbs()).machine_mode).toBe(true);
  await expect(page.getByTestId('bbs-auto')).toContainText(words('routes-why-not', { why: words('bbs-auto.on') }));
  // The grant sends: a message from the other station is acknowledged with no further question, and the controller keys it.
  const asked = await send(PEER_API, { service: SERVICE, template: 'FREE_FORM', routing: ME, to: ME, text: 'PRACTICE MACHINE W3' });
  await expect.poll(() => ackKeyed(asked), { timeout: 2 * AIR_MS }).toBe(true);
  // OFF goes at once (coordinator ruling on W3, point 2).
  await page.getByTestId('bbs-row-machine_mode').click();
  await page.keyboard.press('Enter');
  await expect(help(page)).toContainText(words('bbs-direct.machine-off', { practice: '' }));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect((await bbs()).machine_mode).toBe(false);
});

test('BBS-SETUP P on the real core: the dry run is read first', async ({ page }) => {
  await station(page, 'BBS-SETUP');
  await expect(page.getByTestId('bbs-fields')).toBeVisible();
  await page.keyboard.press(act('bbs-setup', 'purge'));
  await page.getByTestId('f-purge-days').fill('3650');
  await page.getByTestId('f-purge-days').press('Enter');
  // A scratch store has nothing ten years old: the real dry run says so, and nothing is asked.
  await expect(help(page)).toContainText(wordsLike('bbs-acts.purge-nothing'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
});

test('BBS-GUARD on the real core: add a call, add and remove an alias; the -CM refusal', async ({ page }) => {
  await line(API, { cmd: 'guard_set', items: ME });
  for (const a of ((await line(API, { cmd: 'alias_list' })).aliases as { ri: string }[])) await line(API, { cmd: 'alias_del', ri: a.ri });
  await station(page, 'BBS-GUARD');
  await expect(page.getByTestId('guard-row-0')).toHaveAttribute('data-id', ME);
  await page.keyboard.press(act('bbs-guard', 'g-add'));
  await page.getByTestId('f-guard').fill('AAM493');
  await page.getByTestId('f-guard').press('Enter');
  await yes(page, words('bbs-acts.guard-becomes', { list: `${ME}, AAM493` }));
  await expect(help(page)).toHaveText(words('bbs-acts.guard-done', { practice: '' }));
  expect((await line(API, { cmd: 'guard_list' })).items).toEqual([ME, 'AAM493']);
  await page.keyboard.press(act('bbs-guard', 'g-tab'));
  await page.keyboard.press(act('bbs-guard', 'a-add'));
  await page.getByTestId('f-alias-ri').fill('AAM49X');
  await page.getByTestId('f-alias-members').fill('AAM493;AAM494');
  await page.getByTestId('f-alias-members').press('Enter');
  await yes(page, words('bbs-acts.alias-stands', { ri: 'AAM49X', members: 'AAM493, AAM494' }));
  // The act runs once the store is read again after the y (W4 review B1): wait for its line.
  await expect(help(page)).toHaveText(words('bbs-acts.alias-done', { ri: 'AAM49X', practice: '' }));
  expect((await line(API, { cmd: 'alias_list' })).aliases).toEqual([{ ri: 'AAM49X', members: ['AAM493', 'AAM494'] }]);
  await page.getByTestId('alias-row-0').click();
  await page.getByTestId(actionId('bbs-guard', 'a-remove')).click();
  await yes(page, words('bbs-acts.aliasdel-line', { ri: 'AAM49X' }).split('. ')[0] + '.');
  await expect(help(page)).toHaveText(words('bbs-acts.aliasdel-done', { ri: 'AAM49X', practice: '' }));
  expect((await line(API, { cmd: 'alias_list' })).aliases).toEqual([]);
  // The core refuses a -CM call; the screen refuses it before asking.
  await page.keyboard.press(act('bbs-guard', 'a-tab'));
  await page.keyboard.press(act('bbs-guard', 'g-add'));
  await page.getByTestId('f-guard').fill(`${ME}-CM`);
  await page.getByTestId('f-guard').press('Enter');
  await expect(help(page)).toContainText(words('bbs-guard.no-cm'));
  await line(API, { cmd: 'guard_set', items: ME });
});

test('BBS-ROUTES on the real core: rules added, edited, removed; moved at once with u; the re-run', async ({ page }) => {
  // The re-run is a traffic act outside the send's y dialog, which a station controller's route refuses
  // (src/confirm/gate.ts): it runs on the pair's loopback route.
  test.skip(STAND, 'the screen refuses a routing re-run on a station controller');
  for (const r of ((await line(API, { cmd: 'route_list' })).rules as { id: number }[])) await line(API, { cmd: 'route_del', id: String(r.id) });
  // A held message for the re-run: AAM492 sends this station one.
  const sent = await send(PEER_API, { service: SERVICE, template: 'FREE_FORM', routing: ME, to: ME, text: 'PRACTICE ROUTING W3' });
  await expect.poll(async () => ((await line(API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '500' })).messages as { id: string }[]).some((m) => m.id === sent), { timeout: AIR_MS }).toBe(true);

  await station(page, 'BBS-ROUTES');
  await expect(page.getByTestId('routes-routing')).toHaveText(words('bbs-value.off'));
  for (const [m, ale] of [['AAM5*', 'AAM495'], [ME, 'AAM493, AAM494']]) {
    await page.keyboard.press(act('bbs-routes', 'add'));
    await page.getByTestId('f-rule-match').fill(m);
    await page.getByTestId('f-rule-route').fill('PRACTICE');
    await page.getByTestId('f-rule-ale').fill(ale);
    // No ALE address of the rule is in the Station book, so the operator picks its service.
    await page.getByTestId('f-rule-service').selectOption(SERVICE);
    await page.getByTestId('f-rule-ale').press('Enter');
    await yes(page, words('bbs-acts.rule-ale'));
    await expect(help(page)).toHaveText(new RegExp(`^${pattern('bbs-acts.rule-done', { id: /\d+/, practice: '' }).source}$`));
  }
  const rules = () => line(API, { cmd: 'route_list' }).then((r) => r.rules as { id: number; pos: number; match: string; ale: string[]; sched: string }[]);
  expect((await rules()).map((r) => [r.match, r.ale])).toEqual([['AAM5*', ['AAM495']], [ME, ['AAM493', 'AAM494']]]);
  // Edit the second: a schedule. Then move it up.
  await page.getByTestId('routes-row-1').dblclick();
  await page.getByTestId('f-rule-sched').fill('2359Z');
  await page.getByTestId('f-rule-sched').press('Enter');
  await yes(page, 'at 2359Z');
  await expect.poll(async () => (await rules())[1].sched).toBe('2359Z');
  await page.getByTestId('routes-row-1').click();
  const movedUp = words('bbs-direct.moved', { match: ME, dir: words('bbs-direct.dir-up'), practice: '' });
  await page.keyboard.press(act('bbs-routes', 'up'));
  await expect(help(page)).toHaveText(movedUp);
  expect((await rules()).map((r) => r.match)).toEqual([ME, 'AAM5*']);
  await page.keyboard.press(act('msg-list', 'undo'));
  await expect(help(page)).toHaveText(words('bbs-direct.moved-back', { match: ME, back: words('bbs-direct.dir-down'), practice: '' }));
  expect((await rules()).map((r) => r.match)).toEqual(['AAM5*', ME]);
  await page.keyboard.press(act('bbs-routes', 'up'));
  await expect(help(page)).toHaveText(movedUp);
  expect((await rules()).map((r) => r.match)).toEqual([ME, 'AAM5*']);
  // The re-run: the real dry run's count, then the real run.
  const dry = await line(API, { cmd: 'route_rerun', dry_run: 'true' });
  expect(Number(dry.count)).toBeGreaterThanOrEqual(1);
  await page.keyboard.press(act('bbs-routes', 'rerun'));
  await yes(page, words('bbs-acts.rerun-match', { count: String(dry.count) }));
  await expect(help(page)).toHaveText(new RegExp(`^${pattern('bbs-acts.rerun-done', { count: /\d+/ }).source}`));
  // Remove the rules again, by Del.
  const left = (await rules()).length;
  for (let i = 0; i < 2; i++) {
    // The screen's own list first: the core's list can shrink before the screen reads it again,
    // and a click then lands on the row just removed.
    await expect(page.locator('[data-testid^="routes-row-"]')).toHaveCount(left - i);
    await page.getByTestId('routes-row-0').click();
    await page.keyboard.press(act('bbs-routes', 'remove'));
    await yes(page, words('bbs-acts.remove-question'));
    await expect.poll(async () => (await rules()).length).toBe(left - i - 1);
  }
  await expect(page.getByTestId('routes-empty')).toBeVisible();
  expect(await rules()).toEqual([]);
});

test('BBS-ROUTES on the real core: routing ON is protected and forwards by itself, OFF goes at once', CONTROLLER, async ({ page }) => {
  await needsController();
  const third = 'QQ9CCC3';
  const rule = await line(API, { cmd: 'route_set', service: SERVICE, match: third, route: 'PRACTICE', ale: PEER });
  expect(rule.ok, String(rule.error)).toBe(true);
  try {
    // Routing sends on by itself only with machine mode on: both standing grants, each on its own y.
    await station(page, 'BBS-SETUP');
    await page.getByTestId('bbs-row-machine_mode').dblclick();
    await page.getByTestId(actionId('bbs-setup', 'save')).click();
    await yes(page, words('bbs-acts.mm-title'));
    await expect(help(page)).toHaveText(`${words('bbs-acts.mm-done', { practice: '' })}; ${granted('machine')}`, { timeout: AIR_MS });
    await station(page, 'BBS-ROUTES');
    await expect(page.getByTestId('routes-routing')).toHaveText(words('bbs-value.off'));
    await page.keyboard.press(act('bbs-routes', 'routing-on'));
    await yes(page, new RegExp(`${literal(words('bbs-acts.ron-title'))}.*${literal(ROUTE)}`));
    await expect(help(page)).toHaveText(`${words('bbs-acts.ron-done', { practice: '' })}; ${granted('routing')}`, { timeout: AIR_MS });
    await expect(page.getByTestId('routes-routing')).toHaveText(words('bbs-value.on'));
    expect((await bbs()).routing).toBe(true);
    // A message for the third call is forwarded with no further question, and the other station receives it.
    const asked = await send(PEER_API, { service: SERVICE, template: 'FREE_FORM', routing: ME, to: third, text: 'PRACTICE FORWARD W3' });
    const rows = (port: number, dir: string) => line(port, { cmd: 'list', dir, include_processed: 'Y', limit: '500' }).then((r) => r.messages as { id: string; to?: string }[]);
    // The out row names the next station. The routed list ties that row to this message, and its text names the third call.
    const forwarded = async () => {
      const routed = (await line(API, { cmd: 'route_list' })).routed as { msg_id: string; out_id: string }[];
      const out = routed.find((r) => r.msg_id === asked)?.out_id;
      return (await rows(API, 'out')).find((m) => m.id === out && m.to === PEER)?.id ?? '';
    };
    await expect.poll(forwarded, { timeout: AIR_MS }).not.toBe('');
    const id = await forwarded();
    const [row] = (await line(API, { cmd: 'get', id })).messages as { body: string }[];
    expect(row.body).toContain(third);
    await expect.poll(async () => (await rows(PEER_API, 'in')).some((m) => m.id === id), { timeout: 2 * AIR_MS }).toBe(true);
    // Routing OFF: at once, no question.
    await page.keyboard.press(act('bbs-routes', 'routing-off'));
    await expect(page.getByTestId('routes-routing')).toHaveText(words('bbs-value.off'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect((await bbs()).routing).toBe(false);
  } finally {
    await line(API, { cmd: 'bbs_set', machine_mode: 'N', routing: 'N' });
    await line(API, { cmd: 'route_del', id: String(rule.id) });
  }
});
