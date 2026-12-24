// W4 against a real appliance-core (a --loopback-pair AAM491,AAM492 in scratch, no --link): the
// app loaded from the core's own web port.
//  - GUIDE: the page drawn is exactly the core's `lines`, for the screen's id; the message type's
//    page on Compose; the walkthrough's steps and next step; every page by id; a page edited and
//    put back from the Station layer after a trusted y, checked on the line API.
//  - TRAINING end to end on the real practice store: entered from the Station layer after a y,
//    TRAINING on every screen, the screens reading the practice store, nothing sent (the station's
//    own queue and the practice outbox are unchanged), a BBS change landing in the practice store
//    only, the practice started over, and training left after a y.
// Nothing here reaches a radio: the pair is wired back to back inside one process, and training's
// practice station has no radio at all.
import { expect, test, type Page } from '@playwright/test';
import { API, act, actionId, expectGuide, fkey, inState, line, literal, open, pattern, sameConnection, screenKey, words, wordsLike, yes } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

const help = (page: Page) => page.getByTestId('help-line');
const pageShown = (page: Page) => page.getByTestId('guide-page');
const saveHead = (): RegExp => new RegExp(literal(words('bbs-acts.save-head')));

test.beforeAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await line(API, { cmd: 'emcon', on: 'N' });
  await line(API, { cmd: 'guide_page_reset', id: 'MSG-INBOX' });
});
test.afterAll(async () => {
  await line(API, { cmd: 'training', on: 'N' });
  await line(API, { cmd: 'guide_page_reset', id: 'MSG-INBOX' });
});

test('GUIDE on the real core: each page is the core\'s lines for the screen id; type, walkthrough, contents, next step', async ({ page }) => {
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  await page.keyboard.press(act('placeholder', 'guide'));
  await expect(pageShown(page)).toHaveAttribute('data-page', 'MSG-INBOX');
  const inbox = await line(API, { cmd: 'guide_help', screen: 'MSG-INBOX' });
  await expectGuide(page, inbox.page);
  // The next step, as the core's walkthrough has it.
  const start = await line(API, { cmd: 'guide_start' });
  expect(start.of).toBe(7);
  await expect(page.getByTestId('guide-next')).toHaveText(`${words('guide-next.label')}${String(start.next_title)}${words('guide-next.screen', { screen: String(start.next_screen) })}${words('guide-next.n')}${words('guide-next.goes')}`);
  // The walkthrough: seven steps, ticked as the core ticks them.
  await page.getByTestId('guide-topic-start').click();
  for (const s of start.steps as { id: string; n: number; done: boolean }[]) {
    await expect(page.getByTestId(`guide-step-${s.id}`)).toContainText(`${words(s.done ? 'guide-steps.done' : 'guide-steps.open')}${s.n}`);
  }
  await expectGuide(page, start.page);
  // Every page by id: forms and message types among them.
  const list = await line(API, { cmd: 'guide_list' });
  await page.getByTestId('guide-topic-contents').click();
  await expect(page.locator('[data-testid^="guide-entry-"]')).toHaveCount((list.pages as unknown[]).length);
  await expect(page.getByTestId('guide-entry-FORM-SETUP')).toBeVisible();
  await expect(page.getByTestId('guide-entry-TYPE-GENADMIN_SIMPLE')).toBeVisible();
  await page.getByTestId('guide-entry-FORM-SETUP').dblclick();
  await expect(pageShown(page)).toHaveAttribute('data-page', 'FORM-SETUP');
  await expectGuide(page, (await line(API, { cmd: 'guide_get', id: 'FORM-SETUP' })).page);
  // The station now has a dedicated guide page.
  await page.keyboard.press(act('guide', 'back'));
  await page.keyboard.press(act('guide', 'back'));
  await page.keyboard.press(act('bar-end', 'main'));
  await page.keyboard.press(screenKey('STATION'));
  await page.keyboard.press(act('placeholder', 'guide'));
  await expectGuide(page, (await line(API, { cmd: 'guide_help', screen: 'STATION' })).page);
  // Compose: the message type's page.
  await page.keyboard.press(act('guide', 'back'));
  await page.keyboard.press(fkey('compose'));
  await page.keyboard.press(fkey('guide'));
  await page.getByTestId('guide-topic-type').click();
  await expect(pageShown(page)).toHaveAttribute('data-page', 'TYPE-GENADMIN_SIMPLE');
  const typed = await line(API, { cmd: 'guide_help', screen: 'MSG-COMPOSE', type: 'GENADMIN_SIMPLE' });
  await expectGuide(page, typed.type);
});

test('GUIDE on the real core: a page edited from the Station layer after a y, and put back after a y', async ({ page }) => {
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  await page.keyboard.press(act('placeholder', 'guide'));
  await expect(pageShown(page)).toHaveAttribute('data-page', 'MSG-INBOX');
  await expect(page.getByTestId(actionId('guide', 'edit'))).toHaveCount(0);
  await page.keyboard.press(act('guide', 'back'));
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(act('placeholder', 'guide'));
  // E is offered once the page is read and is one a box may edit.
  await expect(pageShown(page)).toHaveAttribute('data-page', 'MSG-INBOX');
  await expect(page.getByTestId(actionId('guide', 'edit'))).toBeVisible();
  await page.keyboard.press(act('guide', 'edit'));
  const box = page.getByTestId('guide-editor-text');
  await expect(box).toBeFocused();
  const text = await box.inputValue();
  expect(text).toMatch(/^PAGE MSG-INBOX\n/m);
  await box.fill(text.replace(/^TITLE .*$/m, 'TITLE In Box, practice edit'));
  await page.keyboard.press(act('guide', 'save-page'));
  await yes(page, new RegExp(`${literal(words('guide-acts.put-title', { want: 'MSG-INBOX' }))}.*${literal(words('guide-acts.put-question'))}`));
  await expect(help(page)).toHaveText(words('guide-acts.put-done', { id: 'MSG-INBOX', result: 'replaced' }));
  const got = await line(API, { cmd: 'guide_page_get', id: 'MSG-INBOX' });
  expect(got.origin).toBe('edited here');
  await expect(pageShown(page)).toContainText('In Box, practice edit');
  await page.keyboard.press(act('guide', 'put-back'));
  await yes(page, new RegExp(`${literal(words('guide-acts.reset-title', { want: 'MSG-INBOX' }))}.*${literal(words('guide-acts.reset-question'))}`));
  await expect(help(page)).toHaveText(words('guide-acts.reset-done', { want: 'MSG-INBOX' }));
  expect((await line(API, { cmd: 'guide_page_get', id: 'MSG-INBOX' })).origin).toBe('built in');
  await expect(pageShown(page)).not.toContainText('practice edit');
});

test('TRAINING on the real core: the practice store on every screen, nothing sent, a BBS change in the practice store only, started over, left', async ({ page }) => {
  test.setTimeout(120_000);
  const real0 = await line(API, { cmd: 'status' });
  const bbs0 = await line(API, { cmd: 'bbs_get' });
  await open(page);
  await page.keyboard.press(screenKey('MSG-INBOX'));
  const own = await line(API, { cmd: 'list', dir: 'in', limit: '1' });
  expect(own.ok).toBe(true);
  const ownFirst = (own.messages as { id: string }[])[0]?.id;
  if (ownFirst) await expect(page.getByTestId('inbox-row-0')).toHaveAttribute('data-id', ownFirst);
  // Entered from the Station layer only, after a y.
  await page.keyboard.press(act('bar-end', 'main'));
  await page.keyboard.press(screenKey('TRAINING'));
  await expect(help(page)).toContainText(wordsLike('note.station-only'));
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('TRAINING'));
  await expect(page.getByTestId('screen-id')).toHaveText('TRAINING');
  await expect(page.getByTestId('training-on')).toContainText(words('training-on.off').split(':')[0]);
  await page.keyboard.press(act('training', 'enter'));
  await yes(page, words('training-ask.on.ask'));
  await expect(help(page)).toHaveText(new RegExp(`^${pattern('training-ask.done-on', { n: /\d+/ }).source}$`), { timeout: 30_000 });
  await expect(page.getByTestId('training')).toHaveText(words('training'));
  expect((await line(API, { cmd: 'training_status' })).on).toBe(true);
  // The in box reads the practice store: the core's practice list, row for row.
  await page.keyboard.press(fkey('inbox'));
  const practice = await line(API, { cmd: 'list', dir: 'in', limit: '5' });
  expect(practice.training).toBe(true);
  await expect(page.getByTestId('inbox-row-0')).toHaveAttribute('data-id', String((practice.messages as { id: string }[])[0].id));
  expect(String((practice.messages as { id: string }[])[0].id)).not.toBe(ownFirst);
  await expect(page.getByTestId('training')).toBeVisible();
  // Resolve the practice destination before testing the training interlock.
  expect((await line(API, { cmd: 'book_put', name: 'AAM492', kind: 'station', call: 'AAM492', service: 'mars', expect_store: 'training' }))).toMatchObject({ ok: true });
  // Nothing is sent: the send is refused before any question, in the practice store and the real one.
  const outBefore = ((await line(API, { cmd: 'list', dir: 'out', limit: '200' })).messages as unknown[]).length;
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await page.keyboard.type('AAM492');
  await page.keyboard.press('Tab');
  await page.keyboard.type('PRACTICE');
  await page.keyboard.press('Tab');
  await page.keyboard.type('PRACTICE TEXT');
  // The form first: sent before compose_form answers, the request has no address fields and the
  // check refuses it before the training gate is reached.
  await expect(page.getByTestId('shown-prec')).toBeAttached();
  await page.keyboard.press(act('compose', 'send'));
  await expect(help(page)).toContainText(words('gate.training-refused'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(((await line(API, { cmd: 'list', dir: 'out', limit: '200' })).messages as unknown[]).length).toBe(outBefore);
  const st = await line(API, { cmd: 'training_status' });
  expect((st.real as { queued: number }).queued).toBe(real0.queued);
  // A BBS change lands in the practice store, and the result line says so.
  // Still in the Station layer (training was entered there): to the start screen, then b.
  await page.keyboard.press(act('compose', 'back'));
  await page.keyboard.press(act('bar-end', 'main'));
  await expect(page.getByTestId('layer')).toHaveText(words('layer.station'));
  await page.keyboard.press(screenKey('BBS-SETUP'));
  await expect(page.getByTestId('screen-id')).toHaveText('BBS-SETUP');
  await expect(page.getByTestId('training')).toBeVisible();
  const pDays = Number((await line(API, { cmd: 'bbs_get' })).purge_days);
  const days = pDays === 41 ? 42 : 41;
  await page.getByTestId('bbs-row-purge_days').click();
  await page.keyboard.press(act('bbs-setup', 'change'));
  await page.getByTestId('f-bbs-value').fill(String(days));
  await page.getByTestId('f-bbs-value').press('Enter');
  await page.keyboard.press(act('bbs-setup', 'save'));
  await yes(page, saveHead());
  await expect(help(page)).toHaveText(words('bbs-acts.save-done', { practice: words('bbs-practice') }));
  expect((await line(API, { cmd: 'bbs_get' })).purge_days).toBe(days);
  // Start the practice over: a y, and the practice store is new.
  await page.keyboard.press(act('bbs-setup', 'back'));
  await page.keyboard.press(act('bar-end', 'main'));
  await page.getByTestId('rail-TRAINING').click();
  await expect(page.getByTestId('screen-id')).toHaveText('TRAINING');
  await page.keyboard.press(act('training', 'again'));
  await yes(page, words('training-reload.ask'));
  await expect(help(page)).toHaveText(new RegExp(`^${pattern('training-reload.done', { n: /\d+/, on: '' }).source}$`), { timeout: 30_000 });
  await expect(page.getByTestId('training')).toBeVisible();
  // Leave training after a y: the station's own store, untouched.
  await page.getByTestId(actionId('training', 'leave')).click();
  await yes(page, words('training-ask.off.ask'));
  await expect(help(page)).toHaveText(words('training-ask.done-off'));
  await expect(page.getByTestId('training')).toHaveCount(0);
  expect((await line(API, { cmd: 'training_status' })).on).toBe(false);
  const bbs1 = await line(API, { cmd: 'bbs_get' });
  expect(bbs1.training).toBeUndefined();
  expect(bbs1.purge_days).toBe(bbs0.purge_days);
  await page.keyboard.press(fkey('inbox'));
  if (ownFirst) await expect(page.getByTestId('inbox-row-0')).toHaveAttribute('data-id', ownFirst);
  const real1 = await line(API, { cmd: 'status' });
  for (const k of ['queued', 'sent', 'failed']) expect(real1[k], k).toBe(real0[k]);
});

test('TRAINING on the real core: purge runs its dry run on the practice store, which holds nothing old', async ({ page }) => {
  await line(API, { cmd: 'training', on: 'Y' });
  try {
    await open(page);
    await expect(page.getByTestId('training')).toBeVisible();
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('BBS-SETUP'));
    // The practice store was just filled, so nothing in it is old enough: the dry run, answered
    // by the practice station, counts nothing and nothing is asked.
    await page.keyboard.press(act('bbs-setup', 'purge'));
    await page.keyboard.press('Enter');
    await expect(help(page)).toHaveText(new RegExp(`^${wordsLike('bbs-acts.purge-nothing').source}`));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
  } finally {
    // One connection while training is toggled (the core's crash, api_server.cpp:2608-2612).
    await page.close();
    await line(API, { cmd: 'training', on: 'N' });
  }
});

// W4 review B1, the reviewer's probe (w4rev-evidence/zz-probe2.spec.ts) as a test: a question asked
// against the practice store, training turned off by another client while it is open, then y.
// Before the fix the y saved into the station's own store. Now either the frame sees the flip and
// closes the question, or the y is refused by the store check; neither store changes.
// "Another client" is a request put on the page's own connection (sameConnection): the core
// 76390b1 segfaults when training is toggled beside a second connection's request.
test('B1 on the real core: a save asked in training, training off from outside, then y: neither store changes', async ({ page }) => {
  test.setTimeout(120_000);
  await line(API, { cmd: 'training', on: 'N' });
  const base = Number((await line(API, { cmd: 'bbs_get' })).purge_days);
  await line(API, { cmd: 'training', on: 'Y' });
  const pbase = Number((await line(API, { cmd: 'bbs_get' })).purge_days);
  const core = await sameConnection(page);
  for (let i = 1; i <= 4; i++) {
    if (i > 1) expect((await core.send({ cmd: 'training', on: 'Y' })).on).toBe(true);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('BBS-SETUP'));
    await expect(page.getByTestId('training')).toBeVisible();
    await page.getByTestId('bbs-row-purge_days').click();
    await page.keyboard.press(act('bbs-setup', 'change'));
    await page.getByTestId('f-bbs-value').fill(String(pbase + i));
    await page.getByTestId('f-bbs-value').press('Enter');
    await page.keyboard.press(act('bbs-setup', 'save'));
    await expect(page.getByTestId('confirm')).toBeFocused();
    await page.waitForTimeout(350);
    expect((await core.send({ cmd: 'training', on: 'N' })).on).toBe(false);
    await page.keyboard.press(act('confirm', 'yes'));
    const refused = words('confirm.training-flipped-off', { refused: words('bbs-acts.save-refused'), store: words('store.practice') });
    await expect(help(page)).toHaveText(new RegExp(`^(${literal(refused)}|${literal(words('confirm.closed-training-off'))})$`));
    expect(Number((await line(API, { cmd: 'bbs_get' })).purge_days), `try ${i}: the station's own store`).toBe(base);
    expect((await core.send({ cmd: 'training', on: 'Y' })).on).toBe(true);
    expect(Number((await line(API, { cmd: 'bbs_get' })).purge_days), `try ${i}: the practice store`).toBe(pbase);
    expect((await core.send({ cmd: 'training', on: 'N' })).on).toBe(false);
  }
});

// W4 re-check, the reviewer's DIRECT probe (w4rev-evidence/zz-probe3.spec.ts) as a test: BBS-ROUTES
// - in training, training turned off by another client (on the page's own connection) before the
// key. Both stores number rules from 1, so before the fix the key moved the station's own rule.
test('W4 re-check on the real core: a rule moved at once in training, training off from outside first: neither store moves', async ({ page }) => {
  test.setTimeout(120_000);
  const rules = async () => ((await line(API, { cmd: 'route_list' })).rules as { id: number; match: string }[]);
  const fresh = async () => {
    for (const r of await rules()) await line(API, { cmd: 'route_del', id: String(r.id) });
    for (const m of ['AAM493', 'AAM494']) expect((await line(API, { cmd: 'route_set', service: 'mars', match: m, route: 'PRACTICE', ale: 'AAM492' })).ok).toBe(true);
  };
  await line(API, { cmd: 'training', on: 'N' });
  await fresh();
  await line(API, { cmd: 'training', on: 'Y' });
  await fresh();
  const core = await sameConnection(page);
  try {
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('BBS-ROUTES'));
    await expect(page.getByTestId('training')).toBeVisible();
    await expect(page.getByTestId('routes-row-1')).toBeVisible();
    await page.getByTestId('routes-row-1').click();
    expect((await core.send({ cmd: 'training', on: 'N' })).on).toBe(false);
    await page.keyboard.press(act('bbs-routes', 'up'));
    const moved = words('bbs-direct.not-moved', { why: words('store.moved-off', { store: words('store.practice') }) });
    await expect(help(page)).toHaveText(new RegExp(`^(${literal(moved)}|${literal(words('bbs-routes.pick-rule').split(':')[0])}.*)$`));
    expect((await rules()).map((r) => r.match), "the station's own rules").toEqual(['AAM493', 'AAM494']);
    expect((await core.send({ cmd: 'training', on: 'Y' })).on).toBe(true);
    expect((await rules()).map((r) => r.match), 'the practice rules').toEqual(['AAM493', 'AAM494']);
  } finally {
    await page.close();
    for (const t of ['Y', 'N']) {
      await line(API, { cmd: 'training', on: t });
      for (const r of await rules()) await line(API, { cmd: 'route_del', id: String(r.id) });
    }
  }
});
